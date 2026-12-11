// /api/guardian-consent — Server-validated guardian document upload, optional guardian SMS OTP verification,
// Parent/Guardian Portal shift oversight lookup, and 1-tap consent revocation.
import { computePinAttemptThrottle, normalizePhMobileE164 } from "../../js/logic.js";
import { checkSimpleRateLimit } from "./gigi.js";
import {
  b64urlDecodeBytes,
  b64urlEncodeBytes,
  generateNonceHex,
  generateSixDigitOtp,
  getSmsConfigStatus,
  hmacSha256Hex,
  sendRealSms,
  timingSafeHexEqual,
} from "./sms-verify.js";

const SB_URL = "https://hqyasaqcvmziooegipap.supabase.co";
const SB_PK = "sb_publishable_Pl1BXfn2IXsx3pQD3Ognqg_Ezx8ZApQ";

const GOTP_SEND_RL = new Map();
const GOTP_FAILS = new Map();
const GCONSENT_RL = new Map();

const MAX_DOC_BYTES = 5 * 1024 * 1024;
const ALLOWED_RELATIONSHIPS = new Set(["Mother", "Father", "Legal guardian", "Other"]);

function cleanToken(raw) {
  const t = String(raw || "").trim();
  return /^[a-fA-Z0-9_-]{12,64}$/.test(t) ? t : "";
}

function maskPhone(raw) {
  const digits = String(raw || "").replace(/\D/g, "");
  if (digits.length < 7) return digits ? "••••" : "";
  return `${digits.slice(0, 4)}••••${digits.slice(-3)}`;
}

function decodeBase64FilePayload(fileObj) {
  if (!fileObj || typeof fileObj !== "object") {
    return { ok: false, error: "Missing document payload." };
  }
  let b64 = String(fileObj.base64 || fileObj.dataUrl || "").trim();
  let declaredType = String(fileObj.contentType || "").trim().toLowerCase();
  const dataUrlMatch = /^data:([^;]+);base64,(.+)$/i.exec(b64);
  if (dataUrlMatch) {
    if (!declaredType) declaredType = dataUrlMatch[1].toLowerCase();
    b64 = dataUrlMatch[2];
  }
  b64 = b64.replace(/\s+/g, "");
  if (!b64 || b64.length > Math.ceil(MAX_DOC_BYTES * 1.4)) {
    return { ok: false, error: "Document exceeds 5 MB limit or is empty." };
  }
  let rawBin;
  try {
    rawBin = atob(b64);
  } catch {
    return { ok: false, error: "Corrupted document encoding." };
  }
  if (!rawBin.length || rawBin.length > MAX_DOC_BYTES) {
    return { ok: false, error: "Document must be between 1 byte and 5 MB." };
  }
  const bytes = new Uint8Array(rawBin.length);
  for (let i = 0; i < rawBin.length; i++) bytes[i] = rawBin.charCodeAt(i);

  const magic = detectSafeDocMagic(bytes);
  if (!magic) {
    return { ok: false, error: "Only valid JPG, PNG, WebP, or PDF documents are accepted." };
  }
  if (declaredType && declaredType !== magic.mime && !(declaredType === "image/jpg" && magic.mime === "image/jpeg")) {
    return { ok: false, error: "Uploaded file contents do not match its declared file type." };
  }
  return { ok: true, bytes, mime: magic.mime, ext: magic.ext };
}

function detectSafeDocMagic(bytes) {
  if (!bytes || bytes.length < 4) return null;
  if (bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46) {
    return { mime: "application/pdf", ext: "pdf" };
  }
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return { mime: "image/jpeg", ext: "jpg" };
  }
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return { mime: "image/png", ext: "png" };
  }
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return { mime: "image/webp", ext: "webp" };
  }
  return null;
}

async function uploadToStorageWithServiceKey(objectPath, bytes, mime, serviceKey) {
  const safePath = objectPath.split("/").map((seg) => encodeURIComponent(seg)).join("/");
  const r = await fetch(`${SB_URL}/storage/v1/object/consent-docs/${safePath}`, {
    method: "POST",
    headers: {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
      "Content-Type": mime,
      "x-upsert": "false",
    },
    body: bytes,
  });
  if (!r.ok) {
    const err = await r.json().catch(() => ({}));
    return { ok: false, error: err?.message || err?.error || `Storage upload failed (${r.status})` };
  }
  return { ok: true, path: objectPath };
}

async function fetchConsentRequestByToken(token, serviceKey) {
  const key = serviceKey || SB_PK;
  if (serviceKey) {
    const r = await fetch(
      `${SB_URL}/rest/v1/consent_requests?token=eq.${encodeURIComponent(token)}&select=id,student_id,status,revoked,guardian_name,guardian_phone,submitted_at&limit=1`,
      { headers: { apikey: key, Authorization: `Bearer ${key}` } }
    );
    if (!r.ok) return null;
    const rows = await r.json().catch(() => []);
    return Array.isArray(rows) ? rows[0] || null : null;
  }
  const rpcRes = await fetch(`${SB_URL}/rest/v1/rpc/consent_info`, {
    method: "POST",
    headers: { apikey: SB_PK, "Content-Type": "application/json" },
    body: JSON.stringify({ t: token }),
  });
  if (!rpcRes.ok) return null;
  const info = await rpcRes.json().catch(() => null);
  return info?.status ? { status: info.status, student_name: info.student, revoked: false } : null;
}

export async function handleGuardianConsentRequest(request, env, bodyOverride = null) {
  const serviceKey = String(env.SUPABASE_SERVICE_ROLE_KEY || "").trim();
  const smsStatus = getSmsConfigStatus(env);
  const url = new URL(request.url);
  const ip = request.headers.get("cf-connecting-ip") || request.headers.get("x-forwarded-for") || "anon";

  if (request.method === "GET") {
    const token = cleanToken(url.searchParams.get("token"));
    if (!token) {
      return {
        status: 400,
        body: { ok: false, configured: Boolean(serviceKey), smsConfigured: smsStatus.configured, error: "Valid consent token is required." },
      };
    }

    const authKey = serviceKey || SB_PK;
    const rpcRes = await fetch(`${SB_URL}/rest/v1/rpc/guardian_portal_overview`, {
      method: "POST",
      headers: {
        apikey: authKey,
        ...(serviceKey ? { Authorization: `Bearer ${serviceKey}` } : {}),
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ p_token: token }),
    });
    if (!rpcRes.ok) {
      const err = await rpcRes.json().catch(() => ({}));
      return {
        status: /not found/i.test(String(err?.message || "")) ? 404 : 502,
        body: { ok: false, error: err?.message || "Consent token not found." },
      };
    }
    const overview = await rpcRes.json().catch(() => null);
    if (!overview || typeof overview !== "object") {
      return { status: 404, body: { ok: false, error: "Consent token not found." } };
    }
    let maskedGuardianPhone = "";
    if (serviceKey) {
      const row = await fetchConsentRequestByToken(token, serviceKey);
      if (row?.guardian_phone) maskedGuardianPhone = maskPhone(row.guardian_phone);
    }
    return {
      status: 200,
      body: {
        ok: true,
        configured: Boolean(serviceKey),
        smsConfigured: smsStatus.configured,
        maskedGuardianPhone,
        ...overview,
      },
    };
  }

  const b = bodyOverride ?? (await request.json().catch(() => null));
  if (!b || typeof b !== "object") {
    return { status: 400, body: { ok: false, error: "Invalid request payload." } };
  }

  const action = String(b.action || "").trim();
  if (!["send_otp", "submit_consent", "portal_revoke"].includes(action)) {
    return { status: 400, body: { ok: false, error: "Unsupported guardian consent action." } };
  }

  const token = cleanToken(b.token);
  if (!token) {
    return { status: 400, body: { ok: false, error: "Valid consent token is required." } };
  }

  if (action === "portal_revoke") {
    const rl = checkSimpleRateLimit(GCONSENT_RL, `revoke:${ip}:${token}`, 6, 600000);
    if (!rl.allowed) {
      return {
        status: 429,
        headers: { "Retry-After": String(rl.retryAfterSec) },
        body: { ok: false, error: `Please wait ${rl.retryAfterSec}s before trying again.` },
      };
    }
    const reason = String(b.reason || "").trim().slice(0, 200) || "Guardian withdrew consent via Parents Portal";
    const authKey = serviceKey || SB_PK;
    const revRes = await fetch(`${SB_URL}/rest/v1/rpc/guardian_revoke_consent`, {
      method: "POST",
      headers: {
        apikey: authKey,
        ...(serviceKey ? { Authorization: `Bearer ${serviceKey}` } : {}),
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ p_token: token, p_reason: reason }),
    });
    if (!revRes.ok) {
      const err = await revRes.json().catch(() => ({}));
      return {
        status: /not found/i.test(String(err?.message || "")) ? 404 : 502,
        body: { ok: false, error: err?.message || "Could not revoke guardian consent." },
      };
    }
    return { status: 200, body: { ok: true, revoked: true } };
  }

  const reqRow = await fetchConsentRequestByToken(token, serviceKey);
  if (!reqRow) {
    return { status: 404, body: { ok: false, error: "Consent link not found or expired." } };
  }
  if (reqRow.status !== "pending" || reqRow.revoked) {
    return { status: 409, body: { ok: false, error: "This consent link is already completed or expired." } };
  }

  if (action === "send_otp") {
    if (!smsStatus.configured) {
      return { status: 503, body: { ok: false, configured: false, error: "SMS verification gateway is not configured on this server." } };
    }
    const norm = normalizePhMobileE164(b.phone);
    if (!norm.ok) {
      return { status: 400, body: { ok: false, error: norm.error } };
    }
    if (serviceKey && reqRow.student_id) {
      const stuRes = await fetch(
        `${SB_URL}/rest/v1/profiles?id=eq.${encodeURIComponent(reqRow.student_id)}&select=phone`,
        { headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` } }
      );
      const stuRows = stuRes.ok ? await stuRes.json().catch(() => []) : [];
      const stuPhone = String(stuRows?.[0]?.phone || "").trim();
      if (stuPhone && stuPhone === norm.local) {
        return {
          status: 400,
          body: { ok: false, error: "Guardian mobile number must be different from the student's own mobile number." },
        };
      }
    }

    const cooldown = checkSimpleRateLimit(GOTP_SEND_RL, `gotp:${token}:${norm.local}`, 1, 60000);
    if (!cooldown.allowed) {
      return {
        status: 429,
        headers: { "Retry-After": String(cooldown.retryAfterSec) },
        body: { ok: false, error: `Please wait ${cooldown.retryAfterSec}s before requesting another guardian code.` },
      };
    }

    const otpSecret = String(env.SMS_OTP_SECRET).trim();
    const otp = generateSixDigitOtp();
    const nonce = generateNonceHex();
    const exp = Date.now() + 10 * 60 * 1000;
    const message = `Giglet Parental Consent code: ${otp}. Enter this only if approving a minor account. Valid for 10 min.`;
    const sent = await sendRealSms({ local: norm.local, e164: norm.e164, message, env });
    if (!sent.ok) {
      return { status: 502, body: { ok: false, error: sent.error } };
    }
    const otpHash = await hmacSha256Hex(otpSecret, `gotp:${token}:${norm.local}:${nonce}:${otp}`);
    const payloadObj = { token, phone: norm.local, nonce, exp, otpHash };
    const payloadB64 = b64urlEncodeBytes(new TextEncoder().encode(JSON.stringify(payloadObj)));
    const sigHex = await hmacSha256Hex(otpSecret, payloadB64);

    return {
      status: 200,
      body: {
        ok: true,
        maskedPhone: norm.masked,
        phone: norm.local,
        expiresInSec: 600,
        cooldownSec: 60,
        challengeToken: `${payloadB64}.${sigHex}`,
      },
    };
  }

  // action === "submit_consent"
  if (!serviceKey) {
    return {
      status: 503,
      body: { ok: false, configured: false, error: "Server document storage is not configured on this host." },
    };
  }

  const rlSubmit = checkSimpleRateLimit(GCONSENT_RL, `submit:${ip}:${token}`, 6, 600000);
  if (!rlSubmit.allowed) {
    return { status: 429, body: { ok: false, error: "Too many submission attempts. Please wait a few minutes." } };
  }

  const gname = String(b.gname || "").trim().slice(0, 100);
  const rel = ALLOWED_RELATIONSHIPS.has(String(b.rel || "").trim()) ? String(b.rel || "").trim() : "Other";
  const gphoneNorm = normalizePhMobileE164(b.gphone);
  const gemail = String(b.gemail || "").trim().slice(0, 120) || null;
  const gaddr = String(b.gaddr || "").trim().slice(0, 200);
  const notes = String(b.notes || "").trim().slice(0, 500) || null;

  if (gname.length < 3 || gaddr.length < 4 || !gphoneNorm.ok) {
    return { status: 400, body: { ok: false, error: "Valid guardian name, home address, and 11-digit mobile number are required." } };
  }
  if (gemail && !/^[^@\s<>]+@[^@\s<>]+\.[^@\s<>]+$/.test(gemail)) {
    return { status: 400, body: { ok: false, error: "Please enter a valid guardian email address or leave it blank." } };
  }

  if (reqRow.student_id) {
    const stuRes = await fetch(
      `${SB_URL}/rest/v1/profiles?id=eq.${encodeURIComponent(reqRow.student_id)}&select=phone`,
      { headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` } }
    );
    const stuRows = stuRes.ok ? await stuRes.json().catch(() => []) : [];
    const stuPhone = String(stuRows?.[0]?.phone || "").trim();
    if (stuPhone && stuPhone === gphoneNorm.local) {
      return {
        status: 400,
        body: { ok: false, error: "Guardian mobile number must be different from the student's own mobile number." },
      };
    }
  }

  if (smsStatus.configured) {
    const otpSecret = String(env.SMS_OTP_SECRET).trim();
    const otpCode = String(b.otpCode || "").replace(/\D/g, "").slice(0, 6);
    const challengeToken = String(b.otpChallengeToken || "").trim();
    if (otpCode.length !== 6 || !challengeToken.includes(".")) {
      return { status: 400, body: { ok: false, error: "Verify the guardian's mobile number with the 6-digit SMS code first." } };
    }
    const [payloadB64, sigHex] = challengeToken.split(".", 2);
    const expectedSig = await hmacSha256Hex(otpSecret, payloadB64);
    if (!timingSafeHexEqual(sigHex, expectedSig)) {
      return { status: 403, body: { ok: false, error: "Invalid guardian OTP session. Request a fresh SMS code." } };
    }
    let payload = null;
    try {
      payload = JSON.parse(new TextDecoder().decode(b64urlDecodeBytes(payloadB64)));
    } catch {
      return { status: 400, body: { ok: false, error: "Corrupted guardian OTP token." } };
    }
    if (!payload || payload.token !== token || payload.phone !== gphoneNorm.local) {
      return { status: 403, body: { ok: false, error: "Guardian phone changed after OTP was sent. Request a new SMS code." } };
    }
    if (Date.now() > Number(payload.exp || 0)) {
      return { status: 400, body: { ok: false, error: "Guardian SMS code expired. Request a new code." } };
    }
    const failKey = `${token}:${payload.nonce}`;
    const fails = GOTP_FAILS.get(failKey) || [];
    const lockBefore = computePinAttemptThrottle(fails, Date.now());
    if (lockBefore.locked) {
      return { status: 429, body: { ok: false, error: "Too many wrong OTP attempts. Request a fresh SMS code." } };
    }
    const enteredHash = await hmacSha256Hex(otpSecret, `gotp:${token}:${gphoneNorm.local}:${payload.nonce}:${otpCode}`);
    if (!timingSafeHexEqual(enteredHash, String(payload.otpHash || ""))) {
      const nextFails = [...fails.filter((t) => Date.now() - t < 900000), Date.now()];
      GOTP_FAILS.set(failKey, nextFails);
      const lockAfter = computePinAttemptThrottle(nextFails, Date.now());
      return {
        status: lockAfter.locked ? 429 : 403,
        body: {
          ok: false,
          error: lockAfter.locked
            ? "Too many wrong attempts. Request a new guardian SMS code."
            : `Incorrect guardian SMS code (${lockAfter.attemptsRemaining} tries left).`,
        },
      };
    }
    GOTP_FAILS.delete(failKey);
  }

  const idDoc = decodeBase64FilePayload(b.idFile);
  if (!idDoc.ok) return { status: 400, body: { ok: false, error: `Guardian Valid ID: ${idDoc.error}` } };
  const photoDoc = decodeBase64FilePayload(b.photoFile);
  if (!photoDoc.ok) return { status: 400, body: { ok: false, error: `Guardian Photo: ${photoDoc.error}` } };
  const sigDoc = decodeBase64FilePayload(b.sigFile);
  if (!sigDoc.ok) return { status: 400, body: { ok: false, error: `Guardian Signature: ${sigDoc.error}` } };

  const stamp = Date.now();
  const [upId, upPhoto, upSig] = await Promise.all([
    uploadToStorageWithServiceKey(`guardian/${token}/id-${stamp}.${idDoc.ext}`, idDoc.bytes, idDoc.mime, serviceKey),
    uploadToStorageWithServiceKey(`guardian/${token}/photo-${stamp}.${photoDoc.ext}`, photoDoc.bytes, photoDoc.mime, serviceKey),
    uploadToStorageWithServiceKey(`guardian/${token}/sig-${stamp}.${sigDoc.ext}`, sigDoc.bytes, sigDoc.mime, serviceKey),
  ]);
  if (!upId.ok) return { status: 502, body: { ok: false, error: upId.error } };
  if (!upPhoto.ok) return { status: 502, body: { ok: false, error: upPhoto.error } };
  if (!upSig.ok) return { status: 502, body: { ok: false, error: upSig.error } };

  const rpcRes = await fetch(`${SB_URL}/rest/v1/rpc/submit_guardian_consent`, {
    method: "POST",
    headers: {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      t: token,
      gname,
      rel,
      gphone: gphoneNorm.local,
      gemail,
      gaddr,
      notes,
      idp: upId.path,
      php: upPhoto.path,
      sigp: upSig.path,
    }),
  });
  if (!rpcRes.ok) {
    const err = await rpcRes.json().catch(() => ({}));
    return { status: 400, body: { ok: false, error: err?.message || "Failed to save guardian consent." } };
  }

  return {
    status: 200,
    body: {
      ok: true,
      smsVerified: smsStatus.configured,
      status: "submitted",
    },
  };
}

export async function onRequestGet({ request, env }) {
  const res = await handleGuardianConsentRequest(request, env);
  return Response.json(res.body, { status: res.status, headers: res.headers || {} });
}

export async function onRequestPost({ request, env }) {
  const res = await handleGuardianConsentRequest(request, env);
  return Response.json(res.body, { status: res.status, headers: res.headers || {} });
}

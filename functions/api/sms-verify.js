// /api/sms-verify — Real SMS OTP delivery & cryptographic server-side verification for PH numbers.
// Supports Semaphore PH (SEMAPHORE_API_KEY), Twilio (TWILIO_*), and TextBee (TEXTBEE_*).
// Persists phone + app_state.phone_verified_at only server-side via SUPABASE_SERVICE_ROLE_KEY.
import { computePinAttemptThrottle, normalizePhMobileE164 } from "../../js/logic.js";
import { checkSimpleRateLimit } from "./gigi.js";

const SB_URL = "https://hqyasaqcvmziooegipap.supabase.co";
const SB_PK = "sb_publishable_Pl1BXfn2IXsx3pQD3Ognqg_Ezx8ZApQ";

const SMS_SEND_RL = new Map();
const SMS_VERIFY_FAILS = new Map();

function b64urlEncodeBytes(bytes) {
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function b64urlDecodeBytes(str) {
  const norm = String(str || "").replace(/-/g, "+").replace(/_/g, "/");
  const pad = norm + "=".repeat((4 - (norm.length % 4)) % 4);
  const bin = atob(pad);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function importHmacKey(secret) {
  const raw = new TextEncoder().encode(String(secret || ""));
  return crypto.subtle.importKey("raw", raw, { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}

async function hmacSha256Hex(secret, text) {
  const key = await importHmacKey(secret);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(String(text || "")));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function timingSafeHexEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length || !a) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function generateSixDigitOtp() {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return String(buf[0] % 1000000).padStart(6, "0");
}

function generateNonceHex() {
  const buf = new Uint8Array(12);
  crypto.getRandomValues(buf);
  return [...buf].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function getSmsConfigStatus(env = {}) {
  const semaphore = Boolean(String(env.SEMAPHORE_API_KEY || "").trim());
  const twilio = Boolean(
    String(env.TWILIO_ACCOUNT_SID || "").trim() &&
      String(env.TWILIO_AUTH_TOKEN || "").trim() &&
      String(env.TWILIO_PHONE_NUMBER || "").trim()
  );
  const textbee = Boolean(String(env.TEXTBEE_API_KEY || "").trim() && String(env.TEXTBEE_DEVICE_ID || "").trim());
  const hasSecret = Boolean(String(env.SMS_OTP_SECRET || "").trim());
  const hasServiceRole = Boolean(String(env.SUPABASE_SERVICE_ROLE_KEY || "").trim());
  return {
    configured: (semaphore || twilio || textbee) && hasSecret && hasServiceRole,
    hasProvider: semaphore || twilio || textbee,
    hasSecret,
    hasServiceRole,
    providers: { semaphore, twilio, textbee },
  };
}

async function sendRealSms({ local, e164, message, env }) {
  const errors = [];

  if (String(env.SEMAPHORE_API_KEY || "").trim()) {
    try {
      const params = new URLSearchParams({
        apikey: String(env.SEMAPHORE_API_KEY).trim(),
        number: local,
        message,
      });
      if (String(env.SEMAPHORE_SENDER_NAME || "").trim()) {
        params.set("sendername", String(env.SEMAPHORE_SENDER_NAME).trim());
      }
      const r = await fetch("https://api.semaphore.co/api/v4/messages", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: params.toString(),
      });
      const out = await r.json().catch(() => null);
      if (r.ok && (Array.isArray(out) || out?.message_id || out?.status)) {
        return { ok: true, provider: "semaphore" };
      }
      errors.push(`Semaphore: ${out?.message || out?.[0] || `HTTP ${r.status}`}`);
    } catch (err) {
      errors.push(`Semaphore network error: ${err?.message || err}`);
    }
  }

  if (String(env.TWILIO_ACCOUNT_SID || "").trim() && String(env.TWILIO_AUTH_TOKEN || "").trim() && String(env.TWILIO_PHONE_NUMBER || "").trim()) {
    try {
      const sid = String(env.TWILIO_ACCOUNT_SID).trim();
      const tok = String(env.TWILIO_AUTH_TOKEN).trim();
      const auth = btoa(`${sid}:${tok}`);
      const params = new URLSearchParams({
        To: e164,
        From: String(env.TWILIO_PHONE_NUMBER).trim(),
        Body: message,
      });
      const r = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(sid)}/Messages.json`, {
        method: "POST",
        headers: {
          Authorization: `Basic ${auth}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: params.toString(),
      });
      const out = await r.json().catch(() => ({}));
      if (r.ok && out?.sid) {
        return { ok: true, provider: "twilio" };
      }
      errors.push(`Twilio: ${out?.message || `HTTP ${r.status}`}`);
    } catch (err) {
      errors.push(`Twilio network error: ${err?.message || err}`);
    }
  }

  if (String(env.TEXTBEE_API_KEY || "").trim() && String(env.TEXTBEE_DEVICE_ID || "").trim()) {
    try {
      const devId = String(env.TEXTBEE_DEVICE_ID).trim();
      const r = await fetch(`https://api.textbee.dev/api/v1/gateway/devices/${encodeURIComponent(devId)}/send-sms`, {
        method: "POST",
        headers: {
          "x-api-key": String(env.TEXTBEE_API_KEY).trim(),
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          recipients: [e164],
          message,
        }),
      });
      const out = await r.json().catch(() => ({}));
      if (r.ok) {
        return { ok: true, provider: "textbee" };
      }
      errors.push(`TextBee: ${out?.message || out?.error || `HTTP ${r.status}`}`);
    } catch (err) {
      errors.push(`TextBee network error: ${err?.message || err}`);
    }
  }

  return { ok: false, error: errors.join(" | ") || "SMS gateway delivery failed." };
}

async function verifySessionUser(authHeader) {
  const auth = String(authHeader || "");
  if (!auth.startsWith("Bearer ")) return null;
  const token = auth.slice(7).trim();
  if (!token) return null;
  const uRes = await fetch(`${SB_URL}/auth/v1/user`, {
    headers: { apikey: SB_PK, Authorization: `Bearer ${token}` },
  });
  if (!uRes.ok) return null;
  const user = await uRes.json().catch(() => null);
  return user?.id ? { token, user } : null;
}

export async function handleSmsVerifyRequest(request, env, bodyOverride = null) {
  const status = getSmsConfigStatus(env);
  if (request.method === "GET") {
    return { status: 200, body: { ok: true, ...status } };
  }

  const session = await verifySessionUser(request.headers.get("authorization"));
  if (!session) {
    return { status: 401, body: { ok: false, error: "Sign in required to verify mobile number." } };
  }

  const b = bodyOverride ?? (await request.json().catch(() => null));
  if (!b || typeof b !== "object") {
    return { status: 400, body: { ok: false, error: "Invalid request payload." } };
  }

  const action = String(b.action || "").trim();
  if (!["send", "verify"].includes(action)) {
    return { status: 400, body: { ok: false, error: "Unsupported SMS verification action." } };
  }

  const norm = normalizePhMobileE164(b.phone);
  if (!norm.ok) {
    return { status: 400, body: { ok: false, error: norm.error } };
  }

  if (!status.configured) {
    const missing = [];
    if (!status.hasProvider) missing.push("SEMAPHORE_API_KEY (or TWILIO_* / TEXTBEE_*)");
    if (!status.hasSecret) missing.push("SMS_OTP_SECRET");
    if (!status.hasServiceRole) missing.push("SUPABASE_SERVICE_ROLE_KEY");
    return {
      status: 503,
      body: {
        ok: false,
        configured: false,
        error: `Real SMS OTP is not yet configured on this server (missing ${missing.join(", ")}).`,
      },
    };
  }

  const otpSecret = String(env.SMS_OTP_SECRET).trim();
  const serviceKey = String(env.SUPABASE_SERVICE_ROLE_KEY).trim();

  if (action === "send") {
    const cooldown = checkSimpleRateLimit(SMS_SEND_RL, `${session.user.id}:${norm.local}`, 1, 60000);
    if (!cooldown.allowed) {
      return {
        status: 429,
        headers: { "Retry-After": String(cooldown.retryAfterSec) },
        body: { ok: false, error: `Please wait ${cooldown.retryAfterSec}s before requesting another SMS code.` },
      };
    }

    const otp = generateSixDigitOtp();
    const nonce = generateNonceHex();
    const exp = Date.now() + 10 * 60 * 1000;
    const message = `Your Giglet verification code is ${otp}. Valid for 10 minutes. Never share this code with anyone.`;
    const sent = await sendRealSms({ local: norm.local, e164: norm.e164, message, env });
    if (!sent.ok) {
      return { status: 502, body: { ok: false, error: sent.error } };
    }

    const otpHash = await hmacSha256Hex(otpSecret, `${session.user.id}:${norm.local}:${nonce}:${otp}`);
    const payloadObj = { uid: session.user.id, phone: norm.local, nonce, exp, otpHash };
    const payloadB64 = b64urlEncodeBytes(new TextEncoder().encode(JSON.stringify(payloadObj)));
    const sigHex = await hmacSha256Hex(otpSecret, payloadB64);

    return {
      status: 200,
      body: {
        ok: true,
        provider: sent.provider,
        maskedPhone: norm.masked,
        phone: norm.local,
        expiresInSec: 600,
        cooldownSec: 60,
        challengeToken: `${payloadB64}.${sigHex}`,
      },
    };
  }

  // action === "verify"
  const entered = String(b.code || "").replace(/\D/g, "").slice(0, 6);
  const challengeToken = String(b.challengeToken || "").trim();
  if (entered.length !== 6 || !challengeToken.includes(".")) {
    return { status: 400, body: { ok: false, error: "Enter the 6-digit SMS code sent to your mobile number." } };
  }

  const [payloadB64, sigHex] = challengeToken.split(".", 2);
  const expectedSig = await hmacSha256Hex(otpSecret, payloadB64);
  if (!timingSafeHexEqual(sigHex, expectedSig)) {
    return { status: 403, body: { ok: false, error: "Invalid verification session. Request a new SMS code." } };
  }

  let payload = null;
  try {
    payload = JSON.parse(new TextDecoder().decode(b64urlDecodeBytes(payloadB64)));
  } catch {
    return { status: 400, body: { ok: false, error: "Corrupted verification token. Request a new SMS code." } };
  }

  if (!payload || payload.uid !== session.user.id || payload.phone !== norm.local) {
    return { status: 403, body: { ok: false, error: "Phone number or account mismatch. Request a new SMS code." } };
  }
  if (Date.now() > Number(payload.exp || 0)) {
    return { status: 400, body: { ok: false, error: "This verification code has expired. Tap Resend SMS Code." } };
  }

  const failKey = `${session.user.id}:${payload.nonce}`;
  const fails = SMS_VERIFY_FAILS.get(failKey) || [];
  const lockBefore = computePinAttemptThrottle(fails, Date.now());
  if (lockBefore.locked) {
    return { status: 429, body: { ok: false, error: "Too many wrong OTP attempts. Request a fresh SMS code." } };
  }

  const enteredHash = await hmacSha256Hex(otpSecret, `${session.user.id}:${norm.local}:${payload.nonce}:${entered}`);
  if (!timingSafeHexEqual(enteredHash, String(payload.otpHash || ""))) {
    const nextFails = [...fails.filter((t) => Date.now() - t < 900000), Date.now()];
    SMS_VERIFY_FAILS.set(failKey, nextFails);
    const lockAfter = computePinAttemptThrottle(nextFails, Date.now());
    return {
      status: lockAfter.locked ? 429 : 403,
      body: {
        ok: false,
        error: lockAfter.locked
          ? "Too many wrong attempts. Request a new SMS code."
          : `Incorrect 6-digit code (${lockAfter.attemptsRemaining} tries left).`,
      },
    };
  }
  SMS_VERIFY_FAILS.delete(failKey);

  // Persist verified phone + phone_verified_at using Service Role (bypasses browser-tamper trigger)
  const profRes = await fetch(
    `${SB_URL}/rest/v1/profiles?id=eq.${encodeURIComponent(session.user.id)}&select=id,app_state`,
    { headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` } }
  );
  if (!profRes.ok) {
    return { status: 502, body: { ok: false, error: "Could not read profile to finalize phone verification." } };
  }
  const profRows = await profRes.json().catch(() => []);
  const curProf = Array.isArray(profRows) ? profRows[0] : null;
  if (!curProf) {
    return { status: 404, body: { ok: false, error: "Profile not found." } };
  }

  const verifiedAt = new Date().toISOString();
  const nextAppState = { ...(curProf.app_state || {}), phone_verified_at: verifiedAt };
  const upRes = await fetch(
    `${SB_URL}/rest/v1/profiles?id=eq.${encodeURIComponent(session.user.id)}`,
    {
      method: "PATCH",
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        "Content-Type": "application/json",
        Prefer: "return=minimal",
      },
      body: JSON.stringify({ phone: norm.local, app_state: nextAppState }),
    }
  );
  if (!upRes.ok) {
    const upErr = await upRes.json().catch(() => ({}));
    return { status: 502, body: { ok: false, error: upErr?.message || "Failed to save phone verification status." } };
  }

  return {
    status: 200,
    body: {
      ok: true,
      phone: norm.local,
      maskedPhone: norm.masked,
      verifiedAt,
    },
  };
}

export async function onRequestGet({ request, env }) {
  const res = await handleSmsVerifyRequest(request, env);
  return Response.json(res.body, { status: res.status, headers: res.headers || {} });
}

export async function onRequestPost({ request, env }) {
  const res = await handleSmsVerifyRequest(request, env);
  return Response.json(res.body, { status: res.status, headers: res.headers || {} });
}

// /api/auth-email — Reliable signup confirmation, resend confirmation, and password recovery delivery.
// Generates single-use auth links via Supabase Admin Auth API (SUPABASE_SERVICE_ROLE_KEY)
// and delivers branded Giglet emails through Brevo / Resend, bypassing Supabase default 2/hr SMTP 429 limits.
import {
  ageOf,
  buildAuthEmailTemplates,
  escapeHtmlText,
  normalizeEmailBranding,
  parseMailFrom,
} from "../../js/logic.js";
import { isTrustedGigletOrigin } from "../_cors.js";
import { checkSimpleRateLimit } from "./gigi.js";
import { sendEmailViaProvider } from "./notify.js";

const SB_URL = "https://hqyasaqcvmziooegipap.supabase.co";
const AUTH_EMAIL_RL = new Map();
const U15_SIGNUP_LOCK = new Map();

async function verifyTurnstileToken(token, ip, secret) {
  if (!secret) return { ok: true };
  const clean = String(token || "").trim();
  if (!clean) {
    return { ok: false, error: "Please complete the Cloudflare Turnstile verification check." };
  }
  try {
    const body = new URLSearchParams({
      secret,
      response: clean,
    });
    if (ip && ip !== "anon") body.set("remoteip", String(ip).split(",")[0].trim());
    const r = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: body.toString(),
    });
    const out = await r.json().catch(() => ({}));
    if (!r.ok || !out?.success) {
      return { ok: false, error: "Human verification failed or expired. Please try the Turnstile check again." };
    }
    return { ok: true };
  } catch {
    return { ok: false, error: "Could not verify Turnstile token right now. Please try again." };
  }
}

function sanitizeRedirectUrl(rawUrl, fallbackOrigin) {
  const fallback = String(fallbackOrigin || "https://giglet.site").replace(/\/+$/, "");
  const raw = String(rawUrl || "").trim();
  if (!raw) return `${fallback}/`;
  try {
    const u = new URL(raw, fallback);
    if (isTrustedGigletOrigin(u.origin) || u.origin === fallback) {
      return `${u.origin}${u.pathname || "/"}`;
    }
  } catch {}
  return `${fallback}/`;
}

function renderActionEmailHtml(templateKey, email, actionLink, site, rawBranding = null) {
  const branding = normalizeEmailBranding({ ...(rawBranding || {}), siteUrl: site });
  const tpls = buildAuthEmailTemplates(site, branding);
  const picked = tpls[templateKey] || tpls.confirmSignup;
  const safeEmail = escapeHtmlText(email);
  const safeLink = escapeHtmlText(actionLink);
  const html = picked.html
    .replace(/\{\{\s*\.ConfirmationURL\s*\}\}/g, safeLink)
    .replace(/\{\{\s*\.Email\s*\}\}/g, safeEmail)
    .replace(/\{\{\s*\.NewEmail\s*\}\}/g, safeEmail);
  return {
    subject: picked.subject,
    html,
    senderName: branding.senderName,
    senderEmail: branding.senderEmail,
  };
}

async function findAuthUserByEmail(email, serviceKey) {
  const target = String(email || "").trim().toLowerCase();
  const r = await fetch(
    `${SB_URL}/auth/v1/admin/users?filter=${encodeURIComponent(target)}&page=1&per_page=20`,
    {
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
      },
    }
  );
  if (!r.ok) return null;
  const out = await r.json().catch(() => ({}));
  const users = Array.isArray(out?.users) ? out.users : [];
  return users.find((u) => String(u?.email || "").trim().toLowerCase() === target) || null;
}

export async function handleAuthEmailRequest(request, env, bodyOverride = null) {
  const b = bodyOverride ?? (await request.json().catch(() => null));
  if (!b || typeof b !== "object") {
    return { status: 400, body: { ok: false, error: "Invalid request payload." } };
  }
  const action = String(b.action || "").trim();
  const ip = request.headers.get("cf-connecting-ip") || request.headers.get("x-forwarded-for") || "anon";
  const tsSecret = String(env.TURNSTILE_SECRET_KEY || "").trim();

  if (action === "verify_turnstile") {
    const rlTs = checkSimpleRateLimit(AUTH_EMAIL_RL, `${ip}:turnstile`, 20, 600000);
    if (!rlTs.allowed) {
      return {
        status: 429,
        headers: { "Retry-After": String(rlTs.retryAfterSec) },
        body: { ok: false, error: `Too many verification checks. Try again in ${Math.ceil(rlTs.retryAfterSec / 60)} min.` },
      };
    }
    if (!tsSecret) {
      return { status: 200, body: { ok: true, enforced: false } };
    }
    const tsCheck = await verifyTurnstileToken(b.turnstileToken, ip, tsSecret);
    if (!tsCheck.ok) {
      return { status: 403, body: { ok: false, enforced: true, error: tsCheck.error } };
    }
    return { status: 200, body: { ok: true, enforced: true } };
  }

  if (!["signup_confirm", "resend_confirm", "reset_password"].includes(action)) {
    return { status: 400, body: { ok: false, error: "Unsupported auth email action." } };
  }

  const email = String(b.email || "").trim().toLowerCase();
  if (!/^[^@\s<>]+@[^@\s<>]+\.[^@\s<>]+$/.test(email)) {
    return { status: 400, body: { ok: false, error: "Please enter a valid email address." } };
  }

  if (tsSecret) {
    const tsCheck = await verifyTurnstileToken(b.turnstileToken, ip, tsSecret);
    if (!tsCheck.ok) {
      return { status: 403, body: { ok: false, error: tsCheck.error } };
    }
  }

  const rl = checkSimpleRateLimit(AUTH_EMAIL_RL, `${ip}:${email}:${action}`, 5, 600000);
  if (!rl.allowed) {
    return {
      status: 429,
      headers: { "Retry-After": String(rl.retryAfterSec) },
      body: { ok: false, error: `Too many verification email requests. Try again in ${Math.ceil(rl.retryAfterSec / 60)} min.` },
    };
  }

  if (action === "signup_confirm") {
    const u15Until = Number(U15_SIGNUP_LOCK.get(ip) || 0);
    if (u15Until > Date.now()) {
      return {
        status: 403,
        body: { ok: false, error: "Registration from this network is temporarily blocked under RA 9231 (minimum age 15)." },
      };
    }
    const rawMetaCheck = b.userMetadata && typeof b.userMetadata === "object" ? b.userMetadata : {};
    if (rawMetaCheck.role !== "employer" && rawMetaCheck.birthdate) {
      const birthAge = ageOf(String(rawMetaCheck.birthdate));
      if (birthAge != null && birthAge < 15) {
        U15_SIGNUP_LOCK.set(ip, Date.now() + 24 * 60 * 60 * 1000);
        return {
          status: 403,
          body: { ok: false, error: "Giglet is strictly for ages 15 and up (RA 9231)." },
        };
      }
    }
  }

  const serviceKey = String(env.SUPABASE_SERVICE_ROLE_KEY || "").trim();
  const hasFrom = Boolean(parseMailFrom(env.MAIL_FROM).email);
  const hasMailer = hasFrom && (Boolean(String(env.BREVO_API_KEY || "").trim()) || Boolean(String(env.RESEND_API_KEY || "").trim()));
  if (!serviceKey || !hasMailer) {
    return {
      status: 503,
      body: {
        ok: false,
        configured: false,
        fallbackRequired: true,
        error: "Dedicated email recovery is not configured on this host yet.",
      },
    };
  }

  const reqOrigin = new URL(request.url).origin;
  const site = env.SITE_URL || reqOrigin || "https://giglet.site";
  const safeRedirect = sanitizeRedirectUrl(b.redirectTo, site);

  if (action === "signup_confirm") {
    const password = String(b.password || "");
    if (password.length < 8) {
      return { status: 400, body: { ok: false, error: "Password must be at least 8 characters." } };
    }
    const existing = await findAuthUserByEmail(email, serviceKey);
    if (existing) {
      if (existing.email_confirmed_at) {
        return {
          status: 409,
          body: { ok: false, error: "An account with this verified email already exists. Please log in or reset your password." },
        };
      }
      // Unconfirmed duplicate signup: refresh confirmation via magiclink to confirm their inbox cleanly
      const genRes = await fetch(`${SB_URL}/auth/v1/admin/generate_link`, {
        method: "POST",
        headers: {
          apikey: serviceKey,
          Authorization: `Bearer ${serviceKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          type: "magiclink",
          email,
          options: { redirect_to: safeRedirect },
        }),
      });
      const genJson = await genRes.json().catch(() => ({}));
      const actionLink = genJson?.action_link || genJson?.properties?.action_link || "";
      if (!genRes.ok || !actionLink) {
        return { status: 502, body: { ok: false, error: genJson?.msg || genJson?.message || "Could not generate confirmation link." } };
      }
      const rendered = renderActionEmailHtml("confirmSignup", email, actionLink, site, b.branding);
      const sent = await sendEmailViaProvider({
        to: email,
        subject: rendered.subject,
        html: rendered.html,
        text: `Confirm your Giglet account: ${actionLink}`,
        replyTo: rendered.senderEmail,
        senderName: rendered.senderName,
        env,
      });
      if (!sent.ok) {
        return { status: sent.statusCode || 502, body: { ok: false, error: sent.error } };
      }
      return { status: 200, body: { ok: true, provider: sent.provider, status: "sent" } };
    }

    const rawMeta = b.userMetadata && typeof b.userMetadata === "object" ? b.userMetadata : {};
    const safeRole = rawMeta.role === "employer" ? "employer" : "student";
    const userMetadata = {
      role: safeRole,
      full_name: String(rawMeta.full_name || "").trim().slice(0, 100),
      business_name: safeRole === "employer" ? String(rawMeta.business_name || "").trim().slice(0, 120) : null,
      birthdate: safeRole === "student" ? String(rawMeta.birthdate || "").trim().slice(0, 20) || null : null,
      municipality: String(rawMeta.municipality || "").trim().slice(0, 80) || null,
      school: String(rawMeta.school || "").trim().slice(0, 120) || null,
      phone: String(rawMeta.phone || "").trim().slice(0, 30) || null,
      emergency_contact: String(rawMeta.emergency_contact || "").trim().slice(0, 100) || null,
      emergency_phone: String(rawMeta.emergency_phone || "").trim().slice(0, 30) || null,
      guardian_name: String(rawMeta.guardian_name || "").trim().slice(0, 100) || null,
      guardian_phone: String(rawMeta.guardian_phone || "").trim().slice(0, 30) || null,
    };

    const genRes = await fetch(`${SB_URL}/auth/v1/admin/generate_link`, {
      method: "POST",
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        type: "signup",
        email,
        password,
        data: userMetadata,
        options: { redirect_to: safeRedirect },
      }),
    });
    const genJson = await genRes.json().catch(() => ({}));
    const actionLink = genJson?.action_link || genJson?.properties?.action_link || "";
    if (!genRes.ok || !actionLink) {
      return {
        status: genRes.status === 422 ? 400 : 502,
        body: { ok: false, error: genJson?.msg || genJson?.message || "Failed to register account and generate verification email." },
      };
    }

    const rendered = renderActionEmailHtml("confirmSignup", email, actionLink, site, b.branding);
    const sent = await sendEmailViaProvider({
      to: email,
      subject: rendered.subject,
      html: rendered.html,
      text: `Confirm your Giglet account: ${actionLink}`,
      replyTo: rendered.senderEmail,
      senderName: rendered.senderName,
      env,
    });
    if (!sent.ok) {
      return { status: sent.statusCode || 502, body: { ok: false, error: sent.error } };
    }
    return { status: 200, body: { ok: true, provider: sent.provider, status: "sent" } };
  }

  if (action === "resend_confirm") {
    const existing = await findAuthUserByEmail(email, serviceKey);
    if (!existing || existing.email_confirmed_at) {
      // Do not enumerate accounts or create phantom users on resend
      return {
        status: 200,
        body: {
          ok: true,
          status: "queued",
          message: "If an unconfirmed account exists for this email, a confirmation link has been sent.",
        },
      };
    }
    const genRes = await fetch(`${SB_URL}/auth/v1/admin/generate_link`, {
      method: "POST",
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        type: "magiclink",
        email,
        options: { redirect_to: safeRedirect },
      }),
    });
    const genJson = await genRes.json().catch(() => ({}));
    const actionLink = genJson?.action_link || genJson?.properties?.action_link || "";
    if (!genRes.ok || !actionLink) {
      return { status: 502, body: { ok: false, error: genJson?.msg || genJson?.message || "Could not generate confirmation link." } };
    }
    const rendered = renderActionEmailHtml("confirmSignup", email, actionLink, site, b.branding);
    const sent = await sendEmailViaProvider({
      to: email,
      subject: rendered.subject,
      html: rendered.html,
      text: `Confirm your Giglet account: ${actionLink}`,
      replyTo: rendered.senderEmail,
      senderName: rendered.senderName,
      env,
    });
    if (!sent.ok) {
      return { status: sent.statusCode || 502, body: { ok: false, error: sent.error } };
    }
    return { status: 200, body: { ok: true, provider: sent.provider, status: "sent" } };
  }

  // action === "reset_password"
  const genRes = await fetch(`${SB_URL}/auth/v1/admin/generate_link`, {
    method: "POST",
    headers: {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      type: "recovery",
      email,
      options: { redirect_to: safeRedirect },
    }),
  });
  const genJson = await genRes.json().catch(() => ({}));
  const actionLink = genJson?.action_link || genJson?.properties?.action_link || "";
  if (!genRes.ok || !actionLink) {
    // Non-enumerating generic success if user does not exist
    if (genRes.status === 404 || /not\s*found/i.test(String(genJson?.msg || genJson?.message || ""))) {
      return {
        status: 200,
        body: { ok: true, status: "sent", message: "If that email has an account, a reset link is on its way." },
      };
    }
    return { status: 502, body: { ok: false, error: genJson?.msg || genJson?.message || "Could not prepare reset email." } };
  }

  const rendered = renderActionEmailHtml("resetPassword", email, actionLink, site, b.branding);
  const sent = await sendEmailViaProvider({
    to: email,
    subject: rendered.subject,
    html: rendered.html,
    text: `Reset your Giglet password: ${actionLink}`,
    replyTo: rendered.senderEmail,
    senderName: rendered.senderName,
    env,
  });
  if (!sent.ok) {
    return { status: sent.statusCode || 502, body: { ok: false, error: sent.error } };
  }
  return {
    status: 200,
    body: {
      ok: true,
      provider: sent.provider,
      status: "sent",
      message: "If that email has an account, a reset link is on its way.",
    },
  };
}

export async function onRequestGet({ env }) {
  const hasFrom = Boolean(parseMailFrom(env.MAIL_FROM).email);
  const hasMailer = hasFrom && (Boolean(String(env.BREVO_API_KEY || "").trim()) || Boolean(String(env.RESEND_API_KEY || "").trim()));
  const hasServiceRole = Boolean(String(env.SUPABASE_SERVICE_ROLE_KEY || "").trim());
  return Response.json({
    ok: true,
    configured: hasMailer && hasServiceRole,
    turnstileSiteKey: String(env.TURNSTILE_SITE_KEY || "").trim() || "",
  });
}

export async function onRequestPost({ request, env }) {
  const res = await handleAuthEmailRequest(request, env);
  return Response.json(res.body, { status: res.status, headers: res.headers || {} });
}

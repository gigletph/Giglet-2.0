// POST /api/notify : called by Supabase pg_net trigger or verified Admin Email Branding Studio test send.
// Sends a formal, customizable Giglet Official email through Brevo. Needs env: NOTIFY_SECRET, BREVO_API_KEY, MAIL_FROM. Optional: SITE_URL.
import { buildAuthEmailTemplates, buildBrandedNotificationEmailHtml, normalizeEmailBranding } from "../../js/logic.js";

export { buildAuthEmailTemplates };

const SB_URL = "https://hqyasaqcvmziooegipap.supabase.co";
const SB_PK = "sb_publishable_Pl1BXfn2IXsx3pQD3Ognqg_Ezx8ZApQ";

export function buildNotifyEmailHtml(body, site = "https://giglet.site", opts = {}, branding = null) {
  return buildBrandedNotificationEmailHtml(body, site, opts, branding);
}

function sameSecret(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || !a || !b) return false;
  const max = Math.max(a.length, b.length);
  let diff = a.length ^ b.length;
  for (let i = 0; i < max; i++) {
    diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  }
  return diff === 0;
}

async function verifyAdminBearer(authHeader) {
  const auth = String(authHeader || "");
  if (!auth.startsWith("Bearer ")) return false;
  const token = auth.slice(7).trim();
  if (!token) return false;
  try {
    const uRes = await fetch(`${SB_URL}/auth/v1/user`, {
      headers: { apikey: SB_PK, Authorization: `Bearer ${token}` },
    });
    if (!uRes.ok) return false;
    const user = await uRes.json();
    if (!user?.id) return false;
    const pRes = await fetch(
      `${SB_URL}/rest/v1/profiles?id=eq.${encodeURIComponent(user.id)}&select=role`,
      { headers: { apikey: SB_PK, Authorization: `Bearer ${token}` } }
    );
    if (!pRes.ok) return false;
    const profs = await pRes.json();
    return Array.isArray(profs) && profs[0]?.role === "admin";
  } catch {
    return false;
  }
}

export async function onRequestGet({ env }) {
  const configured = !!(env.BREVO_API_KEY && env.MAIL_FROM);
  return new Response(JSON.stringify({ ok: true, configured }), {
    status: 200,
    headers: { "content-type": "application/json" },
  });
}

export async function onRequestPost({ request, env }) {
  const hasSecret = sameSecret(request.headers.get("x-secret") || "", env.NOTIFY_SECRET || "");
  const isAdmin = hasSecret ? false : await verifyAdminBearer(request.headers.get("authorization"));
  if (!hasSecret && !isAdmin) {
    return new Response(JSON.stringify({ ok: false, error: "Unauthorized" }), {
      status: 401,
      headers: { "content-type": "application/json" },
    });
  }
  if (!env.BREVO_API_KEY || !env.MAIL_FROM) {
    return new Response(
      JSON.stringify({ ok: false, configured: false, error: "Email is not configured on this host (set BREVO_API_KEY and MAIL_FROM)." }),
      { status: 503, headers: { "content-type": "application/json" } }
    );
  }
  const b = await request.json().catch(() => null);
  if (!b || !b.to || !b.body || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(b.to)) {
    return new Response(JSON.stringify({ ok: false, error: "Valid recipient email and body are required." }), {
      status: 400,
      headers: { "content-type": "application/json" },
    });
  }
  const site = env.SITE_URL || new URL(request.url).origin;
  const branding = b.branding && typeof b.branding === "object" ? normalizeEmailBranding({ ...b.branding, siteUrl: site }) : null;
  const senderName = branding?.senderName || "Giglet Official";
  const html = buildNotifyEmailHtml(
    b.body,
    site,
    {
      badge: b.badge,
      heading: b.heading,
      ctaText: b.ctaText,
      ctaUrl: b.ctaUrl,
      ref: b.ref,
      logoUrl: b.logoUrl,
    },
    branding
  );
  const r = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: { "api-key": env.BREVO_API_KEY, "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify({
      sender: { name: senderName, email: env.MAIL_FROM },
      to: [{ email: b.to }],
      subject: String(b.subject || `${senderName}: ${String(b.body).slice(0, 68)}`),
      htmlContent: html,
    }),
  });
  return new Response(JSON.stringify({ ok: r.ok, status: r.ok ? "sent" : "failed" }), {
    status: r.ok ? 200 : 502,
    headers: { "content-type": "application/json" },
  });
}

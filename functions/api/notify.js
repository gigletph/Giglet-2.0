// POST /api/notify : called by your Supabase database (pg_net) whenever a notification is created.
// Sends a styled Giglet Official email through Brevo. Needs env: NOTIFY_SECRET, BREVO_API_KEY, MAIL_FROM. Optional: SITE_URL.
const esc = (s) =>
  String(s || "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

function cleanSiteUrl(site) {
  const raw = String(site || "https://giglet.site").trim().replace(/\/+$/, "");
  return /^https?:\/\//i.test(raw) ? raw : "https://giglet.site";
}

export function buildNotifyEmailHtml(body, site = "https://giglet.site", opts = {}) {
  const baseUrl = cleanSiteUrl(site);
  const logoUrl = `${baseUrl}/assets/gigi-logo.png`;
  const badge = String(opts.badge || "Official Pond Dispatch");
  const heading = String(opts.heading || "Account & Gig Update");
  const ctaText = String(opts.ctaText || "Open Giglet Dashboard");
  const ctaUrl = /^https?:\/\/|^\//i.test(String(opts.ctaUrl || ""))
    ? (String(opts.ctaUrl).startsWith("http") ? String(opts.ctaUrl) : `${baseUrl}${opts.ctaUrl}`)
    : `${baseUrl}/notifications`;
  const refCode = String(opts.ref || `GIG-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}`);

  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:28px 14px;background:#EEF3EB;font-family:'Plus Jakarta Sans','Segoe UI',Arial,sans-serif;color:#14281D;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;margin:0 auto;background:#FFFFFF;border:2px solid #C8D7C4;border-radius:22px;overflow:hidden;box-shadow:0 10px 28px rgba(20,40,29,0.08);">
    <tr>
      <td style="background:#1B462B;padding:22px 26px;color:#FFFFFF;border-bottom:4px solid #F6C453;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
          <tr>
            <td style="width:52px;vertical-align:middle;">
              <img src="${esc(logoUrl)}" alt="Giglet" width="46" height="46" style="display:block;width:46px;height:46px;border-radius:14px;background:#FFFFFF;border:2px solid #F6C453;object-fit:cover;">
            </td>
            <td style="padding-left:14px;vertical-align:middle;">
              <div style="font-size:21px;font-weight:800;letter-spacing:-0.3px;line-height:1.15;color:#FFFFFF;">Giglet Official</div>
              <div style="font-size:12px;color:#D6E6D4;margin-top:2px;">Small Gigs. Big Opportunities. · South Cotabato, Philippines</div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
    <tr>
      <td style="padding:26px;">
        <div style="display:inline-block;background:#E5F0E1;color:#1B462B;border:1px solid #BCD2B6;font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:0.6px;padding:5px 12px;border-radius:99px;margin-bottom:14px;">${esc(badge)}</div>
        <h1 style="margin:0 0 12px;font-size:20px;line-height:1.3;color:#14281D;">${esc(heading)}</h1>
        <div style="background:#F7FAF5;border:1.5px solid #D5E2D1;border-radius:14px;padding:16px 18px;margin:0 0 22px;font-size:15px;line-height:1.65;color:#1F3327;">
          ${esc(body)}
        </div>
        <table role="presentation" cellspacing="0" cellpadding="0" style="margin:0 0 22px;">
          <tr>
            <td>
              <a href="${esc(ctaUrl)}" style="display:inline-block;background:#F6C453;color:#14281D;border:2px solid #14281D;padding:13px 26px;border-radius:99px;text-decoration:none;font-weight:800;font-size:15px;">${esc(ctaText)} →</a>
            </td>
          </tr>
        </table>
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#F8F9F6;border-radius:12px;padding:12px 14px;margin-bottom:18px;font-size:12px;color:#4C6152;">
          <tr>
            <td><strong>Verification Reference:</strong> ${esc(refCode)}</td>
            <td align="right"><strong>Official Domain:</strong> giglet.site</td>
          </tr>
        </table>
        <hr style="border:0;border-top:1px dashed #C8D7C4;margin:18px 0;">
        <p style="margin:0 0 6px;font-size:12px;line-height:1.55;color:#55695A;">
          <strong>Security &amp; Privacy Notice (RA 10173):</strong> Giglet will never ask for your password, OTP, or cash deposits via email. Always verify links open <strong>https://giglet.site</strong>.
        </p>
        <p style="margin:0;font-size:12px;line-height:1.55;color:#55695A;">
          Need help? Visit <a href="${esc(baseUrl)}/contact" style="color:#1B462B;font-weight:700;">giglet.site/contact</a> or manage alerts inside your Giglet menu.
        </p>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

import { buildAuthEmailTemplates } from "../../js/logic.js";
export { buildAuthEmailTemplates };

function sameSecret(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || !a || !b) return false;
  const max = Math.max(a.length, b.length);
  let diff = a.length ^ b.length;
  for (let i = 0; i < max; i++) {
    diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  }
  return diff === 0;
}

export async function onRequestPost({ request, env }) {
  if (!sameSecret(request.headers.get("x-secret") || "", env.NOTIFY_SECRET || "")) return new Response("Unauthorized", { status: 401 });
  if (!env.BREVO_API_KEY || !env.MAIL_FROM) return new Response("Email is not configured", { status: 503 });
  const b = await request.json().catch(() => null);
  if (!b || !b.to || !b.body || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(b.to)) return new Response("Bad request", { status: 400 });
  const site = env.SITE_URL || new URL(request.url).origin;
  const html = buildNotifyEmailHtml(b.body, site, {
    badge: b.badge,
    heading: b.heading,
    ctaText: b.ctaText,
    ctaUrl: b.ctaUrl,
    ref: b.ref,
  });
  const r = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: { "api-key": env.BREVO_API_KEY, "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify({
      sender: { name: "Giglet Official", email: env.MAIL_FROM },
      to: [{ email: b.to }],
      subject: String(b.subject || ("Giglet Official: " + String(b.body).slice(0, 68))),
      htmlContent: html,
    }),
  });
  return new Response(r.ok ? "sent" : "failed", { status: r.ok ? 200 : 502 });
}


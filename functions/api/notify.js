// POST /api/notify : called by your Supabase database (pg_net) whenever a notification is created.
// Sends a styled Giglet email through Brevo. Needs env: NOTIFY_SECRET, BREVO_API_KEY, MAIL_FROM. Optional: SITE_URL.
const esc = (s) =>
  String(s || "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

export function buildNotifyEmailHtml(body, site) {
  return `<!DOCTYPE html>
<html lang="en">
<body style="margin:0;padding:24px 12px;background:#F7F5EE;font-family:'Nunito',Arial,sans-serif;color:#1f2b1d;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;margin:0 auto;background:#ffffff;border:2px solid #c7d3c1;border-radius:20px;overflow:hidden;">
    <tr>
      <td style="background:#456B50;padding:20px 24px;color:#ffffff;">
        <table role="presentation" cellspacing="0" cellpadding="0">
          <tr>
            <td style="width:44px;height:44px;background:#8DAF83;border:2px solid #1f2b1d;border-radius:14px;text-align:center;vertical-align:middle;font-size:22px;">🐸</td>
            <td style="padding-left:12px;">
              <div style="font-size:22px;font-weight:800;line-height:1.1;letter-spacing:-0.3px;">Giglet</div>
              <div style="font-size:12px;opacity:0.9;">Small gigs. Big opportunities. · South Cotabato</div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
    <tr>
      <td style="padding:24px;">
        <div style="display:inline-block;background:#DDE8D3;color:#2f4f38;font-size:12px;font-weight:800;padding:4px 12px;border-radius:99px;margin-bottom:12px;">🐸 Pond Update</div>
        <p style="margin:0 0 18px;font-size:16px;line-height:1.6;color:#1f2b1d;">${esc(body)}</p>
        <p style="margin:0 0 22px;">
          <a href="${esc(site)}/#notifications" style="display:inline-block;background:#F6C453;color:#1f2b1d;border:2px solid #1f2b1d;padding:12px 24px;border-radius:99px;text-decoration:none;font-weight:800;font-size:15px;">Open Giglet →</a>
        </p>
        <hr style="border:0;border-top:1px dashed #c7d3c1;margin:18px 0;">
        <p style="margin:0;font-size:12px;line-height:1.5;color:#586953;">
          You received this update because Giglet email alerts are enabled for your account. Manage preferences anytime in your Giglet menu.
        </p>
      </td>
    </tr>
  </table>
</body>
</html>`;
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

export async function onRequestPost({ request, env }) {
  if (!sameSecret(request.headers.get("x-secret") || "", env.NOTIFY_SECRET || "")) return new Response("Unauthorized", { status: 401 });
  if (!env.BREVO_API_KEY || !env.MAIL_FROM) return new Response("Email is not configured", { status: 503 });
  const b = await request.json().catch(() => null);
  if (!b || !b.to || !b.body || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(b.to)) return new Response("Bad request", { status: 400 });
  const site = env.SITE_URL || new URL(request.url).origin;
  const html = buildNotifyEmailHtml(b.body, site);
  const r = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: { "api-key": env.BREVO_API_KEY, "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify({
      sender: { name: "Giglet", email: env.MAIL_FROM },
      to: [{ email: b.to }],
      subject: "Giglet: " + String(b.body).slice(0, 70),
      htmlContent: html,
    }),
  });
  return new Response(r.ok ? "sent" : "failed", { status: r.ok ? 200 : 502 });
}

// /api/notify — Transactional & Admin email notification delivery via Brevo or Resend.
// Needs env: MAIL_FROM + (BREVO_API_KEY or RESEND_API_KEY), plus NOTIFY_SECRET and/or SUPABASE_SERVICE_ROLE_KEY.
import {
  buildAuthEmailTemplates,
  buildBrandedNotificationEmailHtml,
  normalizeEmailBranding,
  parseMailFrom,
} from "../../js/logic.js";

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

async function verifyBearerUser(authHeader) {
  const auth = String(authHeader || "");
  if (!auth.startsWith("Bearer ")) return null;
  const token = auth.slice(7).trim();
  if (!token) return null;
  try {
    const uRes = await fetch(`${SB_URL}/auth/v1/user`, {
      headers: { apikey: SB_PK, Authorization: `Bearer ${token}` },
    });
    if (!uRes.ok) return null;
    const user = await uRes.json();
    if (!user?.id) return null;
    const pRes = await fetch(
      `${SB_URL}/rest/v1/profiles?id=eq.${encodeURIComponent(user.id)}&select=id,role,full_name,business_name,email,email_notifs`,
      { headers: { apikey: SB_PK, Authorization: `Bearer ${token}` } }
    );
    const profs = pRes.ok ? await pRes.json().catch(() => []) : [];
    const profile = Array.isArray(profs) ? profs[0] || null : null;
    return { token, user, profile, isAdmin: profile?.role === "admin" };
  } catch {
    return null;
  }
}

export async function sendEmailViaProvider({ to, subject, html, text = "", replyTo = "", senderName = "Giglet Official", env = {} }) {
  const recipient = String(to || "").trim();
  if (!/^[^@\s<>]+@[^@\s<>]+\.[^@\s<>]+$/.test(recipient)) {
    return { ok: false, statusCode: 400, error: "Valid recipient email is required." };
  }
  const parsedFrom = parseMailFrom(env.MAIL_FROM, senderName);
  if (!parsedFrom.email) {
    return {
      ok: false,
      configured: false,
      statusCode: 503,
      error: "MAIL_FROM is not configured (set a verified sender email like noreply@giglet.site).",
    };
  }
  const hasBrevo = Boolean(String(env.BREVO_API_KEY || "").trim());
  const hasResend = Boolean(String(env.RESEND_API_KEY || "").trim());
  if (!hasBrevo && !hasResend) {
    return {
      ok: false,
      configured: false,
      statusCode: 503,
      error: "Email provider key missing (set BREVO_API_KEY or RESEND_API_KEY and MAIL_FROM).",
    };
  }

  const finalSubject = String(subject || `${parsedFrom.name} Notification`).slice(0, 180);
  const errors = [];

  if (hasBrevo) {
    try {
      const payload = {
        sender: { name: parsedFrom.name, email: parsedFrom.email },
        to: [{ email: recipient }],
        subject: finalSubject,
        htmlContent: html,
      };
      if (text) payload.textContent = String(text).slice(0, 8000);
      if (replyTo && /^[^@\s<>]+@[^@\s<>]+\.[^@\s<>]+$/.test(replyTo)) {
        payload.replyTo = { email: replyTo.trim() };
      }
      const r = await fetch("https://api.brevo.com/v3/smtp/email", {
        method: "POST",
        headers: {
          "api-key": String(env.BREVO_API_KEY).trim(),
          "content-type": "application/json",
          accept: "application/json",
        },
        body: JSON.stringify(payload),
      });
      const out = await r.json().catch(() => ({}));
      if (r.ok) {
        return { ok: true, provider: "brevo", messageId: out?.messageId || "" };
      }
      const msg = out?.message || out?.error || `Brevo HTTP ${r.status}`;
      errors.push(`Brevo: ${msg}`);
    } catch (err) {
      errors.push(`Brevo network error: ${err?.message || err}`);
    }
  }

  if (hasResend) {
    try {
      const payload = {
        from: `${parsedFrom.name} <${parsedFrom.email}>`,
        to: [recipient],
        subject: finalSubject,
        html,
      };
      if (text) payload.text = String(text).slice(0, 8000);
      if (replyTo && /^[^@\s<>]+@[^@\s<>]+\.[^@\s<>]+$/.test(replyTo)) {
        payload.reply_to = replyTo.trim();
      }
      const r = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${String(env.RESEND_API_KEY).trim()}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });
      const out = await r.json().catch(() => ({}));
      if (r.ok) {
        return { ok: true, provider: "resend", messageId: out?.id || "" };
      }
      const msg = out?.message || out?.name || `Resend HTTP ${r.status}`;
      errors.push(`Resend: ${msg}`);
    } catch (err) {
      errors.push(`Resend network error: ${err?.message || err}`);
    }
  }

  return {
    ok: false,
    configured: true,
    statusCode: 502,
    error: errors.join(" | ") || "Email provider failed to deliver message.",
  };
}

async function resolveTransactionalPayload(b, authCtx, env) {
  const serviceKey = String(env.SUPABASE_SERVICE_ROLE_KEY || "").trim();
  const kind = String(b?.kind || "").trim();
  const uid = authCtx.user.id;

  if (kind === "support_ack") {
    const recipient = String(authCtx.user.email || authCtx.profile?.email || "").trim();
    if (!recipient) return { ok: false, status: 400, error: "No authenticated email on your profile." };
    const topic = String(b.topic || "General Support").slice(0, 80);
    const ticketRef = String(b.ref || "").slice(0, 40);
    return {
      ok: true,
      to: recipient,
      subject: `Giglet Support Ticket Received${ticketRef ? ` (${ticketRef})` : ""} — ${topic}`,
      heading: "Support Inquiry Logged",
      badge: "Giglet Help Desk",
      body: `Salamat for reaching out about "${topic}". Our South Cotabato support team has received your message and will reply to ${recipient} within 24–48 hours.`,
      ctaText: "View Support & FAQ",
      ctaUrl: "/contact",
      ref: ticketRef,
    };
  }

  if (["app_status", "payout_notice", "escrow_notice"].includes(kind)) {
    const appId = Number(b.applicationId || b.appId);
    if (!Number.isInteger(appId) || appId <= 0) {
      return { ok: false, status: 400, error: "Valid applicationId is required." };
    }
    if (!serviceKey) {
      return { ok: false, status: 503, error: "SUPABASE_SERVICE_ROLE_KEY is required on host for automatic member emails." };
    }
    const appRes = await fetch(
      `${SB_URL}/rest/v1/applications?id=eq.${appId}&select=id,status,pay_status,pay_method,pay_ref,escrow_status,gig_id,student_id,gigs(id,title,employer_id,work_date,municipality)`,
      { headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` } }
    );
    const rows = appRes.ok ? await appRes.json().catch(() => []) : [];
    const appRow = Array.isArray(rows) ? rows[0] : null;
    if (!appRow || !appRow.gigs) {
      return { ok: false, status: 404, error: "Gig application not found." };
    }
    const isEmployer = appRow.gigs.employer_id === uid;
    const isStudent = appRow.student_id === uid;
    if (!isEmployer && !isStudent) {
      return { ok: false, status: 403, error: "Forbidden for this application." };
    }

    const targetUid =
      kind === "app_status" && isStudent
        ? appRow.gigs.employer_id
        : isEmployer
          ? appRow.student_id
          : appRow.gigs.employer_id;

    const profRes = await fetch(
      `${SB_URL}/rest/v1/profiles?id=eq.${encodeURIComponent(targetUid)}&select=id,email,full_name,business_name,email_notifs`,
      { headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` } }
    );
    const pRows = profRes.ok ? await profRes.json().catch(() => []) : [];
    const targetProf = Array.isArray(pRows) ? pRows[0] : null;
    if (!targetProf) return { ok: false, status: 404, error: "Recipient profile not found." };
    if (targetProf.email_notifs === false) {
      return { ok: true, skippedByPref: true, reason: "Recipient opted out of email notifications." };
    }

    let recipientEmail = String(targetProf.email || "").trim();
    if (!recipientEmail) {
      const auRes = await fetch(`${SB_URL}/auth/v1/admin/users/${encodeURIComponent(targetUid)}`, {
        headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` },
      });
      const au = auRes.ok ? await auRes.json().catch(() => null) : null;
      recipientEmail = String(au?.email || "").trim();
    }
    if (!recipientEmail) {
      return { ok: false, status: 404, error: "Recipient email address not found." };
    }

    const gigTitle = String(appRow.gigs.title || "Giglet Shift").slice(0, 90);
    if (kind === "payout_notice") {
      const method = String(appRow.pay_method || b.method || "GCash").slice(0, 40);
      const ref = String(appRow.pay_ref || b.ref || "").slice(0, 60);
      return {
        ok: true,
        to: recipientEmail,
        subject: `Giglet Payout Update — ${gigTitle}`,
        heading: isEmployer ? "Payout Sent — Please Confirm Receipt" : "Gigler Confirmed Payout Receipt",
        badge: `${method} Payout`,
        body: isEmployer
          ? `Your employer recorded a ${method} payout for "${gigTitle}"${ref ? ` (Ref: ${ref})` : ""}. Open your Giglet Earnings & Transactions tab to confirm receipt.`
          : `The student confirmed receiving payout for "${gigTitle}"${ref ? ` (Ref: ${ref})` : ""}.`,
        ctaText: isEmployer ? "Open Earnings & Transactions" : "Open Employer Dashboard",
        ctaUrl: isEmployer ? "/student" : "/employer",
        ref: ref || `APP-${appId}`,
      };
    }

    if (kind === "escrow_notice") {
      return {
        ok: true,
        to: recipientEmail,
        subject: `Giglet Digital Escrow Update — ${gigTitle}`,
        heading: `Digital Escrow: ${String(appRow.escrow_status || "updated").toUpperCase()}`,
        badge: "Digital Escrow",
        body: `Digital Escrow status for "${gigTitle}" is now "${appRow.escrow_status || "updated"}". Check your Transactions & Escrow tab for full breakdown.`,
        ctaText: "View Escrow Status",
        ctaUrl: isEmployer ? "/student" : "/employer",
        ref: `ESC-${appId}`,
      };
    }

    return {
      ok: true,
      to: recipientEmail,
      subject: `Giglet Application Update — ${gigTitle}`,
      heading: `Shift Status: ${appRow.status}`,
      badge: "Giglet Shift Update",
      body: `Application status for "${gigTitle}" (${appRow.gigs.municipality || "South Cotabato"}) is now "${appRow.status}". Open your dashboard to view shift details or chat.`,
      ctaText: isStudent ? "Open Employer Hub" : "Open Gigler Dashboard",
      ctaUrl: isStudent ? "/employer" : "/student",
      ref: `APP-${appId}`,
    };
  }

  return { ok: false, status: 403, error: "Admin or webhook secret required for custom notifications." };
}

export async function onRequestGet({ env }) {
  const hasFrom = Boolean(parseMailFrom(env.MAIL_FROM).email);
  const brevo = Boolean(String(env.BREVO_API_KEY || "").trim());
  const resend = Boolean(String(env.RESEND_API_KEY || "").trim());
  const configured = hasFrom && (brevo || resend);
  return Response.json({
    ok: true,
    configured,
    hasFrom,
    hasServiceRole: Boolean(String(env.SUPABASE_SERVICE_ROLE_KEY || "").trim()),
    providers: { brevo, resend },
  });
}

export async function onRequestPost({ request, env }) {
  const hasSecret = sameSecret(request.headers.get("x-secret") || "", env.NOTIFY_SECRET || "");
  const authCtx = hasSecret ? { isAdmin: true } : await verifyBearerUser(request.headers.get("authorization"));
  if (!hasSecret && !authCtx) {
    return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const b = await request.json().catch(() => null);
  if (!b || typeof b !== "object") {
    return Response.json({ ok: false, error: "Invalid JSON payload." }, { status: 400 });
  }

  const site = env.SITE_URL || new URL(request.url).origin;
  let mailSpec = b;

  if (!hasSecret && !authCtx.isAdmin) {
    const resolved = await resolveTransactionalPayload(b, authCtx, env);
    if (!resolved.ok) {
      return Response.json({ ok: false, error: resolved.error }, { status: resolved.status || 400 });
    }
    if (resolved.skippedByPref) {
      return Response.json({ ok: true, skipped: true, reason: resolved.reason });
    }
    mailSpec = { ...resolved, branding: null };
  }

  if (!mailSpec.to || !mailSpec.body || !/^[^@\s<>]+@[^@\s<>]+\.[^@\s<>]+$/.test(mailSpec.to)) {
    return Response.json({ ok: false, error: "Valid recipient email and body are required." }, { status: 400 });
  }

  const branding = mailSpec.branding && typeof mailSpec.branding === "object"
    ? normalizeEmailBranding({ ...mailSpec.branding, siteUrl: site })
    : null;
  const senderName = branding?.senderName || "Giglet Official";
  const html = buildNotifyEmailHtml(
    mailSpec.body,
    site,
    {
      badge: mailSpec.badge,
      heading: mailSpec.heading,
      ctaText: mailSpec.ctaText,
      ctaUrl: mailSpec.ctaUrl,
      ref: mailSpec.ref,
      logoUrl: mailSpec.logoUrl,
    },
    branding
  );

  const sendRes = await sendEmailViaProvider({
    to: mailSpec.to,
    subject: String(mailSpec.subject || `${senderName}: ${String(mailSpec.body).slice(0, 68)}`),
    html,
    text: mailSpec.body,
    replyTo: branding?.senderEmail || "",
    senderName,
    env,
  });

  if (!sendRes.ok) {
    return Response.json(
      { ok: false, configured: sendRes.configured !== false, status: "failed", error: sendRes.error },
      { status: sendRes.statusCode || 502 }
    );
  }

  return Response.json({
    ok: true,
    status: "sent",
    provider: sendRes.provider,
    messageId: sendRes.messageId || "",
  });
}

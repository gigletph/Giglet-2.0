import express from "express";
import crypto from "crypto";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { buildNotifyEmailHtml } from "./functions/api/notify.js";
import { buildGigiSystemPrompt } from "./functions/api/gigi.js";
import { parseSafetyAiVerdict } from "./functions/api/safety-monitor.js";
import { isTrustedGigletOrigin } from "./functions/_cors.js";
import { applySeoToHtml, getSeoMetaForPath } from "./functions/_seo.js";
import { FEE, analyzeMinorSafetyText, buildGatewayPaymentSummary, calculatePay } from "./js/logic.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const isDevNginxProxy = Boolean(process.env.NGINX_PORT || process.env.CONTROL_PLANE_PORT);
const PORT =
  Number(process.env.APP_PORT) ||
  (isDevNginxProxy ? Number(process.env.DEFAULT_APP_PORT) || 3000 : Number(process.env.PORT) || 3000);

app.use(express.json({ limit: "1mb" }));
app.use("/api", (req, res, next) => {
  const origin = req.headers.origin || "";
  if (isTrustedGigletOrigin(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization, x-giglet, x-secret");
    res.setHeader("Vary", "Origin");
  }
  if (req.method === "OPTIONS") return res.status(204).end();
  next();
});

const CF_MODELS = [
  "@cf/meta/llama-3.1-8b-instruct-fast",
  "@cf/meta/llama-3.2-3b-instruct",
  "@cf/meta/llama-3.3-70b-instruct-fp8-fast",
  "@cf/google/gemma-3-12b-it",
];

// Health / AI status check for Gigi assistant (uses Cloudflare Workers AI REST API when CF_ACCOUNT_ID + CF_API_TOKEN are set)
app.get("/api/gigi", (req, res) => {
  const hasAI = !!(process.env.CF_ACCOUNT_ID && process.env.CF_API_TOKEN);
  res.json({ ok: true, hasAI, via: hasAI ? "rest" : "none" });
});

app.post("/api/gigi", async (req, res) => {
  const { CF_ACCOUNT_ID, CF_API_TOKEN } = process.env;
  if (!CF_ACCOUNT_ID || !CF_API_TOKEN) {
    return res.status(503).json({ text: "", err: "no AI binding" });
  }
  const b = req.body || {};
  const msgs = (Array.isArray(b.messages) ? b.messages : [])
    .slice(-8)
    .map((m) => ({
      role: m?.role === "assistant" ? "assistant" : "user",
      content: String(m?.content || "").trim().slice(0, 600),
    }))
    .filter((m) => m.content);
  if (!msgs.length || msgs[msgs.length - 1].role !== "user") {
    return res.status(400).json({ text: "" });
  }

  const system = buildGigiSystemPrompt(b);
  let lastErr = "";
  for (const model of CF_MODELS) {
    try {
      const r = await fetch(
        `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(CF_ACCOUNT_ID)}/ai/run/${model}`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${CF_API_TOKEN}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ messages: [{ role: "system", content: system }, ...msgs], max_tokens: 240, temperature: 0.65 }),
        }
      );
      if (!r.ok) {
        lastErr = `${model}: ${r.status}`;
        continue;
      }
      const out = await r.json();
      const text = String(
        out?.result?.response || out?.result?.choices?.[0]?.message?.content || out?.response || ""
      ).trim();
      if (text) return res.json({ text, model });
    } catch (e) {
      lastErr = `${model}: ${e?.message || e}`;
    }
  }
  return res.status(502).json({ text: "", err: lastErr || "Cloudflare AI call failed" });
});

const SB_URL = "https://hqyasaqcvmziooegipap.supabase.co";
const SB_PK = "sb_publishable_Pl1BXfn2IXsx3pQD3Ognqg_Ezx8ZApQ";

function sameSecret(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || !a || !b) return false;
  const da = crypto.createHash("sha256").update(a).digest();
  const db = crypto.createHash("sha256").update(b).digest();
  return crypto.timingSafeEqual(da, db);
}

async function verifyAdminSession(authHeader) {
  const auth = String(authHeader || "");
  if (!auth.startsWith("Bearer ")) return { ok: false, status: 401 };
  const token = auth.slice(7).trim();
  if (!token) return { ok: false, status: 401 };
  const uRes = await fetch(`${SB_URL}/auth/v1/user`, {
    headers: { apikey: SB_PK, Authorization: `Bearer ${token}` },
  });
  if (!uRes.ok) return { ok: false, status: 401 };
  const user = await uRes.json();
  if (!user?.id) return { ok: false, status: 401 };
  const pRes = await fetch(
    `${SB_URL}/rest/v1/profiles?id=eq.${encodeURIComponent(user.id)}&select=role`,
    { headers: { apikey: SB_PK, Authorization: `Bearer ${token}` } }
  );
  if (!pRes.ok) return { ok: false, status: 403 };
  const profs = await pRes.json();
  if (!Array.isArray(profs) || profs[0]?.role !== "admin") return { ok: false, status: 403 };
  return { ok: true };
}

// AI second opinion on flagged gigs via Cloudflare Workers AI REST API when configured
app.post("/api/review", async (req, res) => {
  if (req.headers["x-giglet"] !== "1") {
    return res.status(403).json({ text: "" });
  }
  const authCheck = await verifyAdminSession(req.headers.authorization).catch(() => ({ ok: false, status: 401 }));
  if (!authCheck.ok) {
    return res.status(authCheck.status).json({ text: "", error: "Admin access required" });
  }
  const { CF_ACCOUNT_ID, CF_API_TOKEN } = process.env;
  if (!CF_ACCOUNT_ID || !CF_API_TOKEN) {
    return res.status(503).json({ text: "" });
  }
  const g = req.body || {};
  const prompt = `Gig review for South Cotabato student job platform (minimum age 15, minors daytime non-hazardous max 8h, minimum P65/hr, no money asked from applicants). Say OK or CONCERN in 1 short sentence:\nTitle: ${String(g.title || "").slice(0, 120)}\nMode: ${String(g.mode || "")}\nRate: P${Number(g.rate) || 0}/hr for ${Number(g.hours) || 0}h\nDescription: ${String(g.description || "").slice(0, 400)}\nNeeds: ${String(g.requirements || "").slice(0, 200)}`;
  try {
    const r = await fetch(
      `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(CF_ACCOUNT_ID)}/ai/run/${CF_MODELS[0]}`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${CF_API_TOKEN}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ messages: [{ role: "user", content: prompt }], max_tokens: 100 }),
      }
    );
    const out = await r.json();
    const text = String(out?.result?.response || "").trim();
    return text ? res.json({ text }) : res.status(502).json({ text: "" });
  } catch {
    return res.status(502).json({ text: "" });
  }
});

// Minor Safety Protocol AI Monitor (deterministic + Cloudflare Workers AI classification)
app.post("/api/safety-monitor", async (req, res) => {
  if (req.headers["x-giglet"] !== "1") {
    return res.status(403).json({ error: "Forbidden" });
  }
  const auth = String(req.headers.authorization || "");
  if (!auth.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Sign in required" });
  }
  const token = auth.slice(7).trim();
  if (!token) return res.status(401).json({ error: "Sign in required" });
  const text = typeof req.body?.text === "string" ? req.body.text.trim().slice(0, 900) : "";
  if (!text) return res.status(400).json({ error: "Text is required" });

  try {
    const uRes = await fetch(`${SB_URL}/auth/v1/user`, {
      headers: { apikey: SB_PK, Authorization: `Bearer ${token}` },
    });
    if (!uRes.ok) return res.status(401).json({ error: "Invalid session" });
    const user = await uRes.json();
    if (!user?.id) return res.status(401).json({ error: "Invalid session" });
  } catch {
    return res.status(401).json({ error: "Session verification failed" });
  }

  const ruleCheck = analyzeMinorSafetyText(text);
  if (ruleCheck.risk === "block") {
    return res.json({ ...ruleCheck, monitoredBy: "rules" });
  }

  const { CF_ACCOUNT_ID, CF_API_TOKEN } = process.env;
  if (!CF_ACCOUNT_ID || !CF_API_TOKEN) {
    return res.json({ ...ruleCheck, monitoredBy: "rules" });
  }

  const contextKind = String(req.body?.context || "chat").slice(0, 30);
  const studentAge = Number(req.body?.studentAge);
  const prompt = `You are Giglet's strict Minor Safety AI Monitor protecting students aged 15-17 in South Cotabato, Philippines (RA 9231 & RA 11930).
Inspect this ${contextKind} text involving a student${Number.isFinite(studentAge) ? ` (age ${studentAge})` : " (minor under 18)"}:
"${text}"
Classify strictly as JSON only: {"risk":"safe"|"caution"|"block","reason":"short 1-sentence reason"}.
Rules:
- "block" if it asks for money/fees/deposit, private photos/selfies, secrecy from parents, isolated/hotel/private-room meetups, overnight/curfew work after 8PM/before 6AM, alcohol/bars, harassment, or grooming.
- "caution" if it pressures moving off-platform (phone number, Telegram, WhatsApp, Viber, Facebook DM) or asks personal home address.
- "safe" for normal polite work scheduling, venue questions, or task coordination.`;

  for (const model of CF_MODELS) {
    try {
      const r = await fetch(
        `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(CF_ACCOUNT_ID)}/ai/run/${model}`,
        {
          method: "POST",
          headers: { Authorization: `Bearer ${CF_API_TOKEN}`, "Content-Type": "application/json" },
          body: JSON.stringify({ messages: [{ role: "user", content: prompt }], max_tokens: 120, temperature: 0.1 }),
        }
      );
      if (!r.ok) continue;
      const out = await r.json();
      const rawTxt = String(out?.result?.response || out?.result?.choices?.[0]?.message?.content || "").trim();
      if (rawTxt) return res.json(parseSafetyAiVerdict(rawTxt, ruleCheck));
    } catch {}
  }

  return res.json({ ...ruleCheck, monitoredBy: "rules" });
});

// Email notification webhook via Brevo (shared styled HTML template with functions/api/notify.js)
app.post("/api/notify", async (req, res) => {
  const { NOTIFY_SECRET, BREVO_API_KEY, MAIL_FROM, SITE_URL } = process.env;
  if (!sameSecret(String(req.headers["x-secret"] || ""), String(NOTIFY_SECRET || ""))) {
    return res.status(401).send("Unauthorized");
  }
  if (!BREVO_API_KEY || !MAIL_FROM) {
    return res.status(503).send("Email is not configured");
  }
  const b = req.body;
  if (!b || !b.to || !b.body || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(b.to)) {
    return res.status(400).send("Bad request");
  }
  const rawHost = String(req.get("host") || "");
  const safeHost = /^[a-zA-Z0-9.-]+(:\d+)?$/.test(rawHost) ? rawHost : "localhost:3000";
  const site = SITE_URL || `${req.protocol}://${safeHost}`;
  const html = buildNotifyEmailHtml(b.body, site);

  try {
    const r = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        "api-key": BREVO_API_KEY,
        "content-type": "application/json",
        accept: "application/json",
      },
      body: JSON.stringify({
        sender: { name: "Giglet", email: MAIL_FROM },
        to: [{ email: b.to }],
        subject: "Giglet: " + String(b.body).slice(0, 70),
        htmlContent: html,
      }),
    });
    return res.status(r.ok ? 200 : 502).send(r.ok ? "sent" : "failed");
  } catch (err) {
    console.error("Notify error:", err);
    return res.status(502).send("failed");
  }
});

// CSV export for Google Sheets (ported from functions/api/export.js)

app.get("/api/export", async (req, res) => {
  const kind = String(req.query.kind || "");
  const key = String(req.query.key || "");
  try {
    const r = await fetch(`${SB_URL}/rest/v1/rpc/export_data`, {
      method: "POST",
      headers: { apikey: SB_PK, "content-type": "application/json" },
      body: JSON.stringify({ p_kind: kind, p_key: key }),
    });
    if (!r.ok) {
      return res.status(403).send("Not allowed");
    }
    const rows = await r.json();
    const q = (v) => '"' + String(v == null ? "" : v).replace(/"/g, '""') + '"';
    const cols = rows.length ? Object.keys(rows[0]) : ["no data"];
    const csv = [cols.map(q).join(","), ...rows.map((o) => cols.map((c) => q(o[c])).join(","))].join("\n");
    res.setHeader("content-type", "text/csv; charset=utf-8");
    res.setHeader("cache-control", "no-store");
    return res.send(csv);
  } catch (err) {
    console.error("Export error:", err);
    return res.status(502).send("Export failed");
  }
});

async function createExpressPayMongoSession({ secret, description, itemName, amountPhp, paymentMethods, successUrl, cancelUrl, referenceNumber, metadata }) {
  const pmAuth = Buffer.from(`${secret}:`).toString("base64");
  const pmRes = await fetch("https://api.paymongo.com/v1/checkout_sessions", {
    method: "POST",
    headers: {
      Authorization: `Basic ${pmAuth}`,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      data: {
        attributes: {
          send_email_receipt: true,
          show_description: true,
          show_line_items: true,
          description,
          line_items: [
            {
              currency: "PHP",
              amount: Math.round(amountPhp * 100),
              name: itemName.slice(0, 120),
              quantity: 1,
            },
          ],
          payment_method_types: paymentMethods,
          success_url: successUrl,
          cancel_url: cancelUrl,
          reference_number: referenceNumber,
          metadata,
        },
      },
    }),
  });
  const pmJson = await pmRes.json();
  const checkoutUrl = pmJson?.data?.attributes?.checkout_url;
  if (!pmRes.ok || !checkoutUrl) {
    return { ok: false, error: pmJson?.errors?.[0]?.detail || "PayMongo checkout failed" };
  }
  return {
    ok: true,
    checkoutUrl,
    sessionId: pmJson?.data?.id || "",
    amountPhp,
    referenceNumber,
  };
}

app.get("/api/payout-checkout", (req, res) => {
  const hasPayMongo = !!process.env.PAYMONGO_SECRET_KEY;
  return res.json({
    ok: true,
    hasPayMongo,
    gatewayName: hasPayMongo ? "PayMongo Instant + QR Ph Gateway" : "Built-In QR Ph / e-Wallet Gateway",
    methods: ["gcash", "paymaya", "qrph", "dob", "card"],
  });
});

app.post("/api/payout-checkout", async (req, res) => {
  const secret = process.env.PAYMONGO_SECRET_KEY;
  if (!secret) {
    return res.status(503).json({
      error: "PayMongo online checkout key is not set on this host. Use the Built-In QR Ph / e-Wallet Gateway tab for ₱0 transfer fees.",
    });
  }
  const auth = String(req.headers.authorization || "");
  if (!auth.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Sign in required" });
  }
  const token = auth.slice(7).trim();
  if (!token) return res.status(401).json({ error: "Sign in required" });

  const kind = String(req.body?.kind || "payout");
  if (!["payout", "subscription", "fee_settlement", "verify_session"].includes(kind)) {
    return res.status(400).json({ error: "Unsupported payment gateway action" });
  }

  try {
    const uRes = await fetch(`${SB_URL}/auth/v1/user`, {
      headers: { apikey: SB_PK, Authorization: `Bearer ${token}` },
    });
    if (!uRes.ok) return res.status(401).json({ error: "Invalid session" });
    const user = await uRes.json();
    if (!user?.id) return res.status(401).json({ error: "Invalid session" });

    const rawHost = String(req.get("host") || "");
    const safeHost = /^[a-zA-Z0-9.-]+(:\d+)?$/.test(rawHost) ? rawHost : "localhost:3000";
    const base = process.env.SITE_URL || `${req.protocol}://${safeHost}`;

    if (kind === "verify_session") {
      const sessionId = String(req.body?.sessionId || "").trim();
      if (!/^[a-zA-Z0-9_-]{8,90}$/.test(sessionId)) {
        return res.status(400).json({ error: "Invalid checkout session ID" });
      }
      const pmAuth = Buffer.from(`${secret}:`).toString("base64");
      const vRes = await fetch(`https://api.paymongo.com/v1/checkout_sessions/${encodeURIComponent(sessionId)}`, {
        headers: { Authorization: `Basic ${pmAuth}`, Accept: "application/json" },
      });
      if (!vRes.ok) {
        return res.status(502).json({ error: "Could not verify PayMongo checkout session" });
      }
      const vJson = await vRes.json();
      const attrs = vJson?.data?.attributes || {};
      if (attrs.metadata?.uid && attrs.metadata.uid !== user.id) {
        return res.status(403).json({ error: "Session ownership mismatch" });
      }
      const piStatus = attrs.payment_intent?.attributes?.status;
      const payments = Array.isArray(attrs.payments) ? attrs.payments : [];
      const paid = piStatus === "succeeded" || payments.some((p) => p?.attributes?.status === "paid");
      return res.json({
        ok: true,
        paid,
        status: piStatus || attrs.status || "unknown",
        referenceNumber: attrs.reference_number || "",
        metadata: attrs.metadata || {},
      });
    }

    if (kind === "subscription") {
      const planRole = req.body?.planRole === "employer" ? "employer" : req.body?.planRole === "student" ? "student" : "";
      const cycle = String(req.body?.cycle || "");
      if (!planRole || !["weekly", "monthly", "yearly"].includes(cycle)) {
        return res.status(400).json({ error: "Invalid subscription plan or billing cycle" });
      }
      const summary = buildGatewayPaymentSummary("subscription", { planRole, cycle });
      if (!summary.supportsPayMongo) {
        return res.status(400).json({
          error: `PayMongo online checkout requires at least ₱20. Use the QR Ph / GCash / Maya pass for ₱${summary.amountPhp}.`,
        });
      }
      const ref = `${summary.refPrefix}-${Date.now().toString().slice(-6)}`;
      const methods = summary.amountPhp >= 100 ? ["gcash", "paymaya", "qrph", "dob", "card"] : ["gcash", "paymaya", "qrph", "dob"];
      const out = await createExpressPayMongoSession({
        secret,
        description: summary.label,
        itemName: summary.label,
        amountPhp: summary.amountPhp,
        paymentMethods: methods,
        successUrl: `${base}/#plans?plus_paid=1&role=${planRole}&cycle=${cycle}&ref=${encodeURIComponent(ref)}&session_id={CHECKOUT_SESSION_ID}`,
        cancelUrl: `${base}/#plans`,
        referenceNumber: ref,
        metadata: { kind: "subscription", uid: user.id, planRole, cycle, ref },
      });
      if (!out.ok) return res.status(502).json({ error: out.error });
      return res.json(out);
    }

    if (kind === "fee_settlement") {
      const aRes = await fetch(
        `${SB_URL}/rest/v1/applications?status=eq.Completed&fee_paid=eq.false&select=id,gig_id,gigs!inner(id,employer_id)&gigs.employer_id=eq.${encodeURIComponent(user.id)}`,
        { headers: { apikey: SB_PK, Authorization: `Bearer ${token}` } }
      );
      if (!aRes.ok) return res.status(403).json({ error: "Could not compute unpaid platform fees" });
      const rows = await aRes.json();
      const dueCount = Array.isArray(rows) ? rows.length : 0;
      const summary = buildGatewayPaymentSummary("fee_settlement", { gigsCount: dueCount, feePerGig: FEE });
      if (!dueCount || summary.amountPhp < 20) {
        return res.status(400).json({ error: "No eligible unpaid platform fees (minimum ₱20)" });
      }
      const ref = `GIGFEE-${Date.now().toString().slice(-6)}`;
      const out = await createExpressPayMongoSession({
        secret,
        description: summary.label,
        itemName: summary.label,
        amountPhp: summary.amountPhp,
        paymentMethods: ["gcash", "paymaya", "qrph", "dob", "card"],
        successUrl: `${base}/#employer?fee_paid=1&gigs=${dueCount}&ref=${encodeURIComponent(ref)}&session_id={CHECKOUT_SESSION_ID}`,
        cancelUrl: `${base}/#employer`,
        referenceNumber: ref,
        metadata: { kind: "fee_settlement", uid: user.id, gigsCount: String(dueCount), ref },
      });
      if (!out.ok) return res.status(502).json({ error: out.error });
      return res.json(out);
    }

    // Default: kind === "payout"
    const appId = Number(req.body?.applicationId);
    if (!Number.isInteger(appId) || appId <= 0) {
      return res.status(400).json({ error: "Invalid application ID" });
    }
    const aRes = await fetch(
      `${SB_URL}/rest/v1/applications?id=eq.${appId}&select=id,status,pay_status,gig_id,student_id,gigs(id,title,employer_id,rate,hours,hours_text,start_time,end_time)`,
      { headers: { apikey: SB_PK, Authorization: `Bearer ${token}` } }
    );
    if (!aRes.ok) return res.status(403).json({ error: "Could not verify gig application" });
    const rows = await aRes.json();
    const appRow = Array.isArray(rows) ? rows[0] : null;
    if (!appRow || !appRow.gigs || appRow.gigs.employer_id !== user.id) {
      return res.status(403).json({ error: "Only the gig employer can initiate checkout" });
    }
    if (appRow.status !== "Completed") {
      return res.status(400).json({ error: "Mark the gig as Completed before paying" });
    }
    if (appRow.pay_status === "confirmed") {
      return res.status(400).json({ error: "This payout is already confirmed" });
    }

    const amountPhp = calculatePay(appRow.gigs);
    if (amountPhp < 20) {
      return res.status(400).json({ error: "Online checkout requires at least ₱20" });
    }

    const gigTitle = String(appRow.gigs.title || "Giglet Payout").slice(0, 100);
    const out = await createExpressPayMongoSession({
      secret,
      description: `Giglet Payout #${appId} — ${gigTitle}`,
      itemName: `Giglet Payout: ${gigTitle}`,
      amountPhp,
      paymentMethods: ["gcash", "paymaya", "qrph", "dob", "card"],
      successUrl: `${base}/#employer?paid=${appId}&session_id={CHECKOUT_SESSION_ID}`,
      cancelUrl: `${base}/#employer`,
      referenceNumber: `GIGLET-${appId}`,
      metadata: { kind: "payout", uid: user.id, appId: String(appId) },
    });
    if (!out.ok) return res.status(502).json({ error: out.error });
    return res.json(out);
  } catch (err) {
    console.error("Payout checkout error:", err);
    return res.status(502).json({ error: "Checkout failed" });
  }
});

// Serve modular static directories safely (/css, /js, /assets) without exposing server/env/package files
const PUBLIC_DIRS = ["css", "js", "assets"];
for (const dir of PUBLIC_DIRS) {
  const full = path.join(__dirname, dir);
  if (fs.existsSync(full)) {
    app.use(`/${dir}`, express.static(full, { dotfiles: "deny", index: false, setHeaders: (res) => res.setHeader("Cache-Control", "no-cache") }));
  }
}

// Serve static public root files explicitly so server files are never exposed
const PUBLIC_FILES = new Map([
  ["/", "index.html"],
  ["/index.html", "index.html"],
  ["/sw.js", "sw.js"],
  ["/manifest.webmanifest", "manifest.webmanifest"],
  ["/robots.txt", "robots.txt"],
  ["/sitemap.xml", "sitemap.xml"],
  ["/favicon.ico", "favicon.ico"],
  ["/favicon-48x48.png", "favicon-48x48.png"],
  ["/favicon-96x96.png", "favicon-96x96.png"],
  ["/apple-touch-icon.png", "apple-touch-icon.png"],
  ["/favicon.svg", "favicon.svg"],
  ["/icon-192.png", "icon-192.png"],
  ["/icon-512.png", "icon-512.png"],
  ["/og-image.png", "og-image.png"],
  ["/commercial.html", "commercial.html"],
  ["/commercial", "commercial.html"],
]);

app.get("*", (req, res) => {
  const file = PUBLIC_FILES.get(req.path);
  if (file && file !== "index.html") {
    res.setHeader("Cache-Control", "no-cache");
    return res.sendFile(path.join(__dirname, file));
  }
  if (req.path.startsWith("/js/") || req.path.startsWith("/css/") || req.path.startsWith("/assets/")) {
    return res.status(404).send("Not found");
  }
  try {
    const rawHtml = fs.readFileSync(path.join(__dirname, "index.html"), "utf8");
    const seoMeta = getSeoMetaForPath(req.path);
    const outHtml = applySeoToHtml(rawHtml, req.path);
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("X-Robots-Tag", seoMeta.robots);
    return res.send(outHtml);
  } catch {
    res.setHeader("Cache-Control", "no-cache");
    return res.sendFile(path.join(__dirname, "index.html"));
  }
});

const server = app.listen(PORT, "0.0.0.0", () => {
  console.log(`Giglet server listening on http://0.0.0.0:${PORT}`);
});

server.on("error", (err) => {
  if (err && err.code === "EADDRINUSE" && PORT !== 3000) {
    console.warn(`Port ${PORT} is already in use; falling back to port 3000.`);
    app.listen(3000, "0.0.0.0", () => {
      console.log("Giglet server listening on http://0.0.0.0:3000");
    });
    return;
  }
  throw err;
});

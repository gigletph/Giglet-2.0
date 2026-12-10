import express from "express";
import crypto from "crypto";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import {
  buildNotifyEmailHtml,
  onRequestGet as notifyWorkerGet,
  onRequestPost as notifyWorkerPost,
} from "./functions/api/notify.js";
import { handleAuthEmailRequest } from "./functions/api/auth-email.js";
import { handleSmsVerifyRequest } from "./functions/api/sms-verify.js";
import { buildGigiSystemPrompt, checkSimpleRateLimit } from "./functions/api/gigi.js";
import { parseSafetyAiVerdict } from "./functions/api/safety-monitor.js";
import { isTrustedGigletOrigin } from "./functions/_cors.js";
import { applySeoToHtml, getSeoMetaForPath } from "./functions/_seo.js";
import {
  FEE,
  analyzeMinorSafetyText,
  buildCoverageTimelineFromPublicRows,
  buildGatewayPaymentSummary,
  buildShiftCoverageTimeline,
  calculateApplicationPay,
  calculateEscrowQuote,
  calculatePay,
  canAcceptPartialCoverage,
  canMarkGigFullyStaffed,
  classifyAccountAge,
  computePinAttemptThrottle,
  evaluateApplicantCoverageFit,
  generateCheckInCode,
  getGigAgePolicy,
  getGigStaffingSettings,
  hydrateGigStaffingForCalc,
  normalizeEmailBranding,
  parseAppTimeWindow,
  sanitizeCoverageForPublic,
  validateGigPostingInput,
  validateScheduleModificationRequest,
  validateStudentShiftSelection,
  validateTotalWorkerLimitIncrease,
  verifyPayMongoCheckoutSessionResult,
} from "./js/logic.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const isDevNginxProxy = Boolean(process.env.NGINX_PORT || process.env.CONTROL_PLANE_PORT);
const PORT =
  Number(process.env.APP_PORT) ||
  (isDevNginxProxy ? Number(process.env.DEFAULT_APP_PORT) || 3000 : Number(process.env.PORT) || 3000);

const EXPRESS_GIGI_RL = new Map();
const EXPRESS_SAFETY_RL = new Map();
const EXPRESS_PIN_FAILS = new Map();

app.use((req, res, next) => {
  res.setHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains; preload");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Permissions-Policy", "geolocation=(self), camera=(self), microphone=()");
  res.setHeader(
    "Content-Security-Policy",
    "default-src 'self'; script-src 'self' 'unsafe-inline' https://unpkg.com https://cdn.jsdelivr.net; style-src 'self' 'unsafe-inline' https://unpkg.com https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: blob: https://*.tile.openstreetmap.org https://tile.openstreetmap.org https://hqyasaqcvmziooegipap.supabase.co; connect-src 'self' https://hqyasaqcvmziooegipap.supabase.co wss://hqyasaqcvmziooegipap.supabase.co https://nominatim.openstreetmap.org https://unpkg.com https://cdn.jsdelivr.net; frame-ancestors https: http:; base-uri 'self'; form-action 'self';"
  );
  next();
});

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
  const ip = req.headers["x-forwarded-for"] || req.ip || "anon";
  const rl = checkSimpleRateLimit(EXPRESS_GIGI_RL, ip, 20, 60000);
  if (!rl.allowed) {
    res.setHeader("Retry-After", String(rl.retryAfterSec));
    return res.status(429).json({ text: "", err: "Too many messages. Please wait a minute before asking Gigi again." });
  }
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
  const ip = req.headers["x-forwarded-for"] || req.ip || "anon";
  const rl = checkSimpleRateLimit(EXPRESS_SAFETY_RL, ip, 30, 60000);
  if (!rl.allowed) {
    res.setHeader("Retry-After", String(rl.retryAfterSec));
    return res.status(429).json({ error: "Rate limit exceeded for safety monitor." });
  }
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

function buildExpressWebRequest(req, methodOverride = null) {
  const rawHost = String(req.get("host") || "");
  const safeHost = /^[a-zA-Z0-9.-]+(:\d+)?$/.test(rawHost) ? rawHost : "localhost:3000";
  const url = `${req.protocol}://${safeHost}${req.originalUrl || req.url || "/"}`;
  const headers = new Headers();
  for (const [k, v] of Object.entries(req.headers || {})) {
    if (Array.isArray(v)) headers.set(k, v.join(", "));
    else if (v != null) headers.set(k, String(v));
  }
  const method = methodOverride || req.method || "GET";
  if (method === "GET" || method === "HEAD") {
    return new Request(url, { method, headers });
  }
  return new Request(url, {
    method,
    headers,
    body: JSON.stringify(req.body && typeof req.body === "object" ? req.body : {}),
  });
}

// Email notification webhook, authenticated transactional relay & Admin test sender (Brevo + Resend fallback)
app.get("/api/notify", async (req, res) => {
  try {
    const out = await notifyWorkerGet({ env: process.env });
    const data = await out.json().catch(() => ({ ok: false }));
    return res.status(out.status || 200).json(data);
  } catch (err) {
    console.error("Notify status error:", err);
    return res.status(500).json({ ok: false, configured: false });
  }
});

app.post("/api/notify", async (req, res) => {
  try {
    const webReq = buildExpressWebRequest(req, "POST");
    const out = await notifyWorkerPost({ request: webReq, env: process.env });
    const data = await out.json().catch(() => ({ ok: false, status: "failed" }));
    return res.status(out.status || 200).json(data);
  } catch (err) {
    console.error("Notify error:", err);
    return res.status(502).json({ ok: false, status: "failed", error: err?.message || "Email relay failed" });
  }
});

// Reliable branded verification/reset email delivery via Brevo / Resend + Supabase Admin Auth
app.get("/api/auth-email", async (req, res) => {
  const { MAIL_FROM, BREVO_API_KEY, RESEND_API_KEY, SUPABASE_SERVICE_ROLE_KEY } = process.env;
  const hasMailer = Boolean(MAIL_FROM && (BREVO_API_KEY || RESEND_API_KEY));
  const hasServiceRole = Boolean(SUPABASE_SERVICE_ROLE_KEY);
  return res.json({ ok: true, configured: hasMailer && hasServiceRole, hasMailer, hasServiceRole });
});

app.post("/api/auth-email", async (req, res) => {
  try {
    const webReq = buildExpressWebRequest(req, "POST");
    const result = await handleAuthEmailRequest(webReq, process.env, req.body || {});
    if (result.headers) {
      for (const [k, v] of Object.entries(result.headers)) res.setHeader(k, v);
    }
    return res.status(result.status).json(result.body);
  } catch (err) {
    console.error("Auth email error:", err);
    return res.status(502).json({ ok: false, error: err?.message || "Auth email delivery failed" });
  }
});

// Real SMS verification OTP delivery & cryptographic server validation (Semaphore PH / Twilio / TextBee)
app.get("/api/sms-verify", async (req, res) => {
  try {
    const webReq = buildExpressWebRequest(req, "GET");
    const result = await handleSmsVerifyRequest(webReq, process.env);
    return res.status(result.status).json(result.body);
  } catch (err) {
    console.error("SMS verify status error:", err);
    return res.status(500).json({ ok: false, configured: false });
  }
});

app.post("/api/sms-verify", async (req, res) => {
  try {
    const webReq = buildExpressWebRequest(req, "POST");
    const result = await handleSmsVerifyRequest(webReq, process.env, req.body || {});
    if (result.headers) {
      for (const [k, v] of Object.entries(result.headers)) res.setHeader(k, v);
    }
    return res.status(result.status).json(result.body);
  } catch (err) {
    console.error("SMS verify error:", err);
    return res.status(502).json({ ok: false, error: err?.message || "SMS verification failed" });
  }
});

// Smart Shift Coverage & Live Shift Availability API (privacy-safe & server-enforced)

async function fetchSupabaseGigById(gigId, token = "") {
  const headers = { apikey: SB_PK, ...(token ? { Authorization: `Bearer ${token}` } : {}) };
  let r = await fetch(
    `${SB_URL}/rest/v1/gigs?id=eq.${gigId}&select=id,employer_id,title,mode,work_date,hours,hours_text,start_time,end_time,slots,simultaneous_staff,total_worker_limit,partial_coverage_accepted,rate,comp_type,scheduling_mode,age_policy,status,description,requirements`,
    { headers }
  );
  if (!r.ok) {
    r = await fetch(
      `${SB_URL}/rest/v1/gigs?id=eq.${gigId}&select=id,employer_id,title,mode,work_date,hours,hours_text,start_time,end_time,slots,simultaneous_staff,total_worker_limit,partial_coverage_accepted,rate,comp_type,scheduling_mode,status,description,requirements`,
      { headers }
    );
  }
  if (!r.ok) {
    r = await fetch(
      `${SB_URL}/rest/v1/gigs?id=eq.${gigId}&select=id,employer_id,title,mode,work_date,hours,hours_text,start_time,end_time,slots,rate,comp_type,status,description,requirements`,
      { headers }
    );
  }
  if (!r.ok) return null;
  const rows = await r.json().catch(() => []);
  const row = Array.isArray(rows) ? rows[0] || null : null;
  return row ? hydrateGigStaffingForCalc(row) : null;
}

async function fetchProfileAgeContext(userId, token) {
  if (!userId || !token) return null;
  const r = await fetch(
    `${SB_URL}/rest/v1/profiles?id=eq.${encodeURIComponent(userId)}&select=id,role,birthdate,consent_status`,
    { headers: { apikey: SB_PK, Authorization: `Bearer ${token}` } }
  );
  if (!r.ok) return null;
  const rows = await r.json().catch(() => []);
  return Array.isArray(rows) ? rows[0] || null : null;
}

async function fetchSupabaseAppsForGig(gigId, token) {
  if (!token) return [];
  const headers = { apikey: SB_PK, Authorization: `Bearer ${token}` };
  let r = await fetch(
    `${SB_URL}/rest/v1/applications?gig_id=eq.${gigId}&select=id,gig_id,student_id,status,availability,avail_start,avail_end,assigned_start,assigned_end,actual_hours,no_show`,
    { headers }
  );
  if (!r.ok) {
    r = await fetch(
      `${SB_URL}/rest/v1/applications?gig_id=eq.${gigId}&select=id,gig_id,student_id,status,availability,no_show`,
      { headers }
    );
  }
  if (!r.ok) return [];
  const rows = await r.json().catch(() => []);
  return Array.isArray(rows) ? rows : [];
}

app.get("/api/shift-coverage/:gigId", async (req, res) => {
  const gigId = Number(req.params.gigId);
  if (!Number.isInteger(gigId) || gigId <= 0) {
    return res.status(400).json({ ok: false, error: "Invalid gig ID" });
  }
  const auth = String(req.headers.authorization || "");
  const token = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
  try {
    const gig = await fetchSupabaseGigById(gigId, token);
    if (!gig) return res.status(404).json({ ok: false, error: "Gig not found" });

    // 1. Prefer privacy-safe SECURITY DEFINER RPC `get_gig_coverage`
    const rpcRes = await fetch(`${SB_URL}/rest/v1/rpc/get_gig_coverage`, {
      method: "POST",
      headers: {
        apikey: SB_PK,
        "content-type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ p_gig_id: gigId }),
    });
    if (rpcRes.ok) {
      const rows = await rpcRes.json().catch(() => []);
      if (Array.isArray(rows) && rows.length) {
        const tl = buildCoverageTimelineFromPublicRows(gig, rows);
        return res.json({ ok: true, source: "rpc", coverage: sanitizeCoverageForPublic(tl) });
      }
    }

    // 2. Fallback: if employer/admin token can read gig applications directly, compute and strip PII
    const apps = await fetchSupabaseAppsForGig(gigId, token);
    const tl = buildShiftCoverageTimeline(gig, apps);
    return res.json({ ok: true, source: apps.length ? "applications" : "default", coverage: sanitizeCoverageForPublic(tl) });
  } catch (err) {
    console.error("Shift coverage error:", err);
    return res.status(502).json({ ok: false, error: "Failed to compute live shift coverage" });
  }
});

app.post("/api/shift-coverage", (req, res) => {
  const gig = req.body?.gig;
  const apps = Array.isArray(req.body?.apps) ? req.body.apps : [];
  if (!gig || typeof gig !== "object") {
    return res.status(400).json({ ok: false, error: "Gig schedule payload is required" });
  }
  const tl = buildShiftCoverageTimeline(gig, apps);
  return res.json({ ok: true, coverage: sanitizeCoverageForPublic(tl) });
});

app.post("/api/shift-validate", async (req, res) => {
  const auth = String(req.headers.authorization || "");
  if (!auth.startsWith("Bearer ")) {
    return res.status(401).json({ ok: false, error: "Sign in required" });
  }
  const token = auth.slice(7).trim();
  if (!token) return res.status(401).json({ ok: false, error: "Sign in required" });

  const action = String(req.body?.action || "");
  const allowedActions = [
    "validate_post",
    "apply",
    "accept",
    "mark_filled",
    "modify_schedule",
    "increase_limit",
    "accept_partial",
    "adjust_schedule",
    "verify_pin",
  ];
  const gigId = Number(req.body?.gigId);
  if (!allowedActions.includes(action) || (action !== "validate_post" && (!Number.isInteger(gigId) || gigId <= 0))) {
    return res.status(400).json({ ok: false, error: "Invalid validation request" });
  }

  try {
    const uRes = await fetch(`${SB_URL}/auth/v1/user`, {
      headers: { apikey: SB_PK, Authorization: `Bearer ${token}` },
    });
    if (!uRes.ok) return res.status(401).json({ ok: false, error: "Invalid session" });
    const user = await uRes.json();
    if (!user?.id) return res.status(401).json({ ok: false, error: "Invalid session" });

    if (action === "validate_post") {
      const check = validateGigPostingInput(req.body?.gig || {}, null, []);
      return res.status(check.ok ? 200 : 400).json({
        ok: check.ok,
        error: check.errors[0] || "",
        errors: check.errors,
        agePolicy: check.agePolicy,
        schedulingMode: check.schedulingMode,
        simultaneousStaff: check.simultaneousStaff,
        totalWorkerLimit: check.totalWorkerLimit,
        feePerCompletedWorker: check.feePerCompletedWorker,
        estimatedMaxFeePhp: check.estimatedMaxFeePhp,
        capacitySummary: check.capacitySummary,
      });
    }

    const gig = await fetchSupabaseGigById(gigId, token);
    if (!gig) return res.status(404).json({ ok: false, error: "Gig not found" });

    const headers = { apikey: SB_PK, Authorization: `Bearer ${token}` };

    if (action === "apply") {
      let timeline = null;
      const rpcRes = await fetch(`${SB_URL}/rest/v1/rpc/get_gig_coverage`, {
        method: "POST",
        headers: { ...headers, "content-type": "application/json" },
        body: JSON.stringify({ p_gig_id: gigId }),
      });
      if (rpcRes.ok) {
        const rows = await rpcRes.json().catch(() => []);
        if (Array.isArray(rows) && rows.length) timeline = buildCoverageTimelineFromPublicRows(gig, rows);
      }
      let stuAppsRes = await fetch(
        `${SB_URL}/rest/v1/applications?student_id=eq.${encodeURIComponent(user.id)}&select=id,gig_id,student_id,status,availability,avail_start,avail_end,assigned_start,assigned_end,gigs(id,title,mode,work_date,hours,hours_text,start_time,end_time,scheduling_mode,age_policy)`,
        { headers }
      );
      if (!stuAppsRes.ok) {
        stuAppsRes = await fetch(
          `${SB_URL}/rest/v1/applications?student_id=eq.${encodeURIComponent(user.id)}&select=id,gig_id,student_id,status,availability,gigs(id,title,mode,work_date,hours,hours_text,start_time,end_time)`,
          { headers }
        );
      }
      const stuApps = stuAppsRes.ok ? await stuAppsRes.json().catch(() => []) : [];
      const studentProfile = await fetchProfileAgeContext(user.id, token);
      const gigLookup = {};
      for (const sa of Array.isArray(stuApps) ? stuApps : []) {
        if (sa?.gigs?.id) gigLookup[sa.gigs.id] = { ...sa.gigs, d: sa.gigs.work_date, t: sa.gigs.title };
      }
      const check = validateStudentShiftSelection(
        gig,
        { startTime: req.body?.startTime, endTime: req.body?.endTime, workDate: gig.work_date },
        {
          timeline: timeline || buildShiftCoverageTimeline(gig, []),
          studentApps: Array.isArray(stuApps) ? stuApps : [],
          gigLookup,
          studentProfile,
        }
      );
      return res.status(check.ok ? 200 : 409).json({
        ok: check.ok,
        error: check.errors[0] || "",
        validation: check,
        coverage: sanitizeCoverageForPublic(timeline),
      });
    }

    if (action === "verify_pin") {
      const appId = Number(req.body?.applicationId ?? req.body?.appId);
      const pin = String(req.body?.pin || "").replace(/\D/g, "").slice(0, 4);
      if (!Number.isInteger(appId) || appId <= 0 || pin.length !== 4) {
        return res.status(400).json({ ok: false, error: "Valid 4-digit PIN and application ID required" });
      }
      const key = `${user.id}:${appId}`;
      const existing = EXPRESS_PIN_FAILS.get(key) || [];
      const preLock = computePinAttemptThrottle(existing, Date.now());
      if (preLock.locked) {
        return res.status(429).json({ ok: false, error: `Too many wrong check-in PIN attempts. Try again in ${preLock.remainingMinutes} min.` });
      }
      const appRes = await fetch(
        `${SB_URL}/rest/v1/applications?id=eq.${appId}&gig_id=eq.${gigId}&student_id=eq.${encodeURIComponent(user.id)}&select=id,status`,
        { headers }
      );
      const appRows = appRes.ok ? await appRes.json().catch(() => []) : [];
      const stuApp = Array.isArray(appRows) ? appRows[0] : null;
      if (!stuApp || stuApp.status !== "Accepted") {
        return res.status(403).json({ ok: false, error: "Only accepted applicants can verify a shift check-in PIN." });
      }
      const expectedDated = generateCheckInCode(gig.id, user.id, appId, gig.work_date);
      const expectedLegacy = generateCheckInCode(gig.id, user.id, appId);
      if (pin !== expectedDated && pin !== expectedLegacy) {
        const nextFails = [...existing.filter((t) => Date.now() - t < 900000), Date.now()];
        EXPRESS_PIN_FAILS.set(key, nextFails);
        const postLock = computePinAttemptThrottle(nextFails, Date.now());
        return res.status(postLock.locked ? 429 : 403).json({
          ok: false,
          error: postLock.locked
            ? `Too many wrong PIN attempts. Locked for ${postLock.remainingMinutes} min.`
            : `Check-in PIN doesn't match (${postLock.attemptsRemaining} tries left).`,
        });
      }
      EXPRESS_PIN_FAILS.delete(key);
      return res.json({ ok: true });
    }

    if (gig.employer_id !== user.id) {
      if (action !== "modify_schedule") {
        return res.status(403).json({ ok: false, error: "Only the gig employer can validate staffing actions" });
      }
    }

    const gigApps = await fetchSupabaseAppsForGig(gigId, token);

    if (action === "mark_filled") {
      const verdict = canMarkGigFullyStaffed(gig, gigApps);
      return res.status(verdict.allowed ? 200 : 409).json({
        ok: verdict.allowed,
        error: verdict.reason,
        uncoveredGaps: verdict.uncoveredGaps,
        coverage: sanitizeCoverageForPublic(verdict.timeline),
      });
    }

    if (action === "increase_limit") {
      const verdict = validateTotalWorkerLimitIncrease(
        gig,
        req.body?.newLimit,
        gigApps,
        req.body?.explicitApproval === true || req.body?.approvedExplicitly === true
      );
      return res.status(verdict.ok ? 200 : 409).json({
        ok: verdict.ok,
        error: verdict.reason,
        verdict,
      });
    }

    if (action === "accept_partial") {
      const verdict = canAcceptPartialCoverage(gig, gigApps);
      return res.status(verdict.allowed ? 200 : 409).json({
        ok: verdict.allowed,
        error: verdict.reason,
        estimatedServiceFeePhp: verdict.estimatedServiceFeePhp || 0,
        uncoveredGaps: verdict.uncoveredGaps || [],
        coverage: sanitizeCoverageForPublic(verdict.timeline),
      });
    }

    const appId = Number(req.body?.applicationId ?? req.body?.appId);
    const targetApp = gigApps.find((a) => Number(a.id) === appId);
    if (!targetApp) {
      return res.status(404).json({ ok: false, error: "Application not found" });
    }

    if (action === "accept") {
      const candidate = {
        ...targetApp,
        assigned_start: req.body?.startTime || targetApp.assigned_start || targetApp.avail_start,
        assigned_end: req.body?.endTime || targetApp.assigned_end || targetApp.avail_end,
      };
      const ap = getGigAgePolicy(gig);
      const stuProf = await fetchProfileAgeContext(targetApp.student_id, token);
      if (stuProf) {
        const ageInfo = classifyAccountAge(stuProf);
        const win = parseAppTimeWindow(candidate, gig);
        if (ap === "adults_18_plus" && !ageInfo.isAdult) {
          return res.status(409).json({ ok: false, error: "This 18+ night/adult shift can only accept verified 18+ workers." });
        }
        if (ageInfo.isMinor && (win.startMin < 6 * 60 || win.endMin > 20 * 60)) {
          return res.status(409).json({ ok: false, error: "Minors (15–17) may only be assigned daytime hours before 8:00 PM." });
        }
      }
      const fit = evaluateApplicantCoverageFit(candidate, gig, gigApps, [], {});
      return res.status(fit.canAccept ? 200 : 409).json({
        ok: fit.canAccept,
        error: fit.blockReason,
        fit,
        settings: getGigStaffingSettings(gig),
      });
    }

    if (action === "modify_schedule" || action === "adjust_schedule") {
      const check = validateScheduleModificationRequest(
        targetApp,
        gig,
        req.body?.newStart ?? req.body?.startTime,
        req.body?.newEnd ?? req.body?.endTime,
        { checkCapacity: action === "adjust_schedule" ? true : !!req.body?.checkCapacity, gigApps }
      );
      return res.status(check.ok ? 200 : 409).json({
        ok: check.ok,
        error: check.reason,
        modification: check,
      });
    }

    return res.json({ ok: true });
  } catch (err) {
    console.error("Shift validate error:", err);
    return res.status(502).json({ ok: false, error: "Validation service unavailable" });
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
    gatewayName: hasPayMongo ? "PayMongo GCash, Maya & QR Ph Gateway" : "Built-In QR Ph / e-Wallet Gateway",
    methods: ["gcash", "paymaya", "qrph"],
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
  if (!["payout", "fee_settlement", "escrow_fund", "escrow_complete", "verify_session"].includes(kind)) {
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
      const expectedKind = req.body?.expectedKind ? String(req.body.expectedKind) : "";
      const verdict = verifyPayMongoCheckoutSessionResult(attrs, user.id, expectedKind);
      if (!verdict.ok) {
        return res.status(verdict.status).json({ error: verdict.error });
      }
      return res.json({
        ok: true,
        paid: verdict.paid,
        status: verdict.payState,
        kind: verdict.kind,
        amountPhp: verdict.amountPhp,
        gigsCount: verdict.gigsCount,
        appId: verdict.appId,
        gigId: verdict.gigId,
        includeFee: verdict.includeFee,
        sessionId,
        referenceNumber: verdict.referenceNumber,
        metadata: verdict.metadata,
      });
    }

    if (kind === "fee_settlement") {
      const aRes = await fetch(
        `${SB_URL}/rest/v1/applications?status=eq.Completed&fee_paid=eq.false&select=id,pay_status,fee_waived,note,gig_id,gigs!inner(id,employer_id)&gigs.employer_id=eq.${encodeURIComponent(user.id)}`,
        { headers: { apikey: SB_PK, Authorization: `Bearer ${token}` } }
      );
      if (!aRes.ok) return res.status(403).json({ error: "Could not compute unpaid platform fees" });
      const rows = await aRes.json();
      const billable = (Array.isArray(rows) ? rows : []).filter(
        (r) => r.pay_status !== "no_show" && !r.fee_waived && !String(r.note || "").includes("[FEE_WAIVED]")
      );
      const dueCount = billable.length;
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
        paymentMethods: ["gcash", "paymaya", "qrph"],
        successUrl: `${base}/employer?fee_paid=1&session_id={CHECKOUT_SESSION_ID}`,
        cancelUrl: `${base}/employer`,
        referenceNumber: ref,
        metadata: {
          kind: "fee_settlement",
          uid: user.id,
          gigsCount: String(dueCount),
          expectedAmountPhp: String(summary.amountPhp),
          ref,
        },
      });
      if (!out.ok) return res.status(502).json({ error: out.error });
      return res.json(out);
    }

    if (kind === "escrow_fund" || kind === "escrow_complete") {
      const appId = Number(req.body?.applicationId);
      if (!Number.isInteger(appId) || appId <= 0) {
        return res.status(400).json({ error: "Invalid application ID" });
      }
      let aRes = await fetch(
        `${SB_URL}/rest/v1/applications?id=eq.${appId}&select=id,status,pay_status,fee_paid,fee_waived,no_show,escrow_status,availability,avail_start,avail_end,assigned_start,assigned_end,actual_hours,gig_id,student_id,gigs(id,title,employer_id,rate,hours,hours_text,start_time,end_time,comp_type,scheduling_mode,age_policy)`,
        { headers: { apikey: SB_PK, Authorization: `Bearer ${token}` } }
      );
      if (!aRes.ok) {
        aRes = await fetch(
          `${SB_URL}/rest/v1/applications?id=eq.${appId}&select=id,status,pay_status,fee_paid,availability,gig_id,student_id,gigs(id,title,employer_id,rate,hours,hours_text,start_time,end_time,comp_type)`,
          { headers: { apikey: SB_PK, Authorization: `Bearer ${token}` } }
        );
      }
      if (!aRes.ok) return res.status(403).json({ error: "Could not verify gig application" });
      const rows = await aRes.json();
      const appRow = Array.isArray(rows) ? rows[0] : null;
      if (!appRow || !appRow.gigs || appRow.gigs.employer_id !== user.id) {
        return res.status(403).json({ error: "Only the gig employer can manage Digital Escrow" });
      }
      if (appRow.no_show) {
        return res.status(400).json({ error: "Absent / no-show workers cannot use escrow checkout" });
      }
      if (kind === "escrow_fund") {
        if (appRow.status !== "Accepted") {
          return res.status(400).json({ error: "Accept the worker first before locking Digital Escrow" });
        }
        if (appRow.escrow_status === "held" || appRow.escrow_status === "released") {
          return res.status(400).json({ error: `Digital Escrow is already ${appRow.escrow_status}` });
        }
      } else if (!["Accepted", "Completed"].includes(appRow.status)) {
        return res.status(400).json({ error: "Shift must be Accepted or Completed for checkout" });
      }
      const wageDue = appRow.pay_status === "confirmed" ? 0 : calculateApplicationPay(appRow, appRow.gigs);
      const wantFee = req.body?.includeFee === false ? false : (!appRow.fee_paid && !appRow.fee_waived);
      const quote = calculateEscrowQuote(wageDue, wantFee, FEE);
      if (quote.totalPhp < 20) {
        return res.status(400).json({ error: "PayMongo checkout requires at least ₱20" });
      }
      const gigTitle = String(appRow.gigs.title || "Giglet Shift").slice(0, 90);
      const ref = `${kind === "escrow_fund" ? "ESCROW" : "GIGCOM"}-${appId}-${Date.now().toString().slice(-4)}`;
      const queryFlag = kind === "escrow_fund" ? `escrow_paid=${appId}` : `escrow_complete=${appId}`;
      const labelPrefix = kind === "escrow_fund" ? "Giglet Digital Escrow Hold" : "Giglet Completion + ₱20 Fee";
      const out = await createExpressPayMongoSession({
        secret,
        description: `${labelPrefix} #${appId} — ${gigTitle} (Wage ₱${quote.wagePhp}${quote.feePhp > 0 ? ` + ₱${quote.feePhp} Fee` : ""})`,
        itemName: `${labelPrefix}: ${gigTitle}`,
        amountPhp: quote.totalPhp,
        paymentMethods: ["gcash", "paymaya", "qrph"],
        successUrl: `${base}/employer?${queryFlag}&session_id={CHECKOUT_SESSION_ID}`,
        cancelUrl: `${base}/employer`,
        referenceNumber: ref,
        metadata: {
          kind,
          uid: user.id,
          appId: String(appId),
          gigId: String(appRow.gig_id),
          gigsCount: String(quote.feePhp > 0 ? 1 : 0),
          includeFee: quote.includeFee ? "true" : "false",
          expectedAmountPhp: String(quote.totalPhp),
          ref,
        },
      });
      if (!out.ok) return res.status(502).json({ error: out.error });
      return res.json(out);
    }

    // Default: kind === "payout"
    const appId = Number(req.body?.applicationId);
    if (!Number.isInteger(appId) || appId <= 0) {
      return res.status(400).json({ error: "Invalid application ID" });
    }
    let aRes = await fetch(
      `${SB_URL}/rest/v1/applications?id=eq.${appId}&select=id,status,pay_status,availability,avail_start,avail_end,assigned_start,assigned_end,actual_hours,gig_id,student_id,gigs(id,title,employer_id,rate,hours,hours_text,start_time,end_time,comp_type,scheduling_mode,age_policy)`,
      { headers: { apikey: SB_PK, Authorization: `Bearer ${token}` } }
    );
    if (!aRes.ok) {
      aRes = await fetch(
        `${SB_URL}/rest/v1/applications?id=eq.${appId}&select=id,status,pay_status,availability,gig_id,student_id,gigs(id,title,employer_id,rate,hours,hours_text,start_time,end_time,comp_type)`,
        { headers: { apikey: SB_PK, Authorization: `Bearer ${token}` } }
      );
    }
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

    const amountPhp = calculateApplicationPay(appRow, appRow.gigs);
    if (amountPhp < 20) {
      return res.status(400).json({ error: "Online checkout requires at least ₱20" });
    }

    const gigTitle = String(appRow.gigs.title || "Giglet Payout").slice(0, 100);
    const out = await createExpressPayMongoSession({
      secret,
      description: `Giglet Payout #${appId} — ${gigTitle}`,
      itemName: `Giglet Payout: ${gigTitle}`,
      amountPhp,
      paymentMethods: ["gcash", "paymaya", "qrph"],
      successUrl: `${base}/employer?paid=${appId}&session_id={CHECKOUT_SESSION_ID}`,
      cancelUrl: `${base}/employer`,
      referenceNumber: `GIGLET-${appId}`,
      metadata: {
        kind: "payout",
        uid: user.id,
        appId: String(appId),
        gigId: String(appRow.gig_id),
        expectedAmountPhp: String(amountPhp),
      },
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

let SSR_OPEN_GIGS_CACHE = { at: 0, rows: [] };
async function getOpenGigsForSsr() {
  if (Date.now() - SSR_OPEN_GIGS_CACHE.at < 60000) return SSR_OPEN_GIGS_CACHE.rows;
  try {
    const today = new Date().toISOString().slice(0, 10);
    const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), 2500) : null;
    const r = await fetch(
      `${SB_URL}/rest/v1/gigs?status=eq.open&review_status=eq.approved&work_date=gte.${today}&select=id,title,mode,municipality,work_date,hours,hours_text,rate,slots,total_worker_limit,description,created_at&order=work_date.asc&limit=12`,
      { headers: { apikey: SB_PK }, signal: ctrl?.signal }
    ).finally(() => timer && clearTimeout(timer));
    const rows = r.ok ? await r.json().catch(() => []) : [];
    const safeRows = Array.isArray(rows) ? rows : [];
    SSR_OPEN_GIGS_CACHE = { at: Date.now(), rows: safeRows };
    return safeRows;
  } catch {
    return SSR_OPEN_GIGS_CACHE.rows || [];
  }
}

app.get(["/plans", "/plans/"], (req, res) => {
  const qs = req.originalUrl.includes("?") ? req.originalUrl.slice(req.originalUrl.indexOf("?")) : "";
  return res.redirect(301, `/fees${qs}`);
});

app.get("*", async (req, res) => {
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
    const openGigs = seoMeta.route === "gigs" ? await getOpenGigsForSsr() : [];
    const outHtml = applySeoToHtml(rawHtml, req.path, { openGigs });
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("X-Robots-Tag", seoMeta.robots);
    if (seoMeta.route === "notFound") res.status(404);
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

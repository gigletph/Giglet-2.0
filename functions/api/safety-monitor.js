// POST /api/safety-monitor : AI + deterministic Minor Safety Protocol monitor (RA 9231 / RA 11930)
import { analyzeMinorSafetyText } from "../../js/logic.js";
import { checkSimpleRateLimit } from "./gigi.js";

const SAFETY_RL_MAP = new Map();

const SB_URL = "https://hqyasaqcvmziooegipap.supabase.co";
const SB_PK = "sb_publishable_Pl1BXfn2IXsx3pQD3Ognqg_Ezx8ZApQ";
const MODELS = [
  "@cf/meta/llama-3.1-8b-instruct-fast",
  "@cf/meta/llama-3.2-3b-instruct",
  "@cf/google/gemma-3-12b-it",
];

const pick = (o) =>
  typeof o === "string"
    ? o
    : o?.response || o?.choices?.[0]?.message?.content || o?.result?.response || "";

export function parseSafetyAiVerdict(rawText, fallback) {
  const s = String(rawText || "").trim();
  const match = s.match(/\{[\s\S]*\}/);
  if (match) {
    try {
      const obj = JSON.parse(match[0]);
      const r = String(obj.risk || "").toLowerCase();
      if (["safe", "caution", "block"].includes(r)) {
        const finalRisk = fallback.risk === "block" || r === "block" ? "block" : r === "caution" || fallback.risk === "caution" ? "caution" : "safe";
        return {
          risk: finalRisk,
          reason: String(obj.reason || fallback.reason || "").slice(0, 220),
          categories: fallback.categories || [],
          monitoredBy: "ai",
        };
      }
    } catch {}
  }
  return { ...fallback, monitoredBy: "rules" };
}

async function verifyUserSession(request, env) {
  const auth = request.headers.get("authorization") || "";
  if (!auth.startsWith("Bearer ")) return null;
  const token = auth.slice(7).trim();
  if (!token) return null;
  const sbUrl = env.SUPABASE_URL || SB_URL;
  const sbKey = env.SUPABASE_KEY || SB_PK;
  const res = await fetch(`${sbUrl}/auth/v1/user`, {
    headers: { apikey: sbKey, Authorization: `Bearer ${token}` },
  });
  if (!res.ok) return null;
  const user = await res.json();
  return user?.id ? user : null;
}

export async function onRequestPost({ request, env }) {
  const ip = request.headers.get("cf-connecting-ip") || request.headers.get("x-forwarded-for") || "anon";
  const rl = checkSimpleRateLimit(SAFETY_RL_MAP, ip, 30, 60000);
  if (!rl.allowed) {
    return Response.json(
      { error: "Rate limit exceeded for safety monitor. Please wait a minute." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }
  if (request.headers.get("x-giglet") !== "1") {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }
  const user = await verifyUserSession(request, env).catch(() => null);
  if (!user) {
    return Response.json({ error: "Sign in required" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  if (!body || typeof body.text !== "string") {
    return Response.json({ error: "Text is required" }, { status: 400 });
  }

  const clipText = String(body.text || "").trim().slice(0, 900);
  const contextKind = String(body.context || "chat").slice(0, 30);
  const studentAge = Number(body.studentAge);
  const ruleCheck = analyzeMinorSafetyText(clipText);

  if (ruleCheck.risk === "block") {
    return Response.json({ ...ruleCheck, monitoredBy: "rules" });
  }

  const hasRest = !!(env.CF_ACCOUNT_ID && env.CF_API_TOKEN);
  if (!env.AI && !hasRest) {
    return Response.json({ ...ruleCheck, monitoredBy: "rules" });
  }

  const prompt = `You are Giglet's strict Minor Safety AI Monitor protecting students aged 15-17 in South Cotabato, Philippines (RA 9231 & RA 11930).
Inspect this ${contextKind} text involving a student${Number.isFinite(studentAge) ? ` (age ${studentAge})` : " (minor under 18)"}:
"${clipText}"
Classify strictly as JSON only: {"risk":"safe"|"caution"|"block","reason":"short 1-sentence reason"}.
Rules:
- "block" if it asks for money/fees/deposit, private photos/selfies, secrecy from parents, isolated/hotel/private-room meetups, overnight/curfew work after 8PM/before 6AM, alcohol/bars, harassment, or grooming.
- "caution" if it pressures moving off-platform (phone number, Telegram, WhatsApp, Viber, Facebook DM) or asks personal home address.
- "safe" for normal polite work scheduling, venue questions, or task coordination.`;

  if (env.AI && typeof env.AI.run === "function") {
    for (const m of MODELS) {
      try {
        const out = await env.AI.run(m, { messages: [{ role: "user", content: prompt }], max_tokens: 120, temperature: 0.1 });
        const txt = String(pick(out)).trim();
        if (txt) return Response.json(parseSafetyAiVerdict(txt, ruleCheck));
      } catch {}
    }
  }

  if (hasRest) {
    for (const m of MODELS) {
      try {
        const r = await fetch(
          `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(env.CF_ACCOUNT_ID)}/ai/run/${m}`,
          {
            method: "POST",
            headers: { Authorization: `Bearer ${env.CF_API_TOKEN}`, "Content-Type": "application/json" },
            body: JSON.stringify({ messages: [{ role: "user", content: prompt }], max_tokens: 120, temperature: 0.1 }),
          }
        );
        if (!r.ok) continue;
        const out = await r.json();
        const txt = String(pick(out?.result || out)).trim();
        if (txt) return Response.json(parseSafetyAiVerdict(txt, ruleCheck));
      } catch {}
    }
  }

  return Response.json({ ...ruleCheck, monitoredBy: "rules" });
}

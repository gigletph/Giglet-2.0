// Cloudflare Pages Function: /api/gigi
// POST = chat with Gigi (Cloudflare Workers AI via `env.AI` binding OR CF_ACCOUNT_ID + CF_API_TOKEN REST API).
// GET = health check (`hasAI: true` when either binding or REST credentials exist). GET ?test=1 = tests models.
const MODELS = [
  "@cf/meta/llama-3.1-8b-instruct-fast",
  "@cf/meta/llama-3.2-3b-instruct",
  "@cf/meta/llama-3.3-70b-instruct-fp8-fast",
  "@cf/google/gemma-3-12b-it",
  "@cf/mistralai/mistral-small-3.1-24b-instruct",
];

const pick = (o) => {
  if (typeof o === "string") return o;
  if (!o) return "";
  return (
    o.response ||
    o.choices?.[0]?.message?.content ||
    o.result?.response ||
    o.result?.choices?.[0]?.message?.content ||
    ""
  );
};

let good = null;

async function runCloudflareAI(env, messages) {
  const order = good ? [good, ...MODELS.filter((m) => m !== good)] : MODELS;
  let lastErr = "";

  // 1. Primary path: Native Cloudflare Workers AI Binding (`env.AI`)
  if (env.AI && typeof env.AI.run === "function") {
    for (const m of order) {
      try {
        const out = await env.AI.run(m, { messages, max_tokens: 240, temperature: 0.65 });
        const t = String(pick(out)).trim();
        if (t) {
          good = m;
          return { text: t, model: m, via: "binding" };
        }
      } catch (e) {
        lastErr = `${m}: ${e?.message || e}`;
      }
    }
  }

  // 2. Fallback path: Cloudflare Workers AI REST API (`CF_ACCOUNT_ID` + `CF_API_TOKEN`)
  if (env.CF_ACCOUNT_ID && env.CF_API_TOKEN) {
    for (const m of order) {
      try {
        const res = await fetch(
          `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(env.CF_ACCOUNT_ID)}/ai/run/${m}`,
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${env.CF_API_TOKEN}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ messages, max_tokens: 240, temperature: 0.65 }),
          }
        );
        if (!res.ok) {
          lastErr = `${m} REST ${res.status}`;
          continue;
        }
        const out = await res.json();
        const t = String(pick(out)).trim();
        if (t) {
          good = m;
          return { text: t, model: m, via: "rest" };
        }
      } catch (e) {
        lastErr = `${m} REST: ${e?.message || e}`;
      }
    }
  }

  return { text: "", err: lastErr || "No AI binding or credentials configured" };
}

export function buildGigiSystemPrompt(b = {}) {
  const role = String(b.role || "visitor").slice(0, 20);
  const town = String(b.town || "").slice(0, 60);
  const skills = Array.isArray(b.skills) ? b.skills.slice(0, 8).map((s) => String(s).slice(0, 30)).join(", ") : "";
  const done = Number(b.done) || 0;
  const gigs = Array.isArray(b.gigs) ? b.gigs.slice(0, 8).map((g) => String(g).slice(0, 120)).join("; ") : "";
  const lang = String(b.lang || "en").slice(0, 5);

  return `You are Gigi, the friendly frog assistant of Giglet — a student-first short-term gig marketplace in South Cotabato, Philippines built primarily for students aged 15+ and also open to adult Giglers seeking verified one-day physical or online gigs.
Style:
- Always spell "South Cotabato" and local towns (Koronadal, Polomolok, Tupi, Surallah, Norala, Banga, Tantangan, Tampakan, Sto. Niño, Lake Sebu, T'boli) accurately.
- Respond warmly and concisely (under 85 words) in the user's language (English, Filipino/Tagalog, Bisaya/Cebuano, or Hiligaynon/Ilonggo). UI language hint: ${lang}.
- Clearly separate live posted gigs from general platform advice.

Strict Truth, Safety & Privacy Rules:
- Only cite gigs listed below under "Live gigs". If none match or are listed, say so honestly — NEVER invent fake gigs, pay rates, verification statuses, or guarantees.
- Never claim Giglet "guarantees" 100% safety or job placement; describe verified checks, 4-digit PINs, guardian consent, and reporting as enforceable safeguards.
- Never repeat or share phone numbers, emails, home addresses, or ID numbers.
- Never give legal, medical, or tax advice; direct labor law questions to DOLE and platform disputes/appeals/privacy inquiries to support@giglet.site or https://giglet.site/contact.
- Exact UI Navigation:
  • Giglet Dispatch (/dispatch): Real-time application status, 4-digit PIN check-in/out, Arrive Safely ping, worker replacement & shift progress tracker.
  • Notification Preferences (/settings): Configure "Giglet Instant Alert — New Verified Gig Posted Near You" triggers and channels (In-App, Sound, Browser Push, Email).
  • Resume Passport PDF: Dashboard → "Passport" tab (chronological verified work log only — does not guarantee employment).
  • Minor Safety & Guardian Consent (ages 15–17): Dashboard → "Minor Safety" (Guardian Valid ID, Live Photo, E-Signature) or Guardians Portal (/parents) for live shift oversight & 1-tap consent revocation.
  • Fees (/fees): 100% FREE core with NO subscriptions and zero worker deductions (100% pay kept). Employers pay ₱20 only per completed worker-gig (cancelled or absent/no-show = ₱0).

User profile: role=${role}${town ? `, home town=${town}` : ""}${skills ? `, skills=[${skills}]` : ""}${done ? `, completed gigs=${done}` : ""}.
Live gigs: ${gigs || "None listed right now — encourage them to check Find Gigs (/gigs) or Pond Map (/map)."}`;
}

export async function onRequestGet({ request, env }) {
  const hasRest = !!(env.CF_ACCOUNT_ID && env.CF_API_TOKEN);
  const hasAI = !!env.AI || hasRest;
  const u = new URL(request.url);
  if (u.searchParams.get("test") && env.AI) {
    const results = [];
    for (const m of MODELS) {
      try {
        const o = await env.AI.run(m, { messages: [{ role: "user", content: "Say hi" }], max_tokens: 12 });
        results.push({ model: m, ok: !!pick(o) });
      } catch (e) {
        results.push({ model: m, ok: false, err: String(e?.message || e).slice(0, 120) });
      }
    }
    return Response.json({ hasAI, via: env.AI ? "binding" : "rest", results });
  }
  return Response.json({ ok: true, hasAI, via: env.AI ? "binding" : hasRest ? "rest" : "none" });
}

export async function onRequestPost({ request, env }) {
  const hasRest = !!(env.CF_ACCOUNT_ID && env.CF_API_TOKEN);
  if (!env.AI && !hasRest) {
    return Response.json({ text: "", err: "no AI binding" }, { status: 503 });
  }
  let b;
  try {
    b = await request.json();
  } catch {
    return Response.json({ text: "" }, { status: 400 });
  }
  const msgs = (Array.isArray(b.messages) ? b.messages : [])
    .slice(-8)
    .map((m) => ({
      role: m?.role === "assistant" ? "assistant" : "user",
      content: String(m?.content || "").trim().slice(0, 600),
    }))
    .filter((m) => m.content);

  if (!msgs.length || msgs[msgs.length - 1].role !== "user") {
    return Response.json({ text: "" }, { status: 400 });
  }

  const system = buildGigiSystemPrompt(b);
  const r = await runCloudflareAI(env, [{ role: "system", content: system }, ...msgs]);
  if (!r.text) return Response.json({ text: "", err: r.err }, { status: 502 });
  return Response.json({ text: r.text, model: r.model });
}

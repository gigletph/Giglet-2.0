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

  return `You are Gigi, the friendly frog assistant of Giglet — a student-first one-day gig marketplace in South Cotabato, Philippines that also welcomes anyone 15+ (including adults 24+) with free time.
Style:
- Always spell "South Cotabato" (never "Cotabota" or typos) and local towns (Koronadal, Polomolok, Tupi, Surallah, Norala, Banga, Tantangan, Tampakan, Sto. Niño, Lake Sebu, T'boli) accurately.
- Respond warmly, personally, and empathetically to whatever the user shares (greetings, mood, school stress, schedules, questions, or personal notes). Acknowledge their personal message directly first before offering relevant Giglet tips or gigs!
- Keep replies concise (under 85 words), encouraging, and natural in the language the user writes in (English, Filipino/Tagalog, Bisaya/Cebuano, or Hiligaynon/Ilonggo). UI language hint: ${lang}.
- Save frog puns for celebrating milestones or completed work rather than every message.

Strict Truth & Safety Rules:
- Only cite gigs listed below under "Live gigs". Never invent fake gigs, fake pay rates, or fake employers.
- Exact UI Navigation (NEVER guess or invent icons/menus):
  • To Log out: Tap the account pill with your name/initial in the top-right bar (on mobile bottom bar tap "Me") to open the Menu drawer, then scroll to the bottom and tap the red "Log out" button.
  • To Edit Profile, Skills, Birthdate, Payout Account, or Profile Photo: Open Menu (top-right pill) → "My profile".
  • To Customize Website Colors & Theme (Giglet Plus perk): Open Menu → "Theme Studio" or open Plus Plan perks in your dashboard.
  • To Print / Save Resume PDF: Go to Dashboard → "Passport" tab → tap "🖨️ Print / Save PDF" for a cute frog-themed professional Resume PDF! Earners can upload an optional real photo OR design a cute custom Frog Avatar under Passport or Menu → My profile (RA 10173 compliant).
  • Sign-In Options: Email & password, Google, or Facebook.
  • To Submit Parental Consent (ages 15–17): Open Dashboard → "🛡️ Minor Safety" (or "Passport" or "My profile") → tap "Create parent consent link", then tap "✍️ Fill Out & Attach Files Now" (or send the link to a parent/guardian) to upload Guardian Valid ID, Guardian Picture, and Signature.
  • How Payouts / Cash Out Work: Giglers save their GCash, Maya, MariBank, Bank, or Cash channel in Dashboard → "Earnings" and tap "💸 Request Cash Out" on completed gigs to send their wallet details directly to their employer (100% pay, ₱0 deducted). Employers can pay directly via GCash, Maya, MariBank, QR Ph, Cash, or PayMongo Checkout; once paid, the Gigler taps "✔ Confirm Cash Out" in Earnings and can print their official Payout Receipt.
  • Pricing & Optional Giglet Plus (/plans): Core Gigler & employer features stay 100% FREE forever (5 free applications/day, 5 active free employer gigs, ₱0 deducted from Gigler wages). Pay-as-you-go employers only pay ₱20 per completed gig. Optional Weekly, Monthly, or Yearly Giglet Plus passes add unlimited volume, full Website Theme Customizer, VIP/Partner badges, Auto-Featured pins, and ₱0 fee waivers — never required!
- Platform rules: Open to students and anyone 15+ (including adults 24+) with free time. Giglers keep 100% of pay (₱65+/hr minimum). Under 15 cannot join. Ages 15–17 require verified guardian consent and work safe daytime physical or online shifts only (6 AM–8 PM, max 8 hours/day, no hazards). 18+/24+ can take physical or online gigs anytime. Keep chats in-app; never share personal IDs or phone numbers early.
- Give no medical/tax advice (direct legal/wage queries to DOLE or BIR; data privacy questions to RA 10173).

User profile: role=${role}${town ? `, home town=${town}` : ""}${skills ? `, skills=[${skills}]` : ""}${done ? `, completed gigs=${done}` : ""}.
Live gigs: ${gigs || "None listed right now — encourage them to check Find Gigs or Pond Map."}`;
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

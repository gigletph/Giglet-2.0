// POST /api/review : AI second opinion on a flagged gig (free Cloudflare Workers AI). Used only from the admin Review queue.
const SB_URL = "https://hqyasaqcvmziooegipap.supabase.co";
const SB_PK = "sb_publishable_Pl1BXfn2IXsx3pQD3Ognqg_Ezx8ZApQ";
const MODELS = ["@cf/meta/llama-3.2-3b-instruct", "@cf/google/gemma-3-12b-it", "@cf/meta/llama-4-scout-17b-16e-instruct", "@cf/meta/llama-3.3-70b-instruct-fp8-fast"];
const pick = o => typeof o === "string" ? o : (o && (o.response || (o.choices && o.choices[0] && o.choices[0].message && o.choices[0].message.content))) || "";

async function verifyAdminToken(request, env) {
  const auth = request.headers.get("authorization") || "";
  if (!auth.startsWith("Bearer ")) return { ok: false, status: 401 };
  const token = auth.slice(7).trim();
  if (!token) return { ok: false, status: 401 };
  const sbUrl = env.SUPABASE_URL || SB_URL;
  const sbKey = env.SUPABASE_KEY || SB_PK;
  const uRes = await fetch(`${sbUrl}/auth/v1/user`, {
    headers: { apikey: sbKey, Authorization: `Bearer ${token}` },
  });
  if (!uRes.ok) return { ok: false, status: 401 };
  const user = await uRes.json();
  if (!user?.id) return { ok: false, status: 401 };
  const pRes = await fetch(
    `${sbUrl}/rest/v1/profiles?id=eq.${encodeURIComponent(user.id)}&select=role`,
    { headers: { apikey: sbKey, Authorization: `Bearer ${token}` } }
  );
  if (!pRes.ok) return { ok: false, status: 403 };
  const profs = await pRes.json();
  if (!Array.isArray(profs) || profs[0]?.role !== "admin") return { ok: false, status: 403 };
  return { ok: true };
}

export async function onRequestPost({ request, env }) {
  if (request.headers.get("x-giglet") !== "1") return Response.json({ text: "" }, { status: 403 });
  const authCheck = await verifyAdminToken(request, env).catch(() => ({ ok: false, status: 401 }));
  if (!authCheck.ok) return Response.json({ text: "", error: "Admin access required" }, { status: authCheck.status });
  const hasRest = !!(env.CF_ACCOUNT_ID && env.CF_API_TOKEN);
  if (!env.AI && !hasRest) return Response.json({ text: "" }, { status: 503 });
  const b = await request.json().catch(() => null);
  if (!b) return Response.json({ text: "" }, { status: 400 });
  const clip = (v, n) => String(v == null ? "" : v).slice(0, n);
  const prompt = `You help moderate a student part-time gig platform in the Philippines (students 15+; minors may only do light, non-hazardous daytime work).
Review this gig post. Reply in under 70 words with: RISK (low/medium/high), then the main reasons, then a recommendation (approve, ask employer to edit, or reject).
Title: ${clip(b.title, 120)}
Description: ${clip(b.description, 800)}
Requirements: ${clip(b.requirements, 300)}
Perks: ${clip(b.perks, 150)}
Pay: P${clip(b.rate, 6)} per hour for ${clip(b.hours, 4)} hours. Mode: ${clip(b.mode, 10)}.`;
  if (env.AI && typeof env.AI.run === "function") {
    for (const m of MODELS) {
      try { const out = await env.AI.run(m, { messages: [{ role: "user", content: prompt }], max_tokens: 200 }); const t = String(pick(out)).trim(); if (t) return Response.json({ text: t }); } catch {}
    }
  }
  if (hasRest) {
    for (const m of MODELS) {
      try {
        const res = await fetch(`https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(env.CF_ACCOUNT_ID)}/ai/run/${m}`, {
          method: "POST",
          headers: { Authorization: `Bearer ${env.CF_API_TOKEN}`, "Content-Type": "application/json" },
          body: JSON.stringify({ messages: [{ role: "user", content: prompt }], max_tokens: 200 }),
        });
        if (!res.ok) continue;
        const out = await res.json();
        const t = String(pick(out?.result || out)).trim();
        if (t) return Response.json({ text: t });
      } catch {}
    }
  }
  return Response.json({ text: "" }, { status: 502 });
}

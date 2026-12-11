import { applySeoToHtml, getSeoMetaForPath } from "./_seo.js";

const STATIC_EXT_RE = /\.[a-z0-9]{1,8}$/i;
const SB_URL = "https://hqyasaqcvmziooegipap.supabase.co";
const SB_PK = "sb_publishable_Pl1BXfn2IXsx3pQD3Ognqg_Ezx8ZApQ";

const SECURITY_HEADERS = {
  "Strict-Transport-Security": "max-age=31536000; includeSubDomains; preload",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "geolocation=(self), camera=(self), microphone=()",
  "Content-Security-Policy":
    "default-src 'self'; script-src 'self' https://unpkg.com https://cdn.jsdelivr.net https://challenges.cloudflare.com; script-src-elem 'self' https://unpkg.com https://cdn.jsdelivr.net https://challenges.cloudflare.com; script-src-attr 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://unpkg.com https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: blob: https://*.tile.openstreetmap.org https://tile.openstreetmap.org https://hqyasaqcvmziooegipap.supabase.co; connect-src 'self' https://hqyasaqcvmziooegipap.supabase.co wss://hqyasaqcvmziooegipap.supabase.co https://nominatim.openstreetmap.org https://unpkg.com https://cdn.jsdelivr.net https://challenges.cloudflare.com; frame-src 'self' https://hqyasaqcvmziooegipap.supabase.co https://challenges.cloudflare.com; frame-ancestors 'self'; base-uri 'self'; form-action 'self';",
};

function applySecurityHeaders(headers) {
  for (const [k, v] of Object.entries(SECURITY_HEADERS)) {
    headers.set(k, v);
  }
}

async function fetchOpenGigsForSsr() {
  try {
    const today = new Date().toISOString().slice(0, 10);
    const url = `${SB_URL}/rest/v1/gigs?status=eq.open&review_status=eq.approved&work_date=gte.${today}&select=id,title,mode,municipality,work_date,hours,hours_text,rate,slots,total_worker_limit,description,created_at&order=work_date.asc&limit=12`;
    const r = await fetch(url, { headers: { apikey: SB_PK } });
    if (!r.ok) return [];
    const rows = await r.json().catch(() => []);
    return Array.isArray(rows) ? rows : [];
  } catch {
    return [];
  }
}

export async function onRequest(context) {
  const { request } = context;
  const url = new URL(request.url);

  if (request.method === "GET" && /^\/plans\/?$/i.test(url.pathname)) {
    const target = `${url.origin}/fees${url.search}`;
    const res = Response.redirect(target, 301);
    const out = new Response(null, { status: 301, headers: res.headers });
    out.headers.delete("Access-Control-Allow-Origin");
    applySecurityHeaders(out.headers);
    return out;
  }

  if (request.method !== "GET") {
    const res = await context.next();
    const out = new Response(res.body, res);
    applySecurityHeaders(out.headers);
    return out;
  }

  if (url.pathname.startsWith("/api/")) {
    const res = await context.next();
    const out = new Response(res.body, res);
    applySecurityHeaders(out.headers);
    return out;
  }

  if (url.pathname !== "/" && url.pathname !== "/index.html" && STATIC_EXT_RE.test(url.pathname)) {
    const res = await context.next();
    const out = new Response(res.body, res);
    out.headers.set("X-Content-Type-Options", "nosniff");
    return out;
  }

  const response = await context.next();
  const ctype = (response.headers.get("content-type") || "").toLowerCase();
  if (!ctype.includes("text/html")) {
    return response;
  }

  const rawHtml = await response.text();
  const meta = getSeoMetaForPath(url.pathname);
  const openGigs = meta.route === "gigs" ? await fetchOpenGigsForSsr() : [];
  const transformed = applySeoToHtml(rawHtml, url.pathname, { openGigs });

  const out = new Response(transformed, {
    status: meta.route === "notFound" ? 404 : response.status,
    headers: response.headers,
  });
  out.headers.delete("Access-Control-Allow-Origin");
  out.headers.set("Content-Type", "text/html; charset=utf-8");
  out.headers.set("X-Robots-Tag", meta.robots);
  out.headers.set("Cache-Control", "public, max-age=0, must-revalidate");
  applySecurityHeaders(out.headers);
  return out;
}

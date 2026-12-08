const ALLOWED_EXACT_ORIGINS = new Set([
  "https://gigletph.web.app",
  "https://gigletph.firebaseapp.com",
  "https://giglet.site",
  "https://www.giglet.site",
  "https://giglet.ph",
  "https://www.giglet.ph",
  "https://giglet-2.pages.dev",
  "http://localhost:3000",
  "http://127.0.0.1:3000",
]);

export function isTrustedGigletOrigin(origin = "") {
  const s = String(origin || "").trim();
  if (!s) return false;
  if (ALLOWED_EXACT_ORIGINS.has(s)) return true;
  try {
    const u = new URL(s);
    if (
      u.protocol === "https:" &&
      (u.hostname.endsWith(".giglet-2.pages.dev") ||
        u.hostname.endsWith(".gigletph.web.app") ||
        u.hostname.endsWith(".pages.dev") ||
        u.hostname.endsWith(".run.app"))
    ) {
      return true;
    }
  } catch {}
  return false;
}

export function buildCorsHeaders(request) {
  const origin = request.headers.get("origin") || "";
  if (!isTrustedGigletOrigin(origin)) return {};
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization, x-giglet, x-secret",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
}

export function withCors(response, request) {
  const extra = buildCorsHeaders(request);
  const headers = new Headers(response.headers);
  for (const [k, v] of Object.entries(extra)) {
    headers.set(k, v);
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

export function corsOptionsResponse(request) {
  return new Response(null, {
    status: 204,
    headers: buildCorsHeaders(request),
  });
}

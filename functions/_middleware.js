import { getSeoMetaForPath } from "./_seo.js";

const STATIC_EXT_RE = /\.[a-z0-9]{1,8}$/i;

export async function onRequest(context) {
  const { request } = context;
  if (request.method !== "GET") {
    return context.next();
  }

  const url = new URL(request.url);
  if (url.pathname.startsWith("/api/")) {
    return context.next();
  }
  if (url.pathname !== "/" && url.pathname !== "/index.html" && STATIC_EXT_RE.test(url.pathname)) {
    return context.next();
  }

  const response = await context.next();
  const ctype = (response.headers.get("content-type") || "").toLowerCase();
  if (!ctype.includes("text/html")) {
    return response;
  }

  const meta = getSeoMetaForPath(url.pathname);
  const rewritten = new HTMLRewriter()
    .on("title", { element(el) { el.setInnerContent(meta.title); } })
    .on('meta[name="description"]', { element(el) { el.setAttribute("content", meta.description); } })
    .on('meta[name="robots"]', { element(el) { el.setAttribute("content", meta.robots); } })
    .on('link[rel="canonical"]', { element(el) { el.setAttribute("href", meta.canonical); } })
    .on('meta[property="og:url"]', { element(el) { el.setAttribute("content", meta.canonical); } })
    .on('meta[property="og:title"]', { element(el) { el.setAttribute("content", meta.title); } })
    .on('meta[property="og:description"]', { element(el) { el.setAttribute("content", meta.description); } })
    .on('meta[name="twitter:title"]', { element(el) { el.setAttribute("content", meta.title); } })
    .on('meta[name="twitter:description"]', { element(el) { el.setAttribute("content", meta.description); } })
    .on("#ssr-kicker", { element(el) { el.setInnerContent(meta.kicker); } })
    .on("#ssr-h1", { element(el) { el.setInnerContent(meta.h1); } })
    .on("#ssr-desc", { element(el) { el.setInnerContent(meta.intro); } })
    .transform(response);

  const out = new Response(rewritten.body, rewritten);
  out.headers.set("X-Robots-Tag", meta.robots);
  out.headers.set("Cache-Control", "public, max-age=0, must-revalidate");
  return out;
}

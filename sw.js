// Giglet service worker: network-first, so Cloudflare Pages deploys always show immediately; cached copy only when offline.
const V = "giglet-v23";
const CORE = ["/", "/index.html", "/css/app.css?v=23", "/js/app.js?v=23", "/js/logic.js?v=23", "/js/learn.js?v=23", "/js/i18n.js?v=23", "/js/mascot.js?v=23", "/js/animations.js?v=23", "/js/game.js?v=23", "/favicon.svg", "/manifest.webmanifest"];

self.addEventListener("install", (e) => {
  self.skipWaiting();
  e.waitUntil(
    caches.open(V).then((c) =>
      Promise.all(CORE.map((u) => fetch(u, { cache: "no-store" }).then((r) => (r.ok ? c.put(u, r) : null)).catch(() => null)))
    )
  );
});

self.addEventListener("activate", (e) =>
  e.waitUntil(
    caches.keys().then((k) => Promise.all(k.filter((x) => x !== V).map((x) => caches.delete(x)))).then(() => self.clients.claim())
  )
);

self.addEventListener("fetch", (e) => {
  const r = e.request;
  const u = new URL(r.url);
  if (r.method !== "GET" || u.origin !== location.origin || u.pathname.startsWith("/api/")) return;
  e.respondWith(
    fetch(r, { cache: "no-store" })
      .then((res) => {
        if (res.ok) {
          const c = res.clone();
          caches.open(V).then((ch) => ch.put(r, c));
        }
        return res;
      })
      .catch(() => caches.match(r).then((m) => m || caches.match("/")))
  );
});

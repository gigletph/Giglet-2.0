// Giglet service worker: network-first with respectful HTTP cache and safe non-HTML asset offline fallback.
const V = "giglet-v37";
const CORE = [
  "/",
  "/index.html",
  "/css/app.css?v=37",
  "/js/app.js?v=37",
  "/js/logic.js?v=37",
  "/js/learn.js?v=37",
  "/js/i18n.js?v=37",
  "/js/mascot.js?v=37",
  "/js/animations.js?v=37",
  "/js/game.js?v=37",
  "/js/qr.js?v=37",
  "/assets/gigi-logo.png?v=37",
  "/favicon.ico",
  "/favicon-48x48.png",
  "/favicon-96x96.png",
  "/apple-touch-icon.png",
  "/favicon.svg",
  "/icon-192.png",
  "/icon-512.png",
  "/og-image.png?v=37",
  "/manifest.webmanifest",
];

self.addEventListener("install", (e) => {
  self.skipWaiting();
  e.waitUntil(
    caches.open(V).then((c) =>
      Promise.all(CORE.map((u) => fetch(u).then((r) => (r.ok ? c.put(u, r) : null)).catch(() => null)))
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
    fetch(r)
      .then((res) => {
        if (res.ok) {
          const c = res.clone();
          caches.open(V).then((ch) => ch.put(r, c));
        }
        return res;
      })
      .catch(() =>
        caches.match(r).then((m) => m || (r.mode === "navigate" ? caches.match("/") : Response.error()))
      )
  );
});

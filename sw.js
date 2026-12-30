/* Service Worker — caching offline dasar untuk PWA.
   Static assets di-cache saat install; halaman diambil network-first
   dengan fallback ke cache (offline). Request ke Apps Script /exec
   TIDAK di-cache (selalu lewat jaringan). */

const CACHE = "pipeline-sales-v5";

const ASSETS = [
  "./",
  "./index.html",
  "./styles.css",
  "./config.js",
  "./app.js",
  "./manifest.json",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-512-maskable.png",
  "./icons/icon-180.png",
];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches
      .open(CACHE)
      .then((c) => c.addAll(ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;

  // JANGAN mengontrol navigasi (request halaman utama). Ini memicu bug
  // viewport 980px di iOS Safari (meta width=device-width diabaikan).
  // Halaman selalu diambil langsung dari jaringan.
  if (req.mode === "navigate") return;

  const url = new URL(req.url);
  // Jangan cache endpoint Apps Script
  if (url.hostname.includes("script.google") || url.pathname.endsWith("/exec")) return;

  e.respondWith(
    caches.match(req).then((cached) =>
      fetch(req)
        .then((res) => {
          if (res && res.status === 200 && res.type === "basic") {
            const clone = res.clone();
            caches.open(CACHE).then((c) => c.put(req, clone));
          }
          return res;
        })
        .catch(() => cached)
    )
  );
});

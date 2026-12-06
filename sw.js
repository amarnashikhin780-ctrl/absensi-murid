/* Service Worker — Absensi Jamaah (mode offline) */
const CACHE = "absensi-v1";
const CDN = "https://cdn.jsdelivr.net/npm/exceljs@4.4.0/dist/exceljs.min.js";

self.addEventListener("install", e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await c.addAll(["./", "./index.html"]);
    try { await c.add(CDN); } catch (err) { /* CDN dicache ulang saat pertama terpakai */ }
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", e => {
  e.waitUntil((async () => {
    const ks = await caches.keys();
    await Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (url.hostname.endsWith("supabase.co")) return; /* API database: selalu jaringan, tidak dicache */
  if (e.request.method !== "GET") return;
  /* Network-first: versi terbaru saat online, cache saat offline */
  e.respondWith((async () => {
    try {
      const r = await fetch(e.request);
      const cp = r.clone();
      caches.open(CACHE).then(c => c.put(e.request, cp));
      return r;
    } catch (err) {
      const hit = await caches.match(e.request, { ignoreSearch: true });
      if (hit) return hit;
      throw err;
    }
  })());
});

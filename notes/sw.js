/* TEST NOTES 오프라인 캐시. 앱을 고치면 VER 를 올린다. */
const VER = "tn-3.3.8-4";
const FILES = ["./", "./index.html", "./manifest.webmanifest", "./icon-v2-192.png", "./icon-v2-512.png", "./icon-v2-maskable-512.png", "./icon-v2-apple-180.png", "./icon-v2-32.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(VER).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VER).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
/* 인터넷이 되면 새 판을 받아 캐시를 갱신하고, 안 되면 캐시로 연다 */
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { const cp = r.clone(); caches.open(VER).then(c => c.put(e.request, cp)); return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match("./index.html"))));
});

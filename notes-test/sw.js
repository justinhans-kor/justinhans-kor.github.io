/* TEST NOTES 오프라인 캐시. 앱을 고치면 VER 를 올린다. */
const VER = "tn-3.3.9-16t";
const FILES = ["./", "./index.html", "./manifest.webmanifest", "./icon-v2-192.png", "./icon-v2-512.png", "./icon-v2-maskable-512.png", "./icon-v2-apple-180.png", "./icon-v2-32.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(VER).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VER).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
/* 인터넷이 되면 새 판을 받아 캐시를 갱신하고, 안 되면 캐시로 연다 */
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  /* 브라우저 HTTP 캐시(최대 10분)를 건너뛰고 서버에 새 판이 있는지 꼭 물어본다 —
     아이폰 홈 화면 앱이 예전 판을 계속 보여 주던 문제 (2026-12-17) */
  e.respondWith(fetch(e.request, { cache: "no-cache" }).then(r => { const cp = r.clone(); caches.open(VER).then(c => c.put(e.request, cp)); return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match("./index.html"))));
});

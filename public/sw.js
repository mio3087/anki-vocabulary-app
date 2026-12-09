// 単語暗記アプリ Service Worker（安全版）
// 方針: ページとデータは常にネットワーク優先。古い画面を掴ませない。
// キャッシュするのはアイコン等の静的ファイルと、オフライン時の最低限だけ。
const CACHE = "tango-v1";
const STATIC = ["/icons/icon-192.png", "/icons/icon-512.png", "/manifest.json"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(STATIC)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  // Firebase / 認証 / API は一切触らない（常に素通し）
  if (url.origin !== self.location.origin) return;
  if (e.request.method !== "GET") return;
  // 静的アイコンだけ cache-first、それ以外は network-first
  if (STATIC.includes(url.pathname)) {
    e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request)));
    return;
  }
  e.respondWith(fetch(e.request).catch(() => caches.match(e.request)));
});

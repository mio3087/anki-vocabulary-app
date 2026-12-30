// 単語暗記アプリ Service Worker（安全版 v2）
// 方針: ページとデータは常にネットワーク優先。古い画面を掴ませない。
// v2: 旧バージョン（ゲーム画面時代）のキャッシュを activate 時に全部消し、
//     ナビゲーションは HTTP キャッシュも迂回して必ず新しい HTML を取りに行く。
const CACHE = "tango-v2";
const STATIC = ["/icons/icon-192.png", "/icons/icon-512.png", "/manifest.json"];

self.addEventListener("install", (e) => {
  // 新しい SW を待たせず即座に有効化する
  e.waitUntil(self.skipWaiting());
});
self.addEventListener("activate", (e) => {
  e.waitUntil(
    (async () => {
      // 旧キャッシュを名前によらず全部消す（古い画面の残骸を残さない）
      const keys = await caches.keys();
      await Promise.all(keys.map((k) => caches.delete(k)));
      // 静的ファイルだけ入れ直す
      try {
        const c = await caches.open(CACHE);
        await c.addAll(STATIC);
      } catch (_) {}
      await self.clients.claim();
    })()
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
  if (e.request.mode === "navigate") {
    // ページ遷移は HTTP キャッシュも使わず、必ずサーバーの最新 HTML を取る
    e.respondWith(
      fetch(e.request, { cache: "no-store" }).catch(() => caches.match(e.request))
    );
    return;
  }
  e.respondWith(fetch(e.request).catch(() => caches.match(e.request)));
});

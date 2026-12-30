// Service Worker は完全にやめた（キルスイッチ）。
// 旧 Service Worker が更新チェックでこのファイルを見つけたら、
// 全キャッシュを消して自分自身の登録を解除し、開いているページを
// 通常のネットワーク取得で読み直させる。fetch ハンドラは持たない。
self.addEventListener("install", (e) => {
  e.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    (async () => {
      try {
        const keys = await caches.keys();
        await Promise.all(keys.map((key) => caches.delete(key)));
      } catch (_) {}

      let unregistered = false;
      try {
        unregistered = await self.registration.unregister();
      } catch (_) {}

      if (!unregistered) return;

      // 登録解除後にページを読み直すと、Service Worker なしで
      // サーバーから最新画面を取得する（再登録はされない）。
      try {
        const clients = await self.clients.matchAll({
          type: "window",
          includeUncontrolled: true,
        });
        await Promise.all(
          clients.map((client) => client.navigate(client.url).catch(() => null))
        );
      } catch (_) {}
    })()
  );
});

"use client";
import { useEffect } from "react";

// Service Worker は完全にやめた。
// この部品は新規登録を一切せず、過去に登録された Service Worker と
// Cache Storage を全部消すためだけに残している。
// （削除済みゲーム画面が古いキャッシュから表示され続けたため）
export default function RegisterServiceWorker() {
  useEffect(() => {
    let cancelled = false;

    const cleanup = async () => {
      let removedSomething = false;

      try {
        if ("serviceWorker" in navigator) {
          if (navigator.serviceWorker.controller) removedSomething = true;
          const registrations =
            await navigator.serviceWorker.getRegistrations();
          if (registrations.length > 0) removedSomething = true;
          await Promise.all(
            registrations.map((registration) =>
              registration.unregister().catch(() => false)
            )
          );
        }
      } catch (_) {}

      try {
        if ("caches" in window) {
          const keys = await caches.keys();
          if (keys.length > 0) removedSomething = true;
          await Promise.all(keys.map((key) => caches.delete(key)));
        }
      } catch (_) {}

      if (cancelled || !removedSomething) return;

      // 古い Service Worker がこのページを掴んだままなので、
      // 解除後に一度だけ再読み込みして通常のネットワーク取得に戻す。
      // sessionStorage の印で無限リロードを防ぐ。
      try {
        if (sessionStorage.getItem("sw-cleanup-reloaded") === "1") return;
        sessionStorage.setItem("sw-cleanup-reloaded", "1");
      } catch (_) {
        return;
      }
      window.location.reload();
    };

    void cleanup();
    return () => {
      cancelled = true;
    };
  }, []);
  return null;
}

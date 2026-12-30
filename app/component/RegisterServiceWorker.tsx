"use client";
import { useEffect } from "react";

// Service Worker を登録する小さな部品。
// 古い SW（削除済みゲーム画面時代）が残っているブラウザでも、
// 新しい SW に切り替わった瞬間に一度だけ再読み込みして最新画面にする。
export default function RegisterServiceWorker() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;

    // SW が新しいものに切り替わったら一度だけ再読み込み（無限ループ防止付き）
    const onControllerChange = () => {
      try {
        if (sessionStorage.getItem("sw-reloaded") === "1") return;
        sessionStorage.setItem("sw-reloaded", "1");
      } catch (_) {}
      window.location.reload();
    };
    navigator.serviceWorker.addEventListener("controllerchange", onControllerChange);

    navigator.serviceWorker
      // sw.js 自体は HTTP キャッシュを使わず、毎回サーバーへ確認に行く
      .register("/sw.js", { updateViaCache: "none" })
      .then((reg) => reg.update())
      .catch(() => {});

    return () => {
      navigator.serviceWorker.removeEventListener("controllerchange", onControllerChange);
    };
  }, []);
  return null;
}

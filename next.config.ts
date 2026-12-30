import type { NextConfig } from "next";

// 単語デッキ・学習データ・データ管理・設定だけのアプリ。
// 削除した古い画面のURLを開いても、単語デッキへ戻す。
const removedPaths = [
  "/anki-life",
  "/armada",
  "/calendar",
  "/exam",
  "/game",
  "/language-world",
  "/library",
  "/little-moments",
  "/materials",
  "/plan",
  "/stories",
  "/story1",
  "/tasks",
  "/today",
  "/understanding-analytics",
];

const nextConfig: NextConfig = {
  async redirects() {
    return removedPaths.flatMap((path) => [
      { source: path, destination: "/", permanent: false },
      { source: `${path}/:path*`, destination: "/", permanent: false },
    ]);
  },
  async headers() {
    return [
      {
        // Service Worker 本体はキャッシュさせない（古い画面が残るのを防ぐ）
        source: "/sw.js",
        headers: [
          {
            key: "Cache-Control",
            value: "no-cache, no-store, must-revalidate",
          },
        ],
      },
    ];
  },
};

export default nextConfig;

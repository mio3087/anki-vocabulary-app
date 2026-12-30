"use client";

import { useEffect } from "react";

// テーマ色は固定値
export default function ThemeProvider() {
  useEffect(() => {
    document.documentElement.style.setProperty("--anki-theme-color", "#718675");
  }, []);

  return null;
}

"use client";

// 表示言語の選択（47言語・自称表記）。サイドバーと学習画面で共通。
// 選んだ瞬間に AppLanguageProvider 経由でアプリ全体が切り替わり、
// 設定画面とも同じ保存キー（anki-app-language）で連動する。

import { useState } from "react";
import {
  useLanguage,
  type AppLanguage,
} from "@/app/component/AppLanguage";

export const appLanguages: { value: AppLanguage; label: string }[] = [
  { value: "en", label: "English" },
  { value: "ja", label: "日本語" },
  { value: "de", label: "Deutsch" },
  { value: "zh-CN", label: "简体中文" },
  { value: "zh-TW", label: "繁體中文" },
  { value: "es", label: "Español" },
  { value: "ko", label: "한국어" },
  { value: "fr", label: "Français" },
  { value: "it", label: "Italiano" },
  { value: "pt", label: "Português" },
  { value: "id", label: "Bahasa Indonesia" },
  { value: "ig", label: "Igbo" },
  { value: "sv", label: "Svenska" },
  { value: "nb", label: "Norsk" },
  { value: "da", label: "Dansk" },
  { value: "fi", label: "Suomi" },
  { value: "nl", label: "Nederlands" },
  { value: "pl", label: "Polski" },
  { value: "cs", label: "Čeština" },
  { value: "ro", label: "Română" },
  { value: "hu", label: "Magyar" },
  { value: "hr", label: "Hrvatski" },
  { value: "sr", label: "Srpski" },
  { value: "bg", label: "Български" },
  { value: "sk", label: "Slovenčina" },
  { value: "lt", label: "Lietuvių" },
  { value: "lv", label: "Latviešu" },
  { value: "et", label: "Eesti" },
  { value: "is", label: "Íslenska" },
  { value: "ca", label: "Català" },
  { value: "el", label: "Ελληνικά" },
  { value: "tr", label: "Türkçe" },
  { value: "ru", label: "Русский" },
  { value: "uk", label: "Українська" },
  { value: "ar", label: "العربية" },
  { value: "hi", label: "हिन्दी" },
  { value: "bn", label: "বাংলা" },
  { value: "ur", label: "اردو" },
  { value: "fa", label: "فارسی" },
  { value: "he", label: "עברית" },
  { value: "th", label: "ไทย" },
  { value: "vi", label: "Tiếng Việt" },
  { value: "ms", label: "Bahasa Melayu" },
  { value: "fil", label: "Filipino" },
  { value: "yo", label: "Yorùbá" },
  { value: "ha", label: "Hausa" },
  { value: "sw", label: "Kiswahili" },
];

export default function LanguagePicker({
  compact = false,
  placement = "down",
}: {
  compact?: boolean;
  // "up": 画面下部（サイドバー下）で選択肢がはみ出さないよう上方向に開く
  placement?: "up" | "down";
}) {
  const { language, setLanguage } = useLanguage();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  const currentLabel =
    appLanguages.find((item) => item.value === language)?.label ??
    language;

  const visible = appLanguages.filter((item) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      item.label.toLowerCase().includes(q) ||
      item.value.toLowerCase().includes(q)
    );
  });

  const select = (next: AppLanguage) => {
    setLanguage(next);
    try {
      localStorage.setItem("anki-app-language", next);
      window.dispatchEvent(new Event("anki-language-change"));
    } catch {}
    setOpen(false);
    setQuery("");
  };

  return (
    <div
      style={{
        position: "relative",
        width: compact ? undefined : "100%",
      }}
      onClick={(event) => event.stopPropagation()}
    >
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        style={{
          display: "flex",
          alignItems: "center",
          gap: 8,
          width: compact ? undefined : "100%",
          minHeight: compact ? 36 : 44,
          padding: compact ? "6px 12px" : "10px 14px",
          borderRadius: 999,
          border: "1px solid rgba(120,100,110,0.35)",
          background: "rgba(255,255,255,0.75)",
          color: "#3A3238",
          fontSize: compact ? 13 : 14,
          fontWeight: 600,
          cursor: "pointer",
          whiteSpace: "nowrap",
        }}
      >
        <span aria-hidden>🌐</span>
        <span
          style={{
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
        >
          {currentLabel}
        </span>
        <span aria-hidden style={{ fontSize: 11 }}>
          {open ? "▴" : "▾"}
        </span>
      </button>

      {open && (
        <div
          style={{
            position: compact ? "absolute" : "static",
            top:
              compact && placement === "down"
                ? "calc(100% + 6px)"
                : undefined,
            bottom:
              compact && placement === "up"
                ? "calc(100% + 6px)"
                : undefined,
            insetInlineStart:
              compact && placement === "up" ? 0 : undefined,
            insetInlineEnd:
              compact && placement === "down" ? 0 : undefined,
            zIndex: 90,
            width: compact ? 240 : "100%",
            maxWidth: "86vw",
            marginTop: compact ? 0 : 8,
            padding: 8,
            borderRadius: 14,
            border: "1px solid rgba(120,100,110,0.3)",
            background: "#FFFDF9",
            boxShadow: "0 12px 32px rgba(60,40,50,0.18)",
          }}
        >
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="🔍"
            aria-label="🔍"
            style={{
              width: "100%",
              minHeight: 40,
              boxSizing: "border-box",
              marginBottom: 8,
              padding: "8px 12px",
              borderRadius: 10,
              border: "1px solid rgba(120,100,110,0.3)",
              background: "#fff",
              color: "#3A3238",
              fontSize: 14,
              outline: "none",
            }}
          />
          <div
            style={{
              maxHeight: 220,
              overflowY: "scroll",
              overscrollBehavior: "contain",
              scrollbarColor: "#9B7B9E transparent",
              paddingInlineEnd: 4,
            }}
          >
            {visible.map((item) => {
              const selected = item.value === language;
              return (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => select(item.value)}
                  aria-current={selected ? "true" : undefined}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    width: "100%",
                    minHeight: 42,
                    padding: "8px 12px",
                    border: "none",
                    borderRadius: 10,
                    background: selected ? "#9B7B9E" : "transparent",
                    color: selected ? "#fff" : "#4A4048",
                    fontSize: 14,
                    fontWeight: selected ? 700 : 500,
                    textAlign: "start",
                    cursor: "pointer",
                  }}
                >
                  <span
                    style={{
                      flex: 1,
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {item.label}
                  </span>
                  {selected && <span aria-hidden>✓</span>}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

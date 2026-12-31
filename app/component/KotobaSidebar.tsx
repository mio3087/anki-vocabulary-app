"use client";

import { useEffect, useState, type CSSProperties } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import {
  Layers3,
  BarChart3,
  Database,
  Settings2,
  Menu,
  X,
  LogOut,
  UserRound,
  ArrowUpRight,
} from "lucide-react";

import { onAuthStateChanged, signOut, type User } from "firebase/auth";
import { auth } from "@/lib/firebase";

import { useLanguage } from "@/app/component/AppLanguage";
import LanguagePicker from "@/app/component/LanguagePicker";

// ========================================
// Kotoba Poket ブランドカラー
// ========================================

const BRAND = {
  primary: "#365B9D",
  light: "#E8EEF8",
  dark: "#294777",
};

// ========================================
// 翻訳
// ========================================

const translations = {
  ja: {
    "nav.decks": "単語デッキ",
    "nav.studyData": "学習データ",
    "nav.dataManagement": "データ管理",
    "nav.settings": "設定",
    "nav.open": "メニューを開く",
    "nav.close": "メニューを閉じる",
    "nav.logout": "ログアウト",
    "nav.login": "ログイン",
    "sidebar.mainMenu": "メインメニュー",
    "sidebar.navigation": "ナビゲーション",
  },

  en: {
    "nav.decks": "Word Decks",
    "nav.studyData": "Study Data",
    "nav.dataManagement": "Data Management",
    "nav.settings": "Settings",
    "nav.open": "Open menu",
    "nav.close": "Close menu",
    "nav.logout": "Log out",
    "nav.login": "Log in",
    "sidebar.mainMenu": "Main Menu",
    "sidebar.navigation": "Navigation",
  },
};

// ========================================
// メニューボタン
// ========================================

const squareButtonStyle: CSSProperties = {
  width: 44,
  height: 44,
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  cursor: "pointer",
};

// ========================================
// Kotoba Sidebar
// ========================================

export default function KotobaSidebar() {
  const [open, setOpen] = useState(false);
  const [authUser, setAuthUser] = useState<User | null>(null);

  const pathname = usePathname();
  const { language } = useLanguage();

  // Firebaseログイン状態を監視
  useEffect(() => {
    return onAuthStateChanged(auth, (user) => {
      setAuthUser(user);
    });
  }, []);

  // ログアウト
  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error("ログアウトに失敗しました:", error);
    }

    setOpen(false);
    window.location.href = "/login";
  };

  // 表示言語
  const currentTranslations =
    translations[language as keyof typeof translations] ??
    translations.en;

  const t = (key: keyof typeof translations.ja) =>
    currentTranslations[key] ?? translations.en[key];

  // メニュー項目
  const mainItems = [
    {
      label: t("nav.decks"),
      href: "/",
      icon: Layers3,
    },
    {
      label: t("nav.studyData"),
      href: "/study-data",
      icon: BarChart3,
    },
    {
      label: t("nav.dataManagement"),
      href: "/data-management",
      icon: Database,
    },
    {
      label: t("nav.settings"),
      href: "/settings",
      icon: Settings2,
    },
  ];

  // ナビゲーション項目
  const renderNavItem = (item: {
    label: string;
    href: string;
    icon: typeof Layers3;
  }) => {
    const Icon = item.icon;

    const active =
      pathname === item.href ||
      (item.href !== "/" &&
        pathname.startsWith(`${item.href}/`));

    return (
      <Link
        key={item.href}
        href={item.href}
        onClick={() => setOpen(false)}
        aria-current={active ? "page" : undefined}
        className={`group flex min-h-11 items-center
          gap-3 rounded-xl px-3 py-2.5
          text-sm transition-all duration-200
          ${
            active
              ? "font-medium"
              : "text-stone-600 hover:bg-stone-200/60 hover:text-stone-900"
          }`}
        style={
          active
            ? {
                background: BRAND.light,
                color: BRAND.dark,
              }
            : undefined
        }
      >
        <Icon
          size={19}
          strokeWidth={1.65}
          className="shrink-0 transition-colors"
          style={{
            color: active ? BRAND.primary : undefined,
          }}
        />

        <span className="min-w-0 flex-1">
          {item.label}
        </span>

        {active && (
          <span
            className="h-1.5 w-1.5 shrink-0 rounded-full"
            style={{ background: BRAND.primary }}
          />
        )}
      </Link>
    );
  };

  // ページ移動時にメニューを閉じる
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  // Kotoba Poket ブランドカラーを適用
  useEffect(() => {
    const root = document.documentElement;

    root.style.setProperty(
      "--anki-theme-color",
      BRAND.primary
    );

    root.style.setProperty(
      "--anki-theme-light",
      BRAND.light
    );

    root.style.setProperty(
      "--anki-theme-dark",
      BRAND.dark
    );

    root.style.setProperty(
      "--kotoba-theme-color",
      BRAND.primary
    );

    root.style.setProperty(
      "--kotoba-theme-light",
      BRAND.light
    );

    root.style.setProperty(
      "--kotoba-theme-dark",
      BRAND.dark
    );
  }, []);

  // スクロール制御・Escキー対応
  useEffect(() => {
    if (!open) return;

    const previousOverflow =
      document.body.style.overflow;

    document.body.style.overflow = "hidden";

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow =
        previousOverflow;

      window.removeEventListener(
        "keydown",
        handleKeyDown
      );
    };
  }, [open]);

  return (
    <>
      {/* ========================================
          メニューボタン専用の余白

          この余白があることで、
          全ページの見出しとボタンが
          重ならなくなる。
      ======================================== */}

      <div
        aria-hidden="true"
        className="h-20 w-full shrink-0 md:h-20"
      />

      {/* メニューを開くボタン */}

      <div
        className="fixed left-4 top-4 z-[60]
          md:left-6 md:top-5"
      >
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label={t("nav.open")}
          aria-expanded={open}
          aria-controls="kotoba-sidebar"
          style={squareButtonStyle}
          className="rounded-2xl
            border border-stone-200/80
            bg-[#F7F6F2]/95
            text-stone-700
            font-sans
            shadow-sm
            backdrop-blur
            transition-all duration-200
            hover:bg-white
            hover:shadow-md
            active:scale-95"
        >
          <Menu size={21} strokeWidth={1.7} />
        </button>
      </div>

      {/* 背景オーバーレイ */}

      {open && (
        <button
          type="button"
          aria-label={t("nav.close")}
          onClick={() => setOpen(false)}
          className="fixed inset-0 z-[70]
            bg-stone-950/30
            backdrop-blur-[2px]"
        />
      )}

      {/* ========================================
          サイドバー
      ======================================== */}

      <aside
        id="kotoba-sidebar"
        aria-label={t("sidebar.mainMenu")}
        aria-hidden={!open}
        className={`fixed inset-y-0 left-0 z-[80]
          flex w-[min(340px,88vw)] flex-col
          border-r border-stone-200/80
          bg-[#F7F6F2]
          text-stone-800
          shadow-2xl
          font-sans
          transition-transform duration-300 ease-out
          ${
            open
              ? "translate-x-0"
              : "-translate-x-full pointer-events-none"
          }`}
      >
        {/* ========================================
            ロゴ・ヘッダー
        ======================================== */}

        <div
          className="flex items-center justify-between
            px-5 pb-2 pt-6"
        >
          <Link
            href="/"
            onClick={() => setOpen(false)}
            className="flex min-w-0 items-center gap-2.5"
            style={{ textDecoration: "none" }}
          >
            {/* Kotoba Poket Kロゴ */}

            <span
              className="flex h-10 w-10 shrink-0
                items-center justify-center
                rounded-xl text-xl
                font-bold text-white
                shadow-sm"
              style={{ background: BRAND.primary }}
            >
              K
            </span>

            <span
              className="text-xl font-semibold
                tracking-tight text-stone-900"
              style={{
                background: "transparent",
                border: "none",
                padding: 0,
              }}
            >
              Kotoba Poket
            </span>
          </Link>

          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label={t("nav.close")}
            className="flex h-9 w-9 shrink-0
              items-center justify-center
              rounded-full text-stone-400
              transition
              hover:bg-stone-200/70
              hover:text-stone-800
              active:scale-95"
            style={{
              background: "transparent",
              border: "none",
              cursor: "pointer",
            }}
          >
            <X size={20} strokeWidth={1.7} />
          </button>
        </div>

        {/* ========================================
            ナビゲーション
        ======================================== */}

        <nav
          className="flex-1 overflow-y-auto px-3 py-6"
          aria-label={t("sidebar.navigation")}
        >
          <div className="space-y-1">
            {mainItems.map(renderNavItem)}
          </div>
        </nav>

        {/* ========================================
            下部メニュー
        ======================================== */}

        <div
          className="mx-4 border-t
            border-stone-200/80
            px-1 pb-5 pt-4"
        >
          {/* 言語切り替え */}

          <div className="mb-3 flex">
            <LanguagePicker
              compact
              placement="up"
            />
          </div>

          {/* ログイン済み */}

          {authUser ? (
            <div className="flex items-center gap-2">
              <span
                className="min-w-0 flex-1
                  truncate text-xs text-stone-400"
              >
                {authUser.email ?? ""}
              </span>

              <button
                type="button"
                onClick={() => void handleLogout()}
                className="flex shrink-0 items-center
                  gap-1.5 rounded-full
                  px-3 py-1.5
                  text-xs font-medium
                  text-stone-600 transition
                  hover:bg-stone-200/70
                  hover:text-stone-900
                  active:scale-95"
                style={{
                  background: "transparent",
                  border:
                    "1px solid rgba(120,113,108,0.35)",
                  cursor: "pointer",
                }}
              >
                <LogOut size={14} strokeWidth={1.7} />

                {t("nav.logout")}
              </button>
            </div>
          ) : (
            /* 未ログイン */

            <Link
              href="/login"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2
                rounded-full px-3 py-2
                text-sm font-medium
                text-stone-700 transition
                hover:bg-stone-200/70"
              style={{
                textDecoration: "none",
                border:
                  "1px solid rgba(120,113,108,0.35)",
              }}
            >
              <UserRound size={16} strokeWidth={1.7} />

              <span className="flex-1">
                {t("nav.login")}
              </span>

              <ArrowUpRight
                size={15}
                className="text-stone-400"
              />
            </Link>
          )}
        </div>
      </aside>
    </>
  );
}
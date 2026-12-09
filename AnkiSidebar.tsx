"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLanguage } from "@/app/component/AppLanguage";

import {
  X,
  Menu,
  ChartNoAxesColumn,
  CalendarDays,
  Layers3,
  Route,
  PawPrint,
  Settings2,
  UserRound,
  ArrowUpRight,
  Map,
  BookOpen,
  Award,
  Brain,
  ChevronDown,
} from "lucide-react";

const squareButtonStyle = {
  width: "48px",
  height: "48px",
  minWidth: "48px",
  minHeight: "48px",
  padding: 0,
  flexShrink: 0,
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  boxSizing: "border-box" as const,
};

const translations = {
  ja: {
    "nav.daily": "デイリー学習",
    "nav.otherFeatures": "その他の機能",
    "nav.analysis": "分析・管理",
    "nav.worldAndArchive": "世界観と記録",
    "nav.games": "ゲーム",
    "nav.studyData": "学習データ",
    "nav.realityCheck": "理解度分析",
    "nav.calendar": "学習カレンダー",
    "nav.decks": "単語帳・デッキ",
    "nav.materials": "教材",
    "nav.exam": "試験・資格研究室",
    "nav.plan": "学習計画",
    "nav.world": "言語の世界",
    "nav.gamesSection": "ゲーム",
    "nav.petLife": "育成ゲーム",
    "nav.moments": "Little Moments",
    "nav.preferences": "設定",
    "nav.settings": "設定",
    "nav.open": "メニューを開く",
    "nav.close": "メニューを閉じる",
    "nav.login": "ログイン",
    "nav.loginDescription": "アカウントにアクセス",
    "sidebar.mainMenu": "メインメニュー",
    "sidebar.navigation": "ナビゲーション",
    "sidebar.tagline": "Your language learning journey",
  },
  de: {
    "nav.daily": "Täglich",
    "nav.otherFeatures": "Weitere Funktionen",
    "nav.analysis": "Analyse & Verwaltung",
    "nav.worldAndArchive": "Welt & Archiv",
    "nav.games": "Spiele",
    "nav.studyData": "Lernstatistik",
    "nav.realityCheck": "Lernanalyse",
    "nav.calendar": "Lernkalender",
    "nav.decks": "Karteikarten",
    "nav.materials": "Lernmaterialien",
    "nav.exam": "Prüfungen & Zertifikate",
    "nav.plan": "Lernplan",
    "nav.world": "Sprachenwelt",
    "nav.gamesSection": "Spiele",
    "nav.petLife": "Tierwelt",
    "nav.moments": "Little Moments",
    "nav.preferences": "Einstellungen",
    "nav.settings": "Einstellungen",
    "nav.open": "Menü öffnen",
    "nav.close": "Menü schließen",
    "nav.login": "Anmelden",
    "nav.loginDescription": "Auf dein Konto zugreifen",
    "sidebar.mainMenu": "Hauptmenü",
    "sidebar.navigation": "Navigation",
    "sidebar.tagline": "Your language learning journey",
  },
  en: {
    "nav.daily": "Daily Study",
    "nav.otherFeatures": "More features",
    "nav.analysis": "Analytics & Management",
    "nav.worldAndArchive": "World & Collection",
    "nav.games": "Games",
    "nav.studyData": "Study Data",
    "nav.realityCheck": "Understanding Analytics",
    "nav.calendar": "Study Calendar",
    "nav.decks": "Flashcards & Decks",
    "nav.materials": "Materials",
    "nav.exam": "Exam Observatory",
    "nav.plan": "Study Plan",
    "nav.world": "Language World",
    "nav.gamesSection": "Games",
    "nav.petLife": "Pet Life",
    "nav.moments": "Little Moments",
    "nav.preferences": "Preferences",
    "nav.settings": "Settings",
    "nav.open": "Open menu",
    "nav.close": "Close menu",
    "nav.login": "Log in",
    "nav.loginDescription": "Access your account",
    "sidebar.mainMenu": "Main menu",
    "sidebar.navigation": "Navigation",
    "sidebar.tagline": "Your language learning journey",
  },
  "zh-CN": {
    "nav.daily": "每日学习",
    "nav.otherFeatures": "其他功能",
    "nav.analysis": "分析与管理",
    "nav.worldAndArchive": "世界与收藏",
    "nav.games": "游戏",
    "nav.studyData": "学习数据",
    "nav.realityCheck": "理解度分析",
    "nav.calendar": "学习日历",
    "nav.decks": "单词卡与牌组",
    "nav.materials": "学习教材",
    "nav.exam": "考试与证书",
    "nav.plan": "学习计划",
    "nav.world": "语言世界",
    "nav.gamesSection": "游戏",
    "nav.petLife": "宠物养成",
    "nav.moments": "Little Moments",
    "nav.preferences": "偏好设置",
    "nav.settings": "设置",
    "nav.open": "打开菜单",
    "nav.close": "关闭菜单",
    "nav.login": "登录",
    "nav.loginDescription": "访问你的账户",
    "sidebar.mainMenu": "主菜单",
    "sidebar.navigation": "导航",
    "sidebar.tagline": "Your language learning journey",
  },
  "zh-TW": {
    "nav.daily": "每日學習",
    "nav.otherFeatures": "其他功能",
    "nav.analysis": "分析與管理",
    "nav.worldAndArchive": "世界與收藏",
    "nav.games": "遊戲",
    "nav.studyData": "學習資料",
    "nav.realityCheck": "理解度分析",
    "nav.calendar": "學習日曆",
    "nav.decks": "單字卡與牌組",
    "nav.materials": "學習教材",
    "nav.exam": "考試與證書",
    "nav.plan": "學習計畫",
    "nav.world": "語言世界",
    "nav.gamesSection": "遊戲",
    "nav.petLife": "寵物養成",
    "nav.moments": "Little Moments",
    "nav.preferences": "偏好設定",
    "nav.settings": "設定",
    "nav.open": "開啟選單",
    "nav.close": "關閉選單",
    "nav.login": "登入",
    "nav.loginDescription": "存取你的帳戶",
    "sidebar.mainMenu": "主選單",
    "sidebar.navigation": "導覽",
    "sidebar.tagline": "Your language learning journey",
  },
  es: {
    "nav.daily": "Estudio diario",
    "nav.otherFeatures": "Más funciones",
    "nav.analysis": "Análisis y gestión",
    "nav.worldAndArchive": "Mundo y colección",
    "nav.games": "Juegos",
    "nav.studyData": "Datos de estudio",
    "nav.realityCheck": "Análisis de comprensión",
    "nav.calendar": "Calendario de estudio",
    "nav.decks": "Tarjetas y mazos",
    "nav.materials": "Materiales",
    "nav.exam": "Exámenes y certificados",
    "nav.plan": "Plan de estudio",
    "nav.world": "Mundo de idiomas",
    "nav.gamesSection": "Juegos",
    "nav.petLife": "Mascota",
    "nav.moments": "Little Moments",
    "nav.preferences": "Preferencias",
    "nav.settings": "Configuración",
    "nav.open": "Abrir menú",
    "nav.close": "Cerrar menú",
    "nav.login": "Iniciar sesión",
    "nav.loginDescription": "Accede a tu cuenta",
    "sidebar.mainMenu": "Menú principal",
    "sidebar.navigation": "Navegación",
    "sidebar.tagline": "Your language learning journey",
  },
  it: {
    "nav.daily": "Studio giornaliero",
    "nav.otherFeatures": "Altre funzioni",
    "nav.analysis": "Analisi e gestione",
    "nav.worldAndArchive": "Mondo e raccolta",
    "nav.games": "Giochi",
    "nav.studyData": "Dati di studio",
    "nav.realityCheck": "Analisi della comprensione",
    "nav.calendar": "Calendario di studio",
    "nav.decks": "Flashcard e mazzi",
    "nav.materials": "Materiali",
    "nav.exam": "Esami e certificati",
    "nav.plan": "Piano di studio",
    "nav.world": "Mondo delle lingue",
    "nav.gamesSection": "Giochi",
    "nav.petLife": "Crescita del pet",
    "nav.moments": "Little Moments",
    "nav.preferences": "Preferenze",
    "nav.settings": "Impostazioni",
    "nav.open": "Apri menu",
    "nav.close": "Chiudi menu",
    "nav.login": "Accedi",
    "nav.loginDescription": "Accedi al tuo account",
    "sidebar.mainMenu": "Menu principale",
    "sidebar.navigation": "Navigazione",
    "sidebar.tagline": "Your language learning journey",
  },
} as const;

export default function AnkiSidebar() {
  const [open, setOpen] = useState(false);
  const [otherOpen, setOtherOpen] = useState(false);
  const [avatarAccessory, setAvatarAccessory] = useState("");
  const pathname = usePathname();
  const { language } = useLanguage();

  const currentTranslations =
    translations[language] ?? translations.ja;

  const t = (key: keyof typeof translations.ja) =>
    currentTranslations[key] ?? translations.ja[key];

  const mainItems = [
    { label: t("nav.decks"), href: "/", icon: Layers3 },
    { label: t("nav.calendar"), href: "/calendar", icon: CalendarDays },
    { label: t("nav.plan"), href: "/plan", icon: Route },
  ];

  const otherItems = [
    { label: t("nav.realityCheck"), href: "/understanding-analytics", icon: Brain },
    { label: t("nav.studyData"), href: "/study-data", icon: ChartNoAxesColumn },
    { label: t("nav.materials"), href: "/materials", icon: BookOpen },
    { label: t("nav.exam"), href: "/exam", icon: Award },
    { label: t("nav.world"), href: "/language-world", icon: Map },
    { label: t("nav.moments"), href: "/little-moments", icon: PawPrint },
    { label: t("nav.settings"), href: "/settings", icon: Settings2 },
  ];

  const renderNavItem = (item: {
    label: string;
    href: string;
    icon: typeof Layers3;
  }) => {
    const Icon = item.icon;

    const active =
      pathname === item.href ||
      (item.href !== "/" && pathname.startsWith(`${item.href}/`));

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
                background: "var(--anki-theme-light)",
                color: "var(--anki-theme-dark)",
              }
            : undefined
        }
      >
        <Icon
          size={19}
          strokeWidth={1.65}
          className="shrink-0 transition-colors"
          style={{
            color: active ? "var(--anki-theme-color)" : undefined,
          }}
        />

        <span className="min-w-0 flex-1">{item.label}</span>

        {active && (
          <span
            className="h-1.5 w-1.5 shrink-0 rounded-full"
            style={{ background: "var(--anki-theme-color)" }}
          />
        )}
      </Link>
    );
  };

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    const applyTheme = () => {
      const savedColor = localStorage.getItem("anki-theme-color");

      const color =
        savedColor && /^#[0-9a-fA-F]{6}$/.test(savedColor)
          ? savedColor
          : "#718675";

      document.documentElement.style.setProperty(
        "--anki-theme-color",
        color
      );
    };

    applyTheme();
    window.addEventListener("storage", applyTheme);

    return () => {
      window.removeEventListener("storage", applyTheme);
    };
  }, []);

  useEffect(() => {
    const applyAccessory = () => {
      setAvatarAccessory(localStorage.getItem("anki-avatar-accessory") || "");
    };

    applyAccessory();
    window.addEventListener("storage", applyAccessory);
    window.addEventListener("anki-accessory-changed", applyAccessory);

    return () => {
      window.removeEventListener("storage", applyAccessory);
      window.removeEventListener("anki-accessory-changed", applyAccessory);
    };
  }, []);

  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  return (
    <>
      <div className="fixed left-4 top-4 z-[60]">
        {/* font-sans を追加して親のフォント影響を防ぐ */}
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label={t("nav.open")}
          aria-expanded={open}
          aria-controls="anki-sidebar"
          style={squareButtonStyle}
          className="rounded-2xl border border-stone-200/80
            bg-[#F7F6F2]/95 text-stone-700 font-sans
            shadow-sm backdrop-blur
            transition-all duration-200
            hover:bg-white hover:shadow-md active:scale-95"
        >
          <Menu size={21} strokeWidth={1.7} />
        </button>
      </div>

      {open && (
        <button
          type="button"
          aria-label={t("nav.close")}
          onClick={() => setOpen(false)}
          className="fixed inset-0 z-[70] bg-stone-950/30
            backdrop-blur-[2px]"
        />
      )}

      {/* font-sans を追加してサイドバー全体のフォントを共通のゴシック体に固定 */}
      <aside
        id="anki-sidebar"
        aria-label={t("sidebar.mainMenu")}
        aria-hidden={!open}
        className={`fixed inset-y-0 left-0 z-[80]
          flex w-[min(340px,88vw)] flex-col
          border-r border-stone-200/80 bg-[#F7F6F2]
          text-stone-800 shadow-2xl font-sans
          transition-transform duration-300 ease-out
          ${
            open
              ? "translate-x-0"
              : "-translate-x-full pointer-events-none"
          }`}
      >
        <div
          className="flex items-center justify-between border-b
            border-stone-200/80 px-5 py-5"
        >
          <Link
            href="/materials"
            onClick={() => setOpen(false)}
            className="flex min-w-0 items-center gap-3"
          >
            <span
              className="relative flex h-10 w-10 shrink-0 items-center
                justify-center rounded-xl text-lg
                font-semibold text-white"
              style={{ background: "var(--anki-theme-color)" }}
            >
              A
              {avatarAccessory && (
                <span
                  aria-hidden="true"
                  className="absolute -bottom-1.5 -right-1.5 flex
                    h-5 w-5 items-center justify-center rounded-full
                    bg-white text-[12px] shadow"
                >
                  {avatarAccessory}
                </span>
              )}
            </span>

            <span className="min-w-0">
              <span
                className="block text-lg font-semibold
                  tracking-tight text-stone-900"
              >
                Anki
              </span>
              <span
                className="block text-[9px] font-medium
                  tracking-[0.12em] text-stone-500"
              >
                LANGUAGE LEARNING WORKSPACE
              </span>
            </span>
          </Link>

          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label={t("nav.close")}
            style={squareButtonStyle}
            className="ml-2 rounded-2xl border
              border-stone-200/80 text-stone-500
              transition hover:bg-stone-200/70 hover:text-stone-900
              active:scale-95"
          >
            <X size={21} strokeWidth={1.7} />
          </button>
        </div>

        <nav
          className="flex-1 space-y-6 overflow-y-auto px-3 py-6"
          aria-label={t("sidebar.navigation")}
        >
          <section>
            <h2
              className="mb-2 px-3 text-[10px] font-semibold
                tracking-[0.16em] text-stone-500"
            >
              {t("nav.daily")}
            </h2>

            <div className="space-y-1">{mainItems.map(renderNavItem)}</div>
          </section>

          <section>
            <button
              type="button"
              onClick={() => setOtherOpen((v) => !v)}
              aria-expanded={otherOpen}
              className="flex w-full items-center justify-between
                px-3 py-1 text-left"
            >
              <span
                className="text-[10px] font-semibold
                  tracking-[0.16em] text-stone-500"
              >
                {t("nav.otherFeatures")}
              </span>
              <ChevronDown
                size={14}
                className={`text-stone-400 transition-transform duration-200 ${
                  otherOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {otherOpen && (
              <div className="mt-2 space-y-1">
                {otherItems.map(renderNavItem)}
              </div>
            )}
          </section>

        </nav>

        <div className="border-t border-stone-200/80 p-4">
          <Link
            href="/login"
            onClick={() => setOpen(false)}
            className="flex items-center gap-3 rounded-xl
              bg-[#292D27] p-3.5 text-white
              transition hover:bg-[#3A4037]"
          >
            <UserRound size={20} strokeWidth={1.7} />

            <span className="min-w-0 flex-1">
              <span className="block text-sm font-medium">
                {t("nav.login")}
              </span>
              <span className="mt-0.5 block text-xs text-stone-300">
                {t("nav.loginDescription")}
              </span>
            </span>

            <ArrowUpRight size={18} />
          </Link>

          <p
            className="mt-4 text-center text-[10px]
              tracking-wide text-stone-400"
          >
            {t("sidebar.tagline")}
          </p>
        </div>
      </aside>
    </>
  );
}

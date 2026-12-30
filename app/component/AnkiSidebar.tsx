"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLanguage } from "@/app/component/AppLanguage";
import { onAuthStateChanged, signOut, type User } from "firebase/auth";
import { auth } from "@/lib/firebase";

import {
  X,
  Menu,
  BarChart3,
  Database,
  Layers3,
  Settings2,
  UserRound,
  ArrowUpRight,
  LogOut,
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
    "nav.dataManagement": "データ管理",
    "nav.realityCheck": "理解度分析",
    "nav.calendar": "学習カレンダー",
    "nav.decks": "暗記デッキ",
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
    "nav.logout": "ログアウト",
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
    "nav.dataManagement": "Datenverwaltung",
    "nav.realityCheck": "Lernanalyse",
    "nav.calendar": "Lernkalender",
    "nav.decks": "Karteikarten-Decks",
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
    "nav.logout": "Abmelden",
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
    "nav.dataManagement": "Data Management",
    "nav.realityCheck": "Understanding Analytics",
    "nav.calendar": "Study Calendar",
    "nav.decks": "Memorization Decks",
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
    "nav.logout": "Log out",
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
    "nav.dataManagement": "数据管理",
    "nav.realityCheck": "理解度分析",
    "nav.calendar": "学习日历",
    "nav.decks": "记忆牌组",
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
    "nav.logout": "退出登录",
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
    "nav.dataManagement": "資料管理",
    "nav.realityCheck": "理解度分析",
    "nav.calendar": "學習日曆",
    "nav.decks": "記憶牌組",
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
    "nav.logout": "登出",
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
    "nav.dataManagement": "Gestión de datos",
    "nav.realityCheck": "Análisis de comprensión",
    "nav.calendar": "Calendario de estudio",
    "nav.decks": "Mazos de memorización",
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
    "nav.logout": "Cerrar sesión",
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
    "nav.dataManagement": "Gestione dati",
    "nav.realityCheck": "Analisi della comprensione",
    "nav.calendar": "Calendario di studio",
    "nav.decks": "Mazzi di memorizzazione",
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
    "nav.logout": "Esci",
    "sidebar.mainMenu": "Menu principale",
    "sidebar.navigation": "Navigazione",
    "sidebar.tagline": "Your language learning journey",
  },
  ko: {
    "nav.daily": "매일 학습",
    "nav.otherFeatures": "기타 기능",
    "nav.analysis": "분석・관리",
    "nav.worldAndArchive": "세계관과 기록",
    "nav.games": "게임",
    "nav.studyData": "학습 데이터",
    "nav.dataManagement": "데이터 관리",
    "nav.realityCheck": "이해도 분석",
    "nav.calendar": "학습 캘린더",
    "nav.decks": "암기 덱",
    "nav.materials": "교재",
    "nav.exam": "시험・자격 연구실",
    "nav.plan": "학습 계획",
    "nav.world": "언어의 세계",
    "nav.gamesSection": "게임",
    "nav.petLife": "육성 게임",
    "nav.moments": "Little Moments",
    "nav.preferences": "설정",
    "nav.settings": "설정",
    "nav.open": "메뉴 열기",
    "nav.close": "메뉴 닫기",
    "nav.login": "로그인",
    "nav.loginDescription": "계정에 액세스",
    "nav.logout": "로그아웃",
    "sidebar.mainMenu": "메인 메뉴",
    "sidebar.navigation": "내비게이션",
    "sidebar.tagline": "Your language learning journey",
  },
  fr: {
    "nav.daily": "Étude quotidienne",
    "nav.otherFeatures": "Autres fonctions",
    "nav.analysis": "Analyse et gestion",
    "nav.worldAndArchive": "Univers et collection",
    "nav.games": "Jeux",
    "nav.studyData": "Données d'étude",
    "nav.dataManagement": "Gestion des données",
    "nav.realityCheck": "Analyse de compréhension",
    "nav.calendar": "Calendrier d'étude",
    "nav.decks": "Paquets de mémorisation",
    "nav.materials": "Matériel",
    "nav.exam": "Examens et certifications",
    "nav.plan": "Plan d'étude",
    "nav.world": "Monde des langues",
    "nav.gamesSection": "Jeux",
    "nav.petLife": "Jeu d'élevage",
    "nav.moments": "Little Moments",
    "nav.preferences": "Préférences",
    "nav.settings": "Paramètres",
    "nav.open": "Ouvrir le menu",
    "nav.close": "Fermer le menu",
    "nav.login": "Se connecter",
    "nav.loginDescription": "Accéder à votre compte",
    "nav.logout": "Se déconnecter",
    "sidebar.mainMenu": "Menu principal",
    "sidebar.navigation": "Navigation",
    "sidebar.tagline": "Your language learning journey",
  },
  pt: {
    "nav.daily": "Estudo diário",
    "nav.otherFeatures": "Outras funções",
    "nav.analysis": "Análise e gestão",
    "nav.worldAndArchive": "Mundo e coleção",
    "nav.games": "Jogos",
    "nav.studyData": "Dados de estudo",
    "nav.dataManagement": "Gestão de dados",
    "nav.realityCheck": "Análise de compreensão",
    "nav.calendar": "Calendário de estudo",
    "nav.decks": "Baralhos de memorização",
    "nav.materials": "Materiais",
    "nav.exam": "Exames e certificados",
    "nav.plan": "Plano de estudo",
    "nav.world": "Mundo dos idiomas",
    "nav.gamesSection": "Jogos",
    "nav.petLife": "Jogo de criação",
    "nav.moments": "Little Moments",
    "nav.preferences": "Preferências",
    "nav.settings": "Configurações",
    "nav.open": "Abrir menu",
    "nav.close": "Fechar menu",
    "nav.login": "Entrar",
    "nav.loginDescription": "Aceder à sua conta",
    "nav.logout": "Sair",
    "sidebar.mainMenu": "Menu principal",
    "sidebar.navigation": "Navegação",
    "sidebar.tagline": "Your language learning journey",
  },
  id: {
    "nav.daily": "Belajar harian",
    "nav.otherFeatures": "Fitur lainnya",
    "nav.analysis": "Analisis & pengelolaan",
    "nav.worldAndArchive": "Dunia & koleksi",
    "nav.games": "Permainan",
    "nav.studyData": "Data belajar",
    "nav.dataManagement": "Kelola Data",
    "nav.realityCheck": "Analisis pemahaman",
    "nav.calendar": "Kalender belajar",
    "nav.decks": "Dek Hafalan",
    "nav.materials": "Materi",
    "nav.exam": "Ujian & sertifikat",
    "nav.plan": "Rencana belajar",
    "nav.world": "Dunia bahasa",
    "nav.gamesSection": "Permainan",
    "nav.petLife": "Permainan peliharaan",
    "nav.moments": "Little Moments",
    "nav.preferences": "Preferensi",
    "nav.settings": "Pengaturan",
    "nav.open": "Buka menu",
    "nav.close": "Tutup menu",
    "nav.login": "Masuk",
    "nav.loginDescription": "Akses akun Anda",
    "nav.logout": "Keluar",
    "sidebar.mainMenu": "Menu utama",
    "sidebar.navigation": "Navigasi",
    "sidebar.tagline": "Your language learning journey",
  },
  ig: {
    "nav.daily": "Mmụta kwa ụbọchị",
    "nav.otherFeatures": "Atụmatụ ndị ọzọ",
    "nav.analysis": "Nyocha na njikwa",
    "nav.worldAndArchive": "Ụwa na ndekọ",
    "nav.games": "Egwuregwu",
    "nav.studyData": "Data mmụta",
    "nav.dataManagement": "Njikwa Data",
    "nav.realityCheck": "Nyocha nghọta",
    "nav.calendar": "Kalenda mmụta",
    "nav.decks": "Ngwugwu Ncheta",
    "nav.materials": "Ihe mmụta",
    "nav.exam": "Ụlọ nyocha ule na asambodo",
    "nav.plan": "Atụmatụ mmụta",
    "nav.world": "Ụwa asụsụ",
    "nav.gamesSection": "Egwuregwu",
    "nav.petLife": "Egwuregwu ịzụlite",
    "nav.moments": "Little Moments",
    "nav.preferences": "Ntọala",
    "nav.settings": "Ntọala",
    "nav.open": "Mepee menu",
    "nav.close": "Mechie menu",
    "nav.login": "Banye",
    "nav.loginDescription": "Nweta akaụntụ gị",
    "nav.logout": "Pụọ",
    "sidebar.mainMenu": "Menu isi",
    "sidebar.navigation": "Njem",
    "sidebar.tagline": "Your language learning journey",
  },
  "sv": {
    "nav.daily": "Dagliga studier",
    "nav.otherFeatures": "Fler funktioner",
    "nav.analysis": "Analys och hantering",
    "nav.worldAndArchive": "Värld och samling",
    "nav.games": "Spel",
    "nav.studyData": "Studiedata",
    "nav.dataManagement": "Datahantering",
    "nav.realityCheck": "Förståelseanalys",
    "nav.calendar": "Studiekalender",
    "nav.decks": "Minneslekar",
    "nav.materials": "Material",
    "nav.exam": "Provobservatorium",
    "nav.plan": "Studieplan",
    "nav.world": "Språkvärld",
    "nav.gamesSection": "Spel",
    "nav.petLife": "Husdjursliv",
    "nav.moments": "Little Moments",
    "nav.preferences": "Preferenser",
    "nav.settings": "Inställningar",
    "nav.open": "Öppna menyn",
    "nav.close": "Stäng menyn",
    "nav.login": "Logga in",
    "nav.loginDescription": "Gå till ditt konto",
    "nav.logout": "Logga ut",
    "sidebar.mainMenu": "Huvudmeny",
    "sidebar.navigation": "Navigering",
    "sidebar.tagline": "Din språkinlärningsresa"
  },
  "nb": {
    "nav.daily": "Daglige studier",
    "nav.otherFeatures": "Flere funksjoner",
    "nav.analysis": "Analyse og administrasjon",
    "nav.worldAndArchive": "Verden og samling",
    "nav.games": "Spill",
    "nav.studyData": "Studiedata",
    "nav.dataManagement": "Datahåndtering",
    "nav.realityCheck": "Forståelsesanalyse",
    "nav.calendar": "Studiekalender",
    "nav.decks": "Kortstokker for memorering",
    "nav.materials": "Materiale",
    "nav.exam": "Eksamensobservatorium",
    "nav.plan": "Studieplan",
    "nav.world": "Språkverden",
    "nav.gamesSection": "Spill",
    "nav.petLife": "Kjæledyrliv",
    "nav.moments": "Little Moments",
    "nav.preferences": "Preferanser",
    "nav.settings": "Innstillinger",
    "nav.open": "Åpne menyen",
    "nav.close": "Lukk menyen",
    "nav.login": "Logg inn",
    "nav.loginDescription": "Gå til kontoen din",
    "nav.logout": "Logg ut",
    "sidebar.mainMenu": "Hovedmeny",
    "sidebar.navigation": "Navigasjon",
    "sidebar.tagline": "Din språklæringsreise"
  },
  "da": {
    "nav.daily": "Dagligt studie",
    "nav.otherFeatures": "Flere funktioner",
    "nav.analysis": "Analyse og administration",
    "nav.worldAndArchive": "Verden og samling",
    "nav.games": "Spil",
    "nav.studyData": "Studiedata",
    "nav.dataManagement": "Datahåndtering",
    "nav.realityCheck": "Forståelsesanalyse",
    "nav.calendar": "Studiekalender",
    "nav.decks": "Kortbunker til memorering",
    "nav.materials": "Materiale",
    "nav.exam": "Eksamensobservatorium",
    "nav.plan": "Studieplan",
    "nav.world": "Sprogverden",
    "nav.gamesSection": "Spil",
    "nav.petLife": "Kæledyrliv",
    "nav.moments": "Little Moments",
    "nav.preferences": "Præferencer",
    "nav.settings": "Indstillinger",
    "nav.open": "Åbn menuen",
    "nav.close": "Luk menuen",
    "nav.login": "Log ind",
    "nav.loginDescription": "Gå til din konto",
    "nav.logout": "Log ud",
    "sidebar.mainMenu": "Hovedmenu",
    "sidebar.navigation": "Navigation",
    "sidebar.tagline": "Din sproglæringsrejse"
  },
  "fi": {
    "nav.daily": "Päivittäinen opiskelu",
    "nav.otherFeatures": "Lisää toimintoja",
    "nav.analysis": "Analytiikka ja hallinta",
    "nav.worldAndArchive": "Maailma ja kokoelma",
    "nav.games": "Pelit",
    "nav.studyData": "Opiskelutiedot",
    "nav.dataManagement": "Tietojen hallinta",
    "nav.realityCheck": "Ymmärtämisen analytiikka",
    "nav.calendar": "Opiskelukalenteri",
    "nav.decks": "Muistikorttipakat",
    "nav.materials": "Materiaalit",
    "nav.exam": "Koeobservatorio",
    "nav.plan": "Opiskelusuunnitelma",
    "nav.world": "Kielimaailma",
    "nav.gamesSection": "Pelit",
    "nav.petLife": "Lemmikkielämä",
    "nav.moments": "Little Moments",
    "nav.preferences": "Mieltymykset",
    "nav.settings": "Asetukset",
    "nav.open": "Avaa valikko",
    "nav.close": "Sulje valikko",
    "nav.login": "Kirjaudu sisään",
    "nav.loginDescription": "Siirry tilillesi",
    "nav.logout": "Kirjaudu ulos",
    "sidebar.mainMenu": "Päävalikko",
    "sidebar.navigation": "Navigointi",
    "sidebar.tagline": "Kielenoppimismatkasi"
  },
  "nl": {
    "nav.daily": "Dagelijkse studie",
    "nav.otherFeatures": "Meer functies",
    "nav.analysis": "Analyse en beheer",
    "nav.worldAndArchive": "Wereld en collectie",
    "nav.games": "Games",
    "nav.studyData": "Studiegegevens",
    "nav.dataManagement": "Gegevensbeheer",
    "nav.realityCheck": "Begripsanalyse",
    "nav.calendar": "Studiekalender",
    "nav.decks": "Onthoud-decks",
    "nav.materials": "Materialen",
    "nav.exam": "Examenobservatorium",
    "nav.plan": "Studieplan",
    "nav.world": "Talenwereld",
    "nav.gamesSection": "Games",
    "nav.petLife": "Huisdierenleven",
    "nav.moments": "Little Moments",
    "nav.preferences": "Voorkeuren",
    "nav.settings": "Instellingen",
    "nav.open": "Menu openen",
    "nav.close": "Menu sluiten",
    "nav.login": "Inloggen",
    "nav.loginDescription": "Ga naar je account",
    "nav.logout": "Uitloggen",
    "sidebar.mainMenu": "Hoofdmenu",
    "sidebar.navigation": "Navigatie",
    "sidebar.tagline": "Jouw talenleerreis"
  },
  "pl": {
    "nav.daily": "Codzienna nauka",
    "nav.otherFeatures": "Więcej funkcji",
    "nav.analysis": "Analityka i zarządzanie",
    "nav.worldAndArchive": "Świat i kolekcja",
    "nav.games": "Gry",
    "nav.studyData": "Dane nauki",
    "nav.dataManagement": "Zarządzanie danymi",
    "nav.realityCheck": "Analityka rozumienia",
    "nav.calendar": "Kalendarz nauki",
    "nav.decks": "Zestawy do zapamiętywania",
    "nav.materials": "Materiały",
    "nav.exam": "Obserwatorium egzaminów",
    "nav.plan": "Plan nauki",
    "nav.world": "Świat języków",
    "nav.gamesSection": "Gry",
    "nav.petLife": "Życie zwierzaka",
    "nav.moments": "Małe chwile",
    "nav.preferences": "Preferencje",
    "nav.settings": "Ustawienia",
    "nav.open": "Otwórz menu",
    "nav.close": "Zamknij menu",
    "nav.login": "Zaloguj się",
    "nav.loginDescription": "Przejdź do swojego konta",
    "nav.logout": "Wyloguj się",
    "sidebar.mainMenu": "Menu główne",
    "sidebar.navigation": "Nawigacja",
    "sidebar.tagline": "Twoja podróż w nauce języków"
  },
  "cs": {
    "nav.daily": "Každodenní studium",
    "nav.otherFeatures": "Další funkce",
    "nav.analysis": "Analytika a správa",
    "nav.worldAndArchive": "Svět a sbírka",
    "nav.games": "Hry",
    "nav.studyData": "Studijní data",
    "nav.dataManagement": "Správa dat",
    "nav.realityCheck": "Analytika porozumění",
    "nav.calendar": "Studijní kalendář",
    "nav.decks": "Balíčky k zapamatování",
    "nav.materials": "Materiály",
    "nav.exam": "Zkoušková observatoř",
    "nav.plan": "Studijní plán",
    "nav.world": "Svět jazyků",
    "nav.gamesSection": "Hry",
    "nav.petLife": "Život mazlíčka",
    "nav.moments": "Malé chvíle",
    "nav.preferences": "Předvolby",
    "nav.settings": "Nastavení",
    "nav.open": "Otevřít nabídku",
    "nav.close": "Zavřít nabídku",
    "nav.login": "Přihlásit se",
    "nav.loginDescription": "Přístup k vašemu účtu",
    "nav.logout": "Odhlásit se",
    "sidebar.mainMenu": "Hlavní nabídka",
    "sidebar.navigation": "Navigace",
    "sidebar.tagline": "Vaše cesta za jazyky"
  },
  "ro": {
    "nav.analysis": "Analiză și gestionare",
    "nav.calendar": "Calendar de studiu",
    "nav.close": "Închide meniul",
    "nav.daily": "Studiu zilnic",
    "nav.decks": "Pachete de memorare",
    "nav.exam": "Observatorul examenelor",
    "nav.games": "Jocuri",
    "nav.gamesSection": "Jocuri",
    "nav.login": "Conectează-te",
    "nav.loginDescription": "Accesează-ți contul",
    "nav.logout": "Deconectare",
    "nav.materials": "Materiale",
    "nav.moments": "Little Moments",
    "nav.open": "Deschide meniul",
    "nav.otherFeatures": "Mai multe funcții",
    "nav.petLife": "Viața animalului de companie",
    "nav.plan": "Plan de studiu",
    "nav.preferences": "Preferințe",
    "nav.realityCheck": "Analiza înțelegerii",
    "nav.settings": "Setări",
    "nav.studyData": "Date de studiu",
    "nav.dataManagement": "Gestionare date",
    "nav.world": "Lumea limbilor",
    "nav.worldAndArchive": "Lume și colecție",
    "sidebar.mainMenu": "Meniu principal",
    "sidebar.navigation": "Navigare",
    "sidebar.tagline": "Călătoria ta de învățare a limbilor"
  },
  "hu": {
    "nav.analysis": "Elemzés és kezelés",
    "nav.calendar": "Tanulási naptár",
    "nav.close": "Menü bezárása",
    "nav.daily": "Napi tanulás",
    "nav.decks": "Memorizáló csomagok",
    "nav.exam": "Vizsgafigyelő",
    "nav.games": "Játékok",
    "nav.gamesSection": "Játékok",
    "nav.login": "Bejelentkezés",
    "nav.loginDescription": "Fiókod elérése",
    "nav.logout": "Kijelentkezés",
    "nav.materials": "Tananyagok",
    "nav.moments": "Little Moments",
    "nav.open": "Menü megnyitása",
    "nav.otherFeatures": "További funkciók",
    "nav.petLife": "Kisállat élete",
    "nav.plan": "Tanulási terv",
    "nav.preferences": "Beállítások",
    "nav.realityCheck": "Megértés elemzése",
    "nav.settings": "Beállítások",
    "nav.studyData": "Tanulási adatok",
    "nav.dataManagement": "Adatkezelés",
    "nav.world": "Nyelvi világ",
    "nav.worldAndArchive": "Világ és gyűjtemény",
    "sidebar.mainMenu": "Főmenü",
    "sidebar.navigation": "Navigáció",
    "sidebar.tagline": "Nyelvtanulási utad"
  },
  "hr": {
    "nav.daily": "Svakodnevno učenje",
    "nav.otherFeatures": "Više funkcija",
    "nav.analysis": "Analitika i upravljanje",
    "nav.worldAndArchive": "Svijet i zbirka",
    "nav.games": "Igre",
    "nav.studyData": "Podaci o učenju",
    "nav.dataManagement": "Upravljanje podacima",
    "nav.realityCheck": "Analitika razumijevanja",
    "nav.calendar": "Kalendar učenja",
    "nav.decks": "Setovi za pamćenje",
    "nav.materials": "Materijali",
    "nav.exam": "Ispitni opservatorij",
    "nav.plan": "Plan učenja",
    "nav.world": "Svijet jezika",
    "nav.gamesSection": "Igre",
    "nav.petLife": "Život ljubimca",
    "nav.moments": "Mali trenuci",
    "nav.preferences": "Preferencije",
    "nav.settings": "Postavke",
    "nav.open": "Otvori izbornik",
    "nav.close": "Zatvori izbornik",
    "nav.login": "Prijavi se",
    "nav.loginDescription": "Pristup tvom računu",
    "nav.logout": "Odjava",
    "sidebar.mainMenu": "Glavni izbornik",
    "sidebar.navigation": "Navigacija",
    "sidebar.tagline": "Tvoje putovanje u učenju jezika"
  },
  "sr": {
    "nav.daily": "Svakodnevno učenje",
    "nav.otherFeatures": "Više funkcija",
    "nav.analysis": "Analitika i upravljanje",
    "nav.worldAndArchive": "Svet i zbirka",
    "nav.games": "Igre",
    "nav.studyData": "Podaci o učenju",
    "nav.dataManagement": "Управљање подацима",
    "nav.realityCheck": "Analitika razumevanja",
    "nav.calendar": "Kalendar učenja",
    "nav.decks": "Setovi za pamćenje",
    "nav.materials": "Materijali",
    "nav.exam": "Ispitna opservatorija",
    "nav.plan": "Plan učenja",
    "nav.world": "Svet jezika",
    "nav.gamesSection": "Igre",
    "nav.petLife": "Život ljubimca",
    "nav.moments": "Mali trenuci",
    "nav.preferences": "Preferencije",
    "nav.settings": "Podešavanja",
    "nav.open": "Otvori meni",
    "nav.close": "Zatvori meni",
    "nav.login": "Prijavi se",
    "nav.loginDescription": "Pristup tvom nalogu",
    "nav.logout": "Одјава",
    "sidebar.mainMenu": "Glavni meni",
    "sidebar.navigation": "Navigacija",
    "sidebar.tagline": "Tvoje putovanje u učenju jezika"
  },
  "bg": {
    "nav.analysis": "Анализ и управление",
    "nav.calendar": "Календар на ученето",
    "nav.close": "Затвори менюто",
    "nav.daily": "Ежедневно учене",
    "nav.decks": "Комплекти за запаметяване",
    "nav.exam": "Обсерватория на изпитите",
    "nav.games": "Игри",
    "nav.gamesSection": "Игри",
    "nav.login": "Вход",
    "nav.loginDescription": "Достъп до профила ти",
    "nav.logout": "Изход",
    "nav.materials": "Материали",
    "nav.moments": "Little Moments",
    "nav.open": "Отвори менюто",
    "nav.otherFeatures": "Още функции",
    "nav.petLife": "Живот на домашния любимец",
    "nav.plan": "План за учене",
    "nav.preferences": "Предпочитания",
    "nav.realityCheck": "Анализ на разбирането",
    "nav.settings": "Настройки",
    "nav.studyData": "Данни за учене",
    "nav.dataManagement": "Управление на данни",
    "nav.world": "Езиков свят",
    "nav.worldAndArchive": "Свят и колекция",
    "sidebar.mainMenu": "Главно меню",
    "sidebar.navigation": "Навигация",
    "sidebar.tagline": "Твоето пътешествие в изучаването на езици"
  },
  "sk": {
    "nav.daily": "Každodenné štúdium",
    "nav.otherFeatures": "Ďalšie funkcie",
    "nav.analysis": "Analytika a správa",
    "nav.worldAndArchive": "Svet a zbierka",
    "nav.games": "Hry",
    "nav.studyData": "Študijné dáta",
    "nav.dataManagement": "Správa dát",
    "nav.realityCheck": "Analytika porozumenia",
    "nav.calendar": "Študijný kalendár",
    "nav.decks": "Balíčky na zapamätanie",
    "nav.materials": "Materiály",
    "nav.exam": "Skúškové observatórium",
    "nav.plan": "Študijný plán",
    "nav.world": "Svet jazykov",
    "nav.gamesSection": "Hry",
    "nav.petLife": "Život domáceho miláčika",
    "nav.moments": "Malé chvíle",
    "nav.preferences": "Predvoľby",
    "nav.settings": "Nastavenia",
    "nav.open": "Otvoriť ponuku",
    "nav.close": "Zavrieť ponuku",
    "nav.login": "Prihlásiť sa",
    "nav.loginDescription": "Prístup k vášmu účtu",
    "nav.logout": "Odhlásiť sa",
    "sidebar.mainMenu": "Hlavná ponuka",
    "sidebar.navigation": "Navigácia",
    "sidebar.tagline": "Vaša cesta za jazykmi"
  },
  "lt": {
    "nav.daily": "Kasdienis mokymasis",
    "nav.otherFeatures": "Daugiau funkcijų",
    "nav.analysis": "Analitika ir valdymas",
    "nav.worldAndArchive": "Pasaulis ir kolekcija",
    "nav.games": "Žaidimai",
    "nav.studyData": "Mokymosi duomenys",
    "nav.dataManagement": "Duomenų valdymas",
    "nav.realityCheck": "Supratimo analitika",
    "nav.calendar": "Mokymosi kalendorius",
    "nav.decks": "Kortelių rinkiniai įsiminimui",
    "nav.materials": "Medžiaga",
    "nav.exam": "Egzaminų observatorija",
    "nav.plan": "Mokymosi planas",
    "nav.world": "Kalbų pasaulis",
    "nav.gamesSection": "Žaidimai",
    "nav.petLife": "Augintinio gyvenimas",
    "nav.moments": "Mažos akimirkos",
    "nav.preferences": "Nuostatos",
    "nav.settings": "Nustatymai",
    "nav.open": "Atidaryti meniu",
    "nav.close": "Uždaryti meniu",
    "nav.login": "Prisijungti",
    "nav.loginDescription": "Prieiti prie paskyros",
    "nav.logout": "Atsijungti",
    "sidebar.mainMenu": "Pagrindinis meniu",
    "sidebar.navigation": "Navigacija",
    "sidebar.tagline": "Jūsų kalbų mokymosi kelionė"
  },
  "lv": {
    "nav.daily": "Ikdienas mācības",
    "nav.otherFeatures": "Vairāk funkciju",
    "nav.analysis": "Analītika un pārvaldība",
    "nav.worldAndArchive": "Pasaule un kolekcija",
    "nav.games": "Spēles",
    "nav.studyData": "Mācību dati",
    "nav.dataManagement": "Datu pārvaldība",
    "nav.realityCheck": "Izpratnes analītika",
    "nav.calendar": "Mācību kalendārs",
    "nav.decks": "Kartīšu komplekti iegaumēšanai",
    "nav.materials": "Materiāli",
    "nav.exam": "Eksāmenu observatorija",
    "nav.plan": "Mācību plāns",
    "nav.world": "Valodu pasaule",
    "nav.gamesSection": "Spēles",
    "nav.petLife": "Mājdzīvnieka dzīve",
    "nav.moments": "Mazie mirkļi",
    "nav.preferences": "Preferences",
    "nav.settings": "Iestatījumi",
    "nav.open": "Atvērt izvēlni",
    "nav.close": "Aizvērt izvēlni",
    "nav.login": "Pieteikties",
    "nav.loginDescription": "Piekļūt savam kontam",
    "nav.logout": "Izrakstīties",
    "sidebar.mainMenu": "Galvenā izvēlne",
    "sidebar.navigation": "Navigācija",
    "sidebar.tagline": "Jūsu valodu apguves ceļš"
  },
  "et": {
    "nav.daily": "Igapäevane õppimine",
    "nav.otherFeatures": "Rohkem funktsioone",
    "nav.analysis": "Analüütika ja haldus",
    "nav.worldAndArchive": "Maailm ja kogu",
    "nav.games": "Mängud",
    "nav.studyData": "Õppeandmed",
    "nav.dataManagement": "Andmehaldus",
    "nav.realityCheck": "Mõistmise analüütika",
    "nav.calendar": "Õpikalender",
    "nav.decks": "Meeldejätmise pakid",
    "nav.materials": "Materjalid",
    "nav.exam": "Eksamite observatoorium",
    "nav.plan": "Õppeplaan",
    "nav.world": "Keelte maailm",
    "nav.gamesSection": "Mängud",
    "nav.petLife": "Lemmiku elu",
    "nav.moments": "Väikesed hetked",
    "nav.preferences": "Eelistused",
    "nav.settings": "Seaded",
    "nav.open": "Ava menüü",
    "nav.close": "Sulge menüü",
    "nav.login": "Logi sisse",
    "nav.loginDescription": "Pääse oma kontole",
    "nav.logout": "Logi välja",
    "sidebar.mainMenu": "Peamenüü",
    "sidebar.navigation": "Navigeerimine",
    "sidebar.tagline": "Sinu keeleõppeteekond"
  },
  "is": {
    "nav.daily": "Daglegt nám",
    "nav.otherFeatures": "Fleiri eiginleikar",
    "nav.analysis": "Greining og stjórnun",
    "nav.worldAndArchive": "Heimur og safn",
    "nav.games": "Leikir",
    "nav.studyData": "Námsgögn",
    "nav.dataManagement": "Gagnastjórnun",
    "nav.realityCheck": "Skilningsgreining",
    "nav.calendar": "Námsdagatal",
    "nav.decks": "Minnisstokkar",
    "nav.materials": "Efni",
    "nav.exam": "Prófastjörnustöð",
    "nav.plan": "Námsáætlun",
    "nav.world": "Tungumálaheimur",
    "nav.gamesSection": "Leikir",
    "nav.petLife": "Gæludýralíf",
    "nav.moments": "Litlar stundir",
    "nav.preferences": "Kjörstillingar",
    "nav.settings": "Stillingar",
    "nav.open": "Opna valmynd",
    "nav.close": "Loka valmynd",
    "nav.login": "Skrá inn",
    "nav.loginDescription": "Fá aðgang að reikningnum þínum",
    "nav.logout": "Útskrá",
    "sidebar.mainMenu": "Aðalvalmynd",
    "sidebar.navigation": "Flakk",
    "sidebar.tagline": "Tungumálanámsferðalagið þitt"
  },
  "ca": {
    "nav.analysis": "Anàlisi i gestió",
    "nav.calendar": "Calendari d'estudi",
    "nav.close": "Tanca el menú",
    "nav.daily": "Estudi diari",
    "nav.decks": "Malls de memorització",
    "nav.exam": "Observatori d'exàmens",
    "nav.games": "Jocs",
    "nav.gamesSection": "Jocs",
    "nav.login": "Inicia la sessió",
    "nav.loginDescription": "Accedeix al teu compte",
    "nav.logout": "Tanca la sessió",
    "nav.materials": "Materials",
    "nav.moments": "Little Moments",
    "nav.open": "Obre el menú",
    "nav.otherFeatures": "Més funcions",
    "nav.petLife": "Vida de la mascota",
    "nav.plan": "Pla d'estudi",
    "nav.preferences": "Preferències",
    "nav.realityCheck": "Anàlisi de comprensió",
    "nav.settings": "Configuració",
    "nav.studyData": "Dades d'estudi",
    "nav.dataManagement": "Gestió de dades",
    "nav.world": "Món dels idiomes",
    "nav.worldAndArchive": "Món i col·lecció",
    "sidebar.mainMenu": "Menú principal",
    "sidebar.navigation": "Navegació",
    "sidebar.tagline": "El teu viatge d'aprenentatge d'idiomes"
  },
  "el": {
    "nav.analysis": "Ανάλυση και διαχείριση",
    "nav.calendar": "Ημερολόγιο μελέτης",
    "nav.close": "Κλείσιμο μενού",
    "nav.daily": "Καθημερινή μελέτη",
    "nav.decks": "Σετ απομνημόνευσης",
    "nav.exam": "Παρατηρητήριο εξετάσεων",
    "nav.games": "Παιχνίδια",
    "nav.gamesSection": "Παιχνίδια",
    "nav.login": "Σύνδεση",
    "nav.loginDescription": "Πρόσβαση στον λογαριασμό σου",
    "nav.logout": "Αποσύνδεση",
    "nav.materials": "Υλικό",
    "nav.moments": "Little Moments",
    "nav.open": "Άνοιγμα μενού",
    "nav.otherFeatures": "Περισσότερες λειτουργίες",
    "nav.petLife": "Ζωή κατοικιδίου",
    "nav.plan": "Πλάνο μελέτης",
    "nav.preferences": "Προτιμήσεις",
    "nav.realityCheck": "Ανάλυση κατανόησης",
    "nav.settings": "Ρυθμίσεις",
    "nav.studyData": "Δεδομένα μελέτης",
    "nav.dataManagement": "Διαχείριση δεδομένων",
    "nav.world": "Κόσμος γλωσσών",
    "nav.worldAndArchive": "Κόσμος και συλλογή",
    "sidebar.mainMenu": "Κύριο μενού",
    "sidebar.navigation": "Πλοήγηση",
    "sidebar.tagline": "Το ταξίδι σου στην εκμάθηση γλωσσών"
  },
  "tr": {
    "nav.daily": "Günlük Çalışma",
    "nav.otherFeatures": "Diğer özellikler",
    "nav.analysis": "Analiz ve Yönetim",
    "nav.worldAndArchive": "Dünya ve Koleksiyon",
    "nav.games": "Oyunlar",
    "nav.studyData": "Çalışma Verileri",
    "nav.dataManagement": "Veri Yönetimi",
    "nav.realityCheck": "Anlama Analizi",
    "nav.calendar": "Çalışma Takvimi",
    "nav.decks": "Ezber Desteleri",
    "nav.materials": "Materyaller",
    "nav.exam": "Sınav Gözlemevi",
    "nav.plan": "Çalışma Planı",
    "nav.world": "Dil Dünyası",
    "nav.gamesSection": "Oyunlar",
    "nav.petLife": "Evcil Hayvan Yaşamı",
    "nav.moments": "Küçük Anlar",
    "nav.preferences": "Tercihler",
    "nav.settings": "Ayarlar",
    "nav.open": "Menüyü aç",
    "nav.close": "Menüyü kapat",
    "nav.login": "Giriş yap",
    "nav.loginDescription": "Hesabınıza erişin",
    "nav.logout": "Çıkış yap",
    "sidebar.mainMenu": "Ana menü",
    "sidebar.navigation": "Gezinme",
    "sidebar.tagline": "Dil öğrenme yolculuğunuz"
  },
  "ru": {
    "nav.daily": "Ежедневная учёба",
    "nav.otherFeatures": "Ещё функции",
    "nav.analysis": "Аналитика и управление",
    "nav.worldAndArchive": "Мир и коллекция",
    "nav.games": "Игры",
    "nav.studyData": "Учебные данные",
    "nav.dataManagement": "Управление данными",
    "nav.realityCheck": "Аналитика понимания",
    "nav.calendar": "Календарь учёбы",
    "nav.decks": "Колоды для запоминания",
    "nav.materials": "Материалы",
    "nav.exam": "Экзаменационная обсерватория",
    "nav.plan": "План учёбы",
    "nav.world": "Языковой мир",
    "nav.gamesSection": "Игры",
    "nav.petLife": "Жизнь питомца",
    "nav.moments": "Маленькие моменты",
    "nav.preferences": "Предпочтения",
    "nav.settings": "Настройки",
    "nav.open": "Открыть меню",
    "nav.close": "Закрыть меню",
    "nav.login": "Войти",
    "nav.loginDescription": "Доступ к аккаунту",
    "nav.logout": "Выйти",
    "sidebar.mainMenu": "Главное меню",
    "sidebar.navigation": "Навигация",
    "sidebar.tagline": "Ваш путь изучения языков"
  },
  "uk": {
    "nav.daily": "Щоденне навчання",
    "nav.otherFeatures": "Ще функції",
    "nav.analysis": "Аналітика та керування",
    "nav.worldAndArchive": "Світ і колекція",
    "nav.games": "Ігри",
    "nav.studyData": "Навчальні дані",
    "nav.dataManagement": "Керування даними",
    "nav.realityCheck": "Аналітика розуміння",
    "nav.calendar": "Календар навчання",
    "nav.decks": "Колоди для запам'ятовування",
    "nav.materials": "Матеріали",
    "nav.exam": "Екзаменаційна обсерваторія",
    "nav.plan": "План навчання",
    "nav.world": "Мовний світ",
    "nav.gamesSection": "Ігри",
    "nav.petLife": "Життя улюбленця",
    "nav.moments": "Маленькі моменти",
    "nav.preferences": "Вподобання",
    "nav.settings": "Налаштування",
    "nav.open": "Відкрити меню",
    "nav.close": "Закрити меню",
    "nav.login": "Увійти",
    "nav.loginDescription": "Доступ до облікового запису",
    "nav.logout": "Вийти",
    "sidebar.mainMenu": "Головне меню",
    "sidebar.navigation": "Навігація",
    "sidebar.tagline": "Ваша подорож вивчення мов"
  },
  "ar": {
    "nav.daily": "الدراسة اليومية",
    "nav.otherFeatures": "ميزات أخرى",
    "nav.analysis": "التحليلات والإدارة",
    "nav.worldAndArchive": "العالم والمجموعة",
    "nav.games": "الألعاب",
    "nav.studyData": "بيانات الدراسة",
    "nav.dataManagement": "إدارة البيانات",
    "nav.realityCheck": "تحليلات الفهم",
    "nav.calendar": "تقويم الدراسة",
    "nav.decks": "مجموعات الحفظ",
    "nav.materials": "المواد",
    "nav.exam": "مرصد الامتحانات",
    "nav.plan": "خطة الدراسة",
    "nav.world": "عالم اللغات",
    "nav.gamesSection": "الألعاب",
    "nav.petLife": "حياة الحيوان الأليف",
    "nav.moments": "لحظات صغيرة",
    "nav.preferences": "التفضيلات",
    "nav.settings": "الإعدادات",
    "nav.open": "فتح القائمة",
    "nav.close": "إغلاق القائمة",
    "nav.login": "تسجيل الدخول",
    "nav.loginDescription": "الوصول إلى حسابك",
    "nav.logout": "تسجيل الخروج",
    "sidebar.mainMenu": "القائمة الرئيسية",
    "sidebar.navigation": "التنقل",
    "sidebar.tagline": "رحلتك في تعلم اللغات"
  },
  "hi": {
    "nav.analysis": "विश्लेषण और प्रबंधन",
    "nav.calendar": "अध्ययन कैलेंडर",
    "nav.close": "मेनू बंद करें",
    "nav.daily": "रोज़ की पढ़ाई",
    "nav.decks": "याद करने के डेक",
    "nav.exam": "परीक्षा वेधशाला",
    "nav.games": "गेम",
    "nav.gamesSection": "गेम",
    "nav.login": "लॉग इन",
    "nav.loginDescription": "अपने खाते तक पहुँचें",
    "nav.logout": "लॉग आउट",
    "nav.materials": "सामग्री",
    "nav.moments": "Little Moments",
    "nav.open": "मेनू खोलें",
    "nav.otherFeatures": "और सुविधाएँ",
    "nav.petLife": "Pet Life",
    "nav.plan": "अध्ययन योजना",
    "nav.preferences": "प्राथमिकताएँ",
    "nav.realityCheck": "समझ का विश्लेषण",
    "nav.settings": "सेटिंग्स",
    "nav.studyData": "अध्ययन डेटा",
    "nav.dataManagement": "डेटा प्रबंधन",
    "nav.world": "भाषा दुनिया",
    "nav.worldAndArchive": "दुनिया और संग्रह",
    "sidebar.mainMenu": "मुख्य मेनू",
    "sidebar.navigation": "नेविगेशन",
    "sidebar.tagline": "आपकी भाषा सीखने की यात्रा"
  },
  "bn": {
    "nav.analysis": "বিশ্লেষণ ও ব্যবস্থাপনা",
    "nav.calendar": "পড়ার ক্যালেন্ডার",
    "nav.close": "মেনু বন্ধ করুন",
    "nav.daily": "প্রতিদিনের পড়া",
    "nav.decks": "মুখস্থ করার ডেক",
    "nav.exam": "পরীক্ষা পর্যবেক্ষণ",
    "nav.games": "গেম",
    "nav.gamesSection": "গেম",
    "nav.login": "লগ ইন",
    "nav.loginDescription": "আপনার অ্যাকাউন্টে যান",
    "nav.logout": "লগ আউট",
    "nav.materials": "উপকরণ",
    "nav.moments": "Little Moments",
    "nav.open": "মেনু খুলুন",
    "nav.otherFeatures": "আরও ফিচার",
    "nav.petLife": "Pet Life",
    "nav.plan": "পড়ার পরিকল্পনা",
    "nav.preferences": "পছন্দ",
    "nav.realityCheck": "বোঝার বিশ্লেষণ",
    "nav.settings": "সেটিংস",
    "nav.studyData": "পড়ার ডেটা",
    "nav.dataManagement": "ডেটা ব্যবস্থাপনা",
    "nav.world": "ভাষার বিশ্ব",
    "nav.worldAndArchive": "বিশ্ব ও সংগ্রহ",
    "sidebar.mainMenu": "প্রধান মেনু",
    "sidebar.navigation": "নেভিগেশন",
    "sidebar.tagline": "আপনার ভাষা শেখার যাত্রা"
  },
  "ur": {
    "nav.daily": "روزانہ مطالعہ",
    "nav.otherFeatures": "مزید خصوصیات",
    "nav.analysis": "تجزیات اور انتظام",
    "nav.worldAndArchive": "دنیا اور مجموعہ",
    "nav.games": "کھیل",
    "nav.studyData": "مطالعے کا ڈیٹا",
    "nav.dataManagement": "ڈیٹا مینجمنٹ",
    "nav.realityCheck": "سمجھ کے تجزیات",
    "nav.calendar": "مطالعے کا کیلنڈر",
    "nav.decks": "یاد کرنے کے ڈیکس",
    "nav.materials": "مواد",
    "nav.exam": "امتحان آبزرویٹری",
    "nav.plan": "مطالعے کا منصوبہ",
    "nav.world": "زبانوں کی دنیا",
    "nav.gamesSection": "کھیل",
    "nav.petLife": "پالتو کی زندگی",
    "nav.moments": "چھوٹے لمحے",
    "nav.preferences": "ترجیحات",
    "nav.settings": "ترتیبات",
    "nav.open": "مینیو کھولیں",
    "nav.close": "مینیو بند کریں",
    "nav.login": "لاگ ان کریں",
    "nav.loginDescription": "اپنے اکاؤنٹ تک رسائی",
    "nav.logout": "لاگ آؤٹ",
    "sidebar.mainMenu": "مین مینیو",
    "sidebar.navigation": "نیویگیشن",
    "sidebar.tagline": "آپ کا زبان سیکھنے کا سفر"
  },
  "fa": {
    "nav.daily": "مطالعه روزانه",
    "nav.otherFeatures": "امکانات بیشتر",
    "nav.analysis": "تحلیل و مدیریت",
    "nav.worldAndArchive": "جهان و مجموعه",
    "nav.games": "بازی‌ها",
    "nav.studyData": "داده‌های مطالعه",
    "nav.dataManagement": "مدیریت داده‌ها",
    "nav.realityCheck": "تحلیل درک",
    "nav.calendar": "تقویم مطالعه",
    "nav.decks": "دسته‌های حفظی",
    "nav.materials": "مواد آموزشی",
    "nav.exam": "رصدخانه آزمون",
    "nav.plan": "برنامه مطالعه",
    "nav.world": "جهان زبان‌ها",
    "nav.gamesSection": "بازی‌ها",
    "nav.petLife": "زندگی حیوان خانگی",
    "nav.moments": "لحظه‌های کوچک",
    "nav.preferences": "ترجیحات",
    "nav.settings": "تنظیمات",
    "nav.open": "باز کردن منو",
    "nav.close": "بستن منو",
    "nav.login": "ورود",
    "nav.loginDescription": "دسترسی به حساب شما",
    "nav.logout": "خروج",
    "sidebar.mainMenu": "منوی اصلی",
    "sidebar.navigation": "ناوبری",
    "sidebar.tagline": "سفر یادگیری زبان شما"
  },
  "he": {
    "nav.analysis": "ניתוח וניהול",
    "nav.calendar": "לוח שנה ללימוד",
    "nav.close": "סגירת תפריט",
    "nav.daily": "לימוד יומי",
    "nav.decks": "חפיסות שינון",
    "nav.exam": "מצפה מבחנים",
    "nav.games": "משחקים",
    "nav.gamesSection": "משחקים",
    "nav.login": "התחברות",
    "nav.loginDescription": "גישה לחשבון שלך",
    "nav.logout": "התנתק",
    "nav.materials": "חומרים",
    "nav.moments": "Little Moments",
    "nav.open": "פתיחת תפריט",
    "nav.otherFeatures": "תכונות נוספות",
    "nav.petLife": "Pet Life",
    "nav.plan": "תוכנית לימוד",
    "nav.preferences": "העדפות",
    "nav.realityCheck": "ניתוח הבנה",
    "nav.settings": "הגדרות",
    "nav.studyData": "נתוני לימוד",
    "nav.dataManagement": "ניהול נתונים",
    "nav.world": "עולם השפות",
    "nav.worldAndArchive": "עולם ואוסף",
    "sidebar.mainMenu": "תפריט ראשי",
    "sidebar.navigation": "ניווט",
    "sidebar.tagline": "מסע לימוד השפה שלך"
  },
  "th": {
    "nav.analysis": "วิเคราะห์และจัดการ",
    "nav.calendar": "ปฏิทินการเรียน",
    "nav.close": "ปิดเมนู",
    "nav.daily": "เรียนประจำวัน",
    "nav.decks": "ชุดท่องจำ",
    "nav.exam": "หอสังเกตการณ์สอบ",
    "nav.games": "เกม",
    "nav.gamesSection": "เกม",
    "nav.login": "เข้าสู่ระบบ",
    "nav.loginDescription": "เข้าถึงบัญชีของคุณ",
    "nav.logout": "ออกจากระบบ",
    "nav.materials": "สื่อการเรียน",
    "nav.moments": "Little Moments",
    "nav.open": "เปิดเมนู",
    "nav.otherFeatures": "ฟีเจอร์เพิ่มเติม",
    "nav.petLife": "Pet Life",
    "nav.plan": "แผนการเรียน",
    "nav.preferences": "การตั้งค่าที่ชอบ",
    "nav.realityCheck": "วิเคราะห์ความเข้าใจ",
    "nav.settings": "การตั้งค่า",
    "nav.studyData": "ข้อมูลการเรียน",
    "nav.dataManagement": "จัดการข้อมูล",
    "nav.world": "โลกภาษา",
    "nav.worldAndArchive": "โลกและคอลเลกชัน",
    "sidebar.mainMenu": "เมนูหลัก",
    "sidebar.navigation": "การนำทาง",
    "sidebar.tagline": "เส้นทางการเรียนภาษาของคุณ"
  },
  "vi": {
    "nav.analysis": "Phân tích & Quản lý",
    "nav.calendar": "Lịch học",
    "nav.close": "Đóng menu",
    "nav.daily": "Học hằng ngày",
    "nav.decks": "Bộ thẻ ghi nhớ",
    "nav.exam": "Đài quan sát kỳ thi",
    "nav.games": "Trò chơi",
    "nav.gamesSection": "Trò chơi",
    "nav.login": "Đăng nhập",
    "nav.loginDescription": "Truy cập tài khoản của bạn",
    "nav.logout": "Đăng xuất",
    "nav.materials": "Tài liệu",
    "nav.moments": "Little Moments",
    "nav.open": "Mở menu",
    "nav.otherFeatures": "Tính năng khác",
    "nav.petLife": "Pet Life",
    "nav.plan": "Kế hoạch học",
    "nav.preferences": "Tùy chọn",
    "nav.realityCheck": "Phân tích hiểu biết",
    "nav.settings": "Cài đặt",
    "nav.studyData": "Dữ liệu học",
    "nav.dataManagement": "Quản lý dữ liệu",
    "nav.world": "Thế giới ngôn ngữ",
    "nav.worldAndArchive": "Thế giới & Bộ sưu tập",
    "sidebar.mainMenu": "Menu chính",
    "sidebar.navigation": "Điều hướng",
    "sidebar.tagline": "Hành trình học ngôn ngữ của bạn"
  },
  "ms": {
    "nav.daily": "Pembelajaran Harian",
    "nav.otherFeatures": "Lagi ciri",
    "nav.analysis": "Analitik & Pengurusan",
    "nav.worldAndArchive": "Dunia & Koleksi",
    "nav.games": "Permainan",
    "nav.studyData": "Data Pembelajaran",
    "nav.dataManagement": "Pengurusan Data",
    "nav.realityCheck": "Analitik Pemahaman",
    "nav.calendar": "Kalendar Pembelajaran",
    "nav.decks": "Dek Hafalan",
    "nav.materials": "Bahan",
    "nav.exam": "Pemerhati Peperiksaan",
    "nav.plan": "Rancangan Pembelajaran",
    "nav.world": "Dunia Bahasa",
    "nav.gamesSection": "Permainan",
    "nav.petLife": "Kehidupan Haiwan Peliharaan",
    "nav.moments": "Little Moments",
    "nav.preferences": "Keutamaan",
    "nav.settings": "Tetapan",
    "nav.open": "Buka menu",
    "nav.close": "Tutup menu",
    "nav.login": "Log masuk",
    "nav.loginDescription": "Akses akaun anda",
    "nav.logout": "Log keluar",
    "sidebar.mainMenu": "Menu utama",
    "sidebar.navigation": "Navigasi",
    "sidebar.tagline": "Perjalanan pembelajaran bahasa anda"
  },
  "fil": {
    "nav.daily": "Araw-araw na Pag-aaral",
    "nav.otherFeatures": "Iba pang feature",
    "nav.analysis": "Analytics at Pamamahala",
    "nav.worldAndArchive": "Mundo at Koleksyon",
    "nav.games": "Mga Laro",
    "nav.studyData": "Data ng Pag-aaral",
    "nav.dataManagement": "Pamamahala ng Data",
    "nav.realityCheck": "Analytics ng Pag-unawa",
    "nav.calendar": "Kalendaryo ng Pag-aaral",
    "nav.decks": "Deck ng Pagsasaulo",
    "nav.materials": "Mga Materyal",
    "nav.exam": "Exam Observatory",
    "nav.plan": "Plano sa Pag-aaral",
    "nav.world": "Mundo ng Wika",
    "nav.gamesSection": "Mga Laro",
    "nav.petLife": "Buhay ng Alagang Hayop",
    "nav.moments": "Little Moments",
    "nav.preferences": "Mga Kagustuhan",
    "nav.settings": "Mga Setting",
    "nav.open": "Buksan ang menu",
    "nav.close": "Isara ang menu",
    "nav.login": "Mag-log in",
    "nav.loginDescription": "I-access ang account mo",
    "nav.logout": "Mag-log out",
    "sidebar.mainMenu": "Pangunahing menu",
    "sidebar.navigation": "Pag-navigate",
    "sidebar.tagline": "Ang iyong paglalakbay sa pag-aaral ng wika"
  },
  "yo": {
    "nav.daily": "Ẹ̀kọ́ Ojoojúmọ́",
    "nav.otherFeatures": "Àwọn ẹ̀yà mìíràn",
    "nav.analysis": "Ìtúpalẹ̀ àti Ìṣàkóso",
    "nav.worldAndArchive": "Ayé àti Àkójọ",
    "nav.games": "Àwọn Eré",
    "nav.studyData": "Dátà Ẹ̀kọ́",
    "nav.dataManagement": "Ìṣàkóso Dátà",
    "nav.realityCheck": "Ìtúpalẹ̀ Òye",
    "nav.calendar": "Kàlẹ́ńdà Ẹ̀kọ́",
    "nav.decks": "Ìdìpọ̀ Ìrántí",
    "nav.materials": "Àwọn Ohun Èlò",
    "nav.exam": "Ilé Ìwòye Ìdánwò",
    "nav.plan": "Ètò Ẹ̀kọ́",
    "nav.world": "Ayé Èdè",
    "nav.gamesSection": "Àwọn Eré",
    "nav.petLife": "Ìgbésí Ayé Ẹranko Ìtọ́jú",
    "nav.moments": "Little Moments",
    "nav.preferences": "Àwọn Ìfẹ́",
    "nav.settings": "Ètò",
    "nav.open": "Ṣí àtòjọ",
    "nav.close": "Ti àtòjọ",
    "nav.login": "Wọlé",
    "nav.loginDescription": "Wọlé sí àkáǹtì rẹ",
    "nav.logout": "Jáde",
    "sidebar.mainMenu": "Àtòjọ àkọ́kọ́",
    "sidebar.navigation": "Ìtọ́sọ́nà",
    "sidebar.tagline": "Ìrìn-àjò ẹ̀kọ́ èdè rẹ"
  },
  "ha": {
    "nav.daily": "Karatu na Yau da Kullun",
    "nav.otherFeatures": "Ƙarin fasaloli",
    "nav.analysis": "Nazarin Bayanai da Gudanarwa",
    "nav.worldAndArchive": "Duniya da Tarin",
    "nav.games": "Wasanni",
    "nav.studyData": "Bayanan Karatu",
    "nav.dataManagement": "Sarrafa Bayanai",
    "nav.realityCheck": "Nazarin Fahimta",
    "nav.calendar": "Kalandar Karatu",
    "nav.decks": "Kundin Haddacewa",
    "nav.materials": "Kayayyakin Koyo",
    "nav.exam": "Mai Lura da Jarrabawa",
    "nav.plan": "Tsarin Karatu",
    "nav.world": "Duniyar Harshe",
    "nav.gamesSection": "Wasanni",
    "nav.petLife": "Rayuwar Dabbar Gida",
    "nav.moments": "Little Moments",
    "nav.preferences": "Abubuwan da aka Fi So",
    "nav.settings": "Saituna",
    "nav.open": "Buɗe menu",
    "nav.close": "Rufe menu",
    "nav.login": "Shiga",
    "nav.loginDescription": "Shiga asusun ka",
    "nav.logout": "Fita",
    "sidebar.mainMenu": "Babban menu",
    "sidebar.navigation": "Kewayawa",
    "sidebar.tagline": "Tafiyar koyon harshen ka"
  },
  "sw": {
    "nav.daily": "Kujifunza kwa Kila Siku",
    "nav.otherFeatures": "Vipengele zaidi",
    "nav.analysis": "Uchanganuzi na Usimamizi",
    "nav.worldAndArchive": "Dunia na Mkusanyiko",
    "nav.games": "Michezo",
    "nav.studyData": "Data ya Kujifunza",
    "nav.dataManagement": "Usimamizi wa Data",
    "nav.realityCheck": "Uchanganuzi wa Uelewa",
    "nav.calendar": "Kalenda ya Kujifunza",
    "nav.decks": "Seti za Kukumbuka",
    "nav.materials": "Nyenzo",
    "nav.exam": "Kituo cha Mitihani",
    "nav.plan": "Mpango wa Kujifunza",
    "nav.world": "Dunia ya Lugha",
    "nav.gamesSection": "Michezo",
    "nav.petLife": "Maisha ya Mnyama Kipenzi",
    "nav.moments": "Little Moments",
    "nav.preferences": "Mapendeleo",
    "nav.settings": "Mipangilio",
    "nav.open": "Fungua menyu",
    "nav.close": "Funga menyu",
    "nav.login": "Ingia",
    "nav.loginDescription": "Fikia akaunti yako",
    "nav.logout": "Toka",
    "sidebar.mainMenu": "Menyu kuu",
    "sidebar.navigation": "Urambazaji",
    "sidebar.tagline": "Safari yako ya kujifunza lugha"
  },
} as const;

export default function AnkiSidebar() {
  const [open, setOpen] = useState(false);
  const [authUser, setAuthUser] = useState<User | null>(null);
  useEffect(() => onAuthStateChanged(auth, (user) => setAuthUser(user)), []);
  const handleLogout = async () => {
    try { await signOut(auth); } catch {}
    setOpen(false);
    window.location.href = "/login";
  };
  const pathname = usePathname();
  const { language } = useLanguage();

  const currentTranslations =
    translations[language] ?? translations.en;

  const t = (key: keyof typeof translations.ja) =>
    currentTranslations[key] ?? translations.en[key];

  const mainItems = [
    { label: t("nav.decks"), href: "/", icon: Layers3 },
    { label: t("nav.studyData"), href: "/study-data", icon: BarChart3 },
    { label: t("nav.dataManagement"), href: "/data-management", icon: Database },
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
    document.documentElement.style.setProperty("--anki-theme-color", "#718675");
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
            href="/"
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
          className="flex-1 overflow-y-auto px-3 py-6"
          aria-label={t("sidebar.navigation")}
        >
          <div className="space-y-1">{mainItems.map(renderNavItem)}</div>
        </nav>

        <div className="border-t border-stone-200/80 p-4">
          {authUser ? (
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="flex w-full items-center gap-3 rounded-xl
                bg-[#292D27] p-3.5 text-left text-white
                transition hover:bg-[#3A4037]"
            >
              <LogOut size={20} strokeWidth={1.7} />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium">
                  {t("nav.logout")}
                </span>
                {authUser.email && (
                  <span className="mt-0.5 block truncate text-xs text-stone-300">
                    {authUser.email}
                  </span>
                )}
              </span>
            </button>
          ) : (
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
          )}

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

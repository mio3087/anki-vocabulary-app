"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLanguage } from "@/app/component/AppLanguage";
import LanguagePicker from "@/app/component/LanguagePicker";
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
    "nav.studyData": "学習データ",
    "nav.dataManagement": "データ管理",
    "nav.decks": "単語デッキ",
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
    "nav.studyData": "Lernstatistik",
    "nav.dataManagement": "Datenverwaltung",
    "nav.decks": "Karteikarten-Decks",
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
    "nav.studyData": "Study Data",
    "nav.dataManagement": "Data Management",
    "nav.decks": "Memorization Decks",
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
    "nav.studyData": "学习数据",
    "nav.dataManagement": "数据管理",
    "nav.decks": "记忆牌组",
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
    "nav.studyData": "學習資料",
    "nav.dataManagement": "資料管理",
    "nav.decks": "記憶牌組",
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
    "nav.studyData": "Datos de estudio",
    "nav.dataManagement": "Gestión de datos",
    "nav.decks": "Mazos de memorización",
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
    "nav.studyData": "Dati di studio",
    "nav.dataManagement": "Gestione dati",
    "nav.decks": "Mazzi di memorizzazione",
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
    "nav.studyData": "학습 데이터",
    "nav.dataManagement": "데이터 관리",
    "nav.decks": "암기 덱",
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
    "nav.studyData": "Données d'étude",
    "nav.dataManagement": "Gestion des données",
    "nav.decks": "Paquets de mémorisation",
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
    "nav.studyData": "Dados de estudo",
    "nav.dataManagement": "Gestão de dados",
    "nav.decks": "Baralhos de memorização",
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
    "nav.studyData": "Data belajar",
    "nav.dataManagement": "Kelola Data",
    "nav.decks": "Dek Hafalan",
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
    "nav.studyData": "Data mmụta",
    "nav.dataManagement": "Njikwa Data",
    "nav.decks": "Ngwugwu Ncheta",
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
    "nav.studyData": "Studiedata",
    "nav.dataManagement": "Datahantering",
    "nav.decks": "Minneslekar",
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
    "nav.studyData": "Studiedata",
    "nav.dataManagement": "Datahåndtering",
    "nav.decks": "Kortstokker for memorering",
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
    "nav.studyData": "Studiedata",
    "nav.dataManagement": "Datahåndtering",
    "nav.decks": "Kortbunker til memorering",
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
    "nav.studyData": "Opiskelutiedot",
    "nav.dataManagement": "Tietojen hallinta",
    "nav.decks": "Muistikorttipakat",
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
    "nav.studyData": "Studiegegevens",
    "nav.dataManagement": "Gegevensbeheer",
    "nav.decks": "Onthoud-decks",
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
    "nav.studyData": "Dane nauki",
    "nav.dataManagement": "Zarządzanie danymi",
    "nav.decks": "Zestawy do zapamiętywania",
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
    "nav.studyData": "Studijní data",
    "nav.dataManagement": "Správa dat",
    "nav.decks": "Balíčky k zapamatování",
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
    "nav.close": "Închide meniul",
    "nav.decks": "Pachete de memorare",
    "nav.login": "Conectează-te",
    "nav.loginDescription": "Accesează-ți contul",
    "nav.logout": "Deconectare",
    "nav.open": "Deschide meniul",
    "nav.settings": "Setări",
    "nav.studyData": "Date de studiu",
    "nav.dataManagement": "Gestionare date",
    "sidebar.mainMenu": "Meniu principal",
    "sidebar.navigation": "Navigare",
    "sidebar.tagline": "Călătoria ta de învățare a limbilor"
  },
  "hu": {
    "nav.close": "Menü bezárása",
    "nav.decks": "Memorizáló csomagok",
    "nav.login": "Bejelentkezés",
    "nav.loginDescription": "Fiókod elérése",
    "nav.logout": "Kijelentkezés",
    "nav.open": "Menü megnyitása",
    "nav.settings": "Beállítások",
    "nav.studyData": "Tanulási adatok",
    "nav.dataManagement": "Adatkezelés",
    "sidebar.mainMenu": "Főmenü",
    "sidebar.navigation": "Navigáció",
    "sidebar.tagline": "Nyelvtanulási utad"
  },
  "hr": {
    "nav.studyData": "Podaci o učenju",
    "nav.dataManagement": "Upravljanje podacima",
    "nav.decks": "Setovi za pamćenje",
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
    "nav.studyData": "Podaci o učenju",
    "nav.dataManagement": "Управљање подацима",
    "nav.decks": "Setovi za pamćenje",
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
    "nav.close": "Затвори менюто",
    "nav.decks": "Комплекти за запаметяване",
    "nav.login": "Вход",
    "nav.loginDescription": "Достъп до профила ти",
    "nav.logout": "Изход",
    "nav.open": "Отвори менюто",
    "nav.settings": "Настройки",
    "nav.studyData": "Данни за учене",
    "nav.dataManagement": "Управление на данни",
    "sidebar.mainMenu": "Главно меню",
    "sidebar.navigation": "Навигация",
    "sidebar.tagline": "Твоето пътешествие в изучаването на езици"
  },
  "sk": {
    "nav.studyData": "Študijné dáta",
    "nav.dataManagement": "Správa dát",
    "nav.decks": "Balíčky na zapamätanie",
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
    "nav.studyData": "Mokymosi duomenys",
    "nav.dataManagement": "Duomenų valdymas",
    "nav.decks": "Kortelių rinkiniai įsiminimui",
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
    "nav.studyData": "Mācību dati",
    "nav.dataManagement": "Datu pārvaldība",
    "nav.decks": "Kartīšu komplekti iegaumēšanai",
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
    "nav.studyData": "Õppeandmed",
    "nav.dataManagement": "Andmehaldus",
    "nav.decks": "Meeldejätmise pakid",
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
    "nav.studyData": "Námsgögn",
    "nav.dataManagement": "Gagnastjórnun",
    "nav.decks": "Minnisstokkar",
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
    "nav.close": "Tanca el menú",
    "nav.decks": "Malls de memorització",
    "nav.login": "Inicia la sessió",
    "nav.loginDescription": "Accedeix al teu compte",
    "nav.logout": "Tanca la sessió",
    "nav.open": "Obre el menú",
    "nav.settings": "Configuració",
    "nav.studyData": "Dades d'estudi",
    "nav.dataManagement": "Gestió de dades",
    "sidebar.mainMenu": "Menú principal",
    "sidebar.navigation": "Navegació",
    "sidebar.tagline": "El teu viatge d'aprenentatge d'idiomes"
  },
  "el": {
    "nav.close": "Κλείσιμο μενού",
    "nav.decks": "Σετ απομνημόνευσης",
    "nav.login": "Σύνδεση",
    "nav.loginDescription": "Πρόσβαση στον λογαριασμό σου",
    "nav.logout": "Αποσύνδεση",
    "nav.open": "Άνοιγμα μενού",
    "nav.settings": "Ρυθμίσεις",
    "nav.studyData": "Δεδομένα μελέτης",
    "nav.dataManagement": "Διαχείριση δεδομένων",
    "sidebar.mainMenu": "Κύριο μενού",
    "sidebar.navigation": "Πλοήγηση",
    "sidebar.tagline": "Το ταξίδι σου στην εκμάθηση γλωσσών"
  },
  "tr": {
    "nav.studyData": "Çalışma Verileri",
    "nav.dataManagement": "Veri Yönetimi",
    "nav.decks": "Ezber Desteleri",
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
    "nav.studyData": "Учебные данные",
    "nav.dataManagement": "Управление данными",
    "nav.decks": "Колоды для запоминания",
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
    "nav.studyData": "Навчальні дані",
    "nav.dataManagement": "Керування даними",
    "nav.decks": "Колоди для запам'ятовування",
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
    "nav.studyData": "بيانات الدراسة",
    "nav.dataManagement": "إدارة البيانات",
    "nav.decks": "مجموعات الحفظ",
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
    "nav.close": "मेनू बंद करें",
    "nav.decks": "याद करने के डेक",
    "nav.login": "लॉग इन",
    "nav.loginDescription": "अपने खाते तक पहुँचें",
    "nav.logout": "लॉग आउट",
    "nav.open": "मेनू खोलें",
    "nav.settings": "सेटिंग्स",
    "nav.studyData": "अध्ययन डेटा",
    "nav.dataManagement": "डेटा प्रबंधन",
    "sidebar.mainMenu": "मुख्य मेनू",
    "sidebar.navigation": "नेविगेशन",
    "sidebar.tagline": "आपकी भाषा सीखने की यात्रा"
  },
  "bn": {
    "nav.close": "মেনু বন্ধ করুন",
    "nav.decks": "মুখস্থ করার ডেক",
    "nav.login": "লগ ইন",
    "nav.loginDescription": "আপনার অ্যাকাউন্টে যান",
    "nav.logout": "লগ আউট",
    "nav.open": "মেনু খুলুন",
    "nav.settings": "সেটিংস",
    "nav.studyData": "পড়ার ডেটা",
    "nav.dataManagement": "ডেটা ব্যবস্থাপনা",
    "sidebar.mainMenu": "প্রধান মেনু",
    "sidebar.navigation": "নেভিগেশন",
    "sidebar.tagline": "আপনার ভাষা শেখার যাত্রা"
  },
  "ur": {
    "nav.studyData": "مطالعے کا ڈیٹا",
    "nav.dataManagement": "ڈیٹا مینجمنٹ",
    "nav.decks": "یاد کرنے کے ڈیکس",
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
    "nav.studyData": "داده‌های مطالعه",
    "nav.dataManagement": "مدیریت داده‌ها",
    "nav.decks": "دسته‌های حفظی",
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
    "nav.close": "סגירת תפריט",
    "nav.decks": "חפיסות שינון",
    "nav.login": "התחברות",
    "nav.loginDescription": "גישה לחשבון שלך",
    "nav.logout": "התנתק",
    "nav.open": "פתיחת תפריט",
    "nav.settings": "הגדרות",
    "nav.studyData": "נתוני לימוד",
    "nav.dataManagement": "ניהול נתונים",
    "sidebar.mainMenu": "תפריט ראשי",
    "sidebar.navigation": "ניווט",
    "sidebar.tagline": "מסע לימוד השפה שלך"
  },
  "th": {
    "nav.close": "ปิดเมนู",
    "nav.decks": "ชุดท่องจำ",
    "nav.login": "เข้าสู่ระบบ",
    "nav.loginDescription": "เข้าถึงบัญชีของคุณ",
    "nav.logout": "ออกจากระบบ",
    "nav.open": "เปิดเมนู",
    "nav.settings": "การตั้งค่า",
    "nav.studyData": "ข้อมูลการเรียน",
    "nav.dataManagement": "จัดการข้อมูล",
    "sidebar.mainMenu": "เมนูหลัก",
    "sidebar.navigation": "การนำทาง",
    "sidebar.tagline": "เส้นทางการเรียนภาษาของคุณ"
  },
  "vi": {
    "nav.close": "Đóng menu",
    "nav.decks": "Bộ thẻ ghi nhớ",
    "nav.login": "Đăng nhập",
    "nav.loginDescription": "Truy cập tài khoản của bạn",
    "nav.logout": "Đăng xuất",
    "nav.open": "Mở menu",
    "nav.settings": "Cài đặt",
    "nav.studyData": "Dữ liệu học",
    "nav.dataManagement": "Quản lý dữ liệu",
    "sidebar.mainMenu": "Menu chính",
    "sidebar.navigation": "Điều hướng",
    "sidebar.tagline": "Hành trình học ngôn ngữ của bạn"
  },
  "ms": {
    "nav.studyData": "Data Pembelajaran",
    "nav.dataManagement": "Pengurusan Data",
    "nav.decks": "Dek Hafalan",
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
    "nav.studyData": "Data ng Pag-aaral",
    "nav.dataManagement": "Pamamahala ng Data",
    "nav.decks": "Deck ng Pagsasaulo",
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
    "nav.studyData": "Dátà Ẹ̀kọ́",
    "nav.dataManagement": "Ìṣàkóso Dátà",
    "nav.decks": "Ìdìpọ̀ Ìrántí",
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
    "nav.studyData": "Bayanan Karatu",
    "nav.dataManagement": "Sarrafa Bayanai",
    "nav.decks": "Kundin Haddacewa",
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
    "nav.studyData": "Data ya Kujifunza",
    "nav.dataManagement": "Usimamizi wa Data",
    "nav.decks": "Seti za Kukumbuka",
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
          <div className="mb-3">
            <LanguagePicker />
          </div>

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

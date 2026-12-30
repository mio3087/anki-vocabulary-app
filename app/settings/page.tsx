
"use client";

import { useEffect, useRef, useState } from "react";
import type { ChangeEvent } from "react";
import { onAuthStateChanged, type User } from "firebase/auth";
import { auth } from "@/lib/firebase";
import {
  exportBackup,
  restoreBackup,
  type RestoreResult,
} from "@/lib/backup";

type AppLanguage = "ja" | "de" | "en" | "zh-CN" | "zh-TW" | "es" | "ko" | "fr" | "it" | "pt" | "id" | "ig" | "sv" | "nb" | "da" | "fi" | "nl" | "pl" | "cs" | "ro" | "hu" | "hr" | "sr" | "bg" | "sk" | "lt" | "lv" | "et" | "is" | "ca" | "el" | "tr" | "ru" | "uk" | "ar" | "hi" | "bn" | "ur" | "fa" | "he" | "th" | "vi" | "ms" | "fil" | "yo" | "ha" | "sw";

const presets = [
  { name: "sage", color: "#718675" },
  { name: "blue", color: "#647A91" },
  { name: "lavender", color: "#8B7DB8" },
  { name: "monochrome", color: "#454A46" },
  { name: "pink", color: "#C48A9A" },
  { name: "mauve", color: "#9B7B9E" },
  { name: "emerald", color: "#2E8B74" },
  { name: "teal", color: "#3E7C86" },
  { name: "coral", color: "#D9826B" },
  { name: "burgundy", color: "#7E3B4C" },
  { name: "navy", color: "#34495E" },
  { name: "mustard", color: "#C2A15C" },
];

const appLanguages: { value: AppLanguage; label: string }[] = [
  { value: "ja", label: "日本語" },
  { value: "de", label: "Deutsch" },
  { value: "en", label: "English" },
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

const studyLanguages = [
  { value: "de-DE", key: "german" },
  { value: "es-ES", key: "spanish" },
  { value: "zh-CN", key: "chineseSimplified" },
  { value: "zh-TW", key: "chineseTraditional" },
  { value: "ko-KR", key: "korean" },
  { value: "it-IT", key: "italian" },
  { value: "en-US", key: "english" },
] as const;

const translations = {
  ja: {
    title: "設定",
    appearance: "外観",
    appearanceDescription: "アプリのアクセントカラー",
    presets: {
      sage: "セージ",
      blue: "ブルー",
      lavender: "ラベンダー",
      monochrome: "モノクロ",
    },
    customColor: "カスタムカラー（HEX）",
    colorPicker: "カラーピッカー",
    audio: "単語カード・音声",
    audioDescription: "読み上げ方法を調整できます。",
    autoRead: "自動読み上げ",
    autoReadDescription: "学習中にカードが切り替わると自動で読み上げます。",
    speechRate: "音声の再生速度",
    slow: "ゆっくり 0.5倍",
    standard: "標準 1.0倍",
    fast: "速い 1.5倍",
    previewVoice: "音声を試聴",
    voiceUnsupported: "このブラウザーでは音声読み上げに対応していません。",
    language: "言語",
    languageDescription: "アプリの表示言語と学習する言語を分けて設定できます。",
    appLanguage: "アプリの表示言語",
    studyLanguage: "学習する言語（音声の言語にも使用）",
    studyLanguages: {
      german: "ドイツ語",
      spanish: "スペイン語",
      chineseSimplified: "中国語（簡体字）",
      chineseTraditional: "中国語（繁体字）",
      korean: "韓国語",
      italian: "イタリア語",
      english: "英語",
    },
    languageNote: "※ 表示言語は保存後、対応済みのページに反映されます。学習言語は単語カードの読み上げ言語にも使用されます。",
    dataManagement: "データ管理",
    dataDescription: "学習データやアプリの設定をJSONファイルに保存できます。別の端末への移行や、大切なデータの保管に利用できます。",
    export: "JSONバックアップを保存",
    restore: "JSONファイルから復元",
    restoreNote: "※ 復元は既存データをすべて消去する操作ではありません。同じIDのデータを更新し、バックアップに含まれないデータは残します。",
    loginChecking: "ログイン状態を確認しています……",
    loginRequired: "バックアップ・復元にはログインが必要です。",
    exportLoginRequired: "バックアップにはログインが必要です。",
    restoreLoginRequired: "復元にはログインが必要です。",
    processing: "データを処理しています。しばらくお待ちください……",
    exportSuccess: "バックアップファイルをダウンロードしました。",
    exportError: "バックアップに失敗しました。もう一度お試しください。",
    restoreSuccess: "復元が完了しました。保存データを画面に反映するため、ページを再読み込みしてください。",
    restoreError: "復元に失敗しました。",
    confirmRestore: "このバックアップファイルのデータを復元しますか？\n\n同じIDのデータは更新されます。\nバックアップに含まれない既存データは削除されません。\n\n復元前に、現在のデータもバックアップしておくことをおすすめします。",
    saveError: "設定を保存できませんでした。ブラウザーの保存設定をご確認ください。",
    saved: "設定を保存しました",
    save: "設定を保存",
    restoreResult: "復元結果",
    decks: "デッキ",
    folders: "フォルダ",
    words: "単語",
    materials: "教材",
    tasks: "タスク",
    calendar: "カレンダー",
    restored: "復元済み",
    noData: "対象データなし",
    littleMoments: "Little Moments",
    littleMomentsNotRestored: "対象データなし・未復元",
    browserData: "ブラウザ保存データ",
    warnings: "注意事項",
      supportTitle: "応援・サポート",
    supportLead: "広告なし・完全無料。気に入ったら、コーヒー1杯分から応援してもらえると励みになります。",
    supportSmall: "小さな応援",
    supportBook: "一輪の花を",
    supportWorld: "花束を",
    supportFree: "金額自由",
    howTo: "使い方",
    howToBody: "デッキを選んで学習モードをタップするだけ。CSVやJSONで自分の単語も取り込めます。データ管理からいつでもバックアップできます。",
    contact: "お問い合わせ",
    contactBody: "不具合の報告や感想はKo-fiページからどうぞ。",
    terms: "利用規約",
    termsBody: "本アプリは無料で提供されます。学習データは利用者自身の責任でバックアップしてください。教材の単語リストを公開・再配布しないでください。応援は任意で、返金はできません。",
    languageSearch: "言語を検索",
  },
  de: {
    title: "Einstellungen",
    appearance: "Darstellung",
    appearanceDescription: "Akzentfarbe der App",
    presets: {
      sage: "Salbei",
      blue: "Blau",
      lavender: "Lavendel",
      monochrome: "Monochrom",
    },
    customColor: "Benutzerdefinierte Farbe (HEX)",
    colorPicker: "Farbauswahl",
    audio: "Karteikarten & Audio",
    audioDescription: "Passe die Sprachausgabe an.",
    autoRead: "Automatische Sprachausgabe",
    autoReadDescription: "Die Karte wird beim Wechsel während des Lernens automatisch vorgelesen.",
    speechRate: "Wiedergabegeschwindigkeit",
    slow: "Langsam 0,5×",
    standard: "Normal 1,0×",
    fast: "Schnell 1,5×",
    previewVoice: "Stimme testen",
    voiceUnsupported: "Dieser Browser unterstützt keine Sprachausgabe.",
    language: "Sprache",
    languageDescription: "Du kannst die Anzeigesprache der App und deine Lernsprache getrennt einstellen.",
    appLanguage: "Anzeigesprache der App",
    studyLanguage: "Lernsprache (auch für die Sprachausgabe)",
    studyLanguages: {
      german: "Deutsch",
      spanish: "Spanisch",
      chineseSimplified: "Chinesisch (vereinfacht)",
      chineseTraditional: "Chinesisch (traditionell)",
      korean: "Koreanisch",
      italian: "Italienisch",
      english: "Englisch",
    },
    languageNote: "※ Die Anzeigesprache wird nach dem Speichern auf unterstützten Seiten übernommen. Die Lernsprache wird auch für die Sprachausgabe der Karteikarten verwendet.",
    dataManagement: "Datenverwaltung",
    dataDescription: "Du kannst deine Lerndaten und App-Einstellungen als JSON-Datei speichern. So kannst du Daten auf ein anderes Gerät übertragen oder sicher aufbewahren.",
    export: "JSON-Backup speichern",
    restore: "Aus JSON-Datei wiederherstellen",
    restoreNote: "※ Bei der Wiederherstellung werden nicht alle vorhandenen Daten gelöscht. Daten mit derselben ID werden aktualisiert. Andere Daten bleiben erhalten.",
    loginChecking: "Anmeldestatus wird überprüft …",
    loginRequired: "Zum Sichern und Wiederherstellen musst du angemeldet sein.",
    exportLoginRequired: "Zum Erstellen eines Backups musst du angemeldet sein.",
    restoreLoginRequired: "Zum Wiederherstellen musst du angemeldet sein.",
    processing: "Daten werden verarbeitet. Bitte warte einen Moment …",
    exportSuccess: "Die Backup-Datei wurde heruntergeladen.",
    exportError: "Das Backup ist fehlgeschlagen. Bitte versuche es erneut.",
    restoreSuccess: "Die Wiederherstellung ist abgeschlossen. Lade die Seite neu, damit die gespeicherten Daten angezeigt werden.",
    restoreError: "Die Wiederherstellung ist fehlgeschlagen.",
    confirmRestore: "Möchtest du die Daten aus dieser Backup-Datei wiederherstellen?\n\nDaten mit derselben ID werden aktualisiert.\nVorhandene Daten, die nicht im Backup enthalten sind, werden nicht gelöscht.\n\nWir empfehlen, vor der Wiederherstellung ein Backup deiner aktuellen Daten zu erstellen.",
    saveError: "Die Einstellungen konnten nicht gespeichert werden. Bitte überprüfe die Speichereinstellungen deines Browsers.",
    saved: "Einstellungen gespeichert",
    save: "Einstellungen speichern",
    restoreResult: "Wiederherstellungsergebnis",
    decks: "Decks",
    folders: "Ordner",
    words: "Wörter",
    materials: "Lernmaterialien",
    tasks: "Aufgaben",
    calendar: "Kalender",
    restored: "Wiederhergestellt",
    noData: "Keine Daten vorhanden",
    littleMoments: "Little Moments",
    littleMomentsNotRestored: "Keine Daten vorhanden · nicht wiederhergestellt",
    browserData: "Im Browser gespeicherte Daten",
    warnings: "Hinweise",
      supportTitle: "Unterstützung & Hilfe",
    supportLead: "Keine Werbung, komplett kostenlos. Wenn es dir gefällt, bedeutet Unterstützung ab dem Preis eines Kaffees sehr viel.",
    supportSmall: "Kleine Unterstützung",
    supportBook: "Eine Blume",
    supportWorld: "Ein Blumenstrauß",
    supportFree: "Freier Betrag",
    howTo: "Anleitung",
    howToBody: "Deck wählen und Lernmodus antippen. Eigene Wörter per CSV oder JSON importieren und jederzeit unter Daten sichern.",
    contact: "Kontakt",
    contactBody: "Fehlerberichte und Feedback auf der Ko-fi-Seite.",
    terms: "Nutzungsbedingungen",
    termsBody: "Diese App ist kostenlos. Bitte sichere deine Lerndaten selbst. Wortlisten aus Lehrbüchern nicht veröffentlichen oder weiterverbreiten. Unterstützung ist freiwillig und nicht erstattbar.",
    languageSearch: "Sprache suchen",
  },
  en: {
    title: "Settings",
    appearance: "Appearance",
    appearanceDescription: "App accent color",
    presets: {
      sage: "Sage",
      blue: "Blue",
      lavender: "Lavender",
      monochrome: "Monochrome",
    },
    customColor: "Custom color (HEX)",
    colorPicker: "Color picker",
    audio: "Flashcards & Audio",
    audioDescription: "Adjust text-to-speech settings.",
    autoRead: "Automatic reading",
    autoReadDescription: "Automatically read cards aloud when switching cards during study.",
    speechRate: "Speech rate",
    slow: "Slow 0.5×",
    standard: "Normal 1.0×",
    fast: "Fast 1.5×",
    previewVoice: "Preview voice",
    voiceUnsupported: "This browser does not support text-to-speech.",
    language: "Language",
    languageDescription: "You can set the app display language and your study language separately.",
    appLanguage: "App display language",
    studyLanguage: "Study language (also used for speech)",
    studyLanguages: {
      german: "German",
      spanish: "Spanish",
      chineseSimplified: "Chinese (Simplified)",
      chineseTraditional: "Chinese (Traditional)",
      korean: "Korean",
      italian: "Italian",
      english: "English",
    },
    languageNote: "※ The display language is applied to supported pages after saving. The study language is also used for flashcard speech.",
    dataManagement: "Data management",
    dataDescription: "Save your study data and app settings as a JSON file. You can use it to transfer your data to another device or keep a backup.",
    export: "Save JSON backup",
    restore: "Restore from JSON file",
    restoreNote: "※ Restoring does not delete all existing data. Data with matching IDs will be updated, while data not included in the backup will remain.",
    loginChecking: "Checking login status...",
    loginRequired: "You must be logged in to back up or restore data.",
    exportLoginRequired: "You must be logged in to create a backup.",
    restoreLoginRequired: "You must be logged in to restore data.",
    processing: "Processing data. Please wait...",
    exportSuccess: "The backup file has been downloaded.",
    exportError: "Backup failed. Please try again.",
    restoreSuccess: "Restore completed. Reload the page to display the restored data.",
    restoreError: "Restore failed.",
    confirmRestore: "Would you like to restore the data from this backup file?\n\nData with matching IDs will be updated.\nExisting data not included in the backup will not be deleted.\n\nWe recommend backing up your current data before restoring.",
    saveError: "Could not save settings. Please check your browser's storage settings.",
    saved: "Settings saved",
    save: "Save settings",
    restoreResult: "Restore results",
    decks: "Decks",
    folders: "Folders",
    words: "Words",
    materials: "Materials",
    tasks: "Tasks",
    calendar: "Calendar",
    restored: "Restored",
    noData: "No data available",
    littleMoments: "Little Moments",
    littleMomentsNotRestored: "No data available · not restored",
    browserData: "Browser storage data",
    warnings: "Warnings",
      supportTitle: "Support",
    supportLead: "No ads, completely free. If you like it, support from the price of one coffee means a lot.",
    supportSmall: "Small support",
    supportBook: "One flower",
    supportWorld: "A bouquet",
    supportFree: "Any amount",
    howTo: "How to use",
    howToBody: "Pick a deck and tap a study mode. Import your own words with CSV or JSON, and back up anytime from Data.",
    contact: "Contact",
    contactBody: "Bug reports and feedback are welcome on the Ko-fi page.",
    terms: "Terms of use",
    termsBody: "This app is provided free of charge. Please back up your study data yourself. Do not publish or redistribute textbook word lists. Support is voluntary and non-refundable.",
    languageSearch: "Search languages",
  },
  "zh-CN": {
    title: "设置",
    appearance: "外观",
    appearanceDescription: "应用强调色",
    presets: {
      sage: "鼠尾草绿",
      blue: "蓝色",
      lavender: "薰衣草紫",
      monochrome: "黑白",
    },
    customColor: "自定义颜色（HEX）",
    colorPicker: "颜色选择器",
    audio: "单词卡片与语音",
    audioDescription: "调整语音朗读设置。",
    autoRead: "自动朗读",
    autoReadDescription: "学习过程中切换卡片时自动朗读。",
    speechRate: "语音播放速度",
    slow: "慢速 0.5倍",
    standard: "标准 1.0倍",
    fast: "快速 1.5倍",
    previewVoice: "试听语音",
    voiceUnsupported: "此浏览器不支持语音朗读。",
    language: "语言",
    languageDescription: "可以分别设置应用显示语言和学习语言。",
    appLanguage: "应用显示语言",
    studyLanguage: "学习语言（同时用于语音朗读）",
    studyLanguages: {
      german: "德语",
      spanish: "西班牙语",
      chineseSimplified: "中文（简体）",
      chineseTraditional: "中文（繁体）",
      korean: "韩语",
      italian: "意大利语",
      english: "英语",
    },
    languageNote: "※ 保存后，显示语言将应用于已支持多语言的页面。学习语言也会用于单词卡片的语音朗读。",
    dataManagement: "数据管理",
    dataDescription: "可以将学习数据和应用设置保存为JSON文件，用于迁移到其他设备或备份重要数据。",
    export: "保存JSON备份",
    restore: "从JSON文件恢复",
    restoreNote: "※ 恢复操作不会删除所有现有数据。相同ID的数据会被更新，备份中不包含的数据会保留。",
    loginChecking: "正在确认登录状态……",
    loginRequired: "备份和恢复数据需要登录。",
    exportLoginRequired: "备份数据需要登录。",
    restoreLoginRequired: "恢复数据需要登录。",
    processing: "正在处理数据，请稍候……",
    exportSuccess: "备份文件已下载。",
    exportError: "备份失败，请重试。",
    restoreSuccess: "恢复已完成。请重新加载页面以显示恢复的数据。",
    restoreError: "恢复失败。",
    confirmRestore: "确定要恢复此备份文件中的数据吗？\n\n相同ID的数据将被更新。\n备份中不包含的现有数据不会被删除。\n\n建议在恢复前先备份当前数据。",
    saveError: "无法保存设置。请检查浏览器的存储设置。",
    saved: "设置已保存",
    save: "保存设置",
    restoreResult: "恢复结果",
    decks: "牌组",
    folders: "文件夹",
    words: "单词",
    materials: "教材",
    tasks: "任务",
    calendar: "日历",
    restored: "已恢复",
    noData: "没有对应数据",
    littleMoments: "Little Moments",
    littleMomentsNotRestored: "没有对应数据 · 未恢复",
    browserData: "浏览器保存的数据",
    warnings: "注意事项",
      supportTitle: "支持与帮助",
    supportLead: "无广告、完全免费。如果喜欢，从一杯咖啡的价格开始支持，就是很大的鼓励。",
    supportSmall: "小小支持",
    supportBook: "一朵花",
    supportWorld: "一束花",
    supportFree: "金额自由",
    howTo: "使用方法",
    howToBody: "选择牌组，点按学习模式即可。可用CSV或JSON导入自己的单词，也可随时在数据管理中备份。",
    contact: "联系我们",
    contactBody: "问题报告和感想请通过Ko-fi页面联系。",
    terms: "使用条款",
    termsBody: "本应用免费提供。请自行备份学习数据。请勿公开或再分发教材单词表。支持为自愿行为，不可退款。",
    languageSearch: "搜索语言",
  },
  "zh-TW": {
    title: "設定",
    appearance: "外觀",
    appearanceDescription: "應用程式的強調色",
    presets: {
      sage: "鼠尾草綠",
      blue: "藍色",
      lavender: "薰衣草紫",
      monochrome: "黑白",
    },
    customColor: "自訂顏色（HEX）",
    colorPicker: "色彩選擇器",
    audio: "單字卡與語音",
    audioDescription: "調整語音朗讀設定。",
    autoRead: "自動朗讀",
    autoReadDescription: "學習時切換卡片，會自動朗讀內容。",
    speechRate: "語音播放速度",
    slow: "慢速 0.5倍",
    standard: "標準 1.0倍",
    fast: "快速 1.5倍",
    previewVoice: "試聽語音",
    voiceUnsupported: "此瀏覽器不支援語音朗讀。",
    language: "語言",
    languageDescription: "可以分別設定應用程式的顯示語言與學習語言。",
    appLanguage: "應用程式顯示語言",
    studyLanguage: "學習語言（也用於語音朗讀）",
    studyLanguages: {
      german: "德語",
      spanish: "西班牙語",
      chineseSimplified: "中文（簡體）",
      chineseTraditional: "中文（繁體）",
      korean: "韓語",
      italian: "義大利語",
      english: "英語",
    },
    languageNote: "※ 儲存後，顯示語言會套用至已支援多語言的頁面。學習語言也會用於單字卡的語音朗讀。",
    dataManagement: "資料管理",
    dataDescription: "可以將學習資料與應用程式設定儲存為JSON檔案，用於轉移至其他裝置或備份重要資料。",
    export: "儲存JSON備份",
    restore: "從JSON檔案還原",
    restoreNote: "※ 還原不會刪除所有現有資料。相同ID的資料會更新，備份中未包含的資料則會保留。",
    loginChecking: "正在確認登入狀態……",
    loginRequired: "備份與還原資料需要登入。",
    exportLoginRequired: "備份資料需要登入。",
    restoreLoginRequired: "還原資料需要登入。",
    processing: "正在處理資料，請稍候……",
    exportSuccess: "備份檔案已下載。",
    exportError: "備份失敗，請再試一次。",
    restoreSuccess: "還原已完成。請重新載入頁面，以顯示還原後的資料。",
    restoreError: "還原失敗。",
    confirmRestore: "確定要還原此備份檔案中的資料嗎？\n\n相同ID的資料將會更新。\n備份中未包含的現有資料不會被刪除。\n\n建議在還原前先備份目前的資料。",
    saveError: "無法儲存設定。請檢查瀏覽器的儲存設定。",
    saved: "設定已儲存",
    save: "儲存設定",
    restoreResult: "還原結果",
    decks: "牌組",
    folders: "資料夾",
    words: "單字",
    materials: "教材",
    tasks: "任務",
    calendar: "日曆",
    restored: "已還原",
    noData: "沒有對應資料",
    littleMoments: "Little Moments",
    littleMomentsNotRestored: "沒有對應資料・未還原",
    browserData: "瀏覽器儲存資料",
    warnings: "注意事項",
      supportTitle: "支持與幫助",
    supportLead: "無廣告、完全免費。如果喜歡，從一杯咖啡的價格開始支持，就是很大的鼓勵。",
    supportSmall: "小小支持",
    supportBook: "一朵花",
    supportWorld: "一束花",
    supportFree: "金額自由",
    howTo: "使用方法",
    howToBody: "選擇牌組，點按學習模式即可。可用CSV或JSON匯入自己的單字，也可隨時在資料管理中備份。",
    contact: "聯絡我們",
    contactBody: "問題回報和感想請透過Ko-fi頁面聯絡。",
    terms: "使用條款",
    termsBody: "本應用程式免費提供。請自行備份學習資料。請勿公開或再分發教材單字表。支持為自願行為，不可退款。",
    languageSearch: "搜尋語言",
  },
  es: {
    title: "Configuración",
    appearance: "Apariencia",
    appearanceDescription: "Color de acento de la aplicación",
    presets: {
      sage: "Salvia",
      blue: "Azul",
      lavender: "Lavanda",
      monochrome: "Monocromo",
    },
    customColor: "Color personalizado (HEX)",
    colorPicker: "Selector de color",
    audio: "Tarjetas y audio",
    audioDescription: "Ajusta la lectura en voz alta.",
    autoRead: "Lectura automática",
    autoReadDescription: "Lee automáticamente la tarjeta al cambiar durante el estudio.",
    speechRate: "Velocidad de reproducción",
    slow: "Lento 0,5×",
    standard: "Normal 1,0×",
    fast: "Rápido 1,5×",
    previewVoice: "Probar voz",
    voiceUnsupported: "Este navegador no admite la lectura en voz alta.",
    language: "Idioma",
    languageDescription: "Puedes configurar por separado el idioma de la aplicación y el idioma de estudio.",
    appLanguage: "Idioma de la aplicación",
    studyLanguage: "Idioma de estudio (también para el audio)",
    studyLanguages: {
      german: "Alemán",
      spanish: "Español",
      chineseSimplified: "Chino (simplificado)",
      chineseTraditional: "Chino (tradicional)",
      korean: "Coreano",
      italian: "Italiano",
      english: "Inglés",
    },
    languageNote: "※ El idioma de visualización se aplicará a las páginas compatibles después de guardar. El idioma de estudio también se utilizará para el audio de las tarjetas.",
    dataManagement: "Gestión de datos",
    dataDescription: "Puedes guardar tus datos de estudio y la configuración de la aplicación en un archivo JSON. Úsalo para transferir tus datos a otro dispositivo o conservar una copia de seguridad.",
    export: "Guardar copia de seguridad JSON",
    restore: "Restaurar desde un archivo JSON",
    restoreNote: "※ La restauración no elimina todos los datos existentes. Los datos con el mismo ID se actualizan y los que no están incluidos en la copia de seguridad se conservan.",
    loginChecking: "Comprobando el inicio de sesión...",
    loginRequired: "Debes iniciar sesión para guardar o restaurar datos.",
    exportLoginRequired: "Debes iniciar sesión para crear una copia de seguridad.",
    restoreLoginRequired: "Debes iniciar sesión para restaurar los datos.",
    processing: "Procesando los datos. Espera un momento...",
    exportSuccess: "Se ha descargado el archivo de copia de seguridad.",
    exportError: "No se pudo crear la copia de seguridad. Inténtalo de nuevo.",
    restoreSuccess: "La restauración ha finalizado. Recarga la página para mostrar los datos restaurados.",
    restoreError: "No se pudo restaurar la copia de seguridad.",
    confirmRestore: "¿Quieres restaurar los datos de este archivo de copia de seguridad?\n\nLos datos con el mismo ID se actualizarán.\nLos datos existentes que no estén incluidos en la copia no se eliminarán.\n\nTe recomendamos guardar una copia de tus datos actuales antes de restaurarlos.",
    saveError: "No se pudo guardar la configuración. Comprueba los ajustes de almacenamiento del navegador.",
    saved: "Configuración guardada",
    save: "Guardar configuración",
    restoreResult: "Resultado de la restauración",
    decks: "Mazos",
    folders: "Carpetas",
    words: "Palabras",
    materials: "Materiales",
    tasks: "Tareas",
    calendar: "Calendario",
    restored: "Restaurado",
    noData: "No hay datos disponibles",
    littleMoments: "Little Moments",
    littleMomentsNotRestored: "Sin datos disponibles · no restaurado",
    browserData: "Datos guardados en el navegador",
    warnings: "Advertencias",
      supportTitle: "Apoyo y ayuda",
    supportLead: "Sin anuncios, totalmente gratis. Si te gusta, apoyar desde el precio de un café significa mucho.",
    supportSmall: "Apoyo pequeño",
    supportBook: "Una flor",
    supportWorld: "Un ramo de flores",
    supportFree: "Importe libre",
    howTo: "Cómo usar",
    howToBody: "Elige un mazo y toca un modo de estudio. Importa tus palabras con CSV o JSON y haz copias cuando quieras desde Datos.",
    contact: "Contacto",
    contactBody: "Informes de errores y comentarios en la página de Ko-fi.",
    terms: "Términos de uso",
    termsBody: "Esta aplicación es gratuita. Haz copia de tus datos de estudio. No publiques ni redistribuyas listas de palabras de libros de texto. El apoyo es voluntario y no reembolsable.",
    languageSearch: "Buscar idioma",
  },
  ko: {
    title: "설정",
    appearance: "외관",
    appearanceDescription: "앱 강조 색상",
    presets: {
      sage: "세이지",
      blue: "블루",
      lavender: "라벤더",
      monochrome: "모노크롬",
    },
    customColor: "사용자 지정 색상 (HEX)",
    colorPicker: "색상 선택기",
    audio: "단어 카드・음성",
    audioDescription: "음성 읽어주기 방식을 조정할 수 있습니다.",
    autoRead: "자동 읽어주기",
    autoReadDescription: "학습 중 카드가 바뀌면 자동으로 읽어줍니다.",
    speechRate: "음성 재생 속도",
    slow: "느리게 0.5배",
    standard: "표준 1.0배",
    fast: "빠르게 1.5배",
    previewVoice: "음성 미리 듣기",
    voiceUnsupported: "이 브라우저에서는 음성 읽어주기를 지원하지 않습니다.",
    language: "언어",
    languageDescription: "앱 표시 언어와 학습 언어를 따로 설정할 수 있습니다.",
    appLanguage: "앱 표시 언어",
    studyLanguage: "학습 언어 (음성 언어에도 사용)",
    studyLanguages: {
      german: "독일어",
      spanish: "스페인어",
      chineseSimplified: "중국어(간체)",
      chineseTraditional: "중국어(번체)",
      korean: "한국어",
      italian: "이탈리아어",
      english: "영어",
    },
    languageNote: "※ 표시 언어는 저장 후 지원되는 페이지에 반영됩니다. 학습 언어는 단어 카드의 읽어주기 언어에도 사용됩니다.",
    dataManagement: "데이터 관리",
    dataDescription: "학습 데이터와 앱 설정을 JSON 파일로 저장할 수 있습니다. 다른 기기로 옮기거나 소중한 데이터를 보관할 때 이용할 수 있습니다.",
    export: "JSON 백업 저장",
    restore: "JSON 파일에서 복원",
    restoreNote: "※ 복원은 기존 데이터를 모두 지우는 작업이 아닙니다. 같은 ID의 데이터는 업데이트되고, 백업에 포함되지 않은 데이터는 그대로 남습니다.",
    loginChecking: "로그인 상태를 확인하고 있습니다……",
    loginRequired: "백업・복원에는 로그인이 필요합니다.",
    exportLoginRequired: "백업에는 로그인이 필요합니다.",
    restoreLoginRequired: "복원에는 로그인이 필요합니다.",
    processing: "데이터를 처리하고 있습니다. 잠시만 기다려 주세요……",
    exportSuccess: "백업 파일을 다운로드했습니다.",
    exportError: "백업에 실패했습니다. 다시 시도해 주세요.",
    restoreSuccess: "복원이 완료되었습니다. 저장된 데이터를 화면에 반영하려면 페이지를 새로고침해 주세요.",
    restoreError: "복원에 실패했습니다.",
    confirmRestore: "이 백업 파일의 데이터를 복원하시겠습니까?\n\n같은 ID의 데이터는 업데이트됩니다.\n백업에 포함되지 않은 기존 데이터는 삭제되지 않습니다.\n\n복원하기 전에 현재 데이터도 백업해 두는 것을 권장합니다.",
    saveError: "설정을 저장할 수 없었습니다. 브라우저의 저장 설정을 확인해 주세요.",
    saved: "설정을 저장했습니다",
    save: "설정 저장",
    restoreResult: "복원 결과",
    decks: "덱",
    folders: "폴더",
    words: "단어",
    materials: "교재",
    tasks: "과제",
    calendar: "캘린더",
    restored: "복원됨",
    noData: "해당 데이터 없음",
    littleMoments: "Little Moments",
    littleMomentsNotRestored: "해당 데이터 없음・복원되지 않음",
    browserData: "브라우저 저장 데이터",
    warnings: "주의 사항",
      supportTitle: "응원·지원",
    supportLead: "광고 없음·완전 무료. 마음에 들면 커피 한 잔 값부터 응원해 주시면 큰 힘이 됩니다.",
    supportSmall: "작은 응원",
    supportBook: "꽃 한 송이",
    supportWorld: "꽃다발",
    supportFree: "금액 자유",
    howTo: "사용 방법",
    howToBody: "덱을 고르고 학습 모드를 탭하면 됩니다. CSV나 JSON으로 내 단어도 가져올 수 있고, 데이터 관리에서 언제든 백업할 수 있습니다.",
    contact: "문의",
    contactBody: "버그 보고와 감상은 Ko-fi 페이지에서 보내 주세요.",
    terms: "이용 약관",
    termsBody: "이 앱은 무료로 제공됩니다. 학습 데이터는 직접 백업해 주세요. 교재 단어 목록을 공개·재배포하지 마세요. 응원은 자발적이며 환불되지 않습니다.",
    languageSearch: "언어 검색",
  },
  fr: {
    title: "Paramètres",
    appearance: "Apparence",
    appearanceDescription: "Couleur d'accent de l'application",
    presets: {
      sage: "Sauge",
      blue: "Bleu",
      lavender: "Lavande",
      monochrome: "Monochrome",
    },
    customColor: "Couleur personnalisée (HEX)",
    colorPicker: "Sélecteur de couleur",
    audio: "Cartes et audio",
    audioDescription: "Ajustez la lecture à voix haute.",
    autoRead: "Lecture automatique",
    autoReadDescription: "Lit automatiquement la carte lorsqu'elle change pendant l'étude.",
    speechRate: "Vitesse de lecture",
    slow: "Lent 0,5×",
    standard: "Normal 1,0×",
    fast: "Rapide 1,5×",
    previewVoice: "Écouter la voix",
    voiceUnsupported: "Ce navigateur ne prend pas en charge la lecture à voix haute.",
    language: "Langue",
    languageDescription: "Vous pouvez régler séparément la langue d'affichage de l'application et la langue d'étude.",
    appLanguage: "Langue d'affichage de l'application",
    studyLanguage: "Langue d'étude (utilisée aussi pour l'audio)",
    studyLanguages: {
      german: "Allemand",
      spanish: "Espagnol",
      chineseSimplified: "Chinois (simplifié)",
      chineseTraditional: "Chinois (traditionnel)",
      korean: "Coréen",
      italian: "Italien",
      english: "Anglais",
    },
    languageNote: "※ La langue d'affichage s'applique aux pages compatibles après l'enregistrement. La langue d'étude est aussi utilisée pour la lecture des cartes.",
    dataManagement: "Gestion des données",
    dataDescription: "Vous pouvez enregistrer vos données d'étude et les paramètres de l'application dans un fichier JSON, pour les transférer sur un autre appareil ou conserver une sauvegarde.",
    export: "Enregistrer la sauvegarde JSON",
    restore: "Restaurer depuis un fichier JSON",
    restoreNote: "※ La restauration n'efface pas toutes les données existantes. Les données portant le même ID sont mises à jour, et celles qui ne figurent pas dans la sauvegarde sont conservées.",
    loginChecking: "Vérification de la connexion...",
    loginRequired: "Vous devez être connecté pour sauvegarder ou restaurer.",
    exportLoginRequired: "Vous devez être connecté pour créer une sauvegarde.",
    restoreLoginRequired: "Vous devez être connecté pour restaurer.",
    processing: "Traitement des données en cours. Veuillez patienter...",
    exportSuccess: "Le fichier de sauvegarde a été téléchargé.",
    exportError: "La sauvegarde a échoué. Veuillez réessayer.",
    restoreSuccess: "La restauration est terminée. Rechargez la page pour afficher les données restaurées.",
    restoreError: "La restauration a échoué.",
    confirmRestore: "Voulez-vous restaurer les données de ce fichier de sauvegarde ?\n\nLes données portant le même ID seront mises à jour.\nLes données existantes qui ne figurent pas dans la sauvegarde ne seront pas supprimées.\n\nNous vous recommandons de sauvegarder vos données actuelles avant de restaurer.",
    saveError: "Impossible d'enregistrer les paramètres. Vérifiez les réglages de stockage de votre navigateur.",
    saved: "Paramètres enregistrés",
    save: "Enregistrer les paramètres",
    restoreResult: "Résultat de la restauration",
    decks: "Paquets",
    folders: "Dossiers",
    words: "Mots",
    materials: "Matériel",
    tasks: "Tâches",
    calendar: "Calendrier",
    restored: "Restauré",
    noData: "Aucune donnée",
    littleMoments: "Little Moments",
    littleMomentsNotRestored: "Aucune donnée · non restauré",
    browserData: "Données du navigateur",
    warnings: "Avertissements",
      supportTitle: "Soutien et aide",
    supportLead: "Sans publicité, entièrement gratuit. Si vous l'aimez, un soutien dès le prix d'un café compte beaucoup.",
    supportSmall: "Petit soutien",
    supportBook: "Une fleur",
    supportWorld: "Un bouquet",
    supportFree: "Montant libre",
    howTo: "Mode d'emploi",
    howToBody: "Choisissez un paquet et touchez un mode d'étude. Importez vos mots en CSV ou JSON et sauvegardez à tout moment depuis Données.",
    contact: "Contact",
    contactBody: "Signalements et avis sur la page Ko-fi.",
    terms: "Conditions d'utilisation",
    termsBody: "Cette application est gratuite. Sauvegardez vos données d'étude vous-même. Ne publiez pas et ne redistribuez pas les listes de mots des manuels. Le soutien est volontaire et non remboursable.",
    languageSearch: "Rechercher une langue",
  },
  it: {
    title: "Impostazioni",
    appearance: "Aspetto",
    appearanceDescription: "Colore di accento dell'app",
    presets: {
      sage: "Salvia",
      blue: "Blu",
      lavender: "Lavanda",
      monochrome: "Monocromo",
    },
    customColor: "Colore personalizzato (HEX)",
    colorPicker: "Selettore colore",
    audio: "Flashcard e audio",
    audioDescription: "Regola la lettura ad alta voce.",
    autoRead: "Lettura automatica",
    autoReadDescription: "Legge automaticamente la carta quando cambia durante lo studio.",
    speechRate: "Velocità di riproduzione",
    slow: "Lenta 0,5×",
    standard: "Normale 1,0×",
    fast: "Veloce 1,5×",
    previewVoice: "Prova la voce",
    voiceUnsupported: "Questo browser non supporta la lettura ad alta voce.",
    language: "Lingua",
    languageDescription: "Puoi impostare separatamente la lingua dell'app e la lingua di studio.",
    appLanguage: "Lingua di visualizzazione dell'app",
    studyLanguage: "Lingua di studio (usata anche per l'audio)",
    studyLanguages: {
      german: "Tedesco",
      spanish: "Spagnolo",
      chineseSimplified: "Cinese (semplificato)",
      chineseTraditional: "Cinese (tradizionale)",
      korean: "Coreano",
      italian: "Italiano",
      english: "Inglese",
    },
    languageNote: "※ La lingua di visualizzazione viene applicata alle pagine supportate dopo il salvataggio. La lingua di studio viene usata anche per la lettura delle flashcard.",
    dataManagement: "Gestione dati",
    dataDescription: "Puoi salvare i tuoi dati di studio e le impostazioni dell'app in un file JSON, per trasferirli su un altro dispositivo o conservarne una copia.",
    export: "Salva backup JSON",
    restore: "Ripristina da file JSON",
    restoreNote: "※ Il ripristino non cancella tutti i dati esistenti. I dati con lo stesso ID vengono aggiornati, mentre quelli non inclusi nel backup vengono conservati.",
    loginChecking: "Verifica dell'accesso in corso...",
    loginRequired: "Devi accedere per eseguire backup o ripristino.",
    exportLoginRequired: "Devi accedere per creare un backup.",
    restoreLoginRequired: "Devi accedere per ripristinare i dati.",
    processing: "Elaborazione dei dati in corso. Attendi un momento...",
    exportSuccess: "Il file di backup è stato scaricato.",
    exportError: "Backup non riuscito. Riprova.",
    restoreSuccess: "Ripristino completato. Ricarica la pagina per visualizzare i dati ripristinati.",
    restoreError: "Ripristino non riuscito.",
    confirmRestore: "Vuoi ripristinare i dati di questo file di backup?\n\nI dati con lo stesso ID verranno aggiornati.\nI dati esistenti non inclusi nel backup non verranno eliminati.\n\nTi consigliamo di salvare una copia dei dati attuali prima del ripristino.",
    saveError: "Impossibile salvare le impostazioni. Controlla le impostazioni di archiviazione del browser.",
    saved: "Impostazioni salvate",
    save: "Salva impostazioni",
    restoreResult: "Risultato del ripristino",
    decks: "Mazzi",
    folders: "Cartelle",
    words: "Parole",
    materials: "Materiali",
    tasks: "Attività",
    calendar: "Calendario",
    restored: "Ripristinato",
    noData: "Nessun dato",
    littleMoments: "Little Moments",
    littleMomentsNotRestored: "Nessun dato · non ripristinato",
    browserData: "Dati del browser",
    warnings: "Avvertenze",
      supportTitle: "Supporto e aiuto",
    supportLead: "Niente pubblicità, completamente gratis. Se ti piace, un supporto dal prezzo di un caffè significa molto.",
    supportSmall: "Piccolo supporto",
    supportBook: "Un fiore",
    supportWorld: "Un mazzo di fiori",
    supportFree: "Importo libero",
    howTo: "Come usarla",
    howToBody: "Scegli un mazzo e tocca una modalità di studio. Importa le tue parole con CSV o JSON e fai backup quando vuoi da Dati.",
    contact: "Contatti",
    contactBody: "Segnalazioni e commenti sulla pagina Ko-fi.",
    terms: "Termini di utilizzo",
    termsBody: "Questa app è gratuita. Fai il backup dei tuoi dati di studio. Non pubblicare né ridistribuire elenchi di parole dei libri di testo. Il supporto è volontario e non rimborsabile.",
    languageSearch: "Cerca lingua",
  },
  pt: {
    title: "Configurações",
    appearance: "Aparência",
    appearanceDescription: "Cor de destaque da aplicação",
    presets: {
      sage: "Sálvia",
      blue: "Azul",
      lavender: "Lavanda",
      monochrome: "Monocromático",
    },
    customColor: "Cor personalizada (HEX)",
    colorPicker: "Seletor de cor",
    audio: "Cartões e áudio",
    audioDescription: "Ajuste a leitura em voz alta.",
    autoRead: "Leitura automática",
    autoReadDescription: "Lê automaticamente o cartão quando ele muda durante o estudo.",
    speechRate: "Velocidade de reprodução",
    slow: "Lento 0,5×",
    standard: "Normal 1,0×",
    fast: "Rápido 1,5×",
    previewVoice: "Ouvir a voz",
    voiceUnsupported: "Este navegador não suporta a leitura em voz alta.",
    language: "Idioma",
    languageDescription: "Pode definir separadamente o idioma de exibição da aplicação e o idioma de estudo.",
    appLanguage: "Idioma de exibição da aplicação",
    studyLanguage: "Idioma de estudo (também usado no áudio)",
    studyLanguages: {
      german: "Alemão",
      spanish: "Espanhol",
      chineseSimplified: "Chinês (simplificado)",
      chineseTraditional: "Chinês (tradicional)",
      korean: "Coreano",
      italian: "Italiano",
      english: "Inglês",
    },
    languageNote: "※ O idioma de exibição é aplicado às páginas compatíveis após guardar. O idioma de estudo também é usado na leitura dos cartões.",
    dataManagement: "Gestão de dados",
    dataDescription: "Pode guardar os seus dados de estudo e as configurações da aplicação num ficheiro JSON, para os transferir para outro dispositivo ou manter uma cópia de segurança.",
    export: "Guardar cópia de segurança JSON",
    restore: "Restaurar a partir de ficheiro JSON",
    restoreNote: "※ A restauração não apaga todos os dados existentes. Os dados com o mesmo ID são atualizados e os que não estão incluídos na cópia de segurança são mantidos.",
    loginChecking: "A verificar o início de sessão...",
    loginRequired: "É necessário iniciar sessão para guardar ou restaurar dados.",
    exportLoginRequired: "É necessário iniciar sessão para criar uma cópia de segurança.",
    restoreLoginRequired: "É necessário iniciar sessão para restaurar os dados.",
    processing: "A processar os dados. Aguarde um momento...",
    exportSuccess: "O ficheiro de cópia de segurança foi transferido.",
    exportError: "A cópia de segurança falhou. Tente novamente.",
    restoreSuccess: "A restauração foi concluída. Recarregue a página para ver os dados restaurados.",
    restoreError: "A restauração falhou.",
    confirmRestore: "Quer restaurar os dados deste ficheiro de cópia de segurança?\n\nOs dados com o mesmo ID serão atualizados.\nOs dados existentes que não estão incluídos na cópia não serão eliminados.\n\nRecomendamos guardar uma cópia dos dados atuais antes de restaurar.",
    saveError: "Não foi possível guardar as configurações. Verifique as definições de armazenamento do navegador.",
    saved: "Configurações guardadas",
    save: "Guardar configurações",
    restoreResult: "Resultado da restauração",
    decks: "Baralhos",
    folders: "Pastas",
    words: "Palavras",
    materials: "Materiais",
    tasks: "Tarefas",
    calendar: "Calendário",
    restored: "Restaurado",
    noData: "Sem dados",
    littleMoments: "Little Moments",
    littleMomentsNotRestored: "Sem dados · não restaurado",
    browserData: "Dados do navegador",
    warnings: "Avisos",
      supportTitle: "Apoio e ajuda",
    supportLead: "Sem anúncios, totalmente gratuito. Se gostar, apoiar a partir do preço de um café significa muito.",
    supportSmall: "Pequeno apoio",
    supportBook: "Uma flor",
    supportWorld: "Um buquê",
    supportFree: "Valor livre",
    howTo: "Como usar",
    howToBody: "Escolha um baralho e toque num modo de estudo. Importe as suas palavras em CSV ou JSON e faça cópias quando quiser em Dados.",
    contact: "Contacto",
    contactBody: "Relatórios de erros e comentários na página Ko-fi.",
    terms: "Termos de utilização",
    termsBody: "Esta aplicação é gratuita. Faça cópia dos seus dados de estudo. Não publique nem redistribua listas de palavras de manuais. O apoio é voluntário e não reembolsável.",
    languageSearch: "Pesquisar idioma",
  },
  id: {
    title: "Pengaturan",
    appearance: "Tampilan",
    appearanceDescription: "Warna aksen aplikasi",
    presets: {
      sage: "Sage",
      blue: "Biru",
      lavender: "Lavender",
      monochrome: "Monokrom",
    },
    customColor: "Warna khusus (HEX)",
    colorPicker: "Pemilih warna",
    audio: "Kartu kata & audio",
    audioDescription: "Atur cara pembacaan suara.",
    autoRead: "Pembacaan otomatis",
    autoReadDescription: "Membaca kartu secara otomatis saat berganti selama belajar.",
    speechRate: "Kecepatan suara",
    slow: "Lambat 0,5×",
    standard: "Normal 1,0×",
    fast: "Cepat 1,5×",
    previewVoice: "Dengarkan suara",
    voiceUnsupported: "Browser ini tidak mendukung pembacaan suara.",
    language: "Bahasa",
    languageDescription: "Anda dapat mengatur bahasa tampilan aplikasi dan bahasa belajar secara terpisah.",
    appLanguage: "Bahasa tampilan aplikasi",
    studyLanguage: "Bahasa belajar (juga untuk audio)",
    studyLanguages: {
      german: "Jerman",
      spanish: "Spanyol",
      chineseSimplified: "Mandarin (Sederhana)",
      chineseTraditional: "Mandarin (Tradisional)",
      korean: "Korea",
      italian: "Italia",
      english: "Inggris",
    },
    languageNote: "※ Bahasa tampilan diterapkan pada halaman yang didukung setelah disimpan. Bahasa belajar juga digunakan untuk pembacaan kartu kata.",
    dataManagement: "Pengelolaan data",
    dataDescription: "Anda dapat menyimpan data belajar dan pengaturan aplikasi sebagai berkas JSON, untuk dipindahkan ke perangkat lain atau disimpan sebagai cadangan.",
    export: "Simpan cadangan JSON",
    restore: "Pulihkan dari berkas JSON",
    restoreNote: "※ Pemulihan tidak menghapus semua data yang ada. Data dengan ID yang sama diperbarui, dan data yang tidak termasuk dalam cadangan tetap dipertahankan.",
    loginChecking: "Memeriksa status masuk...",
    loginRequired: "Anda harus masuk untuk mencadangkan atau memulihkan data.",
    exportLoginRequired: "Anda harus masuk untuk membuat cadangan.",
    restoreLoginRequired: "Anda harus masuk untuk memulihkan data.",
    processing: "Memproses data. Mohon tunggu sebentar...",
    exportSuccess: "Berkas cadangan telah diunduh.",
    exportError: "Pencadangan gagal. Silakan coba lagi.",
    restoreSuccess: "Pemulihan selesai. Muat ulang halaman untuk menampilkan data yang dipulihkan.",
    restoreError: "Pemulihan gagal.",
    confirmRestore: "Apakah Anda ingin memulihkan data dari berkas cadangan ini?\n\nData dengan ID yang sama akan diperbarui.\nData yang ada dan tidak termasuk dalam cadangan tidak akan dihapus.\n\nKami menyarankan mencadangkan data saat ini sebelum memulihkan.",
    saveError: "Pengaturan tidak dapat disimpan. Periksa pengaturan penyimpanan browser Anda.",
    saved: "Pengaturan disimpan",
    save: "Simpan pengaturan",
    restoreResult: "Hasil pemulihan",
    decks: "Dek",
    folders: "Folder",
    words: "Kata",
    materials: "Materi",
    tasks: "Tugas",
    calendar: "Kalender",
    restored: "Dipulihkan",
    noData: "Tidak ada data",
    littleMoments: "Little Moments",
    littleMomentsNotRestored: "Tidak ada data · tidak dipulihkan",
    browserData: "Data penyimpanan browser",
    warnings: "Peringatan",
      supportTitle: "Dukungan & bantuan",
    supportLead: "Tanpa iklan, sepenuhnya gratis. Jika Anda suka, dukungan mulai seharga secangkir kopi sangat berarti.",
    supportSmall: "Dukungan kecil",
    supportBook: "Setangkai bunga",
    supportWorld: "Sebuket bunga",
    supportFree: "Jumlah bebas",
    howTo: "Cara menggunakan",
    howToBody: "Pilih dek dan ketuk mode belajar. Impor kata Anda dengan CSV atau JSON, dan cadangkan kapan saja dari Data.",
    contact: "Kontak",
    contactBody: "Laporan bug dan masukan melalui halaman Ko-fi.",
    terms: "Ketentuan penggunaan",
    termsBody: "Aplikasi ini gratis. Cadangkan data belajar Anda sendiri. Jangan publikasikan atau sebarkan daftar kata dari buku teks. Dukungan bersifat sukarela dan tidak dapat dikembalikan.",
    languageSearch: "Cari bahasa",
  },
  ig: {
    title: "Ntọala",
    appearance: "Ọdịdị",
    appearanceDescription: "Agba nke ngwa ahụ",
    presets: {
      sage: "Sage",
      blue: "Anụnụ",
      lavender: "Lavender",
      monochrome: "Otu agba",
    },
    customColor: "Agba nke gị (HEX)",
    colorPicker: "Nhọrọ agba",
    audio: "Kaadị okwu na ụda",
    audioDescription: "Ị nwere ike ịhazi otu esi agụ ya.",
    autoRead: "Ịgụ na-akpaghị aka",
    autoReadDescription: "Mgbe kaadị gbanwere n'oge mmụta, ọ na-agụ ya na-akpaghị aka.",
    speechRate: "Ọsọ ụda",
    slow: "Nwayọ 0.5x",
    standard: "Nkịtị 1.0x",
    fast: "Ọsọ 1.5x",
    previewVoice: "Gee ụda ntị",
    voiceUnsupported: "Ihe nchọgharị a anaghị akwado ịgụ ụda.",
    language: "Asụsụ",
    languageDescription: "Ị nwere ike ịtọ asụsụ ngosi ngwa na asụsụ mmụta iche iche.",
    appLanguage: "Asụsụ ngosi ngwa",
    studyLanguage: "Asụsụ mmụta (a na-ejikwa ya maka ụda)",
    studyLanguages: {
      german: "German",
      spanish: "Spanish",
      chineseSimplified: "Chinese (dị mfe)",
      chineseTraditional: "Chinese (ọdịnala)",
      korean: "Korean",
      italian: "Italian",
      english: "English",
    },
    languageNote: "※ Mgbe ị chekwaara, asụsụ ngosi ga-apụta na peeji ndị akwadoro. A na-ejikwa asụsụ mmụta maka ịgụ kaadị okwu.",
    dataManagement: "Njikwa data",
    dataDescription: "Ị nwere ike ichekwa data mmụta na ntọala ngwa na faịlụ JSON. Ọ bara uru maka ịkwaga na ngwaọrụ ọzọ ma ọ bụ ichekwa data dị mkpa.",
    export: "Chekwaa nkwado JSON",
    restore: "Weghachi site na faịlụ JSON",
    restoreNote: "※ Iweghachi anaghị ehichapụ data niile dị. Ọ na-emelite data nwere otu ID ma hapụ data na-adịghị na nkwado ahụ.",
    loginChecking: "Na-enyocha ọnọdụ nbanye……",
    loginRequired: "Ịbanye dị mkpa maka nkwado na iweghachi.",
    exportLoginRequired: "Ịbanye dị mkpa maka nkwado.",
    restoreLoginRequired: "Ịbanye dị mkpa maka iweghachi.",
    processing: "Na-ahazi data. Biko chere……",
    exportSuccess: "Ebudatala faịlụ nkwado ahụ.",
    exportError: "Nkwado dara. Biko nwaa ọzọ.",
    restoreSuccess: "Emechala iweghachi. Biko budata peeji ahụ ọzọ ka data egosipụta.",
    restoreError: "Iweghachi dara.",
    confirmRestore: "Ị chọrọ iweghachi data sitere na faịlụ nkwado a?\n\nA ga-emelite data nwere otu ID.\nAgaghị ehichapụ data dị na-adịghị na nkwado ahụ.\n\nAnyị na-atụ aro ka ị chekwaa data ugbu a tupu iweghachi.",
    saveError: "Enweghị ike ichekwa ntọala. Biko lelee ntọala nchekwa ihe nchọgharị gị.",
    saved: "Echekwara ntọala",
    save: "Chekwaa ntọala",
    restoreResult: "Nsonaazụ iweghachi",
    decks: "Ngwugwu",
    folders: "Folda",
    words: "Okwu",
    materials: "Ihe mmụta",
    tasks: "Ọrụ",
    calendar: "Kalenda",
    restored: "Eweghachila",
    noData: "Enweghị data",
    littleMoments: "Little Moments",
    littleMomentsNotRestored: "Enweghị data · eweghachighị",
    browserData: "Data echekwara na ihe nchọgharị",
    warnings: "Ịdọ aka ná ntị",
    supportTitle: "Nkwado na enyemaka",
    supportLead: "Enweghị mgbasa ozi, n'efu kpamkpam. Ọ bụrụ na ọ masịrị gị, nkwado site na ọnụ ahịa kọfị otu iko pụtara ọtụtụ ihe.",
    supportSmall: "Obere nkwado",
    supportBook: "Otu ifuru",
    supportWorld: "Ùkwù ifuru",
    supportFree: "Ego ọ bụla",
    howTo: "Otu esi eji ya",
    howToBody: "Họrọ ngwugwu ma pịa ụdị mmụta. Bubata okwu gị na CSV ma ọ bụ JSON, ma chekwaa nkwado mgbe ọ bụla site na Data.",
    contact: "Kpọtụrụ anyị",
    contactBody: "Akụkọ njehie na echiche na peeji Ko-fi.",
    terms: "Usoro ojiji",
    termsBody: "Ngwa a bụ n'efu. Biko chekwaa data mmụta gị n'onwe gị. Ebipụtala ma ọ bụ kesaa ndepụta okwu akwụkwọ mmụta. Nkwado bụ nke afọ ofufo, a gaghị akwụghachi ya.",
    languageSearch: "Chọọ asụsụ",
  },
  "sv": {
    "title": "Inställningar",
    "appearance": "Utseende",
    "appearanceDescription": "Appens accentfärg",
    "presets": {
      "sage": "Salvia",
      "blue": "Blå",
      "lavender": "Lavendel",
      "monochrome": "Monokrom"
    },
    "customColor": "Egen färg (HEX)",
    "colorPicker": "Färgväljare",
    "audio": "Kort och ljud",
    "audioDescription": "Justera inställningarna för text-till-tal.",
    "autoRead": "Automatisk uppläsning",
    "autoReadDescription": "Läs automatiskt upp korten när du byter kort under studierna.",
    "speechRate": "Talhastighet",
    "slow": "Långsam 0.5×",
    "standard": "Normal 1.0×",
    "fast": "Snabb 1.5×",
    "previewVoice": "Förhandslyssna på rösten",
    "voiceUnsupported": "Denna webbläsare stöder inte text-till-tal.",
    "language": "Språk",
    "languageDescription": "Du kan ställa in appens visningsspråk och ditt studiespråk separat.",
    "appLanguage": "Appens visningsspråk",
    "studyLanguage": "Studiespråk (används även för tal)",
    "studyLanguages": {
      "german": "Tyska",
      "spanish": "Spanska",
      "chineseSimplified": "Kinesiska (förenklad)",
      "chineseTraditional": "Kinesiska (traditionell)",
      "korean": "Koreanska",
      "italian": "Italienska",
      "english": "Engelska"
    },
    "languageNote": "※ Visningsspråket tillämpas på sidor som stöds efter att du sparat. Studiespråket används även för uppläsning av kort.",
    "dataManagement": "Datahantering",
    "dataDescription": "Spara dina studiedata och appinställningar som en JSON-fil. Du kan använda den för att flytta data till en annan enhet eller som säkerhetskopia.",
    "export": "Spara JSON-säkerhetskopia",
    "restore": "Återställ från JSON-fil",
    "restoreNote": "※ Återställning raderar inte all befintlig data. Data med matchande ID uppdateras, medan data som inte ingår i säkerhetskopian finns kvar.",
    "loginChecking": "Kontrollerar inloggningsstatus...",
    "loginRequired": "Du måste vara inloggad för att säkerhetskopiera eller återställa data.",
    "exportLoginRequired": "Du måste vara inloggad för att skapa en säkerhetskopia.",
    "restoreLoginRequired": "Du måste vara inloggad för att återställa data.",
    "processing": "Bearbetar data. Vänta...",
    "exportSuccess": "Säkerhetskopiefilen har laddats ner.",
    "exportError": "Säkerhetskopieringen misslyckades. Försök igen.",
    "restoreSuccess": "Återställningen är klar. Ladda om sidan för att visa återställd data.",
    "restoreError": "Återställningen misslyckades.",
    "confirmRestore": "Vill du återställa data från denna säkerhetskopiefil?\n\nData med matchande ID uppdateras.\nBefintlig data som inte ingår i säkerhetskopian raderas inte.\n\nVi rekommenderar att du säkerhetskopierar din nuvarande data innan du återställer.",
    "saveError": "Det gick inte att spara inställningarna. Kontrollera webbläsarens lagringsinställningar.",
    "saved": "Inställningarna sparade",
    "save": "Spara inställningar",
    "restoreResult": "Återställningsresultat",
    "decks": "Lekar",
    "folders": "Mappar",
    "words": "Ord",
    "materials": "Material",
    "tasks": "Uppgifter",
    "calendar": "Kalender",
    "restored": "Återställt",
    "noData": "Ingen data tillgänglig",
    "littleMoments": "Little Moments",
    "littleMomentsNotRestored": "Ingen data tillgänglig · inte återställt",
    "browserData": "Data i webbläsarlagring",
    "warnings": "Varningar",
    "supportTitle": "Stöd",
    "supportLead": "Ingen reklam, helt gratis. Om du gillar appen betyder stöd för priset av en kaffe väldigt mycket.",
    "supportSmall": "Litet stöd",
    "supportBook": "En blomma",
    "supportWorld": "En bukett",
    "supportFree": "Valfritt belopp",
    "howTo": "Så använder du appen",
    "howToBody": "Välj en lek och tryck på ett studieläge. Importera dina egna ord med CSV eller JSON och säkerhetskopiera när som helst från Data.",
    "contact": "Kontakt",
    "contactBody": "Felrapporter och feedback välkomnas på Ko-fi-sidan.",
    "terms": "Användarvillkor",
    "termsBody": "Denna app tillhandahålls gratis. Säkerhetskopiera dina studiedata själv. Publicera eller sprid inte ordlistor från läroböcker. Stöd är frivilligt och återbetalas inte.",
    "languageSearch": "Sök språk"
  },
  "nb": {
    "title": "Innstillinger",
    "appearance": "Utseende",
    "appearanceDescription": "Appens aksentfarge",
    "presets": {
      "sage": "Salvie",
      "blue": "Blå",
      "lavender": "Lavendel",
      "monochrome": "Monokrom"
    },
    "customColor": "Egen farge (HEX)",
    "colorPicker": "Fargevelger",
    "audio": "Kort og lyd",
    "audioDescription": "Juster innstillingene for tekst-til-tale.",
    "autoRead": "Automatisk opplesing",
    "autoReadDescription": "Les automatisk opp kortene når du bytter kort under studiene.",
    "speechRate": "Talehastighet",
    "slow": "Sakte 0.5×",
    "standard": "Normal 1.0×",
    "fast": "Rask 1.5×",
    "previewVoice": "Forhåndslytt til stemmen",
    "voiceUnsupported": "Denne nettleseren støtter ikke tekst-til-tale.",
    "language": "Språk",
    "languageDescription": "Du kan stille inn appens visningsspråk og studiespråket ditt separat.",
    "appLanguage": "Appens visningsspråk",
    "studyLanguage": "Studiespråk (brukes også til tale)",
    "studyLanguages": {
      "german": "Tysk",
      "spanish": "Spansk",
      "chineseSimplified": "Kinesisk (forenklet)",
      "chineseTraditional": "Kinesisk (tradisjonell)",
      "korean": "Koreansk",
      "italian": "Italiensk",
      "english": "Engelsk"
    },
    "languageNote": "※ Visningsspråket tas i bruk på støttede sider etter lagring. Studiespråket brukes også til opplesing av kort.",
    "dataManagement": "Datahåndtering",
    "dataDescription": "Lagre studiedataene og appinnstillingene dine som en JSON-fil. Du kan bruke den til å overføre data til en annen enhet eller som sikkerhetskopi.",
    "export": "Lagre JSON-sikkerhetskopi",
    "restore": "Gjenopprett fra JSON-fil",
    "restoreNote": "※ Gjenoppretting sletter ikke alle eksisterende data. Data med samsvarende ID-er oppdateres, mens data som ikke er med i sikkerhetskopien blir værende.",
    "loginChecking": "Sjekker innloggingsstatus...",
    "loginRequired": "Du må være logget inn for å sikkerhetskopiere eller gjenopprette data.",
    "exportLoginRequired": "Du må være logget inn for å lage en sikkerhetskopi.",
    "restoreLoginRequired": "Du må være logget inn for å gjenopprette data.",
    "processing": "Behandler data. Vent litt...",
    "exportSuccess": "Sikkerhetskopifilen er lastet ned.",
    "exportError": "Sikkerhetskopieringen mislyktes. Prøv igjen.",
    "restoreSuccess": "Gjenopprettingen er ferdig. Last siden på nytt for å vise gjenopprettede data.",
    "restoreError": "Gjenopprettingen mislyktes.",
    "confirmRestore": "Vil du gjenopprette data fra denne sikkerhetskopifilen?\n\nData med samsvarende ID-er oppdateres.\nEksisterende data som ikke er med i sikkerhetskopien slettes ikke.\n\nVi anbefaler å sikkerhetskopiere nåværende data før gjenoppretting.",
    "saveError": "Kunne ikke lagre innstillingene. Sjekk nettleserens lagringsinnstillinger.",
    "saved": "Innstillingene er lagret",
    "save": "Lagre innstillinger",
    "restoreResult": "Resultat av gjenoppretting",
    "decks": "Stokker",
    "folders": "Mapper",
    "words": "Ord",
    "materials": "Materiale",
    "tasks": "Oppgaver",
    "calendar": "Kalender",
    "restored": "Gjenopprettet",
    "noData": "Ingen data tilgjengelig",
    "littleMoments": "Little Moments",
    "littleMomentsNotRestored": "Ingen data tilgjengelig · ikke gjenopprettet",
    "browserData": "Data i nettleserlagring",
    "warnings": "Advarsler",
    "supportTitle": "Støtte",
    "supportLead": "Ingen reklame, helt gratis. Hvis du liker appen, betyr støtte for prisen av én kaffe veldig mye.",
    "supportSmall": "Liten støtte",
    "supportBook": "Én blomst",
    "supportWorld": "En bukett",
    "supportFree": "Valgfritt beløp",
    "howTo": "Slik bruker du appen",
    "howToBody": "Velg en stokk og trykk på en studiemodus. Importer dine egne ord med CSV eller JSON, og ta sikkerhetskopi når som helst fra Data.",
    "contact": "Kontakt",
    "contactBody": "Feilrapporter og tilbakemeldinger er velkomne på Ko-fi-siden.",
    "terms": "Bruksvilkår",
    "termsBody": "Denne appen tilbys gratis. Ta selv sikkerhetskopi av studiedataene dine. Ikke publiser eller videredistribuer ordlister fra lærebøker. Støtte er frivillig og refunderes ikke.",
    "languageSearch": "Søk språk"
  },
  "da": {
    "title": "Indstillinger",
    "appearance": "Udseende",
    "appearanceDescription": "Appens accentfarve",
    "presets": {
      "sage": "Salvie",
      "blue": "Blå",
      "lavender": "Lavendel",
      "monochrome": "Monokrom"
    },
    "customColor": "Egen farve (HEX)",
    "colorPicker": "Farvevælger",
    "audio": "Kort og lyd",
    "audioDescription": "Justér indstillingerne for tekst-til-tale.",
    "autoRead": "Automatisk oplæsning",
    "autoReadDescription": "Læs automatisk kortene op, når du skifter kort under studiet.",
    "speechRate": "Talehastighed",
    "slow": "Langsom 0.5×",
    "standard": "Normal 1.0×",
    "fast": "Hurtig 1.5×",
    "previewVoice": "Forhåndslyt til stemmen",
    "voiceUnsupported": "Denne browser understøtter ikke tekst-til-tale.",
    "language": "Sprog",
    "languageDescription": "Du kan indstille appens visningssprog og dit studiesprog hver for sig.",
    "appLanguage": "Appens visningssprog",
    "studyLanguage": "Studiesprog (bruges også til tale)",
    "studyLanguages": {
      "german": "Tysk",
      "spanish": "Spansk",
      "chineseSimplified": "Kinesisk (forenklet)",
      "chineseTraditional": "Kinesisk (traditionelt)",
      "korean": "Koreansk",
      "italian": "Italiensk",
      "english": "Engelsk"
    },
    "languageNote": "※ Visningssproget anvendes på understøttede sider efter gemning. Studiesproget bruges også til oplæsning af kort.",
    "dataManagement": "Datahåndtering",
    "dataDescription": "Gem dine studiedata og appindstillinger som en JSON-fil. Du kan bruge den til at overføre data til en anden enhed eller som sikkerhedskopi.",
    "export": "Gem JSON-sikkerhedskopi",
    "restore": "Gendan fra JSON-fil",
    "restoreNote": "※ Gendannelse sletter ikke alle eksisterende data. Data med matchende ID'er opdateres, mens data, der ikke er med i sikkerhedskopien, bliver.",
    "loginChecking": "Tjekker loginstatus...",
    "loginRequired": "Du skal være logget ind for at sikkerhedskopiere eller gendanne data.",
    "exportLoginRequired": "Du skal være logget ind for at oprette en sikkerhedskopi.",
    "restoreLoginRequired": "Du skal være logget ind for at gendanne data.",
    "processing": "Behandler data. Vent venligst...",
    "exportSuccess": "Sikkerhedskopifilen er downloadet.",
    "exportError": "Sikkerhedskopieringen mislykkedes. Prøv igen.",
    "restoreSuccess": "Gendannelsen er færdig. Genindlæs siden for at vise de gendannede data.",
    "restoreError": "Gendannelsen mislykkedes.",
    "confirmRestore": "Vil du gendanne data fra denne sikkerhedskopifil?\n\nData med matchende ID'er opdateres.\nEksisterende data, der ikke er med i sikkerhedskopien, slettes ikke.\n\nVi anbefaler at sikkerhedskopiere dine nuværende data før gendannelse.",
    "saveError": "Kunne ikke gemme indstillingerne. Tjek browserens lagerindstillinger.",
    "saved": "Indstillinger gemt",
    "save": "Gem indstillinger",
    "restoreResult": "Resultat af gendannelse",
    "decks": "Bunker",
    "folders": "Mapper",
    "words": "Ord",
    "materials": "Materiale",
    "tasks": "Opgaver",
    "calendar": "Kalender",
    "restored": "Gendannet",
    "noData": "Ingen data tilgængelig",
    "littleMoments": "Little Moments",
    "littleMomentsNotRestored": "Ingen data tilgængelig · ikke gendannet",
    "browserData": "Data i browserlager",
    "warnings": "Advarsler",
    "supportTitle": "Støtte",
    "supportLead": "Ingen reklamer, helt gratis. Hvis du kan lide appen, betyder støtte til prisen af én kaffe rigtig meget.",
    "supportSmall": "Lille støtte",
    "supportBook": "Én blomst",
    "supportWorld": "En buket",
    "supportFree": "Valgfrit beløb",
    "howTo": "Sådan bruger du appen",
    "howToBody": "Vælg en bunke, og tryk på en studietilstand. Importér dine egne ord med CSV eller JSON, og tag sikkerhedskopi når som helst fra Data.",
    "contact": "Kontakt",
    "contactBody": "Fejlrapporter og feedback er velkomne på Ko-fi-siden.",
    "terms": "Brugsvilkår",
    "termsBody": "Denne app leveres gratis. Tag selv sikkerhedskopi af dine studiedata. Udgiv eller videredistribuer ikke ordlister fra lærebøger. Støtte er frivillig og refunderes ikke.",
    "languageSearch": "Søg sprog"
  },
  "fi": {
    "title": "Asetukset",
    "appearance": "Ulkoasu",
    "appearanceDescription": "Sovelluksen korostusväri",
    "presets": {
      "sage": "Salvia",
      "blue": "Sininen",
      "lavender": "Laventeli",
      "monochrome": "Yksivärinen"
    },
    "customColor": "Mukautettu väri (HEX)",
    "colorPicker": "Värivalitsin",
    "audio": "Kortit ja ääni",
    "audioDescription": "Säädä tekstistä puheeksi -asetuksia.",
    "autoRead": "Automaattinen lukeminen",
    "autoReadDescription": "Lue kortit automaattisesti ääneen, kun vaihdat korttia opiskelun aikana.",
    "speechRate": "Puhenopeus",
    "slow": "Hidas 0.5×",
    "standard": "Normaali 1.0×",
    "fast": "Nopea 1.5×",
    "previewVoice": "Esikuuntele ääntä",
    "voiceUnsupported": "Tämä selain ei tue tekstistä puheeksi -toimintoa.",
    "language": "Kieli",
    "languageDescription": "Voit asettaa sovelluksen näyttökielen ja opiskelukielesi erikseen.",
    "appLanguage": "Sovelluksen näyttökieli",
    "studyLanguage": "Opiskelukieli (käytetään myös puheessa)",
    "studyLanguages": {
      "german": "Saksa",
      "spanish": "Espanja",
      "chineseSimplified": "Kiina (yksinkertaistettu)",
      "chineseTraditional": "Kiina (perinteinen)",
      "korean": "Korea",
      "italian": "Italia",
      "english": "Englanti"
    },
    "languageNote": "※ Näyttökieli otetaan käyttöön tuetuilla sivuilla tallennuksen jälkeen. Opiskelukieltä käytetään myös korttien ääneen lukemiseen.",
    "dataManagement": "Tiedonhallinta",
    "dataDescription": "Tallenna opiskelutietosi ja sovellusasetuksesi JSON-tiedostona. Voit käyttää sitä tietojen siirtämiseen toiseen laitteeseen tai varmuuskopiona.",
    "export": "Tallenna JSON-varmuuskopio",
    "restore": "Palauta JSON-tiedostosta",
    "restoreNote": "※ Palautus ei poista kaikkia olemassa olevia tietoja. Samat tunnisteet sisältävät tiedot päivitetään, ja varmuuskopioon kuulumattomat tiedot säilyvät.",
    "loginChecking": "Tarkistetaan kirjautumistilaa...",
    "loginRequired": "Sinun on kirjauduttava sisään varmuuskopioidaaksesi tai palauttaaksesi tietoja.",
    "exportLoginRequired": "Sinun on kirjauduttava sisään luodaksesi varmuuskopion.",
    "restoreLoginRequired": "Sinun on kirjauduttava sisään palauttaaksesi tietoja.",
    "processing": "Käsitellään tietoja. Odota hetki...",
    "exportSuccess": "Varmuuskopiotiedosto on ladattu.",
    "exportError": "Varmuuskopiointi epäonnistui. Yritä uudelleen.",
    "restoreSuccess": "Palautus valmis. Lataa sivu uudelleen näyttääksesi palautetut tiedot.",
    "restoreError": "Palautus epäonnistui.",
    "confirmRestore": "Haluatko palauttaa tiedot tästä varmuuskopiotiedostosta?\n\nSamat tunnisteet sisältävät tiedot päivitetään.\nVarmuuskopioon kuulumattomia olemassa olevia tietoja ei poisteta.\n\nSuosittelemme nykyisten tietojen varmuuskopiointia ennen palautusta.",
    "saveError": "Asetuksia ei voitu tallentaa. Tarkista selaimesi tallennusasetukset.",
    "saved": "Asetukset tallennettu",
    "save": "Tallenna asetukset",
    "restoreResult": "Palautuksen tulokset",
    "decks": "Pakat",
    "folders": "Kansiot",
    "words": "Sanat",
    "materials": "Materiaalit",
    "tasks": "Tehtävät",
    "calendar": "Kalenteri",
    "restored": "Palautettu",
    "noData": "Ei tietoja saatavilla",
    "littleMoments": "Little Moments",
    "littleMomentsNotRestored": "Ei tietoja saatavilla · ei palautettu",
    "browserData": "Selaimen tallennustiedot",
    "warnings": "Varoitukset",
    "supportTitle": "Tuki",
    "supportLead": "Ei mainoksia, täysin ilmainen. Jos pidät siitä, yhden kahvin hinnan tuki merkitsee paljon.",
    "supportSmall": "Pieni tuki",
    "supportBook": "Yksi kukka",
    "supportWorld": "Kukkakimppu",
    "supportFree": "Mikä tahansa summa",
    "howTo": "Käyttöohje",
    "howToBody": "Valitse pakka ja napauta opiskelutilaa. Tuo omat sanasi CSV:llä tai JSONilla ja varmuuskopioi milloin tahansa Tiedot-kohdasta.",
    "contact": "Yhteystiedot",
    "contactBody": "Virheraportit ja palaute ovat tervetulleita Ko-fi-sivulla.",
    "terms": "Käyttöehdot",
    "termsBody": "Tämä sovellus tarjotaan ilmaiseksi. Varmuuskopioi opiskelutietosi itse. Älä julkaise tai jaa oppikirjojen sanalistoja. Tuki on vapaaehtoista eikä sitä palauteta.",
    "languageSearch": "Hae kieliä"
  },
  "nl": {
    "title": "Instellingen",
    "appearance": "Uiterlijk",
    "appearanceDescription": "Accentkleur van de app",
    "presets": {
      "sage": "Salie",
      "blue": "Blauw",
      "lavender": "Lavendel",
      "monochrome": "Monochroom"
    },
    "customColor": "Aangepaste kleur (HEX)",
    "colorPicker": "Kleurkiezer",
    "audio": "Kaarten en audio",
    "audioDescription": "Pas de instellingen voor tekst-naar-spraak aan.",
    "autoRead": "Automatisch voorlezen",
    "autoReadDescription": "Lees kaarten automatisch hardop voor wanneer je tijdens het studeren van kaart wisselt.",
    "speechRate": "Spreeksnelheid",
    "slow": "Langzaam 0.5×",
    "standard": "Normaal 1.0×",
    "fast": "Snel 1.5×",
    "previewVoice": "Stem beluisteren",
    "voiceUnsupported": "Deze browser ondersteunt geen tekst-naar-spraak.",
    "language": "Taal",
    "languageDescription": "Je kunt de weergavetaal van de app en je studietaal apart instellen.",
    "appLanguage": "Weergavetaal van de app",
    "studyLanguage": "Studietaal (ook gebruikt voor spraak)",
    "studyLanguages": {
      "german": "Duits",
      "spanish": "Spaans",
      "chineseSimplified": "Chinees (vereenvoudigd)",
      "chineseTraditional": "Chinees (traditioneel)",
      "korean": "Koreaans",
      "italian": "Italiaans",
      "english": "Engels"
    },
    "languageNote": "※ De weergavetaal wordt na het opslaan toegepast op ondersteunde pagina's. De studietaal wordt ook gebruikt voor het voorlezen van kaarten.",
    "dataManagement": "Gegevensbeheer",
    "dataDescription": "Sla je studiegegevens en app-instellingen op als JSON-bestand. Je kunt het gebruiken om je gegevens naar een ander apparaat over te zetten of als back-up te bewaren.",
    "export": "JSON-back-up opslaan",
    "restore": "Herstellen uit JSON-bestand",
    "restoreNote": "※ Herstellen verwijdert niet alle bestaande gegevens. Gegevens met overeenkomende ID's worden bijgewerkt, terwijl gegevens die niet in de back-up zitten blijven staan.",
    "loginChecking": "Inlogstatus controleren...",
    "loginRequired": "Je moet ingelogd zijn om gegevens te back-uppen of te herstellen.",
    "exportLoginRequired": "Je moet ingelogd zijn om een back-up te maken.",
    "restoreLoginRequired": "Je moet ingelogd zijn om gegevens te herstellen.",
    "processing": "Gegevens verwerken. Even geduld...",
    "exportSuccess": "Het back-upbestand is gedownload.",
    "exportError": "Back-up mislukt. Probeer het opnieuw.",
    "restoreSuccess": "Herstellen voltooid. Herlaad de pagina om de herstelde gegevens te tonen.",
    "restoreError": "Herstellen mislukt.",
    "confirmRestore": "Wil je de gegevens uit dit back-upbestand herstellen?\n\nGegevens met overeenkomende ID's worden bijgewerkt.\nBestaande gegevens die niet in de back-up zitten, worden niet verwijderd.\n\nWe raden aan je huidige gegevens te back-uppen voordat je herstelt.",
    "saveError": "Instellingen konden niet worden opgeslagen. Controleer de opslaginstellingen van je browser.",
    "saved": "Instellingen opgeslagen",
    "save": "Instellingen opslaan",
    "restoreResult": "Resultaten van herstellen",
    "decks": "Stapels",
    "folders": "Mappen",
    "words": "Woorden",
    "materials": "Materialen",
    "tasks": "Taken",
    "calendar": "Kalender",
    "restored": "Hersteld",
    "noData": "Geen gegevens beschikbaar",
    "littleMoments": "Little Moments",
    "littleMomentsNotRestored": "Geen gegevens beschikbaar · niet hersteld",
    "browserData": "Gegevens in browseropslag",
    "warnings": "Waarschuwingen",
    "supportTitle": "Steun",
    "supportLead": "Geen advertenties, helemaal gratis. Als je de app leuk vindt, betekent steun ter waarde van één koffie heel veel.",
    "supportSmall": "Kleine steun",
    "supportBook": "Eén bloem",
    "supportWorld": "Een boeket",
    "supportFree": "Elk bedrag",
    "howTo": "Zo gebruik je de app",
    "howToBody": "Kies een stapel en tik op een studiemodus. Importeer je eigen woorden met CSV of JSON en maak op elk moment een back-up via Gegevens.",
    "contact": "Contact",
    "contactBody": "Bugrapporten en feedback zijn welkom op de Ko-fi-pagina.",
    "terms": "Gebruiksvoorwaarden",
    "termsBody": "Deze app wordt gratis aangeboden. Maak zelf een back-up van je studiegegevens. Publiceer of verspreid geen woordenlijsten uit leerboeken. Steun is vrijwillig en wordt niet terugbetaald.",
    "languageSearch": "Talen zoeken"
  },
  "pl": {
    "title": "Ustawienia",
    "appearance": "Wygląd",
    "appearanceDescription": "Kolor akcentu aplikacji",
    "presets": {
      "sage": "Szałwiowy",
      "blue": "Niebieski",
      "lavender": "Lawendowy",
      "monochrome": "Monochromatyczny"
    },
    "customColor": "Własny kolor (HEX)",
    "colorPicker": "Próbnik kolorów",
    "audio": "Fiszki i dźwięk",
    "audioDescription": "Dostosuj ustawienia zamiany tekstu na mowę.",
    "autoRead": "Automatyczne odczytywanie",
    "autoReadDescription": "Automatycznie odczytuj fiszki na głos podczas nauki przy zmianie karty.",
    "speechRate": "Szybkość mowy",
    "slow": "Wolno 0.5×",
    "standard": "Normalnie 1.0×",
    "fast": "Szybko 1.5×",
    "previewVoice": "Podgląd głosu",
    "voiceUnsupported": "Ta przeglądarka nie obsługuje zamiany tekstu na mowę.",
    "language": "Język",
    "languageDescription": "Możesz osobno ustawić język wyświetlania aplikacji i język nauki.",
    "appLanguage": "Język wyświetlania aplikacji",
    "studyLanguage": "Język nauki (także do odczytywania)",
    "studyLanguages": {
      "german": "Niemiecki",
      "spanish": "Hiszpański",
      "chineseSimplified": "Chiński (uproszczony)",
      "chineseTraditional": "Chiński (tradycyjny)",
      "korean": "Koreański",
      "italian": "Włoski",
      "english": "Angielski"
    },
    "languageNote": "※ Język wyświetlania jest stosowany na obsługiwanych stronach po zapisaniu. Język nauki służy także do odczytywania fiszek.",
    "dataManagement": "Zarządzanie danymi",
    "dataDescription": "Zapisz dane nauki i ustawienia aplikacji jako plik JSON. Możesz przenieść dane na inne urządzenie lub zachować kopię zapasową.",
    "export": "Zapisz kopię zapasową JSON",
    "restore": "Przywróć z pliku JSON",
    "restoreNote": "※ Przywracanie nie usuwa wszystkich istniejących danych. Dane o pasujących ID zostaną zaktualizowane, a dane spoza kopii zapasowej pozostaną.",
    "loginChecking": "Sprawdzanie stanu logowania...",
    "loginRequired": "Aby tworzyć kopie zapasowe lub przywracać dane, musisz się zalogować.",
    "exportLoginRequired": "Aby utworzyć kopię zapasową, musisz się zalogować.",
    "restoreLoginRequired": "Aby przywrócić dane, musisz się zalogować.",
    "processing": "Przetwarzanie danych. Proszę czekać...",
    "exportSuccess": "Pobrano plik kopii zapasowej.",
    "exportError": "Tworzenie kopii zapasowej nie powiodło się. Spróbuj ponownie.",
    "restoreSuccess": "Przywracanie zakończone. Odśwież stronę, aby wyświetlić przywrócone dane.",
    "restoreError": "Przywracanie nie powiodło się.",
    "confirmRestore": "Czy przywrócić dane z tego pliku kopii zapasowej?\n\nDane o pasujących ID zostaną zaktualizowane.\nIstniejące dane spoza kopii zapasowej nie zostaną usunięte.\n\nPrzed przywróceniem zalecamy utworzenie kopii zapasowej bieżących danych.",
    "saveError": "Nie udało się zapisać ustawień. Sprawdź ustawienia pamięci przeglądarki.",
    "saved": "Zapisano ustawienia",
    "save": "Zapisz ustawienia",
    "restoreResult": "Wyniki przywracania",
    "decks": "Zestawy",
    "folders": "Foldery",
    "words": "Słówka",
    "materials": "Materiały",
    "tasks": "Zadania",
    "calendar": "Kalendarz",
    "restored": "Przywrócono",
    "noData": "Brak danych",
    "littleMoments": "Małe chwile",
    "littleMomentsNotRestored": "Brak danych · nie przywrócono",
    "browserData": "Dane w pamięci przeglądarki",
    "warnings": "Ostrzeżenia",
    "supportTitle": "Wsparcie",
    "supportLead": "Bez reklam, całkowicie za darmo. Jeśli Ci się podoba, wsparcie w cenie jednej kawy wiele znaczy.",
    "supportSmall": "Małe wsparcie",
    "supportBook": "Jeden kwiat",
    "supportWorld": "Bukiet",
    "supportFree": "Dowolna kwota",
    "howTo": "Jak używać",
    "howToBody": "Wybierz zestaw i dotknij trybu nauki. Importuj własne słówka przez CSV lub JSON i twórz kopie zapasowe w sekcji Dane.",
    "contact": "Kontakt",
    "contactBody": "Zgłoszenia błędów i opinie są mile widziane na stronie Ko-fi.",
    "terms": "Warunki korzystania",
    "termsBody": "Ta aplikacja jest udostępniana bezpłatnie. Samodzielnie twórz kopie zapasowe danych nauki. Nie publikuj ani nie rozpowszechniaj list słówek z podręczników. Wsparcie jest dobrowolne i bezzwrotne.",
    "languageSearch": "Szukaj języków"
  },
  "cs": {
    "title": "Nastavení",
    "appearance": "Vzhled",
    "appearanceDescription": "Barva zvýraznění aplikace",
    "presets": {
      "sage": "Šalvějová",
      "blue": "Modrá",
      "lavender": "Levandulová",
      "monochrome": "Monochromatická"
    },
    "customColor": "Vlastní barva (HEX)",
    "colorPicker": "Výběr barvy",
    "audio": "Kartičky a zvuk",
    "audioDescription": "Upravte nastavení převodu textu na řeč.",
    "autoRead": "Automatické čtení",
    "autoReadDescription": "Při studiu automaticky předčítat kartičky při jejich přepínání.",
    "speechRate": "Rychlost řeči",
    "slow": "Pomalu 0.5×",
    "standard": "Normálně 1.0×",
    "fast": "Rychle 1.5×",
    "previewVoice": "Náhled hlasu",
    "voiceUnsupported": "Tento prohlížeč nepodporuje převod textu na řeč.",
    "language": "Jazyk",
    "languageDescription": "Jazyk zobrazení aplikace a studijní jazyk můžete nastavit samostatně.",
    "appLanguage": "Jazyk zobrazení aplikace",
    "studyLanguage": "Studijní jazyk (také pro předčítání)",
    "studyLanguages": {
      "german": "Němčina",
      "spanish": "Španělština",
      "chineseSimplified": "Čínština (zjednodušená)",
      "chineseTraditional": "Čínština (tradiční)",
      "korean": "Korejština",
      "italian": "Italština",
      "english": "Angličtina"
    },
    "languageNote": "※ Jazyk zobrazení se po uložení použije na podporovaných stránkách. Studijní jazyk se používá i pro předčítání kartiček.",
    "dataManagement": "Správa dat",
    "dataDescription": "Uložte studijní data a nastavení aplikace jako soubor JSON. Můžete je přenést do jiného zařízení nebo si ponechat zálohu.",
    "export": "Uložit zálohu JSON",
    "restore": "Obnovit ze souboru JSON",
    "restoreNote": "※ Obnovení nesmaže všechna stávající data. Data se shodnými ID se aktualizují a data mimo zálohu zůstanou.",
    "loginChecking": "Kontrola přihlášení...",
    "loginRequired": "Pro zálohování nebo obnovení dat musíte být přihlášeni.",
    "exportLoginRequired": "Pro vytvoření zálohy musíte být přihlášeni.",
    "restoreLoginRequired": "Pro obnovení dat musíte být přihlášeni.",
    "processing": "Zpracovávání dat. Počkejte prosím...",
    "exportSuccess": "Soubor zálohy byl stažen.",
    "exportError": "Zálohování se nezdařilo. Zkuste to prosím znovu.",
    "restoreSuccess": "Obnovení dokončeno. Pro zobrazení obnovených dat načtěte stránku znovu.",
    "restoreError": "Obnovení se nezdařilo.",
    "confirmRestore": "Chcete obnovit data z tohoto souboru zálohy?\n\nData se shodnými ID se aktualizují.\nStávající data mimo zálohu se nesmažou.\n\nPřed obnovením doporučujeme zálohovat aktuální data.",
    "saveError": "Nastavení se nepodařilo uložit. Zkontrolujte nastavení úložiště prohlížeče.",
    "saved": "Nastavení uloženo",
    "save": "Uložit nastavení",
    "restoreResult": "Výsledky obnovení",
    "decks": "Balíčky",
    "folders": "Složky",
    "words": "Slovíčka",
    "materials": "Materiály",
    "tasks": "Úkoly",
    "calendar": "Kalendář",
    "restored": "Obnoveno",
    "noData": "Žádná data",
    "littleMoments": "Malé chvíle",
    "littleMomentsNotRestored": "Žádná data · neobnoveno",
    "browserData": "Data v úložišti prohlížeče",
    "warnings": "Varování",
    "supportTitle": "Podpora",
    "supportLead": "Bez reklam, zcela zdarma. Pokud se vám aplikace líbí, podpora v ceně jedné kávy hodně znamená.",
    "supportSmall": "Malá podpora",
    "supportBook": "Jedna květina",
    "supportWorld": "Kytice",
    "supportFree": "Libovolná částka",
    "howTo": "Jak používat",
    "howToBody": "Vyberte balíček a klepněte na režim studia. Vlastní slovíčka importujte přes CSV nebo JSON a zálohujte kdykoli v sekci Data.",
    "contact": "Kontakt",
    "contactBody": "Hlášení chyb a zpětnou vazbu uvítáme na stránce Ko-fi.",
    "terms": "Podmínky používání",
    "termsBody": "Tato aplikace je poskytována zdarma. Studijní data si zálohujte sami. Nezveřejňujte ani nešířte seznamy slovíček z učebnic. Podpora je dobrovolná a nevratná.",
    "languageSearch": "Hledat jazyky"
  },
  "ro": {
    "appLanguage": "Limba de afișare a aplicației",
    "appearance": "Aspect",
    "appearanceDescription": "Culoarea de accent a aplicației",
    "audio": "Carduri și audio",
    "audioDescription": "Ajustează setările de citire vocală.",
    "autoRead": "Citire automată",
    "autoReadDescription": "Citește automat cardurile cu voce tare când treci la alt card în timpul studiului.",
    "browserData": "Date din stocarea browserului",
    "calendar": "Calendar",
    "colorPicker": "Selector de culoare",
    "confirmRestore": "Vrei să restaurezi datele din acest fișier de copie?\n\nDatele cu ID-uri identice vor fi actualizate.\nDatele existente neincluse în copie nu vor fi șterse.\n\nÎți recomandăm să faci o copie a datelor actuale înainte de restaurare.",
    "contact": "Contact",
    "contactBody": "Raportările de erori și feedbackul sunt binevenite pe pagina Ko-fi.",
    "customColor": "Culoare personalizată (HEX)",
    "dataDescription": "Salvează datele de studiu și setările aplicației ca fișier JSON. Îl poți folosi pentru a-ți transfera datele pe alt dispozitiv sau ca copie de siguranță.",
    "dataManagement": "Gestionarea datelor",
    "decks": "Pachete",
    "export": "Salvează copia JSON",
    "exportError": "Copia a eșuat. Încearcă din nou.",
    "exportLoginRequired": "Trebuie să fii conectat pentru a crea o copie.",
    "exportSuccess": "Fișierul de copie a fost descărcat.",
    "fast": "Rapid 1.5×",
    "folders": "Dosare",
    "howTo": "Cum se folosește",
    "howToBody": "Alege un pachet și atinge un mod de studiu. Importă-ți propriile cuvinte cu CSV sau JSON și fă oricând o copie din Date.",
    "language": "Limbă",
    "languageDescription": "Poți seta separat limba de afișare a aplicației și limba de studiu.",
    "languageNote": "※ Limba de afișare se aplică paginilor acceptate după salvare. Limba de studiu este folosită și pentru vocea cardurilor.",
    "languageSearch": "Caută limbi",
    "littleMoments": "Little Moments",
    "littleMomentsNotRestored": "Nicio dată disponibilă · nerestaurat",
    "loginChecking": "Se verifică starea conectării...",
    "loginRequired": "Trebuie să fii conectat pentru a face o copie sau a restaura date.",
    "materials": "Materiale",
    "noData": "Nicio dată disponibilă",
    "presets": {
      "blue": "Albastru",
      "lavender": "Lavandă",
      "monochrome": "Monocrom",
      "sage": "Salvie"
    },
    "previewVoice": "Previzualizează vocea",
    "processing": "Se procesează datele. Așteaptă...",
    "restore": "Restaurează din fișier JSON",
    "restoreError": "Restaurarea a eșuat.",
    "restoreLoginRequired": "Trebuie să fii conectat pentru a restaura date.",
    "restoreNote": "※ Restaurarea nu șterge toate datele existente. Datele cu ID-uri identice vor fi actualizate, iar cele neincluse în copie vor rămâne.",
    "restoreResult": "Rezultatele restaurării",
    "restoreSuccess": "Restaurare finalizată. Reîncarcă pagina pentru a vedea datele restaurate.",
    "restored": "Restaurate",
    "save": "Salvează setările",
    "saveError": "Setările nu au putut fi salvate. Verifică setările de stocare ale browserului.",
    "saved": "Setări salvate",
    "slow": "Lent 0.5×",
    "speechRate": "Viteza vorbirii",
    "standard": "Normal 1.0×",
    "studyLanguage": "Limba de studiu (folosită și pentru voce)",
    "studyLanguages": {
      "chineseSimplified": "Chineză (simplificată)",
      "chineseTraditional": "Chineză (tradițională)",
      "english": "Engleză",
      "german": "Germană",
      "italian": "Italiană",
      "korean": "Coreeană",
      "spanish": "Spaniolă"
    },
    "supportBook": "O floare",
    "supportFree": "Orice sumă",
    "supportLead": "Fără reclame, complet gratuit. Dacă îți place, o susținere cât prețul unei cafele înseamnă mult.",
    "supportSmall": "Susținere mică",
    "supportTitle": "Susținere",
    "supportWorld": "Un buchet",
    "tasks": "Sarcini",
    "terms": "Termeni de utilizare",
    "termsBody": "Această aplicație este oferită gratuit. Fă-ți singur o copie a datelor de studiu. Nu publica și nu redistribui liste de cuvinte din manuale. Susținerea este voluntară și nerambursabilă.",
    "title": "Setări",
    "voiceUnsupported": "Acest browser nu acceptă citirea vocală.",
    "warnings": "Avertismente",
    "words": "Cuvinte"
  },
  "hu": {
    "appLanguage": "Alkalmazás megjelenítési nyelve",
    "appearance": "Megjelenés",
    "appearanceDescription": "Az alkalmazás kiemelő színe",
    "audio": "Kártyák és hang",
    "audioDescription": "Állítsd be a felolvasási beállításokat.",
    "autoRead": "Automatikus felolvasás",
    "autoReadDescription": "Tanulás közben kártyaváltáskor automatikusan felolvassa a kártyákat.",
    "browserData": "Böngészőtárhely adatai",
    "calendar": "Naptár",
    "colorPicker": "Színválasztó",
    "confirmRestore": "Visszaállítod az adatokat ebből a mentésfájlból?\n\nAz egyező azonosítójú adatok frissülnek.\nA mentésben nem szereplő meglévő adatok nem törlődnek.\n\nJavasoljuk, hogy visszaállítás előtt mentsd el jelenlegi adataidat.",
    "contact": "Kapcsolat",
    "contactBody": "Hibajelentéseket és visszajelzéseket szívesen fogadunk a Ko-fi oldalon.",
    "customColor": "Egyéni szín (HEX)",
    "dataDescription": "Mentsd el tanulási adataidat és alkalmazásbeállításaidat JSON-fájlként. Használhatod adatok átvitelére másik eszközre vagy biztonsági mentésként.",
    "dataManagement": "Adatkezelés",
    "decks": "Csomagok",
    "export": "JSON-mentés elmentése",
    "exportError": "A mentés sikertelen. Próbáld újra.",
    "exportLoginRequired": "Mentés létrehozásához be kell jelentkezned.",
    "exportSuccess": "A mentésfájl letöltődött.",
    "fast": "Gyors 1.5×",
    "folders": "Mappák",
    "howTo": "Használat",
    "howToBody": "Válassz egy csomagot, és koppints egy tanulási módra. Importáld saját szavaidat CSV-vel vagy JSON-nal, és bármikor készíts mentést az Adatoknál.",
    "language": "Nyelv",
    "languageDescription": "Az alkalmazás megjelenítési nyelvét és a tanulási nyelvet külön beállíthatod.",
    "languageNote": "※ A megjelenítési nyelv mentés után a támogatott oldalakon érvényesül. A tanulási nyelv a kártyák felolvasásához is használatos.",
    "languageSearch": "Nyelvek keresése",
    "littleMoments": "Little Moments",
    "littleMomentsNotRestored": "Nincs elérhető adat · nincs visszaállítva",
    "loginChecking": "Bejelentkezési állapot ellenőrzése...",
    "loginRequired": "Adatok mentéséhez vagy visszaállításához be kell jelentkezned.",
    "materials": "Tananyagok",
    "noData": "Nincs elérhető adat",
    "presets": {
      "blue": "Kék",
      "lavender": "Levendula",
      "monochrome": "Monokróm",
      "sage": "Zsálya"
    },
    "previewVoice": "Hang előnézete",
    "processing": "Adatok feldolgozása. Kérlek, várj...",
    "restore": "Visszaállítás JSON-fájlból",
    "restoreError": "A visszaállítás sikertelen.",
    "restoreLoginRequired": "Adatok visszaállításához be kell jelentkezned.",
    "restoreNote": "※ A visszaállítás nem törli az összes meglévő adatot. Az egyező azonosítójú adatok frissülnek, a mentésben nem szereplő adatok megmaradnak.",
    "restoreResult": "Visszaállítás eredménye",
    "restoreSuccess": "Visszaállítás kész. Töltsd újra az oldalt a visszaállított adatok megjelenítéséhez.",
    "restored": "Visszaállítva",
    "save": "Beállítások mentése",
    "saveError": "A beállításokat nem sikerült elmenteni. Ellenőrizd a böngésző tárhelybeállításait.",
    "saved": "Beállítások elmentve",
    "slow": "Lassú 0.5×",
    "speechRate": "Beszédsebesség",
    "standard": "Normál 1.0×",
    "studyLanguage": "Tanulási nyelv (felolvasáshoz is)",
    "studyLanguages": {
      "chineseSimplified": "Kínai (egyszerűsített)",
      "chineseTraditional": "Kínai (hagyományos)",
      "english": "Angol",
      "german": "Német",
      "italian": "Olasz",
      "korean": "Koreai",
      "spanish": "Spanyol"
    },
    "supportBook": "Egy virág",
    "supportFree": "Bármilyen összeg",
    "supportLead": "Nincs reklám, teljesen ingyenes. Ha tetszik, egy kávé árával való támogatás sokat jelent.",
    "supportSmall": "Kis támogatás",
    "supportTitle": "Támogatás",
    "supportWorld": "Egy csokor",
    "tasks": "Feladatok",
    "terms": "Felhasználási feltételek",
    "termsBody": "Ez az alkalmazás ingyenesen érhető el. Kérjük, tanulási adataidról magad készíts mentést. Ne tedd közzé és ne terjeszd a tankönyvi szólistákat. A támogatás önkéntes és nem visszatéríthető.",
    "title": "Beállítások",
    "voiceUnsupported": "Ez a böngésző nem támogatja a felolvasást.",
    "warnings": "Figyelmeztetések",
    "words": "Szavak"
  },
  "hr": {
    "title": "Postavke",
    "appearance": "Izgled",
    "appearanceDescription": "Boja naglaska aplikacije",
    "presets": {
      "sage": "Kadulja",
      "blue": "Plava",
      "lavender": "Lavanda",
      "monochrome": "Monokromatska"
    },
    "customColor": "Prilagođena boja (HEX)",
    "colorPicker": "Odabir boje",
    "audio": "Kartice i zvuk",
    "audioDescription": "Prilagodi postavke pretvaranja teksta u govor.",
    "autoRead": "Automatsko čitanje",
    "autoReadDescription": "Automatski čitaj kartice naglas pri prelasku na sljedeću tijekom učenja.",
    "speechRate": "Brzina govora",
    "slow": "Sporo 0.5×",
    "standard": "Normalno 1.0×",
    "fast": "Brzo 1.5×",
    "previewVoice": "Pregled glasa",
    "voiceUnsupported": "Ovaj preglednik ne podržava pretvaranje teksta u govor.",
    "language": "Jezik",
    "languageDescription": "Jezik prikaza aplikacije i jezik učenja možeš postaviti zasebno.",
    "appLanguage": "Jezik prikaza aplikacije",
    "studyLanguage": "Jezik učenja (i za čitanje naglas)",
    "studyLanguages": {
      "german": "Njemački",
      "spanish": "Španjolski",
      "chineseSimplified": "Kineski (pojednostavljeni)",
      "chineseTraditional": "Kineski (tradicionalni)",
      "korean": "Korejski",
      "italian": "Talijanski",
      "english": "Engleski"
    },
    "languageNote": "※ Jezik prikaza primjenjuje se na podržane stranice nakon spremanja. Jezik učenja koristi se i za čitanje kartica naglas.",
    "dataManagement": "Upravljanje podacima",
    "dataDescription": "Spremi podatke o učenju i postavke aplikacije kao JSON datoteku. Možeš ih prenijeti na drugi uređaj ili zadržati sigurnosnu kopiju.",
    "export": "Spremi JSON sigurnosnu kopiju",
    "restore": "Vrati iz JSON datoteke",
    "restoreNote": "※ Vraćanje ne briše sve postojeće podatke. Podaci s istim ID-ovima bit će ažurirani, a podaci izvan sigurnosne kopije ostat će.",
    "loginChecking": "Provjera prijave...",
    "loginRequired": "Prijavi se za izradu sigurnosne kopije ili vraćanje podataka.",
    "exportLoginRequired": "Prijavi se za izradu sigurnosne kopije.",
    "restoreLoginRequired": "Prijavi se za vraćanje podataka.",
    "processing": "Obrada podataka. Pričekaj…",
    "exportSuccess": "Datoteka sigurnosne kopije preuzeta je.",
    "exportError": "Izrada sigurnosne kopije nije uspjela. Pokušaj ponovno.",
    "restoreSuccess": "Vraćanje je završeno. Ponovno učitaj stranicu za prikaz vraćenih podataka.",
    "restoreError": "Vraćanje nije uspjelo.",
    "confirmRestore": "Želiš li vratiti podatke iz ove datoteke sigurnosne kopije?\n\nPodaci s istim ID-ovima bit će ažurirani.\nPostojeći podaci izvan sigurnosne kopije neće biti izbrisani.\n\nPrije vraćanja preporučujemo izradu sigurnosne kopije trenutnih podataka.",
    "saveError": "Postavke nije moguće spremiti. Provjeri postavke pohrane preglednika.",
    "saved": "Postavke spremljene",
    "save": "Spremi postavke",
    "restoreResult": "Rezultati vraćanja",
    "decks": "Setovi",
    "folders": "Mape",
    "words": "Riječi",
    "materials": "Materijali",
    "tasks": "Zadaci",
    "calendar": "Kalendar",
    "restored": "Vraćeno",
    "noData": "Nema podataka",
    "littleMoments": "Mali trenuci",
    "littleMomentsNotRestored": "Nema podataka · nije vraćeno",
    "browserData": "Podaci u pohrani preglednika",
    "warnings": "Upozorenja",
    "supportTitle": "Podrška",
    "supportLead": "Bez oglasa, potpuno besplatno. Ako ti se sviđa, podrška u cijeni jedne kave puno znači.",
    "supportSmall": "Mala podrška",
    "supportBook": "Jedan cvijet",
    "supportWorld": "Buket",
    "supportFree": "Bilo koji iznos",
    "howTo": "Kako koristiti",
    "howToBody": "Odaberi set i dodirni način učenja. Uvezi vlastite riječi putem CSV-a ili JSON-a i napravi sigurnosnu kopiju bilo kada u odjeljku Podaci.",
    "contact": "Kontakt",
    "contactBody": "Prijave pogrešaka i povratne informacije dobrodošle su na Ko-fi stranici.",
    "terms": "Uvjeti korištenja",
    "termsBody": "Ova se aplikacija pruža besplatno. Samostalno napravi sigurnosnu kopiju podataka o učenju. Nemoj objavljivati ni redistribuirati popise riječi iz udžbenika. Podrška je dobrovoljna i nepovratna.",
    "languageSearch": "Pretraži jezike"
  },
  "sr": {
    "title": "Podešavanja",
    "appearance": "Izgled",
    "appearanceDescription": "Boja akcenta aplikacije",
    "presets": {
      "sage": "Žalfija",
      "blue": "Plava",
      "lavender": "Lavanda",
      "monochrome": "Monohromatska"
    },
    "customColor": "Prilagođena boja (HEX)",
    "colorPicker": "Izbor boje",
    "audio": "Kartice i zvuk",
    "audioDescription": "Prilagodi podešavanja pretvaranja teksta u govor.",
    "autoRead": "Automatsko čitanje",
    "autoReadDescription": "Automatski čitaj kartice naglas pri prelasku na sledeću tokom učenja.",
    "speechRate": "Brzina govora",
    "slow": "Sporo 0.5×",
    "standard": "Normalno 1.0×",
    "fast": "Brzo 1.5×",
    "previewVoice": "Pregled glasa",
    "voiceUnsupported": "Ovaj pregledač ne podržava pretvaranje teksta u govor.",
    "language": "Jezik",
    "languageDescription": "Jezik prikaza aplikacije i jezik učenja možeš da podesiš zasebno.",
    "appLanguage": "Jezik prikaza aplikacije",
    "studyLanguage": "Jezik učenja (i za čitanje naglas)",
    "studyLanguages": {
      "german": "Nemački",
      "spanish": "Španski",
      "chineseSimplified": "Kineski (pojednostavljeni)",
      "chineseTraditional": "Kineski (tradicionalni)",
      "korean": "Korejski",
      "italian": "Italijanski",
      "english": "Engleski"
    },
    "languageNote": "※ Jezik prikaza primenjuje se na podržane stranice nakon čuvanja. Jezik učenja koristi se i za čitanje kartica naglas.",
    "dataManagement": "Upravljanje podacima",
    "dataDescription": "Sačuvaj podatke o učenju i podešavanja aplikacije kao JSON fajl. Možeš ih preneti na drugi uređaj ili zadržati rezervnu kopiju.",
    "export": "Sačuvaj JSON rezervnu kopiju",
    "restore": "Vrati iz JSON fajla",
    "restoreNote": "※ Vraćanje ne briše sve postojeće podatke. Podaci sa istim ID-ovima biće ažurirani, a podaci van rezervne kopije ostaće.",
    "loginChecking": "Provera prijave...",
    "loginRequired": "Prijavi se za pravljenje rezervne kopije ili vraćanje podataka.",
    "exportLoginRequired": "Prijavi se za pravljenje rezervne kopije.",
    "restoreLoginRequired": "Prijavi se za vraćanje podataka.",
    "processing": "Obrada podataka. Sačekaj…",
    "exportSuccess": "Fajl rezervne kopije je preuzet.",
    "exportError": "Pravljenje rezervne kopije nije uspelo. Pokušaj ponovo.",
    "restoreSuccess": "Vraćanje je završeno. Ponovo učitaj stranicu za prikaz vraćenih podataka.",
    "restoreError": "Vraćanje nije uspelo.",
    "confirmRestore": "Da li želiš da vratiš podatke iz ovog fajla rezervne kopije?\n\nPodaci sa istim ID-ovima biće ažurirani.\nPostojeći podaci van rezervne kopije neće biti obrisani.\n\nPre vraćanja preporučujemo pravljenje rezervne kopije trenutnih podataka.",
    "saveError": "Podešavanja nije moguće sačuvati. Proveri podešavanja skladišta pregledača.",
    "saved": "Podešavanja sačuvana",
    "save": "Sačuvaj podešavanja",
    "restoreResult": "Rezultati vraćanja",
    "decks": "Setovi",
    "folders": "Fascikle",
    "words": "Reči",
    "materials": "Materijali",
    "tasks": "Zadaci",
    "calendar": "Kalendar",
    "restored": "Vraćeno",
    "noData": "Nema podataka",
    "littleMoments": "Mali trenuci",
    "littleMomentsNotRestored": "Nema podataka · nije vraćeno",
    "browserData": "Podaci u skladištu pregledača",
    "warnings": "Upozorenja",
    "supportTitle": "Podrška",
    "supportLead": "Bez reklama, potpuno besplatno. Ako ti se sviđa, podrška u ceni jedne kafe mnogo znači.",
    "supportSmall": "Mala podrška",
    "supportBook": "Jedan cvet",
    "supportWorld": "Buket",
    "supportFree": "Bilo koji iznos",
    "howTo": "Kako se koristi",
    "howToBody": "Izaberi set i dodirni režim učenja. Uvezi sopstvene reči putem CSV-a ili JSON-a i napravi rezervnu kopiju bilo kada u odeljku Podaci.",
    "contact": "Kontakt",
    "contactBody": "Prijave grešaka i povratne informacije dobrodošle su na Ko-fi stranici.",
    "terms": "Uslovi korišćenja",
    "termsBody": "Ova aplikacija se pruža besplatno. Samostalno napravi rezervnu kopiju podataka o učenju. Nemoj objavljivati ni redistribuirati liste reči iz udžbenika. Podrška je dobrovoljna i nepovratna.",
    "languageSearch": "Pretraži jezike"
  },
  "bg": {
    "appLanguage": "Език на приложението",
    "appearance": "Външен вид",
    "appearanceDescription": "Акцентен цвят на приложението",
    "audio": "Карти и аудио",
    "audioDescription": "Настрой четенето на глас.",
    "autoRead": "Автоматично четене",
    "autoReadDescription": "Автоматично чете картите на глас при смяна на карта по време на учене.",
    "browserData": "Данни в хранилището на браузъра",
    "calendar": "Календар",
    "colorPicker": "Избор на цвят",
    "confirmRestore": "Искаш ли да възстановиш данните от този файл с резервно копие?\n\nДанните със съвпадащи ID ще се актуализират.\nСъществуващите данни извън резервното копие няма да се изтрият.\n\nПрепоръчваме да направиш резервно копие на текущите си данни преди възстановяване.",
    "contact": "Контакт",
    "contactBody": "Доклади за грешки и отзиви са добре дошли на страницата в Ko-fi.",
    "customColor": "Потребителски цвят (HEX)",
    "dataDescription": "Запази данните за учене и настройките на приложението като JSON файл. Можеш да го използваш за прехвърляне на друго устройство или като резервно копие.",
    "dataManagement": "Управление на данните",
    "decks": "Комплекти",
    "export": "Запази JSON резервно копие",
    "exportError": "Резервното копие не успя. Опитай отново.",
    "exportLoginRequired": "Трябва да си влязъл, за да създадеш резервно копие.",
    "exportSuccess": "Файлът с резервно копие беше изтеглен.",
    "fast": "Бързо 1.5×",
    "folders": "Папки",
    "howTo": "Как се използва",
    "howToBody": "Избери комплект и докосни режим на учене. Импортирай собствени думи с CSV или JSON и прави резервно копие по всяко време от Данни.",
    "language": "Език",
    "languageDescription": "Можеш да зададеш отделно езика на приложението и езика за учене.",
    "languageNote": "※ Езикът на показване се прилага към поддържаните страници след запазване. Езикът за учене се използва и за гласа на картите.",
    "languageSearch": "Търси езици",
    "littleMoments": "Little Moments",
    "littleMomentsNotRestored": "Няма налични данни · не е възстановено",
    "loginChecking": "Проверка на състоянието на входа...",
    "loginRequired": "Трябва да си влязъл, за да правиш резервно копие или да възстановяваш данни.",
    "materials": "Материали",
    "noData": "Няма налични данни",
    "presets": {
      "blue": "Син",
      "lavender": "Лавандула",
      "monochrome": "Монохром",
      "sage": "Салвия"
    },
    "previewVoice": "Преглед на гласа",
    "processing": "Обработка на данните. Изчакай...",
    "restore": "Възстанови от JSON файл",
    "restoreError": "Възстановяването не успя.",
    "restoreLoginRequired": "Трябва да си влязъл, за да възстановиш данни.",
    "restoreNote": "※ Възстановяването не изтрива всички съществуващи данни. Данните със съвпадащи ID ще се актуализират, а данните извън резервното копие ще останат.",
    "restoreResult": "Резултати от възстановяването",
    "restoreSuccess": "Възстановяването приключи. Презареди страницата, за да видиш възстановените данни.",
    "restored": "Възстановени",
    "save": "Запази настройките",
    "saveError": "Настройките не можаха да се запазят. Провери настройките за съхранение на браузъра.",
    "saved": "Настройките са запазени",
    "slow": "Бавно 0.5×",
    "speechRate": "Скорост на речта",
    "standard": "Нормално 1.0×",
    "studyLanguage": "Език за учене (и за гласа)",
    "studyLanguages": {
      "chineseSimplified": "Китайски (опростен)",
      "chineseTraditional": "Китайски (традиционен)",
      "english": "Английски",
      "german": "Немски",
      "italian": "Италиански",
      "korean": "Корейски",
      "spanish": "Испански"
    },
    "supportBook": "Едно цвете",
    "supportFree": "Произволна сума",
    "supportLead": "Без реклами, напълно безплатно. Ако ти харесва, подкрепа на цената на едно кафе значи много.",
    "supportSmall": "Малка подкрепа",
    "supportTitle": "Подкрепа",
    "supportWorld": "Букет",
    "tasks": "Задачи",
    "terms": "Условия за ползване",
    "termsBody": "Това приложение се предоставя безплатно. Моля, сам прави резервно копие на данните си за учене. Не публикувай и не разпространявай списъци с думи от учебници. Подкрепата е доброволна и не се възстановява.",
    "title": "Настройки",
    "voiceUnsupported": "Този браузър не поддържа четене на глас.",
    "warnings": "Предупреждения",
    "words": "Думи"
  },
  "sk": {
    "title": "Nastavenia",
    "appearance": "Vzhľad",
    "appearanceDescription": "Farba zvýraznenia aplikácie",
    "presets": {
      "sage": "Šalviová",
      "blue": "Modrá",
      "lavender": "Levanduľová",
      "monochrome": "Monochromatická"
    },
    "customColor": "Vlastná farba (HEX)",
    "colorPicker": "Výber farby",
    "audio": "Kartičky a zvuk",
    "audioDescription": "Upravte nastavenia prevodu textu na reč.",
    "autoRead": "Automatické čítanie",
    "autoReadDescription": "Pri štúdiu automaticky predčítavať kartičky pri ich prepínaní.",
    "speechRate": "Rýchlosť reči",
    "slow": "Pomaly 0.5×",
    "standard": "Normálne 1.0×",
    "fast": "Rýchlo 1.5×",
    "previewVoice": "Náhľad hlasu",
    "voiceUnsupported": "Tento prehliadač nepodporuje prevod textu na reč.",
    "language": "Jazyk",
    "languageDescription": "Jazyk zobrazenia aplikácie a študijný jazyk môžete nastaviť samostatne.",
    "appLanguage": "Jazyk zobrazenia aplikácie",
    "studyLanguage": "Študijný jazyk (aj na predčítavanie)",
    "studyLanguages": {
      "german": "Nemčina",
      "spanish": "Španielčina",
      "chineseSimplified": "Čínština (zjednodušená)",
      "chineseTraditional": "Čínština (tradičná)",
      "korean": "Kórejčina",
      "italian": "Taliančina",
      "english": "Angličtina"
    },
    "languageNote": "※ Jazyk zobrazenia sa po uložení použije na podporovaných stránkach. Študijný jazyk sa používa aj na predčítavanie kartičiek.",
    "dataManagement": "Správa dát",
    "dataDescription": "Uložte študijné dáta a nastavenia aplikácie ako súbor JSON. Môžete ich preniesť do iného zariadenia alebo si ponechať zálohu.",
    "export": "Uložiť zálohu JSON",
    "restore": "Obnoviť zo súboru JSON",
    "restoreNote": "※ Obnovenie nevymaže všetky existujúce dáta. Dáta so zhodnými ID sa aktualizujú a dáta mimo zálohy zostanú.",
    "loginChecking": "Kontrola prihlásenia...",
    "loginRequired": "Na zálohovanie alebo obnovenie dát musíte byť prihlásení.",
    "exportLoginRequired": "Na vytvorenie zálohy musíte byť prihlásení.",
    "restoreLoginRequired": "Na obnovenie dát musíte byť prihlásení.",
    "processing": "Spracúvajú sa dáta. Počkajte prosím...",
    "exportSuccess": "Súbor zálohy bol stiahnutý.",
    "exportError": "Zálohovanie sa nepodarilo. Skúste to prosím znova.",
    "restoreSuccess": "Obnovenie dokončené. Na zobrazenie obnovených dát načítajte stránku znova.",
    "restoreError": "Obnovenie sa nepodarilo.",
    "confirmRestore": "Chcete obnoviť dáta z tohto súboru zálohy?\n\nDáta so zhodnými ID sa aktualizujú.\nExistujúce dáta mimo zálohy sa nevymažú.\n\nPred obnovením odporúčame zálohovať aktuálne dáta.",
    "saveError": "Nastavenia sa nepodarilo uložiť. Skontrolujte nastavenia úložiska prehliadača.",
    "saved": "Nastavenia uložené",
    "save": "Uložiť nastavenia",
    "restoreResult": "Výsledky obnovenia",
    "decks": "Balíčky",
    "folders": "Priečinky",
    "words": "Slovíčka",
    "materials": "Materiály",
    "tasks": "Úlohy",
    "calendar": "Kalendár",
    "restored": "Obnovené",
    "noData": "Žiadne dáta",
    "littleMoments": "Malé chvíle",
    "littleMomentsNotRestored": "Žiadne dáta · neobnovené",
    "browserData": "Dáta v úložisku prehliadača",
    "warnings": "Varovania",
    "supportTitle": "Podpora",
    "supportLead": "Bez reklám, úplne zadarmo. Ak sa vám aplikácia páči, podpora v cene jednej kávy veľa znamená.",
    "supportSmall": "Malá podpora",
    "supportBook": "Jeden kvet",
    "supportWorld": "Kytica",
    "supportFree": "Ľubovoľná suma",
    "howTo": "Ako používať",
    "howToBody": "Vyberte balíček a ťuknite na režim štúdia. Vlastné slovíčka importujte cez CSV alebo JSON a zálohujte kedykoľvek v sekcii Dáta.",
    "contact": "Kontakt",
    "contactBody": "Hlásenia chýb a spätnú väzbu uvítame na stránke Ko-fi.",
    "terms": "Podmienky používania",
    "termsBody": "Táto aplikácia je poskytovaná zadarmo. Študijné dáta si zálohujte sami. Nezverejňujte ani nešírte zoznamy slovíčok z učebníc. Podpora je dobrovoľná a nevratná.",
    "languageSearch": "Hľadať jazyky"
  },
  "lt": {
    "title": "Nustatymai",
    "appearance": "Išvaizda",
    "appearanceDescription": "Programėlės akcento spalva",
    "presets": {
      "sage": "Šalavijų",
      "blue": "Mėlyna",
      "lavender": "Levandų",
      "monochrome": "Monochrominė"
    },
    "customColor": "Pasirinktinė spalva (HEX)",
    "colorPicker": "Spalvų parinkiklis",
    "audio": "Kortelės ir garsas",
    "audioDescription": "Sureguliuokite teksto vertimo į kalbą nustatymus.",
    "autoRead": "Automatinis skaitymas",
    "autoReadDescription": "Mokantis automatiškai garsiai skaityti korteles jas keičiant.",
    "speechRate": "Kalbos greitis",
    "slow": "Lėtai 0.5×",
    "standard": "Normaliai 1.0×",
    "fast": "Greitai 1.5×",
    "previewVoice": "Balso peržiūra",
    "voiceUnsupported": "Ši naršyklė nepalaiko teksto vertimo į kalbą.",
    "language": "Kalba",
    "languageDescription": "Programėlės rodymo kalbą ir mokymosi kalbą galite nustatyti atskirai.",
    "appLanguage": "Programėlės rodymo kalba",
    "studyLanguage": "Mokymosi kalba (taip pat naudojama kalbai)",
    "studyLanguages": {
      "german": "Vokiečių",
      "spanish": "Ispanų",
      "chineseSimplified": "Kinų (supaprastinta)",
      "chineseTraditional": "Kinų (tradicinė)",
      "korean": "Korėjiečių",
      "italian": "Italų",
      "english": "Anglų"
    },
    "languageNote": "※ Rodymo kalba išsaugojus taikoma palaikomiems puslapiams. Mokymosi kalba taip pat naudojama kortelių skaitymui garsiai.",
    "dataManagement": "Duomenų valdymas",
    "dataDescription": "Išsaugokite mokymosi duomenis ir programėlės nustatymus kaip JSON failą. Galite juos perkelti į kitą įrenginį arba pasilikti atsarginę kopiją.",
    "export": "Išsaugoti JSON atsarginę kopiją",
    "restore": "Atkurti iš JSON failo",
    "restoreNote": "※ Atkuriant ne visi esami duomenys ištrinami. Sutampančių ID duomenys bus atnaujinti, o atsarginėje kopijoje nesantys duomenys liks.",
    "loginChecking": "Tikrinama prisijungimo būsena...",
    "loginRequired": "Norėdami sukurti atsarginę kopiją ar atkurti duomenis, turite prisijungti.",
    "exportLoginRequired": "Norėdami sukurti atsarginę kopiją, turite prisijungti.",
    "restoreLoginRequired": "Norėdami atkurti duomenis, turite prisijungti.",
    "processing": "Apdorojami duomenys. Palaukite...",
    "exportSuccess": "Atsarginės kopijos failas atsisiųstas.",
    "exportError": "Nepavyko sukurti atsarginės kopijos. Bandykite dar kartą.",
    "restoreSuccess": "Atkūrimas baigtas. Iš naujo įkelkite puslapį, kad matytumėte atkurtus duomenis.",
    "restoreError": "Atkurti nepavyko.",
    "confirmRestore": "Ar norite atkurti duomenis iš šio atsarginės kopijos failo?\n\nSutampančių ID duomenys bus atnaujinti.\nEsami duomenys, kurių nėra atsarginėje kopijoje, nebus ištrinti.\n\nPrieš atkuriant rekomenduojame sukurti dabartinių duomenų atsarginę kopiją.",
    "saveError": "Nepavyko išsaugoti nustatymų. Patikrinkite naršyklės saugyklos nustatymus.",
    "saved": "Nustatymai išsaugoti",
    "save": "Išsaugoti nustatymus",
    "restoreResult": "Atkūrimo rezultatai",
    "decks": "Rinkiniai",
    "folders": "Aplankai",
    "words": "Žodžiai",
    "materials": "Medžiaga",
    "tasks": "Užduotys",
    "calendar": "Kalendorius",
    "restored": "Atkurta",
    "noData": "Duomenų nėra",
    "littleMoments": "Mažos akimirkos",
    "littleMomentsNotRestored": "Duomenų nėra · neatkurta",
    "browserData": "Naršyklės saugyklos duomenys",
    "warnings": "Įspėjimai",
    "supportTitle": "Parama",
    "supportLead": "Jokios reklamos, visiškai nemokama. Jei patinka, parama už vieno kavos puodelio kainą labai daug reiškia.",
    "supportSmall": "Maža parama",
    "supportBook": "Viena gėlė",
    "supportWorld": "Puokštė",
    "supportFree": "Bet kokia suma",
    "howTo": "Kaip naudotis",
    "howToBody": "Pasirinkite rinkinį ir bakstelėkite mokymosi režimą. Importuokite savo žodžius CSV ar JSON formatu ir bet kada sukurkite atsarginę kopiją skiltyje „Duomenys“.",
    "contact": "Kontaktai",
    "contactBody": "Klaidų pranešimai ir atsiliepimai laukiami Ko-fi puslapyje.",
    "terms": "Naudojimo sąlygos",
    "termsBody": "Ši programėlė teikiama nemokamai. Mokymosi duomenų atsarginę kopiją pasidarykite patys. Neskelbkite ir neplatinkite vadovėlių žodžių sąrašų. Parama savanoriška ir negrąžinama.",
    "languageSearch": "Ieškoti kalbų"
  },
  "lv": {
    "title": "Iestatījumi",
    "appearance": "Izskats",
    "appearanceDescription": "Lietotnes akcenta krāsa",
    "presets": {
      "sage": "Salvijas",
      "blue": "Zila",
      "lavender": "Lavandas",
      "monochrome": "Monohroma"
    },
    "customColor": "Pielāgota krāsa (HEX)",
    "colorPicker": "Krāsu izvēle",
    "audio": "Kartītes un audio",
    "audioDescription": "Pielāgojiet teksta pārvēršanas runā iestatījumus.",
    "autoRead": "Automātiska lasīšana",
    "autoReadDescription": "Mācību laikā automātiski nolasīt kartītes, tās pārslēdzot.",
    "speechRate": "Runas ātrums",
    "slow": "Lēni 0.5×",
    "standard": "Normāli 1.0×",
    "fast": "Ātri 1.5×",
    "previewVoice": "Balss priekšskatījums",
    "voiceUnsupported": "Šī pārlūkprogramma neatbalsta teksta pārvēršanu runā.",
    "language": "Valoda",
    "languageDescription": "Lietotnes attēlošanas valodu un mācību valodu varat iestatīt atsevišķi.",
    "appLanguage": "Lietotnes attēlošanas valoda",
    "studyLanguage": "Mācību valoda (tiek izmantota arī runai)",
    "studyLanguages": {
      "german": "Vācu",
      "spanish": "Spāņu",
      "chineseSimplified": "Ķīniešu (vienkāršotā)",
      "chineseTraditional": "Ķīniešu (tradicionālā)",
      "korean": "Korejiešu",
      "italian": "Itāļu",
      "english": "Angļu"
    },
    "languageNote": "※ Attēlošanas valoda pēc saglabāšanas tiek piemērota atbalstītajām lapām. Mācību valoda tiek izmantota arī kartīšu nolasīšanai.",
    "dataManagement": "Datu pārvaldība",
    "dataDescription": "Saglabājiet mācību datus un lietotnes iestatījumus kā JSON failu. Varat tos pārnest uz citu ierīci vai paturēt kā rezerves kopiju.",
    "export": "Saglabāt JSON rezerves kopiju",
    "restore": "Atjaunot no JSON faila",
    "restoreNote": "※ Atjaunošana neizdzēš visus esošos datus. Dati ar atbilstošiem ID tiks atjaunināti, bet dati, kas nav rezerves kopijā, paliks.",
    "loginChecking": "Pārbauda pieteikšanās statusu...",
    "loginRequired": "Lai izveidotu rezerves kopiju vai atjaunotu datus, jāpiesakās.",
    "exportLoginRequired": "Lai izveidotu rezerves kopiju, jāpiesakās.",
    "restoreLoginRequired": "Lai atjaunotu datus, jāpiesakās.",
    "processing": "Apstrādā datus. Lūdzu, uzgaidiet...",
    "exportSuccess": "Rezerves kopijas fails ir lejupielādēts.",
    "exportError": "Rezerves kopijas izveide neizdevās. Mēģiniet vēlreiz.",
    "restoreSuccess": "Atjaunošana pabeigta. Pārlādējiet lapu, lai redzētu atjaunotos datus.",
    "restoreError": "Atjaunošana neizdevās.",
    "confirmRestore": "Vai vēlaties atjaunot datus no šī rezerves kopijas faila?\n\nDati ar atbilstošiem ID tiks atjaunināti.\nEsošie dati, kas nav rezerves kopijā, netiks izdzēsti.\n\nPirms atjaunošanas iesakām izveidot pašreizējo datu rezerves kopiju.",
    "saveError": "Neizdevās saglabāt iestatījumus. Pārbaudiet pārlūkprogrammas krātuves iestatījumus.",
    "saved": "Iestatījumi saglabāti",
    "save": "Saglabāt iestatījumus",
    "restoreResult": "Atjaunošanas rezultāti",
    "decks": "Komplekti",
    "folders": "Mapes",
    "words": "Vārdi",
    "materials": "Materiāli",
    "tasks": "Uzdevumi",
    "calendar": "Kalendārs",
    "restored": "Atjaunots",
    "noData": "Nav datu",
    "littleMoments": "Mazie mirkļi",
    "littleMomentsNotRestored": "Nav datu · nav atjaunots",
    "browserData": "Pārlūkprogrammas krātuves dati",
    "warnings": "Brīdinājumi",
    "supportTitle": "Atbalsts",
    "supportLead": "Bez reklāmām, pilnīgi bez maksas. Ja patīk, atbalsts vienas kafijas cenā nozīmē ļoti daudz.",
    "supportSmall": "Neliels atbalsts",
    "supportBook": "Viens zieds",
    "supportWorld": "Pušķis",
    "supportFree": "Jebkura summa",
    "howTo": "Kā lietot",
    "howToBody": "Izvēlieties komplektu un pieskarieties mācību režīmam. Importējiet savus vārdus ar CSV vai JSON un jebkurā laikā izveidojiet rezerves kopiju sadaļā „Dati“.",
    "contact": "Saziņa",
    "contactBody": "Kļūdu ziņojumi un atsauksmes gaidītas Ko-fi lapā.",
    "terms": "Lietošanas noteikumi",
    "termsBody": "Šī lietotne tiek nodrošināta bez maksas. Lūdzu, paši izveidojiet mācību datu rezerves kopiju. Nepublicējiet un neizplatiet mācību grāmatu vārdu sarakstus. Atbalsts ir brīvprātīgs un netiek atmaksāts.",
    "languageSearch": "Meklēt valodas"
  },
  "et": {
    "title": "Seaded",
    "appearance": "Välimus",
    "appearanceDescription": "Rakenduse rõhuvärv",
    "presets": {
      "sage": "Salvei",
      "blue": "Sinine",
      "lavender": "Lavendel",
      "monochrome": "Monokroomne"
    },
    "customColor": "Kohandatud värv (HEX)",
    "colorPicker": "Värvivalija",
    "audio": "Kaardid ja heli",
    "audioDescription": "Reguleeri teksti kõneks muutmise seadeid.",
    "autoRead": "Automaatne ettelugemine",
    "autoReadDescription": "Loe kaarte õppimise ajal nende vahetumisel automaatselt ette.",
    "speechRate": "Kõnekiirus",
    "slow": "Aeglane 0.5×",
    "standard": "Tavaline 1.0×",
    "fast": "Kiire 1.5×",
    "previewVoice": "Hääle eelkuulamine",
    "voiceUnsupported": "See brauser ei toeta teksti kõneks muutmist.",
    "language": "Keel",
    "languageDescription": "Rakenduse kuvakeele ja õppimiskeele saad määrata eraldi.",
    "appLanguage": "Rakenduse kuvakeel",
    "studyLanguage": "Õppimiskeel (kasutatakse ka kõneks)",
    "studyLanguages": {
      "german": "Saksa",
      "spanish": "Hispaania",
      "chineseSimplified": "Hiina (lihtsustatud)",
      "chineseTraditional": "Hiina (traditsiooniline)",
      "korean": "Korea",
      "italian": "Itaalia",
      "english": "Inglise"
    },
    "languageNote": "※ Kuvakeel rakendub pärast salvestamist toetatud lehtedele. Õppimiskeelt kasutatakse ka kaartide ettelugemiseks.",
    "dataManagement": "Andmehaldus",
    "dataDescription": "Salvesta oma õppeandmed ja rakenduse seaded JSON-failina. Saad need teise seadmesse üle viia või varukoopiana hoida.",
    "export": "Salvesta JSON-varukoopia",
    "restore": "Taasta JSON-failist",
    "restoreNote": "※ Taastamine ei kustuta kõiki olemasolevaid andmeid. Sobivate ID-dega andmed uuendatakse, varukoopias puuduvad andmed jäävad alles.",
    "loginChecking": "Sisselogimise oleku kontrollimine...",
    "loginRequired": "Andmete varundamiseks või taastamiseks pead olema sisse logitud.",
    "exportLoginRequired": "Varukoopia loomiseks pead olema sisse logitud.",
    "restoreLoginRequired": "Andmete taastamiseks pead olema sisse logitud.",
    "processing": "Andmete töötlemine. Palun oota...",
    "exportSuccess": "Varukoopiafail on alla laaditud.",
    "exportError": "Varundamine ebaõnnestus. Proovi uuesti.",
    "restoreSuccess": "Taastamine lõpetatud. Taastatud andmete nägemiseks laadi leht uuesti.",
    "restoreError": "Taastamine ebaõnnestus.",
    "confirmRestore": "Kas soovid andmed sellest varukoopiafailist taastada?\n\nSobivate ID-dega andmed uuendatakse.\nOlemasolevaid andmeid, mis varukoopias puuduvad, ei kustutata.\n\nEnne taastamist soovitame praegused andmed varundada.",
    "saveError": "Seadeid ei saanud salvestada. Kontrolli brauseri salvestusseadeid.",
    "saved": "Seaded salvestatud",
    "save": "Salvesta seaded",
    "restoreResult": "Taastamise tulemused",
    "decks": "Pakid",
    "folders": "Kaustad",
    "words": "Sõnad",
    "materials": "Materjalid",
    "tasks": "Ülesanded",
    "calendar": "Kalender",
    "restored": "Taastatud",
    "noData": "Andmeid pole",
    "littleMoments": "Väikesed hetked",
    "littleMomentsNotRestored": "Andmeid pole · taastamata",
    "browserData": "Brauseri salvestusandmed",
    "warnings": "Hoiatused",
    "supportTitle": "Toetus",
    "supportLead": "Reklaamideta, täiesti tasuta. Kui meeldib, tähendab ühe kohvi hinnaga toetus väga palju.",
    "supportSmall": "Väike toetus",
    "supportBook": "Üks lill",
    "supportWorld": "Lillekimp",
    "supportFree": "Vaba summa",
    "howTo": "Kuidas kasutada",
    "howToBody": "Vali pakk ja puuduta õppimisrežiimi. Impordi oma sõnad CSV või JSON-iga ja varunda igal ajal jaotisest „Andmed“.",
    "contact": "Kontakt",
    "contactBody": "Veateated ja tagasiside on Ko-fi lehel oodatud.",
    "terms": "Kasutustingimused",
    "termsBody": "Rakendust pakutakse tasuta. Palun varunda oma õppeandmed ise. Ära avalda ega levita õpikute sõnaloendeid. Toetus on vabatahtlik ja tagastamatu.",
    "languageSearch": "Otsi keeli"
  },
  "is": {
    "title": "Stillingar",
    "appearance": "Útlit",
    "appearanceDescription": "Áherslulitur appsins",
    "presets": {
      "sage": "Salvía",
      "blue": "Blár",
      "lavender": "Lavendulíublár",
      "monochrome": "Einlitur"
    },
    "customColor": "Sérsniðinn litur (HEX)",
    "colorPicker": "Litaval",
    "audio": "Spjöld og hljóð",
    "audioDescription": "Stilltu texta-í-tal.",
    "autoRead": "Sjálfvirkur upplestur",
    "autoReadDescription": "Lesa spjöld upphátt sjálfkrafa þegar skipt er um spjald við nám.",
    "speechRate": "Talhraði",
    "slow": "Hægt 0.5×",
    "standard": "Venjulegt 1.0×",
    "fast": "Hratt 1.5×",
    "previewVoice": "Forskoða rödd",
    "voiceUnsupported": "Þessi vafri styður ekki texta-í-tal.",
    "language": "Tungumál",
    "languageDescription": "Þú getur stillt birtingartungumál appsins og námstungumál sérstaklega.",
    "appLanguage": "Birtingartungumál appsins",
    "studyLanguage": "Námstungumál (einnig notað fyrir tal)",
    "studyLanguages": {
      "german": "Þýska",
      "spanish": "Spænska",
      "chineseSimplified": "Kínverska (einfölduð)",
      "chineseTraditional": "Kínverska (hefðbundin)",
      "korean": "Kóreska",
      "italian": "Ítalska",
      "english": "Enska"
    },
    "languageNote": "※ Birtingartungumálið tekur gildi á studdum síðum eftir vistun. Námstungumálið er einnig notað fyrir upplestur spjalda.",
    "dataManagement": "Gagnastjórnun",
    "dataDescription": "Vistaðu námsgögn og stillingar appsins sem JSON-skrá. Þú getur flutt gögnin yfir á annað tæki eða geymt öryggisafrit.",
    "export": "Vista JSON-öryggisafrit",
    "restore": "Endurheimta úr JSON-skrá",
    "restoreNote": "※ Endurheimt eyðir ekki öllum fyrirliggjandi gögnum. Gögn með samsvarandi auðkenni verða uppfærð og gögn sem ekki eru í öryggisafritinu haldast.",
    "loginChecking": "Athuga innskráningarstöðu...",
    "loginRequired": "Þú verður að vera skráð(ur) inn til að taka öryggisafrit eða endurheimta gögn.",
    "exportLoginRequired": "Þú verður að vera skráð(ur) inn til að búa til öryggisafrit.",
    "restoreLoginRequired": "Þú verður að vera skráð(ur) inn til að endurheimta gögn.",
    "processing": "Vinn úr gögnum. Bíddu...",
    "exportSuccess": "Öryggisafritsskráin hefur verið sótt.",
    "exportError": "Öryggisafrit mistókst. Reyndu aftur.",
    "restoreSuccess": "Endurheimt lokið. Endurhlaðið síðuna til að sýna endurheimtu gögnin.",
    "restoreError": "Endurheimt mistókst.",
    "confirmRestore": "Viltu endurheimta gögnin úr þessari öryggisafritsskrá?\n\nGögn með samsvarandi auðkenni verða uppfærð.\nFyrirliggjandi gögnum sem ekki eru í öryggisafritinu verður ekki eytt.\n\nVið mælum með að taka öryggisafrit af núverandi gögnum fyrir endurheimt.",
    "saveError": "Ekki tókst að vista stillingar. Athugaðu geymslustillingar vafrans.",
    "saved": "Stillingar vistaðar",
    "save": "Vista stillingar",
    "restoreResult": "Niðurstöður endurheimtar",
    "decks": "Stokkar",
    "folders": "Möppur",
    "words": "Orð",
    "materials": "Efni",
    "tasks": "Verkefni",
    "calendar": "Dagatal",
    "restored": "Endurheimt",
    "noData": "Engin gögn tiltæk",
    "littleMoments": "Litlar stundir",
    "littleMomentsNotRestored": "Engin gögn tiltæk · ekki endurheimt",
    "browserData": "Gögn í geymslu vafra",
    "warnings": "Viðvaranir",
    "supportTitle": "Stuðningur",
    "supportLead": "Engar auglýsingar, alveg ókeypis. Ef þér líkar við það skiptir stuðningur á verði eins kaffibolla miklu máli.",
    "supportSmall": "Lítill stuðningur",
    "supportBook": "Eitt blóm",
    "supportWorld": "Blómvöndur",
    "supportFree": "Hvaða upphæð sem er",
    "howTo": "Hvernig á að nota",
    "howToBody": "Veldu stokk og smelltu á námsham. Flyttu inn eigin orð með CSV eða JSON og taktu öryggisafrit hvenær sem er undir Gögn.",
    "contact": "Hafa samband",
    "contactBody": "Villuskýrslur og ábendingar eru vel þegnar á Ko-fi síðunni.",
    "terms": "Notkunarskilmálar",
    "termsBody": "Þetta app er veitt ókeypis. Taktu sjálf/ur öryggisafrit af námsgögnum þínum. Ekki birta eða dreifa orðalistum úr kennslubókum. Stuðningur er valfrjáls og óendurgreiðanlegur.",
    "languageSearch": "Leita að tungumálum"
  },
  "ca": {
    "appLanguage": "Idioma de visualització de l'aplicació",
    "appearance": "Aparença",
    "appearanceDescription": "Color d'accent de l'aplicació",
    "audio": "Targetes i àudio",
    "audioDescription": "Ajusta la lectura en veu alta.",
    "autoRead": "Lectura automàtica",
    "autoReadDescription": "Llegeix automàticament les targetes en veu alta quan canvies de targeta durant l'estudi.",
    "browserData": "Dades d'emmagatzematge del navegador",
    "calendar": "Calendari",
    "colorPicker": "Selector de color",
    "confirmRestore": "Vols restaurar les dades d'aquest fitxer de còpia?\n\nLes dades amb ID coincidents s'actualitzaran.\nLes dades existents que no siguin a la còpia no se suprimiran.\n\nEt recomanem fer una còpia de les dades actuals abans de restaurar.",
    "contact": "Contacte",
    "contactBody": "Els informes d'errors i els comentaris són benvinguts a la pàgina de Ko-fi.",
    "customColor": "Color personalitzat (HEX)",
    "dataDescription": "Desa les dades d'estudi i la configuració de l'aplicació com a fitxer JSON. Pots utilitzar-lo per transferir les dades a un altre dispositiu o com a còpia de seguretat.",
    "dataManagement": "Gestió de dades",
    "decks": "Malls",
    "export": "Desa la còpia JSON",
    "exportError": "La còpia ha fallat. Torna-ho a provar.",
    "exportLoginRequired": "Has d'haver iniciat la sessió per crear una còpia.",
    "exportSuccess": "El fitxer de còpia s'ha descarregat.",
    "fast": "Ràpida 1.5×",
    "folders": "Carpetes",
    "howTo": "Com s'utilitza",
    "howToBody": "Tria un mall i toca un mode d'estudi. Importa les teves paraules amb CSV o JSON i fes una còpia quan vulguis des de Dades.",
    "language": "Idioma",
    "languageDescription": "Pots configurar per separat l'idioma de visualització de l'aplicació i l'idioma d'estudi.",
    "languageNote": "※ L'idioma de visualització s'aplica a les pàgines compatibles després de desar. L'idioma d'estudi també s'utilitza per a la veu de les targetes.",
    "languageSearch": "Cerca idiomes",
    "littleMoments": "Little Moments",
    "littleMomentsNotRestored": "No hi ha dades disponibles · no restaurat",
    "loginChecking": "S'està comprovant l'estat de la sessió...",
    "loginRequired": "Has d'haver iniciat la sessió per fer una còpia o restaurar dades.",
    "materials": "Materials",
    "noData": "No hi ha dades disponibles",
    "presets": {
      "blue": "Blau",
      "lavender": "Espígol",
      "monochrome": "Monocrom",
      "sage": "Sàlvia"
    },
    "previewVoice": "Previsualitza la veu",
    "processing": "S'estan processant les dades. Espera...",
    "restore": "Restaura des d'un fitxer JSON",
    "restoreError": "La restauració ha fallat.",
    "restoreLoginRequired": "Has d'haver iniciat la sessió per restaurar dades.",
    "restoreNote": "※ La restauració no suprimeix totes les dades existents. Les dades amb ID coincidents s'actualitzaran i les que no siguin a la còpia es mantindran.",
    "restoreResult": "Resultats de la restauració",
    "restoreSuccess": "Restauració completada. Torna a carregar la pàgina per veure les dades restaurades.",
    "restored": "Restaurats",
    "save": "Desa la configuració",
    "saveError": "No s'ha pogut desar la configuració. Comprova la configuració d'emmagatzematge del navegador.",
    "saved": "Configuració desada",
    "slow": "Lenta 0.5×",
    "speechRate": "Velocitat de la veu",
    "standard": "Normal 1.0×",
    "studyLanguage": "Idioma d'estudi (també per a la veu)",
    "studyLanguages": {
      "chineseSimplified": "Xinès (simplificat)",
      "chineseTraditional": "Xinès (tradicional)",
      "english": "Anglès",
      "german": "Alemany",
      "italian": "Italià",
      "korean": "Coreà",
      "spanish": "Castellà"
    },
    "supportBook": "Una flor",
    "supportFree": "Qualsevol import",
    "supportLead": "Sense anuncis, totalment gratuït. Si t'agrada, un suport pel preu d'un cafè significa molt.",
    "supportSmall": "Suport petit",
    "supportTitle": "Suport",
    "supportWorld": "Un ram",
    "tasks": "Tasques",
    "terms": "Condicions d'ús",
    "termsBody": "Aquesta aplicació s'ofereix gratuïtament. Fes tu mateix una còpia de les dades d'estudi. No publiquis ni redistribueixis llistes de paraules de llibres de text. El suport és voluntari i no reemborsable.",
    "title": "Configuració",
    "voiceUnsupported": "Aquest navegador no admet la lectura en veu alta.",
    "warnings": "Avisos",
    "words": "Paraules"
  },
  "el": {
    "appLanguage": "Γλώσσα εμφάνισης εφαρμογής",
    "appearance": "Εμφάνιση",
    "appearanceDescription": "Χρώμα έμφασης εφαρμογής",
    "audio": "Κάρτες και ήχος",
    "audioDescription": "Ρύθμισε την ανάγνωση κειμένου σε ομιλία.",
    "autoRead": "Αυτόματη ανάγνωση",
    "autoReadDescription": "Διαβάζει αυτόματα τις κάρτες δυνατά όταν αλλάζεις κάρτα κατά τη μελέτη.",
    "browserData": "Δεδομένα αποθήκευσης προγράμματος περιήγησης",
    "calendar": "Ημερολόγιο",
    "colorPicker": "Επιλογέας χρώματος",
    "confirmRestore": "Θέλεις να επαναφέρεις τα δεδομένα από αυτό το αρχείο αντιγράφου;\n\nΤα δεδομένα με ίδια ID θα ενημερωθούν.\nΤα υπάρχοντα δεδομένα που δεν περιλαμβάνονται στο αντίγραφο δεν θα διαγραφούν.\n\nΣυνιστούμε να κάνεις αντίγραφο των τρεχόντων δεδομένων πριν την επαναφορά.",
    "contact": "Επικοινωνία",
    "contactBody": "Αναφορές σφαλμάτων και σχόλια είναι ευπρόσδεκτα στη σελίδα Ko-fi.",
    "customColor": "Προσαρμοσμένο χρώμα (HEX)",
    "dataDescription": "Αποθήκευσε τα δεδομένα μελέτης και τις ρυθμίσεις της εφαρμογής ως αρχείο JSON. Μπορείς να το χρησιμοποιήσεις για μεταφορά σε άλλη συσκευή ή ως αντίγραφο ασφαλείας.",
    "dataManagement": "Διαχείριση δεδομένων",
    "decks": "Σετ",
    "export": "Αποθήκευση αντιγράφου JSON",
    "exportError": "Το αντίγραφο απέτυχε. Δοκίμασε ξανά.",
    "exportLoginRequired": "Πρέπει να είσαι συνδεδεμένος για να δημιουργήσεις αντίγραφο.",
    "exportSuccess": "Το αρχείο αντιγράφου κατέβηκε.",
    "fast": "Γρήγορη 1.5×",
    "folders": "Φάκελοι",
    "howTo": "Πώς να το χρησιμοποιήσεις",
    "howToBody": "Διάλεξε ένα σετ και πάτα έναν τρόπο μελέτης. Εισήγαγε δικές σου λέξεις με CSV ή JSON και κάνε αντίγραφο οποτεδήποτε από τα Δεδομένα.",
    "language": "Γλώσσα",
    "languageDescription": "Μπορείς να ορίσεις ξεχωριστά τη γλώσσα εμφάνισης της εφαρμογής και τη γλώσσα μελέτης.",
    "languageNote": "※ Η γλώσσα εμφάνισης εφαρμόζεται στις υποστηριζόμενες σελίδες μετά την αποθήκευση. Η γλώσσα μελέτης χρησιμοποιείται και για την ομιλία των καρτών.",
    "languageSearch": "Αναζήτηση γλωσσών",
    "littleMoments": "Little Moments",
    "littleMomentsNotRestored": "Δεν υπάρχουν διαθέσιμα δεδομένα · δεν επαναφέρθηκε",
    "loginChecking": "Έλεγχος κατάστασης σύνδεσης...",
    "loginRequired": "Πρέπει να είσαι συνδεδεμένος για αντίγραφο ή επαναφορά δεδομένων.",
    "materials": "Υλικό",
    "noData": "Δεν υπάρχουν διαθέσιμα δεδομένα",
    "presets": {
      "blue": "Μπλε",
      "lavender": "Λεβάντα",
      "monochrome": "Μονόχρωμο",
      "sage": "Φασκόμηλο"
    },
    "previewVoice": "Προεπισκόπηση φωνής",
    "processing": "Επεξεργασία δεδομένων. Περίμενε...",
    "restore": "Επαναφορά από αρχείο JSON",
    "restoreError": "Η επαναφορά απέτυχε.",
    "restoreLoginRequired": "Πρέπει να είσαι συνδεδεμένος για να επαναφέρεις δεδομένα.",
    "restoreNote": "※ Η επαναφορά δεν διαγράφει όλα τα υπάρχοντα δεδομένα. Τα δεδομένα με ίδια ID θα ενημερωθούν, ενώ όσα δεν περιλαμβάνονται στο αντίγραφο θα παραμείνουν.",
    "restoreResult": "Αποτελέσματα επαναφοράς",
    "restoreSuccess": "Η επαναφορά ολοκληρώθηκε. Φόρτωσε ξανά τη σελίδα για να εμφανιστούν τα επαναφερμένα δεδομένα.",
    "restored": "Επαναφέρθηκαν",
    "save": "Αποθήκευση ρυθμίσεων",
    "saveError": "Δεν ήταν δυνατή η αποθήκευση ρυθμίσεων. Έλεγξε τις ρυθμίσεις αποθήκευσης του προγράμματος περιήγησης.",
    "saved": "Οι ρυθμίσεις αποθηκεύτηκαν",
    "slow": "Αργή 0.5×",
    "speechRate": "Ταχύτητα ομιλίας",
    "standard": "Κανονική 1.0×",
    "studyLanguage": "Γλώσσα μελέτης (και για ομιλία)",
    "studyLanguages": {
      "chineseSimplified": "Κινεζικά (απλοποιημένα)",
      "chineseTraditional": "Κινεζικά (παραδοσιακά)",
      "english": "Αγγλικά",
      "german": "Γερμανικά",
      "italian": "Ιταλικά",
      "korean": "Κορεατικά",
      "spanish": "Ισπανικά"
    },
    "supportBook": "Ένα λουλούδι",
    "supportFree": "Οποιοδήποτε ποσό",
    "supportLead": "Χωρίς διαφημίσεις, εντελώς δωρεάν. Αν σου αρέσει, υποστήριξη στην τιμή ενός καφέ σημαίνει πολλά.",
    "supportSmall": "Μικρή υποστήριξη",
    "supportTitle": "Υποστήριξη",
    "supportWorld": "Μια ανθοδέσμη",
    "tasks": "Εργασίες",
    "terms": "Όροι χρήσης",
    "termsBody": "Αυτή η εφαρμογή παρέχεται δωρεάν. Κάνε μόνος σου αντίγραφο των δεδομένων μελέτης. Μην δημοσιεύεις και μην αναδιανέμεις λίστες λέξεων από εγχειρίδια. Η υποστήριξη είναι εθελοντική και μη επιστρέψιμη.",
    "title": "Ρυθμίσεις",
    "voiceUnsupported": "Αυτό το πρόγραμμα περιήγησης δεν υποστηρίζει ανάγνωση κειμένου σε ομιλία.",
    "warnings": "Προειδοποιήσεις",
    "words": "Λέξεις"
  },
  "tr": {
    "title": "Ayarlar",
    "appearance": "Görünüm",
    "appearanceDescription": "Uygulama vurgu rengi",
    "presets": {
      "sage": "Adaçayı",
      "blue": "Mavi",
      "lavender": "Lavanta",
      "monochrome": "Tek renk"
    },
    "customColor": "Özel renk (HEX)",
    "colorPicker": "Renk seçici",
    "audio": "Kartlar ve Ses",
    "audioDescription": "Metin okuma ayarlarını düzenleyin.",
    "autoRead": "Otomatik okuma",
    "autoReadDescription": "Çalışırken kartlar arasında geçişte kartları otomatik olarak sesli oku.",
    "speechRate": "Konuşma hızı",
    "slow": "Yavaş 0.5×",
    "standard": "Normal 1.0×",
    "fast": "Hızlı 1.5×",
    "previewVoice": "Sesi önizle",
    "voiceUnsupported": "Bu tarayıcı metin okumayı desteklemiyor.",
    "language": "Dil",
    "languageDescription": "Uygulama görüntüleme dilini ve çalışma dilinizi ayrı ayrı ayarlayabilirsiniz.",
    "appLanguage": "Uygulama görüntüleme dili",
    "studyLanguage": "Çalışma dili (konuşma için de kullanılır)",
    "studyLanguages": {
      "german": "Almanca",
      "spanish": "İspanyolca",
      "chineseSimplified": "Çince (Basitleştirilmiş)",
      "chineseTraditional": "Çince (Geleneksel)",
      "korean": "Korece",
      "italian": "İtalyanca",
      "english": "İngilizce"
    },
    "languageNote": "※ Görüntüleme dili, kaydettikten sonra desteklenen sayfalara uygulanır. Çalışma dili, kartların sesli okunması için de kullanılır.",
    "dataManagement": "Veri yönetimi",
    "dataDescription": "Çalışma verilerinizi ve uygulama ayarlarını JSON dosyası olarak kaydedin. Verilerinizi başka bir cihaza aktarmak veya yedek olarak saklamak için kullanabilirsiniz.",
    "export": "JSON yedeğini kaydet",
    "restore": "JSON dosyasından geri yükle",
    "restoreNote": "※ Geri yükleme mevcut tüm verileri silmez. Eşleşen kimliklere sahip veriler güncellenir, yedekte olmayan veriler kalır.",
    "loginChecking": "Giriş durumu kontrol ediliyor...",
    "loginRequired": "Verileri yedeklemek veya geri yüklemek için giriş yapmış olmalısınız.",
    "exportLoginRequired": "Yedek oluşturmak için giriş yapmış olmalısınız.",
    "restoreLoginRequired": "Verileri geri yüklemek için giriş yapmış olmalısınız.",
    "processing": "Veriler işleniyor. Lütfen bekleyin...",
    "exportSuccess": "Yedek dosyası indirildi.",
    "exportError": "Yedekleme başarısız oldu. Lütfen tekrar deneyin.",
    "restoreSuccess": "Geri yükleme tamamlandı. Geri yüklenen verileri görmek için sayfayı yenileyin.",
    "restoreError": "Geri yükleme başarısız oldu.",
    "confirmRestore": "Bu yedek dosyasındaki verileri geri yüklemek istiyor musunuz?\n\nEşleşen kimliklere sahip veriler güncellenecek.\nYedekte olmayan mevcut veriler silinmeyecek.\n\nGeri yüklemeden önce mevcut verilerinizi yedeklemenizi öneririz.",
    "saveError": "Ayarlar kaydedilemedi. Lütfen tarayıcınızın depolama ayarlarını kontrol edin.",
    "saved": "Ayarlar kaydedildi",
    "save": "Ayarları kaydet",
    "restoreResult": "Geri yükleme sonuçları",
    "decks": "Desteler",
    "folders": "Klasörler",
    "words": "Kelimeler",
    "materials": "Materyaller",
    "tasks": "Görevler",
    "calendar": "Takvim",
    "restored": "Geri yüklendi",
    "noData": "Veri yok",
    "littleMoments": "Küçük Anlar",
    "littleMomentsNotRestored": "Veri yok · geri yüklenmedi",
    "browserData": "Tarayıcı depolama verileri",
    "warnings": "Uyarılar",
    "supportTitle": "Destek",
    "supportLead": "Reklam yok, tamamen ücretsiz. Beğendiyseniz, bir kahve fiyatına destek çok şey ifade eder.",
    "supportSmall": "Küçük destek",
    "supportBook": "Bir çiçek",
    "supportWorld": "Bir buket",
    "supportFree": "İstediğiniz tutar",
    "howTo": "Nasıl kullanılır",
    "howToBody": "Bir deste seçin ve bir çalışma moduna dokunun. Kendi kelimelerinizi CSV veya JSON ile içe aktarın ve Veri bölümünden istediğiniz zaman yedekleyin.",
    "contact": "İletişim",
    "contactBody": "Hata bildirimleri ve geri bildirimler Ko-fi sayfasında memnuniyetle karşılanır.",
    "terms": "Kullanım koşulları",
    "termsBody": "Bu uygulama ücretsiz sunulmaktadır. Lütfen çalışma verilerinizi kendiniz yedekleyin. Ders kitabı kelime listelerini yayınlamayın veya dağıtmayın. Destek gönüllüdür ve iade edilmez.",
    "languageSearch": "Dil ara"
  },
  "ru": {
    "title": "Настройки",
    "appearance": "Внешний вид",
    "appearanceDescription": "Акцентный цвет приложения",
    "presets": {
      "sage": "Шалфей",
      "blue": "Синий",
      "lavender": "Лавандовый",
      "monochrome": "Монохромный"
    },
    "customColor": "Свой цвет (HEX)",
    "colorPicker": "Выбор цвета",
    "audio": "Карточки и звук",
    "audioDescription": "Настройки синтеза речи.",
    "autoRead": "Автоматическое чтение",
    "autoReadDescription": "Автоматически озвучивать карточки при смене во время учёбы.",
    "speechRate": "Скорость речи",
    "slow": "Медленно 0.5×",
    "standard": "Обычно 1.0×",
    "fast": "Быстро 1.5×",
    "previewVoice": "Прослушать голос",
    "voiceUnsupported": "Этот браузер не поддерживает синтез речи.",
    "language": "Язык",
    "languageDescription": "Язык интерфейса и язык изучения можно задать отдельно.",
    "appLanguage": "Язык интерфейса приложения",
    "studyLanguage": "Язык изучения (также для озвучивания)",
    "studyLanguages": {
      "german": "Немецкий",
      "spanish": "Испанский",
      "chineseSimplified": "Китайский (упрощённый)",
      "chineseTraditional": "Китайский (традиционный)",
      "korean": "Корейский",
      "italian": "Итальянский",
      "english": "Английский"
    },
    "languageNote": "※ Язык интерфейса применяется на поддерживаемых страницах после сохранения. Язык изучения также используется для озвучивания карточек.",
    "dataManagement": "Управление данными",
    "dataDescription": "Сохраните учебные данные и настройки приложения как JSON-файл. Его можно использовать для переноса на другое устройство или как резервную копию.",
    "export": "Сохранить резервную копию JSON",
    "restore": "Восстановить из JSON-файла",
    "restoreNote": "※ Восстановление не удаляет все существующие данные. Данные с совпадающими ID обновятся, а данные, которых нет в копии, останутся.",
    "loginChecking": "Проверка статуса входа...",
    "loginRequired": "Для резервного копирования или восстановления нужно войти.",
    "exportLoginRequired": "Для создания резервной копии нужно войти.",
    "restoreLoginRequired": "Для восстановления данных нужно войти.",
    "processing": "Обработка данных. Подождите...",
    "exportSuccess": "Файл резервной копии скачан.",
    "exportError": "Резервное копирование не удалось. Попробуйте ещё раз.",
    "restoreSuccess": "Восстановление завершено. Перезагрузите страницу, чтобы увидеть данные.",
    "restoreError": "Восстановление не удалось.",
    "confirmRestore": "Восстановить данные из этого файла резервной копии?\n\nДанные с совпадающими ID будут обновлены.\nСуществующие данные, которых нет в копии, не будут удалены.\n\nРекомендуем сначала сделать копию текущих данных.",
    "saveError": "Не удалось сохранить настройки. Проверьте настройки хранилища браузера.",
    "saved": "Настройки сохранены",
    "save": "Сохранить настройки",
    "restoreResult": "Результаты восстановления",
    "decks": "Колоды",
    "folders": "Папки",
    "words": "Слова",
    "materials": "Материалы",
    "tasks": "Задачи",
    "calendar": "Календарь",
    "restored": "Восстановлено",
    "noData": "Нет данных",
    "littleMoments": "Маленькие моменты",
    "littleMomentsNotRestored": "Нет данных · не восстановлено",
    "browserData": "Данные хранилища браузера",
    "warnings": "Предупреждения",
    "supportTitle": "Поддержка",
    "supportLead": "Без рекламы, полностью бесплатно. Если вам нравится, поддержка ценой чашки кофе очень поможет.",
    "supportSmall": "Небольшая поддержка",
    "supportBook": "Один цветок",
    "supportWorld": "Букет",
    "supportFree": "Любая сумма",
    "howTo": "Как пользоваться",
    "howToBody": "Выберите колоду и нажмите режим учёбы. Импортируйте свои слова через CSV или JSON и делайте резервные копии в разделе «Данные».",
    "contact": "Контакт",
    "contactBody": "Сообщения об ошибках и отзывы приветствуются на странице Ko-fi.",
    "terms": "Условия использования",
    "termsBody": "Приложение предоставляется бесплатно. Делайте резервные копии учебных данных самостоятельно. Не публикуйте и не распространяйте списки слов из учебников. Поддержка добровольна и не возвращается.",
    "languageSearch": "Поиск языков"
  },
  "uk": {
    "title": "Налаштування",
    "appearance": "Зовнішній вигляд",
    "appearanceDescription": "Акцентний колір застосунку",
    "presets": {
      "sage": "Шавлія",
      "blue": "Синій",
      "lavender": "Лавандовий",
      "monochrome": "Монохромний"
    },
    "customColor": "Власний колір (HEX)",
    "colorPicker": "Вибір кольору",
    "audio": "Картки та звук",
    "audioDescription": "Налаштування синтезу мовлення.",
    "autoRead": "Автоматичне читання",
    "autoReadDescription": "Автоматично озвучувати картки під час зміни в навчанні.",
    "speechRate": "Швидкість мовлення",
    "slow": "Повільно 0.5×",
    "standard": "Звичайно 1.0×",
    "fast": "Швидко 1.5×",
    "previewVoice": "Прослухати голос",
    "voiceUnsupported": "Цей браузер не підтримує синтез мовлення.",
    "language": "Мова",
    "languageDescription": "Мову інтерфейсу та мову вивчення можна встановити окремо.",
    "appLanguage": "Мова інтерфейсу застосунку",
    "studyLanguage": "Мова вивчення (також для озвучення)",
    "studyLanguages": {
      "german": "Німецька",
      "spanish": "Іспанська",
      "chineseSimplified": "Китайська (спрощена)",
      "chineseTraditional": "Китайська (традиційна)",
      "korean": "Корейська",
      "italian": "Італійська",
      "english": "Англійська"
    },
    "languageNote": "※ Мова інтерфейсу застосовується на підтримуваних сторінках після збереження. Мова вивчення також використовується для озвучення карток.",
    "dataManagement": "Керування даними",
    "dataDescription": "Збережіть навчальні дані та налаштування застосунку як JSON-файл. Його можна використати для перенесення на інший пристрій або як резервну копію.",
    "export": "Зберегти резервну копію JSON",
    "restore": "Відновити з JSON-файлу",
    "restoreNote": "※ Відновлення не видаляє всі наявні дані. Дані з відповідними ID оновляться, а дані, яких немає в копії, залишаться.",
    "loginChecking": "Перевірка статусу входу...",
    "loginRequired": "Для резервного копіювання або відновлення потрібно увійти.",
    "exportLoginRequired": "Для створення резервної копії потрібно увійти.",
    "restoreLoginRequired": "Для відновлення даних потрібно увійти.",
    "processing": "Обробка даних. Зачекайте...",
    "exportSuccess": "Файл резервної копії завантажено.",
    "exportError": "Резервне копіювання не вдалося. Спробуйте ще раз.",
    "restoreSuccess": "Відновлення завершено. Перезавантажте сторінку, щоб побачити дані.",
    "restoreError": "Відновлення не вдалося.",
    "confirmRestore": "Відновити дані з цього файлу резервної копії?\n\nДані з відповідними ID буде оновлено.\nНаявні дані, яких немає в копії, не буде видалено.\n\nРекомендуємо спочатку зробити копію поточних даних.",
    "saveError": "Не вдалося зберегти налаштування. Перевірте налаштування сховища браузера.",
    "saved": "Налаштування збережено",
    "save": "Зберегти налаштування",
    "restoreResult": "Результати відновлення",
    "decks": "Колоди",
    "folders": "Папки",
    "words": "Слова",
    "materials": "Матеріали",
    "tasks": "Завдання",
    "calendar": "Календар",
    "restored": "Відновлено",
    "noData": "Немає даних",
    "littleMoments": "Маленькі моменти",
    "littleMomentsNotRestored": "Немає даних · не відновлено",
    "browserData": "Дані сховища браузера",
    "warnings": "Попередження",
    "supportTitle": "Підтримка",
    "supportLead": "Без реклами, повністю безкоштовно. Якщо вам подобається, підтримка ціною чашки кави дуже допоможе.",
    "supportSmall": "Невелика підтримка",
    "supportBook": "Одна квітка",
    "supportWorld": "Букет",
    "supportFree": "Будь-яка сума",
    "howTo": "Як користуватися",
    "howToBody": "Виберіть колоду й натисніть режим навчання. Імпортуйте свої слова через CSV або JSON і робіть резервні копії в розділі «Дані».",
    "contact": "Контакт",
    "contactBody": "Повідомлення про помилки та відгуки вітаються на сторінці Ko-fi.",
    "terms": "Умови використання",
    "termsBody": "Застосунок надається безкоштовно. Робіть резервні копії навчальних даних самостійно. Не публікуйте та не розповсюджуйте списки слів із підручників. Підтримка добровільна й не повертається.",
    "languageSearch": "Пошук мов"
  },
  "ar": {
    "title": "الإعدادات",
    "appearance": "المظهر",
    "appearanceDescription": "لون تمييز التطبيق",
    "presets": {
      "sage": "مريمي",
      "blue": "أزرق",
      "lavender": "لافندر",
      "monochrome": "أحادي اللون"
    },
    "customColor": "لون مخصص (HEX)",
    "colorPicker": "منتقي الألوان",
    "audio": "البطاقات والصوت",
    "audioDescription": "ضبط إعدادات تحويل النص إلى كلام.",
    "autoRead": "القراءة التلقائية",
    "autoReadDescription": "قراءة البطاقات بصوت عالٍ تلقائيًا عند التنقل أثناء الدراسة.",
    "speechRate": "سرعة الكلام",
    "slow": "بطيء 0.5×",
    "standard": "عادي 1.0×",
    "fast": "سريع 1.5×",
    "previewVoice": "معاينة الصوت",
    "voiceUnsupported": "هذا المتصفح لا يدعم تحويل النص إلى كلام.",
    "language": "اللغة",
    "languageDescription": "يمكنك تعيين لغة عرض التطبيق ولغة الدراسة بشكل منفصل.",
    "appLanguage": "لغة عرض التطبيق",
    "studyLanguage": "لغة الدراسة (تُستخدم أيضًا للكلام)",
    "studyLanguages": {
      "german": "الألمانية",
      "spanish": "الإسبانية",
      "chineseSimplified": "الصينية (المبسطة)",
      "chineseTraditional": "الصينية (التقليدية)",
      "korean": "الكورية",
      "italian": "الإيطالية",
      "english": "الإنجليزية"
    },
    "languageNote": "※ تُطبق لغة العرض على الصفحات المدعومة بعد الحفظ. وتُستخدم لغة الدراسة أيضًا لكلام البطاقات.",
    "dataManagement": "إدارة البيانات",
    "dataDescription": "احفظ بيانات دراستك وإعدادات التطبيق كملف JSON. يمكنك استخدامه لنقل بياناتك إلى جهاز آخر أو الاحتفاظ بنسخة احتياطية.",
    "export": "حفظ نسخة JSON الاحتياطية",
    "restore": "الاستعادة من ملف JSON",
    "restoreNote": "※ الاستعادة لا تحذف كل البيانات الحالية. سيتم تحديث البيانات ذات المعرفات المطابقة، وستبقى البيانات غير المدرجة في النسخة.",
    "loginChecking": "التحقق من حالة تسجيل الدخول...",
    "loginRequired": "يجب تسجيل الدخول للنسخ الاحتياطي أو الاستعادة.",
    "exportLoginRequired": "يجب تسجيل الدخول لإنشاء نسخة احتياطية.",
    "restoreLoginRequired": "يجب تسجيل الدخول لاستعادة البيانات.",
    "processing": "معالجة البيانات. انتظر من فضلك...",
    "exportSuccess": "تم تنزيل ملف النسخة الاحتياطية.",
    "exportError": "فشل النسخ الاحتياطي. حاول مرة أخرى.",
    "restoreSuccess": "اكتملت الاستعادة. أعد تحميل الصفحة لعرض البيانات المستعادة.",
    "restoreError": "فشلت الاستعادة.",
    "confirmRestore": "هل تريد استعادة البيانات من ملف النسخة الاحتياطية هذا؟\n\nسيتم تحديث البيانات ذات المعرفات المطابقة.\nلن يتم حذف البيانات الحالية غير المدرجة في النسخة.\n\nننصح بعمل نسخة احتياطية لبياناتك الحالية قبل الاستعادة.",
    "saveError": "تعذر حفظ الإعدادات. تحقق من إعدادات تخزين المتصفح.",
    "saved": "تم حفظ الإعدادات",
    "save": "حفظ الإعدادات",
    "restoreResult": "نتائج الاستعادة",
    "decks": "المجموعات",
    "folders": "المجلدات",
    "words": "الكلمات",
    "materials": "المواد",
    "tasks": "المهام",
    "calendar": "التقويم",
    "restored": "تمت الاستعادة",
    "noData": "لا بيانات متاحة",
    "littleMoments": "لحظات صغيرة",
    "littleMomentsNotRestored": "لا بيانات متاحة · لم تتم الاستعادة",
    "browserData": "بيانات تخزين المتصفح",
    "warnings": "تحذيرات",
    "supportTitle": "الدعم",
    "supportLead": "بلا إعلانات، مجاني تمامًا. إذا أعجبك، فالدعم بسعر قهوة واحدة يعني الكثير.",
    "supportSmall": "دعم صغير",
    "supportBook": "زهرة واحدة",
    "supportWorld": "باقة زهور",
    "supportFree": "أي مبلغ",
    "howTo": "طريقة الاستخدام",
    "howToBody": "اختر مجموعة وانقر على وضع دراسة. استورد كلماتك الخاصة عبر CSV أو JSON، وانسخ احتياطيًا في أي وقت من البيانات.",
    "contact": "تواصل",
    "contactBody": "تقارير الأخطاء والملاحظات مرحب بها على صفحة Ko-fi.",
    "terms": "شروط الاستخدام",
    "termsBody": "يُقدم هذا التطبيق مجانًا. يرجى عمل نسخة احتياطية لبيانات دراستك بنفسك. لا تنشر أو تعيد توزيع قوائم كلمات الكتب الدراسية. الدعم طوعي وغير قابل للاسترداد.",
    "languageSearch": "بحث اللغات"
  },
  "hi": {
    "appLanguage": "ऐप प्रदर्शन भाषा",
    "appearance": "दिखावट",
    "appearanceDescription": "ऐप का मुख्य रंग",
    "audio": "फ़्लैशकार्ड और ऑडियो",
    "audioDescription": "टेक्स्ट-टू-स्पीच सेटिंग्स बदलें।",
    "autoRead": "अपने आप पढ़ना",
    "autoReadDescription": "पढ़ाई में कार्ड बदलते समय कार्ड अपने आप बोलकर सुनाएँ।",
    "browserData": "ब्राउज़र स्टोरेज डेटा",
    "calendar": "कैलेंडर",
    "colorPicker": "रंग चुनें",
    "confirmRestore": "इस बैकअप फ़ाइल से डेटा बहाल करें?\n\nमेल खाती ID वाला डेटा अपडेट होगा।\nबैकअप में न शामिल मौजूदा डेटा नहीं हटेगा।\n\nबहाली से पहले मौजूदा डेटा का बैकअप लेने की सलाह है।",
    "contact": "संपर्क",
    "contactBody": "बग रिपोर्ट और सुझाव Ko-fi पृष्ठ पर स्वागत है।",
    "customColor": "कस्टम रंग (HEX)",
    "dataDescription": "अध्ययन डेटा और ऐप सेटिंग्स JSON फ़ाइल में सहेजें। दूसरे डिवाइस पर ले जाने या बैकअप रखने के लिए उपयोग करें।",
    "dataManagement": "डेटा प्रबंधन",
    "decks": "डेक",
    "export": "JSON बैकअप सहेजें",
    "exportError": "बैकअप विफल। फिर कोशिश करें।",
    "exportLoginRequired": "बैकअप बनाने के लिए लॉग इन ज़रूरी है।",
    "exportSuccess": "बैकअप फ़ाइल डाउनलोड हो गई।",
    "fast": "तेज़ 1.5×",
    "folders": "फ़ोल्डर",
    "howTo": "कैसे इस्तेमाल करें",
    "howToBody": "डेक चुनकर अध्ययन मोड टैप करें। CSV या JSON से अपने शब्द आयात करें, और डेटा से कभी भी बैकअप लें।",
    "language": "भाषा",
    "languageDescription": "ऐप की प्रदर्शन भाषा और अध्ययन भाषा अलग-अलग सेट कर सकते हैं।",
    "languageNote": "※ प्रदर्शन भाषा सहेजने के बाद समर्थित पृष्ठों पर लागू होती है। अध्ययन भाषा फ़्लैशकार्ड बोलने के लिए भी इस्तेमाल होती है।",
    "languageSearch": "भाषाएँ खोजें",
    "littleMoments": "Little Moments",
    "littleMomentsNotRestored": "कोई डेटा उपलब्ध नहीं · बहाल नहीं किया",
    "loginChecking": "लॉगिन स्थिति जाँच रहे हैं...",
    "loginRequired": "डेटा बैकअप या बहाल करने के लिए लॉग इन ज़रूरी है।",
    "materials": "सामग्री",
    "noData": "कोई डेटा उपलब्ध नहीं",
    "presets": {
      "blue": "नीला",
      "lavender": "लैवेंडर",
      "monochrome": "मोनोक्रोम",
      "sage": "सेज"
    },
    "previewVoice": "आवाज़ सुनें",
    "processing": "डेटा प्रोसेस हो रहा है। प्रतीक्षा करें...",
    "restore": "JSON फ़ाइल से बहाल करें",
    "restoreError": "बहाली विफल।",
    "restoreLoginRequired": "डेटा बहाल करने के लिए लॉग इन ज़रूरी है।",
    "restoreNote": "※ बहाल करने से मौजूदा सारा डेटा नहीं हटता। मेल खाती ID वाला डेटा अपडेट होगा, बैकअप में न शामिल डेटा बना रहेगा।",
    "restoreResult": "बहाली परिणाम",
    "restoreSuccess": "बहाली पूरी। बहाल डेटा देखने के लिए पृष्ठ फिर लोड करें।",
    "restored": "बहाल किया",
    "save": "सेटिंग्स सहेजें",
    "saveError": "सेटिंग्स सहेजी नहीं जा सकीं। ब्राउज़र की स्टोरेज सेटिंग्स जाँचें।",
    "saved": "सेटिंग्स सहेजी गईं",
    "slow": "धीमा 0.5×",
    "speechRate": "बोलने की गति",
    "standard": "सामान्य 1.0×",
    "studyLanguage": "अध्ययन भाषा (बोलने के लिए भी)",
    "studyLanguages": {
      "chineseSimplified": "चीनी (सरलीकृत)",
      "chineseTraditional": "चीनी (पारंपरिक)",
      "english": "अंग्रेज़ी",
      "german": "जर्मन",
      "italian": "इतालवी",
      "korean": "कोरियाई",
      "spanish": "स्पेनिश"
    },
    "supportBook": "एक फूल",
    "supportFree": "कोई भी राशि",
    "supportLead": "कोई विज्ञापन नहीं, बिल्कुल मुफ़्त। पसंद आए तो एक कॉफ़ी की कीमत जितना समर्थन बहुत मायने रखता है।",
    "supportSmall": "छोटा समर्थन",
    "supportTitle": "सहायता",
    "supportWorld": "फूलों का गुलदस्ता",
    "tasks": "कार्य",
    "terms": "उपयोग की शर्तें",
    "termsBody": "यह ऐप मुफ़्त दिया जाता है। कृपया अध्ययन डेटा का बैकअप स्वयं लें। पाठ्यपुस्तक की शब्द-सूचियाँ प्रकाशित या फिर वितरित न करें। समर्थन स्वैच्छिक है और वापस नहीं होगा।",
    "title": "सेटिंग्स",
    "voiceUnsupported": "यह ब्राउज़र टेक्स्ट-टू-स्पीच का समर्थन नहीं करता।",
    "warnings": "चेतावनियाँ",
    "words": "शब्द"
  },
  "bn": {
    "appLanguage": "অ্যাপ প্রদর্শন ভাষা",
    "appearance": "চেহারা",
    "appearanceDescription": "অ্যাপের অ্যাকসেন্ট রঙ",
    "audio": "ফ্ল্যাশকার্ড ও অডিও",
    "audioDescription": "টেক্সট-টু-স্পিচ সেটিংস বদলান।",
    "autoRead": "স্বয়ংক্রিয় পড়া",
    "autoReadDescription": "পড়ার সময় কার্ড বদলালে স্বয়ংক্রিয়ভাবে কার্ড পড়ে শোনান।",
    "browserData": "ব্রাউজার স্টোরেজ ডেটা",
    "calendar": "ক্যালেন্ডার",
    "colorPicker": "রঙ বেছে নিন",
    "confirmRestore": "এই ব্যাকআপ ফাইল থেকে ডেটা পুনরুদ্ধার করবেন?\n\nমিলে যাওয়া ID-এর ডেটা হালনাগাদ হবে।\nব্যাকআপে না থাকা বিদ্যমান ডেটা মুছবে না।\n\nপুনরুদ্ধারের আগে বর্তমান ডেটা ব্যাকআপ করার পরামর্শ দেওয়া হচ্ছে।",
    "contact": "যোগাযোগ",
    "contactBody": "বাগ রিপোর্ট ও মতামত Ko-fi পৃষ্ঠায় স্বাগতম।",
    "customColor": "কাস্টম রঙ (HEX)",
    "dataDescription": "পড়ার ডেটা ও অ্যাপ সেটিংস JSON ফাইল হিসেবে সংরক্ষণ করুন। অন্য ডিভাইসে নিতে বা ব্যাকআপ রাখতে ব্যবহার করুন।",
    "dataManagement": "ডেটা ব্যবস্থাপনা",
    "decks": "ডেক",
    "export": "JSON ব্যাকআপ সংরক্ষণ করুন",
    "exportError": "ব্যাকআপ ব্যর্থ। আবার চেষ্টা করুন।",
    "exportLoginRequired": "ব্যাকআপ তৈরিতে লগ ইন করতে হবে।",
    "exportSuccess": "ব্যাকআপ ফাইল ডাউনলোড হয়েছে।",
    "fast": "দ্রুত 1.5×",
    "folders": "ফোল্ডার",
    "howTo": "কীভাবে ব্যবহার করবেন",
    "howToBody": "ডেক বেছে পড়ার মোডে ট্যাপ করুন। CSV বা JSON দিয়ে নিজের শব্দ আমদানি করুন, ডেটা থেকে যেকোনো সময় ব্যাকআপ নিন।",
    "language": "ভাষা",
    "languageDescription": "অ্যাপের প্রদর্শন ভাষা ও পড়ার ভাষা আলাদাভাবে সেট করতে পারেন।",
    "languageNote": "※ সংরক্ষণের পর সমর্থিত পৃষ্ঠায় প্রদর্শন ভাষা প্রয়োগ হয়। পড়ার ভাষা ফ্ল্যাশকার্ড বলার জন্যও ব্যবহৃত হয়।",
    "languageSearch": "ভাষা খুঁজুন",
    "littleMoments": "Little Moments",
    "littleMomentsNotRestored": "কোনো ডেটা নেই · পুনরুদ্ধার হয়নি",
    "loginChecking": "লগইন অবস্থা যাচাই হচ্ছে...",
    "loginRequired": "ডেটা ব্যাকআপ বা পুনরুদ্ধারে লগ ইন করতে হবে।",
    "materials": "উপকরণ",
    "noData": "কোনো ডেটা নেই",
    "presets": {
      "blue": "নীল",
      "lavender": "ল্যাভেন্ডার",
      "monochrome": "মনোক্রোম",
      "sage": "সেজ"
    },
    "previewVoice": "কণ্ঠ শুনে দেখুন",
    "processing": "ডেটা প্রক্রিয়া হচ্ছে। অপেক্ষা করুন...",
    "restore": "JSON ফাইল থেকে পুনরুদ্ধার করুন",
    "restoreError": "পুনরুদ্ধার ব্যর্থ।",
    "restoreLoginRequired": "ডেটা পুনরুদ্ধারে লগ ইন করতে হবে।",
    "restoreNote": "※ পুনরুদ্ধারে সব বিদ্যমান ডেটা মুছে যায় না। মিলে যাওয়া ID-এর ডেটা হালনাগাদ হবে, ব্যাকআপে না থাকা ডেটা থেকে যাবে।",
    "restoreResult": "পুনরুদ্ধারের ফলাফল",
    "restoreSuccess": "পুনরুদ্ধার সম্পন্ন। পুনরুদ্ধার করা ডেটা দেখতে পৃষ্ঠা রিলোড করুন।",
    "restored": "পুনরুদ্ধার করা হয়েছে",
    "save": "সেটিংস সংরক্ষণ করুন",
    "saveError": "সেটিংস সংরক্ষণ করা যায়নি। ব্রাউজারের স্টোরেজ সেটিংস দেখুন।",
    "saved": "সেটিংস সংরক্ষিত",
    "slow": "ধীর 0.5×",
    "speechRate": "বলার গতি",
    "standard": "স্বাভাবিক 1.0×",
    "studyLanguage": "পড়ার ভাষা (বলার জন্যও)",
    "studyLanguages": {
      "chineseSimplified": "চীনা (সরলীকৃত)",
      "chineseTraditional": "চীনা (ঐতিহ্যবাহী)",
      "english": "ইংরেজি",
      "german": "জার্মান",
      "italian": "ইতালীয়",
      "korean": "কোরিয়ান",
      "spanish": "স্প্যানিশ"
    },
    "supportBook": "একটি ফুল",
    "supportFree": "যেকোনো পরিমাণ",
    "supportLead": "বিজ্ঞাপন নেই, সম্পূর্ণ ফ্রি। ভালো লাগলে এক কাপ কফির দামের সহায়তা অনেক মানে রাখে।",
    "supportSmall": "ছোট সহায়তা",
    "supportTitle": "সহায়তা",
    "supportWorld": "ফুলের তোড়া",
    "tasks": "কাজ",
    "terms": "ব্যবহারের শর্ত",
    "termsBody": "এই অ্যাপ বিনামূল্যে দেওয়া হয়। নিজের পড়ার ডেটা নিজে ব্যাকআপ করুন। পাঠ্যবইয়ের শব্দতালিকা প্রকাশ বা পুনর্বিতরণ করবেন না। সহায়তা স্বেচ্ছামূলক ও ফেরতযোগ্য নয়।",
    "title": "সেটিংস",
    "voiceUnsupported": "এই ব্রাউজার টেক্সট-টু-স্পিচ সমর্থন করে না।",
    "warnings": "সতর্কতা",
    "words": "শব্দ"
  },
  "ur": {
    "title": "ترتیبات",
    "appearance": "ظاہری شکل",
    "appearanceDescription": "ایپ کا نمایاں رنگ",
    "presets": {
      "sage": "سیج",
      "blue": "نیلا",
      "lavender": "لیونڈر",
      "monochrome": "ایک رنگا"
    },
    "customColor": "حسبِ منشا رنگ (HEX)",
    "colorPicker": "رنگ منتخب کنندہ",
    "audio": "فلیش کارڈز اور آواز",
    "audioDescription": "متن سے تقریر کی ترتیبات ایڈجسٹ کریں۔",
    "autoRead": "خودکار پڑھنا",
    "autoReadDescription": "مطالعے کے دوران کارڈ بدلتے وقت کارڈز خودکار طور پر بلند آواز میں پڑھیں۔",
    "speechRate": "تقریر کی رفتار",
    "slow": "آہستہ 0.5×",
    "standard": "عام 1.0×",
    "fast": "تیز 1.5×",
    "previewVoice": "آواز کا جائزہ",
    "voiceUnsupported": "یہ براؤزر متن سے تقریر کی معاونت نہیں کرتا۔",
    "language": "زبان",
    "languageDescription": "آپ ایپ کی ڈسپلے زبان اور مطالعے کی زبان الگ الگ مقرر کر سکتے ہیں۔",
    "appLanguage": "ایپ ڈسپلے زبان",
    "studyLanguage": "مطالعے کی زبان (تقریر کے لیے بھی)",
    "studyLanguages": {
      "german": "جرمن",
      "spanish": "ہسپانوی",
      "chineseSimplified": "چینی (آسان)",
      "chineseTraditional": "چینی (روایتی)",
      "korean": "کورین",
      "italian": "اطالوی",
      "english": "انگریزی"
    },
    "languageNote": "※ ڈسپلے زبان محفوظ کرنے کے بعد معاونت یافتہ صفحات پر لاگو ہوتی ہے۔ مطالعے کی زبان فلیش کارڈ تقریر کے لیے بھی استعمال ہوتی ہے۔",
    "dataManagement": "ڈیٹا کا انتظام",
    "dataDescription": "اپنے مطالعے کا ڈیٹا اور ایپ ترتیبات JSON فائل کے طور پر محفوظ کریں۔ آپ اسے دوسرے آلے پر منتقل کرنے یا بیک اپ رکھنے کے لیے استعمال کر سکتے ہیں۔",
    "export": "JSON بیک اپ محفوظ کریں",
    "restore": "JSON فائل سے بحال کریں",
    "restoreNote": "※ بحالی تمام موجودہ ڈیٹا حذف نہیں کرتی۔ مماثل ID والا ڈیٹا اپ ڈیٹ ہوگا، جبکہ بیک اپ میں شامل نہ ہونے والا ڈیٹا باقی رہے گا۔",
    "loginChecking": "لاگ ان کی صورتحال جانچی جا رہی ہے...",
    "loginRequired": "بیک اپ یا بحالی کے لیے لاگ ان ہونا ضروری ہے۔",
    "exportLoginRequired": "بیک اپ بنانے کے لیے لاگ ان ہونا ضروری ہے۔",
    "restoreLoginRequired": "ڈیٹا بحال کرنے کے لیے لاگ ان ہونا ضروری ہے۔",
    "processing": "ڈیٹا پروسیس ہو رہا ہے۔ براہ کرم انتظار کریں...",
    "exportSuccess": "بیک اپ فائل ڈاؤن لوڈ ہو گئی ہے۔",
    "exportError": "بیک اپ ناکام۔ براہ کرم دوبارہ کوشش کریں۔",
    "restoreSuccess": "بحالی مکمل۔ بحال شدہ ڈیٹا دیکھنے کے لیے صفحہ دوبارہ لوڈ کریں۔",
    "restoreError": "بحالی ناکام۔",
    "confirmRestore": "کیا آپ اس بیک اپ فائل سے ڈیٹا بحال کرنا چاہتے ہیں؟\n\nمماثل ID والا ڈیٹا اپ ڈیٹ ہو جائے گا۔\nبیک اپ میں شامل نہ ہونے والا موجودہ ڈیٹا حذف نہیں ہوگا۔\n\nہم بحالی سے پہلے اپنے موجودہ ڈیٹا کا بیک اپ لینے کی سفارش کرتے ہیں۔",
    "saveError": "ترتیبات محفوظ نہیں ہو سکیں۔ براہ کرم اپنے براؤزر کی اسٹوریج ترتیبات جانچیں۔",
    "saved": "ترتیبات محفوظ ہو گئیں",
    "save": "ترتیبات محفوظ کریں",
    "restoreResult": "بحالی کے نتائج",
    "decks": "ڈیکس",
    "folders": "فولڈرز",
    "words": "الفاظ",
    "materials": "مواد",
    "tasks": "کام",
    "calendar": "کیلنڈر",
    "restored": "بحال ہو گیا",
    "noData": "کوئی ڈیٹا دستیاب نہیں",
    "littleMoments": "چھوٹے لمحے",
    "littleMomentsNotRestored": "کوئی ڈیٹا دستیاب نہیں · بحال نہیں ہوا",
    "browserData": "براؤزر اسٹوریج ڈیٹا",
    "warnings": "انتباہات",
    "supportTitle": "سپورٹ",
    "supportLead": "کوئی اشتہار نہیں، مکمل مفت۔ اگر آپ کو پسند آئے تو ایک کافی کی قیمت کی سپورٹ بہت معنی رکھتی ہے۔",
    "supportSmall": "چھوٹی سپورٹ",
    "supportBook": "ایک پھول",
    "supportWorld": "گلدستہ",
    "supportFree": "کوئی بھی رقم",
    "howTo": "استعمال کا طریقہ",
    "howToBody": "ایک ڈیک منتخب کریں اور مطالعے کا موڈ ٹیپ کریں۔ CSV یا JSON سے اپنے الفاظ درآمد کریں، اور ڈیٹا سے کسی بھی وقت بیک اپ لیں۔",
    "contact": "رابطہ",
    "contactBody": "خرابی کی رپورٹس اور تاثرات Ko-fi صفحے پر خوش آمدید ہیں۔",
    "terms": "استعمال کی شرائط",
    "termsBody": "یہ ایپ مفت فراہم کی جاتی ہے۔ براہ کرم اپنے مطالعے کے ڈیٹا کا بیک اپ خود لیں۔ درسی کتابوں کی لفظ فہرستیں شائع یا دوبارہ تقسیم نہ کریں۔ سپورٹ رضاکارانہ ہے اور واپس نہیں ہوتی۔",
    "languageSearch": "زبانیں تلاش کریں"
  },
  "fa": {
    "title": "تنظیمات",
    "appearance": "ظاهر",
    "appearanceDescription": "رنگ برجسته اپلیکیشن",
    "presets": {
      "sage": "مریم‌گلی",
      "blue": "آبی",
      "lavender": "اسطوخودوسی",
      "monochrome": "تک‌رنگ"
    },
    "customColor": "رنگ سفارشی (HEX)",
    "colorPicker": "انتخاب‌گر رنگ",
    "audio": "فلش‌کارت و صدا",
    "audioDescription": "تنظیمات تبدیل متن به گفتار را تنظیم کنید.",
    "autoRead": "خواندن خودکار",
    "autoReadDescription": "هنگام جابه‌جایی کارت‌ها در مطالعه، آن‌ها را خودکار با صدای بلند بخوان.",
    "speechRate": "سرعت گفتار",
    "slow": "آهسته 0.5×",
    "standard": "معمولی 1.0×",
    "fast": "سریع 1.5×",
    "previewVoice": "پیش‌نمایش صدا",
    "voiceUnsupported": "این مرورگر از تبدیل متن به گفتار پشتیبانی نمی‌کند.",
    "language": "زبان",
    "languageDescription": "می‌توانید زبان نمایش اپلیکیشن و زبان مطالعه را جداگانه تنظیم کنید.",
    "appLanguage": "زبان نمایش اپلیکیشن",
    "studyLanguage": "زبان مطالعه (برای گفتار هم استفاده می‌شود)",
    "studyLanguages": {
      "german": "آلمانی",
      "spanish": "اسپانیایی",
      "chineseSimplified": "چینی (ساده‌شده)",
      "chineseTraditional": "چینی (سنتی)",
      "korean": "کره‌ای",
      "italian": "ایتالیایی",
      "english": "انگلیسی"
    },
    "languageNote": "※ زبان نمایش پس از ذخیره روی صفحه‌های پشتیبانی‌شده اعمال می‌شود. زبان مطالعه برای گفتار فلش‌کارت هم استفاده می‌شود.",
    "dataManagement": "مدیریت داده‌ها",
    "dataDescription": "داده‌های مطالعه و تنظیمات اپلیکیشن را به‌صورت فایل JSON ذخیره کنید. می‌توانید برای انتقال به دستگاه دیگر یا نگه داشتن پشتیبان از آن استفاده کنید.",
    "export": "ذخیره پشتیبان JSON",
    "restore": "بازیابی از فایل JSON",
    "restoreNote": "※ بازیابی همه داده‌های موجود را حذف نمی‌کند. داده‌های با شناسه‌های منطبق به‌روزرسانی می‌شوند و داده‌هایی که در پشتیبان نیستند باقی می‌مانند.",
    "loginChecking": "در حال بررسی وضعیت ورود...",
    "loginRequired": "برای پشتیبان‌گیری یا بازیابی باید وارد شده باشید.",
    "exportLoginRequired": "برای ساخت پشتیبان باید وارد شده باشید.",
    "restoreLoginRequired": "برای بازیابی داده‌ها باید وارد شده باشید.",
    "processing": "در حال پردازش داده‌ها. لطفاً صبر کنید...",
    "exportSuccess": "فایل پشتیبان دانلود شد.",
    "exportError": "پشتیبان‌گیری ناموفق بود. دوباره تلاش کنید.",
    "restoreSuccess": "بازیابی کامل شد. برای نمایش داده‌های بازیابی‌شده صفحه را دوباره بارگذاری کنید.",
    "restoreError": "بازیابی ناموفق بود.",
    "confirmRestore": "می‌خواهید داده‌ها را از این فایل پشتیبان بازیابی کنید؟\n\nداده‌های با شناسه‌های منطبق به‌روزرسانی خواهند شد.\nداده‌های موجود که در پشتیبان نیستند حذف نخواهند شد.\n\nپیشنهاد می‌کنیم پیش از بازیابی از داده‌های فعلی پشتیبان بگیرید.",
    "saveError": "ذخیره تنظیمات ممکن نشد. تنظیمات ذخیره‌سازی مرورگر را بررسی کنید.",
    "saved": "تنظیمات ذخیره شد",
    "save": "ذخیره تنظیمات",
    "restoreResult": "نتایج بازیابی",
    "decks": "دسته‌ها",
    "folders": "پوشه‌ها",
    "words": "واژه‌ها",
    "materials": "مواد آموزشی",
    "tasks": "کارها",
    "calendar": "تقویم",
    "restored": "بازیابی شد",
    "noData": "داده‌ای در دسترس نیست",
    "littleMoments": "لحظه‌های کوچک",
    "littleMomentsNotRestored": "داده‌ای در دسترس نیست · بازیابی نشد",
    "browserData": "داده‌های ذخیره‌سازی مرورگر",
    "warnings": "هشدارها",
    "supportTitle": "پشتیبانی",
    "supportLead": "بدون تبلیغات، کاملاً رایگان. اگر دوستش دارید، پشتیبانی به اندازه قیمت یک قهوه خیلی ارزشمند است.",
    "supportSmall": "پشتیبانی کوچک",
    "supportBook": "یک گل",
    "supportWorld": "یک دسته‌گل",
    "supportFree": "هر مبلغی",
    "howTo": "روش استفاده",
    "howToBody": "یک دسته انتخاب کنید و روی حالت مطالعه بزنید. واژه‌های خودتان را با CSV یا JSON وارد کنید و هر وقت از داده‌ها پشتیبان بگیرید.",
    "contact": "تماس",
    "contactBody": "گزارش خطا و بازخورد در صفحه Ko-fi پذیرفته می‌شود.",
    "terms": "شرایط استفاده",
    "termsBody": "این اپلیکیشن رایگان ارائه می‌شود. لطفاً خودتان از داده‌های مطالعه پشتیبان بگیرید. فهرست واژه‌های کتاب‌های درسی را منتشر یا بازتوزیع نکنید. پشتیبانی داوطلبانه و غیرقابل بازگشت است.",
    "languageSearch": "جستجوی زبان‌ها"
  },
  "he": {
    "appLanguage": "שפת תצוגת האפליקציה",
    "appearance": "מראה",
    "appearanceDescription": "צבע הדגשה של האפליקציה",
    "audio": "כרטיסיות ושמע",
    "audioDescription": "התאמת הגדרות ההקראה.",
    "autoRead": "הקראה אוטומטית",
    "autoReadDescription": "הקראה אוטומטית של הכרטיסיות בעת מעבר ביניהן בזמן הלימוד.",
    "browserData": "נתוני אחסון הדפדפן",
    "calendar": "לוח שנה",
    "colorPicker": "בוחר צבעים",
    "confirmRestore": "לשחזר את הנתונים מקובץ הגיבוי הזה?\n\nנתונים עם מזהים תואמים יעודכנו.\nנתונים קיימים שלא נכללו בגיבוי לא יימחקו.\n\nמומלץ לגבות את הנתונים הנוכחיים לפני השחזור.",
    "contact": "יצירת קשר",
    "contactBody": "דיווחי באגים ומשוב יתקבלו בברכה בדף ה־Ko-fi.",
    "customColor": "צבע מותאם (HEX)",
    "dataDescription": "שמירת נתוני הלימוד והגדרות האפליקציה כקובץ JSON. אפשר להשתמש בו להעברת הנתונים למכשיר אחר או כגיבוי.",
    "dataManagement": "ניהול נתונים",
    "decks": "חפיסות",
    "export": "שמירת גיבוי JSON",
    "exportError": "הגיבוי נכשל. נסה שוב.",
    "exportLoginRequired": "יש להתחבר כדי ליצור גיבוי.",
    "exportSuccess": "קובץ הגיבוי הורד.",
    "fast": "מהיר 1.5×",
    "folders": "תיקיות",
    "howTo": "איך להשתמש",
    "howToBody": "בחר חפיסה והקש על מצב לימוד. ייבא מילים משלך באמצעות CSV או JSON, וגבה בכל עת מ\"נתונים\".",
    "language": "שפה",
    "languageDescription": "אפשר להגדיר בנפרד את שפת התצוגה של האפליקציה ואת שפת הלימוד.",
    "languageNote": "※ שפת התצוגה חלה על דפים נתמכים לאחר השמירה. שפת הלימוד משמשת גם להקראת הכרטיסיות.",
    "languageSearch": "חיפוש שפות",
    "littleMoments": "Little Moments",
    "littleMomentsNotRestored": "אין נתונים זמינים · לא שוחזר",
    "loginChecking": "בודק מצב התחברות...",
    "loginRequired": "יש להתחבר כדי לגבות או לשחזר נתונים.",
    "materials": "חומרים",
    "noData": "אין נתונים זמינים",
    "presets": {
      "blue": "כחול",
      "lavender": "לבנדר",
      "monochrome": "מונוכרום",
      "sage": "מרווה"
    },
    "previewVoice": "תצוגה מקדימה של הקול",
    "processing": "מעבד נתונים. נא להמתין...",
    "restore": "שחזור מקובץ JSON",
    "restoreError": "השחזור נכשל.",
    "restoreLoginRequired": "יש להתחבר כדי לשחזר נתונים.",
    "restoreNote": "※ השחזור אינו מוחק את כל הנתונים הקיימים. נתונים עם מזהים תואמים יעודכנו, ונתונים שלא נכללו בגיבוי יישארו.",
    "restoreResult": "תוצאות השחזור",
    "restoreSuccess": "השחזור הושלם. רענן את הדף כדי להציג את הנתונים המשוחזרים.",
    "restored": "שוחזר",
    "save": "שמירת הגדרות",
    "saveError": "לא ניתן לשמור את ההגדרות. בדוק את הגדרות האחסון של הדפדפן.",
    "saved": "ההגדרות נשמרו",
    "slow": "איטי 0.5×",
    "speechRate": "מהירות דיבור",
    "standard": "רגיל 1.0×",
    "studyLanguage": "שפת לימוד (גם להקראה)",
    "studyLanguages": {
      "chineseSimplified": "סינית (פשוטה)",
      "chineseTraditional": "סינית (מסורתית)",
      "english": "אנגלית",
      "german": "גרמנית",
      "italian": "איטלקית",
      "korean": "קוריאנית",
      "spanish": "ספרדית"
    },
    "supportBook": "פרח אחד",
    "supportFree": "כל סכום",
    "supportLead": "בלי פרסומות, חינמי לגמרי. אם אהבת, תמיכה במחיר של קפה אחד משמעותית מאוד.",
    "supportSmall": "תמיכה קטנה",
    "supportTitle": "תמיכה",
    "supportWorld": "זר פרחים",
    "tasks": "משימות",
    "terms": "תנאי שימוש",
    "termsBody": "האפליקציה מסופקת ללא תשלום. נא לגבות את נתוני הלימוד בעצמך. אין לפרסם או להפיץ רשימות מילים מספרי לימוד. התמיכה וולונטרית ואינה ניתנת להחזר.",
    "title": "הגדרות",
    "voiceUnsupported": "הדפדפן הזה אינו תומך בהקראת טקסט.",
    "warnings": "אזהרות",
    "words": "מילים"
  },
  "th": {
    "appLanguage": "ภาษาแสดงผลของแอป",
    "appearance": "รูปลักษณ์",
    "appearanceDescription": "สีเน้นของแอป",
    "audio": "แฟลชการ์ดและเสียง",
    "audioDescription": "ปรับการตั้งค่าการอ่านออกเสียง",
    "autoRead": "อ่านอัตโนมัติ",
    "autoReadDescription": "อ่านการ์ดออกเสียงอัตโนมัติเมื่อเปลี่ยนการ์ดขณะเรียน",
    "browserData": "ข้อมูลพื้นที่จัดเก็บเบราว์เซอร์",
    "calendar": "ปฏิทิน",
    "colorPicker": "ตัวเลือกสี",
    "confirmRestore": "กู้คืนข้อมูลจากไฟล์สำรองนี้หรือไม่?\n\nข้อมูลที่ ID ตรงกันจะอัปเดต\nข้อมูลเดิมที่ไม่อยู่ในสำรองจะไม่ถูกลบ\n\nแนะนำให้สำรองข้อมูลปัจจุบันก่อนกู้คืน",
    "contact": "ติดต่อ",
    "contactBody": "ยินดีรับรายงานบั๊กและความคิดเห็นที่หน้า Ko-fi",
    "customColor": "สีที่กำหนดเอง (HEX)",
    "dataDescription": "บันทึกข้อมูลการเรียนและการตั้งค่าแอปเป็นไฟล์ JSON ใช้ย้ายข้อมูลไปอุปกรณ์อื่นหรือเก็บสำรองได้",
    "dataManagement": "จัดการข้อมูล",
    "decks": "ชุด",
    "export": "บันทึกข้อมูลสำรอง JSON",
    "exportError": "สำรองข้อมูลล้มเหลว โปรดลองอีกครั้ง",
    "exportLoginRequired": "ต้องเข้าสู่ระบบเพื่อสร้างข้อมูลสำรอง",
    "exportSuccess": "ดาวน์โหลดไฟล์สำรองแล้ว",
    "fast": "เร็ว 1.5×",
    "folders": "โฟลเดอร์",
    "howTo": "วิธีใช้",
    "howToBody": "เลือกชุดและแตะโหมดเรียน นำเข้าคำของคุณด้วย CSV หรือ JSON และสำรองข้อมูลได้ทุกเมื่อจากข้อมูล",
    "language": "ภาษา",
    "languageDescription": "ตั้งค่าภาษาแสดงผลของแอปและภาษาที่เรียนแยกกันได้",
    "languageNote": "※ ภาษาแสดงผลจะมีผลกับหน้าที่รองรับหลังบันทึก ภาษาที่เรียนใช้สำหรับเสียงแฟลชการ์ดด้วย",
    "languageSearch": "ค้นหาภาษา",
    "littleMoments": "Little Moments",
    "littleMomentsNotRestored": "ไม่มีข้อมูล · ไม่ได้กู้คืน",
    "loginChecking": "กำลังตรวจสอบสถานะเข้าสู่ระบบ...",
    "loginRequired": "ต้องเข้าสู่ระบบเพื่อสำรองหรือกู้คืนข้อมูล",
    "materials": "สื่อการเรียน",
    "noData": "ไม่มีข้อมูล",
    "presets": {
      "blue": "น้ำเงิน",
      "lavender": "ลาเวนเดอร์",
      "monochrome": "โมโนโครม",
      "sage": "เสจ"
    },
    "previewVoice": "ฟังเสียงตัวอย่าง",
    "processing": "กำลังประมวลผลข้อมูล โปรดรอ...",
    "restore": "กู้คืนจากไฟล์ JSON",
    "restoreError": "กู้คืนล้มเหลว",
    "restoreLoginRequired": "ต้องเข้าสู่ระบบเพื่อกู้คืนข้อมูล",
    "restoreNote": "※ การกู้คืนจะไม่ลบข้อมูลเดิมทั้งหมด ข้อมูลที่ ID ตรงกันจะอัปเดต ส่วนข้อมูลที่ไม่อยู่ในสำรองจะยังอยู่",
    "restoreResult": "ผลการกู้คืน",
    "restoreSuccess": "กู้คืนเสร็จ โหลดหน้าใหม่เพื่อแสดงข้อมูลที่กู้คืน",
    "restored": "กู้คืนแล้ว",
    "save": "บันทึกการตั้งค่า",
    "saveError": "บันทึกการตั้งค่าไม่ได้ โปรดตรวจสอบการตั้งค่าพื้นที่จัดเก็บของเบราว์เซอร์",
    "saved": "บันทึกการตั้งค่าแล้ว",
    "slow": "ช้า 0.5×",
    "speechRate": "ความเร็วการพูด",
    "standard": "ปกติ 1.0×",
    "studyLanguage": "ภาษาที่เรียน (ใช้สำหรับเสียงด้วย)",
    "studyLanguages": {
      "chineseSimplified": "จีน (ตัวย่อ)",
      "chineseTraditional": "จีน (ตัวเต็ม)",
      "english": "อังกฤษ",
      "german": "เยอรมัน",
      "italian": "อิตาลี",
      "korean": "เกาหลี",
      "spanish": "สเปน"
    },
    "supportBook": "ดอกไม้หนึ่งดอก",
    "supportFree": "จำนวนใดก็ได้",
    "supportLead": "ไม่มีโฆษณา ฟรีทั้งหมด หากชอบ การสนับสนุนเท่าราคากาแฟหนึ่งแก้วมีความหมายมาก",
    "supportSmall": "สนับสนุนเล็กน้อย",
    "supportTitle": "สนับสนุน",
    "supportWorld": "ช่อดอกไม้",
    "tasks": "งาน",
    "terms": "เงื่อนไขการใช้",
    "termsBody": "แอปนี้ให้บริการฟรี โปรดสำรองข้อมูลการเรียนเอง อย่าเผยแพร่หรือแจกจ่ายรายการคำจากหนังสือเรียน การสนับสนุนเป็นไปโดยสมัครใจและคืนเงินไม่ได้",
    "title": "การตั้งค่า",
    "voiceUnsupported": "เบราว์เซอร์นี้ไม่รองรับการอ่านออกเสียง",
    "warnings": "คำเตือน",
    "words": "คำ"
  },
  "vi": {
    "appLanguage": "Ngôn ngữ hiển thị ứng dụng",
    "appearance": "Giao diện",
    "appearanceDescription": "Màu nhấn của ứng dụng",
    "audio": "Thẻ ghi nhớ & Âm thanh",
    "audioDescription": "Điều chỉnh cài đặt chuyển văn bản thành giọng nói.",
    "autoRead": "Đọc tự động",
    "autoReadDescription": "Tự động đọc thẻ khi chuyển thẻ trong lúc học.",
    "browserData": "Dữ liệu bộ nhớ trình duyệt",
    "calendar": "Lịch",
    "colorPicker": "Bộ chọn màu",
    "confirmRestore": "Bạn có muốn khôi phục dữ liệu từ tệp sao lưu này không?\n\nDữ liệu trùng ID sẽ được cập nhật.\nDữ liệu hiện có không có trong bản sao lưu sẽ không bị xóa.\n\nChúng tôi khuyên sao lưu dữ liệu hiện tại trước khi khôi phục.",
    "contact": "Liên hệ",
    "contactBody": "Báo lỗi và góp ý được chào đón trên trang Ko-fi.",
    "customColor": "Màu tùy chỉnh (HEX)",
    "dataDescription": "Lưu dữ liệu học và cài đặt ứng dụng thành tệp JSON. Dùng để chuyển dữ liệu sang thiết bị khác hoặc giữ bản sao lưu.",
    "dataManagement": "Quản lý dữ liệu",
    "decks": "Bộ",
    "export": "Lưu bản sao lưu JSON",
    "exportError": "Sao lưu thất bại. Vui lòng thử lại.",
    "exportLoginRequired": "Bạn phải đăng nhập để tạo bản sao lưu.",
    "exportSuccess": "Đã tải tệp sao lưu.",
    "fast": "Nhanh 1.5×",
    "folders": "Thư mục",
    "howTo": "Cách dùng",
    "howToBody": "Chọn bộ và chạm chế độ học. Nhập từ của bạn bằng CSV hoặc JSON, sao lưu bất cứ lúc nào từ Dữ liệu.",
    "language": "Ngôn ngữ",
    "languageDescription": "Bạn có thể đặt ngôn ngữ hiển thị ứng dụng và ngôn ngữ học riêng.",
    "languageNote": "※ Ngôn ngữ hiển thị áp dụng cho các trang được hỗ trợ sau khi lưu. Ngôn ngữ học cũng dùng cho giọng đọc thẻ.",
    "languageSearch": "Tìm ngôn ngữ",
    "littleMoments": "Little Moments",
    "littleMomentsNotRestored": "Không có dữ liệu · chưa khôi phục",
    "loginChecking": "Đang kiểm tra trạng thái đăng nhập...",
    "loginRequired": "Bạn phải đăng nhập để sao lưu hoặc khôi phục dữ liệu.",
    "materials": "Tài liệu",
    "noData": "Không có dữ liệu",
    "presets": {
      "blue": "Xanh dương",
      "lavender": "Oải hương",
      "monochrome": "Đơn sắc",
      "sage": "Xanh xô thơm"
    },
    "previewVoice": "Nghe thử giọng",
    "processing": "Đang xử lý dữ liệu. Vui lòng chờ...",
    "restore": "Khôi phục từ tệp JSON",
    "restoreError": "Khôi phục thất bại.",
    "restoreLoginRequired": "Bạn phải đăng nhập để khôi phục dữ liệu.",
    "restoreNote": "※ Khôi phục không xóa toàn bộ dữ liệu hiện có. Dữ liệu trùng ID sẽ được cập nhật, dữ liệu không có trong bản sao lưu vẫn giữ nguyên.",
    "restoreResult": "Kết quả khôi phục",
    "restoreSuccess": "Khôi phục hoàn tất. Tải lại trang để hiển thị dữ liệu đã khôi phục.",
    "restored": "Đã khôi phục",
    "save": "Lưu cài đặt",
    "saveError": "Không thể lưu cài đặt. Vui lòng kiểm tra cài đặt bộ nhớ của trình duyệt.",
    "saved": "Đã lưu cài đặt",
    "slow": "Chậm 0.5×",
    "speechRate": "Tốc độ nói",
    "standard": "Thường 1.0×",
    "studyLanguage": "Ngôn ngữ học (cũng dùng cho giọng nói)",
    "studyLanguages": {
      "chineseSimplified": "Tiếng Trung (giản thể)",
      "chineseTraditional": "Tiếng Trung (phồn thể)",
      "english": "Tiếng Anh",
      "german": "Tiếng Đức",
      "italian": "Tiếng Ý",
      "korean": "Tiếng Hàn",
      "spanish": "Tiếng Tây Ban Nha"
    },
    "supportBook": "Một bông hoa",
    "supportFree": "Số tiền tùy ý",
    "supportLead": "Không quảng cáo, hoàn toàn miễn phí. Nếu bạn thích, ủng hộ bằng giá một ly cà phê rất có ý nghĩa.",
    "supportSmall": "Ủng hộ nhỏ",
    "supportTitle": "Ủng hộ",
    "supportWorld": "Một bó hoa",
    "tasks": "Nhiệm vụ",
    "terms": "Điều khoản sử dụng",
    "termsBody": "Ứng dụng này được cung cấp miễn phí. Vui lòng tự sao lưu dữ liệu học. Không đăng hoặc phát hành lại danh sách từ trong sách giáo khoa. Ủng hộ là tự nguyện và không hoàn lại.",
    "title": "Cài đặt",
    "voiceUnsupported": "Trình duyệt này không hỗ trợ chuyển văn bản thành giọng nói.",
    "warnings": "Cảnh báo",
    "words": "Từ"
  },
  "ms": {
    "title": "Tetapan",
    "appearance": "Rupa",
    "appearanceDescription": "Warna aksen aplikasi",
    "presets": {
      "sage": "Sage",
      "blue": "Biru",
      "lavender": "Lavender",
      "monochrome": "Monokrom"
    },
    "customColor": "Warna tersuai (HEX)",
    "colorPicker": "Pemilih warna",
    "audio": "Kad Imbas & Audio",
    "audioDescription": "Laraskan tetapan teks-ke-pertuturan.",
    "autoRead": "Bacaan automatik",
    "autoReadDescription": "Baca kad dengan kuat secara automatik apabila bertukar kad semasa belajar.",
    "speechRate": "Kadar pertuturan",
    "slow": "Perlahan 0.5×",
    "standard": "Biasa 1.0×",
    "fast": "Laju 1.5×",
    "previewVoice": "Pratonton suara",
    "voiceUnsupported": "Pelayar ini tidak menyokong teks-ke-pertuturan.",
    "language": "Bahasa",
    "languageDescription": "Anda boleh menetapkan bahasa paparan aplikasi dan bahasa pembelajaran secara berasingan.",
    "appLanguage": "Bahasa paparan aplikasi",
    "studyLanguage": "Bahasa pembelajaran (juga untuk pertuturan)",
    "studyLanguages": {
      "german": "Jerman",
      "spanish": "Sepanyol",
      "chineseSimplified": "Cina (Ringkas)",
      "chineseTraditional": "Cina (Tradisional)",
      "korean": "Korea",
      "italian": "Itali",
      "english": "Inggeris"
    },
    "languageNote": "※ Bahasa paparan digunakan pada halaman yang disokong selepas disimpan. Bahasa pembelajaran juga digunakan untuk pertuturan kad imbas.",
    "dataManagement": "Pengurusan data",
    "dataDescription": "Simpan data pembelajaran dan tetapan aplikasi sebagai fail JSON. Anda boleh menggunakannya untuk memindahkan data ke peranti lain atau menyimpan sandaran.",
    "export": "Simpan sandaran JSON",
    "restore": "Pulihkan daripada fail JSON",
    "restoreNote": "※ Pemulihan tidak memadam semua data sedia ada. Data dengan ID yang sepadan akan dikemas kini, manakala data yang tidak termasuk dalam sandaran akan kekal.",
    "loginChecking": "Menyemak status log masuk...",
    "loginRequired": "Anda mesti log masuk untuk membuat sandaran atau memulihkan data.",
    "exportLoginRequired": "Anda mesti log masuk untuk membuat sandaran.",
    "restoreLoginRequired": "Anda mesti log masuk untuk memulihkan data.",
    "processing": "Memproses data. Sila tunggu...",
    "exportSuccess": "Fail sandaran telah dimuat turun.",
    "exportError": "Sandaran gagal. Sila cuba lagi.",
    "restoreSuccess": "Pemulihan selesai. Muat semula halaman untuk memaparkan data yang dipulihkan.",
    "restoreError": "Pemulihan gagal.",
    "confirmRestore": "Adakah anda mahu memulihkan data daripada fail sandaran ini?\n\nData dengan ID yang sepadan akan dikemas kini.\nData sedia ada yang tidak termasuk dalam sandaran tidak akan dipadam.\n\nKami mengesyorkan anda membuat sandaran data semasa sebelum memulihkan.",
    "saveError": "Tidak dapat menyimpan tetapan. Sila semak tetapan storan pelayar anda.",
    "saved": "Tetapan disimpan",
    "save": "Simpan tetapan",
    "restoreResult": "Hasil pemulihan",
    "decks": "Dek",
    "folders": "Folder",
    "words": "Perkataan",
    "materials": "Bahan",
    "tasks": "Tugasan",
    "calendar": "Kalendar",
    "restored": "Dipulihkan",
    "noData": "Tiada data",
    "littleMoments": "Little Moments",
    "littleMomentsNotRestored": "Tiada data · tidak dipulihkan",
    "browserData": "Data storan pelayar",
    "warnings": "Amaran",
    "supportTitle": "Sokongan",
    "supportLead": "Tiada iklan, percuma sepenuhnya. Jika anda suka, sokongan seharga secawan kopi amat bermakna.",
    "supportSmall": "Sokongan kecil",
    "supportBook": "Sekuntum bunga",
    "supportWorld": "Sejambak bunga",
    "supportFree": "Sebarang jumlah",
    "howTo": "Cara menggunakan",
    "howToBody": "Pilih dek dan ketik mod pembelajaran. Import perkataan anda sendiri dengan CSV atau JSON, dan buat sandaran bila-bila masa daripada Data.",
    "contact": "Hubungi",
    "contactBody": "Laporan pepijat dan maklum balas dialu-alukan di halaman Ko-fi.",
    "terms": "Syarat penggunaan",
    "termsBody": "Aplikasi ini disediakan secara percuma. Sila buat sandaran data pembelajaran anda sendiri. Jangan terbitkan atau edarkan semula senarai perkataan buku teks. Sokongan adalah sukarela dan tidak boleh dikembalikan.",
    "languageSearch": "Cari bahasa"
  },
  "fil": {
    "title": "Mga Setting",
    "appearance": "Hitsura",
    "appearanceDescription": "Kulay ng accent ng app",
    "presets": {
      "sage": "Sage",
      "blue": "Asul",
      "lavender": "Lavender",
      "monochrome": "Monochrome"
    },
    "customColor": "Custom na kulay (HEX)",
    "colorPicker": "Tagapili ng kulay",
    "audio": "Flashcard at Audio",
    "audioDescription": "Ayusin ang mga setting ng text-to-speech.",
    "autoRead": "Awtomatikong pagbabasa",
    "autoReadDescription": "Awtomatikong basahin nang malakas ang mga card kapag nagpapalit ng card habang nag-aaral.",
    "speechRate": "Bilis ng pagsasalita",
    "slow": "Mabagal 0.5×",
    "standard": "Normal 1.0×",
    "fast": "Mabilis 1.5×",
    "previewVoice": "I-preview ang boses",
    "voiceUnsupported": "Hindi sinusuportahan ng browser na ito ang text-to-speech.",
    "language": "Wika",
    "languageDescription": "Maaari mong itakda nang hiwalay ang wika ng display ng app at ang wikang pinag-aaralan mo.",
    "appLanguage": "Wika ng display ng app",
    "studyLanguage": "Wikang pinag-aaralan (ginagamit din sa pagsasalita)",
    "studyLanguages": {
      "german": "Aleman",
      "spanish": "Espanyol",
      "chineseSimplified": "Tsino (Pinasimple)",
      "chineseTraditional": "Tsino (Tradisyonal)",
      "korean": "Koreano",
      "italian": "Italyano",
      "english": "Ingles"
    },
    "languageNote": "※ Ilalapat ang wika ng display sa mga suportadong pahina pagkatapos i-save. Ginagamit din ang wikang pinag-aaralan para sa pagsasalita ng flashcard.",
    "dataManagement": "Pamamahala ng data",
    "dataDescription": "I-save ang data ng pag-aaral at mga setting ng app bilang JSON file. Magagamit mo ito para ilipat ang data sa ibang device o magtago ng backup.",
    "export": "I-save ang JSON backup",
    "restore": "I-restore mula sa JSON file",
    "restoreNote": "※ Hindi binubura ng pag-restore ang lahat ng kasalukuyang data. Ia-update ang data na may katugmang ID, at mananatili ang data na hindi kasama sa backup.",
    "loginChecking": "Sinusuri ang katayuan ng pag-log in...",
    "loginRequired": "Kailangan mong mag-log in para mag-backup o mag-restore ng data.",
    "exportLoginRequired": "Kailangan mong mag-log in para gumawa ng backup.",
    "restoreLoginRequired": "Kailangan mong mag-log in para mag-restore ng data.",
    "processing": "Pinoproseso ang data. Pakihintay...",
    "exportSuccess": "Na-download na ang backup file.",
    "exportError": "Nabigo ang backup. Pakisubukan muli.",
    "restoreSuccess": "Tapos na ang pag-restore. I-reload ang pahina para ipakita ang na-restore na data.",
    "restoreError": "Nabigo ang pag-restore.",
    "confirmRestore": "Gusto mo bang i-restore ang data mula sa backup file na ito?\n\nIa-update ang data na may katugmang ID.\nHindi buburahin ang kasalukuyang data na hindi kasama sa backup.\n\nInirerekomenda naming i-backup muna ang kasalukuyang data bago mag-restore.",
    "saveError": "Hindi ma-save ang mga setting. Pakisuri ang mga setting ng storage ng browser mo.",
    "saved": "Na-save ang mga setting",
    "save": "I-save ang mga setting",
    "restoreResult": "Resulta ng pag-restore",
    "decks": "Mga deck",
    "folders": "Mga folder",
    "words": "Mga salita",
    "materials": "Mga materyal",
    "tasks": "Mga gawain",
    "calendar": "Kalendaryo",
    "restored": "Na-restore",
    "noData": "Walang data",
    "littleMoments": "Little Moments",
    "littleMomentsNotRestored": "Walang data · hindi na-restore",
    "browserData": "Data ng storage ng browser",
    "warnings": "Mga babala",
    "supportTitle": "Suporta",
    "supportLead": "Walang ads, lubos na libre. Kung gusto mo ito, malaking bagay ang suportang kasinghalaga ng isang kape.",
    "supportSmall": "Maliit na suporta",
    "supportBook": "Isang bulaklak",
    "supportWorld": "Isang bouquet",
    "supportFree": "Anumang halaga",
    "howTo": "Paano gamitin",
    "howToBody": "Pumili ng deck at i-tap ang isang study mode. I-import ang sarili mong mga salita gamit ang CSV o JSON, at mag-backup anumang oras mula sa Data.",
    "contact": "Makipag-ugnayan",
    "contactBody": "Malugod na tinatanggap ang mga ulat ng bug at feedback sa pahina ng Ko-fi.",
    "terms": "Mga tuntunin ng paggamit",
    "termsBody": "Libre ang app na ito. Pakibackup ang sarili mong data ng pag-aaral. Huwag ilathala o ipamahagi muli ang mga listahan ng salita mula sa textbook. Boluntaryo ang suporta at hindi na maibabalik.",
    "languageSearch": "Maghanap ng wika"
  },
  "yo": {
    "title": "Ètò",
    "appearance": "Ìrísí",
    "appearanceDescription": "Àwọ̀ àkọ́kọ́ app",
    "presets": {
      "sage": "Sage",
      "blue": "Búlúù",
      "lavender": "Lavender",
      "monochrome": "Àwọ̀ kan"
    },
    "customColor": "Àwọ̀ àdáni (HEX)",
    "colorPicker": "Olùyàn àwọ̀",
    "audio": "Káàdì ìkọ́ni àti Ohùn",
    "audioDescription": "Ṣàtúnṣe ètò ìyípadà ọ̀rọ̀ sí ohùn.",
    "autoRead": "Kíkà fúnra rẹ̀",
    "autoReadDescription": "Ka káàdì sókè fúnra rẹ̀ nígbà tí o bá ń yí káàdì padà nígbà ẹ̀kọ́.",
    "speechRate": "Ìyára ìsọ̀rọ̀",
    "slow": "Lọ́ra 0.5×",
    "standard": "Dédé 1.0×",
    "fast": "Yára 1.5×",
    "previewVoice": "Gbọ́ ohùn náà ṣáájú",
    "voiceUnsupported": "Browser yìí kò ṣe àtìlẹ́yìn ìyípadà ọ̀rọ̀ sí ohùn.",
    "language": "Èdè",
    "languageDescription": "O lè ṣètò èdè ìfihàn app àti èdè ẹ̀kọ́ rẹ lọ́tọ̀ọ̀tọ̀.",
    "appLanguage": "Èdè ìfihàn app",
    "studyLanguage": "Èdè ẹ̀kọ́ (a tún ń lò ó fún ìsọ̀rọ̀)",
    "studyLanguages": {
      "german": "Jámánì",
      "spanish": "Sípáníìṣì",
      "chineseSimplified": "Ṣáínà (Ìrọrùn)",
      "chineseTraditional": "Ṣáínà (Àṣà)",
      "korean": "Kòríà",
      "italian": "Ítálì",
      "english": "Gẹ̀ẹ́sì"
    },
    "languageNote": "※ A ó lo èdè ìfihàn lórí àwọn ojú-ìwé tó ní àtìlẹ́yìn lẹ́yìn ìfipamọ́. A tún ń lo èdè ẹ̀kọ́ fún ìsọ̀rọ̀ káàdì ìkọ́ni.",
    "dataManagement": "Ìṣàkóso dátà",
    "dataDescription": "Fi dátà ẹ̀kọ́ rẹ àti ètò app pamọ́ gẹ́gẹ́ bí fáìlì JSON. O lè lò ó láti gbé dátà rẹ lọ sí ẹ̀rọ mìíràn tàbí láti fi àfipamọ́ pamọ́.",
    "export": "Fi àfipamọ́ JSON pamọ́",
    "restore": "Mú padà láti inú fáìlì JSON",
    "restoreNote": "※ Ìmúpadà kò pa gbogbo dátà tó wà tẹ́lẹ̀ rẹ́. A ó ṣe àtúnṣe dátà tó ní ID tó báramu, dátà tí kò sí nínú àfipamọ́ yóò sì wà.",
    "loginChecking": "Ó ń ṣàyẹ̀wò ipò ìwọlé...",
    "loginRequired": "O gbọ́dọ̀ wọlé láti ṣe àfipamọ́ tàbí láti mú dátà padà.",
    "exportLoginRequired": "O gbọ́dọ̀ wọlé láti ṣe àfipamọ́.",
    "restoreLoginRequired": "O gbọ́dọ̀ wọlé láti mú dátà padà.",
    "processing": "Ó ń ṣàtúnṣe dátà. Jọ̀wọ́ dúró...",
    "exportSuccess": "A ti gba fáìlì àfipamọ́ sílẹ̀.",
    "exportError": "Àfipamọ́ kùnà. Jọ̀wọ́ tún gbìyànjú.",
    "restoreSuccess": "Ìmúpadà parí. Tún ojú-ìwé náà gbé wọlé láti fi dátà tí a mú padà hàn.",
    "restoreError": "Ìmúpadà kùnà.",
    "confirmRestore": "Ṣé o fẹ́ mú dátà padà láti inú fáìlì àfipamọ́ yìí?\n\nA ó ṣe àtúnṣe dátà tó ní ID tó báramu.\nA kò ní pa dátà tó wà tẹ́lẹ̀ tí kò sí nínú àfipamọ́ rẹ́.\n\nA gbà ọ́ nímọ̀ràn láti ṣe àfipamọ́ dátà rẹ lọ́wọ́lọ́wọ́ ṣáájú ìmúpadà.",
    "saveError": "Kò lè fi ètò pamọ́. Jọ̀wọ́ ṣàyẹ̀wò ètò ìpamọ́ browser rẹ.",
    "saved": "A ti fi ètò pamọ́",
    "save": "Fi ètò pamọ́",
    "restoreResult": "Àbájáde ìmúpadà",
    "decks": "Àwọn ìdìpọ̀",
    "folders": "Àwọn fódà",
    "words": "Àwọn ọ̀rọ̀",
    "materials": "Àwọn ohun èlò",
    "tasks": "Àwọn iṣẹ́",
    "calendar": "Kàlẹ́ńdà",
    "restored": "A ti mú padà",
    "noData": "Kò sí dátà",
    "littleMoments": "Little Moments",
    "littleMomentsNotRestored": "Kò sí dátà · a kò mú padà",
    "browserData": "Dátà ìpamọ́ browser",
    "warnings": "Àwọn ìkìlọ̀",
    "supportTitle": "Àtìlẹ́yìn",
    "supportLead": "Kò sí ìpolówó, ó jẹ́ ọ̀fẹ́ pátápátá. Bí o bá fẹ́ràn rẹ̀, àtìlẹ́yìn tó tó iye kọfí kan ṣe pàtàkì gan-an.",
    "supportSmall": "Àtìlẹ́yìn kékeré",
    "supportBook": "Òdòdó kan",
    "supportWorld": "Àkójọ òdòdó",
    "supportFree": "Iye èyíkéyìí",
    "howTo": "Bí a ṣe ń lò ó",
    "howToBody": "Yan ìdìpọ̀ kan kí o sì tẹ ọ̀nà ẹ̀kọ́ kan. Gbé àwọn ọ̀rọ̀ tìrẹ wọlé pẹ̀lú CSV tàbí JSON, kí o sì ṣe àfipamọ́ nígbàkígbà láti Dátà.",
    "contact": "Kàn sí wa",
    "contactBody": "A gba ìròyìn àṣìṣe àti èrò ní ojú-ìwé Ko-fi.",
    "terms": "Àwọn òfin ìlò",
    "termsBody": "A pèsè app yìí ní ọ̀fẹ́. Jọ̀wọ́ ṣe àfipamọ́ dátà ẹ̀kọ́ rẹ fúnra rẹ. Má ṣe tẹ̀ jáde tàbí pín àkójọ ọ̀rọ̀ ìwé ẹ̀kọ́. Àtìlẹ́yìn jẹ́ ìfẹ́ inú ẹni, a kò sì lè dá owó padà.",
    "languageSearch": "Wá èdè"
  },
  "ha": {
    "title": "Saituna",
    "appearance": "Kamanni",
    "appearanceDescription": "Launin app",
    "presets": {
      "sage": "Sage",
      "blue": "Shuɗi",
      "lavender": "Lavender",
      "monochrome": "Launi ɗaya"
    },
    "customColor": "Launi na musamman (HEX)",
    "colorPicker": "Mai zaɓin launi",
    "audio": "Katin Koyo da Sauti",
    "audioDescription": "Daidaita saitunan rubutu-zuwa-murya.",
    "autoRead": "Karatu ta atomatik",
    "autoReadDescription": "Karanta katuna da ƙarfi ta atomatik lokacin canza kati yayin karatu.",
    "speechRate": "Gudun magana",
    "slow": "A hankali 0.5×",
    "standard": "Na yau da kullun 1.0×",
    "fast": "Da sauri 1.5×",
    "previewVoice": "Gwada murya",
    "voiceUnsupported": "Wannan browser ba ya goyi bayan rubutu-zuwa-murya.",
    "language": "Harshe",
    "languageDescription": "Za ka iya saita harshen nunin app da harshen karatun ka daban-daban.",
    "appLanguage": "Harshen nunin app",
    "studyLanguage": "Harshen karatu (ana amfani da shi don magana kuma)",
    "studyLanguages": {
      "german": "Jamusanci",
      "spanish": "Sifaniyanci",
      "chineseSimplified": "Sinanci (Sauƙaƙe)",
      "chineseTraditional": "Sinanci (Na gargajiya)",
      "korean": "Koriyanci",
      "italian": "Italiyanci",
      "english": "Turanci"
    },
    "languageNote": "※ Za a yi amfani da harshen nuni a shafukan da ake goyi baya bayan ajiyewa. Ana kuma amfani da harshen karatu don maganar katin koyo.",
    "dataManagement": "Gudanar da bayanai",
    "dataDescription": "Ajiye bayanan karatun ka da saitunan app a matsayin fayil ɗin JSON. Za ka iya amfani da shi don canja bayanan ka zuwa wata na'ura ko ajiye kwafi.",
    "export": "Ajiye kwafin JSON",
    "restore": "Mayar daga fayil ɗin JSON",
    "restoreNote": "※ Mayarwa ba ya share duk bayanan da ke akwai. Za a sabunta bayanan da ID ɗinsu ya yi daidai, yayin da bayanan da ba su cikin kwafin za su ci gaba da kasancewa.",
    "loginChecking": "Ana duba yanayin shiga...",
    "loginRequired": "Dole ne ka shiga don yin kwafi ko mayar da bayanai.",
    "exportLoginRequired": "Dole ne ka shiga don ƙirƙirar kwafi.",
    "restoreLoginRequired": "Dole ne ka shiga don mayar da bayanai.",
    "processing": "Ana sarrafa bayanai. Da fatan jira...",
    "exportSuccess": "An sauke fayil ɗin kwafin.",
    "exportError": "Kwafin ya gaza. Da fatan a sake gwadawa.",
    "restoreSuccess": "An gama mayarwa. Sake loda shafin don nuna bayanan da aka mayar.",
    "restoreError": "Mayarwa ya gaza.",
    "confirmRestore": "Kana so ka mayar da bayanan daga wannan fayil ɗin kwafi?\n\nZa a sabunta bayanan da ID ɗinsu ya yi daidai.\nBa za a share bayanan da ke akwai waɗanda ba su cikin kwafin ba.\n\nMuna ba da shawarar ka yi kwafin bayanan ka na yanzu kafin mayarwa.",
    "saveError": "Ba a iya ajiye saituna ba. Da fatan duba saitunan ajiyar browser ɗinka.",
    "saved": "An ajiye saituna",
    "save": "Ajiye saituna",
    "restoreResult": "Sakamakon mayarwa",
    "decks": "Kundin",
    "folders": "Manyan fayiloli",
    "words": "Kalmomi",
    "materials": "Kayayyakin koyo",
    "tasks": "Ayyuka",
    "calendar": "Kalanda",
    "restored": "An mayar",
    "noData": "Babu bayanai",
    "littleMoments": "Little Moments",
    "littleMomentsNotRestored": "Babu bayanai · ba a mayar ba",
    "browserData": "Bayanan ajiyar browser",
    "warnings": "Gargaɗi",
    "supportTitle": "Tallafi",
    "supportLead": "Babu tallace-tallace, kyauta ne gaba ɗaya. Idan ka so shi, tallafin da ya kai farashin kofi ɗaya yana da ma'ana sosai.",
    "supportSmall": "Ƙaramin tallafi",
    "supportBook": "Fure ɗaya",
    "supportWorld": "Ɗaukar furanni",
    "supportFree": "Duk adadin",
    "howTo": "Yadda ake amfani",
    "howToBody": "Zaɓi kundi sannan taɓa yanayin karatu. Shigo da kalmominka da CSV ko JSON, kuma yi kwafi a kowane lokaci daga Bayanai.",
    "contact": "Tuntuɓa",
    "contactBody": "Ana maraba da rahoton kurakurai da ra'ayoyi a shafin Ko-fi.",
    "terms": "Sharuɗɗan amfani",
    "termsBody": "Ana bayar da wannan app kyauta. Da fatan ka yi kwafin bayanan karatun ka da kanka. Kada ka buga ko sake rarraba jerin kalmomin littafin koyo. Tallafi na son rai ne kuma ba za a mayar da kuɗi ba.",
    "languageSearch": "Nemo harsuna"
  },
  "sw": {
    "title": "Mipangilio",
    "appearance": "Mwonekano",
    "appearanceDescription": "Rangi kuu ya programu",
    "presets": {
      "sage": "Sage",
      "blue": "Bluu",
      "lavender": "Lavender",
      "monochrome": "Rangi moja"
    },
    "customColor": "Rangi maalum (HEX)",
    "colorPicker": "Kichagua rangi",
    "audio": "Kadi za Kujifunza na Sauti",
    "audioDescription": "Rekebisha mipangilio ya maandishi-kwa-usemi.",
    "autoRead": "Usomaji wa kiotomatiki",
    "autoReadDescription": "Soma kadi kwa sauti kiotomatiki unapobadilisha kadi wakati wa kusoma.",
    "speechRate": "Kasi ya usemi",
    "slow": "Polepole 0.5×",
    "standard": "Kawaida 1.0×",
    "fast": "Haraka 1.5×",
    "previewVoice": "Sikiliza sauti",
    "voiceUnsupported": "Kivinjari hiki hakitumii maandishi-kwa-usemi.",
    "language": "Lugha",
    "languageDescription": "Unaweza kuweka lugha ya kuonyesha ya programu na lugha yako ya kujifunza kando kando.",
    "appLanguage": "Lugha ya kuonyesha ya programu",
    "studyLanguage": "Lugha ya kujifunza (pia hutumika kwa usemi)",
    "studyLanguages": {
      "german": "Kijerumani",
      "spanish": "Kihispania",
      "chineseSimplified": "Kichina (Kilichorahisishwa)",
      "chineseTraditional": "Kichina (Cha Jadi)",
      "korean": "Kikorea",
      "italian": "Kiitaliano",
      "english": "Kiingereza"
    },
    "languageNote": "※ Lugha ya kuonyesha itatumika kwenye kurasa zinazotumika baada ya kuhifadhi. Lugha ya kujifunza pia hutumika kwa usemi wa kadi za kujifunza.",
    "dataManagement": "Usimamizi wa data",
    "dataDescription": "Hifadhi data yako ya kujifunza na mipangilio ya programu kama faili ya JSON. Unaweza kuitumia kuhamisha data yako kwenye kifaa kingine au kuweka nakala.",
    "export": "Hifadhi nakala ya JSON",
    "restore": "Rejesha kutoka faili ya JSON",
    "restoreNote": "※ Kurejesha hakufuti data yote iliyopo. Data yenye vitambulisho vinavyolingana itasasishwa, huku data isiyojumuishwa kwenye nakala ikibaki.",
    "loginChecking": "Inakagua hali ya kuingia...",
    "loginRequired": "Lazima uingie ili kuhifadhi nakala au kurejesha data.",
    "exportLoginRequired": "Lazima uingie ili kuunda nakala.",
    "restoreLoginRequired": "Lazima uingie ili kurejesha data.",
    "processing": "Inachakata data. Tafadhali subiri...",
    "exportSuccess": "Faili ya nakala imepakuliwa.",
    "exportError": "Nakala imeshindwa. Tafadhali jaribu tena.",
    "restoreSuccess": "Kurejesha kumekamilika. Pakia ukurasa upya ili kuonyesha data iliyorejeshwa.",
    "restoreError": "Kurejesha kumeshindwa.",
    "confirmRestore": "Je, ungependa kurejesha data kutoka faili hii ya nakala?\n\nData yenye vitambulisho vinavyolingana itasasishwa.\nData iliyopo isiyojumuishwa kwenye nakala haitafutwa.\n\nTunapendekeza uhifadhi nakala ya data yako ya sasa kabla ya kurejesha.",
    "saveError": "Haikuweza kuhifadhi mipangilio. Tafadhali kagua mipangilio ya hifadhi ya kivinjari chako.",
    "saved": "Mipangilio imehifadhiwa",
    "save": "Hifadhi mipangilio",
    "restoreResult": "Matokeo ya kurejesha",
    "decks": "Seti",
    "folders": "Folda",
    "words": "Maneno",
    "materials": "Nyenzo",
    "tasks": "Kazi",
    "calendar": "Kalenda",
    "restored": "Imerejeshwa",
    "noData": "Hakuna data",
    "littleMoments": "Little Moments",
    "littleMomentsNotRestored": "Hakuna data · haijarejeshwa",
    "browserData": "Data ya hifadhi ya kivinjari",
    "warnings": "Maonyo",
    "supportTitle": "Usaidizi",
    "supportLead": "Hakuna matangazo, ni bure kabisa. Ukiipenda, usaidizi wa bei ya kahawa moja una maana kubwa.",
    "supportSmall": "Usaidizi mdogo",
    "supportBook": "Ua moja",
    "supportWorld": "Shada la maua",
    "supportFree": "Kiasi chochote",
    "howTo": "Jinsi ya kutumia",
    "howToBody": "Chagua seti na gusa hali ya kusoma. Ingiza maneno yako mwenyewe kwa CSV au JSON, na hifadhi nakala wakati wowote kutoka Data.",
    "contact": "Wasiliana",
    "contactBody": "Ripoti za hitilafu na maoni yanakaribishwa kwenye ukurasa wa Ko-fi.",
    "terms": "Masharti ya matumizi",
    "termsBody": "Programu hii hutolewa bure. Tafadhali hifadhi nakala ya data yako ya kujifunza mwenyewe. Usichapishe wala kusambaza tena orodha za maneno za vitabu vya kiada. Usaidizi ni wa hiari na haurejeshwi.",
    "languageSearch": "Tafuta lugha"
  },
} as const;

const voiceSamples: Record<string, string> = {
  "de-DE": "Hallo! Lass uns lernen.",
  "es-ES": "¡Hola! Vamos a aprender.",
  "zh-CN": "你好，欢迎学习。",
  "zh-TW": "你好，歡迎學習。",
  "ko-KR": "안녕하세요. 함께 공부해요.",
  "it-IT": "Ciao! Impariamo insieme.",
  "en-US": "Hello! Let's learn together.",
};

export default function SettingsPage() {
  const [themeColor, setThemeColor] = useState("#718675");
  const [customColor, setCustomColor] = useState("#718675");
  const [autoRead, setAutoRead] = useState(true);
  const [speechRate, setSpeechRate] = useState(1.0);
  const [appLanguage, setAppLanguage] = useState<AppLanguage>("ja");
  const [studyLanguage, setStudyLanguage] = useState("de-DE");
  const [saved, setSaved] = useState(false);
  const [langQuery, setLangQuery] = useState("");

  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [backupLoading, setBackupLoading] = useState(false);
  const [backupMessage, setBackupMessage] = useState("");
  const [backupError, setBackupError] = useState("");
  const [restoreResult, setRestoreResult] =
    useState<RestoreResult | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const langListRef = useRef<HTMLDivElement>(null);
  const selectedLangRef = useRef<HTMLButtonElement>(null);

  // Keep the selected language pill visible inside the scroll area.
  useEffect(() => {
    const list = langListRef.current;
    const selected = selectedLangRef.current;
    if (!list || !selected || langQuery) return;
    const top = selected.offsetTop - list.offsetTop;
    if (top < list.scrollTop || top + selected.offsetHeight > list.scrollTop + list.clientHeight) {
      list.scrollTop = top - list.clientHeight / 2 + selected.offsetHeight / 2;
    }
  }, [appLanguage, langQuery]);

  const t = translations[appLanguage];

  useEffect(() => {
    if (window.location.hash === "#support") {
      document.getElementById("support")?.scrollIntoView({ behavior: "smooth" });
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthLoading(false);
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const read = (key: string, fallback: string) => {
      try {
        return window.localStorage.getItem(key) ?? fallback;
      } catch {
        return fallback;
      }
    };

    const color = read("anki-theme-color", "#718675");

    if (/^#[0-9a-fA-F]{6}$/.test(color)) {
      setThemeColor(color);
      setCustomColor(color);
    }

    setAutoRead(read("anki-auto-read", "true") === "true");

    const rate = Number(read("anki-speech-rate", "1.0"));

    if (
      Number.isFinite(rate) &&
      rate >= 0.5 &&
      Math.round((rate - 0.5) / 0.25) ===
        (rate - 0.5) / 0.25
    ) {
      // 旧上限2.0で保存された値は新しい上限1.5に丸める
      setSpeechRate(Math.min(rate, 1.5));
    }

    const storedAppLanguage = read("anki-app-language", "ja");

    const validAppLanguage = appLanguages.some(
      (item) => item.value === storedAppLanguage
    );

    setAppLanguage(
      validAppLanguage
        ? (storedAppLanguage as AppLanguage)
        : "ja"
    );

    const storedStudyLanguage = read(
      "anki-study-language",
      "de-DE"
    );

    const validStudyLanguage = studyLanguages.some(
      (item) => item.value === storedStudyLanguage
    );

    setStudyLanguage(
      validStudyLanguage ? storedStudyLanguage : "de-DE"
    );
  }, []);

  function saveSettings() {
    try {
      localStorage.setItem("anki-theme-color", themeColor);
      localStorage.setItem("anki-custom-color", themeColor);
      localStorage.setItem("anki-auto-read", String(autoRead));
      localStorage.setItem("anki-speech-rate", String(speechRate));
      localStorage.setItem("anki-app-language", appLanguage);
      localStorage.setItem("anki-study-language", studyLanguage);

      document.documentElement.style.setProperty(
        "--anki-theme-color",
        themeColor
      );

      window.dispatchEvent(new Event("anki-language-change"));

      setSaved(true);
    } catch {
      setSaved(false);
      alert(t.saveError);
    }
  }

  async function handleExportBackup() {
    if (!user) {
      setBackupError(t.exportLoginRequired);
      return;
    }

    setBackupLoading(true);
    setBackupMessage("");
    setBackupError("");
    setRestoreResult(null);

    try {
      await exportBackup(user);
      setBackupMessage(t.exportSuccess);
    } catch (error) {
      console.error(error);
      setBackupError(t.exportError);
    } finally {
      setBackupLoading(false);
    }
  }

  function handleSelectRestore() {
    fileInputRef.current?.click();
  }

  async function handleRestoreFile(
    event: ChangeEvent<HTMLInputElement>
  ) {
    const file = event.target.files?.[0];

    event.target.value = "";

    if (!file) return;

    if (!user) {
      setBackupError(t.restoreLoginRequired);
      return;
    }

    const confirmed = window.confirm(t.confirmRestore);

    if (!confirmed) return;

    setBackupLoading(true);
    setBackupMessage("");
    setBackupError("");
    setRestoreResult(null);

    try {
      const result = await restoreBackup(file, user);

      setRestoreResult(result);
      setBackupMessage(t.restoreSuccess);
    } catch (error) {
      console.error(error);
      setBackupError(
        error instanceof Error ? error.message : t.restoreError
      );
    } finally {
      setBackupLoading(false);
    }
  }

  function previewVoice() {
    if (!("speechSynthesis" in window)) {
      alert(t.voiceUnsupported);
      return;
    }

    window.speechSynthesis.cancel();

    const sample =
      voiceSamples[studyLanguage] ?? voiceSamples["en-US"];

    const utterance = new SpeechSynthesisUtterance(sample);
    utterance.rate = speechRate;
    utterance.lang = studyLanguage;

    window.speechSynthesis.speak(utterance);
  }

  const inputStyle = {
    width: "100%",
    boxSizing: "border-box" as const,
    border: "1px solid #DADDD6",
    borderRadius: "10px",
    padding: "11px 12px",
    background: "#FFFFFF",
    color: "#252824",
    fontSize: "14px",
  };

  const cardStyle = {
    background: "#FFFFFF",
    border: "1px solid #E8E9E5",
    borderRadius: "16px",
    padding: "22px",
  };

  return (
    <main
      style={{
        minHeight: "100vh",
        background: "#F7F7F5",
        color: "#252824",
        padding: "28px 18px 56px",
        fontFamily:
          '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
      }}
    >
      <div style={{ maxWidth: "760px", margin: "0 auto" }}>
        <header style={{ marginBottom: "26px" }}>
          <p
            style={{
              color: "#718675",
              fontSize: "11px",
              fontWeight: 700,
              letterSpacing: "2px",
              margin: "0 0 8px",
            }}
          >
            PERSONALIZE YOUR STUDY
          </p>

          <h1
            style={{
              fontSize: "clamp(28px, 5vw, 36px)",
              letterSpacing: "-1.2px",
              margin: 0,
            }}
          >
            {t.title}
          </h1>
        </header>

        <div style={{ display: "grid", gap: "16px" }}>
          {/* Appearance */}
          <section style={cardStyle}>
            <h2 style={{ fontSize: "16px", margin: "0 0 5px" }}>
              {t.appearance}
            </h2>

            <p
              style={{
                color: "#858780",
                fontSize: "13px",
                margin: "0 0 18px",
              }}
            >
              {t.appearanceDescription}
            </p>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(6, 1fr)",
                gap: "10px",
                justifyItems: "center",
              }}
            >
              {presets.map((preset) => {
                const active =
                  themeColor.toUpperCase() === preset.color;
                const presetName =
                  preset.name in t.presets
                    ? t.presets[preset.name as keyof typeof t.presets]
                    : preset.color;

                return (
                  <button
                    key={preset.color}
                    type="button"
                    title={presetName}
                    aria-label={presetName}
                    onClick={() => {
                      setThemeColor(preset.color);
                      setCustomColor(preset.color);
                      setSaved(false);
                    }}
                    aria-pressed={active}
                    style={{
                      width: "44px",
                      height: "44px",
                      borderRadius: "50%",
                      background: preset.color,
                      border: active
                        ? "3px solid #FFFFFF"
                        : "2px solid #E8E9E5",
                      boxShadow: active
                        ? `0 0 0 3px ${preset.color}`
                        : "none",
                      cursor: "pointer",
                      color: "#FFFFFF",
                      fontSize: "16px",
                      fontWeight: 700,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      padding: 0,
                    }}
                  >
                    {active ? "✓" : ""}
                  </button>
                );
              })}
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr",
                gap: "10px",
                marginTop: "18px",
              }}
            >
              <label style={{ fontSize: "13px", fontWeight: 600 }}>
                {t.customColor}

                <input
                  value={customColor}
                  onChange={(event) => {
                    const value = event.target.value;
                    setCustomColor(value);

                    if (/^#[0-9a-fA-F]{6}$/.test(value)) {
                      setThemeColor(value.toUpperCase());
                      setSaved(false);
                    }
                  }}
                  style={{
                    ...inputStyle,
                    marginTop: "8px",
                    fontFamily: "monospace",
                  }}
                />
              </label>

              <input
                aria-label={t.colorPicker}
                type="color"
                value={
                  /^#[0-9a-fA-F]{6}$/.test(customColor)
                    ? customColor
                    : themeColor
                }
                onChange={(event) => {
                  setCustomColor(event.target.value.toUpperCase());
                  setThemeColor(event.target.value.toUpperCase());
                  setSaved(false);
                }}
                style={{
                  width: "100%",
                  height: "48px",
                  padding: "3px",
                  border: "1px solid #DADDD6",
                  borderRadius: "12px",
                  background:
                    "linear-gradient(90deg, #E86A6A, #E8B04B, #7FB069, #4B9E9E, #5B7DA3, #8B7DB8, #C48A9A)",
                  cursor: "pointer",
                }}
              />
            </div>

            <div
              style={{
                marginTop: "14px",
                height: "8px",
                borderRadius: "99px",
                background: `linear-gradient(90deg, ${themeColor}, #FFFFFF)`,
              }}
            />
          </section>

          {/* Audio */}
          <section style={cardStyle}>
            <h2 style={{ fontSize: "16px", margin: "0 0 5px" }}>
              {t.audio}
            </h2>

            <p
              style={{
                color: "#858780",
                fontSize: "13px",
                margin: "0 0 18px",
              }}
            >
              {t.audioDescription}
            </p>

            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: "16px",
              }}
            >
              <div>
                <div style={{ fontSize: "14px", fontWeight: 650 }}>
                  {t.autoRead}
                </div>

                <div
                  style={{
                    color: "#858780",
                    fontSize: "12px",
                    marginTop: "4px",
                  }}
                >
                  {t.autoReadDescription}
                </div>
              </div>

              <button
                type="button"
                role="switch"
                aria-label={t.autoRead}
                aria-checked={autoRead}
                onClick={() => {
                  setAutoRead(!autoRead);
                  setSaved(false);
                }}
                style={{
                  width: "52px",
                  height: "30px",
                  border: 0,
                  borderRadius: "99px",
                  padding: "3px",
                  background: autoRead ? "#718675" : "#C9CCC6",
                  cursor: "pointer",
                  display: "flex",
                  justifyContent: autoRead ? "flex-end" : "flex-start",
                  alignItems: "center",
                  flexShrink: 0,
                }}
              >
                <span
                  style={{
                    width: "24px",
                    height: "24px",
                    background: "#FFFFFF",
                    borderRadius: "50%",
                    boxShadow: "0 1px 4px #0002",
                  }}
                />
              </button>
            </div>

            <div style={{ marginTop: "24px" }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: "10px",
                }}
              >
                <label
                  htmlFor="speech-rate"
                  style={{ fontSize: "14px", fontWeight: 650 }}
                >
                  {t.speechRate}
                </label>

                <span
                  style={{
                    fontSize: "14px",
                    fontWeight: 700,
                    color: "#5E7562",
                  }}
                >
                  {speechRate.toFixed(2).replace(/0$/, "")}×
                </span>
              </div>

              <input
                id="speech-rate"
                type="range"
                min="0.5"
                max="1.5"
                step="0.25"
                value={speechRate}
                onChange={(event) => {
                  setSpeechRate(Number(event.target.value));
                  setSaved(false);
                }}
                style={{ width: "100%", accentColor: "#718675" }}
              />

              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  color: "#858780",
                  fontSize: "11px",
                }}
              >
                <span>{t.slow}</span>
                <span>{t.standard}</span>
                <span>{t.fast}</span>
              </div>

              <button
                type="button"
                onClick={previewVoice}
                style={{
                  marginTop: "14px",
                  padding: "9px 13px",
                  border: "1px solid #DDE3DA",
                  borderRadius: "10px",
                  background: "#F7F9F5",
                  color: "#435747",
                  cursor: "pointer",
                  fontWeight: 600,
                }}
              >
                {t.previewVoice}
              </button>
            </div>
          </section>

          {/* Language */}
          <section style={cardStyle}>
            <h2 style={{ fontSize: "16px", margin: "0 0 5px" }}>
              {t.language}
            </h2>

            <p
              style={{
                color: "#858780",
                fontSize: "13px",
                margin: "0 0 18px",
              }}
            >
              {t.languageDescription}
            </p>

            <label
              style={{
                display: "block",
                fontSize: "13px",
                fontWeight: 600,
                marginBottom: "16px",
              }}
            >
              {t.appLanguage}

              <input
                type="search"
                value={langQuery}
                onChange={(event) => setLangQuery(event.target.value)}
                placeholder={`🔍 ${t.languageSearch}`}
                style={{
                  ...inputStyle,
                  display: "block",
                  marginTop: "8px",
                  boxSizing: "border-box",
                  borderRadius: "999px",
                  padding: "11px 16px",
                  background: "#FAF6F0",
                  border: "1px solid #E7DCD2",
                  outline: "none",
                }}
              />
              <style>{`
                .lang-scroll::-webkit-scrollbar { width: 10px; }
                .lang-scroll::-webkit-scrollbar-track { background: #F1E6DC; border-radius: 999px; }
                .lang-scroll::-webkit-scrollbar-thumb { background: #C9A3B5; border-radius: 999px; border: 2px solid #FAF6F0; }
              `}</style>
              <div
                ref={langListRef}
                className="lang-scroll"
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fill, minmax(128px, 1fr))",
                  gap: "8px",
                  maxHeight: "240px",
                  overflowY: "scroll",
                  overscrollBehavior: "contain",
                  marginTop: "10px",
                  padding: "10px",
                  background: "#FAF6F0",
                  border: "1px solid #EFE4DA",
                  borderRadius: "18px",
                  scrollbarWidth: "thin",
                  scrollbarColor: "#C9A3B5 #F1E6DC",
                }}
              >
                {appLanguages
                  .filter(
                    (language) =>
                      !langQuery ||
                      language.label
                        .toLowerCase()
                        .includes(langQuery.toLowerCase()) ||
                      language.value
                        .toLowerCase()
                        .includes(langQuery.toLowerCase())
                  )
                  .map((language) => (
                    <button
                      key={language.value}
                      ref={appLanguage === language.value ? selectedLangRef : undefined}
                      type="button"
                      aria-pressed={appLanguage === language.value}
                      onClick={() => {
                        setAppLanguage(language.value);
                        setSaved(false);
                        // サイドバーやホームにも保存ボタンを待たず即時反映する
                        try {
                          localStorage.setItem(
                            "anki-app-language",
                            language.value
                          );
                          window.dispatchEvent(
                            new Event("anki-language-change")
                          );
                        } catch {}
                      }}
                      style={{
                        padding: "10px 8px",
                        borderRadius: "999px",
                        border:
                          appLanguage === language.value
                            ? "1px solid #8A5A72"
                            : "1px solid #E7DCD2",
                        background:
                          appLanguage === language.value
                            ? "#8A5A72"
                            : "#FFFFFF",
                        color:
                          appLanguage === language.value
                            ? "#FFFFFF"
                            : "#4A3F45",
                        boxShadow:
                          appLanguage === language.value
                            ? "0 4px 14px rgba(138, 90, 114, 0.35)"
                            : "0 1px 3px rgba(90, 70, 80, 0.06)",
                        transition: "all 0.15s ease",
                        fontSize: "13px",
                        fontWeight:
                          appLanguage === language.value ? 700 : 500,
                        cursor: "pointer",
                        minHeight: "44px",
                      }}
                    >
                      {language.label}
                    </button>
                  ))}
              </div>
            </label>

            <label style={{ display: "block", fontSize: "13px", fontWeight: 600 }}>
              {t.studyLanguage}

              <select
                value={studyLanguage}
                onChange={(event) => {
                  setStudyLanguage(event.target.value);
                  setSaved(false);
                }}
                style={{
                  ...inputStyle,
                  display: "block",
                  marginTop: "8px",
                }}
              >
                {studyLanguages.map((language) => (
                  <option key={language.value} value={language.value}>
                    {t.studyLanguages[language.key]}
                  </option>
                ))}
              </select>
            </label>

            <p
              style={{
                color: "#858780",
                fontSize: "12px",
                lineHeight: 1.6,
                margin: "12px 0 0",
              }}
            >
              {t.languageNote}
            </p>
          </section>

          {/* Data management */}
          <section style={cardStyle}>
            <h2 style={{ fontSize: "16px", margin: "0 0 5px" }}>
              {t.dataManagement}
            </h2>

            <p
              style={{
                color: "#858780",
                fontSize: "13px",
                lineHeight: 1.7,
                margin: "0 0 20px",
              }}
            >
              {t.dataDescription}
            </p>

            <div
              style={{
                display: "grid",
                gap: "12px",
                gridTemplateColumns:
                  "repeat(auto-fit, minmax(200px, 1fr))",
              }}
            >
              <button
                type="button"
                onClick={handleExportBackup}
                disabled={backupLoading || authLoading || !user}
                style={{
                  padding: "13px 16px",
                  border: "1px solid #DDE3DA",
                  borderRadius: "11px",
                  background: "#F3F6F1",
                  color: "#435747",
                  fontSize: "14px",
                  fontWeight: 650,
                  cursor:
                    backupLoading || !user ? "not-allowed" : "pointer",
                  opacity: backupLoading || !user ? 0.5 : 1,
                }}
              >
                {t.export}
              </button>

              <button
                type="button"
                onClick={handleSelectRestore}
                disabled={backupLoading || authLoading || !user}
                style={{
                  padding: "13px 16px",
                  border: "1px solid #DADDD6",
                  borderRadius: "11px",
                  background: "#FFFFFF",
                  color: "#30352F",
                  fontSize: "14px",
                  fontWeight: 650,
                  cursor:
                    backupLoading || !user ? "not-allowed" : "pointer",
                  opacity: backupLoading || !user ? 0.5 : 1,
                }}
              >
                {t.restore}
              </button>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleRestoreFile}
              style={{ display: "none" }}
            />

            <p
              style={{
                color: "#858780",
                fontSize: "12px",
                lineHeight: 1.7,
                margin: "16px 0 0",
              }}
            >
              {t.restoreNote}
            </p>

            {authLoading && (
              <p style={{ fontSize: "13px", color: "#858780" }}>
                {t.loginChecking}
              </p>
            )}

            {!authLoading && !user && (
              <p style={{ fontSize: "13px", color: "#A45B50" }}>
                {t.loginRequired}
              </p>
            )}

            {backupLoading && (
              <p style={{ fontSize: "13px", color: "#68756A" }}>
                {t.processing}
              </p>
            )}

            {backupMessage && (
              <p
                role="status"
                style={{
                  color: "#52735A",
                  fontSize: "13px",
                  lineHeight: 1.7,
                  marginTop: "16px",
                }}
              >
                {backupMessage}
              </p>
            )}

            {backupError && (
              <p
                role="alert"
                style={{
                  color: "#B04D43",
                  fontSize: "13px",
                  lineHeight: 1.7,
                  marginTop: "16px",
                }}
              >
                {backupError}
              </p>
            )}

            {restoreResult && (
              <div
                style={{
                  marginTop: "16px",
                  padding: "14px",
                  borderRadius: "10px",
                  background: "#F7F8F5",
                  fontSize: "13px",
                  lineHeight: 1.9,
                }}
              >
                <strong>{t.restoreResult}</strong>

                <div>{t.decks}: {restoreResult.decks}</div>
                <div>{t.folders}: {restoreResult.folders}</div>
                <div>{t.words}: {restoreResult.words}</div>
                <div>{t.materials}: {restoreResult.materials}</div>
                <div>{t.tasks}: {restoreResult.tasks}</div>

                <div>
                  {t.calendar}:{" "}
                  {restoreResult.calendarData ? t.restored : t.noData}
                </div>

                <div>
                  {t.littleMoments}:{" "}
                  {restoreResult.littleMoments
                    ? t.restored
                    : t.littleMomentsNotRestored}
                </div>

                <div>
                  {t.browserData}: {restoreResult.localStorage}
                </div>

                {restoreResult.warnings.length > 0 && (
                  <div style={{ marginTop: "10px", color: "#A45B50" }}>
                    <strong>{t.warnings}</strong>

                    {restoreResult.warnings.map((warning, index) => (
                      <p key={index} style={{ margin: "5px 0" }}>
                        ・{warning}
                      </p>
                    ))}
                  </div>
                )}
              </div>
            )}
          </section>

          {/* Support */}
          <section id="support" style={{ ...cardStyle, scrollMarginTop: "16px" }}>
            <h2 style={{ fontSize: "16px", margin: "0 0 5px" }}>
              ☕ {t.supportTitle}
            </h2>
            <p style={{ fontSize: "13px", color: "#68756A", lineHeight: 1.7, margin: "0 0 14px" }}>
              {t.supportLead}
            </p>
            <div style={{ display: "grid", gap: "8px" }}>
              {[
                { icon: "🌱", label: t.supportSmall, amount: "$1" },
                { icon: "🌹", label: t.supportBook, amount: "$3" },
                { icon: "💐", label: t.supportWorld, amount: "$5" },
                { icon: "☕", label: t.supportFree, amount: "" },
              ].map((item) => (
                <a
                  key={item.label}
                  href="https://ko-fi.com/ankivocab"
                  target="_blank"
                  rel="noreferrer"
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "12px",
                    minHeight: "48px",
                    padding: "8px 14px",
                    border: "1px solid #E8E9E5",
                    borderRadius: "12px",
                    background: "#FAF6F0",
                    color: "#252824",
                    textDecoration: "none",
                    fontSize: "14px",
                  }}
                >
                  <span style={{ fontSize: "20px" }}>{item.icon}</span>
                  <span style={{ flex: 1 }}>{item.label}</span>
                  {item.amount && <strong>{item.amount}</strong>}
                </a>
              ))}
            </div>
            <div style={{ marginTop: "18px", display: "grid", gap: "14px" }}>
              <div>
                <h3 style={{ fontSize: "14px", margin: "0 0 4px" }}>{t.contact}</h3>
                <p style={{ fontSize: "13px", color: "#68756A", lineHeight: 1.7, margin: 0 }}>
                  {t.contactBody}{" "}
                  <a href="https://ko-fi.com/ankivocab" target="_blank" rel="noreferrer" style={{ color: "#718675", fontWeight: 600 }}>
                    Ko-fi
                  </a>
                </p>
              </div>
              <div>
                <h3 style={{ fontSize: "14px", margin: "0 0 4px" }}>{t.terms}</h3>
                <p style={{ fontSize: "13px", color: "#68756A", lineHeight: 1.7, margin: 0 }}>{t.termsBody}</p>
              </div>
            </div>
          </section>

          {/* Save */}
          <div
            style={{
              display: "flex",
              justifyContent: "flex-end",
              alignItems: "center",
              gap: "14px",
              flexWrap: "wrap",
            }}
          >
            {saved && (
              <span
                role="status"
                style={{
                  color: "#52735A",
                  fontSize: "13px",
                  fontWeight: 600,
                }}
              >
                {t.saved}
              </span>
            )}

            <button
              type="button"
              onClick={saveSettings}
              style={{
                padding: "12px 20px",
                border: 0,
                borderRadius: "11px",
                background: "#252824",
                color: "#FFFFFF",
                fontSize: "14px",
                fontWeight: 650,
                cursor: "pointer",
              }}
            >
              {t.save}
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}

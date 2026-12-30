"use client";

// Muse単語アプリ（個人用「単語暗記」）と同じ見た目・機能に書き換えた単語学習ホーム。
// Firestoreの既存データ形式（decks / folders / studyRecords）はそのまま使う。

import { useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";
import { onAuthStateChanged, type User } from "firebase/auth";
import { useLanguage } from "@/app/component/AppLanguage";
import { auth, db } from "@/lib/firebase";
import { collection, deleteDoc, doc, getDocs, setDoc, writeBatch } from "firebase/firestore";

type Folder = { id: string; name: string; order?: number };
type LearningStatus = "weak" | "vague" | "learned" | "perfect" | "unlearned";
type Card = {
  id: string; front: string; pinyin: string; japanese: string;
  example: string; exampleJapanese: string;
  reviewCount?: number; correctCount?: number; incorrectCount?: number;
  normalIncorrectCount?: number; quickIncorrectCount?: number;
  correctStreak?: number; lastReviewedAt?: number;
  lastResult?: "correct" | "incorrect"; learningStatus?: LearningStatus;
  nextReviewAt?: number | null;
};
type Deck = {
  name: string; language: string; cards: Card[];
  folderId: string | null; coverImageUrl?: string; order?: number;
};
type StudyRecord = {
  id: string; date: string; time?: string; startedAt?: number;
  deckName: string; answered: number; correct: number; incorrect: number;
  duration: number; analyticsMode?: "normal" | "quick";
  analyticsScope?: "all" | "mistakes" | "other"; activeAnswerSeconds?: number;
};
type ImportWord = {
  word?: string; front?: string; pronunciation?: string; pinyin?: string;
  meaning?: string; japanese?: string; example?: string;
  exampleMeaning?: string; exampleJapanese?: string;
  reviews?: number; reviewCount?: number; correctCount?: number;
  wrongCount?: number; incorrectCount?: number;
  lastRating?: string | null; learningStatus?: string;
  dueAt?: number | string | null; nextReviewAt?: number | null;
  lastReviewedAt?: number; collocation?: string; register?: string;
  americanSpelling?: string;
};
type ImportDeck = {
  name: string; language?: string; languageCode?: string;
  folderId?: string | null; coverImageUrl?: string; words: ImportWord[];
};
type ReplacePlan = { decks: Deck[]; sourceDecks: number; sourceWords: number; renamed: string[]; split: string[]; skipped: string[]; emptySkipped: number };
type BackupData = { decks: Deck[]; folders: Folder[]; studyRecords: StudyRecord[]; settings: Record<string, string>; version: number };
type Mode = "50" | "unlimited" | "round" | "weak";
type Format = "choice" | "card" | "audio";
type View = "home" | "deck" | "study" | "result";

const languageOptions: [string, string][] = [
  ["en-US", "英語"], ["zh-CN", "中国語（簡体字）"], ["zh-TW", "中国語（繁体字）"],
  ["de-DE", "ドイツ語"], ["es-ES", "スペイン語"], ["it-IT", "イタリア語"],
  ["ja-JP", "日本語"], ["ko-KR", "韓国語"], ["nl-NL", "オランダ語"],
  ["da-DK", "デンマーク語"], ["fr-FR", "フランス語"],
  ["pt-PT", "ポルトガル語（ヨーロッパ）"], ["pt-BR", "ポルトガル語（ブラジル）"],
  ["vi-VN", "ベトナム語"], ["sv-SE", "スウェーデン語"], ["nb-NO", "ノルウェー語"],
  ["id-ID", "インドネシア語"], ["tr-TR", "トルコ語"], ["pl-PL", "ポーランド語"],
  ["ru-RU", "ロシア語"], ["el-GR", "ギリシャ語"], ["th-TH", "タイ語"],
  ["cs-CZ", "チェコ語"], ["ro-RO", "ルーマニア語"], ["hi-IN", "ヒンディー語"],
  ["ar-SA", "アラビア語"], ["is-IS", "アイスランド語"], ["ca-ES", "カタルーニャ語"],
  ["la", "ラテン語"],
];
const languageLabelJa = (code: string) =>
  languageOptions.find(([c]) => c === code)?.[1] ?? code;

// ---- UI文言（12言語） ----
const L = {
  ja: { settings:"設定", record:"学習記録", today:"今日", cardsUnit:"枚", streak:"連続", daysUnit:"日", accuracy:"正答率", wordDecks:"単語デッキ", all:"全", decksUnit:"デッキ", total:"合計", wordsUnit:"語", newDeck:"新しいデッキ", jsonDownload:"全デッキJSONダウンロード", addLanguage:"言語を追加", reorder:"並べ替え", done:"完了", studiedToday:"今日学習済み", notStudied:"未学習", memorization:"暗記率", review:"復習", newCards:"新規", learned:"覚えた", mistakeWait:"間違い復習待ち", remaining:"残り", untilFinish:"終了まで", approx:"約", provisional:"暫定", back:"戻る", sec50:"50秒", unlimited:"無制限", round:"一周", weakRetry:"苦手だけ再挑戦", choice4:"4択", cardFormat:"暗記カード", audioOnly:"音から", tapReveal:"タップして答えを見る", knew:"覚えてた", didntKnow:"覚えてない", quit:"やめる", correct:"正解", incorrect:"不正解", result:"学習完了", studyTime:"学習時間", xpGained:"獲得XP", level:"レベル", home:"ホーム", again:"もう一度", csvImport:"CSVをまとめて取り込む", destination:"取り込み先", newDeckPerFile:"新しいデッキを作る（ファイルごと）", deckLanguage:"取り込むデッキの言語", chooseCsv:"CSVファイルを選ぶ（複数可）", doImport:"一括で取り込む", replaceTitle:"単語を全部置き換え（JSON）", backup:"① 現在のバックアップを保存", chooseJson:"② JSONファイルを選ぶ", executeReplace:"置き換えを実行", confirmCheck:"内容を確認しました", tagline:"単語学習が死ぬほど嫌いな10言語学習者が作ったアプリ", loading:"読み込み中…", loginNeeded:"ログインするとデッキが表示されます", rename:"名前変更", deleteDeck:"デッキを削除", create:"作成", cancel:"キャンセル", deckName:"デッキ名", noDecks:"まだデッキがありません", noWeak:"苦手な単語はまだありません", search:"デッキを検索", listen:"聞く", nextBlock:"次はここ", weakWords:"苦手単語", dataManage:"データ管理", jsonAddTitle:"JSONを追加取り込み", dupPolicy:"同じ名前のデッキ", dupRename:"言語名を付けて改名", dupSkip:"スキップ", executeAdd:"追加する", csvExportDeck:"このデッキをCSVで保存", csvExportAll:"全デッキCSV保存", fullBackupBtn:"完全バックアップを保存", restoreTitle:"バックアップから復元", chooseBackupFile:"バックアップファイルを選ぶ", executeRestore:"復元する", lastBackup:"最後のバックアップ", noBackupYet:"まだバックアップしていません", autoBackupStep:"① 現在の完全バックアップを自動保存", recordsUnit:"件の記録", skipped:"スキップ", errInvalidJson:"JSONとして読めません", errBadFormat:"形式が違います", errNoValidDecks:"有効なデッキがありません", errBadVersion:"対応していないバージョンです", partialError:"途中で失敗しました。もう一度押すと続きから再試行できます", retryBtn:"再試行", emptySkipped:"空デッキを除外" , support:"応援・サポート" },
  en: { settings:"Settings", record:"Study record", today:"Today", cardsUnit:" cards", streak:"Streak", daysUnit:" days", accuracy:"Accuracy", wordDecks:"Word decks", all:"", decksUnit:" decks", total:"Total", wordsUnit:" words", newDeck:"New deck", jsonDownload:"Download all decks (JSON)", addLanguage:"Add language", reorder:"Reorder", done:"Done", studiedToday:"Studied today", notStudied:"Not studied", memorization:"Memorized", review:"Review", newCards:"New", learned:"Learned", mistakeWait:"Mistakes waiting", remaining:"Remaining", untilFinish:"to finish", approx:"~", provisional:"estimate", back:"Back", sec50:"50 sec", unlimited:"Unlimited", round:"One round", weakRetry:"Weak only", choice4:"4 choices", cardFormat:"Flashcard", audioOnly:"Audio only", tapReveal:"Tap to reveal", knew:"I knew it", didntKnow:"I didn't", quit:"Quit", correct:"Correct", incorrect:"Incorrect", result:"Session complete", studyTime:"Study time", xpGained:"XP earned", level:"Level", home:"Home", again:"Again", csvImport:"Import CSV files", destination:"Destination", newDeckPerFile:"New deck per file", deckLanguage:"Deck language", chooseCsv:"Choose CSV files", doImport:"Import all", replaceTitle:"Replace all words (JSON)", backup:"1. Save current backup", chooseJson:"2. Choose JSON file", executeReplace:"Replace", confirmCheck:"I checked the contents", tagline:"Made by a 10-language learner who absolutely hates memorizing words", loading:"Loading…", loginNeeded:"Log in to see your decks", rename:"Rename", deleteDeck:"Delete deck", create:"Create", cancel:"Cancel", deckName:"Deck name", noDecks:"No decks yet", noWeak:"No weak words yet", search:"Search decks", listen:"Listen", nextBlock:"Next", weakWords:"Weak words", dataManage:"Data", jsonAddTitle:"Add decks from JSON", dupPolicy:"Same-name decks", dupRename:"Rename with language", dupSkip:"Skip", executeAdd:"Add", csvExportDeck:"Save this deck as CSV", csvExportAll:"Save all decks as CSV", fullBackupBtn:"Save full backup", restoreTitle:"Restore from backup", chooseBackupFile:"Choose backup file", executeRestore:"Restore", lastBackup:"Last backup", noBackupYet:"No backup yet", autoBackupStep:"1. Auto-save current full backup", recordsUnit:" records", skipped:"Skipped", errInvalidJson:"Not valid JSON", errBadFormat:"Wrong format", errNoValidDecks:"No valid decks", errBadVersion:"Unsupported version", partialError:"Failed partway. Press again to retry.", retryBtn:"Retry", emptySkipped:"empty decks excluded" , support:"Support" },
  "zh-CN": { settings:"设置", record:"学习记录", today:"今日", cardsUnit:"张", streak:"连续", daysUnit:"天", accuracy:"正确率", wordDecks:"单词牌组", all:"共", decksUnit:"个牌组", total:"合计", wordsUnit:"词", newDeck:"新建牌组", jsonDownload:"下载全部牌组JSON", addLanguage:"添加语言", reorder:"排序", done:"完成", studiedToday:"今日已学", notStudied:"未学习", memorization:"记忆率", review:"复习", newCards:"新词", learned:"已记住", mistakeWait:"错词待复习", remaining:"剩余", untilFinish:"预计完成", approx:"约", provisional:"暂定", back:"返回", sec50:"50秒", unlimited:"无限制", round:"一轮", weakRetry:"只练弱项", choice4:"四选一", cardFormat:"记忆卡片", audioOnly:"听音", tapReveal:"点击查看答案", knew:"记住了", didntKnow:"没记住", quit:"退出", correct:"答对", incorrect:"答错", result:"学习完成", studyTime:"学习时间", xpGained:"获得XP", level:"等级", home:"首页", again:"再来一次", csvImport:"批量导入CSV", destination:"导入目标", newDeckPerFile:"新建牌组（每个文件一个）", deckLanguage:"牌组语言", chooseCsv:"选择CSV文件（可多选）", doImport:"批量导入", replaceTitle:"全部替换单词（JSON）", backup:"① 保存当前备份", chooseJson:"② 选择JSON文件", executeReplace:"执行替换", confirmCheck:"已确认内容", tagline:"由一位极其讨厌背单词的10语言学习者制作", loading:"加载中…", loginNeeded:"登录后显示牌组", rename:"重命名", deleteDeck:"删除牌组", create:"创建", cancel:"取消", deckName:"牌组名称", noDecks:"还没有牌组", noWeak:"还没有弱项单词", search:"搜索牌组", listen:"听", nextBlock:"下一个", weakWords:"弱项单词", dataManage:"数据管理", jsonAddTitle:"从JSON添加牌组", dupPolicy:"同名牌组", dupRename:"加上语言名改名", dupSkip:"跳过", executeAdd:"添加", csvExportDeck:"将此牌组保存为CSV", csvExportAll:"全部牌组保存为CSV", fullBackupBtn:"保存完整备份", restoreTitle:"从备份恢复", chooseBackupFile:"选择备份文件", executeRestore:"恢复", lastBackup:"上次备份", noBackupYet:"尚未备份", autoBackupStep:"① 自动保存当前完整备份", recordsUnit:"条记录", skipped:"跳过", errInvalidJson:"无法读取JSON", errBadFormat:"格式不正确", errNoValidDecks:"没有有效的牌组", errBadVersion:"不支持的版本", partialError:"中途失败。再按一次可重试。", retryBtn:"重试", emptySkipped:"已排除空牌组" , support:"支持" },
  "zh-TW": { settings:"設定", record:"學習紀錄", today:"今日", cardsUnit:"張", streak:"連續", daysUnit:"天", accuracy:"答對率", wordDecks:"單字牌組", all:"共", decksUnit:"個牌組", total:"合計", wordsUnit:"詞", newDeck:"新增牌組", jsonDownload:"下載全部牌組JSON", addLanguage:"新增語言", reorder:"排序", done:"完成", studiedToday:"今日已學", notStudied:"未學習", memorization:"記憶率", review:"複習", newCards:"新詞", learned:"已記住", mistakeWait:"錯詞待複習", remaining:"剩餘", untilFinish:"預計完成", approx:"約", provisional:"暫定", back:"返回", sec50:"50秒", unlimited:"無限制", round:"一輪", weakRetry:"只練弱項", choice4:"四選一", cardFormat:"記憶卡片", audioOnly:"聽音", tapReveal:"點擊查看答案", knew:"記住了", didntKnow:"沒記住", quit:"離開", correct:"答對", incorrect:"答錯", result:"學習完成", studyTime:"學習時間", xpGained:"獲得XP", level:"等級", home:"首頁", again:"再來一次", csvImport:"批次匯入CSV", destination:"匯入目標", newDeckPerFile:"新增牌組（每個檔案一個）", deckLanguage:"牌組語言", chooseCsv:"選擇CSV檔案（可多選）", doImport:"批次匯入", replaceTitle:"全部替換單字（JSON）", backup:"① 儲存目前備份", chooseJson:"② 選擇JSON檔案", executeReplace:"執行替換", confirmCheck:"已確認內容", tagline:"由一位極其討厭背單字的10語言學習者製作", loading:"載入中…", loginNeeded:"登入後顯示牌組", rename:"重新命名", deleteDeck:"刪除牌組", create:"建立", cancel:"取消", deckName:"牌組名稱", noDecks:"還沒有牌組", noWeak:"還沒有弱項單字", search:"搜尋牌組", listen:"聽", nextBlock:"下一個", weakWords:"弱項單字", dataManage:"資料管理", jsonAddTitle:"從JSON新增牌組", dupPolicy:"同名牌組", dupRename:"加上語言名改名", dupSkip:"略過", executeAdd:"新增", csvExportDeck:"將此牌組儲存為CSV", csvExportAll:"全部牌組儲存為CSV", fullBackupBtn:"儲存完整備份", restoreTitle:"從備份還原", chooseBackupFile:"選擇備份檔案", executeRestore:"還原", lastBackup:"上次備份", noBackupYet:"尚未備份", autoBackupStep:"① 自動儲存目前完整備份", recordsUnit:"筆紀錄", skipped:"略過", errInvalidJson:"無法讀取JSON", errBadFormat:"格式不正確", errNoValidDecks:"沒有有效的牌組", errBadVersion:"不支援的版本", partialError:"中途失敗。再按一次可重試。", retryBtn:"重試", emptySkipped:"已排除空牌組" , support:"支持" },
  ko: { settings:"설정", record:"학습 기록", today:"오늘", cardsUnit:"장", streak:"연속", daysUnit:"일", accuracy:"정답률", wordDecks:"단어 덱", all:"전체", decksUnit:"덱", total:"합계", wordsUnit:"단어", newDeck:"새 덱", jsonDownload:"전체 덱 JSON 다운로드", addLanguage:"언어 추가", reorder:"순서 변경", done:"완료", studiedToday:"오늘 학습함", notStudied:"미학습", memorization:"암기율", review:"복습", newCards:"신규", learned:"외움", mistakeWait:"오답 복습 대기", remaining:"남음", untilFinish:"종료까지", approx:"약", provisional:"잠정", back:"뒤로", sec50:"50초", unlimited:"무제한", round:"한 바퀴", weakRetry:"약한 것만 재도전", choice4:"4지선다", cardFormat:"암기 카드", audioOnly:"소리로", tapReveal:"탭해서 답 보기", knew:"알고 있었음", didntKnow:"몰랐음", quit:"그만하기", correct:"정답", incorrect:"오답", result:"학습 완료", studyTime:"학습 시간", xpGained:"획득 XP", level:"레벨", home:"홈", again:"다시 하기", csvImport:"CSV 한꺼번에 가져오기", destination:"가져올 위치", newDeckPerFile:"새 덱 만들기 (파일별)", deckLanguage:"덱 언어", chooseCsv:"CSV 파일 선택 (복수 가능)", doImport:"한꺼번에 가져오기", replaceTitle:"단어 전체 교체 (JSON)", backup:"① 현재 백업 저장", chooseJson:"② JSON 파일 선택", executeReplace:"교체 실행", confirmCheck:"내용을 확인했습니다", tagline:"단어 암기를 죽도록 싫어하는 10개 언어 학습자가 만든 앱", loading:"불러오는 중…", loginNeeded:"로그인하면 덱이 표시됩니다", rename:"이름 변경", deleteDeck:"덱 삭제", create:"만들기", cancel:"취소", deckName:"덱 이름", noDecks:"아직 덱이 없습니다", noWeak:"약한 단어가 아직 없습니다", search:"덱 검색", listen:"듣기", nextBlock:"다음은 여기", weakWords:"약한 단어", dataManage:"데이터 관리", jsonAddTitle:"JSON에서 덱 추가", dupPolicy:"같은 이름의 덱", dupRename:"언어명을 붙여 이름 변경", dupSkip:"건너뛰기", executeAdd:"추가", csvExportDeck:"이 덱을 CSV로 저장", csvExportAll:"전체 덱 CSV 저장", fullBackupBtn:"전체 백업 저장", restoreTitle:"백업에서 복원", chooseBackupFile:"백업 파일 선택", executeRestore:"복원", lastBackup:"마지막 백업", noBackupYet:"아직 백업하지 않았습니다", autoBackupStep:"① 현재 전체 백업 자동 저장", recordsUnit:"건의 기록", skipped:"건너뜀", errInvalidJson:"JSON을 읽을 수 없습니다", errBadFormat:"형식이 다릅니다", errNoValidDecks:"유효한 덱이 없습니다", errBadVersion:"지원하지 않는 버전입니다", partialError:"중간에 실패했습니다. 다시 누르면 재시도합니다.", retryBtn:"재시도", emptySkipped:"빈 덱 제외" , support:"응원" },
  es: { settings:"Ajustes", record:"Registro de estudio", today:"Hoy", cardsUnit:" tarjetas", streak:"Racha", daysUnit:" días", accuracy:"Aciertos", wordDecks:"Mazos de palabras", all:"", decksUnit:" mazos", total:"Total", wordsUnit:" palabras", newDeck:"Nuevo mazo", jsonDownload:"Descargar todos los mazos (JSON)", addLanguage:"Añadir idioma", reorder:"Reordenar", done:"Listo", studiedToday:"Estudiado hoy", notStudied:"Sin estudiar", memorization:"Memorizado", review:"Repaso", newCards:"Nuevas", learned:"Aprendidas", mistakeWait:"Errores en espera", remaining:"Restan", untilFinish:"para terminar", approx:"~", provisional:"estimado", back:"Volver", sec50:"50 s", unlimited:"Sin límite", round:"Una vuelta", weakRetry:"Solo débiles", choice4:"4 opciones", cardFormat:"Tarjeta", audioOnly:"Solo audio", tapReveal:"Toca para ver la respuesta", knew:"La sabía", didntKnow:"No la sabía", quit:"Salir", correct:"Correcto", incorrect:"Incorrecto", result:"Sesión completada", studyTime:"Tiempo de estudio", xpGained:"XP ganado", level:"Nivel", home:"Inicio", again:"Otra vez", csvImport:"Importar CSV", destination:"Destino", newDeckPerFile:"Nuevo mazo por archivo", deckLanguage:"Idioma del mazo", chooseCsv:"Elegir archivos CSV", doImport:"Importar todo", replaceTitle:"Reemplazar todas las palabras (JSON)", backup:"1. Guardar copia actual", chooseJson:"2. Elegir archivo JSON", executeReplace:"Reemplazar", confirmCheck:"He revisado el contenido", tagline:"Hecha por una estudiante de 10 idiomas que odia memorizar palabras", loading:"Cargando…", loginNeeded:"Inicia sesión para ver tus mazos", rename:"Renombrar", deleteDeck:"Eliminar mazo", create:"Crear", cancel:"Cancelar", deckName:"Nombre del mazo", noDecks:"Aún no hay mazos", noWeak:"Aún no hay palabras débiles", search:"Buscar mazos", listen:"Escuchar", nextBlock:"Siguiente", weakWords:"Palabras débiles", dataManage:"Datos", jsonAddTitle:"Añadir mazos desde JSON", dupPolicy:"Mazos con el mismo nombre", dupRename:"Renombrar con el idioma", dupSkip:"Omitir", executeAdd:"Añadir", csvExportDeck:"Guardar este mazo como CSV", csvExportAll:"Guardar todos como CSV", fullBackupBtn:"Guardar copia completa", restoreTitle:"Restaurar desde copia", chooseBackupFile:"Elegir archivo de copia", executeRestore:"Restaurar", lastBackup:"Última copia", noBackupYet:"Aún sin copia", autoBackupStep:"1. Guardar copia completa actual", recordsUnit:" registros", skipped:"Omitidos", errInvalidJson:"JSON no válido", errBadFormat:"Formato incorrecto", errNoValidDecks:"Sin mazos válidos", errBadVersion:"Versión no compatible", partialError:"Falló a mitad. Pulsa otra vez para reintentar.", retryBtn:"Reintentar", emptySkipped:"mazos vacíos excluidos" , support:"Apoyo" },
  fr: { settings:"Réglages", record:"Historique d'étude", today:"Aujourd'hui", cardsUnit:" cartes", streak:"Série", daysUnit:" jours", accuracy:"Réussite", wordDecks:"Paquets de mots", all:"", decksUnit:" paquets", total:"Total", wordsUnit:" mots", newDeck:"Nouveau paquet", jsonDownload:"Télécharger tous les paquets (JSON)", addLanguage:"Ajouter une langue", reorder:"Réordonner", done:"Terminé", studiedToday:"Étudié aujourd'hui", notStudied:"Non étudié", memorization:"Mémorisé", review:"Révision", newCards:"Nouveaux", learned:"Appris", mistakeWait:"Erreurs en attente", remaining:"Restant", untilFinish:"pour terminer", approx:"~", provisional:"estimation", back:"Retour", sec50:"50 s", unlimited:"Illimité", round:"Un tour", weakRetry:"Points faibles", choice4:"4 choix", cardFormat:"Carte", audioOnly:"Audio seul", tapReveal:"Toucher pour voir la réponse", knew:"Je savais", didntKnow:"Je ne savais pas", quit:"Quitter", correct:"Correct", incorrect:"Incorrect", result:"Session terminée", studyTime:"Temps d'étude", xpGained:"XP gagné", level:"Niveau", home:"Accueil", again:"Encore", csvImport:"Importer des CSV", destination:"Destination", newDeckPerFile:"Nouveau paquet par fichier", deckLanguage:"Langue du paquet", chooseCsv:"Choisir des fichiers CSV", doImport:"Tout importer", replaceTitle:"Remplacer tous les mots (JSON)", backup:"1. Enregistrer la sauvegarde actuelle", chooseJson:"2. Choisir le fichier JSON", executeReplace:"Remplacer", confirmCheck:"J'ai vérifié le contenu", tagline:"Créée par une apprenante de 10 langues qui déteste mémoriser les mots", loading:"Chargement…", loginNeeded:"Connectez-vous pour voir vos paquets", rename:"Renommer", deleteDeck:"Supprimer le paquet", create:"Créer", cancel:"Annuler", deckName:"Nom du paquet", noDecks:"Aucun paquet pour le moment", noWeak:"Aucun mot faible pour le moment", search:"Rechercher un paquet", listen:"Écouter", nextBlock:"Suivant", weakWords:"Mots faibles", dataManage:"Données", jsonAddTitle:"Ajouter des paquets (JSON)", dupPolicy:"Paquets de même nom", dupRename:"Renommer avec la langue", dupSkip:"Ignorer", executeAdd:"Ajouter", csvExportDeck:"Enregistrer ce paquet en CSV", csvExportAll:"Tout enregistrer en CSV", fullBackupBtn:"Sauvegarde complète", restoreTitle:"Restaurer une sauvegarde", chooseBackupFile:"Choisir le fichier", executeRestore:"Restaurer", lastBackup:"Dernière sauvegarde", noBackupYet:"Aucune sauvegarde", autoBackupStep:"1. Sauvegarde complète automatique", recordsUnit:" enregistrements", skipped:"Ignorés", errInvalidJson:"JSON illisible", errBadFormat:"Format incorrect", errNoValidDecks:"Aucun paquet valide", errBadVersion:"Version non prise en charge", partialError:"Échec en cours. Appuyez pour réessayer.", retryBtn:"Réessayer", emptySkipped:"paquets vides exclus" , support:"Soutien" },
  de: { settings:"Einstellungen", record:"Lernverlauf", today:"Heute", cardsUnit:" Karten", streak:"Serie", daysUnit:" Tage", accuracy:"Trefferquote", wordDecks:"Wortdecks", all:"", decksUnit:" Decks", total:"Gesamt", wordsUnit:" Wörter", newDeck:"Neues Deck", jsonDownload:"Alle Decks herunterladen (JSON)", addLanguage:"Sprache hinzufügen", reorder:"Sortieren", done:"Fertig", studiedToday:"Heute gelernt", notStudied:"Nicht gelernt", memorization:"Gemerkt", review:"Wiederholung", newCards:"Neu", learned:"Gelernt", mistakeWait:"Fehler wartend", remaining:"Übrig", untilFinish:"bis zum Ende", approx:"ca. ", provisional:"vorläufig", back:"Zurück", sec50:"50 Sek.", unlimited:"Unbegrenzt", round:"Eine Runde", weakRetry:"Nur Schwächen", choice4:"4 Auswahl", cardFormat:"Karteikarte", audioOnly:"Nur Audio", tapReveal:"Tippen für die Antwort", knew:"Wusste ich", didntKnow:"Wusste ich nicht", quit:"Beenden", correct:"Richtig", incorrect:"Falsch", result:"Session abgeschlossen", studyTime:"Lernzeit", xpGained:"XP erhalten", level:"Level", home:"Start", again:"Nochmal", csvImport:"CSV importieren", destination:"Ziel", newDeckPerFile:"Neues Deck pro Datei", deckLanguage:"Decksprache", chooseCsv:"CSV-Dateien wählen", doImport:"Alles importieren", replaceTitle:"Alle Wörter ersetzen (JSON)", backup:"1. Aktuelles Backup speichern", chooseJson:"2. JSON-Datei wählen", executeReplace:"Ersetzen", confirmCheck:"Inhalt geprüft", tagline:"Von einer 10-Sprachen-Lernerin, die Vokabeln pauken absolut hasst", loading:"Laden…", loginNeeded:"Melde dich an, um deine Decks zu sehen", rename:"Umbenennen", deleteDeck:"Deck löschen", create:"Erstellen", cancel:"Abbrechen", deckName:"Deckname", noDecks:"Noch keine Decks", noWeak:"Noch keine schwachen Wörter", search:"Decks suchen", listen:"Anhören", nextBlock:"Als Nächstes", weakWords:"Schwache Wörter", dataManage:"Daten", jsonAddTitle:"Decks aus JSON hinzufügen", dupPolicy:"Decks mit gleichem Namen", dupRename:"Mit Sprache umbenennen", dupSkip:"Überspringen", executeAdd:"Hinzufügen", csvExportDeck:"Dieses Deck als CSV speichern", csvExportAll:"Alle Decks als CSV", fullBackupBtn:"Vollständiges Backup speichern", restoreTitle:"Aus Backup wiederherstellen", chooseBackupFile:"Backup-Datei wählen", executeRestore:"Wiederherstellen", lastBackup:"Letztes Backup", noBackupYet:"Noch kein Backup", autoBackupStep:"1. Aktuelles Backup automatisch speichern", recordsUnit:" Einträge", skipped:"Übersprungen", errInvalidJson:"JSON nicht lesbar", errBadFormat:"Falsches Format", errNoValidDecks:"Keine gültigen Decks", errBadVersion:"Nicht unterstützte Version", partialError:"Unterwegs fehlgeschlagen. Erneut drücken zum Wiederholen.", retryBtn:"Erneut versuchen", emptySkipped:"leere Decks ausgeschlossen" , support:"Unterstützung" },
  it: { settings:"Impostazioni", record:"Registro di studio", today:"Oggi", cardsUnit:" carte", streak:"Serie", daysUnit:" giorni", accuracy:"Risposte corrette", wordDecks:"Mazzi di parole", all:"", decksUnit:" mazzi", total:"Totale", wordsUnit:" parole", newDeck:"Nuovo mazzo", jsonDownload:"Scarica tutti i mazzi (JSON)", addLanguage:"Aggiungi lingua", reorder:"Riordina", done:"Fatto", studiedToday:"Studiato oggi", notStudied:"Non studiato", memorization:"Memorizzato", review:"Ripasso", newCards:"Nuove", learned:"Imparate", mistakeWait:"Errori in attesa", remaining:"Restano", untilFinish:"per finire", approx:"~", provisional:"stima", back:"Indietro", sec50:"50 s", unlimited:"Illimitato", round:"Un giro", weakRetry:"Solo punti deboli", choice4:"4 scelte", cardFormat:"Flashcard", audioOnly:"Solo audio", tapReveal:"Tocca per vedere la risposta", knew:"La sapevo", didntKnow:"Non la sapevo", quit:"Esci", correct:"Corretto", incorrect:"Sbagliato", result:"Sessione completata", studyTime:"Tempo di studio", xpGained:"XP guadagnati", level:"Livello", home:"Home", again:"Ancora", csvImport:"Importa CSV", destination:"Destinazione", newDeckPerFile:"Nuovo mazzo per file", deckLanguage:"Lingua del mazzo", chooseCsv:"Scegli file CSV", doImport:"Importa tutto", replaceTitle:"Sostituisci tutte le parole (JSON)", backup:"1. Salva backup attuale", chooseJson:"2. Scegli file JSON", executeReplace:"Sostituisci", confirmCheck:"Ho controllato il contenuto", tagline:"Creata da una studentessa di 10 lingue che odia memorizzare le parole", loading:"Caricamento…", loginNeeded:"Accedi per vedere i tuoi mazzi", rename:"Rinomina", deleteDeck:"Elimina mazzo", create:"Crea", cancel:"Annulla", deckName:"Nome del mazzo", noDecks:"Ancora nessun mazzo", noWeak:"Ancora nessuna parola debole", search:"Cerca mazzi", listen:"Ascolta", nextBlock:"Prossimo", weakWords:"Parole deboli", dataManage:"Dati", jsonAddTitle:"Aggiungi mazzi da JSON", dupPolicy:"Mazzi con lo stesso nome", dupRename:"Rinomina con la lingua", dupSkip:"Salta", executeAdd:"Aggiungi", csvExportDeck:"Salva questo mazzo come CSV", csvExportAll:"Salva tutti come CSV", fullBackupBtn:"Salva backup completo", restoreTitle:"Ripristina da backup", chooseBackupFile:"Scegli file di backup", executeRestore:"Ripristina", lastBackup:"Ultimo backup", noBackupYet:"Nessun backup", autoBackupStep:"1. Salva backup completo attuale", recordsUnit:" registrazioni", skipped:"Saltati", errInvalidJson:"JSON non valido", errBadFormat:"Formato errato", errNoValidDecks:"Nessun mazzo valido", errBadVersion:"Versione non supportata", partialError:"Interrotto. Premi di nuovo per riprovare.", retryBtn:"Riprova", emptySkipped:"mazzi vuoti esclusi" , support:"Supporto" },
  pt: { settings:"Definições", record:"Registo de estudo", today:"Hoje", cardsUnit:" cartões", streak:"Sequência", daysUnit:" dias", accuracy:"Taxa de acerto", wordDecks:"Baralhos de palavras", all:"", decksUnit:" baralhos", total:"Total", wordsUnit:" palavras", newDeck:"Novo baralho", jsonDownload:"Transferir todos os baralhos (JSON)", addLanguage:"Adicionar idioma", reorder:"Reordenar", done:"Concluir", studiedToday:"Estudado hoje", notStudied:"Não estudado", memorization:"Memorizado", review:"Revisão", newCards:"Novos", learned:"Aprendidos", mistakeWait:"Erros em espera", remaining:"Restam", untilFinish:"para terminar", approx:"~", provisional:"estimativa", back:"Voltar", sec50:"50 s", unlimited:"Ilimitado", round:"Uma volta", weakRetry:"Só pontos fracos", choice4:"4 opções", cardFormat:"Cartão", audioOnly:"Só áudio", tapReveal:"Toque para ver a resposta", knew:"Eu sabia", didntKnow:"Não sabia", quit:"Sair", correct:"Certo", incorrect:"Errado", result:"Sessão concluída", studyTime:"Tempo de estudo", xpGained:"XP ganho", level:"Nível", home:"Início", again:"Outra vez", csvImport:"Importar CSV", destination:"Destino", newDeckPerFile:"Novo baralho por ficheiro", deckLanguage:"Idioma do baralho", chooseCsv:"Escolher ficheiros CSV", doImport:"Importar tudo", replaceTitle:"Substituir todas as palavras (JSON)", backup:"1. Guardar cópia atual", chooseJson:"2. Escolher ficheiro JSON", executeReplace:"Substituir", confirmCheck:"Verifiquei o conteúdo", tagline:"Feita por uma estudante de 10 idiomas que odeia memorizar palavras", loading:"A carregar…", loginNeeded:"Inicie sessão para ver os seus baralhos", rename:"Renomear", deleteDeck:"Eliminar baralho", create:"Criar", cancel:"Cancelar", deckName:"Nome do baralho", noDecks:"Ainda não há baralhos", noWeak:"Ainda não há palavras fracas", search:"Pesquisar baralhos", listen:"Ouvir", nextBlock:"Seguinte", weakWords:"Palavras fracas", dataManage:"Dados", jsonAddTitle:"Adicionar baralhos (JSON)", dupPolicy:"Baralhos com o mesmo nome", dupRename:"Renomear com o idioma", dupSkip:"Ignorar", executeAdd:"Adicionar", csvExportDeck:"Guardar este baralho como CSV", csvExportAll:"Guardar todos como CSV", fullBackupBtn:"Guardar cópia completa", restoreTitle:"Restaurar da cópia", chooseBackupFile:"Escolher ficheiro", executeRestore:"Restaurar", lastBackup:"Última cópia", noBackupYet:"Ainda sem cópia", autoBackupStep:"1. Guardar cópia completa atual", recordsUnit:" registos", skipped:"Ignorados", errInvalidJson:"JSON inválido", errBadFormat:"Formato incorreto", errNoValidDecks:"Sem baralhos válidos", errBadVersion:"Versão não suportada", partialError:"Falhou a meio. Prima outra vez para tentar.", retryBtn:"Tentar outra vez", emptySkipped:"baralhos vazios excluídos" , support:"Apoio" },
  id: { settings:"Pengaturan", record:"Catatan belajar", today:"Hari ini", cardsUnit:" kartu", streak:"Rangkaian", daysUnit:" hari", accuracy:"Ketepatan", wordDecks:"Dek kata", all:"", decksUnit:" dek", total:"Total", wordsUnit:" kata", newDeck:"Dek baru", jsonDownload:"Unduh semua dek (JSON)", addLanguage:"Tambah bahasa", reorder:"Urutkan", done:"Selesai", studiedToday:"Dipelajari hari ini", notStudied:"Belum dipelajari", memorization:"Dihafal", review:"Ulasan", newCards:"Baru", learned:"Dipelajari", mistakeWait:"Kesalahan menunggu", remaining:"Tersisa", untilFinish:"untuk selesai", approx:"~", provisional:"perkiraan", back:"Kembali", sec50:"50 dtk", unlimited:"Tanpa batas", round:"Satu putaran", weakRetry:"Hanya yang lemah", choice4:"4 pilihan", cardFormat:"Kartu hafalan", audioOnly:"Hanya audio", tapReveal:"Ketuk untuk melihat jawaban", knew:"Saya tahu", didntKnow:"Saya tidak tahu", quit:"Keluar", correct:"Benar", incorrect:"Salah", result:"Sesi selesai", studyTime:"Waktu belajar", xpGained:"XP diperoleh", level:"Level", home:"Beranda", again:"Lagi", csvImport:"Impor CSV", destination:"Tujuan", newDeckPerFile:"Dek baru per berkas", deckLanguage:"Bahasa dek", chooseCsv:"Pilih berkas CSV", doImport:"Impor semua", replaceTitle:"Ganti semua kata (JSON)", backup:"1. Simpan cadangan saat ini", chooseJson:"2. Pilih berkas JSON", executeReplace:"Ganti", confirmCheck:"Saya sudah memeriksa isinya", tagline:"Dibuat oleh pelajar 10 bahasa yang sangat membenci menghafal kata", loading:"Memuat…", loginNeeded:"Masuk untuk melihat dek Anda", rename:"Ganti nama", deleteDeck:"Hapus dek", create:"Buat", cancel:"Batal", deckName:"Nama dek", noDecks:"Belum ada dek", noWeak:"Belum ada kata lemah", search:"Cari dek", listen:"Dengarkan", nextBlock:"Berikutnya", weakWords:"Kata lemah", dataManage:"Data", jsonAddTitle:"Tambah dek dari JSON", dupPolicy:"Dek dengan nama sama", dupRename:"Ganti nama dengan bahasa", dupSkip:"Lewati", executeAdd:"Tambah", csvExportDeck:"Simpan dek ini sebagai CSV", csvExportAll:"Simpan semua dek CSV", fullBackupBtn:"Simpan cadangan lengkap", restoreTitle:"Pulihkan dari cadangan", chooseBackupFile:"Pilih berkas cadangan", executeRestore:"Pulihkan", lastBackup:"Cadangan terakhir", noBackupYet:"Belum ada cadangan", autoBackupStep:"1. Simpan cadangan lengkap saat ini", recordsUnit:" catatan", skipped:"Dilewati", errInvalidJson:"JSON tidak valid", errBadFormat:"Format salah", errNoValidDecks:"Tidak ada dek valid", errBadVersion:"Versi tidak didukung", partialError:"Gagal di tengah. Tekan lagi untuk mencoba.", retryBtn:"Coba lagi", emptySkipped:"dek kosong dikecualikan" , support:"Dukungan" },
  ig: { settings:"Ntọala", record:"Ndekọ mmụta", today:"Taa", cardsUnit:" kaadị", streak:"Usoro", daysUnit:" ụbọchị", accuracy:"Izi ezi", wordDecks:"Ngwugwu okwu", all:"", decksUnit:" ngwugwu", total:"Ngụkọta", wordsUnit:" okwu", newDeck:"Ngwugwu ọhụrụ", jsonDownload:"Budata ngwugwu niile (JSON)", addLanguage:"Tinye asụsụ", reorder:"Hazigharịa", done:"Emechara", studiedToday:"Amụtala taa", notStudied:"Amụtabeghị", memorization:"Echetala", review:"Nyochaa ọzọ", newCards:"Ọhụrụ", learned:"Amụtala", mistakeWait:"Njehie na-echere", remaining:"Fọdụrụ", untilFinish:"ka e mechaa", approx:"~", provisional:"atụmatụ", back:"Laghachi", sec50:"Sekọnd 50", unlimited:"Enweghị njedebe", round:"Otu gburugburu", weakRetry:"Naanị ndị na-esiri ike", choice4:"Nhọrọ 4", cardFormat:"Kaadị", audioOnly:"Ụda naanị", tapReveal:"Pịa ka ị hụ azịza", knew:"Amaara m ya", didntKnow:"Amaghị m ya", quit:"Kwụsị", correct:"Ziri ezi", incorrect:"Ezighi ezi", result:"Emesiela", studyTime:"Oge mmụta", xpGained:"XP enwetara", level:"Ọkwa", home:"Ụlọ", again:"Ọzọ", csvImport:"Bubata CSV", destination:"Ebe ọ ga-aga", newDeckPerFile:"Ngwugwu ọhụrụ kwa faịlụ", deckLanguage:"Asụsụ ngwugwu", chooseCsv:"Họrọ faịlụ CSV", doImport:"Bubata niile", replaceTitle:"Dochie okwu niile (JSON)", backup:"1. Chekwaa nkwado ugbu a", chooseJson:"2. Họrọ faịlụ JSON", executeReplace:"Dochie", confirmCheck:"Enyochala m ọdịnaya", tagline:"Onye na-amụ asụsụ 10 nke kpọrọ ịcheta okwu asị nke ukwuu mere ya", loading:"Na-ebudata…", loginNeeded:"Banye ka ị hụ ngwugwu gị", rename:"Gbanwee aha", deleteDeck:"Hichapụ ngwugwu", create:"Mepụta", cancel:"Kagbuo", deckName:"Aha ngwugwu", noDecks:"Enweghị ngwugwu ọ bụla", noWeak:"Enweghị okwu na-esiri ike", search:"Chọọ ngwugwu", listen:"Gee ntị", nextBlock:"Na-esote", weakWords:"Okwu na-esiri ike", dataManage:"Data", jsonAddTitle:"Tinye ngwugwu site na JSON", dupPolicy:"Ngwugwu nwere otu aha", dupRename:"Gbanwee aha ya na asụsụ", dupSkip:"Gafe", executeAdd:"Tinye", csvExportDeck:"Chekwaa ngwugwu a dị ka CSV", csvExportAll:"Chekwaa ngwugwu niile dị ka CSV", fullBackupBtn:"Chekwaa nkwado zuru ezu", restoreTitle:"Weghachi site na nkwado", chooseBackupFile:"Họrọ faịlụ nkwado", executeRestore:"Weghachi", lastBackup:"Nkwado ikpeazụ", noBackupYet:"Enweghị nkwado ọ bụla", autoBackupStep:"1. Chekwaa nkwado zuru ezu ugbu a", recordsUnit:" ndekọ", skipped:"Agafela", errInvalidJson:"JSON ezighi ezi", errBadFormat:"Ụdị ezighi ezi", errNoValidDecks:"Enweghị ngwugwu dị mma", errBadVersion:"Ụdị anaghị akwado", partialError:"Ọ dara n'etiti. Pịa ọzọ ka ị nwaa ọzọ.", retryBtn:"Nwaa ọzọ", emptySkipped:"ewepụla ngwugwu efu", support:"Nkwado" },
  "sv": {"settings":"Inställningar","record":"Studielogg","today":"Idag","cardsUnit":" kort","streak":"Svit","daysUnit":" dagar","accuracy":"Träffsäkerhet","wordDecks":"Ordlekar","all":"","decksUnit":" lekar","total":"Totalt","wordsUnit":" ord","newDeck":"Ny lek","jsonDownload":"Ladda ner alla lekar (JSON)","addLanguage":"Lägg till språk","reorder":"Ändra ordning","done":"Klar","studiedToday":"Studerat idag","notStudied":"Inte studerat","memorization":"Inlärt","review":"Repetera","newCards":"Nya","learned":"Inlärda","mistakeWait":"Fel som väntar","remaining":"Kvar","untilFinish":"till målet","approx":"~","provisional":"uppskattning","back":"Tillbaka","sec50":"50 sek","unlimited":"Obegränsat","round":"En omgång","weakRetry":"Bara svåra","choice4":"4 alternativ","cardFormat":"Kort","audioOnly":"Bara ljud","tapReveal":"Tryck för att visa","knew":"Jag kunde det","didntKnow":"Jag kunde inte","quit":"Avsluta","correct":"Rätt","incorrect":"Fel","result":"Passet klart","studyTime":"Studietid","xpGained":"XP intjänade","level":"Nivå","home":"Hem","again":"Igen","csvImport":"Importera CSV-filer","destination":"Mål","newDeckPerFile":"Ny lek per fil","deckLanguage":"Lekens språk","chooseCsv":"Välj CSV-filer","doImport":"Importera alla","replaceTitle":"Ersätt alla ord (JSON)","backup":"1. Spara aktuell säkerhetskopia","chooseJson":"2. Välj JSON-fil","executeReplace":"Ersätt","confirmCheck":"Jag har kontrollerat innehållet","tagline":"Gjord av en språkinlärare med 10 språk som verkligen avskyr att plugga ord","loading":"Laddar…","loginNeeded":"Logga in för att se dina lekar","rename":"Byt namn","deleteDeck":"Ta bort lek","create":"Skapa","cancel":"Avbryt","deckName":"Lekens namn","noDecks":"Inga lekar ännu","noWeak":"Inga svåra ord ännu","search":"Sök lekar","listen":"Lyssna","nextBlock":"Nästa","weakWords":"Svåra ord","dataManage":"Data","jsonAddTitle":"Lägg till lekar från JSON","dupPolicy":"Lekar med samma namn","dupRename":"Byt namn med språk","dupSkip":"Hoppa över","executeAdd":"Lägg till","csvExportDeck":"Spara denna lek som CSV","csvExportAll":"Spara alla lekar som CSV","fullBackupBtn":"Spara fullständig säkerhetskopia","restoreTitle":"Återställ från säkerhetskopia","chooseBackupFile":"Välj säkerhetskopiefil","executeRestore":"Återställ","lastBackup":"Senaste säkerhetskopia","noBackupYet":"Ingen säkerhetskopia ännu","autoBackupStep":"1. Spara aktuell fullständig säkerhetskopia automatiskt","recordsUnit":" poster","skipped":"Överhoppade","errInvalidJson":"Ogiltig JSON","errBadFormat":"Fel format","errNoValidDecks":"Inga giltiga lekar","errBadVersion":"Versionen stöds inte","partialError":"Misslyckades halvvägs. Tryck igen för att försöka på nytt.","retryBtn":"Försök igen","emptySkipped":"tomma lekar uteslutna","support":"Stöd"},
  "nb": {"settings":"Innstillinger","record":"Studielogg","today":"I dag","cardsUnit":" kort","streak":"Rekke","daysUnit":" dager","accuracy":"Treffsikkerhet","wordDecks":"Ordkortstokker","all":"","decksUnit":" stokker","total":"Totalt","wordsUnit":" ord","newDeck":"Ny stokk","jsonDownload":"Last ned alle stokker (JSON)","addLanguage":"Legg til språk","reorder":"Endre rekkefølge","done":"Ferdig","studiedToday":"Studert i dag","notStudied":"Ikke studert","memorization":"Lært","review":"Repeter","newCards":"Nye","learned":"Lærte","mistakeWait":"Feil som venter","remaining":"Igjen","untilFinish":"til målet","approx":"~","provisional":"anslag","back":"Tilbake","sec50":"50 sek","unlimited":"Ubegrenset","round":"Én runde","weakRetry":"Bare svake","choice4":"4 valg","cardFormat":"Kort","audioOnly":"Bare lyd","tapReveal":"Trykk for å vise","knew":"Jeg kunne det","didntKnow":"Jeg kunne ikke","quit":"Avslutt","correct":"Riktig","incorrect":"Feil","result":"Økten er ferdig","studyTime":"Studietid","xpGained":"XP opptjent","level":"Nivå","home":"Hjem","again":"Igjen","csvImport":"Importer CSV-filer","destination":"Mål","newDeckPerFile":"Ny stokk per fil","deckLanguage":"Stokkens språk","chooseCsv":"Velg CSV-filer","doImport":"Importer alle","replaceTitle":"Erstatt alle ord (JSON)","backup":"1. Lagre nåværende sikkerhetskopi","chooseJson":"2. Velg JSON-fil","executeReplace":"Erstatt","confirmCheck":"Jeg har sjekket innholdet","tagline":"Laget av en språklærer med 10 språk som virkelig hater å pugge ord","loading":"Laster…","loginNeeded":"Logg inn for å se stokkene dine","rename":"Gi nytt navn","deleteDeck":"Slett stokk","create":"Opprett","cancel":"Avbryt","deckName":"Stokkens navn","noDecks":"Ingen stokker ennå","noWeak":"Ingen svake ord ennå","search":"Søk i stokker","listen":"Lytt","nextBlock":"Neste","weakWords":"Svake ord","dataManage":"Data","jsonAddTitle":"Legg til stokker fra JSON","dupPolicy":"Stokker med samme navn","dupRename":"Gi nytt navn med språk","dupSkip":"Hopp over","executeAdd":"Legg til","csvExportDeck":"Lagre denne stokken som CSV","csvExportAll":"Lagre alle stokker som CSV","fullBackupBtn":"Lagre full sikkerhetskopi","restoreTitle":"Gjenopprett fra sikkerhetskopi","chooseBackupFile":"Velg sikkerhetskopifil","executeRestore":"Gjenopprett","lastBackup":"Siste sikkerhetskopi","noBackupYet":"Ingen sikkerhetskopi ennå","autoBackupStep":"1. Lagre nåværende full sikkerhetskopi automatisk","recordsUnit":" poster","skipped":"Hoppet over","errInvalidJson":"Ugyldig JSON","errBadFormat":"Feil format","errNoValidDecks":"Ingen gyldige stokker","errBadVersion":"Versjonen støttes ikke","partialError":"Mislyktes halvveis. Trykk igjen for å prøve på nytt.","retryBtn":"Prøv igjen","emptySkipped":"tomme stokker utelatt","support":"Støtte"},
  "da": {"settings":"Indstillinger","record":"Studielog","today":"I dag","cardsUnit":" kort","streak":"Stime","daysUnit":" dage","accuracy":"Træfsikkerhed","wordDecks":"Ordkortbunker","all":"","decksUnit":" bunker","total":"I alt","wordsUnit":" ord","newDeck":"Ny bunke","jsonDownload":"Download alle bunker (JSON)","addLanguage":"Tilføj sprog","reorder":"Ændr rækkefølge","done":"Færdig","studiedToday":"Studeret i dag","notStudied":"Ikke studeret","memorization":"Lært","review":"Repetér","newCards":"Nye","learned":"Lærte","mistakeWait":"Fejl, der venter","remaining":"Tilbage","untilFinish":"til målet","approx":"~","provisional":"skøn","back":"Tilbage","sec50":"50 sek.","unlimited":"Ubegrænset","round":"Én runde","weakRetry":"Kun svage","choice4":"4 valgmuligheder","cardFormat":"Kort","audioOnly":"Kun lyd","tapReveal":"Tryk for at vise","knew":"Jeg kunne det","didntKnow":"Jeg kunne ikke","quit":"Afslut","correct":"Rigtigt","incorrect":"Forkert","result":"Sessionen er færdig","studyTime":"Studietid","xpGained":"XP optjent","level":"Niveau","home":"Hjem","again":"Igen","csvImport":"Importér CSV-filer","destination":"Mål","newDeckPerFile":"Ny bunke pr. fil","deckLanguage":"Bunkens sprog","chooseCsv":"Vælg CSV-filer","doImport":"Importér alle","replaceTitle":"Erstat alle ord (JSON)","backup":"1. Gem nuværende sikkerhedskopi","chooseJson":"2. Vælg JSON-fil","executeReplace":"Erstat","confirmCheck":"Jeg har tjekket indholdet","tagline":"Lavet af en sproglærende med 10 sprog, som virkelig hader at lære ord udenad","loading":"Indlæser…","loginNeeded":"Log ind for at se dine bunker","rename":"Omdøb","deleteDeck":"Slet bunke","create":"Opret","cancel":"Annuller","deckName":"Bunkens navn","noDecks":"Ingen bunker endnu","noWeak":"Ingen svage ord endnu","search":"Søg i bunker","listen":"Lyt","nextBlock":"Næste","weakWords":"Svage ord","dataManage":"Data","jsonAddTitle":"Tilføj bunker fra JSON","dupPolicy":"Bunker med samme navn","dupRename":"Omdøb med sprog","dupSkip":"Spring over","executeAdd":"Tilføj","csvExportDeck":"Gem denne bunke som CSV","csvExportAll":"Gem alle bunker som CSV","fullBackupBtn":"Gem fuld sikkerhedskopi","restoreTitle":"Gendan fra sikkerhedskopi","chooseBackupFile":"Vælg sikkerhedskopifil","executeRestore":"Gendan","lastBackup":"Seneste sikkerhedskopi","noBackupYet":"Ingen sikkerhedskopi endnu","autoBackupStep":"1. Gem nuværende fulde sikkerhedskopi automatisk","recordsUnit":" poster","skipped":"Sprunget over","errInvalidJson":"Ugyldig JSON","errBadFormat":"Forkert format","errNoValidDecks":"Ingen gyldige bunker","errBadVersion":"Versionen understøttes ikke","partialError":"Mislykkedes halvvejs. Tryk igen for at prøve igen.","retryBtn":"Prøv igen","emptySkipped":"tomme bunker udeladt","support":"Støtte"},
  "fi": {"settings":"Asetukset","record":"Opiskeluloki","today":"Tänään","cardsUnit":" korttia","streak":"Putki","daysUnit":" päivää","accuracy":"Tarkkuus","wordDecks":"Sanakorttipakat","all":"","decksUnit":" pakkaa","total":"Yhteensä","wordsUnit":" sanaa","newDeck":"Uusi pakka","jsonDownload":"Lataa kaikki pakat (JSON)","addLanguage":"Lisää kieli","reorder":"Järjestä uudelleen","done":"Valmis","studiedToday":"Opiskeltu tänään","notStudied":"Ei opiskeltu","memorization":"Opittu","review":"Kertaa","newCards":"Uudet","learned":"Opitut","mistakeWait":"Virheet odottavat","remaining":"Jäljellä","untilFinish":"maaliin","approx":"~","provisional":"arvio","back":"Takaisin","sec50":"50 s","unlimited":"Rajaton","round":"Yksi kierros","weakRetry":"Vain heikot","choice4":"4 vaihtoehtoa","cardFormat":"Kortti","audioOnly":"Vain ääni","tapReveal":"Napauta näyttääksesi","knew":"Osasin","didntKnow":"En osannut","quit":"Lopeta","correct":"Oikein","incorrect":"Väärin","result":"Istunto valmis","studyTime":"Opiskeluaika","xpGained":"Ansaittu XP","level":"Taso","home":"Etusivu","again":"Uudelleen","csvImport":"Tuo CSV-tiedostoja","destination":"Kohde","newDeckPerFile":"Uusi pakka per tiedosto","deckLanguage":"Pakan kieli","chooseCsv":"Valitse CSV-tiedostot","doImport":"Tuo kaikki","replaceTitle":"Korvaa kaikki sanat (JSON)","backup":"1. Tallenna nykyinen varmuuskopio","chooseJson":"2. Valitse JSON-tiedosto","executeReplace":"Korvaa","confirmCheck":"Olen tarkistanut sisällön","tagline":"Tekijänä 10 kielen opiskelija, joka todella vihaa sanojen ulkoa opettelua","loading":"Ladataan…","loginNeeded":"Kirjaudu sisään nähdäksesi pakkasi","rename":"Nimeä uudelleen","deleteDeck":"Poista pakka","create":"Luo","cancel":"Peruuta","deckName":"Pakan nimi","noDecks":"Ei vielä pakkoja","noWeak":"Ei vielä heikkoja sanoja","search":"Hae pakkoja","listen":"Kuuntele","nextBlock":"Seuraava","weakWords":"Heikot sanat","dataManage":"Tiedot","jsonAddTitle":"Lisää pakkoja JSONista","dupPolicy":"Samannimiset pakat","dupRename":"Nimeä uudelleen kielellä","dupSkip":"Ohita","executeAdd":"Lisää","csvExportDeck":"Tallenna tämä pakka CSV:nä","csvExportAll":"Tallenna kaikki pakat CSV:nä","fullBackupBtn":"Tallenna täysi varmuuskopio","restoreTitle":"Palauta varmuuskopiosta","chooseBackupFile":"Valitse varmuuskopiotiedosto","executeRestore":"Palauta","lastBackup":"Viimeisin varmuuskopio","noBackupYet":"Ei vielä varmuuskopiota","autoBackupStep":"1. Tallenna nykyinen täysi varmuuskopio automaattisesti","recordsUnit":" merkintää","skipped":"Ohitettu","errInvalidJson":"Virheellinen JSON","errBadFormat":"Väärä muoto","errNoValidDecks":"Ei kelvollisia pakkoja","errBadVersion":"Versiota ei tueta","partialError":"Epäonnistui kesken. Paina uudelleen yrittääksesi uudelleen.","retryBtn":"Yritä uudelleen","emptySkipped":"tyhjät pakat jätetty pois","support":"Tuki"},
  "nl": {"settings":"Instellingen","record":"Studielogboek","today":"Vandaag","cardsUnit":" kaarten","streak":"Reeks","daysUnit":" dagen","accuracy":"Nauwkeurigheid","wordDecks":"Woordenkaartenstapels","all":"","decksUnit":" stapels","total":"Totaal","wordsUnit":" woorden","newDeck":"Nieuwe stapel","jsonDownload":"Alle stapels downloaden (JSON)","addLanguage":"Taal toevoegen","reorder":"Volgorde wijzigen","done":"Klaar","studiedToday":"Vandaag gestudeerd","notStudied":"Niet gestudeerd","memorization":"Geleerd","review":"Herhalen","newCards":"Nieuw","learned":"Geleerd","mistakeWait":"Fouten in wachtrij","remaining":"Resterend","untilFinish":"tot het einde","approx":"~","provisional":"schatting","back":"Terug","sec50":"50 sec.","unlimited":"Onbeperkt","round":"Eén ronde","weakRetry":"Alleen zwakke","choice4":"4 keuzes","cardFormat":"Kaart","audioOnly":"Alleen audio","tapReveal":"Tik om te tonen","knew":"Ik wist het","didntKnow":"Ik wist het niet","quit":"Stoppen","correct":"Juist","incorrect":"Onjuist","result":"Sessie voltooid","studyTime":"Studietijd","xpGained":"XP verdiend","level":"Niveau","home":"Home","again":"Opnieuw","csvImport":"CSV-bestanden importeren","destination":"Bestemming","newDeckPerFile":"Nieuwe stapel per bestand","deckLanguage":"Taal van de stapel","chooseCsv":"Kies CSV-bestanden","doImport":"Alles importeren","replaceTitle":"Alle woorden vervangen (JSON)","backup":"1. Huidige back-up opslaan","chooseJson":"2. Kies JSON-bestand","executeReplace":"Vervangen","confirmCheck":"Ik heb de inhoud gecontroleerd","tagline":"Gemaakt door een talenleerder met 10 talen die echt een hekel heeft aan woorden stampen","loading":"Laden…","loginNeeded":"Log in om je stapels te zien","rename":"Hernoemen","deleteDeck":"Stapel verwijderen","create":"Aanmaken","cancel":"Annuleren","deckName":"Naam van de stapel","noDecks":"Nog geen stapels","noWeak":"Nog geen zwakke woorden","search":"Stapels zoeken","listen":"Luisteren","nextBlock":"Volgende","weakWords":"Zwakke woorden","dataManage":"Gegevens","jsonAddTitle":"Stapels toevoegen uit JSON","dupPolicy":"Stapels met dezelfde naam","dupRename":"Hernoemen met taal","dupSkip":"Overslaan","executeAdd":"Toevoegen","csvExportDeck":"Deze stapel opslaan als CSV","csvExportAll":"Alle stapels opslaan als CSV","fullBackupBtn":"Volledige back-up opslaan","restoreTitle":"Herstellen uit back-up","chooseBackupFile":"Kies back-upbestand","executeRestore":"Herstellen","lastBackup":"Laatste back-up","noBackupYet":"Nog geen back-up","autoBackupStep":"1. Huidige volledige back-up automatisch opslaan","recordsUnit":" records","skipped":"Overgeslagen","errInvalidJson":"Ongeldige JSON","errBadFormat":"Verkeerd formaat","errNoValidDecks":"Geen geldige stapels","errBadVersion":"Versie niet ondersteund","partialError":"Halverwege mislukt. Druk opnieuw om het nogmaals te proberen.","retryBtn":"Opnieuw proberen","emptySkipped":"lege stapels uitgesloten","support":"Steun"},
  "pl": {"settings":"Ustawienia","record":"Historia nauki","today":"Dzisiaj","cardsUnit":" fiszek","streak":"Seria","daysUnit":" dni","accuracy":"Trafność","wordDecks":"Zestawy słówek","all":"","decksUnit":" zestawów","total":"Razem","wordsUnit":" słówek","newDeck":"Nowy zestaw","jsonDownload":"Pobierz wszystkie zestawy (JSON)","addLanguage":"Dodaj język","reorder":"Zmień kolejność","done":"Gotowe","studiedToday":"Dziś nauka","notStudied":"Brak nauki","memorization":"Opanowane","review":"Powtórka","newCards":"Nowe","learned":"Nauczone","mistakeWait":"Błędy do powtórki","remaining":"Pozostało","untilFinish":"do końca","approx":"~","provisional":"szacunkowo","back":"Wstecz","sec50":"50 s","unlimited":"Bez limitu","round":"Jedna runda","weakRetry":"Tylko trudne","choice4":"4 odpowiedzi","cardFormat":"Fiszki","audioOnly":"Tylko audio","tapReveal":"Dotknij, aby odkryć","knew":"Znam","didntKnow":"Nie znam","quit":"Zakończ","correct":"Dobrze","incorrect":"Źle","result":"Sesja zakończona","studyTime":"Czas nauki","xpGained":"Zdobyte XP","level":"Poziom","home":"Strona główna","again":"Jeszcze raz","csvImport":"Importuj pliki CSV","destination":"Miejsce docelowe","newDeckPerFile":"Nowy zestaw dla każdego pliku","deckLanguage":"Język zestawu","chooseCsv":"Wybierz pliki CSV","doImport":"Importuj wszystko","replaceTitle":"Zastąp wszystkie słówka (JSON)","backup":"1. Zapisz bieżącą kopię zapasową","chooseJson":"2. Wybierz plik JSON","executeReplace":"Zastąp","confirmCheck":"Treść sprawdzona","tagline":"Aplikacja stworzona przez osobę uczącą się 10 języków, która naprawdę nie znosi zapamiętywania słówek","loading":"Ładowanie…","loginNeeded":"Zaloguj się, aby zobaczyć zestawy","rename":"Zmień nazwę","deleteDeck":"Usuń zestaw","create":"Utwórz","cancel":"Anuluj","deckName":"Nazwa zestawu","noDecks":"Brak zestawów","noWeak":"Brak trudnych słówek","search":"Szukaj zestawów","listen":"Słuchaj","nextBlock":"Dalej","weakWords":"Trudne słówka","dataManage":"Dane","jsonAddTitle":"Dodaj zestawy z JSON","dupPolicy":"Zestawy o tej samej nazwie","dupRename":"Zmień nazwę, dodając język","dupSkip":"Pomiń","executeAdd":"Dodaj","csvExportDeck":"Zapisz ten zestaw jako CSV","csvExportAll":"Zapisz wszystkie zestawy jako CSV","fullBackupBtn":"Zapisz pełną kopię zapasową","restoreTitle":"Przywróć z kopii zapasowej","chooseBackupFile":"Wybierz plik kopii zapasowej","executeRestore":"Przywróć","lastBackup":"Ostatnia kopia zapasowa","noBackupYet":"Brak kopii zapasowej","autoBackupStep":"1. Automatycznie zapisz pełną kopię zapasową","recordsUnit":" rekordów","skipped":"Pominięto","errInvalidJson":"Nieprawidłowy JSON","errBadFormat":"Nieprawidłowy format","errNoValidDecks":"Brak prawidłowych zestawów","errBadVersion":"Nieobsługiwana wersja","partialError":"Przerwano w trakcie. Naciśnij ponownie, aby spróbować jeszcze raz.","retryBtn":"Spróbuj ponownie","emptySkipped":"pominięto puste zestawy","support":"Wsparcie"},
  "cs": {"settings":"Nastavení","record":"Záznam studia","today":"Dnes","cardsUnit":" kartiček","streak":"Série","daysUnit":" dní","accuracy":"Úspěšnost","wordDecks":"Balíčky slovíček","all":"","decksUnit":" balíčků","total":"Celkem","wordsUnit":" slovíček","newDeck":"Nový balíček","jsonDownload":"Stáhnout všechny balíčky (JSON)","addLanguage":"Přidat jazyk","reorder":"Změnit pořadí","done":"Hotovo","studiedToday":"Dnes studováno","notStudied":"Nestudováno","memorization":"Zapamatováno","review":"Opakování","newCards":"Nové","learned":"Naučeno","mistakeWait":"Chyby k opakování","remaining":"Zbývá","untilFinish":"do konce","approx":"~","provisional":"odhad","back":"Zpět","sec50":"50 s","unlimited":"Neomezeně","round":"Jedno kolo","weakRetry":"Jen obtížné","choice4":"4 možnosti","cardFormat":"Kartičky","audioOnly":"Jen zvuk","tapReveal":"Klepněte pro zobrazení","knew":"Vím","didntKnow":"Nevím","quit":"Ukončit","correct":"Správně","incorrect":"Nesprávně","result":"Sezení dokončeno","studyTime":"Doba studia","xpGained":"Získané XP","level":"Úroveň","home":"Domů","again":"Znovu","csvImport":"Importovat soubory CSV","destination":"Cílové umístění","newDeckPerFile":"Nový balíček pro každý soubor","deckLanguage":"Jazyk balíčku","chooseCsv":"Vybrat soubory CSV","doImport":"Importovat vše","replaceTitle":"Nahradit všechna slovíčka (JSON)","backup":"1. Uložit aktuální zálohu","chooseJson":"2. Vybrat soubor JSON","executeReplace":"Nahradit","confirmCheck":"Obsah zkontrolován","tagline":"Aplikace vytvořená člověkem, který se učí 10 jazyků a naprosto nesnáší učení slovíček nazpaměť","loading":"Načítání…","loginNeeded":"Přihlaste se, abyste viděli své balíčky","rename":"Přejmenovat","deleteDeck":"Smazat balíček","create":"Vytvořit","cancel":"Zrušit","deckName":"Název balíčku","noDecks":"Zatím žádné balíčky","noWeak":"Zatím žádná obtížná slovíčka","search":"Hledat balíčky","listen":"Poslechnout","nextBlock":"Další","weakWords":"Obtížná slovíčka","dataManage":"Data","jsonAddTitle":"Přidat balíčky z JSON","dupPolicy":"Balíčky se stejným názvem","dupRename":"Přejmenovat podle jazyka","dupSkip":"Přeskočit","executeAdd":"Přidat","csvExportDeck":"Uložit tento balíček jako CSV","csvExportAll":"Uložit všechny balíčky jako CSV","fullBackupBtn":"Uložit úplnou zálohu","restoreTitle":"Obnovit ze zálohy","chooseBackupFile":"Vybrat soubor zálohy","executeRestore":"Obnovit","lastBackup":"Poslední záloha","noBackupYet":"Zatím žádná záloha","autoBackupStep":"1. Automaticky uložit aktuální úplnou zálohu","recordsUnit":" záznamů","skipped":"Přeskočeno","errInvalidJson":"Neplatný JSON","errBadFormat":"Nesprávný formát","errNoValidDecks":"Žádné platné balíčky","errBadVersion":"Nepodporovaná verze","partialError":"Selhalo v průběhu. Stiskněte znovu pro opakování.","retryBtn":"Zkusit znovu","emptySkipped":"prázdné balíčky vynechány","support":"Podpora"},
  "ro": {"accuracy":"Precizie","addLanguage":"Adaugă limbă","again":"Din nou","all":"","approx":"~","audioOnly":"Doar audio","autoBackupStep":"1. Salvează automat copia completă actuală","back":"Înapoi","backup":"1. Salvează copia actuală","cancel":"Anulează","cardFormat":"Card","cardsUnit":" carduri","choice4":"4 variante","chooseBackupFile":"Alege fișierul de copie","chooseCsv":"Alege fișiere CSV","chooseJson":"2. Alege fișierul JSON","confirmCheck":"Am verificat conținutul","correct":"Corect","create":"Creează","csvExportAll":"Salvează toate pachetele ca CSV","csvExportDeck":"Salvează acest pachet ca CSV","csvImport":"Importă fișiere CSV","dataManage":"Date","daysUnit":" zile","deckLanguage":"Limba pachetului","deckName":"Numele pachetului","decksUnit":" pachete","deleteDeck":"Șterge pachetul","destination":"Destinație","didntKnow":"Nu știam","doImport":"Importă tot","done":"Gata","dupPolicy":"Pachete cu același nume","dupRename":"Redenumește cu limba","dupSkip":"Omite","emptySkipped":"pachetele goale au fost excluse","errBadFormat":"Format greșit","errBadVersion":"Versiune neacceptată","errInvalidJson":"JSON invalid","errNoValidDecks":"Niciun pachet valid","executeAdd":"Adaugă","executeReplace":"Înlocuiește","executeRestore":"Restaurează","fullBackupBtn":"Salvează copia completă","home":"Acasă","incorrect":"Greșit","jsonAddTitle":"Adaugă pachete din JSON","jsonDownload":"Descarcă toate pachetele (JSON)","knew":"Știam","lastBackup":"Ultima copie","learned":"Învățate","level":"Nivel","listen":"Ascultă","loading":"Se încarcă…","loginNeeded":"Conectează-te ca să-ți vezi pachetele","memorization":"Memorate","mistakeWait":"Greșeli în așteptare","newCards":"Noi","newDeck":"Pachet nou","newDeckPerFile":"Pachet nou pentru fiecare fișier","nextBlock":"Următorul","noBackupYet":"Încă nu ai nicio copie","noDecks":"Încă nu ai pachete","noWeak":"Încă nu ai cuvinte slabe","notStudied":"Nestudiat","partialError":"A eșuat pe parcurs. Apasă din nou pentru a reîncerca.","provisional":"estimare","quit":"Ieși","record":"Jurnal de studiu","recordsUnit":" înregistrări","remaining":"Rămase","rename":"Redenumește","reorder":"Reordonează","replaceTitle":"Înlocuiește toate cuvintele (JSON)","restoreTitle":"Restaurează din copie","result":"Sesiune încheiată","retryBtn":"Reîncearcă","review":"De revizuit","round":"O rundă","search":"Caută pachete","sec50":"50 sec","settings":"Setări","skipped":"Omise","streak":"Serie","studiedToday":"Studiat azi","studyTime":"Timp de studiu","support":"Susține","tagline":"Creată de o persoană care învață 10 limbi și urăște din suflet să memoreze cuvinte","tapReveal":"Atinge pentru a dezvălui","today":"Azi","total":"Total","unlimited":"Nelimitat","untilFinish":"până la final","weakRetry":"Doar cele slabe","weakWords":"Cuvinte slabe","wordDecks":"Pachete de cuvinte","wordsUnit":" cuvinte","xpGained":"XP câștigat"},
  "hu": {"accuracy":"Pontosság","addLanguage":"Nyelv hozzáadása","again":"Újra","all":"","approx":"~","audioOnly":"Csak hang","autoBackupStep":"1. Jelenlegi teljes mentés automatikus elmentése","back":"Vissza","backup":"1. Jelenlegi mentés elmentése","cancel":"Mégse","cardFormat":"Kártya","cardsUnit":" kártya","choice4":"4 választás","chooseBackupFile":"Mentésfájl kiválasztása","chooseCsv":"CSV-fájlok kiválasztása","chooseJson":"2. JSON-fájl kiválasztása","confirmCheck":"Ellenőriztem a tartalmat","correct":"Helyes","create":"Létrehozás","csvExportAll":"Összes csomag mentése CSV-ként","csvExportDeck":"Csomag mentése CSV-ként","csvImport":"CSV-fájlok importálása","dataManage":"Adatok","daysUnit":" nap","deckLanguage":"Csomag nyelve","deckName":"Csomag neve","decksUnit":" csomag","deleteDeck":"Csomag törlése","destination":"Cél","didntKnow":"Nem tudtam","doImport":"Összes importálása","done":"Kész","dupPolicy":"Azonos nevű csomagok","dupRename":"Átnevezés a nyelvvel","dupSkip":"Kihagyás","emptySkipped":"üres csomagok kihagyva","errBadFormat":"Hibás formátum","errBadVersion":"Nem támogatott verzió","errInvalidJson":"Érvénytelen JSON","errNoValidDecks":"Nincs érvényes csomag","executeAdd":"Hozzáadás","executeReplace":"Csere","executeRestore":"Visszaállítás","fullBackupBtn":"Teljes mentés elmentése","home":"Főoldal","incorrect":"Helytelen","jsonAddTitle":"Csomagok hozzáadása JSON-ból","jsonDownload":"Összes csomag letöltése (JSON)","knew":"Tudtam","lastBackup":"Utolsó mentés","learned":"Megtanult","level":"Szint","listen":"Meghallgatás","loading":"Betöltés…","loginNeeded":"Jelentkezz be a csomagjaid megtekintéséhez","memorization":"Megjegyzett","mistakeWait":"Hibák várakoznak","newCards":"Új","newDeck":"Új csomag","newDeckPerFile":"Fájlonként új csomag","nextBlock":"Következő","noBackupYet":"Még nincs mentés","noDecks":"Még nincsenek csomagok","noWeak":"Még nincsenek gyenge szavak","notStudied":"Nem tanult","partialError":"Félúton sikertelen. Nyomd meg újra az újrapróbáláshoz.","provisional":"becslés","quit":"Kilépés","record":"Tanulási napló","recordsUnit":" bejegyzés","remaining":"Hátralévő","rename":"Átnevezés","reorder":"Átrendezés","replaceTitle":"Összes szó cseréje (JSON)","restoreTitle":"Visszaállítás mentésből","result":"Munkamenet kész","retryBtn":"Újrapróbálás","review":"Ismétlésre vár","round":"Egy kör","search":"Csomagok keresése","sec50":"50 mp","settings":"Beállítások","skipped":"Kihagyva","streak":"Sorozat","studiedToday":"Ma tanult","studyTime":"Tanulási idő","support":"Támogatás","tagline":"Egy 10 nyelvet tanuló ember készítette, aki ki nem állhatja a szavak magolását","tapReveal":"Koppints a felfedéshez","today":"Ma","total":"Összesen","unlimited":"Korlátlan","untilFinish":"a befejezésig","weakRetry":"Csak a gyengék","weakWords":"Gyenge szavak","wordDecks":"Szókártyacsomagok","wordsUnit":" szó","xpGained":"Szerzett XP"},
  "hr": {"settings":"Postavke","record":"Zapis učenja","today":"Danas","cardsUnit":" kartica","streak":"Niz","daysUnit":" dana","accuracy":"Točnost","wordDecks":"Setovi riječi","all":"","decksUnit":" setova","total":"Ukupno","wordsUnit":" riječi","newDeck":"Novi set","jsonDownload":"Preuzmi sve setove (JSON)","addLanguage":"Dodaj jezik","reorder":"Promijeni redoslijed","done":"Gotovo","studiedToday":"Učeno danas","notStudied":"Nije učeno","memorization":"Zapamćeno","review":"Ponavljanje","newCards":"Novo","learned":"Naučeno","mistakeWait":"Pogreške za ponavljanje","remaining":"Preostalo","untilFinish":"do kraja","approx":"~","provisional":"procjena","back":"Natrag","sec50":"50 s","unlimited":"Neograničeno","round":"Jedan krug","weakRetry":"Samo teške","choice4":"4 izbora","cardFormat":"Kartice","audioOnly":"Samo zvuk","tapReveal":"Dodirni za prikaz","knew":"Znam","didntKnow":"Ne znam","quit":"Završi","correct":"Točno","incorrect":"Netočno","result":"Sesija završena","studyTime":"Vrijeme učenja","xpGained":"Osvojeni XP","level":"Razina","home":"Početna","again":"Ponovno","csvImport":"Uvezi CSV datoteke","destination":"Odredište","newDeckPerFile":"Novi set za svaku datoteku","deckLanguage":"Jezik seta","chooseCsv":"Odaberi CSV datoteke","doImport":"Uvezi sve","replaceTitle":"Zamijeni sve riječi (JSON)","backup":"1. Spremi trenutnu sigurnosnu kopiju","chooseJson":"2. Odaberi JSON datoteku","executeReplace":"Zamijeni","confirmCheck":"Sadržaj provjeren","tagline":"Aplikaciju je izradila osoba koja uči 10 jezika i uopće ne voli pamćenje riječi","loading":"Učitavanje…","loginNeeded":"Prijavi se da vidiš svoje setove","rename":"Preimenuj","deleteDeck":"Izbriši set","create":"Stvori","cancel":"Otkaži","deckName":"Naziv seta","noDecks":"Još nema setova","noWeak":"Još nema teških riječi","search":"Pretraži setove","listen":"Poslušaj","nextBlock":"Sljedeće","weakWords":"Teške riječi","dataManage":"Podaci","jsonAddTitle":"Dodaj setove iz JSON-a","dupPolicy":"Setovi istog naziva","dupRename":"Preimenuj prema jeziku","dupSkip":"Preskoči","executeAdd":"Dodaj","csvExportDeck":"Spremi ovaj set kao CSV","csvExportAll":"Spremi sve setove kao CSV","fullBackupBtn":"Spremi potpunu sigurnosnu kopiju","restoreTitle":"Vrati iz sigurnosne kopije","chooseBackupFile":"Odaberi datoteku sigurnosne kopije","executeRestore":"Vrati","lastBackup":"Posljednja sigurnosna kopija","noBackupYet":"Još nema sigurnosne kopije","autoBackupStep":"1. Automatski spremi trenutnu potpunu sigurnosnu kopiju","recordsUnit":" zapisa","skipped":"Preskočeno","errInvalidJson":"Nevaljan JSON","errBadFormat":"Pogrešan format","errNoValidDecks":"Nema valjanih setova","errBadVersion":"Nepodržana verzija","partialError":"Neuspjelo tijekom postupka. Pritisni ponovno za novi pokušaj.","retryBtn":"Pokušaj ponovno","emptySkipped":"prazni setovi izostavljeni","support":"Podrška"},
  "sr": {"settings":"Podešavanja","record":"Zapis učenja","today":"Danas","cardsUnit":" kartica","streak":"Niz","daysUnit":" dana","accuracy":"Tačnost","wordDecks":"Setovi reči","all":"","decksUnit":" setova","total":"Ukupno","wordsUnit":" reči","newDeck":"Novi set","jsonDownload":"Preuzmi sve setove (JSON)","addLanguage":"Dodaj jezik","reorder":"Promeni redosled","done":"Gotovo","studiedToday":"Učeno danas","notStudied":"Nije učeno","memorization":"Zapamćeno","review":"Ponavljanje","newCards":"Novo","learned":"Naučeno","mistakeWait":"Greške za ponavljanje","remaining":"Preostalo","untilFinish":"do kraja","approx":"~","provisional":"procena","back":"Nazad","sec50":"50 s","unlimited":"Neograničeno","round":"Jedan krug","weakRetry":"Samo teške","choice4":"4 izbora","cardFormat":"Kartice","audioOnly":"Samo zvuk","tapReveal":"Dodirni za prikaz","knew":"Znam","didntKnow":"Ne znam","quit":"Završi","correct":"Tačno","incorrect":"Netačno","result":"Sesija završena","studyTime":"Vreme učenja","xpGained":"Osvojeni XP","level":"Nivo","home":"Početna","again":"Ponovo","csvImport":"Uvezi CSV fajlove","destination":"Odredište","newDeckPerFile":"Novi set za svaki fajl","deckLanguage":"Jezik seta","chooseCsv":"Izaberi CSV fajlove","doImport":"Uvezi sve","replaceTitle":"Zameni sve reči (JSON)","backup":"1. Sačuvaj trenutnu rezervnu kopiju","chooseJson":"2. Izaberi JSON fajl","executeReplace":"Zameni","confirmCheck":"Sadržaj proveren","tagline":"Aplikaciju je napravila osoba koja uči 10 jezika i uopšte ne voli pamćenje reči","loading":"Učitavanje…","loginNeeded":"Prijavi se da vidiš svoje setove","rename":"Preimenuj","deleteDeck":"Obriši set","create":"Napravi","cancel":"Otkaži","deckName":"Naziv seta","noDecks":"Još nema setova","noWeak":"Još nema teških reči","search":"Pretraži setove","listen":"Poslušaj","nextBlock":"Sledeće","weakWords":"Teške reči","dataManage":"Podaci","jsonAddTitle":"Dodaj setove iz JSON-a","dupPolicy":"Setovi istog naziva","dupRename":"Preimenuj prema jeziku","dupSkip":"Preskoči","executeAdd":"Dodaj","csvExportDeck":"Sačuvaj ovaj set kao CSV","csvExportAll":"Sačuvaj sve setove kao CSV","fullBackupBtn":"Sačuvaj potpunu rezervnu kopiju","restoreTitle":"Vrati iz rezervne kopije","chooseBackupFile":"Izaberi fajl rezervne kopije","executeRestore":"Vrati","lastBackup":"Poslednja rezervna kopija","noBackupYet":"Još nema rezervne kopije","autoBackupStep":"1. Automatski sačuvaj trenutnu potpunu rezervnu kopiju","recordsUnit":" zapisa","skipped":"Preskočeno","errInvalidJson":"Nevažeći JSON","errBadFormat":"Pogrešan format","errNoValidDecks":"Nema važećih setova","errBadVersion":"Nepodržana verzija","partialError":"Nije uspelo tokom postupka. Pritisni ponovo za novi pokušaj.","retryBtn":"Pokušaj ponovo","emptySkipped":"prazni setovi izostavljeni","support":"Podrška"},
  "bg": {"accuracy":"Точност","addLanguage":"Добави език","again":"Отново","all":"","approx":"~","audioOnly":"Само аудио","autoBackupStep":"1. Автоматично запази текущото пълно резервно копие","back":"Назад","backup":"1. Запази текущото резервно копие","cancel":"Отказ","cardFormat":"Карта","cardsUnit":" карти","choice4":"4 избора","chooseBackupFile":"Избери файл с резервно копие","chooseCsv":"Избери CSV файлове","chooseJson":"2. Избери JSON файл","confirmCheck":"Проверих съдържанието","correct":"Вярно","create":"Създай","csvExportAll":"Запази всички комплекти като CSV","csvExportDeck":"Запази този комплект като CSV","csvImport":"Импорт на CSV файлове","dataManage":"Данни","daysUnit":" дни","deckLanguage":"Език на комплекта","deckName":"Име на комплекта","decksUnit":" комплекта","deleteDeck":"Изтрий комплекта","destination":"Дестинация","didntKnow":"Не знаех","doImport":"Импортирай всички","done":"Готово","dupPolicy":"Комплекти с еднакво име","dupRename":"Преименувай с езика","dupSkip":"Пропусни","emptySkipped":"празните комплекти са изключени","errBadFormat":"Грешен формат","errBadVersion":"Неподдържана версия","errInvalidJson":"Невалиден JSON","errNoValidDecks":"Няма валидни комплекти","executeAdd":"Добави","executeReplace":"Замени","executeRestore":"Възстанови","fullBackupBtn":"Запази пълно резервно копие","home":"Начало","incorrect":"Грешно","jsonAddTitle":"Добави комплекти от JSON","jsonDownload":"Изтегли всички комплекти (JSON)","knew":"Знаех","lastBackup":"Последно резервно копие","learned":"Научени","level":"Ниво","listen":"Слушай","loading":"Зареждане…","loginNeeded":"Влез, за да видиш комплектите си","memorization":"Запомнени","mistakeWait":"Грешки в очакване","newCards":"Нови","newDeck":"Нов комплект","newDeckPerFile":"Нов комплект за всеки файл","nextBlock":"Следващ","noBackupYet":"Все още няма резервно копие","noDecks":"Все още няма комплекти","noWeak":"Все още няма слаби думи","notStudied":"Неучено","partialError":"Неуспешно по средата. Натисни отново за повторен опит.","provisional":"оценка","quit":"Изход","record":"Дневник на ученето","recordsUnit":" записа","remaining":"Оставащи","rename":"Преименувай","reorder":"Подреди отново","replaceTitle":"Замени всички думи (JSON)","restoreTitle":"Възстанови от резервно копие","result":"Сесията приключи","retryBtn":"Опитай отново","review":"За преговор","round":"Един кръг","search":"Търси комплекти","sec50":"50 сек","settings":"Настройки","skipped":"Пропуснати","streak":"Серия","studiedToday":"Учено днес","studyTime":"Време за учене","support":"Подкрепи","tagline":"Създадено от човек, който учи 10 езика и абсолютно мрази да запаметява думи","tapReveal":"Докосни за показване","today":"Днес","total":"Общо","unlimited":"Без ограничение","untilFinish":"до края","weakRetry":"Само слабите","weakWords":"Слаби думи","wordDecks":"Комплекти думи","wordsUnit":" думи","xpGained":"Спечелен XP"},
  "sk": {"settings":"Nastavenia","record":"Záznam štúdia","today":"Dnes","cardsUnit":" kartičiek","streak":"Séria","daysUnit":" dní","accuracy":"Úspešnosť","wordDecks":"Balíčky slovíčok","all":"","decksUnit":" balíčkov","total":"Spolu","wordsUnit":" slovíčok","newDeck":"Nový balíček","jsonDownload":"Stiahnuť všetky balíčky (JSON)","addLanguage":"Pridať jazyk","reorder":"Zmeniť poradie","done":"Hotovo","studiedToday":"Dnes študované","notStudied":"Neštudované","memorization":"Zapamätané","review":"Opakovanie","newCards":"Nové","learned":"Naučené","mistakeWait":"Chyby na opakovanie","remaining":"Zostáva","untilFinish":"do konca","approx":"~","provisional":"odhad","back":"Späť","sec50":"50 s","unlimited":"Neobmedzene","round":"Jedno kolo","weakRetry":"Len náročné","choice4":"4 možnosti","cardFormat":"Kartičky","audioOnly":"Len zvuk","tapReveal":"Ťuknite na zobrazenie","knew":"Viem","didntKnow":"Neviem","quit":"Ukončiť","correct":"Správne","incorrect":"Nesprávne","result":"Sedenie dokončené","studyTime":"Čas štúdia","xpGained":"Získané XP","level":"Úroveň","home":"Domov","again":"Znova","csvImport":"Importovať súbory CSV","destination":"Cieľové umiestnenie","newDeckPerFile":"Nový balíček pre každý súbor","deckLanguage":"Jazyk balíčka","chooseCsv":"Vybrať súbory CSV","doImport":"Importovať všetko","replaceTitle":"Nahradiť všetky slovíčka (JSON)","backup":"1. Uložiť aktuálnu zálohu","chooseJson":"2. Vybrať súbor JSON","executeReplace":"Nahradiť","confirmCheck":"Obsah skontrolovaný","tagline":"Aplikácia vytvorená človekom, ktorý sa učí 10 jazykov a úplne neznáša učenie slovíčok naspamäť","loading":"Načítava sa…","loginNeeded":"Prihláste sa, aby ste videli svoje balíčky","rename":"Premenovať","deleteDeck":"Vymazať balíček","create":"Vytvoriť","cancel":"Zrušiť","deckName":"Názov balíčka","noDecks":"Zatiaľ žiadne balíčky","noWeak":"Zatiaľ žiadne náročné slovíčka","search":"Hľadať balíčky","listen":"Vypočuť","nextBlock":"Ďalej","weakWords":"Náročné slovíčka","dataManage":"Dáta","jsonAddTitle":"Pridať balíčky z JSON","dupPolicy":"Balíčky s rovnakým názvom","dupRename":"Premenovať podľa jazyka","dupSkip":"Preskočiť","executeAdd":"Pridať","csvExportDeck":"Uložiť tento balíček ako CSV","csvExportAll":"Uložiť všetky balíčky ako CSV","fullBackupBtn":"Uložiť úplnú zálohu","restoreTitle":"Obnoviť zo zálohy","chooseBackupFile":"Vybrať súbor zálohy","executeRestore":"Obnoviť","lastBackup":"Posledná záloha","noBackupYet":"Zatiaľ žiadna záloha","autoBackupStep":"1. Automaticky uložiť aktuálnu úplnú zálohu","recordsUnit":" záznamov","skipped":"Preskočené","errInvalidJson":"Neplatný JSON","errBadFormat":"Nesprávny formát","errNoValidDecks":"Žiadne platné balíčky","errBadVersion":"Nepodporovaná verzia","partialError":"Zlyhalo v priebehu. Stlačte znova na opakovanie.","retryBtn":"Skúsiť znova","emptySkipped":"prázdne balíčky vynechané","support":"Podpora"},
  "lt": {"settings":"Nustatymai","record":"Mokymosi įrašas","today":"Šiandien","cardsUnit":" kortelių","streak":"Serija","daysUnit":" dienų","accuracy":"Tikslumas","wordDecks":"Žodžių rinkiniai","all":"","decksUnit":" rinkinių","total":"Iš viso","wordsUnit":" žodžių","newDeck":"Naujas rinkinys","jsonDownload":"Atsisiųsti visus rinkinius (JSON)","addLanguage":"Pridėti kalbą","reorder":"Pertvarkyti","done":"Atlikta","studiedToday":"Mokytasi šiandien","notStudied":"Nesimokyta","memorization":"Įsiminta","review":"Pakartoti","newCards":"Naujos","learned":"Išmokta","mistakeWait":"Laukiančios klaidos","remaining":"Liko","untilFinish":"iki pabaigos","approx":"~","provisional":"apytiksliai","back":"Atgal","sec50":"50 sek.","unlimited":"Neribota","round":"Vienas ratas","weakRetry":"Tik silpni","choice4":"4 variantai","cardFormat":"Kortelė","audioOnly":"Tik garsas","tapReveal":"Bakstelėti ir pamatyti","knew":"Žinojau","didntKnow":"Nežinojau","quit":"Baigti","correct":"Teisinga","incorrect":"Neteisinga","result":"Sesija baigta","studyTime":"Mokymosi laikas","xpGained":"Gauta XP","level":"Lygis","home":"Pradžia","again":"Dar kartą","csvImport":"Importuoti CSV failus","destination":"Tikslas","newDeckPerFile":"Naujas rinkinys kiekvienam failui","deckLanguage":"Rinkinio kalba","chooseCsv":"Pasirinkti CSV failus","doImport":"Importuoti visus","replaceTitle":"Pakeisti visus žodžius (JSON)","backup":"1. Išsaugoti dabartinę atsarginę kopiją","chooseJson":"2. Pasirinkti JSON failą","executeReplace":"Pakeisti","confirmCheck":"Patikrinau turinį","tagline":"Programėlę sukūrė 10 kalbų besimokantis žmogus, kuris labai nekenčia mokytis žodžių atmintinai","loading":"Kraunama…","loginNeeded":"Prisijunkite, kad matytumėte rinkinius","rename":"Pervadinti","deleteDeck":"Ištrinti rinkinį","create":"Sukurti","cancel":"Atšaukti","deckName":"Rinkinio pavadinimas","noDecks":"Dar nėra rinkinių","noWeak":"Dar nėra silpnų žodžių","search":"Ieškoti rinkinių","listen":"Klausytis","nextBlock":"Toliau","weakWords":"Silpni žodžiai","dataManage":"Duomenys","jsonAddTitle":"Pridėti rinkinius iš JSON","dupPolicy":"To paties pavadinimo rinkiniai","dupRename":"Pervadinti su kalba","dupSkip":"Praleisti","executeAdd":"Pridėti","csvExportDeck":"Išsaugoti šį rinkinį kaip CSV","csvExportAll":"Išsaugoti visus rinkinius kaip CSV","fullBackupBtn":"Išsaugoti pilną atsarginę kopiją","restoreTitle":"Atkurti iš atsarginės kopijos","chooseBackupFile":"Pasirinkti atsarginės kopijos failą","executeRestore":"Atkurti","lastBackup":"Paskutinė atsarginė kopija","noBackupYet":"Dar nėra atsarginės kopijos","autoBackupStep":"1. Automatiškai išsaugoti dabartinę pilną atsarginę kopiją","recordsUnit":" įrašų","skipped":"Praleista","errInvalidJson":"Netinkamas JSON","errBadFormat":"Neteisingas formatas","errNoValidDecks":"Nėra tinkamų rinkinių","errBadVersion":"Nepalaikoma versija","partialError":"Nepavyko viduryje. Paspauskite dar kartą, kad bandytumėte iš naujo.","retryBtn":"Bandyti dar kartą","emptySkipped":"tušti rinkiniai neįtraukti","support":"Parama"},
  "lv": {"settings":"Iestatījumi","record":"Mācību ieraksts","today":"Šodien","cardsUnit":" kartīšu","streak":"Sērija","daysUnit":" dienu","accuracy":"Precizitāte","wordDecks":"Vārdu komplekti","all":"","decksUnit":" komplektu","total":"Kopā","wordsUnit":" vārdu","newDeck":"Jauns komplekts","jsonDownload":"Lejupielādēt visus komplektus (JSON)","addLanguage":"Pievienot valodu","reorder":"Pārkārtot","done":"Gatavs","studiedToday":"Šodien mācīts","notStudied":"Nav mācīts","memorization":"Iegaumēts","review":"Atkārtot","newCards":"Jaunas","learned":"Iemācīts","mistakeWait":"Gaidošās kļūdas","remaining":"Atlicis","untilFinish":"līdz beigām","approx":"~","provisional":"aptuveni","back":"Atpakaļ","sec50":"50 sek.","unlimited":"Bez ierobežojuma","round":"Viena kārta","weakRetry":"Tikai vājie","choice4":"4 izvēles","cardFormat":"Kartīte","audioOnly":"Tikai audio","tapReveal":"Pieskarieties, lai parādītu","knew":"Zināju","didntKnow":"Nezināju","quit":"Beigt","correct":"Pareizi","incorrect":"Nepareizi","result":"Sesija pabeigta","studyTime":"Mācību laiks","xpGained":"Iegūts XP","level":"Līmenis","home":"Sākums","again":"Vēlreiz","csvImport":"Importēt CSV failus","destination":"Galamērķis","newDeckPerFile":"Jauns komplekts katram failam","deckLanguage":"Komplekta valoda","chooseCsv":"Izvēlēties CSV failus","doImport":"Importēt visus","replaceTitle":"Aizstāt visus vārdus (JSON)","backup":"1. Saglabāt pašreizējo rezerves kopiju","chooseJson":"2. Izvēlēties JSON failu","executeReplace":"Aizstāt","confirmCheck":"Es pārbaudīju saturu","tagline":"Lietotni izveidoja 10 valodu apguvējs, kurš ļoti ienīst vārdu iegaumēšanu","loading":"Ielādē…","loginNeeded":"Piesakieties, lai redzētu komplektus","rename":"Pārdēvēt","deleteDeck":"Dzēst komplektu","create":"Izveidot","cancel":"Atcelt","deckName":"Komplekta nosaukums","noDecks":"Vēl nav komplektu","noWeak":"Vēl nav vāju vārdu","search":"Meklēt komplektus","listen":"Klausīties","nextBlock":"Tālāk","weakWords":"Vājie vārdi","dataManage":"Dati","jsonAddTitle":"Pievienot komplektus no JSON","dupPolicy":"Komplekti ar vienādu nosaukumu","dupRename":"Pārdēvēt ar valodu","dupSkip":"Izlaist","executeAdd":"Pievienot","csvExportDeck":"Saglabāt šo komplektu kā CSV","csvExportAll":"Saglabāt visus komplektus kā CSV","fullBackupBtn":"Saglabāt pilnu rezerves kopiju","restoreTitle":"Atjaunot no rezerves kopijas","chooseBackupFile":"Izvēlēties rezerves kopijas failu","executeRestore":"Atjaunot","lastBackup":"Pēdējā rezerves kopija","noBackupYet":"Vēl nav rezerves kopijas","autoBackupStep":"1. Automātiski saglabāt pašreizējo pilno rezerves kopiju","recordsUnit":" ierakstu","skipped":"Izlaists","errInvalidJson":"Nederīgs JSON","errBadFormat":"Nepareizs formāts","errNoValidDecks":"Nav derīgu komplektu","errBadVersion":"Neatbalstīta versija","partialError":"Neizdevās pa vidu. Nospiediet vēlreiz, lai mēģinātu atkārtoti.","retryBtn":"Mēģināt vēlreiz","emptySkipped":"tukšie komplekti izslēgti","support":"Atbalsts"},
  "et": {"settings":"Seaded","record":"Õppimise kirje","today":"Täna","cardsUnit":" kaarti","streak":"Jada","daysUnit":" päeva","accuracy":"Täpsus","wordDecks":"Sõnapakid","all":"","decksUnit":" pakki","total":"Kokku","wordsUnit":" sõna","newDeck":"Uus pakk","jsonDownload":"Laadi alla kõik pakid (JSON)","addLanguage":"Lisa keel","reorder":"Järjesta ümber","done":"Valmis","studiedToday":"Täna õpitud","notStudied":"Pole õpitud","memorization":"Meelde jäetud","review":"Korda","newCards":"Uued","learned":"Õpitud","mistakeWait":"Ootavad vead","remaining":"Jäänud","untilFinish":"lõpuni","approx":"~","provisional":"hinnanguliselt","back":"Tagasi","sec50":"50 sek","unlimited":"Piiramatu","round":"Üks ring","weakRetry":"Ainult nõrgad","choice4":"4 valikut","cardFormat":"Õppekaart","audioOnly":"Ainult heli","tapReveal":"Puuduta, et näha","knew":"Teadsin","didntKnow":"Ei teadnud","quit":"Lõpeta","correct":"Õige","incorrect":"Vale","result":"Seanss lõpetatud","studyTime":"Õppimisaeg","xpGained":"Saadud XP","level":"Tase","home":"Avaleht","again":"Uuesti","csvImport":"Impordi CSV-faile","destination":"Sihtkoht","newDeckPerFile":"Iga faili kohta uus pakk","deckLanguage":"Paki keel","chooseCsv":"Vali CSV-failid","doImport":"Impordi kõik","replaceTitle":"Asenda kõik sõnad (JSON)","backup":"1. Salvesta praegune varukoopia","chooseJson":"2. Vali JSON-fail","executeReplace":"Asenda","confirmCheck":"Kontrollisin sisu","tagline":"Rakenduse tegi 10 keele õppija, kes vihkab sõnade päheõppimist","loading":"Laadimine…","loginNeeded":"Logi sisse, et näha oma pakke","rename":"Nimeta ümber","deleteDeck":"Kustuta pakk","create":"Loo","cancel":"Tühista","deckName":"Paki nimi","noDecks":"Pakke veel pole","noWeak":"Nõrku sõnu veel pole","search":"Otsi pakke","listen":"Kuula","nextBlock":"Järgmine","weakWords":"Nõrgad sõnad","dataManage":"Andmed","jsonAddTitle":"Lisa pakid JSON-ist","dupPolicy":"Samanimelised pakid","dupRename":"Nimeta keelega ümber","dupSkip":"Jäta vahele","executeAdd":"Lisa","csvExportDeck":"Salvesta see pakk CSV-na","csvExportAll":"Salvesta kõik pakid CSV-na","fullBackupBtn":"Salvesta täielik varukoopia","restoreTitle":"Taasta varukoopiast","chooseBackupFile":"Vali varukoopiafail","executeRestore":"Taasta","lastBackup":"Viimane varukoopia","noBackupYet":"Varukoopiat veel pole","autoBackupStep":"1. Salvesta praegune täielik varukoopia automaatselt","recordsUnit":" kirjet","skipped":"Vahele jäetud","errInvalidJson":"Vigane JSON","errBadFormat":"Vale vorming","errNoValidDecks":"Kehtivaid pakke pole","errBadVersion":"Toetamata versioon","partialError":"Ebaõnnestus poole peal. Uuesti proovimiseks vajuta veel kord.","retryBtn":"Proovi uuesti","emptySkipped":"tühjad pakid välja jäetud","support":"Toetus"},
  "is": {"settings":"Stillingar","record":"Námsfærsla","today":"Í dag","cardsUnit":" spjöld","streak":"Röð","daysUnit":" dagar","accuracy":"Nákvæmni","wordDecks":"Orðastokkar","all":"","decksUnit":" stokkar","total":"Samtals","wordsUnit":" orð","newDeck":"Nýr stokkur","jsonDownload":"Sækja alla stokka (JSON)","addLanguage":"Bæta við tungumáli","reorder":"Endurraða","done":"Lokið","studiedToday":"Lært í dag","notStudied":"Ekki lært","memorization":"Munað","review":"Endurtaka","newCards":"Ný","learned":"Lært","mistakeWait":"Mistök í bið","remaining":"Eftir","untilFinish":"þar til lokið","approx":"~","provisional":"áætlað","back":"Til baka","sec50":"50 sek.","unlimited":"Ótakmarkað","round":"Ein umferð","weakRetry":"Aðeins veik","choice4":"4 valmöguleikar","cardFormat":"Spjald","audioOnly":"Aðeins hljóð","tapReveal":"Smelltu til að sýna","knew":"Ég vissi það","didntKnow":"Ég vissi það ekki","quit":"Hætta","correct":"Rétt","incorrect":"Rangt","result":"Lotu lokið","studyTime":"Námstími","xpGained":"XP fengið","level":"Stig","home":"Heim","again":"Aftur","csvImport":"Flytja inn CSV-skrár","destination":"Áfangastaður","newDeckPerFile":"Nýr stokkur fyrir hverja skrá","deckLanguage":"Tungumál stokks","chooseCsv":"Velja CSV-skrár","doImport":"Flytja allt inn","replaceTitle":"Skipta út öllum orðum (JSON)","backup":"1. Vista núverandi öryggisafrit","chooseJson":"2. Velja JSON-skrá","executeReplace":"Skipta út","confirmCheck":"Ég yfirfór innihaldið","tagline":"Búið til af manneskju sem lærir 10 tungumál og hatar að læra orð utanbókar","loading":"Hleður…","loginNeeded":"Skráðu þig inn til að sjá stokkana þína","rename":"Endurnefna","deleteDeck":"Eyða stokki","create":"Búa til","cancel":"Hætta við","deckName":"Heiti stokks","noDecks":"Engir stokkar enn","noWeak":"Engin veik orð enn","search":"Leita að stokkum","listen":"Hlusta","nextBlock":"Næst","weakWords":"Veik orð","dataManage":"Gögn","jsonAddTitle":"Bæta stokkum við úr JSON","dupPolicy":"Stokkar með sama heiti","dupRename":"Endurnefna með tungumáli","dupSkip":"Sleppa","executeAdd":"Bæta við","csvExportDeck":"Vista þennan stokk sem CSV","csvExportAll":"Vista alla stokka sem CSV","fullBackupBtn":"Vista fullt öryggisafrit","restoreTitle":"Endurheimta úr öryggisafriti","chooseBackupFile":"Velja öryggisafritsskrá","executeRestore":"Endurheimta","lastBackup":"Síðasta öryggisafrit","noBackupYet":"Ekkert öryggisafrit enn","autoBackupStep":"1. Vista núverandi fullt öryggisafrit sjálfkrafa","recordsUnit":" færslur","skipped":"Sleppt","errInvalidJson":"Ógilt JSON","errBadFormat":"Rangt snið","errNoValidDecks":"Engir gildir stokkar","errBadVersion":"Útgáfa ekki studd","partialError":"Mistókst í miðju ferli. Ýttu aftur til að reyna á ný.","retryBtn":"Reyna aftur","emptySkipped":"tómum stokkum sleppt","support":"Stuðningur"},
  "ca": {"accuracy":"Precisió","addLanguage":"Afegeix idioma","again":"Un altre cop","all":"","approx":"~","audioOnly":"Només àudio","autoBackupStep":"1. Desa automàticament la còpia completa actual","back":"Enrere","backup":"1. Desa la còpia actual","cancel":"Cancel·la","cardFormat":"Targeta","cardsUnit":" targetes","choice4":"4 opcions","chooseBackupFile":"Tria el fitxer de còpia","chooseCsv":"Tria fitxers CSV","chooseJson":"2. Tria el fitxer JSON","confirmCheck":"He comprovat el contingut","correct":"Correcte","create":"Crea","csvExportAll":"Desa tots els malls com a CSV","csvExportDeck":"Desa aquest mall com a CSV","csvImport":"Importa fitxers CSV","dataManage":"Dades","daysUnit":" dies","deckLanguage":"Idioma del mall","deckName":"Nom del mall","decksUnit":" malls","deleteDeck":"Suprimeix el mall","destination":"Destinació","didntKnow":"No ho sabia","doImport":"Importa-ho tot","done":"Fet","dupPolicy":"Malls amb el mateix nom","dupRename":"Canvia el nom amb l'idioma","dupSkip":"Omet","emptySkipped":"malls buits exclosos","errBadFormat":"Format incorrecte","errBadVersion":"Versió no compatible","errInvalidJson":"JSON no vàlid","errNoValidDecks":"No hi ha malls vàlids","executeAdd":"Afegeix","executeReplace":"Substitueix","executeRestore":"Restaura","fullBackupBtn":"Desa la còpia completa","home":"Inici","incorrect":"Incorrecte","jsonAddTitle":"Afegeix malls des de JSON","jsonDownload":"Descarrega tots els malls (JSON)","knew":"Ho sabia","lastBackup":"Última còpia","learned":"Apreses","level":"Nivell","listen":"Escolta","loading":"S'està carregant…","loginNeeded":"Inicia la sessió per veure els teus malls","memorization":"Memoritzades","mistakeWait":"Errors en espera","newCards":"Noves","newDeck":"Mall nou","newDeckPerFile":"Mall nou per fitxer","nextBlock":"Següent","noBackupYet":"Encara no hi ha cap còpia","noDecks":"Encara no hi ha malls","noWeak":"Encara no hi ha paraules febles","notStudied":"Sense estudiar","partialError":"Ha fallat a mig camí. Prem de nou per tornar-ho a provar.","provisional":"estimació","quit":"Surt","record":"Registre d'estudi","recordsUnit":" registres","remaining":"Restants","rename":"Canvia el nom","reorder":"Reordena","replaceTitle":"Substitueix totes les paraules (JSON)","restoreTitle":"Restaura des d'una còpia","result":"Sessió completada","retryBtn":"Torna-ho a provar","review":"Per repassar","round":"Una ronda","search":"Cerca malls","sec50":"50 s","settings":"Configuració","skipped":"Omesos","streak":"Ratxa","studiedToday":"Estudiat avui","studyTime":"Temps d'estudi","support":"Dona suport","tagline":"Fet per una persona que aprèn 10 idiomes i odia absolutament memoritzar paraules","tapReveal":"Toca per revelar","today":"Avui","total":"Total","unlimited":"Il·limitat","untilFinish":"per acabar","weakRetry":"Només les febles","weakWords":"Paraules febles","wordDecks":"Malls de paraules","wordsUnit":" paraules","xpGained":"XP guanyat"},
  "el": {"accuracy":"Ακρίβεια","addLanguage":"Προσθήκη γλώσσας","again":"Ξανά","all":"","approx":"~","audioOnly":"Μόνο ήχος","autoBackupStep":"1. Αυτόματη αποθήκευση τρέχοντος πλήρους αντιγράφου","back":"Πίσω","backup":"1. Αποθήκευση τρέχοντος αντιγράφου","cancel":"Ακύρωση","cardFormat":"Κάρτα","cardsUnit":" κάρτες","choice4":"4 επιλογές","chooseBackupFile":"Επιλογή αρχείου αντιγράφου","chooseCsv":"Επιλογή αρχείων CSV","chooseJson":"2. Επιλογή αρχείου JSON","confirmCheck":"Έλεγξα το περιεχόμενο","correct":"Σωστό","create":"Δημιουργία","csvExportAll":"Αποθήκευση όλων των σετ ως CSV","csvExportDeck":"Αποθήκευση αυτού του σετ ως CSV","csvImport":"Εισαγωγή αρχείων CSV","dataManage":"Δεδομένα","daysUnit":" ημέρες","deckLanguage":"Γλώσσα σετ","deckName":"Όνομα σετ","decksUnit":" σετ","deleteDeck":"Διαγραφή σετ","destination":"Προορισμός","didntKnow":"Δεν το ήξερα","doImport":"Εισαγωγή όλων","done":"Έτοιμο","dupPolicy":"Σετ με ίδιο όνομα","dupRename":"Μετονομασία με γλώσσα","dupSkip":"Παράλειψη","emptySkipped":"τα άδεια σετ εξαιρέθηκαν","errBadFormat":"Λάθος μορφή","errBadVersion":"Μη υποστηριζόμενη έκδοση","errInvalidJson":"Μη έγκυρο JSON","errNoValidDecks":"Δεν υπάρχουν έγκυρα σετ","executeAdd":"Προσθήκη","executeReplace":"Αντικατάσταση","executeRestore":"Επαναφορά","fullBackupBtn":"Αποθήκευση πλήρους αντιγράφου","home":"Αρχική","incorrect":"Λάθος","jsonAddTitle":"Προσθήκη σετ από JSON","jsonDownload":"Λήψη όλων των σετ (JSON)","knew":"Το ήξερα","lastBackup":"Τελευταίο αντίγραφο","learned":"Μαθημένες","level":"Επίπεδο","listen":"Ακρόαση","loading":"Φόρτωση…","loginNeeded":"Συνδέσου για να δεις τα σετ σου","memorization":"Απομνημονευμένες","mistakeWait":"Λάθη σε αναμονή","newCards":"Νέες","newDeck":"Νέο σετ","newDeckPerFile":"Νέο σετ ανά αρχείο","nextBlock":"Επόμενο","noBackupYet":"Δεν υπάρχει ακόμα αντίγραφο","noDecks":"Δεν υπάρχουν ακόμα σετ","noWeak":"Δεν υπάρχουν ακόμα αδύναμες λέξεις","notStudied":"Δεν μελετήθηκε","partialError":"Απέτυχε στη μέση. Πάτα ξανά για επανάληψη.","provisional":"εκτίμηση","quit":"Έξοδος","record":"Ημερολόγιο μελέτης","recordsUnit":" εγγραφές","remaining":"Απομένουν","rename":"Μετονομασία","reorder":"Αναδιάταξη","replaceTitle":"Αντικατάσταση όλων των λέξεων (JSON)","restoreTitle":"Επαναφορά από αντίγραφο","result":"Η συνεδρία ολοκληρώθηκε","retryBtn":"Επανάληψη","review":"Για επανάληψη","round":"Ένας γύρος","search":"Αναζήτηση σετ","sec50":"50 δευτ.","settings":"Ρυθμίσεις","skipped":"Παραλείφθηκαν","streak":"Σειρά","studiedToday":"Μελετήθηκε σήμερα","studyTime":"Χρόνος μελέτης","support":"Υποστήριξη","tagline":"Φτιαγμένο από άτομο που μαθαίνει 10 γλώσσες και μισεί απόλυτα να απομνημονεύει λέξεις","tapReveal":"Πάτα για εμφάνιση","today":"Σήμερα","total":"Σύνολο","unlimited":"Απεριόριστο","untilFinish":"μέχρι το τέλος","weakRetry":"Μόνο οι αδύναμες","weakWords":"Αδύναμες λέξεις","wordDecks":"Σετ λέξεων","wordsUnit":" λέξεις","xpGained":"XP που κερδήθηκε"},
  "tr": {"settings":"Ayarlar","record":"Çalışma kaydı","today":"Bugün","cardsUnit":" kart","streak":"Seri","daysUnit":" gün","accuracy":"Doğruluk","wordDecks":"Kelime desteleri","all":"","decksUnit":" deste","total":"Toplam","wordsUnit":" kelime","newDeck":"Yeni deste","jsonDownload":"Tüm desteleri indir (JSON)","addLanguage":"Dil ekle","reorder":"Yeniden sırala","done":"Bitti","studiedToday":"Bugün çalışıldı","notStudied":"Çalışılmadı","memorization":"Ezberlendi","review":"Tekrar","newCards":"Yeni","learned":"Öğrenildi","mistakeWait":"Bekleyen hatalar","remaining":"Kalan","untilFinish":"bitirmeye","approx":"~","provisional":"tahmini","back":"Geri","sec50":"50 sn","unlimited":"Sınırsız","round":"Bir tur","weakRetry":"Sadece zayıflar","choice4":"4 seçenek","cardFormat":"Bilgi kartı","audioOnly":"Sadece ses","tapReveal":"Göstermek için dokun","knew":"Biliyordum","didntKnow":"Bilmiyordum","quit":"Çık","correct":"Doğru","incorrect":"Yanlış","result":"Oturum tamamlandı","studyTime":"Çalışma süresi","xpGained":"Kazanılan XP","level":"Seviye","home":"Ana sayfa","again":"Tekrar","csvImport":"CSV dosyalarını içe aktar","destination":"Hedef","newDeckPerFile":"Her dosya için yeni deste","deckLanguage":"Deste dili","chooseCsv":"CSV dosyalarını seç","doImport":"Tümünü içe aktar","replaceTitle":"Tüm kelimeleri değiştir (JSON)","backup":"1. Mevcut yedeği kaydet","chooseJson":"2. JSON dosyasını seç","executeReplace":"Değiştir","confirmCheck":"İçeriği kontrol ettim","tagline":"Kelime ezberlemekten nefret eden 10 dil öğrenen biri tarafından yapıldı","loading":"Yükleniyor…","loginNeeded":"Destelerinizi görmek için giriş yapın","rename":"Yeniden adlandır","deleteDeck":"Desteyi sil","create":"Oluştur","cancel":"İptal","deckName":"Deste adı","noDecks":"Henüz deste yok","noWeak":"Henüz zayıf kelime yok","search":"Deste ara","listen":"Dinle","nextBlock":"Sonraki","weakWords":"Zayıf kelimeler","dataManage":"Veri","jsonAddTitle":"JSON'dan deste ekle","dupPolicy":"Aynı adlı desteler","dupRename":"Dille yeniden adlandır","dupSkip":"Atla","executeAdd":"Ekle","csvExportDeck":"Bu desteyi CSV olarak kaydet","csvExportAll":"Tüm desteleri CSV olarak kaydet","fullBackupBtn":"Tam yedeği kaydet","restoreTitle":"Yedekten geri yükle","chooseBackupFile":"Yedek dosyasını seç","executeRestore":"Geri yükle","lastBackup":"Son yedek","noBackupYet":"Henüz yedek yok","autoBackupStep":"1. Mevcut tam yedeği otomatik kaydet","recordsUnit":" kayıt","skipped":"Atlandı","errInvalidJson":"Geçersiz JSON","errBadFormat":"Yanlış biçim","errNoValidDecks":"Geçerli deste yok","errBadVersion":"Desteklenmeyen sürüm","partialError":"Yarıda başarısız oldu. Yeniden denemek için tekrar basın.","retryBtn":"Yeniden dene","emptySkipped":"boş desteler hariç tutuldu","support":"Destek"},
  "ru": {"settings":"Настройки","record":"История учёбы","today":"Сегодня","cardsUnit":" карточек","streak":"Серия","daysUnit":" дней","accuracy":"Точность","wordDecks":"Колоды слов","all":"","decksUnit":" колод","total":"Всего","wordsUnit":" слов","newDeck":"Новая колода","jsonDownload":"Скачать все колоды (JSON)","addLanguage":"Добавить язык","reorder":"Изменить порядок","done":"Готово","studiedToday":"Учился сегодня","notStudied":"Не учился","memorization":"Выучено","review":"Повторение","newCards":"Новые","learned":"Изучено","mistakeWait":"Ошибки ждут","remaining":"Осталось","untilFinish":"до конца","approx":"~","provisional":"оценка","back":"Назад","sec50":"50 сек","unlimited":"Без лимита","round":"Один круг","weakRetry":"Только слабые","choice4":"4 варианта","cardFormat":"Карточка","audioOnly":"Только звук","tapReveal":"Нажмите, чтобы показать","knew":"Знал(а)","didntKnow":"Не знал(а)","quit":"Выйти","correct":"Правильно","incorrect":"Неправильно","result":"Сессия завершена","studyTime":"Время учёбы","xpGained":"Получено XP","level":"Уровень","home":"Главная","again":"Ещё раз","csvImport":"Импорт CSV-файлов","destination":"Куда","newDeckPerFile":"Новая колода для каждого файла","deckLanguage":"Язык колоды","chooseCsv":"Выбрать CSV-файлы","doImport":"Импортировать всё","replaceTitle":"Заменить все слова (JSON)","backup":"1. Сохранить текущую резервную копию","chooseJson":"2. Выбрать JSON-файл","executeReplace":"Заменить","confirmCheck":"Я проверил(а) содержимое","tagline":"Приложение от изучающей 10 языков, которая терпеть не может зубрить слова","loading":"Загрузка…","loginNeeded":"Войдите, чтобы видеть свои колоды","rename":"Переименовать","deleteDeck":"Удалить колоду","create":"Создать","cancel":"Отмена","deckName":"Название колоды","noDecks":"Колод пока нет","noWeak":"Слабых слов пока нет","search":"Поиск колод","listen":"Слушать","nextBlock":"Далее","weakWords":"Слабые слова","dataManage":"Данные","jsonAddTitle":"Добавить колоды из JSON","dupPolicy":"Колоды с одинаковым названием","dupRename":"Переименовать с языком","dupSkip":"Пропустить","executeAdd":"Добавить","csvExportDeck":"Сохранить эту колоду как CSV","csvExportAll":"Сохранить все колоды как CSV","fullBackupBtn":"Сохранить полную резервную копию","restoreTitle":"Восстановить из резервной копии","chooseBackupFile":"Выбрать файл резервной копии","executeRestore":"Восстановить","lastBackup":"Последняя резервная копия","noBackupYet":"Резервной копии пока нет","autoBackupStep":"1. Автосохранение текущей полной копии","recordsUnit":" записей","skipped":"Пропущено","errInvalidJson":"Недействительный JSON","errBadFormat":"Неверный формат","errNoValidDecks":"Нет действительных колод","errBadVersion":"Неподдерживаемая версия","partialError":"Сбой в процессе. Нажмите ещё раз.","retryBtn":"Повторить","emptySkipped":"пустые колоды исключены","support":"Поддержать"},
  "uk": {"settings":"Налаштування","record":"Історія навчання","today":"Сьогодні","cardsUnit":" карток","streak":"Серія","daysUnit":" днів","accuracy":"Точність","wordDecks":"Колоди слів","all":"","decksUnit":" колод","total":"Всього","wordsUnit":" слів","newDeck":"Нова колода","jsonDownload":"Завантажити всі колоди (JSON)","addLanguage":"Додати мову","reorder":"Змінити порядок","done":"Готово","studiedToday":"Навчався сьогодні","notStudied":"Не навчався","memorization":"Вивчено","review":"Повторення","newCards":"Нові","learned":"Вивчено","mistakeWait":"Помилки чекають","remaining":"Залишилося","untilFinish":"до кінця","approx":"~","provisional":"оцінка","back":"Назад","sec50":"50 сек","unlimited":"Без обмежень","round":"Одне коло","weakRetry":"Лише слабкі","choice4":"4 варіанти","cardFormat":"Картка","audioOnly":"Лише звук","tapReveal":"Торкніться, щоб показати","knew":"Знав(ла)","didntKnow":"Не знав(ла)","quit":"Вийти","correct":"Правильно","incorrect":"Неправильно","result":"Сесію завершено","studyTime":"Час навчання","xpGained":"Отримано XP","level":"Рівень","home":"Головна","again":"Ще раз","csvImport":"Імпорт CSV-файлів","destination":"Куди","newDeckPerFile":"Нова колода для кожного файлу","deckLanguage":"Мова колоди","chooseCsv":"Вибрати CSV-файли","doImport":"Імпортувати все","replaceTitle":"Замінити всі слова (JSON)","backup":"1. Зберегти поточну резервну копію","chooseJson":"2. Вибрати JSON-файл","executeReplace":"Замінити","confirmCheck":"Я перевірив(ла) вміст","tagline":"Застосунок від вивчаючої 10 мов, яка терпіти не може зубрити слова","loading":"Завантаження…","loginNeeded":"Увійдіть, щоб бачити свої колоди","rename":"Перейменувати","deleteDeck":"Видалити колоду","create":"Створити","cancel":"Скасувати","deckName":"Назва колоди","noDecks":"Колод ще немає","noWeak":"Слабких слів ще немає","search":"Пошук колод","listen":"Слухати","nextBlock":"Далі","weakWords":"Слабкі слова","dataManage":"Дані","jsonAddTitle":"Додати колоди з JSON","dupPolicy":"Колоди з однаковою назвою","dupRename":"Перейменувати з мовою","dupSkip":"Пропустити","executeAdd":"Додати","csvExportDeck":"Зберегти цю колоду як CSV","csvExportAll":"Зберегти всі колоди як CSV","fullBackupBtn":"Зберегти повну резервну копію","restoreTitle":"Відновити з резервної копії","chooseBackupFile":"Вибрати файл резервної копії","executeRestore":"Відновити","lastBackup":"Остання резервна копія","noBackupYet":"Резервної копії ще немає","autoBackupStep":"1. Автозбереження поточної повної копії","recordsUnit":" записів","skipped":"Пропущено","errInvalidJson":"Недійсний JSON","errBadFormat":"Неправильний формат","errNoValidDecks":"Немає дійсних колод","errBadVersion":"Непідтримувана версія","partialError":"Збій у процесі. Натисніть ще раз.","retryBtn":"Повторити","emptySkipped":"порожні колоди виключено","support":"Підтримати"},
  "ar": {"settings":"الإعدادات","record":"سجل الدراسة","today":"اليوم","cardsUnit":" بطاقة","streak":"السلسلة","daysUnit":" يوم","accuracy":"الدقة","wordDecks":"مجموعات الكلمات","all":"","decksUnit":" مجموعة","total":"المجموع","wordsUnit":" كلمة","newDeck":"مجموعة جديدة","jsonDownload":"تنزيل كل المجموعات (JSON)","addLanguage":"إضافة لغة","reorder":"إعادة الترتيب","done":"تم","studiedToday":"درست اليوم","notStudied":"لم تدرس","memorization":"تم الحفظ","review":"مراجعة","newCards":"جديد","learned":"تم تعلمه","mistakeWait":"أخطاء بانتظارك","remaining":"المتبقي","untilFinish":"حتى الانتهاء","approx":"~","provisional":"تقدير","back":"رجوع","sec50":"50 ثانية","unlimited":"بلا حدود","round":"جولة واحدة","weakRetry":"الضعيفة فقط","choice4":"4 خيارات","cardFormat":"بطاقة تعليمية","audioOnly":"صوت فقط","tapReveal":"انقر للكشف","knew":"كنت أعرفها","didntKnow":"لم أعرفها","quit":"خروج","correct":"صحيح","incorrect":"غير صحيح","result":"انتهت الجلسة","studyTime":"وقت الدراسة","xpGained":"XP المكتسبة","level":"المستوى","home":"الرئيسية","again":"مرة أخرى","csvImport":"استيراد ملفات CSV","destination":"الوجهة","newDeckPerFile":"مجموعة جديدة لكل ملف","deckLanguage":"لغة المجموعة","chooseCsv":"اختيار ملفات CSV","doImport":"استيراد الكل","replaceTitle":"استبدال كل الكلمات (JSON)","backup":"1. حفظ النسخة الاحتياطية الحالية","chooseJson":"2. اختيار ملف JSON","executeReplace":"استبدال","confirmCheck":"لقد تحققت من المحتوى","tagline":"تطبيق من متعلمة 10 لغات تكره حفظ الكلمات بشدة","loading":"جارٍ التحميل…","loginNeeded":"سجل الدخول لرؤية مجموعاتك","rename":"إعادة تسمية","deleteDeck":"حذف المجموعة","create":"إنشاء","cancel":"إلغاء","deckName":"اسم المجموعة","noDecks":"لا مجموعات بعد","noWeak":"لا كلمات ضعيفة بعد","search":"بحث في المجموعات","listen":"استماع","nextBlock":"التالي","weakWords":"الكلمات الضعيفة","dataManage":"البيانات","jsonAddTitle":"إضافة مجموعات من JSON","dupPolicy":"المجموعات بنفس الاسم","dupRename":"إعادة التسمية مع اللغة","dupSkip":"تخطي","executeAdd":"إضافة","csvExportDeck":"حفظ هذه المجموعة كـ CSV","csvExportAll":"حفظ كل المجموعات كـ CSV","fullBackupBtn":"حفظ نسخة احتياطية كاملة","restoreTitle":"الاستعادة من النسخة الاحتياطية","chooseBackupFile":"اختيار ملف النسخة الاحتياطية","executeRestore":"استعادة","lastBackup":"آخر نسخة احتياطية","noBackupYet":"لا نسخة احتياطية بعد","autoBackupStep":"1. حفظ تلقائي للنسخة الكاملة الحالية","recordsUnit":" سجل","skipped":"تم التخطي","errInvalidJson":"JSON غير صالح","errBadFormat":"تنسيق خاطئ","errNoValidDecks":"لا مجموعات صالحة","errBadVersion":"إصدار غير مدعوم","partialError":"فشل في المنتصف. اضغط مرة أخرى للمحاولة.","retryBtn":"إعادة المحاولة","emptySkipped":"تم استبعاد المجموعات الفارغة","support":"دعم"},
  "hi": {"accuracy":"सटीकता","addLanguage":"भाषा जोड़ें","again":"फिर से","all":"","approx":"~","audioOnly":"सिर्फ़ ऑडियो","autoBackupStep":"1. मौजूदा पूरा बैकअप अपने आप सहेजें","back":"वापस","backup":"1. मौजूदा बैकअप सहेजें","cancel":"रद्द करें","cardFormat":"फ़्लैशकार्ड","cardsUnit":" कार्ड","choice4":"4 विकल्प","chooseBackupFile":"बैकअप फ़ाइल चुनें","chooseCsv":"CSV फ़ाइलें चुनें","chooseJson":"2. JSON फ़ाइल चुनें","confirmCheck":"मैंने सामग्री जाँच ली","correct":"सही","create":"बनाएँ","csvExportAll":"सभी डेक CSV में सहेजें","csvExportDeck":"यह डेक CSV में सहेजें","csvImport":"CSV फ़ाइलें आयात करें","dataManage":"डेटा","daysUnit":" दिन","deckLanguage":"डेक की भाषा","deckName":"डेक का नाम","decksUnit":" डेक","deleteDeck":"डेक हटाएँ","destination":"गंतव्य","didntKnow":"नहीं आता था","doImport":"सभी आयात करें","done":"हो गया","dupPolicy":"एक ही नाम के डेक","dupRename":"भाषा के साथ नाम बदलें","dupSkip":"छोड़ें","emptySkipped":"खाली डेक छोड़े गए","errBadFormat":"गलत प्रारूप","errBadVersion":"असमर्थित संस्करण","errInvalidJson":"मान्य JSON नहीं","errNoValidDecks":"कोई मान्य डेक नहीं","executeAdd":"जोड़ें","executeReplace":"बदलें","executeRestore":"बहाल करें","fullBackupBtn":"पूरा बैकअप सहेजें","home":"होम","incorrect":"गलत","jsonAddTitle":"JSON से डेक जोड़ें","jsonDownload":"सभी डेक डाउनलोड करें (JSON)","knew":"आता था","lastBackup":"आखिरी बैकअप","learned":"सीखा","level":"स्तर","listen":"सुनें","loading":"लोड हो रहा है…","loginNeeded":"अपने डेक देखने के लिए लॉग इन करें","memorization":"याद किया","mistakeWait":"गलतियाँ बाकी","newCards":"नया","newDeck":"नया डेक","newDeckPerFile":"हर फ़ाइल के लिए नया डेक","nextBlock":"आगे","noBackupYet":"अभी कोई बैकअप नहीं","noDecks":"अभी कोई डेक नहीं","noWeak":"अभी कोई कमज़ोर शब्द नहीं","notStudied":"नहीं पढ़ा","partialError":"बीच में विफल। फिर कोशिश के लिए फिर दबाएँ।","provisional":"अनुमान","quit":"छोड़ें","record":"अध्ययन रिकॉर्ड","recordsUnit":" रिकॉर्ड","remaining":"बाकी","rename":"नाम बदलें","reorder":"क्रम बदलें","replaceTitle":"सभी शब्द बदलें (JSON)","restoreTitle":"बैकअप से बहाल करें","result":"सत्र पूरा","retryBtn":"फिर कोशिश करें","review":"दोहराव","round":"एक चक्र","search":"डेक खोजें","sec50":"50 सेकंड","settings":"सेटिंग्स","skipped":"छोड़े गए","streak":"लगातार दिन","studiedToday":"आज पढ़ा","studyTime":"अध्ययन समय","support":"सहायता","tagline":"शब्द याद करने से बिल्कुल नफ़रत करने वाली 10 भाषाएँ सीखने वाली ने बनाया ऐप","tapReveal":"देखने के लिए टैप करें","today":"आज","total":"कुल","unlimited":"असीमित","untilFinish":"पूरा करने तक","weakRetry":"सिर्फ़ कमज़ोर","weakWords":"कमज़ोर शब्द","wordDecks":"शब्द डेक","wordsUnit":" शब्द","xpGained":"मिला XP"},
  "bn": {"accuracy":"নির্ভুলতা","addLanguage":"ভাষা যোগ করুন","again":"আবার","all":"","approx":"~","audioOnly":"শুধু অডিও","autoBackupStep":"1. বর্তমান পূর্ণ ব্যাকআপ স্বয়ংক্রিয় সংরক্ষণ","back":"ফিরে যান","backup":"1. বর্তমান ব্যাকআপ সংরক্ষণ করুন","cancel":"বাতিল","cardFormat":"ফ্ল্যাশকার্ড","cardsUnit":" কার্ড","choice4":"4টি বিকল্প","chooseBackupFile":"ব্যাকআপ ফাইল বেছে নিন","chooseCsv":"CSV ফাইল বেছে নিন","chooseJson":"2. JSON ফাইল বেছে নিন","confirmCheck":"বিষয়বস্তু দেখেছি","correct":"সঠিক","create":"তৈরি করুন","csvExportAll":"সব ডেক CSV হিসেবে সংরক্ষণ করুন","csvExportDeck":"এই ডেক CSV হিসেবে সংরক্ষণ করুন","csvImport":"CSV ফাইল আমদানি","dataManage":"ডেটা","daysUnit":" দিন","deckLanguage":"ডেকের ভাষা","deckName":"ডেকের নাম","decksUnit":" ডেক","deleteDeck":"ডেক মুছুন","destination":"গন্তব্য","didntKnow":"জানতাম না","doImport":"সব আমদানি করুন","done":"হয়ে গেছে","dupPolicy":"একই নামের ডেক","dupRename":"ভাষাসহ নাম বদলান","dupSkip":"বাদ দিন","emptySkipped":"খালি ডেক বাদ দেওয়া হয়েছে","errBadFormat":"ভুল ফরম্যাট","errBadVersion":"অসমর্থিত সংস্করণ","errInvalidJson":"বৈধ JSON নয়","errNoValidDecks":"কোনো বৈধ ডেক নেই","executeAdd":"যোগ করুন","executeReplace":"বদলান","executeRestore":"পুনরুদ্ধার করুন","fullBackupBtn":"পূর্ণ ব্যাকআপ সংরক্ষণ করুন","home":"হোম","incorrect":"ভুল","jsonAddTitle":"JSON থেকে ডেক যোগ করুন","jsonDownload":"সব ডেক ডাউনলোড (JSON)","knew":"জানতাম","lastBackup":"শেষ ব্যাকআপ","learned":"শেখা হয়েছে","level":"স্তর","listen":"শুনুন","loading":"লোড হচ্ছে…","loginNeeded":"ডেক দেখতে লগ ইন করুন","memorization":"মুখস্থ","mistakeWait":"ভুল বাকি আছে","newCards":"নতুন","newDeck":"নতুন ডেক","newDeckPerFile":"প্রতি ফাইলে নতুন ডেক","nextBlock":"পরের","noBackupYet":"এখনো কোনো ব্যাকআপ নেই","noDecks":"এখনো কোনো ডেক নেই","noWeak":"এখনো কোনো দুর্বল শব্দ নেই","notStudied":"পড়েননি","partialError":"মাঝপথে ব্যর্থ। আবার চেষ্টা করতে আবার চাপুন।","provisional":"আনুমানিক","quit":"ছাড়ুন","record":"পড়ার রেকর্ড","recordsUnit":" রেকর্ড","remaining":"বাকি","rename":"নাম বদলান","reorder":"ক্রম বদলান","replaceTitle":"সব শব্দ বদলান (JSON)","restoreTitle":"ব্যাকআপ থেকে পুনরুদ্ধার","result":"সেশন শেষ","retryBtn":"আবার চেষ্টা করুন","review":"ঝালাই","round":"এক রাউন্ড","search":"ডেক খুঁজুন","sec50":"50 সেকেন্ড","settings":"সেটিংস","skipped":"বাদ দেওয়া হয়েছে","streak":"ধারাবাহিক দিন","studiedToday":"আজ পড়েছেন","studyTime":"পড়ার সময়","support":"সহায়তা","tagline":"শব্দ মুখস্থ করা একদম অপছন্দ করা 10 ভাষা শেখা একজনের তৈরি অ্যাপ","tapReveal":"দেখতে ট্যাপ করুন","today":"আজ","total":"মোট","unlimited":"সীমাহীন","untilFinish":"শেষ করতে","weakRetry":"শুধু দুর্বল","weakWords":"দুর্বল শব্দ","wordDecks":"শব্দের ডেক","wordsUnit":" শব্দ","xpGained":"পাওয়া XP"},
  "ur": {"settings":"ترتیبات","record":"مطالعے کا ریکارڈ","today":"آج","cardsUnit":" کارڈز","streak":"تسلسل","daysUnit":" دن","accuracy":"درستگی","wordDecks":"لفظ ڈیکس","all":"","decksUnit":" ڈیکس","total":"کل","wordsUnit":" الفاظ","newDeck":"نیا ڈیک","jsonDownload":"تمام ڈیکس ڈاؤن لوڈ کریں (JSON)","addLanguage":"زبان شامل کریں","reorder":"ترتیب بدلیں","done":"ہو گیا","studiedToday":"آج پڑھا","notStudied":"نہیں پڑھا","memorization":"یاد ہو گیا","review":"دہرائی","newCards":"نئے","learned":"سیکھ لیا","mistakeWait":"غلطیاں منتظر ہیں","remaining":"باقی","untilFinish":"ختم ہونے تک","approx":"~","provisional":"اندازہ","back":"واپس","sec50":"50 سیکنڈ","unlimited":"لامحدود","round":"ایک راؤنڈ","weakRetry":"صرف کمزور","choice4":"4 انتخاب","cardFormat":"فلیش کارڈ","audioOnly":"صرف آواز","tapReveal":"دکھانے کے لیے ٹیپ کریں","knew":"مجھے آتا تھا","didntKnow":"مجھے نہیں آتا تھا","quit":"چھوڑیں","correct":"درست","incorrect":"غلط","result":"سیشن مکمل","studyTime":"مطالعے کا وقت","xpGained":"XP حاصل ہوا","level":"سطح","home":"ہوم","again":"دوبارہ","csvImport":"CSV فائلیں درآمد کریں","destination":"منزل","newDeckPerFile":"ہر فائل کے لیے نیا ڈیک","deckLanguage":"ڈیک کی زبان","chooseCsv":"CSV فائلیں منتخب کریں","doImport":"سب درآمد کریں","replaceTitle":"تمام الفاظ بدلیں (JSON)","backup":"1. موجودہ بیک اپ محفوظ کریں","chooseJson":"2. JSON فائل منتخب کریں","executeReplace":"بدلیں","confirmCheck":"میں نے مواد جانچ لیا ہے","tagline":"10 زبانیں سیکھنے والی کا بنایا ہوا ایپ، جسے الفاظ یاد کرنا سخت ناپسند ہے","loading":"لوڈ ہو رہا ہے…","loginNeeded":"اپنے ڈیکس دیکھنے کے لیے لاگ ان کریں","rename":"نام بدلیں","deleteDeck":"ڈیک حذف کریں","create":"بنائیں","cancel":"منسوخ کریں","deckName":"ڈیک کا نام","noDecks":"ابھی کوئی ڈیک نہیں","noWeak":"ابھی کوئی کمزور لفظ نہیں","search":"ڈیکس تلاش کریں","listen":"سنیں","nextBlock":"اگلا","weakWords":"کمزور الفاظ","dataManage":"ڈیٹا","jsonAddTitle":"JSON سے ڈیکس شامل کریں","dupPolicy":"ایک جیسے نام والے ڈیکس","dupRename":"زبان کے ساتھ نام بدلیں","dupSkip":"چھوڑ دیں","executeAdd":"شامل کریں","csvExportDeck":"یہ ڈیک CSV کے طور پر محفوظ کریں","csvExportAll":"تمام ڈیکس CSV کے طور پر محفوظ کریں","fullBackupBtn":"مکمل بیک اپ محفوظ کریں","restoreTitle":"بیک اپ سے بحال کریں","chooseBackupFile":"بیک اپ فائل منتخب کریں","executeRestore":"بحال کریں","lastBackup":"آخری بیک اپ","noBackupYet":"ابھی کوئی بیک اپ نہیں","autoBackupStep":"1. موجودہ مکمل بیک اپ خودکار محفوظ کریں","recordsUnit":" ریکارڈز","skipped":"چھوڑ دیا گیا","errInvalidJson":"درست JSON نہیں","errBadFormat":"غلط فارمیٹ","errNoValidDecks":"کوئی درست ڈیک نہیں","errBadVersion":"غیر معاونت یافتہ ورژن","partialError":"درمیان میں ناکام۔ دوبارہ کوشش کے لیے پھر دبائیں۔","retryBtn":"دوبارہ کوشش کریں","emptySkipped":"خالی ڈیکس خارج کر دیے گئے","support":"سپورٹ"},
  "fa": {"settings":"تنظیمات","record":"سابقه مطالعه","today":"امروز","cardsUnit":" کارت","streak":"زنجیره","daysUnit":" روز","accuracy":"دقت","wordDecks":"دسته‌های واژه","all":"","decksUnit":" دسته","total":"مجموع","wordsUnit":" واژه","newDeck":"دسته جدید","jsonDownload":"دانلود همه دسته‌ها (JSON)","addLanguage":"افزودن زبان","reorder":"تغییر ترتیب","done":"تمام شد","studiedToday":"امروز خوانده شد","notStudied":"خوانده نشده","memorization":"حفظ شده","review":"مرور","newCards":"جدید","learned":"یاد گرفته شده","mistakeWait":"اشتباه‌ها در انتظارند","remaining":"باقی‌مانده","untilFinish":"تا پایان","approx":"~","provisional":"تخمین","back":"بازگشت","sec50":"50 ثانیه","unlimited":"نامحدود","round":"یک دور","weakRetry":"فقط ضعیف‌ها","choice4":"4 گزینه","cardFormat":"فلش‌کارت","audioOnly":"فقط صدا","tapReveal":"برای نمایش بزنید","knew":"می‌دانستم","didntKnow":"نمی‌دانستم","quit":"خروج","correct":"درست","incorrect":"نادرست","result":"جلسه تمام شد","studyTime":"زمان مطالعه","xpGained":"XP گرفته شد","level":"سطح","home":"خانه","again":"دوباره","csvImport":"وارد کردن فایل‌های CSV","destination":"مقصد","newDeckPerFile":"دسته جدید برای هر فایل","deckLanguage":"زبان دسته","chooseCsv":"انتخاب فایل‌های CSV","doImport":"وارد کردن همه","replaceTitle":"جایگزینی همه واژه‌ها (JSON)","backup":"1. ذخیره پشتیبان فعلی","chooseJson":"2. انتخاب فایل JSON","executeReplace":"جایگزینی","confirmCheck":"محتوا را بررسی کردم","tagline":"اپلیکیشنی ساختهٔ یادگیرندهٔ ۱۰ زبان که از حفظ کردن واژه‌ها متنفر است","loading":"در حال بارگذاری…","loginNeeded":"برای دیدن دسته‌هایتان وارد شوید","rename":"تغییر نام","deleteDeck":"حذف دسته","create":"ایجاد","cancel":"لغو","deckName":"نام دسته","noDecks":"هنوز دسته‌ای نیست","noWeak":"هنوز واژه ضعیفی نیست","search":"جستجوی دسته‌ها","listen":"گوش دادن","nextBlock":"بعدی","weakWords":"واژه‌های ضعیف","dataManage":"داده‌ها","jsonAddTitle":"افزودن دسته از JSON","dupPolicy":"دسته‌های هم‌نام","dupRename":"تغییر نام با زبان","dupSkip":"رد کردن","executeAdd":"افزودن","csvExportDeck":"ذخیره این دسته به‌صورت CSV","csvExportAll":"ذخیره همه دسته‌ها به‌صورت CSV","fullBackupBtn":"ذخیره پشتیبان کامل","restoreTitle":"بازیابی از پشتیبان","chooseBackupFile":"انتخاب فایل پشتیبان","executeRestore":"بازیابی","lastBackup":"آخرین پشتیبان","noBackupYet":"هنوز پشتیبانی نیست","autoBackupStep":"1. ذخیره خودکار پشتیبان کامل فعلی","recordsUnit":" رکورد","skipped":"رد شد","errInvalidJson":"JSON معتبر نیست","errBadFormat":"قالب اشتباه است","errNoValidDecks":"دسته معتبری نیست","errBadVersion":"نسخه پشتیبانی نمی‌شود","partialError":"در میانه کار ناموفق بود. برای تلاش دوباره بزنید.","retryBtn":"تلاش دوباره","emptySkipped":"دسته‌های خالی حذف شدند","support":"پشتیبانی"},
  "he": {"accuracy":"דיוק","addLanguage":"הוספת שפה","again":"שוב","all":"","approx":"~","audioOnly":"שמע בלבד","autoBackupStep":"1. שמירה אוטומטית של גיבוי מלא נוכחי","back":"חזרה","backup":"1. שמירת גיבוי נוכחי","cancel":"ביטול","cardFormat":"כרטיסיות","cardsUnit":" כרטיסים","choice4":"4 אפשרויות","chooseBackupFile":"בחירת קובץ גיבוי","chooseCsv":"בחירת קבצי CSV","chooseJson":"2. בחירת קובץ JSON","confirmCheck":"בדקתי את התוכן","correct":"נכון","create":"יצירה","csvExportAll":"שמירת כל החפיסות כ־CSV","csvExportDeck":"שמירת חפיסה זו כ־CSV","csvImport":"ייבוא קבצי CSV","dataManage":"נתונים","daysUnit":" ימים","deckLanguage":"שפת החפיסה","deckName":"שם החפיסה","decksUnit":" חפיסות","deleteDeck":"מחיקת חפיסה","destination":"יעד","didntKnow":"לא ידעתי","doImport":"ייבוא הכול","done":"סיום","dupPolicy":"חפיסות באותו שם","dupRename":"שינוי שם עם שפה","dupSkip":"דילוג","emptySkipped":"חפיסות ריקות הוחרגו","errBadFormat":"פורמט שגוי","errBadVersion":"גרסה לא נתמכת","errInvalidJson":"JSON לא תקין","errNoValidDecks":"אין חפיסות תקינות","executeAdd":"הוספה","executeReplace":"החלפה","executeRestore":"שחזור","fullBackupBtn":"שמירת גיבוי מלא","home":"בית","incorrect":"לא נכון","jsonAddTitle":"הוספת חפיסות מ־JSON","jsonDownload":"הורדת כל החפיסות (JSON)","knew":"ידעתי","lastBackup":"גיבוי אחרון","learned":"נלמד","level":"רמה","listen":"האזנה","loading":"טוען…","loginNeeded":"התחבר כדי לראות את החפיסות שלך","memorization":"נשמר בזיכרון","mistakeWait":"טעויות ממתינות","newCards":"חדש","newDeck":"חפיסה חדשה","newDeckPerFile":"חפיסה חדשה לכל קובץ","nextBlock":"הבא","noBackupYet":"עדיין אין גיבוי","noDecks":"עדיין אין חפיסות","noWeak":"עדיין אין מילים חלשות","notStudied":"לא למדת","partialError":"נכשל באמצע. הקש שוב כדי לנסות שוב.","provisional":"הערכה","quit":"יציאה","record":"רישום לימוד","recordsUnit":" רישומים","remaining":"נותרו","rename":"שינוי שם","reorder":"שינוי סדר","replaceTitle":"החלפת כל המילים (JSON)","restoreTitle":"שחזור מגיבוי","result":"המפגש הסתיים","retryBtn":"ניסיון חוזר","review":"חזרה","round":"סיבוב אחד","search":"חיפוש חפיסות","sec50":"50 שניות","settings":"הגדרות","skipped":"דולג","streak":"רצף","studiedToday":"למדת היום","studyTime":"זמן לימוד","support":"תמיכה","tagline":"אפליקציה שיצרה לומדת 10 שפות ששונאת לגמרי לשנן מילים","tapReveal":"הקש לחשיפה","today":"היום","total":"סך הכול","unlimited":"ללא הגבלה","untilFinish":"עד לסיום","weakRetry":"רק חלשות","weakWords":"מילים חלשות","wordDecks":"חפיסות מילים","wordsUnit":" מילים","xpGained":"XP שנצבר"},
  "th": {"accuracy":"ความแม่นยำ","addLanguage":"เพิ่มภาษา","again":"อีกครั้ง","all":"","approx":"~","audioOnly":"เสียงอย่างเดียว","autoBackupStep":"1. บันทึกข้อมูลสำรองทั้งหมดปัจจุบันอัตโนมัติ","back":"กลับ","backup":"1. บันทึกข้อมูลสำรองปัจจุบัน","cancel":"ยกเลิก","cardFormat":"แฟลชการ์ด","cardsUnit":" การ์ด","choice4":"4 ตัวเลือก","chooseBackupFile":"เลือกไฟล์สำรอง","chooseCsv":"เลือกไฟล์ CSV","chooseJson":"2. เลือกไฟล์ JSON","confirmCheck":"ฉันตรวจสอบเนื้อหาแล้ว","correct":"ถูกต้อง","create":"สร้าง","csvExportAll":"บันทึกทุกชุดเป็น CSV","csvExportDeck":"บันทึกชุดนี้เป็น CSV","csvImport":"นำเข้าไฟล์ CSV","dataManage":"ข้อมูล","daysUnit":" วัน","deckLanguage":"ภาษาของชุด","deckName":"ชื่อชุด","decksUnit":" ชุด","deleteDeck":"ลบชุด","destination":"ปลายทาง","didntKnow":"ไม่รู้","doImport":"นำเข้าทั้งหมด","done":"เสร็จ","dupPolicy":"ชุดชื่อเดียวกัน","dupRename":"เปลี่ยนชื่อพร้อมภาษา","dupSkip":"ข้าม","emptySkipped":"ไม่รวมชุดว่าง","errBadFormat":"รูปแบบผิด","errBadVersion":"เวอร์ชันไม่รองรับ","errInvalidJson":"JSON ไม่ถูกต้อง","errNoValidDecks":"ไม่มีชุดที่ถูกต้อง","executeAdd":"เพิ่ม","executeReplace":"แทนที่","executeRestore":"กู้คืน","fullBackupBtn":"บันทึกข้อมูลสำรองทั้งหมด","home":"หน้าแรก","incorrect":"ไม่ถูกต้อง","jsonAddTitle":"เพิ่มชุดจาก JSON","jsonDownload":"ดาวน์โหลดทุกชุด (JSON)","knew":"รู้แล้ว","lastBackup":"สำรองล่าสุด","learned":"เรียนแล้ว","level":"ระดับ","listen":"ฟัง","loading":"กำลังโหลด…","loginNeeded":"เข้าสู่ระบบเพื่อดูชุดของคุณ","memorization":"จำได้","mistakeWait":"คำที่ผิดรออยู่","newCards":"ใหม่","newDeck":"ชุดใหม่","newDeckPerFile":"ชุดใหม่ต่อไฟล์","nextBlock":"ถัดไป","noBackupYet":"ยังไม่มีข้อมูลสำรอง","noDecks":"ยังไม่มีชุด","noWeak":"ยังไม่มีคำอ่อน","notStudied":"ยังไม่เรียน","partialError":"ล้มเหลวกลางทาง กดอีกครั้งเพื่อลองใหม่","provisional":"ประมาณ","quit":"ออก","record":"บันทึกการเรียน","recordsUnit":" รายการ","remaining":"เหลือ","rename":"เปลี่ยนชื่อ","reorder":"จัดลำดับใหม่","replaceTitle":"แทนที่คำทั้งหมด (JSON)","restoreTitle":"กู้คืนจากข้อมูลสำรอง","result":"จบเซสชัน","retryBtn":"ลองอีกครั้ง","review":"ทบทวน","round":"หนึ่งรอบ","search":"ค้นหาชุด","sec50":"50 วินาที","settings":"การตั้งค่า","skipped":"ข้ามไป","streak":"เรียนต่อเนื่อง","studiedToday":"เรียนวันนี้แล้ว","studyTime":"เวลาเรียน","support":"สนับสนุน","tagline":"แอปที่สร้างโดยผู้เรียน 10 ภาษาที่เกลียดการท่องคำศัพท์สุด ๆ","tapReveal":"แตะเพื่อดู","today":"วันนี้","total":"รวม","unlimited":"ไม่จำกัด","untilFinish":"จนจบ","weakRetry":"เฉพาะคำอ่อน","weakWords":"คำอ่อน","wordDecks":"ชุดคำศัพท์","wordsUnit":" คำ","xpGained":"XP ที่ได้"},
  "vi": {"accuracy":"Độ chính xác","addLanguage":"Thêm ngôn ngữ","again":"Lại","all":"","approx":"~","audioOnly":"Chỉ âm thanh","autoBackupStep":"1. Tự động lưu bản sao lưu đầy đủ hiện tại","back":"Quay lại","backup":"1. Lưu bản sao lưu hiện tại","cancel":"Hủy","cardFormat":"Thẻ ghi nhớ","cardsUnit":" thẻ","choice4":"4 lựa chọn","chooseBackupFile":"Chọn tệp sao lưu","chooseCsv":"Chọn tệp CSV","chooseJson":"2. Chọn tệp JSON","confirmCheck":"Tôi đã kiểm tra nội dung","correct":"Đúng","create":"Tạo","csvExportAll":"Lưu tất cả bộ thành CSV","csvExportDeck":"Lưu bộ này thành CSV","csvImport":"Nhập tệp CSV","dataManage":"Dữ liệu","daysUnit":" ngày","deckLanguage":"Ngôn ngữ bộ","deckName":"Tên bộ","decksUnit":" bộ","deleteDeck":"Xóa bộ","destination":"Đích","didntKnow":"Tôi không biết","doImport":"Nhập tất cả","done":"Xong","dupPolicy":"Bộ trùng tên","dupRename":"Đổi tên kèm ngôn ngữ","dupSkip":"Bỏ qua","emptySkipped":"đã loại bộ trống","errBadFormat":"Sai định dạng","errBadVersion":"Phiên bản không được hỗ trợ","errInvalidJson":"JSON không hợp lệ","errNoValidDecks":"Không có bộ hợp lệ","executeAdd":"Thêm","executeReplace":"Thay thế","executeRestore":"Khôi phục","fullBackupBtn":"Lưu bản sao lưu đầy đủ","home":"Trang chủ","incorrect":"Sai","jsonAddTitle":"Thêm bộ từ JSON","jsonDownload":"Tải tất cả bộ (JSON)","knew":"Tôi biết","lastBackup":"Sao lưu cuối","learned":"Đã học","level":"Cấp độ","listen":"Nghe","loading":"Đang tải…","loginNeeded":"Đăng nhập để xem bộ của bạn","memorization":"Đã nhớ","mistakeWait":"Lỗi đang chờ","newCards":"Mới","newDeck":"Bộ mới","newDeckPerFile":"Bộ mới cho mỗi tệp","nextBlock":"Tiếp","noBackupYet":"Chưa có bản sao lưu","noDecks":"Chưa có bộ nào","noWeak":"Chưa có từ yếu","notStudied":"Chưa học","partialError":"Thất bại giữa chừng. Nhấn lại để thử lại.","provisional":"ước tính","quit":"Thoát","record":"Hồ sơ học tập","recordsUnit":" bản ghi","remaining":"Còn lại","rename":"Đổi tên","reorder":"Sắp xếp lại","replaceTitle":"Thay thế tất cả từ (JSON)","restoreTitle":"Khôi phục từ bản sao lưu","result":"Hoàn thành phiên","retryBtn":"Thử lại","review":"Ôn tập","round":"Một vòng","search":"Tìm bộ","sec50":"50 giây","settings":"Cài đặt","skipped":"Đã bỏ qua","streak":"Chuỗi ngày","studiedToday":"Đã học hôm nay","studyTime":"Thời gian học","support":"Ủng hộ","tagline":"Ứng dụng do người học 10 ngôn ngữ cực kỳ ghét học thuộc từ vựng tạo ra","tapReveal":"Chạm để xem","today":"Hôm nay","total":"Tổng","unlimited":"Không giới hạn","untilFinish":"để hoàn thành","weakRetry":"Chỉ từ yếu","weakWords":"Từ yếu","wordDecks":"Bộ từ vựng","wordsUnit":" từ","xpGained":"XP nhận được"},
  "ms": {"settings":"Tetapan","record":"Rekod pembelajaran","today":"Hari ini","cardsUnit":" kad","streak":"Rentetan","daysUnit":" hari","accuracy":"Ketepatan","wordDecks":"Dek perkataan","all":"","decksUnit":" dek","total":"Jumlah","wordsUnit":" perkataan","newDeck":"Dek baharu","jsonDownload":"Muat turun semua dek (JSON)","addLanguage":"Tambah bahasa","reorder":"Susun semula","done":"Selesai","studiedToday":"Belajar hari ini","notStudied":"Belum belajar","memorization":"Dihafal","review":"Ulang kaji","newCards":"Baharu","learned":"Telah dipelajari","mistakeWait":"Kesilapan menunggu","remaining":"Baki","untilFinish":"untuk selesai","approx":"~","provisional":"anggaran","back":"Kembali","sec50":"50 saat","unlimited":"Tanpa had","round":"Satu pusingan","weakRetry":"Yang lemah sahaja","choice4":"4 pilihan","cardFormat":"Kad imbas","audioOnly":"Audio sahaja","tapReveal":"Ketik untuk lihat","knew":"Saya tahu","didntKnow":"Saya tak tahu","quit":"Berhenti","correct":"Betul","incorrect":"Salah","result":"Sesi selesai","studyTime":"Masa belajar","xpGained":"XP diperoleh","level":"Tahap","home":"Laman utama","again":"Lagi","csvImport":"Import fail CSV","destination":"Destinasi","newDeckPerFile":"Dek baharu bagi setiap fail","deckLanguage":"Bahasa dek","chooseCsv":"Pilih fail CSV","doImport":"Import semua","replaceTitle":"Ganti semua perkataan (JSON)","backup":"1. Simpan sandaran semasa","chooseJson":"2. Pilih fail JSON","executeReplace":"Ganti","confirmCheck":"Saya telah menyemak kandungannya","tagline":"Dibuat oleh pelajar 10 bahasa yang memang benci menghafal perkataan","loading":"Memuatkan…","loginNeeded":"Log masuk untuk melihat dek anda","rename":"Namakan semula","deleteDeck":"Padam dek","create":"Cipta","cancel":"Batal","deckName":"Nama dek","noDecks":"Belum ada dek","noWeak":"Belum ada perkataan lemah","search":"Cari dek","listen":"Dengar","nextBlock":"Seterusnya","weakWords":"Perkataan lemah","dataManage":"Data","jsonAddTitle":"Tambah dek daripada JSON","dupPolicy":"Dek nama sama","dupRename":"Namakan semula dengan bahasa","dupSkip":"Langkau","executeAdd":"Tambah","csvExportDeck":"Simpan dek ini sebagai CSV","csvExportAll":"Simpan semua dek sebagai CSV","fullBackupBtn":"Simpan sandaran penuh","restoreTitle":"Pulihkan daripada sandaran","chooseBackupFile":"Pilih fail sandaran","executeRestore":"Pulihkan","lastBackup":"Sandaran terakhir","noBackupYet":"Belum ada sandaran","autoBackupStep":"1. Simpan sandaran penuh semasa secara automatik","recordsUnit":" rekod","skipped":"Dilangkau","errInvalidJson":"JSON tidak sah","errBadFormat":"Format salah","errNoValidDecks":"Tiada dek yang sah","errBadVersion":"Versi tidak disokong","partialError":"Gagal di tengah jalan. Tekan lagi untuk cuba semula.","retryBtn":"Cuba lagi","emptySkipped":"dek kosong dikecualikan","support":"Sokongan"},
  "fil": {"settings":"Mga Setting","record":"Rekord ng pag-aaral","today":"Ngayon","cardsUnit":" card","streak":"Streak","daysUnit":" araw","accuracy":"Katumpakan","wordDecks":"Mga deck ng salita","all":"","decksUnit":" deck","total":"Kabuuan","wordsUnit":" salita","newDeck":"Bagong deck","jsonDownload":"I-download lahat ng deck (JSON)","addLanguage":"Magdagdag ng wika","reorder":"Ayusin muli","done":"Tapos na","studiedToday":"Nag-aral ngayon","notStudied":"Hindi pa nag-aaral","memorization":"Nasaulo","review":"Balikan","newCards":"Bago","learned":"Natutunan","mistakeWait":"Mga pagkakamaling naghihintay","remaining":"Natitira","untilFinish":"para matapos","approx":"~","provisional":"tantiya","back":"Bumalik","sec50":"50 seg","unlimited":"Walang limitasyon","round":"Isang ikot","weakRetry":"Mahihina lang","choice4":"4 na pagpipilian","cardFormat":"Flashcard","audioOnly":"Audio lang","tapReveal":"I-tap para makita","knew":"Alam ko","didntKnow":"Hindi ko alam","quit":"Umalis","correct":"Tama","incorrect":"Mali","result":"Tapos na ang session","studyTime":"Oras ng pag-aaral","xpGained":"XP na nakuha","level":"Antas","home":"Home","again":"Ulit","csvImport":"Mag-import ng CSV file","destination":"Destinasyon","newDeckPerFile":"Bagong deck bawat file","deckLanguage":"Wika ng deck","chooseCsv":"Pumili ng CSV file","doImport":"I-import lahat","replaceTitle":"Palitan lahat ng salita (JSON)","backup":"1. I-save ang kasalukuyang backup","chooseJson":"2. Pumili ng JSON file","executeReplace":"Palitan","confirmCheck":"Nasuri ko na ang nilalaman","tagline":"Ginawa ng isang nag-aaral ng 10 wika na talagang ayaw magsaulo ng mga salita","loading":"Naglo-load…","loginNeeded":"Mag-log in para makita ang mga deck mo","rename":"Palitan ang pangalan","deleteDeck":"Burahin ang deck","create":"Gumawa","cancel":"Kanselahin","deckName":"Pangalan ng deck","noDecks":"Wala pang deck","noWeak":"Wala pang mahinang salita","search":"Maghanap ng deck","listen":"Makinig","nextBlock":"Susunod","weakWords":"Mahihinang salita","dataManage":"Data","jsonAddTitle":"Magdagdag ng deck mula sa JSON","dupPolicy":"Mga deck na magkapareho ang pangalan","dupRename":"Palitan ang pangalan gamit ang wika","dupSkip":"Laktawan","executeAdd":"Idagdag","csvExportDeck":"I-save ang deck na ito bilang CSV","csvExportAll":"I-save lahat ng deck bilang CSV","fullBackupBtn":"I-save ang buong backup","restoreTitle":"I-restore mula sa backup","chooseBackupFile":"Pumili ng backup file","executeRestore":"I-restore","lastBackup":"Huling backup","noBackupYet":"Wala pang backup","autoBackupStep":"1. Awtomatikong i-save ang kasalukuyang buong backup","recordsUnit":" rekord","skipped":"Nilaktawan","errInvalidJson":"Hindi wastong JSON","errBadFormat":"Maling format","errNoValidDecks":"Walang wastong deck","errBadVersion":"Hindi suportadong bersyon","partialError":"Nabigo sa kalagitnaan. Pindutin ulit para subukan muli.","retryBtn":"Subukan muli","emptySkipped":"hindi kasama ang mga walang lamang deck","support":"Suporta"},
  "yo": {"settings":"Ètò","record":"Ìkọsílẹ̀ ẹ̀kọ́","today":"Lónìí","cardsUnit":" káàdì","streak":"Ìtẹ̀síwájú","daysUnit":" ọjọ́","accuracy":"Ìṣe déédé","wordDecks":"Àwọn káàdì ọ̀rọ̀","all":"","decksUnit":" ìdìpọ̀","total":"Àpapọ̀","wordsUnit":" ọ̀rọ̀","newDeck":"Ìdìpọ̀ tuntun","jsonDownload":"Gba gbogbo ìdìpọ̀ sílẹ̀ (JSON)","addLanguage":"Fi èdè kún un","reorder":"Tún ṣètò","done":"Ó parí","studiedToday":"Ó kẹ́kọ̀ọ́ lónìí","notStudied":"Kò tíì kẹ́kọ̀ọ́","memorization":"Ó ti yé mi","review":"Àtúnyẹ̀wò","newCards":"Tuntun","learned":"Ó ti kọ́","mistakeWait":"Àṣìṣe tó ń dúró","remaining":"Tó kù","untilFinish":"láti parí","approx":"~","provisional":"ìṣirò","back":"Padà","sec50":"ìṣẹ́jú-àáyá 50","unlimited":"Kò lópin","round":"Ìyípo kan","weakRetry":"Àìlera nìkan","choice4":"Àṣàyàn 4","cardFormat":"Káàdì ìkọ́ni","audioOnly":"Ohùn nìkan","tapReveal":"Tẹ̀ láti rí i","knew":"Mo mọ̀ ọ́n","didntKnow":"N kò mọ̀ ọ́n","quit":"Jáde","correct":"Ó tọ́","incorrect":"Kò tọ́","result":"Ìkẹ́kọ̀ọ́ parí","studyTime":"Àkókò ẹ̀kọ́","xpGained":"XP tí a rí","level":"Ìpele","home":"Ilé","again":"Lẹ́ẹ̀kan sí i","csvImport":"Gbé àwọn fáìlì CSV wọlé","destination":"Ibi tí yóò lọ","newDeckPerFile":"Ìdìpọ̀ tuntun fún fáìlì kọ̀ọ̀kan","deckLanguage":"Èdè ìdìpọ̀","chooseCsv":"Yan àwọn fáìlì CSV","doImport":"Gbé gbogbo wọlé","replaceTitle":"Rọ́pò gbogbo ọ̀rọ̀ (JSON)","backup":"1. Fi àfipamọ́ lọ́wọ́lọ́wọ́ pamọ́","chooseJson":"2. Yan fáìlì JSON","executeReplace":"Rọ́pò","confirmCheck":"Mo ti ṣàyẹ̀wò àwọn tó wà nínú rẹ̀","tagline":"Akẹ́kọ̀ọ́ èdè mẹ́wàá tó kórìíra fífi ọ̀rọ̀ sọ́kàn gan-an ló ṣe é","loading":"Ó ń gbé e wọlé…","loginNeeded":"Wọlé láti rí àwọn ìdìpọ̀ rẹ","rename":"Tún orúkọ rẹ̀ ṣe","deleteDeck":"Pa ìdìpọ̀ rẹ́","create":"Ṣẹ̀dá","cancel":"Fagilé","deckName":"Orúkọ ìdìpọ̀","noDecks":"Kò sí ìdìpọ̀ síbẹ̀","noWeak":"Kò sí ọ̀rọ̀ àìlera síbẹ̀","search":"Wá ìdìpọ̀","listen":"Gbọ́","nextBlock":"Tó kàn","weakWords":"Àwọn ọ̀rọ̀ àìlera","dataManage":"Dátà","jsonAddTitle":"Fi ìdìpọ̀ kún un láti JSON","dupPolicy":"Àwọn ìdìpọ̀ tó ní orúkọ kan náà","dupRename":"Tún orúkọ ṣe pẹ̀lú èdè","dupSkip":"Fò ó","executeAdd":"Fi kún un","csvExportDeck":"Fi ìdìpọ̀ yìí pamọ́ gẹ́gẹ́ bí CSV","csvExportAll":"Fi gbogbo ìdìpọ̀ pamọ́ gẹ́gẹ́ bí CSV","fullBackupBtn":"Fi àfipamọ́ kíkún pamọ́","restoreTitle":"Mú padà láti inú àfipamọ́","chooseBackupFile":"Yan fáìlì àfipamọ́","executeRestore":"Mú padà","lastBackup":"Àfipamọ́ ìkẹyìn","noBackupYet":"Kò sí àfipamọ́ síbẹ̀","autoBackupStep":"1. Fi àfipamọ́ kíkún lọ́wọ́lọ́wọ́ pamọ́ fúnra rẹ̀","recordsUnit":" ìkọsílẹ̀","skipped":"A fò ó","errInvalidJson":"JSON tí kò tọ́","errBadFormat":"Ìṣètò tí kò tọ́","errNoValidDecks":"Kò sí ìdìpọ̀ tó tọ́","errBadVersion":"Ẹ̀yà tí kò ní àtìlẹ́yìn","partialError":"Ó kùnà láàárín. Tẹ̀ ẹ́ lẹ́ẹ̀kan sí i láti tún gbìyànjú.","retryBtn":"Tún gbìyànjú","emptySkipped":"a yọ àwọn ìdìpọ̀ òfo kúrò","support":"Àtìlẹ́yìn"},
  "ha": {"settings":"Saituna","record":"Tarihin karatu","today":"Yau","cardsUnit":" kati","streak":"Jerin kwanaki","daysUnit":" kwanaki","accuracy":"Daidaito","wordDecks":"Kundin kalmomi","all":"","decksUnit":" kundin","total":"Jimla","wordsUnit":" kalmomi","newDeck":"Sabon kundi","jsonDownload":"Sauke duk kundin (JSON)","addLanguage":"Ƙara harshe","reorder":"Sake tsarawa","done":"An gama","studiedToday":"An yi karatu yau","notStudied":"Ba a yi karatu ba","memorization":"An haddace","review":"Bitawa","newCards":"Sabbi","learned":"An koya","mistakeWait":"Kuskuren da ke jira","remaining":"Abin da ya rage","untilFinish":"don gamawa","approx":"~","provisional":"ƙiyasin","back":"Koma","sec50":"dakika 50","unlimited":"Ba iyaka","round":"Zagaye ɗaya","weakRetry":"Masu rauni kaɗai","choice4":"Zaɓi 4","cardFormat":"Katin koyo","audioOnly":"Sauti kaɗai","tapReveal":"Taɓa don gani","knew":"Na sani","didntKnow":"Ban sani ba","quit":"Fita","correct":"Daidai","incorrect":"Ba daidai ba","result":"An gama zaman","studyTime":"Lokacin karatu","xpGained":"XP da aka samu","level":"Mataki","home":"Gida","again":"Sake","csvImport":"Shigo da fayilolin CSV","destination":"Wurin zuwa","newDeckPerFile":"Sabon kundi ga kowane fayil","deckLanguage":"Harshen kundi","chooseCsv":"Zaɓi fayilolin CSV","doImport":"Shigo da duka","replaceTitle":"Maye gurbin duk kalmomi (JSON)","backup":"1. Ajiye kwafin yanzu","chooseJson":"2. Zaɓi fayil ɗin JSON","executeReplace":"Maye gurbi","confirmCheck":"Na duba abin da ke ciki","tagline":"Mai koyon harsuna 10 da ya ƙi haddace kalmomi ƙwarai ne ya ƙera shi","loading":"Ana lodawa…","loginNeeded":"Shiga don ganin kundin ka","rename":"Sake suna","deleteDeck":"Share kundi","create":"Ƙirƙira","cancel":"Soke","deckName":"Sunan kundi","noDecks":"Babu kundi tukuna","noWeak":"Babu kalmomi masu rauni tukuna","search":"Nemo kundi","listen":"Saurara","nextBlock":"Na gaba","weakWords":"Kalmomi masu rauni","dataManage":"Bayanai","jsonAddTitle":"Ƙara kundi daga JSON","dupPolicy":"Kundin da suka yi suna ɗaya","dupRename":"Sake suna da harshe","dupSkip":"Tsallake","executeAdd":"Ƙara","csvExportDeck":"Ajiye wannan kundi a matsayin CSV","csvExportAll":"Ajiye duk kundin a matsayin CSV","fullBackupBtn":"Ajiye cikakken kwafi","restoreTitle":"Mayar daga kwafi","chooseBackupFile":"Zaɓi fayil ɗin kwafi","executeRestore":"Mayar","lastBackup":"Kwafin ƙarshe","noBackupYet":"Babu kwafi tukuna","autoBackupStep":"1. Ajiye cikakken kwafin yanzu ta atomatik","recordsUnit":" tarihin","skipped":"An tsallake","errInvalidJson":"JSON mara inganci","errBadFormat":"Tsari mara kyau","errNoValidDecks":"Babu ingantaccen kundi","errBadVersion":"Sigar da ba a goyi baya ba","partialError":"Ya gaza a tsakiya. Latsa sake don sake gwadawa.","retryBtn":"Sake gwadawa","emptySkipped":"an cire kundin banza","support":"Tallafi"},
  "sw": {"settings":"Mipangilio","record":"Rekodi ya kujifunza","today":"Leo","cardsUnit":" kadi","streak":"Mfululizo","daysUnit":" siku","accuracy":"Usahihi","wordDecks":"Seti za maneno","all":"","decksUnit":" seti","total":"Jumla","wordsUnit":" maneno","newDeck":"Seti mpya","jsonDownload":"Pakua seti zote (JSON)","addLanguage":"Ongeza lugha","reorder":"Panga upya","done":"Imekamilika","studiedToday":"Amesoma leo","notStudied":"Hajasoma","memorization":"Imekaririwa","review":"Mapitio","newCards":"Mpya","learned":"Imejifunzwa","mistakeWait":"Makosa yanayosubiri","remaining":"Iliyobaki","untilFinish":"kumaliza","approx":"~","provisional":"makadirio","back":"Rudi","sec50":"sekunde 50","unlimited":"Bila kikomo","round":"Mzunguko mmoja","weakRetry":"Dhaifu pekee","choice4":"Chaguo 4","cardFormat":"Kadi ya kujifunza","audioOnly":"Sauti pekee","tapReveal":"Gusa kuona","knew":"Nilijua","didntKnow":"Sikujua","quit":"Acha","correct":"Sahihi","incorrect":"Si sahihi","result":"Kipindi kimekamilika","studyTime":"Muda wa kusoma","xpGained":"XP iliyopatikana","level":"Kiwango","home":"Nyumbani","again":"Tena","csvImport":"Ingiza faili za CSV","destination":"Mahali pa kwenda","newDeckPerFile":"Seti mpya kwa kila faili","deckLanguage":"Lugha ya seti","chooseCsv":"Chagua faili za CSV","doImport":"Ingiza zote","replaceTitle":"Badilisha maneno yote (JSON)","backup":"1. Hifadhi nakala ya sasa","chooseJson":"2. Chagua faili ya JSON","executeReplace":"Badilisha","confirmCheck":"Nimekagua yaliyomo","tagline":"Imetengenezwa na mwanafunzi wa lugha 10 anayechukia kabisa kukariri maneno","loading":"Inapakia…","loginNeeded":"Ingia ili kuona seti zako","rename":"Badili jina","deleteDeck":"Futa seti","create":"Unda","cancel":"Ghairi","deckName":"Jina la seti","noDecks":"Hakuna seti bado","noWeak":"Hakuna maneno dhaifu bado","search":"Tafuta seti","listen":"Sikiliza","nextBlock":"Inayofuata","weakWords":"Maneno dhaifu","dataManage":"Data","jsonAddTitle":"Ongeza seti kutoka JSON","dupPolicy":"Seti zenye jina moja","dupRename":"Badili jina kwa lugha","dupSkip":"Ruka","executeAdd":"Ongeza","csvExportDeck":"Hifadhi seti hii kama CSV","csvExportAll":"Hifadhi seti zote kama CSV","fullBackupBtn":"Hifadhi nakala kamili","restoreTitle":"Rejesha kutoka nakala","chooseBackupFile":"Chagua faili ya nakala","executeRestore":"Rejesha","lastBackup":"Nakala ya mwisho","noBackupYet":"Hakuna nakala bado","autoBackupStep":"1. Hifadhi nakala kamili ya sasa kiotomatiki","recordsUnit":" rekodi","skipped":"Imerukwa","errInvalidJson":"JSON si sahihi","errBadFormat":"Muundo si sahihi","errNoValidDecks":"Hakuna seti sahihi","errBadVersion":"Toleo lisilotumika","partialError":"Imeshindwa katikati. Bonyeza tena ili ujaribu tena.","retryBtn":"Jaribu tena","emptySkipped":"seti tupu zimeondolewa","support":"Usaidizi"},
} as const;
type Labels = Record<keyof typeof L.ja, string>;

// ---- helpers ----
function createId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}
const shuffle = <T,>(arr: T[]): T[] => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const k = Math.floor(Math.random() * (i + 1));
    [a[i], a[k]] = [a[k], a[i]];
  }
  return a;
};
const dateKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const todayKey = () => dateKey(new Date());
function recordTimestamp(r: StudyRecord) {
  return r.startedAt || Date.parse(`${r.date}T${r.time || "00:00"}`) || Date.parse(r.date) || 0;
}
const stripUndefined = (value: unknown): unknown => {
  if (Array.isArray(value)) return value.map(stripUndefined);
  if (value !== null && typeof value === "object" && Object.getPrototypeOf(value) === Object.prototype) {
    return Object.fromEntries(
      Object.entries(value).filter(([, item]) => item !== undefined)
        .map(([key, item]) => [key, stripUndefined(item)])
    );
  }
  return value;
};
function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [], cell = "", inQuotes = false;
  const src = text.replace(/^\uFEFF/, "");
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (inQuotes) {
      if (c === '"') {
        if (src[i + 1] === '"') { cell += '"'; i++; } else inQuotes = false;
      } else cell += c;
    } else if (c === '"') inQuotes = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && src[i + 1] === "\n") i++;
      row.push(cell); cell = "";
      if (row.some((v) => v.trim())) rows.push(row);
      row = [];
    } else cell += c;
  }
  row.push(cell);
  if (row.some((v) => v.trim())) rows.push(row);
  return rows;
}
const xpOf = (correct: number, incorrect: number) => correct * 10 + incorrect * 2;
const levelOf = (xp: number) => Math.floor(Math.sqrt(xp / 100)) + 1;
function fmtDuration(sec: number) {
  const m = Math.floor(sec / 60), s = Math.round(sec % 60);
  return m > 0 ? `${m}分${s}秒` : `${s}秒`;
}
function fmtEstimate(sec: number | null) {
  if (sec === null) return "—";
  const m = Math.ceil(sec / 60);
  if (m < 60) return `${m}分`;
  return `${Math.floor(m / 60)}時間${m % 60}分`;
}

type DeckStats = {
  total: number; review: number; fresh: number; learned: number;
  mistakeWait: number; remaining: number; rate: number | null;
  studiedToday: boolean; estimateSec: number | null; provisional: boolean;
};
function deckStats(deck: Deck, decks: Deck[], records: StudyRecord[]): DeckStats {
  const now = Date.now();
  const tk = todayKey();
  let review = 0, fresh = 0, learned = 0, mistakeWait = 0, correct = 0, incorrect = 0;
  for (const c of deck.cards) {
    const rev = c.reviewCount || 0;
    if (rev === 0) fresh++;
    else if ((c.nextReviewAt ?? 0) <= now) review++;
    if (c.learningStatus === "learned" || c.learningStatus === "perfect") learned++;
    if (c.lastResult === "incorrect") mistakeWait++;
    correct += c.correctCount || 0;
    incorrect += c.incorrectCount || 0;
  }
  const remaining = review + fresh;
  const speedOf = (rows: StudyRecord[]) => {
    const valid = rows.filter((r) => r.answered > 0 && r.duration > 0 && r.duration / r.answered >= 0.2 && r.duration / r.answered <= 120);
    const answered = valid.reduce((n, r) => n + r.answered, 0);
    return answered > 0 ? valid.reduce((n, r) => n + r.duration, 0) / answered : null;
  };
  let speed = speedOf(records.filter((r) => r.deckName === deck.name));
  let provisional = false;
  if (speed === null) {
    const peerNames = new Set(decks.filter((d) => d.language === deck.language && d.name !== deck.name).map((d) => d.name));
    speed = speedOf(records.filter((r) => peerNames.has(r.deckName)));
    provisional = true;
  }
  if (speed === null) { speed = 2.5; provisional = true; }
  return {
    total: deck.cards.length, review, fresh, learned, mistakeWait, remaining,
    rate: correct + incorrect > 0 ? Math.round((correct / (correct + incorrect)) * 100) : null,
    studiedToday: records.some((r) => r.deckName === deck.name && r.date === tk)
      || deck.cards.some((c) => c.lastReviewedAt && dateKey(new Date(c.lastReviewedAt)) === tk),
    estimateSec: remaining === 0 ? 0 : speed * remaining,
    provisional,
  };
}
const rateColor = (rate: number) => (rate >= 80 ? "#7FA98C" : rate >= 50 ? "#D9B96A" : "#D48CA6");

export default function Page() {
  const { language } = useLanguage();
  const t: Labels = (L as Record<string, Labels>)[language] ?? L.en;

  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [decks, setDecks] = useState<Deck[]>([]);
  const [folders, setFolders] = useState<Folder[]>([]);
  const [records, setRecords] = useState<StudyRecord[]>([]);
  const [view, setView] = useState<View>("home");
  const [selectedLang, setSelectedLang] = useState("");
  const [extraLangs, setExtraLangs] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [reorderMode, setReorderMode] = useState(false);
  const [currentDeckName, setCurrentDeckName] = useState("");
  const [format, setFormat] = useState<Format>("choice");
  const [message, setMessage] = useState("");

  // new deck / rename
  const [showNewDeck, setShowNewDeck] = useState(false);
  const [newDeckName, setNewDeckName] = useState("");
  const [newDeckLang, setNewDeckLang] = useState("en-US");
  const [renameValue, setRenameValue] = useState<string | null>(null);
  const [addLangValue, setAddLangValue] = useState("fr-FR");

  // study session
  const [queue, setQueue] = useState<Card[]>([]);
  const [index, setIndex] = useState(0);
  const [choices, setChoices] = useState<string[]>([]);
  const [feedback, setFeedback] = useState<{ selected: string; correct: boolean } | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [sessionMode, setSessionMode] = useState<Mode>("round");
  const [sessionBlock, setSessionBlock] = useState<number | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [incorrectCount, setIncorrectCount] = useState(0);
  const [remainingSec, setRemainingSec] = useState(50);
  const [result, setResult] = useState<{ answered: number; correct: number; incorrect: number; durationSec: number; xp: number } | null>(null);
  const lockRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const startRef = useRef(0);
  const countsRef = useRef({ correct: 0, incorrect: 0 });
  const deckDirtyRef = useRef<Deck | null>(null);
  const saveQueueRef = useRef<Promise<void>>(Promise.resolve());
  const finishedRef = useRef(false);

  // CSV import
  const [csvDest, setCsvDest] = useState("__new__");
  const [csvLang, setCsvLang] = useState("en-US");
  const [csvFiles, setCsvFiles] = useState<File[]>([]);
  const [csvBusy, setCsvBusy] = useState(false);

  // JSON replace / add / backup / restore
  const [replacePreview, setReplacePreview] = useState<ReplacePlan | null>(null);
  const [replaceBackupDone, setReplaceBackupDone] = useState(false);
  const [replaceConfirmed, setReplaceConfirmed] = useState(false);
  const [replaceBusy, setReplaceBusy] = useState(false);
  const [dupMode, setDupMode] = useState<"rename" | "skip">("rename");
  const [addPreview, setAddPreview] = useState<ReplacePlan | null>(null);
  const [addConfirmed, setAddConfirmed] = useState(false);
  const [addBusy, setAddBusy] = useState(false);
  const [restorePreview, setRestorePreview] = useState<BackupData | null>(null);
  const [restoreBackupDone, setRestoreBackupDone] = useState(false);
  const [restoreConfirmed, setRestoreConfirmed] = useState(false);
  const [restoreBusy, setRestoreBusy] = useState(false);
  const [restoreError, setRestoreError] = useState("");
  const [lastBackupAt, setLastBackupAt] = useState<string | null>(null);

  useEffect(() => onAuthStateChanged(auth, (user) => { setAuthUser(user); setAuthReady(true); }), []);
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("anki-extra-languages") || "[]") as string[];
      if (Array.isArray(saved)) setExtraLangs(saved.filter((c) => typeof c === "string"));
    } catch {}
    document.documentElement.style.setProperty("--anki-theme-color", "#718675");
    try { setLastBackupAt(localStorage.getItem("anki-last-backup-at")); } catch {}
  }, []);

  useEffect(() => {
    if (!authReady) return;
    if (!authUser) { setLoading(false); setDecks([]); setRecords([]); return; }
    let cancelled = false;
    (async () => {
      setLoading(true); setLoadError("");
      try {
        const folderSnap = await getDocs(collection(db, "folders"));
        const loadedFolders: Folder[] = folderSnap.docs.map((item, i) => ({
          id: item.id, name: item.data().name || item.id, order: item.data().order ?? i,
        }));
        const deckSnap = await getDocs(collection(db, "decks"));
        const loadedDecks: Deck[] = deckSnap.docs.map((item, i) => {
          const data = item.data();
          return {
            name: data.name || item.id,
            language: data.language || "zh-CN",
            cards: Array.isArray(data.cards) ? data.cards.map((card: Partial<Card>) => ({
              id: card.id || createId(),
              front: card.front || "", pinyin: card.pinyin || "",
              japanese: card.japanese || "", example: card.example || "",
              exampleJapanese: card.exampleJapanese || "",
              reviewCount: Number(card.reviewCount || 0),
              correctCount: Number(card.correctCount || 0),
              incorrectCount: Number(card.incorrectCount || 0),
              normalIncorrectCount: card.normalIncorrectCount === undefined ? undefined : Number(card.normalIncorrectCount || 0),
              quickIncorrectCount: card.quickIncorrectCount === undefined ? undefined : Number(card.quickIncorrectCount || 0),
              correctStreak: Number(card.correctStreak || 0),
              lastReviewedAt: Number(card.lastReviewedAt || 0),
              ...(card.lastResult === "correct" || card.lastResult === "incorrect" ? { lastResult: card.lastResult } : {}),
              ...(card.learningStatus ? { learningStatus: card.learningStatus } : {}),
              nextReviewAt: card.nextReviewAt ?? null,
            })) : [],
            folderId: data.folderId ?? null,
            coverImageUrl: data.coverImageUrl || "",
            order: data.order ?? i,
          };
        });
        loadedDecks.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
        const recordSnap = await getDocs(collection(db, "studyRecords"));
        const loadedRecords: StudyRecord[] = recordSnap.docs.map((item) => {
          const data = item.data();
          return {
            id: item.id, date: data.date || "", time: data.time || "",
            startedAt: Number(data.startedAt || 0), deckName: data.deckName || "",
            answered: Number(data.answered || 0), correct: Number(data.correct || 0),
            incorrect: Number(data.incorrect || 0), duration: Number(data.duration || 0),
            ...(data.analyticsMode === "normal" || data.analyticsMode === "quick" ? { analyticsMode: data.analyticsMode } : {}),
            ...(data.analyticsScope === "all" || data.analyticsScope === "mistakes" || data.analyticsScope === "other" ? { analyticsScope: data.analyticsScope } : {}),
            ...(typeof data.activeAnswerSeconds === "number" ? { activeAnswerSeconds: data.activeAnswerSeconds } : {}),
          };
        });
        loadedRecords.sort((a, b) => recordTimestamp(b) - recordTimestamp(a));
        if (cancelled) return;
        setFolders(loadedFolders);
        setDecks(loadedDecks);
        setRecords(loadedRecords);
        if (loadedDecks.length > 0) setSelectedLang((prev) => prev || loadedDecks[0].language);
      } catch (error) {
        console.error("Firestore読み込みエラー:", error);
        if (!cancelled) setLoadError(error instanceof Error ? error.message : String(error));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [authReady, authUser]);

  const persistDeck = async (deck: Deck) => {
    await setDoc(doc(db, "decks", deck.name), stripUndefined(deck) as Deck);
  };
  const queueDeckSave = (deck: Deck) => {
    deckDirtyRef.current = deck;
    saveQueueRef.current = saveQueueRef.current.then(async () => {
      const target = deckDirtyRef.current;
      if (!target) return;
      deckDirtyRef.current = null;
      try { await persistDeck(target); } catch (e) { console.error("デッキ保存エラー:", e); }
    });
  };

  const currentDeck = decks.find((d) => d.name === currentDeckName) ?? null;
  const totalWords = decks.reduce((n, d) => n + d.cards.length, 0);

  const langGroups = useMemo(() => {
    const map = new Map<string, Deck[]>();
    for (const d of decks) {
      if (!map.has(d.language)) map.set(d.language, []);
      map.get(d.language)!.push(d);
    }
    for (const code of extraLangs) if (!map.has(code)) map.set(code, []);
    return [...map.entries()].map(([code, list]) => ({
      code, decks: list, words: list.reduce((n, d) => n + d.cards.length, 0),
    }));
  }, [decks, extraLangs]);
  const activeLang = selectedLang || langGroups[0]?.code || "";
  const visibleDecks = (langGroups.find((g) => g.code === activeLang)?.decks ?? [])
    .filter((d) => !query.trim() || d.name.toLowerCase().includes(query.trim().toLowerCase()));

  const todayStats = useMemo(() => {
    const tk = todayKey();
    const todays = records.filter((r) => r.date === tk);
    const answered = todays.reduce((n, r) => n + r.answered, 0);
    const correct = todays.reduce((n, r) => n + r.correct, 0);
    const days = new Set(records.filter((r) => r.answered > 0).map((r) => r.date));
    let streak = 0;
    const cursor = new Date();
    if (!days.has(dateKey(cursor))) cursor.setDate(cursor.getDate() - 1);
    while (days.has(dateKey(cursor))) { streak++; cursor.setDate(cursor.getDate() - 1); }
    return { answered, rate: answered > 0 ? Math.round((correct / answered) * 100) : 0, streak };
  }, [records]);
  const totalXp = records.reduce((n, r) => n + xpOf(r.correct, r.incorrect), 0);

  const langName = (code: string) => {
    if (language === "ja") return languageLabelJa(code);
    try {
      const base = code.split("-")[0];
      return new Intl.DisplayNames([language], { type: "language" }).of(base) ?? languageLabelJa(code);
    } catch { return languageLabelJa(code); }
  };

  // ---- speech ----
  const speak = (text: string, langCode: string) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window) || !text) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    let rate = 0.8;
    try {
      const stored = Number(localStorage.getItem("anki-speech-rate") ?? "0.8");
      if (Number.isFinite(stored) && stored >= 0.5 && stored <= 2) rate = stored;
    } catch {}
    utterance.lang = langCode || "en-US";
    utterance.rate = rate;
    window.speechSynthesis.speak(utterance);
  };
  const autoRead = () => {
    try { return localStorage.getItem("anki-auto-read") !== "false"; } catch { return true; }
  };

  // ---- study engine ----
  const currentCard = queue[index] ?? null;

  const makeChoices = (deck: Deck, card: Card) => {
    const pool = [...new Set(deck.cards.map((c) => c.japanese).filter((m) => m && m !== card.japanese))];
    return shuffle([card.japanese, ...shuffle(pool).slice(0, 3)]);
  };

  const startStudy = (deck: Deck, mode: Mode, block: number | null) => {
    let cards: Card[];
    if (block !== null) {
      cards = deck.cards.slice(block * 100, block * 100 + 100);
    } else if (mode === "weak") {
      cards = deck.cards.filter((c) =>
        c.lastResult === "incorrect" || c.learningStatus === "weak" ||
        (c.incorrectCount || 0) > (c.correctCount || 0));
      if (cards.length === 0) { setMessage(t.noWeak); return; }
      cards = shuffle(cards);
    } else if (mode === "round") {
      cards = [...deck.cards];
    } else {
      cards = shuffle(deck.cards);
    }
    if (cards.length === 0) { setMessage(t.noDecks); return; }
    setMessage("");
    setCurrentDeckName(deck.name);
    setSessionMode(mode);
    setSessionBlock(block);
    setQueue(cards);
    setIndex(0);
    setChoices(makeChoices(deck, cards[0]));
    setFeedback(null);
    setRevealed(false);
    setCorrectCount(0);
    setIncorrectCount(0);
    countsRef.current = { correct: 0, incorrect: 0 };
    setRemainingSec(50);
    finishedRef.current = false;
    lockRef.current = false;
    startRef.current = Date.now();
    setView("study");
    if (autoRead()) speak(cards[0].front, deck.language);
  };

  const finishStudy = () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    if (timerRef.current) clearTimeout(timerRef.current);
    const { correct, incorrect } = countsRef.current;
    const answered = correct + incorrect;
    const durationSec = Math.max(1, Math.round((Date.now() - startRef.current) / 1000));
    setResult({ answered, correct, incorrect, durationSec, xp: xpOf(correct, incorrect) });
    setView("result");
    if (answered > 0 && currentDeck) {
      const now = new Date();
      const record: StudyRecord = {
        id: createId(), date: dateKey(now),
        time: `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`,
        startedAt: startRef.current, deckName: currentDeck.name,
        answered, correct, incorrect, duration: durationSec,
        analyticsMode: sessionMode === "50" ? "quick" : "normal",
        analyticsScope: sessionMode === "weak" ? "mistakes" : "all",
      };
      setRecords((prev) => [record, ...prev]);
      void setDoc(doc(db, "studyRecords", record.id), stripUndefined(record) as StudyRecord)
        .catch((e) => console.error("学習記録保存エラー:", e));
    }
    if (deckDirtyRef.current) queueDeckSave(deckDirtyRef.current);
  };
  const finishRef = useRef(finishStudy);
  finishRef.current = finishStudy;

  useEffect(() => {
    if (view !== "study" || sessionMode !== "50") return;
    const id = setInterval(() => {
      setRemainingSec((prev) => {
        if (prev <= 1) { clearInterval(id); finishRef.current(); return 0; }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [view, sessionMode]);

  const advance = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setFeedback(null);
    setRevealed(false);
    lockRef.current = false;
    const next = index + 1;
    if (next >= queue.length) {
      if (sessionMode === "unlimited" || sessionMode === "50") {
        const reshuffled = shuffle(queue);
        setQueue(reshuffled);
        setIndex(0);
        if (currentDeck) setChoices(makeChoices(currentDeck, reshuffled[0]));
        if (autoRead() && currentDeck) speak(reshuffled[0].front, currentDeck.language);
      } else {
        finishStudy();
      }
      return;
    }
    setIndex(next);
    if (currentDeck) setChoices(makeChoices(currentDeck, queue[next]));
    if (autoRead() && currentDeck) speak(queue[next].front, currentDeck.language);
  };

  const answer = (correct: boolean, selected: string) => {
    if (lockRef.current || !currentCard || !currentDeck) return;
    lockRef.current = true;
    if (correct) { countsRef.current.correct++; setCorrectCount(countsRef.current.correct); }
    else { countsRef.current.incorrect++; setIncorrectCount(countsRef.current.incorrect); }
    setFeedback({ selected, correct });
    setRevealed(true);
    const now = Date.now();
    const updatedCard: Card = {
      ...currentCard,
      reviewCount: (currentCard.reviewCount || 0) + 1,
      correctCount: (currentCard.correctCount || 0) + (correct ? 1 : 0),
      incorrectCount: (currentCard.incorrectCount || 0) + (correct ? 0 : 1),
      correctStreak: correct ? (currentCard.correctStreak || 0) + 1 : 0,
      lastReviewedAt: now,
      lastResult: correct ? "correct" : "incorrect",
      learningStatus: correct
        ? ((currentCard.correctStreak || 0) + 1 >= 3 ? "perfect" : "learned")
        : "weak",
      nextReviewAt: now + (correct ? 5 : 1) * 24 * 60 * 60 * 1000,
    };
    const updatedDeck: Deck = {
      ...currentDeck,
      cards: currentDeck.cards.map((c) => (c.id === updatedCard.id ? updatedCard : c)),
    };
    setDecks((prev) => prev.map((d) => (d.name === updatedDeck.name ? updatedDeck : d)));
    setQueue((prev) => prev.map((c, i) => (i === index ? updatedCard : c)));
    queueDeckSave(updatedDeck);
    if (autoRead()) speak(currentCard.example || currentCard.front, currentDeck.language);
    timerRef.current = setTimeout(advance, correct ? 1000 : 2500);
  };

  // ---- deck CRUD ----
  const createDeck = async () => {
    const name = newDeckName.trim().replace(/\//g, "／");
    if (!name) return;
    if (decks.some((d) => d.name === name)) { setMessage(`「${name}」`); return; }
    const deck: Deck = { name, language: newDeckLang, cards: [], folderId: null, coverImageUrl: "", order: decks.length };
    try {
      await persistDeck(deck);
      setDecks((prev) => [...prev, deck]);
      setSelectedLang(newDeckLang);
      setNewDeckName("");
      setShowNewDeck(false);
      setMessage("");
    } catch (e) { setMessage(e instanceof Error ? e.message : String(e)); }
  };

  const renameDeck = async (deck: Deck) => {
    const name = (renameValue ?? "").trim().replace(/\//g, "／");
    if (!name || name === deck.name) { setRenameValue(null); return; }
    if (decks.some((d) => d.name === name)) { setMessage(`「${name}」`); return; }
    const renamed: Deck = { ...deck, name };
    try {
      await persistDeck(renamed);
      await deleteDoc(doc(db, "decks", deck.name));
      setDecks((prev) => prev.map((d) => (d.name === deck.name ? renamed : d)));
      setCurrentDeckName(name);
      setRenameValue(null);
    } catch (e) { setMessage(e instanceof Error ? e.message : String(e)); }
  };

  const deleteDeck = async (deck: Deck) => {
    if (!confirm(`「${deck.name}」${t.deleteDeck}?`)) return;
    downloadFullBackup();
    try {
      await deleteDoc(doc(db, "decks", deck.name));
      setDecks((prev) => prev.filter((d) => d.name !== deck.name));
      setView("home");
    } catch (e) { setMessage(e instanceof Error ? e.message : String(e)); }
  };

  const moveDeck = async (deck: Deck, dir: -1 | 1) => {
    const list = langGroups.find((g) => g.code === activeLang)?.decks ?? [];
    const i = list.findIndex((d) => d.name === deck.name);
    const k = i + dir;
    if (i < 0 || k < 0 || k >= list.length) return;
    const other = list[k];
    const a: Deck = { ...deck, order: other.order ?? k };
    const b: Deck = { ...other, order: deck.order ?? i };
    setDecks((prev) => prev.map((d) => (d.name === a.name ? a : d.name === b.name ? b : d))
      .sort((x, y) => (x.order ?? 0) - (y.order ?? 0)));
    try { await persistDeck(a); await persistDeck(b); } catch (e) { console.error(e); }
  };

  const addLanguage = () => {
    if (!extraLangs.includes(addLangValue) && !decks.some((d) => d.language === addLangValue)) {
      const next = [...extraLangs, addLangValue];
      setExtraLangs(next);
      try { localStorage.setItem("anki-extra-languages", JSON.stringify(next)); } catch {}
    }
    setSelectedLang(addLangValue);
  };

  // ---- JSON download (Muse形式) ----
  const downloadAllJson = () => {
    const payload = {
      decks: decks.map((d) => ({
        name: d.name, language: languageLabelJa(d.language), languageCode: d.language,
        words: d.cards.map((c) => ({
          word: c.front, pronunciation: c.pinyin, meaning: c.japanese,
          example: c.example, exampleMeaning: c.exampleJapanese,
          reviews: c.reviewCount || 0, correctCount: c.correctCount || 0,
          wrongCount: c.incorrectCount || 0,
          lastRating: c.learningStatus ?? null,
          dueAt: c.nextReviewAt ?? null, lastReviewedAt: c.lastReviewedAt || 0,
        })),
      })),
    };
    const blob = new Blob([JSON.stringify(payload)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `vocab-export-${todayKey()}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  // ---- CSV import ----
  const runCsvImport = async () => {
    if (csvFiles.length === 0 || csvBusy) return;
    setCsvBusy(true);
    try {
      let nextDecks = [...decks];
      let imported = 0;
      for (const file of csvFiles) {
        const rows = parseCsv(await file.text());
        const cards: Card[] = rows
          .filter((r) => r[0]?.trim() && !/^(単語|word|front)$/i.test(r[0].trim()))
          .map((r) => ({
            id: createId(), front: (r[0] || "").trim(), pinyin: (r[1] || "").trim(),
            japanese: (r[2] || "").trim(), example: (r[3] || "").trim(),
            exampleJapanese: (r[4] || "").trim(),
            reviewCount: 0, correctCount: 0, incorrectCount: 0, correctStreak: 0,
            lastReviewedAt: 0, learningStatus: "unlearned" as LearningStatus, nextReviewAt: null,
          }));
        if (cards.length === 0) continue;
        if (csvDest === "__new__") {
          let name = file.name.replace(/\.csv$/i, "").replace(/\//g, "／").trim() || "CSV";
          let suffix = 2;
          const base = name;
          while (nextDecks.some((d) => d.name === name)) name = `${base}（${suffix++}）`;
          const deck: Deck = { name, language: csvLang, cards, folderId: null, coverImageUrl: "", order: nextDecks.length };
          await persistDeck(deck);
          nextDecks = [...nextDecks, deck];
        } else {
          const target = nextDecks.find((d) => d.name === csvDest);
          if (!target) continue;
          const merged: Deck = { ...target, cards: [...target.cards, ...cards] };
          await persistDeck(merged);
          nextDecks = nextDecks.map((d) => (d.name === merged.name ? merged : d));
        }
        imported += cards.length;
      }
      setDecks(nextDecks);
      setCsvFiles([]);
      setMessage(imported > 0 ? `${imported.toLocaleString()}${t.wordsUnit} ✓` : `CSV ✕ ${t.errBadFormat}`);
    } catch (e) {
      setMessage(e instanceof Error ? e.message : String(e));
    } finally { setCsvBusy(false); }
  };

  // ---- JSON全置き換え（既存仕様を維持） ----
  const importLanguageCode = (deck: ImportDeck): string => {
    if (deck.languageCode && languageOptions.some(([code]) => code === deck.languageCode)) return deck.languageCode;
    const byLabel: Record<string, string> = {
      "英語": "en-US", "中国語（簡体字）": "zh-CN", "中国語（繁体字）": "zh-TW", "中国語": "zh-CN",
      "ドイツ語": "de-DE", "スペイン語": "es-ES", "イタリア語": "it-IT", "フランス語": "fr-FR",
      "韓国語": "ko-KR", "オランダ語": "nl-NL", "スウェーデン語": "sv-SE", "ノルウェー語": "nb-NO",
      "デンマーク語": "da-DK", "アイスランド語": "is-IS", "ポルトガル語": "pt-PT",
      "ルーマニア語": "ro-RO", "カタルーニャ語": "ca-ES", "ラテン語": "la", "日本語": "ja-JP",
      "ロシア語": "ru-RU", "インドネシア語": "id-ID", "トルコ語": "tr-TR", "ベトナム語": "vi-VN",
    };
    return byLabel[(deck.language || "").trim()] || "en-US";
  };
  const importWordToCard = (word: ImportWord): Card => {
    const reviews = Number(word.reviews ?? word.reviewCount ?? 0) || 0;
    const correct = Number(word.correctCount ?? 0) || 0;
    const incorrect = Number(word.wrongCount ?? word.incorrectCount ?? 0) || 0;
    const rating = String(word.lastRating ?? word.learningStatus ?? "").toLowerCase();
    let learningStatus: LearningStatus = "unlearned";
    if (reviews > 0 || rating) {
      if (/perfect|easy|完璧/.test(rating)) learningStatus = "perfect";
      else if (/learned|good|known|覚えた/.test(rating)) learningStatus = "learned";
      else if (/vague|hard|うろ/.test(rating)) learningStatus = "vague";
      else if (/weak|again|wrong|incorrect|苦手/.test(rating)) learningStatus = "weak";
      else if (correct > 0 && incorrect === 0) learningStatus = "learned";
      else if (incorrect > correct) learningStatus = "weak";
      else learningStatus = "vague";
    }
    const dueRaw = word.dueAt ?? word.nextReviewAt ?? null;
    const nextReviewAt = typeof dueRaw === "number" ? dueRaw
      : typeof dueRaw === "string" && dueRaw ? (Date.parse(dueRaw) || null) : null;
    const pinyinParts = [String(word.pronunciation ?? word.pinyin ?? "").trim()];
    if (word.americanSpelling?.trim()) pinyinParts.push(`（米 ${word.americanSpelling.trim()}）`);
    const japaneseParts = [String(word.meaning ?? word.japanese ?? "").trim()];
    if (word.register?.trim()) japaneseParts.push(`［${word.register.trim()}］`);
    if (word.collocation?.trim()) japaneseParts.push(`コロケーション: ${word.collocation.trim()}`);
    return {
      id: createId(),
      front: String(word.word ?? word.front ?? "").trim(),
      pinyin: pinyinParts.filter(Boolean).join(" "),
      japanese: japaneseParts.filter(Boolean).join(" ／ "),
      example: String(word.example ?? ""),
      exampleJapanese: String(word.exampleMeaning ?? word.exampleJapanese ?? ""),
      reviewCount: reviews, correctCount: correct, incorrectCount: incorrect,
      correctStreak: learningStatus === "perfect" ? 3 : learningStatus === "learned" ? 1 : 0,
      lastReviewedAt: Number(word.lastReviewedAt ?? 0) || 0,
      ...(learningStatus === "weak" ? { lastResult: "incorrect" as const }
        : learningStatus === "learned" || learningStatus === "perfect" ? { lastResult: "correct" as const } : {}),
      learningStatus, nextReviewAt,
    };
  };
  // インポート計画（置き換え／追加共通）。同名処理と850KB・1000語分割を行う。
  const buildImportPlan = (
    importDecks: ImportDeck[],
    mode: "replace" | "rename" | "skip",
    emptySkipped = 0,
    folderPool: Folder[] = folders
  ): ReplacePlan => {
    const nameCounts = new Map<string, number>();
    for (const deck of importDecks) nameCounts.set(deck.name, (nameCounts.get(deck.name) || 0) + 1);
    const existingNames = new Set(mode === "replace" ? [] : decks.map((d) => d.name));
    const usedNames = new Set<string>(existingNames);
    const renamed: string[] = [], split: string[] = [], skipped: string[] = [], planned: Deck[] = [];
    const encoder = new TextEncoder();
    const maxDocBytes = 850000, maxCardsPerDeck = 1000;
    const orderBase = mode === "replace" ? 0 : decks.length;
    for (const importDeck of importDecks) {
      const lang = importLanguageCode(importDeck);
      const label = languageLabelJa(lang);
      let baseName = importDeck.name.replace(/\//g, "／").trim() || "無題デッキ";
      const dupInFile = (nameCounts.get(importDeck.name) || 0) > 1;
      const dupExisting = existingNames.has(baseName);
      if (mode === "skip" && (dupExisting || planned.some((d) => d.name === baseName))) {
        skipped.push(importDeck.name);
        continue;
      }
      if (dupInFile || (mode === "rename" && dupExisting)) {
        const renamedName = `${baseName}（${label}）`;
        renamed.push(`${importDeck.name} → ${renamedName}`);
        baseName = renamedName;
      }
      const labelBase = label.replace(/（.*）$/, "");
      const folderId = importDeck.folderId && folderPool.some((f) => f.id === importDeck.folderId)
        ? importDeck.folderId
        : folderPool.find((f) => f.name.includes(labelBase))?.id ?? null;
      const cards = (importDeck.words || []).map(importWordToCard).filter((card) => card.front);
      const chunks: Card[][] = [];
      let chunk: Card[] = [];
      let chunkBytes = 1000 + encoder.encode(importDeck.coverImageUrl || "").length;
      for (const card of cards) {
        const cardBytes = encoder.encode(JSON.stringify(card)).length + 1;
        if (chunk.length > 0 && (chunk.length >= maxCardsPerDeck || chunkBytes + cardBytes > maxDocBytes)) {
          chunks.push(chunk); chunk = []; chunkBytes = 1000;
        }
        chunk.push(card); chunkBytes += cardBytes;
      }
      if (chunk.length > 0 || chunks.length === 0) chunks.push(chunk);
      if (chunks.length > 1) split.push(`${baseName} → ${chunks.length} (${chunks.map((c) => c.length.toLocaleString()).join("＋")})`);
      chunks.forEach((chunkCards, i) => {
        let name = chunks.length > 1 ? `${baseName} (${i + 1}/${chunks.length})` : baseName;
        let suffix = 2;
        while (usedNames.has(name)) name = `${baseName}（${suffix++}）`;
        usedNames.add(name);
        planned.push({ name, language: lang, cards: chunkCards, folderId, coverImageUrl: importDeck.coverImageUrl || "", order: orderBase + planned.length });
      });
    }
    return { decks: planned, sourceDecks: importDecks.length, sourceWords: planned.reduce((n, d) => n + d.cards.length, 0), renamed, split, skipped, emptySkipped };
  };
  // ---- ダウンロード共通 ----
  const triggerDownload = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const stampNow = () => {
    const d = new Date();
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}`;
  };

  // ---- 完全バックアップ（デッキ＋フォルダ＋学習記録＋設定） ----
  const downloadFullBackup = () => {
    const settings: Record<string, string> = {};
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith("anki-")) settings[key] = localStorage.getItem(key) ?? "";
      }
    } catch {}
    const payload = {
      format: "anki-vocab-backup",
      version: 2,
      exportedAt: new Date().toISOString(),
      counts: {
        decks: decks.length,
        words: decks.reduce((n, d) => n + d.cards.length, 0),
        folders: folders.length,
        records: records.length,
      },
      decks, folders, studyRecords: records, settings,
    };
    triggerDownload(new Blob([JSON.stringify(payload)], { type: "application/json" }), `anki-full-backup-${stampNow()}.json`);
    const now = new Date().toISOString();
    try { localStorage.setItem("anki-last-backup-at", now); } catch {}
    setLastBackupAt(now);
  };
  const downloadCurrentBackup = () => {
    downloadFullBackup();
    setReplaceBackupDone(true);
  };

  // ---- CSVエクスポート ----
  const deckToCsv = (deck: Deck): string => {
    const esc = (v: string) => (/[",\n\r]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
    const rows = [["word", "pronunciation", "meaning", "example", "example meaning"]];
    for (const c of deck.cards) rows.push([c.front, c.pinyin, c.japanese, c.example, c.exampleJapanese]);
    return "\uFEFF" + rows.map((r) => r.map(esc).join(",")).join("\r\n");
  };
  const downloadDeckCsv = (deck: Deck) => {
    const safe = deck.name.replace(/[\\/:*?"<>|]/g, "／");
    triggerDownload(new Blob([deckToCsv(deck)], { type: "text/csv;charset=utf-8" }), `${safe}.csv`);
  };
  const downloadAllCsv = async () => {
    for (const deck of decks) {
      downloadDeckCsv(deck);
      await new Promise((resolve) => window.setTimeout(resolve, 350));
    }
    setMessage(`${decks.length}${t.decksUnit} CSV ✓`);
  };

  // ---- JSON検証（Muse形式 decks[].words[] / 旧形式 decks[].cards[] 両対応） ----
  const parseImportDecks = (parsed: unknown): { importDecks: ImportDeck[]; emptySkipped: number } => {
    if (!parsed || typeof parsed !== "object" || !Array.isArray((parsed as { decks?: unknown }).decks)) {
      throw new Error(t.errBadFormat);
    }
    const rawDecks = (parsed as { decks: unknown[] }).decks;
    const importDecks: ImportDeck[] = [];
    let emptySkipped = 0;
    for (const raw of rawDecks) {
      if (!raw || typeof raw !== "object") continue;
      const deck = raw as Record<string, unknown>;
      const name = typeof deck.name === "string" ? deck.name.trim() : "";
      const rawWords = Array.isArray(deck.words) ? deck.words : Array.isArray(deck.cards) ? deck.cards : null;
      if (!name || rawWords === null) continue;
      const words = (rawWords as ImportWord[]).filter(
        (w) => w && typeof w === "object" && String(w.word ?? w.front ?? "").trim()
      );
      if (words.length === 0) { emptySkipped++; continue; }
      importDecks.push({
        name,
        language: typeof deck.language === "string" ? deck.language : undefined,
        languageCode: typeof deck.languageCode === "string" ? deck.languageCode
          : typeof deck.language === "string" && /^[a-z]{2}(-[A-Z]{2})?$/.test(deck.language) ? deck.language : undefined,
        folderId: typeof deck.folderId === "string" ? deck.folderId : null,
        coverImageUrl: typeof deck.coverImageUrl === "string" ? deck.coverImageUrl : "",
        words,
      });
    }
    if (importDecks.length === 0) throw new Error(t.errNoValidDecks);
    return { importDecks, emptySkipped };
  };
  const readJsonFile = async (file: File): Promise<unknown> => {
    try {
      return JSON.parse(await file.text());
    } catch {
      throw new Error(t.errInvalidJson);
    }
  };

  // ---- JSON全置き換え ----
  const handleReplaceFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    try {
      const { importDecks, emptySkipped } = parseImportDecks(await readJsonFile(file));
      setReplacePreview(buildImportPlan(importDecks, "replace", emptySkipped));
      setReplaceConfirmed(false);
      setMessage("");
    } catch (error) {
      setReplacePreview(null);
      setMessage(`JSON ✕ ${error instanceof Error ? error.message : String(error)}`);
    }
  };
  const executeReplace = async () => {
    if (!replacePreview || !replaceBackupDone || !replaceConfirmed || replaceBusy) return;
    if (!confirm(`${decks.length} → ${replacePreview.decks.length} ${t.decksUnit} / ${replacePreview.sourceWords.toLocaleString()}${t.wordsUnit}. OK?`)) return;
    setReplaceBusy(true);
    try {
      const newNames = new Set(replacePreview.decks.map((d) => d.name));
      for (let i = 0; i < replacePreview.decks.length; i++) {
        setMessage(`${i + 1}/${replacePreview.decks.length}: ${replacePreview.decks[i].name}`);
        await persistDeck(replacePreview.decks[i]);
      }
      const oldDecks = decks.filter((d) => !newNames.has(d.name));
      for (let i = 0; i < oldDecks.length; i++) {
        setMessage(`✕ ${i + 1}/${oldDecks.length}: ${oldDecks[i].name}`);
        await deleteDoc(doc(db, "decks", oldDecks[i].name));
      }
      setDecks(replacePreview.decks);
      setSelectedLang(replacePreview.decks[0]?.language ?? "");
      setReplacePreview(null);
      setReplaceConfirmed(false);
      setReplaceBackupDone(false);
      setMessage("✓");
    } catch (error) {
      setMessage(`✕ ${t.partialError} (${error instanceof Error ? error.message : String(error)})`);
    } finally { setReplaceBusy(false); }
  };

  // ---- JSON追加取り込み ----
  const handleAddFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    try {
      const { importDecks, emptySkipped } = parseImportDecks(await readJsonFile(file));
      setAddPreview(buildImportPlan(importDecks, dupMode, emptySkipped));
      setAddConfirmed(false);
      setMessage("");
    } catch (error) {
      setAddPreview(null);
      setMessage(`JSON ✕ ${error instanceof Error ? error.message : String(error)}`);
    }
  };
  const executeAdd = async () => {
    if (!addPreview || !addConfirmed || addBusy) return;
    setAddBusy(true);
    try {
      for (let i = 0; i < addPreview.decks.length; i++) {
        setMessage(`${i + 1}/${addPreview.decks.length}: ${addPreview.decks[i].name}`);
        await persistDeck(addPreview.decks[i]);
      }
      setDecks((prev) => [...prev, ...addPreview.decks]);
      setAddPreview(null);
      setAddConfirmed(false);
      setMessage(`✓ +${addPreview.decks.length}${t.decksUnit}・${addPreview.sourceWords.toLocaleString()}${t.wordsUnit}`);
    } catch (error) {
      setMessage(`✕ ${t.partialError} (${error instanceof Error ? error.message : String(error)})`);
    } finally { setAddBusy(false); }
  };

  // ---- バックアップから復元 ----
  const parseBackup = (parsed: unknown): BackupData => {
    if (!parsed || typeof parsed !== "object") throw new Error(t.errBadFormat);
    const data = parsed as Record<string, unknown>;
    if (data.format !== "anki-vocab-backup") throw new Error(t.errBadFormat);
    const version = Number(data.version ?? 1);
    if (version !== 1 && version !== 2) throw new Error(t.errBadVersion);
    const { importDecks } = parseImportDecks(parsed);
    const rawFolders = Array.isArray(data.folders) ? data.folders : [];
    const parsedFolders: Folder[] = rawFolders
      .filter((f): f is Record<string, unknown> => !!f && typeof f === "object")
      .map((f, i) => ({
        id: String(f.id ?? ""),
        name: String(f.name ?? f.id ?? ""),
        order: typeof f.order === "number" ? f.order : i,
      }))
      .filter((f) => f.id && f.name);
    const plan = buildImportPlan(importDecks, "replace", 0, parsedFolders);
    const rawRecords = Array.isArray(data.studyRecords) ? data.studyRecords : [];
    const parsedRecords: StudyRecord[] = rawRecords
      .filter((r): r is Record<string, unknown> => !!r && typeof r === "object")
      .map((r) => ({
        id: String(r.id ?? ""),
        date: String(r.date ?? ""),
        time: typeof r.time === "string" ? r.time : "",
        startedAt: Number(r.startedAt || 0),
        deckName: String(r.deckName ?? ""),
        answered: Number(r.answered || 0),
        correct: Number(r.correct || 0),
        incorrect: Number(r.incorrect || 0),
        duration: Number(r.duration || 0),
        ...(r.analyticsMode === "normal" || r.analyticsMode === "quick" ? { analyticsMode: r.analyticsMode as "normal" | "quick" } : {}),
        ...(r.analyticsScope === "all" || r.analyticsScope === "mistakes" || r.analyticsScope === "other" ? { analyticsScope: r.analyticsScope as "all" | "mistakes" | "other" } : {}),
        ...(typeof r.activeAnswerSeconds === "number" ? { activeAnswerSeconds: r.activeAnswerSeconds } : {}),
      }))
      .filter((r) => r.id && r.date);
    const rawSettings = data.settings && typeof data.settings === "object" ? data.settings as Record<string, unknown> : {};
    const settings: Record<string, string> = {};
    for (const [key, value] of Object.entries(rawSettings)) {
      if (key.startsWith("anki-") && typeof value === "string") settings[key] = value;
    }
    return { decks: plan.decks, folders: parsedFolders, studyRecords: parsedRecords, settings, version };
  };
  const handleRestoreFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    try {
      setRestorePreview(parseBackup(await readJsonFile(file)));
      setRestoreBackupDone(false);
      setRestoreConfirmed(false);
      setRestoreError("");
      setMessage("");
    } catch (error) {
      setRestorePreview(null);
      setMessage(`✕ ${error instanceof Error ? error.message : String(error)}`);
    }
  };
  const executeRestore = async () => {
    if (!restorePreview || !restoreBackupDone || !restoreConfirmed || restoreBusy) return;
    setRestoreBusy(true);
    setRestoreError("");
    try {
      type Op = (batch: ReturnType<typeof writeBatch>) => void;
      const ops: Op[] = [];
      for (const deck of restorePreview.decks) {
        ops.push((batch) => batch.set(doc(db, "decks", deck.name), stripUndefined(deck) as Deck));
      }
      for (const folder of restorePreview.folders) {
        ops.push((batch) => batch.set(doc(db, "folders", folder.id), stripUndefined(folder) as Folder));
      }
      for (const record of restorePreview.studyRecords) {
        ops.push((batch) => batch.set(doc(db, "studyRecords", record.id), stripUndefined(record) as StudyRecord));
      }
      const newDeckNames = new Set(restorePreview.decks.map((d) => d.name));
      for (const deck of decks.filter((d) => !newDeckNames.has(d.name))) {
        ops.push((batch) => batch.delete(doc(db, "decks", deck.name)));
      }
      const newFolderIds = new Set(restorePreview.folders.map((f) => f.id));
      for (const folder of folders.filter((f) => !newFolderIds.has(f.id))) {
        ops.push((batch) => batch.delete(doc(db, "folders", folder.id)));
      }
      const newRecordIds = new Set(restorePreview.studyRecords.map((r) => r.id));
      for (const record of records.filter((r) => !newRecordIds.has(r.id))) {
        ops.push((batch) => batch.delete(doc(db, "studyRecords", record.id)));
      }
      const chunkSize = 400;
      for (let i = 0; i < ops.length; i += chunkSize) {
        setMessage(`${Math.min(i + chunkSize, ops.length)}/${ops.length}…`);
        const batch = writeBatch(db);
        for (const op of ops.slice(i, i + chunkSize)) op(batch);
        await batch.commit();
      }
      try {
        for (const [key, value] of Object.entries(restorePreview.settings)) {
          if (key !== "anki-last-backup-at") localStorage.setItem(key, value);
        }
        window.dispatchEvent(new Event("anki-language-change"));
      } catch {}
      setDecks(restorePreview.decks);
      setFolders(restorePreview.folders);
      setRecords(restorePreview.studyRecords);
      setSelectedLang(restorePreview.decks[0]?.language ?? "");
      setRestorePreview(null);
      setRestoreBackupDone(false);
      setRestoreConfirmed(false);
      setMessage("✓");
    } catch (error) {
      setRestoreError(`${t.partialError} (${error instanceof Error ? error.message : String(error)})`);
    } finally { setRestoreBusy(false); }
  };

  // ---- render helpers ----
  const deckCard = (deck: Deck) => {
    const st = deckStats(deck, decks, records);
    return (
      <div key={deck.name} className="deck-card">
        <button type="button" className="deck-card-main" onClick={() => { setCurrentDeckName(deck.name); setView("deck"); setMessage(""); }}>
          {deck.coverImageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={deck.coverImageUrl} alt="" className="deck-cover" />
          ) : null}
          <span className="deck-card-body">
            <span className="deck-card-top">
              <strong className="deck-name">{deck.name}</strong>
              <span className="deck-count">{st.total.toLocaleString()}<small>{t.wordsUnit}</small></span>
            </span>
            <span className="badges">
              <span className="badge lang">{langName(deck.language)}</span>
              <span className={`badge ${st.studiedToday ? "today" : "plain"}`}>{st.studiedToday ? `✓ ${t.studiedToday}` : t.notStudied}</span>
              {st.rate !== null && (
                <span className="badge plain"><span className="dot" style={{ background: rateColor(st.rate) }} />{t.memorization} {st.rate}%</span>
              )}
            </span>
            <span className="deck-stats">
              {t.review} {st.review}・{t.newCards} {st.fresh}・{t.learned} {st.learned}
              {st.mistakeWait > 0 && <span className="mistake">・{t.mistakeWait} {st.mistakeWait}</span>}
            </span>
            <span className="deck-eta">
              {t.remaining} {st.remaining.toLocaleString()}{t.wordsUnit}・{t.untilFinish} {t.approx}{fmtEstimate(st.estimateSec)}
              {st.provisional && <span className="badge plain small">{t.provisional}</span>}
            </span>
          </span>
        </button>
        {reorderMode && (
          <span className="reorder-btns">
            <button type="button" aria-label="↑" onClick={() => void moveDeck(deck, -1)}>↑</button>
            <button type="button" aria-label="↓" onClick={() => void moveDeck(deck, 1)}>↓</button>
          </span>
        )}
      </div>
    );
  };

  if (!authReady || loading) {
    return <main className="vocab-page"><p className="muted">{t.loading}</p><style jsx>{styles}</style></main>;
  }
  if (authReady && !authUser) {
    return <main className="vocab-page"><p className="muted">{t.loginNeeded}</p><style jsx>{styles}</style></main>;
  }

  return (
    <main className="vocab-page">
      {loadError && <p className="error">{loadError}</p>}
      {message && view !== "study" && <p className="notice">{message}</p>}

      {view === "home" && (
        <>
          <div className="home-top-row">
            <a className="gear-btn" href="/settings" aria-label={t.settings} title={t.settings}>⚙</a>
          </div>
          <a className="record-card" href="/study-data">
            <span className="record-icon" aria-hidden>▥</span>
            <span>
              <strong>{t.record}</strong>
              <small>{t.today} {todayStats.answered}{t.cardsUnit}・{t.streak} {todayStats.streak}{t.daysUnit}・{t.accuracy} {todayStats.rate}%・Lv.{levelOf(totalXp)}</small>
            </span>
            <span className="chev" aria-hidden>›</span>
          </a>

          <div className="heading-row">
            <div>
              <h1>{t.wordDecks}</h1>
              <p className="muted">{t.all}{decks.length}{t.decksUnit}・{t.total}{totalWords.toLocaleString()}{t.wordsUnit}</p>
            </div>
            <button type="button" className="pill-btn" onClick={() => setShowNewDeck((v) => !v)}>＋ {t.newDeck}</button>
          </div>

          {showNewDeck && (
            <div className="panel">
              <input className="input" placeholder={t.deckName} value={newDeckName} onChange={(e) => setNewDeckName(e.target.value)} />
              <select className="input" value={newDeckLang} onChange={(e) => setNewDeckLang(e.target.value)}>
                {languageOptions.map(([code, label]) => <option key={code} value={code}>{language === "ja" ? label : langName(code)}</option>)}
              </select>
              <div className="row">
                <button type="button" className="primary-btn" onClick={() => void createDeck()}>{t.create}</button>
                <button type="button" className="ghost-btn" onClick={() => setShowNewDeck(false)}>{t.cancel}</button>
              </div>
            </div>
          )}

          <button type="button" className="json-btn" onClick={downloadAllJson}>
            ⤓ {t.jsonDownload}
            <small>{decks.length}{t.decksUnit}・{totalWords.toLocaleString()}{t.wordsUnit}</small>
          </button>

          <div className="lang-tabs">
            {langGroups.map((g) => (
              <button key={g.code} type="button" className={`lang-tab ${g.code === activeLang ? "active" : ""}`}
                onClick={() => setSelectedLang(g.code)}>
                <strong>{langName(g.code)}</strong>
                <small>{g.decks.length}{t.decksUnit} {g.words.toLocaleString()}{t.wordsUnit}</small>
              </button>
            ))}
            <span className="lang-tab add">
              <select aria-label={t.addLanguage} value={addLangValue} onChange={(e) => setAddLangValue(e.target.value)}>
                {languageOptions.map(([code, label]) => <option key={code} value={code}>{language === "ja" ? label : langName(code)}</option>)}
              </select>
              <button type="button" onClick={addLanguage}>＋ {t.addLanguage}</button>
            </span>
          </div>

          <div className="heart-row">
            <a className="heart" href="/settings#support" aria-label={t.support} title={t.support}>☕</a>
          </div>

          <div className="heading-row">
            <h2>{langName(activeLang)} <small className="muted">{visibleDecks.length}{t.decksUnit}</small></h2>
            <button type="button" className="pill-btn" onClick={() => setReorderMode((v) => !v)}>
              {reorderMode ? t.done : `⠿ ${t.reorder}`}
            </button>
          </div>
          <input className="input search" placeholder={t.search} value={query} onChange={(e) => setQuery(e.target.value)} />

          {visibleDecks.length === 0
            ? <p className="muted center">{t.noDecks}</p>
            : <div className="deck-list">{visibleDecks.map(deckCard)}</div>}

          <section className="panel">
            <h2>⛨ {t.dataManage}</h2>
            <p className="muted small">
              {lastBackupAt
                ? `${t.lastBackup}: ${new Date(lastBackupAt).toLocaleDateString()} ${new Date(lastBackupAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`
                : t.noBackupYet}
            </p>
            <button type="button" className="primary-btn wide" onClick={downloadFullBackup}>
              ⤓ {t.fullBackupBtn}
              <small> {decks.length}{t.decksUnit}・{totalWords.toLocaleString()}{t.wordsUnit}・{records.length}{t.recordsUnit}</small>
            </button>
            <div className="row">
              <button type="button" className="ghost-btn" onClick={downloadAllJson}>⤓ JSON</button>
              <button type="button" className="ghost-btn" disabled={decks.length === 0} onClick={() => void downloadAllCsv()}>⤓ {t.csvExportAll}</button>
            </div>

            <h3 className="sub-heading">{t.restoreTitle}</h3>
            <label className="file-btn">
              {t.chooseBackupFile}
              <input type="file" accept=".json,application/json" hidden onChange={(e) => void handleRestoreFile(e)} />
            </label>
            {restorePreview && (
              <div className="preview">
                <p>{decks.length} → {restorePreview.decks.length}{t.decksUnit}・{totalWords.toLocaleString()} → {restorePreview.decks.reduce((n, d) => n + d.cards.length, 0).toLocaleString()}{t.wordsUnit}・{records.length} → {restorePreview.studyRecords.length}{t.recordsUnit}</p>
                <button type="button" className="ghost-btn wide" onClick={() => { downloadFullBackup(); setRestoreBackupDone(true); }}>
                  {t.autoBackupStep}{restoreBackupDone ? " ✓" : ""}
                </button>
                <label className="check">
                  <input type="checkbox" checked={restoreConfirmed} onChange={(e) => setRestoreConfirmed(e.target.checked)} />
                  {t.confirmCheck}
                </label>
                {restoreError && <p className="error">{restoreError}</p>}
                <button type="button" className="primary-btn wide" disabled={!restoreBackupDone || !restoreConfirmed || restoreBusy}
                  onClick={() => void executeRestore()}>
                  {restoreBusy ? "…" : restoreError ? t.retryBtn : t.executeRestore}
                </button>
              </div>
            )}

            <h3 className="sub-heading">{t.jsonAddTitle}</h3>
            <label className="field-label">{t.dupPolicy}</label>
            <select className="input" value={dupMode} onChange={(e) => { setDupMode(e.target.value as "rename" | "skip"); setAddPreview(null); }}>
              <option value="rename">{t.dupRename}</option>
              <option value="skip">{t.dupSkip}</option>
            </select>
            <label className="file-btn">
              {t.chooseJson}
              <input type="file" accept=".json,application/json" hidden onChange={(e) => void handleAddFile(e)} />
            </label>
            {addPreview && (
              <div className="preview">
                <p>+{addPreview.decks.length}{t.decksUnit}・+{addPreview.sourceWords.toLocaleString()}{t.wordsUnit}</p>
                {addPreview.renamed.map((r) => <p key={r} className="muted small">{r}</p>)}
                {addPreview.split.map((r) => <p key={r} className="muted small">{r}</p>)}
                {addPreview.skipped.map((r) => <p key={r} className="muted small">{t.skipped}: {r}</p>)}
                {addPreview.emptySkipped > 0 && <p className="muted small">{t.emptySkipped}: {addPreview.emptySkipped}</p>}
                <label className="check">
                  <input type="checkbox" checked={addConfirmed} onChange={(e) => setAddConfirmed(e.target.checked)} />
                  {t.confirmCheck}
                </label>
                <button type="button" className="primary-btn wide" disabled={!addConfirmed || addBusy || addPreview.decks.length === 0}
                  onClick={() => void executeAdd()}>
                  {addBusy ? "…" : t.executeAdd}
                </button>
              </div>
            )}

            <h3 className="sub-heading">{t.replaceTitle}</h3>
            <button type="button" className="ghost-btn wide" onClick={downloadCurrentBackup}>{t.backup}{replaceBackupDone ? " ✓" : ""}</button>
            <label className="file-btn">
              {t.chooseJson}
              <input type="file" accept=".json,application/json" hidden onChange={(e) => void handleReplaceFile(e)} />
            </label>
            {replacePreview && (
              <div className="preview">
                <p>{decks.length} → {replacePreview.decks.length}{t.decksUnit}・{replacePreview.sourceWords.toLocaleString()}{t.wordsUnit}</p>
                {replacePreview.renamed.map((r) => <p key={r} className="muted small">{r}</p>)}
                {replacePreview.split.map((r) => <p key={r} className="muted small">{r}</p>)}
                {replacePreview.emptySkipped > 0 && <p className="muted small">{t.emptySkipped}: {replacePreview.emptySkipped}</p>}
                <label className="check">
                  <input type="checkbox" checked={replaceConfirmed} onChange={(e) => setReplaceConfirmed(e.target.checked)} />
                  {t.confirmCheck}
                </label>
                <button type="button" className="primary-btn wide" disabled={!replaceBackupDone || !replaceConfirmed || replaceBusy}
                  onClick={() => void executeReplace()}>
                  {replaceBusy ? "…" : t.executeReplace}
                </button>
              </div>
            )}

            <h3 className="sub-heading">⤒ {t.csvImport}</h3>
            <p className="muted small" style={{ fontFamily: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace", fontSize: 12, userSelect: "all", overflowX: "auto", whiteSpace: "nowrap", paddingBottom: 2 }}>単語, 発音記号・拼音・ハングル発音, 母国語, 例文, 例文の母国語訳</p>
            <label className="field-label">{t.destination}</label>
            <select className="input" value={csvDest} onChange={(e) => setCsvDest(e.target.value)}>
              <option value="__new__">{t.newDeckPerFile}</option>
              {decks.map((d) => <option key={d.name} value={d.name}>{d.name}</option>)}
            </select>
            <label className="field-label">{t.deckLanguage}</label>
            <select className="input" value={csvLang} onChange={(e) => setCsvLang(e.target.value)}>
              {languageOptions.map(([code, label]) => <option key={code} value={code}>{language === "ja" ? label : langName(code)}</option>)}
            </select>
            <label className="file-btn">
              {t.chooseCsv}{csvFiles.length > 0 ? ` (${csvFiles.length})` : ""}
              <input type="file" accept=".csv,text/csv" multiple hidden
                onChange={(e) => setCsvFiles(e.target.files ? [...e.target.files] : [])} />
            </label>
            <button type="button" className="primary-btn wide" disabled={csvFiles.length === 0 || csvBusy} onClick={() => void runCsvImport()}>
              {csvBusy ? "…" : t.doImport}
            </button>
          </section>

          <p className="tagline">{t.tagline}</p>
        </>
      )}

      {view === "deck" && currentDeck && (() => {
        const st = deckStats(currentDeck, decks, records);
        const blocks = Math.ceil(currentDeck.cards.length / 100);
        const nextBlock = (() => {
          for (let b = 0; b < blocks; b++) {
            const slice = currentDeck.cards.slice(b * 100, b * 100 + 100);
            if (slice.some((c) => (c.reviewCount || 0) === 0)) return b;
          }
          return -1;
        })();
        return (
          <>
            <button type="button" className="ghost-btn" onClick={() => setView("home")}>‹ {t.back}</button>
            <div className="heading-row">
              <div>
                <h1>{currentDeck.name}</h1>
                <p className="muted">{langName(currentDeck.language)}・{st.total.toLocaleString()}{t.wordsUnit}
                  {st.rate !== null && <>・<span className="dot" style={{ background: rateColor(st.rate) }} />{t.memorization} {st.rate}%</>}
                </p>
                <p className="muted small">{t.review} {st.review}・{t.newCards} {st.fresh}・{t.learned} {st.learned}
                  {st.mistakeWait > 0 && <span className="mistake">・{t.mistakeWait} {st.mistakeWait}</span>}
                  ・{t.remaining} {st.remaining.toLocaleString()}{t.wordsUnit}・{t.untilFinish} {t.approx}{fmtEstimate(st.estimateSec)}
                  {st.provisional && ` (${t.provisional})`}
                </p>
              </div>
            </div>

            <div className="format-row" role="group">
              {([["choice", t.choice4], ["card", t.cardFormat], ["audio", t.audioOnly]] as [Format, string][]).map(([f, label]) => (
                <button key={f} type="button" className={`chip ${format === f ? "active" : ""}`} onClick={() => setFormat(f)}>{label}</button>
              ))}
            </div>
            <div className="mode-grid">
              {([["50", t.sec50], ["unlimited", t.unlimited], ["round", t.round], ["weak", t.weakRetry]] as [Mode, string][]).map(([m, label]) => (
                <button key={m} type="button" className="mode-btn" onClick={() => startStudy(currentDeck, m, null)}>{label}</button>
              ))}
            </div>

            <div className="block-grid">
              {Array.from({ length: blocks }, (_, b) => {
                const slice = currentDeck.cards.slice(b * 100, b * 100 + 100);
                const studied = slice.filter((c) => (c.reviewCount || 0) > 0).length;
                const pct = slice.length ? Math.round((studied / slice.length) * 100) : 0;
                const cOk = slice.reduce((n, c) => n + (c.correctCount || 0), 0);
                const cNg = slice.reduce((n, c) => n + (c.incorrectCount || 0), 0);
                const rate = cOk + cNg > 0 ? Math.round((cOk / (cOk + cNg)) * 100) : null;
                const doneBlock = slice.length > 0 && studied === slice.length;
                return (
                  <button key={b} type="button" className={`block ${doneBlock ? "done-block" : ""} ${b === nextBlock ? "next" : ""}`}
                    onClick={() => startStudy(currentDeck, "round", b)}>
                    {!doneBlock && pct > 0 && <span className="block-fill" style={{ width: `${pct}%` }} />}
                    <span className="block-label">{b * 100 + 1}–{b * 100 + slice.length}</span>
                    <span className="block-sub">{studied}/{slice.length}</span>
                    {rate !== null && <span className="block-rate"><span className="dot" style={{ background: rateColor(rate) }} />{rate}%</span>}
                    {b === nextBlock && <span className="block-next">{t.nextBlock}</span>}
                  </button>
                );
              })}
            </div>

            <div className="panel">
              {renameValue === null ? (
                <div className="row">
                  <button type="button" className="ghost-btn" onClick={() => downloadDeckCsv(currentDeck)}>⤓ CSV</button>
                  <button type="button" className="ghost-btn" onClick={() => setRenameValue(currentDeck.name)}>{t.rename}</button>
                  <button type="button" className="danger-btn" onClick={() => void deleteDeck(currentDeck)}>{t.deleteDeck}</button>
                </div>
              ) : (
                <>
                  <input className="input" value={renameValue} onChange={(e) => setRenameValue(e.target.value)} />
                  <div className="row">
                    <button type="button" className="primary-btn" onClick={() => void renameDeck(currentDeck)}>{t.create === "作成" ? "保存" : t.done}</button>
                    <button type="button" className="ghost-btn" onClick={() => setRenameValue(null)}>{t.cancel}</button>
                  </div>
                </>
              )}
            </div>
          </>
        );
      })()}

      {view === "study" && currentDeck && currentCard && (
        <div className="study" onClick={() => { if (feedback) advance(); }}>
          <div className="study-top">
            <button type="button" className="ghost-btn" onClick={(e) => { e.stopPropagation(); finishStudy(); }}>{t.quit}</button>
            <span className="muted">
              {sessionBlock !== null ? `${sessionBlock * 100 + 1}–${sessionBlock * 100 + queue.length}・` : ""}
              {index + 1}{sessionMode === "round" || sessionBlock !== null ? `/${queue.length}` : ""}
              ・<span className="ok-text">○{correctCount}</span> <span className="ng-text">✕{incorrectCount}</span>
              {sessionMode === "50" && <strong className="timer"> {remainingSec}s</strong>}
            </span>
          </div>
          <div className="progress"><span style={{ width: `${queue.length ? ((index) / queue.length) * 100 : 0}%` }} /></div>

          <div className="study-card">
            {format === "audio" && !revealed ? (
              <button type="button" className="listen-btn" aria-label={t.listen}
                onClick={(e) => { e.stopPropagation(); speak(currentCard.front, currentDeck.language); }}>🔊</button>
            ) : (
              <>
                <button type="button" className="front-word"
                  onClick={(e) => { e.stopPropagation(); speak(currentCard.front, currentDeck.language); }}>
                  {currentCard.front}
                </button>
                {currentCard.pinyin && <p className="pron">{currentCard.pinyin}</p>}
              </>
            )}
            {revealed && (
              <div className={`answer-box ${feedback ? (feedback.correct ? "ok" : "ng") : ""}`}>
                <strong>{feedback ? (feedback.correct ? `○ ${t.correct}` : `✕ ${t.incorrect}`) : ""}</strong>
                <p className="meaning">{currentCard.japanese}</p>
                {currentCard.example && <p className="example">{currentCard.example}</p>}
                {currentCard.exampleJapanese && <p className="muted small">{currentCard.exampleJapanese}</p>}
              </div>
            )}
          </div>

          {format === "card" ? (
            revealed && !feedback ? (
              <div className="judge-row">
                <button type="button" className="judge ng" onClick={(e) => { e.stopPropagation(); answer(false, ""); }}>✕ {t.didntKnow}</button>
                <button type="button" className="judge ok" onClick={(e) => { e.stopPropagation(); answer(true, ""); }}>○ {t.knew}</button>
              </div>
            ) : !feedback ? (
              <button type="button" className="primary-btn wide big"
                onClick={(e) => { e.stopPropagation(); setRevealed(true); }}>{t.tapReveal}</button>
            ) : null
          ) : (
            <div className="choice-grid">
              {choices.map((choice) => {
                const isAnswer = choice === currentCard.japanese;
                const isSelected = feedback?.selected === choice;
                const cls = feedback ? (isAnswer ? "choice correct" : isSelected ? "choice wrong" : "choice dim") : "choice";
                return (
                  <button key={choice} type="button" className={cls}
                    onClick={(e) => { e.stopPropagation(); if (feedback) advance(); else answer(isAnswer, choice); }}>
                    {choice}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {view === "result" && result && (
        <div className="result">
          <h1>{t.result} 🎉</h1>
          <div className="result-grid">
            <div><small>{t.correct}</small><strong>{result.correct}/{result.answered}</strong></div>
            <div><small>{t.accuracy}</small><strong>{result.answered ? Math.round((result.correct / result.answered) * 100) : 0}%</strong></div>
            <div><small>{t.studyTime}</small><strong>{fmtDuration(result.durationSec)}</strong></div>
            <div><small>{t.xpGained}</small><strong>+{result.xp} XP</strong></div>
            <div><small>{t.level}</small><strong>Lv.{levelOf(totalXp)}</strong></div>
          </div>
          <div className="row center">
            {currentDeck && <button type="button" className="primary-btn" onClick={() => startStudy(currentDeck, sessionMode, sessionBlock)}>{t.again}</button>}
            <button type="button" className="ghost-btn" onClick={() => setView(currentDeck ? "deck" : "home")}>{t.back}</button>
            <button type="button" className="ghost-btn" onClick={() => setView("home")}>{t.home}</button>
          </div>
        </div>
      )}

      <style jsx>{styles}</style>
    </main>
  );
}

const styles = `
.vocab-page { min-height: 100vh; background: #FAF6F0; color: #2E2A33; padding: 20px 16px 64px; max-width: 820px; margin: 0 auto; font-size: 16px; }
.vocab-page h1 { font-size: 26px; margin: 0; }
.vocab-page h2 { font-size: 19px; margin: 0 0 10px; }
.muted { color: #8A8296; } .small { font-size: 13px; } .center { text-align: center; }
.error { color: #B44848; } .notice { background: #F3E8EC; border-radius: 12px; padding: 10px 14px; }
.home-top-row { display: flex; justify-content: flex-end; margin-bottom: 10px; }
.gear-btn { display: inline-flex; width: 44px; height: 44px; align-items: center; justify-content: center; border-radius: 999px; background: #fff; border: 1px solid #EDE4E8; color: #6E5A6E; font-size: 22px; line-height: 1; text-decoration: none; }
.record-card { display: flex; align-items: center; gap: 14px; background: #fff; border: 1px solid #EDE4E8; border-radius: 18px; padding: 16px 18px; text-decoration: none; color: inherit; margin-bottom: 22px; }
.record-card strong { display: block; font-size: 18px; }
.record-card small { color: #8A8296; }
.record-icon { font-size: 22px; color: #9B6B7A; }
.chev { margin-left: auto; color: #B8B2C4; font-size: 22px; }
.heading-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin: 14px 0 10px; }
.heading-row p { margin: 2px 0 0; }
.pill-btn { border: 1px solid #D9C6CE; background: #fff; color: #7A4A5E; border-radius: 999px; padding: 9px 16px; font-weight: 600; cursor: pointer; white-space: nowrap; }
.primary-btn { border: none; background: #9B6B7A; color: #fff; border-radius: 999px; padding: 12px 22px; font-weight: 700; cursor: pointer; font-size: 15px; }
.primary-btn:disabled { opacity: .45; cursor: default; }
.primary-btn.wide { width: 100%; margin-top: 10px; }
.primary-btn.big { padding: 18px; font-size: 17px; }
.ghost-btn { border: 1px solid #E3D8DE; background: #fff; color: #5C5468; border-radius: 999px; padding: 10px 18px; font-weight: 600; cursor: pointer; }
.ghost-btn.wide { width: 100%; margin-bottom: 10px; }
.danger-btn { border: 1px solid #E8B4B4; background: #fff; color: #B44848; border-radius: 999px; padding: 10px 18px; font-weight: 600; cursor: pointer; }
.row { display: flex; gap: 10px; flex-wrap: wrap; } .row.center { justify-content: center; }
.input { width: 100%; box-sizing: border-box; padding: 12px 14px; border: 1px solid #E3D8DE; border-radius: 12px; background: #fff; font-size: 15px; margin-bottom: 10px; color: inherit; }
.input.search { margin-bottom: 14px; }
.sub-heading { font-size: 15px; margin: 22px 0 8px; }
.panel { background: #fff; border: 1px solid #EDE4E8; border-radius: 18px; padding: 18px; margin: 22px 0; }
.field-label { display: block; font-size: 13px; color: #8A8296; margin-bottom: 6px; }
.file-btn { display: block; text-align: center; border: 1px dashed #C9A8B5; border-radius: 12px; padding: 13px; cursor: pointer; color: #7A4A5E; font-weight: 600; margin-bottom: 4px; }
.json-btn { width: 100%; border: none; background: #9B6B7A; color: #fff; border-radius: 16px; padding: 16px; font-size: 17px; font-weight: 700; cursor: pointer; display: flex; flex-direction: column; gap: 2px; align-items: center; margin-bottom: 18px; }
.json-btn small { font-weight: 400; opacity: .85; font-size: 13px; }
.lang-tabs { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 10px; }
.lang-tab { border: 1px solid #EDE4E8; background: #fff; border-radius: 14px; padding: 12px; cursor: pointer; text-align: center; color: inherit; display: flex; flex-direction: column; gap: 2px; }
.lang-tab strong { font-size: 16px; } .lang-tab small { color: #8A8296; }
.lang-tab.active { background: #9B6B7A; color: #fff; border-color: #9B6B7A; }
.lang-tab.active small { color: #F3E0E7; }
.lang-tab.add { border-style: dashed; align-items: stretch; }
.lang-tab.add select { border: none; background: transparent; font-size: 14px; color: inherit; }
.lang-tab.add button { border: none; background: transparent; color: #7A4A5E; font-weight: 600; cursor: pointer; padding: 4px; }
.heart-row { text-align: center; padding: 10px 0 2px; }
.heart { font-size: 22px; text-decoration: none; display: inline-flex; width: 44px; height: 44px; align-items: center; justify-content: center; }
.deck-list { display: grid; gap: 12px; }
.deck-card { display: flex; gap: 8px; align-items: stretch; }
.deck-card-main { flex: 1; display: flex; gap: 14px; text-align: left; background: #fff; border: 1px solid #EDE4E8; border-radius: 18px; padding: 16px 18px; cursor: pointer; color: inherit; min-width: 0; }
.deck-cover { width: 56px; height: 72px; object-fit: cover; border-radius: 8px; flex-shrink: 0; }
.deck-card-body { display: flex; flex-direction: column; gap: 7px; flex: 1; min-width: 0; }
.deck-card-top { display: flex; justify-content: space-between; align-items: baseline; gap: 10px; }
.deck-name { font-size: 19px; }
.deck-count { font-size: 26px; font-weight: 700; white-space: nowrap; }
.deck-count small { font-size: 13px; color: #8A8296; margin-left: 2px; }
.badges { display: flex; gap: 6px; flex-wrap: wrap; }
.badge { font-size: 12px; border-radius: 999px; padding: 3px 10px; display: inline-flex; align-items: center; gap: 5px; }
.badge.lang { background: #F6E3EA; color: #7A4A5E; }
.badge.today { background: #DCE8F2; color: #3E6488; }
.badge.plain { background: #F1EDF4; color: #6E6480; }
.badge.small { margin-left: 6px; }
.dot { width: 9px; height: 9px; border-radius: 50%; display: inline-block; }
.deck-stats { color: #5C5468; font-size: 14px; }
.mistake { color: #C2436B; font-weight: 700; }
.deck-eta { color: #8A8296; font-size: 13px; display: flex; align-items: center; }
.reorder-btns { display: flex; flex-direction: column; gap: 6px; }
.reorder-btns button { flex: 1; width: 44px; border: 1px solid #E3D8DE; background: #fff; border-radius: 12px; cursor: pointer; font-size: 16px; }
.format-row { display: flex; gap: 8px; flex-wrap: wrap; margin: 16px 0 10px; }
.chip { border: 1px solid #D9C6CE; background: #fff; border-radius: 999px; padding: 10px 18px; font-weight: 600; cursor: pointer; color: #5C5468; }
.chip.active { background: #9B6B7A; color: #fff; border-color: #9B6B7A; }
.mode-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 10px; margin-bottom: 22px; }
.mode-btn { border: none; background: #7A4A5E; color: #fff; border-radius: 16px; padding: 18px 10px; font-size: 16px; font-weight: 700; cursor: pointer; }
.block-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(118px, 1fr)); gap: 10px; }
.block { position: relative; overflow: hidden; border: 1px solid #D8E2EC; background: #fff; border-radius: 14px; padding: 14px 8px; cursor: pointer; display: flex; flex-direction: column; align-items: center; gap: 2px; color: #33506E; }
.block-fill { position: absolute; left: 0; top: 0; bottom: 0; background: #DCE8F2; }
.block.done-block { background: #7E9BB8; color: #fff; border-color: #7E9BB8; }
.block.next { border: 2px solid #5B84AD; }
.block-label, .block-sub, .block-rate, .block-next { position: relative; }
.block-label { font-weight: 700; }
.block-sub { font-size: 12px; opacity: .8; }
.block-rate { font-size: 12px; display: inline-flex; gap: 4px; align-items: center; }
.block-next { font-size: 11px; font-weight: 700; color: #5B84AD; }
.preview { margin-top: 12px; }
.check { display: flex; gap: 8px; align-items: center; margin: 10px 0; }
.tagline { text-align: center; color: #B09BA6; font-size: 13px; margin-top: 36px; }
.study { max-width: 640px; margin: 0 auto; }
.study-top { display: flex; justify-content: space-between; align-items: center; gap: 10px; }
.ok-text { color: #2E7D4F; font-weight: 700; } .ng-text { color: #C2436B; font-weight: 700; }
.timer { color: #C2436B; }
.progress { height: 8px; background: #EFE7EC; border-radius: 999px; overflow: hidden; margin: 14px 0 22px; }
.progress span { display: block; height: 100%; background: #9B6B7A; transition: width .3s; }
.study-card { background: #fff; border: 1px solid #EDE4E8; border-radius: 22px; padding: 36px 22px; text-align: center; margin-bottom: 20px; min-height: 190px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; }
.front-word { border: none; background: none; font-size: clamp(34px, 8vw, 52px); font-weight: 700; color: #2E2A33; cursor: pointer; line-height: 1.25; word-break: break-word; }
.pron { color: #8A8296; font-size: 18px; margin: 0; }
.listen-btn { border: none; background: #F6E3EA; width: 110px; height: 110px; border-radius: 50%; font-size: 48px; cursor: pointer; }
.answer-box { width: 100%; border-radius: 16px; padding: 14px; margin-top: 10px; }
.answer-box.ok { background: #E4F2E8; } .answer-box.ng { background: #FBE7EE; }
.answer-box .meaning { font-size: 22px; font-weight: 700; margin: 4px 0; }
.answer-box .example { font-size: 16px; margin: 6px 0 2px; }
.choice-grid { display: grid; gap: 10px; }
.choice { border: 1px solid #E3D8DE; background: #fff; border-radius: 16px; padding: 18px; font-size: 17px; cursor: pointer; color: inherit; text-align: center; }
.choice.correct { background: #CDEBD6; border-color: #2E7D4F; font-weight: 700; }
.choice.wrong { background: #F8D3DE; border-color: #C2436B; font-weight: 700; }
.choice.dim { opacity: .45; }
.judge-row { display: flex; gap: 12px; justify-content: center; }
.judge { flex: 1; max-width: 280px; border: none; border-radius: 18px; padding: 22px 10px; font-size: 18px; font-weight: 700; cursor: pointer; }
.judge.ok { background: #CDEBD6; color: #1E5C38; }
.judge.ng { background: #F8D3DE; color: #8E2447; }
.result { text-align: center; padding-top: 30px; }
.result-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: 12px; margin: 26px 0; }
.result-grid div { background: #fff; border: 1px solid #EDE4E8; border-radius: 16px; padding: 18px 8px; display: flex; flex-direction: column; gap: 4px; }
.result-grid small { color: #8A8296; } .result-grid strong { font-size: 24px; }
@media (max-width: 520px) { .deck-count { font-size: 21px; } .vocab-page { padding: 14px 12px 56px; } }
`;

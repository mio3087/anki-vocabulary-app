
export type LearningStatus = "unlearned" | "learned" | "weak" | "perfect";
export type Format = "choice" | "card" | "audio";
export type Mode = "50" | "unlimited" | "round" | "weak";
export type View = "home" | "deck" | "study" | "result";

export type Card = {
  id: string;
  front: string;
  pinyin: string;
  japanese: string;
  example: string;
  exampleJapanese: string;
  reviewCount: number;
  correctCount: number;
  incorrectCount: number;
  normalIncorrectCount?: number;
  quickIncorrectCount?: number;
  correctStreak: number;
  lastReviewedAt: number;
  lastResult?: "correct" | "incorrect";
  learningStatus?: LearningStatus;
  nextReviewAt: number | null;
};

export type Deck = {
  name: string;
  language: string;
  cards: Card[];
  folderId?: string | null;
  coverImageUrl?: string;
  order?: number;
};

export type Folder = {
  id: string;
  name: string;
  order?: number;
};

export type StudyRecord = {
  id: string;
  date: string;
  time: string;
  startedAt: number;
  deckName: string;
  answered: number;
  correct: number;
  incorrect: number;
  duration: number;
  analyticsMode?: "normal" | "quick";
  analyticsScope?: "all" | "mistakes" | "other";
  activeAnswerSeconds?: number;
};

export type Labels = Record<string, string>;

export type BackupData = {
  decks: Deck[];
  folders: Folder[];
  studyRecords: StudyRecord[];
  settings: Record<string, string>;
  version: number;
};

export type ImportWord = {
  word?: string;
  front?: string;
  pronunciation?: string;
  pinyin?: string;
  americanSpelling?: string;
  meaning?: string;
  japanese?: string;
  register?: string;
  collocation?: string;
  example?: string;
  exampleMeaning?: string;
  exampleJapanese?: string;
  reviews?: number;
  reviewCount?: number;
  correctCount?: number;
  wrongCount?: number;
  incorrectCount?: number;
  lastRating?: string;
  learningStatus?: string;
  dueAt?: number | string | null;
  nextReviewAt?: number | string | null;
  lastReviewedAt?: number;
};

export type ImportDeck = {
  name: string;
  language?: string;
  languageCode?: string;
  folderId?: string | null;
  coverImageUrl?: string;
  words: ImportWord[];
};

export type ReplacePlan = {
  decks: Deck[];
  sourceDecks: number;
  sourceWords: number;
  renamed: string[];
  split: string[];
  skipped: string[];
  emptySkipped: number;
};


// --------------------------------------------------
// 翻訳
// --------------------------------------------------

const ja: Labels = {
  loading: "読み込み中…",
  loginNeeded: "学習データを利用するにはログインしてください。",
  wordDecks: "単語デッキ",
  all: "全",
  total: "合計 ",
  decksUnit: "デッキ",
  wordsUnit: "語",
  newFolder: "フォルダ作成",
  newDeck: "デッキ作成",
  newCard: "単語追加",
  folderName: "フォルダ名",
  deckName: "デッキ名",
  create: "作成",
  cancel: "キャンセル",
  chooseDeck: "デッキを選択",
  word: "単語",
  pronunciation: "発音・読み方",
  meaning: "意味",
  example: "例文",
  exampleMeaning: "例文の意味",
  jsonDownload: "すべてのデッキをJSON出力",
  addLanguage: "言語を追加",
  done: "完了",
  reorder: "並べ替え",
  search: "デッキを検索",
  tagline: "言葉を少しずつ、自分のものに。",
  back: "戻る",
  csvReadIn: "CSV / JSONを読み込む",
  chooseCsv: "ファイルを選択",
  confirmCheck: "内容を確認しました",
  doImport: "インポートする",
  choice4: "4択問題",
  cardFormat: "カード",
  audioOnly: "音声のみ",
  sec50: "50秒チャレンジ",
  unlimited: "無制限",
  round: "全問学習",
  weakRetry: "苦手な単語",
  nextBlock: "次に学習",
  csvWriteOut: "CSV出力",
  deckExport: "JSON出力",
  rename: "名前変更",
  deleteDeck: "デッキを削除しますか？",
  quit: "終了",
  listen: "音声を聞く",
  correct: "正解",
  incorrect: "不正解",
  didntKnow: "わからなかった",
  knew: "わかった",
  tapReveal: "答えを見る",
  result: "学習結果",
  accuracy: "正答率",
  studyTime: "学習時間",
  xpGained: "獲得XP",
  level: "レベル",
  again: "もう一度",
  home: "ホーム",
  noWeak: "苦手な単語はありません。",
  noDecks: "デッキまたは単語がありません。",
  errBadFormat: "読み込める単語がありません。",
  studiedToday: "今日学習済み",
  notStudied: "未学習",
  memorization: "定着率",
  review: "復習",
  newCards: "新規",
  learned: "習得",
  mistakeWait: "復習待ち",
  remaining: "残り",
  untilFinish: "完了まで",
  approx: "約",
  provisional: "推定",
};

const en: Labels = {
  loading: "Loading...",
  loginNeeded: "Please log in to use your study data.",
  wordDecks: "Word Decks",
  all: "Total ",
  total: "Total ",
  decksUnit: "decks",
  wordsUnit: " words",
  newFolder: "New Folder",
  newDeck: "New Deck",
  newCard: "Add Word",
  folderName: "Folder name",
  deckName: "Deck name",
  create: "Create",
  cancel: "Cancel",
  chooseDeck: "Choose a deck",
  word: "Word",
  pronunciation: "Pronunciation",
  meaning: "Meaning",
  example: "Example",
  exampleMeaning: "Example meaning",
  jsonDownload: "Export All Decks as JSON",
  addLanguage: "Add Language",
  done: "Done",
  reorder: "Reorder",
  search: "Search decks",
  tagline: "Make words your own, one step at a time.",
  back: "Back",
  csvReadIn: "Import CSV / JSON",
  chooseCsv: "Choose file",
  confirmCheck: "I have checked the contents",
  doImport: "Import",
  choice4: "Multiple Choice",
  cardFormat: "Flashcard",
  audioOnly: "Audio Only",
  sec50: "50-second Challenge",
  unlimited: "Unlimited",
  round: "Full Round",
  weakRetry: "Review Weak Words",
  nextBlock: "Next",
  csvWriteOut: "Export CSV",
  deckExport: "Export JSON",
  rename: "Rename",
  deleteDeck: "Delete this deck?",
  quit: "Quit",
  listen: "Listen",
  correct: "Correct",
  incorrect: "Incorrect",
  didntKnow: "Didn't know",
  knew: "I knew it",
  tapReveal: "Reveal Answer",
  result: "Study Results",
  accuracy: "Accuracy",
  studyTime: "Study Time",
  xpGained: "XP Earned",
  level: "Level",
  again: "Try Again",
  home: "Home",
  noWeak: "No weak words found.",
  noDecks: "No decks or words found.",
  errBadFormat: "No valid words found.",
  studiedToday: "Studied today",
  notStudied: "Not studied",
  memorization: "Retention",
  review: "Review",
  newCards: "New",
  learned: "Learned",
  mistakeWait: "Waiting",
  remaining: "Remaining",
  untilFinish: "Until completion",
  approx: "Approx. ",
  provisional: "Estimate",
};

export const L: Record<string, Labels> = {
  ja,
  en,
  "zh-CN": en,
  "zh-TW": en,
  de: en,
  es: en,
  it: en,
  fr: en,
  ko: en,
  id: en,
  ru: en,
};

// --------------------------------------------------
// 対応言語
// --------------------------------------------------

export const languageOptions: [string, string][] = [
  ["en-US", "英語"],
  ["zh-CN", "中国語（簡体字）"],
  ["zh-TW", "中国語（繁体字）"],
  ["de-DE", "ドイツ語"],
  ["es-ES", "スペイン語"],
  ["it-IT", "イタリア語"],
  ["fr-FR", "フランス語"],
  ["ko-KR", "韓国語"],
  ["id-ID", "インドネシア語"],
  ["ru-RU", "ロシア語"],
  ["pt-BR", "ポルトガル語"],
  ["vi-VN", "ベトナム語"],
  ["th-TH", "タイ語"],
  ["nl-NL", "オランダ語"],
  ["sv-SE", "スウェーデン語"],
  ["ar-SA", "アラビア語"],
  ["hi-IN", "ヒンディー語"],
  ["tr-TR", "トルコ語"],
  ["pl-PL", "ポーランド語"],
  ["el-GR", "ギリシャ語"],
  ["he-IL", "ヘブライ語"],
  ["uk-UA", "ウクライナ語"],
  ["ms-MY", "マレー語"],
  ["fil-PH", "フィリピン語"],
  ["sw-KE", "スワヒリ語"],
  ["yo-NG", "ヨルバ語"],
  ["ig-NG", "イボ語"],
];

export function languageLabelJa(code: string): string {
  return languageOptions.find(([c]) => c === code)?.[1]
    ?? languageOptions.find(([c]) => c.split("-")[0] === code)?.[1]
    ?? code;
}

// --------------------------------------------------
// 共通関数
// --------------------------------------------------

export function createId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function dateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function recordTimestamp(record: StudyRecord): number {
  if (record.startedAt) return record.startedAt;

  if (record.date) {
    const parsed = new Date(`${record.date}T${record.time || "00:00"}:00`);
    if (!Number.isNaN(parsed.getTime())) return parsed.getTime();
  }

  return 0;
}

export function shuffle<T>(items: T[]): T[] {
  const result = [...items];

  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }

  return result;
}

export function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefined(item)) as T;
  }

  if (value !== null && typeof value === "object") {
    const result: Record<string, unknown> = {};

    for (const [key, item] of Object.entries(value)) {
      if (item !== undefined) {
        result[key] = stripUndefined(item);
      }
    }

    return result as T;
  }

  return value;
}

// --------------------------------------------------
// 学習統計
// --------------------------------------------------

export function xpOf(correct: number, incorrect: number): number {
  return correct * 10 + incorrect * 2;
}

export function levelOf(xp: number): number {
  return Math.floor(Math.max(0, xp) / 100) + 1;
}

export function rateColor(rate: number): string {
  if (rate >= 80) return "#4c9b76";
  if (rate >= 50) return "#d2a34b";
  return "#d47770";
}

export function fmtDuration(seconds: number): string {
  const sec = Math.max(0, Math.floor(seconds));
  const minutes = Math.floor(sec / 60);
  const rest = sec % 60;

  if (minutes === 0) return `${rest}秒`;
  if (rest === 0) return `${minutes}分`;
  return `${minutes}分${rest}秒`;
}

export function fmtEstimate(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return "—";

  const minutes = Math.ceil(seconds / 60);
  if (minutes < 60) return `${minutes}分`;

  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;

  return rest === 0 ? `${hours}時間` : `${hours}時間${rest}分`;
}

export function deckStats(
  deck: Deck,
  allDecks: Deck[],
  records: StudyRecord[]
) {
  const cards = deck.cards;
  const now = Date.now();
  const today = dateKey();

  const total = cards.length;
  const review = cards.filter((card) =>
    (card.reviewCount || 0) > 0 &&
    card.nextReviewAt !== null &&
    card.nextReviewAt <= now
  ).length;

  const fresh = cards.filter((card) => (card.reviewCount || 0) === 0).length;

  const learned = cards.filter((card) =>
    card.learningStatus === "learned" ||
    card.learningStatus === "perfect"
  ).length;

  const mistakeWait = cards.filter((card) =>
    card.lastResult === "incorrect" &&
    card.nextReviewAt !== null &&
    card.nextReviewAt > now
  ).length;

  const correct = cards.reduce((sum, card) => sum + (card.correctCount || 0), 0);
  const incorrect = cards.reduce((sum, card) => sum + (card.incorrectCount || 0), 0);
  const rate = correct + incorrect > 0
    ? Math.round((correct / (correct + incorrect)) * 100)
    : null;

  const studiedToday = records.some((record) =>
    record.deckName === deck.name && record.date === today
  );

  const remaining = cards.filter((card) =>
    (card.reviewCount || 0) === 0 ||
    (card.nextReviewAt !== null && card.nextReviewAt <= now)
  ).length;

  const relevantRecords = records.filter((record) =>
    record.deckName === deck.name && record.answered > 0
  );

  const totalAnswered = relevantRecords.reduce(
    (sum, record) => sum + record.answered,
    0
  );

  const totalDuration = relevantRecords.reduce(
    (sum, record) => sum + record.duration,
    0
  );

  const estimateSec = totalAnswered > 0
    ? Math.ceil((remaining * totalDuration) / totalAnswered)
    : remaining * 8;

  return {
    total,
    review,
    fresh,
    learned,
    mistakeWait,
    rate,
    studiedToday,
    remaining,
    estimateSec,
    provisional: totalAnswered === 0 && remaining > 0,
  };
}

// --------------------------------------------------
// CSV / JSON 出力
// --------------------------------------------------

function stampNow(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");

  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");

  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();

  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function downloadJson(data: unknown, filename: string): void {
  triggerDownload(
    new Blob([JSON.stringify(data, null, 2)], {
      type: "application/json;charset=utf-8",
    }),
    filename
  );
}

export function downloadDeckJson(deck: Deck): void {
  downloadJson(
    {
      name: deck.name,
      language: deck.language,
      words: deck.cards.map((card) => ({
        front: card.front,
        pinyin: card.pinyin,
        japanese: card.japanese,
        example: card.example,
        exampleJapanese: card.exampleJapanese,
      })),
    },
    `${deck.name}.json`
  );
}

export function downloadAllDecksJson(decks: Deck[]): void {
  downloadJson(
    {
      decks: decks.map((deck) => ({
        name: deck.name,
        language: deck.language,
        words: deck.cards.map((card) => ({
          front: card.front,
          pinyin: card.pinyin,
          japanese: card.japanese,
          example: card.example,
          exampleJapanese: card.exampleJapanese,
        })),
      })),
    },
    `kotoba-poket-decks-${stampNow()}.json`
  );
}

function csvCell(value: string): string {
  return `"${String(value ?? "").replace(/"/g, '""')}"`;
}

export function downloadDeckCsv(deck: Deck): void {
  const rows = [
    ["単語", "発音", "意味", "例文", "例文の意味"],
    ...deck.cards.map((card) => [
      card.front,
      card.pinyin,
      card.japanese,
      card.example,
      card.exampleJapanese,
    ]),
  ];

  const csv = "\uFEFF" + rows.map((row) =>
    row.map(csvCell).join(",")
  ).join("\r\n");

  triggerDownload(
    new Blob([csv], { type: "text/csv;charset=utf-8" }),
    `${deck.name}.csv`
  );
}

export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;

  const input = text.replace(/^\uFEFF/, "");

  for (let i = 0; i < input.length; i++) {
    const char = input[i];
    const next = input[i + 1];

    if (char === '"') {
      if (quoted && next === '"') {
        cell += '"';
        i++;
      } else {
        quoted = !quoted;
      }
    } else if (char === "," && !quoted) {
      row.push(cell);
      cell = "";
    } else if ((char === "\n" || char === "\r") && !quoted) {
      if (char === "\r" && next === "\n") i++;
      row.push(cell);
      if (row.some((value) => value.trim() !== "")) rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += char;
    }
  }

  row.push(cell);
  if (row.some((value) => value.trim() !== "")) rows.push(row);

  return rows;
}

// --------------------------------------------------
// 完全バックアップ
// --------------------------------------------------

export function saveFullBackup(
  decks: Deck[],
  folders: Folder[],
  records: StudyRecord[]
): string {
  const settings: Record<string, string> = {};

  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);

      if (
        key &&
        (key.startsWith("anki-") || key.startsWith("kotoba-"))
      ) {
        settings[key] = localStorage.getItem(key) ?? "";
      }
    }
  } catch {
    // localStorageにアクセスできない場合は設定を空にする
  }

  const payload = {
    format: "kotoba-poket-vocab-backup",
    version: 2,
    exportedAt: new Date().toISOString(),
    counts: {
      decks: decks.length,
      words: decks.reduce(
        (total, deck) => total + deck.cards.length,
        0
      ),
      folders: folders.length,
      records: records.length,
    },
    decks,
    folders,
    studyRecords: records,
    settings,
  };

  triggerDownload(
    new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    }),
    `kotoba-poket-full-backup-${stampNow()}.json`
  );

  const now = new Date().toISOString();

  try {
    localStorage.setItem("kotoba-last-backup-at", now);
  } catch {
    // 保存に失敗してもバックアップ処理は続行する
  }

  return now;
}

// --------------------------------------------------
// ページ共通スタイル
// --------------------------------------------------

export const vocabStyles = `
.vocab-page {
  --vocab-main: var(--anki-theme-color, #718675);
  --vocab-bg: #f8f9f7;
  --vocab-border: #e5e9e4;
  --vocab-text: #303832;
  --vocab-muted: #89918a;
  color: var(--vocab-text);
  width: 100%;
  max-width: 1100px;
  margin: 0 auto;
  padding: 28px 24px 64px;
  box-sizing: border-box;
  font-size: 14px;
}
.vocab-page * { box-sizing: border-box; }
.vocab-page button,
.vocab-page input,
.vocab-page select { font: inherit; }
.vocab-page button { cursor: pointer; }
.vocab-page button:disabled { opacity: .45; cursor: not-allowed; }
.vocab-page h1 { font-size: 26px; font-weight: 750; margin: 0 0 8px; letter-spacing: -.04em; }
.vocab-page h2 { font-size: 19px; font-weight: 700; margin: 0; }
.vocab-page p { line-height: 1.7; }
.vocab-page .muted { color: var(--vocab-muted); }
.vocab-page .small { font-size: 12px; }
.vocab-page .center { text-align: center; }
.vocab-page .heading-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin: 24px 0 16px; }
.vocab-page .create-row { display: flex; flex-wrap: wrap; gap: 9px; margin: 20px 0; }
.vocab-page .row { display: flex; align-items: center; flex-wrap: wrap; gap: 9px; margin-top: 12px; }
.vocab-page .row.center { justify-content: center; }
.vocab-page .pill-btn,
.vocab-page .primary-btn,
.vocab-page .ghost-btn,
.vocab-page .danger-btn,
.vocab-page .json-btn,
.vocab-page .file-btn {
  border: 1px solid var(--vocab-border);
  border-radius: 12px;
  padding: 10px 15px;
  background: white;
  color: var(--vocab-text);
  font-weight: 650;
  transition: .15s ease;
}
.vocab-page .pill-btn:hover,
.vocab-page .ghost-btn:hover { border-color: var(--vocab-main); }
.vocab-page .create-btn,
.vocab-page .primary-btn {
  background: var(--vocab-main);
  color: white;
  border-color: var(--vocab-main);
}
.vocab-page .danger-btn { color: #bd625c; }
.vocab-page .wide { width: 100%; margin-top: 9px; }
.vocab-page .big { padding: 14px; }
.vocab-page .input {
  display: block;
  width: 100%;
  min-width: 0;
  padding: 12px 13px;
  margin: 8px 0;
  border: 1px solid var(--vocab-border);
  border-radius: 10px;
  background: white;
  color: var(--vocab-text);
  outline: none;
}
.vocab-page .input:focus { border-color: var(--vocab-main); }
.vocab-page .search { margin: 12px 0 18px; }
.vocab-page .panel {
  padding: 18px;
  margin: 14px 0;
  border: 1px solid var(--vocab-border);
  border-radius: 16px;
  background: white;
}
.vocab-page .folder-row,
.vocab-page .badges,
.vocab-page .deck-stats,
.vocab-page .deck-eta { display: flex; flex-wrap: wrap; align-items: center; gap: 7px; }
.vocab-page .badge {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  border-radius: 999px;
  padding: 4px 9px;
  font-size: 11px;
  background: #eef3ee;
  color: #59715f;
}
.vocab-page .badge.plain { background: #f1f3f0; color: #727b73; }
.vocab-page .badge.today { background: #e6f3e9; color: #42845b; }
.vocab-page .badge.small { font-size: 10px; }
.vocab-page .dot {
  display: inline-block;
  width: 7px;
  height: 7px;
  border-radius: 50%;
  vertical-align: middle;
}
.vocab-page .lang-tabs { display: flex; flex-wrap: wrap; gap: 8px; margin: 20px 0; }
.vocab-page .lang-tab {
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding: 11px 14px;
  border: 1px solid var(--vocab-border);
  border-radius: 12px;
  background: white;
  color: var(--vocab-text);
  text-align: left;
}
.vocab-page .lang-tab.active { border-color: var(--vocab-main); background: #f0f5f0; }
.vocab-page .lang-tab small { color: var(--vocab-muted); font-size: 10px; }
.vocab-page .lang-tab.add { flex-direction: row; align-items: center; }
.vocab-page .lang-tab.add select { max-width: 140px; border: 0; background: transparent; }
.vocab-page .lang-tab.add button { border: 0; background: transparent; color: var(--vocab-main); font-weight: 700; }
.vocab-page .deck-list { display: grid; gap: 10px; }
.vocab-page .deck-card {
  position: relative;
  display: flex;
  align-items: stretch;
  border: 1px solid var(--vocab-border);
  border-radius: 16px;
  overflow: hidden;
  background: white;
}
.vocab-page .deck-card-main {
  display: flex;
  align-items: center;
  flex: 1;
  min-width: 0;
  gap: 14px;
  padding: 16px;
  border: 0;
  background: transparent;
  color: inherit;
  text-align: left;
}
.vocab-page .deck-card-main:hover { background: #fafcf9; }
.vocab-page .deck-card-body { display: grid; gap: 9px; min-width: 0; width: 100%; }
.vocab-page .deck-card-top { display: flex; justify-content: space-between; align-items: center; gap: 12px; }
.vocab-page .deck-name { font-size: 16px; overflow-wrap: anywhere; }
.vocab-page .deck-count { font-size: 20px; font-weight: 750; white-space: nowrap; }
.vocab-page .deck-count small { font-size: 10px; color: var(--vocab-muted); margin-left: 3px; }
.vocab-page .deck-stats,
.vocab-page .deck-eta { font-size: 11px; color: var(--vocab-muted); }
.vocab-page .mistake { color: #c77b65; }
.vocab-page .deck-cover { width: 64px; height: 64px; object-fit: cover; border-radius: 10px; }
.vocab-page .reorder-btns { display: flex; flex-direction: column; justify-content: center; padding: 8px; gap: 5px; }
.vocab-page .reorder-btns button { border: 1px solid var(--vocab-border); background: white; border-radius: 8px; padding: 5px 10px; }
.vocab-page .json-btn { display: flex; flex-direction: column; align-items: flex-start; width: 100%; margin: 12px 0; color: var(--vocab-main); }
.vocab-page .json-btn small { margin-top: 4px; color: var(--vocab-muted); font-weight: 400; }
.vocab-page .tagline { text-align: center; color: var(--vocab-muted); margin: 42px 0 0; font-size: 12px; }
.vocab-page .format-row { display: flex; gap: 7px; margin: 20px 0; }
.vocab-page .chip { border: 1px solid var(--vocab-border); border-radius: 999px; padding: 9px 14px; background: white; }
.vocab-page .chip.active { background: var(--vocab-main); border-color: var(--vocab-main); color: white; }
.vocab-page .mode-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 9px; margin: 14px 0 22px; }
.vocab-page .mode-btn { border: 1px solid var(--vocab-border); border-radius: 12px; background: white; padding: 15px 8px; font-weight: 700; color: var(--vocab-text); }
.vocab-page .mode-btn:hover { border-color: var(--vocab-main); color: var(--vocab-main); }
.vocab-page .block-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(125px, 1fr)); gap: 9px; margin: 20px 0; }
.vocab-page .block { position: relative; display: flex; flex-direction: column; gap: 5px; overflow: hidden; text-align: left; padding: 13px; border: 1px solid var(--vocab-border); border-radius: 12px; background: white; }
.vocab-page .block.next { border-color: var(--vocab-main); }
.vocab-page .block.done-block { background: #edf5ee; }
.vocab-page .block-fill { position: absolute; inset: auto auto 0 0; height: 3px; background: var(--vocab-main); }
.vocab-page .block-label { font-weight: 750; }
.vocab-page .block-sub,
.vocab-page .block-rate { color: var(--vocab-muted); font-size: 11px; }
.vocab-page .block-next { color: var(--vocab-main); font-size: 10px; font-weight: 700; }
.vocab-page .file-btn { display: inline-block; cursor: pointer; }
.vocab-page .preview { font-weight: 700; }
.vocab-page .check { display: flex; gap: 8px; align-items: center; margin: 14px 0; }
.vocab-page .study { max-width: 720px; margin: 0 auto; }
.vocab-page .study-top { display: flex; justify-content: space-between; align-items: center; gap: 10px; }
.vocab-page .progress { height: 5px; background: #edf0ec; border-radius: 9px; overflow: hidden; margin: 18px 0 28px; }
.vocab-page .progress span { display: block; height: 100%; background: var(--vocab-main); transition: width .2s; }
.vocab-page .study-card { min-height: 270px; display: flex; flex-direction: column; justify-content: center; align-items: center; gap: 14px; padding: 30px 18px; border: 1px solid var(--vocab-border); border-radius: 20px; background: white; text-align: center; }
.vocab-page .front-word { border: 0; background: transparent; font-size: clamp(28px, 6vw, 42px); font-weight: 750; color: var(--vocab-text); overflow-wrap: anywhere; }
.vocab-page .pron { color: var(--vocab-muted); margin: 0; }
.vocab-page .listen-btn { border: 0; background: #eef4ee; color: var(--vocab-main); border-radius: 50%; width: 76px; height: 76px; font-size: 30px; }
.vocab-page .answer-box { width: 100%; padding: 18px; border-radius: 14px; background: #f5f7f4; }
.vocab-page .answer-box.ok { background: #edf6ef; }
.vocab-page .answer-box.ng { background: #fbefed; }
.vocab-page .meaning { font-size: 23px; font-weight: 750; margin: 10px 0; }
.vocab-page .example { font-size: 14px; }
.vocab-page .choice-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 18px; }
.vocab-page .choice { min-height: 64px; padding: 12px; border: 1px solid var(--vocab-border); border-radius: 13px; background: white; font-weight: 650; overflow-wrap: anywhere; }
.vocab-page .choice.correct { background: #e8f4eb; border-color: #6ca77c; }
.vocab-page .choice.wrong { background: #f9e9e7; border-color: #d27c72; }
.vocab-page .choice.dim { opacity: .5; }
.vocab-page .judge-row { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 18px; }
.vocab-page .judge { padding: 16px; border: 0; border-radius: 12px; font-weight: 750; }
.vocab-page .judge.ng { background: #f8eae8; color: #b65e55; }
.vocab-page .judge.ok { background: #e9f3eb; color: #4c8a60; }
.vocab-page .timer { color: var(--vocab-main); }
.vocab-page .ok-text { color: #4c9b76; }
.vocab-page .ng-text { color: #cf766d; }
.vocab-page .result { max-width: 650px; margin: 40px auto; text-align: center; }
.vocab-page .result h1 { margin-bottom: 25px; }
.vocab-page .result-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; margin: 20px 0 28px; }
.vocab-page .result-grid > div { display: flex; flex-direction: column; gap: 8px; padding: 20px; border: 1px solid var(--vocab-border); border-radius: 14px; background: white; }
.vocab-page .result-grid small { color: var(--vocab-muted); }
.vocab-page .result-grid strong { font-size: 23px; }
.vocab-page .error { padding: 12px; border-radius: 10px; background: #fbefed; color: #b65e55; }
.vocab-page .notice { padding: 10px 13px; border-radius: 10px; background: #eef4ee; color: var(--vocab-main); }
.vocab-page .field-label { display: block; margin-bottom: 6px; font-weight: 650; }
@media (max-width: 600px) {
  .vocab-page { padding: 20px 14px 48px; }
  .vocab-page h1 { font-size: 23px; }
  .vocab-page .mode-grid { grid-template-columns: repeat(2, 1fr); }
  .vocab-page .deck-card-main { padding: 13px; }
  .vocab-page .deck-stats,
  .vocab-page .deck-eta { line-height: 1.7; }
  .vocab-page .study-card { min-height: 230px; }
  .vocab-page .choice-grid { grid-template-columns: 1fr; }
  .vocab-page .lang-tab { padding: 9px 11px; }
}
`;
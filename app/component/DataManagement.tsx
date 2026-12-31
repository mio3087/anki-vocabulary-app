"use client";

// データ管理（バックアップ／復元／JSON・CSVインポート／エクスポート）

import {
  useEffect,
  useState,
  type ChangeEvent,
  type Dispatch,
  type SetStateAction,
} from "react";
import { deleteDoc, doc, writeBatch } from "firebase/firestore";
import { db } from "@/lib/firebase";
import {
  createId,
  downloadAllDecksJson,
  downloadDeckCsv,
  downloadDeckJson,
  languageLabelJa,
  languageOptions,
  parseCsv,
  saveFullBackup,
  stripUndefined,
  type Card,
  type Deck,
  type Folder,
  type Labels,
  type LearningStatus,
  type StudyRecord,
} from "@/app/component/vocabShared";

/* -----------------------------------------
   このファイルで使用する型
----------------------------------------- */

type ImportWord = {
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

type ImportDeck = {
  name: string;
  language?: string;
  languageCode?: string;
  folderId?: string | null;
  coverImageUrl?: string;
  words: ImportWord[];
};

type ReplacePlan = {
  decks: Deck[];
  sourceDecks: number;
  sourceWords: number;
  renamed: string[];
  split: string[];
  skipped: string[];
  emptySkipped: number;
};

type BackupData = {
  decks: Deck[];
  folders: Folder[];
  studyRecords: StudyRecord[];
  settings: Record<string, string>;
  version: number;
};

/* -----------------------------------------
   Props
----------------------------------------- */

type Props = {
  decks: Deck[];
  folders: Folder[];
  records: StudyRecord[];
  setDecks: Dispatch<SetStateAction<Deck[]>>;
  setFolders: Dispatch<SetStateAction<Folder[]>>;
  setRecords: Dispatch<SetStateAction<StudyRecord[]>>;
  t: Labels;
  language: string;
  langName: (code: string) => string;
  persistDeck: (deck: Deck) => Promise<void>;
  uid: string;
  setMessage: (message: string) => void;
};

export default function DataManagement({
  decks,
  folders,
  records,
  setDecks,
  setFolders,
  setRecords,
  t,
  language,
  langName,
  persistDeck,
  uid,
  setMessage,
}: Props) {
  const totalWords = decks.reduce((n, d) => n + d.cards.length, 0);

  const downloadAllJson = () => downloadAllDecksJson(decks);

  /* -----------------------------------------
     CSVインポート
  ----------------------------------------- */

  const [csvDest, setCsvDest] = useState("__new__");
  const [csvLang, setCsvLang] = useState("en-US");
  const [csvFiles, setCsvFiles] = useState<File[]>([]);
  const [csvBusy, setCsvBusy] = useState(false);

  /* -----------------------------------------
     JSON・バックアップ関連の状態
  ----------------------------------------- */

  const [replacePreview, setReplacePreview] =
    useState<ReplacePlan | null>(null);
  const [replaceBackupDone, setReplaceBackupDone] = useState(false);
  const [replaceConfirmed, setReplaceConfirmed] = useState(false);
  const [replaceBusy, setReplaceBusy] = useState(false);

  const [dupMode, setDupMode] = useState<"rename" | "skip">("rename");

  const [addPreview, setAddPreview] = useState<ReplacePlan | null>(null);
  const [addConfirmed, setAddConfirmed] = useState(false);
  const [addBusy, setAddBusy] = useState(false);

  const [restorePreview, setRestorePreview] =
    useState<BackupData | null>(null);
  const [restoreBackupDone, setRestoreBackupDone] = useState(false);
  const [restoreConfirmed, setRestoreConfirmed] = useState(false);
  const [restoreBusy, setRestoreBusy] = useState(false);
  const [restoreError, setRestoreError] = useState("");

  const [lastBackupAt, setLastBackupAt] = useState<string | null>(null);

  /* -----------------------------------------
     デッキ交換
  ----------------------------------------- */

  const [exportDeckName, setExportDeckName] = useState("");
  const [sharePreview, setSharePreview] = useState<ReplacePlan | null>(null);
  const [shareConfirmed, setShareConfirmed] = useState(false);
  const [shareBusy, setShareBusy] = useState(false);

  /* -----------------------------------------
     最終バックアップ日時の読み込み
  ----------------------------------------- */

  useEffect(() => {
    try {
      const saved =
        localStorage.getItem("kotoba-last-backup-at") ||
        localStorage.getItem("anki-last-backup-at");

      setLastBackupAt(saved);
    } catch {
      // localStorageが使えない場合は何もしない
    }
  }, []);

  /* -----------------------------------------
     CSVインポート実行
  ----------------------------------------- */

  const runCsvImport = async () => {
    if (csvFiles.length === 0 || csvBusy) return;

    setCsvBusy(true);

    try {
      let nextDecks = [...decks];
      let imported = 0;

      for (const file of csvFiles) {
        const rows = parseCsv(await file.text());

        const cards: Card[] = rows
          .filter(
            (r) =>
              r[0]?.trim() &&
              !/^(単語|word|front)$/i.test(r[0].trim())
          )
          .map((r) => ({
            id: createId(),
            front: (r[0] || "").trim(),
            pinyin: (r[1] || "").trim(),
            japanese: (r[2] || "").trim(),
            example: (r[3] || "").trim(),
            exampleJapanese: (r[4] || "").trim(),
            reviewCount: 0,
            correctCount: 0,
            incorrectCount: 0,
            correctStreak: 0,
            lastReviewedAt: 0,
            learningStatus: "unlearned" as LearningStatus,
            nextReviewAt: null,
          }));

        if (cards.length === 0) continue;

        if (csvDest === "__new__") {
          let name =
            file.name
              .replace(/\.csv$/i, "")
              .replace(/\//g, "／")
              .trim() || "CSV";

          let suffix = 2;
          const base = name;

          while (nextDecks.some((d) => d.name === name)) {
            name = `${base}（${suffix++}）`;
          }

          const deck: Deck = {
            name,
            language: csvLang,
            cards,
            folderId: null,
            coverImageUrl: "",
            order: nextDecks.length,
          };

          await persistDeck(deck);
          nextDecks = [...nextDecks, deck];
        } else {
          const target = nextDecks.find((d) => d.name === csvDest);
          if (!target) continue;

          const merged: Deck = {
            ...target,
            cards: [...target.cards, ...cards],
          };

          await persistDeck(merged);

          nextDecks = nextDecks.map((d) =>
            d.name === merged.name ? merged : d
          );
        }

        imported += cards.length;
      }

      setDecks(nextDecks);
      setCsvFiles([]);

      setMessage(
        imported > 0
          ? `${imported.toLocaleString()}${t.wordsUnit} ✓`
          : `CSV ✕ ${t.errBadFormat}`
      );
    } catch (e) {
      setMessage(e instanceof Error ? e.message : String(e));
    } finally {
      setCsvBusy(false);
    }
  };

  /* -----------------------------------------
     インポート言語コードの判定
  ----------------------------------------- */

  const importLanguageCode = (deck: ImportDeck): string => {
    if (
      deck.languageCode &&
      languageOptions.some(([code]) => code === deck.languageCode)
    ) {
      return deck.languageCode;
    }

    const byLabel: Record<string, string> = {
      英語: "en-US",
      "中国語（簡体字）": "zh-CN",
      "中国語（繁体字）": "zh-TW",
      中国語: "zh-CN",
      ドイツ語: "de-DE",
      スペイン語: "es-ES",
      イタリア語: "it-IT",
      フランス語: "fr-FR",
      韓国語: "ko-KR",
      オランダ語: "nl-NL",
      スウェーデン語: "sv-SE",
      ノルウェー語: "nb-NO",
      デンマーク語: "da-DK",
      アイスランド語: "is-IS",
      ポルトガル語: "pt-PT",
      ルーマニア語: "ro-RO",
      カタルーニャ語: "ca-ES",
      ラテン語: "la",
      日本語: "ja-JP",
      ロシア語: "ru-RU",
      インドネシア語: "id-ID",
      トルコ語: "tr-TR",
      ベトナム語: "vi-VN",
    };

    return byLabel[(deck.language || "").trim()] || "en-US";
  };

  /* -----------------------------------------
     インポート単語をCardに変換
  ----------------------------------------- */

  const importWordToCard = (word: ImportWord): Card => {
    const reviews = Number(word.reviews ?? word.reviewCount ?? 0) || 0;
    const correct = Number(word.correctCount ?? 0) || 0;
    const incorrect =
      Number(word.wrongCount ?? word.incorrectCount ?? 0) || 0;

    const rating = String(
      word.lastRating ?? word.learningStatus ?? ""
    ).toLowerCase();

    let learningStatus: LearningStatus = "unlearned";

    if (reviews > 0 || rating) {
      if (/perfect|easy|完璧/.test(rating)) {
        learningStatus = "perfect";
      } else if (/learned|good|known|覚えた/.test(rating)) {
        learningStatus = "learned";
      } else if (/vague|hard|うろ|weak|again|wrong|incorrect|苦手/.test(rating)) {
        learningStatus = "weak";
      } else if (correct > 0 && incorrect === 0) {
        learningStatus = "learned";
      } else if (incorrect > correct) {
        learningStatus = "weak";
      } else {
        learningStatus = "weak";
      }
    }

    const dueRaw = word.dueAt ?? word.nextReviewAt ?? null;

    const nextReviewAt =
      typeof dueRaw === "number"
        ? dueRaw
        : typeof dueRaw === "string" && dueRaw
          ? Date.parse(dueRaw) || null
          : null;

    const pinyinParts = [
      String(word.pronunciation ?? word.pinyin ?? "").trim(),
    ];

    if (word.americanSpelling?.trim()) {
      pinyinParts.push(`（米 ${word.americanSpelling.trim()}）`);
    }

    const japaneseParts = [
      String(word.meaning ?? word.japanese ?? "").trim(),
    ];

    if (word.register?.trim()) {
      japaneseParts.push(`［${word.register.trim()}］`);
    }

    if (word.collocation?.trim()) {
      japaneseParts.push(`コロケーション: ${word.collocation.trim()}`);
    }

    return {
      id: createId(),
      front: String(word.word ?? word.front ?? "").trim(),
      pinyin: pinyinParts.filter(Boolean).join(" "),
      japanese: japaneseParts.filter(Boolean).join(" ／ "),
      example: String(word.example ?? ""),
      exampleJapanese: String(
        word.exampleMeaning ?? word.exampleJapanese ?? ""
      ),
      reviewCount: reviews,
      correctCount: correct,
      incorrectCount: incorrect,
      correctStreak:
        learningStatus === "perfect"
          ? 3
          : learningStatus === "learned"
            ? 1
            : 0,
      lastReviewedAt: Number(word.lastReviewedAt ?? 0) || 0,
      ...(learningStatus === "weak"
        ? { lastResult: "incorrect" as const }
        : learningStatus === "learned" || learningStatus === "perfect"
          ? { lastResult: "correct" as const }
          : {}),
      learningStatus,
      nextReviewAt,
    };
  };

  /* -----------------------------------------
     インポート計画の作成
  ----------------------------------------- */

  const buildImportPlan = (
    importDecks: ImportDeck[],
    mode: "replace" | "rename" | "skip",
    emptySkipped = 0,
    folderPool: Folder[] = folders
  ): ReplacePlan => {
    const nameCounts = new Map<string, number>();

    for (const deck of importDecks) {
      nameCounts.set(
        deck.name,
        (nameCounts.get(deck.name) || 0) + 1
      );
    }

    const existingNames = new Set(
      mode === "replace" ? [] : decks.map((d) => d.name)
    );

    const usedNames = new Set<string>(existingNames);

    const renamed: string[] = [];
    const split: string[] = [];
    const skipped: string[] = [];
    const planned: Deck[] = [];

    const encoder = new TextEncoder();

    const maxDocBytes = 850000;
    const maxCardsPerDeck = 1000;
    const orderBase = mode === "replace" ? 0 : decks.length;

    for (const importDeck of importDecks) {
      const lang = importLanguageCode(importDeck);
      const label = languageLabelJa(lang);

      let baseName =
        importDeck.name.replace(/\//g, "／").trim() || "無題デッキ";

      const dupInFile = (nameCounts.get(importDeck.name) || 0) > 1;
      const dupExisting = existingNames.has(baseName);

      if (
        mode === "skip" &&
        (dupExisting || planned.some((d) => d.name === baseName))
      ) {
        skipped.push(importDeck.name);
        continue;
      }

      if (dupInFile || (mode === "rename" && dupExisting)) {
        const renamedName = `${baseName}（${label}）`;
        renamed.push(`${importDeck.name} → ${renamedName}`);
        baseName = renamedName;
      }

      const labelBase = label.replace(/（.*）$/, "");

      const folderId =
        importDeck.folderId &&
        folderPool.some((f) => f.id === importDeck.folderId)
          ? importDeck.folderId
          : folderPool.find((f) => f.name.includes(labelBase))?.id ?? null;

      const cards = (importDeck.words || [])
        .map(importWordToCard)
        .filter((card) => card.front);

      const chunks: Card[][] = [];
      let chunk: Card[] = [];

      let chunkBytes =
        1000 + encoder.encode(importDeck.coverImageUrl || "").length;

      for (const card of cards) {
        const cardBytes = encoder.encode(JSON.stringify(card)).length + 1;

        if (
          chunk.length > 0 &&
          (chunk.length >= maxCardsPerDeck ||
            chunkBytes + cardBytes > maxDocBytes)
        ) {
          chunks.push(chunk);
          chunk = [];
          chunkBytes = 1000;
        }

        chunk.push(card);
        chunkBytes += cardBytes;
      }

      if (chunk.length > 0 || chunks.length === 0) {
        chunks.push(chunk);
      }

      if (chunks.length > 1) {
        split.push(
          `${baseName} → ${chunks.length} (${chunks
            .map((c) => c.length.toLocaleString())
            .join("＋")})`
        );
      }

      chunks.forEach((chunkCards, i) => {
        let name =
          chunks.length > 1
            ? `${baseName} (${i + 1}/${chunks.length})`
            : baseName;

        let suffix = 2;

        while (usedNames.has(name)) {
          name = `${baseName}（${suffix++}）`;
        }

        usedNames.add(name);

        planned.push({
          name,
          language: lang,
          cards: chunkCards,
          folderId,
          coverImageUrl: importDeck.coverImageUrl || "",
          order: orderBase + planned.length,
        });
      });
    }

    return {
      decks: planned,
      sourceDecks: importDecks.length,
      sourceWords: planned.reduce((n, d) => n + d.cards.length, 0),
      renamed,
      split,
      skipped,
      emptySkipped,
    };
  };

  /* -----------------------------------------
     バックアップ保存
  ----------------------------------------- */

  const downloadFullBackup = () => {
    const timestamp = saveFullBackup(decks, folders, records);
    setLastBackupAt(timestamp);
  };

  const downloadCurrentBackup = () => {
    downloadFullBackup();
    setReplaceBackupDone(true);
  };

  /* -----------------------------------------
     CSV一括エクスポート
  ----------------------------------------- */

  const downloadAllCsv = async () => {
    for (const deck of decks) {
      downloadDeckCsv(deck);
      await new Promise((resolve) => window.setTimeout(resolve, 350));
    }

    setMessage(`${decks.length}${t.decksUnit} CSV ✓`);
  };

  /* -----------------------------------------
     JSONファイルの読み込みと検証
  ----------------------------------------- */

  const parseImportDecks = (
    parsed: unknown
  ): { importDecks: ImportDeck[]; emptySkipped: number } => {
    if (!parsed || typeof parsed !== "object") {
      throw new Error(t.errBadFormat);
    }

    const single = (parsed as { deck?: unknown }).deck;

    const rawDecks = Array.isArray(
      (parsed as { decks?: unknown }).decks
    )
      ? (parsed as { decks: unknown[] }).decks
      : single && typeof single === "object"
        ? [single]
        : null;

    if (!rawDecks) {
      throw new Error(t.errBadFormat);
    }

    const importDecks: ImportDeck[] = [];
    let emptySkipped = 0;

    for (const raw of rawDecks) {
      if (!raw || typeof raw !== "object") continue;

      const deck = raw as Record<string, unknown>;

      const name =
        typeof deck.name === "string" ? deck.name.trim() : "";

      const rawWords = Array.isArray(deck.words)
        ? deck.words
        : Array.isArray(deck.cards)
          ? deck.cards
          : null;

      if (!name || rawWords === null) continue;

      const words = (rawWords as ImportWord[]).filter(
        (w) =>
          w &&
          typeof w === "object" &&
          String(w.word ?? w.front ?? "").trim()
      );

      if (words.length === 0) {
        emptySkipped++;
        continue;
      }

      importDecks.push({
        name,
        language:
          typeof deck.language === "string"
            ? deck.language
            : undefined,
        languageCode:
          typeof deck.languageCode === "string"
            ? deck.languageCode
            : typeof deck.language === "string" &&
                /^[a-z]{2}(-[A-Z]{2})?$/.test(deck.language)
              ? deck.language
              : undefined,
        folderId:
          typeof deck.folderId === "string" ? deck.folderId : null,
        coverImageUrl:
          typeof deck.coverImageUrl === "string"
            ? deck.coverImageUrl
            : "",
        words,
      });
    }

    if (importDecks.length === 0) {
      throw new Error(t.errNoValidDecks);
    }

    return { importDecks, emptySkipped };
  };

  const readJsonFile = async (file: File): Promise<unknown> => {
    try {
      return JSON.parse(await file.text());
    } catch {
      throw new Error(t.errInvalidJson);
    }
  };

  /* -----------------------------------------
     JSON全置き換え
  ----------------------------------------- */

  const handleReplaceFile = async (
    event: ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";

    if (!file) return;

    try {
      const { importDecks, emptySkipped } = parseImportDecks(
        await readJsonFile(file)
      );

      setReplacePreview(
        buildImportPlan(importDecks, "replace", emptySkipped)
      );

      setReplaceConfirmed(false);
      setMessage("");
    } catch (error) {
      setReplacePreview(null);

      setMessage(
        `JSON ✕ ${
          error instanceof Error ? error.message : String(error)
        }`
      );
    }
  };

  const executeReplace = async () => {
    if (
      !uid ||
      !replacePreview ||
      !replaceBackupDone ||
      !replaceConfirmed ||
      replaceBusy
    ) {
      return;
    }

    if (
      !confirm(
        `${decks.length} → ${replacePreview.decks.length} ${t.decksUnit} / ${replacePreview.sourceWords.toLocaleString()}${t.wordsUnit}. OK?`
      )
    ) {
      return;
    }

    setReplaceBusy(true);

    try {
      const newNames = new Set(
        replacePreview.decks.map((d) => d.name)
      );

      for (let i = 0; i < replacePreview.decks.length; i++) {
        setMessage(
          `${i + 1}/${replacePreview.decks.length}: ${replacePreview.decks[i].name}`
        );

        await persistDeck(replacePreview.decks[i]);
      }

      const oldDecks = decks.filter((d) => !newNames.has(d.name));

      for (let i = 0; i < oldDecks.length; i++) {
        setMessage(`${i + 1}/${oldDecks.length}: ${oldDecks[i].name}`);

        await deleteDoc(
          doc(db, "users", uid, "decks", oldDecks[i].name)
        );
      }

      setDecks(replacePreview.decks);
      setReplacePreview(null);
      setReplaceConfirmed(false);
      setReplaceBackupDone(false);
      setMessage("✓");
    } catch (error) {
      setMessage(
        `✕ ${t.partialError} (${
          error instanceof Error ? error.message : String(error)
        })`
      );
    } finally {
      setReplaceBusy(false);
    }
  };

  /* -----------------------------------------
     JSON追加取り込み
  ----------------------------------------- */

  const handleAddFile = async (
    event: ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";

    if (!file) return;

    try {
      const { importDecks, emptySkipped } = parseImportDecks(
        await readJsonFile(file)
      );

      setAddPreview(
        buildImportPlan(importDecks, dupMode, emptySkipped)
      );

      setAddConfirmed(false);
      setMessage("");
    } catch (error) {
      setAddPreview(null);

      setMessage(
        `JSON ✕ ${
          error instanceof Error ? error.message : String(error)
        }`
      );
    }
  };

  const executeAdd = async () => {
    if (!addPreview || !addConfirmed || addBusy) return;

    setAddBusy(true);

    try {
      for (let i = 0; i < addPreview.decks.length; i++) {
        setMessage(
          `${i + 1}/${addPreview.decks.length}: ${addPreview.decks[i].name}`
        );

        await persistDeck(addPreview.decks[i]);
      }

      setDecks((prev) => [...prev, ...addPreview.decks]);
      setAddPreview(null);
      setAddConfirmed(false);

      setMessage(
        `✓ +${addPreview.decks.length}${t.decksUnit}・${addPreview.sourceWords.toLocaleString()}${t.wordsUnit}`
      );
    } catch (error) {
      setMessage(
        `✕ ${t.partialError} (${
          error instanceof Error ? error.message : String(error)
        })`
      );
    } finally {
      setAddBusy(false);
    }
  };

  /* -----------------------------------------
     デッキ交換
  ----------------------------------------- */

  const handleShareFile = async (
    event: ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";

    if (!file) return;

    try {
      const { importDecks, emptySkipped } = parseImportDecks(
        await readJsonFile(file)
      );

      // 交換用デッキには学習記録を持ち込まない
      const clean = importDecks.map((d) => ({
        ...d,
        folderId: null,
        words: d.words.map((w) => ({
          word: w.word ?? w.front,
          pronunciation: w.pronunciation ?? w.pinyin,
          meaning: w.meaning ?? w.japanese,
          example: w.example,
          exampleMeaning: w.exampleMeaning ?? w.exampleJapanese,
        })),
      }));

      setSharePreview(
        buildImportPlan(clean, "rename", emptySkipped)
      );

      setShareConfirmed(false);
      setMessage("");
    } catch (error) {
      setSharePreview(null);

      setMessage(
        `JSON ✕ ${
          error instanceof Error ? error.message : String(error)
        }`
      );
    }
  };

  const executeShareImport = async () => {
    if (!sharePreview || !shareConfirmed || shareBusy) return;

    setShareBusy(true);

    try {
      for (let i = 0; i < sharePreview.decks.length; i++) {
        setMessage(
          `${i + 1}/${sharePreview.decks.length}: ${sharePreview.decks[i].name}`
        );

        await persistDeck(sharePreview.decks[i]);
      }

      setDecks((prev) => [...prev, ...sharePreview.decks]);
      setSharePreview(null);
      setShareConfirmed(false);

      setMessage(
        `✓ +${sharePreview.decks.length}${t.decksUnit}・${sharePreview.sourceWords.toLocaleString()}${t.wordsUnit}`
      );
    } catch (error) {
      setMessage(
        `✕ ${t.partialError} (${
          error instanceof Error ? error.message : String(error)
        })`
      );
    } finally {
      setShareBusy(false);
    }
  };

  /* -----------------------------------------
     バックアップから復元
  ----------------------------------------- */

  const parseBackup = (parsed: unknown): BackupData => {
    if (!parsed || typeof parsed !== "object") {
      throw new Error(t.errBadFormat);
    }

    const data = parsed as Record<string, unknown>;

    // 旧Anki形式と新Kotoba Poket形式の両方を受け入れる
    if (
      data.format !== "anki-vocab-backup" &&
      data.format !== "kotoba-poket-vocab-backup"
    ) {
      throw new Error(t.errBadFormat);
    }

    const version = Number(data.version ?? 1);

    if (version !== 1 && version !== 2) {
      throw new Error(t.errBadVersion);
    }

    const { importDecks } = parseImportDecks(parsed);

    const rawFolders = Array.isArray(data.folders)
      ? data.folders
      : [];

    const parsedFolders: Folder[] = rawFolders
      .filter(
        (f): f is Record<string, unknown> =>
          !!f && typeof f === "object"
      )
      .map((f, i) => ({
        id: String(f.id ?? ""),
        name: String(f.name ?? f.id ?? ""),
        order: typeof f.order === "number" ? f.order : i,
      }))
      .filter((f) => f.id && f.name);

    const plan = buildImportPlan(
      importDecks,
      "replace",
      0,
      parsedFolders
    );

    const rawRecords = Array.isArray(data.studyRecords)
      ? data.studyRecords
      : [];

    const parsedRecords: StudyRecord[] = rawRecords
      .filter(
        (r): r is Record<string, unknown> =>
          !!r && typeof r === "object"
      )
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
        ...(r.analyticsMode === "normal" ||
        r.analyticsMode === "quick"
          ? {
              analyticsMode: r.analyticsMode as "normal" | "quick",
            }
          : {}),
        ...(r.analyticsScope === "all" ||
        r.analyticsScope === "mistakes" ||
        r.analyticsScope === "other"
          ? {
              analyticsScope: r.analyticsScope as
                | "all"
                | "mistakes"
                | "other",
            }
          : {}),
        ...(typeof r.activeAnswerSeconds === "number"
          ? { activeAnswerSeconds: r.activeAnswerSeconds }
          : {}),
      }))
      .filter((r) => r.id && r.date);

    const rawSettings =
      data.settings && typeof data.settings === "object"
        ? (data.settings as Record<string, unknown>)
        : {};

    const settings: Record<string, string> = {};

    for (const [key, value] of Object.entries(rawSettings)) {
      // 旧キーと新キーの両方を復元対象にする
      if (
        (key.startsWith("anki-") || key.startsWith("kotoba-")) &&
        typeof value === "string"
      ) {
        settings[key] = value;
      }
    }

    return {
      decks: plan.decks,
      folders: parsedFolders,
      studyRecords: parsedRecords,
      settings,
      version,
    };
  };

  const handleRestoreFile = async (
    event: ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";

    if (!file) return;

    try {
      setRestorePreview(
        parseBackup(await readJsonFile(file))
      );

      setRestoreBackupDone(false);
      setRestoreConfirmed(false);
      setRestoreError("");
      setMessage("");
    } catch (error) {
      setRestorePreview(null);

      setMessage(
        `✕ ${
          error instanceof Error ? error.message : String(error)
        }`
      );
    }
  };

  const executeRestore = async () => {
    if (
      !uid ||
      !restorePreview ||
      !restoreBackupDone ||
      !restoreConfirmed ||
      restoreBusy
    ) {
      return;
    }

    setRestoreBusy(true);
    setRestoreError("");

    try {
      type Op = (batch: ReturnType<typeof writeBatch>) => void;

      const ops: Op[] = [];

      for (const deck of restorePreview.decks) {
        ops.push((batch) =>
          batch.set(
            doc(db, "users", uid, "decks", deck.name),
            stripUndefined(deck) as Deck
          )
        );
      }

      for (const folder of restorePreview.folders) {
        ops.push((batch) =>
          batch.set(
            doc(db, "users", uid, "folders", folder.id),
            stripUndefined(folder) as Folder
          )
        );
      }

      for (const record of restorePreview.studyRecords) {
        ops.push((batch) =>
          batch.set(
            doc(db, "users", uid, "studyRecords", record.id),
            stripUndefined(record) as StudyRecord
          )
        );
      }

      const newDeckNames = new Set(
        restorePreview.decks.map((d) => d.name)
      );

      for (const deck of decks.filter(
        (d) => !newDeckNames.has(d.name)
      )) {
        ops.push((batch) =>
          batch.delete(
            doc(db, "users", uid, "decks", deck.name)
          )
        );
      }

      const newFolderIds = new Set(
        restorePreview.folders.map((f) => f.id)
      );

      for (const folder of folders.filter(
        (f) => !newFolderIds.has(f.id)
      )) {
        ops.push((batch) =>
          batch.delete(
            doc(db, "users", uid, "folders", folder.id)
          )
        );
      }

      const newRecordIds = new Set(
        restorePreview.studyRecords.map((r) => r.id)
      );

      for (const record of records.filter(
        (r) => !newRecordIds.has(r.id)
      )) {
        ops.push((batch) =>
          batch.delete(
            doc(db, "users", uid, "studyRecords", record.id)
          )
        );
      }

      const chunkSize = 400;

      for (let i = 0; i < ops.length; i += chunkSize) {
        setMessage(
          `${Math.min(i + chunkSize, ops.length)}/${ops.length}…`
        );

        const batch = writeBatch(db);

        for (const op of ops.slice(i, i + chunkSize)) {
          op(batch);
        }

        await batch.commit();
      }

      try {
        for (const [key, value] of Object.entries(
          restorePreview.settings
        )) {
          if (
            key !== "anki-last-backup-at" &&
            key !== "kotoba-last-backup-at"
          ) {
            localStorage.setItem(key, value);
          }
        }

        window.dispatchEvent(new Event("anki-language-change"));
        window.dispatchEvent(new Event("kotoba-language-change"));
      } catch {
        // localStorageが使えない場合はスキップ
      }

      setDecks(restorePreview.decks);
      setFolders(restorePreview.folders);
      setRecords(restorePreview.studyRecords);

      setRestorePreview(null);
      setRestoreBackupDone(false);
      setRestoreConfirmed(false);
      setMessage("✓");
    } catch (error) {
      setRestoreError(
        `${t.partialError} (${
          error instanceof Error ? error.message : String(error)
        })`
      );
    } finally {
      setRestoreBusy(false);
    }
  };

  /* -----------------------------------------
     表示
  ----------------------------------------- */

  const [openSection, setOpenSection] = useState<
    "save" | "import" | "exchange" | null
  >(null);

  const stripNum = (s: string) =>
    s.replace(/^[①②③1-3][.、．\s]*/, "");

  const entryBtn = (
    key: "save" | "import" | "exchange",
    icon: string,
    label: string
  ) => (
    <button
      type="button"
      className={`dm-entry${openSection === key ? " active" : ""}`}
      aria-expanded={openSection === key}
      onClick={() =>
        setOpenSection(openSection === key ? null : key)
      }
    >
      <span className="dm-icon">{icon}</span>
      {label}
      <span className="dm-chev">
        {openSection === key ? "▾" : "▸"}
      </span>
    </button>
  );

  return (
    <div>
      {entryBtn("save", "⤓", t.saveData)}

      {openSection === "save" && (
        <section className="dm-section">
          <p className="muted small">
            {lastBackupAt
              ? `${t.lastBackup}: ${new Date(
                  lastBackupAt
                ).toLocaleDateString()} ${new Date(
                  lastBackupAt
                ).toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                })}`
              : t.noBackupYet}
          </p>

          <button
            type="button"
            className="primary-btn wide big"
            onClick={downloadFullBackup}
          >
            ⤓ {t.fullBackupBtn}
            <small>
              {" "}
              {decks.length}
              {t.decksUnit}・{totalWords.toLocaleString()}
              {t.wordsUnit}・{records.length}
              {t.recordsUnit}
            </small>
          </button>

          <div className="row" style={{ marginTop: 12 }}>
            <button
              type="button"
              className="ghost-btn"
              style={{ flex: 1, padding: 16 }}
              onClick={downloadAllJson}
            >
              ⤓ JSON
            </button>

            <button
              type="button"
              className="ghost-btn"
              style={{ flex: 1, padding: 16 }}
              disabled={decks.length === 0}
              onClick={() => void downloadAllCsv()}
            >
              ⤓ {t.csvExportAll}
            </button>
          </div>
        </section>
      )}

      {entryBtn("import", "⤒", t.importData)}

      {openSection === "import" && (
        <section className="dm-section">
          <h3 className="sub-heading">⤒ {t.csvImport}</h3>

          <p
            className="muted small"
            style={{
              fontFamily:
                "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
              fontSize: 12,
              userSelect: "all",
              overflowX: "auto",
              whiteSpace: "nowrap",
              paddingBottom: 2,
            }}
          >
            単語, 発音記号・拼音・ハングル発音, 母国語, 例文,
            例文の母国語訳
          </p>

          <label className="field-label">{t.destination}</label>

          <select
            className="input"
            value={csvDest}
            onChange={(e) => setCsvDest(e.target.value)}
          >
            <option value="__new__">{t.newDeckPerFile}</option>
            {decks.map((d) => (
              <option key={d.name} value={d.name}>
                {d.name}
              </option>
            ))}
          </select>

          <label className="field-label">{t.deckLanguage}</label>

          <select
            className="input"
            value={csvLang}
            onChange={(e) => setCsvLang(e.target.value)}
          >
            {languageOptions.map(([code, label]) => (
              <option key={code} value={code}>
                {language === "ja" ? label : langName(code)}
              </option>
            ))}
          </select>

          <label className="file-btn">
            ① {stripNum(t.chooseCsv)}
            {csvFiles.length > 0 ? ` (${csvFiles.length})` : ""}
            <input
              type="file"
              accept=".csv,text/csv"
              multiple
              hidden
              onChange={(e) =>
                setCsvFiles(
                  e.target.files ? [...e.target.files] : []
                )
              }
            />
          </label>

          <button
            type="button"
            className="primary-btn wide big"
            disabled={csvFiles.length === 0 || csvBusy}
            onClick={() => void runCsvImport()}
          >
            {csvBusy ? "…" : `② ${stripNum(t.doImport)}`}
          </button>

          <h3 className="sub-heading">{t.jsonAddTitle}</h3>

          <label className="field-label">{t.dupPolicy}</label>

          <select
            className="input"
            value={dupMode}
            onChange={(e) => {
              setDupMode(e.target.value as "rename" | "skip");
              setAddPreview(null);
            }}
          >
            <option value="rename">{t.dupRename}</option>
            <option value="skip">{t.dupSkip}</option>
          </select>

          <label className="file-btn">
            ① {stripNum(t.chooseJson)}
            <input
              type="file"
              accept=".json,application/json"
              hidden
              onChange={(e) => void handleAddFile(e)}
            />
          </label>

          {addPreview && (
            <div className="preview">
              <p>
                +{addPreview.decks.length}
                {t.decksUnit}・+
                {addPreview.sourceWords.toLocaleString()}
                {t.wordsUnit}
              </p>

              {addPreview.renamed.map((r) => (
                <p key={r} className="muted small">
                  {r}
                </p>
              ))}

              {addPreview.split.map((r) => (
                <p key={r} className="muted small">
                  {r}
                </p>
              ))}

              {addPreview.skipped.map((r) => (
                <p key={r} className="muted small">
                  {t.skipped}: {r}
                </p>
              ))}

              {addPreview.emptySkipped > 0 && (
                <p className="muted small">
                  {t.emptySkipped}: {addPreview.emptySkipped}
                </p>
              )}

              <label className="check">
                <input
                  type="checkbox"
                  checked={addConfirmed}
                  onChange={(e) =>
                    setAddConfirmed(e.target.checked)
                  }
                />
                {t.confirmCheck}
              </label>

              <button
                type="button"
                className="primary-btn wide big"
                disabled={
                  !addConfirmed ||
                  addBusy ||
                  addPreview.decks.length === 0
                }
                onClick={() => void executeAdd()}
              >
                {addBusy ? "…" : `② ${t.executeAdd}`}
              </button>
            </div>
          )}

          <div className="dm-danger">
            <h3 className="sub-heading">{t.restoreTitle}</h3>

            <label className="file-btn">
              ① {stripNum(t.chooseBackupFile)}
              <input
                type="file"
                accept=".json,application/json"
                hidden
                onChange={(e) => void handleRestoreFile(e)}
              />
            </label>

            {restorePreview && (
              <div className="preview">
                <p>
                  {decks.length} → {restorePreview.decks.length}
                  {t.decksUnit}・
                  {totalWords.toLocaleString()} →{" "}
                  {restorePreview.decks
                    .reduce((n, d) => n + d.cards.length, 0)
                    .toLocaleString()}
                  {t.wordsUnit}・{records.length} →{" "}
                  {restorePreview.studyRecords.length}
                  {t.recordsUnit}
                </p>

                <button
                  type="button"
                  className="ghost-btn wide"
                  onClick={() => {
                    downloadFullBackup();
                    setRestoreBackupDone(true);
                  }}
                >
                  ② {stripNum(t.autoBackupStep)}
                  {restoreBackupDone ? " ✓" : ""}
                </button>

                <label className="check">
                  <input
                    type="checkbox"
                    checked={restoreConfirmed}
                    onChange={(e) =>
                      setRestoreConfirmed(e.target.checked)
                    }
                  />
                  {t.confirmCheck}
                </label>

                {restoreError && (
                  <p className="error">{restoreError}</p>
                )}

                <button
                  type="button"
                  className="dm-danger-btn wide"
                  disabled={
                    !restoreBackupDone ||
                    !restoreConfirmed ||
                    restoreBusy
                  }
                  onClick={() => void executeRestore()}
                >
                  {restoreBusy
                    ? "…"
                    : restoreError
                      ? t.retryBtn
                      : `③ ${t.executeRestore}`}
                </button>
              </div>
            )}

            <h3 className="sub-heading">{t.replaceTitle}</h3>

            <button
              type="button"
              className="ghost-btn wide"
              onClick={downloadCurrentBackup}
            >
              ① {stripNum(t.backup)}
              {replaceBackupDone ? " ✓" : ""}
            </button>

            <label className="file-btn">
              ② {stripNum(t.chooseJson)}
              <input
                type="file"
                accept=".json,application/json"
                hidden
                onChange={(e) => void handleReplaceFile(e)}
              />
            </label>

            {replacePreview && (
              <div className="preview">
                <p>
                  {decks.length} → {replacePreview.decks.length}
                  {t.decksUnit}・
                  {replacePreview.sourceWords.toLocaleString()}
                  {t.wordsUnit}
                </p>

                {replacePreview.renamed.map((r) => (
                  <p key={r} className="muted small">
                    {r}
                  </p>
                ))}

                {replacePreview.split.map((r) => (
                  <p key={r} className="muted small">
                    {r}
                  </p>
                ))}

                {replacePreview.emptySkipped > 0 && (
                  <p className="muted small">
                    {t.emptySkipped}: {replacePreview.emptySkipped}
                  </p>
                )}

                <label className="check">
                  <input
                    type="checkbox"
                    checked={replaceConfirmed}
                    onChange={(e) =>
                      setReplaceConfirmed(e.target.checked)
                    }
                  />
                  {t.confirmCheck}
                </label>

                <button
                  type="button"
                  className="dm-danger-btn wide"
                  disabled={
                    !replaceBackupDone ||
                    !replaceConfirmed ||
                    replaceBusy
                  }
                  onClick={() => void executeReplace()}
                >
                  {replaceBusy ? "…" : `③ ${t.executeReplace}`}
                </button>
              </div>
            )}
          </div>
        </section>
      )}

      {entryBtn("exchange", "⇄", t.deckExchange)}

      {openSection === "exchange" && (
        <section className="dm-section">
          <h3 className="sub-heading">
            ⤓ {t.deckExport} (JSON)
          </h3>

          <select
            className="input"
            aria-label={t.chooseDeck}
            value={exportDeckName || decks[0]?.name || ""}
            onChange={(e) => setExportDeckName(e.target.value)}
          >
            {decks.map((d) => (
              <option key={d.name} value={d.name}>
                {d.name}（{langName(d.language)}・
                {d.cards.length.toLocaleString()}
                {t.wordsUnit}）
              </option>
            ))}
          </select>

          <button
            type="button"
            className="primary-btn wide big"
            disabled={decks.length === 0}
            onClick={() => {
              const d = decks.find(
                (x) =>
                  x.name === (exportDeckName || decks[0]?.name)
              );

              if (d) downloadDeckJson(d);
            }}
          >
            ⤓ {t.deckExport}
          </button>

          <h3 className="sub-heading">
            ⤒ {t.deckImport} (JSON)
          </h3>

          <label className="file-btn">
            ① {stripNum(t.chooseJson)}
            <input
              type="file"
              accept=".json,application/json"
              hidden
              onChange={(e) => void handleShareFile(e)}
            />
          </label>

          {sharePreview && (
            <div className="preview">
              {sharePreview.decks.map((d) => (
                <p key={d.name}>
                  {d.name}（{langName(d.language)}）・
                  {d.cards.length.toLocaleString()}
                  {t.wordsUnit}
                </p>
              ))}

              {sharePreview.renamed.map((r) => (
                <p key={r} className="muted small">
                  {r}
                </p>
              ))}

              {sharePreview.split.map((r) => (
                <p key={r} className="muted small">
                  {r}
                </p>
              ))}

              <label className="check">
                <input
                  type="checkbox"
                  checked={shareConfirmed}
                  onChange={(e) =>
                    setShareConfirmed(e.target.checked)
                  }
                />
                {t.confirmCheck}
              </label>

              <button
                type="button"
                className="primary-btn wide big"
                disabled={
                  !shareConfirmed ||
                  shareBusy ||
                  sharePreview.decks.length === 0
                }
                onClick={() => void executeShareImport()}
              >
                {shareBusy ? "…" : `② ${t.deckImport}`}
              </button>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
"use client";

// Muse単語アプリ（個人用「単語暗記」）と同じ見た目・機能に書き換えた単語学習ホーム。
// Firestoreデータは users/{uid}/decks・folders・studyRecords にユーザーごとに分離する。

import { useEffect, useMemo, useRef, useState } from "react";
import { onAuthStateChanged, type User } from "firebase/auth";
import { useLanguage } from "@/app/component/AppLanguage";
import LanguagePicker from "@/app/component/LanguagePicker";
import { auth, db } from "@/lib/firebase";
import {
  L, createId, dateKey, deckStats, downloadAllDecksJson, downloadDeckCsv, downloadDeckJson,
  fmtDuration, fmtEstimate, languageLabelJa, languageOptions, levelOf, parseCsv,
  rateColor, recordTimestamp, saveFullBackup, shuffle, stripUndefined,
  vocabStyles as styles, xpOf,
  type Card, type Deck, type Folder, type Format, type Labels, type LearningStatus, type Mode,
  type StudyRecord, type View,
} from "@/app/component/vocabShared";
import { collection, deleteDoc, doc, getDocs, setDoc } from "firebase/firestore";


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
  const [showNewFolder, setShowNewFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");
  const [newDeckFolderId, setNewDeckFolderId] = useState("");
  const [showNewCard, setShowNewCard] = useState(false);
  const [cardDeckName, setCardDeckName] = useState("");
  const [cardFront, setCardFront] = useState("");
  const [cardPron, setCardPron] = useState("");
  const [cardMeaning, setCardMeaning] = useState("");
  const [cardExample, setCardExample] = useState("");
  const [cardExampleMeaning, setCardExampleMeaning] = useState("");
  const [savingCard, setSavingCard] = useState(false);
  const [deckPanel, setDeckPanel] = useState<"add" | "import" | null>(null);
  const [importPreview, setImportPreview] = useState<{ cards: Card[]; fileName: string } | null>(null);
  const [importConfirmed, setImportConfirmed] = useState(false);
  const [importBusy, setImportBusy] = useState(false);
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


  useEffect(() => onAuthStateChanged(auth, (user) => { setAuthUser(user); setAuthReady(true); }), []);
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("anki-extra-languages") || "[]") as string[];
      if (Array.isArray(saved)) setExtraLangs(saved.filter((c) => typeof c === "string"));
    } catch {}
    document.documentElement.style.setProperty("--anki-theme-color", "#718675");
  }, []);

  useEffect(() => {
    if (!authReady) return;
    if (!authUser) { setLoading(false); setDecks([]); setRecords([]); return; }
    let cancelled = false;
    (async () => {
      setLoading(true); setLoadError("");
      try {
        const folderSnap = await getDocs(collection(db, "users", authUser.uid, "folders"));
        const loadedFolders: Folder[] = folderSnap.docs.map((item, i) => ({
          id: item.id, name: item.data().name || item.id, order: item.data().order ?? i,
        }));
        const deckSnap = await getDocs(collection(db, "users", authUser.uid, "decks"));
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
        const recordSnap = await getDocs(collection(db, "users", authUser.uid, "studyRecords"));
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
        if (!cancelled) setLoadError((error as {code?:string})?.code === "permission-denied" ? t.loginNeeded : error instanceof Error ? error.message : String(error));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [authReady, authUser]);

  const persistDeck = async (deck: Deck) => {
    const uid = auth.currentUser?.uid;
    if (!uid) throw new Error(t.loginNeeded);
    await setDoc(doc(db, "users", uid, "decks", deck.name), stripUndefined(deck) as Deck);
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

  const totalXp = records.reduce((n, r) => n + xpOf(r.correct, r.incorrect), 0);

    const langName = (code: string) => {
    const namesJa: Record<string, string> = {
      "en": "英語",
      "en-US": "英語",
      "fr": "フランス語",
      "fr-FR": "フランス語",
      "it": "イタリア語",
      "it-IT": "イタリア語",
      "zh": "中国語",
      "zh-CN": "中国語（簡体字）",
      "zh-TW": "中国語（繁体字）",
      "de": "ドイツ語",
      "de-DE": "ドイツ語",
      "es": "スペイン語",
      "es-ES": "スペイン語",
      "ko": "韓国語",
      "ko-KR": "韓国語",
      "id": "インドネシア語",
      "ru": "ロシア語",
      "pt": "ポルトガル語",
      "pt-PT": "ポルトガル語",
      "vi": "ベトナム語",
      "th": "タイ語",
      "nl": "オランダ語",
      "sv": "スウェーデン語",
      "ar": "アラビア語",
      "hi": "ヒンディー語",
      "tr": "トルコ語",
      "pl": "ポーランド語",
      "el": "ギリシャ語",
      "he": "ヘブライ語",
      "uk": "ウクライナ語",
      "ms": "マレー語",
      "fil": "フィリピン語",
      "sw": "スワヒリ語",
      "yo": "ヨルバ語",
      "ig": "イボ語",
      "nb": "ノルウェー語",
      "nb-NO": "ノルウェー語",
      "da": "デンマーク語",
      "da-DK": "デンマーク語",
      "is": "アイスランド語",
      "is-IS": "アイスランド語",
      "ro": "ルーマニア語",
      "ro-RO": "ルーマニア語",
      "ca": "カタルーニャ語",
      "ca-ES": "カタルーニャ語",
      "la": "ラテン語",
    };

    const base = code.split("-")[0];
    const japaneseName =
      namesJa[code] ??
      namesJa[base] ??
      languageLabelJa(code);

    if (language === "ja") {
      return japaneseName;
    }

    try {
      return (
        new Intl.DisplayNames([language], { type: "language" }).of(base) ??
        japaneseName
      );
    } catch {
      return japaneseName;
    }
  };

  // ---- speech ----
  const speak = (text: string, langCode: string) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window) || !text) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    let rate = 0.8;
    try {
      const stored = Number(localStorage.getItem("anki-speech-rate") ?? "0.8");
      // 旧上限2.0で保存された値は新しい上限1.5に丸める
      if (Number.isFinite(stored) && stored >= 0.5) rate = Math.min(stored, 1.5);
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
      const uid = auth.currentUser?.uid;
      if (uid) {
        void setDoc(doc(db, "users", uid, "studyRecords", record.id), stripUndefined(record) as StudyRecord)
          .catch((e) => console.error("学習記録保存エラー:", e));
      }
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
    const deck: Deck = { name, language: newDeckLang, cards: [], folderId: newDeckFolderId || null, coverImageUrl: "", order: decks.length };
    try {
      await persistDeck(deck);
      setDecks((prev) => [...prev, deck]);
      setSelectedLang(newDeckLang);
      setNewDeckName("");
      setShowNewDeck(false);
      setMessage("");
    } catch (e) { setMessage(e instanceof Error ? e.message : String(e)); }
  };

  const createFolder = async () => {
    const name = newFolderName.trim().replace(/\//g, "／");
    if (!name) return;
    if (folders.some((f) => f.name === name)) { setMessage(`「${name}」`); return; }
    const folder: Folder = { id: createId(), name, order: folders.length };
    try {
      const uid = auth.currentUser?.uid;
      if (!uid) throw new Error(t.loginNeeded);
      await setDoc(doc(db, "users", uid, "folders", folder.id), stripUndefined(folder) as Folder);
      setFolders((prev) => [...prev, folder]);
      setNewFolderName("");
      setShowNewFolder(false);
      setMessage("");
    } catch (e) { setMessage(e instanceof Error ? e.message : String(e)); }
  };

  const addCard = async () => {
    const deck = decks.find((d) => d.name === cardDeckName) ?? decks[0];
    const front = cardFront.trim();
    if (!deck || !front || savingCard) return;
    const card: Card = {
      id: createId(), front, pinyin: cardPron.trim(), japanese: cardMeaning.trim(),
      example: cardExample.trim(), exampleJapanese: cardExampleMeaning.trim(),
      reviewCount: 0, correctCount: 0, incorrectCount: 0, correctStreak: 0,
      lastReviewedAt: 0, learningStatus: "unlearned", nextReviewAt: null,
    };
    const updated: Deck = { ...deck, cards: [...deck.cards, card] };
    setSavingCard(true);
    try {
      await persistDeck(updated);
      setDecks((prev) => prev.map((d) => (d.name === updated.name ? updated : d)));
      setCardFront(""); setCardPron(""); setCardMeaning("");
      setCardExample(""); setCardExampleMeaning("");
      setMessage(`✓ ${front}`);
    } catch (e) { setMessage(e instanceof Error ? e.message : String(e)); }
    finally { setSavingCard(false); }
  };


  // ---- デッキ画面: CSV / JSONインポート（このデッキへ追加） ----
  const blankCard = (front: string, pinyin: string, japanese: string, example: string, exampleJapanese: string): Card => ({
    id: createId(), front, pinyin, japanese, example, exampleJapanese,
    reviewCount: 0, correctCount: 0, incorrectCount: 0, correctStreak: 0,
    lastReviewedAt: 0, learningStatus: "unlearned" as LearningStatus, nextReviewAt: null,
  });

  const handleDeckImportFile = async (file: File) => {
    setImportPreview(null); setImportConfirmed(false);
    try {
      const text = await file.text();
      let cards: Card[] = [];
      if (/\.json$/i.test(file.name) || /^\s*[[{]/.test(text)) {
        const parsed = JSON.parse(text) as Record<string, unknown>;
        const rawDecks: Record<string, unknown>[] = Array.isArray(parsed.decks)
          ? (parsed.decks as Record<string, unknown>[])
          : [((parsed.deck as Record<string, unknown>) ?? parsed)];
        for (const d of rawDecks) {
          const words = (Array.isArray(d.words) ? d.words : Array.isArray(d.cards) ? d.cards : []) as Record<string, unknown>[];
          for (const w of words) {
            const front = String(w.front ?? w.word ?? "").trim();
            if (!front) continue;
            cards.push(blankCard(front,
              String(w.pinyin ?? w.pronunciation ?? "").trim(),
              String(w.japanese ?? w.meaning ?? "").trim(),
              String(w.example ?? "").trim(),
              String(w.exampleJapanese ?? w.exampleMeaning ?? "").trim()));
          }
        }
      } else {
        cards = parseCsv(text)
          .filter((r) => r[0]?.trim() && !/^(単語|word|front)$/i.test(r[0].trim()))
          .map((r) => blankCard((r[0] || "").trim(), (r[1] || "").trim(), (r[2] || "").trim(), (r[3] || "").trim(), (r[4] || "").trim()));
      }
      if (cards.length === 0) { setMessage(`CSV / JSON ✕ ${t.errBadFormat}`); return; }
      setMessage("");
      setImportPreview({ cards, fileName: file.name });
    } catch (e) { setMessage(e instanceof Error ? e.message : String(e)); }
  };

  const executeDeckImport = async () => {
    if (!currentDeck || !importPreview || importBusy) return;
    setImportBusy(true);
    try {
      const updated: Deck = { ...currentDeck, cards: [...currentDeck.cards, ...importPreview.cards] };
      await persistDeck(updated);
      setDecks((prev) => prev.map((d) => (d.name === updated.name ? updated : d)));
      setMessage(`${importPreview.cards.length.toLocaleString()}${t.wordsUnit} ✓`);
      setImportPreview(null); setImportConfirmed(false); setDeckPanel(null);
    } catch (e) { setMessage(e instanceof Error ? e.message : String(e)); }
    finally { setImportBusy(false); }
  };

  const renameDeck = async (deck: Deck) => {
    const name = (renameValue ?? "").trim().replace(/\//g, "／");
    if (!name || name === deck.name) { setRenameValue(null); return; }
    if (decks.some((d) => d.name === name)) { setMessage(`「${name}」`); return; }
    const renamed: Deck = { ...deck, name };
    try {
      await persistDeck(renamed);
      const uid = auth.currentUser?.uid;
      if (!uid) throw new Error(t.loginNeeded);
      await deleteDoc(doc(db, "users", uid, "decks", deck.name));
      setDecks((prev) => prev.map((d) => (d.name === deck.name ? renamed : d)));
      setCurrentDeckName(name);
      setRenameValue(null);
    } catch (e) { setMessage(e instanceof Error ? e.message : String(e)); }
  };

  const deleteDeck = async (deck: Deck) => {
    if (!confirm(`「${deck.name}」${t.deleteDeck}?`)) return;
    saveFullBackup(decks, folders, records);
    try {
      const uid = auth.currentUser?.uid;
      if (!uid) throw new Error(t.loginNeeded);
      await deleteDoc(doc(db, "users", uid, "decks", deck.name));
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
  const downloadAllJson = () => downloadAllDecksJson(decks);

  const deckCard = (deck: Deck) => {
    const st = deckStats(deck, decks, records);
    return (
      <div key={deck.name} className="deck-card">
        <button type="button" className="deck-card-main" onClick={() => { setCurrentDeckName(deck.name); setView("deck"); setMessage(""); setDeckPanel(null); setImportPreview(null); }}>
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
              {deck.folderId && folders.some((f) => f.id === deck.folderId) && (
                <span className="badge plain">📁 {folders.find((f) => f.id === deck.folderId)?.name}</span>
              )}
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
    return <main className="vocab-page"><p className="muted">{t.loginNeeded}</p><p><a href="/login">ログイン</a></p><style jsx>{styles}</style></main>;
  }

  return (
    <main className="vocab-page">
      {loadError && <p className="error">{loadError}</p>}
      {message && view !== "study" && <p className="notice">{message}</p>}

      {view === "home" && (
        <>
          <div className="heading-row">
            <div>
              <h1>{t.wordDecks}</h1>
              <p className="muted">{t.all}{decks.length}{t.decksUnit}・{t.total}{totalWords.toLocaleString()}{t.wordsUnit}</p>
            </div>
          </div>

          <div className="create-row">
            <button type="button" className="pill-btn create-btn" onClick={() => { setShowNewFolder((v) => !v); setShowNewDeck(false); setShowNewCard(false); }}>＋ {t.newFolder}</button>
            <button type="button" className="pill-btn create-btn" onClick={() => { setShowNewDeck((v) => !v); setShowNewFolder(false); setShowNewCard(false); }}>＋ {t.newDeck}</button>
            <button type="button" className="pill-btn create-btn" onClick={() => { setShowNewCard((v) => !v); setShowNewFolder(false); setShowNewDeck(false); if (!cardDeckName && decks[0]) setCardDeckName(decks[0].name); }}>＋ {t.newCard}</button>
          </div>

          {folders.length > 0 && (
            <div className="folder-row">
              {[...folders].sort((a, b) => (a.order ?? 0) - (b.order ?? 0)).map((f) => (
                <span key={f.id} className="badge plain">📁 {f.name} {decks.filter((d) => d.folderId === f.id).length}{t.decksUnit}</span>
              ))}
            </div>
          )}

          {showNewFolder && (
            <div className="panel">
              <input className="input" placeholder={t.folderName} value={newFolderName} onChange={(e) => setNewFolderName(e.target.value)} />
              <div className="row">
                <button type="button" className="primary-btn" onClick={() => void createFolder()}>{t.create}</button>
                <button type="button" className="ghost-btn" onClick={() => setShowNewFolder(false)}>{t.cancel}</button>
              </div>
            </div>
          )}

          {showNewDeck && (
            <div className="panel">
              <input className="input" placeholder={t.deckName} value={newDeckName} onChange={(e) => setNewDeckName(e.target.value)} />
              <select className="input" value={newDeckLang} onChange={(e) => setNewDeckLang(e.target.value)}>
                {languageOptions.map(([code, label]) => <option key={code} value={code}>{language === "ja" ? label : langName(code)}</option>)}
              </select>
              {folders.length > 0 && (
                <select className="input" aria-label={t.folderName} value={newDeckFolderId} onChange={(e) => setNewDeckFolderId(e.target.value)}>
                  <option value="">📁 —</option>
                  {folders.map((f) => <option key={f.id} value={f.id}>📁 {f.name}</option>)}
                </select>
              )}
              <div className="row">
                <button type="button" className="primary-btn" onClick={() => void createDeck()}>{t.create}</button>
                <button type="button" className="ghost-btn" onClick={() => setShowNewDeck(false)}>{t.cancel}</button>
              </div>
            </div>
          )}

          {showNewCard && (
            <div className="panel">
              <label className="field-label">{t.chooseDeck}</label>
              <select className="input" value={cardDeckName || decks[0]?.name || ""} onChange={(e) => setCardDeckName(e.target.value)}>
                {decks.map((d) => <option key={d.name} value={d.name}>{d.name}（{langName(d.language)}）</option>)}
              </select>
              <input className="input" placeholder={t.word} value={cardFront} onChange={(e) => setCardFront(e.target.value)} />
              <input className="input" placeholder={t.pronunciation} value={cardPron} onChange={(e) => setCardPron(e.target.value)} />
              <input className="input" placeholder={t.meaning} value={cardMeaning} onChange={(e) => setCardMeaning(e.target.value)} />
              <input className="input" placeholder={t.example} value={cardExample} onChange={(e) => setCardExample(e.target.value)} />
              <input className="input" placeholder={t.exampleMeaning} value={cardExampleMeaning} onChange={(e) => setCardExampleMeaning(e.target.value)} />
              <button type="button" className="primary-btn wide big" disabled={!cardFront.trim() || decks.length === 0 || savingCard}
                onClick={() => void addCard()}>＋ {t.newCard}</button>
              <button type="button" className="ghost-btn wide" onClick={() => setShowNewCard(false)}>{t.cancel}</button>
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

            <div className="create-row">
              <button type="button" className="pill-btn create-btn"
                onClick={() => { setDeckPanel((v) => (v === "add" ? null : "add")); setCardDeckName(currentDeck.name); }}>＋ {t.newCard}</button>
              <button type="button" className="pill-btn create-btn"
                onClick={() => setDeckPanel((v) => (v === "import" ? null : "import"))}>⤒ {t.csvReadIn}</button>
            </div>

            {deckPanel === "add" && (
              <div className="panel">
                <input className="input" placeholder={t.word} value={cardFront} onChange={(e) => setCardFront(e.target.value)} />
                <input className="input" placeholder={t.pronunciation} value={cardPron} onChange={(e) => setCardPron(e.target.value)} />
                <input className="input" placeholder={t.meaning} value={cardMeaning} onChange={(e) => setCardMeaning(e.target.value)} />
                <input className="input" placeholder={t.example} value={cardExample} onChange={(e) => setCardExample(e.target.value)} />
                <input className="input" placeholder={t.exampleMeaning} value={cardExampleMeaning} onChange={(e) => setCardExampleMeaning(e.target.value)} />
                <button type="button" className="primary-btn wide big" disabled={!cardFront.trim() || savingCard}
                  onClick={() => void addCard()}>＋ {t.newCard}</button>
                <button type="button" className="ghost-btn wide" onClick={() => setDeckPanel(null)}>{t.cancel}</button>
              </div>
            )}

            {deckPanel === "import" && (
              <div className="panel">
                <p className="muted small" style={{ fontFamily: "monospace", overflowX: "auto", whiteSpace: "nowrap", userSelect: "all" }}>単語, 発音記号・拼音・ハングル発音, 母国語, 例文, 例文の母国語訳</p>
                <label className="file-btn">
                  {t.chooseCsv} / JSON
                  <input type="file" accept=".csv,.json,text/csv,application/json" hidden
                    onChange={(e) => { const f = e.target.files?.[0]; if (f) void handleDeckImportFile(f); e.target.value = ""; }} />
                </label>
                {importPreview && (
                  <>
                    <p className="preview">{importPreview.fileName}・＋{importPreview.cards.length.toLocaleString()}{t.wordsUnit}</p>
                    <p className="muted small">{importPreview.cards.slice(0, 5).map((c) => c.front).join(" / ")}{importPreview.cards.length > 5 ? " …" : ""}</p>
                    <label className="check">
                      <input type="checkbox" checked={importConfirmed} onChange={(e) => setImportConfirmed(e.target.checked)} />
                      {t.confirmCheck}
                    </label>
                    <button type="button" className="primary-btn wide big" disabled={!importConfirmed || importBusy}
                      onClick={() => void executeDeckImport()}>⤒ {t.doImport}</button>
                  </>
                )}
                <button type="button" className="ghost-btn wide" onClick={() => { setDeckPanel(null); setImportPreview(null); }}>{t.cancel}</button>
              </div>
            )}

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
                  <button type="button" className="ghost-btn" onClick={() => downloadDeckCsv(currentDeck)}>⤓ {t.csvWriteOut}</button>
                  <button type="button" className="ghost-btn" onClick={() => downloadDeckJson(currentDeck)}>⤓ {t.deckExport}</button>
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
            <LanguagePicker compact />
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


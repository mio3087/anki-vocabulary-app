"use client";

// データ管理ページ（バックアップ／復元／JSON・CSVインポート／エクスポート）

import { useEffect, useState } from "react";
import { onAuthStateChanged, type User } from "firebase/auth";
import { collection, doc, getDocs, setDoc } from "firebase/firestore";
import { useLanguage } from "@/app/component/AppLanguage";
import DataManagement from "@/app/component/DataManagement";
import { auth, db } from "@/lib/firebase";
import {
  L, createId, languageLabelJa, recordTimestamp, stripUndefined,
  vocabStyles as styles,
  type Card, type Deck, type Folder, type Labels, type StudyRecord,
} from "@/app/component/vocabShared";

export default function DataManagementPage() {
  const { language } = useLanguage();
  const t: Labels = (L as Record<string, Labels>)[language] ?? L.en;

  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [decks, setDecks] = useState<Deck[]>([]);
  const [folders, setFolders] = useState<Folder[]>([]);
  const [records, setRecords] = useState<StudyRecord[]>([]);
  const [message, setMessage] = useState("");

  useEffect(() => onAuthStateChanged(auth, (user) => { setAuthUser(user); setAuthReady(true); }), []);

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

  const langName = (code: string) => {
    if (language === "ja") return languageLabelJa(code);
    try {
      const base = code.split("-")[0];
      return new Intl.DisplayNames([language], { type: "language" }).of(base) ?? languageLabelJa(code);
    } catch { return languageLabelJa(code); }
  };

  if (!authReady || loading) {
    return <main className="vocab-page"><p className="muted">{t.loading}</p><style jsx>{styles}</style></main>;
  }
  if (authReady && !authUser) {
    return <main className="vocab-page"><p className="muted">{t.loginNeeded}</p><p><a href="/login">ログイン</a></p><style jsx>{styles}</style></main>;
  }

  const totalWords = decks.reduce((n, d) => n + d.cards.length, 0);

  return (
    <main className="vocab-page">
      {loadError && <p className="error">{loadError}</p>}
      {message && <p className="notice">{message}</p>}
      <div className="heading-row">
        <div>
          <h1>⛨ {t.dataManage}</h1>
          <p className="muted">{t.all}{decks.length}{t.decksUnit}・{t.total}{totalWords.toLocaleString()}{t.wordsUnit}</p>
        </div>
      </div>
      <DataManagement
        decks={decks}
        folders={folders}
        records={records}
        setDecks={setDecks}
        setFolders={setFolders}
        setRecords={setRecords}
        t={t}
        language={language}
        langName={langName}
        persistDeck={persistDeck}
        uid={authUser?.uid ?? ""}
        setMessage={setMessage}
      />
      <p className="tagline">{t.tagline}</p>
      <style jsx>{styles}</style>
    </main>
  );
}

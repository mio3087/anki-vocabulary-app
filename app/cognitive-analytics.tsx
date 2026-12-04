"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type AnswerEvent = {
  id: string;
  uid: string;
  timestamp?: number;
  createdAt?: number;
  wordId?: string;
  deckId?: string;
  correct?: boolean;
  isCorrect?: boolean;
  answer?: string;
  [key: string]: unknown;
};

export type Activity = {
  id: string;
  uid: string;
  timestamp?: number;
  createdAt?: number;
  type?: string;
  action?: string;
  [key: string]: unknown;
};

export type SessionRecord = {
  [key: string]: unknown;
};

type PendingItem = {
  store: string;
  value: AnswerEvent | Activity;
};

const DB_NAME = "anki-cognitive";
const DB_VERSION = 1;

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDBを利用できません"));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;

      if (!db.objectStoreNames.contains("answers")) {
        db.createObjectStore("answers", { keyPath: "id" });
      }

      if (!db.objectStoreNames.contains("activities")) {
        db.createObjectStore("activities", { keyPath: "id" });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function put(
  store: string,
  value: AnswerEvent | Activity
): Promise<void> {
  const db = await openDB();

  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction(store, "readwrite");
      transaction.objectStore(store).put(value);

      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
  } finally {
    db.close();
  }
}

async function getAll<T>(store: string, uid: string): Promise<T[]> {
  const db = await openDB();

  try {
    return await new Promise<T[]>((resolve, reject) => {
      const transaction = db.transaction(store, "readonly");
      const request = transaction.objectStore(store).getAll();

      request.onsuccess = () => {
        const rows = (request.result ?? []) as T[];
        resolve(
          rows.filter(
            (row) => (row as { uid?: string }).uid === uid
          )
        );
      };

      request.onerror = () => reject(request.error);
    });
  } finally {
    db.close();
  }
}

function getTimestamp(
  item: AnswerEvent | Activity
): number {
  const value = item.timestamp ?? item.createdAt;

  if (typeof value === "number") return value;

  return 0;
}

const button: React.CSSProperties = {
  border: "1px solid #d8d3eb",
  background: "#6555AE",
  color: "#fff",
  padding: "9px 14px",
  borderRadius: 9,
  cursor: "pointer",
  fontSize: 13,
};

const card: React.CSSProperties = {
  background: "#fff",
  border: "1px solid #e8e5ef",
  borderRadius: 14,
  padding: 16,
};

export function useCognitiveRecorder(uid: string) {
  const pending = useRef<Map<string, PendingItem>>(new Map());
  const [errors, setErrors] = useState(0);

  const save = useCallback(
    (store: string, value: AnswerEvent | Activity) => {
      const key = store + value.id;
      pending.current.set(key, { store, value });

      void put(store, value)
        .then(() => {
          if (pending.current.get(key)?.value === value) {
            pending.current.delete(key);
          }

          setErrors((current) =>
            current === pending.current.size
              ? current
              : pending.current.size
          );
        })
        .catch(() =>
          setErrors((current) =>
            current === pending.current.size
              ? current
              : pending.current.size
          )
        );
    },
    []
  );

  const retry = useCallback(() => {
    const items = Array.from(pending.current.entries());

    for (const [key, item] of items) {
      void put(item.store, item.value)
        .then(() => {
          if (pending.current.get(key)?.value === item.value) {
            pending.current.delete(key);
          }

          setErrors(pending.current.size);
        })
        .catch(() => setErrors(pending.current.size));
    }
  }, []);

  const recordAnswer = useCallback(
    (value: Omit<AnswerEvent, "uid">) => {
      save("answers", { ...value, uid } as AnswerEvent);
    },
    [uid, save]
  );

  const recordActivity = useCallback(
    (value: Omit<Activity, "uid">) => {
      save("activities", { ...value, uid } as Activity);
    },
    [uid, save]
  );

  return {
    answer: recordAnswer,
    activity: recordActivity,
    errors,
    retry,
  };
}

type CognitiveAnalyticsProps = {
  uid: string;
  errors: number;
  retry: () => void;
  catalog?: { name: string; language: string }[];
  records?: SessionRecord[];
};

export function CognitiveAnalytics({
  uid,
  errors,
  retry,
  catalog = [],
  records = [],
}: CognitiveAnalyticsProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [rows, setRows] = useState<AnswerEvent[]>([]);
  const [activities, setActivities] = useState<Activity[]>([]);

  const [refreshToken, setRefreshToken] = useState(0);
  const [loadedAt, setLoadedAt] = useState<number | null>(null);

  useEffect(() => {
    if (!open) return;

    let alive = true;

    setLoading(true);
    setError("");

    Promise.all([
      getAll<AnswerEvent>("answers", uid),
      getAll<Activity>("activities", uid),
    ])
      .then(([answerRows, activityRows]) => {
        if (!alive) return;

        setRows(answerRows);
        setActivities(activityRows);
        setLoadedAt(Date.now());
      })
      .catch((e) => {
        if (alive) setError(String(e));
      })
      .finally(() => {
        if (alive) setLoading(false);
      });

    return () => {
      alive = false;
    };
  }, [uid, open, refreshToken]);

  const correctCount = rows.filter(
    (row) => row.correct === true || row.isCorrect === true
  ).length;

  const accuracy =
    rows.length > 0
      ? Math.round((correctCount / rows.length) * 100)
      : 0;

  const recentRows = [...rows]
    .sort((a, b) => getTimestamp(b) - getTimestamp(a))
    .slice(0, 10);

  return (
    <section style={{ marginTop: 20 }}>
      <button
        style={button}
        onClick={() => setOpen((value) => !value)}
      >
        {open ? "分析画面を閉じる" : "Cognitive Analytics"}
      </button>

      {errors > 0 && (
        <div style={{ ...card, marginTop: 12 }}>
          <strong>保存に失敗した記録：{errors}件</strong>
          <button
            style={{ ...button, marginLeft: 12 }}
            onClick={retry}
          >
            再保存
          </button>
        </div>
      )}

      {open && (
        <div
          style={{
            display: "grid",
            gap: 16,
            marginTop: 18,
          }}
        >
          <header>
            <small
              style={{
                color: "#6555AE",
                letterSpacing: ".12em",
              }}
            >
              PERSONAL MEMORY LAB
            </small>

            <h2 style={{ margin: "5px 0" }}>
              記憶の変化を観測する
            </h2>

            <p>
              新規回答のみ・このブラウザ内に保存。
              既存の学習履歴やXPは別管理。
              端末間同期・復元は未実装です。
            </p>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                flexWrap: "wrap",
                marginTop: 10,
              }}
            >
              <button
                style={button}
                onClick={() => setRefreshToken((x) => x + 1)}
                disabled={loading}
              >
                {loading ? "更新中…" : "分析データを更新"}
              </button>

              <small>
                {loadedAt
                  ? `最終取得：${new Date(
                      loadedAt
                    ).toLocaleTimeString()}`
                  : "未取得"}
              </small>
            </div>
          </header>

          {error && (
            <div style={card}>
              <strong>データ取得エラー</strong>
              <p>{error}</p>
            </div>
          )}

          {loading && <p>分析データを読み込んでいます…</p>}

          {!loading && !error && (
            <>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns:
                    "repeat(auto-fit,minmax(140px,1fr))",
                  gap: 12,
                }}
              >
                <div style={card}>
                  <small>回答記録</small>
                  <h2>{rows.length.toLocaleString()}</h2>
                </div>

                <div style={card}>
                  <small>正解数</small>
                  <h2>{correctCount.toLocaleString()}</h2>
                </div>

                <div style={card}>
                  <small>正答率</small>
                  <h2>{accuracy}%</h2>
                </div>

                <div style={card}>
                  <small>操作記録</small>
                  <h2>{activities.length.toLocaleString()}</h2>
                </div>
              </div>

              <div style={card}>
                <h3>最近の回答</h3>

                {recentRows.length === 0 ? (
                  <p>回答記録はまだありません。</p>
                ) : (
                  <div style={{ overflowX: "auto" }}>
                    <table
                      style={{
                        width: "100%",
                        borderCollapse: "collapse",
                        fontSize: 13,
                      }}
                    >
                      <thead>
                        <tr>
                          <th style={{ textAlign: "left", padding: 8 }}>
                            日時
                          </th>
                          <th style={{ textAlign: "left", padding: 8 }}>
                            単語
                          </th>
                          <th style={{ textAlign: "left", padding: 8 }}>
                            結果
                          </th>
                        </tr>
                      </thead>

                      <tbody>
                        {recentRows.map((row) => (
                          <tr key={row.id}>
                            <td style={{ padding: 8 }}>
                              {getTimestamp(row)
                                ? new Date(
                                    getTimestamp(row)
                                  ).toLocaleString()
                                : "—"}
                            </td>
                            <td style={{ padding: 8 }}>
                              {row.wordId ?? "—"}
                            </td>
                            <td style={{ padding: 8 }}>
                              {row.correct === true ||
                              row.isCorrect === true
                                ? "正解"
                                : row.correct === false ||
                                    row.isCorrect === false
                                  ? "不正解"
                                  : "—"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <div style={card}>
                <h3>学習デッキ</h3>
                {catalog.length === 0 ? (
                  <p>デッキ情報はありません。</p>
                ) : (
                  <ul>
                    {catalog.map((deck, index) => (
                      <li key={`${deck.name}-${index}`}>
                        {deck.name} — {deck.language}
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div style={card}>
                <h3>学習セッション</h3>
                <p>{records.length}件</p>
              </div>
            </>
          )}
        </div>
      )}
    </section>
  );
}
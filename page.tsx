"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { onAuthStateChanged, type User } from "firebase/auth";
import { useLanguage } from "@/app/component/AppLanguage";

import { auth, db } from "@/lib/firebase";
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  getDoc,
    setDoc,
  runTransaction,
} from "firebase/firestore";

type Folder = {
  id: string;
  name: string;
  order?: number;
};

type LearningStatus =
  | "weak"
  | "vague"
  | "learned"
  | "perfect"
  | "unlearned";


const themeUnlocks = [
  { level: 1, color: "#718675", name: "セージグリーン" },
  { level: 2, color: "#5B7DA3", name: "そらいろブルー" },
  { level: 3, color: "#B0714F", name: "テラコッタ" },
  { level: 5, color: "#7A6BA5", name: "ゆうぐれパープル" },
  { level: 8, color: "#C29A3B", name: "はちみつゴールド" },
  { level: 12, color: "#8C4A5E", name: "ボルドー" },
  { level: 20, color: "#44546A", name: "よるそらネイビー" },
] as const;

const levelTitles = [
  { level: 1, title: "ことばの旅人" },
  { level: 2, title: "ことばの探検家" },
  { level: 3, title: "ことばの収集家" },
  { level: 5, title: "ことばの語り部" },
  { level: 8, title: "ことばの錬金術師" },
  { level: 12, title: "ことばの賢者" },
  { level: 20, title: "ことばの達人" },
  { level: 30, title: "ことばの伝説" },
] as const;

function learnerTitle(level: number): string {
  let title: string = levelTitles[0].title;
  for (const item of levelTitles) {
    if (level >= item.level) title = item.title;
  }
  return title;
}

// 今日のひと塗り：コスメのシェード名風ごほうびプール（24色）
const shadePool = [
  { id: "sakuranbo", name: "朝のさくらんぼ", color: "#D94F5C", phrase: "今天也要闪闪发光。", phraseJa: "今日もキラキラ輝こう（中国語）" },
  { id: "terracotta", name: "夕焼けテラコッタ", color: "#C96F4A", phrase: "Poco a poco, se llega lejos.", phraseJa: "少しずつ、遠くまで行ける（スペイン語）" },
  { id: "plum", name: "真夜中のプラム", color: "#6E3B5C", phrase: "Un petit pas chaque jour.", phraseJa: "毎日小さな一歩を（フランス語）" },
  { id: "honey-milk", name: "蜂蜜ミルク", color: "#E3B959", phrase: "Gut Ding will Weile haben.", phraseJa: "いいものには時間がかかる（ドイツ語）" },
  { id: "mint", name: "雨上がりのミント", color: "#7FBFA5", phrase: "Chi va piano, va sano e va lontano.", phraseJa: "ゆっくり行く人は、健やかに遠くまで行く（イタリア語）" },
  { id: "pearl", name: "初雪のパール", color: "#EDEAE4", phrase: "오늘도 수고했어.", phraseJa: "今日もお疲れさま（韓国語）" },
  { id: "rose-tea", name: "ローズティー", color: "#C98A94", phrase: "Small steps every day.", phraseJa: "毎日小さな一歩を（英語）" },
  { id: "soda", name: "青空ソーダ", color: "#6FA8C9", phrase: "慢慢来，比较快。", phraseJa: "ゆっくり来よう、その方が速い（中国語）" },
  { id: "sakura-milk", name: "さくらミルク", color: "#F2C4CE", phrase: "Hoy es un buen día para empezar.", phraseJa: "今日は始めるのにいい日（スペイン語）" },
  { id: "caramel", name: "焼きたてキャラメル", color: "#B97F3F", phrase: "C'est en forgeant qu'on devient forgeron.", phraseJa: "習うより慣れよ（フランス語）" },
  { id: "yomogi", name: "森のよもぎ", color: "#7A8B4F", phrase: "Übung macht den Meister.", phraseJa: "練習が名人を作る（ドイツ語）" },
  { id: "lavender", name: "星屑ラベンダー", color: "#9B8EC4", phrase: "Goccia a goccia si fa il mare.", phraseJa: "一滴ずつ集まって海になる（イタリア語）" },
  { id: "peach", name: "ピーチシャーベット", color: "#F4A988", phrase: "천천히 해도 괜찮아.", phraseJa: "ゆっくりでも大丈夫（韓国語）" },
  { id: "navy", name: "深海ネイビー", color: "#3E5C76", phrase: "One word at a time.", phraseJa: "一度にひとつの言葉を（英語）" },
  { id: "jam", name: "いちごジャム", color: "#B83A4B", phrase: "每天进步一点点。", phraseJa: "毎日少しずつ進歩する（中国語）" },
  { id: "lemon", name: "レモンスカッシュ", color: "#E8D44D", phrase: "Sin prisa, pero sin pausa.", phraseJa: "急がずに、でも止まらずに（スペイン語）" },
  { id: "sumire", name: "すみれシロップ", color: "#7C6AAE", phrase: "Petit à petit, l'oiseau fait son nid.", phraseJa: "少しずつ、鳥は巣を作る（フランス語）" },
  { id: "matcha", name: "抹茶ラテ", color: "#A9BC8E", phrase: "Jeder Tag ist ein neuer Anfang.", phraseJa: "毎日が新しい始まり（ドイツ語）" },
  { id: "coral", name: "夕凪コーラル", color: "#F08A6B", phrase: "Il meglio deve ancora venire.", phraseJa: "一番いいことはこれからやって来る（イタリア語）" },
  { id: "cafe", name: "黒糖カフェオレ", color: "#8A6A52", phrase: "조금씩, 꾸준히.", phraseJa: "少しずつ、着実に（韓国語）" },
  { id: "berry", name: "月夜のベリー", color: "#5C4A72", phrase: "A little shine goes a long way.", phraseJa: "小さな輝きが遠くまで届く（英語）" },
  { id: "momo", name: "白桃ムース", color: "#F6D9C8", phrase: "今天的努力，明天的礼物。", phraseJa: "今日の努力は、明日の贈り物（中国語）" },
  { id: "kinmokusei", name: "金木犀ハニー", color: "#DFA32E", phrase: "Quien persevera, alcanza.", phraseJa: "粘り強く続ける人が手に入れる（スペイン語）" },
  { id: "asatsuyu", name: "透明な朝露", color: "#BFE3DD", phrase: "Le soleil brille pour tout le monde.", phraseJa: "太陽はみんなのために輝く（フランス語）" },
] as const;

type ShadeEntry = { id: string; date: string };

// アバターの着せ替え：レベルで解放されるアクセサリー
const accessoryUnlocks = [
  { level: 1, emoji: "🌸", name: "さくらの花びら" },
  { level: 2, emoji: "⭐", name: "ほしのチャーム" },
  { level: 3, emoji: "🎀", name: "リボン" },
  { level: 5, emoji: "🍓", name: "いちご" },
  { level: 8, emoji: "👑", name: "小さな王冠" },
  { level: 12, emoji: "💎", name: "宝石" },
  { level: 20, emoji: "🦋", name: "ちょうちょ" },
] as const;

function localTodayString(): string {
  const now = new Date();
  return [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("-");
}

type Card = {
  id: string;
  front: string;
  pinyin: string;
  japanese: string;
  example: string;
  exampleJapanese: string;
  reviewCount?: number;
  correctCount?: number;
  incorrectCount?: number;
  normalIncorrectCount?: number;
  quickIncorrectCount?: number;
  correctStreak?: number;
  lastReviewedAt?: number;
  lastResult?: "correct" | "incorrect";
  learningStatus?: LearningStatus;
  nextReviewAt?: number | null;
};

type Deck = {
  name: string;
  language: string;
  cards: Card[];
  folderId: string | null;
  coverImageUrl?: string;
  order?: number;
};

type DuplicateCardGroup = {
  key: string;
  items: {
    deckName: string;
    card: Card;
  }[];
};

type StudyRecord = {
  id: string;
  date: string;
  time?: string;
  startedAt?: number;
  deckName: string;
  answered: number;
  correct: number;
  incorrect: number;
  duration: number;
  analyticsMode?: "normal" | "quick";
  analyticsScope?: "all" | "mistakes" | "other";
  activeAnswerSeconds?: number;
};

const languageOptions = [
  ["en-US", "英語"],
  ["zh-CN", "中国語（簡体字）"],
  ["zh-TW", "中国語（繁体字）"],
  ["de-DE", "ドイツ語"],
  ["es-ES", "スペイン語"],
  ["it-IT", "イタリア語"],
  ["ja-JP", "日本語"],
  ["ko-KR", "韓国語"],
  ["nl-NL", "オランダ語"],
  ["da-DK", "デンマーク語"],
  ["fr-FR", "フランス語"],
  ["pt-PT", "ポルトガル語（ヨーロッパ）"],
  ["pt-BR", "ポルトガル語（ブラジル）"],
  ["vi-VN", "ベトナム語"],
  ["sv-SE", "スウェーデン語"],
  ["nb-NO", "ノルウェー語"],
  ["id-ID", "インドネシア語"],
  ["tr-TR", "トルコ語"],
  ["pl-PL", "ポーランド語"],
  ["ru-RU", "ロシア語"],
  ["el-GR", "ギリシャ語"],
  ["th-TH", "タイ語"],
  ["cs-CZ", "チェコ語"],
  ["ro-RO", "ルーマニア語"],
  ["hi-IN", "ヒンディー語"],
  ["ar-SA", "アラビア語"],
];

const statusOptions: {
  value: LearningStatus;
  label: string;
  days: number;
  background: string;
  border: string;
  color: string;
}[] = [
  {
    value: "weak",
    label: "苦手",
    days: 1,
    background: "#FDF2F2",
    border: "#E8B4B4",
    color: "#A93226",
  },
  {
    value: "vague",
    label: "うろ覚え",
    days: 3,
    background: "#FEF9E7",
    border: "#F2D675",
    color: "#806600",
  },
  {
    value: "learned",
    label: "覚えた",
    days: 5,
    background: "#E8F8F0",
    border: "#A9DFBF",
    color: "#196F3D",
  },
  {
    value: "perfect",
    label: "完璧",
    days: 7,
    background: "#EBF5FB",
    border: "#AED6F1",
    color: "#1B4F72",
  },
];

function createId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

async function compressDeckCover(file: File): Promise<string> {
  const objectUrl = URL.createObjectURL(file);

  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error("画像を読み込めませんでした。別の画像をお試しください。"));
      img.src = objectUrl;
    });

    const maxSide = 384;
    const scale = Math.min(1, maxSide / Math.max(image.naturalWidth, image.naturalHeight));
    const width = Math.max(1, Math.round(image.naturalWidth * scale));
    const height = Math.max(1, Math.round(image.naturalHeight * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;

    const context = canvas.getContext("2d");
    if (!context) throw new Error("画像の変換に失敗しました。");

    context.fillStyle = "#FFFFFF";
    context.fillRect(0, 0, width, height);
    context.drawImage(image, 0, 0, width, height);

    let quality = 0.78;
    let blob: Blob | null = null;

    while (quality >= 0.42) {
      blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, "image/jpeg", quality)
      );
      if (blob && blob.size <= 180 * 1024) break;
      quality -= 0.08;
    }

    if (!blob) throw new Error("画像をJPEGに変換できませんでした。");
    if (blob.size > 220 * 1024) {
      throw new Error("画像サイズを小さくできませんでした。別の写真をお試しください。");
    }

    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string") resolve(reader.result);
        else reject(new Error("画像データを読み取れませんでした。"));
      };
      reader.onerror = () => reject(new Error("画像データの読み取りに失敗しました。"));
      reader.readAsDataURL(blob);
    });
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function getDeckSpeechKey(deckName: string) {
  return `anki-study-language-${encodeURIComponent(deckName)}`;
}

function prioritizeWeakCards(cards: Card[]) {
  return [...cards]
    .sort(() => Math.random() - 0.5)
    .sort((a, b) => {
      const aRate =
        (a.reviewCount || 0) > 0
          ? (a.correctCount || 0) / (a.reviewCount || 1)
          : 0;
      const bRate =
        (b.reviewCount || 0) > 0
          ? (b.correctCount || 0) / (b.reviewCount || 1)
          : 0;

      const aPriority = (a.reviewCount || 0) === 0 ? -1 : aRate;
      const bPriority = (b.reviewCount || 0) === 0 ? -1 : bRate;

      return aPriority - bPriority;
    });
}

const inputStyle: React.CSSProperties = {
  width: "100%",
  padding: "12px 14px",
  boxSizing: "border-box",
  marginBottom: "10px",
  border: "1px solid #E5E5EA",
  borderRadius: "10px",
  fontSize: "14px",
  outline: "none",
  background: "#FFFFFF",
  color: "#1D1D1F",
};

const primaryButtonStyle: React.CSSProperties = {
  padding: "13px 18px",
  background: "#1D1D1F",
  color: "#FFFFFF",
  border: "none",
  borderRadius: "10px",
  fontWeight: 600,
  cursor: "pointer",
};

const secondaryButtonStyle: React.CSSProperties = {
  padding: "11px 14px",
  background: "#FFFFFF",
  color: "#1D1D1F",
  border: "1px solid #E5E5EA",
  borderRadius: "10px",
  fontWeight: 600,
  cursor: "pointer",
};

type TimeMode = "all" | "normal" | "quick";
type TimeWindow = 5 | 10 | "all";
const timeFormat = (n: number | null) => n === null ? "未計測" : n <= 0 ? "0秒" : n < 60 ? `${Math.ceil(n)}秒` : n < 3600 ? `約${Math.ceil(n / 60)}分` : `約${Math.floor(Math.ceil(n / 60) / 60)}時間${Math.ceil(n / 60) % 60}分`;
const recordSeconds = (r: StudyRecord) => r.duration;
function recordTimestamp(r: StudyRecord) {
  return r.startedAt || Date.parse(`${r.date}T${r.time || "00:00"}`) || Date.parse(r.date) || 0;
}
function timeRecords(records: StudyRecord[], name: string, mode: TimeMode, window: TimeWindow, scope?: "mistakes") {
  const sorted = records.filter(r => r.deckName === name && (mode === "all" || r.analyticsMode === mode) && (!scope || r.analyticsScope === scope) && Number.isFinite(recordSeconds(r)) && Number.isFinite(r.answered) && r.answered > 0 && recordSeconds(r) > 0 && recordSeconds(r) / r.answered >= 0.2 && recordSeconds(r) / r.answered <= 120).sort((a,b) => recordTimestamp(b)-recordTimestamp(a));
  const sample = window === "all" ? sorted : sorted.slice(0,window);
  if (sample.length < 5) return sample;
  const rates = sample.map(r => recordSeconds(r)/r.answered).sort((a,b)=>a-b);
  const median = rates[Math.floor(rates.length/2)];
  return sample.filter(r => recordSeconds(r)/r.answered >= median/4 && recordSeconds(r)/r.answered <= median*4);
}
function timeSpeed(rows: StudyRecord[]) {
  const count = rows.reduce((n,r)=>n+r.answered,0);
  return rows.length >= 1 && count > 0 ? rows.reduce((n,r)=>n+recordSeconds(r),0)/count : null;
}
function deckTimeEstimate(records: StudyRecord[], decks: Deck[], deck: Deck, mode: TimeMode, period: TimeWindow) {
  const rows = timeRecords(records, deck.name, mode, period);
  const speed = timeSpeed(rows);
  if (speed !== null) return {speed, label: rows.length < 2 || rows.reduce((n,r)=>n+r.answered,0)<20 ? "暫定" : ""};
  const peers = decks.filter(d=>d.language===deck.language && d.name!==deck.name);
  const peerRows = peers.flatMap(d=>timeRecords(records,d.name,mode,period)).sort((a,b)=>recordTimestamp(b)-recordTimestamp(a));
  const fallback = timeSpeed(period==="all"?peerRows:peerRows.slice(0,period));
  return {speed:fallback,label:fallback===null?"":"同言語参考"};
}
const estimateTime = (speed: number | null, n: number) => n === 0 ? 0 : speed === null ? null : speed*n;
const timeBox: React.CSSProperties = {border:"1px solid #DCE5DD",borderRadius:14,padding:22,margin:"18px 0",lineHeight:1.8,display:"grid",gap:16,background:"#F5F8F5",color:"#34493B",overflowWrap:"anywhere",fontSize:13};
function LearningTimeAnalytics({decks,records,mode,setMode,period,setPeriod,mistakes,openDeck}: {decks:Deck[];records:StudyRecord[];mode:TimeMode;setMode:(v:TimeMode)=>void;period:TimeWindow;setPeriod:(v:TimeWindow)=>void;mistakes:(d:Deck)=>number;openDeck:(d:Deck,weak:boolean)=>void}) {
 const [name,setName]=useState(""); const [count,setCount]=useState(decks[0]?.cards.length||1000); const [rounds,setRounds]=useState(1); const [daily,setDaily]=useState(25);
 const deck=decks.find(d=>d.name===name) ?? decks[0];
 const rows=deck ? timeRecords(records,deck.name,mode,period):[];
 const prediction=deck?deckTimeEstimate(records,decks,deck,mode,period):{speed:null,label:""}; const speed=prediction.speed; const weakRows=deck?timeRecords(records,deck.name,mode,period,"mistakes"):[]; const weakSpeed=timeSpeed(weakRows);
 const total=estimateTime(speed,count*rounds); const days=total===null?null:Math.ceil(total/(daily*60));
 const finish=new Date(); if(days!==null) finish.setDate(finish.getDate()+Math.max(0,days-1));
 const chronological=[...rows].reverse(); const best=rows.filter(r=>r.answered>=10 && r.correct/r.answered>=0.8).sort((a,b)=>recordSeconds(a)/a.answered-recordSeconds(b)/b.answered)[0];
 const fullDecks=decks.map(d=>({deck:d,...deckTimeEstimate(records,decks,d,mode,period)}));
 const allWords=fullDecks.reduce((n,x)=>n+x.deck.cards.length,0);
 const measuredWords=fullDecks.reduce((n,x)=>n+(x.speed===null?0:x.deck.cards.length),0);
 const measuredSeconds=fullDecks.reduce((n,x)=>n+(x.speed??0)*x.deck.cards.length,0);

 const field={width:"100%",padding:12,border:"1px solid #D9DCE8",borderRadius:10,background:"#F5F6FA",color:"#26324B",boxSizing:"border-box" as const,fontSize:16};
 const panel: React.CSSProperties={background:"#F5F6FA",border:"1px solid #E1E4EF",borderRadius:16,padding:18,display:"grid",gap:14};
 const action: React.CSSProperties={...secondaryButtonStyle,background:"#FFFFFF",color:"#26324B",border:"1px solid #D6D9E8",padding:"10px 14px"};
 return <section style={{...timeBox,background:"#FFFFFF",color:"#30384D",border:"1px solid #E5E7EF",padding:"clamp(16px, 4vw, 28px)",gap:22,fontSize:14,colorScheme:"light",lineHeight:1.7,marginTop:16}}>
 <header><small style={{color:"#6555AE",letterSpacing:"0.14em"}}>LEARNING OBSERVATORY</small><h2 style={{margin:"6px 0",fontSize:24,color:"#26324B"}}>学習時間の研究室</h2><p style={{margin:0,color:"#646C80"}}>全単語を1周する時間を、学習実績から自動計算。</p></header>
 <div style={{display:"flex",flexWrap:"wrap",gap:16}}><label>集計モード <select style={field} value={mode} onChange={e=>setMode(e.target.value as TimeMode)}><option value="all">すべて（旧履歴含む）</option><option value="normal">通常</option><option value="quick">Quick Challenge</option></select></label><label>期間 <select style={field} value={period} onChange={e=>setPeriod(e.target.value==="all"?"all":Number(e.target.value) as 5|10)}><option value="5">直近5回</option><option value="10">直近10回</option><option value="all">全期間</option></select></label></div>
 <label>対象デッキ<select style={field} value={deck?.name??""} onChange={e=>{setName(e.target.value);setCount(decks.find(d=>d.name===e.target.value)?.cards.length??1000)}}>{decks.map(d=><option key={d.name}>{d.name}</option>)}</select></label>
 <div style={{...panel,background:"#F4F3FA"}}><small style={{color:"#646C80"}}>{deck?.name??"対象デッキなし"} · 全単語1周</small><strong style={{fontSize:32,color:"#5145A6",lineHeight:1.25}}>{deck?timeFormat(estimateTime(speed,deck.cards.length)):"未計測"}</strong><span>{deck?.cards.length.toLocaleString()??0}語 {prediction.label&&`・${prediction.label}`}</span>{deck&&mistakes(deck)>0&&<small>苦手 {mistakes(deck)}語：{timeFormat(estimateTime(weakSpeed,mistakes(deck)))}</small>}</div>
 <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(110px,1fr))",gap:12}}>{[{label:"1問あたり",value:speed===null?"未計測":`${speed.toFixed(2)}秒`},{label:"1分あたり",value:speed===null?"未計測":`${(60/speed).toFixed(1)}回答`}].map(x=><div key={x.label} style={panel}><small>{x.label}</small><strong style={{fontSize:22,color:"#6555AE"}}>{x.value}</strong></div>)}</div>
 <small>対象デッキの有効履歴 {rows.length}回 · 苦手復習速度 {weakSpeed===null?"未計測":`${(60/weakSpeed).toFixed(1)}回答/分`}</small>
 <div style={{...panel,gap:16}}><strong>語彙量と所要時間</strong>{Array.from(new Set([100,500,1000,...(deck&&deck.cards.length>0?[deck.cards.length]:[])])).sort((a,b)=>a-b).map(n=><div key={n} style={{display:"grid",gap:6}}><div style={{display:"flex",justifyContent:"space-between",gap:8}}><span>{n.toLocaleString()}語</span><strong style={{color:"#5145A6"}}>{timeFormat(estimateTime(speed,n))}</strong></div><div style={{height:7,background:"#E1E4EF",borderRadius:8,overflow:"hidden"}}><div style={{height:"100%",width:speed===null?"0%":`${100*n/Math.max(1000,deck?.cards.length??0)}%`,background:"#9B91D5",borderRadius:8}}/></div></div>)}</div>
 <details style={{marginTop:12}}><summary style={{cursor:"pointer",fontWeight:600}}>学習時間シミュレーター</summary><div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(95px,1fr))",gap:16,marginTop:16}}>{([{label:"単語数",value:count,set:setCount,max:1000000},{label:"周回数",value:rounds,set:setRounds,max:1000},{label:"1日（分）",value:daily,set:setDaily,max:1440}]).map(f=><label key={f.label}>{f.label}<input style={field} type="number" min={1} max={f.max} value={f.value} onChange={e=>f.set(Math.min(f.max,Math.max(1,Math.floor(Number(e.target.value)||1))))}/></label>)}</div>
 <p>推定合計：<strong style={{color:"#5145A6",fontSize:22}}>{timeFormat(total)}</strong> ／ {days===null?"日数未確定":`${days}日・1日約${Math.ceil(count*rounds/Math.max(1,days))}回答・完了予定 ${finish.toLocaleDateString("ja-JP")}`}</p><small>周回完了は暗記完了ではありません。今日から毎日学習する場合の目安です。</small></details>
 <details><summary style={{cursor:"pointer",fontWeight:600}}>全デッキの1周時間（{allWords.toLocaleString()}語）</summary><div style={{padding:"16px 0",lineHeight:1.8}}><strong>{measuredWords===allWords?timeFormat(measuredSeconds):measuredWords>0?`計測可能分 ${timeFormat(measuredSeconds)}`:"未計測"}</strong><div>推定可能 {measuredWords.toLocaleString()} / {allWords.toLocaleString()}語</div>{measuredWords<allWords&&<small>未計測分は合計に含めません。</small>}</div><div style={{display:"grid",gap:12}}>{fullDecks.map(({deck:d,speed:sp,label})=><div key={d.name} style={panel}><strong>{d.name}</strong><div>{d.cards.length.toLocaleString()}語 · <strong>{timeFormat(estimateTime(sp,d.cards.length))}</strong> {label&&<small>（{label}）</small>}</div><button type="button" style={action} data-observe="時間研究室からデッキを開く" onClick={()=>openDeck(d,false)}>デッキを開く</button>{mistakes(d)>0&&<button type="button" style={action} data-observe="時間研究室から苦手を開く" onClick={()=>openDeck(d,true)}>苦手を開く</button>}</div>)}</div></details>
 <details style={{marginTop:12}}><summary style={{cursor:"pointer",fontWeight:600}}>学習速度の推移・自己ベスト</summary><p>回答/分と正答率を並べて比較。速さより理解を優先。</p>
 {chronological.length>0&&<svg role="img" aria-label="学習速度推移と正答率" viewBox="0 0 320 110" style={{width:"100%",maxHeight:180}}>{[0,1,2,3].map(i=><line key={i} x1="8" x2="312" y1={10+i*30} y2={10+i*30} stroke="#E1E4EF"/>)}{["speed","accuracy"].map(kind=><polyline key={kind} fill="none" stroke={kind==="speed"?"#A47C37":"#6555AE"} strokeWidth="2" points={chronological.map((r,i)=>`${8+304*i/Math.max(1,chronological.length-1)},${100-90*(kind==="speed"?(60*r.answered/recordSeconds(r))/Math.max(1,...chronological.map(x=>60*x.answered/recordSeconds(x))):Math.max(0,Math.min(1,r.correct/r.answered)))}`).join(" ")}/>)}</svg>}
 <small>アンバー：回答速度（期間内最大を基準）／ラベンダー：正答率（100%を基準）</small>
 <div style={{maxHeight:180,overflowY:"auto"}}>{rows.map(r=><div key={r.id}>{r.date}：{(60*r.answered/recordSeconds(r)).toFixed(1)}回答/分・正答率{(100*r.correct/r.answered).toFixed(0)}%・{r.answered}回答・実測{r.duration}秒</div>)}</div>
 <p>自己ベスト（10回答以上・正答率80%以上）：{best?`${(60*best.answered/recordSeconds(best)).toFixed(1)}回答/分`:"該当データなし"}</p>
 <p>前回と今回：{rows.length>=2?`${rows[1].duration}秒 / ${rows[1].answered}回答 → ${rows[0].duration}秒 / ${rows[0].answered}回答（実測）`:"比較データ収集中"}</p>
 <p>苦手復習速度：{weakRows.length>=2?`${(60*weakRows[1].answered/recordSeconds(weakRows[1])).toFixed(1)} → ${(60*weakRows[0].answered/recordSeconds(weakRows[0])).toFixed(1)}回答/分`:"比較データ収集中"}</p></details>
 <small style={{background:"#FBF7EE",color:"#806A45",padding:14,borderRadius:10}}>学習データと同じ studyRecords の実測時間・回答数を使用。1回から暫定推定し、履歴がない場合は同言語の参考値を表示します。旧履歴のモード・苦手区分は不明のため、該当フィルターでは除外します。</small>
 </section>;
}
export default function Page() {
  const { language } = useLanguage();

  const answerLockRef = useRef(false);
  const finishLockRef = useRef(false);
  const studyCountsRef = useRef({ correct: 0, incorrect: 0 });
  const deckSaveErrorsRef = useRef<string[]>([]);
  const quickDeadlineRef = useRef<number | null>(null);
  const quickRemainingRef = useRef(0);
  const quickActiveStartedRef = useRef<number | null>(null);
  const quickElapsedRef = useRef(0);
  const quickPausedRef = useRef(false);
  const quickModeRef = useRef<"normal" | "50" | "100" | "unlimited">("normal");
  const finishStudyRef = useRef<() => Promise<void>>(async () => {});
  // 学習終了フロー用: 4択のフィードバック待ち回答と、終了要求・保存状態を保持する
  const pendingQuizAnswerRef = useRef<{ correct: boolean } | null>(null);
  const finishAfterAnswerRef = useRef(false);
  const lastStudyRecordRef = useRef<StudyRecord | null>(null);
  const deckSaveQueueRef = useRef<Promise<void>>(Promise.resolve());
  const deckSaveVersionRef = useRef(0);
  // 保存待ちで画面を固めないためのタイムアウト付きawait（学習終了が2分以上止まる問題の対策）
  const withTimeout = async (promise: Promise<unknown>, ms: number): Promise<boolean> => {
    let timer: ReturnType<typeof setTimeout> | null = null;
    try {
      await Promise.race([
        promise,
        new Promise((_, reject) => { timer = setTimeout(() => reject(new Error("timeout")), ms); }),
      ]);
      return true;
    } catch {
      return false;
    } finally {
      if (timer) clearTimeout(timer);
    }
  };
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const quizFeedbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);

  const editImageInputRef = useRef<HTMLInputElement | null>(null);
  const editCameraInputRef = useRef<HTMLInputElement | null>(null);

  const [authUser, setAuthUser] = useState<User | null>(null);
  const [lifeState, setLifeState] = useState<{ xp: number; coins: number; lastStudyDate?: string } | null>(null);
  const [themeColor, setThemeColorState] = useState<string>("#718675");
  const [shadeCollection, setShadeCollection] = useState<ShadeEntry[]>([]);
  const [shadeLastClaim, setShadeLastClaim] = useState<string>("");
  const [drawnShadeId, setDrawnShadeId] = useState<string>("");
  const [avatarAccessory, setAvatarAccessory] = useState<string>("");
  const [authReady, setAuthReady] = useState(false);
  // 【完全版で整理】cognitive-analytics連携は型不一致でビルドを落としていたため取り外した。学習記録は studyRecords が担う。
  const [deckQuery, setDeckQuery] = useState("");
  const [folders, setFolders] = useState<Folder[]>([]);
  const [decks, setDecks] = useState<Deck[]>([]);
  const [studyRecords, setStudyRecords] = useState<StudyRecord[]>([]);
  const [timeMode,setTimeMode]=useState<TimeMode>("all");
  const [analyticsOpen, setAnalyticsOpen] = useState(false);
  const [timePeriod,setTimePeriod]=useState<TimeWindow>(10);
  const [analyticsElapsed,setAnalyticsElapsed]=useState(0);
  const analyticsClock=useRef({last:0,active:0,scope:"all" as "all"|"mistakes"|"other",visible:true});

  const [currentDeck, setCurrentDeck] = useState("");
  const [deckOpen, setDeckOpen] = useState(false);
  const [answerMode, setAnswerMode] = useState<"2" | "4">("2");
  const [quizMode, setQuizMode] = useState(false);
  const [quizDirection, setQuizDirection] = useState<"foreign-to-japanese" | "japanese-to-foreign">("foreign-to-japanese");
  const [quizFeedback, setQuizFeedback] = useState<{ cardId: string; selected: string; correct: boolean } | null>(null);
  const [studyStatusFilter, setStudyStatusFilter] = useState<
    "all" | "unlearned" | "weak" | "vague" | "mistakes"
  >("all");

  const [showMistakeList, setShowMistakeList] = useState(false);
  const [mistakeCsvScope, setMistakeCsvScope] = useState<"all" | "normal" | "quick">("all");
  const [speechLanguage, setSpeechLanguage] = useState("zh-CN");

  const [challengeMode, setChallengeMode] = useState<"normal" | "50" | "unlimited">("50");
  const autoStartRef = useRef(false);
  const [activeChallengeMode, setActiveChallengeMode] = useState<"normal" | "50" | "100" | "unlimited">("normal");
  const [quickRemainingMs, setQuickRemainingMs] = useState(100000);
  const [quickPaused, setQuickPaused] = useState(false);
  const [studyMode, setStudyMode] = useState(false);
  const [studyCards, setStudyCards] = useState<Card[]>([]);
  const [studyIndex, setStudyIndex] = useState(0);
  const [showAnswer, setShowAnswer] = useState(false);

  const [studyCorrect, setStudyCorrect] = useState(0);
  const [studyIncorrect, setStudyIncorrect] = useState(0);
  const studyStartRef = useRef<number | null>(null);
  const sessionIdRef = useRef<string | null>(null);
  const sessionUidRef = useRef<string | null>(null);
  const retryRewardRef = useRef<(() => Promise<void>) | null>(null);
  const rewardBusyRef = useRef(false);
  const [rewardBusy, setRewardBusy] = useState(false);

  const [showSummaryModal, setShowSummaryModal] = useState(false);
  const [finishState, setFinishState] = useState<"idle" | "saving" | "saved" | "failed">("idle");
  const [studyRecordSaveStatus, setStudyRecordSaveStatus] = useState<"idle" | "saving" | "saved" | "failed" | "empty">("idle");
  const [rewardSaveStatus, setRewardSaveStatus] = useState<"success" | "failed" | "skipped">("skipped");
  const [rewardSaveMessage, setRewardSaveMessage] = useState("");
  const [rewardEarnedXp, setRewardEarnedXp] = useState(0);
  const [rewardEarnedCoins, setRewardEarnedCoins] = useState(0);
  const answerHistoryRef = useRef<Array<{ card: Card; correct: boolean }>>([]);
  const [summaryData, setSummaryData] = useState<{
    total: number;
    correct: number;
    incorrect: number;
    rate: string;
    durationSec: number;
    missed: Card[];
    remembered: Card[];
  } | null>(null);

  const [duplicateDeckName, setDuplicateDeckName] = useState<string | null>(null);
  const [duplicateBusy, setDuplicateBusy] = useState(false);
  const duplicateLock = useRef(false);
  const [editingDuplicateCard, setEditingDuplicateCard] = useState<{
    deckName: string;
    card: Card;
  } | null>(null);

  const [newDeckName, setNewDeckName] = useState("");
  const [newDeckLanguage, setNewDeckLanguage] = useState("zh-CN");
  const [newDeckFolderId, setNewDeckFolderId] = useState<string | null>(null);
  const [newFolderName, setNewFolderName] = useState("");

  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState("");
  const [uploadingCover, setUploadingCover] = useState(false);
  const [editCoverPreview, setEditCoverPreview] = useState("");

  const [showCardForm, setShowCardForm] = useState(false);
  const [editingCardId, setEditingCardId] = useState<string | null>(null);
  const [cardFront, setCardFront] = useState("");
  const [cardPinyin, setCardPinyin] = useState("");
  const [cardJapanese, setCardJapanese] = useState("");
  const [cardExample, setCardExample] = useState("");
  const [cardExampleJapanese, setCardExampleJapanese] = useState("");

  const [cardSearch, setCardSearch] = useState("");
  const [cardListLimit, setCardListLimit] = useState(100);
  useEffect(() => { setCardListLimit(100); }, [currentDeck]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [loadAttempt, setLoadAttempt] = useState(0);


  const tx = (key: string) => {
    const ja: Record<string, string> = {
      "deck.back": "デッキ一覧",
      "deck.cards": "語",
      "deck.start": "学習開始",
      "deck.csv": "CSVインポート",
      "deck.addWord": "単語を追加",
      "deck.editWord": "単語を編集",
      "deck.word": "単語 *",
      "deck.reading": "ピンイン・読み方",
      "deck.translation": "日本語訳",
      "deck.example": "例文",
      "deck.exampleTranslation": "例文の日本語訳",
      "deck.save": "保存",
      "deck.list": "単語一覧",
      "deck.search": "単語を検索",
      "deck.empty": "まだ単語がありません",
      "deck.edit": "編集",
      "deck.delete": "削除",
      "deck.manage": "暗記デッキ管理",
      "deck.description": "フォルダや単語デッキを整理して、学習を始めましょう。",
      "deck.new": "新しいデッキ作成",
      "deck.exampleName": "例：HSK6",
      "deck.noFolder": "フォルダなし",
      "deck.create": "作成",
      "folder.uncategorized": "未分類",
      "folder.new": "新しいフォルダ",
      "folder.example": "例：中国語",
      "folder.create": "フォルダ作成",
      "folder.move": "フォルダへ移動",
      "common.cancel": "キャンセル",
      "study.quit": "学習をやめる",
      "study.correct": "正解",
      "study.incorrect": "不正解",
      "study.answered": "回答",
      "study.tap": "タップして答えを見る",
      "study.noReading": "読み方なし",
      "study.noTranslation": "日本語訳なし",
      "alert.deckName": "デッキ名を入力してください",
      "alert.deckDuplicate": "同じ名前のデッキがあります",
      "alert.deckCreated": "デッキを作成しました",
      "alert.deckSaveFailed": "デッキの保存に失敗しました",
      "alert.deckDeleteConfirm": "「{name}」を削除しますか？",
      "alert.deckDeleteFailed": "デッキの削除に失敗しました",
      "alert.folderName": "フォルダ名を入力してください",
      "alert.folderCreated": "フォルダを作成しました",
      "alert.folderSaveFailed": "フォルダの保存に失敗しました",
      "alert.folderDeleteConfirm": "このフォルダを削除しますか？",
      "alert.folderDeleteFailed": "フォルダの削除に失敗しました",
      "alert.deckMoveFailed": "デッキの移動に失敗しました",
      "alert.csvReadFailed": "CSVを読み込めませんでした",
      "alert.csvEmpty": "CSVにデータがありません",
      "alert.wordReadFailed": "単語を読み込めませんでした",
      "alert.deckNotFound": "デッキが見つかりません",
      "alert.csvImported": "{count}語をインポートしました",
      "alert.wordRequired": "単語を入力してください",
      "alert.currentDeckMissing": "現在のデッキが見つかりません",
      "alert.duplicateWord": "「{word}」はすでに存在します。それでも追加しますか？",
      "alert.wordSaveFailed": "単語の保存に失敗しました。",
      "alert.wordDeleteConfirm": "「{word}」を削除しますか？",
      "alert.wordDeleteFailed": "単語の削除に失敗しました",
      "alert.noWords": "単語がありません",
      "alert.studyRecordSaveFailed": "学習記録の保存に失敗しました",
      "color.title": "カラー選択",
    };
    return ja[key] || key;
  };

  useEffect(() => {
    return onAuthStateChanged(auth, (user) => {
      setAuthUser(user);
      setAuthReady(true);
    });
  }, []);

  useEffect(() => {
    const saved = localStorage.getItem("anki-theme-color");
    if (saved && /^#[0-9a-fA-F]{6}$/.test(saved)) setThemeColorState(saved);
  }, []);

  useEffect(() => {
    try {
      const raw = localStorage.getItem("anki-shade-collection");
      if (raw) {
        const parsed = JSON.parse(raw) as ShadeEntry[];
        if (Array.isArray(parsed)) {
          setShadeCollection(parsed.filter((e) => e && typeof e.id === "string" && typeof e.date === "string"));
        }
      }
      setShadeLastClaim(localStorage.getItem("anki-shade-last-claim") || "");
      setAvatarAccessory(localStorage.getItem("anki-avatar-accessory") || "");
    } catch {
      // 読み込みに失敗しても学習機能には影響させない
    }
  }, []);

  useEffect(() => {
    if (!authUser) {
      setLifeState(null);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const snap = await getDoc(doc(db, "users", authUser.uid, "ankiLife", "state"));
        if (cancelled) return;
        setLifeState(
          snap.exists()
            ? {
                xp: Number(snap.data()?.xp || 0),
                coins: Number(snap.data()?.coins || 0),
                lastStudyDate: typeof snap.data()?.lastStudyDate === "string" ? snap.data()?.lastStudyDate : undefined,
              }
            : { xp: 0, coins: 0 }
        );
      } catch (error) {
        console.error("XP読み込みエラー:", error);
        if (!cancelled) setLifeState(null);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [authUser]);

  const applyThemeColor = (color: string) => {
    try {
      localStorage.setItem("anki-theme-color", color);
    } catch {
      // 保存できなくても即時反映は行う
    }
    document.documentElement.style.setProperty("--anki-theme-color", color);
    setThemeColorState(color);
  };

  const claimDailyShade = () => {
    const today = localTodayString();
    if (shadeLastClaim === today) return;
    const ownedIds = new Set(shadeCollection.map((e) => e.id));
    const unowned = shadePool.filter((s) => !ownedIds.has(s.id));
    const candidates = unowned.length > 0 ? unowned : [...shadePool];
    const picked = candidates[Math.floor(Math.random() * candidates.length)];
    const nextCollection = [...shadeCollection, { id: picked.id, date: today }];
    setShadeCollection(nextCollection);
    setShadeLastClaim(today);
    setDrawnShadeId(picked.id);
    try {
      localStorage.setItem("anki-shade-collection", JSON.stringify(nextCollection));
      localStorage.setItem("anki-shade-last-claim", today);
    } catch {
      // 保存できなくても今回の表示は行う
    }
  };

  const equipAccessory = (emoji: string) => {
    setAvatarAccessory(emoji);
    try {
      if (emoji) {
        localStorage.setItem("anki-avatar-accessory", emoji);
      } else {
        localStorage.removeItem("anki-avatar-accessory");
      }
    } catch {
      // 保存できなくても今回の表示は行う
    }
    window.dispatchEvent(new Event("anki-accessory-changed"));
  };

  useEffect(() => {
    let cancelled = false;
    const loadData = async () => {
      setLoading(true);
      setLoadError("");
      try {
        const folderSnapshot = await getDocs(collection(db, "folders"));
        const loadedFolders: Folder[] = folderSnapshot.docs.map((item, index) => ({
          id: item.id,
          name: item.data().name || item.id,
          order: item.data().order ?? index,
        }));

        if (!loadedFolders.some((folder) => ["フランス語", "🇫🇷 フランス語", "French", "Français"].includes(folder.name.trim()))) {
          const folder: Folder = { id: "language-fr-FR", name: "フランス語", order: Math.max(-1, ...loadedFolders.map(f => f.order ?? 0)) + 1 };
          try {
            const ref = doc(db, "folders", folder.id);
            await runTransaction(db, async transaction => {
              const existing = await transaction.get(ref);
              if (!existing.exists()) transaction.set(ref, folder);
            });
            loadedFolders.push(folder);
          } catch (error) {
            console.error("フランス語フォルダ作成エラー:", error);
          }
        }
        loadedFolders.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
        if (cancelled) return;
        setFolders(loadedFolders);

        const deckSnapshot = await getDocs(collection(db, "decks"));
        const loadedDecks: Deck[] = deckSnapshot.docs.map((item, index) => {
          const data = item.data();

          return {
            name: data.name || item.id,
            language: data.language || "zh-CN",
            cards: Array.isArray(data.cards)
              ? data.cards.map((card: Partial<Card>) => ({
                  id: card.id || createId(),
                  front: card.front || "",
                  pinyin: card.pinyin || "",
                  japanese: card.japanese || "",
                  example: card.example || "",
                  exampleJapanese: card.exampleJapanese || "",
                  reviewCount: Number(card.reviewCount || 0),
                  correctCount: Number(card.correctCount || 0),
                  incorrectCount: Number(card.incorrectCount || 0),
                  normalIncorrectCount: card.normalIncorrectCount === undefined ? undefined : Number(card.normalIncorrectCount || 0),
                  quickIncorrectCount: card.quickIncorrectCount === undefined ? undefined : Number(card.quickIncorrectCount || 0),
                  correctStreak: Number(card.correctStreak || 0),
                  lastReviewedAt: Number(card.lastReviewedAt || 0),
                  ...(card.lastResult === "correct" || card.lastResult === "incorrect"
                    ? { lastResult: card.lastResult }
                    : {}),
                  ...(card.learningStatus
                    ? { learningStatus: card.learningStatus }
                    : {}),
                  nextReviewAt: card.nextReviewAt ?? null,
                }))
              : [],
            folderId: data.folderId ?? null,
            coverImageUrl: data.coverImageUrl || "",
            order: data.order ?? index,
          };
        });

        if (cancelled) return;
        setDecks(loadedDecks);

        if (loadedDecks.length > 0) {
          setCurrentDeck(loadedDecks[0].name);
        }

        const recordSnapshot = await getDocs(collection(db, "studyRecords"));

        const loadedRecords: StudyRecord[] = recordSnapshot.docs.map((item) => {
          const data = item.data();

          return {
            id: item.id,
            date: data.date || "",
            time: data.time || "",
            startedAt: Number(data.startedAt || 0),
            deckName: data.deckName || "",
            answered: Number(data.answered || 0),
            correct: Number(data.correct || 0),
            incorrect: Number(data.incorrect || 0),
            duration: Number(data.duration || 0),
            ...(data.analyticsMode === "normal" || data.analyticsMode === "quick" ? {analyticsMode:data.analyticsMode} : {}),
            ...(data.analyticsScope === "all" || data.analyticsScope === "mistakes" || data.analyticsScope === "other" ? {analyticsScope:data.analyticsScope} : {}),
            ...(typeof data.activeAnswerSeconds === "number" ? {activeAnswerSeconds:data.activeAnswerSeconds} : {}),
          };
        });

        loadedRecords.sort((a, b) => recordTimestamp(b)-recordTimestamp(a));
        if (!cancelled) setStudyRecords(loadedRecords);
      } catch (error) {
        console.error("Firestore読み込みエラー:", error);
        if (!cancelled) setLoadError(error instanceof Error ? error.message : String(error));
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    if (authReady && authUser) void loadData();
    else if (authReady) {
      setLoading(false);
      setLoadError("");
      setDecks([]);
      setFolders([]);
      setStudyRecords([]);
    }
    return () => { cancelled = true; };
  }, [authReady, authUser, loadAttempt]);

  useEffect(() => {
    answerLockRef.current = false;
  }, [studyIndex]);

  useEffect(() => {
    return () => {
      if (coverPreview) URL.revokeObjectURL(coverPreview);
    };
  }, [coverPreview]);

  useEffect(() => {
    const deck = decks.find((item) => item.name === currentDeck);
    if (!deck || !deckOpen) return;

    let savedLanguage = "";

    try {
      savedLanguage = localStorage.getItem(getDeckSpeechKey(deck.name)) || "";
    } catch {}

    const validLanguage = languageOptions.some(([code]) => code === savedLanguage);
    setSpeechLanguage(validLanguage ? savedLanguage : deck.language);
  }, [currentDeck, deckOpen, decks]);

  const changeSpeechLanguage = (value: string) => {
    setSpeechLanguage(value);

    try {
      localStorage.setItem(getDeckSpeechKey(currentDeck), value);
    } catch {}

    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  };


  const speakWord = (word: string) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;

    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(word);
    let rate = 0.8;

    try {
      const storedRate = Number(localStorage.getItem("anki-speech-rate") ?? "0.8");

      if (Number.isFinite(storedRate) && storedRate >= 0.5 && storedRate <= 2) {
        rate = storedRate;
      }
    } catch {}

    utterance.lang = speechLanguage || "zh-CN";
    utterance.rate = rate;
    window.speechSynthesis.speak(utterance);
  };

  useEffect(() => {
    if (!studyMode) return;

    const card = studyCards[studyIndex];
    if (!card) return;

    let autoReadEnabled = true;

    try {
      autoReadEnabled = localStorage.getItem("anki-auto-read") !== "false";
    } catch {}

    if (!autoReadEnabled) return;

    speakWord(card.front);

    return () => {
      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [studyMode, studyIndex, studyCards, speechLanguage]);

  // Firestoreはundefinedを保存できない。旧カードの任意フィールドを安全に除去する。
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

  const persistDeck = async (deck: Deck) => {
    await setDoc(doc(db, "decks", deck.name), stripUndefined(deck) as Deck);
  };

  const persistFolder = async (folder: Folder) => {
    await setDoc(doc(db, "folders", folder.id), folder);
  };

  const updateDeckState = (updatedDeck: Deck) => {
    setDecks((previous) =>
      previous.map((item) =>
        item.name === updatedDeck.name ? updatedDeck : item
      )
    );
  };

  // デッキ内重複検出用のヘルパー関数
  const getDuplicateCardGroups = (deckName: string | null): DuplicateCardGroup[] => {
    const map = new Map<string, { deckName: string; card: Card }[]>();

    for (const deck of decks.filter((item) => item.name === deckName)) {
      for (const card of deck.cards) {
        const key = (card.front ?? "").normalize("NFC").trim().replace(/\s+/g, " ").toLowerCase();
        if (!key) continue;

        if (!map.has(key)) {
          map.set(key, []);
        }
        map.get(key)!.push({ deckName: deck.name, card });
      }
    }

    const result: DuplicateCardGroup[] = [];
    for (const [key, items] of map.entries()) {
      if (items.length > 1) {
        result.push({ key, items });
      }
    }

    return result;
  };

  const persistDuplicateChange = async (deck: Deck, cards: Card[]) => {
    if (duplicateLock.current || deck.name !== duplicateDeckName) return;
    duplicateLock.current = true;
    setDuplicateBusy(true);
    try {
      const updatedDeck = { ...deck, cards };
      await persistDeck(updatedDeck);
      updateDeckState(updatedDeck);
      setEditingDuplicateCard(null);
    } catch (error) {
      console.error(error);
      alert("保存に失敗しました。もう一度お試しください。");
    } finally {
      duplicateLock.current = false;
      setDuplicateBusy(false);
    }
  };

  const deleteDuplicateCard = async (targetDeckName: string, cardId: string) => {
    const deck = decks.find((item) => item.name === targetDeckName);
    const card = deck?.cards.find((c) => c.id === cardId);
    if (!deck || !card || duplicateLock.current || targetDeckName !== duplicateDeckName) return;
    if (!confirm(`デッキ「${targetDeckName}」から「${card.front}」を削除しますか？`)) return;
    await persistDuplicateChange(deck, deck.cards.filter((c) => c.id !== cardId));
  };

  const saveDuplicateCardEdit = async (targetDeckName: string, updatedCard: Card) => {
    const deck = decks.find((item) => item.name === targetDeckName);
    if (!deck || !updatedCard.front.trim()) { alert("単語を入力してください。"); return; }
    await persistDuplicateChange(deck, deck.cards.map((c) => c.id === updatedCard.id ? {
      ...c, front: updatedCard.front.trim(), pinyin: updatedCard.pinyin,
      japanese: updatedCard.japanese, example: updatedCard.example,
      exampleJapanese: updatedCard.exampleJapanese,
    } : c));
  };

  const exactSignature = (card: Card) => JSON.stringify(
    [card.front, card.pinyin, card.japanese, card.example, card.exampleJapanese]
      .map((value) => (value ?? "").normalize("NFC").trim())
  );
  const getExactDuplicateIds = (deck: Deck) => {
    const keep = new Map<string, Card>();
    const remove = new Set<string>();
    const history = (c: Card) => Math.max(c.reviewCount ?? 0, (c.correctCount ?? 0) + (c.incorrectCount ?? 0));
    for (const card of deck.cards) {
      if (!card.front.trim()) continue;
      const key = exactSignature(card);
      const previous = keep.get(key);
      if (!previous) keep.set(key, card);
      else if (history(card) > history(previous) || (history(card) === history(previous) && (card.lastReviewedAt ?? 0) > (previous.lastReviewedAt ?? 0))) {
        remove.add(previous.id);
        keep.set(key, card);
      } else remove.add(card.id);
    }
    return remove;
  };
  const autoRemoveExactDuplicates = async () => {
    const deck = decks.find((item) => item.name === duplicateDeckName);
    if (!deck || duplicateLock.current) return;
    const remove = getExactDuplicateIds(deck);
    if (!remove.size) return;
    if (!confirm(`「${deck.name}」内の完全一致カード ${remove.size}枚を削除しますか？ 学習履歴の多いカードを優先して残します。`)) return;
    await persistDuplicateChange(deck, deck.cards.filter((c) => !remove.has(c.id)));
  };

  const autoRemoveSameFrontDuplicates = async () => {
    const deck = decks.find((item) => item.name === duplicateDeckName);
    if (!deck || duplicateLock.current) return;
    const groups = getDuplicateCardGroups(deck.name);
    const remove = new Set<string>();
    const history = (c: Card) => Math.max(c.reviewCount ?? 0, (c.correctCount ?? 0) + (c.incorrectCount ?? 0));
    for (const group of groups) {
      const sorted = group.items.map((item) => item.card).sort((a, b) =>
        history(b) - history(a) || (b.lastReviewedAt ?? 0) - (a.lastReviewedAt ?? 0));
      for (const card of sorted.slice(1)) remove.add(card.id);
    }
    if (!remove.size) return;
    if (!confirm(`「${deck.name}」の同じ単語を各1枚に整理します。${remove.size}枚を削除し、${deck.cards.length - remove.size}枚を残します。削除するカードの異なる意味・例文・学習履歴は失われます。実行しますか？`)) return;
    await persistDuplicateChange(deck, deck.cards.filter((card) => !remove.has(card.id)));
  };

  const moveFolderOrder = async (index: number, direction: "up" | "down") => {
    const targetIndex = direction === "up" ? index - 1 : index + 1;

    if (targetIndex < 0 || targetIndex >= folders.length) return;

    const newFolders = [...folders];
    const temp = newFolders[index];

    newFolders[index] = newFolders[targetIndex];
    newFolders[targetIndex] = temp;

    const updated = newFolders.map((folder, i) => ({
      ...folder,
      order: i,
    }));

    setFolders(updated);

    try {
      await Promise.all(updated.map((folder) => persistFolder(folder)));
    } catch (error) {
      console.error("フォルダ並び替え保存エラー:", error);
    }
  };

  const moveDeckOrder = async (
    folderDecks: Deck[],
    index: number,
    direction: "up" | "down"
  ) => {
    const targetIndex = direction === "up" ? index - 1 : index + 1;

    if (targetIndex < 0 || targetIndex >= folderDecks.length) return;

    const newFolderDecks = [...folderDecks];
    const temp = newFolderDecks[index];

    newFolderDecks[index] = newFolderDecks[targetIndex];
    newFolderDecks[targetIndex] = temp;

    const updatedDecks = decks.map((deck) => {
      const foundIndex = newFolderDecks.findIndex(
        (item) => item.name === deck.name
      );

      if (foundIndex !== -1) {
        return { ...deck, order: foundIndex };
      }

      return deck;
    });

    setDecks(updatedDecks);

    try {
      await Promise.all(
        newFolderDecks.map((deck, i) =>
          persistDeck({ ...deck, order: i })
        )
      );
    } catch (error) {
      console.error("デッキ並び替え保存エラー:", error);
    }
  };

  const selectCoverImage = (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const file = input.files?.[0] ?? null;

    if (!file) return;

    if (file.type && !file.type.startsWith("image/")) {
      alert("画像ファイルを選択してください。");
      input.value = "";
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      alert("元画像は10MB以下にしてください。");
      input.value = "";
      return;
    }

    setCoverFile(file);
    setCoverPreview(URL.createObjectURL(file));
    input.value = "";
  };

  const updateExistingDeckCover = async (
    event: ChangeEvent<HTMLInputElement>
  ) => {
    const input = event.currentTarget;
    const file = input.files?.item(0) ?? null;

    if (!file) return;

    if (file.type && !file.type.startsWith("image/")) {
      alert("画像ファイルを選択してください。");
      input.value = "";
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      alert("元画像は10MB以下にしてください。");
      input.value = "";
      return;
    }

    const deck = decks.find((item) => item.name === currentDeck);
    if (!deck) {
      input.value = "";
      alert("更新するデッキが見つかりませんでした。");
      return;
    }

    setUploadingCover(true);

    try {
      const coverImageUrl = await compressDeckCover(file);
      const updatedDeck: Deck = {
        ...deck,
        coverImageUrl,
      };

      await persistDeck(updatedDeck);
      updateDeckState(updatedDeck);
      setEditCoverPreview("");
      alert("デッキのアイコン画像を保存しました。");
    } catch (error) {
      console.error("デッキアイコン保存エラー:", error);
      alert(
        "写真を保存できませんでした。\n" +
          (error instanceof Error ? error.message : String(error))
      );
    } finally {
      input.value = "";
      setUploadingCover(false);
    }
  };

  const addDeck = async () => {
    const name = newDeckName.trim();

    if (!name) return alert(tx("alert.deckName"));

    if (decks.some((deck) => deck.name === name)) {
      return alert(tx("alert.deckDuplicate"));
    }

    setUploadingCover(true);

    try {
      let coverImageUrl = "";

      if (coverFile) {
        coverImageUrl = await compressDeckCover(coverFile);
      }

      const newDeck: Deck = {
        name,
        language: newDeckLanguage,
        cards: [],
        folderId: newDeckFolderId ?? (newDeckLanguage === "fr-FR" ? folders.find(f => ["フランス語", "🇫🇷 フランス語", "French", "Français"].includes(f.name.trim()))?.id ?? null : null),
        coverImageUrl,
        order: decks.length,
      };

      await runTransaction(db, async (transaction) => {
        const ref = doc(db, "decks", name);
        const existing = await transaction.get(ref);
        if (existing.exists()) throw new Error("同じ名前のデッキがFirebaseに存在します。上書きしません。");
        transaction.set(ref, newDeck);
      });

      setDecks((previous) => [...previous, newDeck]);
      setCurrentDeck(name);
      setNewDeckName("");
      setNewDeckFolderId(null);
      setCoverFile(null);
      setCoverPreview("");

      alert(tx("alert.deckCreated"));
    } catch (error) {
      console.error("デッキ作成エラー:", error);
      alert(tx("alert.deckSaveFailed") + "\n" + String(error));
    } finally {
      setUploadingCover(false);
    }
  };

  const deleteDeck = async (deckName: string) => {
    if (!confirm(tx("alert.deckDeleteConfirm").replace("{name}", deckName))) {
      return;
    }

    try {
      await deleteDoc(doc(db, "decks", deckName));

      const updated = decks.filter((deck) => deck.name !== deckName);
      setDecks(updated);

      if (currentDeck === deckName) {
        setCurrentDeck(updated[0]?.name || "");
        setDeckOpen(false);
      }
    } catch (error) {
      console.error(error);
      alert(tx("alert.deckDeleteFailed"));
    }
  };

  const addFolder = async () => {
    const name = newFolderName.trim();

    if (!name) return alert(tx("alert.folderName"));

    const folder: Folder = {
      id: createId(),
      name,
      order: folders.length,
    };

    try {
      await persistFolder(folder);
      setFolders((previous) => [...previous, folder]);
      setNewFolderName("");
      alert(tx("alert.folderCreated"));
    } catch (error) {
      console.error(error);
      alert(tx("alert.folderSaveFailed"));
    }
  };

  const deleteFolder = async (folderId: string) => {
    if (!confirm(tx("alert.folderDeleteConfirm"))) return;

    try {
      await deleteDoc(doc(db, "folders", folderId));

      setFolders((previous) =>
        previous.filter((folder) => folder.id !== folderId)
      );

      const updatedDecks = decks.map((deck) =>
        deck.folderId === folderId
          ? { ...deck, folderId: null }
          : deck
      );

      setDecks(updatedDecks);

      await Promise.all(updatedDecks.map((deck) => persistDeck(deck)));
    } catch (error) {
      console.error(error);
      alert(tx("alert.folderDeleteFailed"));
    }
  };

  const moveDeck = async (deckName: string, folderId: string | null) => {
    const deck = decks.find((item) => item.name === deckName);
    if (!deck) return;

    const updatedDeck = { ...deck, folderId };

    try {
      await persistDeck(updatedDeck);
      updateDeckState(updatedDeck);
    } catch (error) {
      console.error(error);
      alert(tx("alert.deckMoveFailed"));
    }
  };

  const importCSV = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    if (!file) return;

    event.currentTarget.value = "";

    const reader = new FileReader();

    reader.onload = async () => {
      try {
        const result = reader.result;

        if (typeof result !== "string") {
          return alert(tx("alert.csvReadFailed"));
        }

        // RFC 4180形式の引用符付きCSVを解析（例文中のカンマ・改行にも対応）。
        const parseCSV = (text: string): string[][] => {
          const rows: string[][] = [];
          let row: string[] = [];
          let cell = "";
          let quoted = false;
          const input = text.replace(/^\uFEFF/, "");
          for (let i = 0; i < input.length; i += 1) {
            const ch = input[i];
            if (ch === '"') {
              if (quoted && input[i + 1] === '"') { cell += '"'; i += 1; }
              else quoted = !quoted;
            } else if (ch === "," && !quoted) {
              row.push(cell); cell = "";
            } else if ((ch === "\n" || ch === "\r") && !quoted) {
              if (ch === "\r" && input[i + 1] === "\n") i += 1;
              row.push(cell); cell = "";
              if (row.some((value) => value.trim())) rows.push(row);
              row = [];
            } else {
              cell += ch;
            }
          }
          row.push(cell);
          if (row.some((value) => value.trim())) rows.push(row);
          return rows;
        };
        const parsedRows = parseCSV(result);
        if (parsedRows.length === 0) return alert(tx("alert.csvEmpty"));

        const importedCards: Card[] = [];
        for (const parts of parsedRows) {
          // 分析用CSVのヘッダーはカードとして読み込まない。
          const headerCells = parts.slice(0, 5).map((value) => value.trim().toLocaleLowerCase());
          const isEnglishHeader = headerCells[0] === "front" && headerCells[1] === "pinyin" && headerCells[2] === "japanese";
          const isJapaneseHeader = ["外国語単語", "外国語", "単語"].includes(parts[0]?.trim() ?? "")
            && ["国際発音記号・ハングル発音・ピンイン", "発音記号", "発音", "ipa・ハングル発音・ピンイン"].includes(parts[1]?.trim() ?? "")
            && ["日本語", "日本語訳", "意味"].includes(parts[2]?.trim() ?? "");
          if (isEnglishHeader || isJapaneseHeader) continue;
          const card: Card = {
            id: createId(),
            front: (parts[0] || "").trim(),
            pinyin: (parts[1] || "").trim(),
            japanese: (parts[2] || "").trim(),
            example: (parts[3] || "").trim(),
            exampleJapanese: (parts[4] || "").trim(),
            reviewCount: 0,
            correctCount: 0,
            incorrectCount: 0,
            normalIncorrectCount: 0,
            quickIncorrectCount: 0,
            correctStreak: 0,
            lastReviewedAt: 0,
            learningStatus: "unlearned",
            nextReviewAt: null,
          };
          if (card.front) importedCards.push(card);
        }

        if (importedCards.length === 0) {
          return alert(tx("alert.wordReadFailed"));
        }

        const deck = decks.find((item) => item.name === currentDeck);

        if (!deck) return alert(tx("alert.deckNotFound"));

        const updatedDeck: Deck = {
          ...deck,
          cards: [...deck.cards, ...importedCards],
        };

        await persistDeck(updatedDeck);
        updateDeckState(updatedDeck);

        alert(
          tx("alert.csvImported").replace(
            "{count}",
            String(importedCards.length)
          )
        );
      } catch (error) {
        console.error(error);
        alert("CSVエラー: " + String(error));
      }
    };

    reader.readAsText(file, "UTF-8");
  };

  const resetCardForm = () => {
    setShowCardForm(false);
    setEditingCardId(null);
    setCardFront("");
    setCardPinyin("");
    setCardJapanese("");
    setCardExample("");
    setCardExampleJapanese("");
  };

  const openAddCard = () => {
    setEditingCardId(null);
    setCardFront("");
    setCardPinyin("");
    setCardJapanese("");
    setCardExample("");
    setCardExampleJapanese("");
    setShowCardForm(true);
  };

  const openEditCard = (card: Card) => {
    setEditingCardId(card.id);
    setCardFront(card.front);
    setCardPinyin(card.pinyin);
    setCardJapanese(card.japanese);
    setCardExample(card.example);
    setCardExampleJapanese(card.exampleJapanese);
    setShowCardForm(true);
  };

  const saveCard = async () => {
    const front = cardFront.trim();

    if (!front) return alert(tx("alert.wordRequired"));

    const deck = decks.find((item) => item.name === currentDeck);

    if (!deck) return alert(tx("alert.currentDeckMissing"));

    let updatedCards: Card[];

    if (editingCardId) {
      updatedCards = deck.cards.map((card) =>
        card.id === editingCardId
          ? {
              ...card,
              front,
              pinyin: cardPinyin.trim(),
              japanese: cardJapanese.trim(),
              example: cardExample.trim(),
              exampleJapanese: cardExampleJapanese.trim(),
            }
          : card
      );
    } else {
      const duplicate = deck.cards.some(
        (card) =>
          card.front.trim().toLowerCase() === front.toLowerCase()
      );

      if (
        duplicate &&
        !confirm(
          tx("alert.duplicateWord").replace("{word}", front)
        )
      ) {
        return;
      }

      const newCard: Card = {
        id: createId(),
        front,
        pinyin: cardPinyin.trim(),
        japanese: cardJapanese.trim(),
        example: cardExample.trim(),
        exampleJapanese: cardExampleJapanese.trim(),
        reviewCount: 0,
        correctCount: 0,
        incorrectCount: 0,
        lastReviewedAt: 0,
        learningStatus: "unlearned",
        nextReviewAt: null,
      };

      updatedCards = [...deck.cards, newCard];
    }

    const updatedDeck: Deck = {
      ...deck,
      cards: updatedCards,
    };

    try {
      await persistDeck(updatedDeck);
      updateDeckState(updatedDeck);

      setStudyCards((previous) =>
        previous.map(
          (card) =>
            updatedCards.find((item) => item.id === card.id) || card
        )
      );

      resetCardForm();
    } catch (error) {
      console.error(error);
      alert(tx("alert.wordSaveFailed") + "\n" + String(error));
    }
  };

  const deleteCard = async (cardId: string) => {
    const deck = decks.find((item) => item.name === currentDeck);
    if (!deck) return;

    const card = deck.cards.find((item) => item.id === cardId);
    if (!card) return;

    if (
      !confirm(
        tx("alert.wordDeleteConfirm").replace("{word}", card.front)
      )
    ) {
      return;
    }

    const updatedDeck: Deck = {
      ...deck,
      cards: deck.cards.filter((item) => item.id !== cardId),
    };

    try {
      await persistDeck(updatedDeck);
      updateDeckState(updatedDeck);

      setStudyCards((previous) =>
        previous.filter((item) => item.id !== cardId)
      );
    } catch (error) {
      console.error(error);
      alert(tx("alert.wordDeleteFailed"));
    }
  };

  // 過去のカードにはモード別履歴がないため、旧履歴は「すべて」にのみ含めます。
  // 苦手克服の判定は既存の連続3回正解ルールを共通利用します。
  const getMistakeCards = (deck: Deck, scope: "all" | "normal" | "quick") =>
    deck.cards.filter((card) => {
      if ((card.correctStreak || 0) >= 3) return false;
      if (scope === "normal") return (card.normalIncorrectCount || 0) > 0;
      if (scope === "quick") return (card.quickIncorrectCount || 0) > 0;
      return (card.incorrectCount || 0) > 0 ||
        (card.normalIncorrectCount || 0) > 0 || (card.quickIncorrectCount || 0) > 0;
    });

  // 学習結果画面から、そのセッションで不正解だったカードを5列CSVで出力する。
  // 4択の誤答もanswerCard(false, ...)を通るため、通常学習・タイムアタックと同じように含まれる。
  // 同じカードを複数回間違えた場合は1行にまとめ、既存のCSV列順を維持する。
  const downloadCardsAsWeakCSV = (cards: Card[], deckName: string) => {
    const uniqueCards = Array.from(new Map(cards.map((card) => [card.id, card])).values());
    if (!uniqueCards.length) return alert("今回間違えた単語はありません。");
    const csvCell = (value: string | number | undefined) => `"${String(value ?? "").replace(/"/g, '""')}"`;
    const rows = uniqueCards.map((card) =>
      [card.front, card.pinyin, card.japanese, card.example, card.exampleJapanese]
        .map(csvCell).join(",")
    );
    const blob = new Blob(["\uFEFF", rows.join("\r\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${(deckName || "Anki").replace(/[\\/:*?"<>|]/g, "_")}-今回の苦手単語.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    // 一部ブラウザでダウンロード開始前にURLが破棄されるのを避ける。
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const downloadMistakesCSV = (deck: Deck, analysis: boolean, scope: "all" | "normal" | "quick" = "all") => {
    const mistakes = getMistakeCards(deck, scope);
    if (!mistakes.length) return alert("選択した条件に復習対象の苦手単語はありません。");
    const csvCell = (value: string | number) => `"${String(value).replace(/"/g, '""')}"`;
    // 学習用CSVは既存と同じ5列・ヘッダーなし。分析用にはモード別回数を追記。
    const rows = mistakes.map((card) => {
      const basic = [card.front, card.pinyin, card.japanese, card.example, card.exampleJapanese];
      const extra = analysis ? [card.incorrectCount || 0, card.correctCount || 0, card.reviewCount || 0, card.correctStreak || 0, card.lastReviewedAt ? new Date(card.lastReviewedAt).toISOString() : "", card.normalIncorrectCount ?? "", card.quickIncorrectCount ?? ""] : [];
      return [...basic, ...extra].map(csvCell).join(",");
    });
    if (analysis) rows.unshift(["front", "pinyin", "japanese", "example", "exampleJapanese", "incorrectCount", "correctCount", "reviewCount", "correctStreak", "lastReviewedAt", "normalIncorrectCount", "quickIncorrectCount"].map(csvCell).join(","));
    const blob = new Blob(["\uFEFF", rows.join("\r\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${deck.name.replace(/[\\/:*?"<>|]/g, "_")}-mistakes-${scope}-${analysis ? "analysis" : "study"}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const quickElapsedMs = () =>
    quickElapsedRef.current +
    (quickActiveStartedRef.current === null ? 0 : Date.now() - quickActiveStartedRef.current);

  const pauseChallenge = () => {
    if (quickModeRef.current === "normal" || quickPausedRef.current) return;
    const now = Date.now();
    if (quickDeadlineRef.current !== null) {
      quickRemainingRef.current = Math.max(0, quickDeadlineRef.current - now);
      quickDeadlineRef.current = null;
      setQuickRemainingMs(quickRemainingRef.current);
    }
    if (quickActiveStartedRef.current !== null) {
      quickElapsedRef.current += now - quickActiveStartedRef.current;
      quickActiveStartedRef.current = null;
    }
    quickPausedRef.current = true;
    setQuickPaused(true);
  };

  const resumeChallenge = () => {
    if (quickModeRef.current === "normal" || !quickPausedRef.current) return;
    quickActiveStartedRef.current = Date.now();
    if (quickModeRef.current !== "unlimited") {
      quickDeadlineRef.current = Date.now() + quickRemainingRef.current;
    }
    quickPausedRef.current = false;
    setQuickPaused(false);
    analyticsClock.current.last=Date.now();
  };

  useEffect(() => {
    if (!studyMode || activeChallengeMode === "normal") return;
    const tick = () => {
      if (quickPausedRef.current || finishLockRef.current) return;
      if (quickDeadlineRef.current !== null) {
        const remaining = Math.max(0, quickDeadlineRef.current - Date.now());
        setQuickRemainingMs(remaining);
        if (remaining === 0) void finishStudyRef.current();
      } else if (activeChallengeMode === "unlimited") {
        setQuickRemainingMs(quickElapsedMs());
      }
    };
    tick();
    const interval = window.setInterval(tick, 200);
    return () => window.clearInterval(interval);
  }, [studyMode, activeChallengeMode]);

  useEffect(()=>{
    if(!studyMode || showSummaryModal) return;
    const tick=()=>{if(!finishLockRef.current && studyStartRef.current!==null) setAnalyticsElapsed(activeChallengeMode==="normal"?(Date.now()-studyStartRef.current)/1000:quickElapsedMs()/1000);};
    const visibility=()=>{analyticsClock.current.last=Date.now();analyticsClock.current.visible=!document.hidden;};
    const id=window.setInterval(tick,500);document.addEventListener("visibilitychange",visibility);
    return ()=>{window.clearInterval(id);document.removeEventListener("visibilitychange",visibility);};
  },[studyMode,showSummaryModal,activeChallengeMode]);
  const startStudy = (mode: "normal" | "50" | "unlimited" = challengeMode) => {
    if (rewardBusyRef.current) return;
    if (!authReady || !auth.currentUser) {
      alert("XPを保存するため、ログイン状態を確認してから学習を開始してください。");
      return;
    }
    answerLockRef.current = false;
    setQuizFeedback(null);
    if (quizFeedbackTimerRef.current) {
      clearTimeout(quizFeedbackTimerRef.current);
      quizFeedbackTimerRef.current = null;
    }

    const deck = decks.find((item) => item.name === currentDeck);

    if (!deck || deck.cards.length === 0) {
      return alert(tx("alert.noWords"));
    }

    const filteredCards =
      studyStatusFilter === "all"
        ? deck.cards
        : studyStatusFilter === "mistakes"
          ? getMistakeCards(deck,"all")
        : deck.cards.filter(
            (card) =>
              (card.learningStatus ?? "unlearned") === studyStatusFilter
          );

    if (filteredCards.length === 0) {
      const filterLabel =
        studyStatusFilter === "unlearned"
          ? "未学習"
          : studyStatusFilter === "mistakes"
            ? "間違えた単語"
          : studyStatusFilter === "weak"
            ? "苦手"
            : studyStatusFilter === "vague"
              ? "うろ覚え"
              : "対象";
      alert(`${filterLabel}のカードはありません。`);
      return;
    }

    const prioritizedCards = prioritizeWeakCards(filteredCards);
    const selectedCards = prioritizedCards;

    finishLockRef.current = false;
    finishAfterAnswerRef.current = false;
    pendingQuizAnswerRef.current = null;
    lastStudyRecordRef.current = null;
    setFinishState("idle");
    setStudyRecordSaveStatus("idle");
    studyCountsRef.current = { correct: 0, incorrect: 0 };
    deckSaveErrorsRef.current = [];
    setRewardSaveStatus("skipped");
    setRewardSaveMessage("");
    setRewardEarnedXp(0);
    setRewardEarnedCoins(0);
    answerHistoryRef.current = [];
    quickModeRef.current = mode;
    setActiveChallengeMode(mode);
    const now = Date.now();
    const limitMs = mode === "50" ? 50000 : 0;
    quickRemainingRef.current = limitMs;
    quickDeadlineRef.current = limitMs ? now + limitMs : null;
    quickActiveStartedRef.current = now;
    quickElapsedRef.current = 0;
    quickPausedRef.current = false;
    setQuickPaused(false);
    setQuickRemainingMs(limitMs);
    setStudyCards(selectedCards);
    setStudyIndex(0);
    setShowAnswer(false);
    setStudyCorrect(0);
    setStudyIncorrect(0);
    studyStartRef.current = now;
    analyticsClock.current={last:now,active:0,scope:studyStatusFilter==="mistakes"||studyStatusFilter==="weak"?"mistakes":studyStatusFilter==="all"?"all":"other",visible:!document.hidden};
    setAnalyticsElapsed(0);
    sessionIdRef.current = createId();
    sessionUidRef.current = auth.currentUser.uid;
    retryRewardRef.current = null;
    setChallengeMode(mode);
    setShowSummaryModal(false);
    setSummaryData(null);
    setStudyMode(true);
  };

  // Start once on deliberate deck entry, never on summary close or data updates.
  useEffect(() => {
    if (!autoStartRef.current || !deckOpen || loading || !authReady || !authUser || loadError || studyMode || showSummaryModal) return;
    autoStartRef.current = false;
    const deck = decks.find(d => d.name === currentDeck);
    if (deck?.cards.length) startStudy("50");
  });

  const saveStudyRecord = async (
    correctCount: number,
    incorrectCount: number
  ) => {
    const studyStartTime = studyStartRef.current;
    const studySessionId = sessionIdRef.current;
    if (studyStartTime === null || studySessionId === null) return;

    const answered = correctCount + incorrectCount;
    if (answered === 0) { setStudyRecordSaveStatus("empty"); return; }

    const now = Date.now();
    const dateObject = new Date(now);

    const date = [
      dateObject.getFullYear(),
      String(dateObject.getMonth() + 1).padStart(2, "0"),
      String(dateObject.getDate()).padStart(2, "0"),
    ].join("-");

    const time = dateObject.toLocaleTimeString(language, {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });

    const record: StudyRecord = {
      id: studySessionId,
      date,
      time,
      startedAt: studyStartTime,
      deckName: currentDeck,
      answered,
      analyticsMode: quickModeRef.current === "normal" ? "normal" : "quick",
      analyticsScope: analyticsClock.current.scope,
      activeAnswerSeconds: analyticsClock.current.active,
      correct: correctCount,
      incorrect: incorrectCount,
      duration: quickModeRef.current === "normal"
        ? Math.max(0, Math.floor((now - studyStartTime) / 1000))
        : Math.max(0, Math.floor(quickElapsedMs() / 1000)),
    };

    // 先に画面上の学習データへ反映する（保存待ちで記録が消えたように見せない）
    lastStudyRecordRef.current = record;
    setStudyRecordSaveStatus("saving");
    setStudyRecords((previous) =>
      [record, ...previous.filter((item) => item.id !== record.id)].sort(
        (a, b) => recordTimestamp(b)-recordTimestamp(a)
      )
    );
    const ok = await withTimeout(setDoc(doc(db, "studyRecords", record.id), stripUndefined(record) as StudyRecord), 10000);
    if (ok) {
      setStudyRecordSaveStatus("saved");
    } else {
      console.error("学習記録保存エラーまたはタイムアウト");
      // ローカル反映は残し、結果画面から再保存できるようにする（alertで処理を止めない）
      setStudyRecordSaveStatus("failed");
    }
  };

  const retrySaveStudyRecord = async () => {
    const record = lastStudyRecordRef.current;
    if (!record) return;
    setStudyRecordSaveStatus("saving");
    const okRetry = await withTimeout(setDoc(doc(db, "studyRecords", record.id), stripUndefined(record) as StudyRecord), 10000);
    setStudyRecordSaveStatus(okRetry ? "saved" : "failed");
  };

  const finishStudy = async () => {
    if (finishLockRef.current) return;
    finishLockRef.current = true;
    setFinishState("saving");
    try { await finishStudyInner(); setFinishState("saved"); }
    catch (error) {
      console.error("学習終了処理エラー:", error);
      setFinishState("failed");
      // 何が失敗しても結果画面は必ず出す（ボタンが無反応に見える状態を作らない）
      const { correct: c, incorrect: i } = studyCountsRef.current;
      const t = c + i;
      setSummaryData((prev) => prev ?? {
        total: t, correct: c, incorrect: i,
        rate: t > 0 ? ((c / t) * 100).toFixed(1) : "0.0",
        durationSec: 0, missed: [], remembered: [],
      });
      setShowSummaryModal(true);
    }
  };

  const finishStudyInner = async () => {
    if (quickActiveStartedRef.current !== null) {
      quickElapsedRef.current += Date.now() - quickActiveStartedRef.current;
      quickActiveStartedRef.current = null;
    }
    quickDeadlineRef.current = null;
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }

    await withTimeout(deckSaveQueueRef.current, 5000);

    // Reactのstate反映を待たず、最後の回答まで確実に集計する。
    const { correct: finalCorrect, incorrect: finalIncorrect } = studyCountsRef.current;
    const total = finalCorrect + finalIncorrect;

    const rate =
      total > 0
        ? ((finalCorrect / total) * 100).toFixed(1)
        : "0.0";

    const studyStartTime = studyStartRef.current;
    const studySessionId = sessionIdRef.current;
    const sessionUid = sessionUidRef.current;
    const durationSec = quickModeRef.current === "normal"
      ? (studyStartTime ? Math.max(0, Math.floor((Date.now() - studyStartTime) / 1000)) : 0)
      : Math.max(0, Math.floor(quickElapsedMs() / 1000));

    // 結果画面を先に出す（保存の完了を待たない）。保存状態は結果画面に表示され続ける。
    {
      const earlyMissed = Array.from(new Map(answerHistoryRef.current.filter((e) => !e.correct).map((e) => [e.card.id, e.card] as const)).values());
      const earlyRemembered = Array.from(new Map(answerHistoryRef.current.filter((e) => e.correct).map((e) => [e.card.id, e.card] as const)).values());
      setSummaryData({ total, correct: finalCorrect, incorrect: finalIncorrect, rate, durationSec, missed: earlyMissed, remembered: earlyRemembered });
      setShowSummaryModal(true);
    }
    await saveStudyRecord(finalCorrect, finalIncorrect);
    // Anki Lifeへの報酬連携
const saveReward = async () => {
if (rewardBusyRef.current) return;
rewardBusyRef.current = true;
setRewardBusy(true);
try {
if (sessionUid && auth.currentUser?.uid === sessionUid && studySessionId && total > 0) {
  try {
    const now = new Date();
    const today = [
      now.getFullYear(),
      String(now.getMonth() + 1).padStart(2, "0"),
      String(now.getDate()).padStart(2, "0"),
    ].join("-");

    const lifeStateRef = doc(
      db,
      "users",
      sessionUid,
      "ankiLife",
      "state"
    );

    const rewardEventRef = doc(
      db,
      "users",
      sessionUid,
      "ankiLife",
      "state",
      "rewardEvents",
      studySessionId
    );

    const rewardResult = await runTransaction(db, async (transaction) => {
      const eventSnapshot = await transaction.get(rewardEventRef);

      // 同じ学習セッションの二重付与を防止
      if (eventSnapshot.exists()) return { alreadyGranted: true, xp: Number(eventSnapshot.data()?.xp || 0), coins: Number(eventSnapshot.data()?.coins || 0) };

      const stateSnapshot = await transaction.get(lifeStateRef);
      const saved = stateSnapshot.exists()
        ? stateSnapshot.data()
        : {};

      const previousCoins = Number(saved.coins || 0);
      const previousXp = Number(saved.xp || 0);
      const previousSessions = Number(saved.totalSessions || 0);
      const previousCards = Number(saved.totalCards || 0);

      const sameDay = saved.lastStudyDate === today;
      const sessionsToday = sameDay
        ? Number(saved.sessionsToday || 0)
        : 0;

      // 何度も戻ってきたことを評価する
      const returnBonus = sessionsToday >= 1 ? 20 : 0;
      const earnedCoins = total * 5 + returnBonus;
      const earnedXp = total * 10;

      const nextXp = previousXp + earnedXp;

      transaction.set(
        lifeStateRef,
        {
          coins: previousCoins + earnedCoins,
          xp: nextXp,
          petName: saved.petName || "まめ",
          petLevel: Math.floor(nextXp / 100) + 1,
          islandLevel: Math.floor(nextXp / 500) + 1,
          totalSessions: previousSessions + 1,
          totalCards: previousCards + total,
          lastStudyDate: today,
          sessionsToday: sessionsToday + 1,
          rewards: Array.isArray(saved.rewards) ? saved.rewards : [],
          items: Array.isArray(saved.items) ? saved.items : [],
          updatedAt: Date.now(),
        },
        { merge: true }
      );

      transaction.set(rewardEventRef, {
        sessionId: studySessionId,
        deckName: currentDeck,
        answered: total,
        correct: finalCorrect,
        incorrect: finalIncorrect,
        coins: earnedCoins,
        xp: earnedXp,
        returnBonus,
        mode: quickModeRef.current,
        durationSec,
        // 回答順を保持。未回答カードは記録しない。
        cards: answerHistoryRef.current.map(({ card, correct }, index) => ({
          order: index + 1,
          cardId: String(card.id ?? ""),
          front: String(card.front ?? ""),
          pinyin: String(card.pinyin ?? ""),
          japanese: String(card.japanese ?? ""),
          example: String(card.example ?? ""),
          exampleJapanese: String(card.exampleJapanese ?? ""),
          correct,
        })),
        createdAt: Date.now(),
      });
      return { alreadyGranted: false, xp: earnedXp, coins: earnedCoins };
    });
    setRewardSaveStatus("success");
    setRewardEarnedXp(rewardResult.xp);
    setRewardEarnedCoins(rewardResult.coins);
    setRewardSaveMessage(rewardResult.alreadyGranted ? "この学習のXP・コインは付与済みです（二重付与なし）。" : "XP・コインを保存しました。");
  } catch (error) {
    console.error("Anki Life報酬付与エラー:", error);
    setRewardSaveStatus("failed");
    setRewardSaveMessage(`XP・コインの保存に失敗しました。Firebaseの認証・Firestoreルール・通信を確認してください。詳細: ${error instanceof Error ? error.message : String(error)}`);
  }
} else if (total > 0) {
  setRewardSaveStatus("failed");
  setRewardSaveMessage("学習開始時と同じアカウントでログインして再保存してください。セッションIDがない場合は新しい学習を開始してください。");
}
 } finally {
  rewardBusyRef.current = false;
  setRewardBusy(false);
 }
};
retryRewardRef.current = saveReward;
await withTimeout(saveReward(), 15000);
if (deckSaveErrorsRef.current.length > 0) {
  setRewardSaveMessage((previous) => `${previous} カード保存にも失敗しました: ${deckSaveErrorsRef.current[0]}`);
}

    // 4択・通常学習・タイムアタックを問わず、answerCardで不正解になったカードを
    // セッションの苦手単語として集計する。同じカードを複数回間違えた場合は1件にまとめる。
    const sessionMissedCards = Array.from(
      new Map(
        answerHistoryRef.current
          .filter((entry) => !entry.correct)
          .map((entry) => [entry.card.id, entry.card] as const)
      ).values()
    );
    const sessionRememberedCards = Array.from(
      new Map(
        answerHistoryRef.current
          .filter((entry) => entry.correct)
          .map((entry) => [entry.card.id, entry.card] as const)
      ).values()
    );

    setSummaryData({
      total,
      correct: finalCorrect,
      incorrect: finalIncorrect,
      rate,
      durationSec,
      missed: sessionMissedCards,
      remembered: sessionRememberedCards,
    });

    setShowSummaryModal(true);
  };

  finishStudyRef.current = finishStudy;

  const restartStudy = (mode: "normal" | "50" | "unlimited") => {
    if (rewardBusyRef.current || !showSummaryModal) return;
    if (rewardSaveStatus === "failed" && !confirm("XPが未保存です。再保存せずに次の学習を開始しますか？")) return;
    startStudy(mode);
  };

  const closeSummaryModal = () => {
    if (rewardBusyRef.current) return;
    if (rewardSaveStatus === "failed" && !confirm("XPが未保存です。結果画面を閉じると再保存できなくなります。閉じますか？")) return;
    quickDeadlineRef.current = null;
    quickActiveStartedRef.current = null;
    quickModeRef.current = "normal";
    setActiveChallengeMode("normal");
    setShowSummaryModal(false);
    setSummaryData(null);
    setStudyMode(false);
    setShowAnswer(false);
    setStudyCards([]);
    setStudyIndex(0);
    setStudyCorrect(0);
    setStudyIncorrect(0);
    studyStartRef.current = null;
    sessionIdRef.current = null;
    sessionUidRef.current = null;
    retryRewardRef.current = null;
    resetCardForm();
  };

  const updateLearningStatus = async (
    cardId: string,
    status: LearningStatus
  ) => {
    const deck = decks.find((item) => item.name === currentDeck);
    if (!deck) return;

    const selectedStatus = statusOptions.find(
      (item) => item.value === status
    );

    const nextReviewAt = selectedStatus
      ? Date.now() + selectedStatus.days * 24 * 60 * 60 * 1000
      : null;

    const updatedCards = deck.cards.map((card) =>
      card.id === cardId
        ? { ...card, learningStatus: status, nextReviewAt }
        : card
    );

    const updatedDeck: Deck = {
      ...deck,
      cards: updatedCards,
    };

    updateDeckState(updatedDeck);

    setStudyCards((previous) =>
      previous.map((card) =>
        card.id === cardId
          ? { ...card, learningStatus: status, nextReviewAt }
          : card
      )
    );

    try {
      await persistDeck(updatedDeck);
    } catch (error) {
      console.error("暗記レベル保存エラー:", error);
      alert("暗記レベルを保存できませんでした。\n" + String(error));
    }
  };

  const deleteCurrentStudyCard = async () => {
    const card = studyCards[studyIndex];
    if (!card) return;

    if (
      !confirm(
        `「${card.front}」を削除しますか？\nこのカードはデッキからも削除されます。`
      )
    ) {
      return;
    }

    const deck = decks.find((item) => item.name === currentDeck);
    if (!deck) return;

    const updatedDeck: Deck = {
      ...deck,
      cards: deck.cards.filter((item) => item.id !== card.id),
    };

    const updatedStudyCards = studyCards.filter(
      (item) => item.id !== card.id
    );

    try {
      await persistDeck(updatedDeck);
      updateDeckState(updatedDeck);

      setStudyCards(updatedStudyCards);
      setShowAnswer(false);
      resetCardForm();

      if (updatedStudyCards.length === 0) {
        await finishStudy();
        return;
      }

      if (studyIndex >= updatedStudyCards.length) {
        setStudyIndex(updatedStudyCards.length - 1);
      }
    } catch (error) {
      console.error(error);
      alert("カードの削除に失敗しました。\n" + String(error));
    }
  };

  const answerCard = (
    correct: boolean,
    learningStatus?: LearningStatus,
    reviewDays?: number
  ) => {
    if (answerLockRef.current || finishLockRef.current || quickPausedRef.current) return;
    if (quickDeadlineRef.current !== null && Date.now() >= quickDeadlineRef.current) {
      void finishStudyRef.current();
      return;
    }

    const currentCard = studyCards[studyIndex];
    if (!currentCard) return;

    answerLockRef.current = true;
    setQuizFeedback(null);
    if (quizFeedbackTimerRef.current) {
      clearTimeout(quizFeedbackTimerRef.current);
      quizFeedbackTimerRef.current = null;
    }

    const analyticsNow=Date.now();
    if(analyticsClock.current.visible) analyticsClock.current.active+=Math.min(60,Math.max(0,(analyticsNow-analyticsClock.current.last)/1000));
    analyticsClock.current.last=analyticsNow;
    answerHistoryRef.current.push({ card: currentCard, correct });

    const nextCorrect = studyCountsRef.current.correct + (correct ? 1 : 0);
    const nextIncorrect = studyCountsRef.current.incorrect + (correct ? 0 : 1);
    studyCountsRef.current = { correct: nextCorrect, incorrect: nextIncorrect };

    setStudyCorrect(nextCorrect);
    setStudyIncorrect(nextIncorrect);

    const now = Date.now();

    const updatedCard: Card = {
      ...currentCard,
      reviewCount: (currentCard.reviewCount || 0) + 1,
      correctCount:
        (currentCard.correctCount || 0) + (correct ? 1 : 0),
      incorrectCount:
        (currentCard.incorrectCount || 0) + (correct ? 0 : 1),
      normalIncorrectCount: (currentCard.normalIncorrectCount || 0) + (!correct && quickModeRef.current === "normal" ? 1 : 0),
      quickIncorrectCount: (currentCard.quickIncorrectCount || 0) + (!correct && quickModeRef.current !== "normal" ? 1 : 0),
      correctStreak: correct ? (currentCard.correctStreak || 0) + 1 : 0,
      lastReviewedAt: now,
      lastResult: correct ? "correct" : "incorrect",
      learningStatus: learningStatus ?? currentCard.learningStatus,
      nextReviewAt:
        reviewDays !== undefined
          ? now + reviewDays * 24 * 60 * 60 * 1000
          : currentCard.nextReviewAt ?? null,
    };

    const updatedStudyCards = studyCards.map((card, index) =>
      index === studyIndex ? updatedCard : card
    );

    setStudyCards(updatedStudyCards);

    const deck = decks.find((item) => item.name === currentDeck);

    if (deck) {
      const updatedDeck: Deck = {
        ...deck,
        cards: deck.cards.map((card) =>
          card.id === updatedCard.id ? updatedCard : card
        ),
      };

      updateDeckState(updatedDeck);

      const saveVersion = ++deckSaveVersionRef.current;
      deckSaveQueueRef.current = deckSaveQueueRef.current.then(
        async () => {
          // 新しい回答の保存が後に控えている場合、古いスナップショットの全件書き込みは省略する
          // （2,000語超のデッキでは回答ごとの全件書き込みが詰まり、終了処理が止まって見えるため）
          if (saveVersion !== deckSaveVersionRef.current) return;
          try {
            await persistDeck(updatedDeck);
          } catch (error) {
            console.error("カード学習記録保存エラー:", error);
            deckSaveErrorsRef.current.push(error instanceof Error ? error.message : String(error));
          }
        }
      );
    }

    if (studyIndex < updatedStudyCards.length - 1) {
      setStudyIndex((previous) => previous + 1);
      setShowAnswer(false);
      return;
    }

    void (async () => {
      await withTimeout(deckSaveQueueRef.current, 5000);
      await finishStudy();
    })();
  };

  const currentCard = studyCards[studyIndex];

  const handleQuitStudy = () => {
    if (finishLockRef.current) return;
    // 4択のフィードバック表示中（700ms）に押された場合、その回答を捨てない。
    // タイマーを止めず、回答を集計してから終了する（以前はタイマー破棄で回答が消え、
    // 回答0件扱いになって学習記録が保存されなかった）。
    if (quizFeedbackTimerRef.current && pendingQuizAnswerRef.current) {
      finishAfterAnswerRef.current = true;
      setFinishState("saving");
      return;
    }
    if (quizFeedbackTimerRef.current) {
      clearTimeout(quizFeedbackTimerRef.current);
      quizFeedbackTimerRef.current = null;
    }
    setQuizFeedback(null);
    void finishStudyRef.current();
  };

  if (authReady && !authUser) {
    return (
      <main style={{ maxWidth: 600, margin: "40px auto", padding: 24 }}>
        <h2>ログインが必要です</h2>
        <p>デッキは削除されていません。この端末でアプリのログイン操作を行ってください。</p>
        <p>ログイン後に一覧を再読み込みしてください。</p>
        <button style={primaryButtonStyle} onClick={() => window.location.reload()}>再読み込み</button>
      </main>
    );
  }

  if (loadError && !loading) {
    return (
      <main style={{ maxWidth: 600, margin: "40px auto", padding: 24 }}>
        <h2>データを読み込めませんでした</h2>
        <p>既存データは初期化していません。通信とログイン状態を確認してください。</p>
        <p style={{ overflowWrap: "anywhere" }}>{loadError}</p>
        <button style={primaryButtonStyle} onClick={() => { setLoading(true); setLoadAttempt(n => n + 1); }}>再試行</button>
      </main>
    );
  }

  if (!authReady || loading) {
    return (
      <main
        style={{
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          background: "#FBFBFD",
          color: "#8E8E93",
        }}
      >
        データを読み込んでいます…
      </main>
    );
  }

  if (showSummaryModal && summaryData) {
    const summary = summaryData;
    return (
      <main style={{ minHeight: "100vh", background: "#FBFBFD", padding: "32px 16px", fontFamily: "sans-serif", color: "#1D1D1F" }}>
        <section style={{ maxWidth: 680, margin: "0 auto", padding: 24, background: "white", borderRadius: 20, border: "1px solid #E5E5EA" }}>
          <div style={{ fontSize: 13, color: "#456B55", fontWeight: 700, letterSpacing: 1 }}>STUDY RESULTS</div>
          <h1 style={{ margin: "8px 0 4px", fontSize: 26 }}>学習お疲れ様でした！</h1>
          <p style={{ color: "#777", marginTop: 0 }}>結果は「デッキ一覧に戻る」を押すまで表示されます。</p>
          <div style={{ padding: 20, borderRadius: 16, background: "#F1F5F1", textAlign: "center", margin: "20px 0" }}>
            <div style={{ fontSize: 13, color: "#456B55" }}>正答率</div>
            <strong style={{ fontSize: 48, color: "#345640", fontVariantNumeric: "tabular-nums" }}>{summary.rate}%</strong>
            <div style={{ height: 9, background: "#DCE6DD", borderRadius: 9, overflow: "hidden", marginTop: 12 }}>
              <div style={{ width: `${summary.rate}%`, height: "100%", background: "#456B55" }} />
            </div>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 12 }}>
            {[
              ["回答数", `${summary.total} 問`],
              ["正解", `${summary.correct} 問`],
              ["間違えた", `${summary.incorrect} 問`],
              ["学習時間", `${summary.durationSec} 秒`],
            ].map(([label, value]) => (
              <div key={label} style={{ padding: 16, border: "1px solid #E5E5EA", borderRadius: 12 }}>
                <div style={{ color: "#777", fontSize: 13 }}>{label}</div>
                <strong style={{ fontSize: 23 }}>{value}</strong>
              </div>
            ))}
          </div>
          <div style={{ marginTop: 18, padding: 16, borderRadius: 12, background: "#F1F5F1", border: "1px solid #C9DCCC" }}>
            <div style={{ color: "#456B55", fontSize: 13, fontWeight: 700 }}>今回のタイムアタック・学習で獲得したXP</div>
            <strong style={{ display: "block", marginTop: 5, fontSize: 30, color: "#345640" }}>
              {rewardSaveStatus === "success" ? `+${rewardEarnedXp} XP` : rewardSaveStatus === "failed" ? `獲得予定 +${summary.total * 10} XP（未保存）` : "+0 XP"}
            </strong>
            <div style={{ fontSize: 12, color: "#66766A", marginTop: 4 }}>
              {rewardSaveStatus === "success" ? `反映済み / +${rewardEarnedCoins} コイン` : rewardSaveStatus === "failed" ? "Firebaseへの保存に失敗したため、まだ加算されていません" : "報酬なし"}
            </div>
          </div>
          <div role="status" style={{ marginTop: 12, padding: 14, borderRadius: 12, background: studyRecordSaveStatus === "saved" ? "#F1F5F1" : studyRecordSaveStatus === "empty" ? "#F7F7F2" : "#FFF1EE", border: `1px solid ${studyRecordSaveStatus === "saved" ? "#C9DCCC" : "#F0C6BD"}` }}>
            <strong>{studyRecordSaveStatus === "saved" ? "✓ 学習データに保存しました" : studyRecordSaveStatus === "saving" ? "学習データを保存中…" : studyRecordSaveStatus === "empty" ? "回答が0件のため、学習記録は作られていません" : "⚠️ 学習データの保存に失敗しました"}</strong>
            {studyRecordSaveStatus === "failed" && <div style={{ marginTop: 8 }}><button type="button" onClick={() => void retrySaveStudyRecord()} style={{ ...primaryButtonStyle, padding: "12px 16px" }}>学習データを再保存</button></div>}
          </div>
          <div role="status" style={{ marginTop: 12, padding: 14, borderRadius: 12, background: rewardSaveStatus === "success" ? "#F1F5F1" : "#FFF1EE", border: `1px solid ${rewardSaveStatus === "success" ? "#C9DCCC" : "#F0C6BD"}` }}>
            <strong>{rewardSaveStatus === "success" ? `⭐ +${rewardEarnedXp} XP / 🪙 +${rewardEarnedCoins} コイン` : rewardSaveStatus === "failed" ? "⚠️ XP・コインの保存に失敗" : "報酬なし"}</strong>
            <div style={{ marginTop: 5, fontSize: 13, whiteSpace: "pre-wrap" }}>{rewardSaveMessage || "回答数が0件のため報酬はありません。"}</div>
          </div>
          {rewardSaveStatus === "failed" && <button type="button" disabled={rewardBusy} onClick={() => void retryRewardRef.current?.()} style={{ ...primaryButtonStyle, marginTop: 12 }}>{rewardBusy ? "保存中…" : "XP・コインを再保存"}</button>}
          <h2 style={{ marginTop: 28, fontSize: 19 }}>間違えた単語 ({summary.missed.length}件)</h2>
          {summary.missed.length === 0 ? (
            <p style={{ color: "#456B55" }}>今回間違えた単語はありません！</p>
          ) : (
            <>
              <div style={{ maxHeight: 320, overflowY: "auto", border: "1px solid #E5E5EA", borderRadius: 12 }}>
                {summary.missed.map((card, index) => (
                  <div key={`${card.id}-${index}`} style={{ padding: "12px 14px", borderBottom: index === summary.missed.length - 1 ? "none" : "1px solid #EEE" }}>
                    <strong>{card.front}</strong>
                    {card.pinyin && <span style={{ marginLeft: 10, color: "#777", fontSize: 13 }}>{card.pinyin}</span>}
                    <div style={{ marginTop: 4 }}>{card.japanese}</div>
                    {card.example && <div style={{ marginTop: 6, color: "#777", fontSize: 13 }}>{card.example}</div>}
                    {card.exampleJapanese && <div style={{ color: "#777", fontSize: 13 }}>{card.exampleJapanese}</div>}
                  </div>
                ))}
              </div>
              <button type="button" onClick={() => downloadCardsAsWeakCSV(summary.missed, currentDeck)} style={{ ...secondaryButtonStyle, width: "100%", marginTop: 10 }}>
                苦手CSVをエクスポート（{new Set(summary.missed.map((card) => card.id)).size}語）
              </button>
              <p style={{ margin: "6px 0 0", color: "#777", fontSize: 11 }}>4択を含む今回の不正解単語のみ・既存の5列CSV形式・ヘッダーなし</p>
            </>
          )}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 10, marginTop: 24 }}>
            <button type="button" disabled={rewardBusy} onClick={() => restartStudy("50")} style={primaryButtonStyle}>⚡ 次の50秒</button>
            <button type="button" disabled={rewardBusy} onClick={() => restartStudy("unlimited")} style={secondaryButtonStyle}>∞ 無制限チャレンジ</button>
            <button type="button" disabled={rewardBusy} onClick={() => restartStudy("normal")} style={{...secondaryButtonStyle, gridColumn:"1 / -1"}}>通常学習</button>
          </div>
          <button type="button" onClick={closeSummaryModal} style={{ ...primaryButtonStyle, width: "100%", marginTop: 24, padding: 15 }}>
            デッキ詳細に戻る
          </button>
        </section>
      </main>
    );
  }

  if (studyMode) {
    if (!currentCard) return null;

    const currentAnswered = studyCorrect + studyIncorrect;
    const remainingCards=Math.max(0,studyCards.length-currentAnswered);
    const historySpeed=timeSpeed(timeRecords(studyRecords,currentDeck,activeChallengeMode==="normal"?"normal":"quick",timePeriod,analyticsClock.current.scope==="mistakes"?"mistakes":undefined)) ?? timeSpeed(timeRecords(studyRecords,currentDeck,"all",timePeriod,analyticsClock.current.scope==="mistakes"?"mistakes":undefined));
    const liveSpeed=currentAnswered>=5 && analyticsClock.current.active>0 ? analyticsClock.current.active/currentAnswered : historySpeed;
    // 4択の出題・選択肢には「外国語(front)」と「日本語(japanese)」だけを使用する。
    // pinyin はIPA/ピンイン/ハングル発音の補助情報なので、クイズの選択肢には絶対に使用しない。
    const quizPrompt = quizDirection === "foreign-to-japanese"
      ? String(currentCard.front ?? "")
      : String(currentCard.japanese ?? "");
    const quizCorrectAnswer = quizDirection === "foreign-to-japanese"
      ? String(currentCard.japanese ?? "")
      : String(currentCard.front ?? "");
    const quizChoiceField: "japanese" | "front" = quizDirection === "foreign-to-japanese" ? "japanese" : "front";
    const quizOptions = (() => {
      const seen = new Set<string>();
      const sourceCards = decks.find((deck) => deck.name === currentDeck)?.cards ?? studyCards;
      // 必ず指定フィールドだけを読む。card.pinyin や他の列へのフォールバックは禁止。
      const pool = sourceCards
        .map((card) => String(card[quizChoiceField] ?? "").trim())
        .filter((value) => value.length > 0);
      const unique = pool.filter((value) => {
        const key = value.normalize("NFC").toLocaleLowerCase();
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
      const stableHash = (value: string, multiplier: number, seed: number) =>
        Array.from(`${currentCard.id}:${studyIndex}:${value}`).reduce(
          (n, ch) => (n * multiplier + ch.charCodeAt(0)) >>> 0,
          seed
        );
      const others = unique
        .filter((value) => value !== quizCorrectAnswer)
        .sort((a, b) => stableHash(a, 31, 7) - stableHash(b, 31, 7))
        .slice(0, 3);
      return [quizCorrectAnswer, ...others].filter(Boolean).sort(
        (a, b) => stableHash(a, 33, 11) - stableHash(b, 33, 11)
      );
    })();
    return (
      <main
        style={{
          minHeight: "100vh",
          background: "#FBFBFD",
          color: "#1D1D1F",
          display: "flex",
          justifyContent: "center",
          alignItems: "flex-start",
          padding: "30px 16px",
          boxSizing: "border-box",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            width: "100%",
            maxWidth: "620px",
            background: "#FFFFFF",
            border: "1px solid #E5E5EA",
            borderRadius: "20px",
            padding: "24px",
            boxSizing: "border-box",
          }}
        >
          <section style={timeBox}><strong>学習の進み具合</strong><p>実測経過 {Math.floor(analyticsElapsed)}秒 ／ {currentAnswered}回答 ／ 残り{remainingCards}語</p><progress style={{width:"100%"}} value={currentAnswered} max={Math.max(1,studyCards.length)}/><p>残り1周の推定：{timeFormat(estimateTime(liveSpeed,remainingCards))}</p>{activeChallengeMode==="50"||activeChallengeMode==="100"?<small>タイマー終了時には途中でも学習が終了します。</small>:null}</section>
          {activeChallengeMode !== "normal" && (
            <div style={{ textAlign: "center", marginBottom: 18 }}>
              <div style={{ fontSize: 13, color: "#718675", fontWeight: 700 }}>QUICK CHALLENGE</div>
              <div aria-live="off" style={{ fontSize: 36, fontVariantNumeric: "tabular-nums", fontWeight: 750, margin: "8px 0" }}>
                {Math.floor((activeChallengeMode === "unlimited" ? Math.floor(quickRemainingMs / 1000) : Math.ceil(quickRemainingMs / 1000)) / 60).toString().padStart(2, "0")}:
                {((activeChallengeMode === "unlimited" ? Math.floor(quickRemainingMs / 1000) : Math.ceil(quickRemainingMs / 1000)) % 60).toString().padStart(2, "0")}
              </div>
              <button type="button" style={secondaryButtonStyle} onClick={quickPaused ? resumeChallenge : pauseChallenge}>
                {quickPaused ? "▶ 再開" : "Ⅱ 一時停止"}
              </button>
              {quickPaused && <p style={{ color: "#718675" }}>一時停止中です</p>}
            </div>
          )}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "20px",
            }}
          >
            <button
              type="button"
              onClick={handleQuitStudy}
              disabled={finishState === "saving"}
              aria-label="学習を終了して保存する"
              style={{
                border: "none",
                background: finishState === "saving" ? "#8E8E93" : "#1D1D1F",
                borderRadius: "12px",
                padding: "14px 20px",
                minHeight: "48px",
                minWidth: "150px",
                color: "#FFFFFF",
                fontSize: "16px",
                fontWeight: 700,
                cursor: finishState === "saving" ? "wait" : "pointer",
                touchAction: "manipulation",
              }}
            >
              {finishState === "saving" ? "保存中…" : "■ 学習終了"}
            </button>

            <span
              style={{
                fontSize: "14px",
                fontWeight: 600,
                color: "#8E8E93",
              }}
            >
              {studyIndex + 1} / {studyCards.length}
            </span>
          </div>

          <div
            style={{
              display: "flex",
              gap: "18px",
              flexWrap: "wrap",
              marginBottom: "18px",
              padding: "13px 16px",
              background: "#FAFAFC",
              border: "1px solid #F0F0F2",
              borderRadius: "12px",
              fontSize: "13px",
              color: "#8E8E93",
            }}
          >
            <span>
              正解:{" "}
              <strong style={{ color: "#2E7D32" }}>
                {studyCorrect}
              </strong>
            </span>
            <span>
              不正解:{" "}
              <strong style={{ color: "#C62828" }}>
                {studyIncorrect}
              </strong>
            </span>
            <span>
              回答:{" "}
              <strong style={{ color: "#1D1D1F" }}>
                {currentAnswered}
              </strong>
            </span>
          </div>

          <div
            style={{
              display: "flex",
              justifyContent: "flex-end",
              alignItems: "center",
              gap: "8px",
              marginTop: "12px",
              marginBottom: "10px",
            }}
          >
            <button
              onClick={() => openEditCard(currentCard)}
              style={{
                padding: "7px 15px",
                borderRadius: "8px",
                border: "1px solid #E5E5EA",
                background: "#FFFFFF",
                color: "#55555B",
                fontSize: "12px",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              編集
            </button>

            <button
              onClick={deleteCurrentStudyCard}
              style={{
                padding: "7px 15px",
                borderRadius: "8px",
                border: "1px solid #F0DADA",
                background: "#FFFFFF",
                color: "#B46A6A",
                fontSize: "12px",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              削除
            </button>
          </div>

          {!quizMode && (<div
            onClick={() => { setShowAnswer((previous) => !previous); }}
            style={{
              minHeight: "290px",
              padding: "36px 22px",
              background: "#FAFAFC",
              border: "1px solid #E5E5EA",
              borderRadius: "16px",
              cursor: "pointer",
              display: "flex",
              flexDirection: "column",
              justifyContent: "center",
              alignItems: "center",
              textAlign: "center",
              boxSizing: "border-box",
            }}
          >
            {!showAnswer ? (
              <>
                <div
                  style={{
                    fontSize: "42px",
                    fontWeight: 700,
                    marginBottom: "24px",
                    wordBreak: "break-word",
                  }}
                >
                  {quizPrompt}
                </div>

                <div style={{ fontSize: "14px", color: "#8E8E93" }}>
                  {tx("study.tap")}
                </div>
              </>
            ) : (
              <>
                <div
                  style={{
                    fontSize: "34px",
                    fontWeight: 700,
                    marginBottom: "12px",
                    wordBreak: "break-word",
                  }}
                >
                  {quizPrompt}
                </div>

                <div
                  style={{
                    fontSize: "19px",
                    color: "#8E8E93",
                    marginBottom: "12px",
                  }}
                >
                  {currentCard.pinyin || tx("study.noReading")}
                </div>

                <div
                  style={{
                    fontSize: "23px",
                    fontWeight: 600,
                    color: "#2C5282",
                    marginBottom: "18px",
                  }}
                >
                  {quizCorrectAnswer || tx("study.noTranslation")}
                </div>

                {currentCard.example && (
                  <div style={{ fontSize: "15px", marginBottom: "7px" }}>
                    {currentCard.example}
                  </div>
                )}

                {currentCard.exampleJapanese && (
                  <div style={{ fontSize: "14px", color: "#8E8E93" }}>
                    {currentCard.exampleJapanese}
                  </div>
                )}

                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    speakWord(currentCard.front);
                  }}
                  style={{
                    marginTop: "20px",
                    width: "44px",
                    height: "44px",
                    borderRadius: "50%",
                    border: "1px solid #E5E5EA",
                    background: "#FFFFFF",
                    cursor: "pointer",
                    fontSize: "18px",
                  }}
                >
                  🔊
                </button>
              </>
            )}
          </div>)}

          {quizMode && (
            <section style={{ marginTop: 8, padding: 22, borderRadius: 18, background: "linear-gradient(145deg,#F2F7F2,#F8F7FF)", border: "1px solid #DDE8DD" }}>
              <div style={{ fontSize: 11, letterSpacing: 2, fontWeight: 800, color: "#718675", textAlign: "center" }}>WORD LEGENDS · QUICK QUIZ</div>
              <div style={{ textAlign: "center", fontSize: 12, color: "#8E8E93", marginTop: 12 }}>{quizDirection === "foreign-to-japanese" ? "この言葉の意味は？" : "日本語に合う外国語は？"}</div>
              <div style={{ minHeight: 100, display: "grid", placeItems: "center", textAlign: "center", fontSize: 34, fontWeight: 800, lineHeight: 1.35, overflowWrap: "anywhere", padding: "16px 4px" }}>{quizPrompt || "（未登録）"}</div>
              {quizOptions.length < 4 && <p style={{ textAlign: "center", fontSize: 12, color: "#9A7A45" }}>このデッキには選択肢が{quizOptions.length}個あります。カードが増えると4択になります。</p>}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(2,minmax(0,1fr))", gap: 10, marginTop: 8 }}>
                {quizOptions.map((optionText, index) => {
                  const feedbackActive = quizFeedback?.cardId === currentCard.id;
                  const isSelected = feedbackActive && quizFeedback?.selected === optionText;
                  const isCorrectOption = optionText === quizCorrectAnswer;
                  const showCorrect = feedbackActive && isCorrectOption;
                  const showWrong = feedbackActive && isSelected && !quizFeedback.correct;
                  const optionBackground = showCorrect ? "#DCFCE7" : showWrong ? "#FEE2E2" : "#FFFFFF";
                  const optionBorder = showCorrect ? "2px solid #16A34A" : showWrong ? "2px solid #DC2626" : "1px solid #DCE5DC";
                  const optionColor = showCorrect ? "#166534" : showWrong ? "#991B1B" : "#26352A";
                  return (
                    <button
                      key={`${currentCard.id}-${optionText}`}
                      type="button"
                      disabled={!!feedbackActive || answerLockRef.current || quickPaused}
                      onClick={() => {
                        if (feedbackActive || answerLockRef.current || quickPaused) return;
                        const isCorrect = optionText === quizCorrectAnswer;
                        setQuizFeedback({ cardId: currentCard.id, selected: optionText, correct: isCorrect });
                        pendingQuizAnswerRef.current = { correct: isCorrect };
                        quizFeedbackTimerRef.current = setTimeout(() => {
                          quizFeedbackTimerRef.current = null;
                          pendingQuizAnswerRef.current = null;
                          setQuizFeedback(null);
                          answerCard(isCorrect, isCorrect ? "learned" : "weak", isCorrect ? 5 : 1);
                          if (finishAfterAnswerRef.current) {
                            finishAfterAnswerRef.current = false;
                            void finishStudyRef.current();
                          }
                        }, 700);
                      }}
                      style={{ minHeight: 76, padding: "14px 10px", borderRadius: 13, border: optionBorder, background: optionBackground, color: optionColor, fontSize: 16, fontWeight: 700, cursor: feedbackActive || quickPaused ? "default" : "pointer", overflowWrap: "anywhere", boxShadow: showCorrect ? "0 0 0 2px rgba(22,163,74,.12)" : showWrong ? "0 0 0 2px rgba(220,38,38,.12)" : "0 2px 7px rgba(30,60,40,.05)", transition: "background .15s ease, border .15s ease, color .15s ease" }}
                    >
                      <span style={{ display: "block", fontSize: 10, color: showCorrect ? "#15803D" : showWrong ? "#B91C1C" : "#9AA69B", marginBottom: 6 }}>OPTION {index + 1}</span>
                      {optionText}
                      {showCorrect && <span aria-label="正解" style={{ display: "block", marginTop: 6, fontSize: 12, fontWeight: 800 }}>✓ 正解</span>}
                      {showWrong && <span aria-label="不正解" style={{ display: "block", marginTop: 6, fontSize: 12, fontWeight: 800 }}>✕ 不正解</span>}
                    </button>
                  );
                })}
              </div>
              {quizFeedback?.cardId === currentCard.id && (
                <div role="status" aria-live="polite" style={{ textAlign: "center", marginTop: 12, padding: "10px 12px", borderRadius: 10, background: quizFeedback.correct ? "#DCFCE7" : "#FEE2E2", color: quizFeedback.correct ? "#166534" : "#991B1B", fontWeight: 800, fontSize: 14 }}>
                  {quizFeedback.correct ? "✓ 正解！" : `✕ 不正解。正解は「${quizCorrectAnswer}」です`}
                </div>
              )}
              <div style={{ textAlign: "center", fontSize: 11, color: "#8E8E93", marginTop: 14 }}>正解は5日後に復習 · 不正解は翌日復習</div>
            </section>
          )}

          {showCardForm && (
            <div
              style={{
                marginTop: "16px",
                padding: "18px",
                border: "1px solid #E5E5EA",
                borderRadius: "14px",
                background: "#FFFFFF",
              }}
            >
              <h3 style={{ margin: "0 0 14px", fontSize: "17px" }}>
                カードを編集
              </h3>

              <input
                placeholder="単語・表面"
                value={cardFront}
                onChange={(event) => setCardFront(event.target.value)}
                style={inputStyle}
              />

              <input
                placeholder="ピンイン・読み方"
                value={cardPinyin}
                onChange={(event) => setCardPinyin(event.target.value)}
                style={inputStyle}
              />

              <input
                placeholder="日本語訳"
                value={cardJapanese}
                onChange={(event) => setCardJapanese(event.target.value)}
                style={inputStyle}
              />

              <input
                placeholder="例文"
                value={cardExample}
                onChange={(event) => setCardExample(event.target.value)}
                style={inputStyle}
              />

              <input
                placeholder="例文の日本語訳"
                value={cardExampleJapanese}
                onChange={(event) =>
                  setCardExampleJapanese(event.target.value)
                }
                style={inputStyle}
              />

              {editingCardId && (
                <div style={{ margin: "8px 0 16px", padding: "14px", background: "#FAFAFC", border: "1px solid #E5E5EA", borderRadius: "12px" }}>
                  <div style={{ fontSize: "13px", fontWeight: 700, marginBottom: "9px" }}>暗記レベルを変更</div>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: "7px" }}>
                    {[
                      { value: "unlearned" as LearningStatus, label: "未学習", days: null },
                      { value: "weak" as LearningStatus, label: "苦手", days: 1 },
                      { value: "vague" as LearningStatus, label: "うろ覚え", days: 3 },
                      { value: "learned" as LearningStatus, label: "覚えた", days: 5 },
                      { value: "perfect" as LearningStatus, label: "完璧", days: 7 },
                    ].map((status) => (
                      <button
                        key={status.value}
                        type="button"
                        onClick={() => updateLearningStatus(editingCardId, status.value)}
                        style={{
                          padding: "10px 8px",
                          borderRadius: "9px",
                          border: currentCard.learningStatus === status.value ? "2px solid #718675" : "1px solid #E5E5EA",
                          background: currentCard.learningStatus === status.value ? "#F1F5F1" : "#FFFFFF",
                          color: "#1D1D1F",
                          fontSize: "12px",
                          fontWeight: 600,
                          cursor: "pointer",
                        }}
                      >
                        {status.label}{status.days ? ` · ${status.days}日後` : ""}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div style={{ display: "flex", gap: "8px" }}>


                <button
                  onClick={saveCard}
                  style={{ ...primaryButtonStyle, flex: 1 }}
                >
                  保存
                </button>

                <button
                  onClick={resetCardForm}
                  style={{ ...secondaryButtonStyle, flex: 1 }}
                >
                  キャンセル
                </button>
              </div>
            </div>
          )}

          {!quizMode && showAnswer && answerMode === "2" && (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                gap: "10px",
                marginTop: "18px",
              }}
            >
              <button
                onClick={() => answerCard(false, "weak", 1)}
                style={{
                  padding: "16px 10px",
                  borderRadius: "12px",
                  border: "1px solid #E28484",
                  background: "#FDF2F2",
                  color: "#A93226",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                ✕ 不正解
                <span style={{ display: "block", fontSize: "11px", fontWeight: 400, marginTop: "4px" }}>翌日復習</span>
              </button>

              <button
                onClick={() => answerCard(true, "learned", 5)}
                style={{
                  padding: "16px 10px",
                  borderRadius: "12px",
                  border: "1px solid #82E0AA",
                  background: "#E8F8F5",
                  color: "#196F3D",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                ◯ 正解
                <span style={{ display: "block", fontSize: "11px", fontWeight: 400, marginTop: "4px" }}>5日後復習</span>
              </button>
            </div>
          )}

          <div style={{ position: "sticky", bottom: "10px", marginTop: "18px", zIndex: 5 }}>
            <button
              type="button"
              onClick={handleQuitStudy}
              disabled={finishState === "saving"}
              aria-label="学習を終了して保存する"
              style={{
                width: "100%", minHeight: "56px", border: "none", borderRadius: "14px",
                background: finishState === "saving" ? "#8E8E93" : "#1D1D1F", color: "#FFFFFF",
                fontSize: "17px", fontWeight: 800, cursor: finishState === "saving" ? "wait" : "pointer",
                boxShadow: "0 6px 18px rgba(0,0,0,0.18)", touchAction: "manipulation",
              }}
            >
              {finishState === "saving" ? "学習データを保存中…" : "■ 学習終了（保存する）"}
            </button>
            <div role="status" aria-live="polite" style={{ textAlign: "center", fontSize: "12px", color: "#68686D", marginTop: "6px" }}>
              {finishState === "saving" ? "保存しています。そのままお待ちください。" : "押すと今回の結果が学習データに保存されます"}
            </div>
          </div>

          {!quizMode && showAnswer && answerMode === "4" && (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                gap: "10px",
                marginTop: "18px",
              }}
            >
              {statusOptions.map((status) => (
                <button
                  key={status.value}
                  type="button"
                  onClick={() =>
                    answerCard(
                      status.value === "learned" || status.value === "perfect",
                      status.value,
                      status.days
                    )
                  }
                  style={{
                    padding: "15px 10px",
                    borderRadius: "12px",
                    border: `1px solid ${status.border}`,
                    background: status.background,
                    color: status.color,
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  {status.label}
                  <span style={{ display: "block", fontSize: "11px", fontWeight: 400, marginTop: "4px" }}>
                    {status.days}日後に復習
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>


      </main>
    );
  }

  if (deckOpen) {
    const deck = decks.find((item) => item.name === currentDeck);
    if (!deck) return null;

    const normalizedSearch = cardSearch.trim().toLowerCase();

    const filteredCards =
      normalizedSearch === ""
        ? deck.cards
        : deck.cards.filter((card) =>
            [
              card.front,
              card.pinyin,
              card.japanese,
              card.example,
              card.exampleJapanese,
            ]
              .join(" ")
              .toLowerCase()
              .includes(normalizedSearch)
          );

    return (
      <main
        style={{
          maxWidth: "680px",
          margin: "30px auto",
          padding: "20px",
          fontFamily: "sans-serif",
          color: "#1D1D1F",
        }}
      >
        <button
          data-observe="デッキ一覧に戻る" onClick={() => {
            setDeckOpen(false);
            setCardSearch("");
            resetCardForm();
          }}
          style={{ ...secondaryButtonStyle, marginBottom: "22px" }}
        >
          ‹ {tx("deck.back")}
        </button>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "14px",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "14px",
              minWidth: 0,
            }}
          >
            {editCoverPreview || deck.coverImageUrl ? (
              <img
                src={editCoverPreview || deck.coverImageUrl || ""}
                alt=""
                style={{
                  width: "76px",
                  height: "76px",
                  objectFit: "cover",
                  borderRadius: "13px",
                  border: "1px solid #E5E5EA",
                }}
              />
            ) : (
              <div
                style={{
                  width: "76px",
                  height: "76px",
                  borderRadius: "13px",
                  background: "#F1F2EF",
                  display: "grid",
                  placeItems: "center",
                  color: "#8B968C",
                  fontSize: "26px",
                }}
              >
                ▤
              </div>
            )}

            <div style={{ minWidth: 0 }}>
              <h1
                style={{
                  fontSize: "25px",
                  fontWeight: 700,
                  margin: 0,
                  overflowWrap: "anywhere",
                }}
              >
                {currentDeck}
              </h1>

              <p
                style={{
                  color: "#8E8E93",
                  fontSize: "14px",
                  marginTop: "5px",
                }}
              >
                {deck.cards.length} {tx("deck.cards")}
              </p>
            </div>
          </div>

        </div>

<section style={{ marginTop: 18, padding: 16, border: "1px solid #E5E5EA", borderRadius: 16, background: "#FFFFFF" }}>
          <strong style={{ display: "block", marginBottom: 10 }}>学習モード</strong>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 8 }}>
            {([ ["50", "⚡ 50秒"], ["unlimited", "∞ 無制限チャレンジ"], ["normal", "通常学習"] ] as const).map(([value, label]) => (
              <button key={value} type="button" data-observe={`モード：${label}`} onClick={() => startStudy(value)}
                style={{ ...secondaryButtonStyle, padding: 12, gridColumn: value === "normal" ? "1 / -1" : undefined, border: challengeMode === value ? "2px solid #718675" : "1px solid #E5E5EA", background: challengeMode === value ? "#F1F5F1" : "white" }}>
                {label}
              </button>
            ))}
          </div>
          <p style={{ fontSize: 12, color: "#777", marginBottom: 0 }}>ボタンを押すとすぐに開始します。通常学習はタイムアタックなしで、通常学習として記録します。無制限チャレンジは従来のQuick Challengeとして記録します。</p>
        </section>
        <button
          data-observe="学習開始" onClick={() => startStudy(challengeMode)}
          style={{
            ...primaryButtonStyle,
            width: "100%",
            marginTop: "12px",
            padding: "16px",
            fontSize: "16px",
          }}
        >
          {tx("deck.start")}
        </button>

<details style={{ marginTop: "18px", border: "1px solid #E5E5EA", borderRadius: "14px", background: "#FFFFFF", padding: "14px 16px" }}>
          <summary style={{ cursor: "pointer", fontWeight: 700, fontSize: "14px" }}>詳細設定・管理（必要な時だけ）</summary>
        <div
          style={{
            marginTop: "16px",
            padding: "14px",
            background: "#FAFAFC",
            border: "1px solid #E5E5EA",
            borderRadius: "12px",
          }}
        >
          <p
            style={{
              fontSize: "13px",
              fontWeight: 600,
              margin: "0 0 8px",
            }}
          >
            デッキアイコンの変更
          </p>

          <input
            ref={editImageInputRef}
            type="file"
            accept="image/*"
            onChange={updateExistingDeckCover}
            style={{ display: "none" }}
          />

          <input
            ref={editCameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={updateExistingDeckCover}
            style={{ display: "none" }}
          />

          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
            <button
              type="button"
              disabled={uploadingCover}
              onClick={() => editImageInputRef.current?.click()}
              style={{
                ...secondaryButtonStyle,
                padding: "8px 12px",
                fontSize: "12px",
              }}
            >
              写真を選択
            </button>

            <button
              type="button"
              disabled={uploadingCover}
              onClick={() => editCameraInputRef.current?.click()}
              style={{
                ...secondaryButtonStyle,
                padding: "8px 12px",
                fontSize: "12px",
              }}
            >
              カメラで撮影
            </button>
          </div>
          {uploadingCover && (
            <p style={{ margin: "10px 0 0", fontSize: "12px", color: "#718675" }}>
              写真を保存しています…
            </p>
          )}
        </div>

        <div style={{ marginTop: "16px" }}>
          <label
            style={{
              display: "block",
              fontSize: "12px",
              color: "#8E8E93",
              marginBottom: "6px",
            }}
          >
            音声の言語
          </label>

          <select
            value={speechLanguage}
            onChange={(event) =>
              changeSpeechLanguage(event.target.value)
            }
            style={inputStyle}
          >
            {languageOptions.map(([code, label]) => (
              <option key={code} value={code}>
                {label}
              </option>
            ))}
          </select>
        </div>

        <section
          style={{
            marginTop: "18px",
            padding: "16px",
            border: "1px solid #E5E5EA",
            borderRadius: "14px",
            background: "#FFFFFF",
          }}
        >
          <div style={{ fontSize: "13px", fontWeight: 700, marginBottom: "10px" }}>学習スタイル</div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(2,minmax(0,1fr))", gap: 8 }}>
            {([{value:false,label:"通常カード"},{value:true,label:"🎮 4択クイズ"}] as const).map((item) => (
              <button key={String(item.value)} type="button" onClick={() => setQuizMode(item.value)} style={{ padding: 11, borderRadius: 10, border: quizMode === item.value ? "2px solid #718675" : "1px solid #E5E5EA", background: quizMode === item.value ? "#F1F5F1" : "#FFFFFF", fontWeight: 700, cursor: "pointer" }}>{item.label}</button>
            ))}
          </div>
          <div style={{ fontSize: "13px", fontWeight: 700, margin: "16px 0 10px" }}>出題方向</div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(2,minmax(0,1fr))", gap: 8 }}>
            {([{value:"foreign-to-japanese",label:"外国語 → 日本語"},{value:"japanese-to-foreign",label:"日本語 → 外国語"}] as const).map((item) => (
              <button key={item.value} type="button" onClick={() => setQuizDirection(item.value)} style={{ padding: 11, borderRadius: 10, border: quizDirection === item.value ? "2px solid #718675" : "1px solid #E5E5EA", background: quizDirection === item.value ? "#F1F5F1" : "#FFFFFF", fontWeight: 700, cursor: "pointer" }}>{item.label}</button>
            ))}
          </div>
          <div style={{ fontSize: "13px", fontWeight: 700, margin: "18px 0 10px" }}>
            回答方式
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: "8px" }}>
            {([
              ["2", "正解・不正解"],
              ["4", "苦手・うろ覚え\n覚えた・完璧"],
            ] as const).map(([value, label]) => (
              <button
                key={value}
                type="button"
                data-observe={`回答方式：${value}段階`} onClick={() => setAnswerMode(value)}
                style={{
                  padding: "11px 8px",
                  borderRadius: "10px",
                  border: answerMode === value ? "2px solid #718675" : "1px solid #E5E5EA",
                  background: answerMode === value ? "#F1F5F1" : "#FFFFFF",
                  color: "#1D1D1F",
                  fontSize: "12px",
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                {label}
              </button>
            ))}
          </div>

          <div style={{ fontSize: "13px", fontWeight: 700, margin: "18px 0 10px" }}>
            学習する暗記レベル
          </div>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
              gap: "7px",
            }}
          >
            {([
              ["all", "すべて"],
              ["unlearned", "未学習だけ"],
              ["weak", "苦手だけ"],
              ["vague", "うろ覚えだけ"],
              ["mistakes", "間違えた単語だけ"],
            ] as const).map(([value, label]) => (
              <button
                key={value}
                type="button"
                data-observe={`暗記レベル：${label}`} onClick={() => setStudyStatusFilter(value)}
                style={{
                  padding: "11px 8px",
                  borderRadius: "10px",
                  border:
                    studyStatusFilter === value
                      ? "2px solid #718675"
                      : "1px solid #E5E5EA",
                  background:
                    studyStatusFilter === value ? "#F1F5F1" : "#FFFFFF",
                  color: "#1D1D1F",
                  fontSize: "12px",
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                {label}
              </button>
            ))}
          </div>
          <p style={{ margin: "9px 0 0", color: "#8E8E93", fontSize: "11px" }}>
            選択した暗記レベルのカードから、指定した枚数を出題します。対象が指定枚数より少ない場合は、対象カードをすべて学習します。
          </p>
        </section>

        <section style={{ marginTop: "18px", padding: "16px", border: "1px solid #E5E5EA", borderRadius: "14px", background: "#FFFFFF" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
            <strong>📖 苦手単語帳（{getMistakeCards(deck,"all").length}語）</strong>
            <button type="button" style={secondaryButtonStyle} data-observe="苦手一覧" onClick={() => setShowMistakeList((v) => !v)}>{showMistakeList ? "閉じる" : "一覧を見る"}</button>
          </div>
          <p style={{ fontSize: "12px", color: "#777" }}>過去に間違えた単語を自動収集。連続3回正解で克服済みになります。</p>
          {showMistakeList && (
            <div style={{ maxHeight: "320px", overflowY: "auto" }}>
              {deck.cards.filter((card) => (card.incorrectCount || 0) > 0).sort((a, b) => (b.incorrectCount || 0) - (a.incorrectCount || 0)).map((card) => (
                <div key={card.id} style={{ padding: "10px 0", borderBottom: "1px solid #eee" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: "8px" }}>
                    <strong>{card.front}</strong><span style={{ fontSize: "12px", color: (card.correctStreak || 0) >= 3 ? "#387A55" : "#A93226" }}>{(card.correctStreak || 0) >= 3 ? "克服済み" : `不正解 ${card.incorrectCount || 0}回`}</span>
                  </div>
                  <div style={{ fontSize: "12px", color: "#777" }}>{card.pinyin}　{card.japanese}</div>
                </div>
              ))}
              {deck.cards.every((card) => !(card.incorrectCount || 0)) && <p>まだ間違えた単語はありません。</p>}
            </div>
          )}
          <div style={{ marginTop: 12, display: "flex", flexDirection: "column", gap: 6 }}>
            <label htmlFor="mistake-csv-scope" style={{ fontSize: 12, fontWeight: 600 }}>CSVに出力する苦手単語</label>
            <select id="mistake-csv-scope" value={mistakeCsvScope} onChange={(event) => setMistakeCsvScope(event.target.value as "all" | "normal" | "quick")}
              style={{ padding: "10px 12px", borderRadius: 10, border: "1px solid #D8DED9", background: "#fff", maxWidth: 350 }}>
              <option value="all">すべて（通常学習＋タイムアタック）</option>
              <option value="normal">通常学習で間違えた単語のみ</option>
              <option value="quick">タイムアタックで間違えた単語のみ</option>
            </select>
            <span style={{ fontSize: 11, color: "#777" }}>対象 {getMistakeCards(deck, mistakeCsvScope).length}語。以前の学習履歴はモード不明のため「すべて」にのみ含まれます。</span>
          </div>
          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginTop: "12px" }}>
            <button type="button" style={secondaryButtonStyle} data-observe="学習用CSV" onClick={() => downloadMistakesCSV(deck, false, mistakeCsvScope)}>学習用CSV</button>
            <button type="button" style={secondaryButtonStyle} data-observe="分析用CSV" onClick={() => downloadMistakesCSV(deck, true, mistakeCsvScope)}>分析用CSV</button>
          </div>
        </section>

        

        <div style={{ display: "flex", gap: "10px", marginTop: "10px" }}>
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,text/csv"
            onChange={importCSV}
            style={{ display: "none" }}
          />

          <button
            data-observe="CSVインポート" onClick={() => fileInputRef.current?.click()}
            style={{ ...secondaryButtonStyle, flex: 1 }}
          >
            {tx("deck.csv")}
          </button>

          <button
            data-observe="単語追加" onClick={openAddCard}
            style={{ ...secondaryButtonStyle, flex: 1 }}
          >
            + {tx("deck.addWord")}
          </button>
        </div>
        </details>

        {showCardForm && (
          <section
            style={{
              marginTop: "20px",
              padding: "20px",
              background: "#FFFFFF",
              border: "1px solid #E5E5EA",
              borderRadius: "15px",
            }}
          >
            <h2 style={{ marginTop: 0, fontSize: "18px" }}>
              {editingCardId
                ? tx("deck.editWord")
                : tx("deck.addWord")}
            </h2>

            <input
              placeholder={tx("deck.word")}
              value={cardFront}
              onChange={(event) => setCardFront(event.target.value)}
              style={inputStyle}
            />

            <input
              placeholder={tx("deck.reading")}
              value={cardPinyin}
              onChange={(event) => setCardPinyin(event.target.value)}
              style={inputStyle}
            />

            <input
              placeholder={tx("deck.translation")}
              value={cardJapanese}
              onChange={(event) => setCardJapanese(event.target.value)}
              style={inputStyle}
            />

            <input
              placeholder={tx("deck.example")}
              value={cardExample}
              onChange={(event) => setCardExample(event.target.value)}
              style={inputStyle}
            />

            <input
              placeholder={tx("deck.exampleTranslation")}
              value={cardExampleJapanese}
              onChange={(event) =>
                setCardExampleJapanese(event.target.value)
              }
              style={inputStyle}
            />

            {editingCardId && (() => {
              const editingCard = deck.cards.find((item) => item.id === editingCardId);
              if (!editingCard) return null;
              const manualStatuses = [
                { value: "unlearned" as LearningStatus, label: "未学習", days: null },
                { value: "weak" as LearningStatus, label: "苦手", days: 1 },
                { value: "vague" as LearningStatus, label: "うろ覚え", days: 3 },
                { value: "learned" as LearningStatus, label: "覚えた", days: 5 },
                { value: "perfect" as LearningStatus, label: "完璧", days: 7 },
              ];
              return (
                <div style={{ margin: "8px 0 16px", padding: "14px", background: "#FAFAFC", border: "1px solid #E5E5EA", borderRadius: "12px" }}>
                  <div style={{ fontSize: "13px", fontWeight: 700, marginBottom: "9px" }}>暗記レベルを変更</div>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: "7px" }}>
                    {manualStatuses.map((status) => (
                      <button
                        key={status.value}
                        type="button"
                        onClick={() => updateLearningStatus(editingCard.id, status.value)}
                        style={{
                          padding: "10px 8px",
                          borderRadius: "9px",
                          border: editingCard.learningStatus === status.value ? "2px solid #718675" : "1px solid #E5E5EA",
                          background: editingCard.learningStatus === status.value ? "#F1F5F1" : "#FFFFFF",
                          color: "#1D1D1F",
                          fontSize: "12px",
                          fontWeight: 600,
                          cursor: "pointer",
                        }}
                      >
                        {status.label}{status.days ? ` · ${status.days}日後` : ""}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })()}

            <div style={{ display: "flex", gap: "10px" }}>
              <button
                onClick={saveCard}
                style={{ ...primaryButtonStyle, flex: 1 }}
              >
                {tx("deck.save")}
              </button>

              <button
                onClick={resetCardForm}
                style={{ ...secondaryButtonStyle, flex: 1 }}
              >
                {tx("common.cancel")}
              </button>
            </div>
          </section>
        )}

        <section style={{ marginTop: "30px" }}>
          <h2 style={{ fontSize: "18px", marginBottom: "13px" }}>
            {tx("deck.list")}
          </h2>

          {deck.cards.length > 0 && (
            <input
              placeholder={tx("deck.search")}
              value={cardSearch}
              onChange={(event) => setCardSearch(event.target.value)}
              style={{ ...inputStyle, background: "#FFFFFF" }}
            />
          )}

          {deck.cards.length === 0 ? (
            <div
              style={{
                padding: "30px 15px",
                textAlign: "center",
                background: "#FAFAFC",
                border: "1px dashed #E5E5EA",
                borderRadius: "14px",
                color: "#8E8E93",
              }}
            >
              {tx("deck.empty")}
            </div>
          ) : (
            filteredCards.slice(0, cardListLimit).map((card) => (
              <article
                key={card.id}
                style={{
                  marginBottom: "10px",
                  padding: "16px",
                  background: "#FFFFFF",
                  border: "1px solid #E5E5EA",
                  borderRadius: "14px",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    gap: "12px",
                  }}
                >
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      style={{
                        fontSize: "18px",
                        fontWeight: 700,
                        marginBottom: "4px",
                        wordBreak: "break-word",
                      }}
                    >
                      {card.front}
                    </div>

                    {card.pinyin && (
                      <div
                        style={{
                          color: "#8E8E93",
                          fontSize: "13px",
                          marginBottom: "4px",
                        }}
                      >
                        {card.pinyin}
                      </div>
                    )}

                    {card.japanese && (
                      <div style={{ fontSize: "15px", color: "#3A3A3C" }}>
                        {card.japanese}
                      </div>
                    )}
                  </div>

                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: "6px",
                    }}
                  >
                    <button
                      onClick={() => openEditCard(card)}
                      style={{
                        ...secondaryButtonStyle,
                        padding: "7px 10px",
                        fontSize: "12px",
                      }}
                    >
                      {tx("deck.edit")}
                    </button>

                    <button
                      onClick={() => deleteCard(card.id)}
                      style={{
                        padding: "7px 10px",
                        background: "#FDF2F2",
                        border: "1px solid #F3D0D0",
                        color: "#A93226",
                        borderRadius: "8px",
                        cursor: "pointer",
                        fontWeight: 600,
                        fontSize: "12px",
                      }}
                    >
                      {tx("deck.delete")}
                    </button>
                  </div>
                </div>
              </article>
            ))
          )}
          {filteredCards.length > cardListLimit && (
            <button type="button" onClick={() => setCardListLimit((n) => n + 200)} style={{ ...secondaryButtonStyle, width: "100%", padding: "14px" }}>
              もっと表示（残り {(filteredCards.length - cardListLimit).toLocaleString()} 件）
            </button>
          )}
        </section>
      </main>
    );
  }

  const sortDecks = (deckList: Deck[]) => {
    return [...deckList].sort(
      (a, b) => (a.order ?? 0) - (b.order ?? 0)
    );
  };

  const renderDeckCard = (deck: Deck, deckIndex: number, list: Deck[]) => {
    const prediction = deckTimeEstimate(studyRecords, decks, deck, timeMode, timePeriod);
    const reviewed = deck.cards.filter(c => (c.reviewCount ?? 0) > 0).length;
    const mastered = deck.cards.filter(c => c.learningStatus === "learned" || c.learningStatus === "perfect").length;
    const percent = deck.cards.length ? Math.round(mastered / deck.cards.length * 100) : 0;
    const duplicates = duplicateDeckName === deck.name ? getDuplicateCardGroups(deck.name).length : 0;
    const lang = languageOptions.find(([code]) => code === deck.language)?.[1] ?? deck.language;
    return (
      <article key={deck.name} style={{border:"1px solid #E2E8E4", borderRadius:14, background:"#FFFFFF", marginBottom:10, overflow:"hidden"}}>
        <button type="button" data-observe="デッキを開く" onClick={() => {autoStartRef.current = true; setCurrentDeck(deck.name); setStudyStatusFilter("all"); setDeckOpen(true);}} style={{display:"flex",alignItems:"center",gap:12,width:"100%",padding:14,border:0,background:"white",textAlign:"left",cursor:"pointer",color:"#26372D"}}>
          {deck.coverImageUrl ? <img src={deck.coverImageUrl} alt="" style={{width:48,height:48,borderRadius:10,objectFit:"cover",flexShrink:0}}/> : <span style={{width:48,height:48,borderRadius:10,background:"#EDF3EF",display:"grid",placeItems:"center",flexShrink:0,fontSize:14,fontWeight:700,color:"#456B55"}}>{deck.language.split("-")[0].toUpperCase()}</span>}
          <span style={{flex:1,minWidth:0}}><strong style={{display:"block",fontSize:16,overflowWrap:"anywhere",lineHeight:1.4}}>{deck.name}</strong><span style={{display:"block",fontSize:12,color:"#68766D",marginTop:5}}>{lang} · {deck.cards.length.toLocaleString()}語</span></span>
          <span style={{textAlign:"right",flexShrink:0}}><small style={{display:"block",color:"#68766D",fontSize:11}}>全範囲1周</small><strong style={{display:"block",fontSize:15,color:"#456B55",marginTop:4}}>{timeFormat(estimateTime(prediction.speed,deck.cards.length))}</strong>{prediction.label && <small style={{fontSize:10,color:"#68766D"}}>{prediction.label}</small>}</span><span aria-hidden="true" style={{color:"#87948B",fontSize:20}}>›</span>
        </button>
        <div style={{padding:"0 14px 12px",display:"flex",gap:8,flexWrap:"wrap"}}>
          <button type="button" style={secondaryButtonStyle} onClick={()=>{autoStartRef.current=false;setCurrentDeck(deck.name);setStudyStatusFilter("all");setDeckOpen(true);}}>デッキ詳細・設定</button>
          </div>
        <div style={{padding:"0 14px 12px"}}><div style={{display:"flex",justifyContent:"space-between",gap:8,fontSize:11,color:"#68766D",marginBottom:6}}><span>学習済み {reviewed}/{deck.cards.length}</span><span>覚えた・完璧 {percent}%</span></div><div role="progressbar" aria-label="覚えた・完璧の割合" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} style={{height:5,background:"#E9EEEA",borderRadius:5,overflow:"hidden"}}><div style={{width:`${percent}%`,height:"100%",background:"#718675"}}/></div></div>
        <details style={{borderTop:"1px solid #EDF0ED",padding:"9px 14px",fontSize:12,color:"#526B58"}}><summary style={{cursor:"pointer",fontWeight:600}}>デッキ管理{duplicates > 0 ? ` · 重複候補 ${duplicates}組` : ""}</summary><div style={{display:"flex",flexWrap:"wrap",gap:8,alignItems:"center",marginTop:12}}>
          <button type="button" style={secondaryButtonStyle} disabled={deckIndex===0} onClick={()=>moveDeckOrder(list,deckIndex,"up")} aria-label="上に移動">↑</button><button type="button" style={secondaryButtonStyle} disabled={deckIndex===list.length-1} onClick={()=>moveDeckOrder(list,deckIndex,"down")} aria-label="下に移動">↓</button>
          <button type="button" style={{...secondaryButtonStyle,fontSize:12}} data-observe="重複チェック" onClick={()=>{setEditingDuplicateCard(null);setDuplicateDeckName(deck.name);}}>重複チェック</button>
          <select aria-label="フォルダを移動" value={deck.folderId||""} onChange={e=>moveDeck(deck.name,e.target.value||null)} style={{...secondaryButtonStyle,maxWidth:"100%",fontSize:12}}><option value="">{tx("folder.uncategorized")}</option>{folders.map(f=><option key={f.id} value={f.id}>{f.name}</option>)}</select>
          <button type="button" onClick={()=>deleteDeck(deck.name)} style={{...secondaryButtonStyle,color:"#B34A4A",fontSize:12}}>削除</button>
        </div></details>
      </article>
    );
  };

  const duplicateGroups = getDuplicateCardGroups(duplicateDeckName);
  const duplicateDeck = decks.find((deck) => deck.name === duplicateDeckName);
  const exactDuplicateCount = duplicateDeck ? getExactDuplicateIds(duplicateDeck).size : 0;

  return (
    <main
      style={{
        minHeight: "100vh",
        background: "#FFFFFF",
        maxWidth: "900px",
        margin: "0 auto",
        padding: "35px 20px 60px",
        fontFamily: "sans-serif",
        color: "#1D1D1F",
      }}
    >
      <header
        style={{
          marginBottom: "28px",
          paddingBottom: "20px",
          borderBottom: "1px solid #E5E5EA",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          gap: "12px",
        }}
      >
        <div>
          <p
            style={{
              margin: 0,
              color: "#8E8E93",
              fontSize: "11px",
              fontWeight: 700,
              letterSpacing: "0.12em",
            }}
          >
            DECK WORKSPACE
          </p>

          <h1
            style={{
              margin: "6px 0 0",
              fontSize: "27px",
              fontWeight: 700,
              letterSpacing: "-0.03em",
            }}
          >
            {tx("deck.manage")}
          </h1>

          <p
            style={{
              margin: "7px 0 0",
              color: "#8E8E93",
              fontSize: "13px",
              lineHeight: 1.6,
            }}
          >
            {tx("deck.description")}
          </p>
        </div>

      </header>

      {(() => {
        const nowDate = new Date();
        const dayIndex = Math.floor(Date.UTC(nowDate.getFullYear(), nowDate.getMonth(), nowDate.getDate()) / 86400000);
        const focusOptions = [
          { label: "⚡ 50秒チャレンジ", filter: "all", description: "いつもの50秒で、サクッと1セット" },
          { label: "🎯 苦手だけ復習", filter: "weak", description: "苦手な単語だけを集中して" },
          { label: "🌱 新しい単語", filter: "unlearned", description: "まだ見ていない単語に出会う" },
          { label: "🔁 間違えた単語だけ", filter: "mistakes", description: "まちがえた単語をもう一度" },
        ] as const;
        const focus = focusOptions[dayIndex % focusOptions.length];
        const candidates = decks.filter((d) => d.cards.length > 0);
        const recommended =
          candidates.find((d) =>
            d.cards.some((c) => {
              const s = c.learningStatus ?? "unlearned";
              return s !== "learned" && s !== "perfect";
            })
          ) ?? candidates[0];
        const countFor = (f: string): number => {
          if (!recommended) return 0;
          if (f === "all") return recommended.cards.length;
          if (f === "mistakes") return getMistakeCards(recommended, "all").length;
          return recommended.cards.filter((c) => (c.learningStatus ?? "unlearned") === f).length;
        };
        const focusCount = countFor(focus.filter);
        const activeFocus = focusCount > 0 ? focus : focusOptions[0];
        const activeFilter: "all" | "unlearned" | "weak" | "mistakes" =
          focusCount > 0 ? focus.filter : "all";
        const xp = lifeState?.xp ?? 0;
        const coins = lifeState?.coins ?? 0;
        const level = Math.floor(xp / 100) + 1;
        const xpInLevel = xp % 100;
        return (
          <section style={{ margin: "0 0 16px", padding: "20px", border: "1px solid #E2E8E4", borderRadius: "16px", background: "#F4F7F4" }}>
            <p style={{ margin: 0, fontSize: "11px", fontWeight: 700, letterSpacing: "0.12em", color: "#68766D" }}>今日の学習</p>
            {recommended ? (
              <>
                <div style={{ marginTop: "10px", fontSize: "15px", fontWeight: 700, color: "#345640" }}>
                  今日のおすすめ：{activeFocus.label}
                </div>
                <p style={{ margin: "5px 0 0", fontSize: "13px", color: "#68766D" }}>{activeFocus.description}</p>
                <button
                  type="button"
                  data-observe="今日のおすすめデッキを開く"
                  onClick={() => {
                    autoStartRef.current = true;
                    setCurrentDeck(recommended.name);
                    setSpeechLanguage(recommended.language);
                    setStudyStatusFilter(activeFilter);
                    setDeckOpen(true);
                  }}
                  style={{ ...primaryButtonStyle, width: "100%", marginTop: "14px", padding: "16px", fontSize: "16px", background: "var(--anki-theme-color)" }}
                >
                  ▶ {recommended.name} をはじめる（{recommended.cards.length.toLocaleString()}語）
                </button>
              </>
            ) : (
              <p style={{ margin: "10px 0 0", fontSize: "13px", color: "#68766D" }}>デッキを追加すると、ここからすぐ学習をはじめられます。</p>
            )}
            {lifeState && (
              <div style={{ marginTop: "18px", padding: "16px", border: "1px solid #E2E8E4", borderRadius: "14px", background: "#FFFFFF" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: "8px", flexWrap: "wrap" }}>
                  <strong style={{ fontSize: "16px" }}>⭐ Lv.{level} {learnerTitle(level)}</strong>
                  <span style={{ fontSize: "13px", color: "#68766D" }}>{xp.toLocaleString()} XP ・ 🪙 {coins.toLocaleString()} コイン</span>
                </div>
                <div role="progressbar" aria-label="次のレベルまでの進捗" aria-valuenow={xpInLevel} aria-valuemin={0} aria-valuemax={100} style={{ height: "8px", background: "#E9EEEA", borderRadius: "8px", overflow: "hidden", marginTop: "10px" }}>
                  <div style={{ width: `${xpInLevel}%`, height: "100%", background: "var(--anki-theme-color)", borderRadius: "8px" }} />
                </div>
                <p style={{ margin: "7px 0 0", fontSize: "12px", color: "#68766D" }}>次のレベルまで あと {100 - xpInLevel} XP</p>
                <div style={{ marginTop: "14px", fontSize: "13px", fontWeight: 700 }}>🎁 ごほうび：テーマカラー</div>
                <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", marginTop: "10px" }}>
                  {themeUnlocks.map((u) => {
                    const unlocked = level >= u.level;
                    const selected = themeColor.toLowerCase() === u.color.toLowerCase();
                    return (
                      <div key={u.color} style={{ width: "64px", textAlign: "center" }}>
                        {unlocked ? (
                          <button
                            type="button"
                            onClick={() => applyThemeColor(u.color)}
                            aria-label={`${u.name}を適用する`}
                            style={{ width: "44px", height: "44px", borderRadius: "50%", background: u.color, border: selected ? "3px solid #1D1D1F" : "2px solid #FFFFFF", boxShadow: "0 0 0 1px #D8DED9", cursor: "pointer", padding: 0 }}
                          />
                        ) : (
                          <div style={{ width: "44px", height: "44px", borderRadius: "50%", background: u.color, opacity: 0.3, margin: "0 auto", display: "grid", placeItems: "center", fontSize: "11px", fontWeight: 700, color: "#1D1D1F" }}>
                            Lv{u.level}
                          </div>
                        )}
                        <div style={{ fontSize: "10px", color: "#68766D", marginTop: "4px", lineHeight: 1.35 }}>
                          {u.name}
                          <br />
                          {unlocked ? (selected ? "使用中" : "タップで適用") : `Lv${u.level}で解放`}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
            {lifeState && (() => {
              const today = localTodayString();
              const studiedToday = lifeState.lastStudyDate === today;
              const claimedToday = shadeLastClaim === today;
              const todayEntry = shadeCollection.find((e) => e.date === today);
              const todayShade =
                shadePool.find((s) => s.id === drawnShadeId) ??
                (todayEntry ? shadePool.find((s) => s.id === todayEntry.id) : undefined);
              const ownedShadeIds = new Set(shadeCollection.map((e) => e.id));
              return (
                <>
                  <div style={{ marginTop: "14px", padding: "16px", border: "1px solid #EFE0E4", borderRadius: "14px", background: "#FFF9FA" }}>
                    <div style={{ fontSize: "13px", fontWeight: 700 }}>💄 今日のひと塗り</div>
                    {todayShade ? (
                      <div style={{ display: "flex", gap: "12px", alignItems: "center", marginTop: "12px" }}>
                        <span style={{ width: "56px", height: "56px", borderRadius: "50%", background: todayShade.color, border: "2px solid #FFFFFF", boxShadow: "0 0 0 1px #E3D5D9", flexShrink: 0 }} />
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontSize: "15px", fontWeight: 700 }}>{todayShade.name}</div>
                          <div style={{ fontSize: "12px", color: "#68766D", marginTop: "2px" }}>{todayShade.color}</div>
                          <p style={{ margin: "6px 0 0", fontSize: "13px" }}>{todayShade.phrase}</p>
                          <p style={{ margin: "2px 0 0", fontSize: "12px", color: "#68766D" }}>{todayShade.phraseJa}</p>
                        </div>
                      </div>
                    ) : studiedToday && !claimedToday ? (
                      <>
                        <p style={{ margin: "8px 0 0", fontSize: "13px", color: "#68766D" }}>今日の学習、おつかれさま。仕上げにひと塗りどうぞ。</p>
                        <button
                          type="button"
                          onClick={claimDailyShade}
                          style={{ ...primaryButtonStyle, width: "100%", marginTop: "12px", padding: "13px", fontSize: "15px", background: "var(--anki-theme-color)" }}
                        >
                          💄 今日のひと塗りを受け取る
                        </button>
                      </>
                    ) : (
                      <p style={{ margin: "8px 0 0", fontSize: "13px", color: "#68766D" }}>今日1回学習すると、今日のひと塗りが受け取れます（50秒だけでもOK）。</p>
                    )}
                    <details style={{ marginTop: "12px" }}>
                      <summary style={{ cursor: "pointer", fontSize: "13px", fontWeight: 600, color: "#8A5A68" }}>🎨 ごほうびコレクション（{ownedShadeIds.size}/{shadePool.length}）</summary>
                      {ownedShadeIds.size === 0 ? (
                        <p style={{ margin: "8px 0 0", fontSize: "12px", color: "#68766D" }}>まだ色がありません。今日のひと塗りから集めはじめましょう。</p>
                      ) : (
                        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", marginTop: "10px" }}>
                          {shadePool.filter((s) => ownedShadeIds.has(s.id)).map((s) => (
                            <div key={s.id} style={{ width: "60px", textAlign: "center" }}>
                              <div style={{ width: "40px", height: "40px", borderRadius: "50%", background: s.color, border: "2px solid #FFFFFF", boxShadow: "0 0 0 1px #E3D5D9", margin: "0 auto" }} />
                              <div style={{ fontSize: "10px", color: "#68766D", marginTop: "4px", lineHeight: 1.35 }}>{s.name}</div>
                            </div>
                          ))}
                        </div>
                      )}
                    </details>
                  </div>
                  <div style={{ marginTop: "14px", padding: "16px", border: "1px solid #E2E8E4", borderRadius: "14px", background: "#FFFFFF" }}>
                    <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
                      <span style={{ position: "relative", width: "48px", height: "48px", borderRadius: "14px", background: "var(--anki-theme-color)", color: "#FFFFFF", display: "grid", placeItems: "center", fontSize: "20px", fontWeight: 600, flexShrink: 0 }}>
                        A
                        {avatarAccessory && (
                          <span style={{ position: "absolute", right: "-7px", bottom: "-7px", fontSize: "17px", background: "#FFFFFF", borderRadius: "50%", width: "24px", height: "24px", display: "grid", placeItems: "center", boxShadow: "0 1px 3px rgba(0,0,0,0.18)" }}>{avatarAccessory}</span>
                        )}
                      </span>
                      <div>
                        <div style={{ fontSize: "13px", fontWeight: 700 }}>👗 今日のおしゃれ</div>
                        <p style={{ margin: "3px 0 0", fontSize: "12px", color: "#68766D" }}>レベルで解放されるアクセサリー。気分で着せ替えてみてね。</p>
                      </div>
                    </div>
                    <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", marginTop: "12px", alignItems: "flex-start" }}>
                      <div style={{ width: "52px", textAlign: "center" }}>
                        <button
                          type="button"
                          onClick={() => equipAccessory("")}
                          aria-label="アクセサリーを外す"
                          style={{ width: "40px", height: "40px", borderRadius: "50%", background: "#F1F1EF", border: avatarAccessory === "" ? "3px solid #1D1D1F" : "2px solid #FFFFFF", boxShadow: "0 0 0 1px #D8DED9", cursor: "pointer", fontSize: "13px", padding: 0 }}
                        >
                          ✕
                        </button>
                        <div style={{ fontSize: "10px", color: "#68766D", marginTop: "4px", lineHeight: 1.35 }}>なし</div>
                      </div>
                      {accessoryUnlocks.map((a) => {
                        const unlocked = level >= a.level;
                        const equipped = avatarAccessory === a.emoji;
                        return (
                          <div key={a.emoji} style={{ width: "52px", textAlign: "center" }}>
                            {unlocked ? (
                              <button
                                type="button"
                                onClick={() => equipAccessory(a.emoji)}
                                aria-label={`${a.name}を装備する`}
                                style={{ width: "40px", height: "40px", borderRadius: "50%", background: "#FFF6E8", border: equipped ? "3px solid #1D1D1F" : "2px solid #FFFFFF", boxShadow: "0 0 0 1px #D8DED9", cursor: "pointer", fontSize: "19px", padding: 0 }}
                              >
                                {a.emoji}
                              </button>
                            ) : (
                              <div style={{ width: "40px", height: "40px", borderRadius: "50%", background: "#F4F4F2", margin: "0 auto", display: "grid", placeItems: "center", fontSize: "11px", fontWeight: 700, color: "#8E8E93" }}>
                                Lv{a.level}
                              </div>
                            )}
                            <div style={{ fontSize: "10px", color: "#68766D", marginTop: "4px", lineHeight: 1.35 }}>
                              {a.name}
                              <br />
                              {unlocked ? (equipped ? "装備中" : "タップで装備") : `Lv${a.level}で解放`}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </>
              );
            })()}
          </section>
        );
      })()}
      <details onToggle={(e) => setAnalyticsOpen((e.currentTarget as HTMLDetailsElement).open)} style={{margin:"0 0 16px",border:"1px solid #E5E5EA",borderRadius:12,padding:"12px 16px",background:"white"}}>
        <summary data-observe="Learning Observatory" style={{cursor:"pointer",fontWeight:600,fontSize:15,color:"#51458B"}}>◉ Learning Observatory（分析・管理／必要な時だけ）</summary>
      {analyticsOpen && <LearningTimeAnalytics decks={decks} records={studyRecords} mode={timeMode} setMode={setTimeMode} period={timePeriod} setPeriod={setTimePeriod} mistakes={d=>getMistakeCards(d,"all").length} openDeck={(d,weak)=>{autoStartRef.current=true;setCurrentDeck(d.name);setSpeechLanguage(d.language);setStudyStatusFilter(weak?"mistakes":"all");setDeckOpen(true);}} />}
      </details>
      {/* 重複チェック・自動一括削除モーダル */}
      {duplicateDeck && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.4)",
            backdropFilter: "blur(6px)",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            zIndex: 9999,
            padding: "20px",
          }}
        >
          <div
            style={{
              width: "100%",
              maxWidth: "760px",
              maxHeight: "85vh",
              background: "#FFFFFF",
              borderRadius: "20px",
              padding: "24px",
              boxShadow: "0 20px 40px rgba(0,0,0,0.15)",
              display: "flex",
              flexDirection: "column",
              boxSizing: "border-box",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "16px",
                paddingBottom: "12px",
                borderBottom: "1px solid #E5E5EA",
                gap: "10px",
              }}
            >
              <div>
                <h2 style={{ margin: 0, fontSize: "20px", fontWeight: 700 }}>
                  {duplicateDeck.name}：重複チェック
                </h2>
                <p style={{ margin: "4px 0 0", fontSize: "13px", color: "#8E8E93" }}>
                  全 {duplicateDeck.cards.length} 枚 ／ 重複 {duplicateGroups.length} グループ ／ 余分なカード {duplicateGroups.reduce((sum, group) => sum + group.items.length - 1, 0)} 枚 ／ 完全一致の削除候補 {exactDuplicateCount} 枚
                </p>
              </div>

              <div style={{ display: "flex", gap: "8px", flexShrink: 0 }}>
                {duplicateGroups.length > 0 && (
                  <button type="button" onClick={autoRemoveSameFrontDuplicates}
                    disabled={duplicateBusy} style={{ ...secondaryButtonStyle, background: "#A93226", color: "#FFFFFF" }}>
                    {duplicateBusy ? "保存中…" : `同じ単語を一括削除 (${duplicateGroups.reduce((sum, group) => sum + group.items.length - 1, 0)}枚)`}
                  </button>
                )}
                {exactDuplicateCount > 0 && (
                  <button
                    onClick={autoRemoveExactDuplicates}
                    disabled={duplicateBusy}
                    style={{
                      padding: "10px 14px",
                      background: "#A93226",
                      color: "#FFFFFF",
                      border: "none",
                      borderRadius: "10px",
                      fontWeight: 600,
                      fontSize: "13px",
                      cursor: "pointer",
                    }}
                  >
                    完全重複を一括削除
                  </button>
                )}

                <button
                  disabled={duplicateBusy}
                  onClick={() => {
                    setDuplicateDeckName(null);
                    setEditingDuplicateCard(null);
                  }}
                  style={secondaryButtonStyle}
                >
                  閉じる
                </button>
              </div>
            </div>

            <div style={{ flex: 1, overflowY: "auto", paddingRight: "4px" }}>
              {duplicateGroups.length === 0 ? (
                <div
                  style={{
                    padding: "40px 20px",
                    textAlign: "center",
                    color: "#8E8E93",
                    fontSize: "14px",
                  }}
                >
                  🎉 このデッキに重複した単語は見つかりませんでした！
                </div>
              ) : (
                duplicateGroups.map((group) => (
                  <div
                    key={group.key}
                    style={{
                      marginBottom: "18px",
                      padding: "16px",
                      background: "#FAFAFC",
                      border: "1px solid #E5E5EA",
                      borderRadius: "14px",
                    }}
                  >
                    <div
                      style={{
                        fontSize: "17px",
                        fontWeight: 700,
                        marginBottom: "12px",
                        color: "#A93226",
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                      }}
                    >
                      <span>重複単語: 「{group.items[0].card.front}」</span>
                      <span
                        style={{
                          fontSize: "12px",
                          fontWeight: 500,
                          color: "#8E8E93",
                        }}
                      >
                        ({group.items.length}件検出)
                      </span>
                    </div>

                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
                        gap: "10px",
                      }}
                    >
                      {group.items.map(({ deckName, card }) => {
                        const isEditing =
                          editingDuplicateCard?.card.id === card.id &&
                          editingDuplicateCard?.deckName === deckName;

                        return (
                          <div
                            key={`${deckName}-${card.id}`}
                            style={{
                              padding: "14px",
                              background: "#FFFFFF",
                              border: "1px solid #E5E5EA",
                              borderRadius: "12px",
                              display: "flex",
                              flexDirection: "column",
                              justifyContent: "space-between",
                            }}
                          >
                            <div>
                              <div
                                style={{
                                  fontSize: "11px",
                                  fontWeight: 700,
                                  color: "#718675",
                                  marginBottom: "6px",
                                  background: "#F1F5F1",
                                  padding: "3px 8px",
                                  borderRadius: "6px",
                                  display: "inline-block",
                                }}
                              >
                                デッキ: {deckName}
                              </div>

                              {!isEditing ? (
                                <>
                                  <div
                                    style={{
                                      fontSize: "16px",
                                      fontWeight: 700,
                                      margin: "6px 0 2px",
                                    }}
                                  >
                                    {card.front}
                                  </div>
                                  <div
                                    style={{
                                      fontSize: "13px",
                                      color: "#8E8E93",
                                      marginBottom: "4px",
                                    }}
                                  >
                                    読み: {card.pinyin || "未設定"}
                                  </div>
                                  <div
                                    style={{
                                      fontSize: "14px",
                                      color: "#1D1D1F",
                                      marginBottom: "6px",
                                    }}
                                  >
                                    訳: {card.japanese || "未設定"}
                                  </div>
                                  {card.example && (
                                    <div
                                      style={{
                                        fontSize: "12px",
                                        color: "#555",
                                        fontStyle: "italic",
                                      }}
                                    >
                                      例: {card.example}
                                    </div>
                                  )}
                                  {card.exampleJapanese && <div style={{ fontSize: "12px", color: "#555" }}>{card.exampleJapanese}</div>}
                                </>
                              ) : (
                                <div style={{ marginTop: "10px" }}>
                                  <label style={{ fontSize: "11px", color: "#8E8E93" }}>単語</label>
                                  <input
                                    value={editingDuplicateCard.card.front}
                                    onChange={(e) =>
                                      setEditingDuplicateCard({
                                        ...editingDuplicateCard,
                                        card: {
                                          ...editingDuplicateCard.card,
                                          front: e.target.value,
                                        },
                                      })
                                    }
                                    style={{ ...inputStyle, padding: "8px", fontSize: "13px" }}
                                  />

                                  <label style={{ fontSize: "11px", color: "#8E8E93" }}>読み</label>
                                  <input
                                    value={editingDuplicateCard.card.pinyin}
                                    onChange={(e) =>
                                      setEditingDuplicateCard({
                                        ...editingDuplicateCard,
                                        card: {
                                          ...editingDuplicateCard.card,
                                          pinyin: e.target.value,
                                        },
                                      })
                                    }
                                    style={{ ...inputStyle, padding: "8px", fontSize: "13px" }}
                                  />

                                  <label style={{ fontSize: "11px", color: "#8E8E93" }}>日本語訳</label>
                                  <input
                                    value={editingDuplicateCard.card.japanese}
                                    onChange={(e) =>
                                      setEditingDuplicateCard({
                                        ...editingDuplicateCard,
                                        card: {
                                          ...editingDuplicateCard.card,
                                          japanese: e.target.value,
                                        },
                                      })
                                    }
                                    style={{ ...inputStyle, padding: "8px", fontSize: "13px" }}
                                  />

                                  <label style={{ fontSize: "11px", color: "#8E8E93" }}>例文</label>
                                  <input
                                    value={editingDuplicateCard.card.example}
                                    onChange={(e) =>
                                      setEditingDuplicateCard({
                                        ...editingDuplicateCard,
                                        card: {
                                          ...editingDuplicateCard.card,
                                          example: e.target.value,
                                        },
                                      })
                                    }
                                    style={{ ...inputStyle, padding: "8px", fontSize: "13px" }}
                                  />
                                  <label style={{ fontSize: "11px", color: "#8E8E93" }}>例文の日本語訳</label>
                                  <input value={editingDuplicateCard.card.exampleJapanese ?? ""}
                                    onChange={(e) => setEditingDuplicateCard({ ...editingDuplicateCard, card: { ...editingDuplicateCard.card, exampleJapanese: e.target.value } })}
                                    style={{ ...inputStyle, padding: "8px", fontSize: "13px" }} />
                                  <button type="button" disabled={duplicateBusy} onClick={() => setEditingDuplicateCard(null)} style={secondaryButtonStyle}>キャンセル</button>
                                </div>
                              )}
                            </div>

                            <div
                              style={{
                                display: "flex",
                                gap: "6px",
                                marginTop: "12px",
                                paddingTop: "8px",
                                borderTop: "1px solid #F0F0F2",
                              }}
                            >
                              {!isEditing ? (
                                <button
                                  onClick={() =>
                                    setEditingDuplicateCard({
                                      deckName,
                                      card: { ...card },
                                    })
                                  }
                                  style={{
                                    ...secondaryButtonStyle,
                                    flex: 1,
                                    padding: "6px 8px",
                                    fontSize: "12px",
                                  }}
                                >
                                  編集
                                </button>
                              ) : (
                                <button
                                  disabled={duplicateBusy}
                                  onClick={() =>
                                    saveDuplicateCardEdit(
                                      deckName,
                                      editingDuplicateCard.card
                                    )
                                  }
                                  style={{
                                    ...primaryButtonStyle,
                                    flex: 1,
                                    padding: "6px 8px",
                                    fontSize: "12px",
                                  }}
                                >
                                  保存
                                </button>
                              )}

                              <button
                                disabled={duplicateBusy}
                                onClick={() =>
                                  deleteDuplicateCard(deckName, card.id)
                                }
                                style={{
                                  padding: "6px 8px",
                                  background: "#FDF2F2",
                                  border: "1px solid #F3D0D0",
                                  color: "#A93226",
                                  borderRadius: "8px",
                                  cursor: "pointer",
                                  fontWeight: 600,
                                  fontSize: "12px",
                                }}
                              >
                                削除
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      <section style={{margin:"20px 0",background:"#FFFFFF",border:"1px solid #E2E8E4",borderRadius:14,padding:16}}>
        <div style={{display:"flex",flexWrap:"wrap",gap:20,marginBottom:12,color:"#456B55"}}><span><strong style={{fontSize:22}}>{decks.length}</strong> デッキ</span><span><strong style={{fontSize:22}}>{decks.reduce((n,d)=>n+d.cards.length,0).toLocaleString()}</strong> 語</span></div>
        <input aria-label="デッキ名で検索" placeholder="デッキ名で検索…" value={deckQuery} onChange={e=>setDeckQuery(e.target.value)} style={{...inputStyle,marginBottom:0}}/>
        {deckQuery.trim() && !decks.some(d=>d.name.toLowerCase().includes(deckQuery.trim().toLowerCase())) && <p style={{fontSize:13,color:"#68766D"}}>一致するデッキがありません。</p>}
      </section>
      {folders.map((folder, folderIndex) => {
        const folderDecks = sortDecks(
          decks.filter((deck) => deck.folderId === folder.id)
        );

        if (deckQuery.trim() && !folderDecks.some(d=>d.name.toLowerCase().includes(deckQuery.trim().toLowerCase()))) return null;
        return (
          <section
            key={folder.id}
            style={{
              border: "1px solid #E5E5EA",
              borderRadius: "16px",
              padding: "18px",
              marginBottom: "16px",
              background: "#FFFFFF",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "15px",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "10px",
                }}
              >
                <h2
                  style={{
                    margin: 0,
                    fontSize: "16px",
                    fontWeight: 700,
                  }}
                >
                  {folder.name}
                </h2>

                <div style={{ display: "flex", gap: "4px" }}>
                  <button
                    onClick={() =>
                      moveFolderOrder(folderIndex, "up")
                    }
                    disabled={folderIndex === 0}
                    style={{
                      padding: "4px 7px",
                      fontSize: "10px",
                      cursor: "pointer",
                      border: "1px solid #E5E5EA",
                      borderRadius: "5px",
                      background: "#FAFAFC",
                    }}
                    title="上に移動"
                  >
                    ▲
                  </button>

                  <button
                    onClick={() =>
                      moveFolderOrder(folderIndex, "down")
                    }
                    disabled={folderIndex === folders.length - 1}
                    style={{
                      padding: "4px 7px",
                      fontSize: "10px",
                      cursor: "pointer",
                      border: "1px solid #E5E5EA",
                      borderRadius: "5px",
                      background: "#FAFAFC",
                    }}
                    title="下に移動"
                  >
                    ▼
                  </button>
                </div>
              </div>

              <button
                onClick={() => deleteFolder(folder.id)}
                style={{
                  border: "none",
                  background: "transparent",
                  color: "#C62828",
                  cursor: "pointer",
                  fontSize: "13px",
                }}
              >
                {tx("deck.delete")}
              </button>
            </div>

            {folderDecks.length === 0 ? (
              <p
                style={{
                  fontSize: "13px",
                  color: "#8E8E93",
                  margin: "8px 0",
                }}
              >
                デッキがありません
              </p>
            ) : (
              folderDecks.map((deck, index) =>
                deck.name.toLowerCase().includes(deckQuery.trim().toLowerCase()) ? renderDeckCard(deck, index, folderDecks) : null
              )
            )}
          </section>
        );
      })}

      {decks.some((deck) => deck.folderId === null && deck.name.toLowerCase().includes(deckQuery.trim().toLowerCase())) && (
        <section
          style={{
            border: "1px solid #E5E5EA",
            borderRadius: "16px",
            padding: "18px",
            marginBottom: "24px",
            background: "#FFFFFF",
          }}
        >
          <h2
            style={{
              margin: "0 0 15px",
              fontSize: "16px",
              fontWeight: 700,
            }}
          >
            {tx("folder.uncategorized")}
          </h2>

          {(() => {
            const uncategorizedDecks = sortDecks(
              decks.filter((deck) => deck.folderId === null)
            );

            return uncategorizedDecks.map((deck, index) =>
              deck.name.toLowerCase().includes(deckQuery.trim().toLowerCase()) ? renderDeckCard(deck, index, uncategorizedDecks) : null
            );
          })()}
        </section>
      )}

      <section
        style={{
          marginTop: "28px",
          padding: "18px",
          background: "#FFFFFF",
          border: "1px solid #E5E5EA",
          borderRadius: "16px",
        }}
      >
        <h3 style={{ margin: "0 0 12px", fontSize: "15px" }}>
          {tx("folder.new")}
        </h3>

        <div style={{ display: "flex", gap: "8px" }}>
          <input
            placeholder={tx("folder.example")}
            value={newFolderName}
            onChange={(event) => setNewFolderName(event.target.value)}
            style={{
              ...inputStyle,
              flex: 1,
              marginBottom: 0,
            }}
          />

          <button data-observe="フォルダ作成" onClick={addFolder} style={primaryButtonStyle}>
            {tx("folder.create")}
          </button>
        </div>
      </section>

      <section
        style={{
          marginTop: "16px",
          padding: "22px",
          background: "#FFFFFF",
          border: "1px solid #E5E5EA",
          borderRadius: "16px",
        }}
      >
        <h3 style={{ margin: "0 0 18px", fontSize: "16px" }}>
          {tx("deck.new")}
        </h3>

        <input
          placeholder={tx("deck.exampleName")}
          value={newDeckName}
          onChange={(event) => setNewDeckName(event.target.value)}
          style={inputStyle}
        />

        <div
          style={{
            display: "flex",
            gap: "8px",
            marginBottom: "20px",
          }}
        >
          <select
            value={newDeckLanguage}
            onChange={(event) =>
              setNewDeckLanguage(event.target.value)
            }
            style={{
              ...inputStyle,
              flex: 1,
              marginBottom: 0,
            }}
          >
            {languageOptions.map(([code, label]) => (
              <option key={code} value={code}>
                {label}
              </option>
            ))}
          </select>

          <select
            value={newDeckFolderId || ""}
            onChange={(event) =>
              setNewDeckFolderId(event.target.value || null)
            }
            style={{
              ...inputStyle,
              flex: 1,
              marginBottom: 0,
            }}
          >
            <option value="">{tx("deck.noFolder")}</option>
            {folders.map((folder) => (
              <option key={folder.id} value={folder.id}>
                {folder.name}
              </option>
            ))}
          </select>
        </div>

        <div style={{ marginBottom: "20px" }}>
          <p
            style={{
              fontSize: "13px",
              fontWeight: 600,
              margin: "0 0 10px",
            }}
          >
            デッキの表紙画像
          </p>

          {coverPreview ? (
            <div style={{ marginBottom: "12px" }}>
              <img
                src={coverPreview}
                alt="表紙プレビュー"
                style={{
                  width: "130px",
                  height: "130px",
                  objectFit: "cover",
                  borderRadius: "13px",
                  border: "1px solid #E5E5EA",
                }}
              />

              <button
                type="button"
                onClick={() => {
                  setCoverFile(null);
                  setCoverPreview("");
                }}
                style={{
                  display: "block",
                  marginTop: "8px",
                  border: "none",
                  background: "transparent",
                  color: "#B46A6A",
                  cursor: "pointer",
                  fontSize: "13px",
                }}
              >
                画像を取り消す
              </button>
            </div>
          ) : (
            <div
              style={{
                width: "130px",
                height: "130px",
                borderRadius: "13px",
                border: "1px dashed #D5D5DA",
                background: "#FAFAFC",
                display: "grid",
                placeItems: "center",
                color: "#A0A0A5",
                marginBottom: "12px",
                fontSize: "30px",
              }}
            >
              ＋
            </div>
          )}

          <input
            ref={imageInputRef}
            type="file"
            accept="image/*"
            onChange={selectCoverImage}
            style={{ display: "none" }}
          />

          <input
            ref={cameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={selectCoverImage}
            style={{ display: "none" }}
          />

          <div
            style={{
              display: "flex",
              gap: "8px",
              flexWrap: "wrap",
            }}
          >
            <button
              type="button"
              onClick={() => imageInputRef.current?.click()}
              style={secondaryButtonStyle}
            >
              画像を選択
            </button>

            <button
              type="button"
              onClick={() => cameraInputRef.current?.click()}
              style={secondaryButtonStyle}
            >
              カメラで撮影
            </button>
          </div>

          <p
            style={{
              fontSize: "11px",
              color: "#8E8E93",
              marginTop: "9px",
            }}
          >
            JPG・PNGなどの画像（10MB以下）
          </p>
        </div>

        <button
          data-observe="デッキ作成" onClick={addDeck}
          disabled={uploadingCover}
          style={{
            ...primaryButtonStyle,
            width: "100%",
            opacity: uploadingCover ? 0.6 : 1,
            cursor: uploadingCover ? "wait" : "pointer",
          }}
        >
          {uploadingCover
            ? "画像を保存しています…"
            : tx("deck.create")}
        </button>
      </section>
    </main>
  );
}

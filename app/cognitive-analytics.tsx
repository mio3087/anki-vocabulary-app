Anki Cognitive Analytics 高速化パッチ
====================================

目的
----
回答・操作ログの収集機能は維持しながら、各保存成功のたびに親コンポーネントを再描画し、分析用IndexedDBデータを全件再取得する構造を解消します。

変更1：useCognitiveRecorder の revision 更新を廃止
--------------------------------------------------
元のコード：

const [errors,setErrors]=useState(0); const [revision,setRevision]=useState(0);
const save=(store:string,value: AnswerEvent|Activity)=>{const key=store+value.id;pending.current.set(key,{store,value});void put(store,value).then(()=>{if(pending.current.get(key)?.value===value)pending.current.delete(key);setErrors(pending.current.size);setRevision(x=>x+1);}).catch(()=>setErrors(pending.current.size));};

次のコードに置き換え：

const [errors,setErrors]=useState(0);
const save=(store:string,value: AnswerEvent|Activity)=>{
  const key=store+value.id;
  pending.current.set(key,{store,value});
  void put(store,value)
    .then(()=>{
      if(pending.current.get(key)?.value===value) pending.current.delete(key);
      setErrors(current=>current===pending.current.size?current:pending.current.size);
    })
    .catch(()=>setErrors(current=>current===pending.current.size?current:pending.current.size));
};

さらに return の末尾を変更：

元：
return {begin,reset,invalidate,reveal,audio,activity,answer,errors,revision,retry};

変更後：
return {begin,reset,invalidate,reveal,audio,activity,answer,errors,retry};

変更2：CognitiveAnalytics の revision prop を削除
--------------------------------------------------
元：
export function CognitiveAnalytics({uid,revision,errors,retry,catalog=[],records=[]}:{uid:string;revision:number;errors:number;retry:()=>void;catalog?:{name:string;language:string}[];records?:SessionRecord[]}){

変更後：
export function CognitiveAnalytics({uid,errors,retry,catalog=[],records=[]}:{uid:string;errors:number;retry:()=>void;catalog?:{name:string;language:string}[];records?:SessionRecord[]}){

変更3：分析データの再取得を手動更新式に変更
--------------------------------------------
CognitiveAnalytics の state 宣言部分に次を追加：

const [refreshToken,setRefreshToken]=useState(0);
const [loadedAt,setLoadedAt]=useState<number|null>(null);

元の useEffect 全体：

useEffect(()=>{if(!open)return;let alive=true;setLoading(true);setError("");Promise.all([getAll<AnswerEvent>("answers",uid),getAll<Activity>("activities",uid)]).then(([a,b])=>{if(alive){setRows(a);setActivities(b);}}).catch(e=>{if(alive)setError(String(e));}).finally(()=>{if(alive)setLoading(false);});return()=>{alive=false;};},[uid,revision,open]);

次のコードに置き換え：

useEffect(()=>{
  if(!open) return;
  let alive=true;
  setLoading(true);
  setError("");
  Promise.all([
    getAll<AnswerEvent>("answers",uid),
    getAll<Activity>("activities",uid)
  ])
    .then(([answerRows,activityRows])=>{
      if(!alive) return;
      setRows(answerRows);
      setActivities(activityRows);
      setLoadedAt(Date.now());
    })
    .catch(e=>{
      if(alive) setError(String(e));
    })
    .finally(()=>{
      if(alive) setLoading(false);
    });
  return()=>{alive=false;};
},[uid,open,refreshToken]);

変更4：分析画面に手動更新ボタンを追加
--------------------------------------
次の箇所を探してください：

{open&&<div style={{display:"grid",gap:16,marginTop:18}}><header><small style={{color:"#6555AE",letterSpacing:".12em"}}>PERSONAL MEMORY LAB</small><h2 style={{margin:"5px 0"}}>記憶の変化を観測する</h2><p>新規回答のみ・このブラウザ内に保存。既存の学習履歴やXPは別管理。端末間同期・復元は未実装です。</p></header>

次のように変更してください：

{open&&<div style={{display:"grid",gap:16,marginTop:18}}><header><small style={{color:"#6555AE",letterSpacing:".12em"}}>PERSONAL MEMORY LAB</small><h2 style={{margin:"5px 0"}}>記憶の変化を観測する</h2><p>新規回答のみ・このブラウザ内に保存。既存の学習履歴やXPは別管理。端末間同期・復元は未実装です。</p><div style={{display:"flex",alignItems:"center",gap:10,flexWrap:"wrap",marginTop:10}}><button style={button} onClick={()=>setRefreshToken(x=>x+1)} disabled={loading}>{loading?"更新中…":"分析データを更新"}</button><small>{loadedAt?`最終取得：${new Date(loadedAt).toLocaleTimeString()}`:"未取得"}</small></div></header>

変更5：メイン画面側の props 変更
---------------------------------
メインのAnkiファイルで、次の呼び出しを探してください：

<CognitiveAnalytics key={authUser.uid} uid={authUser.uid} revision={cognitive.revision} errors={cognitive.errors} retry={cognitive.retry} records={studyRecords} catalog={decks.map(d=>({name:d.name,language:d.language}))} />

次に置き換え：

<CognitiveAnalytics key={authUser.uid} uid={authUser.uid} errors={cognitive.errors} retry={cognitive.retry} records={studyRecords} catalog={decks.map(d=>({name:d.name,language:d.language}))} />

注意
----
・answers / activities の IndexedDB 保存は維持します。
・回答イベント・操作イベントの収集内容は変更しません。
・保存失敗件数の表示と再保存ボタンは維持します。
・分析画面を開いた後の新しい記録は、自動では反映されません。「分析データを更新」を押すと最新化されます。
・このパッチは、提示された cognitive analytics コードと、会話内で確認できたメイン画面の呼び出しに基づく変更指示です。プロジェクト全体のビルド検証は未実施です。

追加で確認したい点
------------------
1. 親コンポーネントが cognitive.errors の変化で再描画される点は残ります。ただし通常の保存成功では errors の値が変わらないため、毎回の再描画を避けられます。
2. IntegratedDiscovery / ExamDiscovery の分析計算は分析画面を表示している間に実行されます。さらに大規模データで重くなる場合は、分析計算の分割・Web Worker化・IndexedDBインデックスによる期間絞り込みを次段階で検討します。
3. このパッチは既存IndexedDBデータを削除・移行しません。

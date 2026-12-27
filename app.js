(() => {
"use strict";
const $ = id => document.getElementById(id);
const editor = $("codeInput");
const API = "https://api.openai.com/v1/responses";
const API_DOC = "https://raw.githubusercontent.com/Bloxdy/code-api/main/API_REFERENCE.md";
const CALLBACK_DOC = "https://raw.githubusercontent.com/Bloxdy/code-api/main/CALLBACKS.md";
const state = { key:"", apiDoc:"", methods:new Set(), callbacks:new Set(), fix:"", aiText:"" };
const demo = 'onPlayerJoin = (playerId) => {\n  api.sendMessage(playerId, "ようこそ！");\n};';

function toast(message) {
  const el=$("toast"); el.textContent=message; el.classList.add("show");
  clearTimeout(state.timer); state.timer=setTimeout(()=>el.classList.remove("show"),2300);
}
function updateMeta() {
  const n=editor.value.split("\n").length;
  $("lineNumbers").textContent=Array.from({length:n},(_,i)=>String(i+1)).join("\n");
  $("codeStats").textContent=n+" 行 · "+editor.value.length.toLocaleString("ja-JP")+" 文字";
}
function badge(type,label) {
  $("resultBadge").className="badge"+(type?" "+type:"");
  $("resultBadge").textContent=label;
}
function addResult(type,title,detail) {
  const row=document.createElement("div"),icon=document.createElement("span"),box=document.createElement("div"),h=document.createElement("strong"),p=document.createElement("p");
  row.className="result-item "+type; icon.className="result-icon"; icon.textContent=type==="pass"?"✓":type==="warn"?"!":"×";
  h.textContent=title; p.textContent=detail; box.append(h,p); row.append(icon,box); $("resultList").append(row);
}
async function loadDocs() {
  $("docState").textContent="公式API資料を読み込み中...";
  try {
    const responses=await Promise.all([fetch(API_DOC),fetch(CALLBACK_DOC)]);
    if(!responses[0].ok||!responses[1].ok)throw new Error("Docs unavailable");
    const docs=await Promise.all(responses.map(r=>r.text()));
    state.apiDoc=docs[0];
    state.methods=new Set(Array.from(state.apiDoc.matchAll(/^##\s+([A-Za-z_$][\w$]*)\s*$/gm),m=>m[1]));
    const fence=String.fromCharCode(96,96,96);
    const begin=docs[1].indexOf(fence+"text");
    const end=begin<0?-1:docs[1].indexOf(fence,begin+fence.length+4);
    const callbackText=begin>=0&&end>begin?docs[1].slice(begin+fence.length+4,end):"";
    state.callbacks=new Set(Array.from(callbackText.matchAll(/\b[A-Za-z_$][\w$]*\b/g),m=>m[0]));
    $("docState").textContent="✓ 公式API資料を読み込み済み";
    return true;
  } catch(error) {
    $("docState").textContent="API資料を取得できないため簡易チェック";
    return false;
  }
}
function docsFor(source) {
  if(!state.apiDoc)return "公式API資料を取得できませんでした。";
  const names=[...new Set(Array.from(source.matchAll(/\bapi\.([A-Za-z_$][\w$]*)\s*\(/g),m=>m[1]))],parts=[];
  for(const name of names.slice(0,12)) {
    const match=new RegExp("^##\\s+"+name+"\\s*$","m").exec(state.apiDoc);
    if(match) {
      const start=match.index,rest=state.apiDoc.slice(start+match[0].length),next=rest.search(/^##\s+/m);
      parts.push(state.apiDoc.slice(start,next<0?start+1600:start+match[0].length+next).slice(0,1700));
    }
  }
  return parts.join("\n\n").slice(0,8000)||"使用されたAPI名に対応する説明が見つかりません。";
}
function testCode() {
  const source=editor.value,errors=[],warnings=[],passes=[];
  if(!source.trim())errors.push(["fail","コードが空です","JavaScriptコードを入力してね。"]);
  else {
    try {
      // Parse only. This function is never called.
      new Function('"use strict";\n'+source);
      passes.push(["pass","JavaScript構文","構文エラーは見つからなかったよ（コード自体は実行していません）。"]);
    } catch(e) { errors.push(["fail","JavaScript構文エラー",e.message||String(e)]); }
    if(/\bwhile\s*\(\s*true\s*\)/.test(source))warnings.push(["warn","無限ループの可能性","while (true) が見つかったよ。ゲーム処理が止まらないか確認してね。"]);
    if(/\b(?:eval|Function)\s*\(/.test(source))warnings.push(["warn","動的コード実行","eval / Function の使用が見つかったよ。できるだけ避けてね。"]);
    if(/\btick\s*=/.test(source)&&/for\s*\([^)]*;[^)]*;[^)]*\)/.test(source))warnings.push(["warn","tick内のループ","tick内のループは毎tick実行されるよ。処理量に注意してね。"]);
    const calls=[...new Set(Array.from(source.matchAll(/\bapi\.([A-Za-z_$][\w$]*)\s*\(/g),m=>m[1]))];
    if(calls.length&&state.methods.size) {
      const missing=calls.filter(n=>!state.methods.has(n)),known=calls.length-missing.length;
      if(known)passes.push(["pass","Bloxd APIメソッド名",known+" 個が公式API Referenceに見つかったよ。"]);
      if(missing.length)warnings.push(["warn","API資料に見つからないメソッド",missing.map(n=>"api."+n).join(", ")+"。名前や資料の更新状況を確認してね。"]);
    } else if(calls.length)warnings.push(["warn","API名照合","公式資料がないため照合をスキップしたよ。"]);
    else warnings.push(["warn","API呼び出し","api.method() が見つからなかったよ。意図したコードか確認してね。"]);
    const cbs=[...new Set(Array.from(source.matchAll(/^\s*((?:onPlayer|onWorld|onMob)[A-Z]\w*|tick|playerCommand|doPeriodicSave)\s*=/gm),m=>m[1]))];
    if(cbs.length&&state.callbacks.size) {
      const missing=cbs.filter(n=>!state.callbacks.has(n)),known=cbs.length-missing.length;
      if(known)passes.push(["pass","Bloxd Callback名",known+" 個が公式資料に見つかったよ。"]);
      if(missing.length)warnings.push(["warn","未確認Callback",missing.join(", ")+" は資料で確認できなかったよ。"]);
    }
  }
  $("resultList").replaceChildren();
  [...errors,...passes,...warnings].forEach(x=>addResult(...x));
  badge(errors.length?"error":warnings.length?"warning":"success",errors.length?errors.length+" 件のエラー":warnings.length?warnings.length+" 件の注意":"チェックOK");
  const summary=$("resultSummary"); summary.replaceChildren();
  const icon=document.createElement("div"),title=document.createElement("b"),p=document.createElement("p");
  icon.className="summary-symbol"; icon.textContent=errors.length?"!":warnings.length?"◇":"✓";
  title.textContent=errors.length?"構文エラーが見つかったよ":warnings.length?"確認したい点があるよ":"静的チェック完了！";
  p.textContent=errors.length+" エラー · "+warnings.length+" 注意 · "+passes.length+" OK。ゲーム内動作は別途確認してね。";
  summary.append(icon,title,p);
  return {errors,warnings,passes,docs:docsFor(source)};
}
function extractText(data) {
  if(typeof data.output_text==="string"&&data.output_text.trim())return data.output_text.trim();
  const chunks=[];
  for(const item of data.output||[])for(const c of item.content||[])if((c.type==="output_text"||c.type==="text")&&c.text)chunks.push(c.text);
  return chunks.join("\n").trim();
}
async function askAI(input,maxTokens) {
  const key=state.key||$("apiKeyInput").value.trim(),model=$("modelInput").value.trim();
  if(!key)throw new Error("OpenAI APIキーを入力してね。");
  if(!model)throw new Error("モデル名を入力してね。");
  const response=await fetch(API,{method:"POST",headers:{"Content-Type":"application/json","Authorization":"Bearer "+key},body:JSON.stringify({
    model:model,
    instructions:"あなたはBloxd.io World CodeとJavaScriptのコードレビュアーです。公式Bloxdy/code-api資料を優先し、未確認のAPI名や引数を作らないでください。実ゲーム内動作を保証できると誤解させないでください。日本語で回答してください。",
    input:input,max_output_tokens:maxTokens
  })});
  const data=await response.json().catch(()=>({}));
  if(!response.ok)throw new Error(data.error&&data.error.message?data.error.message:"APIエラー HTTP "+response.status);
  const text=extractText(data); if(!text)throw new Error("AIの応答が空でした。モデル名を確認してね。");
  return text;
}
function connection(kind,message) {
  $("connectionStatus").textContent="● "+message;
  $("connectionStatus").style.color=kind==="ok"?"var(--green)":kind==="error"?"var(--red)":"var(--muted)";
}
async function connectAI() {
  const key=$("apiKeyInput").value.trim();
  if(!key){connection("error","APIキーを入力してね。");return;}
  $("connectButton").disabled=true;$("connectButton").textContent="確認中...";
  state.key=key;connection("","OpenAI APIに接続中...");
  try { await askAI("「接続成功」とだけ返答してください。",60); connection("ok","接続成功 · "+$("modelInput").value.trim());toast("AI接続に成功したよ！"); }
  catch(e){state.key="";connection("error",e.message);}
  finally{$("connectButton").disabled=false;$("connectButton").textContent="APIキーを確認";}
}
function setBusy(busy,label){$("reviewButton").disabled=busy;$("fixButton").disabled=busy;$("aiState").textContent=label;}
async function aiTask(mode) {
  if(!editor.value.trim()){toast("先にコードを入力してね。");return;}
  const report=testCode();setBusy(true,mode==="fix"?"修正案を作成中...":"AIが確認中...");
  $("aiOutput").textContent="AIにコードを送信中...";$("applyFixButton").disabled=true;$("copyAiButton").disabled=true;state.fix="";
  try {
    if(!state.apiDoc)await loadDocs();
    const task=mode==="fix"
      ?"コードの問題を修正してください。修正後のコード全文を必ず <FIXED_CODE> と </FIXED_CODE> で囲み、その前後に日本語で修正点を説明してください。公式資料にないAPIを推測で追加しないでください。"
      :"コード全体をレビューし、問題・理由・修正方法を重要度順に日本語で説明してください。確実な問題と推測・要確認事項を分けてください。";
    const prompt=[task,"","## 静的テスト","エラー "+report.errors.length+" / 注意 "+report.warnings.length+" / OK "+report.passes.length,
      report.errors.concat(report.warnings).map(x=>"- "+x[1]+": "+x[2]).join("\n"),"",
      "## 公式Bloxd API資料",report.docs,"","## 対象コード","<SOURCE_CODE>",editor.value,"</SOURCE_CODE>"].join("\n");
    const answer=await askAI(prompt,mode==="fix"?5000:3000);state.aiText=answer;$("aiOutput").replaceChildren();
    if(mode==="fix") {
      const match=answer.match(/<FIXED_CODE>([\s\S]*?)<\/FIXED_CODE>/i);
      if(match&&match[1].trim()) {
        state.fix=match[1].trim();
        const explanation=document.createElement("div"),pre=document.createElement("pre");
        explanation.textContent=(answer.slice(0,match.index)+"\n"+answer.slice(match.index+match[0].length)).trim()||"修正案を確認してから適用してね。";
        pre.className="ai-code";pre.textContent=state.fix;$("aiOutput").append(explanation,pre);$("applyFixButton").disabled=false;
      } else $("aiOutput").textContent=answer+"\n\n修正コードを判定できなかったため自動適用は無効にしたよ。";
    } else $("aiOutput").textContent=answer;
    $("copyAiButton").disabled=false;$("aiState").textContent="完了";
  } catch(e) {$("aiOutput").textContent="AI処理に失敗したよ。\n"+e.message+"\nAPIキー・モデル名・利用枠・ネットワークを確認してね。";$("aiState").textContent="エラー";}
  finally{setBusy(false,$("aiState").textContent);}
}
async function copyText(text){try{await navigator.clipboard.writeText(text);toast("コピーしたよ！");}catch(e){toast("コピーできなかったよ。手動で選択してね。");}}
editor.addEventListener("input",updateMeta);
editor.addEventListener("scroll",()=>{$("lineNumbers").scrollTop=editor.scrollTop;});
editor.addEventListener("keydown",e=>{if(e.key==="Tab"){e.preventDefault();editor.setRangeText("  ",editor.selectionStart,editor.selectionEnd,"end");updateMeta();}if((e.ctrlKey||e.metaKey)&&e.key==="Enter"){e.preventDefault();testCode();}});
$("testButton").addEventListener("click",()=>{testCode();toast("静的チェックが終わったよ。");});
$("sampleButton").addEventListener("click",()=>{editor.value=demo;updateMeta();testCode();toast("サンプルを読み込んだよ。");});
$("clearButton").addEventListener("click",()=>{editor.value="";updateMeta();$("resultList").replaceChildren();$("resultSummary").textContent="コードを入力してテストしてね。";badge("","未テスト");});
$("copyCode").addEventListener("click",()=>copyText(editor.value));
$("downloadCode").addEventListener("click",()=>{const url=URL.createObjectURL(new Blob([editor.value],{type:"text/javascript;charset=utf-8"}));const a=document.createElement("a");a.href=url;a.download="bloxd-world-code.js";a.click();URL.revokeObjectURL(url);toast("ファイルを保存したよ。");});
$("fileInput").addEventListener("change",async e=>{const f=e.target.files&&e.target.files[0];if(!f)return;try{editor.value=await f.text();updateMeta();toast(f.name+" を読み込んだよ。");}catch(err){toast("ファイルを読み込めなかったよ。");}e.target.value="";});
$("showKeyButton").addEventListener("click",()=>{const input=$("apiKeyInput");input.type=input.type==="password"?"text":"password";});
$("connectButton").addEventListener("click",connectAI);
$("forgetKeyButton").addEventListener("click",()=>{state.key="";$("apiKeyInput").value="";connection("","未接続 · キーを消去したよ");toast("APIキーを消去したよ。");});
$("reviewButton").addEventListener("click",()=>aiTask("review"));
$("fixButton").addEventListener("click",()=>aiTask("fix"));
$("applyFixButton").addEventListener("click",()=>{if(!state.fix)return;editor.value=state.fix;updateMeta();testCode();$("applyFixButton").disabled=true;toast("修正案をエディターに適用したよ。");});
$("copyAiButton").addEventListener("click",()=>copyText(state.aiText));
updateMeta();loadDocs();
})();
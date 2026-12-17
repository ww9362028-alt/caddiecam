"use strict";
self.asset = path => self.localAssets?.[path] || path;
const $ = id => document.getElementById(id);
const video = $("video"), voice = new Speech.Voice(video);
const analyzer = new Caddie.Analyzer();
const canvas = document.createElement("canvas");
canvas.width=Caddie.W; canvas.height=Caddie.H;
const ctx=canvas.getContext("2d",{willReadFrequently:true});
const clubNames={driver:"一号木", wood:"球道木", iron:"铁杆", putter:"推杆"};
const outcomes={practice:"空挥",hit:"击球",unknown:"待确认"};
const messages={ready:"识别到击球准备",swing:"识别到正在挥杆",practice:"识别到空挥",hit:"识别到击球",unknown:"未看清是否击中"};
const examples=[["D62","球道练习",14],["M1","练习场开球",9],["D17","发球台开球",14],["D57","果岭推球",10],["M14","连续试挥",18]];
const clock=s=>[Math.floor(s/60),Math.floor(s%60)].map(n=>String(n).padStart(2,"0")).join(":");
const icon=name=>'<svg aria-hidden="true"><use href="#'+name+'"/></svg>';
let mode="history", source, blobURL, capture, lastPrompt, active, shots=[], state="idle", nextTick=0;
let reviewing=false, listening=false, changing=false, timer, cameraStart, version=0;
let pauseEach=false, lastClub=null, inFlight=null, resumeAfterEdit=false;
let lastSample=null, frameGap=false, cameraOffset6=null;
let libraryURLs=[];
let saveURL, muted=false;
const savedName=entry=>new Date(entry.time).toLocaleString("zh-CN",{month:"numeric",day:"numeric",hour:"2-digit",minute:"2-digit",second:"2-digit"});

function node(tag,text,cls) {
  const el=document.createElement(tag);
  if(text) el.textContent=text;
  if(cls) el.className=cls;
  return el;
}
function action(label,callback,cls){
  const button=node("button",label,cls);
  button.onclick=callback;
  return button;
}
function toast(text) {
  $("toast").textContent=text;
  $("toast").hidden=false;
  clearTimeout(timer);
  timer=setTimeout(()=>$("toast").hidden=true,3000);
}
function say(text,...keys){
  $("caption").textContent=text;
  if(keys.length) return voice.say(keys,text);
}
function announce(text,key){
  lastPrompt=[text,key];
  return voice.enqueue([key],text);
}
function targetShot(){
  return active || inFlight || shots.at(-1);
}
function stage(title,badge,on=true) {
  $("stageText").textContent=title;
  $("stageStatus").textContent=badge;
  $("stageStatus").classList.toggle("active",on);
}
function missingDecision(s){
  return !s || s.outcome==="unknown" || (!supportsImpactSound(s.model) && !s.club);
}
function decisionText(s){
  if(supportsImpactSound(s?.model))return {hit:"已击中",practice:"空挥",unknown:"待确认"}[s.outcome];
  return outcomes[s?.outcome];
}
function readout(shot){
  $("outcome").textContent=decisionText(shot) || "—";
  $("club").textContent=shot ? shot.name || clubNames[shot.club] || (supportsImpactSound(shot.model)?"选填":"待补充") : "—";
  $("changeClub").hidden=!shot || !!active;
}
function formatShot(shot) {
  return decisionText(shot)+(supportsImpactSound(shot.model) && !shot.club?"":" · "+(shot.name || clubNames[shot.club] || "未识别杆型"));
}
function renderLog(){
  const log=$("events");
  log.replaceChildren();
  $("downloadLog").disabled=!shots.length;
  const hits=shots.filter(s=>s.outcome==="hit").length;
  const practice=shots.filter(s=>s.outcome==="practice").length;
  const unsure=shots.length-hits-practice;
  $("totals").textContent=shots.length ? hits+" 次击球 · "+practice+" 次空挥"+(unsure?" · "+unsure+" 次待确认":"") : "0 次挥杆";
  if(!shots.length) log.append(node("p","挥杆后可在这里查看记录、修改结果。","empty"));
  shots.forEach((s,i)=>{
    const item=action("",()=>beginEdit(s),"item");
    const pending=(missingDecision(s) || s===active) && !s.feedback;
    const reason=s.outcome===s.detectedOutcome ? s.reason : "原判断为"+outcomes[s.detectedOutcome];
    item.append(node("b",(s.model||"V1")+" · "+clock(s.onset)),node("span",formatShot(s)),node("small",reason),node("span","","spacer"),
      node("em",s.feedback || (pending?"待确认":"已记录"),pending?"pending":""));
    item.setAttribute("aria-label","修改第"+(i+1)+"次挥杆");
    log.append(item);
  });
}
function hideChoices(){
  $("confirmBox").hidden=$("editBox").hidden=true;
  $("numbers").replaceChildren();
}
function clearRun(){
  Review.end();stopV5();
  version++;
  voice.stopListening?.();
  voice.silence();
  lastPrompt=null;
  active=null;
  inFlight=null;
  resumeAfterEdit=false;
  lastSample=null;
  if(capture)liveSince=(performance.now()-cameraStart)/1000;
  frameGap=false;
  reviewing=false;
  shots=[];
  nextTick=0;
  analyzer.reset();
  state="idle";
  hideChoices();
  readout();
  renderLog();
}
// The user supplies a number. The model only distinguishes four club families.
// Keep this choice for consecutive swings in the same family in this page.
function rememberClub(shot){
  if(shot.club) lastClub={club:shot.club,name:shot.name};
}
function showPending(shot){
  const ready=state==="ready";
  stage(ready ? messages.ready : messages.swing,ready ? "准备中" : "挥杆中");
  readout(shot);
  if(!ready) return say(large()?"检测到挥杆，正在判断是否击中。":"正在判断空挥或击球。");
  if(shot.feedback) return say("当前用杆已更新，等待起杆。");
  say(shot.question || "正在观察起杆动作。");
}
function beginPreparation(e){
  active=null;
  reviewing=resumeAfterEdit=false;
  capture?.begin();
  hideChoices();
  const same=e.club && lastClub?.club===e.club;
  const shot=inFlight={readyClub:e.club,club:e.club,name:same ? lastClub.name : undefined};
  if(!same && !large()) {
    shot.question=e.club ? "使用的是"+clubNames[e.club]+"，您需要修改吗？" : "暂时没看清球杆，请补充杆号。";
  }
  showPending(shot);
  rememberClub(shot);

  // Queue the question in the same callback as the ready notification. A
  // quick takeaway must not move it behind the swing or start a second one.
  announce(messages.ready,"ready");
  if(!shot.question) return;
  const key=e.club ? "ask_"+e.club : "missing";
  const prompt=announce(shot.question,key);
  lastPrompt=[messages.ready+"。"+shot.question,"ready",key];
  if(!$("handsFree").checked || !voice.enabled) return;
  const run=version;
  const hold=mode==="history" && !video.paused;
  if(hold) video.pause();
  prompt.then(done=>{
    if(run!==version || inFlight!==shot || state!=="ready" ||
       listening || document.hidden || $("guide").open) return;
    if(done && !shot.feedback && !active && $("handsFree").checked){
      return listenToCommand(true,hold);
    }
    if(hold && !active && !video.ended) play();
  });
}
function showResult(shot){
  stage(supportsImpactSound(shot.model) && shot.outcome==="hit"?"已击中球":messages[shot.outcome],decisionText(shot));
  readout(shot);
  if(!shot.manualClub && shot.readyClub && shot.readyClub!==shot.club){
    return say("挥杆后已将"+clubNames[shot.readyClub]+"修正为"+clubNames[shot.club]+"。");
  }
  say(shot.outcome!==shot.detectedOutcome ? "已按您的选择更新记录。" : shot.reason);
}
function handleEvent(e){
  if(!e) return;
  if(!cloud())Review.add(e);
  state=e.kind;
  if(state==="ready"){
    beginPreparation(e);
  }else if(state==="swing"){
    if(!inFlight) inFlight={};
    inFlight.onset=e.at;
    showPending(inFlight);
    announce(messages.swing,"swing");
  }else if(state==="result"){
    const earlier=model==="V9" && pendingV9.get(e.onset);
    const swing=earlier || inFlight || {};
    if(earlier)pendingV9.delete(e.onset);
    else inFlight=null;
    // Late visual evidence may refine the estimate, but a correction entered
    // at address belongs to this shot and has priority over both estimates.
    const shot={...e,...swing,model,runIndex:Review.index(),detectedClub:e.club,detectedOutcome:e.outcome};
    if(!shot.manualClub && e.club && shot.club!==e.club) {
      shot.club=e.club;
      delete shot.name;
    }
    // Seeking back through an already counted swing should not inflate totals
    // or erase corrections to that swing.
    const prior=mode==="history" && shots.find(s=>s.model===model && Math.abs(s.onset-e.onset)<.8);
    if(prior){
      showResult(prior);
      rememberClub(prior);
      announce(messages[prior.outcome],prior.outcome);
      return;
    }
    shots.push(shot);
    rememberClub(shot);
    capture?.finish(shot);
    if(earlier && inFlight)capture?.begin();
    const wait=mode==="history" && pauseEach && !shot.feedback;
    active=wait ? shot : null;
    reviewing=resumeAfterEdit=false;
    hideChoices();
    if(wait){
      video.pause();
      $("yes").disabled=missingDecision(shot);
      $("confirmBox").hidden=false;
      if($("yes").disabled) edit();
    }
    renderLog();
    if(earlier && inFlight && !wait){
      state=inFlight.onset==null?"ready":"swing";
      showPending(inFlight);
    }else showResult(shot);
    updatePlay();
    announce(messages[shot.outcome],shot.outcome);
  }else{
    inFlight=null;
    readout();
    capture?.finish(null);
    stage("正在观察","识别中");
    say("没有检测到完整挥杆，继续观察。");
  }
}
function beginEdit(shot){
  if(!shot) return;
  if(active && active!==shot) return toast("请先完成当前这一杆的修改。");
  if(mode==="history" && !video.paused) {
    resumeAfterEdit=true;
    video.pause();
  }
  reviewing=!active || reviewing;
  active=shot;
  readout(shot);
  edit();
  stage(shot===inFlight ? "修改当前用杆" : "修改第 "+(shots.indexOf(shot)+1)+" 次挥杆","修改中");
  say(supportsImpactSound(shot.model)?"请选择击球或空挥，球杆可选填。":"选择球杆，或直接说出杆号。");
  updatePlay();
  $("editBox").scrollIntoView?.({block:"nearest"});
}
$("changeClub").onclick=()=>beginEdit(targetShot());
function closeEdit(resume){
  active=null;
  reviewing=resumeAfterEdit=false;
  hideChoices();
  updatePlay();
  if(resume && mode==="history" && !video.ended && !document.hidden) play();
}
function resolveShot(feedback,voiceKey){
  if(!active) return;
  const shot=active;
  const underway=shot===inFlight;
  if(feedback!=="已跳过" && missingDecision(shot)) {
    edit();
    say(shot.outcome==="unknown" ? "请补充是空挥还是击球。" : "请补充球杆类型。");
    return;
  }
  const resume=resumeAfterEdit || !reviewing;
  shot.feedback=feedback;
  Review.correction(shot);
  if(underway || shot===shots.at(-1)) rememberClub(shot);
  Recordings.amend(shot).catch(()=>toast("记录已修改，无法更新本机短片标签。"));
  stage(feedback,feedback);
  say((underway ? (shot.name || clubNames[shot.club] || "当前用杆") : formatShot(shot))+" · "+feedback,voiceKey);
  closeEdit(resume);
  readout(shot);
  renderLog();
}
function edit(){
  if(!active) return;
  $("changeClub").hidden=true;
  $("confirmBox").hidden=true;
  $("editBox").hidden=false;
  $("numbers").replaceChildren();
  const choices=$("choices");
  choices.replaceChildren();
  for(const [key,name] of Object.entries(clubNames)) {
    choices.append(action(name,()=>{
      if(!["iron","wood"].includes(key)) return command(name);
      const numbers=$("numbers");
      numbers.replaceChildren(action("只记"+name,()=>command(name)));
      for(const n of (key==="wood" ? [3,5,7,9] : [2,3,4,5,6,7,8,9])) {
        const number=n+"号"+(key==="wood"?"木":"铁");
        numbers.append(action(number,()=>command(number)));
      }
      numbers.scrollIntoView?.({block:"nearest"});
    }));
  }
  for(const k of (active===inFlight ? [] : ["practice","hit"])) {
    choices.append(action("改为"+outcomes[k],()=>command(outcomes[k])));
  }
}
function command(input){
  voice.start();
  const shot=targetShot();
  const parsed=Speech.parseCommand(input,shot?.club);
  switch(parsed.action){
    case "hello": return say("你好，我在。","idle");
    case "help": return say("可以说「确认」「不对」「七号铁」「当前状态」「再说一遍」或「跳过」。","help");
    case "repeat": return lastPrompt ? say(...lastPrompt) : say("我在，等你准备击球。","idle");
    case "status":
      if(state==="ready") return say(messages.ready,"ready");
      if(state==="swing") return say(messages.swing,"swing");
      if(shot) return say("最近一次 · "+formatShot(shot),shot.outcome,...(shot.club?[shot.club]:[]));
      return say("我在，等待准备击球。","idle");
    case "retry": return say("没听清，请再说一次或点选。","retry");
  }
  if(!shot) return say("还没有挥杆记录，完成一杆后可以确认。","idle");
  if(parsed.action==="no") {
    beginEdit(shot);
    return say("请选正确的球杆，或说「七号铁」。","correct");
  }
  if(!active){active=shot;reviewing=true}
  switch(parsed.action) {
    case "skip": return resolveShot("已跳过","skip");
    case "yes": return resolveShot("已确认","confirmed");
    case "club":
      shot.club=parsed.club;
      shot.name=parsed.name;
      shot.manualClub=true;
      delete shot.question;
      break;
    case "outcome":
      shot.outcome=parsed.outcome;
      break;
  }
  if(shot!==inFlight && missingDecision(shot))Review.correction({...shot,feedback:"修改中"});
  renderLog();
  readout(shot);
  resolveShot("已修改","updated");
}
$("chat").onsubmit=e=>{e.preventDefault();command($("command").value);$("command").value=""};
$("yes").onclick=()=>command("确认");
$("no").onclick=()=>command("不对");
$("skip").onclick=()=>command("跳过");
$("cancelEdit").onclick=()=>{
  if(reviewing){
    const shot=active, resume=resumeAfterEdit;
    closeEdit(resume);
    if(shot===inFlight) showPending(shot);
    else showResult(shot);
    return;
  }
  $("editBox").hidden=true;
  $("confirmBox").hidden=false;
  $("yes").disabled=missingDecision(active);
  say("可以确认、跳过或输入杆号。","again");
};
document.querySelectorAll(".quick button").forEach(b=>b.onclick=()=>command(b.textContent));
$("repeatBtn").onclick=()=>command("再说一遍");
$("voice").onclick=()=>{
  voice.enabled=!voice.enabled;
  $("voice").setAttribute("aria-pressed",voice.enabled);
  $("voice").innerHTML=icon(voice.enabled?"volume":"mute")+(voice.enabled?"播报开":"播报关");
  if(!voice.enabled) voice.silence();
  else command("当前状态");
};
$("speak").onclick=()=>listenToCommand(false);
async function listenToCommand(automatic,held=false){
  if(listening) return voice.stopListening?.();
  if(!navigator.mediaDevices?.getUserMedia) {
    if(held && !active && !video.ended) play();
    return toast("请使用 HTTPS 或本机地址开启麦克风，也可以打字。");
  }
  const run=version;
  const resume=mode==="history" && (held || !video.paused);
  const target=targetShot();
  listening=true;
  if(mode==="history") video.pause();
  $("speak").classList.add("listening");
  say("请说一句指令，说完稍等或再点一下。");
  try{
    const {audio,rate}=await voice.listen(capture?.stream);
    if(run!==version || (automatic && targetShot()!==target)) return;
    const text=Speech.match(audio,rate,personal);
    if(!text && automatic) {
      if(target && target===inFlight) showPending(target);
      return;
    }
    if(text) toast("听到「"+text+"」");
    command(text);
  }catch{
    if(run===version) say("麦克风不可用，请允许麦克风权限或直接输入指令。");
  }finally{
    listening=false;
    $("speak").classList.remove("listening");
    if(run===version && resume && !document.hidden && !video.ended) {
      if(active) resumeAfterEdit=true;
      else if(video.paused) play();
    }
  }
}
let personal={};
try{personal=JSON.parse(localStorage.getItem("caddie-phrases")||"{}")}catch{}
for(const phrase of new Set(self.caddieCommands.map(([word])=>word))){
  $("phrase").add(new Option(phrase,phrase));
}
$("enroll").onclick=async()=>{
  if(listening) return;
  const key=$("phrase").value;
  listening=true;
  $("enroll").disabled=true;
  $("enrollStatus").textContent="请说「"+key+"」";
  try{
    const {audio,rate}=await voice.listen(capture?.stream);
    const frames=Speech.features(audio,rate);
    if(frames.length<12) throw new Error();
    personal[key]=frames;
    $("enrollStatus").textContent="已记住「"+key+"」";
    try{localStorage.setItem("caddie-phrases",JSON.stringify(personal))}
    catch{$("enrollStatus").textContent="仅本次可用"}
  }catch{
    $("enrollStatus").textContent="没听清，请检查麦克风";
  }finally{
    listening=false;
    $("enroll").disabled=false;
  }
};
$("forget").onclick=()=>{
  personal={};
  try{localStorage.removeItem("caddie-phrases")}catch{}
  $("enrollStatus").textContent="已清除";
};
$("helpButton").onclick=()=>{
  if(mode==="history") video.pause();
  $("guide").showModal();
};
$("close").onclick=()=>$("guide").close();
$("downloadLog").onclick=()=>{
  const blob=new Blob([JSON.stringify({video:$("sourceTitle").textContent,model,shots,test:Review.current()},null,2)],{type:"application/json"});
  const link=node("a");
  link.download="CaddieCam-"+Date.now()+".json";
  link.href=URL.createObjectURL(blob);
  link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),30000);
};

function updatePlay(){
  const paused=video.paused;
  const ended=video.ended;
  $("heroPlay").hidden=mode==="live" || !paused || !!active;
  $("heroPlay").innerHTML=icon(ended?"rotate":"play");
  $("heroPlay").setAttribute("aria-label",ended?"重新播放":"播放并识别");
  $("playBtn").innerHTML=icon(paused?(ended?"rotate":"play"):"pause");
  $("playBtn").setAttribute("aria-label",active?"查看待处理挥杆":paused?(ended?"重新播放视频":"播放"):"暂停");
}
function setPlaybackMode(step){
  pauseEach=step;
  $("stepMode").setAttribute("aria-pressed",step);
  $("continuous").setAttribute("aria-pressed",!step);
  if(!step && active && !reviewing && $("editBox").hidden){
    const shot=active;
    closeEdit(true);
    showResult(shot);
    renderLog();
  }else if(state==="idle"){
    say(step?"每杆结束后暂停，确认或修改后继续。":large()?"挥杆后自动判断是否击中，点记录可以修改。":"准备时播报杆型，同一杆型只问一次。");
  }
}
$("continuous").onclick=()=>setPlaybackMode(false);
$("stepMode").onclick=()=>setPlaybackMode(true);
$("restart").onclick=()=>{
  if(mode!=="history" || !source) return;
  lastClub=null;
  selectSource(source,true);
};
function buffering(message=""){
  $("bufferHint").hidden=!message;
  $("bufferHint").textContent=message;
}
function resetVideo(){
  buffering();
  video.pause();
  video.srcObject=null;
  video.removeAttribute("src");
  video.removeAttribute("poster");
  video.load();
  if(blobURL){URL.revokeObjectURL(blobURL);blobURL=null}
  $("screen").classList.remove("portrait");
  $("elapsed").textContent=$("timer").textContent=clock(0);
  $("seek").value=0;
  $("duration").textContent="--:--";
  $("seek").disabled=true;
}
function modeUI(name){
  mode=name;
  const live=mode==="live";
  $("capture").hidden=$("placeholder").hidden= !live;
  $("nativeButton").hidden=true;
  $("library").hidden=$("controls").hidden=$("playback").hidden=live;
  $("live").setAttribute("aria-pressed",live);
  $("historyMode").setAttribute("aria-pressed",!live);
  $("saveStatus").hidden=true;
  $("uploadOptions").hidden=!live;
  if(!transferring && !needsRetry) $("delivery").hidden=true;
  video.muted=live;
  if(!live) setMuted(false);
  updatePlay();
}
function selectSource(item,auto=false) {
  compareRuns={};
  clearRun();
  resetVideo();
  modeUI("history");
  source=item;
  Review.open(item.entry||null);
  showModel();
  $("sourceTitle").textContent=item.title;
  if(item.key) video.poster=asset("assets/clips/"+item.key+".jpg");
  video.src=item.blob ? (blobURL=URL.createObjectURL(item.blob)) : asset("assets/clips/"+item.key+".mp4");
  stage("等待播放","第一人称",false);
  setPlaybackMode(pauseEach);
  document.querySelectorAll(".card").forEach(b=>b.setAttribute("aria-pressed",b.dataset.key===item.key));
  if(auto) {
    $("screen").scrollIntoView?.({block:"nearest"});
    play();
  }
}
async function play(){
  if(mode!=="history") return;
  if(cloud() && !gallery() && permitted!==model)return askCloud(play);
  if(cloud() && (v5Failed || (remote && pauseAt && Date.now()-pauseAt>34000))){
    Review.end("restart");stopV5();inFlight=null;state="idle";lastSample=null;nextTick=0;showModel();
  }
  pauseAt=0;
  if(active){
    const box=$("editBox").hidden ? $("confirmBox") : $("editBox");
    box.scrollIntoView?.({block:"nearest"});
    return toast("请先完成本杆操作，或选择连续播放。");
  }
  if(video.error && source?.key){
    video.src=asset("assets/clips/"+source.key+".mp4");
    video.load();
  }
  if(video.readyState<3) buffering("正在缓冲…");
  if(video.ended){lastClub=null;clearRun();video.currentTime=0}
  voice.start();
  setMuted(muted);
  try{
    await video.play();
    if(state==="idle"){
      stage("正在观察","识别中");
      say("正在分析第一人称画面。");
    }
  }catch(e){
    if(e.name!=="AbortError") toast("无法播放，建议选择手机支持的 MP4 视频。");
  }
}
function togglePlay(){
  if(mode==="history") video.paused ? play() : video.pause();
}
$("heroPlay").onclick=$("playBtn").onclick=video.onclick=togglePlay;
function setMuted(value){
  muted=value;
  // Mute only the speaker. Keep the impact meter connected to the source.
  if(voice.player) voice.original.gain.value=muted ? 0 : .45;
  video.muted=muted && !voice.player;
  $("sound").innerHTML=icon(muted?"mute":"volume");
  $("sound").setAttribute("aria-label",muted?"开启视频原声":"关闭视频原声");
}
$("sound").onclick=()=>{voice.start();setMuted(!muted)};
video.onplay=()=>{
  if(mode==="history" && active) video.pause();
  updatePlay();
};
video.onpause=()=>{if(mode==="history" && !video.ended)Review.pause();pauseAt=Date.now();buffering();updatePlay()};
video.onwaiting=()=>{if(mode==="history" && !video.paused) buffering("正在缓冲…")};
video.onprogress=()=>{
  if(mode!=="history" || video.paused || $("bufferHint").hidden || !video.buffered?.length || !Number.isFinite(video.duration))return;
  const pct=Math.min(100,Math.round(100*video.buffered.end(video.buffered.length-1)/video.duration));
  if(pct>0) buffering("正在缓冲 "+pct+"%");
};
video.onplaying=()=>buffering();
video.oncanplay=()=>buffering();
video.onloadedmetadata=()=>{
  $("screen").classList.toggle("portrait",video.videoHeight>video.videoWidth);
  if(mode==="history" && Number.isFinite(video.duration)){
    $("duration").textContent=clock(Math.round(video.duration));
    $("seek").max=video.duration;
    $("seek").disabled=false;
  }
};
video.ontimeupdate=()=>{
  if(mode==="history"){
    $("elapsed").textContent=clock(video.ended ? Math.round(video.duration) : video.currentTime);
    $("seek").value=video.currentTime;
    // Some browsers throttle video-frame callbacks while the player is out
    // of view. Sample the current frame only if a callback was missed.
    if(video.currentTime-(lastSample ?? 0)>.29) inspectFrame(video.currentTime);
  }
};
$("seek").oninput=()=>{
  version++;
  analyzer.reset();
  Review.end("seek");stopV5();showModel();
  if(gallery()){
    const start=Number($("seek").value);
    cursor=gallery().events.filter(e=>e.at<start).length;
  }
  nextTick=0;
  lastSample=null;
  active=inFlight=null;
  reviewing=resumeAfterEdit=false;
  hideChoices();
  readout();
  updatePlay();
  state="idle";
  voice.silence();
  video.currentTime=Number($("seek").value);
  stage(video.paused?"已暂停":"正在观察","重新识别",false);
  say("从当前位置重新识别。");
};
video.onended=async()=>{
  if(mode!=="history") return;
  if(cloud()){
    const epoch=version;
    await finishV5();
    if(version!==epoch || v5Failed)return;
  }else if(video.currentTime-(lastSample ?? 0)>.55) frameGap=true;
  else handleEvent(analyzer.finish(video.currentTime));
  Review.end("complete");
  if(!active){
    inFlight=null;
    if(frameGap) {
      stage("回放有跳帧","已结束",false);
      say("部分画面未能分析，可能漏记挥杆。建议从头播放复核。");
    }else if(shots.length){
      stage("回放结束","已结束",false);
      say($("totals").textContent+"。可在本次记录中修改。");
    }else{
      stage("回放结束","已结束",false);
      say("未识别到完整挥杆。可选择其他片段，或从准备前开始播放。");
    }
    readout(shots.at(-1));
  }
  updatePlay();
};
video.onerror=()=>{
  Review.end("interrupted");buffering();
  if(mode==="history" && video.getAttribute("src")){
    stage("视频无法播放","读取失败",false);
    say(source?.key ? "样片加载失败，点播放重试。" : "请选择手机支持的 MP4、MOV 或 WebM 文件。");
  }
};

// Sample on the media clock, independent of the screen refresh rate and inference time.
function inspect(now,meta){
  schedule();
  inspectFrame(meta?.mediaTime ?? video.currentTime);
}
function inspectFrame(mediaTime){
  if(video.paused || video.seeking || video.readyState<2 || changing) return;
  let t=mode==="live" ? (performance.now()-cameraStart)/1000 : mediaTime;
  // Tie V6 samples to the camera's frame timestamps. A late animation callback must
  // not erase the following frame or let a 60 Hz source double the inference rate.
  if(model==="V6" && mode==="live" && Number.isFinite(mediaTime)){
    if(lastSample===null || cameraOffset6===null || Math.abs(mediaTime+cameraOffset6-t)>.25)
      cameraOffset6=t-mediaTime;
    t=mediaTime+cameraOffset6;
  }
  if(!Number.isFinite(t) || t+(model==="V6" ? .008 : .0001)<nextTick) return;
  if(model==="V6" && lastSample!==null && t-lastSample<=.012) return;
  // Apply the same duplicate-frame gate as Session.capture before logging a V9 sample.
  if(model==="V9" && lastSample!==null && t<=lastSample+.012)return;
  if(mode==="history" && !gallery() && lastSample!==null && t-lastSample>.55) frameGap=true;
  lastSample=t;
  // One observation per presented frame. Tolerate small jitter in 29.97 fps sources.
  nextTick=model==="V6" ? ((t-nextTick>1/30 ? t : nextTick)+1/30) : large()?Math.max(t+.012,Math.min(t+1/30,nextTick+1/30)):(Math.floor(8*t+.0008)+1)/8;
  if(mode==="live") $("timer").textContent=clock(t);
  try {
    if(!gallery() && (!cloud() || (permitted===model && !v5Failed)))Review.frame(t);
    if(cloud()){analyzeV5(t);return}
    ctx.drawImage(video,0,0,canvas.width,canvas.height);
    const rgba=ctx.getImageData(0,0,canvas.width,canvas.height).data;
    handleEvent(analyzer.frame(rgba,t,voice.impact()));
  }catch(err){
    console.error(err);
    nextTick=Infinity;
    if(mode==="history") video.pause();
    say("读不到画面，请从本机选择视频，或通过应用地址打开。");
  }
}
// A live preview can keep advancing after the browser stops calling inspect.
// Only sample newly presented frames, and yield immediately to normal callbacks.
let liveSince=0, frameTicket=null;
function liveAge(){
  return (performance.now()-cameraStart)/1000 - (lastSample??liveSince);
}
function schedule(){
  if(video.requestVideoFrameCallback)frameTicket=video.requestVideoFrameCallback(inspect);
  else frameTicket=requestAnimationFrame(inspect);
}
function rearmFrames(){
  if(frameTicket!==null){
    if(video.requestVideoFrameCallback)video.cancelVideoFrameCallback?.(frameTicket);
    else cancelAnimationFrame(frameTicket);
  }
  schedule();
}
function guardLiveFrames(){
  liveSince=0;
  const owner=capture;
  let observed=null, fallback=false, counter=0, media=video.currentTime, warned=false;
  function check(){
    if(owner!==capture){
      if(fallback)rearmFrames();
      return;
    }
    if(!changing && large() && permitted===model && !v5Failed){
      const age=liveAge();
      if(lastSample!==observed){
        fallback=false;
        counter=video.getVideoPlaybackQuality?.().totalVideoFrames||0;
        media=video.currentTime;
      }
      if(age>.12 && !fallback){
        fallback=true;
        rearmFrames();
      }
      if(fallback && age>.021 && !video.paused && !video.seeking && video.readyState>=2){
        const count=video.getVideoPlaybackQuality?.().totalVideoFrames||0;
        const time=video.currentTime;
        if(count>0 ? count!==counter : time>media+.021){
          counter=count;media=time;
          inspectFrame(time);
        }
      }
      if(liveAge()>.8){
        if(!warned)statusModel("采样中断",true);
        warned=true;
      }else if(warned){
        statusModel("联网识别中");
        warned=false;
      }
      observed=lastSample;
    }else{
      fallback=false;
      warned=false;
    }
    setTimeout(check,fallback?16:64);
  }
  setTimeout(check,64);
}
schedule();

function downloadLink(entry){
  const link=node("a","下载");
  link.download="CaddieCam-"+entry.id+(entry.blob.type.includes("mp4")?".mp4":".webm");
  link.href=URL.createObjectURL(entry.blob);
  return link;
}
let transferring=false,needsRetry=false,uploads=[];
const sizeLabel=e=>(e.blob.size/1048576).toFixed(1)+" MB";
const intakeReady=location.origin==="https://ww9362028-alt.github.io" && !!self.crypto?.subtle;
$("autoUpload").checked=false;
if(!intakeReady){
  $("autoUpload").disabled=true;
  $("uploadNotice").innerHTML='上传需要安全连接，请打开<a href="https://ww9362028-alt.github.io/caddiecam/play.html" rel="noopener">公网版</a>拍摄。';
}
function offerUpload(entry){
  if(transferring || needsRetry)return;
  $("delivery").dataset.owner=entry.id;
  const receipt=Intake.receipt(entry.id);
  $("delivery").hidden=false;
  $("uploadProgress").hidden=true;
  $("uploadTitle").textContent=(entry.picked?"本机视频":entry.shot?"挥杆短片":"完整录像")+" · "+sizeLabel(entry);
  $("uploadMessage").textContent=receipt?"后台已收到 · "+receipt:"视频仅保存在本机。分享后项目组可复盘原片、预测和修改。";
  $("uploadAction").hidden=!!receipt;
  $("uploadAction").textContent=intakeReady?"分享测试":"打开公网版";
  $("uploadAction").onclick=()=>intakeReady?enqueueUpload(entry):window.open("https://ww9362028-alt.github.io/caddiecam/play.html","_blank","noopener");
}
function enqueueUpload(entry,auto=false){
  if(!intakeReady)return toast("请用 HTTPS 公网版上传。");
  if(Intake.receipt(entry.id))return toast("这段录像已上传。");
  if(uploads.some(e=>e.id===entry.id))return toast("这段录像正在上传或排队。");
  if(!auto && !confirm("将原视频（含声音）、本次测试的模型、预测和修改加密分享给项目组？仅分享这段视频，请确认已获得拍摄和分享许可。"))return;
  if(Review.owner()?.id===entry.id)entry=Review.owner();
  Review.prepare(entry);
  uploads.push(entry);
  if(transferring)return toast("已加入上传队列。");
  runUploads();
}
async function runUploads(){
  if(transferring)return;
  transferring=true;
  let failed;
  while(uploads.length){
    const entry=uploads[0];
    $("delivery").dataset.owner=entry.id;
    const progress=$("uploadProgress"),message=$("uploadMessage"),btn=$("uploadAction");
    $("delivery").hidden=false;
    $("uploadTitle").textContent=(entry.shot?"挥杆短片":entry.picked?"本机视频":"完整录像")+" · "+sizeLabel(entry);
    progress.hidden=false;
    progress.value=0;
    btn.hidden=true;
    message.textContent="正在连接项目服务器…";
    try{
      const receipt=await Intake.send(entry,(percent,retry)=>{
        progress.value=percent;
        message.textContent=(retry?"正在重连":"正在上传")+" "+percent+"% · 请保持页面打开";
      });
      showReceipt(entry,receipt);
      toast("录像已上传");
    }catch(err){
      failed={entry,msg:err.publicMessage||"上传未完成，可重试。"};
    }finally{
      uploads.shift();
      progress.hidden=true;
      if($("saved").getAttribute("aria-pressed")==="true")renderSaved();
    }
  }
  transferring=false;
  needsRetry=!!failed;
  if(failed){
    const {entry,msg}=failed;
    $("uploadTitle").textContent="上传未完成 · "+sizeLabel(entry);
    $("uploadMessage").textContent=msg;
    $("uploadAction").hidden=false;
    $("uploadAction").textContent="重试";
    $("uploadAction").onclick=()=>{needsRetry=false;enqueueUpload(entry,true)};
    toast("上传失败，录像仍在本机");
  }
}
function showReceipt(entry,receipt){
  if($("delivery").dataset.owner!==entry.id)return;
  const active=entry.test?.runs.at(-1)?.state==="started";
  $("uploadMessage").textContent=!receipt || Intake.updating()?"预测记录同步中，请保持页面打开…":
    (active?"视频已收到，分析结束后会更新预测":"视频与测试记录已收到")+" · 回执 "+receipt;
}
function pendingReview(entry){
  if(!entry)return;
  $("delivery").hidden=false;
  $("uploadTitle").textContent="视频已收到，预测记录待更新";
  $("uploadMessage").textContent="请保持页面打开，重试只会补传记录。";
  const button=$("uploadAction");
  button.hidden=false;button.textContent="补传记录";
  button.onclick=async()=>{
    try{
      const receipt=await Intake.sync(entry);
      if(receipt){button.hidden=true;$("uploadMessage").textContent="预测已更新 · 回执 "+receipt}
    }catch{toast("记录补传失败，请检查网络")}
  };
}
function notifySaved(entry){
  const link=downloadLink(entry);
  if(saveURL) URL.revokeObjectURL(saveURL);
  saveURL=link.href;
  $("saveStatus").hidden=false;
  $("saveStatus").replaceChildren(entry.temporary ? "本机储存不足，请立即下载录像" :
    (entry.shot?"已保存挥杆短片":"已保存完整录像"),link);
  toast(entry.temporary?"仅保留在本页，请下载":"录像已存入历史视频");
  if(!entry.shot){
    if(mode==="live")Review.attached(entry);
    const share=shareNextCapture || $("autoUpload").checked;
    shareNextCapture=false;showShareOnce();
    if(share)enqueueUpload(entry,true);
    else{needsRetry=false;offerUpload(entry)}
  }
}
function renderExamples(){
  for(const url of libraryURLs) URL.revokeObjectURL(url);
  libraryURLs=[];
  $("examples").setAttribute("aria-pressed",true);
  $("saved").setAttribute("aria-pressed",false);
  const cards=$("cards");
  cards.className="";
  cards.replaceChildren();
  for(const [key,title,length] of examples){
    const btn=action("",()=>selectSource({key,title},true),"card");
    const thumb=node("span","","thumb");
    const img=node("img");
    img.alt="";
    img.src=asset("assets/clips/"+key+".jpg");
    thumb.append(img,node("small",clock(length)));
    btn.append(thumb,node("span",title));
    btn.dataset.key=key;
    btn.setAttribute("aria-pressed",key===source?.key);
    cards.append(btn);
  }
}
async function renderSaved(){
  $("saved").setAttribute("aria-pressed",true);
  $("examples").setAttribute("aria-pressed",false);
  const entries=await Recordings.all();
  if($("saved").getAttribute("aria-pressed")!=="true") return;
  for(const url of libraryURLs) URL.revokeObjectURL(url);
  libraryURLs=[];
  const cards=$("cards");
  cards.className="saved";
  cards.replaceChildren();
  if(!entries.length) cards.append(node("p","拍摄保存的短片会出现在这里。","empty"));
  for(const e of entries){
    const title=(e.shot?formatShot(e.shot):"完整录像")+" · "+savedName(e);
    const row=node("div","","item");
    const link=downloadLink(e);
    libraryURLs.push(link.href);
    const sent=Intake.receipt(e.id);
    const upload=action(sent?"已上传":"上传",()=>enqueueUpload(e));
    upload.disabled=!!sent;
    row.append(node("span",title+(e.temporary?"（临时）":"")+(sent?" · 回执 "+sent:"")),
      action("回放",()=>{selectSource({title,blob:e.blob,entry:e},true);offerUpload(e)}),
      link,upload,
      action("删除",async()=>{
        if(uploads.some(x=>x.id===e.id))return toast("请等上传完成后再删除。");
        if(!confirm("仅删除本机的这段录像？已上传的副本不受影响。")) return;
        if(!transferring){$("delivery").hidden=true;needsRetry=false}
        await Recordings.remove(e.id);
        renderSaved();
      }));
    cards.append(row);
  }
}
$("saved").onclick=renderSaved;
$("examples").onclick=renderExamples;
$("choose").onclick=()=>$("file").click();
$("file").onchange=e=>{
  const file=e.target.files[0];
  if(file){
    const entry={id:"file-"+Date.now(),blob:file,picked:true};
    selectSource({blob:file,title:file.name,entry},true);
    needsRetry=false;
    if(transferring){toast("请等上传完成后再选择要上传的文件。"); e.target.value=""; return}
    offerUpload(entry);
  }
  e.target.value="";
};
$("nativeCapture").onchange=async e=>{
  const file=e.target.files[0];
  if(!file) return;
  const entry=await Recordings.save(file,null,{schema:1,kind:"native",runs:[],edits:[],revision:0});
  selectSource({blob:file,title:"手机拍摄",entry},true);
  notifySaved(entry);
  e.target.value="";
};

async function toggleCamera(){
  if(changing) return;
  if(capture) return stopCamera();
  if(cloud() && permitted!==model)return askCloud(toggleCamera);
  if(!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder){
    toast("当前浏览器不支持实时取流，改用系统相机拍摄后分析。");
    shareNextCapture=false;showShareOnce();
    $("nativeCapture").click();
    return;
  }
  changing=true;
  clearRun();
  resetVideo();
  $("saveStatus").hidden=true;
  $("nativeButton").hidden=true;
  $("shoot").disabled=$("historyMode").disabled=$("cameraSelect").disabled=true;
  $("modelV1").disabled=$("modelV5").disabled=$("modelV6").disabled=$("modelV7").disabled=$("modelLite").disabled=$("modelV8").disabled=$("modelV9").disabled=true;
  let stream;
  try{
    voice.start();
    const selection=$("cameraSelect").value;
    const device=["user","environment"].includes(selection) ? {facingMode:{ideal:selection}} : {deviceId:{exact:selection}};
    const constraints={...device,width:{ideal:1280},height:{ideal:720},frameRate:{ideal:30}};
    try{
      stream=await navigator.mediaDevices.getUserMedia({video:constraints,audio:{echoCancellation:true}});
    }catch(e){
      stream=await navigator.mediaDevices.getUserMedia({video:constraints});
      toast("麦克风未开启，将仅用画面判断。");
    }
    video.srcObject=stream;
    await video.play();
    voice.setCamera(stream);
    capture=new Recordings.Capture(stream,notifySaved);
    Review.open(null,"camera");
    cameraStart=performance.now();guardLiveFrames();
    stream.getVideoTracks()[0].onended=()=>stopCamera();
    $("placeholder").hidden=true;
    $("recording").hidden=$("timer").hidden=false;
    $("shoot").innerHTML="<i></i>停止并保存";
    $("shoot").classList.add("stop");
    stage("正在观察","识别中");
    say("瞄球时保持稳定，收杆后再等 3 秒。");
    navigator.mediaDevices.enumerateDevices?.().then(devices=>{
      for(const d of devices.filter(x=>x.kind==="videoinput" && x.deviceId)){
        if(![...$("cameraSelect").options].some(o=>o.value===d.deviceId))
          $("cameraSelect").add(new Option(d.label || "相机 "+$("cameraSelect").length,d.deviceId));
      }
    }).catch(()=>{});
  }catch(e){
    stream?.getTracks().forEach(t=>t.stop());
    $("historyMode").disabled=$("cameraSelect").disabled=false;
    voice.setCamera(null);
    video.srcObject=null;
    $("nativeButton").hidden=false;
    shareNextCapture=false;showShareOnce();
    stage("未能开启相机","相机未连接",false);
    say("请检查相机权限和占用情况，也可以选择历史视频。");
  }finally{
    changing=false;
    $("modelV1").disabled=$("modelV5").disabled=$("modelV6").disabled=$("modelV7").disabled=$("modelLite").disabled=$("modelV8").disabled=$("modelV9").disabled=false;
    $("shoot").disabled=false;
  }
}
async function stopCamera(){
  if(!capture || changing) return;
  changing=true;
  $("shoot").disabled=true;
  const stale=large() && liveAge()>.8;
  const session=capture;
  $("modelV1").disabled=$("modelV5").disabled=$("modelV6").disabled=$("modelV7").disabled=$("modelLite").disabled=$("modelV8").disabled=$("modelV9").disabled=true;
  const drain=cloud()?finishV5():null;
  if(model==="V1")handleEvent(analyzer.finish((performance.now()-cameraStart)/1000));
  capture=null;
  voice.setCamera(null);
  video.pause();
  $("recording").hidden=$("timer").hidden=true;
  $("shoot").textContent="正在保存";
  try{
    // Stop all tracks immediately. Wait for any remaining recognition replies afterwards.
    const finalize=Promise.resolve(drain).then(()=>{
      if(stale && !v5Failed){
        Review.begin(liveSince);
        statusModel("采样中断",true);
      }
      Review.end(v5Failed || stale?"interrupted":"complete");
    });
    await session.stop(finalize,Review.current());
    if(!active) stage("拍摄结束","已结束",false);
    if(v5Failed || stale)say(model+" 识别中断，已保留完整录像。");
    else if(!shots.length) say("没有识别到完整挥杆，已保留原录像。");
  }catch(e){
    shareNextCapture=false;showShareOnce();toast("录像保存失败，请检查储存空间。");
  }finally{
    video.srcObject=null;
    $("placeholder").hidden=false;
    $("shoot").innerHTML="<i></i>开始拍摄";
    $("shoot").classList.remove("stop");
    $("historyMode").disabled=$("cameraSelect").disabled=$("shoot").disabled=false;
    $("modelV1").disabled=$("modelV5").disabled=$("modelV6").disabled=$("modelV7").disabled=$("modelLite").disabled=$("modelV8").disabled=$("modelV9").disabled=false;
    changing=false;
  }
}
$("nativeButton").onclick=()=>$("nativeCapture").click();
$("shoot").onclick=toggleCamera;
$("live").onclick=()=>{
  if(mode==="live") return;
  clearRun();
  resetVideo();
  Review.open(null);modeUI("live");
  showModel();
  $("sourceTitle").textContent="第一人称";
  stage("等待拍摄","相机待机",false);
  say("开始后自动识别和保存，请让球和杆头入镜。");
};
$("historyMode").onclick=()=>{
  if(mode==="history" || changing || capture) return;
  shareNextCapture=false;showShareOnce();
  const saved=!$("saveStatus").hidden;
  selectSource(source);
  if(saved) renderSaved();
};
document.addEventListener("visibilitychange",()=>{
  if(document.hidden){
    voice.silence();
    if(capture) stopCamera();
    else video.pause();
  }
});
window.addEventListener("beforeunload",e=>{
  if(capture || changing || transferring || Intake.updating()){e.preventDefault();e.returnValue=""}
});
// An inference grant is specific to this tab and this model. Video sharing is separate.
let model="V1", remote=null, v5Failed=false, permitted=false, cursor=0, backlog=[], deferredReady=null;
let compareRuns={},pauseAt=0,awaitingConsent=null;
const models=["V1","V5","V6","V7-large","V8-Lite","V8","V9"];
function supportsImpactSound(name){return name==="V7-large" || name==="V8-Lite" || name==="V8" || name==="V9"}
const modelButtons=[$("modelV1"),$("modelV5"),$("modelV6"),$("modelV7"),$("modelLite"),$("modelV8"),$("modelV9")];
const cloud=()=>model!=="V1";
const large=()=>supportsImpactSound(model);
const gallery=()=>cloud() && mode==="history" && source?.key && V5Cloud.catalog[model].clips[source.key];
function statusModel(text,error=false){
  if($("modelState").textContent!==text)$("modelState").textContent=text;
  $("modelState").classList.toggle("unavailable",error);
}
function showModel(){
  modelButtons.forEach((b,i)=>b.setAttribute("aria-pressed",models[i]===model));
  $("modelPanel").dataset.model=model;
  $("consentOff").hidden=permitted!==model;
  statusModel(!cloud()?"本机识别":gallery()?"样片回放":"联网识别");
}
const pendingV9=new Map();
function stopV5(){
  pendingV9.clear();
  const old=remote;remote=null;old?.stop();
  v5Failed=false;cursor=0;backlog=[];deferredReady=null;pauseAt=0;
}
function askCloud(callback,target=model){
  if(!self.crypto?.subtle || !intakeReady){
    toast("请打开 HTTPS 公网版使用联网识别");
    return;
  }
  const big=supportsImpactSound(target),camera=mode==="live";
  const entry=Review.owner();
  $("impactOption").hidden=!big;
  $("impactSound").checked=true;
  $("permissionTitle").textContent="使用 "+target+" 联网识别？";
  $("sendInfo").textContent=big?
    "每秒加密发送最多 30 帧缩小画面。勾选声音识别后，也会发送同步声音。识别画面和声音只在内存中处理，项目组保留分数和时间点用于复盘。":
    "每秒加密发送最多 "+(target==="V6"?30:8)+" 帧缩小画面和同步声音。"+target+" 仅在服务器内存中处理这些画面和声音。";
  $("shareOption").hidden=!big || (camera?$("autoUpload").checked:!entry || !!Intake.receipt(entry.id));
  $("shareTest").checked=false;
  $("shareLabel").textContent=camera?"本次停拍后分享完整录像和预测":"分享当前视频和预测";
  $("shareDetail").textContent="勾选后，项目组可按回执复盘含原声的视频、预测和修改。未分享原片时，服务器只保留本次识别的数值和事件记录。请先取得拍摄和分享许可。";
  if($("shareOption").hidden)$("shareDetail").textContent=camera && $("autoUpload").checked?
    "你已开启拍完自动上传，停拍后会分享含原声的完整录像、预测和修改。":"原视频上传单独授权。请先取得画面和声音中其他人的同意。";
  $("permissionScope").textContent="识别授权仅在本页有效，切回 V1 可停止联网识别。"+(big?" 取消声音识别后仅用画面，证据不足会提示待确认。":"");
  awaitingConsent={callback,target,camera,entry};
  $("permissionV5").showModal();
}
let shareNextCapture=false,impactEnabled=false;
$("approveV5").onclick=()=>{
  const request=awaitingConsent;awaitingConsent=null;
  $("permissionV5").close();
  if(!request)return;
  permitted=request.target;
  impactEnabled=supportsImpactSound(permitted) && $("impactSound").checked;
  const share=!$("shareOption").hidden && $("shareTest").checked;
  if(share && request.camera)shareNextCapture=true;
  showModel();request.callback();
  if(share && !request.camera && request.entry)enqueueUpload(request.entry,true);
  if(share && request.camera)showShareOnce();
};
function showShareOnce(){
  $("onceShare").hidden=!shareNextCapture;
}
$("cancelShare").onclick=()=>{shareNextCapture=false;showShareOnce();toast("已取消本次分享")};
function declineV5(){
  awaitingConsent=null;$("permissionV5").close();
  if(cloud())chooseModel("V1");
}
$("cancelV5").onclick=declineV5;
$("permissionV5").oncancel=e=>{e.preventDefault();declineV5()};
$("consentOff").onclick=()=>{
  if(changing)return;
  permitted=false;chooseModel("V1");
  toast("已停止联网识别，已切回 V1");
};
function chooseModel(name){
  if(!models.includes(name) || name===model || changing)return;
  if(name!=="V1" && capture && permitted!==name)return askCloud(()=>chooseModel(name),name);
  const running=mode==="history" && !video.paused && !video.ended;
  Review.end("switched");
  if(mode==="history"){
    video.pause();compareRuns[model]=shots;
  }else capture?.finish(null);
  const keep=mode==="history" ? compareRuns[name]||[] : shots;
  if(name!==permitted)permitted=false;
  model=name;
  try{localStorage.setItem("caddie-recognizer",name)}catch{}
  try{
    const url=new URL(location.href);
    if(url.searchParams.has("model") && url.searchParams.get("model")!==name){
      url.searchParams.set("model",name);history.replaceState(history.state,"",url);
    }
  }catch{}
  lastClub=null;clearRun();shots=keep;renderLog();showModel();
  if(mode==="history"){
    if(video.readyState>=1)video.currentTime=0;
    $("elapsed").textContent=clock(0);$("seek").value=0;
    stage("等待播放",model+" 已选",false);
    say(model+" 已选。点播放即可从头对比。");updatePlay();
    if(running)play();
  }else{
    stage(capture?"正在观察":"等待拍摄",model+" 已选",!!capture);
    say(capture?"已切换模型，完整录像继续保存。":"开始拍摄后将使用 "+model+" 识别。");
  }
}
modelButtons.forEach((b,i)=>b.onclick=()=>chooseModel(models[i]));
function initModel(){
  let preferred;
  try{preferred=new URLSearchParams(location.search).get("model") || localStorage.getItem("caddie-recognizer")}catch{}
  const selected=models.find(m=>m.toLowerCase()===preferred?.toLowerCase());
  if(selected && selected!==model)chooseModel(selected);else showModel();
}
function deliverV5(events=[]){
  backlog.push(...events);
  while(backlog.length && !(mode==="history" && active)){
    const e=backlog.shift();
    if(model==="V9" && (e.kind==="ready" || e.kind==="swing") && inFlight?.onset!=null){
      pendingV9.set(inFlight.onset,inFlight);
      inFlight=null;
    }
    if(e.kind==="ready" && inFlight?.onset!=null){deferredReady=e;continue}
    if(e.kind==="reset" && inFlight?.onset!=null){deferredReady=null;continue}
    if(e.kind==="swing" && !inFlight)capture?.begin();
    handleEvent(e);
    if(e.kind==="result" && deferredReady){
      backlog.unshift(deferredReady);deferredReady=null;
    }
  }
}
function replayV5(t){
  const data=gallery().events;
  const events=[];
  while(cursor<data.length && data[cursor].at<=t+.0001)events.push(data[cursor++]);
  deliverV5(events);
}
function analyzeV5(t){
  if(gallery()){replayV5(t);return}
  if(permitted!==model || v5Failed || (mode==="live" && !capture))return;
  if(!remote){
    const serving=model;
    const session=new V5Cloud.Session((answer,delay)=>{
      if(remote!==session || model!==serving)return;
      Review.answer(answer,delay);
      if(answer.done)statusModel("分析完成");
      else statusModel(delay>1?"延迟 "+delay.toFixed(1)+" 秒":"联网识别中");
      deliverV5(answer.events);
    },msg=>{
      if(remote!==session || model!==serving)return;
      remote=null;v5Failed=true;
      Review.end("interrupted");
      statusModel("连接中断",true);
      stage(model+" 暂不可用","识别中断",false);
      if(mode==="history")video.pause();
      say(msg+(capture?"。完整录像仍在本机保存。":"。点播放重试，或切换 V1。"));
      toast(model+" 连接中断，可切回 V1");
    },serving,!large() || impactEnabled);
    remote=session;statusModel("正在连接…");
    if(mode==="history" && source?.blob)session.useFileClock(source.blob,video.duration);
  }
  remote.capture(video,voice,t);
}
async function finishV5(){
  if(gallery()){replayV5(Infinity);return}
  if(!remote)return;
  const current=remote;
  statusModel("正在完成…");
  await current.finish();
  if(current===remote)remote=null;
}

selectSource({key:examples[0][0],title:examples[0][1]});
initModel();
renderExamples();
if(window.localAssets){
  $("offline").textContent="单文件版 · 演示样片已内置";
}else if("serviceWorker" in navigator && location.protocol!=="file:"){
  $("offline").textContent="样片按需加载";
  navigator.serviceWorker.register("./sw.js",{updateViaCache:"none"}).then(reg=>{
    const worker=reg.installing;
    if(worker) worker.addEventListener("statechange",()=>{
      if(worker.state==="redundant") $("offline").textContent="离线资源未更新，请联网刷新";
    });
    return navigator.serviceWorker.ready;
  }).then(()=>{
    $("offline").textContent="样片按需加载";
  }).catch(()=>$("offline").textContent="离线缓存暂不可用");
}else{
  $("offline").textContent="离线演示请使用单文件版";
}

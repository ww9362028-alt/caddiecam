// One timeline per local recording or picked file. Only the upload UI can authorize a transfer.
const Review=(()=>{
  let doc=null,entry=null,run=null,previous=null;
  const start=kind=>({schema:1,kind,runs:[],edits:[],revision:0});
  const ms=t=>Math.round(1000*t)/1000;
  const event=e=>{
    const row={kind:e.kind};
    for(const k of ["at","seen","onset","ready","contact","score","runIndex"])
      if(Number.isFinite(e[k]) && e[k]>=0)row[k]=k==="score"?e[k]:ms(e[k]);
    for(const k of ["club","outcome","detectedClub","detectedOutcome","name","feedback","model"])
      if(typeof e[k]==="string" && e[k].length<=28)row[k]=e[k];
    return row;
  };
  function prepare(e){
    if(!e.test)e.test=start(e.shot?"clip":e.picked?"file":"saved");
    if(e.shot)e.test.clip=event({...e.shot,kind:"result"});
    return e;
  }
  function open(e,kind){
    entry=e;doc=e?prepare(e).test:kind?start(kind):null;run=null;previous=null;
  }
  function attached(e){
    entry=e;
    if(doc)e.test=doc;
    else doc=prepare(e).test;
  }
  function persist(){
    const owner=entry;
    if(!doc || !owner)return;
    if(!owner.picked)Recordings.note(owner).catch(()=>toast("本机预测记录未更新，请导出本次记录。"));
    const update=Intake.sync(owner);
    if(!update)return;
    showReceipt(owner,null);
    update.then(receipt=>showReceipt(owner,receipt),()=>pendingReview(owner));
  }
  function begin(t){
    if(!doc || run)return;
    if(doc.runs.length>=160){doc.truncated=true;return}
    const large=model==="V7-large" || model==="V8-Lite" || model==="V8" || model==="V9";
    const build=model==="V1"?"f6594d83a63ef6b7f2022d791b8b39e925a01508da27e16cf249a949f2d035c4":large?V5Cloud.catalog[model].contact:V5Cloud.catalog[model].model;
    run={model,build,profile:large?V5Cloud.catalog[model].profile:model==="V1"?"local":"standard",mode,
      start:ms(t),captured:0,frames:0,gaps:0,maxDelay:0,events:[],state:"started"};
    doc.runs.push(run);previous=null;
  }
  function frame(t){
    if(!doc)return;
    begin(t);
    if(!run)return;
    if(previous!==null && t-previous>.4)run.gaps++;
    previous=t;
    run.captured++;
    if(run.first==null)run.first=ms(t);
    if(model==="V1"){run.frames++;run.through=ms(t)}
    if(entry && t-(run.lastSync??run.start)>10){
      Object.defineProperty(run,"lastSync",{value:t,configurable:true});
      persist();
    }
  }
  function add(e){
    if(!e || !run)return;
    if(run.events.length<1600)run.events.push(event(e));
    else doc.truncated=true;
    if(e.kind==="result" && entry && Intake.receipt(entry.id))persist();
  }
  function answer(a,delay){
    if(!run)return;
    if(a.run)run.run=a.run;
    if(Number.isFinite(a.frames))run.frames=a.frames;
    if(Number.isFinite(a.through))run.through=ms(a.through);
    run.maxDelay=Math.max(run.maxDelay,ms(delay));
    for(const e of a.events)add(e);
  }
  function end(state="stopped"){
    if(!run)return;
    run.state=state;run.stop=ms(previous??run.start);run=null;previous=null;
    persist();
  }
  function correction(shot){
    if(!doc || doc.edits.length>=500)return;
    doc.edits.push(event({...shot,kind:"edit",model:shot.model||model}));
    persist();
  }
  return {prepare,open,attached,begin,frame,answer,add,end,correction,pause:()=>{if(run)persist()},
    current:()=>doc,owner:()=>entry,index:()=>doc?Math.max(0,doc.runs.length-1):0};
})();

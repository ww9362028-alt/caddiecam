// Record locally first. Only the separate upload UI can send a recording.
(() => {
  "use strict";
  const memory=new Map();
  let connection;
  function db() {
    if(!connection) connection=new Promise((resolve,reject)=>{
      const request=indexedDB.open("caddie-cam",1);
      request.onupgradeneeded=()=>request.result.createObjectStore("clips",{keyPath:"id"});
      request.onerror=()=>reject(request.error);
      request.onsuccess=()=>resolve(request.result);
    });
    return connection;
  }
  async function transaction(op,mode="readonly"){
    const store=await db();
    return new Promise((resolve,reject)=>{
      const tx=store.transaction("clips",mode);
      const req=op(tx.objectStore("clips"));
      tx.oncomplete=()=>resolve(req.result);
      tx.onabort=tx.onerror=()=>reject(tx.error);
    });
  }
  async function save(blob,shot=null,test=null) {
    const id=Date.now()+"-"+Math.random().toString(36).slice(2,9);
    if(shot) shot.recording=id;
    const entry={id, time:Date.now(), blob,shot,test};
    try {
      await transaction(s=>s.put(entry),"readwrite");
    } catch {
      entry.temporary=true;
      memory.set(entry.id,entry);
    }
    return entry;
  }
  async function note(entry){
    if(entry.temporary || memory.has(entry.id))return;
    const dbref=await db();
    return new Promise((resolve,reject)=>{
      const tx=dbref.transaction("clips","readwrite"),store=tx.objectStore("clips");
      const req=store.get(entry.id);
      req.onsuccess=()=>{if(req.result)store.put({...req.result,test:entry.test})};
      tx.oncomplete=resolve;tx.onerror=tx.onabort=()=>reject(tx.error);
    });
  }
  async function amend(shot){
    if(!shot.recording || memory.has(shot.recording)) return;
    const entry=await transaction(s=>s.get(shot.recording));
    if(entry) await transaction(s=>s.put({...entry,shot}),"readwrite");
  }
  async function all(){
    const stored=await transaction(s=>s.getAll()).catch(()=>[]);
    return [...stored,...memory.values()].sort((a,b)=>b.time-a.time);
  }
  async function remove(id){
    if(!memory.delete(id)) await transaction(s=>s.delete(id),"readwrite");
  }

  function recorder(stream) {
    const types=["video/mp4;codecs=avc1.42E01E,mp4a.40.2","video/webm;codecs=vp8,opus","video/mp4","video/webm"];
    const mimeType=types.find(t=>MediaRecorder.isTypeSupported(t));
    const writer=new MediaRecorder(stream, {videoBitsPerSecond:3500000,...(mimeType ? {mimeType} : {})});
    const parts=[];
    let failed=false;
    const result=new Promise(resolve=>{
      writer.ondataavailable=e=>{if(e.data.size) parts.push(e.data)};
      writer.onerror=()=>{failed=true};
      writer.onstop=()=>{
        const data=new Blob(parts,{type:writer.mimeType || parts[0]?.type || mimeType});
        resolve(data.size && !failed ? data : null);
      };
    });
    writer.start(1000);
    return () => {
      if(writer.state!=="inactive") writer.stop();
      return result;
    };
  }

  class Capture {
    constructor(stream,notify) {
      this.stream=stream;
      this.notify=notify;
      this.count=0;
      this.pending=[];
      // A continuous safety recording covers missed detections and phones with one encoder.
      this.backup=recorder(stream);
    }
    begin() {
      if(this.segment || this.failed) return;
      try { this.segment=recorder(this.stream); }
      catch { this.failed=true; }
    }
    finish(shot) {
      if(!this.segment) return;
      const blob=this.segment();
      this.segment=null;
      if(shot) {
        this.pending.push(blob.then(async data=>{
          if(!data){this.failed=true;return}
          const entry=await save(data,shot);
          this.count++;
          this.notify(entry);
        }));
      }
    }
    async stop(finalize,test) {

      this.finish(null);
      const backup=this.backup();
      this.stream.getTracks().forEach(t=>t.stop());
      await Promise.all(this.pending);
      const raw=await backup;
      if(!raw) throw new Error("相机没有返回录像，请检查设备储存空间。");
      // Stop the actual recording immediately, then attach any last network decisions.
      if(finalize)await finalize;
      this.notify(await save(raw,null,test));
    }
  }
  self.Recordings={all,remove,save,amend,note,Capture};
})();

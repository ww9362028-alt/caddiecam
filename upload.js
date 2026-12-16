// A one-way encrypted video drop. Only double has the RSA private key.
// The public route and relay never need access to the recording or the file name.
(()=>{
  "use strict";
  const spki="MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEA1ZNueAh5seq1nzqNpbu8tjEK7NlArf0P0G7vIVXg/LZtiHM7YmHZ/mfBRWCX0nTqkr+FUpPe5ipF7pwKEkTTsovEJn9HvMB4M+JBbTt7UDOeiPVDiGS40sMmddskZyHiyBnzJ27k7IcwTMA+WrXNgY/Ohia5YOcUat82Jp2Ve0jNBGGVvtJ4fAalgd6nKHQROVBMiv4gVoJnqOTelIuJ4Rf/f5pdQlrQjQqVLYDXrTkF2y9rnYTB4h8rgN5y+hfeY7i9Reu9KAjFs7KtPSr0RuoAQKUFHJ+7gslsu1lY0Z5nQYYRz31E5yRHC416IJfYTc/mNnebTqINxpbYqC90IwIDAQAB";
  const primary="https://caddiecamgolf.nat100.top/v1/upload";
  const base="https://ww9362028-alt.github.io/caddiecam-route/route.json";
  const chunk=256*1024, max=512*1024*1024;
  const bytes=s=>new TextEncoder().encode(s);
  const hex=a=>Array.from(new Uint8Array(a),n=>n.toString(16).padStart(2,"0")).join("");
  const pending=new Map(), done=new Map();
  const error=msg=>Object.assign(new Error(msg),{publicMessage:msg});
  async function request(url,options,ms){
    const controller=new AbortController();
    const timer=setTimeout(()=>controller.abort(),ms);
    try{
      const r=await fetch(url,{...options,cache:"no-store",credentials:"omit",redirect:"error",referrerPolicy:"no-referrer",signal:controller.signal});
      if(r.status===507) throw error("服务器空间暂时不足，请稍后重试。");
      if(r.status===415) throw error("不支持这段视频，请使用 MP4、MOV 或 WebM。");
      if(r.status===413) throw error("文件或分段大小不符合要求。");
      if(r.status===409) throw error("本次上传已过期，请重试。");
      if(!r.ok) throw new Error("HTTP "+r.status);
      return await r.json();
    }finally{clearTimeout(timer)}
  }
  async function route(retry){
    const suffix="?t="+Date.now();
    const raw="https://raw.githubusercontent.com/ww9362028-alt/caddiecam-route/main/route.json";
    const urls=retry?[raw,base]:[base,raw];
    for(const src of urls){
      try{
        const {endpoint}=await request(src+suffix,{},9000);
        if(/^https:\/\/[a-z0-9-]+\.free\.pinggy\.net$/.test(endpoint))return endpoint+"/v1/upload";
      }catch{}
    }
    throw new Error("unavailable");
  }
  async function create(){
    const subtle=crypto.subtle;
    const pub=await subtle.importKey("spki",Uint8Array.from(atob(spki),c=>c.charCodeAt(0)),{name:"RSA-OAEP",hash:"SHA-256"},false,["encrypt"]);
    const raw=crypto.getRandomValues(new Uint8Array(32));
    return {
      aes:await subtle.importKey("raw",raw,"AES-GCM",false,["encrypt"]),
      mac:await subtle.importKey("raw",raw,{name:"HMAC",hash:"SHA-256"},false,["sign"]),
      wrapped:await subtle.encrypt({name:"RSA-OAEP"},pub,raw),pos:0
    };
  }
  function receipt(id){
    try{return done.get(id)||localStorage.getItem("caddie-sent:"+id)}catch{return done.get(id)}
  }
  // Report updates use the upload key in memory and an independent authenticated message domain.
  const shared=new Map();
  let updates=0;
  const updating=()=>updates>0;
  async function sendReport(state,entry){
    const doc=entry.test;
    if(!doc)return;
    const snapshot={...doc,revision:++state.rev};
    let plain=bytes(JSON.stringify(snapshot));
    if(plain.length>280000){
      // A bounded summary always keeps model changes, session IDs and corrections.
      snapshot.truncated=true;
      snapshot.runs=doc.runs.map(r=>({...r,events:[]}));
      let left=1100;
      for(let i=doc.runs.length-1;i>=0 && left>0;i--){
        snapshot.runs[i].events=doc.runs[i].events.slice(-left);
        left-=snapshot.runs[i].events.length;
      }
      plain=bytes(JSON.stringify(snapshot));
      if(plain.length>280000){
        for(const r of snapshot.runs)r.events=r.events.slice(-1);
        plain=bytes(JSON.stringify(snapshot));
      }
    }
    const digest=hex(await crypto.subtle.digest("SHA-256",plain));
    const iv=crypto.getRandomValues(new Uint8Array(12));
    const encrypted=await crypto.subtle.encrypt({name:"AES-GCM",iv,additionalData:bytes("caddiecam-report-1")},state.aes,plain);
    const body=new Blob([state.wrapped,iv,encrypted],{type:"text/plain"});
    const proof=hex(await crypto.subtle.sign("HMAC",state.mac,bytes("test:"+digest)));
    let url=state.url||primary;
    for(let n=0;n<3;n++){
      try{
        if(!url)url=await route(false);
        const headers={"Content-Type":"text/plain"};
        if(url!==primary)headers["X-Pinggy-No-Screen"]="true";
        const r=await request(url.replace(/\/upload$/,"/report"),{method:"POST",body,headers},25000);
        if(r.proof!==proof || r.receipt!==state.receipt)throw error("预测回执无法核对");
        state.url=url;
        return r.receipt;
      }catch(e){
        if(n===2 || e.publicMessage)throw error("视频已收到，预测记录待补传。请点重试。");
        url=n===0?primary:null;
      }
    }
  }
  function sync(entry){
    const state=shared.get(entry.id);
    if(!state || !entry.test)return null;
    updates++;
    state.chain=(state.chain||Promise.resolve()).catch(()=>{}).then(()=>sendReport(state,entry)).finally(()=>updates--);
    return state.chain;
  }
  async function complete(entry,state,onProgress){
    const {id}=entry;
    shared.set(id,state);
    await sync(entry);
    done.set(id,state.receipt);
    try{if(!entry.picked)localStorage.setItem("caddie-sent:"+id,state.receipt)}catch{}
    pending.delete(id);onProgress(100,false);
    return state.receipt;
  }
  async function send(entry,onProgress){
    const {id,blob}=entry;
    if(receipt(id))return receipt(id);
    if(!self.crypto?.subtle)throw error("请使用 HTTPS 公网版上传。");
    if(blob.size>max)throw error("单段上限 512 MB，请剪短后上传。");
    if(blob.size<128)throw error("录像为空或未保存完整。");
    const state=pending.get(id)||await create();
    pending.set(id,state);
    if(state.pos===blob.size && state.receipt)return complete(entry,state,onProgress);
    let url=primary;
    const progress=(retry=false)=>onProgress(Math.floor(100*state.pos/blob.size),retry);
    while(state.pos<blob.size){
      progress();
      const part=blob.slice(state.pos,state.pos+chunk);
      const input=new Uint8Array(8+part.size),view=new DataView(input.buffer);
      view.setUint32(0,blob.size);
      view.setUint32(4,state.pos);
      input.set(new Uint8Array(await part.arrayBuffer()),8);
      const iv=crypto.getRandomValues(new Uint8Array(12));
      const encrypted=await crypto.subtle.encrypt({name:"AES-GCM",iv,additionalData:bytes("caddiecam-1")},state.aes,input);
      const body=new Blob([state.wrapped,iv,encrypted],{type:"text/plain"});
      for(let attempt=0;attempt<3;attempt++){
        try{
          if(!url)url=await route(false);
          const headers={"Content-Type":"text/plain"};
          if(url!==primary)headers["X-Pinggy-No-Screen"]="true";
          const result=await request(url,{method:"POST",body,headers},url===primary?25000:115000);
          const n=result.received;
          if(n!==state.pos+part.size || result.proof!==hex(await crypto.subtle.sign("HMAC",state.mac,bytes("saved:"+n))))throw new Error("receipt");
          state.pos=n;
          if(n===blob.size){
            state.rev=0;state.receipt=result.receipt;state.url=url;
            return complete(entry,state,onProgress);
          }
          break;
        }catch(e){
          if(e.publicMessage){pending.delete(id);throw e}
          if(attempt===2)throw error("连接中断，可重试续传。");
          progress(true);
          // The two gateways share the same receiver and authenticated offset.
          url=attempt===0?primary:null;
          await new Promise(r=>setTimeout(r,500*(attempt+1)));
        }
      }
    }
  }
  self.Intake={send,receipt,sync,updating};
})();

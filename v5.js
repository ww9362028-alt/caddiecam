// The V5 gallery is generated from these exact five public encodes by runtime_v5.py.
// File and camera streams never use gallery results or the recording upload API.
(()=>{
  "use strict";
  const gallery={"model":"36cdcba7493690a665adab7bf14c8b9de9f514871e749a850cf867690c641bd8","clips":{"D17":{"sha256":"4be79c21349c69cf7d145b939b36879e203f7f03bd10df5a69abddb6b101b560","count":108,"events":[{"kind":"ready","at":6.0,"club":null},{"kind":"swing","at":9.0,"ready":6.0},{"kind":"result","at":10.25,"onset":9.0,"ready":6.0,"club":null,"outcome":"hit","reason":"挥杆动作与击球声一致","contact":9.420000076293945}]},"D57":{"sha256":"d7b7bb6b0ca3a3ce8a40c47fb1372e919fa9dc456185dd463be87532e8adabd0","count":80,"events":[{"kind":"ready","at":1.125,"club":"iron"},{"kind":"swing","at":6.375,"ready":1.125},{"kind":"result","at":7.625,"onset":6.375,"ready":1.125,"club":"iron","outcome":"hit","reason":"挥杆动作与击球声一致","contact":6.414999961853027}]},"D62":{"sha256":"7735d6ea182f42949f3fb7a4d85c1541194dfa847ed5eadbf05c941cabc0a584","count":109,"events":[{"kind":"swing","at":2.125,"ready":null},{"kind":"ready","at":4.75,"club":"iron"},{"kind":"result","at":4.875,"onset":2.125,"ready":null,"club":"iron","outcome":"unknown","reason":"触球证据不足，请确认","contact":null},{"kind":"swing","at":9.125,"ready":4.75},{"kind":"result","at":10.375,"onset":9.125,"ready":4.75,"club":"iron","outcome":"hit","reason":"挥杆动作与击球声一致","contact":9.489999771118164}]},"M1":{"sha256":"f54714139a541de0f15eeb7d4f9a3d65815ea01c979c0339e823d4645d79955b","count":72,"events":[{"kind":"ready","at":2.125,"club":null},{"kind":"swing","at":5.375,"ready":2.125},{"kind":"result","at":6.625,"onset":5.375,"ready":2.125,"club":null,"outcome":"hit","reason":"挥杆动作与击球声一致","contact":5.619999885559082}]},"M14":{"sha256":"f569dc065d2d0be7737cac6c23b2129ea6068e41f94ae49d470c5a9066bf99c4","count":140,"events":[{"kind":"ready","at":2.375,"club":"iron"},{"kind":"swing","at":4.125,"ready":2.375},{"kind":"result","at":6.875,"onset":4.125,"ready":2.375,"club":"iron","outcome":"unknown","reason":"触球证据不足，请确认","contact":null},{"kind":"ready","at":7.5,"club":null},{"kind":"swing","at":9.25,"ready":7.5},{"kind":"result","at":12.0,"onset":9.25,"ready":7.5,"club":"iron","outcome":"unknown","reason":"触球证据不足，请确认","contact":null},{"kind":"ready","at":12.25,"club":"iron"},{"kind":"swing","at":13.125,"ready":12.25},{"kind":"result","at":14.375,"onset":13.125,"ready":12.25,"club":"iron","outcome":"hit","reason":"挥杆动作与击球声一致","contact":13.3100004196167}]}}};
  const endpoint="https://caddiecamgolf.nat100.top/v5/";
  const spki="MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEA1ZNueAh5seq1nzqNpbu8tjEK7NlArf0P0G7vIVXg/LZtiHM7YmHZ/mfBRWCX0nTqkr+FUpPe5ipF7pwKEkTTsovEJn9HvMB4M+JBbTt7UDOeiPVDiGS40sMmddskZyHiyBnzJ27k7IcwTMA+WrXNgY/Ohia5YOcUat82Jp2Ve0jNBGGVvtJ4fAalgd6nKHQROVBMiv4gVoJnqOTelIuJ4Rf/f5pdQlrQjQqVLYDXrTkF2y9rnYTB4h8rgN5y+hfeY7i9Reu9KAjFs7KtPSr0RuoAQKUFHJ+7gslsu1lY0Z5nQYYRz31E5yRHC416IJfYTc/mNnebTqINxpbYqC90IwIDAQAB";
  const te=new TextEncoder(), additionalData=te.encode("caddie-v5/in");
  const failure=msg=>new Error(msg);
  function join(...parts){
    const data=new Uint8Array(parts.reduce((n,x)=>n+x.byteLength,0));
    let at=0;
    for(const x of parts){data.set(x instanceof Uint8Array?x:new Uint8Array(x),at);at+=x.byteLength}
    return data;
  }
  async function keys(){
    if(!self.crypto?.subtle) throw failure("请在 HTTPS 公网页面使用 V5 联网识别");
    const pub=await crypto.subtle.importKey("spki",Uint8Array.from(atob(spki),c=>c.charCodeAt(0)),{name:"RSA-OAEP",hash:"SHA-256"},false,["encrypt"]);
    const raw=crypto.getRandomValues(new Uint8Array(32));
    const aes=await crypto.subtle.importKey("raw",raw,"AES-GCM",false,["encrypt","decrypt"]);
    const wrap=await crypto.subtle.encrypt({name:"RSA-OAEP",label:te.encode("caddie-v5")},pub,raw);
    return {aes,wrap};
  }
  async function packet(keys,seq,flag,frames){
    const head=new Uint8Array(5);
    new DataView(head.buffer).setUint32(0,seq);
    head[4]=flag;
    const iv=crypto.getRandomValues(new Uint8Array(12));
    const encrypted=await crypto.subtle.encrypt({name:"AES-GCM",iv,additionalData},keys.aes,join(head,...frames));
    return join(keys.wrap,iv,encrypted);
  }
  async function receipt(keys,bytes){
    const iv=new Uint8Array(bytes,0,12);
    const result=await crypto.subtle.decrypt({name:"AES-GCM",iv,additionalData:te.encode("caddie-v5/out")},keys.aes,bytes.slice(12));
    const value=JSON.parse(new TextDecoder().decode(result));
    if(value.error)throw failure(value.error==="busy"?"V5 当前繁忙，请稍后重试":"本次 V5 连接已结束，请重试");
    if(value.version!=="V5" || value.model!==gallery.model.slice(0,12)) throw failure("V5 版本已更新，请刷新网页");
    return value;
  }
  function sound(voice,t,last){
    if(!voice.meter || !voice.ctx || voice.ctx.state!=="running")return new Uint8Array(0);
    const rate=voice.ctx.sampleRate, a=voice.samples;
    voice.meter.getFloatTimeDomainData(a);
    const samples=Math.min(6500,Math.floor((a.length-1)*24000/rate),Math.max(0,Math.round(t*24000)-Math.round((last??Math.max(0,t-.15))*24000)));
    const data=new Uint8Array(samples*2),view=new DataView(data.buffer);
    for(let i=0;i<samples;i++){
      const k=Math.min(a.length-1,Math.floor(a.length-(samples-i)*rate/24000));
      const val=rate>=44000?(a[k]+a[Math.min(k+1,a.length-1)])*.5:a[k];
      view.setInt16(2*i,Math.max(-32768,Math.min(32767,Math.round(val*32768))),true);
    }
    return data;
  }
  class Channel {
    constructor(){
      this.pending=[];this.aborts=new Set();this.closed=false;
      this.key=keys();this.ready=this.open();
      this.ready.catch(()=>{});
    }
    async open(){
      await this.key;
      if(this.closed || !self.WebSocket)return;
      await new Promise(resolve=>{
        const ws=this.ws=new WebSocket(endpoint.replace(/^https:/,"wss:")+"stream");
        ws.binaryType="arraybuffer";
        const timer=setTimeout(()=>{this.offline(ws);resolve()},2800);
        const finish=()=>{clearTimeout(timer); resolve()};
        ws.onopen=finish;
        ws.onclose=ws.onerror=()=>{this.offline(ws);finish()};
        ws.onmessage=event=>{
          const p=this.pending.shift();
          if(p){clearTimeout(p.timer);p.resolve(event.data)}
        };
      });
    }
    offline(ws){
      if(ws!==this.ws)return;
      this.ws=null;
      try{ws.close()}catch{}
      for(const p of this.pending.splice(0)){clearTimeout(p.timer);p.reject(failure("V5 连接中断"))}
    }
    close(){
      this.closed=true;
      if(this.ws)this.offline(this.ws);
      for(const controller of this.aborts)controller.abort();
    }
    async http(body){
      const controller=new AbortController();
      this.aborts.add(controller);
      const timer=setTimeout(()=>controller.abort(),13000);
      try{
        const res=await fetch(endpoint+"analyze",{method:"POST",body,cache:"no-store",
          headers:{"Content-Type":"text/plain"},credentials:"omit",redirect:"error",
          referrerPolicy:"no-referrer",signal:controller.signal});
        if(!res.ok)throw failure("V5 服务暂时不可用");
        return await res.arrayBuffer();
      }finally{clearTimeout(timer);this.aborts.delete(controller)}
    }
    async post(body,seq){
      if(this.closed)throw failure("已停止");
      let bytes;
      if(this.ws?.readyState===1){
        try{
          bytes=await new Promise((resolve,reject)=>{
            const ws=this.ws;
            const timer=setTimeout(()=>this.offline(ws),9000);
            this.pending.push({resolve,reject,timer});
            ws.send(body);
          });
        }catch{if(this.closed)throw failure("已停止")}
      }
      if(!bytes)bytes=await this.http(body);
      const r=await receipt(await this.key,bytes);
      if(r.seq!==seq)throw failure("V5 返回顺序异常");
      return r;
    }
  }
  class Session {
    constructor(update,failed){
      this.channel=new Channel();
      this.update=update;this.failed=failed;
      this.canvas=document.createElement("canvas");
      this.ctx=this.canvas.getContext("2d",{alpha:false});
      this.closed=false;this.final=false;this.queue=[];this.inProgress=0;
      this.seq=0;this.next=0;this.answers=new Map();
      this.pending=Promise.resolve();
      this.completed=new Promise(resolve=>this.resolve=resolve);
      this.channel.ready.then(()=>this.pump(),()=>this.error());
    }
    async useFileClock(file,seconds){
      // Do not drift with browser rendering or speaker latency. Send samples no later than frame time.
      if(!self.OfflineAudioContext || !Number.isFinite(seconds) || seconds>180 || file.size>32*1024*1024)return;
      try{
        const ctx=new OfflineAudioContext(1,1,24000);
        const track=await ctx.decodeAudioData(await file.arrayBuffer());
        if(this.closed || track.sampleRate!==24000 || Math.abs(track.duration-seconds)>.6)return;
        this.track=track.getChannelData(0);
        if(track.numberOfChannels>1){
          const other=track.getChannelData(1);
          for(let j=0;j<other.length;j++)this.track[j]=(this.track[j]+other[j])*.5;
        }
      }catch{} // Unsupported local codecs use the real-time audio meter.
    }
    localPcm(t){
      const end=Math.round(t*24000),start=Math.max(0,end-6500,Math.round((this.last??Math.max(0,t-.15))*24000));
      const data=new Uint8Array((end-start)*2),view=new DataView(data.buffer);
      for(let j=start;j<end;j++)view.setInt16((j-start)*2,Math.max(-32768,Math.min(32767,Math.round((this.track[j]||0)*32768))),true);
      return data;
    }
    capture(video,voice,t){
      if(this.closed || this.final || (this.last!=null && t<=this.last+.012))return;
      const a=video.videoWidth,b=video.videoHeight;
      if(!a || !b)return;
      if(this.queue.length>=36){this.error("V5 处理速度跟不上，请检查网络后重试");return}
      const scale=192/Math.max(a,b);
      const w=2*Math.max(24,Math.round(a*scale)),h=2*Math.max(24,Math.round(b*scale));
      let c=this.canvas;
      if(c.width!==w)c.width=w;
      if(c.height!==h)c.height=h;
      this.ctx.drawImage(video,0,0,w,h);
      const pcm=this.track?this.localPcm(t):sound(voice,t,this.last);
      this.last=t;
      const job={at:t};
      this.queue.push(job);
      c.toBlob(async blob=>{
        if(this.closed)return;
        try{
          if(!blob || blob.size>65536)throw failure("图像编码失败");
          const header=new Uint8Array(14),dv=new DataView(header.buffer);
          dv.setFloat64(0,t);dv.setUint32(8,blob.size);dv.setUint16(12,pcm.byteLength/2);
          job.bytes=join(header,await blob.arrayBuffer(),pcm);
          this.pump();
        }catch{this.error("无法读取当前画面")}
      },"image/jpeg",.9);
    }
    pump(){
      if(this.closed || this.finalSent || this.inProgress>=3)return;
      const available=this.queue.findIndex(j=>!j.bytes);
      const n=Math.min(4,available<0?this.queue.length:available);
      if(!n && (!this.final || this.queue.length))return;
      const batch=this.queue.splice(0,n);
      const done=this.final && !this.queue.length;
      const seq=this.seq++;
      if(done)this.finalSent=true;
      this.inProgress++;
      // Preserve encryption / send order, even when JPEG callbacks arrive out of order.
      this.pending=this.pending.then(async()=>{
        const c=this.channel;
        await c.ready;
        if(this.closed)return;
        const body=await packet(await c.key,seq,done?1:0,batch.map(b=>b.bytes));
        c.post(body,seq).then(reply=>this.accept(reply),e=>this.error(e.message));
        this.pump();
      }).catch(()=>this.error());
    }
    accept(reply){
      if(this.closed)return;
      this.inProgress--;
      this.answers.set(reply.seq,reply);
      while(this.answers.has(this.next) && !this.closed){
        const r=this.answers.get(this.next);
        this.answers.delete(this.next++);
        this.update(r,Math.max(0,this.last-(r.through??0)));
        if(r.done){this.stop();return}
      }
      this.pump();
    }
    finish(){
      if(!this.closed){this.final=true;this.pump()}
      return this.completed;
    }
    stop(){
      this.closed=true;this.track=null;this.queue.length=0;this.answers.clear();this.channel.close();
      this.resolve();
    }
    error(msg){
      if(this.closed)return;
      this.stop();
      this.failed(msg?.startsWith("V5")?msg:"V5 连接失败，请重试或选择 V1 本机识别");
    }
  }
  self.V5Cloud={Session,gallery};
})();

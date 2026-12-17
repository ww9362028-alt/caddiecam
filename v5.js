// Precomputed demo results for the active model versions.
// File and camera streams never use gallery results or the recording upload API.
(()=>{
  "use strict";
  const lite={"profile":"strict","model":"ca35f97005ad8168399f2a1f9c4052588591603ec68788f23446bdaa166ec13b","contact":"f93ebc923bdc11484995bd068c34bf909001e77a296e5c1a8d066a68a974c8ae","clips":{"D17":{"sha256":"4be79c21349c69cf7d145b939b36879e203f7f03bd10df5a69abddb6b101b560","count":324,"events":[{"kind":"ready","at":5.708333333333333,"score":0.8742534132243773},{"kind":"swing","at":8.708333333333334,"score":0.6508397532333994},{"kind":"result","at":11.916666666666666,"onset":8.708333333333334,"outcome":"hit","score":0.736892580986023,"assisted":false,"reason":"已根据挥杆和球位确认击中。"}]},"D57":{"sha256":"d7b7bb6b0ca3a3ce8a40c47fb1372e919fa9dc456185dd463be87532e8adabd0","count":240,"events":[{"kind":"ready","at":3.9166666666666665,"score":0.9121492356888873},{"kind":"swing","at":6.125,"score":0.9052120594995157},{"kind":"result","at":9.333333333333334,"onset":6.125,"outcome":"hit","score":0.7023228168487549,"assisted":false,"reason":"已根据挥杆和球位确认击中。"}]},"D62":{"sha256":"7735d6ea182f42949f3fb7a4d85c1541194dfa847ed5eadbf05c941cabc0a584","count":327,"events":[{"kind":"ready","at":6.583333333333333,"score":0.8983518016007581},{"kind":"swing","at":8.875,"score":0.7136841098678786},{"kind":"result","at":12.083333333333334,"onset":8.875,"outcome":"hit","score":0.7066105699539185,"assisted":false,"reason":"已根据挥杆和球位确认击中。"}]},"M1":{"sha256":"f54714139a541de0f15eeb7d4f9a3d65815ea01c979c0339e823d4645d79955b","count":216,"events":[{"kind":"ready","at":3.8333333333333335,"score":0.8308511624079769},{"kind":"swing","at":5.0,"score":0.8080004259698129},{"kind":"result","at":8.208333333333334,"onset":5.0,"outcome":"hit","score":0.7175295570492745,"assisted":false,"reason":"已根据挥杆和球位确认击中。"}]},"M14":{"sha256":"f569dc065d2d0be7737cac6c23b2129ea6068e41f94ae49d470c5a9066bf99c4","count":420,"events":[{"kind":"swing","at":3.8333333333333335,"score":0.6441079137722721},{"kind":"result","at":5.75,"onset":3.8333333333333335,"outcome":"practice","score":0.27449869401752947,"assisted":false,"reason":"本次判断为空挥。"},{"kind":"swing","at":8.833333333333334,"score":0.7021797768837559},{"kind":"result","at":10.75,"onset":8.833333333333334,"outcome":"practice","score":0.13752935331314803,"assisted":false,"reason":"本次判断为空挥。"},{"kind":"swing","at":12.708333333333334,"score":0.6878198533153622},{"kind":"result","at":15.916666666666666,"onset":12.708333333333334,"outcome":"unknown","score":0.4856327852606774,"assisted":false,"reason":"击球证据不足，请确认。"}]}}};
  const full8={"profile":"strict","model":"29c0c434e1289e9889f8ca944146ab8116f23be23922a5b9e5febd8c300ee84f","contact":"c66ce9c0206c5c17b48561f789bc77a2ea81474981b34d6d4f05ed8b9de20d73","clips":{"D17":{"sha256":"4be79c21349c69cf7d145b939b36879e203f7f03bd10df5a69abddb6b101b560","count":324,"events":[{"kind":"ready","at":5.166666666666667,"score":0.7696328413232987},{"kind":"swing","at":8.708333333333334,"score":0.6496390447619127},{"at":10.0,"score":0.7574025504291058,"kind":"result","onset":8.708333333333334,"outcome":"hit","assisted":false,"reason":"已确认击中球。"}]},"D57":{"sha256":"d7b7bb6b0ca3a3ce8a40c47fb1372e919fa9dc456185dd463be87532e8adabd0","count":240,"events":[{"kind":"ready","at":3.75,"score":0.8604197255298998},{"kind":"swing","at":6.125,"score":0.9154218880635459},{"at":7.625,"score":0.828928031027317,"kind":"result","onset":6.125,"outcome":"hit","assisted":false,"reason":"已确认击中球。"}]},"D62":{"sha256":"7735d6ea182f42949f3fb7a4d85c1541194dfa847ed5eadbf05c941cabc0a584","count":327,"events":[{"kind":"ready","at":5.291666666666667,"score":0.7455637360045264},{"kind":"swing","at":8.916666666666666,"score":0.7812158575146948},{"at":12.083333333333334,"score":0.7779025640338659,"kind":"result","onset":8.916666666666666,"outcome":"hit","assisted":false,"reason":"已确认击中球。"}]},"M1":{"sha256":"f54714139a541de0f15eeb7d4f9a3d65815ea01c979c0339e823d4645d79955b","count":216,"events":[{"kind":"ready","at":3.4166666666666665,"score":0.8535142290783603},{"kind":"swing","at":5.0,"score":0.7971100666286828},{"at":6.5,"score":0.6246058475226164,"kind":"result","onset":5.0,"outcome":"hit","assisted":false,"reason":"已确认击中球。"}]},"M14":{"sha256":"f569dc065d2d0be7737cac6c23b2129ea6068e41f94ae49d470c5a9066bf99c4","count":420,"events":[{"kind":"ready","at":2.9583333333333335,"score":0.8320432905469483},{"kind":"swing","at":3.8333333333333335,"score":0.6535260048724236},{"kind":"ready","at":6.75,"score":0.778426615568714},{"at":7.0,"score":0.06946235252723015,"kind":"result","onset":3.8333333333333335,"outcome":"practice","assisted":true,"reason":"本次判断为空挥。"},{"kind":"swing","at":8.875,"score":0.7841514315889775},{"kind":"ready","at":11.541666666666666,"score":0.8344391703955822},{"at":12.041666666666666,"score":0.03528346754477348,"kind":"result","onset":8.875,"outcome":"practice","assisted":true,"reason":"本次判断为空挥。"},{"kind":"swing","at":12.708333333333334,"score":0.6929497735912792},{"at":15.875,"score":0.6200392914567698,"kind":"result","onset":12.708333333333334,"outcome":"hit","assisted":true,"reason":"已确认击中球。"}]}}};
  const full9={"profile":"standard","model":"0ca05603f7ce4a415644da066c7d0125fab2516e195060abad1e00f727dba0b2","contact":"be80b0d06ab8bc59c45a2be2136492d5c733dd7c63aaab035f6ae5c595e24a1d","clips":{"D17":{"sha256":"4be79c21349c69cf7d145b939b36879e203f7f03bd10df5a69abddb6b101b560","count":324,"events":[{"kind":"ready","at":0.125,"score":0.9350989203057268},{"kind":"swing","at":0.875,"score":0.9659585128883943},{"at":2.375,"score":0.13621039652131192,"kind":"result","onset":0.875,"outcome":"practice","assisted":true,"reason":"本次判断为空挥。"},{"kind":"ready","at":5.041666666666667,"score":0.7742185727055848},{"kind":"swing","at":8.708333333333334,"score":0.869105065656624},{"at":10.208333333333334,"score":0.8342886656891197,"kind":"result","onset":8.708333333333334,"outcome":"hit","assisted":true,"reason":"已确认击中球。"}]},"D57":{"sha256":"d7b7bb6b0ca3a3ce8a40c47fb1372e919fa9dc456185dd463be87532e8adabd0","count":240,"events":[{"kind":"ready","at":0.125,"score":0.7856419265366001},{"kind":"swing","at":6.125,"score":0.965986390983203},{"at":7.625,"score":1.0,"kind":"result","onset":6.125,"outcome":"hit","assisted":true,"reason":"已确认击中球。"}]},"D62":{"sha256":"7735d6ea182f42949f3fb7a4d85c1541194dfa847ed5eadbf05c941cabc0a584","count":327,"events":[{"kind":"ready","at":0.125,"score":0.9432935090250052},{"kind":"swing","at":2.0416666666666665,"score":0.9675327496593422},{"at":3.5416666666666665,"score":0.52784181051618,"kind":"result","onset":2.0416666666666665,"outcome":"practice","assisted":true,"reason":"本次判断为空挥。"},{"kind":"ready","at":4.458333333333333,"score":0.7831850615660307},{"kind":"swing","at":8.916666666666666,"score":0.9155574177653368},{"at":12.083333333333334,"score":0.8505793759904814,"kind":"result","onset":8.916666666666666,"outcome":"hit","assisted":true,"reason":"已确认击中球。"}]},"M1":{"sha256":"f54714139a541de0f15eeb7d4f9a3d65815ea01c979c0339e823d4645d79955b","count":216,"events":[{"kind":"ready","at":1.9583333333333333,"score":0.8365446628110379},{"kind":"swing","at":5.0,"score":0.8417346629875211},{"at":6.5,"score":0.7925190234587649,"kind":"result","onset":5.0,"outcome":"hit","assisted":true,"reason":"已确认击中球。"}]},"M14":{"sha256":"f569dc065d2d0be7737cac6c23b2129ea6068e41f94ae49d470c5a9066bf99c4","count":420,"events":[{"kind":"ready","at":0.8333333333333334,"score":0.8170021300635987},{"kind":"swing","at":3.8333333333333335,"score":0.76692768618639},{"kind":"ready","at":6.416666666666667,"score":0.8464922087623055},{"at":7.0,"score":0.3409030127422614,"kind":"result","onset":3.8333333333333335,"outcome":"practice","assisted":true,"reason":"本次判断为空挥。"},{"kind":"swing","at":8.875,"score":0.8851665846559993},{"kind":"ready","at":11.25,"score":0.8661447809922249},{"at":12.041666666666666,"score":0.29017189980002495,"kind":"result","onset":8.875,"outcome":"practice","assisted":true,"reason":"本次判断为空挥。"},{"kind":"swing","at":12.708333333333334,"score":0.7576888709078912},{"at":15.875,"score":0.6938266054008266,"kind":"result","onset":12.708333333333334,"outcome":"hit","assisted":true,"reason":"已确认击中球。"}]}}};
  const catalog={"V8-Lite":lite,"V8":full8,"V9":full9};
  const paths={"V8-Lite":"v8lite","V8":"v8","V9":"v9"};
  const endpoint="https://caddiecamgolf.nat100.top/";
  const spki="MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEA1ZNueAh5seq1nzqNpbu8tjEK7NlArf0P0G7vIVXg/LZtiHM7YmHZ/mfBRWCX0nTqkr+FUpPe5ipF7pwKEkTTsovEJn9HvMB4M+JBbTt7UDOeiPVDiGS40sMmddskZyHiyBnzJ27k7IcwTMA+WrXNgY/Ohia5YOcUat82Jp2Ve0jNBGGVvtJ4fAalgd6nKHQROVBMiv4gVoJnqOTelIuJ4Rf/f5pdQlrQjQqVLYDXrTkF2y9rnYTB4h8rgN5y+hfeY7i9Reu9KAjFs7KtPSr0RuoAQKUFHJ+7gslsu1lY0Z5nQYYRz31E5yRHC416IJfYTc/mNnebTqINxpbYqC90IwIDAQAB";
  const te=new TextEncoder();
  const failure=msg=>new Error(msg);
  function join(...parts){
    const data=new Uint8Array(parts.reduce((n,x)=>n+x.byteLength,0));
    let at=0;
    for(const x of parts){data.set(x instanceof Uint8Array?x:new Uint8Array(x),at);at+=x.byteLength}
    return data;
  }
  async function keys(version,withSound){
    const label="caddie-"+paths[version];
    if(!self.crypto?.subtle) throw failure("请在 HTTPS 公网页面联网识别");
    const pub=await crypto.subtle.importKey("spki",Uint8Array.from(atob(spki),c=>c.charCodeAt(0)),{name:"RSA-OAEP",hash:"SHA-256"},false,["encrypt"]);
    const raw=crypto.getRandomValues(new Uint8Array(32));
    const aes=await crypto.subtle.importKey("raw",raw,"AES-GCM",false,["encrypt","decrypt"]);
    const wrap=await crypto.subtle.encrypt({name:"RSA-OAEP",label:te.encode(label)},pub,raw);
    return {aes,wrap,label,version,withSound};
  }
  async function packet(keys,seq,flag,frames){
    const head=new Uint8Array(5);
    new DataView(head.buffer).setUint32(0,seq);
    head[4]=keys.withSound?flag:(flag | 4);
    const iv=crypto.getRandomValues(new Uint8Array(12));
    const encrypted=await crypto.subtle.encrypt({name:"AES-GCM",iv,additionalData:te.encode(keys.label+"/in")},keys.aes,join(head,...frames));
    return join(keys.wrap,iv,encrypted);
  }
  async function receipt(keys,bytes){
    const iv=new Uint8Array(bytes,0,12);
    const result=await crypto.subtle.decrypt({name:"AES-GCM",iv,additionalData:te.encode(keys.label+"/out")},keys.aes,bytes.slice(12));
    const value=JSON.parse(new TextDecoder().decode(result));
    if(value.error)throw failure(value.error==="busy"?keys.version+" 当前繁忙，请稍后重试":keys.version+" 连接已结束，请重试");
    const expected=catalog[keys.version];
    if((expected.contact && value.contactBuild!==expected.contact.slice(0,12)) || value.version!==keys.version || value.model!==expected.model.slice(0,12) || (expected.profile && expected.profile!==value.profile))throw failure(keys.version+" 版本已更新，请刷新网页");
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
    constructor(version,withSound){
      this.url=endpoint+paths[version]+"/";
      this.pending=[];this.aborts=new Set();this.closed=false;
      this.key=keys(version,withSound);this.ready=this.open();
      this.ready.catch(()=>{});
    }
    async open(){
      await this.key;
      if(this.closed || !self.WebSocket)return;
      await new Promise(resolve=>{
        const ws=this.ws=new WebSocket(this.url.replace(/^https:/,"wss:")+"stream");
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
      for(const p of this.pending.splice(0)){clearTimeout(p.timer);p.reject(failure("连接中断"))}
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
        const res=await fetch(this.url+"analyze",{method:"POST",body,cache:"no-store",
          headers:{"Content-Type":"text/plain"},credentials:"omit",redirect:"error",
          referrerPolicy:"no-referrer",signal:controller.signal});
        if(!res.ok)throw failure("服务暂时不可用");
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
      if(r.seq!==seq)throw failure("返回顺序异常");
      return r;
    }
  }
  class Session {
    constructor(update,failed,version="V9",withSound=true){
      this.withSound=withSound;
      if(!Object.hasOwn(catalog,version))throw failure("请重新选择识别模型");
      this.version=version;this.large=true;this.highRate=true;
      this.channel=new Channel(version,withSound);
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
      if(!this.withSound || !self.OfflineAudioContext || !Number.isFinite(seconds) || seconds>180 || file.size>32*1024*1024)return;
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
      if(this.queue.length>=(this.highRate?85:36)){this.error(this.version+" 网络积压，请重试");return}
      const scale=192/Math.max(a,b);
      let w=2*Math.max(24,Math.round(a*scale)),h=2*Math.max(24,Math.round(b*scale));
      if((this.version==="V8" || this.version==="V9") && (a/b>1.42 || a/b<.70)){
        // Follow the sensor aspect used for training, independent of the CSS preview.
        [w,h]=a>b?[288,160]:[160,288];
      }else if(this.large){
        const metric=([x,y])=>Math.abs(Math.log((x/y)/(a/b)));
        [w,h]=[[288,160],[256,192],[224,224],[192,256],[160,288]].sort((l,r)=>metric(l)-metric(r))[0];
      }
      let c=this.canvas;
      if(c.width!==w)c.width=w;
      if(c.height!==h)c.height=h;
      this.ctx.drawImage(video,0,0,w,h);
      const pcm=!this.withSound?new Uint8Array(0):this.track?this.localPcm(t):sound(voice,t,this.last);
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
      },"image/jpeg",this.large?.86:.9);
    }
    pump(flush=false){
      if(this.closed || this.finalSent || this.inProgress>=(this.highRate?4:3))return;
      const available=this.queue.findIndex(j=>!j.bytes);
      let n=Math.min(this.highRate?8:4,available<0?this.queue.length:available);
      while(n>1 && this.queue.slice(0,n).reduce((s,x)=>s+x.bytes.length,5)>300000)n--;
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
        if(r.done){this.ack=true;this.stop();return}
      }
      this.pump();
    }
    finish(){
      if(!this.closed){this.final=true;this.pump()}
      return this.completed;
    }
    stop(){
      if(this.closed)return;
      clearTimeout(this.debounce);
      if(this.highRate && !this.ack && this.seq>0){
        // Best-effort cancellation frees GPU state on an in-camera model change.
        const c=this.channel,seq=this.seq;
        c.key.then(k=>packet(k,seq,2,[])).then(body=>fetch(c.url+"analyze",{method:"POST",body,headers:{"Content-Type":"text/plain"},cache:"no-store",keepalive:true,credentials:"omit",redirect:"error",referrerPolicy:"no-referrer"})).catch(()=>{});
      }
      this.closed=true;this.track=null;this.queue.length=0;this.answers.clear();this.channel.close();
      this.resolve();
    }
    error(msg){
      if(this.closed)return;
      this.stop();
      this.failed(msg?.startsWith(this.version)?msg:this.version+" 连接失败，请重试或切换模型");
    }
  }
  self.V5Cloud={Session,lite,full8,full9,catalog};
})();

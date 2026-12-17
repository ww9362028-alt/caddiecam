// A small fixed vocabulary recognizer. No network ASR or microphone uploads.
(() => {
  "use strict";
  const commandNumbers = "零一二三四五六七八九";
  function parseCommand(input, prior) {
    const text = input.normalize("NFKC").replace(/[\s，。,.!?！？、]/g,"").replace(/两/g,"二");
    if (/再说|重播|重复|再来一遍/.test(text)) return {action:"repeat"};
    if (/什么状态|当前状态|进度|准备好了吗/.test(text)) return {action:"status"};
    if (/你好|您好|在吗|早上好/.test(text)) return {action:"hello"};
    if (/帮助|怎么用|能做什么/.test(text)) return {action:"help"};
    if (/^(跳过|略过|下一杆|下一个|先不管)$/.test(text)) return {action:"skip"};
    if (/^(不对|错|错了|错误|不是|不正确|否|不|不对的|识别错了)$/.test(text)) return {action:"no"};
    if (/^(对|是|对的|是的|没错|正确|可以|好的|确认|对了|没问题)$/.test(text)) return {action:"yes"};
    if (/^(是)?(空挥|试挥|没打到)$/.test(text)) return {action:"outcome",outcome:"practice"};
    if (/^(是)?(击球|打到了|打中了)$/.test(text)) return {action:"outcome",outcome:"hit"};
    const s = text.replace(/^(不是.*[是而]|我用的是|这是|应该是|我用|改成|改为|球杆是|是)/,"");
    const number = s.match(/^([1-9一二三四五六七八九])号?(木杆?|铁杆?|杆)?$/);
    if (number) {
      const n = Number(number[1]) || commandNumbers.indexOf(number[1]);
      const kind = number[2] || "";
      const wood = kind.includes("木") || (!kind.includes("铁") &&
        (n === 1 || (prior === "wood" && [3,5,7,9].includes(n))));
      return {action:"club",club:wood ? (n === 1 ? "driver" : "wood") : "iron",
        name:commandNumbers[n]+"号"+(wood ? "木" : "铁")};
    }
    const families = {"一号木杆":"driver","开球木":"driver","球道木":"wood","球道木杆":"wood",
      "铁":"iron","铁杆":"iron","推":"putter","推杆":"putter","推竿":"putter"};
    const family = Object.hasOwn(families,s) && families[s];
    return family ? {action:"club",club:family} : {action:"retry"};
  }

  // 32 ms Hann windows at 8 kHz, log spectral mean removal and dynamic time warping.
  const win = Float32Array.from({length:256},(_,j) => .5-.5*Math.cos(Math.PI*2*j/255));
  const coeff = Float32Array.from({length:120},(_,j) => 2*Math.cos(Math.PI*2*(j+3)/256));
  function features(x,rate) {
    const step = rate/8000;
    const audio = new Float32Array(Math.floor(x.length/step));
    for (let i=0; i<audio.length; i++) {
      const p=i*step, k=Math.floor(p);
      audio[i]=x[k]+((x[k+1] ?? x[k])-x[k])*(p-k);
    }
    const energy=[];
    for(let i=0;i+256<=audio.length;i+=128){
      let sum=0;
      for(let j=0;j<256;j++) sum+=audio[i+j]**2;
      energy.push(sum/256);
    }
    const peak=Math.max(0,...energy);
    if (peak < .000005) return [];
    const active=energy.map(e=>e>peak*.014);
    const frames=[], avg=new Float32Array(20);
    let max=0;
    const end=Math.min(active.length,active.lastIndexOf(true)+3);
    for(let i=Math.max(0,active.indexOf(true)-2);i<end;i++){
      const bins=new Float32Array(20);
      for(let k=0;k<120;k++){
        let a=0,b=0;
        for(let j=0;j<256;j++){
          const next=coeff[k]*a-b+win[j]*audio[i*128+j];
          b=a; a=next;
        }
        bins[Math.floor(k/6)]+=Math.sqrt(Math.max(0,a*a+b*b-coeff[k]*a*b));
      }
      max=Math.max(max,...bins);
      frames.push(bins);
    }
    for(const row of frames) for(let j=0;j<20;j++){
      row[j]=Math.log(row[j]+max*.001);
      avg[j]+=row[j]/frames.length;
    }
    return frames.map(row=>Array.from(row,(v,j)=>Math.round((v-avg[j])*20)));
  }

  function distance(a,b) {
    const n=b.length;
    if (a.length>n*2.3 || n>a.length*2.3) return Infinity;
    const costs=new Float64Array(n+1).fill(Infinity);
    costs[0]=0;
    for(const row of a){
      let diagonal=costs[0];
      costs[0]=Infinity;
      for(let j=1;j<=n;j++){
        const candidate=b[j-1];
        let sum=0;
        for(let k=0;k<20;k++) sum+=(row[k]-candidate[k])**2;
        const saved=costs[j];
        costs[j]=Math.min(diagonal,costs[j-1]+250,costs[j]+250)+sum;
        diagonal=saved;
      }
    }
    return costs[n]/(a.length+n);
  }

  function match(samples,rate,personal={}) {
    const input=features(samples,rate);
    if(input.length<12) return "";
    const ranking=new Map();
    for(const [key,ref] of [...self.caddieCommands,...Object.entries(personal)]){
      const d=distance(input,ref)*(ref===personal[key] ? .8 : 1);
      ranking.set(key,Math.min(d,ranking.get(key)??Infinity));
    }
    const sorted=[...ranking.entries()].sort((a,b)=>a[1]-b[1]);
    const [[key,d],[,second]]=sorted;
    return d<5200 && (d<1300 || d<second*.963) ? key : "";
  }

  class Voice {
    constructor(video) {
      this.video=video;
      this.enabled=true;
      this.sequence=0;
      this.tail=Promise.resolve();
      this.prompts=new Map();
    }
    start() {
      if(!this.ctx){
        const AudioCtor=window.AudioContext || window.webkitAudioContext;
        if(!AudioCtor) return;
        this.ctx=new AudioCtor();
        this.meter=this.ctx.createAnalyser();
        this.meter.fftSize=16384;
        this.samples=new Float32Array(this.meter.fftSize);
        this.original=this.ctx.createGain();
        this.original.gain.value=.45;
        this.original.connect(this.ctx.destination);
        if(location.protocol!=="file:" || window.localAssets){
          try {
            this.player=this.ctx.createMediaElementSource(this.video);
            this.player.connect(this.original);
            this.player.connect(this.meter);
          } catch { /* Video playback and visual inference can continue without a meter. */ }
        }
      }
      if(this.ctx.state!=="running") this.ctx.resume().catch(()=>{});
    }
    setCamera(stream) {
      this.mic?.disconnect();
      this.mic=null;
      if(stream?.getAudioTracks().length && this.ctx){
        this.mic=this.ctx.createMediaStreamSource(stream);
        this.mic.connect(this.meter);
      }
    }
    impact() {
      if(!this.meter) return 0;
      const data=this.samples, n=Math.round(this.ctx.sampleRate*.005);
      this.meter.getFloatTimeDomainData(data);
      let peak=0;
      for(let i=data.length-n;i>0 && i>=data.length-35*n;i-=n){
        let energy=0;
        for(let j=i;j<i+n;j++) energy+=(data[j]-data[j-1])**2;
        peak=Math.max(peak,Math.sqrt(energy/n));
      }
      return peak;
    }
    silence() {
      this.sequence++;
      this.tail=Promise.resolve();
      if("speechSynthesis" in window) speechSynthesis.cancel();
      this.current?.stop();
      this.current=null;
      document.body.classList.remove("talking");
    }
    say(keys, text) {
      this.silence();
      return this.enqueue(keys, text);
    }
    // Keep the preparation, swing, club and result in order. A source change
    // invalidates the whole queue, including any audio still being decoded.
    enqueue(keys, text) {
      if(!this.enabled || !keys.length || !this.ctx) return Promise.resolve(false);
      const sequence=this.sequence;
      const next=()=>sequence===this.sequence && this.playPrompt(keys,text,sequence);
      this.tail=this.tail.then(next,next);
      return this.tail;
    }
    async playPrompt(keys,text,sequence) {
      try {
        document.body.classList.add("talking");
        for(const key of keys) {
          if(!this.prompts.has(key)){
            const path="assets/voice/"+key+".wav";
            const url=self.localAssets?.[path] || path+"?v=a7302c1eb66e";
            const bytes=await (await fetch(url)).arrayBuffer();
            this.prompts.set(key,await this.ctx.decodeAudioData(bytes));
          }
          if(sequence!==this.sequence) return;
          const src=this.ctx.createBufferSource();
          src.buffer=this.prompts.get(key);
          src.connect(this.ctx.destination);
          this.current=src;
          await new Promise(resolve=>{src.onended=resolve;src.start()});
          if(sequence!==this.sequence) return;
          this.current=null;
        }
        return true;
      } catch {
        if(sequence===this.sequence && "speechSynthesis" in window){
          const local=speechSynthesis.getVoices().find(v=>v.localService && /^zh/i.test(v.lang));
          if(!local) return;
          const u=new SpeechSynthesisUtterance(text || document.getElementById("caption").textContent);
          u.lang=local.lang;
          u.voice=local;
          speechSynthesis.cancel();
          return await new Promise(resolve=>{
            u.onend=()=>resolve(true);
            u.onerror=()=>resolve(false);
            speechSynthesis.speak(u);
          });
        }
      } finally {
        if(sequence===this.sequence) document.body.classList.remove("talking");
      }
    }
    async listen(stream) {
      this.start();
      this.silence();
      const reuse=stream?.getAudioTracks().some(t=>t.readyState==="live");
      const input=reuse ? stream : await navigator.mediaDevices.getUserMedia({audio:true});
      try {
        const mic=this.ctx.createMediaStreamSource(input);
        const processor=this.ctx.createScriptProcessor(2048,1,1);
        const chunks=[];
        let count=0, lastSound=0;
        const rate=this.ctx.sampleRate;
        await new Promise(resolve=>{
          const timer=setTimeout(resolve,3300);
          this.stopListening=()=>{clearTimeout(timer);resolve()};
          processor.onaudioprocess=e=>{
            const data=e.inputBuffer.getChannelData(0).slice();
            chunks.push(data);
            count+=data.length;
            const amplitude=Math.sqrt(data.reduce((s,v)=>s+v*v,0)/data.length);
            if(amplitude>.013) lastSound=count;
            if(lastSound && count>rate*.68 && count-lastSound>rate*.52) this.stopListening();
          };
          mic.connect(processor);
          processor.connect(this.ctx.destination);
        });
        this.stopListening=null;
        processor.onaudioprocess=null;
        mic.disconnect();
        processor.disconnect();
        const audio=new Float32Array(count);
        let offset=0;
        for(const c of chunks){audio.set(c,offset);offset+=c.length}
        return {audio,rate};
      } finally {
        if(!reuse) input.getTracks().forEach(t=>t.stop());
      }
    }
  }
  self.Speech={Voice,features,match,parseCommand};
})();

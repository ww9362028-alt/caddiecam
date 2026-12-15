const NAME="caddie-mobile-056005982167";
const BASE=["./","index.html","app.webmanifest","style.css","app.js","record.js","voice.js","inference.js",
            "assets/model.js","assets/commands.js","assets/icon.svg","assets/icon-192.png","assets/icon-512.png"];
const PROMPTS="again ask ask_driver ask_wood ask_iron ask_putter confirmed correct driver help hit idle iron missing practice putter ready retry skip swing unknown updated wood".split(" ");
const CLIPS=["D62","M1","D17","D57","M14"];
self.addEventListener("install",event=>event.waitUntil((async()=>{
  const cache=await caches.open(NAME);
  await cache.addAll([...BASE,...PROMPTS.map(k=>"assets/voice/"+k+".wav"),
                     ...CLIPS.flatMap(k=>["assets/clips/"+k+".jpg","assets/clips/"+k+".mp4"])]);
  await self.skipWaiting();
})()));
self.addEventListener("activate",event=>event.waitUntil((async()=>{
  for(const key of await caches.keys()) if(key.startsWith("caddie-mobile-") && key!==NAME) await caches.delete(key);
  // Leave an in-flight MP4 on its original network connection. Taking control
  // between the preload and the first byte-range request can abort playback.
  // The next navigation (including an offline reload) will use this cache.
})()));
self.addEventListener("fetch", event=>{
  const request=event.request;
  if(request.method!=="GET" || !request.url.startsWith(self.registration.scope)) return;
  event.respondWith((async()=>{
    const response=await (await caches.open(NAME)).match(request,{ignoreSearch:true});
    if(!response) return fetch(request);
    const range=request.headers.get("range")?.match(/^bytes=(\d+)-(\d*)$/);
    if(!range) return response;
    const body=await response.blob();
    const start=Number(range[1]), end=range[2]?Math.min(Number(range[2]),body.size-1):body.size-1;
    if(start>end) return new Response(null,{status:416,headers:{"Content-Range":"bytes */"+body.size}});
    return new Response(body.slice(start,end+1),{status:206,headers:{
      "Content-Type":body.type,"Accept-Ranges":"bytes","Content-Length":String(end-start+1),
      "Content-Range":"bytes "+start+"-"+end+"/"+body.size
    }});
  })());
});

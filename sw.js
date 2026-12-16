const NAME="caddie-mobile-df5f404a51f5";
// Only save resources the visitor has actually used. Never request the entire
// gallery during install, and leave the currently playing media stream alone.
self.addEventListener("install",event=>event.waitUntil(self.skipWaiting()));
self.addEventListener("activate",event=>event.waitUntil((async()=>{
  for(const key of await caches.keys()) if(key.startsWith("caddie-mobile-") && key!==NAME) await caches.delete(key);
})()));
self.addEventListener("fetch",event=>{
  const r=event.request;
  if(r.method!=="GET" || !r.url.startsWith(self.registration.scope) || r.headers.has("range") || r.destination==="video") return;
  event.respondWith((async()=>{
    let cache;
    try {cache=await caches.open(NAME)} catch {}
    if(r.mode!=="navigate"){
      const hit=await cache?.match(r);
      if(hit) return hit;
    }
    try{
      const response=await fetch(r);
      if(cache && response.status===200 && response.type==="basic"){
        const copy=response.clone();
        event.waitUntil(cache.put(r,copy).catch(()=>{}));
      }
      return response;
    }catch(error){
      const hit=await cache?.match(r);
      if(hit) return hit;
      throw error;
    }
  })());
});

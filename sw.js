const NAME="caddie-mobile-843381764aa5";
// Only save resources the visitor has actually used. Never request the entire
// gallery during install, and leave the currently playing media stream alone.
self.addEventListener("install",event=>event.waitUntil(self.skipWaiting()));
self.addEventListener("activate",event=>event.waitUntil((async()=>{
  for(const key of await caches.keys()) if(key.startsWith("caddie-mobile-") && key!==NAME) await caches.delete(key);
})()));
self.addEventListener("fetch",event=>{
  const r=event.request;
  if(r.method!=="GET" || !r.url.startsWith(self.registration.scope) || r.headers.has("range") || r.destination==="video") return;
  // All three entry URLs serve the same field page. Revalidate on navigation
  // and never fall back to an old camera-only copy of index.html or play.html.
  const path=new URL(r.url).pathname.slice(new URL(self.registration.scope).pathname.length);
  const entry=r.mode==="navigate" && ["","index.html","play.html","field.html"].includes(path);
  const key=entry ? new URL("field.html",self.registration.scope).href : r;
  event.respondWith((async()=>{
    let cache;
    try {cache=await caches.open(NAME)} catch {}
    if(r.mode!=="navigate"){
      const hit=await cache?.match(r);
      if(hit) return hit;
    }
    try{
      const response=entry ? await fetch(r,{cache:"no-cache"}) : await fetch(r);
      if(cache && response.status===200 && response.type==="basic"){
        const copy=response.clone();
        event.waitUntil(cache.put(key,copy).catch(()=>{}));
      }
      return response;
    }catch(error){
      const hit=await cache?.match(key) || (entry && await cache?.match(key,{ignoreSearch:true}));
      if(hit) return hit;
      throw error;
    }
  })());
});

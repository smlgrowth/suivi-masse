/* Service worker : hors ligne et mises à jour. Change VERSION à chaque nouvelle version de l'app. */
const VERSION='2026.12.16-2121';
const CACHE='suivi-masse-'+VERSION;
const CORE=['./','./index.html','./manifest.webmanifest','./icons/icon-192.png','./icons/icon-512.png','./icons/apple-touch-icon.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(CORE)));});
self.addEventListener('activate',e=>{e.waitUntil((async()=>{
  const keys=await caches.keys();
  await Promise.all(keys.filter(k=>k.startsWith('suivi-masse-')&&k!==CACHE).map(k=>caches.delete(k)));
  await self.clients.claim();
})());});
self.addEventListener('message',e=>{if(e.data==='SKIP_WAITING')self.skipWaiting();});
function timeout(ms){return new Promise((_,rej)=>setTimeout(()=>rej(new Error('timeout')),ms));}
self.addEventListener('fetch',e=>{
  const req=e.request;if(req.method!=='GET')return;
  const url=new URL(req.url);
  if(url.origin===location.origin){
    e.respondWith((async()=>{
      try{
        const res=await Promise.race([fetch(req,{cache:'no-cache'}),timeout(4000)]);
        if(res&&res.ok){const c=await caches.open(CACHE);c.put(req,res.clone());}
        return res;
      }catch(err){
        const hit=await caches.match(req,{ignoreSearch:true});
        return hit||(await caches.match('./index.html'))||Response.error();
      }
    })());
    return;
  }
  if(url.hostname==='fonts.googleapis.com'||url.hostname==='fonts.gstatic.com'){
    e.respondWith((async()=>{
      const c=await caches.open('suivi-masse-fonts');const hit=await c.match(req);
      const net=fetch(req).then(r=>{if(r&&(r.ok||r.type==='opaque'))c.put(req,r.clone());return r;}).catch(()=>hit);
      return hit||net;
    })());
  }
});

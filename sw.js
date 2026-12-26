// При каждом изменении любого файла увеличивайте номер версии
const VERSION='3';
const CACHE='crosswind-v'+VERSION;
const FILES=['index.html','manifest.webmanifest','apple-touch-icon.png','icon-192.png','icon-512.png'];

self.addEventListener('install',e=>e.waitUntil(
  caches.open(CACHE).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'}))))));

self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const k of await caches.keys())if(k.startsWith('crosswind-')&&k!==CACHE)await caches.delete(k);
  await self.clients.claim();
})()));

self.addEventListener('message',e=>{
  if(e.data==='update')self.skipWaiting();
  if(e.data==='check')e.waitUntil((async()=>{
    const c=await caches.open(CACHE);
    const found=await Promise.all(FILES.map(f=>c.match(f)));
    if(!found.every(Boolean)){try{await c.addAll(FILES)}catch(err){e.ports[0].postMessage('');return}}
    e.ports[0].postMessage(VERSION);
  })());
});

// Сначала кэш: запуск не зависит от сети, даже от слабой
self.addEventListener('fetch',e=>{
  const req=e.request;
  if(req.method!=='GET'||new URL(req.url).origin!==location.origin)return;
  e.respondWith((async()=>{
    const c=await caches.open(CACHE);
    const hit=await c.match(req.mode==='navigate'?'index.html':req,{ignoreSearch:true});
    return hit||fetch(req);
  })());
});

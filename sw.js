const CACHE='nexus-ai-shell-v4';
const SHELL='./index.html';
self.addEventListener('install',event=>{
 event.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  try{const response=await fetch(SHELL,{cache:'reload'});if(response.ok)await cache.put(SHELL,response)}catch(_){}
  await self.skipWaiting();
 })());
});
self.addEventListener('activate',event=>{
 event.waitUntil((async()=>{
  const keys=await caches.keys();
  await Promise.all(keys.filter(k=>k.startsWith('nexus-ai-')&&k!==CACHE).map(k=>caches.delete(k)));
  await self.clients.claim();
 })());
});
self.addEventListener('fetch',event=>{
 const req=event.request;
 if(req.method!=='GET'||new URL(req.url).origin!==self.location.origin)return;
 if(req.mode==='navigate'){
  event.respondWith((async()=>{
   try{
    const fresh=await fetch(req,{cache:'no-store'});
    if(fresh.ok){const cache=await caches.open(CACHE);await cache.put(SHELL,fresh.clone())}
    return fresh;
   }catch(_){return (await caches.match(SHELL))||Response.error()}
  })());
 }
});

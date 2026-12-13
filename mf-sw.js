// MarketFront offline mode: a service worker that keeps a copy of the whole site on the device, so the games open without a connection.
// scripts/publish.sh fills in the version (the commit) and the list of files at each publication; a new version replaces the old copy.
// Pages: network first (always the latest version when online), the stored copy when offline. Modules carry the version in their URL
// (?v=…), so they are served from the copy first: a page never mixes two versions. Saves stay in localStorage, untouched.
// Only the multiplayer mode (other players over the network) needs a connection.
const VERSION="cebb1ff688",ASSETS=["./", "./arcade.html", "./camping.html", "./hq.html", "./icon-180.png", "./index.html", "./saas.html", "./tube.html", "./arcade-engine.js?v=cebb1ff688", "./arcade-net.js?v=cebb1ff688", "./arcade-scene.js?v=cebb1ff688", "./arcade.js?v=cebb1ff688", "./background.js?v=cebb1ff688", "./bank.js?v=cebb1ff688", "./biz-app.js?v=cebb1ff688", "./biz-core.js?v=cebb1ff688", "./biz-scene.js?v=cebb1ff688", "./camping-engine.js?v=cebb1ff688", "./camping-scene.js?v=cebb1ff688", "./camping.js?v=cebb1ff688", "./companies.js?v=cebb1ff688", "./holding.js?v=cebb1ff688", "./hq-bank.js?v=cebb1ff688", "./hq-buy.js?v=cebb1ff688", "./hq-engine.js?v=cebb1ff688", "./hq-ma.js?v=cebb1ff688", "./hq-scene.js?v=cebb1ff688", "./hq.js?v=cebb1ff688", "./instances.js?v=cebb1ff688", "./ma.js?v=cebb1ff688", "./mobile.js?v=cebb1ff688", "./procure.js?v=cebb1ff688", "./room.js?v=cebb1ff688", "./saas-engine.js?v=cebb1ff688", "./saas-scene.js?v=cebb1ff688", "./saas.js?v=cebb1ff688", "./stacks.js?v=cebb1ff688", "./static-bake.js?v=cebb1ff688", "./team-ui.js?v=cebb1ff688", "./tube-engine.js?v=cebb1ff688", "./tube-scene.js?v=cebb1ff688", "./tube.js?v=cebb1ff688", "./zoom.js?v=cebb1ff688", "./vendor/peerjs.min.js", "./vendor/three.core.js", "./vendor/three.module.js"],CACHE='marketfront-'+VERSION;
self.addEventListener('install',e=>{e.waitUntil((async()=>{const c=await caches.open(CACHE);await Promise.allSettled(ASSETS.map(u=>c.add(new Request(u,{cache:'reload'}))));await self.skipWaiting();})());});
self.addEventListener('activate',e=>{e.waitUntil((async()=>{for(const k of await caches.keys())if(k!==CACHE)await caches.delete(k);await self.clients.claim();})());});
const stored=async req=>(await caches.match(req))??(await caches.match(req,{ignoreSearch:true}));
self.addEventListener('fetch',e=>{const req=e.request,url=new URL(req.url);if(req.method!=='GET'||url.origin!==location.origin)return;
 const page=req.mode==='navigate'||url.pathname.endsWith('.html')||url.pathname.endsWith('/');
 e.respondWith((async()=>{
  if(page){try{const r=await fetch(req);if(r.ok){const c=await caches.open(CACHE);c.put(req,r.clone());}return r;}
   catch{return (await stored(req))??(await caches.match(new URL('./index.html',self.registration.scope).href))??new Response('Hors ligne : ouvrez MarketFront une fois avec Internet pour l’installer.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});}}
  const hit=await caches.match(req);if(hit)return hit;
  try{const r=await fetch(req);if(r.ok){const c=await caches.open(CACHE);c.put(req,r.clone());}return r;}
  catch{return (await stored(req))??Response.error();}})());});
self.addEventListener('message',e=>{if(e.data?.type!=='MF_OFFLINE_STATUS')return;e.waitUntil((async()=>{const c=await caches.open(CACHE),keys=await c.keys();e.source?.postMessage({type:'MF_OFFLINE_STATUS',version:VERSION,stored:keys.length,total:ASSETS.length});})());});

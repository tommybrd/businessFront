// MarketFront offline mode: a service worker that keeps a copy of the whole site on the device, so the games open without a connection.
// scripts/publish.sh fills in the version (the commit) and the list of files at each publication; a new version replaces the old copy.
// Pages: network first (always the latest version when online), the stored copy when offline. Modules carry the version in their URL
// (?v=…), so they are served from the copy first: a page never mixes two versions. Saves stay in localStorage, untouched.
// Only the multiplayer mode (other players over the network) needs a connection.
const VERSION="69ea0be6ea",ASSETS=["./", "./arcade.html", "./camping.html", "./hq.html", "./icon-180.png", "./index.html", "./saas.html", "./tube.html", "./arcade-engine.js?v=69ea0be6ea", "./arcade-net.js?v=69ea0be6ea", "./arcade-scene.js?v=69ea0be6ea", "./arcade.js?v=69ea0be6ea", "./background.js?v=69ea0be6ea", "./bank.js?v=69ea0be6ea", "./biz-app.js?v=69ea0be6ea", "./biz-core.js?v=69ea0be6ea", "./biz-scene.js?v=69ea0be6ea", "./camping-engine.js?v=69ea0be6ea", "./camping-scene.js?v=69ea0be6ea", "./camping.js?v=69ea0be6ea", "./companies.js?v=69ea0be6ea", "./holding.js?v=69ea0be6ea", "./hq-bank.js?v=69ea0be6ea", "./hq-buy.js?v=69ea0be6ea", "./hq-engine.js?v=69ea0be6ea", "./hq-scene.js?v=69ea0be6ea", "./hq.js?v=69ea0be6ea", "./mobile.js?v=69ea0be6ea", "./procure.js?v=69ea0be6ea", "./room.js?v=69ea0be6ea", "./saas-engine.js?v=69ea0be6ea", "./saas-scene.js?v=69ea0be6ea", "./saas.js?v=69ea0be6ea", "./stacks.js?v=69ea0be6ea", "./static-bake.js?v=69ea0be6ea", "./team-ui.js?v=69ea0be6ea", "./tube-engine.js?v=69ea0be6ea", "./tube-scene.js?v=69ea0be6ea", "./tube.js?v=69ea0be6ea", "./zoom.js?v=69ea0be6ea", "./vendor/peerjs.min.js", "./vendor/three.core.js", "./vendor/three.module.js"],CACHE='marketfront-'+VERSION;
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

// One page for the whole game: going through a door (HQ, a business, a network) no longer loads a page again. Each place is a « room »: its file calls
// `room(import.meta.url,start)`, and `visit(url)` closes the present room, puts the next one in place and starts it.
//  - Every address still opens on its own (arcade.html, reseau.html?k=gym, hq.html…), and the back button goes from one room to the previous one.
//  - What a room installs while it runs (listeners of the window, the document and the canvas, timers, observers) is noted here and taken away when it is
//    left. What must outlive the rooms goes through `always`; what a room has to give back by itself goes through `onLeave`.
//  - Leaving a room plays its « pagehide » listeners, as closing the page would: that is where a business is saved and handed over to the group.
//  - After a publication, or if anything goes wrong, the door loads the page as it always did.
const W=globalThis.window,D=globalThis.document,page=!!(W&&D&&W.addEventListener),starts=new Map(),fresh=[];
let life=null,going=false,old=false,again=false;
export const always=f=>{const l=life;life=null;try{return f();}finally{life=l;}};
export const onLeave=f=>{life?.end.push(f);};
// What a module remembers from one room to the next and has to forget: run before each room starts.
export const onEnter=f=>{fresh.push(f);};
const fail=e=>{try{(W.reportError??console.error)(e);}catch{}};
// ---- What a room installs ----
export function watch(t){const add=t.addEventListener;t.addEventListener=function(k,f,o){const me=this??t;if(life&&f)life.on.push([me,k,f,o]);return add.call(me,k,f,o);};}
if(page){watch(W);watch(D);
 const media=W.matchMedia;W.matchMedia=q=>{const m=media.call(W,q);if(life)watch(m);return m;};
 const later=W.setTimeout,every=W.setInterval,raf=W.requestAnimationFrame;
 W.setTimeout=function(f,ms,...a){const l=life;if(!l||typeof f!=='function')return later.call(W,f,ms,...a);const id=later.call(W,()=>{l.late.delete(id);f(...a);},ms);l.late.add(id);return id;};
 W.setInterval=function(f,ms,...a){const id=every.call(W,f,ms,...a);life?.every.add(id);return id;};
 W.requestAnimationFrame=function(f){const l=life;return raf.call(W,l?t=>{if(l===life)f(t);}:f);};
 for(const n of ['ResizeObserver','MutationObserver'])if(W[n])W[n]=class extends W[n]{constructor(f){super(f);onLeave(()=>this.disconnect());}};}
const begin=()=>{life={on:[],late:new Set(),every:new Set(),end:[]};for(const f of fresh)f();};
function close(){const l=life;if(!l)return;const bye={type:'pagehide',persisted:false,door:true};
 for(const [t,k,f] of [...l.on])if(t===W&&k==='pagehide')try{f.call(W,bye);}catch(e){fail(e);}
 life=null;for(const [t,k,f,o] of l.on)t.removeEventListener(k,f,o);for(const id of l.late)clearTimeout(id);for(const id of l.every)clearInterval(id);
 for(const f of l.end.reverse())try{f();}catch(e){fail(e);}
 for(const k of Object.keys(W))if(/^__(hq|net|biz|arcade|camping)$/.test(k))delete W[k];}
// ---- The rooms ----
const HERE=new URL('.',import.meta.url).href,PAGES=/\/(hq|reseau|arcade|camping|saas|tube|logi|bakery|hotel|gym|btp)\.html$/;
// A file of a room registers it; the one whose page was opened starts at once.
export function room(url,start){const key=url.split('?')[0];starts.set(key,start);if(!page||life||going)return;
 const s=[...D.querySelectorAll('script[type=module][src]')].some(s=>s.src.split('?')[0]===key);if(s){begin();start();always(()=>setTimeout(()=>look(location.href),3000));}}
const known=new Map(); // address of a page → what it contains
async function look(url){const u=new URL(url,location.href),key=u.origin+u.pathname,r=await fetch(key);if(!r.ok)throw new Error(`${r.status} ${key}`);
 const d=new DOMParser().parseFromString(await r.text(),'text/html'),s=d.querySelector('script[type=module][src]'),src=new URL(s.getAttribute('src'),key).href;
 // Another folder of modules: the site was published again. The next door loads the page, and the new version with it.
 if(new URL('.',src).href!==HERE)old=true;const p={d,src};known.set(key,p);return p;}
async function ready(url){const u=new URL(url,location.href),key=u.origin+u.pathname,had=known.get(key),p=had??await look(url);if(had)look(url).catch(()=>{});if(!old)await import(p.src);return p;}
// The rooms the player may enter next are fetched while nothing else happens, one after the other.
export function warm(urls){if(!page||navigator.connection?.saveData)return;const l=life,idle=()=>new Promise(r=>always(()=>W.requestIdleCallback?requestIdleCallback(r,{timeout:4000}):setTimeout(r,500)));
 setTimeout(async()=>{for(const u of new Set(urls)){await idle();if(l!==life||going||old||D.hidden)return;const k=new URL(u,location.href);if(!known.has(k.origin+k.pathname))await ready(u).catch(()=>{});}},4000);}
let keep=()=>null; // the canvas of the 3D engine, when it can serve again (engine3d.js)
export const keepCanvas=f=>{keep=f;};
function furnish({d}){const B=D.body,H=D.head;for(const e of [...B.childNodes])if(e.nodeName!=='SCRIPT'&&e.id!=='mfoff')e.remove();
 for(const s of [...H.querySelectorAll('style:not([data-mobile])')])s.remove();const first=H.querySelector('style[data-mobile]');for(const s of d.head.querySelectorAll('style'))H.insertBefore(D.importNode(s,true),first);
 for(const a of [...B.attributes])B.removeAttribute(a.name);for(const a of d.body.attributes)B.setAttribute(a.name,a.value);
 D.title=d.title;const c='meta[name="theme-color"]',to=d.querySelector(c),at=D.querySelector(c);if(to&&at)at.content=to.content;
 const at0=B.firstChild,canvas=keep();for(const e of d.body.childNodes){if(e.nodeName==='SCRIPT')continue;let n=D.importNode(e,true);
  if(n.nodeName==='CANVAS'&&canvas){for(const a of [...canvas.attributes])if(!/^(width|height)$/.test(a.name))canvas.removeAttribute(a.name);for(const a of n.attributes)canvas.setAttribute(a.name,a.value);n=canvas;}
  B.insertBefore(n,at0);}}
// Goes to a room. `replace`: the present address is not kept for the back button. `back`: the browser has already changed the address.
export const visiting=()=>going;
export async function visit(url,{replace=false,back=false}={}){if(going)return;const to=new URL(url,location.href),load=()=>{if(back)location.reload();else if(replace)location.replace(to.href);else location.href=to.href;};
 if(!page||!PAGES.test(to.pathname)||new URL('.',to).href!==new URL('.',location.href).href)return load();
 going=true;let p,start;try{p=await ready(to.href);start=starts.get(p.src.split('?')[0]);}catch{}
 if(old||!start){load();always(()=>setTimeout(()=>{going=false;},4000));return;}
 try{close();if(!back)history[replace?'replaceState':'pushState'](null,'',to.href);furnish(p);begin();going=false;start();if(again){again=false;visit(location.href,{back:true});}}
 // The save was written on leaving: the page can be loaded afresh.
 catch(e){fail(e);going=false;location.reload();}}
if(page){addEventListener('popstate',()=>{if(going)again=true;else visit(location.href,{back:true});});
 addEventListener('click',e=>{const a=e.target?.closest?.('a[href]');if(!a||e.defaultPrevented||e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||a.target&&a.target!=='_self'||a.hasAttribute('download')||a.origin!==location.origin||!PAGES.test(a.pathname))return;e.preventDefault();visit(a.href);});}

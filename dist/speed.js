// The speed of the game, shared by the whole group: pause, ×1, ×2 or ×3. There is one clock per device, kept in the browser: at ×1 it runs like
// the real one, at ×3 three times as fast, and on pause it stands still. The businesses play `rate()` times the elapsed time; the bank, the market,
// the auctions and the personal wealth read `gameNow()` instead of the real time, so that everything speeds up together. It never jumps when the speed changes.
export const RATES=[0,1,2,3];const KEY='marketfront-clock-v1',subs=new Set();
const read=()=>{try{const o=JSON.parse(localStorage.getItem(KEY));if(o&&RATES.includes(o.v)&&Number.isFinite(o.r)&&Number.isFinite(o.g))return o;}catch{}return {v:1,r:0,g:0};};
let C=read();const tell=()=>{for(const f of subs)f(C.v);};
export const rate=()=>C.v;
export const gameNow=(t=Date.now())=>Math.round(C.g+(t-C.r)*C.v);
export function setRate(v,t=Date.now()){if(!RATES.includes(v))return false;C=read();C={v,r:t,g:gameNow(t)};try{localStorage.setItem(KEY,JSON.stringify(C));}catch{}tell();return true;}
export const onRate=f=>{subs.add(f);return ()=>subs.delete(f);};
export const rateName=v=>v?'×'+v:'⏸';
// Another tab changed the speed, or this page comes back from the browser's cache.
if(typeof addEventListener==='function'&&typeof document!=='undefined'){addEventListener('storage',e=>{if(e.key===KEY||e.key===null){C=read();tell();}});addEventListener('pageshow',e=>{if(e.persisted){C=read();tell();}});}
// Plays `dt` real seconds of a business at speed `v`, in steps the engines accept. The state carries the speed (`s.pace`), so that the player walks,
// confirms a purchase and reads the messages at the usual pace (they divide by it), and so that guests of a shared game follow their host.
export function play(s,dt,v,step){s.pace=v;for(let el=dt*v;el>1e-4;){const d=Math.min(.1,el);step(s,d);el-=d;}}

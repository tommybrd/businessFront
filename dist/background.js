import {openElsewhere,settleClosed,setActor,liveState} from './holding.js';
import {rate} from './speed.js';
import {ENGINES,advance,obey} from './engines.js';
import {connect,connected,disconnect,crunch,settled,forget,changesOf} from './crunch.js';
import {beat} from './pace.js';
import {always} from './room.js';
export {ENGINES};
import {kindOf,keyOf,knownIds} from './instances.js';
// Every business keeps running while you are anywhere on the site (at the HQ or in another business): the page you are on plays the others,
// in real time, straight from their saves. Only one page per device does it (a small lock), a business that is open in another tab is left to
// that tab, and incidents and bills wait for you (nothing gets worse while you are away; the robots do keep working, and a technician comes for a broken machine).
const KEYLOCK='flux-bg-lock-v1',ME=Math.random().toString(36).slice(2),MAXCATCH=20;
const away=new Set(); // rounds under way in the separate thread
// One business played in the separate thread. A save that moved meanwhile (the player bought something from the HQ) wins: that round is thrown away and played again.
// The page loads the rules of the trade too: the accounts (what the equipment is worth) and the « Piloter » panel read them.
async function apart(id,K,dt,now){mods[kindOf(id)]??=await ENGINES[kindOf(id)].mod();const raw=read(K);if(!raw)return;const out=await crunch(id,kindOf(id),raw,dt),again=()=>{last[id]=Math.min(last[id],now-dt*1000/(rate()||1));};if(id===current)return forget(id);if(!out)return again();
 if(read(K)!==raw||openElsewhere(id)){forget(id);return again();}
 try{const s=JSON.parse(out),was=JSON.parse(out);settleClosed(id,s);const end=JSON.stringify(s);if(read(K)==null)return;localStorage.setItem(K,end);settled(id,end,changesOf(was,s));}catch{forget(id);}}
const cache={},last={},mods={};let timer=0,current=null,busy=false,dgAt=0;
const read=k=>{try{return localStorage.getItem(k);}catch{return null;}};
const lockOk=now=>{try{const l=JSON.parse(read(KEYLOCK)||'null');if(l&&l.by!==ME&&now-l.at<3000)return false;localStorage.setItem(KEYLOCK,JSON.stringify({by:ME,at:now}));return true;}catch{return false;}};
// One round: plays `sec` seconds (default: the time since the last round, at most MAXCATCH, at the chosen speed) of every other business that exists and is not open elsewhere.
export async function tickBackground(now=Date.now(),sec=null){if(busy)return [];busy=true;const ran=[];
 try{if(!lockOk(now))return ran;
  for(const id of knownIds()){const E=ENGINES[kindOf(id)],K=keyOf(id);if(!E||id===current||openElsewhere(id))continue;if(!read(K))continue;
   const dt=sec??Math.min(MAXCATCH,Math.max(0,(now-(last[id]??now))/1000))*rate();if(connected()&&sec==null){if(!away.has(id)){last[id]=now;if(dt>=.2){ran.push(id);away.add(id);apart(id,K,dt,now).finally(()=>away.delete(id));}}continue;}last[id]=now;if(dt<.2)continue;
   try{const m=mods[kindOf(id)]??=await E.mod(),raw=read(K);if(!raw||id===current||openElsewhere(id))continue;let c=cache[id];if(!c||c.raw!==raw)c=cache[id]={raw,s:E.load(m,raw)};const s=c.s;
    advance(kindOf(id),m,s,dt);settleClosed(id,s);
    const out=JSON.stringify(s);if(read(K)==null){delete cache[id];continue;}localStorage.setItem(K,out);c.raw=out;ran.push(id);}catch{delete cache[id];}}
  // Businesses with a managing director: their pending decisions, by this page only (it holds the lock), and never on pause: nothing would answer what they send.
  if(sec==null&&rate()&&now-dgAt>4000){dgAt=now;(await import('./dg.js')).direct();}}
 catch{}
 finally{busy=false;}return ran;}
// The engine of a kind once loaded (null while it loads), and an order from the « Piloter » panel (pilot.js) played on a state of that kind.
export function engineOf(kind){const m=mods[kind];if(!m&&ENGINES[kind])ENGINES[kind].mod().then(x=>{mods[kind]??=x;},()=>{});return m??null;}
export const actOn=(kind,s,cmd)=>obey(kind,engineOf(kind),s,cmd);
export const playSave=(id,cmd,fund=0)=>raw=>{const k=kindOf(id),m=engineOf(k);if(!m)return null;const s=ENGINES[k].load(m,raw);s.money+=fund;if(s.fin&&typeof s.fin==='object')s.fin.hq=(s.fin.hq??0)+fund;return actOn(k,s,cmd)?JSON.stringify(s):null;};
// Called by each room when it starts: the thread, the timer and the clock of the other businesses go on from one room to the next.
let hooked=false;
export function startBackground(id=null){delete last[current];delete last[id];current=id;setActor((i,s,cmd)=>actOn(kindOf(i),s,cmd),engineOf);if(id)engineOf(kindOf(id));always(()=>{if(!timer)timer=setInterval(()=>{if(!connected())tickBackground();},1000);thread();if(hooked)return;hooked=true;
 addEventListener('pagehide',()=>{clearInterval(timer);try{const l=JSON.parse(read(KEYLOCK)||'null');if(l?.by===ME)localStorage.removeItem(KEYLOCK);}catch{}});});}
// The separate thread, when the browser has one; without it (or if it fails) the page does everything itself, as before. Its beat also
// keeps the business on screen going while the tab is hidden: its incidents and bills then wait, as for the others.
let worker=null;function thread(){if(worker||typeof Worker==='undefined'||typeof document==='undefined')return;try{const v=new URL(import.meta.url).search;worker=new Worker(new URL('./crunch-worker.js'+v,import.meta.url),{type:'module'});
 const get=connect(m=>worker.postMessage(m)),stop=()=>{worker?.terminate();worker=null;disconnect();away.clear();};
 worker.onmessage=e=>{get(e.data);if(!e.data.beat)return;if(document.hidden&&current){const s=liveState(current);if(s)ENGINES[kindOf(current)]?.guard?.(s);}beat();tickBackground();};worker.onerror=stop;addEventListener('pagehide',stop);}catch{worker=null;disconnect();}}

import {openElsewhere,settleClosed,setActor} from './holding.js';
import {rate} from './speed.js';
import {dismiss} from './idle.js';
import {kindOf,keyOf,knownIds} from './instances.js';
// Every business keeps running while you are anywhere on the site (at the HQ or in another business): the page you are on plays the others,
// in real time, straight from their saves. Only one page per device does it (a small lock), a business that is open in another tab is left to
// that tab, and incidents and bills wait for you (nothing gets worse while you are away; the robots do keep working, and a technician comes for a broken machine).
const KEYLOCK='flux-bg-lock-v1',STILL={x:0,z:0},ME=Math.random().toString(36).slice(2),STEP=.1,MAXCATCH=20;
const waitBills=s=>{for(const b of s.bills??[])b.due=Math.max(b.due,s.t+60);};
export const ENGINES={
 arcade:{mod:()=>import('./arcade-engine.js'),load:(m,j)=>m.loadArcade(j),step:(m,s,dt)=>m.stepArcade(s,dt,STILL),guard:s=>{s.away=true;s.eventTimer=Math.max(s.eventTimer??0,60);if(s.event?.kind==='retard')s.event=null;waitBills(s);},act:(m,s,c)=>m.manage(s,...c)},
 camping:{mod:()=>import('./camping-engine.js'),load:(m,j)=>m.loadCamping(j),step:(m,s,dt)=>m.stepCamping(s,dt,STILL),guard:s=>{s.eventTimer=Math.max(s.eventTimer??0,60);waitBills(s);},act:(m,s,c)=>m.manage(s,...c)},
 saas:{mod:()=>import('./saas-engine.js'),load:(m,j)=>m.GAME.load(JSON.parse(j)),step:(m,s,dt)=>m.GAME.step(s,dt,STILL)},
 tube:{mod:()=>import('./tube-engine.js'),load:(m,j)=>m.GAME.load(JSON.parse(j)),step:(m,s,dt)=>m.GAME.step(s,dt,STILL),guard:s=>{if(s.show?.ev)s.show.ev.until=Math.max(s.show.ev.until,s.day+1);}},
 logi:{mod:()=>import('./logi-engine.js'),load:(m,j)=>m.GAME.load(JSON.parse(j)),step:(m,s,dt)=>m.GAME.step(s,dt,STILL)},
 bakery:{mod:()=>import('./bakery-engine.js'),load:(m,j)=>m.GAME.load(JSON.parse(j)),step:(m,s,dt)=>m.GAME.step(s,dt,STILL)},
 hotel:{mod:()=>import('./hotel-engine.js'),load:(m,j)=>m.GAME.load(JSON.parse(j)),step:(m,s,dt)=>m.GAME.step(s,dt,STILL)},
 gym:{mod:()=>import('./gym-engine.js'),load:(m,j)=>m.GAME.load(JSON.parse(j)),step:(m,s,dt)=>m.GAME.step(s,dt,STILL)},
 btp:{mod:()=>import('./btp-engine.js'),load:(m,j)=>m.GAME.load(JSON.parse(j)),step:(m,s,dt)=>m.GAME.step(s,dt,STILL)}};
const cache={},last={},mods={};let timer=0,current=null,busy=false,dgAt=0;
const read=k=>{try{return localStorage.getItem(k);}catch{return null;}};
const lockOk=now=>{try{const l=JSON.parse(read(KEYLOCK)||'null');if(l&&l.by!==ME&&now-l.at<3000)return false;localStorage.setItem(KEYLOCK,JSON.stringify({by:ME,at:now}));return true;}catch{return false;}};
// One round: plays `sec` seconds (default: the time since the last round, at most MAXCATCH, at the chosen speed) of every other business that exists and is not open elsewhere.
export async function tickBackground(now=Date.now(),sec=null){if(busy)return [];busy=true;const ran=[];
 try{if(!lockOk(now))return ran;
  for(const id of knownIds()){const E=ENGINES[kindOf(id)],K=keyOf(id);if(!E||id===current||openElsewhere(id))continue;if(!read(K))continue;
   const dt=sec??Math.min(MAXCATCH,Math.max(0,(now-(last[id]??now))/1000))*rate();last[id]=now;if(dt<.2)continue;
   try{const m=mods[kindOf(id)]??=await E.mod(),raw=read(K);if(!raw||openElsewhere(id))continue;let c=cache[id];if(!c||c.raw!==raw)c=cache[id]={raw,s:E.load(m,raw)};const s=c.s;
    E.guard?.(s);for(let t=0,i=0;t<dt;t+=STEP,i++){E.step(m,s,Math.min(STEP,dt-t));if(i%10===9)E.guard?.(s);}E.guard?.(s);settleClosed(id,s);
    const out=JSON.stringify(s);if(read(K)==null){delete cache[id];continue;}localStorage.setItem(K,out);c.raw=out;ran.push(id);}catch{delete cache[id];}}
  // Businesses with a managing director: their pending decisions, by this page only (it holds the lock).
  if(sec==null&&now-dgAt>4000){dgAt=now;(await import('./dg.js')).direct();}}
 catch{}
 finally{busy=false;}return ran;}
// The engine of a kind once loaded (null while it loads), and an order from the « Piloter » panel (pilot.js) played on a state of that kind.
export function engineOf(kind){const m=mods[kind];if(!m&&ENGINES[kind])ENGINES[kind].mod().then(x=>{mods[kind]??=x;},()=>{});return m??null;}
export const actOn=(kind,s,cmd)=>{const m=engineOf(kind),E=ENGINES[kind];if(!m)return false;if(cmd[0]==='idle')return dismiss(s,id=>(m.GAME??m).manage(s,'fire',kind==='camping'?'worker':'helper',id))>0;if(m.GAME&&cmd[0]==='buy')return !!m.GAME.buy(s,cmd[1]);if(m.GAME&&cmd[0]==='upgrade')return !!m.GAME.manage(s,...cmd);return !!(E.act?E.act(m,s,cmd):m.GAME?.act?.(s,cmd[0]));};
export const playSave=(id,cmd,fund=0)=>raw=>{const k=kindOf(id),m=engineOf(k);if(!m)return null;const s=ENGINES[k].load(m,raw);s.money+=fund;if(s.fin&&typeof s.fin==='object')s.fin.hq=(s.fin.hq??0)+fund;return actOn(k,s,cmd)?JSON.stringify(s):null;};
export function startBackground(id=null){current=id;setActor((i,s,cmd)=>actOn(kindOf(i),s,cmd),engineOf);if(id)engineOf(kindOf(id));for(const k of Object.keys(last))delete last[k];clearInterval(timer);timer=setInterval(()=>tickBackground(),1000);
 addEventListener('pagehide',()=>{clearInterval(timer);try{const l=JSON.parse(read(KEYLOCK)||'null');if(l?.by===ME)localStorage.removeItem(KEYLOCK);}catch{}});}

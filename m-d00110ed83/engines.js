import {dismiss} from './idle.js';
// The engine of each kind of business, and how to play one that nobody is looking at: no player, incidents and bills wait. Nothing here
// touches the page or the saves, so it runs as well in the page as in the separate thread (crunch-worker.js).
const STILL={x:0,z:0};export const STEP=.1;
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
// Plays `dt` seconds of a state nobody is looking at.
export function advance(kind,m,s,dt){const E=ENGINES[kind];E.guard?.(s);for(let t=0,i=0;t<dt;t+=STEP,i++){E.step(m,s,Math.min(STEP,dt-t));if(i%10===9)E.guard?.(s);}E.guard?.(s);}
// An order from the « Piloter » panel (pilot.js) played on a state of that kind.
export const obey=(kind,m,s,cmd)=>{const E=ENGINES[kind];if(!m)return false;if(cmd[0]==='idle')return dismiss(s,id=>(m.GAME??m).manage(s,'fire',kind==='camping'?'worker':'helper',id))>0;if(m.GAME&&cmd[0]==='buy')return !!m.GAME.buy(s,cmd[1]);if(m.GAME&&cmd[0]==='upgrade')return !!m.GAME.manage(s,...cmd);return !!(E.act?E.act(m,s,cmd):m.GAME?.act?.(s,cmd[0]));};

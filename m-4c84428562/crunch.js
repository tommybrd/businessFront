// The businesses nobody is looking at are played in a separate thread, so that no calculation ever holds the picture back. The thread keeps
// each business alive between two rounds (reading it again from its save every second would forget what its robots were doing, and change
// what it earns). The page stays the only one to write saves: it checks that nothing moved meanwhile, adds what the group decided, saves, and tells
// the thread what it changed.
//   page → thread   {n,id,kind,raw,dt}         play this business; `raw` is its save, only read when the thread does not have it already
//   thread → page   {n,id,out}                 the business after `dt` seconds (null: failed)
//   page → thread   {id,raw,set,del}           what was saved in the end, and the fields the group changed
//   thread → page   {beat:true}                once a second, even when the tab is hidden (the timers of a hidden page are slowed down)
import {ENGINES,advance} from './engines.js';
// ---- In the thread ----
export function serve(post){const live={},mods={};return async m=>{
  if(m.set){const c=live[m.id];if(c){for(const k of m.del)delete c.s[k];Object.assign(c.s,m.set);c.raw=m.raw;}return;}
  if(m.drop){delete live[m.id];return;}
  try{const E=ENGINES[m.kind],M=mods[m.kind]??=await E.mod();let c=live[m.id];if(!c||c.raw!==m.raw)c=live[m.id]={s:E.load(M,m.raw)};advance(m.kind,M,c.s,m.dt);const out=JSON.stringify(c.s);c.raw=out;post({n:m.n,id:m.id,out});}
  catch{delete live[m.id];post({n:m.n,id:m.id,out:null});}};}
// ---- In the page ----
// What `after` changed since `before`, field by field.
export function changesOf(before,after){const set={},del=[];for(const k in after){if(after[k]===undefined)continue;const a=JSON.stringify(after[k]);if(a!==JSON.stringify(before[k]))set[k]=JSON.parse(a);}for(const k in before)if(after[k]===undefined)del.push(k);return {set,del};}
let link=null,n=0;const wait=new Map();
export function connect(send){link=send;return m=>{if(m.beat)return;const w=wait.get(m.n);if(w){wait.delete(m.n);w(m.out);}};}
export const connected=()=>!!link;
export const crunch=(id,kind,raw,dt)=>new Promise(r=>{const k=++n;wait.set(k,r);link({n:k,id,kind,raw,dt});});
export const settled=(id,raw,c)=>link?.({id,raw,...c});
export const forget=id=>link?.({id,drop:true});
export function disconnect(){link=null;for(const w of wait.values())w(null);wait.clear();}

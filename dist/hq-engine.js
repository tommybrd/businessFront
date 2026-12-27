// The MarketFront HQ: the place the player goes back to. Its rooms are the businesses of the group (walk to a door to go in, come back
// with the QG button of any business); empty plots wait for the next ones. This module holds the rules only (no DOM, no Three.js):
// the plan of the building, walking, founding a business, the control room's levels and the figures read from the businesses' saves.
import {COMPANIES} from './companies.js';
import {kindOf,keyOf,validId,idOf,labelOf} from './instances.js';
export const KEY='marketfront-hq-v1',SCHEMA=1;
// ---- Plan of the building (x to the right, z towards the viewer) ----
// The lobby is a wide hall; four rooms open onto it along the back wall. Each room has a door pad on its threshold.
export const LOBBY={x0:-14,x1:14,z0:-7,z1:9};
// The building grows to the right: `slots` offices (4 at the start), then a building site where one more can be built (no limit).
export const SLOTS=4,ROOM_X=[-10.5,-3.5,3.5,10.5],ROOM_W=6.6,BACK=-15,WALL=-7;
export const roomX=i=>-10.5+7*i,slotsOf=s=>Math.max(SLOTS,s?.slots|0);
export const lobbyOf=s=>({x0:LOBBY.x0,z0:LOBBY.z0,z1:LOBBY.z1,x1:Math.max(LOBBY.x1,roomX(slotsOf(s))+3.5)});
export const doorOf=i=>({x:roomX(i),z:WALL-1.6});
export const CONSOLE={x:0,z:2.6},BANK={x:-9.2,z:3.4},BUY={x:9.2,z:3.4},MA={x:0,z:7.4};
// The storages of the group, right of the purchasing counter: a cold room and a warehouse (solid), and the pad in front of them.
export const COLD={x:14.5,z:1.6,w:3.5,d:2.6},DEPOT={x:18.7,z:1.6,w:3.8,d:2.4},STORE={x:16.6,z:4.6};
// The table of the committee, in front of the plants (solid), and the pad beside it that opens « 👔 Direction ».
export const TABLE={x:11,z:7.1,w:7.2,d:3},BOARD={x:11.8,z:4.7};
const solid=(x,z)=>[COLD,DEPOT,TABLE].some(b=>Math.abs(x-b.x)<b.w/2+.3&&Math.abs(z-b.z)<b.d/2+.3);
// The director's own estate, left of the hall: a drive one can walk along (through a gap in the hall's side wall) and the spot of the panel « Mon patrimoine ».
export const ESTATE={x0:-36,x1:-14,z0:-5.4,z1:-.8},OWN={x:-25,z:-3.1};
const onDrive=(x,z)=>x>=ESTATE.x0&&x<=ESTATE.x1+.7&&z>=ESTATE.z0+(x>-15.2?.9:0)&&z<=ESTATE.z1-(x>-15.2?.9:0);
// Inside a room: the offices and the building site after them.
const inRoom=(x,z,n)=>{if(z>WALL||z<BACK+.4)return false;const i=Math.round((x+10.5)/7);return i>=0&&i<=n&&Math.abs(x-roomX(i))<=ROOM_W/2-.35;};
export const walkable=(x,z,s)=>{const L=lobbyOf(s);return x>=L.x0+.6&&x<=L.x1-.6&&z>=L.z0-.001&&z<=L.z1-.6&&!solid(x,z)||onDrive(x,z)||inRoom(x,z,slotsOf(s));};
// Building one more office: its price grows with each one.
export const expandCost=s=>Math.round(1500*1.7**(slotsOf(s)-SLOTS)/10)*10;
export function expandHq(s,spend){if(!spend(expandCost(s)))return false;s.slots=slotsOf(s)+1;s.rooms.push(null);return true;}
// ---- Control room: what the console of the lobby shows, level by level (the player buys them with the group account) ----
export const CONTROL=[
 {name:'Écran d’historique',desc:'La courbe de la valorisation du groupe, jour après jour.'},
 {name:'Alertes',desc:'Factures en retard, entreprises à l’arrêt, avis qui chutent : tout ce qui demande votre visite.'},
 {name:'Prévisions',desc:'Recettes du groupe par jour et temps pour atteindre le prochain palier.'},
 {name:'Détails par entreprise',desc:'Réputation, factures en attente et clients perdus de chaque entreprise.'}];
export const CONTROL_BASE=300,CONTROL_GROWTH=2.3;
export const controlCost=n=>Math.round(CONTROL_BASE*CONTROL_GROWTH**n/10)*10;
// Next milestones of the group's wealth, for the forecast.
export const MILESTONES=[1000,5000,20000,100000,500000,2000000];
// ---- State ----
// `rooms[i]` is the business in office i (null: a free office, where the player chooses which business to open).
export function createHq(){const s={schema:SCHEMA,founded:{},names:{},slots:SLOTS,rooms:Array(SLOTS).fill(null),control:0,at:null,x:0,z:6,face:0,visits:0};for(const c of COMPANIES)if(!c.cost)s.founded[c.id]=0;fixRooms(s);return s;}
// Every business of the group has exactly one office; old records (one fixed office per business) keep their layout.
export function fixRooms(s){s.names??={};for(const id of Object.keys(s.founded))if(!validId(id))delete s.founded[id];
 if(!Array.isArray(s.rooms))s.rooms=COMPANIES.slice(0,SLOTS).map(c=>c.id in s.founded?c.id:null);
 const need=Object.keys(s.founded).length;s.slots=Math.max(slotsOf(s),need);
 s.rooms=Array.from({length:s.slots},(_,i)=>s.rooms[i]??null);const seen=new Set();
 s.rooms=s.rooms.map(id=>id&&id in s.founded&&!seen.has(id)&&seen.add(id)?id:null);
 for(const id of Object.keys(s.founded))if(!seen.has(id)){const i=s.rooms.indexOf(null);if(i>=0){s.rooms[i]=id;seen.add(id);}}return s;}
// `has(key)` tells whether a save of that business exists on this device: whoever already plays a business owns its room.
export function loadHq(raw,has=()=>false){let s;try{s=JSON.parse(raw);}catch{s=null;}
 if(!s||typeof s!=='object'||s.schema!==SCHEMA||typeof s.founded!=='object')s=createHq();
 s.founded??={};s.control=Math.max(0,Math.min(CONTROL.length,s.control|0));s.visits|=0;
 if(!Number.isFinite(s.x)||!Number.isFinite(s.z)||!walkable(s.x,s.z,s)){s.x=0;s.z=6;}
 for(const c of COMPANIES){if(has(c.key))s.founded[c.id]??=Date.now();}
 return fixRooms(s);}
export const isFounded=(s,id)=>id in s.founded;
// The rooms in the order of the plan: each business of the catalogue, then the empty plots.
export function roomsOf(s){return Array.from({length:slotsOf(s)},(_,i)=>{const id=s.rooms?.[i]??null,c=id&&COMPANIES.find(c=>c.id===kindOf(id));
 return c?{slot:i,id,kind:c.id,company:c,name:labelOf(id,s.names),state:'open',cost:c.cost,...doorOf(i)}:{slot:i,id:null,company:null,state:'plot',cost:null,...doorOf(i)};});}
// Opening a business in a free office: any kind of the catalogue, as many times as wanted. The first of a kind costs its founding price,
// each next one more. `nextId` is the instance it will be (the first free number).
export const countOf=(s,kind)=>Object.keys(s.founded).filter(id=>kindOf(id)===kind).length;
export function nextId(s,kind){for(let n=1;;n++){const id=idOf(kind,n);if(!isFounded(s,id))return id;}}
export function foundCost(s,kind){const c=COMPANIES.find(c=>c.id===kind),n=countOf(s,kind);if(!c)return null;return n?Math.round(Math.max(c.cost,400)*1.6**n/10)*10:c.cost;}
export const choices=s=>COMPANIES.map(c=>({...c,price:foundCost(s,c.id),next:nextId(s,c.id),count:countOf(s,c.id)}));
export const freeSlot=s=>(s.rooms??[]).indexOf(null);
export const roomKey=s=>slotsOf(s)+'|'+roomsOf(s).map(r=>r.id+':'+r.state+':'+(r.name??'')).join();
// ---- Walking ----
export const SPEED=6.2;
export function moveHq(s,dt,inp){const L=Math.hypot(inp.x,inp.z);if(!L)return false;const k=Math.min(1,L),vx=inp.x/L*k*SPEED*dt,vz=inp.z/L*k*SPEED*dt;
 if(walkable(s.x+vx,s.z+vz,s)){s.x+=vx;s.z+=vz;}else if(walkable(s.x+vx,s.z,s))s.x+=vx;else if(walkable(s.x,s.z+vz,s))s.z+=vz;s.face=Math.atan2(vx,vz);return true;}
// Which door (slot), the console or the bank the player stands on, if any.
export function spotAt(s){const R=1.25,n=slotsOf(s);for(let i=0;i<=n;i++){const d=doorOf(i);if(Math.hypot(s.x-d.x,s.z-d.z)<R)return i===n?{kind:'expand',slot:i}:{kind:'door',slot:i};}
 if(Math.hypot(s.x-CONSOLE.x,s.z-CONSOLE.z)<1.9)return {kind:'console'};if(Math.hypot(s.x-MA.x,s.z-MA.z)<1.5)return {kind:'ma'};if(Math.hypot(s.x-BANK.x,s.z-BANK.z)<1.7)return {kind:'bank'};if(Math.hypot(s.x-BUY.x,s.z-BUY.z)<1.7)return {kind:'buy'};if(Math.hypot(s.x-STORE.x,s.z-STORE.z)<1.5)return {kind:'store'};if(Math.hypot(s.x-BOARD.x,s.z-BOARD.z)<1.4)return {kind:'board'};if(Math.hypot(s.x-OWN.x,s.z-OWN.z)<1.6)return {kind:'own'};return null;}
// Coming back from a business: the player stands in front of its door.
export function arriveFrom(s,id){const r=roomsOf(s).find(r=>r.id===id);if(!r)return false;s.x=r.x;s.z=WALL+1.4;s.face=Math.PI;s.at=id;return true;}
// ---- Money: the HQ pays through a callback (the shared account), never touches a business ----
// Opens business `id` in office `slot` (the first free office when omitted). `spend` pays the founding price; an acquisition passes a free one.
// `kind` is a kind of the catalogue; returns the id of the new business (false when it could not be opened). `name` names it (a competitor bought).
export function foundCompany(s,kind,spend,slot=freeSlot(s),name){const c=COMPANIES.find(c=>c.id===kind);if(!c||!(slot>=0&&slot<slotsOf(s))||s.rooms[slot])return false;const id=nextId(s,kind),cost=foundCost(s,kind);
 if(cost>0&&!spend(cost))return false;s.founded[id]=Date.now();s.rooms[slot]=id;if(name)s.names[id]=name;return id;}
// A business sold: its office becomes free again.
export function closeCompany(s,id){if(!isFounded(s,id))return false;delete s.founded[id];delete s.names?.[id];s.rooms=s.rooms.map(x=>x===id?null:x);return true;}
export function buyControl(s,spend){if(s.control>=CONTROL.length)return false;if(!spend(controlCost(s.control)))return false;s.control++;return true;}
// ---- Figures read from the saves (never written) ----
export function companyRows(s,peek){const out=[];for(const r of roomsOf(s)){if(r.state!=='open')continue;const c=r.company,o=peek(keyOf(r.id));
 out.push({id:r.id,kind:c.id,name:r.name,icon:c.icon,started:!!o,day:o?.day??null,dayLabel:c.day??'Jour',stars:o?.stars??null,rep:o?.rep??null,revenue:o?.lastDay?.revenue??null,
  money:Number.isFinite(o?.money)?o.money:null,workers:Array.isArray(o?.helpers)?o.helpers.length:0,down:!!o?.down,bills:Array.isArray(o?.bills)?o.bills.length:0,late:Array.isArray(o?.bills)&&o.bills.some(b=>b.late),lost:o?.lastDay?.lost??null});}
 return out;}
// Things that need a visit. Level 2 of the control room.
export function alerts(rows){const out=[];for(const r of rows){if(!r.started)out.push({id:r.id,t:`${r.icon} ${r.name} n’a pas encore ouvert : entrez pour démarrer.`});
 else{if(r.late)out.push({id:r.id,t:`🧾 ${r.name} a des factures en retard.`});if(r.lost>0&&r.revenue!=null&&r.lost>=Math.max(3,r.revenue/8))out.push({id:r.id,t:`😠 ${r.name} a perdu beaucoup de clients hier (${r.lost}).`});if(r.rep!=null&&r.rep<2.5)out.push({id:r.id,t:`⭐ La réputation de ${r.name} baisse (${(+r.rep).toFixed(1)}).`});}}
 return out;}
// Forecast. Level 3: daily takings of the group and the days left to the next milestone.
export function forecast(rows,worth){const perDay=rows.reduce((a,r)=>a+(r.revenue>0?r.revenue:0),0),next=MILESTONES.find(m=>m>worth)??null;
 return {perDay:Math.round(perDay),next,days:next&&perDay>0?Math.ceil((next-worth)/perDay):null};}

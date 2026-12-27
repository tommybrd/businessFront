// The managing directors: in a business that has one, the decisions of « 🎯 Piloter » are settled within its mandate (board.js), its members'
// yearly advice is followed, and part of the till is invested. Called every few seconds by the page that plays the closed businesses
// (background.js). It only does what the player could do from the panels, with the same prices, and writes down what it decided.
import * as HO from './holding.js';
import * as BD from './board.js';
import {decisions,decide,usd} from './pilot.js';
import {engineOf,actOn,playSave} from './background.js';
import {kindOf,keyOf} from './instances.js';
const peek=id=>{try{return JSON.parse(localStorage.getItem(keyOf(id)));}catch{return null;}};
const order=(id,cmd)=>HO.command(id,cmd,{fund:0,onLive:(s,c)=>actOn(kindOf(id),s,c),onSave:raw=>playSave(id,cmd,0)(raw)});
// Late bills and unpaid charges: every mandate. Buying a competitor: the ambitious one only. The rest: all but the careful one.
const allowed=(d,mand)=>d.id.startsWith('bill:')||(d.id.startsWith('cash:')&&d.t==='Charges impayées')||(mand!=='pr'&&(!d.id.startsWith('weak:')||mand==='am'));
export function settle(){let done=0;const V=HO.pilotView();for(const d of decisions(V)){if(!d.pick?.length||d.late)continue;const id=(d.who??[d.b]).find(x=>V.rows[x]?.dg&&allowed(d,V.rows[x].dg));if(!id)continue;const v=HO.dgView(id);if(!v)continue;
  const due=d.id.startsWith('bill:')||d.t==='Charges impayées',p=d.pick.find(([j,c])=>!d.o[j]?.off&&(!(c>0)||due||c<=v.hqLeft));if(!p)continue;const r=decide(d,p[0]);if(r){HO.dgDone(id,r,due?0:p[1],'hq');done++;}}
 return done;}
// What the till could buy: the levels of the business, and faster robots when the team is what holds it back. Contracts with a fee, partners and
// a further site stay the player's choice.
export function wishes(kind,m,s,c){const out=[],slow=(c.need?.ops?.[0]??0)>=.7,fast=price=>{if(slow)for(const h of s.helpers??[]){const p=price(h.id);if(p>0)out.push({p,cmd:['upgrade','vit',h.id],t:`⚡ ${h.name??'Robot'} plus rapide`});}};
 if(m.GAME){const w=m.GAME.wish?.(s);out.push(...w?.more??[]);for(const u of m.GAME.upgrades?.(s)??[])if(u.price>0&&!w?.hold?.includes(u.id)&&!u.cancel&&!u.why&&!/^(par|stop):|^(net|plan)$/.test(u.id)&&!/par jour$/.test(u.desc??''))out.push({p:u.price,cmd:['buy',u.id],t:`${u.icon} ${u.name}`});fast(i=>(m.GAME.crew?.upgradePrice??m.upgradePrice)?.(s,'vit',i));}
 else if(kind==='arcade'){for(const k of m.BELT_LEGS)if(m.beltAvailable(s,k))out.push({p:m.beltPrice(s,k),cmd:['belt',k],t:'🏭 Convoyeur amélioré'});for(const k of Object.keys(m.UNIT_BASE??{}))if(m.unitAvailable(s,k)&&(s.stations[k]?.busy??0)>.85)out.push({p:m.unitPrice(s,k),cmd:['unit',k],t:`🏭 ${m.STATIONS[k].name} : une machine de plus`});fast(i=>m.upgradePrice(s,'vit',i));}
 else if(kind==='camping'){for(const k of Object.keys(m.EQUIP))if(m.equipAvailable(s,k))out.push({p:m.equipPrice(s,k),cmd:['equip',k],t:`${m.EQUIP[k].icon} ${m.EQUIP[k].name}`});fast(i=>m.upgradePrice(s,'vit',i));}
 return out.sort((a,b)=>a.p-b.p);}
export function invest(){let done=0;const V=HO.pilotView();for(const [id,r] of Object.entries(V.rows)){if(!r.dg||r.dg==='pr'||!r.o||r.o.fin?.owed>=1)continue;const v=HO.dgView(id);if(!v)continue;
  const k=BD.KEYS.find(k=>v.c.comex[k]&&!BD.tipOn(v.c,k));if(k&&v.tip<=v.hqLeft&&HO.boardDo(id,'tip',k)){HO.dgDone(id,`💡 ${BD.TIPS[kindOf(id)][k]}`,v.tip,'hq');done++;}
  const kind=kindOf(id),m=engineOf(kind),s=HO.liveState(id)??peek(id);if(!m||!s||!(v.left>0))continue;const w=wishes(kind,m,s,v.c)[0];if(!w||w.p>v.left||w.p>v.money)continue;
  if(order(id,w.cmd)){HO.dgDone(id,`${w.t} · ${usd(w.p)}`,w.p);done++;}}
 return done;}
export function direct(){return settle()+invest();}

// The market of raw materials (pure rules on a record `m`, no DOM, no storage): what each trade buys, shortages and rises announced in
// advance, promotions, reserves kept at the HQ (cold room, warehouse), blocked prices. holding.js keeps the record and moves the money.
// The clock is a day of the HQ (DAY seconds, like a night at the bank): it only runs while a page of the group is open.
// Quantities are counted in dollars at the usual price: 100 of meat is what 100 $ buys on an ordinary day.
import {gameNow} from './speed.js';
export const DAY=300,NOTICE=2,LOCK_DAYS=10,LOCK=1.08,KEEP=12;
// st: where it is kept (fresh: cold room, dry: warehouse, none: cannot be stored).
export const GOODS={viande:{n:'Viande',i:'🥩',st:'fresh'},carbu:{n:'Carburant',i:'⛽'},bois:{n:'Bois et tuiles',i:'🪵',st:'dry'},acier:{n:'Acier',i:'🔩',st:'dry'},elec:{n:'Électricité',i:'⚡'},emb:{n:'Emballages',i:'🥤',st:'dry'},
 lait:{n:'Lait et beurre',i:'🥛',st:'fresh'},poulet:{n:'Poulet',i:'🍗',st:'fresh'},farine:{n:'Farine',i:'🌾',st:'dry'},grain:{n:'Café en grains',i:'☕',st:'dry'}};
// The two storages of the HQ: levels without limit, each gives days of reserve for every product it takes.
export const STORES={fresh:{n:'Chambre froide',i:'❄️',w:'frais',cap:l=>3+l,base:1200,growth:1.6},dry:{n:'Entrepôt automatique',i:'📦',w:'secs',cap:l=>5+2*l,base:900,growth:1.6}};
export const storeCost=(m,t)=>Math.round(STORES[t].base*STORES[t].growth**m.lv[t]/10)*10;
export const capDays=(m,k)=>GOODS[k].st?STORES[GOODS[k].st].cap(m.lv[GOODS[k].st]):0;
// Share of its turnover each trade spends on each material (part of the purchases counted by finance.js, not on top of them).
export const MIX={arcade:{viande:.11,lait:.026,poulet:.032,emb:.045,grain:.019,elec:.016},camping:{elec:.05,viande:.02,emb:.012,lait:.01},saas:{elec:.045},tube:{carbu:.02,elec:.015},logi:{carbu:.18,emb:.05},
 bakery:{farine:.105,lait:.055,grain:.05,emb:.028,elec:.027},hotel:{elec:.058,lait:.012,grain:.012},gym:{elec:.07},btp:{acier:.125,bois:.105,carbu:.029,elec:.005}};
// Seconds of a day of play of each trade (its books are closed once a day).
export const DAYLEN={arcade:300,camping:150},lenOf=kind=>DAYLEN[kind]??90;
const NEEDS={arcade:{lait:'dessert',poulet:'nuggets',grain:'coffee',emb:'soda'}};
// Meat from the player's own cows is not bought: the part of the meat they give (a cow every COW seconds, once the farm is open, against the
// deliveries, twice as frequent with the second supplier).
const COW=14;
export const ownMeat=s=>{const c=s?.unlocked?.farm?(2+(s.levels?.cows|0))/COW:0;return c/(c+(s?.unlocked?.meat2?.91:.45));};
export function mixOf(kind,s){const o={};for(const [k,v] of Object.entries(MIX[kind]??{})){const need=NEEDS[kind]?.[k];if(need&&!s?.unlocked?.[need])continue;o[k]=k==='viande'&&kind==='arcade'?v*(1-ownMeat(s)):v;}return o;}
// What can happen. short: deliveries are also twice as slow. A mult under 1 is a promotion: never announced, only for what can be stored.
export const EVENTS=[{k:'viande',m:1.6,days:4,short:1,why:'Un gros éleveur arrête ses livraisons.'},{k:'viande',m:.75,days:3,why:'Un abattoir vide ses frigos.'},
 {k:'carbu',m:1.3,days:5,why:'Raffinerie à l’arrêt.'},{k:'carbu',m:1.22,days:4,why:'Nouvelle taxe à la pompe, le temps d’un vote.'},{k:'elec',m:1.3,days:4,why:'Vague de froid : tout le pays se chauffe.'},
 {k:'bois',m:.75,days:3,why:'Un grossiste vide son dépôt.'},{k:'bois',m:1.4,days:4,why:'Tempête sur les forêts.'},{k:'acier',m:1.5,days:4,short:1,why:'Un haut-fourneau s’arrête.'},{k:'acier',m:.8,days:3,why:'Un chantier naval a trop commandé.'},
 {k:'emb',m:1.35,days:4,why:'Le carton manque partout.'},{k:'emb',m:.78,days:3,why:'Un fabricant change de logo et solde l’ancien.'},{k:'lait',m:1.4,days:4,short:1,why:'Canicule : les vaches donnent moins.'},{k:'lait',m:.8,days:2,why:'Trop de lait cette semaine.'},
 {k:'poulet',m:1.5,days:4,short:1,why:'Grippe aviaire dans la région.'},{k:'farine',m:1.45,days:4,why:'Mauvaise récolte de blé.'},{k:'farine',m:.78,days:3,why:'Moisson record.'},{k:'grain',m:1.4,days:4,why:'Gel au Brésil.'},{k:'grain',m:.8,days:3,why:'Un torréfacteur ferme et solde ses sacs.'}];
const pos=v=>Number.isFinite(v)&&v>0?v:0,obj=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{};
export const newMkt=(now=gameNow())=>({t:0,at:now,next:NOTICE+.15,nid:1,ev:[],res:{},lock:{},lv:{fresh:1,dry:1},follow:{},ans:{},seen:{},done:[],no:[],saved:0});
export function fixMkt(m,now=gameNow()){if(!m||typeof m!=='object')return newMkt(now);const d=newMkt(now);m.t=pos(m.t);m.at=Number.isFinite(m.at)?m.at:now;m.next=Number.isFinite(m.next)?m.next:m.t+NOTICE;m.nid=Math.max(1,m.nid|0);m.saved=+m.saved||0;
 m.ev=(Array.isArray(m.ev)?m.ev:[]).filter(e=>e&&GOODS[e.k]&&Number.isFinite(e.from)&&Number.isFinite(e.to)&&e.m>0);for(const k of ['res','lock','follow','ans','seen'])m[k]=obj(m[k]);
 for(const [k,r] of Object.entries(m.res))if(!GOODS[k]?.st||!(r?.q>0)||!(r.pay>0))delete m.res[k];for(const [k,l] of Object.entries(m.lock))if(!GOODS[k]||!(l?.to>m.t))delete m.lock[k];
 m.lv={fresh:Math.max(1,m.lv?.fresh|0),dry:Math.max(1,m.lv?.dry|0)};m.done=Array.isArray(m.done)?m.done.slice(0,5):[];m.no=Array.isArray(m.no)?m.no.slice(-40):[];return {...d,...m};}
// ---- Prices. An ordinary day moves by 3 % around the usual price; only events change what the businesses pay.
export const eventOn=(m,k,t=m.t)=>m.ev.find(e=>e.k===k&&t>=e.from&&t<e.to)??null;
export const eventNext=(m,k)=>m.ev.find(e=>e.k===k&&m.t<e.from&&m.t>=e.from-NOTICE)??null;
export const price=(m,k,t=m.t)=>eventOn(m,k,t)?.m??1+.03*Math.sin(Math.floor(t)*1.7+k.length*2.3+k.charCodeAt(0));
const lockedAt=(m,k,t)=>{const l=m.lock[k];return !!l&&t>=l.from&&t<l.to;};
export const locked=(m,k)=>lockedAt(m,k,m.t);
// What a business pays, as a multiple of the usual price, reserve left aside.
export const costAt=(m,k,t=m.t)=>lockedAt(m,k,t)?LOCK:eventOn(m,k,t)?.m??1;
export function avgCost(m,k,t0,t1){if(!(t1-t0>1e-6))return costAt(m,k,t1);let a=0;const N=16;for(let i=0;i<N;i++)a+=costAt(m,k,t0+(t1-t0)*(i+.5)/N);return a/N;}
// The reserve is taken as soon as the price of the day is above the one it was paid.
const worthIt=(r,c)=>!!r&&r.q>0&&c>r.pay+.05;
export const inUse=(m,k)=>worthIt(m.res[k],costAt(m,k));
export const costNow=(m,k)=>inUse(m,k)?m.res[k].pay:costAt(m,k);
// ---- Time ----
// uses: what the group buys of each material in a day of the HQ. Events only touch what the group really buys.
export function tick(m,now,uses={},rnd=Math.random){const dt=Math.min(20,Math.max(0,(now-m.at)/1000));m.at=now;m.t+=dt/DAY;advance(m,uses,rnd);return m;}
export function advance(m,uses={},rnd=Math.random){
 while(m.t>=m.next-NOTICE){const total=Object.values(uses).reduce((a,b)=>a+pos(b),0);
  const list=EVENTS.filter(e=>uses[e.k]>0&&uses[e.k]>=total*.02&&!m.ev.some(x=>x.k===e.k&&x.to>m.t-3));
  if(!list.length||!(total>0)){m.next=Math.max(m.next,m.t+NOTICE)+.5;break;}
  // The first event is a rise on what costs the most; then promotions come about one time in three.
  const first=m.nid===1,up=list.filter(e=>e.m>1),down=list.filter(e=>e.m<1),pool=first&&up.length?up.filter(e=>uses[e.k]===Math.max(...up.map(x=>uses[x.k]))):down.length&&(!up.length||rnd()<.34)?down:up,w=pool.map(e=>Math.sqrt(uses[e.k]));
  let x=rnd()*w.reduce((a,b)=>a+b,0),i=0;while(i<pool.length-1&&(x-=w[i])>0)i++;const e=pool[i],promo=e.m<1,from=promo?m.t:Math.max(m.next,m.t+NOTICE-.02),mult=promo||first?e.m:Math.round((1+(e.m-1)*(.85+.3*rnd()))*20)/20;
  m.ev.push({id:m.nid++,k:e.k,m:mult,from,to:from+e.days,short:e.short?1:0,why:e.why});m.next=Math.max(m.next,m.t+NOTICE)+2+2*rnd();}
 if(m.ev.some(e=>e.to<m.t-KEEP))m.ev=m.ev.filter(e=>e.to>=m.t-KEEP);for(const k of Object.keys(m.lock))if(!(m.lock[k].to>m.t))delete m.lock[k];
 for(const k of ['follow','ans'])for(const id of Object.keys(m[k]))if(!m.ev.some(e=>e.id===+id))delete m[k][id];}
// ---- What the player does. `spend(n)` takes the money from the HQ treasury (false when it cannot).
export const daysOf=(m,k,use)=>{const q=m.res[k]?.q??0;return use>0?q/use:q>0?Infinity:0;};
export const room=(m,k,use)=>Math.max(0,capDays(m,k)-daysOf(m,k,use));
export const reserveCost=(m,k,days,use)=>Math.round(days*use*price(m,k));
export function reserve(m,k,days,use,spend){days=Math.min(days,room(m,k,use));if(!GOODS[k]?.st||!(use>0)||!(days>=.25)||!spend(reserveCost(m,k,days,use)))return 0;
 const r=m.res[k]??{q:0,pay:0},q=days*use,p=price(m,k);m.res[k]={q:r.q+q,pay:(r.q*r.pay+q*p)/(r.q+q)};for(const e of m.ev)if(e.k===k&&m.t<e.to)m.ans[e.id]=1;return days;}
export function lock(m,k){const e=eventOn(m,k);if(!GOODS[k]||locked(m,k)||(e&&e.m>1))return false;m.lock[k]={from:m.t,to:m.t+LOCK_DAYS};for(const x of m.ev)if(x.k===k&&m.t<x.to)m.ans[x.id]=1;return true;}
export function upStore(m,t,spend){if(!STORES[t]||!spend(storeCost(m,t)))return false;m.lv[t]++;return true;}
// ---- Closing a day of a business: `rev` its turnover of the day, `mult` the discount of the group's purchasing (finance.js).
// Returns what its materials cost above (or under) the usual price, and what it owes the HQ for the reserve it took, at the price the HQ paid.
export function settleDay(m,{id,kind,s,rev,mult=1}){const t1=m.t,t0=Math.max(m.seen[id]??t1,t1-1.5*lenOf(kind)/DAY),out={extra:0,refund:0,took:{}};m.seen[id]=t1;
 for(const [k,share] of Object.entries(mixOf(kind,s))){const need=share*pos(rev)*mult;if(!(need>0))continue;const c=avgCost(m,k,t0,t1),r=m.res[k];let rest=need;
  if(worthIt(r,c)){const take=Math.min(need,r.q);r.q-=take;rest-=take;out.refund+=take*r.pay;out.extra+=take*(r.pay-1);out.took[k]=take;m.saved+=take*(c-r.pay);if(r.q<need*.01)delete m.res[k];}
  out.extra+=rest*(c-1);}
 return out;}
// ---- What a game needs to know (written in its state as `s.mkt`): the price it pays for each material, slow deliveries, how much its
// competitors ask, the prices to follow, and the news of each material. Rounded, so that it only changes when something does.
const PRODUCT={viande:'burger',poulet:'nuggets',lait:'icecream',grain:'coffee'},SOURCE={viande:'meat',poulet:'chicken',lait:'milk',grain:'beans',emb:'cups'};
export const RIVALS=.1;
export const productOf=k=>PRODUCT[k]??null;
export function viewFor(m,kind,s,uses={}){const o={p:{},news:{}};const food=kind==='arcade';if(food){o.slow={};o.ref={};o.up={};}
 for(const k of Object.keys(mixOf(kind,s))){const c=costNow(m,k),e=eventOn(m,k),nx=eventNext(m,k);if(Math.abs(c-1)>.005)o.p[k]=Math.round(c*1000)/1000;
  if(e||nx){const x=e??nx;o.news[k]={on:!!e,m:x.m,short:!!x.short,left:left((e?e.to:nx.from)-m.t),res:Math.ceil(daysOf(m,k,uses[k])*2)/2||0,lock:locked(m,k)};}
  if(food&&e&&e.m>1){if(e.short&&!inUse(m,k))o.slow[SOURCE[k]]=1;const P=PRODUCT[k];if(P){o.ref[P]=1+RIVALS;if(m.follow[e.id])o.up[P]=RIVALS;}}}
 return o;}
// Time left in days of the HQ, in words: days, then minutes.
export const left=d=>d>=.95?`${Math.round(d)} jour${Math.round(d)>1?'s':''}`:`${Math.max(1,Math.ceil(d*DAY/60))} min`;

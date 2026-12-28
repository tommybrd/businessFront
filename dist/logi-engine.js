// LogiFront — a delivery company on a real map: parcels reach the depot, are sorted, and vehicles run rounds along the roads to the towns
// before the deadline. The player drives a van too. You decide the fleet (scooter, van, truck), the way rounds are made, which contracts to
// sign, where to open pick-up points, and how far to extend the network; roadworks, storms and sales change the plan. Pure JSON state, no DOM.
import {track} from './idle.js';
import {DAY,makeCrew,movePlayer,tickClock,stepPopups,popup,clamp,soft,LOAD_WINDOW} from './biz-core.js';
import {makeGoals} from './biz-jobs.js';
import * as K from './biz-kit.js';
import {money as fmtM,num as fmtN} from './money.js';
import {saleRow,saleDiag} from './diag.js';
export const KEY='flux-logi-v1';
export const BOUNDS={x0:-25,x1:25,z0:-17,z1:15};
// Places: the depot (0), the towns (zone 0..3 opens with the network level) and two plain crossroads. Roads join them.
export const NODES=[{name:'Dépôt',x:0,z:2},{name:'Vieux-Bourg',icon:'🏘️',x:-7,z:-3,zone:0},{name:'La Gare',icon:'🚉',x:7,z:-4,zone:0},{name:'Les Halles',icon:'🛒',x:-5.5,z:9,zone:0},{name:'Campus',icon:'🎓',x:8,z:8.5,zone:0},
 {name:'Port-Marin',icon:'⚓',x:-17,z:3,zone:1},{name:'Les Usines',icon:'🏭',x:17,z:1,zone:1},{name:'Col-Blanc',icon:'⛰️',x:-14,z:-12,zone:2},{name:'Aérodrome',icon:'🛩️',x:15,z:-12,zone:2},{name:'Les Vignes',icon:'🍇',x:20,z:11.5,zone:3},{name:'Presqu’île',icon:'🏝️',x:-20,z:12,zone:3},{name:'Le Lac',icon:'🏞️',x:1,z:-14,zone:3}];
export const ROADS=[[0,1],[0,2],[0,3],[0,4],[1,2],[1,3],[2,4],[1,5],[3,5],[2,6],[4,6],[1,7],[5,7],[2,8],[6,8],[4,9],[6,9],[5,10],[3,10],[7,11],[8,11],[1,11]];
export const ZONES=['Ville','Couronne','Région','Grand large'];
export const KINDS={box:{name:'Colis',icon:'📦',size:1,pay:8,due:55,mix:6},cold:{name:'Frais',icon:'🧊',size:1,pay:17,due:36,mix:1.6},big:{name:'Volumineux',icon:'🛋️',size:3,pay:25,due:75,mix:1.5},fast:{name:'Express',icon:'⚡',size:1,pay:24,due:22,mix:1.2}};
export const VEH={van:{name:'Fourgon',icon:'🚐',cap:6,speed:2.5,fuel:1,price:0},scooter:{name:'Scooter',icon:'🛵',cap:2,speed:4.4,fuel:.35,price:180},truck:{name:'Camion',icon:'🚛',cap:16,speed:2,fuel:1.9,price:900}};
export const EVENTS={storm:{name:'Tempête',icon:'⛈️',days:1,txt:'Tout le monde roule 35 % moins vite et les drones restent au sol.'},sales:{name:'Soldes',icon:'🛍️',days:2,txt:'Deux fois plus de colis pendant 2 jours : préparez des camions.'},works:{name:'Travaux',icon:'🚧',days:2,txt:'Une route est coupée : les tournées font un détour.'},heat:{name:'Canicule',icon:'🥵',days:2,txt:'Beaucoup de 🧊 frais, qui se perdent vite sans caisson froid.'}};
const LEVELS={area:{name:'Étendre le réseau',icon:'🗺️',group:'Réseau de livraison',desc:'Ouvre une nouvelle zone : plus de villes, des courses plus longues et mieux payées',base:900,growth:6,max:3},mkt:{name:'Démarchage',icon:'📣',group:'Réseau de livraison',desc:'+12 % de commandes par niveau',base:140,growth:1.5},
 price:{name:'Service premium',icon:'💎',group:'Réseau de livraison',desc:'Suivi, créneaux, emballage : +8 % sur chaque livraison par niveau',base:260,growth:1.5},racks:{name:'Rayonnages',icon:'🗄️',group:'Dépôt',desc:'+8 places au dépôt ; quand il est plein, les commandes sont refusées',base:130,growth:1.45},
 sort:{name:'Trieuse automatique',icon:'🔀',group:'Dépôt',desc:'Les colis sont triés 30 % plus vite par niveau',base:180,growth:1.5},dock:{name:'Quais de chargement',icon:'🚪',group:'Dépôt',desc:'Chargement 25 % plus rapide par niveau',base:160,growth:1.5},
 motor:{name:'Moteurs',icon:'⚙️',group:'Flotte',desc:'Tous les véhicules +6 % plus rapides par niveau',base:220,growth:1.55},hold:{name:'Coffres aménagés',icon:'📐',group:'Flotte',desc:'+1 place par véhicule et par niveau (le vôtre aussi)',base:240,growth:1.6},eco:{name:'Énergie propre',icon:'🔋',group:'Flotte',desc:'Carburant −8 % par niveau',base:150,growth:1.5},
 drones:{name:'Drones',icon:'🛸',group:'Flotte',desc:'Un drone de plus par niveau : il livre seul, tout droit, les petits colis pressés',base:650,growth:1.6},net:K.netLevel()};
const OPTIONS={cold:{name:'Caissons froids',icon:'🧊',price:700,desc:'Le frais ne se perd plus pendant la tournée'},gps:{name:'Info trafic',icon:'🛰️',price:900,desc:'Tempêtes et travaux gênent deux fois moins'},track:{name:'Suivi en direct',icon:'📱',price:650,desc:'Les clients livrés à l’heure donnent de meilleures notes'},
 night:{name:'Livraison de nuit',icon:'🌙',price:1400,fee:70,desc:'+30 % de commandes'},insure:{name:'Assurance retards',icon:'🛡️',price:500,fee:30,desc:'Un colis en retard est payé 80 % au lieu de 40 %'}};
export const shop=K.makeShop(LEVELS,OPTIONS);const {n,has}=shop;
const near=(p,q,r)=>Math.hypot(p.x-q.x,p.z-q.z)<=r;
export const MISSIONS=[{id:'z0',label:'Tournées : Ville',icon:'🏘️'},{id:'z1',label:'Tournées : Couronne',icon:'⚓'},{id:'z2',label:'Tournées : Région',icon:'⛰️'},{id:'z3',label:'Tournées : Grand large',icon:'🏝️'},{id:'urgent',label:'Seulement l’urgent ⚡🧊',icon:'⚡'},{id:'rest',label:'Garage',icon:'💤'}];
const fits=(o,m)=>m==='urgent'?o.kind==='fast'||o.kind==='cold':m?NODES[o.to].zone===+m[1]:true;
export const crew=makeCrew({missions:MISSIONS,stations:Object.fromEntries(MISSIONS.map(m=>[m.id,{x:0,z:2}])),dock:[0,3],work:()=>0,backlog:(s,m)=>s.orders.filter(o=>fits(o,m)).length,pressure:(s,m)=>Math.min(1.2,s.orders.filter(o=>fits(o,m)).length/12),unlocked:(s,m)=>m.id[0]!=='z'||+m.id[1]<=n(s,'area'),mostNeeded:()=>'z0'});
{const h0=crew.hire;crew.hire=(s,l)=>{if(!h0(s,l))return false;Object.assign(s.helpers[s.helpers.length-1],{autoMode:!l,...idle()});return true;};crew.manage=(s,a,k,x)=>{if(a==='hire'&&typeof k==='string'&&k.split(':')[0]==='robot')return crew.hire(s,k.split(':')[1]);if(a==='fire'&&k==='helper'){const h=s.helpers.find(h=>h.id===+x);if(h)back(s,h);return crew.fire(s,+x);}if(a==='upgrade'&&k==='vit')return crew.upgrade(s,k,+x);return false;};}
const idle=()=>({veh:'van',st:'dock',node:0,path:[],cargo:[],wait:0,km:0});
const back=(s,h)=>{for(const o of h.cargo??[])s.orders.push(o);h.cargo=[];};
export const GOALS=makeGoals([{t:'Garez-vous au dépôt 🏢 pour charger, puis livrez une ville',n:1,v:s=>s.served,r:40},{t:'Livrez 12 commandes à l’heure',n:12,v:s=>s.n.ok??0,r:80},{t:'Engagez un chauffeur dans 🤖 Équipe',n:1,v:s=>s.helpers.length,r:80},{t:'Signez un contrat dans 📋 Commandes',n:1,v:s=>s.n.signed??0,r:150},
 {t:'Honorez un contrat jusqu’au bout',n:1,v:s=>s.n.kept??0,r:300},{t:'Ouvrez la Couronne 🗺️',n:1,v:s=>n(s,'area'),r:400},{t:'Installez un relais colis (touchez une ville)',n:1,v:s=>Object.values(s.relay).reduce((a,b)=>a+b,0),r:300},{t:'Ayez un scooter, un fourgon et un camion',n:3,v:s=>new Set(s.helpers.map(h=>h.veh)).size,r:600},{t:'Livrez 500 commandes',n:500,v:s=>s.served,r:2500},{t:'Lancez les drones 🛸',n:1,v:s=>n(s,'drones'),r:1500},{t:'Ouvrez un deuxième dépôt (🌍 Implantations)',n:1,v:s=>K.siteCount(s)>1?1:0,r:6000}]);
export function create(){const s=K.baseState(90,0,4);Object.assign(s,{raw:0,orders:[],relay:{},policy:'urgent',deals:[],offers:[],closed:null,drones:[],spawn:3,n:{},sortP:0});s.player.cargo=[];shop.fix(s);for(const to of [1,2,3])add(s,'box',to);newOffers(s);return s;}
// ---- Roads: the shortest way from place to place, around the closed road ----
const len=(a,b)=>Math.hypot(NODES[a].x-NODES[b].x,NODES[a].z-NODES[b].z);const cache=new Map();
function table(closed){const k=closed??-1;if(cache.has(k))return cache.get(k);const N=NODES.length,D=Array.from({length:N},(_,i)=>Array.from({length:N},(_,j)=>i===j?0:Infinity)),X=Array.from({length:N},(_,i)=>Array(N).fill(null));
 ROADS.forEach(([a,b],i)=>{if(i===closed)return;D[a][b]=D[b][a]=len(a,b);X[a][b]=b;X[b][a]=a;});for(let m=0;m<N;m++)for(let i=0;i<N;i++)for(let j=0;j<N;j++)if(D[i][m]+D[m][j]<D[i][j]){D[i][j]=D[i][m]+D[m][j];X[i][j]=X[i][m];}const t={D,X};cache.set(k,t);return t;}
export const roadDist=(s,a,b)=>table(s.closed).D[a][b];
export function route(s,a,b){const {X}=table(s.closed),p=[];while(a!==b){a=X[a][b];p.push(a);}return p;}
const segDist=(p,a,b)=>{const A=NODES[a],B=NODES[b],dx=B.x-A.x,dz=B.z-A.z,t=clamp(((p.x-A.x)*dx+(p.z-A.z)*dz)/(dx*dx+dz*dz),0,1);return Math.hypot(p.x-A.x-dx*t,p.z-A.z-dz*t);};
export const towns=s=>NODES.map((q,i)=>i).filter(i=>i&&NODES[i].zone<=n(s,'area'));
export const capOf=(s,h)=>(h?VEH[h.veh].cap:4)+n(s,'hold');
const weather=s=>s.event?.k==='storm'?(has(s,'gps')?.82:.65):1;
export const speedOf=(s,h)=>VEH[h.veh].speed*(s.gov?.spd??1)*(1+.05*h.vit)*(1+.06*n(s,'motor'))*weather(s);
export const depotCap=s=>18+8*n(s,'racks'),sortRate=s=>.6*(1+.3*n(s,'sort'));
const demand=s=>38*(towns(s).length/4)*(1+.12*n(s,'mkt'))*(has(s,'night')?1.3:1)*(.35+.22*s.rep)*(s.event?.k==='sales'?2:1)*(s.share??1);
export const ordersPerDay=s=>soft(demand(s),26*towns(s).length),appeal=s=>clamp((demand(s)/ordersPerDay(s))**.5,1,8);
export const payOf=(s,o)=>KINDS[o.kind].pay*(1+.035*roadDist({closed:null},0,o.to))*(1+.08*n(s,'price'))*(1+.06*(s.relay[o.to]|0))*appeal(s)*(o.deal?1.25:1);
function add(s,kind,to,deal){s.orders.push({id:s.nextId++,kind,to,left:KINDS[kind].due+1.2*len(0,to),deal});}
const pick=W=>{let t=Object.values(W).reduce((a,b)=>a+b,0)*Math.random();for(const [k,v] of Object.entries(W))if((t-=v)<=0)return k;return Object.keys(W)[0];};
function newOrder(s){const T=towns(s),w={};for(const i of T)w[i]=1+.15*(s.relay[i]|0);const m={};for(const [k,v] of Object.entries(KINDS))m[k]=v.mix*(k==='cold'&&s.event?.k==='heat'?4:1);return {kind:pick(m),to:+pick(w)};}
// ---- Contracts: a regular customer, so many parcels a day to one town for a few days; a bonus if kept, a penalty if not ----
const CLIENTS=[['Pharmacie Verte','💊','cold'],['Meubles Boréal','🛋️','big'],['Librairie Encre','📚','box'],['Traiteur Olive','🥗','cold'],['Atelier Clé','🔩','box'],['Studio Éclair','📷','fast'],['Cuisines Rivage','🍳','big'],['Notaire Lys','📜','fast']];
function newOffers(s){s.offers=[];const T=towns(s);for(let i=0;i<3;i++){const [name,icon,kind]=CLIENTS[Math.floor(Math.random()*CLIENTS.length)],to=T[Math.floor(Math.random()*T.length)],per=2+Math.floor(Math.random()*4)+Math.floor(ordersPerDay(s)*.05),days=2+Math.floor(Math.random()*3);
  s.offers.push({id:s.nextId++,name,icon,kind,to,per,days,bonus:Math.round(per*days*KINDS[kind].pay*.45*(1+.08*n(s,'price'))*appeal(s)/5)*5});}}
const dealSlots=2;
function dealDay(s){for(const d of s.deals){if(d.sent>0){const ok=d.ok>=Math.ceil(d.sent*.75);d.left--;if(!ok){const f=K.pay(s,d.bonus*.5*K.sites(s));popup(s,`${d.icon} Contrat rompu −${fmtM(f)}`,0,2,'bad');K.review(s,d.icon,1.5,`contrat « ${d.name} » non tenu`,.08);d.left=-1;}else if(d.left<=0){K.sell(s,d.bonus,0,2,d.name);K.review(s,d.icon,5,`contrat « ${d.name} » tenu`,.08);s.n.kept=(s.n.kept??0)+1;}}d.sent=0;d.ok=0;}
 s.deals=s.deals.filter(d=>d.left>0);}
// ---- A delivery at the door ----
function deliver(s,o,x,z,early=true){const late=o.left<0,base=payOf(s,o)*(late?(has(s,'insure')?.8:.4):1);s.served++;s.today.served++;K.sell(s,base,x,z);
 if(!late)s.n.ok=(s.n.ok??0)+1;else s.today.late=(s.today.late??0)+1;const d=o.deal&&s.deals.find(d=>d.id===o.deal);if(d&&!late)d.ok++;
 const m=o.left/(KINDS[o.kind].due);if(late||Math.random()<.5)K.review(s,KINDS[o.kind].icon,late?(o.kind==='cold'?1.2:2):2.9+Math.min(1.6,m*2.3)+(has(s,'track')?.3:0)+Math.min(.4,.1*Math.log2(1+n(s,'price'))),late?(o.kind==='cold'?'le frais est arrivé gâté':'livré en retard'):m>.45?'livré en avance':'livré à l’heure',.025);}
// The parcels a vehicle takes: the most pressing one of its mission, then those that lengthen the round the least, while there is room and time.
export function plan(s,cap,mission,start=0){const pool=s.orders.filter(o=>fits(o,mission)&&KINDS[o.kind].size<=cap),out=[];if(!pool.length)return out;let left=cap;const val=o=>s.policy==='money'?payOf(s,o)*3/(8+roadDist(s,0,o.to)):-o.left;
 pool.sort((a,b)=>val(b)-val(a));const stops=new Set();const take=o=>{out.push(o);left-=KINDS[o.kind].size;stops.add(o.to);};take(pool[0]);
 for(const o of pool.slice(1).map(o=>({o,d:stops.has(o.to)?0:Math.min(...[...stops].map(t=>roadDist(s,t,o.to)))})).sort((a,b)=>a.d-b.d||a.o.left-b.o.left)){if(left<=0)break;if(KINDS[o.o.kind].size<=left&&(stops.has(o.o.to)||(stops.size<4&&o.d<(s.policy==='full'?22:13))))take(o.o);}return out;}
const nextStop=(s,h)=>{let b=null,v=Infinity;for(const o of h.cargo){const d=roadDist(s,h.node,o.to)+Math.max(-10,o.left)*.12;if(d<v){v=d;b=o.to;}}return b;};
function stepVehicle(s,h,dt,i){if(h.next&&h.st==='dock'){h.veh=h.next;h.next=null;popup(s,VEH[h.veh].icon,h.x,h.z,'info');}const V=VEH[h.veh];let busy=1;
 if(h.st==='dock'){const px=-3+(i%7)*1.05,pz=4.6+Math.floor(i/7)*1.5;if(h.loop==='rest'&&!h.autoMode){h.moving=false;h.load=null;h.x=px;h.z=pz;h.heading=Math.PI;return;}
  const m=h.autoMode?null:h.loop,cap=capOf(s,h);h.wait-=dt;h.moving=false;h.x+=(px-h.x)*Math.min(1,dt*6);h.z+=(pz-h.z)*Math.min(1,dt*6);h.heading=Math.PI;
  if(h.wait<=0){const P=plan(s,cap,m),size=P.reduce((t,o)=>t+KINDS[o.kind].size,0),urgent=P.some(o=>o.left<KINDS[o.kind].due*.55);
   if(!P.length||(s.policy==='full'&&size<cap*.7&&!urgent)){busy=0;h.wait=.6;}else{const ids=new Set(P.map(o=>o.id));s.orders=s.orders.filter(o=>!ids.has(o.id));h.cargo=P;h.st='road';h.stop=(1.5+.7*P.length)/(1+.25*n(s,'dock'));h.path=route(s,0,nextStop(s,h));if(h.autoMode)h.loop='z'+NODES[P[0].to].zone;}}}
 else{if(h.stop>0){h.stop-=dt;h.moving=false;}
  else if(h.path.length){const t=h.path[0],N=NODES[t],dx=N.x-h.x,dz=N.z-h.z,d=Math.hypot(dx,dz),st=speedOf(s,h)*dt;h.moving=true;K.pay(s,st*.3*V.fuel*.92**n(s,'eco')*K.sites(s));if(d>.01)h.heading=Math.atan2(dx,dz);
   if(d<=st){h.x=N.x;h.z=N.z;h.node=t;h.path.shift();}else{h.x+=dx/d*st;h.z+=dz/d*st;}}
  else{const at=h.node,mine=h.cargo.filter(o=>o.to===at);if(mine.length){for(const o of mine)deliver(s,o,h.x,h.z);h.cargo=h.cargo.filter(o=>o.to!==at);h.stop=(1.2+1.5*mine.length)/(1+.3*(s.relay[at]|0));}
   else if(h.cargo.length)h.path=route(s,at,nextStop(s,h));else if(at!==0)h.path=route(s,at,0);else{h.st='dock';h.wait=.4;}}}
 const l=h.load??.5;h.load=l+(busy-l)*(1-Math.exp(-dt/LOAD_WINDOW));track(h,busy,dt);h.at=h.loop;h.carry=null;}
// The director's own van: loads by waiting at the depot, delivers by reaching the town.
function stepPlayer(s,dt,inp){const p=s.player,road=ROADS.some(([a,b],i)=>i!==s.closed&&Math.max(NODES[a].zone??0,NODES[b].zone??0)<=n(s,'area')&&segDist(p,a,b)<1);p.road=road;movePlayer(s,dt*(road?1.05:.6)*(1+.03*n(s,'motor'))*weather(s),inp,BOUNDS);p.working=null;
 if(near(p,NODES[0],3.4)){s.sortP+=dt*.35;const used=p.cargo.reduce((t,o)=>t+KINDS[o.kind].size,0),room=capOf(s)-used;p.wait=(p.wait??0)-dt;if(room>0&&p.wait<=0&&s.orders.length){const ts=new Set(p.cargo.map(o=>o.to)),L=s.orders.filter(o=>KINDS[o.kind].size<=room).sort((a,b)=>(ts.has(b.to)-ts.has(a.to))*60+a.left-b.left)[0];if(L){s.orders=s.orders.filter(o=>o!==L);p.cargo.push(L);p.wait=.7/(1+.25*n(s,'dock'));p.working='z0';}}}
 for(const i of towns(s))if(p.cargo.some(o=>o.to===i)&&near(p,NODES[i],2)){const mine=p.cargo.filter(o=>o.to===i);p.cargo=p.cargo.filter(o=>o.to!==i);mine.forEach((o,k)=>deliver(s,o,NODES[i].x+k*.5,NODES[i].z+k*.4));}}
function stepDrones(s,dt){const N=Math.min(40,n(s,'drones')),boost=n(s,'drones')>40?n(s,'drones')/40:1;while(s.drones.length<N)s.drones.push({id:s.nextId++,t:0,T:0,o:null});for(const d of s.drones){if(d.o||d.T>0){d.t+=dt*boost;if(d.o&&d.t>=d.T/2){const q=NODES[d.o.to];d.to=d.o.to;deliver(s,d.o,q.x,q.z);d.o=null;}if(d.t>=d.T){d.T=0;d.t=0;}}
  else if(s.event?.k!=='storm'){const o=s.orders.filter(o=>o.kind!=='big').sort((a,b)=>a.left-b.left)[0];if(o){s.orders=s.orders.filter(x=>x!==o);d.o=o;d.to=o.to;d.t=0;d.T=5+2*len(0,o.to)/3;}}}}
export function sim(s,dt){
 s.spawn-=dt*ordersPerDay(s)/DAY;const full=()=>s.raw+s.orders.length>=depotCap(s);let g=0;while(s.spawn<=0&&g++<20){s.spawn+=.5+Math.random();if(full()){s.today.lost++;if(Math.random()<.3)K.review(s,'📦',2,'dépôt plein, commande refusée',.02);}else s.raw++;}
 for(const d of s.deals)if(d.sent<d.per&&s.clock>(d.sent+.5)*(DAY*.6)/d.per){d.sent++;add(s,d.kind,d.to,d.id);}
 s.sortP+=dt*sortRate(s);while(s.sortP>=1){s.sortP--;if(s.raw>=1){s.raw--;const o=newOrder(s);add(s,o.kind,o.to);}else s.sortP=0;}
 for(const o of s.orders)o.left-=dt;const melt=has(s,'cold')?1:2;for(const h of [...s.helpers,s.player])for(const o of h.cargo)o.left-=dt*(o.kind==='cold'?melt*(s.event?.k==='heat'&&melt>1?1.6:1):1);
 const gone=s.orders.filter(o=>o.left<-30);if(gone.length){s.orders=s.orders.filter(o=>o.left>=-30);s.today.lost+=gone.length;for(const o of gone)K.review(s,KINDS[o.kind].icon,1.2,'commande jamais partie',.03);}
 s.helpers.forEach((h,i)=>stepVehicle(s,h,dt,i));stepDrones(s,dt);shop.fees(s,dt);GOALS.step(s);}
function endDay(s){dealDay(s);const L=K.closeDay(s,{late:s.today.late??0});K.planEvents(s,EVENTS,.7);if(s.event?.k==='works'){if(s.closed==null){const open=ROADS.map((r,i)=>i).filter(i=>Math.max(NODES[ROADS[i][0]].zone??0,NODES[ROADS[i][1]].zone??0)<=n(s,'area'));s.closed=open[Math.floor(Math.random()*open.length)];}}else s.closed=null;
 newOffers(s);return L;}
export function step(s,dt,inp={x:0,z:0}){if(s.replica)return;s.t+=dt;stepPlayer(s,dt,inp);sim(s,dt);tickClock(s,dt,endDay);stepPopups(s,dt);}
const okOrder=o=>o&&KINDS[o.kind]&&NODES[o.to]&&o.to>0&&Number.isFinite(o.left);
export function load(raw){const s=K.loadBase(raw,'logi',create,shop),d=create(),arr=v=>Array.isArray(v)?v.filter(okOrder):[];s.jobs=[];s.orders=arr(s.orders);s.player.cargo=arr(s.player.cargo);s.player.carry=null;for(const k of ['raw','sortP','spawn'])if(!Number.isFinite(s[k]))s[k]=d[k];s.raw=clamp(s.raw,0,999);s.n={...(s.n??{})};s.relay={...(s.relay??{})};for(const k of Object.keys(s.relay))if(!(+k>0&&NODES[+k])||!(s.relay[k]>0))delete s.relay[k];
 s.policy=POLICY[s.policy]?s.policy:'urgent';s.deals=(Array.isArray(s.deals)?s.deals:[]).filter(d=>d&&KINDS[d.kind]&&NODES[d.to]&&d.left>0);s.offers=(Array.isArray(s.offers)?s.offers:[]).filter(d=>d&&KINDS[d.kind]&&NODES[d.to]);s.closed=ROADS[s.closed]?s.closed:null;
 s.drones=(Array.isArray(s.drones)?s.drones:[]).filter(d=>d&&(!d.o||okOrder(d.o)));K.fixEvents(s,EVENTS);crew.fix(s);for(const h of s.helpers){if(!VEH[h.veh]||!Array.isArray(h.path)||!Array.isArray(h.cargo)||!NODES[h.node]){Object.assign(h,idle(),{x:0,z:4});}h.cargo=h.cargo.filter(okOrder);if(!VEH[h.next])h.next=null;if(!MISSIONS.some(m=>m.id===h.loop)||(h.loop[0]==='z'&&+h.loop[1]>n(s,'area')))h.loop='z0';}return s;}
// ---- Orders of the player ----
export const POLICY={urgent:{name:'Urgent d’abord',icon:'⏱️',txt:'Les colis les plus pressés partent en premier'},full:{name:'Tournées pleines',icon:'📦',txt:'On attend d’être plein à 70 % : moins de carburant, plus de risque de retard'},money:{name:'Rentabilité',icon:'💰',txt:'Les courses les mieux payées au kilomètre partent en premier'}};
export const relayCost=(s,i)=>Math.round(220*(1+NODES[i].zone)*1.6**(s.relay[i]|0)/5)*5,vehCost=(s,v)=>Math.round(VEH[v].price*(1+.15*s.helpers.filter(h=>h.veh===v||h.next===v).length)/5)*5;
export function act(s,o){const [k,a,b]=String(o).split(':');if(k==='policy'&&POLICY[a]&&s.policy!==a){s.policy=a;return true;}
 if(k==='sign'){const i=s.offers.findIndex(d=>d.id===+a);if(i<0||s.deals.length>=dealSlots)return false;const d=s.offers.splice(i,1)[0];s.deals.push({...d,left:d.days,sent:0,ok:0});s.n.signed=(s.n.signed??0)+1;return true;}
 if(k==='relay'){const i=+a;if(!towns(s).includes(i))return false;const c=relayCost(s,i);if(s.money<c)return false;s.money-=c;s.relay[i]=(s.relay[i]|0)+1;popup(s,'📮 Relais +1',NODES[i].x,NODES[i].z);return true;}
 if(k==='veh'){const h=s.helpers.find(h=>h.id===+a);if(!h||!VEH[b]||h.next||h.veh===b)return false;const c=vehCost(s,b);if(s.money<c)return false;s.money-=c;h.paid+=c;if(h.st==='dock')h.veh=b;else h.next=b;return true;}return false;}
export function tap(s,x,z){let b=null,d=2.6;for(const i of [0,...towns(s)]){const q=Math.hypot(NODES[i].x-x,NODES[i].z-z);if(q<d){d=q;b=i;}}return b==null?null:'n'+b;}
const waitingFor=(s,i)=>s.orders.filter(o=>o.to===i),count=L=>Object.entries(KINDS).map(([k,v])=>[v.icon,L.filter(o=>o.kind===k).length]).filter(x=>x[1]).map(x=>x[0]+' '+x[1]);
export function card(s,t){const i=+String(t).slice(1),N=NODES[i];if(!N)return null;if(!i)return {title:'Dépôt',rows:[{icon:'🏢',name:`${s.raw+s.orders.length} / ${depotCap(s)} places`,sub:`${s.raw} à trier · ${s.orders.length} prêts à partir`,bar:(s.raw+s.orders.length)/depotCap(s),tone:s.raw+s.orders.length>depotCap(s)*.8?'bad':'ok',badges:count(s.orders)},...policyRows(s)]};
 const L=waitingFor(s,i),c=relayCost(s,i);return {title:`${N.icon} ${N.name}`,rows:[{icon:'📬',name:`${L.length} commande${L.length>1?'s':''} à livrer`,sub:`${Math.round(roadDist(s,0,i))} km du dépôt · un colis simple y rapporte ${fmtM(payOf(s,{kind:'box',to:i}))}`,badges:count(L).length?count(L):['rien en attente']},
  {icon:'📮',name:`Relais colis · niveau ${s.relay[i]|0}`,sub:'Dépôt plus rapide, +6 % sur le prix et plus de commandes ici, à chaque niveau',buttons:[{label:`${s.relay[i]?'Agrandir':'Installer'} · ${fmtM(c)}`,act:'relay:'+i,off:s.money<c}]}]};}
const policyRows=s=>[{icon:'🧭',name:'Départ des tournées',sub:POLICY[s.policy].txt,buttons:Object.entries(POLICY).map(([k,p])=>({label:p.icon+' '+p.name,act:'policy:'+k,on:s.policy===k}))}];
export const PANELS=[{id:'orders',icon:'📋',label:'Commandes',title:'Commandes, contrats et avis',help:'Choisissez comment partent les tournées et quels clients réguliers servir. Un contrat est tenu si 75 % des colis du jour arrivent à l’heure.',view:s=>[...K.eventRows(s,EVENTS),...(s.closed!=null?[{icon:'🚧',name:`Route coupée : ${NODES[ROADS[s.closed][0]].name} ↔ ${NODES[ROADS[s.closed][1]].name}`,sub:'Les tournées passent ailleurs',tone:'bad'}]:[]),...policyRows(s),
   {group:`Contrats en cours (${s.deals.length}/${dealSlots})`},...(s.deals.length?s.deals.map(d=>({icon:d.icon,name:d.name,sub:`${d.per} ${KINDS[d.kind].icon} par jour vers ${NODES[d.to].name} · encore ${d.left} jour${d.left>1?'s':''} · prime ${fmtM(d.bonus*K.sites(s))}`,bar:d.ok/d.per,tone:d.ok<d.sent*.5?'warn':'ok',badges:[`${d.ok}/${d.per} à l’heure aujourd’hui`]})):[{icon:'🤝',name:'Aucun contrat',sub:'Signez une offre ci-dessous.'}]),
   {group:'Offres du jour'},...s.offers.map(d=>({icon:d.icon,name:d.name,sub:`${d.per} ${KINDS[d.kind].icon} ${KINDS[d.kind].name.toLowerCase()} par jour vers ${NODES[d.to].name}, ${d.days} jours · colis payés +25 %`,badges:[`prime ${fmtM(d.bonus*K.sites(s))}`,`pénalité ${fmtM(d.bonus*.5*K.sites(s))}`],buttons:[{label:'Signer',act:'sign:'+d.id,off:s.deals.length>=dealSlots}]})),
   {group:'En attente par ville'},...towns(s).map(i=>({icon:NODES[i].icon,name:NODES[i].name,sub:waitingFor(s,i).length?`le plus pressé : ${Math.round(Math.min(...waitingFor(s,i).map(o=>o.left)))} s`:'rien en attente',badges:[`${waitingFor(s,i).length} colis`],tone:waitingFor(s,i).some(o=>o.left<15)?'bad':'ok'})),{group:'Avis des clients'},...K.reviewRows(s).slice(0,6)]}];
// The drivers and their vehicles are one thing: the team panel shows, for each robot, what it drives, what it carries and the vehicles to choose from.
const loadOf=L=>L.reduce((t,o)=>t+KINDS[o.kind].size,0),townOf=h=>NODES[h.cargo.find(o=>o.to===h.path.at(-1))?.to??h.cargo[0].to].name;
export const TEAM={title:'Équipe et flotte',help:'Choisissez ici le véhicule de chacun : le scooter file avec 2 colis pressés, le camion sert toute une région. Choisi pendant une tournée, il change au retour au dépôt.',
 top:s=>[{icon:'🚐',name:'Votre fourgon',sub:'Vous le conduisez : plus rapide sur les routes',badges:[`${loadOf(s.player.cargo)}/${capOf(s)} places`]}],icon:(s,h)=>VEH[h.veh].icon,
 row:(s,h)=>({name:VEH[h.veh].name+(h.next?` → ${VEH[h.next].name} au retour`:''),sub:h.st==='dock'?'Au dépôt':h.cargo.length?`En route vers ${townOf(h)}`:'Rentre au dépôt',bar:loadOf(h.cargo)/capOf(s,h),badges:[`${h.cargo.length} colis`,`${speedOf(s,h).toFixed(1).replace('.',',')} de vitesse`],
  buttons:Object.entries(VEH).map(([k,v])=>{const on=(h.next??h.veh)===k;return {label:`${v.icon} ${v.cap+n(s,'hold')} pl.${on?'':' · '+fmtM(vehCost(s,k))}`,title:v.name,act:`veh:${h.id}:${k}`,on,off:!on&&(!!h.next||s.money<vehCost(s,k))};})})};
export const hud=s=>{const late=s.orders.filter(o=>o.left<15).length;return [{id:'wait',label:'Au dépôt',value:`${s.raw+s.orders.length} / ${depotCap(s)}`,title:'Colis au dépôt ; plein, il refuse les commandes'},{id:'late',label:'Pressés',value:String(late),title:'Colis à livrer dans moins de 15 secondes'},{id:'rep',label:'Réputation',value:K.starsOf(s.rep),title:'Moyenne des avis récents'},
 {id:'ev',label:s.event?'Aujourd’hui':s.next?`Dans ${s.next.day-s.day} j`:'Météo',value:s.event?EVENTS[s.event.k].icon+' '+EVENTS[s.event.k].name:s.next?EVENTS[s.next.k].icon+' '+EVENTS[s.next.k].name:'☀️ Dégagé',title:'Événement en cours ou annoncé'},{id:'net',label:'Dépôts',value:'×'+fmtN(K.siteCount(s)),title:'Taille du groupe'}];};
export function hint(s){const r=K.refundHint(s);if(r)return r;const p=s.player;if(p.cargo.length&&!near(p,NODES[0],3.4)){const o=p.cargo.slice().sort((a,b)=>a.left-b.left)[0];return `🚐 À bord : ${[...new Set(p.cargo.map(o=>NODES[o.to].name))].join(', ')} · le plus pressé : ${NODES[o.to].name} (${Math.max(0,Math.round(o.left))} s)`;}
 if(s.raw+s.orders.length>=depotCap(s)*.9)return '🏢 Le dépôt déborde : il faut des véhicules, des camions ou des rayonnages.';return GOALS.text(s)||(K.complaint(s)?`💬 Plainte fréquente : ${K.complaint(s)}`:'');}
// The parcels ready to be delivered, kind by kind, and the room left for new orders (diag.js).
export function diagnostics(s){const cap=depotCap(s),q=s.raw+s.orders.length,free=Math.max(0,cap-q),rows=Object.entries(KINDS).map(([k,T])=>[k,T,s.orders.filter(o=>o.kind===k)]).map(([k,T,O])=>{const late=O.filter(o=>o.left<15).length;return saleRow(k,T.icon,`${T.name} prêts à livrer`,fmtN(O.length),O.length?1-late/O.length:1,late?(late/O.length>.5?'bad':'warn'):'ok',!O.length?'Aucun en attente.':late?`${late} à livrer dans moins de 15 secondes.`:'Tous dans les temps.');});
 rows.push(saleRow('depot','🏢','Place pour de nouvelles commandes',`${fmtN(free)} / ${fmtN(cap)}`,free/cap,free<1?'bad':free/cap<.25?'warn':'ok',free<1?'Dépôt plein : les commandes sont refusées.':'Le dépôt peut encore en recevoir.'));
 return saleDiag(rows,[['Commandes / jour',fmtN(ordersPerDay(s))],['Refusées ou perdues hier',s.lastDay?.lost??0],['Livrées en retard hier',s.lastDay?.late??0],['Villes desservies',towns(s).length]],'Les colis prêts partent à l’heure.');}
const VIEW=[{x0:-10,x1:11,z0:-6.5,z1:11},{x0:-20,x1:20,z0:-6.5,z1:11},{x0:-20,x1:20,z0:-14,z1:11},{x0:-23,x1:23,z0:-16,z1:14}];
// Upgrade tiles (biz-tiles.js) in the workshop yard south of the depot; what the depot can be upgraded with when touched.
export const YARD={x0:-3.6,x1:5.4,z0:7.2,z1:11.9},TILES={sort:[-2.4,8.4],racks:[-.2,8.4],motor:[2,8.4],hold:[4.2,8.4],dock:[-2.4,10.7],drones:[-.2,10.7],price:[2,10.7],eco:[4.2,10.7]};
export const gear=t=>t==='n0'?['sort','racks','dock','drones']:[];
export const GAME={id:'logi',key:KEY,name:'LogiFront',tagline:'Transport et livraison',icon:'🚚',bg:'#bfe3f2',floor:'#a9cf86',outdoor:true,fit:true,view:s=>VIEW[n(s,'area')],reach:32,missions:MISSIONS,stations:{},bounds:BOUNDS,dock:[0,3],create,load,step,crew,manage:crew.manage,assign:crew.assign,workload:crew.workload,pressure:()=>0,backlog:()=>0,
 upgrades:shop.list,buy:shop.buy,tiles:TILES,gear,hud,hint,diagnostics,panels:PANELS,team:TEAM,act,tap,card,dayLabel:'Jour',upgradesTitle:'🚚 Mon transport',upgradesHelp:'Réseau, dépôt, flotte et contrats de service. Les relais colis s’installent en touchant une ville, les véhicules se choisissent dans 🤖 Équipe.'};

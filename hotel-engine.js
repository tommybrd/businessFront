// HotelFront — a hotel you lay out room by room. Guests of five kinds arrive with their own wish, budget and patience; they queue at the desk,
// get the best free room, ask for things during the stay, then pay and leave a public review with its reason. You decide which rooms to build
// and where (families are noisy next door), the rates of each kind of room, what to renovate, and who answers. Pure JSON state, no DOM.
import {DAY,movePlayer,tickClock,stepPopups,popup,clamp,soft} from './biz-core.js';
import {makeWorkers,makeGoals} from './biz-jobs.js';
import * as K from './biz-kit.js';
import {money as fmtM,num as fmtN} from './money.js';
import {places,saleDiag} from './diag.js';
export const KEY='flux-hotel-v1';
export const COLS=6,FLOORS=4,GAP=4.6,LIFT=11,DESK={x:-1.5,z:5.1},LINEN={x:-11,z:5.4,icon:'🧺'},KITCHEN={x:7,z:5.4,icon:'🍽️'},DOOR={x:3,z:8.8};
export const BOUNDS={x0:-13,x1:12.4,z0:-15.6,z1:8};
export const slotPos=i=>({x:-10.7+3.7*(i%COLS),z:-GAP*Math.floor(i/COLS)});
export const TYPES={std:{name:'Standard',icon:'🛏️',price:90,build:120},fam:{name:'Familiale',icon:'🧸',price:135,build:320},biz:{name:'Affaires',icon:'💼',price:155,build:450},duo:{name:'Romantique',icon:'🌹',price:190,build:700},suite:{name:'Suite',icon:'👑',price:420,build:2200}};
// Guests: what they like best first, what they can pay (× the usual price of that room), how long they wait, and the service they care about.
export const GUESTS={solo:{name:'Routard',icon:'🎒',c:'#3fbf9a',likes:['std'],budget:1.15,wait:55,mix:3,care:'resto',asks:.5},family:{name:'Famille',icon:'👨‍👩‍👧',c:'#f2a33a',likes:['fam','std'],budget:1.35,wait:42,mix:2,care:'pool',asks:1.6,noisy:true},
 pro:{name:'Voyageur d’affaires',icon:'💼',c:'#3a5a8a',likes:['biz','std'],budget:1.7,wait:28,mix:2.4,care:'wifi',asks:.9},couple:{name:'Couple',icon:'💑',c:'#e86fa8',likes:['duo','biz','std'],budget:1.5,wait:38,mix:1.6,care:'spa',asks:1},vip:{name:'VIP',icon:'🕶️',c:'#8e5fd0',likes:['suite','duo'],budget:1.9,wait:26,mix:.5,care:'spa',asks:2}};
export const WEEK=['Lundi','Mardi','Mercredi','Jeudi','Vendredi','Samedi','Dimanche'];
const DAYMIX=[{pro:1.6},{pro:1.8},{pro:1.7,family:1.2},{pro:1.6},{couple:1.7,vip:1.4},{couple:2,family:1.9,vip:1.6,pro:.3},{family:1.6,couple:1.3,pro:.4}];
export const EVENTS={salon:{name:'Salon professionnel',icon:'🎤',days:2,mix:{pro:3.2},txt:'Voyageurs d’affaires ×3 pendant 2 jours : chambres 💼 et bon wifi.'},holidays:{name:'Vacances scolaires',icon:'🏖️',days:3,mix:{family:3},txt:'Familles ×3 pendant 3 jours : chambres 🧸, loin des autres.'},
 valentine:{name:'Week-end des amoureux',icon:'💘',days:2,mix:{couple:3.2},txt:'Couples ×3 pendant 2 jours : montez le tarif des chambres 🌹.'},festival:{name:'Festival de musique',icon:'🎸',days:2,mix:{solo:3.5},txt:'Routards ×3 pendant 2 jours : ils veulent du simple et pas cher.'},gala:{name:'Gala de cinéma',icon:'🎬',days:1,mix:{vip:6},txt:'VIP ×6 pendant 1 jour : ils ne veulent que des suites.'}};
const LEVELS={floors:{name:'Étage supplémentaire',icon:'🏢',group:'Bâtiment',desc:'Ouvre un étage de 6 emplacements à aménager',base:1500,growth:6,max:FLOORS-1},
 stand:{name:'Standing',icon:'✨',group:'Bâtiment',desc:'Décoration et literie de tout l’hôtel : tarifs +7 % sans gêner les clients, avis un peu meilleurs',base:260,growth:1.5},
 resto:{name:'Restaurant',icon:'🍳',group:'Services aux clients',desc:'+8 $ par séjour et par niveau ; les 🎒 y tiennent',base:240,growth:1.5},pool:{name:'Piscine',icon:'🏊',group:'Services aux clients',desc:'Attire et ravit les 👨‍👩‍👧 (+10 % par niveau)',base:300,growth:1.5},
 wifi:{name:'Fibre et salles de réunion',icon:'📶',group:'Services aux clients',desc:'Attire et ravit les 💼 (+10 % par niveau)',base:260,growth:1.5},spa:{name:'Spa',icon:'💆',group:'Services aux clients',desc:'Attire et ravit les 💑 et les 🕶️ (+10 % par niveau)',base:420,growth:1.5},
 mkt:{name:'Visibilité en ligne',icon:'📣',group:'Services aux clients',desc:'+12 % de clients par niveau',base:150,growth:1.5},
 kiosk:{name:'Bornes d’arrivée',icon:'🛎️',group:'Automatisation',desc:'Enregistrent les clients sans personne à l’accueil',base:260,growth:1.5},cleaners:{name:'Ménage autonome',icon:'🧹',group:'Automatisation',desc:'Des aspirateurs et chariots nettoient les chambres seuls',base:320,growth:1.5},
 lift:{name:'Monte-plats',icon:'🛗',group:'Automatisation',desc:'Livre repas et serviettes en chambre sans personne',base:300,growth:1.5},care:{name:'Maintenance prédictive',icon:'🔧',group:'Automatisation',desc:'Répare seule, et les chambres s’usent 8 % moins vite par niveau',base:280,growth:1.5},
 yield:{name:'Régulation des tarifs',icon:'📈',group:'Automatisation',desc:'Règle seule chaque tarif selon le remplissage et les refus ; réagit plus vite et vend un peu plus cher à chaque niveau',base:600,growth:1.5},
 laundry:{name:'Lingerie industrielle',icon:'🧺',group:'Automatisation',desc:'Ménage 15 % plus rapide par niveau',base:180,growth:1.5},net:K.netLevel()};
const OPTIONS={breakfast:{name:'Petit-déjeuner compris',icon:'🥐',price:600,desc:'Tarifs +10 % acceptés par tous'},sound:{name:'Isolation phonique',icon:'🔇',price:1800,desc:'Les familles ne gênent plus leurs voisins'},butler:{name:'Majordome',icon:'🤵',price:2500,desc:'Les demandes laissent 60 % de temps en plus'},
 ota:{name:'Plateforme de réservation',icon:'🌐',price:700,fee:60,desc:'+35 % de clients'},guide:{name:'Club des grandes tables',icon:'🎖️',price:4000,fee:150,desc:'VIP ×2 et avis plus écoutés'}};
export const shop=K.makeShop(LEVELS,OPTIONS);const {n,has}=shop;
const NEED={desk:5,clean:9,service:4,fix:9},ASKS=[['🍽️','meal','repas jamais arrivé'],['🧺','linen','serviettes jamais apportées']];
export const cor=f=>-GAP*f+2.3,laneOf=z=>z>-1.7?0:Math.min(FLOORS-1,Math.ceil((-1.7-z)/GAP));
// Walking inside: out to the corridor, along it, by the lift to another floor, then in by the door. null: straight ahead.
// Between two floors, whoever stands in the lift stays in it until the corridor of the floor they go to.
export function way(x,z,tx,tz){const a=laneOf(z),b=laneOf(tz),ca=cor(a),inR=z<ca-1,lift=Math.abs(x-LIFT)<=.2;
 if(a!==b)return lift?[LIFT,cor(b)]:inR?[x,ca]:[LIFT,a?ca:Math.max(ca,Math.min(z,3))];
 if(lift&&Math.abs(z-ca)>.2&&Math.abs(tx-LIFT)>.2)return [LIFT,ca];
 if(Math.abs(x-tx)<.8)return null;if(inR)return [x,ca];if(tz<ca-1)return [tx,ca];return null;}
export const MISSIONS=[{id:'desk',label:'Accueil : enregistrer les clients',icon:'🛎️'},{id:'clean',label:'Ménage des chambres',icon:'🧹'},{id:'service',label:'Service en chambre',icon:'🍽️'},{id:'fix',label:'Réparations',icon:'🔧'},{id:'rest',label:'Pause',icon:'💤'}];
export const W=makeWorkers({missions:MISSIONS,dock:[-6,6.6],sources:{linen:LINEN,meal:KITCHEN},way,mult:(s,m)=>m==='clean'?1+.15*n(s,'laundry'):1,done,ok:(s,j)=>j.m!=='desk'||!!nextGuest(s)});
const count=(s,k,v=1)=>{s.n[k]=(s.n[k]??0)+v;};
export const GOALS=makeGoals([{t:'Placez-vous à l’accueil 🛎️ pour enregistrer un client',n:1,v:s=>s.n.in??0,r:40},{t:'Prenez du linge 🧺 et nettoyez les chambres 🧹',n:2,v:s=>s.n.clean??0,r:60},{t:'Touchez un emplacement vide et construisez une chambre',n:4,v:s=>s.rooms.filter(Boolean).length,r:80},
 {t:'Répondez aux demandes en chambre 🍽️ 🧺',n:3,v:s=>s.n.service??0,r:120},{t:'Recevez 25 clients',n:25,v:s=>s.served,r:250},{t:'Ouvrez 3 types de chambres différents',n:3,v:s=>new Set(s.rooms.filter(Boolean).map(r=>r.type)).size,r:300},{t:'Ouvrez le premier étage',n:1,v:s=>n(s,'floors'),r:600},
 {t:'Aménagez 12 chambres',n:12,v:s=>s.rooms.filter(Boolean).length,r:1500},{t:'Atteignez une réputation de ★ 4,5',n:45,v:s=>Math.floor(s.rep*10),r:3000},{t:'Ouvrez un deuxième hôtel (🏛️ QG, 🌍 Implantations)',n:1,v:s=>K.siteCount(s)>1?1:0,r:6000}]);
const room=(type,level=0)=>({type,level,st:'free',wear:0,g:null});
const newAuto=()=>({on:true,aim:'even',hand:{},no:{},why:{},t:0});
export function create(){const s=K.baseState(120,-1.5,6.6);s.rooms=Array(COLS*FLOORS).fill(null);s.rooms[1]=room('std');s.rooms[2]=room('std');s.rooms[3]=room('std');s.rates={std:1,fam:1,biz:1,duo:1,suite:1};s.auto=newAuto();s.guests=[];s.n={};s.spawn=4;s.why={full:0,wait:0,price:0};shop.fix(s);return s;}
export const openSlots=s=>COLS*(1+n(s,'floors')),built=s=>s.rooms.filter(Boolean).length;
const amen=(s,k)=>Math.log2(1+n(s,k));
export const fairPrice=(s,t)=>TYPES[t].price*(1+.07*n(s,'stand'))*(has(s,'breakfast')?1.1:1);
export const priceOf=(s,r)=>fairPrice(s,r.type)*(1+.12*r.level)*s.rates[r.type]*(regulated(s,r.type)?finesse(s):1);
// ---- Automatic rates (level « Régulation des tarifs ») ----
// Several times a day it looks at each kind of room it is in charge of: full, the rate goes up; empty or refused as too dear, it comes down.
// More checks a day means smaller steps; and an empty room nobody found too dear is never sold below its usual price.
// The aim sets how full the hotel must be. A rate the player moves by hand becomes manual again, for that kind of room only.
export const AIMS={fill:{name:'Remplir',lo:.8,hi:.97,step:.05,txt:'des tarifs doux : hôtel plein et clients contents'},even:{name:'Équilibre',lo:.6,hi:.85,step:.05,txt:'le meilleur compromis entre chambres pleines et tarifs'},high:{name:'Prix forts',lo:.4,hi:.65,step:.1,txt:'moins de clients, mais qui paient plus cher'}};
export const regulated=(s,t)=>n(s,'yield')>0&&s.auto.on&&!s.auto.hand[t];
export const finesse=s=>1+.02*Math.log2(1+n(s,'yield')),checksPerDay=s=>2+n(s,'yield');
function regulate(s,dt){if(!n(s,'yield')||!s.auto.on)return;s.auto.t-=dt;if(s.auto.t>0)return;s.auto.t=DAY/checksPerDay(s);const A=AIMS[s.auto.aim];
 for(const t of Object.keys(TYPES)){const no=s.auto.no[t]??0;s.auto.no[t]=0;if(!regulated(s,t)||!s.rooms.some(r=>r?.type===t))continue;const f=s.occ?.[t]??fill(s,t),d=no>=2&&f<A.hi||f<A.lo?-1:f>A.hi&&no<2?1:0;
  const v=clamp(Math.round((s.rates[t]+d*A.step*Math.min(1,5/checksPerDay(s))*Math.max(1,s.rates[t]*.6))*100)/100,d<0&&no<2?Math.min(1,s.rates[t]):.6,8);s.auto.why[t]=v===s.rates[t]?'':d>0?'tarif monté':no>=2?`tarif baissé, ${no} refus`:'tarif baissé';s.rates[t]=v;}}
export const weekday=s=>(s.day-1)%7;
export function mixOf(s,day=weekday(s)){const o={};for(const [k,G] of Object.entries(GUESTS))o[k]=G.mix*(DAYMIX[day][k]??1)*(EVENTS[s.event?.k]?.mix[k]??1)*(1+.1*n(s,G.care==='resto'?'resto':G.care))*(k==='vip'&&has(s,'guide')?2:1);return o;}
// More people want to come than the hotel can hold: the town sends at most ~4 guests a day and per room, but they accept to pay more (`appeal`).
const wanted=s=>{const m=mixOf(s),w=Object.values(m).reduce((a,b)=>a+b,0)/9.5;return 10*(built(s)/3)**.9*(1+.12*n(s,'mkt'))*(has(s,'ota')?1.35:1)*(.25+.25*s.rep)*w**.6*(s.share??1);};
export const arrivals=s=>soft(wanted(s),5*built(s)),appeal=s=>clamp((wanted(s)/Math.max(1,arrivals(s)))**.4,1,6);
const pick=o=>{let t=Object.values(o).reduce((a,b)=>a+b,0)*Math.random();for(const [k,v] of Object.entries(o))if((t-=v)<=0)return k;return Object.keys(o)[0];};
const lost=(s,g,why,r,txt)=>{s.today.lost++;s.why[why]=(s.why[why]??0)+1;if(r)K.review(s,g.icon,r,txt,why==='price'?.01:.03);g.st='out';g.mood='bad';g.path=[[DOOR.x,DOOR.z]];};
// The best room for a guest: the kind they like best, free and clean, at a price they accept.
export function bestRoom(s,g){const G=GUESTS[g.kind];let over=false;for(const t of G.likes){let b=-1;s.rooms.forEach((r,i)=>{if(!r||r.type!==t||r.st!=='free')return;if(s.rates[t]>g.budget){over=true;return;}if(b<0||r.level-noise(s,i,g)*3>s.rooms[b].level-noise(s,b,g)*3)b=i;});if(b>=0)return {i:b,rank:G.likes.indexOf(t)};}return {i:-1,over};}
const beside=i=>[i%COLS?i-1:-1,i%COLS<COLS-1?i+1:-1].filter(j=>j>=0);
export const noise=(s,i,g)=>has(s,'sound')?0:beside(i).filter(j=>{const o=s.guests.find(x=>x.room===j&&x.st==='in');return o&&(GUESTS[g.kind].noisy?!GUESTS[o.kind].noisy:GUESTS[o.kind].noisy);}).length?1:0;
function toRoom(g,i){const p=slotPos(i),f=Math.floor(i/COLS);g.path=f?[[LIFT,3],[LIFT,cor(f)],[p.x,cor(f)],[p.x,p.z+.5]]:[[p.x,cor(0)],[p.x,p.z+.5]];}
function leave(g){const f=laneOf(g.z);g.path=[[g.x,cor(f)],...(f?[[LIFT,cor(f)],[LIFT,3]]:[]),[DOOR.x,DOOR.z]];g.st='out';}
function dirty(s,i){const p=slotPos(i),r=s.rooms[i];r.st='dirty';r.g=null;W.add(s,{m:'clean',room:i,x:p.x,z:p.z+.6,w:NEED.clean*(r.type==='suite'?1.6:1),item:'linen',pri:1.2});
 if(r.wear>=1){r.st='broken';W.drop(s,j=>j.room===i);W.add(s,{m:'fix',room:i,x:p.x,z:p.z+.6,w:NEED.fix,pri:1.4});}}
// Who the desk can help now: the first in the queue it has not seen yet, or for whom a room has just come free.
export const nextGuest=s=>s.guests.filter(g=>g.st==='wait'&&g.q<8).sort((a,b)=>a.q-b.q).find(g=>{if(!g.asked)return true;const b=bestRoom(s,g);return b.i>=0||b.over;});
function done(s,j,by){
 if(j.m==='desk'){const g=nextGuest(s);count(s,'in');if(!g)return;const b=bestRoom(s,g);if(b.i<0){if(b.over){for(const t of GUESTS[g.kind].likes)if(s.rates[t]>g.budget)s.auto.no[t]=(s.auto.no[t]??0)+1;lost(s,g,'price',2.6,'tarifs trop élevés');popup(s,'💸 Trop cher !',DESK.x,DESK.z,'bad');}else g.asked=true;return;}
  const r=s.rooms[b.i];r.st='busy';r.g=g.id;Object.assign(g,{room:b.i,rank:b.rank,st:'go',paid:priceOf(s,r),stay:20+22*Math.random(),asks:0});g.waited=g.t;toRoom(g,b.i);return;}
 if(j.m==='clean'){const r=s.rooms[j.room];if(r?.st==='dirty'){r.st='free';count(s,'clean');}return;}
 if(j.m==='fix'){const r=s.rooms[j.room];count(s,'fix');if(r){r.wear=0;if(r.st==='broken')dirty(s,j.room);}const g=s.guests.find(g=>g.id===j.g);if(g){g.ask=null;g.joy=(g.joy??0)+.2;}return;}
 const g=s.guests.find(g=>g.id===j.g);count(s,'service');if(g){g.ask=null;g.joy=(g.joy??0)+.35;const tip=Math.round(g.paid*.06*10)/10;K.sell(s,tip,g.x,g.z,'pourboire');}}
function askFor(s,g){const p=slotPos(g.room),r=s.rooms[g.room],brk=Math.random()<.12+.35*r.wear,[icon,item,txt]=brk?['🔧',undefined,'panne jamais réparée']:ASKS[Math.random()<.6?0:1];g.ask={icon,txt,t:(has(s,'butler')?1.6:1)*(brk?46:36)};W.add(s,{m:brk?'fix':'service',g:g.id,room:g.room,x:p.x+.9,z:p.z+.9,w:brk?NEED.fix*.7:NEED.service,item,pri:g.kind==='vip'?3:2});}
// The stars of a stay, with the reason that weighed most: this is what the player reads in ⭐ Avis.
export function rate(s,g){const G=GUESTS[g.kind],r=s.rooms[g.room],P=[];const add=(v,t)=>P.push([v,t]);
 add(g.rank===0?.55:-.55*g.rank,g.rank===0?'la chambre qu’il me fallait':`pas de chambre « ${TYPES[G.likes[0]].name} » libre`);add(.14*r.level,'chambre superbe');add(Math.min(.8,.28*amen(s,G.care)),`${LEVELS[G.care].name} au top`);add(Math.min(.5,.1*amen(s,'stand')),'bel hôtel');
 add(g.waited>G.wait*.6?-.7:.1,g.waited>G.wait*.6?'trop d’attente à l’accueil':'accueil rapide');if(g.miss)add(-1.1*g.miss,g.missTxt);if(g.joy)add(Math.min(.8,g.joy),'service aux petits soins');if(g.noise)add(-.9,G.noisy?'voisins qui râlent contre les enfants':'voisins bruyants');
 const p=s.rates[r.type]/g.budget;add(p>.85?-.5:p<.6?.3:0,p>.85?'un peu cher':'bon rapport qualité-prix');add(r.wear>.6?-.5:0,'chambre fatiguée');
 const v=clamp(3.65+P.reduce((a,b)=>a+b[0],0),1,5),w=P.sort((a,b)=>v>=3.6?b[0]-a[0]:a[0]-b[0])[0];return {r:v,txt:w[1]};}
function checkout(s,g){const r=s.rooms[g.room],p=slotPos(g.room),v=rate(s,g);s.served++;s.today.served++;K.sell(s,g.paid+8*n(s,'resto'),p.x,p.z);K.review(s,GUESTS[g.kind].icon,v.r,v.txt,has(s,'guide')?.07:.05);g.mood=v.r>=4?'ok':v.r>=2.8?'warn':'bad';g.icon=v.r>=4?'😍':v.r>=2.8?'🙂':'😡';
 r.wear=Math.min(1,r.wear+(.1+.08*Math.random())*.92**n(s,'care'));W.drop(s,j=>j.g===g.id);dirty(s,g.room);g.ask=null;g.room=null;leave(g);}
const SPEED=3.4;
function stepGuests(s,dt){const line=s.guests.filter(g=>g.st==='wait').sort((a,b)=>a.id-b.id);line.forEach((g,i)=>{g.q=i;g.path=[[DESK.x+1.9+(i%7)*.95,DESK.z+.4+Math.floor(i/7)*1.1]];});
 if(line.length&&!W.has(s,j=>j.m==='desk')&&nextGuest(s))W.add(s,{m:'desk',x:DESK.x,z:DESK.z-1.3,w:NEED.desk,pri:2.5});
 for(const g of s.guests){g.t+=dt;if(g.path.length){const [x,z]=g.path[0],dx=x-g.x,dz=z-g.z,d=Math.hypot(dx,dz),st=SPEED*dt;if(d<=st){g.x=x;g.z=z;g.path.shift();}else{g.x+=dx/d*st;g.z+=dz/d*st;}}
  if(g.st==='wait'&&g.t>GUESTS[g.kind].wait*(g.asked?1.5:1)){lost(s,g,g.asked?'full':'wait',g.asked?0:1.8,'personne à l’accueil');popup(s,g.asked?'🚫 Complet':'😡 Trop long',DESK.x,DESK.z,'bad');}
  else if(g.st==='go'&&!g.path.length){g.st='in';g.left=g.stay;g.plan=Math.floor(GUESTS[g.kind].asks+Math.random());g.nextAsk=3+Math.random()*8;}
  else if(g.st==='in'){g.left-=dt;if(!g.noise&&noise(s,g.room,g)&&GUESTS[g.kind].noisy!==true)g.noise=1;
   if(g.ask){g.ask.t-=dt;if(g.ask.t<=0){g.miss=(g.miss??0)+1;g.missTxt=g.ask.txt;g.ask=null;W.drop(s,j=>j.g===g.id);popup(s,'😤 Demande oubliée',g.x,g.z,'bad');}}
   else if(g.plan>0&&(g.nextAsk-=dt)<=0&&g.left>8){g.plan--;g.nextAsk=6+Math.random()*8;askFor(s,g);}
   if(g.left<=0&&!g.ask)checkout(s,g);}}
 s.guests=s.guests.filter(g=>!(g.st==='out'&&!g.path.length));}
function spawn(s){const kind=pick(mixOf(s)),G=GUESTS[kind];s.guests.push({id:s.nextId++,kind,icon:G.icon,st:'wait',t:0,q:99,x:DOOR.x,z:DOOR.z,path:[],budget:G.budget*(.85+.35*Math.random())*appeal(s),room:null,ask:null});}
export const MACHINES={kiosk:'desk',cleaners:'clean',lift:'service',care:'fix'};
export function sim(s,dt){s.spawn-=dt*arrivals(s)/DAY;if(s.spawn<=0){s.spawn+=.5+Math.random();if(s.guests.filter(g=>g.st==='wait').length<14)spawn(s);else{s.today.lost++;s.why.wait++;}}
 stepGuests(s,dt);for(const [k,m] of Object.entries(MACHINES))if(n(s,k))W.machine(s,m,K.machineRate(n(s,k))*dt);shop.fees(s,dt);GOALS.step(s);}
// Filling of each kind of room: the figure that tells which rate to move.
export function fill(s,t){const R=s.rooms.filter(r=>r?.type===t);return R.length?R.filter(r=>r.st!=='free').length/R.length:0;}
function endDay(s){const L=K.closeDay(s,{rooms:built(s)});L.why={...s.why};s.why={full:0,wait:0,price:0};K.planEvents(s,EVENTS);return L;}
export function step(s,dt,inp={x:0,z:0}){if(s.replica)return;s.t+=dt;movePlayer(s,dt,inp,BOUNDS);W.player(s,dt);W.step(s,dt);sim(s,dt);const k=Math.min(1,dt/40);s.occ??={};for(const t of Object.keys(TYPES))s.occ[t]=(s.occ[t]??0)+(fill(s,t)-(s.occ[t]??0))*k;regulate(s,dt);tickClock(s,dt,endDay);stepPopups(s,dt);}
export function load(raw){const s=K.loadBase(raw,'hotel',create,shop),d=create();
 // The former pricing contract is now the first level of the automatic rates.
 if(raw?.modules?.yield&&!n(s,'yield'))s.levels.yield=1;{const a=s.auto??{};s.auto={...newAuto(),on:a.on!==false,aim:AIMS[a.aim]?a.aim:'even',hand:Object.fromEntries(Object.keys(TYPES).filter(t=>a.hand?.[t]).map(t=>[t,true])),t:Number.isFinite(a.t)?a.t:0};}
 s.rooms=Array.from({length:COLS*FLOORS},(_,i)=>{const r=s.rooms?.[i];return r&&TYPES[r.type]?{type:r.type,level:clamp(r.level|0,0,5),st:['free','dirty','broken','busy'].includes(r.st)?r.st:'free',wear:clamp(+r.wear||0,0,1),g:r.g??null}:null;});if(!built(s))s.rooms=d.rooms;
 s.rates={...d.rates,...(s.rates??{})};for(const t of Object.keys(s.rates))if(!TYPES[t]||!(s.rates[t]>0))s.rates[t]=1;s.n={...(s.n??{})};s.why={...d.why,...(s.why??{})};if(!Number.isFinite(s.spawn))s.spawn=4;
 s.guests=(Array.isArray(s.guests)?s.guests:[]).filter(g=>g&&GUESTS[g.kind]&&Array.isArray(g.path)&&Number.isFinite(g.x)&&Number.isFinite(g.z)&&(g.room==null||s.rooms[g.room]));K.fixEvents(s,EVENTS);W.fix(s);
 s.rooms.forEach((r,i)=>{if(!r)return;if(r.st==='busy'&&!s.guests.some(g=>g.id===r.g))r.st='free';if(r.st==='dirty'&&!W.has(s,j=>j.room===i&&j.m==='clean'))dirty(s,i);if(r.st==='broken'&&!W.has(s,j=>j.room===i&&j.m==='fix')){r.wear=1;dirty(s,i);}});return s;}
// ---- Orders of the player ----
export const buildCost=(s,i,t)=>Math.round(TYPES[t].build*(1+1.2*Math.floor(i/COLS))*1.12**Math.max(0,built(s)-3)/5)*5,renoCost=(s,r)=>Math.round(TYPES[r.type].build*.9*1.8**r.level/5)*5;
const renoAll=s=>s.rooms.map((r,i)=>({r,i})).filter(o=>o.r&&o.r.level<5).sort((a,b)=>renoCost(s,a.r)-renoCost(s,b.r));
export function act(s,o){const [k,a,b]=String(o).split(':');
 if(k==='rate'&&TYPES[a]){const v=clamp(Math.round((s.rates[a]+(b==='+'?.1:-.1))*10)/10,.6,8);if(v===s.rates[a])return false;s.rates[a]=v;if(n(s,'yield'))s.auto.hand[a]=true;return true;}
 if(k==='auto'){if(!n(s,'yield'))return false;const A=s.auto;if(AIMS[a]){A.aim=a;A.on=true;}else if(a==='off')A.on=false;else if(a==='all'){A.hand={};A.on=true;}else if(TYPES[a]){if(A.hand[a])delete A.hand[a];else A.hand[a]=true;}else return false;A.t=Math.min(A.t,3);return true;}
 const i=+a;if(k==='build'){if(!TYPES[b]||!(i>=0&&i<openSlots(s))||s.rooms[i])return false;const c=buildCost(s,i,b);if(s.money<c)return false;s.money-=c;s.rooms[i]=room(b);const p=slotPos(i);popup(s,`${TYPES[b].icon} Chambre ouverte`,p.x,p.z);return true;}
 if(k==='conv'){const r=s.rooms[i];if(!r||!TYPES[b]||r.type===b||r.st==='busy')return false;const c=Math.round(buildCost(s,i,b)*.7);if(s.money<c)return false;s.money-=c;s.rooms[i]={...r,type:b};return true;}
 if(k==='reno'){const r=s.rooms[i];if(!r||r.level>=5)return false;const c=renoCost(s,r);if(s.money<c)return false;s.money-=c;r.level++;r.wear=0;const p=slotPos(i);popup(s,'✨ Rénovée',p.x,p.z);return true;}
 if(k==='renoall'){let g=0;for(const x of renoAll(s)){const c=renoCost(s,x.r);if(s.money<c)break;s.money-=c;x.r.level++;x.r.wear=0;g++;}return g>0;}return false;}
export function tap(s,x,z){for(let i=0;i<openSlots(s);i++){const p=slotPos(i);if(Math.abs(x-p.x)<1.75&&Math.abs(z-p.z)<1.7)return 'r'+i;}return null;}
const ST={free:'Libre et propre',busy:'Occupée',dirty:'À nettoyer 🧹',broken:'En panne 🔧'};
export function card(s,t){const i=+String(t).slice(1),r=s.rooms[i];if(!(i>=0&&i<openSlots(s)))return null;const near=beside(i).map(j=>s.rooms[j]).filter(Boolean).map(r=>TYPES[r.type].icon).join(' ');
 if(!r)return {title:`Emplacement ${i+1}`,rows:[{icon:'🏗️',name:'Que construire ici ?',sub:near?`Voisines : ${near}. Les 🧸 familiales dérangent les autres.`:'Pas encore de voisine.'},...Object.entries(TYPES).map(([k,T])=>({icon:T.icon,name:T.name,sub:`${fmtM(fairPrice(s,k))} la nuit · pour ${Object.values(GUESTS).filter(g=>g.likes[0]===k).map(g=>g.icon).join(' ')}`,buttons:[{label:`Construire · ${fmtM(buildCost(s,i,k))}`,act:`build:${i}:${k}`,off:s.money<buildCost(s,i,k)}]}))]};
 const g=s.guests.find(g=>g.id===r.g);return {title:`Chambre ${i+1} · ${TYPES[r.type].name}`,rows:[{icon:TYPES[r.type].icon,name:ST[r.st],sub:g?`${GUESTS[g.kind].name}${g.ask?` : demande ${g.ask.icon} (${Math.ceil(g.ask.t)} s)`:g.left?` · part dans ${Math.ceil(g.left)} s`:''}`:`${fmtM(priceOf(s,r))} la nuit`,tone:r.st==='broken'||g?.ask?'warn':r.st==='dirty'?'warn':'ok',badges:['✨ '+r.level+'/5','usure '+K.pct(r.wear),...(near?['à côté : '+near]:[])]},
  {icon:'✨',name:'Rénover',sub:'Tarif +12 %, meilleurs avis, usure remise à zéro',buttons:[{label:r.level>=5?'Au maximum':`Rénover · ${fmtM(renoCost(s,r))}`,act:'reno:'+i,off:r.level>=5||s.money<renoCost(s,r)}]},
  {icon:'🔄',name:'Changer de type',sub:r.st==='busy'?'Attendez le départ du client':'70 % du prix d’une chambre neuve',buttons:Object.entries(TYPES).filter(([k])=>k!==r.type).map(([k,T])=>({label:`${T.icon} ${fmtM(Math.round(buildCost(s,i,k)*.7))}`,title:T.name,act:`conv:${i}:${k}`,off:r.st==='busy'||s.money<Math.round(buildCost(s,i,k)*.7)}))}]};}
// The automatic rates in the panel: bought and levelled right here, then an aim to choose.
function autoRows(s){const L=n(s,'yield'),u=shop.list(s).find(x=>x.id==='yield'),A=s.auto,buy={label:`${L?'Améliorer':'Installer'} · ${fmtM(u.price)}`,act:'shop:yield',off:!u.afford};
 if(!L)return [{group:'Régulation automatique'},{icon:'📈',name:'Laisser un logiciel régler les tarifs',sub:'Il suit le remplissage et les refus, et change chaque tarif plusieurs fois par jour.',buttons:[buy]}];
 return [{group:'Régulation automatique'},{icon:'📈',name:`Niveau ${L} · ${A.on?AIMS[A.aim].name:'arrêtée'}`,sub:A.on?`Vise ${AIMS[A.aim].txt}. ${checksPerDay(s)} réglages par jour, ventes +${((finesse(s)-1)*100).toFixed(1).replace('.',',')} %.`:'Vous réglez tous les tarifs à la main.',tone:A.on?'ok':'warn',buttons:[...Object.entries(AIMS).map(([k,a])=>({label:a.name,act:'auto:'+k,on:A.on&&A.aim===k})),{label:'Arrêter',act:'auto:off',on:!A.on},buy]}];}
export const PANELS=[{id:'rates',icon:'🏷️',label:'Tarifs',title:'Tarifs et calendrier',help:'Chaque clientèle a son budget. Montez le tarif quand un type de chambre est plein, baissez-le quand il reste vide, ou laissez la régulation s’en charger.',view:s=>{const m=mixOf(s),T=Object.values(m).reduce((a,b)=>a+b,0),w=weekday(s),m2=mixOf({...s,event:s.next?.day===s.day+1?{k:s.next.k}:null},(w+1)%7),T2=Object.values(m2).reduce((a,b)=>a+b,0),fmt=(m,T)=>Object.entries(m).sort((a,b)=>b[1]-a[1]).map(([k,v])=>`${GUESTS[k].icon} ${K.pct(v/T)}`),all=renoAll(s)[0];
   return [{icon:'📅',name:`${WEEK[w]} : ${fmtN(arrivals(s))} clients attendus`,sub:'Qui vient aujourd’hui',badges:fmt(m,T)},{icon:'🔮',name:WEEK[(w+1)%7]+' (demain)',sub:'Préparez les chambres et les tarifs',badges:fmt(m2,T2)},...K.eventRows(s,EVENTS),...autoRows(s),{group:'Tarifs par type de chambre'},
   ...Object.entries(TYPES).filter(([k])=>s.rooms.some(r=>r?.type===k)).map(([k,t])=>{const f=s.occ?.[k]??fill(s,k),q=s.rooms.filter(r=>r?.type===k).length;return {icon:t.icon,name:`${t.name} · ${fmtM(fairPrice(s,k)*s.rates[k])}`,sub:`${q} chambre${q>1?'s':''} · remplie${q>1?'s':''} à ${K.pct(f)}${regulated(s,k)?(s.auto.why[k]?' · '+s.auto.why[k]:' · tarif stable'):f>.85?' : montez le tarif':f<.4?' : baissez le tarif':''}`,bar:f,tone:f>.85?'warn':f<.4?'bad':'ok',buttons:[{label:'− 10 %',act:`rate:${k}:-`,off:s.rates[k]<=.6},{label:'+ 10 %',act:`rate:${k}:+`,off:s.rates[k]>=8},...(n(s,'yield')&&s.auto.on?[{label:'🤖 Auto',act:'auto:'+k,on:regulated(s,k),title:'Laisser la régulation régler ce tarif'}]:[])],badges:['tarif ×'+(+s.rates[k].toFixed(2)).toString().replace('.',',')]};}),
   {group:'Travaux'},{icon:'✨',name:'Rénover tout l’hôtel',sub:'Un niveau de plus à chaque chambre, les moins chères d’abord, selon la caisse',buttons:[{label:all?`Dès ${fmtM(renoCost(s,all.r))}`:'Tout est au maximum',act:'renoall',off:!all||s.money<renoCost(s,all.r)}]}];}},
 {id:'stars',icon:'⭐',label:'Avis',title:'Avis des clients',help:'La réputation suit ces notes : elle attire du monde et ouvre la chaîne d’hôtels.',view:s=>K.reviewRows(s)}];
export const hud=s=>[{id:'rooms',label:'Chambres occupées',value:`${s.rooms.filter(r=>r?.st==='busy').length} / ${built(s)}`,title:'Chambres louées en ce moment'},{id:'wait',label:'À l’accueil',value:String(s.guests.filter(g=>g.st==='wait').length),title:'Clients qui font la queue'},{id:'rep',label:'Réputation',value:K.starsOf(s.rep),title:'Moyenne des avis récents'},
 {id:'day',label:WEEK[weekday(s)],value:s.event?EVENTS[s.event.k].icon+' '+EVENTS[s.event.k].name:s.next?`${EVENTS[s.next.k].icon} J−${s.next.day-s.day}`:'Semaine normale',title:'Jour de la semaine et prochain événement'},{id:'net',label:'Hôtels',value:'×'+fmtN(K.siteCount(s)),title:'Taille de la chaîne'}];
export function hint(s){const r=K.refundHint(s);if(r)return r;const g=s.guests.find(g=>g.ask&&g.ask.t<14);if(g)return `${g.ask.icon} Chambre ${g.room+1} : demande urgente, plus que ${Math.ceil(g.ask.t)} s !`;const w=s.guests.find(g=>g.st==='wait'&&g.q===0);if(w?.asked)return `🚫 ${GUESTS[w.kind].name} attend une chambre ${TYPES[GUESTS[w.kind].likes[0]].icon} : nettoyez ou construisez.`;return GOALS.text(s)||(K.complaint(s)?`💬 Plainte fréquente : ${K.complaint(s)}`:'');}
// The rooms that can be sold now, by kind (diag.js).
export function diagnostics(s){const w=s.lastDay?.why??s.why,rows=Object.entries(TYPES).map(([t,T])=>[t,T,s.rooms.filter(r=>r?.type===t)]).filter(x=>x[2].length).map(([t,T,R])=>places(t,T.icon,`Chambres ${T.name.toLowerCase()}`,R.filter(r=>r.st==='free').length,R.filter(r=>r.st==='busy').length,R.filter(r=>r.st!=='free'&&r.st!=='busy').length,{out:'à remettre en état'}));
 return saleDiag(rows,[['Clients attendus / jour',fmtN(arrivals(s))],['Refus hier : complet',w.full],['Refus hier : attente',w.wait],['Refus hier : trop cher',w.price],['Réputation',K.starsOf(s.rep)]],'Il y a des chambres à vendre.');}
// Upgrade tiles on the floor (biz-tiles.js), next to what they improve.
export const TILES={kiosk:[-1.7,7.5],laundry:[-8.6,5.7],resto:[5.2,7.2],stand:[7.6,7.4],floors:[11,4.6],cleaners:[-11,7.7],lift:[4.4,4.9],care:[-4.1,7.5]};
export const GAME={id:'hotel',key:KEY,name:'HotelFront',tagline:'Hôtel',icon:'🏨',bg:'#e6dcef',floor:'#d9cfe4',wall:'#f8f4fb',fit:true,view:s=>({x0:-13,x1:12.6,z0:1.2-GAP*(1+n(s,'floors')),z1:8}),reach:24,missions:MISSIONS,stations:{},bounds:BOUNDS,dock:[-6,6.6],create,load,step,crew:W.crew,manage:W.crew.manage,assign:W.crew.assign,workload:W.crew.workload,pressure:W.pressure,backlog:W.waiting,
 upgrades:shop.list,buy:shop.buy,tiles:TILES,hud,hint,diagnostics,panels:PANELS,act,tap,card,dayLabel:'Jour',upgradesTitle:'🏨 Mon hôtel',upgradesHelp:'Bâtiment, services qui attirent chaque clientèle, machines qui remplacent les bras, contrats. Les chambres se construisent en touchant un emplacement.'};

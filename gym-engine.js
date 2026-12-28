// GymFront — a gym floor you equip machine by machine. Members of four profiles come at their own hours with a programme; they queue for the
// right machines, sweat on them and wear them out, then stay subscribed or leave. The evening rush is the real enemy: more machines, better
// zones, shorter sessions, or a cheaper off-peak pass. Pure JSON state, no DOM.
import {DAY,movePlayer,tickClock,stepPopups,popup,clamp,cost,soft} from './biz-core.js';
import {makeWorkers,makeGoals} from './biz-jobs.js';
import * as K from './biz-kit.js';
import {money as fmtM,num as fmtN} from './money.js';
import {places,saleDiag} from './diag.js';
import * as SPA from './gym-spa.js';
export const KEY='flux-gym-v1';
export const BOUNDS={x0:-12,x1:13,z0:-8,z1:7.6},COLS=5,ROWS=4,WIDE=8,BASE=COLS*ROWS,PITCH=2.75,DESK={x:3.6,z:5.2},DOOR={x:7,z:8.6},TOWEL={x:-11,z:5.2,icon:'🧴'};
// The floor plan: four rows of five machines, then rows of eight over the whole width, towards the back, without limit.
export const rowOf=i=>i<BASE?Math.floor(i/COLS):ROWS+Math.floor((i-BASE)/WIDE),colOf=i=>i<BASE?i%COLS:(i-BASE)%WIDE,wideOf=r=>r<ROWS?COLS:WIDE;
export const slotAt=(r,c)=>r<0||c<0||c>=wideOf(r)?-1:r<ROWS?r*COLS+c:BASE+(r-ROWS)*WIDE+c,rowZ=r=>1.85-PITCH*r;
export const slotPos=i=>({x:-9.9+3*colOf(i),z:rowZ(rowOf(i))});
export const rowsOf=s=>1+n(s,'area'),slotsIn=r=>r<=ROWS?COLS*r:BASE+WIDE*(r-ROWS);
// Where the room ends: always one row further than what is open, so that the next one can be seen and bought on the spot.
export const backOf=s=>rowZ(Math.max(ROWS,rowsOf(s)+1)-1)-1.6;
export const GROUPS={cardio:{name:'Cardio',icon:'❤️',c:'#e8483a'},force:{name:'Force',icon:'💪',c:'#4a90e8'},calm:{name:'Souplesse',icon:'🧘',c:'#3fbf9a'},fight:{name:'Combat',icon:'🥊',c:'#f2a33a'}};
export const GEAR={bike:{name:'Vélo',icon:'🚴',g:'cardio',cost:80},tread:{name:'Tapis de course',icon:'🏃',g:'cardio',cost:140,joy:.12},rower:{name:'Rameur',icon:'🚣',g:'cardio',cost:260,joy:.25},bench:{name:'Banc et haltères',icon:'🏋️',g:'force',cost:100},press:{name:'Presse à jambes',icon:'🦵',g:'force',cost:230,joy:.15},cage:{name:'Cage à squats',icon:'🗜️',g:'force',cost:420,joy:.3},mat:{name:'Tapis de sol',icon:'🧘',g:'calm',cost:60},bars:{name:'Espalier',icon:'🪜',g:'calm',cost:170,joy:.18},bag:{name:'Sac de frappe',icon:'🥊',g:'fight',cost:130},
 ellip:{name:'Vélo elliptique',icon:'🎿',g:'cardio',cost:190,joy:.18},cable:{name:'Poulies',icon:'🪢',g:'force',cost:320,joy:.22},pilates:{name:'Table de pilates',icon:'🤸',g:'calm',cost:300,joy:.28},dummy:{name:'Mannequin de frappe',icon:'🥋',g:'fight',cost:240,joy:.2}};
// hours: how much they come in the morning, at noon, in the afternoon, in the evening. plan: what they train.
export const PROFILES={run:{name:'Coureurs',icon:'🏃',c:'#e8483a',hours:[1.3,1,.4,1.6],plan:['cardio','cardio','calm']},lift:{name:'Musclés',icon:'💪',c:'#4a90e8',hours:[.4,1.2,.6,2.4],plan:['force','force','fight']},zen:{name:'Zen',icon:'🧘',c:'#3fbf9a',hours:[2,.6,1.1,.8],plan:['calm','cardio','calm'],quiet:true},fit:{name:'En forme',icon:'🔥',c:'#f2a33a',hours:[.8,1.4,.7,1.9],plan:['cardio','fight','force']}};
export const TIMES=[{name:'Matin',icon:'🌅',at:0},{name:'Midi',icon:'☀️',at:.27},{name:'Après-midi',icon:'🌤️',at:.5},{name:'Soir',icon:'🌙',at:.73}];
export const EVENTS={newyear:{name:'Bonnes résolutions',icon:'🎆',days:2,trial:2.6,txt:'Presque trois fois plus de visiteurs à l’essai pendant 2 jours : faites bonne impression.'},race:{name:'Marathon de la ville',icon:'🏅',days:2,visit:{run:2.2},txt:'Les 🏃 viennent deux fois plus : du cardio !'},heat:{name:'Canicule',icon:'🥵',days:2,sweat:2,txt:'Les machines se salissent deux fois plus vite.'}};
// The first rows set the pace of the beginning; behind them each row costs 5 % more than the last.
export const rowPrice=L=>L<ROWS-1?cost(700,4.5,L):Math.round(60000*1.05**(L-ROWS+1)/100)*100;
const LEVELS={area:{name:'Pousser les murs',icon:'📐',group:'Salle',desc:'Ouvre une rangée de plus : 5 emplacements, puis 8 dès la cinquième rangée. Sans limite.',base:700,growth:4.5,price:rowPrice},stand:{name:'Standing',icon:'✨',group:'Salle',desc:'Lumières, musique, vestiaires : abonnement accepté +7 % par niveau',base:240,growth:1.5},air:{name:'Ventilation',icon:'🌬️',group:'Salle',desc:'On supporte mieux l’affluence, avis un peu meilleurs',base:170,growth:1.5},
 mkt:{name:'Publicité locale',icon:'📣',group:'Salle',desc:'+12 % de visiteurs à l’essai par niveau',base:140,growth:1.5},bar:{name:'Bar à protéines',icon:'🥤',group:'Salle',desc:'+1,50 $ par visite et par niveau',base:200,growth:1.5},
 smart:{name:'Machines connectées',icon:'📟',group:'Automatisation',desc:'Séances 4 % plus courtes par niveau : chaque machine sert plus de monde',base:320,growth:1.55},gate:{name:'Tourniquets',icon:'🚪',group:'Automatisation',desc:'L’accueil se fait sans personne',base:240,growth:1.5},
 mist:{name:'Désinfection automatique',icon:'🫧',group:'Automatisation',desc:'Nettoie les machines sans personne',base:260,growth:1.5},iot:{name:'Capteurs de panne',icon:'🔧',group:'Automatisation',desc:'Répare avant la casse, et l’usure baisse de 8 % par niveau',base:300,growth:1.5},...SPA.LEVELS,net:K.netLevel()};
const OPTIONS={offpeak:{name:'Formule heures creuses',icon:'🕐',price:500,desc:'Un tiers des visites du soir passe l’après-midi'},app:{name:'Application de réservation',icon:'📱',price:900,desc:'Les membres attendent une machine 50 % plus longtemps sans râler'},floor:{name:'Sol anti-bruit',icon:'🔇',price:1200,desc:'La fonte ne gêne plus les 🧘'},corp:{name:'Accord entreprises',icon:'🏢',price:800,fee:45,desc:'+30 % de visiteurs à l’essai'},insta:{name:'Ambassadeurs',icon:'🤳',price:1100,fee:60,desc:'Chaque avis 4 étoiles et plus attire des essais : +25 %'}};
export const shop=K.makeShop(LEVELS,OPTIONS);const {n,has}=shop;
export const timeAt=c=>{const t=c/DAY;let p=0;TIMES.forEach((q,i)=>{if(t>=q.at)p=i;});return p;};
export const MISSIONS=[{id:'desk',label:'Accueil et inscriptions',icon:'🎫'},{id:'clean',label:'Nettoyer les machines',icon:'🧴'},{id:'fix',label:'Réparer les machines',icon:'🔧'},SPA.MISSION,{id:'rest',label:'Pause',icon:'💤'}];
export const W=makeWorkers({missions:MISSIONS,dock:[-3,6],sources:{spray:TOWEL},done});
export const total=s=>Object.values(s.club).reduce((a,b)=>a+b,0);
export const placed=s=>s.gear.filter(Boolean).length;
export const GOALS=makeGoals([{t:'Accueillez un visiteur à l’essai au comptoir 🎫',n:1,v:s=>s.n.desk??0,r:40},{t:'Touchez un emplacement vide et posez une machine',n:5,v:placed,r:60},{t:'Inscrivez vos premiers membres',n:14,v:s=>Math.floor(total(s)),r:80},{t:'Embauchez un robot dans 👥 Équipe',n:1,v:s=>s.helpers.length,r:120},{t:'Nettoyez 5 machines 🧴',n:5,v:s=>s.n.clean??0,r:100},
 {t:'Équipez les 4 zones ❤️ 💪 🧘 🥊',n:4,v:s=>new Set(s.gear.filter(Boolean).map(g=>GEAR[g.t].g)).size,r:200},{t:'Atteignez 50 membres',n:50,v:s=>Math.floor(total(s)),r:400},{t:'Passez une machine au niveau 3',n:3,v:s=>Math.max(...s.gear.map(g=>g?.level??0)),r:400},{t:'Poussez les murs',n:1,v:s=>n(s,'area'),r:600},{t:'Atteignez 150 membres',n:150,v:s=>Math.floor(total(s)),r:2000},{t:'Réputation ★ 4,5',n:45,v:s=>Math.floor(s.rep*10),r:2500},{t:'Ouvrez une deuxième salle (🏛️ QG, 🌍 Implantations)',n:1,v:s=>K.siteCount(s)>1?1:0,r:6000},
 {t:'Installez 30 machines (📐 Place)',n:30,v:placed,r:15000},{t:'Installez 60 machines',n:60,v:placed,r:60000},{t:'Installez 150 machines',n:150,v:placed,r:300000},{t:'Ouvrez trois bains dans 🧖 Spa',n:3,v:SPA.kinds,r:5000},{t:'Agrandissez le spa jusqu’à 100 places',n:100,v:SPA.seats,r:80000}]);
const machine=(t,level=0)=>({t,level,dirt:0,wear:0,st:'ok',by:null});
export function create(){const s=K.baseState(130,3.6,6.4);s.gear=Array(BASE).fill(null);s.gear[0]=machine('bike');s.gear[1]=machine('bike');s.gear[3]=machine('bench');s.gear[4]=machine('mat');s.fill='auto';s.club={run:3,lift:3,zen:2,fit:2};s.happy={run:3.4,lift:3.4,zen:3.4,fit:3.4};s.people=[];s.fee=1;s.n={};s.sp={v:2,t:1};s.gone=0;s.joined=0;s.spa=SPA.fresh();shop.fix(s);return s;}
export const openSlots=s=>slotsIn(rowsOf(s)),grow=s=>{while(s.gear.length<openSlots(s))s.gear.push(null);},count=(s,k)=>{s.n[k]=(s.n[k]??0)+1;};
const evt=s=>EVENTS[s.event?.k];
// A bigger gym is known further away, and can show more visitors around in a day.
const size=s=>Math.max(1,placed(s)/BASE);
const wanted=s=>9*size(s)**.8*(1+.12*n(s,'mkt'))*(has(s,'corp')?1.3:1)*(has(s,'insta')?1.25:1)*(.25+.25*s.rep)*(s.share??1);
const trialCap=s=>34*size(s);
export const trialsPerDay=s=>soft(wanted(s),trialCap(s))*(evt(s)?.trial??1),appeal=s=>clamp((wanted(s)/soft(wanted(s),trialCap(s)))**.55,1,9);
export const fairFee=s=>32*(1+.07*n(s,'stand'))*appeal(s)*SPA.feeMult(s),fee=s=>fairFee(s)*s.fee;
const hourly=(s,p,t)=>{const h=PROFILES[p].hours[t];return has(s,'offpeak')?(t===3?h*.67:t===2?h+PROFILES[p].hours[3]*.33:h):h;};
export const visitsPerDay=(s,p)=>s.club[p]*.5*(evt(s)?.visit?.[p]??1);
export const rush=(s,t)=>Object.keys(PROFILES).reduce((a,p)=>a+visitsPerDay(s,p)*hourly(s,p,t),0);
// A machine next to others of its zone makes a real training area; heavy iron or punching bags next to a mat disturb the quiet ones.
const beside=i=>{const r=rowOf(i),c=colOf(i);return [slotAt(r,c-1),slotAt(r,c+1),slotAt(r-1,c),slotAt(r+1,c)].filter(j=>j>=0);};
export const zoneOf=(s,i)=>{const g=GEAR[s.gear[i]?.t]?.g;return g?beside(i).filter(j=>GEAR[s.gear[j]?.t]?.g===g).length:0;};
export const noisy=(s,i)=>!has(s,'floor')&&GEAR[s.gear[i]?.t]?.g==='calm'&&beside(i).some(j=>['force','fight'].includes(GEAR[s.gear[j]?.t]?.g));
const useTime=s=>6.5/(1+.04*n(s,'smart')),patience=s=>9*(has(s,'app')?1.5:1)*(1+.03*n(s,'air'));
const pick=o=>{let t=Object.values(o).reduce((a,b)=>a+b,0)*Math.random();for(const [k,v] of Object.entries(o))if((t-=v)<=0)return k;return Object.keys(o)[0];};
function done(s,j){
 if(j.m==='desk'){const p=s.people.find(p=>p.id===j.p);count(s,'desk');if(!p)return;if(p.st==='door'){p.quick=p.t<9;p.st='next';return;}
  if(p.st==='sign'){const v=p.v,ok=Math.random()<clamp((v-2.4)/1.7,0,.97)*clamp(1.75-s.fee*.75,0.05,1.1);if(ok){s.club[p.prof]++;s.joined++;s.served++;popup(s,`🎉 +1 ${PROFILES[p.prof].icon}`,DESK.x,DESK.z,'money');K.sell(s,fee(s)*.5,DESK.x+1,DESK.z,'inscription');}else s.today.lost++;out(p,ok?'🎉':'👋',ok?'ok':'warn');}return;}
 if(j.m==='spa'){SPA.cleaned(s);count(s,'spa');return;}if(j.m==='clean'){const g=s.gear[j.g];if(g){g.dirt=0;count(s,'clean');}return;}if(j.m==='fix'){const g=s.gear[j.g];if(g){g.wear=0;g.st='ok';count(s,'fix');}}}
function out(p,icon,mood){p.st='out';p.icon=icon;p.mood=mood;p.to=[DOOR.x,DOOR.z];}
const say=(p,v,t)=>p.log.push([v,t]);
function finish(s,p){say(p,Math.min(.5,.12*Math.log2(1+n(s,'air')))+Math.min(.4,.08*Math.log2(1+n(s,'stand'))),'salle très agréable');SPA.word(s,p,say);if(s.fee>1.15)say(p,-.6*(s.fee-1)/.3,'abonnement trop cher');else if(s.fee<.9)say(p,.35,'bon prix');
 const v=clamp(3.65+p.log.reduce((a,b)=>a+b[0],0),1,5),w=p.log.slice().sort((a,b)=>v>=3.5?b[0]-a[0]:a[0]-b[0])[0];K.review(s,PROFILES[p.prof].icon,v,w?.[1]??'séance correcte',.03);p.v=v;s.today.served++;if(n(s,'bar'))K.sell(s,1.5*n(s,'bar')*(1+.07*n(s,'stand')),DOOR.x,DOOR.z-1.5,'🥤');
 if(p.trial){p.st='sign';p.t=0;return;}s.happy[p.prof]+=(v-s.happy[p.prof])*.12;out(p,v>=4?'😃':v>=2.8?'🙂':'😤',v>=4?'ok':v>=2.8?'warn':'bad');}
// The best free machine of a zone for someone standing at depth `z`: a kind not done yet, a good clean model, not at the other end of the room.
export const freeGear=(s,g,used,z=0)=>{let b=-1,bv=-1;s.gear.forEach((m,i)=>{if(!m||i>=openSlots(s)||GEAR[m.t].g!==g||m.st!=='ok'||m.by)return;const v=(used?.includes(m.t)?0:1)+.3*m.level-m.dirt+(GEAR[m.t].joy??0)*2+.1*zoneOf(s,i)-(noisy(s,i)?.6:0)-.03*Math.abs(slotPos(i).z-z);if(b<0||v>bv){bv=v;b=i;}});return b;};
function stepPeople(s,dt){const door=s.people.filter(p=>p.st==='door'||p.st==='sign').sort((a,b)=>(b.st==='sign')-(a.st==='sign')||a.id-b.id);door.forEach((p,i)=>{p.to=[DESK.x+(i%6)*.9-.4,DESK.z+1.5+Math.floor(i/6)*.8];if(i<2&&!W.has(s,j=>j.p===p.id))W.add(s,{m:'desk',p:p.id,x:DESK.x+(i?.8:-.4),z:DESK.z-.9,w:p.st==='sign'?3.6:1.5,pri:p.st==='sign'?2.6:2.1});});let wait=0;
 const open=openSlots(s),free={},have={};s.gear.forEach((m,i)=>{if(!m||i>=open)return;const g=GEAR[m.t].g;have[g]=true;if(m.st==='ok'&&!m.by)free[g]=(free[g]??0)+1;});
 // In a deep room people stride along: the way to the back must not eat up the session.
 const pace=3.4*clamp(1+.1*(rowsOf(s)-ROWS),1,3);
 for(const p of s.people){p.t+=dt;let near=true;if(p.to){const dx=p.to[0]-p.x,dz=p.to[1]-p.z,d=Math.hypot(dx,dz),st=pace*dt;if(d<=st){p.x=p.to[0];p.z=p.to[1];}else{p.x+=dx/d*st;p.z+=dz/d*st;near=false;}}
  if(p.st==='door'&&p.t>26){W.drop(s,j=>j.p===p.id);say(p,-1.8,'personne à l’accueil');s.today.lost++;p.trial=false;finish(s,p);}
  else if(p.st==='sign'&&p.t>22){W.drop(s,j=>j.p===p.id);s.today.lost++;out(p,'👋','bad');popup(s,'Inscription ratée',DESK.x,DESK.z,'bad');}
  else if(p.st==='next'){if(!p.steps.length){if(p.quick)say(p,.15,'accueil rapide');finish(s,p);continue;}const g=p.steps[0],i=free[g]>0?freeGear(s,g,p.used,p.z):-1;
   if(i>=0){const m=s.gear[i],q=slotPos(i);free[g]--;m.by=p.id;p.at=i;p.st='go';p.to=[q.x,q.z+.25];if(p.w>patience(s)*.6)say(p,-.5,`attente aux machines ${GROUPS[g].icon}`);p.w=0;}
   else{const none=!have[g];p.w=(p.w??0)+dt;wait++;p.to=p.z<rowZ(ROWS)+1.4?[p.x,rowZ(Math.round((1.85-p.z)/PITCH))+1.25]:[-9.6+((p.id*7)%11)*1.05,4.2+((p.id*5)%3)*.55];if(none||p.w>patience(s)){say(p,none?-.75:-.85,none?`aucune machine ${GROUPS[g].name.toLowerCase()} ${GROUPS[g].icon}`:`trop d’attente aux machines ${GROUPS[g].icon}`);p.steps.shift();p.w=0;}}}
  else if(p.st==='go'){if(!s.gear[p.at]||s.gear[p.at].by!==p.id){p.st='next';continue;}if(near){p.st='use';p.left=useTime(s);}}
  else if(p.st==='use'){const m=s.gear[p.at];if(!m||m.by!==p.id){p.st='next';p.steps.shift();continue;}if((p.left-=dt)<=0){m.by=null;const G=GEAR[m.t];free[G.g]=(free[G.g]??0)+1;say(p,.12+(G.joy??0)+.12*m.level+Math.min(.12,.05*zoneOf(s,p.at)),m.level>1?`${G.name} dernier cri`:zoneOf(s,p.at)>1?`vraie zone ${GROUPS[G.g].name.toLowerCase()}`:'bonne séance');if(m.dirt>.7)say(p,-.55,'machines pas nettoyées');if(PROFILES[p.prof].quiet&&noisy(s,p.at))say(p,-.6,'trop de bruit à côté des tapis');
    m.dirt=Math.min(1.5,m.dirt+.24*(evt(s)?.sweat??1));m.wear+=(.05+.04*Math.random())*.92**n(s,'iot')*.85**m.level;const q=slotPos(p.at);if(m.dirt>.6&&!W.has(s,j=>j.m==='clean'&&j.g===p.at))W.add(s,{m:'clean',g:p.at,x:q.x,z:q.z+1,w:2.4,item:'spray',pri:1});if(m.wear>=1){m.st='broken';free[G.g]--;popup(s,`🔧 ${G.name} en panne`,q.x,q.z,'bad');W.drop(s,j=>j.m==='fix'&&j.g===p.at);W.add(s,{m:'fix',g:p.at,x:q.x,z:q.z+1,w:7,pri:2});}
    (p.used??=[]).push(m.t);p.steps.shift();p.at=null;p.st='next';}}}
 s.waitN=(s.waitN??0)+(wait-(s.waitN??0))*Math.min(1,dt/6);s.people=s.people.filter(p=>!(p.st==='out'&&Math.hypot(p.x-DOOR.x,p.z-DOOR.z)<.2));}
function enter(s,prof,trial){const steps=PROFILES[prof].plan.slice();if(Math.random()<.5)steps.reverse();s.people.push({id:s.nextId++,prof,trial,st:'door',t:0,x:DOOR.x,z:DOOR.z,to:null,steps,log:[],w:0});}
// How many people the room holds: it follows the machines.
export const insideMax=s=>Math.round(34+1.6*Math.max(0,placed(s)-BASE));
export const MACHINES={gate:'desk',mist:'clean',iot:'fix',filter:'spa'};
export function sim(s,dt){const t=timeAt(s.clock),span=((TIMES[t+1]?.at??1)-TIMES[t].at)*4,max=insideMax(s);let inside=0;for(const p of s.people)if(p.st!=='out')inside++;
 s.sp.v-=dt*rush(s,t)/4.6/DAY*4;for(let k=0;s.sp.v<=0&&k<20;k++){s.sp.v+=.4+1.2*Math.random();const w={};for(const p of Object.keys(PROFILES))w[p]=visitsPerDay(s,p)*hourly(s,p,t);const p=pick(w);if(inside<max){inside++;enter(s,p,false);}else{s.today.lost++;s.happy[p]+=(1.4-s.happy[p])*.06;K.review(s,PROFILES[p].icon,1.4,'salle bondée',.02);}}
 s.sp.t-=dt*trialsPerDay(s)/DAY;for(let k=0;s.sp.t<=0&&k<20;k++){s.sp.t+=.5+Math.random();if(inside<max){inside++;enter(s,pick({run:1,lift:1,zen:.9,fit:1.1}),true);}else s.today.lost++;}
 stepPeople(s,dt);SPA.step(s,dt,Object.fromEntries(Object.keys(PROFILES).map(p=>[p,visitsPerDay(s,p)])),t,W);
 // Subscriptions come in through the day; unhappy members leave.
 const T=total(s);if(T>0)K.sell(s,T*fee(s)*dt/DAY);for(const p of Object.keys(PROFILES)){const c=clamp(.02+.13*(3.7-s.happy[p]),.012,.4)+Math.max(0,s.fee-1.2)*.12,x=s.club[p]*c*dt/DAY;s.club[p]=Math.max(0,s.club[p]-x);s.gone+=x;}
 for(const [k,m] of Object.entries(MACHINES))if(n(s,k))W.machine(s,m,K.machineRate(n(s,k))*dt);shop.fees(s,dt);GOALS.step(s);}
function endDay(s){const L=K.closeDay(s,{members:Math.round(total(s)),joined:s.joined,gone:Math.round(s.gone),own:Math.round(s.today.own??0)});SPA.endDay(s);s.joined=0;s.gone=0;K.planEvents(s,EVENTS);return L;}
export function step(s,dt,inp={x:0,z:0}){if(s.replica)return;grow(s);s.t+=dt;movePlayer(s,dt,inp,{...BOUNDS,z0:backOf(s)});W.player(s,dt);W.step(s,dt);sim(s,dt);tickClock(s,dt,endDay);stepPopups(s,dt);}
export function load(raw){const s=K.loadBase(raw,'gym',create,shop),d=create();SPA.load(s,raw);s.gear=Array.from({length:Math.max(BASE,openSlots(s))},(_,i)=>{const g=s.gear?.[i];return g&&GEAR[g.t]?{t:g.t,level:clamp(g.level|0,0,5),dirt:clamp(+g.dirt||0,0,1.5),wear:clamp(+g.wear||0,0,1),st:g.st==='broken'?'broken':'ok',by:g.by??null}:null;});if(!placed(s))d.gear.forEach((g,i)=>{s.gear[i]=g;});if(!FILLS[s.fill])s.fill='auto';
 const nums=(o,b,a,z)=>Object.fromEntries(Object.keys(PROFILES).map(k=>[k,Number.isFinite(o?.[k])?clamp(o[k],a,z):b[k]]));s.club=nums(s.club,d.club,0,1e6);s.happy=nums(s.happy,d.happy,1,5);s.fee=clamp(+s.fee||1,.6,2);s.n={...(s.n??{})};s.sp={...d.sp,...(s.sp??{})};for(const k of ['gone','joined'])if(!Number.isFinite(s[k]))s[k]=d[k];
 s.people=(Array.isArray(s.people)?s.people:[]).filter(p=>p&&PROFILES[p.prof]&&Array.isArray(p.steps)&&Array.isArray(p.log)&&Number.isFinite(p.x)&&Number.isFinite(p.z));for(const p of s.people)if(p.st==='class'){p.st='next';p.w=0;}for(const g of s.gear)if(g?.by&&!s.people.some(p=>p.id===g.by))g.by=null;K.fixEvents(s,EVENTS);W.fix(s);
 s.jobs=s.jobs.filter(j=>j.m==='desk'?s.people.some(p=>p.id===j.p):j.m==='spa'?SPA.seats(s)>0:s.gear[j.g]);s.gear.forEach((g,i)=>{const q=slotPos(i);if(g?.st==='broken'&&!W.has(s,j=>j.m==='fix'&&j.g===i))W.add(s,{m:'fix',g:i,x:q.x,z:q.z+1,w:7,pri:2});});
 // The classes are gone: what older saves had spent on them is paid back, once (these levels are not kept).
 let back=0;for(const [k,b] of [['studio',220],['screen',420]])for(let i=0;i<clamp(raw?.levels?.[k]|0,0,99);i++)back+=cost(b,1.5,i);if(back){s.money+=back;popup(s,`Cours supprimés : +${fmtM(back)} remboursés`,s.player.x,s.player.z,'money');}for(const k of ['timetable','lesson','taught'])delete s[k];return s;}
// ---- Orders of the player ----
// A machine costs 10 % more with each one already placed, up to twenty; after that the price climbs very gently, so that filling a hall stays worth it.
const gearPrice=(t,b)=>Math.round(GEAR[t].cost*1.1**clamp(b-4,0,BASE-4)*1.005**Math.max(0,b-BASE)/5)*5;
export const gearCost=(s,t)=>gearPrice(t,placed(s)),upCost=g=>Math.round(GEAR[g.t].cost*1.1*1.8**g.level/5)*5;
// What bulk orders put in the empty places: one zone, or what the members lack most.
export const FILLS={auto:{name:'Selon les membres',icon:'🎯'},...GROUPS};
const KINDS=Object.fromEntries(Object.keys(GROUPS).map(g=>[g,Object.keys(GEAR).filter(t=>GEAR[t].g===g)]));
export const emptySlots=s=>{const L=[];for(let i=0,e=openSlots(s);i<e;i++)if(!s.gear[i])L.push(i);return L;};
// The machines for these places: a whole zone per block of a row (two to four side by side), quiet mats away from iron and bags.
export function planFill(s,slots){const T={gear:s.gear.slice(),modules:s.modules,levels:s.levels},need={},have={},out=[];let b=placed(s),total=0;
 for(const [p,P] of Object.entries(PROFILES))for(const g of P.plan)need[g]=(need[g]??0)+5+s.club[p];for(const m of T.gear)if(m)have[GEAR[m.t].g]=(have[GEAR[m.t].g]??0)+1;
 const blocks=new Map();for(const i of slots){const r=rowOf(i),k=r+':'+Math.floor(colOf(i)/(r<ROWS?3:4));blocks.has(k)?blocks.get(k).push(i):blocks.set(k,[i]);}
 const clash=(L,g)=>has(s,'floor')?0:L.reduce((t,i)=>t+beside(i).filter(j=>{const o=GEAR[T.gear[j]?.t]?.g;return o&&(g==='calm'?o==='force'||o==='fight':g!=='cardio'&&o==='calm');}).length,0);
 const all=Object.values(need).reduce((a,c)=>a+c,0);
 for(const L of blocks.values()){const mean=all/Math.max(8,b),g=s.fill in GROUPS?s.fill:Object.keys(GROUPS).map(g=>[g,((have[g]??0)+L.length/2)*mean/need[g]+.25*clash(L,g)]).sort((a,c)=>a[1]-c[1])[0][0];
  for(const i of L){const t=KINDS[g][(have[g]??0)%KINDS[g].length],c=gearPrice(t,b++);T.gear[i]={t};have[g]=(have[g]??0)+1;total+=c;out.push({i,t,c});}}
 return {list:out,total};}
// `k` rows ready to train in: the walls, and a machine on every place.
export function rowsPlan(s,k){const r=rowsOf(s),L=[];let t=0;for(let i=0;i<k;i++)t+=rowPrice(r-1+i);for(let i=slotsIn(r);i<slotsIn(r+k);i++)L.push(i);const P=planFill(s,L);return {list:P.list,total:t+P.total};}
const upAll=s=>s.gear.filter(g=>g&&g.level<5).sort((a,b)=>upCost(a)-upCost(b));
export function act(s,o){const [k,a,b]=String(o).split(':'),i=+a;if(k==='put'){if(!GEAR[b]||!(i>=0&&i<openSlots(s))||s.gear[i])return false;const c=gearCost(s,b);if(s.money<c)return false;s.money-=c;s.gear[i]=machine(b);const q=slotPos(i);popup(s,`${GEAR[b].icon} ${GEAR[b].name}`,q.x,q.z);return true;}
 if(k==='up'){const g=s.gear[i];if(!g||g.level>=5||s.money<upCost(g))return false;s.money-=upCost(g);g.level++;g.wear=Math.min(g.wear,.2);const q=slotPos(i);popup(s,'✨ Modèle supérieur',q.x,q.z);return true;}
 if(k==='sell'){const g=s.gear[i];if(!g||placed(s)<=1)return false;s.money+=Math.round(GEAR[g.t].cost*.6);s.gear[i]=null;W.drop(s,j=>j.g===i);return true;}
 if(k==='upall'){let c=0;for(const g of upAll(s)){if(s.money<upCost(g))break;s.money-=upCost(g);g.level++;c++;}return c>0;}
 if(k==='fee'){const v=clamp(Math.round((s.fee+(a==='+'?.05:-.05))*100)/100,.6,2);if(v===s.fee)return false;s.fee=v;return true;}
 if(k==='fill'){if(!FILLS[a]||s.fill===a)return false;s.fill=a;return true;}
 // Every empty place (or the first `a`), as far as the money goes.
 if(k==='equip'){let c=0;const E=emptySlots(s);for(const q of planFill(s,a?E.slice(0,i):E).list){if(s.money<q.c)break;s.money-=q.c;s.gear[q.i]=machine(q.t);c++;}if(c)popup(s,`🏋️ ${c} machine${c>1?'s':''} posée${c>1?'s':''}`,s.player.x,s.player.z);return c>0;}
 if(k==='rows'){if(!Number.isInteger(i)||i<1||i>10)return false;const P=rowsPlan(s,i);if(s.money<P.total)return false;s.money-=P.total;s.levels.area=n(s,'area')+i;grow(s);for(const q of P.list)s.gear[q.i]=machine(q.t);popup(s,`📐 ${i>1?i+' rangées ouvertes':'Rangée ouverte'}`,s.player.x,s.player.z);return true;}
 if(k==='spa')return a==='buy'?SPA.BATHS[b]!=null&&shop.buy(s,b):SPA.act(s,a,b);
 if(k==='go'){s.player.x=a==='back'?-.9:0;s.player.z=a==='back'?rowZ(rowsOf(s)-1)+1.3:6.4;return true;}
 return false;}
export function tap(s,x,z){const r=Math.round((1.85-z)/PITCH),i=slotAt(r,Math.round((x+9.9)/3));if(i<0||i>=openSlots(s))return null;const p=slotPos(i);return Math.abs(x-p.x)<1.4&&Math.abs(z-p.z)<1.3?'g'+i:null;}
export function card(s,t){const i=+String(t).slice(1),g=s.gear[i];if(!(i>=0&&i<openSlots(s)))return null;const near=[...new Set(beside(i).map(j=>GEAR[s.gear[j]?.t]?.g).filter(Boolean))].map(g=>GROUPS[g].icon).join(' ');
 if(!g)return {title:`Emplacement ${i+1}`,rows:[{icon:'➕',name:'Quelle machine ici ?',sub:near?`Autour : ${near}. Regroupez une même zone ; pas de 💪 ni de 🥊 à côté des 🧘.`:'Regroupez les machines d’une même zone.'},...Object.entries(GEAR).map(([k,G])=>({icon:G.icon,name:G.name,sub:`${GROUPS[G.g].icon} ${GROUPS[G.g].name}`,buttons:[{label:`Poser · ${fmtM(gearCost(s,k))}`,act:`put:${i}:${k}`,off:s.money<gearCost(s,k)}]}))]};
 const G=GEAR[g.t];return {title:G.name,rows:[{icon:G.icon,name:g.st==='broken'?'En panne 🔧':g.by?'Utilisée':g.dirt>.6?'Libre, à nettoyer 🧴':'Libre',sub:noisy(s,i)?'🔊 Trop de bruit autour pour les 🧘':zoneOf(s,i)?`Zone ${GROUPS[G.g].name.toLowerCase()} : ${zoneOf(s,i)} voisine(s) du même type`:'Isolée : regroupez les machines semblables',tone:g.st==='broken'?'bad':g.dirt>.6||noisy(s,i)?'warn':'ok',badges:[GROUPS[G.g].icon+' '+GROUPS[G.g].name,'✨ '+g.level+'/5','usure '+K.pct(g.wear)]},
  {icon:'✨',name:'Modèle supérieur',sub:'Plus de plaisir, 15 % d’usure en moins',buttons:[{label:g.level>=5?'Au maximum':`Améliorer · ${fmtM(upCost(g))}`,act:'up:'+i,off:g.level>=5||s.money<upCost(g)},{label:`Revendre · ${fmtM(Math.round(G.cost*.6))}`,act:'sell:'+i,off:placed(s)<=1}]}]};}
export const PANELS=[{id:'club',icon:'👥',label:'Membres',title:'Membres et abonnement',help:'Chaque profil a ses heures et ses machines. Un membre content reste ; mécontent, il part dans le mois. Les visiteurs à l’essai s’inscrivent s’ils ont aimé leur séance.',view:s=>[...K.eventRows(s,EVENTS),{icon:'💳',name:`Abonnement : ${fmtM(fee(s))} par mois`,sub:s.fee>1.2?'Cher : les membres partent et les essais hésitent':s.fee<.85?'Très bon marché : la salle se remplit vite':'Dans la norme du quartier',tone:s.fee>1.2?'warn':'ok',badges:[`${Math.round(s.fee*100)} % du prix du quartier`],buttons:[{label:'− 5 %',act:'fee:-',off:s.fee<=.6},{label:'+ 5 %',act:'fee:+',off:s.fee>=2}]},
   ...Object.entries(PROFILES).map(([k,P])=>{const h=s.happy[k],b=P.hours.indexOf(Math.max(...P.hours));return {icon:P.icon,name:`${P.name} : ${Math.round(s.club[k])}`,sub:`Vient surtout : ${TIMES[b].name.toLowerCase()} · s’entraîne : ${[...new Set(P.plan)].map(g=>GROUPS[g].icon).join(' ')} · satisfaction ${h.toFixed(1).replace('.',',')}/5`,bar:(h-1)/4,tone:h>=3.7?'ok':h>=3?'warn':'bad'};}),
   {group:'Avis'},...K.reviewRows(s).slice(0,7)]},
 {id:'room',icon:'📐',label:'Place',title:'Place et machines',help:'Agrandissez sans limite. Une rangée clé en main arrive avec ses 8 machines ; la salle attire plus de monde à mesure qu’elle grandit. Pensez alors aux tourniquets, à la désinfection et aux capteurs de panne.',view:roomRows},
 {id:'spa',icon:'🧖',label:'Spa',title:'Spa',help:'Les membres y passent après leur séance et restent plus longtemps abonnés ; des visiteurs viennent pour lui seul. Chaque bain différent attire plus de monde. Choisissez qui entre et à quelle chaleur.',shift:true,view:s=>SPA.rows(s,shop)}];
function roomRows(s){const E=emptySlots(s),P=planFill(s,E),c=upAll(s)[0],R=rowsOf(s),many=s.people.filter(p=>p.st==='next'&&p.w>1);
 return [{group:'Agrandir'},{icon:FILLS[s.fill].icon,name:`Machines posées : ${FILLS[s.fill].name.toLowerCase()}`,sub:'Ce que les achats groupés installent.',buttons:Object.entries(FILLS).map(([k,F])=>({label:`${F.icon} ${k==='auto'?'Auto':F.name}`,act:'fill:'+k,on:s.fill===k}))},
  {icon:'🏗️',name:R<ROWS?'Rangée clé en main':'Rangée de 8, clé en main',sub:'L’agrandissement et ses machines, prêts à servir.',buttons:[1,5].map(k=>{const q=rowsPlan(s,k).total;return {label:`+ ${k} rangée${k>1?'s':''} · ${fmtM(q)}`,act:'rows:'+k,off:s.money<q};})},
  {icon:'➕',name:E.length?`Équiper ${E.length} emplacement${E.length>1?'s':''} vide${E.length>1?'s':''}`:'Aucun emplacement vide',sub:E.length?'D’un coup, selon la caisse. Touchez un emplacement pour choisir vous-même.':'Ajoutez une rangée pour poser d’autres machines.',buttons:E.length?[{label:fmtM(P.total),act:'equip',off:s.money<P.list[0].c}]:[]},
  {icon:'✨',name:'Améliorer toutes les machines',sub:'Les moins chères d’abord, selon la caisse',buttons:[{label:c?`Dès ${fmtM(upCost(c))}`:'Tout est au maximum',act:'upall',off:!c||s.money<upCost(c)}]},
  {group:`${R} rangée${R>1?'s':''} · ${placed(s)} machines`},...Object.entries(GROUPS).map(([g,G])=>{const L=s.gear.filter(m=>m&&GEAR[m.t].g===g),u=L.filter(m=>m.by).length,w=many.filter(p=>p.steps[0]===g).length,b=L.filter(m=>m.st!=='ok').length;return {icon:G.icon,name:`${G.name} : ${L.length} machine${L.length>1?'s':''}`,sub:[`${u} utilisée${u>1?'s':''}`,w?`${w} personne${w>1?'s':''} attend${w>1?'ent':''}`:'personne n’attend',...(b?[`${b} en panne`]:[])].join(' · '),bar:L.length?u/L.length:0,tone:!L.length||w>3?'bad':w?'warn':'ok'};}),
  ...(R>ROWS?[{icon:'🚶',name:'Se déplacer',sub:'La vue suit votre personnage.',buttons:[{label:'Aller au fond',act:'go:back'},{label:'À l’accueil',act:'go:desk'}]}]:[])];}
export const hud=s=>{const t=timeAt(s.clock);return [{id:'members',label:'Membres',value:fmtN(Math.round(total(s))),title:'Abonnés qui paient chaque mois'},{id:'in',label:`${TIMES[t].icon} ${TIMES[t].name}`,value:`${s.people.filter(p=>p.st!=='out').length} en salle`,title:'Personnes dans la salle'},{id:'wait',label:'Attendent',value:String(Math.round(s.waitN??0)),title:'Personnes qui attendent une machine'},{id:'rep',label:'Réputation',value:K.starsOf(s.rep),title:'Moyenne des avis récents'},
 {id:'net',label:s.event?EVENTS[s.event.k].name:s.next?`Dans ${s.next.day-s.day} j`:'Salles',value:s.event?EVENTS[s.event.k].icon:s.next?EVENTS[s.next.k].icon+' '+EVENTS[s.next.k].name:'×'+fmtN(K.siteCount(s)),title:'Événement, ou taille du réseau'}];};
export function hint(s){const r=K.refundHint(s);if(r)return r;const p=s.people.find(p=>p.st==='sign'&&p.t>8);if(p)return '🎫 Un visiteur veut s’inscrire : passez à l’accueil avant qu’il ne parte !';if((s.waitN??0)>5&&s.served>60)return emptySlots(s).length?'⏳ On attend aux machines : équipez les emplacements vides dans 📐 Place':'⏳ On attend aux machines : ajoutez une rangée dans 📐 Place';return GOALS.text(s)||(K.complaint(s)?`💬 Plainte fréquente : ${K.complaint(s)}`:'');}
// The machines free for the members now, by zone, (diag.js).
export function diagnostics(s){const rows=Object.entries(GROUPS).map(([g,G])=>{const R=s.gear.filter(m=>m&&GEAR[m.t].g===g),out=R.filter(m=>m.st!=='ok').length,used=R.filter(m=>m.st==='ok'&&m.by).length;return places(g,G.icon,`Appareils ${G.name.toLowerCase()}`,R.length-out-used,used,out,{sold:'prise',out:'à l’arrêt'});}).concat(SPA.diagRow(s));
 return saleDiag(rows,[['Membres',fmtN(Math.round(total(s)))],['Essais / mois',fmtN(trialsPerDay(s))],['Inscrits hier',s.lastDay?.joined??0],['Partis hier',s.lastDay?.gone??0],['Heure de pointe',TIMES.map((q,i)=>[rush(s,i),q.name]).sort((a,b)=>b[0]-a[0])[0][1]]],'Chaque zone a des appareils libres.');}
// Upgrade tiles on the floor (biz-tiles.js).
export const TILES={smart:[5.9,1],stand:[8,1],area:s=>{const p=slotPos(openSlots(s)+2);return [p.x,p.z];},air:[10.1,1],gate:[5.9,3.2],mist:[8,3.2],iot:[10.1,3.2],bar:[10.3,5.4],...SPA.tiles};
export const gear=()=>['smart','iot','mist'];
// The part of the room the camera frames: all of it up to five rows, then the rows around the director.
const DEEP=BOUNDS.z1-rowZ(ROWS)+1.6,view=s=>{const z0=backOf(s),z1=clamp(s.player.z+8,Math.min(BOUNDS.z1,z0+DEEP),BOUNDS.z1);return {x0:BOUNDS.x0,x1:BOUNDS.x1,z0:Math.max(z0,z1-DEEP),z1};};
// What a managing director does here: machines on the empty places first, more walls only when the room is full.
const wish=s=>{const E=emptySlots(s);return E.length?{hold:['area'],more:[{p:planFill(s,E.slice(0,1)).total,cmd:['equip:1'],t:'🏋️ Une machine de plus'}]}:null;};
export const GAME={id:'gym',key:KEY,name:'GymFront',tagline:'Salle de sport',icon:'🏋️',bg:'#d3e7dc',floor:'#c4cfd4',wall:'#f2f7f4',wall2:'#dfe9e4',fit:true,back:backOf,view,wish,reach:20,missions:MISSIONS,stations:{},bounds:BOUNDS,dock:[-3,6],create,load,step,crew:W.crew,manage:W.crew.manage,assign:W.crew.assign,workload:W.crew.workload,pressure:W.pressure,backlog:W.waiting,
 upgrades:shop.list,buy:(s,id)=>{const ok=shop.buy(s,id);if(ok)grow(s);return ok;},tiles:TILES,gear,hud,hint,diagnostics,panels:PANELS,act,tap,card,dayLabel:'Mois',upgradesTitle:'🏋️ Ma salle',upgradesHelp:'Salle, services, machines qui remplacent les bras, contrats. Les appareils se posent en touchant un emplacement.'};

// MarketFront — a production line business built from a description (logistics, bakery, hotel, gym, building works…).
// Orders come in (demand: marketing, reputation, events), go through the stations of the line one after the other (the director, robots and
// machines work there), and are paid at the end of the line — or, for a subscription business, become members who pay every day. A care
// station (customer service, cleaning, after-sales) answers the complaints; unanswered ones fade and hurt the reputation. Pure JSON state;
// the crew, the clock and the director come from biz-core.js, like SaaSFront and TubeFront. Same realistic ceilings: a market that saturates
// (`market` orders a day at most, or members) and at most `revCap` $ earned a day.
//
// cfg: {id,key,name,icon,tagline,bg,dayLabel?,unit:[one,many,feminine?],orders:[one,many,feminine?],price,work:[per stage],stages:[{id,label,icon,mission}],
//       care:{id,label,icon,mission,what},levels:{id:{name,icon,desc,base,growth,fx}},modules:{id:{name,icon,price,desc,fx}},
//       partners:{id:{name,icon,setup,fee,feeLabel,commission?,desc,fx}},events:[{name,mult}],tiers:[[threshold,name]],
//       recurring?:{fee,churn} (members pay `fee` a day each), market,revCap,demand0,complaint,start}
// fx: {demand,price,quality,care,speed:{stageId|'all':x},churn} — per level (×(1+x·n)) or once (module, partner: ×(1+x)).
import {DAY,makeCrew,movePlayer,playerWork,tickClock,stepPopups,popup,clamp,cost,AUTO_NAMES,UPG,HIRE,speedOf,PLAYER_WORK,soft,earn} from './biz-core.js';
import {money as fmtM,num as fmtN} from './money.js';
export {DAY,AUTO_NAMES,UPG,HIRE,speedOf};
// The room is the same for every line: four stations along the walls and the care corner (see the decor).
const SPOTS=[[-7,-3.4],[-1.2,-4.4],[5.2,-3.6],[7.4,3.2]],CARE_SPOT=[-6.6,3.2];
export const BOUNDS={x0:-10.5,x1:10.5,z0:-7.2,z1:7.2},DOCK=[0,5.2];
const CARE_WORK=6,GHOST_LIFE=DAY*1.5;
// A machine does the work of its station alone; each level adds a little more than the last (so late levels still matter).
export const machineRate=L=>L>0?.6*L*1.035**L:0;
export function makeLine(cfg){
 const fe=w=>w?.[2]?'e':'',n=cfg.stages.length,ST=cfg.stages,W=cfg.work,ids=ST.map(x=>x.id),C=cfg.care,rec=cfg.recurring;
 const MISSIONS=[...ST.map(x=>({id:x.id,label:x.mission,icon:x.icon})),{id:C.id,label:C.mission,icon:C.icon},{id:'rest',label:'Pause',icon:'💤'}];
 const STATIONS={};ST.forEach((x,i)=>STATIONS[x.id]={x:SPOTS[i][0],z:SPOTS[i][1],label:x.label,icon:x.icon});STATIONS[C.id]={x:CARE_SPOT[0],z:CARE_SPOT[1],label:C.label,icon:C.icon};
 // Levels: the trade's own ones, then the line's automation (queues, one machine per station, the care machine).
 const MACH={};ST.forEach((x,i)=>MACH['m'+i]={loop:x.id});MACH.mCare={loop:C.id};
 const LEVELS={...cfg.levels,queue:{name:'Files d’attente',icon:'🗄️',group:'Automatisation de la chaîne',desc:'+2 places dans chaque file entre deux postes : la chaîne ne cale plus',base:200,growth:1.5}};
 ST.forEach((x,i)=>LEVELS['m'+i]={name:x.machine??`Machine : ${x.label}`,icon:x.icon,group:'Automatisation de la chaîne',desc:`Tient le poste ${x.icon} ${x.label} sans personne : ~0,6 unité de travail par seconde au niveau 1, un peu plus à chaque niveau`,base:240+60*i,growth:1.5});
 LEVELS.mCare={name:C.machine??`Automate : ${C.label}`,icon:C.icon,group:'Automatisation de la chaîne',desc:`${C.what} sans personne : ~0,6 unité par seconde au niveau 1, un peu plus à chaque niveau`,base:220,growth:1.5};
 const MODULES=cfg.modules??{},PARTNERS=cfg.partners??{},TIERS=cfg.tiers;
 const qcap=s=>4+2*(s.levels.queue|0),maxWait=s=>8+3*qcap(s);
 // Multipliers: levels add up per level, formats and partners once.
 function mult(s,key,stage){let m=1;const v=fx=>{const x=fx?.[key];return key==='speed'?(x?.[stage]??0)+(x?.all??0):x??0;};
  for(const [k,Lv] of Object.entries(cfg.levels))m*=1+v(Lv.fx)*(s.levels[k]|0);
  for(const [k,M] of Object.entries(MODULES))if(s.modules[k])m*=1+v(M.fx);for(const [k,P] of Object.entries(PARTNERS))if(s.partners[k])m*=1+v(P.fx);return Math.max(.05,m);}
 const quality=s=>mult(s,'quality');
 const carePenalty=s=>clamp((s.ghost??0)/CARE_WORK*.01,0,.6);
 const lostPenalty=s=>clamp((s.lostRecent??0)/(demandRaw(s)+5),0,1);
 // Demand of a day: grows with marketing (a little faster at each level), the reputation, an event; the market saturates (soft).
 const demandRaw=s=>cfg.demand0*mult(s,'demand')*1.045**(s.levels.mkt|0)*(.4+.2*s.rep)*(s.event?.t>0?s.event.mult:1)*(s.share??1);
 const demandPerDay=s=>soft(demandRaw(s),cfg.market)*(rec?Math.max(0,1-s.members/cfg.market):1);
 const unitPrice=s=>cfg.price*mult(s,'price')*(.75+.07*s.rep)*Math.min(1.6,.85+.15*quality(s));
 const commission=s=>Object.entries(PARTNERS).reduce((t,[k,P])=>t+(s.partners[k]?P.commission??0:0),0);
 function create(){const s={schema:1,money:cfg.start??80,day:1,clock:0,report:0,t:0,player:{x:0,z:5.2,heading:0,moving:false,working:null},helpers:[],nextId:1,popups:[],
  orders:2,q:ST.map(()=>0),p:ST.map(()=>0),served:0,members:0,rep:3,care:0,ghost:0,lostRecent:0,event:null,levels:{},modules:{},partners:{},lastDay:null,today:{revenue:0,served:0,lost:0,fees:0}};
  for(const k of Object.keys(LEVELS))s.levels[k]=0;return s;}
 const input=(s,i)=>i===0?s.orders:s.q[i-1],room=(s,i)=>i===n-1||s.q[i]<qcap(s);
 function sell(s){s.served++;s.today.served++;
  if(rec){const r=Math.max(0,1-s.members/cfg.market);s.members+=r;if(r>0&&Math.random()<.25)popup(s,`🎉 Nouvel ${cfg.unit[0]}`,STATIONS[ids[n-1]].x,STATIONS[ids[n-1]].z,'money');}
  else{let v=earn(s,unitPrice(s),cfg.revCap);const c=v*commission(s);v-=c;s.money+=v;s.today.revenue+=v;s.today.fees+=c;if(Math.random()<.3)popup(s,`+${fmtM(v)}`,STATIONS[ids[n-1]].x,STATIONS[ids[n-1]].z,'money');}
  s.care+=CARE_WORK*cfg.complaint/Math.sqrt(quality(s));}
 // Work: each station takes work units and returns how many it used. A station works only with something to work on and room for the result.
 function work(s,loop,units){
  if(loop===C.id){const k=mult(s,'care'),used=Math.min(units*k,s.care);s.care-=used;return used/k;}
  const i=ids.indexOf(loop);if(i<0||input(s,i)<1||!room(s,i))return 0;
  s.p[i]+=units*mult(s,'speed',loop);let guard=0;
  while(s.p[i]>=W[i]&&input(s,i)>=1&&room(s,i)&&guard++<1e4){s.p[i]-=W[i];if(i===0)s.orders--;else s.q[i-1]--;if(i<n-1)s.q[i]++;else sell(s);}
  if(input(s,i)<1||!room(s,i))s.p[i]=Math.min(s.p[i],W[i]);return units;}
 const backlog=(s,loop)=>loop===C.id?s.care:(i=>i<0?0:input(s,i)>=1&&room(s,i)?input(s,i):0)(ids.indexOf(loop));
 const pressure=(s,loop)=>{if(loop===C.id)return s.care/(CARE_WORK*8);const i=ids.indexOf(loop);if(i<0||!room(s,i))return 0;return i===0?clamp(s.orders/maxWait(s)*1.2,0,1.2):s.q[i-1]/qcap(s);};
 function mostNeeded(s,h){let best=ids[0],bv=-1;for(const m of MISSIONS){if(m.id==='rest')continue;const k=s.helpers.filter(o=>o!==h&&o.loop===m.id).length,v=pressure(s,m.id)/(1+.6*k);if(v>bv){bv=v;best=m.id;}}return best;}
 const crew=makeCrew({missions:MISSIONS,stations:STATIONS,dock:DOCK,work,backlog,pressure,mostNeeded});
 function sim(s,dt){
  // Orders come in; past the waiting room they leave, and the reputation suffers.
  s.orders+=demandPerDay(s)/DAY*dt;if(s.orders>maxWait(s)){const lost=s.orders-maxWait(s);s.orders=maxWait(s);s.lostRecent=(s.lostRecent??0)+lost;s.today.lost+=lost;}
  s.lostRecent*=Math.exp(-dt/DAY);
  for(const [k,M] of Object.entries(MACH)){const L=s.levels[k]|0;if(L>0)work(s,M.loop,machineRate(L)*dt);}
  {const lost=s.care*dt/(DAY*1.2);s.care-=lost;s.ghost=(s.ghost??0)*Math.max(0,1-dt/GHOST_LIFE)+lost;}
  const target=clamp(2.7+1.1*Math.log2(quality(s))-1.6*lostPenalty(s)-3*carePenalty(s),1,5);s.rep+=(target-s.rep)*Math.min(1,dt/(DAY*1.5));
  if(rec){let v=earn(s,s.members*rec.fee*mult(s,'price')*(.75+.07*s.rep)/DAY*dt,cfg.revCap);const c=v*commission(s);v-=c;s.money+=v;s.today.revenue+=v;s.today.fees+=c;
   const churn=rec.churn*(1+4*carePenalty(s))/mult(s,'churn');s.members=Math.max(0,s.members-s.members*churn*dt/DAY);
   s.care+=s.members*cfg.complaint*.02*CARE_WORK*dt/DAY/Math.sqrt(quality(s));}
  for(const [k,P] of Object.entries(PARTNERS))if(s.partners[k]&&P.fee){const f=Math.min(Math.max(0,s.money),P.fee*(s.proc?.services??1)*dt/DAY);s.money-=f;s.today.fees+=f;}
  if(s.event){s.event.t-=dt;if(s.event.t<=0)s.event=null;}}
 function endDay(s){const T=s.today,r={revenue:Math.round(T.revenue),served:Math.round(T.served),lost:Math.round(T.lost),fees:Math.round(T.fees),rep:+s.rep.toFixed(2),members:Math.round(s.members),sat:Math.round(T.sat??0)};
  s.today={revenue:0,served:0,lost:0,fees:0};
  if(!s.event&&cfg.events?.length&&Math.random()<.5){const e=cfg.events[Math.floor(Math.random()*cfg.events.length)];s.event={name:e.name,mult:e.mult,t:DAY*1.5};popup(s,`📈 ${e.name} : demande ×${e.mult}`,0,0,'money');}return r;}
 function step(s,dt,inp={x:0,z:0}){if(s.replica)return;s.t+=dt;movePlayer(s,dt,inp,BOUNDS);crew.step(s,dt);playerWork(s,dt,STATIONS,(st,id,u)=>work(st,id,u));sim(s,dt);tickClock(s,dt,endDay);stepPopups(s,dt);}
 function load(raw){const d=create(),s={...d,...(raw&&typeof raw==='object'?raw:{})};s.player={...d.player,...(raw?.player??{})};s.levels={...d.levels,...(raw?.levels??{})};s.today={...d.today,...(raw?.today??{})};
  for(const k of ['money','orders','served','members','rep','care','ghost','lostRecent'])if(!Number.isFinite(s[k]))s[k]=d[k];s.members=clamp(s.members,0,cfg.market);s.rep=clamp(s.rep,1,5);
  s.q=ST.map((_,i)=>Math.max(0,+raw?.q?.[i]||0));s.p=ST.map((_,i)=>Math.max(0,+raw?.p?.[i]||0));s.helpers=Array.isArray(s.helpers)?s.helpers:[];s.popups=[];
  s.nextId=Math.max(s.nextId||1,1+Math.max(0,...s.helpers.map(h=>h.id|0)));for(const k of Object.keys(LEVELS))s.levels[k]=clamp(s.levels[k]|0,0,999);for(const k of Object.keys(s.levels))if(!LEVELS[k])delete s.levels[k];
  s.modules={...(raw?.modules??{})};for(const k of Object.keys(s.modules))if(!MODULES[k]||!s.modules[k])delete s.modules[k];s.partners={...(raw?.partners??{})};for(const k of Object.keys(s.partners))if(!PARTNERS[k]||!s.partners[k])delete s.partners[k];
  if(s.event&&!(s.event.t>0))s.event=null;return crew.fix(s);}
 function upgrades(s){const out=Object.entries(LEVELS).sort((x,y)=>(x[1].group?1:0)-(y[1].group?1:0)).map(([id,Lv])=>{const k=s.levels[id]|0,price=cost(Lv.base,Lv.growth,k);return {id,group:Lv.group??cfg.levelsGroup??'Équipement',name:Lv.name,icon:Lv.icon,desc:Lv.desc,level:k,price,why:'',afford:s.money>=price,priceAt:j=>cost(Lv.base,Lv.growth,k+j)};});
  for(const [id,M] of Object.entries(MODULES)){const own=!!s.modules[id];out.push({id:'mod:'+id,group:cfg.modulesGroup??'Services',name:M.name,icon:M.icon,desc:M.desc,level:own?1:0,max:1,price:own?null:M.price,why:own?'En place':'',afford:!own&&s.money>=M.price,owned:own});}
  for(const [id,P] of Object.entries(PARTNERS)){const own=!!s.partners[id];out.push({id:'par:'+id,group:'Partenaires (contrats)',name:P.name,icon:P.icon,desc:`${P.desc} · coût : ${P.feeLabel}`,level:own?1:0,max:1,price:own?null:P.setup,why:own?'Contrat actif':'',afford:!own&&s.money>=P.setup,owned:own,cancel:own?'stop:'+id:null,priceLabel:own?null:`Signer · ${P.setup} $`});}
  return out;}
 function buy(s,id){if(id.startsWith('stop:')){const k=id.slice(5);if(!s.partners[k])return false;delete s.partners[k];popup(s,`${PARTNERS[k].icon} Contrat résilié`,s.player.x,s.player.z,'bad');return true;}
  const u=upgrades(s).find(x=>x.id===id);if(!u||u.price==null||s.money<u.price)return false;s.money-=u.price;
  if(id.startsWith('mod:'))s.modules[id.slice(4)]=true;else if(id.startsWith('par:'))s.partners[id.slice(4)]=true;else s.levels[id]++;popup(s,`${u.icon} ${u.name} ${id.startsWith('mod:')?'en place':id.startsWith('par:')?'signé':'+1'}`,s.player.x,s.player.z,'info');return true;}
 const size=s=>rec?s.members:s.served,tierOf=s=>{let t=0;TIERS.forEach(([th],i)=>{if(size(s)>=th)t=i;});return t;};
 const stars=s=>'★ '+s.rep.toFixed(1);
 const hud=s=>[{id:'demand',label:'Demande / jour',value:fmtN(demandPerDay(s)),title:`${cfg.orders[1]} qui arrivent par jour (marketing, réputation, événement ; le marché sature)`},
  {id:'wait',label:'En attente',value:fmtN(Math.floor(s.orders)),title:`${cfg.orders[1]} qui attendent le premier poste ; au-delà de ${maxWait(s)}, ${cfg.orders[2]?'elles':'ils'} partent ailleurs`},
  {id:'rep',label:'Réputation',value:stars(s),title:'Qualité, clients perdus et réclamations sans réponse la font bouger'},
  {id:'size',label:rec?cfg.unit[1][0].toUpperCase()+cfg.unit[1].slice(1):'Total',value:fmtN(Math.floor(size(s))),title:rec?`${cfg.unit[1]} qui paient chaque jour`:`${cfg.unit[1]} vendu${fe(cfg.unit)}s depuis le début`},
  {id:'tier',label:TIERS[tierOf(s)][1],value:s.event?.t>0?`${s.event.name} ×${s.event.mult}`:Object.keys(s.modules).length+Object.keys(s.partners).length+' options',title:'Taille de l’entreprise, événement en cours ou options en place'}];
 function hint(s){if(!s.served&&s.orders>=1)return `Placez-vous sur ${ST[0].icon} ${ST[0].label}, puis suivez la chaîne jusqu’à ${ST[n-1].icon} ${ST[n-1].label}.`;
  if(s.care/CARE_WORK>6)return `${C.icon} Les réclamations s’accumulent : la réputation baisse, passez à ${C.label}.`;if(s.orders>=maxWait(s)*.8)return `⏳ Les ${cfg.orders[1]} débordent : renforcez ${ST[0].icon} ${ST[0].label}.`;
  if(s.event?.t>0)return `📈 ${s.event.name} : la demande grimpe, profitez-en.`;if(!s.helpers.length)return 'Embauchez un robot dans 🤖 Équipe : il tient un poste de la chaîne à votre place.';return 'Surveillez la charge de chaque poste dans 🤖 Équipe et le goulot dans 🩺 Diagnostic.';}
 const reportLines=s=>s.lastDay?[['Recettes',fmtM(s.lastDay.revenue)],[cfg.unit[1][0].toUpperCase()+cfg.unit[1].slice(1)+(rec?` gagné${fe(cfg.unit)}s`:` vendu${fe(cfg.unit)}s`),fmtN(s.lastDay.served)],...(s.lastDay.lost>0?[[`${cfg.orders[1][0].toUpperCase()+cfg.orders[1].slice(1)} perdu${fe(cfg.orders)}s`,fmtN(s.lastDay.lost)]]:[]),
  ...(rec?[[cfg.unit[1][0].toUpperCase()+cfg.unit[1].slice(1),fmtN(s.lastDay.members)]]:[]),['Frais de partenaires',fmtM(s.lastDay.fees??0)],['Réputation','★ '+s.lastDay.rep],...(s.lastDay.sat>0?[['Marché saturé (manque à gagner)','−'+fmtM(s.lastDay.sat)]]:[])]:[];
 const cadence=(s,id)=>{const m=Object.entries(MACH).find(([,x])=>x.loop===id),u=s.helpers.filter(h=>h.loop===id).reduce((a,h)=>a+speedOf(h),0)+(s.player.working===id?PLAYER_WORK:0)+(m?machineRate(s.levels[m[0]]|0):0);
  const i=ids.indexOf(id);return i<0?u*60:u*mult(s,'speed',id)/W[i]*60;};
 function diagnostics(s){const staff=id=>s.helpers.filter(h=>h.loop===id).length+(s.player.working===id?1:0),stt=r=>r>=1?'bad':r>=.75?'warn':'ok';
  const rows=ST.map((x,i)=>{const inq=input(s,i),cap=i===0?maxWait(s):qcap(s),ratio=inq/cap,blocked=!room(s,i);
   return {id:x.id,icon:x.icon,label:x.label,value:`${fmtN(Math.floor(inq))} en attente · ${cadence(s,x.id).toFixed(1)}/min`,ratio:blocked?1:ratio,status:stt(blocked?1:ratio),staff:staff(x.id),
    note:blocked?`Bloqué : le poste suivant (${ST[i+1].icon} ${ST[i+1].label}) n’absorbe pas assez vite.`:i===0&&ratio>=.75?`Les ${cfg.orders[1]} vont bientôt partir ailleurs.`:x.note??''};});
  rows.push({id:C.id,icon:C.icon,label:C.label,value:`${Math.round(s.care/CARE_WORK)} réclamation(s)`,ratio:s.care/(CARE_WORK*8),status:stt(s.care/(CARE_WORK*8)),staff:staff(C.id),note:`${C.what}. Sans réponse, une réclamation disparaît en ~1 jour et la réputation baisse.`});
  const worst=rows.slice().sort((a,b)=>b.ratio-a.ratio)[0],head=worst.ratio>=.75?`Goulot d’étranglement : ${worst.icon} ${worst.label} (${worst.value})${worst.staff?'':' — personne n’y travaille'}`:'La chaîne est fluide.';
  return {headline:head,rows,list:[],listTitle:'',summary:[['Demande / jour',fmtN(demandPerDay(s))],[rec?'Abonnement':'Prix moyen',fmtM(rec?rec.fee*mult(s,'price')*(.75+.07*s.rep):unitPrice(s))+(rec?' / mois':'')],['Réputation',stars(s)],['Qualité','×'+quality(s).toFixed(2)]]};}
 const GAME={id:cfg.id,key:cfg.key,name:cfg.name,tagline:cfg.tagline,icon:cfg.icon,bg:cfg.bg,missions:MISSIONS,stations:STATIONS,bounds:BOUNDS,dock:DOCK,create,load,step,manage:(s,a,k,x)=>crew.manage(s,a,k,x),assign:crew.assign,crew,
  upgrades,buy,hud,hint,reportLines,workload:crew.workload,pressure,backlog,diagnostics,dayLabel:cfg.dayLabel??'Jour',upgradesTitle:`${cfg.icon} ${cfg.upgradesTitle??'Mon entreprise'}`,
  upgradesHelp:'Investissez : équipement sans limite, automatisation de la chaîne, services et contrats de partenaires. Tout se paie avec la caisse de l’entreprise (le QG peut vous envoyer de l’argent).'};
 return {GAME,cfg,MISSIONS,STATIONS,LEVELS,MODULES,PARTNERS,MACH,TIERS,qcap,maxWait,quality,demandPerDay,unitPrice,tierOf,work,sim,CARE_WORK};}

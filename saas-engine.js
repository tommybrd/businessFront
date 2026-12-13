// SaaSFront — a software company. The director codes features, fixes bugs, answers support, keeps the servers up and turns leads into paying
// customers; robots take over each station. Customers pay every day; bugs, a busy support desk and downtime make them leave; features bring
// leads and a better conversion. Pure JSON state (see biz-core.js for the crew, the clock and the director).
import {DAY,makeCrew,movePlayer,playerWork,tickClock,stepPopups,popup,clamp,cost,AUTO_NAMES,UPG,HIRE,speedOf} from './biz-core.js';
export {DAY,AUTO_NAMES,UPG,HIRE,speedOf};
export const KEY='flux-saas-v1';
export const MISSIONS=[
 {id:'dev',label:'Développer des fonctionnalités',icon:'⌨️'},{id:'bugs',label:'Corriger les bugs',icon:'🐞'},{id:'support',label:'Répondre au support',icon:'🎧'},
 {id:'ops',label:'Surveiller les serveurs',icon:'🖥️'},{id:'sales',label:'Convertir les prospects',icon:'🤝'},{id:'rest',label:'Pause',icon:'💤'}];
export const STATIONS={dev:{x:-6.5,z:-3.2,label:'Développement',icon:'⌨️'},bugs:{x:-6.5,z:3.2,label:'Qualité',icon:'🐞'},support:{x:0,z:-4.4,label:'Support',icon:'🎧'},
 ops:{x:6.8,z:-3.2,label:'Serveurs',icon:'🖥️'},sales:{x:6.8,z:3.2,label:'Ventes',icon:'🤝'}};
export const BOUNDS={x0:-10.5,x1:10.5,z0:-7.2,z1:7.2},DOCK=[0,5.2];
export const PLANS=[{name:'Starter',arpu:3.5},{name:'Pro',arpu:7.5},{name:'Business',arpu:15},{name:'Enterprise',arpu:32}],PLAN_COST=[300,900,2500];
const FEATURE_WORK=45,BUG_WORK=14,LEAD_WORK=10,TICKET_WORK=8;
export const LEVELS={mkt:{name:'Marketing',icon:'📣',desc:'+30 % de prospects par niveau',base:120,growth:1.5,max:8},
 ci:{name:'Intégration continue',icon:'⚙️',desc:'Code et corrections +15 % plus efficaces',base:150,growth:1.5,max:8},
 helpdesk:{name:'Aide en ligne et chatbot',icon:'💬',desc:'−12 % de tickets de support par niveau (cumulés)',base:140,growth:1.5,max:8},
 infra:{name:'Infrastructure',icon:'🖥️',desc:'−10 % de charge serveur et plus de marge avant la panne',base:160,growth:1.5,max:8},
 qa:{name:'Tests automatiques',icon:'🧪',desc:'−15 % de bugs créés par niveau (cumulés)',base:150,growth:1.5,max:8}};
export function createSaas(){return {schema:1,money:100,day:1,clock:0,report:0,t:0,player:{x:0,z:5.2,heading:0,moving:false,working:null},helpers:[],nextId:1,popups:[],
 users:3,leads:4,devP:0,features:0,bugs:0,tickets:0,opsQ:0,rep:3,down:false,plan:0,boost:0,eventTimer:DAY*2,levels:{mkt:0,ci:0,helpdesk:0,infra:0,qa:0},
 lastDay:null,today:{revenue:0,joined:0,churned:0,shipped:0,down:0}};}
export const opsCap=s=>30+15*s.levels.infra;
const eff=s=>1+.15*s.levels.ci;
export const conversion=s=>clamp(.2+.025*Math.min(s.features,24)-.08*s.plan,.08,.8)*(s.down?.3:1);
export const leadRate=s=>(.05+.02*s.features)*(1+.3*s.levels.mkt)*(.6+.16*s.rep)*(s.boost>0?3:1)*(s.down?0:1);
export const income=s=>s.down?0:s.users*PLANS[s.plan].arpu/DAY;
// Work: each station takes work units and returns the ones it used.
function work(s,loop,units){
 if(loop==='dev'){s.devP+=units*eff(s);while(s.devP>=FEATURE_WORK){s.devP-=FEATURE_WORK;s.features++;s.bugs+=1.2*.85**s.levels.qa;s.today.shipped++;popup(s,'✨ Fonctionnalité livrée',STATIONS.dev.x,STATIONS.dev.z,'info');}return units;}
 if(loop==='bugs'){const need=s.bugs*BUG_WORK/eff(s),used=Math.min(units,need);if(used<=0)return 0;s.bugs=Math.max(0,s.bugs-used*eff(s)/BUG_WORK);return used;}
 if(loop==='support'){const used=Math.min(units,s.tickets);s.tickets-=used;return used;}
 if(loop==='ops'){const used=Math.min(units,s.opsQ);s.opsQ-=used;return used;}
 if(loop==='sales'){const used=Math.min(units,s.leads*LEAD_WORK);if(used<=0)return 0;const n=used/LEAD_WORK,c=conversion(s);s.leads-=n;s.users+=n*c;s.today.joined+=n*c;return used;}
 return 0;}
export const backlog=(s,loop)=>loop==='dev'?1e9:loop==='bugs'?s.bugs*BUG_WORK:loop==='support'?s.tickets:loop==='ops'?s.opsQ:loop==='sales'?s.leads*LEAD_WORK:0;
export const pressure=(s,loop)=>loop==='dev'?.3:loop==='bugs'?s.bugs/8:loop==='support'?s.tickets/(TICKET_WORK*6):loop==='ops'?s.opsQ/opsCap(s):loop==='sales'?s.leads/12:0;
// The station that needs hands most, counting the robots already there.
function mostNeeded(s,h){let best='dev',bv=-1;for(const m of MISSIONS){if(m.id==='rest')continue;const n=s.helpers.filter(o=>o!==h&&o.loop===m.id).length,v=pressure(s,m.id)/(1+.6*n);if(v>bv){bv=v;best=m.id;}}return best;}
export const crew=makeCrew({missions:MISSIONS,stations:STATIONS,dock:DOCK,work,backlog,pressure,mostNeeded});
export const manage=(s,a,k,n)=>crew.manage(s,a,k,n);
export const {missionsFor,hirePrice,hireBlock,upgradePrice,upgradeBlock,assign:assignMission,workload}=crew;
function sim(s,dt){const L=s.levels,users=s.users;
 s.leads=Math.min(400,s.leads+leadRate(s)*dt);
 s.tickets+=users*.004*TICKET_WORK*(.88**L.helpdesk)*(1+.05*Math.min(s.bugs,12))*dt;
 s.bugs+=users*.0004*.85**L.qa*dt;
 s.opsQ+=users*.012*(.9**L.infra)*dt;
 const cap=opsCap(s);if(!s.down&&s.opsQ>cap){s.down=true;s.today.down++;popup(s,'🔥 Panne des serveurs !',STATIONS.ops.x,STATIONS.ops.z,'bad');}else if(s.down&&s.opsQ<cap*.5){s.down=false;popup(s,'✅ Serveurs rétablis',STATIONS.ops.x,STATIONS.ops.z,'info');}
 const waiting=Math.min(s.tickets/TICKET_WORK,15),churn=.015+.003*Math.min(s.bugs,25)+.008*waiting+(s.down?.08:0),lost=Math.min(s.users,users*churn/DAY*dt);s.users-=lost;s.today.churned+=lost;
 const target=clamp(5-.12*Math.min(s.bugs,15)-.1*waiting-(s.down?1.5:0)+.05*Math.min(s.features,10),.5,5);s.rep+=(target-s.rep)*Math.min(1,dt/30);
 const inc=income(s);s.money+=inc;s.today.revenue+=inc;
 s.boost=Math.max(0,s.boost-dt);s.eventTimer-=dt;if(s.eventTimer<=0){s.eventTimer=DAY*(2+Math.random()*2);s.boost=25;popup(s,'📣 Un influenceur vous cite : afflux de prospects !',0,0,'money');}}
function endDay(s){const T=s.today,r={revenue:Math.round(T.revenue),joined:Math.round(T.joined),churned:Math.round(T.churned),shipped:T.shipped,down:T.down,users:Math.round(s.users),bugs:Math.round(s.bugs),rep:+s.rep.toFixed(1)};s.today={revenue:0,joined:0,churned:0,shipped:0,down:0};return r;}
export function stepSaas(s,dt,input={x:0,z:0}){if(s.replica)return;s.t+=dt;movePlayer(s,dt,input,BOUNDS);crew.step(s,dt);playerWork(s,dt,STATIONS,(st,id,u)=>work(st,id,u));sim(s,dt);tickClock(s,dt,endDay);stepPopups(s,dt);}
export function loadSaas(raw){const s={...createSaas(),...raw};s.player={...createSaas().player,...(raw?.player??{})};s.levels={...createSaas().levels,...(raw?.levels??{})};s.today={...createSaas().today,...(raw?.today??{})};
 for(const k of ['users','leads','devP','features','bugs','tickets','opsQ','rep','money','boost'])if(!Number.isFinite(s[k]))s[k]=createSaas()[k];s.helpers=Array.isArray(s.helpers)?s.helpers:[];s.popups=[];s.plan=clamp(s.plan|0,0,PLANS.length-1);s.nextId=Math.max(s.nextId||1,1+Math.max(0,...s.helpers.map(h=>h.id|0)));
 for(const k of Object.keys(LEVELS))s.levels[k]=clamp(s.levels[k]|0,0,LEVELS[k].max);return crew.fix(s);}
// ---- Upgrades (bought in the "Entreprise" panel) ----
export function upgrades(s){const out=Object.entries(LEVELS).map(([id,L])=>{const n=s.levels[id],price=n>=L.max?null:cost(L.base,L.growth,n);return {id,name:L.name,icon:L.icon,desc:L.desc,level:n,max:L.max,price,why:price==null?'niveau maximum':'',afford:price!=null&&s.money>=price};});
 const pp=s.plan>=PLANS.length-1?null:PLAN_COST[s.plan];out.push({id:'plan',name:'Offre : '+PLANS[s.plan].name+(pp==null?'':' → '+PLANS[s.plan+1].name),icon:'💳',desc:pp==null?'Toutes les offres sont ouvertes':`Chaque client paie ${PLANS[s.plan+1].arpu} $ par jour au lieu de ${PLANS[s.plan].arpu} $, mais convertit moins`,level:s.plan,max:PLANS.length-1,price:pp,why:pp==null?'niveau maximum':'',afford:pp!=null&&s.money>=pp});return out;}
export function buy(s,id){const u=upgrades(s).find(x=>x.id===id);if(!u||u.price==null||s.money<u.price)return false;s.money-=u.price;if(id==='plan')s.plan++;else s.levels[id]++;popup(s,`${u.icon} ${u.name.split(' :')[0]} +1`,s.player.x,s.player.z,'info');return true;}
// ---- What the page shows ----
export const hud=s=>[{id:'users',label:'Clients',value:Math.floor(s.users).toLocaleString('fr-FR'),title:'Clients qui paient chaque jour'},
 {id:'daily',label:'Par jour',value:Math.round(s.users*PLANS[s.plan].arpu).toLocaleString('fr-FR')+' $',title:'Revenu récurrent quotidien (offre '+PLANS[s.plan].name+')'},
 {id:'rep',label:'Satisfaction',value:'★ '+s.rep.toFixed(1),title:'Baisse avec les bugs, le support en retard et les pannes'},
 {id:'infra',label:'Serveurs',value:s.down?'🔥 Panne':'✅ '+Math.round(100*Math.min(1,s.opsQ/opsCap(s)))+' %',title:'Charge des serveurs : au-delà de 100 %, panne'}];
export function hint(s){if(s.down)return '🔥 Panne ! Un robot (ou vous) sur 🖥️ Serveurs pour la résoudre.';if(!s.features)return 'Placez-vous sur le poste ⌨️ Développement pour coder votre première fonctionnalité.';
 if(s.tickets/TICKET_WORK>6)return '🎧 Le support déborde : un robot au support, ou allez-y vous-même.';if(s.bugs>8)return '🐞 Les bugs s’accumulent : corrigez-les avant que les clients partent.';
 if(s.leads>10)return '🤝 Des prospects attendent : un robot aux ventes les transforme en clients.';if(!s.helpers.length)return 'Embauchez un robot dans 🤖 Équipe : il tient un poste à votre place.';return 'Surveillez la charge de chaque poste dans 🤖 Équipe.';}
export const reportLines=s=>s.lastDay?[['Recettes',s.lastDay.revenue+' $'],['Nouveaux clients','+'+s.lastDay.joined],['Clients partis','−'+s.lastDay.churned],['Fonctionnalités livrées',s.lastDay.shipped],['Pannes',s.lastDay.down],['Clients',s.lastDay.users],['Satisfaction','★ '+s.lastDay.rep]]:[];
export const GAME={id:'saas',key:KEY,name:'SaaSFront',tagline:'Logiciel SaaS',icon:'💻',bg:'#cfe3f7',missions:MISSIONS,stations:STATIONS,bounds:BOUNDS,dock:DOCK,create:createSaas,load:loadSaas,step:stepSaas,manage,assign:assignMission,crew,upgrades,buy,hud,hint,reportLines,workload,pressure,backlog,
 dayLabel:'Jour',upgradesTitle:'🏢 Mon entreprise',upgradesHelp:'Améliorez chaque domaine : tout se paie avec la caisse de l’entreprise (le QG peut vous envoyer de l’argent).'};

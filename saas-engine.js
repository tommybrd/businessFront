// SaaSFront — a software company. The director codes features, fixes bugs, answers support, keeps the servers up and turns leads into paying
// customers; robots take over each station. Customers pay every day; bugs, a busy support desk and downtime make them leave; features bring
// leads and a better conversion. Pure JSON state (see biz-core.js for the crew, the clock and the director).
import {DAY,makeCrew,movePlayer,playerWork,tickClock,stepPopups,popup,clamp,cost,AUTO_NAMES,UPG,HIRE,speedOf,PLAYER_WORK,soft,earn} from './biz-core.js';
import {money as fmtM,num as fmtN} from './money.js';
export {DAY,AUTO_NAMES,UPG,HIRE,speedOf};
export const KEY='flux-saas-v1';
export const MISSIONS=[
 {id:'dev',label:'Développer des fonctionnalités',icon:'⌨️'},{id:'bugs',label:'Corriger les bugs',icon:'🐞'},{id:'support',label:'Répondre au support',icon:'🎧'},
 {id:'ops',label:'Surveiller les serveurs',icon:'🖥️'},{id:'qualif',label:'Qualifier les prospects',icon:'🔎'},{id:'demo',label:'Faire des démos',icon:'🎯'},{id:'sales',label:'Conclure les ventes (closing)',icon:'🤝'},{id:'rest',label:'Pause',icon:'💤'}];
export const STATIONS={dev:{x:-6.5,z:-3.2,label:'Développement',icon:'⌨️'},bugs:{x:-6.5,z:3.2,label:'Qualité',icon:'🐞'},support:{x:0,z:-4.4,label:'Support',icon:'🎧'},
 ops:{x:6.8,z:-3.2,label:'Serveurs',icon:'🖥️'},qualif:{x:-2.4,z:1.2,label:'Qualification',icon:'🔎'},demo:{x:1.6,z:1.2,label:'Démos',icon:'🎯'},sales:{x:6.8,z:3.2,label:'Closing',icon:'🤝'}};
export const BOUNDS={x0:-10.5,x1:10.5,z0:-7.2,z1:7.2},DOCK=[0,5.2];
export const PLANS=[{name:'Starter',arpu:3.5},{name:'Pro',arpu:7.5},{name:'Business',arpu:15},{name:'Enterprise',arpu:32}],PLAN_COST=[300,900,2500];
// Prospects nobody calls back go cold (about 1 % per second, ~75 % per day): the backlog has no hard limit, it settles where inflow meets what is lost.
// The sales funnel: every prospect is qualified (40 % are junk), gets a demo (70 % go on) and is then closed. Robots, the director and machines (CRM, chatbot) all work the same piles.
const COLD_TIME=120,FEATURE_WORK=45,BUG_WORK=14,TICKET_WORK=8,QUAL_WORK=2,DEMO_WORK=5,CLOSE_WORK=3,JUNK=.4,DEMO_PASS=.7,GHOST_LIFE=DAY*1.5;
// A prospect nobody answers is lost, and the deeper in the funnel it was, the worse the word of mouth (x1 unanswered, x2 qualified but no demo, x3 demo done but never closed): `ghost` fades over ~1.5 days and drags the satisfaction (so the lead flow) down.
export const ghostPenalty=s=>clamp((s.ghost??0)*.01,0,1.5);
export const LEVELS={crm:{name:'CRM avec scoring',icon:'🔎',group:'Automatisation commerciale',desc:'Qualifie automatiquement 0,75 prospect par seconde par niveau, sans robot',base:180,growth:1.5},
 drip:{name:'Relances automatiques',icon:'📧',group:'Automatisation commerciale',desc:'Les prospects refroidissent 35 % moins vite par niveau',base:160,growth:1.5},
 bot:{name:'Chatbot commercial',icon:'💬',group:'Automatisation commerciale',desc:'Fait des démos en continu : 0,24 prospect par seconde par niveau',base:220,growth:1.5},
 trial:{name:'Essai gratuit en libre-service',icon:'🆓',group:'Automatisation commerciale',desc:'Transforme seul 0,04 prospect par seconde par niveau en client (conversion à moitié)',base:260,growth:1.55},
 mkt:{name:'Marketing',icon:'📣',desc:'+30 % de prospects par niveau',base:120,growth:1.5},
 ci:{name:'Intégration continue',icon:'⚙️',desc:'Code et corrections +15 % plus efficaces',base:150,growth:1.5},
 helpdesk:{name:'Aide en ligne et chatbot',icon:'💬',desc:'−12 % de tickets de support par niveau (cumulés)',base:140,growth:1.5},
 servers:{name:'Serveurs',icon:'🗄️',desc:'+20 de capacité par niveau : un rack de plus dans la salle des serveurs',base:140,growth:1.45},
 infra:{name:'Optimisation serveur',icon:'🖥️',desc:'−10 % de charge par niveau (cumulés) et +8 de capacité',base:160,growth:1.5},
 cdn:{name:'Cache et CDN',icon:'🌐',desc:'−8 % de charge serveur par niveau (cumulés)',base:170,growth:1.5},
 qa:{name:'Tests automatiques',icon:'🧪',desc:'−15 % de bugs créés par niveau (cumulés)',base:150,growth:1.5}};
// Product modules (bought once): they widen the software (more code = more bugs) and bring one big advantage each.
export const MODULES={api:{name:'API publique',icon:'🔌',price:600,loc:6,desc:'+25 % de prospects (les développeurs vous trouvent) ; +8 % de charge serveur'},
 mobile:{name:'Application mobile',icon:'📱',price:900,loc:9,desc:'+8 points de conversion des prospects'},
 ai:{name:'Assistant IA',icon:'🤖',price:1600,loc:12,desc:'−40 % de tickets de support ; +15 % de charge serveur'},
 analytics:{name:'Tableau de bord analytique',icon:'📊',price:1200,loc:7,desc:'−25 % de départs de clients'},
 market:{name:'Marketplace d’extensions',icon:'🧩',price:2800,loc:14,desc:'+20 % de revenu par client et +20 % de prospects'}};
// Partners: a contract to sign (set-up fee) that pays off every day but costs a commission or a daily fee, and that you can cancel.
export const PARTNERS={reseller:{name:'Revendeur partenaire',icon:'🤝',setup:400,fee:'12 % des recettes',desc:'×1,6 de prospects : il vend votre logiciel contre une commission'},
 cloud:{name:'Hébergeur cloud (CDN, autoscaling)',icon:'☁️',setup:800,fee:'18 $ par jour',desc:'+60 % de capacité serveur et −20 % de charge'},
 integrator:{name:'Intégrateur d’entreprises',icon:'🏭',setup:1500,fee:'10 % des recettes',desc:'+25 % de revenu par client dès l’offre Business'},
 outsource:{name:'Support externalisé',icon:'🎧',setup:500,fee:'22 $ par jour',desc:'Traite la moitié des tickets sans vous'}};
const FEES={cloud:18,outsource:22},COMMISSION={reseller:.12,integrator:.1},b=x=>x?1:0;
export function createSaas(){return {schema:1,money:100,day:1,clock:0,report:0,t:0,player:{x:0,z:5.2,heading:0,moving:false,working:null},helpers:[],nextId:1,popups:[],
 users:3,leads:4,ql:0,dm:0,ghost:0,stats:{q:0,d:0,c:0},devP:0,features:0,bugs:0,tickets:0,opsQ:0,rep:3,down:false,plan:0,boost:0,eventTimer:DAY*2,levels:{mkt:0,ci:0,helpdesk:0,servers:0,infra:0,cdn:0,qa:0,crm:0,drip:0,bot:0,trial:0},modules:{},partners:{},downFor:0,
 lastDay:null,today:{revenue:0,joined:0,churned:0,shipped:0,down:0,fees:0,cold:0}};}
export const loc=s=>+(2+1.1*s.features+Object.keys(MODULES).reduce((n,k)=>n+(s.modules[k]?MODULES[k].loc:0),0)).toFixed(1);
export const opsCap=s=>Math.round((30+20*s.levels.servers+8*s.levels.infra)*(s.partners.cloud?1.6:1));
const loadMul=s=>.9**s.levels.infra*.92**s.levels.cdn*(1+.08*b(s.modules.api)+.15*b(s.modules.ai))*(s.partners.cloud?.8:1);
const opsGrowth=s=>s.users*.012*loadMul(s);
const eff=s=>1+.15*s.levels.ci;
export const conversion=s=>clamp(.2+.025*Math.min(s.features,24)+.08*b(s.modules.mobile)-.08*s.plan,.08,.8)*(s.down?.3:1);
export const leadRate=s=>(.05+.02*s.features)*(1+.3*s.levels.mkt)*(1+.25*b(s.modules.api))*(1+.2*b(s.modules.market))*(s.partners.reseller?1.6:1)*(.6+.16*s.rep)*(s.boost>0?3:1)*(s.down?0:1)*(s.share??1);
export const arpu=s=>PLANS[s.plan].arpu*(1+.2*b(s.modules.market))*(s.partners.integrator&&s.plan>=2?1.25:1);
export const income=s=>s.down?0:s.users*arpu(s)/DAY;
// Realistic ceilings: the market counts 20 million client companies (the last ones ever harder to win) and is worth at most 1 Md$ a day.
export const MARKET=2e7,REV_CAP=1e9;
const room=s=>Math.max(0,1-s.users/MARKET);
export const tierOf=s=>s.users>=800?3:s.users>=150?2:s.users>=30?1:0;
export const TIERS=['Garage','Start-up','Scale-up','Licorne'];
// Work: each station takes work units and returns the ones it used.
export const closeRate=s=>clamp(conversion(s)/(.6*.7),.05,.95);
function qualify(s,units){const n=Math.min(units/QUAL_WORK,s.leads);if(n<=0)return 0;s.leads-=n;s.ql+=n*(1-JUNK);s.stats.q+=n;return n*QUAL_WORK;}
function demoStage(s,units){const n=Math.min(units/DEMO_WORK,s.ql);if(n<=0)return 0;s.ql-=n;s.dm+=n*DEMO_PASS;s.stats.d+=n;return n*DEMO_WORK;}
function closeStage(s,units){const n=Math.min(units/CLOSE_WORK,s.dm);if(n<=0)return 0;const c=closeRate(s);s.dm-=n;{const j=n*c*room(s);s.users+=j;s.today.joined+=j;}s.stats.c+=n;return n*CLOSE_WORK;}
function work(s,loop,units){
 if(loop==='dev'){s.devP+=units*eff(s);while(s.devP>=FEATURE_WORK){s.devP-=FEATURE_WORK;s.features++;s.bugs+=1.2*.85**s.levels.qa;s.today.shipped++;popup(s,'✨ Fonctionnalité livrée',STATIONS.dev.x,STATIONS.dev.z,'info');}return units;}
 if(loop==='bugs'){const need=s.bugs*BUG_WORK/eff(s),used=Math.min(units,need);if(used<=0)return 0;s.bugs=Math.max(0,s.bugs-used*eff(s)/BUG_WORK);return used;}
 if(loop==='support'){const used=Math.min(units,s.tickets);s.tickets-=used;return used;}
 if(loop==='ops'){const used=Math.min(units,s.opsQ);s.opsQ-=used;return used;}
 if(loop==='qualif')return qualify(s,units);
 if(loop==='demo')return demoStage(s,units);
 if(loop==='sales')return closeStage(s,units);
 return 0;}
export const backlog=(s,loop)=>loop==='dev'?1e9:loop==='bugs'?s.bugs*BUG_WORK:loop==='support'?s.tickets:loop==='ops'?s.opsQ:loop==='qualif'?s.leads*QUAL_WORK:loop==='demo'?s.ql*DEMO_WORK:loop==='sales'?s.dm*CLOSE_WORK:0;
export const pressure=(s,loop)=>loop==='dev'?.3:loop==='bugs'?s.bugs/8:loop==='support'?s.tickets/(TICKET_WORK*6):loop==='ops'?s.opsQ/opsCap(s):loop==='qualif'?s.leads/16:loop==='demo'?s.ql/8:loop==='sales'?s.dm/6:0;
// The station that needs hands most, counting the robots already there.
function mostNeeded(s,h){let best='dev',bv=-1;for(const m of MISSIONS){if(m.id==='rest')continue;const n=s.helpers.filter(o=>o!==h&&o.loop===m.id).length,v=pressure(s,m.id)/(1+.6*n);if(v>bv){bv=v;best=m.id;}}return best;}
export const crew=makeCrew({missions:MISSIONS,stations:STATIONS,dock:DOCK,work,backlog,pressure,mostNeeded});
export const manage=(s,a,k,n)=>crew.manage(s,a,k,n);
export const {missionsFor,hirePrice,hireBlock,upgradePrice,upgradeBlock,assign:assignMission,workload}=crew;
function sim(s,dt){const L=s.levels,users=s.users,M=s.modules,P=s.partners;
 {const ct=COLD_TIME*(1+.35*L.drip),c0=s.leads*dt/ct,c1=s.ql*dt/(ct*2),c2=s.dm*dt/(ct*2);s.leads+=leadRate(s)*dt-c0;s.ql-=c1;s.dm-=c2;s.today.cold=(s.today.cold??0)+c0+c1+c2;s.ghost=(s.ghost??0)*Math.max(0,1-dt/GHOST_LIFE)+c0+2*c1+3*c2;}
 if(L.crm)qualify(s,L.crm*1.5*dt);
 if(L.bot)demoStage(s,L.bot*1.2*dt);
 if(L.trial&&s.leads>0){const n=Math.min(s.leads,L.trial*.04*dt),c=conversion(s)*.5;s.leads-=n;{const j=n*c*room(s);s.users+=j;s.today.joined+=j;}}
 s.tickets+=users*.004*TICKET_WORK*(.88**L.helpdesk)*(1-.4*b(M.ai))*(P.outsource?.5:1)*(1+.05*Math.min(s.bugs,12))*dt;
 s.bugs+=users*.0004*.85**L.qa*(1+loc(s)/150)*dt;
 s.opsQ+=opsGrowth(s)*dt;
 const cap=opsCap(s);if(!s.down&&s.opsQ>cap){s.down=true;s.downFor=0;s.today.down++;popup(s,'🔥 Panne des serveurs !',STATIONS.ops.x,STATIONS.ops.z,'bad');}else if(s.down&&s.opsQ<cap*.5){s.down=false;popup(s,'✅ Serveurs rétablis',STATIONS.ops.x,STATIONS.ops.z,'info');}
 if(s.down)s.downFor+=dt;
 const waiting=Math.min(s.tickets/TICKET_WORK,15),churn=(.015+.003*Math.min(s.bugs,25)+.008*waiting+(s.down?.08:0))*(1-.25*b(M.analytics)),lost=Math.min(s.users,users*churn/DAY*dt);s.users-=lost;s.today.churned+=lost;
 const target=clamp(5-ghostPenalty(s)-.12*Math.min(s.bugs,15)-.1*waiting-(s.down?1.5:0)+.05*Math.min(s.features,10),.5,5);s.rep+=(target-s.rep)*Math.min(1,dt/30);
 const inc=earn(s,income(s)*dt,REV_CAP),com=inc*(COMMISSION.reseller*b(P.reseller)+COMMISSION.integrator*b(P.integrator));s.money+=inc-com;s.today.revenue+=inc-com;s.today.fees+=com;
 for(const k of Object.keys(FEES))if(P[k]){const f=Math.min(Math.max(0,s.money),FEES[k]*(s.proc?.services??1)*dt/DAY);s.money-=f;s.today.fees+=f;}
 s.boost=Math.max(0,s.boost-dt);s.eventTimer-=dt;if(s.eventTimer<=0){s.eventTimer=DAY*(2+Math.random()*2);s.boost=25;popup(s,'📣 Un influenceur vous cite : afflux de prospects !',0,0,'money');}}
// How long an outage lasts: the queue of requests must fall under half of the capacity; only the director or a robot on the servers empties it.
export const drain=s=>{let u=0;for(const h of s.helpers)if(h.at==='ops'&&!h.moving&&h.loop!=='rest'&&!h.charging)u+=speedOf(h);if(s.player.working==='ops')u+=PLAYER_WORK;return u;};
export function outage(s){const cap=opsCap(s),g=opsGrowth(s),d=drain(s),net=d-g,target=Math.round(cap*.5);
 return {down:s.down,queue:Math.round(s.opsQ),cap,load:s.opsQ/cap,target,since:Math.round(s.downFor),drain:d,growth:g,eta:s.down&&net>.01?Math.ceil(Math.max(0,s.opsQ-target)/net):null};}
function endDay(s){const T=s.today,r={revenue:Math.round(T.revenue),joined:Math.round(T.joined),churned:Math.round(T.churned),shipped:T.shipped,down:T.down,fees:Math.round(T.fees),cold:Math.round(T.cold??0),sat:Math.round(T.sat??0),users:Math.round(s.users),bugs:Math.round(s.bugs),rep:+s.rep.toFixed(1)};s.today={revenue:0,joined:0,churned:0,shipped:0,down:0,fees:0,cold:0};return r;}
export function stepSaas(s,dt,input={x:0,z:0}){if(s.replica)return;s.t+=dt;movePlayer(s,dt,input,BOUNDS);crew.step(s,dt);playerWork(s,dt,STATIONS,(st,id,u)=>work(st,id,u));sim(s,dt);tickClock(s,dt,endDay);stepPopups(s,dt);}
export function loadSaas(raw){const s={...createSaas(),...raw};s.player={...createSaas().player,...(raw?.player??{})};s.levels={...createSaas().levels,...(raw?.levels??{})};s.today={...createSaas().today,...(raw?.today??{})};if(Number.isFinite(s.users))s.users=Math.min(s.users,MARKET);
 for(const k of ['users','leads','ql','dm','ghost','devP','features','bugs','tickets','opsQ','rep','money','boost'])if(!Number.isFinite(s[k]))s[k]=createSaas()[k];s.helpers=Array.isArray(s.helpers)?s.helpers:[];s.popups=[];s.plan=clamp(s.plan|0,0,PLANS.length-1);s.nextId=Math.max(s.nextId||1,1+Math.max(0,...s.helpers.map(h=>h.id|0)));
 for(const k of Object.keys(LEVELS))s.levels[k]=clamp(s.levels[k]|0,0,999);s.modules={...(raw?.modules??{})};for(const k of Object.keys(s.modules))if(!MODULES[k]||!s.modules[k])delete s.modules[k];s.partners={...(raw?.partners??{})};for(const k of Object.keys(s.partners))if(!PARTNERS[k]||!s.partners[k])delete s.partners[k];if(!Number.isFinite(s.downFor))s.downFor=0;return crew.fix(s);}
// ---- Upgrades (bought in the "Entreprise" panel): levels without limit, one-off product modules, partner contracts ----
export function upgrades(s){const out=Object.entries(LEVELS).sort((x,y)=>(x[1].group?1:0)-(y[1].group?1:0)).map(([id,L])=>{const n=s.levels[id],price=cost(L.base,L.growth,n);return {id,group:L.group??'Infrastructure et équipe',name:L.name,icon:L.icon,desc:L.desc,level:n,price,why:'',afford:s.money>=price,priceAt:k=>cost(L.base,L.growth,n+k)};});
 const pp=s.plan>=PLANS.length-1?null:PLAN_COST[s.plan];out.push({id:'plan',group:'Offre commerciale',name:'Offre : '+PLANS[s.plan].name+(pp==null?'':' → '+PLANS[s.plan+1].name),icon:'💳',desc:pp==null?'Toutes les offres sont ouvertes':`Chaque client paie ${PLANS[s.plan+1].arpu} $ par jour au lieu de ${PLANS[s.plan].arpu} $, mais convertit moins`,level:s.plan,max:PLANS.length-1,price:pp,why:pp==null?'niveau maximum':'',afford:pp!=null&&s.money>=pp});
 for(const [id,M] of Object.entries(MODULES)){const own=!!s.modules[id];out.push({id:'mod:'+id,group:'Le logiciel (modules)',name:M.name,icon:M.icon,desc:M.desc+` · +${M.loc} kLOC`,level:own?1:0,max:1,price:own?null:M.price,why:own?'Livré':'',afford:!own&&s.money>=M.price,owned:own});}
 for(const [id,P] of Object.entries(PARTNERS)){const own=!!s.partners[id];out.push({id:'par:'+id,group:'Partenaires (contrats)',name:P.name,icon:P.icon,desc:`${P.desc} · coût : ${P.fee}`,level:own?1:0,max:1,price:own?null:P.setup,why:own?'Contrat actif':'',afford:!own&&s.money>=P.setup,owned:own,cancel:own?'stop:'+id:null,priceLabel:own?null:`Signer · ${P.setup} $`});}
 return out;}
export function buy(s,id){if(id.startsWith('stop:')){const k=id.slice(5);if(!s.partners[k])return false;delete s.partners[k];popup(s,`${PARTNERS[k].icon} Contrat résilié`,s.player.x,s.player.z,'bad');return true;}
 const u=upgrades(s).find(x=>x.id===id);if(!u||u.price==null||s.money<u.price)return false;s.money-=u.price;
 if(id==='plan')s.plan++;else if(id.startsWith('mod:'))s.modules[id.slice(4)]=true;else if(id.startsWith('par:'))s.partners[id.slice(4)]=true;else s.levels[id]++;
 popup(s,`${u.icon} ${u.name.split(' :')[0]} ${id.startsWith('mod:')?'livré':id.startsWith('par:')?'signé':'+1'}`,s.player.x,s.player.z,'info');return true;}
// ---- What the page shows ----
const fmt=v=>fmtN(v);
export function hud(s){const o=outage(s);return [{id:'users',label:'Clients',value:fmt(s.users),title:'Clients qui paient chaque jour'},
 {id:'daily',label:'Par jour',value:fmt(s.users*arpu(s))+' $',title:'Revenu récurrent quotidien (offre '+PLANS[s.plan].name+')'},
 {id:'rep',label:'Satisfaction',value:'★ '+s.rep.toFixed(1),title:'Baisse avec les bugs, le support en retard et les pannes'},
 {id:'infra',label:'Serveurs',value:o.down?(o.eta!=null?`🔥 Panne ~${o.eta} s`:'🔥 Panne bloquée'):'✅ '+Math.round(100*Math.min(1,o.load))+' %',title:o.down?`Panne depuis ${o.since} s : la file de requêtes (${o.queue}) doit retomber sous ${o.target}. ${o.eta!=null?'À ce rythme : environ '+o.eta+' s.':'Personne ne la vide : placez-vous sur 🖥️ Serveurs ou envoyez un robot.'}`:`Charge des serveurs : ${o.queue}/${o.cap}. Au-delà de 100 %, panne.`},
 {id:'size',label:TIERS[tierOf(s)],value:loc(s)+' kLOC',title:'Taille du logiciel : plus il est gros, plus il génère de bugs'}];}
export function hint(s){const o=outage(s);
 if(s.down)return o.eta!=null?`🔥 Panne depuis ${o.since} s : la file (${o.queue}) doit passer sous ${o.target}. Retour dans ~${o.eta} s grâce à l’équipe sur 🖥️ Serveurs.`:o.drain>0?`🔥 Panne depuis ${o.since} s : l’équipe aux serveurs ne suffit pas (elle vide ${o.drain.toFixed(1)}/s, la file grossit de ${o.growth.toFixed(1)}/s). Ajoutez des robots 🖥️ ou des serveurs.`:`🔥 Panne depuis ${o.since} s : la file (${o.queue}) doit passer sous ${o.target} et personne ne la vide ! Placez-vous sur 🖥️ Serveurs ou envoyez un robot.`;
 if(!s.features)return 'Placez-vous sur le poste ⌨️ Développement pour coder votre première fonctionnalité.';
 if(o.load>.75)return `⚠️ Les serveurs sont chargés à ${Math.round(o.load*100)} % : au-delà de 100 %, panne. Ajoutez des serveurs ou un robot sur 🖥️.`;
 if(s.tickets/TICKET_WORK>6)return '🎧 Le support déborde : un robot au support, un Assistant IA ou un partenaire.';if(s.bugs>8)return '🐞 Les bugs s’accumulent : corrigez-les avant que les clients partent.';
 if(s.leads>10)return '🔎 Des prospects attendent : un robot à la Qualification, puis aux Démos et au Closing (ou un CRM) fait avancer l’entonnoir.';if(s.ql>8||s.dm>6)return '🎯 Les dossiers s’accumulent dans l’entonnoir : équilibrez les robots entre Qualification, Démos et Closing.';if(!s.helpers.length)return 'Embauchez un robot dans 🤖 Équipe : il tient un poste à votre place.';return 'Ouvrez 📊 Diagnostic pour voir où ça coince, et 🏢 Mon entreprise pour investir.';}
export const reportLines=s=>s.lastDay?[['Recettes (nettes)',fmtM(s.lastDay.revenue)],['Frais de partenaires',fmtM(s.lastDay.fees??0)],...(s.lastDay.sat>0?[['Marché saturé (manque à gagner)','−'+fmtM(s.lastDay.sat)]]:[]),['Nouveaux clients','+'+s.lastDay.joined],['Clients partis','−'+s.lastDay.churned],['Prospects perdus (sans réponse)',s.lastDay.cold??0],['Fonctionnalités livrées',s.lastDay.shipped],['Pannes',s.lastDay.down],['Clients',s.lastDay.users],['Satisfaction','★ '+s.lastDay.rep]]:[];
// Funnel stages: arrivals vs. throughput (prospects per second) of the staff at the station plus the machines (CRM, chatbot).
const stageCap=(s,id,work,machine)=>{const u=s.helpers.filter(h=>h.loop===id).reduce((a,h)=>a+speedOf(h),0)+(s.player.working===id?PLAYER_WORK:0);return u/work+machine;};
export function funnelRates(s){const L=s.levels,inflow=leadRate(s)*(1+0);
 const q=stageCap(s,'qualif',QUAL_WORK,L.crm*.75),d=stageCap(s,'demo',DEMO_WORK,L.bot*.24),c=stageCap(s,'sales',CLOSE_WORK,0);
 return {inflow,q,d,c,qIn:inflow,dIn:Math.min(inflow,q)*(1-JUNK),cIn:Math.min(inflow,q)*(1-JUNK)*DEMO_PASS};}
function funnelRows(s,ro){const F=funnelRates(s),f=x=>x.toFixed(2),cool=Math.round((s.leads+s.ql+s.dm)*DAY/COLD_TIME);
 const lab=(c,i)=>`Arrivées ${f(i)}/s · capacité ${f(c)}/s`;
 return [ro('qualif','🔎','Qualification',`${Math.round(s.leads)} prospects`,s.leads/16,`${lab(F.q,F.qIn)}. 40 % des prospects sont écartés ici. Sans réponse, un prospect finit par se perdre (~${cool} par jour au rythme actuel) et ternit l’image de l’entreprise (satisfaction −${ghostPenalty(s).toFixed(1)} ★ en ce moment) ; plus il était avancé dans l’entonnoir, plus c’est grave. Aides : robots Qualification, CRM avec scoring, Relances automatiques, Marketing (plus d’arrivées).`),
  ro('demo','🎯','Démos',`${Math.round(s.ql)} qualifiés`,s.ql/8,`${lab(F.d,F.dIn)}. 70 % des démos aboutissent ; un prospect qualifié laissé sans démo compte double dans l’image perdue. Aides : robots Démos, Chatbot commercial.`),
  ro('sales','🤝','Closing',`${Math.round(s.dm)} dossiers à conclure`,s.dm/6,`${Math.round(conversion(s)*100)} % des prospects deviennent clients au total. ${lab(F.c,F.cIn)}. Aides : robots Closing, fonctionnalités, application mobile, offre moins chère, Essai gratuit (conversion directe).`)];}
// The diagnostic panel: one row per stage of the business with how full its queue is, who works there, and what the bottleneck is.
export function diagnostics(s){const o=outage(s),staff=id=>s.helpers.filter(h=>h.loop===id&&h.loop!=='rest').length+(s.player.working===id?1:0),st=r=>r>=1?'bad':r>=.6?'warn':'ok';
 const ro=(id,icon,label,value,ratio,note)=>({id,icon,label,value,ratio:Math.min(1.2,ratio),status:st(ratio),staff:staff(id),note});
 const rows=[ro('dev','⌨️','Développement',`${s.features} fonctionnalités`,0,`Le logiciel pèse ${loc(s)} kLOC : plus il est gros, plus il crée de bugs (+${Math.round(loc(s)/1.5)} %). Chaque fonctionnalité apporte des prospects et de la conversion.`),
  ro('bugs','🐞','Qualité',`${s.bugs.toFixed(1)} bugs`,s.bugs/12,'Les bugs font partir des clients et baissent la satisfaction. Aides : robots Qualité, Tests automatiques, Intégration continue.'),
  ro('support','🎧','Support',`${Math.round(s.tickets/TICKET_WORK)} tickets en attente`,s.tickets/(TICKET_WORK*6),'Au-delà de 6 tickets, les clients partent. Aides : robots Support, Aide en ligne, Assistant IA, Support externalisé.'),
  ro('ops','🖥️','Serveurs',`${o.queue}/${o.cap} (${Math.round(o.load*100)} %)`,o.load,o.down?`PANNE depuis ${o.since} s : revenu coupé, prospects perdus. La file doit retomber sous ${o.target}. Elle se vide de ${o.drain.toFixed(1)}/s et grossit de ${o.growth.toFixed(1)}/s${o.eta!=null?` : retour dans ~${o.eta} s.`:o.drain>0?' : l’équipe ne suffit pas, la file ne redescend pas.':' : tant que personne n’est aux serveurs, elle ne redescend pas.'}`:`La charge grossit de ${o.growth.toFixed(1)}/s avec les clients et se vide de ${o.drain.toFixed(1)}/s. Aides : Serveurs, Optimisation, CDN, Hébergeur cloud, robots sur 🖥️.`),
  ...funnelRows(s,ro)];
 const worst=rows.filter(r=>r.id!=='dev').sort((a,b)=>b.ratio-a.ratio)[0],head=worst.ratio>=.6?`Goulot d’étranglement : ${worst.icon} ${worst.label} (${worst.value})${worst.staff?'':' — personne n’y travaille'}`:'Aucun goulot : tout est fluide.';
 return {headline:head,rows,summary:[['Image commerciale',ghostPenalty(s)<.05?'🙂 saine':`😠 −${ghostPenalty(s).toFixed(1)} ★ (prospects restés sans réponse)`],['Clients',fmt(s.users)+' ('+TIERS[tierOf(s)]+')'],['Revenu',fmt(s.users*arpu(s))+' $ / jour'],['Logiciel',`${loc(s)} kLOC · ${Object.keys(s.modules).length} module(s)`],['Partenaires',Object.keys(s.partners).length?Object.keys(s.partners).map(k=>PARTNERS[k].icon).join(' '):'aucun']]};}
export const GAME={id:'saas',key:KEY,name:'SaaSFront',tagline:'Logiciel SaaS',icon:'💻',bg:'#cfe3f7',missions:MISSIONS,stations:STATIONS,bounds:BOUNDS,dock:DOCK,create:createSaas,load:loadSaas,step:stepSaas,manage,assign:assignMission,crew,upgrades,buy,hud,hint,reportLines,workload,pressure,backlog,diagnostics,
 dayLabel:'Jour',upgradesTitle:'🏢 Mon entreprise',upgradesHelp:'Investissez : niveaux sans limite, modules du logiciel et contrats de partenaires. Tout se paie avec la caisse de l’entreprise (le QG peut vous envoyer de l’argent).'};

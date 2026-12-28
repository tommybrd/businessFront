// SaaSFront — a software company. The director codes features, fixes bugs, answers support, keeps the servers up and turns leads into paying
// customers; robots take over each station. Customers pay every day; bugs, a busy support desk and downtime make them leave; features bring
// leads and a better conversion. Pure JSON state (see biz-core.js for the crew, the clock and the director).
import {DAY,teamSpeed,makeCrew,movePlayer,playerWork,tickClock,stepPopups,popup,clamp,cost,AUTO_NAMES,UPG,HIRE,speedOf,PLAYER_WORK,soft,earn} from './biz-core.js';
import {num as fmtN,money as fmtM} from './money.js';
import * as CH from './saas-chains.js';
import {saleRow,saleDiag} from './diag.js';
export {DAY,AUTO_NAMES,UPG,HIRE,speedOf};
export const KEY='flux-saas-v1';
export const MISSIONS=[
 {id:'dev',label:'Développer des fonctionnalités',icon:'⌨️'},{id:'bugs',label:'Corriger les bugs',icon:'🐞'},{id:'support',label:'Répondre au support',icon:'🎧'},
 {id:'ops',label:'Surveiller les serveurs',icon:'🖥️'},{id:'qualif',label:'Qualifier les prospects',icon:'🔎'},{id:'demo',label:'Faire des démos',icon:'🎯'},{id:'sales',label:'Conclure les ventes (closing)',icon:'🤝'},{id:'rest',label:'Pause',icon:'💤'}];
export const STATIONS={dev:{x:-6.5,z:-3.2,label:'Développement',icon:'⌨️'},bugs:{x:-6.5,z:3.2,label:'Qualité',icon:'🐞'},support:{x:0,z:-4.4,label:'Support',icon:'🎧'},
 ops:{x:6.8,z:-3.2,label:'Serveurs',icon:'🖥️'},qualif:{x:-2.4,z:1.2,label:'Qualification',icon:'🔎'},demo:{x:1.6,z:1.2,label:'Démos',icon:'🎯'},sales:{x:6.8,z:3.2,label:'Closing',icon:'🤝'}};
export const BOUNDS={x0:-10.5,x1:23.5,z0:-7.2,z1:7.2},DOCK=[0,5.2];
export const PLANS=[{name:'Starter',arpu:3.5},{name:'Pro',arpu:7.5},{name:'Business',arpu:15},{name:'Enterprise',arpu:32}],PLAN_COST=[300,900,2500];
// Prospects nobody calls back go cold (about 1 % per second, ~75 % per day): the backlog has no hard limit, it settles where inflow meets what is lost.
// The sales funnel: every prospect is qualified (40 % are junk), gets a demo (70 % go on) and is then closed. Robots, the director and machines (CRM, chatbot, e-signature) all work the same piles.
const COLD_TIME=120,FEATURE_WORK=45,BUG_WORK=14,TICKET_WORK=8,QUAL_WORK=2,DEMO_WORK=5,CLOSE_WORK=3,JUNK=.4,DEMO_PASS=.7,GHOST_LIFE=DAY*1.5;
// A prospect nobody answers is lost, and the deeper in the funnel it was, the worse the word of mouth (x1 unanswered, x2 qualified but no demo, x3 demo done but never closed): `ghost` fades over ~1.5 days and drags the satisfaction (so the lead flow) down.
export const ghostPenalty=s=>clamp((s.ghost??0)*.01,0,1.5);
export const LEVELS={drip:{name:'Relances automatiques',icon:'📧',group:'Automatisation commerciale',desc:'Les prospects refroidissent 35 % moins vite par niveau',base:160,growth:1.5},
 trial:{name:'Essai gratuit en libre-service',icon:'🆓',group:'Automatisation commerciale',desc:'Transforme seul 0,04 prospect par seconde par niveau en client (conversion à moitié)',base:260,growth:1.55},
 ci:{name:'Intégration continue',icon:'⚙️',desc:'Code et corrections +15 % plus efficaces',base:150,growth:1.5}};
const LINK_IDS=Object.keys(CH.LINKS),noLevels=()=>Object.fromEntries([...Object.keys(LEVELS),...LINK_IDS].map(k=>[k,0]));
// Product modules (bought once): they widen the software (more code = more bugs) and bring one big advantage each.
export const MODULES={api:{name:'API publique',icon:'🔌',price:600,loc:6,desc:'+25 % de prospects (les développeurs vous trouvent) ; +8 % de charge serveur'},
 mobile:{name:'Application mobile',icon:'📱',price:900,loc:9,desc:'+8 points de conversion des prospects'},
 ai:{name:'Assistant IA',icon:'🤖',price:1600,loc:12,desc:'−40 % de tickets de support ; +15 % de charge serveur'},
 analytics:{name:'Tableau de bord analytique',icon:'📊',price:1200,loc:7,desc:'−25 % de départs de clients'},
 market:{name:'Marketplace d’extensions',icon:'🧩',price:2800,loc:14,desc:'+20 % de revenu par client et +20 % de prospects'}};
// Partners: a contract to sign (set-up fee) that pays off every day but costs a commission or a daily fee, and that you can cancel.
export const PARTNERS={reseller:{name:'Revendeur partenaire',icon:'🤝',setup:400,fee:'12 % des recettes',desc:'×1,6 de prospects : il vend votre logiciel contre une commission'},
 cloud:{name:'Hébergeur cloud (CDN, autoscaling)',icon:'☁️',setup:800,fee:'18 $ par mois',desc:'−20 % de charge pour vos serveurs, et des pointes 60 % plus hautes avant la panne'},
 integrator:{name:'Intégrateur d’entreprises',icon:'🏭',setup:1500,fee:'10 % des recettes',desc:'+25 % de revenu par client dès l’offre Business'},
 outsource:{name:'Support externalisé',icon:'🎧',setup:500,fee:'22 $ par mois',desc:'Traite la moitié des tickets sans vous'}};
const FEES={cloud:18,outsource:22},COMMISSION={reseller:.12,integrator:.1},b=x=>x?1:0;
// ---- The automation chains (saas-chains.js), turned into work. One customer asks for this much of each post, in units of work per second ----
const YEAR=12*DAY,ONE={support:.004*TICKET_WORK,bugs:.0004*BUG_WORK,ops:.012},REF=.5;
// A year of contracts at each step of the funnel: contracts per unit of what the step handles, with an ordinary closing rate (REF).
const PER=[(1-JUNK)*DEMO_PASS*REF,(1-JUNK)*DEMO_PASS*REF,DEMO_PASS*REF,REF],STEPS=['','qualif','demo','sales'],STEP_WORK=[0,QUAL_WORK,DEMO_WORK,CLOSE_WORK];
export const linkRate=(s,i)=>CH.linkCap('sales',s.levels[CH.CHAINS.sales.links[i][0]]|0)/YEAR/PER[i];
const weight=(s,k)=>k==='support'?(1-.4*b(s.modules.ai))*(s.partners.outsource?.5:1):k==='bugs'?1+loc(s)/150:loadMul(s);
const handed=(s,k,power)=>power*(k==='bugs'?eff(s):1)/(ONE[k]*weight(s,k));
// The robots at a post, and the autonomous ones: those go where hands are missing, so their force is counted on the weakest chains first.
const powerAt=(s,loop,auto)=>s.helpers.reduce((t,h)=>t+(h.loop!=='rest'&&!!h.autoMode===auto&&(auto||h.loop===loop)?speedOf(h)*teamSpeed(s):0),0);
export function holds(s){const o={};for(const k of CH.HOLD){const chain=CH.chainCap(s,k)/(k==='bugs'?1:weight(s,k)),rob=handed(s,k,powerAt(s,k,false));o[k]={chain,rob,all:chain+rob};}
 let pool=.7*powerAt(s,'',true);for(let n=0;pool>1e-6&&n<4;n++){const L=CH.HOLD.slice().sort((x,y)=>o[x].all-o[y].all),low=o[L[0]].all,same=L.filter(k=>o[k].all<low+.5),next=same.length<L.length?o[L[same.length]].all:Infinity,unit=same.reduce((t,k)=>t+1/handed(s,k,1),0),up=Math.min(next-low,pool/unit);for(const k of same){o[k].rob+=up;o[k].all+=up;}pool-=up*unit;}
 return o;}
export const holdOf=(s,H=holds(s))=>Math.min(...CH.HOLD.map(k=>H[k].all));
export const weakHold=(s,H=holds(s))=>CH.HOLD.reduce((w,k)=>H[k].all<H[w].all?k:w);
// What the sales chain signs in a year, step by step: its machines, the robots and the prospects the product brings by itself.
export function signs(s){const c=closeRate(s)/REF,L=CH.CHAINS.sales.links.map((_,i)=>YEAR*PER[i]*c*(i?linkRate(s,i)+powerAt(s,STEPS[i],false)/STEP_WORK[i]:leadRate(s,true)));return {steps:L,all:Math.min(...L)};}
export const weakLink=(s,k)=>k==='sales'?(L=>L.indexOf(Math.min(...L)))(signs(s).steps):CH.CHAINS[k].links.reduce((w,[id],i,A)=>(s.levels[id]|0)<(s.levels[A[w][0]]|0)?i:w,0);
// The pace of growth: sales stop at a share of what the system holds (0: never). It only counts once the three chains are running.
export const PACE=[[.8,'Prudent'],[.95,'Équilibré'],[0,'À fond']],AUTOS=[0,.1,.25,.5],DEVS=[[0,'Fonctions'],[.5,'Moitié-moitié'],[1,'Outils maison']];
const running=s=>CH.HOLD.every(k=>CH.chainCap(s,k)>0);
export const ceiling=s=>s.pacing&&running(s)?s.lim??(s.lim=holdOf(s)*s.pacing):Infinity;
export const waiting=s=>s.users>=ceiling(s)*.999;
const places=s=>Math.max(0,ceiling(s)-s.users);
// The link to strengthen first: the system when half a year of new customers would fill it, the sales otherwise.
export function nextLink(s){const H=holds(s),k=s.users+signs(s).all/2>holdOf(s,H)*(s.pacing||.9)*.97?weakHold(s,H):'sales',id=CH.CHAINS[k].links[weakLink(s,k)][0];return {k,id,price:CH.linkPrice(id,s.levels[id]|0)};}
function reinforce(s){let left=s.money*(s.autoUp||0),n=0;while(n<60){const q=nextLink(s);if(!(q.price<=left)||s.money<q.price)break;s.money-=q.price;left-=q.price;s.levels[q.id]=(s.levels[q.id]|0)+1;n++;}s.autoN=n;return n;}
export function createSaas(){return {schema:1,money:100,day:1,clock:0,report:0,t:0,player:{x:0,z:5.2,heading:0,moving:false,working:null},helpers:[],nextId:1,popups:[],
 users:3,leads:4,ql:0,dm:0,ghost:0,stats:{q:0,d:0,c:0},devP:0,features:0,bugs:0,tickets:0,opsQ:0,rep:3,down:false,plan:0,boost:0,eventTimer:DAY*2,levels:noLevels(),modules:{},partners:{},downFor:0,
 tool:{support:0,bugs:0,ops:0},toolP:0,dev:0,pacing:.95,autoUp:0,autoN:0,lastDay:null,today:{revenue:0,joined:0,churned:0,shipped:0,down:0,fees:0,cold:0}};}
export const loc=s=>+(2+1.1*s.features+Object.keys(MODULES).reduce((n,k)=>n+(s.modules[k]?MODULES[k].loc:0),0)).toFixed(1);
// Requests the servers can keep waiting before they fall: the more the chain holds, the higher the peak it absorbs.
export const opsCap=s=>Math.round((30+45*ONE.ops*CH.chainCap(s,'ops'))*(s.partners.cloud?1.6:1));
const loadMul=s=>(1+.08*b(s.modules.api)+.15*b(s.modules.ai))*(s.partners.cloud?.8:1);
const opsGrowth=s=>s.users*ONE.ops*loadMul(s);
const eff=s=>1+.15*s.levels.ci;
const ticketRate=s=>s.users*ONE.support*weight(s,'support')*(1+.05*Math.min(s.bugs,12)),bugRate=s=>s.users*.0004*(1+loc(s)/150);
// What each chain does by itself, in units of work per second.
const drainOf=(s,k)=>CH.chainCap(s,k)*ONE[k];
export const conversion=s=>clamp(.2+.025*Math.min(s.features,24)+.08*b(s.modules.mobile)-.08*s.plan,.08,.8)*(s.down?.3:1);
// Every feature brings prospects, but a product with hundreds of them hardly gets any more famous with the next one (FAME: where that settles).
const FAME=250;
// `open`: what would come if the sales were not waiting for the system to be stronger.
export const leadRate=(s,open=false)=>(!open&&waiting(s)?0:1)*(.05+.02*soft(s.features,FAME)*(1-.3*(s.dev??0))+linkRate(s,0))*(1+.25*b(s.modules.api))*(1+.2*b(s.modules.market))*(s.partners.reseller?1.6:1)*(.6+.16*s.rep)*(s.boost>0?3:1)*(s.down?0:1)*(s.share??1);
export const arpu=s=>PLANS[s.plan].arpu*(1+.2*b(s.modules.market))*(s.partners.integrator&&s.plan>=2?1.25:1);
export const income=s=>s.down?0:s.users*arpu(s)/DAY;
// Realistic ceilings: the market counts 20 million client companies (the last ones ever harder to win) and is worth at most 1 Md$ a day.
export const MARKET=2e7,REV_CAP=1e9;
const room=s=>Math.max(0,1-s.users/MARKET);
export const tierOf=s=>s.users>=800?3:s.users>=150?2:s.users>=30?1:0;
export const TIERS=['Garage','Start-up','Scale-up','Groupe'];
// Work: each station takes work units and returns the ones it used.
export const closeRate=s=>clamp(conversion(s)/(.6*.7),.05,.95);
function qualify(s,units){const n=Math.min(units/QUAL_WORK,s.leads);if(n<=0)return 0;s.leads-=n;s.ql+=n*(1-JUNK);s.stats.q+=n;return n*QUAL_WORK;}
function demoStage(s,units){const n=Math.min(units/DEMO_WORK,s.ql);if(n<=0)return 0;s.ql-=n;s.dm+=n*DEMO_PASS;s.stats.d+=n;return n*DEMO_WORK;}
function closeStage(s,units){const c=closeRate(s),n=Math.min(units/CLOSE_WORK,s.dm,places(s)/Math.max(.01,c*room(s)));if(n<=0)return 0;s.dm-=n;{const j=n*c*room(s);s.users+=j;s.today.joined+=j;}s.stats.c+=n;return n*CLOSE_WORK;}
// Home-made tools: each version makes a whole chain 10 % stronger, and asks for a little more work than the last.
export const toolWork=s=>300*(1+.25*CH.HOLD.reduce((t,k)=>t+(s.tool[k]??0),0));
function work(s,loop,units){
 if(loop==='dev'){const T=units*eff(s)*(s.dev??0);if(T>0){s.toolP+=T;const need=toolWork(s);if(s.toolP>=need){s.toolP-=need;const k=weakHold(s);s.tool[k]++;popup(s,`${CH.TOOLS[k][0]} ${CH.TOOLS[k][1]} v${s.tool[k]}`,STATIONS.dev.x,STATIONS.dev.z,'money');}}s.devP+=units*eff(s)*(1-(s.dev??0));while(s.devP>=FEATURE_WORK){s.devP-=FEATURE_WORK;s.features++;s.bugs+=1.2;s.today.shipped++;popup(s,'✨ Fonctionnalité livrée',STATIONS.dev.x,STATIONS.dev.z,'info');}return units;}
 if(loop==='bugs'){const need=s.bugs*BUG_WORK/eff(s),used=Math.min(units,need);if(used<=0)return 0;s.bugs=Math.max(0,s.bugs-used*eff(s)/BUG_WORK);return used;}
 if(loop==='support'){const used=Math.min(units,s.tickets);s.tickets-=used;return used;}
 if(loop==='ops'){const used=Math.min(units,s.opsQ);s.opsQ-=used;return used;}
 if(loop==='qualif')return qualify(s,units);
 if(loop==='demo')return demoStage(s,units);
 if(loop==='sales')return closeStage(s,units);
 return 0;}
export const backlog=(s,loop)=>loop==='dev'?1e9:loop==='bugs'?s.bugs*BUG_WORK:loop==='support'?s.tickets:loop==='ops'?s.opsQ:loop==='qualif'?s.leads*QUAL_WORK:loop==='demo'?s.ql*DEMO_WORK:loop==='sales'?s.dm*CLOSE_WORK:0;
export const pressure=(s,loop)=>loop==='dev'?.3:loop==='bugs'?s.bugs/8:loop==='support'?s.tickets/(TICKET_WORK*6):loop==='ops'?s.opsQ/opsCap(s):loop==='qualif'?s.leads/16:loop==='demo'?s.ql/8:loop==='sales'?s.dm/6:0;
// Where an autonomous robot goes. Each station asks for hands in units of work per second: what comes in, plus what waits, to be cleared in a minute
// or so, less what the machines do. The queues of the sales funnel can hold thousands, so what each station may ask for is capped to a share of the
// crew: bugs, support and servers always get theirs (a small crew does not run after a lone bug, nor to servers that are nearly idle). A sale nearly made is worth more than a new prospect, so the end of the funnel comes first,
// and nobody feeds a step whose own queue already overflows (`room`: the work waiting there, in seconds of the whole crew).
const WORTH={ops:3,support:1,bugs:4,sales:2,demo:1.5,qualif:1,dev:1};
export function needOf(s,loop,power){const upTo=(share,v)=>Math.min(power*share,Math.max(0,v)),load=s.opsQ/opsCap(s),room=next=>clamp(1.5-next/(power*20),0,1);
 if(loop==='ops')return load<.1?0:Math.max(0,opsGrowth(s)-drainOf(s,'ops'))+(load>.25?s.opsQ/30:0);
 if(loop==='support')return upTo(Math.max(.2,.6/power),ticketRate(s)-drainOf(s,'support')+s.tickets/90);
 if(loop==='bugs')return power<4&&s.bugs<1?0:upTo(1,(bugRate(s)*BUG_WORK-drainOf(s,'bugs')*(1+loc(s)/150)+s.bugs/20*BUG_WORK)/eff(s));
 if(loop==='qualif')return upTo(.6,(leadRate(s)+s.leads/60-linkRate(s,1))*QUAL_WORK)*room(s.ql*DEMO_WORK);
 if(loop==='demo')return upTo(.6,(s.ql/20-linkRate(s,2))*DEMO_WORK)*room(s.dm*CLOSE_WORK);
 if(loop==='sales')return upTo(.6,waiting(s)?0:(s.dm/10-linkRate(s,3))*CLOSE_WORK);
 return loop==='dev'?power*(s.features<24?.35:.02):0;}
// The station that needs hands most, counting the robots already there; a robot does not leave its station for a small difference.
function mostNeeded(s,h){const own=h?speedOf(h):1,hands={},power=s.helpers.reduce((t,o)=>t+(o.loop==='rest'?0:speedOf(o)),h?0:1);for(const o of s.helpers)if(o!==h)hands[o.loop]=(hands[o.loop]??0)+speedOf(o);
 let best='dev',bv=-1;for(const m of MISSIONS){if(m.id==='rest')continue;const n=hands[m.id]??0,need=needOf(s,m.id,power),v=WORTH[m.id]*need/(n+own*.5)*(n>=need?.1:1)*(h?.loop===m.id?1.3:1);if(v>bv){bv=v;best=m.id;}}return best;}
export const crew=makeCrew({missions:MISSIONS,stations:STATIONS,dock:DOCK,work,backlog,pressure,mostNeeded});
export const manage=(s,a,k,n)=>crew.manage(s,a,k,n);
export const {missionsFor,hirePrice,hireBlock,upgradePrice,upgradeBlock,assign:assignMission,workload}=crew;
function sim(s,dt){const L=s.levels,users=s.users,M=s.modules,P=s.partners,full=waiting(s);s.lim=null;
 // While the sales wait for the system, the prospects wait too: nobody goes cold, nobody is offended.
 if(full)s.ghost=(s.ghost??0)*Math.max(0,1-dt/GHOST_LIFE);else{const ct=COLD_TIME*(1+.35*L.drip),c0=s.leads*dt/ct,c1=s.ql*dt/(ct*2),c2=s.dm*dt/(ct*2);s.leads+=leadRate(s)*dt-c0;s.ql-=c1;s.dm-=c2;s.today.cold=(s.today.cold??0)+c0+c1+c2;s.ghost=(s.ghost??0)*Math.max(0,1-dt/GHOST_LIFE)+c0+2*c1+3*c2;}
 qualify(s,linkRate(s,1)*QUAL_WORK*dt);demoStage(s,linkRate(s,2)*DEMO_WORK*dt);closeStage(s,linkRate(s,3)*CLOSE_WORK*dt);
 if(L.trial&&s.leads>0&&!full){const n=Math.min(s.leads,L.trial*.04*dt),c=conversion(s)*.5;s.leads-=n;{const j=n*c*room(s);s.users+=j;s.today.joined+=j;}}
 s.tickets=Math.max(0,s.tickets+(ticketRate(s)-drainOf(s,'support'))*dt);s.bugs=Math.max(0,s.bugs+(bugRate(s)-drainOf(s,'bugs')*(1+loc(s)/150)/BUG_WORK)*dt);
 s.opsQ=Math.max(0,s.opsQ+(opsGrowth(s)-drainOf(s,'ops'))*dt);
 const cap=opsCap(s);if(!s.down&&s.opsQ>cap){s.down=true;s.downFor=0;s.today.down++;popup(s,'🔥 Panne des serveurs !',STATIONS.ops.x,STATIONS.ops.z,'bad');}else if(s.down&&s.opsQ<cap*.5){s.down=false;popup(s,'✅ Serveurs rétablis',STATIONS.ops.x,STATIONS.ops.z,'info');}
 if(s.down)s.downFor+=dt;
 const late=Math.min(s.tickets/TICKET_WORK,15),churn=(.015+.003*Math.min(s.bugs,25)+.008*late+(s.down?.08:0))*(1-.25*b(M.analytics)),lost=Math.min(s.users,users*churn/DAY*dt);s.users-=lost;s.today.churned+=lost;
 const target=clamp(5-ghostPenalty(s)-.12*Math.min(s.bugs,15)-.1*late-(s.down?1.5:0)+.05*Math.min(s.features,10)+(s.gov?.qual??0),.5,5);s.rep+=(target-s.rep)*Math.min(1,dt/30);
 const inc=earn(s,income(s)*dt,REV_CAP),com=inc*(COMMISSION.reseller*b(P.reseller)+COMMISSION.integrator*b(P.integrator));s.money+=inc-com;s.today.revenue+=inc-com;s.today.fees+=com;
 for(const k of Object.keys(FEES))if(P[k]){const f=Math.min(Math.max(0,s.money),FEES[k]*(s.proc?.services??1)*dt/DAY);s.money-=f;s.today.fees+=f;}
 s.boost=Math.max(0,s.boost-dt);s.eventTimer-=dt;if(s.eventTimer<=0){s.eventTimer=DAY*(2+Math.random()*2);s.boost=25;popup(s,'📣 Un influenceur vous cite : afflux de prospects !',0,0,'money');}}
// How long an outage lasts: the queue of requests must fall under half of the capacity; only the director or a robot on the servers empties it.
export const drain=s=>{let u=0;for(const h of s.helpers)if(h.at==='ops'&&!h.moving&&h.loop!=='rest'&&!h.charging)u+=speedOf(h);if(s.player.working==='ops')u+=PLAYER_WORK;return u;};
export function outage(s){const cap=opsCap(s),g=opsGrowth(s),d=drain(s)+drainOf(s,'ops'),net=d-g,target=Math.round(cap*.5);
 return {down:s.down,queue:Math.round(s.opsQ),cap,load:s.opsQ/cap,target,since:Math.round(s.downFor),drain:d,growth:g,eta:s.down&&net>.01?Math.ceil(Math.max(0,s.opsQ-target)/net):null};}
function endDay(s){reinforce(s);const T=s.today,r={revenue:Math.round(T.revenue),joined:Math.round(T.joined),churned:Math.round(T.churned),shipped:T.shipped,down:T.down,fees:Math.round(T.fees),own:Math.round(T.own??0),cold:Math.round(T.cold??0),sat:Math.round(T.sat??0),users:Math.round(s.users),bugs:Math.round(s.bugs),rep:+s.rep.toFixed(1)};s.today={revenue:0,joined:0,churned:0,shipped:0,down:0,fees:0,cold:0};return r;}
export function stepSaas(s,dt,input={x:0,z:0}){if(s.replica)return;s.t+=dt;movePlayer(s,dt,input,BOUNDS);crew.step(s,dt);playerWork(s,dt,STATIONS,(st,id,u)=>work(st,id,u));sim(s,dt);tickClock(s,dt,endDay);stepPopups(s,dt);}
export function loadSaas(raw){const s={...createSaas(),...raw};s.player={...createSaas().player,...(raw?.player??{})};s.levels={...createSaas().levels,...(raw?.levels??{})};s.tool={...createSaas().tool,...(raw?.tool??{})};for(const k of CH.HOLD)s.tool[k]=clamp(s.tool[k]|0,0,999);if(!(s.toolP>=0))s.toolP=0;if(!DEVS.some(d=>d[0]===s.dev))s.dev=0;if(!PACE.some(p=>p[0]===s.pacing))s.pacing=.95;if(!AUTOS.includes(s.autoUp))s.autoUp=0;s.lim=null;s.today={...createSaas().today,...(raw?.today??{})};if(Number.isFinite(s.users))s.users=Math.min(s.users,MARKET);
 for(const k of ['users','leads','ql','dm','ghost','devP','features','bugs','tickets','opsQ','rep','money','boost'])if(!Number.isFinite(s[k]))s[k]=createSaas()[k];s.helpers=Array.isArray(s.helpers)?s.helpers:[];s.popups=[];s.plan=clamp(s.plan|0,0,PLANS.length-1);s.nextId=Math.max(s.nextId||1,1+Math.max(0,...s.helpers.map(h=>h.id|0)));
 s.modules={...(raw?.modules??{})};for(const k of Object.keys(s.modules))if(!MODULES[k]||!s.modules[k])delete s.modules[k];s.partners={...(raw?.partners??{})};for(const k of Object.keys(s.partners))if(!PARTNERS[k]||!s.partners[k])delete s.partners[k];if(!Number.isFinite(s.downFor))s.downFor=0;
 // A save from before the chains: its levels become links, the new links start where they hold the customers of the day.
 if(raw?.levels&&!('tri' in raw.levels)){const u=s.users*1.15;Object.assign(s.levels,CH.convert(raw.levels,{support:u*weight(s,'support'),bugs:u,ops:u*weight(s,'ops'),sales:s.users*.35}));if(s.users>60)s.chained=s.day;s.down=false;s.opsQ=Math.min(s.opsQ,opsCap(s)*.2);if(s.fin?.at)s.fin.at.own=null;}
 for(const k of Object.keys(s.levels))if(LEVELS[k]||CH.LINKS[k])s.levels[k]=clamp(s.levels[k]|0,0,999);else delete s.levels[k];return crew.fix(s);}
// ---- Upgrades (bought in the "Entreprise" panel): levels without limit, one-off product modules, partner contracts ----
export function upgrades(s){const out=Object.entries(LEVELS).sort((x,y)=>(x[1].group?1:0)-(y[1].group?1:0)).map(([id,L])=>{const n=s.levels[id],price=cost(L.base,L.growth,n);return {id,group:L.group??'Infrastructure et équipe',name:L.name,icon:L.icon,desc:L.desc,level:n,price,why:'',afford:s.money>=price,priceAt:k=>cost(L.base,L.growth,n+k),spent:()=>{let t=0;for(let i=0;i<n;i++)t+=cost(L.base,L.growth,i);return t;}};});
 const pp=s.plan>=PLANS.length-1?null:PLAN_COST[s.plan];out.push({id:'plan',spent:()=>PLAN_COST.slice(0,s.plan).reduce((t,v)=>t+v,0),group:'Offre commerciale',name:'Offre : '+PLANS[s.plan].name+(pp==null?'':' → '+PLANS[s.plan+1].name),icon:'💳',desc:pp==null?'Toutes les offres sont ouvertes':`Chaque client paie ${PLANS[s.plan+1].arpu} $ par mois au lieu de ${PLANS[s.plan].arpu} $, mais convertit moins`,level:s.plan,max:PLANS.length-1,price:pp,why:pp==null?'niveau maximum':'',afford:pp!=null&&s.money>=pp});
 for(const [id,M] of Object.entries(MODULES)){const own=!!s.modules[id];out.push({id:'mod:'+id,spent:()=>own?M.price:0,group:'Le logiciel (modules)',name:M.name,icon:M.icon,desc:M.desc+` · +${M.loc} kLOC`,level:own?1:0,max:1,price:own?null:M.price,why:own?'Livré':'',afford:!own&&s.money>=M.price,owned:own});}
 for(const [id,P] of Object.entries(PARTNERS)){const own=!!s.partners[id];out.push({id:'par:'+id,spent:()=>own?P.setup:0,group:'Partenaires (contrats)',name:P.name,icon:P.icon,desc:`${P.desc} · coût : ${P.fee}`,level:own?1:0,max:1,price:own?null:P.setup,why:own?'Contrat actif':'',afford:!own&&s.money>=P.setup,owned:own,cancel:own?'stop:'+id:null,priceLabel:own?null:`Signer · ${P.setup} $`});}
 return out;}
export const chainSpent=CH.spent;
export function buy(s,id){if(id.startsWith('ch:')){const k=id.slice(3),L=CH.LINKS[k],p=L&&CH.linkPrice(k,s.levels[k]|0);if(!L||s.money<p)return false;s.money-=p;s.levels[k]=(s.levels[k]|0)+1;popup(s,`${L.icon} ${L.name} niveau ${s.levels[k]}`,s.player.x,s.player.z,'info');return true;}
 if(id.startsWith('stop:')){const k=id.slice(5);if(!s.partners[k])return false;delete s.partners[k];popup(s,`${PARTNERS[k].icon} Contrat résilié`,s.player.x,s.player.z,'bad');return true;}
 const u=upgrades(s).find(x=>x.id===id);if(!u||u.price==null||s.money<u.price)return false;s.money-=u.price;
 if(id==='plan')s.plan++;else if(id.startsWith('mod:'))s.modules[id.slice(4)]=true;else if(id.startsWith('par:'))s.partners[id.slice(4)]=true;else s.levels[id]++;
 popup(s,`${u.icon} ${u.name.split(' :')[0]} ${id.startsWith('mod:')?'livré':id.startsWith('par:')?'signé':'+1'}`,s.player.x,s.player.z,'info');return true;}
// ---- What the page shows ----
const fmt=v=>fmtN(v);
export function hud(s){const o=outage(s);return [{id:'users',label:'Clients',value:fmt(s.users),title:'Clients qui paient chaque mois'},
 {id:'daily',label:'Par an',value:fmtM(s.users*arpu(s)*12),title:'Revenu récurrent d’une année (offre '+PLANS[s.plan].name+')'},
 {id:'rep',label:'Satisfaction',value:'★ '+s.rep.toFixed(1),title:'Baisse avec les bugs, le support en retard et les pannes'},
 {id:'infra',label:'Serveurs',value:o.down?(o.eta!=null?`🔥 Panne ~${o.eta} s`:'🔥 Panne bloquée'):'✅ '+Math.round(100*Math.min(1,o.load))+' %',title:o.down?`Panne depuis ${o.since} s : la file de requêtes (${o.queue}) doit retomber sous ${o.target}. ${o.eta!=null?'À ce rythme : environ '+o.eta+' s.':'Personne ne la vide : placez-vous sur 🖥️ Serveurs ou envoyez un robot.'}`:`Charge des serveurs : ${o.queue}/${o.cap}. Au-delà de 100 %, panne.`},
 {id:'size',label:TIERS[tierOf(s)],value:loc(s)+' kLOC',title:'Taille du logiciel : plus il est gros, plus il génère de bugs'}];}
export function hint(s){const o=outage(s);
 if(s.down)return o.eta!=null?`🔥 Panne depuis ${o.since} s : la file (${o.queue}) doit passer sous ${o.target}. Retour dans ~${o.eta} s grâce à l’équipe sur 🖥️ Serveurs.`:o.drain>0?`🔥 Panne depuis ${o.since} s : l’équipe aux serveurs ne suffit pas (elle vide ${o.drain.toFixed(1)}/s, la file grossit de ${o.growth.toFixed(1)}/s). Renforcez la chaîne Serveurs dans 🔗 Automatisation, ou ajoutez des robots 🖥️.`:`🔥 Panne depuis ${o.since} s : la file (${o.queue}) doit passer sous ${o.target} et personne ne la vide ! Placez-vous sur 🖥️ Serveurs ou envoyez un robot.`;
 if(!s.features)return 'Placez-vous sur le poste ⌨️ Développement pour coder votre première fonctionnalité.';
 if(o.load>.75)return `⚠️ Les serveurs sont chargés à ${Math.round(o.load*100)} % : au-delà de 100 %, panne. Renforcez la chaîne Serveurs dans 🔗 Automatisation, ou mettez un robot sur 🖥️.`;
 if(s.tickets/TICKET_WORK>6)return '🎧 Le support déborde : renforcez la chaîne Support dans 🔗 Automatisation, ou mettez un robot.';if(s.bugs>8)return '🐞 Les bugs s’accumulent : renforcez la chaîne Qualité dans 🔗 Automatisation, ou corrigez-les.';
 if(s.chained===s.day)return '🔗 Nouveau : vos machines forment quatre chaînes. Ouvrez 🔗 Automatisation, vos niveaux y sont repris.';
 if(waiting(s))return `🚦 Le système est plein : renforcez ${CH.LINKS[nextLink(s).id].icon} ${CH.LINKS[nextLink(s).id].name} dans 🔗 Automatisation pour accueillir d’autres clients.`;
 if(s.leads>10)return '🔎 Des prospects attendent : un robot à la Qualification, puis aux Démos et au Closing, ou la chaîne Ventes dans 🔗 Automatisation.';if(s.ql>8||s.dm>6)return '🎯 Les dossiers s’accumulent dans l’entonnoir : équilibrez les robots, ou montez 🎯 Démontrer et ✍️ Signer dans 🔗 Automatisation.';if(!s.helpers.length)return 'Embauchez un robot dans 🤖 Équipe : il tient un poste à votre place.';return 'Ouvrez 🔗 Automatisation pour tenir plus de clients, et 🏢 Mon entreprise pour investir.';}
// What can be sold now: is the software online, room for more customers, and the contracts ready to sign (diag.js).
export function diagnostics(s){const o=outage(s),dm=Math.round(s.dm),left=Math.max(0,1-o.load);
 return saleDiag([saleRow('ops','💻','Le logiciel',o.down?'en panne':'en vente',o.down?0:1,o.down?'bad':'ok',o.down?`Arrêté depuis ${o.since} s : aucune vente possible.`:'En ligne, les clients peuvent s’en servir.'),
  saleRow('room','👥','Place pour de nouveaux clients',`${Math.round(left*100)} %`,left,left<=0?'bad':left<.3?'warn':'ok',left<.3?'Les serveurs sont presque pleins : la panne menace.':'Les serveurs peuvent en accueillir d’autres.'),
  saleRow('sales','🤝','Contrats prêts à signer',fmt(dm),dm/6,dm?'ok':'warn',dm?'Démonstration faite : il ne reste qu’à conclure.':'Aucun prospect prêt à signer.')],
  [['Image commerciale',ghostPenalty(s)<.05?'🙂 saine':`😠 −${ghostPenalty(s).toFixed(1)} ★ (prospects restés sans réponse)`],['Clients',fmt(s.users)+' ('+TIERS[tierOf(s)]+')'],['Revenu',fmtM(s.users*arpu(s)*12)+' par an'],['Prospects en cours',fmt(s.leads+s.ql+s.dm)]],'Tout est prêt à vendre.');}
// What a managing director does here: the link that holds the company back, before the rest.
const wish=s=>{const q=nextLink(s),L=CH.LINKS[q.id];return {hold:[],more:[{p:q.price,cmd:['buy','ch:'+q.id],t:`${L.icon} ${CH.CHAINS[q.k].name} : ${L.name}`}]};};
export const GAME={id:'saas',key:KEY,name:'SaaSFront',tagline:'Logiciel SaaS',icon:'💻',bg:'#cfe3f7',missions:MISSIONS,stations:STATIONS,bounds:BOUNDS,dock:DOCK,create:createSaas,load:loadSaas,step:stepSaas,manage,assign:assignMission,crew,wish,upgrades,buy,hud,hint,workload,pressure,backlog,diagnostics,
 dayLabel:'Jour',upgradesTitle:'🏢 Mon entreprise',upgradesHelp:'Investissez : niveaux sans limite, modules du logiciel et contrats de partenaires. Tout se paie avec la caisse de l’entreprise (le QG peut vous envoyer de l’argent).'};

// TubeFront — a YouTube channel. Ideas become videos on a production line (idea → shooting → editing → thumbnail and title), each published
// video earns views for a few days (ads, sponsors, new subscribers) and the comments must be answered or the audience cools down. The director
// works by standing on a station; robots take over each one. Pure JSON state (see biz-core.js for the crew, the clock and the director).
import {DAY,makeCrew,movePlayer,playerWork,tickClock,stepPopups,popup,clamp,cost,AUTO_NAMES,UPG,HIRE,speedOf} from './biz-core.js';
export {DAY,AUTO_NAMES,UPG,HIRE,speedOf};
export const KEY='flux-tube-v1';
export const MISSIONS=[
 {id:'idea',label:'Chercher des idées et suivre les tendances',icon:'💡'},{id:'film',label:'Tourner les vidéos',icon:'🎥'},{id:'edit',label:'Monter les vidéos',icon:'✂️'},
 {id:'thumb',label:'Miniatures, titres et publication',icon:'🖼️'},{id:'community',label:'Répondre aux commentaires',icon:'💬'},{id:'rest',label:'Pause',icon:'💤'}];
export const STATIONS={idea:{x:-7,z:-3.4,label:'Idées',icon:'💡'},film:{x:-1.2,z:-4.4,label:'Plateau',icon:'🎥'},edit:{x:5.2,z:-3.6,label:'Montage',icon:'✂️'},
 thumb:{x:7.4,z:3.2,label:'Publication',icon:'🖼️'},community:{x:-6.6,z:3.2,label:'Communauté',icon:'💬'}};
export const BOUNDS={x0:-10.5,x1:10.5,z0:-7.2,z1:7.2},DOCK=[0,5.2];
const IDEA_WORK=30,FILM_WORK=60,EDIT_WORK=50,THUMB_WORK=20,COMMENT_WORK=6,IDEA_CAP=4,RAW_CAP=4,CUT_CAP=4,LIFE=6*DAY;
export const TRENDS=[{name:'🔥 Défi du moment',mult:1.7},{name:'🎮 Jeu de la semaine',mult:1.5},{name:'📱 Nouveau gadget',mult:1.4},{name:'🍳 Recette virale',mult:1.6},{name:'🏖️ Vlog de vacances',mult:1.3}];
export const LEVELS={cam:{name:'Caméra',icon:'📷',desc:'Qualité des vidéos +10 % par niveau',base:120,growth:1.5,max:8},mic:{name:'Micro et son',icon:'🎙️',desc:'Qualité des vidéos +8 % par niveau',base:100,growth:1.5,max:8},
 light:{name:'Éclairage et décor',icon:'💡',desc:'Qualité des vidéos +8 % par niveau',base:100,growth:1.5,max:8},pc:{name:'PC de montage',icon:'🖥️',desc:'Tournage et montage +15 % plus rapides',base:150,growth:1.5,max:8},
 seo:{name:'Titres et miniatures',icon:'🖼️',desc:'+10 % de vues par niveau',base:140,growth:1.5,max:8},subt:{name:'Sous-titres et langues',icon:'🌍',desc:'+12 % d’audience par niveau',base:160,growth:1.55,max:8},
 ads:{name:'Monétisation',icon:'💶',desc:'+6 $ pour mille vues',base:180,growth:1.55,max:8},deal:{name:'Agent et sponsors',icon:'🤝',desc:'Un sponsor paie chaque vidéo dès 500 abonnés',base:400,growth:1.8,max:5}};
export function createTube(){return {schema:1,money:60,day:1,clock:0,report:0,t:0,player:{x:0,z:5.2,heading:0,moving:false,working:null},helpers:[],nextId:1,popups:[],
 subs:20,views:0,published:0,ideas:1,raw:0,cut:0,ideaP:0,filmP:0,editP:0,thumbP:0,comments:0,videos:[],trend:null,levels:{cam:0,mic:0,light:0,pc:0,seo:0,subt:0,ads:0,deal:0},
 lastDay:null,today:{revenue:0,views:0,subs:0,videos:0,sponsors:0}};}
const L=s=>s.levels,eff=s=>1+.15*L(s).pc;
export const loyalty=s=>clamp(1.05-.03*(s.comments/COMMENT_WORK),.6,1.05);
export const quality=s=>1+.1*L(s).cam+.08*L(s).mic+.08*L(s).light;
export const rpm=s=>22+6*L(s).ads;
// Views a video brings per day: the channel's audience, the video's quality and trend, its age (they fade in a few days).
export const dayViews=(s,v)=>(800+1.2*s.subs)*v.q*v.boost*(1+.1*L(s).seo)*(1+.12*L(s).subt)*loyalty(s)*.6**(v.age/DAY);
function publish(s){s.cut--;s.published++;s.today.videos++;const tr=s.trend&&s.trend.t>0?s.trend:null,viral=Math.random()<.04;let boost=(tr?tr.mult:1)*(viral?6:1);
 const q=quality(s)*(.92+Math.random()*.16);s.videos.push({id:s.nextId++,age:0,q,boost});
 popup(s,viral?'🚀 Vidéo virale !':tr?`📈 Publiée en pleine tendance ${tr.name}`:'▶️ Vidéo publiée',STATIONS.thumb.x,STATIONS.thumb.z,viral?'money':'info');
 if(L(s).deal>0&&s.subs>=500){const fee=Math.round(25*L(s).deal*(1+s.subs/2000));s.money+=fee;s.today.revenue+=fee;s.today.sponsors+=fee;popup(s,`🤝 Sponsor : +${fee} $`,STATIONS.thumb.x,STATIONS.thumb.z-1,'money');}}
// Work: each station takes work units and returns the ones it used. A stage only advances when it has something to work on and room for the result.
function work(s,loop,units){
 if(loop==='idea'){if(s.ideas>=IDEA_CAP)return 0;s.ideaP+=units;while(s.ideaP>=IDEA_WORK&&s.ideas<IDEA_CAP){s.ideaP-=IDEA_WORK;s.ideas++;}if(s.ideas>=IDEA_CAP)s.ideaP=0;return units;}
 if(loop==='film'){if(s.ideas<1||s.raw>=RAW_CAP)return 0;s.filmP+=units*eff(s);if(s.filmP>=FILM_WORK){s.filmP-=FILM_WORK;s.ideas--;s.raw++;}return units;}
 if(loop==='edit'){if(s.raw<1||s.cut>=CUT_CAP)return 0;s.editP+=units*eff(s);if(s.editP>=EDIT_WORK){s.editP-=EDIT_WORK;s.raw--;s.cut++;}return units;}
 if(loop==='thumb'){if(s.cut<1)return 0;s.thumbP+=units;if(s.thumbP>=THUMB_WORK){s.thumbP-=THUMB_WORK;publish(s);}return units;}
 if(loop==='community'){const used=Math.min(units,s.comments);s.comments-=used;return used;}
 return 0;}
export const backlog=(s,loop)=>loop==='idea'?(s.ideas<IDEA_CAP?1:0):loop==='film'?(s.ideas>=1&&s.raw<RAW_CAP?1:0):loop==='edit'?(s.raw>=1&&s.cut<CUT_CAP?1:0):loop==='thumb'?(s.cut>=1?1:0):loop==='community'?s.comments:0;
export const pressure=(s,loop)=>loop==='idea'?(s.ideas<IDEA_CAP?.15+.6*(1-s.ideas/IDEA_CAP):0):loop==='film'?(s.raw>=RAW_CAP?0:s.ideas/IDEA_CAP):loop==='edit'?(s.cut>=CUT_CAP?0:s.raw/RAW_CAP):loop==='thumb'?s.cut/CUT_CAP:loop==='community'?s.comments/(COMMENT_WORK*8):0;
function mostNeeded(s,h){let best='idea',bv=-1;for(const m of MISSIONS){if(m.id==='rest')continue;const n=s.helpers.filter(o=>o!==h&&o.loop===m.id).length,v=pressure(s,m.id)/(1+.6*n);if(v>bv){bv=v;best=m.id;}}return best;}
export const crew=makeCrew({missions:MISSIONS,stations:STATIONS,dock:DOCK,work,backlog,pressure,mostNeeded});
export const manage=(s,a,k,n)=>crew.manage(s,a,k,n);
export const {missionsFor,hirePrice,hireBlock,upgradePrice,upgradeBlock,assign:assignMission,workload}=crew;
function sim(s,dt){s.comments+=s.subs*.00008*COMMENT_WORK*dt;
 let rev=0,views=0;for(const v of s.videos){const dv=dayViews(s,v)/DAY*dt;views+=dv;v.age+=dt;}
 s.videos=s.videos.filter(v=>v.age<LIFE);rev=views*rpm(s)/1000;const gain=views*.012*loyalty(s);s.views+=views;s.subs+=gain;s.money+=rev;s.today.revenue+=rev;s.today.views+=views;s.today.subs+=gain;
 if(s.trend){s.trend.t-=dt;if(s.trend.t<=0)s.trend=null;}}
function endDay(s){const T=s.today,r={revenue:Math.round(T.revenue),views:Math.round(T.views),subs:Math.round(T.subs),videos:T.videos,sponsors:T.sponsors,total:Math.round(s.subs)};s.today={revenue:0,views:0,subs:0,videos:0,sponsors:0};
 if(!s.trend&&Math.random()<.55){const t=TRENDS[Math.floor(Math.random()*TRENDS.length)];s.trend={name:t.name,mult:t.mult,t:DAY*1.5};popup(s,`📈 Tendance : ${t.name} (×${t.mult})`,0,0,'money');}return r;}
export function stepTube(s,dt,input={x:0,z:0}){if(s.replica)return;s.t+=dt;movePlayer(s,dt,input,BOUNDS);crew.step(s,dt);playerWork(s,dt,STATIONS,(st,id,u)=>work(st,id,u));sim(s,dt);tickClock(s,dt,endDay);stepPopups(s,dt);}
export function loadTube(raw){const d=createTube(),s={...d,...raw};s.player={...d.player,...(raw?.player??{})};s.levels={...d.levels,...(raw?.levels??{})};s.today={...d.today,...(raw?.today??{})};
 for(const k of ['subs','views','published','ideas','raw','cut','ideaP','filmP','editP','thumbP','comments','money'])if(!Number.isFinite(s[k]))s[k]=d[k];
 s.helpers=Array.isArray(s.helpers)?s.helpers:[];s.videos=Array.isArray(s.videos)?s.videos.filter(v=>Number.isFinite(v?.age)&&v.q>0):[];s.popups=[];s.nextId=Math.max(s.nextId||1,1+Math.max(0,...s.helpers.map(h=>h.id|0),...s.videos.map(v=>v.id|0)));
 for(const k of Object.keys(LEVELS))s.levels[k]=clamp(s.levels[k]|0,0,LEVELS[k].max);return crew.fix(s);}
export function upgrades(s){return Object.entries(LEVELS).map(([id,Lv])=>{const n=s.levels[id],price=n>=Lv.max?null:cost(Lv.base,Lv.growth,n);return {id,name:Lv.name,icon:Lv.icon,desc:Lv.desc,level:n,max:Lv.max,price,why:price==null?'niveau maximum':'',afford:price!=null&&s.money>=price};});}
export function buy(s,id){const u=upgrades(s).find(x=>x.id===id);if(!u||u.price==null||s.money<u.price)return false;s.money-=u.price;s.levels[id]++;popup(s,`${u.icon} ${u.name} +1`,s.player.x,s.player.z,'info');return true;}
export const viewsPerDay=s=>s.videos.reduce((t,v)=>t+dayViews(s,v),0);
export const hud=s=>[{id:'subs',label:'Abonnés',value:Math.floor(s.subs).toLocaleString('fr-FR'),title:'Abonnés de la chaîne'},
 {id:'views',label:'Vues / jour',value:Math.round(viewsPerDay(s)).toLocaleString('fr-FR'),title:'Vues que rapportent aujourd’hui les vidéos récentes'},
 {id:'trend',label:'Tendance',value:s.trend?`${s.trend.name} ×${s.trend.mult}`:'—',title:'Une vidéo publiée pendant une tendance gagne en vues'},
 {id:'vids',label:'Vidéos',value:s.published,title:'Vidéos publiées'}];
export function hint(s){if(!s.published&&s.ideas<1)return 'Placez-vous sur 💡 Idées pour trouver une idée, puis passez au 🎥 Plateau.';if(s.comments/COMMENT_WORK>6)return '💬 Les commentaires s’accumulent : l’audience se refroidit, répondez-y.';
 if(s.trend)return `📈 Tendance ${s.trend.name} : publiez vite pour en profiter.`;if(s.cut>=CUT_CAP)return '🖼️ Des vidéos montées attendent la publication.';if(!s.helpers.length)return 'Embauchez un robot dans 🤖 Équipe : il tient un poste de la chaîne à votre place.';return 'Surveillez la charge de chaque poste dans 🤖 Équipe.';}
export const reportLines=s=>s.lastDay?[['Recettes',s.lastDay.revenue+' $'],['Vues',s.lastDay.views.toLocaleString('fr-FR')],['Nouveaux abonnés','+'+s.lastDay.subs],['Vidéos publiées',s.lastDay.videos],['Sponsors',s.lastDay.sponsors+' $'],['Abonnés',s.lastDay.total.toLocaleString('fr-FR')]]:[];
export const GAME={id:'tube',key:KEY,name:'TubeFront',tagline:'Chaîne YouTube',icon:'🎬',bg:'#f6d3d0',missions:MISSIONS,stations:STATIONS,bounds:BOUNDS,dock:DOCK,create:createTube,load:loadTube,step:stepTube,manage,assign:assignMission,crew,upgrades,buy,hud,hint,reportLines,workload,pressure,backlog,
 dayLabel:'Jour',upgradesTitle:'🎬 Ma chaîne',upgradesHelp:'Améliorez le matériel et la chaîne : tout se paie avec la caisse de l’entreprise (le QG peut vous envoyer de l’argent).'};

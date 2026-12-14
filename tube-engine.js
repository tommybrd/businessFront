// TubeFront — a YouTube channel. Ideas become videos on a production line (idea → shooting → editing → thumbnail and title), each published
// video earns views for a few days (ads, sponsors, new subscribers) and the comments must be answered or the audience cools down. The director
// works by standing on a station; robots take over each one. Pure JSON state (see biz-core.js for the crew, the clock and the director).
import {DAY,makeCrew,movePlayer,playerWork,tickClock,stepPopups,popup,clamp,cost,AUTO_NAMES,UPG,HIRE,speedOf,PLAYER_WORK,soft,earn} from './biz-core.js';
import {money as fmtM,num as fmtN} from './money.js';
export {DAY,AUTO_NAMES,UPG,HIRE,speedOf};
export const KEY='flux-tube-v1';
export const MISSIONS=[
 {id:'idea',label:'Chercher des idées et suivre les tendances',icon:'💡'},{id:'film',label:'Tourner les vidéos',icon:'🎥'},{id:'edit',label:'Monter les vidéos',icon:'✂️'},
 {id:'thumb',label:'Miniatures, titres et publication',icon:'🖼️'},{id:'community',label:'Répondre aux commentaires',icon:'💬'},{id:'rest',label:'Pause',icon:'💤'}];
export const STATIONS={idea:{x:-7,z:-3.4,label:'Idées',icon:'💡'},film:{x:-1.2,z:-4.4,label:'Plateau',icon:'🎥'},edit:{x:5.2,z:-3.6,label:'Montage',icon:'✂️'},
 thumb:{x:7.4,z:3.2,label:'Publication',icon:'🖼️'},community:{x:-6.6,z:3.2,label:'Communauté',icon:'💬'}};
export const BOUNDS={x0:-10.5,x1:10.5,z0:-7.2,z1:7.2},DOCK=[0,5.2];
const IDEA_WORK=30,FILM_WORK=60,EDIT_WORK=50,THUMB_WORK=20,COMMENT_WORK=6,LIFE=6*DAY,GHOST_LIFE=DAY*1.5;
// Every buffer of the line (ideas, rushes, cuts) holds 4 + 2 per « File de production » level, so a faster line is never starved by a tiny queue.
export const qcap=s=>4+2*(s.levels.queue|0);
// Machines: each one does the work of a station by itself, in work units per second per level (a robot does about 1).
export const MACHINES={mIdea:{loop:'idea',rate:.6},mFilm:{loop:'film',rate:.6},mEdit:{loop:'edit',rate:.6},mPub:{loop:'thumb',rate:.5},mMod:{loop:'community',rate:.5}};
export const TRENDS=[{name:'🔥 Défi du moment',mult:1.7},{name:'🎮 Jeu de la semaine',mult:1.5},{name:'📱 Nouveau gadget',mult:1.4},{name:'🍳 Recette virale',mult:1.6},{name:'🏖️ Vlog de vacances',mult:1.3}];
export const LEVELS={cam:{name:'Caméra',icon:'📷',desc:'Qualité des vidéos +10 % par niveau',base:120,growth:1.5},mic:{name:'Micro et son',icon:'🎙️',desc:'Qualité des vidéos +8 % par niveau',base:100,growth:1.5},
 light:{name:'Éclairage et décor',icon:'💡',desc:'Qualité des vidéos +8 % par niveau',base:100,growth:1.5},pc:{name:'PC de montage',icon:'🖥️',desc:'Tournage et montage +15 % plus rapides',base:150,growth:1.5},
 seo:{name:'Titres et miniatures',icon:'🖼️',desc:'+10 % de vues par niveau',base:140,growth:1.5},subt:{name:'Sous-titres et langues',icon:'🌍',desc:'+12 % d’audience par niveau',base:160,growth:1.55},
 ads:{name:'Monétisation',icon:'💶',desc:'Revenu pour mille vues : 22 $ au départ, jusqu’à 70 $ (chaque niveau rapporte un peu moins)',base:180,growth:1.55},deal:{name:'Agent et sponsors',icon:'🤝',desc:'Un sponsor paie chaque vidéo dès 500 abonnés',base:400,growth:1.8},
 queue:{name:'File de production',icon:'🗄️',group:'Automatisation de la production',desc:'+2 places dans chaque file (idées, rushs, montages) : la chaîne ne cale plus',base:200,growth:1.5},
 mIdea:{name:'IA de recherche d’idées',icon:'🧠',group:'Automatisation de la production',desc:'Trouve des idées sans personne : ~0,6 unité de travail par seconde et par niveau',base:240,growth:1.5},
 mFilm:{name:'Studio robotisé',icon:'🎥',group:'Automatisation de la production',desc:'Caméras automatiques : tourne seul, ~0,6 unité par seconde et par niveau',base:300,growth:1.5},
 mEdit:{name:'Rendu et montage automatiques',icon:'🎞️',group:'Automatisation de la production',desc:'Monte seul les rushs : ~0,6 unité par seconde et par niveau',base:300,growth:1.5},
 mPub:{name:'Planificateur de publication',icon:'📅',group:'Automatisation de la production',desc:'Miniatures, titres et mise en ligne automatiques : ~0,5 unité par seconde et par niveau',base:240,growth:1.5},
 mMod:{name:'Modération automatique',icon:'🛡️',group:'Automatisation de la production',desc:'Répond aux commentaires : ~0,5 commentaire par seconde et par niveau',base:220,growth:1.5}};
// Formats (bought once) and partners (contracts with a set-up fee, a daily fee or a commission; cancelable).
export const MODULES={shorts:{name:'YouTube Shorts',icon:'📲',price:700,desc:'+30 % d’abonnés gagnés par vue'},live:{name:'Lives réguliers',icon:'🔴',price:1100,desc:'+15 % de vues ; 50 % de commentaires en plus'},
 merch:{name:'Boutique de goodies',icon:'👕',price:1800,desc:'Chaque jour : 5 % de vos abonnés en ventes (en $)'}};
export const PARTNERS={agency:{name:'Agence / réseau de chaînes',icon:'📈',setup:600,fee:'15 % des recettes',desc:'+40 % de vues grâce à la promotion croisée'},
 editor:{name:'Monteur freelance',icon:'🧑‍💻',setup:500,fee:'20 $ par jour',desc:'Le montage va 60 % plus vite'},
 studio:{name:'Location de studio pro',icon:'🏬',setup:900,fee:'30 $ par jour',desc:'+25 % de qualité et tournage 30 % plus rapide'},
 brand:{name:'Contrat de marque',icon:'🏷️',setup:1200,fee:'aucun (obligation de publier)',desc:'Dès 1 500 abonnés : 60 $ + 1 % des abonnés par jour où vous publiez au moins une vidéo'}};
const FEES={editor:20,studio:30},b=x=>x?1:0;
export function createTube(){return {schema:1,money:60,day:1,clock:0,report:0,t:0,player:{x:0,z:5.2,heading:0,moving:false,working:null},helpers:[],nextId:1,popups:[],
 subs:20,views:0,published:0,ideas:1,raw:0,cut:0,ideaP:0,filmP:0,editP:0,thumbP:0,comments:0,videos:[],trend:null,levels:{cam:0,mic:0,light:0,pc:0,seo:0,subt:0,ads:0,deal:0,queue:0,mIdea:0,mFilm:0,mEdit:0,mPub:0,mMod:0},ghost:0,modules:{},partners:{},
 lastDay:null,today:{revenue:0,views:0,subs:0,videos:0,sponsors:0,fees:0}};}
const L=s=>s.levels,eff=s=>1+.15*L(s).pc;
// Comments nobody answers fade away (gone after ~1.2 days) and leave a bad taste that slowly fades too: the audience cools down.
export const ghostPenalty=s=>clamp((s.ghost??0)/COMMENT_WORK*.012,0,.35);
export const loyalty=s=>clamp(1.05-.03*(s.comments/COMMENT_WORK)-ghostPenalty(s),.5,1.05);
export const quality=s=>(1+.1*L(s).cam+.08*L(s).mic+.08*L(s).light)*(s.partners.studio?1.25:1);
// Realistic ceilings, so that a channel that takes off never runs away: the audience is the world's (500 million subscribers at most, the
// last ones ever harder to win), a subscriber watches about two videos a day, the pay per thousand views tops out at 70 $, and the
// channel's market is worth at most 300 M$ a day (see earn in biz-core.js).
export const AUDIENCE=5e8,REV_CAP=3e8;
export const viewCap=s=>5e4+2*s.subs;
export const rpm=s=>+(22+48*(1-.88**L(s).ads)).toFixed(1);
// Views a video brings per day: the channel's audience, the video's quality and trend, its age (they fade in a few days).
export const dayViews=(s,v)=>(800+1.2*s.subs)*v.q*v.boost*(1+.1*L(s).seo)*(1+.12*L(s).subt)*(1+.4*b(s.partners.agency))*(1+.15*b(s.modules.live))*loyalty(s)*.6**(v.age/DAY);
function publish(s){s.cut--;s.published++;s.today.videos++;const tr=s.trend&&s.trend.t>0?s.trend:null,viral=Math.random()<.04;let boost=(tr?tr.mult:1)*(viral?6:1);
 const q=quality(s)*(.92+Math.random()*.16);s.videos.push({id:s.nextId++,age:0,q,boost});
 popup(s,viral?'🚀 Vidéo virale !':tr?`📈 Publiée en pleine tendance ${tr.name}`:'▶️ Vidéo publiée',STATIONS.thumb.x,STATIONS.thumb.z,viral?'money':'info');
 if(L(s).deal>0&&s.subs>=500){const fee=Math.round(earn(s,soft(25*L(s).deal*(1+s.subs/2000),2e5),REV_CAP));s.money+=fee;s.today.revenue+=fee;s.today.sponsors+=fee;popup(s,`🤝 Sponsor : +${fee} $`,STATIONS.thumb.x,STATIONS.thumb.z-1,'money');}}
// Work: each station takes work units and returns the ones it used. A stage only advances when it has something to work on and room for the result.
function work(s,loop,units){
 if(loop==='idea'){if(s.ideas>=qcap(s))return 0;s.ideaP+=units;while(s.ideaP>=IDEA_WORK&&s.ideas<qcap(s)){s.ideaP-=IDEA_WORK;s.ideas++;}if(s.ideas>=qcap(s))s.ideaP=0;return units;}
 if(loop==='film'){if(s.ideas<1||s.raw>=qcap(s))return 0;s.filmP+=units*eff(s)*(s.partners.studio?1.3:1);if(s.filmP>=FILM_WORK){s.filmP-=FILM_WORK;s.ideas--;s.raw++;}return units;}
 if(loop==='edit'){if(s.raw<1||s.cut>=qcap(s))return 0;s.editP+=units*eff(s)*(s.partners.editor?1.6:1);if(s.editP>=EDIT_WORK){s.editP-=EDIT_WORK;s.raw--;s.cut++;}return units;}
 if(loop==='thumb'){if(s.cut<1)return 0;s.thumbP+=units;if(s.thumbP>=THUMB_WORK){s.thumbP-=THUMB_WORK;publish(s);}return units;}
 if(loop==='community'){const used=Math.min(units,s.comments);s.comments-=used;return used;}
 return 0;}
export const backlog=(s,loop)=>loop==='idea'?(s.ideas<qcap(s)?1:0):loop==='film'?(s.ideas>=1&&s.raw<qcap(s)?1:0):loop==='edit'?(s.raw>=1&&s.cut<qcap(s)?1:0):loop==='thumb'?(s.cut>=1?1:0):loop==='community'?s.comments:0;
export const pressure=(s,loop)=>loop==='idea'?(s.ideas<qcap(s)?.15+.6*(1-s.ideas/qcap(s)):0):loop==='film'?(s.raw>=qcap(s)?0:s.ideas/qcap(s)):loop==='edit'?(s.cut>=qcap(s)?0:s.raw/qcap(s)):loop==='thumb'?s.cut/qcap(s):loop==='community'?s.comments/(COMMENT_WORK*8):0;
function mostNeeded(s,h){let best='idea',bv=-1;for(const m of MISSIONS){if(m.id==='rest')continue;const n=s.helpers.filter(o=>o!==h&&o.loop===m.id).length,v=pressure(s,m.id)/(1+.6*n);if(v>bv){bv=v;best=m.id;}}return best;}
export const crew=makeCrew({missions:MISSIONS,stations:STATIONS,dock:DOCK,work,backlog,pressure,mostNeeded});
export const manage=(s,a,k,n)=>crew.manage(s,a,k,n);
export const {missionsFor,hirePrice,hireBlock,upgradePrice,upgradeBlock,assign:assignMission,workload}=crew;
function sim(s,dt){s.comments+=s.subs*.00008*COMMENT_WORK*(1+.5*b(s.modules.live))*dt;
 {const lost=s.comments*dt/(DAY*1.2);s.comments-=lost;s.ghost=(s.ghost??0)*Math.max(0,1-dt/GHOST_LIFE)+lost;}
 for(const [k,m] of Object.entries(MACHINES))if(L(s)[k]>0)work(s,m.loop,L(s)[k]*m.rate*dt);
 let views=0;for(const v of s.videos){views+=dayViews(s,v)/DAY*dt;v.age+=dt;}views*=s.share??1;if(dt>0&&views>0){const r=views/dt*DAY;views*=soft(r,viewCap(s))/r;}
 s.videos=s.videos.filter(v=>v.age<LIFE);let rev=earn(s,views*rpm(s)/1000+(s.modules.merch?s.subs*.05/DAY*dt:0),REV_CAP);const com=rev*.15*b(s.partners.agency);rev-=com;
 const gain=views*.012*loyalty(s)*(1+.3*b(s.modules.shorts))*Math.max(0,1-s.subs/AUDIENCE);s.views+=views;s.subs+=gain;s.money+=rev;s.today.revenue+=rev;s.today.views+=views;s.today.subs+=gain;s.today.fees+=com;
 for(const k of Object.keys(FEES))if(s.partners[k]){const f=Math.min(Math.max(0,s.money),FEES[k]*(s.proc?.services??1)*dt/DAY);s.money-=f;s.today.fees+=f;}
 if(s.trend){s.trend.t-=dt;if(s.trend.t<=0)s.trend=null;}}
function endDay(s){if(s.partners.brand&&s.subs>=1500&&s.today.videos>0){const fee=Math.round(earn(s,60+.01*s.subs,REV_CAP));s.money+=fee;s.today.revenue+=fee;s.today.sponsors+=fee;popup(s,`🏷️ Contrat de marque : +${fee} $`,0,0,'money');}const T=s.today,r={fees:Math.round(T.fees),revenue:Math.round(T.revenue),views:Math.round(T.views),subs:Math.round(T.subs),videos:T.videos,sponsors:T.sponsors,total:Math.round(s.subs),sat:Math.round(T.sat??0)};s.today={revenue:0,views:0,subs:0,videos:0,sponsors:0,fees:0};
 if(!s.trend&&Math.random()<.55){const t=TRENDS[Math.floor(Math.random()*TRENDS.length)];s.trend={name:t.name,mult:t.mult,t:DAY*1.5};popup(s,`📈 Tendance : ${t.name} (×${t.mult})`,0,0,'money');}return r;}
export function stepTube(s,dt,input={x:0,z:0}){if(s.replica)return;s.t+=dt;movePlayer(s,dt,input,BOUNDS);crew.step(s,dt);playerWork(s,dt,STATIONS,(st,id,u)=>work(st,id,u));sim(s,dt);tickClock(s,dt,endDay);stepPopups(s,dt);}
export function loadTube(raw){const d=createTube(),s={...d,...raw};s.player={...d.player,...(raw?.player??{})};s.levels={...d.levels,...(raw?.levels??{})};s.today={...d.today,...(raw?.today??{})};
 for(const k of ['subs','views','published','ideas','raw','cut','ideaP','filmP','editP','thumbP','comments','money','ghost'])if(!Number.isFinite(s[k]))s[k]=d[k];s.subs=Math.min(s.subs,AUDIENCE);
 s.helpers=Array.isArray(s.helpers)?s.helpers:[];s.videos=Array.isArray(s.videos)?s.videos.filter(v=>Number.isFinite(v?.age)&&v.q>0):[];s.popups=[];s.nextId=Math.max(s.nextId||1,1+Math.max(0,...s.helpers.map(h=>h.id|0),...s.videos.map(v=>v.id|0)));
 for(const k of Object.keys(LEVELS))s.levels[k]=clamp(s.levels[k]|0,0,999);s.modules={...(raw?.modules??{})};for(const k of Object.keys(s.modules))if(!MODULES[k]||!s.modules[k])delete s.modules[k];s.partners={...(raw?.partners??{})};for(const k of Object.keys(s.partners))if(!PARTNERS[k]||!s.partners[k])delete s.partners[k];return crew.fix(s);}
export function upgrades(s){const out=Object.entries(LEVELS).sort((x,y)=>(x[1].group?1:0)-(y[1].group?1:0)).map(([id,Lv])=>{const n=s.levels[id],price=cost(Lv.base,Lv.growth,n);return {id,group:Lv.group??'Matériel et chaîne',name:Lv.name,icon:Lv.icon,desc:Lv.desc,level:n,price,why:'',afford:s.money>=price,priceAt:k=>cost(Lv.base,Lv.growth,n+k)};});
 for(const [id,M] of Object.entries(MODULES)){const own=!!s.modules[id];out.push({id:'mod:'+id,group:'Formats',name:M.name,icon:M.icon,desc:M.desc,level:own?1:0,max:1,price:own?null:M.price,why:own?'En place':'',afford:!own&&s.money>=M.price,owned:own});}
 for(const [id,P] of Object.entries(PARTNERS)){const own=!!s.partners[id];out.push({id:'par:'+id,group:'Partenaires (contrats)',name:P.name,icon:P.icon,desc:`${P.desc} · coût : ${P.fee}`,level:own?1:0,max:1,price:own?null:P.setup,why:own?'Contrat actif':'',afford:!own&&s.money>=P.setup,owned:own,cancel:own?'stop:'+id:null,priceLabel:own?null:`Signer · ${P.setup} $`});}
 return out;}
export function buy(s,id){if(id.startsWith('stop:')){const k=id.slice(5);if(!s.partners[k])return false;delete s.partners[k];popup(s,`${PARTNERS[k].icon} Contrat résilié`,s.player.x,s.player.z,'bad');return true;}
 const u=upgrades(s).find(x=>x.id===id);if(!u||u.price==null||s.money<u.price)return false;s.money-=u.price;
 if(id.startsWith('mod:'))s.modules[id.slice(4)]=true;else if(id.startsWith('par:'))s.partners[id.slice(4)]=true;else s.levels[id]++;popup(s,`${u.icon} ${u.name} ${id.startsWith('mod:')?'lancé':id.startsWith('par:')?'signé':'+1'}`,s.player.x,s.player.z,'info');return true;}
export const TIERS=['Chambre','Home studio','Studio','Média'],tierOf=s=>s.subs>=10000?3:s.subs>=1000?2:s.subs>=100?1:0;
export const viewsPerDay=s=>soft(s.videos.reduce((t,v)=>t+dayViews(s,v),0)*(s.share??1),viewCap(s));
export const hud=s=>[{id:'subs',label:'Abonnés',value:fmtN(Math.floor(s.subs)),title:'Abonnés de la chaîne (500 millions au plus : les derniers sont de plus en plus durs à gagner)'},
 {id:'views',label:'Vues / jour',value:fmtN(viewsPerDay(s)),title:'Vues que rapportent aujourd’hui les vidéos récentes'},
 {id:'trend',label:'Tendance',value:s.trend?`${s.trend.name} ×${s.trend.mult}`:'—',title:'Une vidéo publiée pendant une tendance gagne en vues'},
 {id:'vids',label:'Vidéos',value:s.published,title:'Vidéos publiées'},{id:'tier',label:TIERS[tierOf(s)],value:Object.keys(s.modules).length+Object.keys(s.partners).length+' options',title:'Taille de la chaîne : formats lancés et partenaires'}];
export function hint(s){if(!s.published&&s.ideas<1)return 'Placez-vous sur 💡 Idées pour trouver une idée, puis passez au 🎥 Plateau.';if(s.comments/COMMENT_WORK>6)return '💬 Les commentaires s’accumulent : l’audience se refroidit, répondez-y.';
 if(s.trend)return `📈 Tendance ${s.trend.name} : publiez vite pour en profiter.`;if(s.cut>=qcap(s))return '🖼️ Des vidéos montées attendent la publication.';if(!s.helpers.length)return 'Embauchez un robot dans 🤖 Équipe : il tient un poste de la chaîne à votre place.';return 'Surveillez la charge de chaque poste dans 🤖 Équipe.';}
export const reportLines=s=>s.lastDay?[['Recettes',fmtM(s.lastDay.revenue)],['Vues',fmtN(s.lastDay.views)],['Nouveaux abonnés','+'+fmtN(s.lastDay.subs)],['Vidéos publiées',s.lastDay.videos],['Frais de partenaires',fmtM(s.lastDay.fees??0)],['Sponsors',fmtM(s.lastDay.sponsors)],['Abonnés',fmtN(s.lastDay.total)],...(s.lastDay.sat>0?[['Marché saturé (manque à gagner)','−'+fmtM(s.lastDay.sat)]]:[])]:[];
// Throughput of a station per minute: staff there (robots and the director) plus the machine of that stage.
const WORKS={idea:IDEA_WORK,film:FILM_WORK,edit:EDIT_WORK,thumb:THUMB_WORK,community:1};
export const cadence=(s,id)=>{const m=Object.entries(MACHINES).find(([,x])=>x.loop===id),u=s.helpers.filter(h=>h.loop===id).reduce((a,h)=>a+speedOf(h),0)+(s.player.working===id?PLAYER_WORK:0)+(m?L(s)[m[0]]*m[1].rate:0);return u/WORKS[id]*60;};
// The diagnostic panel: the production line stage by stage (how full each queue is, who works there), the bottleneck, and the videos online.
export function diagnostics(s){const staff=id=>s.helpers.filter(h=>h.loop===id&&h.loop!=='rest').length+(s.player.working===id?1:0),st=r=>r>=1?'bad':r>=.75?'warn':'ok';
 const ro=(id,icon,label,value,ratio,note)=>({id,icon,label,value,ratio,status:st(ratio),staff:staff(id),note});
 const rows=[ro('idea','💡','Idées',`${s.ideas}/${qcap(s)} en réserve · ${cadence(s,'idea').toFixed(1)}/min`,s.ideas>=qcap(s)?1:0,s.ideas>=qcap(s)?'Réserve pleine : le tournage ne les consomme pas assez vite.':s.ideas<1?'Plus d’idée : le plateau est à l’arrêt tant que personne n’en trouve.':'Une idée met ~30 s à trouver.'),
  ro('film','🎥','Tournage',`${s.ideas} idée(s) en attente · ${cadence(s,'film').toFixed(1)}/min`,s.ideas/qcap(s),s.raw>=qcap(s)?'Bloqué : les rushs ne partent pas au montage.':'Transforme une idée en rushs (~60 s). Aides : PC de montage, studio pro.'),
  ro('edit','✂️','Montage',`${s.raw} rush(s) en attente · ${cadence(s,'edit').toFixed(1)}/min`,s.raw/qcap(s),s.cut>=qcap(s)?'Bloqué : les montages attendent la publication.':'Monte les rushs (~50 s). Aides : PC de montage, monteur freelance.'),
  ro('thumb','🖼️','Publication',`${s.cut} montage(s) en attente · ${cadence(s,'thumb').toFixed(1)}/min`,s.cut/qcap(s),'Miniature, titre et mise en ligne (~20 s) : la vidéo commence à rapporter.'),
  ro('community','💬','Communauté',`${Math.round(s.comments)} commentaire(s)`,s.comments/(COMMENT_WORK*8),`Répond à ${(cadence(s,'community')/60).toFixed(1)} commentaires/s (il en arrive ${(s.subs*.00008*COMMENT_WORK*(1+.5*b(s.modules.live))).toFixed(1)}/s). Sans réponse, un commentaire disparaît en ~1 jour et l’audience se refroidit (fidélité ${Math.round(loyalty(s)*100)} %).`)];
 const worst=rows.filter(r=>r.id!=='idea').sort((a,b)=>b.ratio-a.ratio)[0],head=worst.ratio>=.75?`Goulot d’étranglement : ${worst.icon} ${worst.label} (${worst.value})${worst.staff?'':' — personne n’y travaille'}`:s.ideas<1?'Aucune idée en réserve : la chaîne tourne à vide.':'La chaîne est fluide.';
 const list=s.videos.slice().sort((a,c)=>a.age-c.age).slice(0,8).map(v=>({label:`🎞️ Vidéo n°${v.id}${v.boost>=4?' 🚀':v.boost>1?' 📈':''}`,value:fmtN(dayViews(s,v))+' vues/j',note:`${(v.age/DAY).toFixed(1)} j · qualité ×${v.q.toFixed(2)}`}));
 return {headline:head,rows,list,listTitle:'Vidéos en ligne (les plus récentes)',summary:[['Abonnés',fmtN(s.subs)+' ('+TIERS[tierOf(s)]+')'],['Vues / jour',fmtN(viewsPerDay(s))],['RPM',rpm(s)+' $ / 1000 vues'],['Fidélité',Math.round(loyalty(s)*100)+' %']]};}
export const GAME={id:'tube',key:KEY,name:'TubeFront',tagline:'Chaîne YouTube',icon:'🎬',bg:'#f6d3d0',missions:MISSIONS,stations:STATIONS,bounds:BOUNDS,dock:DOCK,create:createTube,load:loadTube,step:stepTube,manage,assign:assignMission,crew,upgrades,buy,hud,hint,reportLines,workload,pressure,backlog,diagnostics,
 dayLabel:'Jour',upgradesTitle:'🎬 Ma chaîne',upgradesHelp:'Investissez : matériel sans limite, nouveaux formats et contrats de partenaires. Tout se paie avec la caisse de l’entreprise (le QG peut vous envoyer de l’argent).'};

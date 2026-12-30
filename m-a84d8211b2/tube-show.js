// TubeFront — what the director decides: the subject and the length of the coming videos (📅 Programme), the brands to work for (🤝 Sponsors)
// and what the audience says (💬 Public). The production line of tube-engine.js carries each choice from the idea to the published video, so a
// subject chosen now goes online a little later. Pure rules on `s.show`; the engine gives what depends on the channel in `x`.
import {clamp,popup} from './biz-core.js';
import {money as fmtM,num as fmtN} from './money.js';
// views / pay (ads) / subs: what a video of that subject brings compared with an average one. talk: comments. last: what is left of the views after a day.
export const THEMES={jeux:{name:'Jeux vidéo',icon:'🎮',color:'#7c6fd0',views:1.2,pay:.75,subs:1,talk:1.5,last:.6,txt:'Beaucoup de vues et de commentaires, publicité peu payée'},tech:{name:'Tech',icon:'📱',color:'#4a90c8',views:.8,pay:1.55,subs:.9,talk:1,last:.6,txt:'Moins de vues, publicité très bien payée'},
 cuisine:{name:'Cuisine',icon:'🍳',color:'#e0a45c',views:1,pay:1.05,subs:1,talk:.8,last:.62,txt:'Régulier, peu de commentaires'},vlog:{name:'Vlog',icon:'🏖️',color:'#5fb8b0',views:1,pay:.8,subs:1.35,talk:1.2,last:.58,txt:'Attire le plus d’abonnés'},
 tuto:{name:'Tutoriels',icon:'🛠️',color:'#8aa86a',views:.7,pay:1.15,subs:1,talk:.7,last:.74,txt:'Démarre doucement, mais se regarde longtemps'},defi:{name:'Défis',icon:'🔥',color:'#d9705a',views:1.4,pay:.65,subs:1.1,talk:1.4,last:.5,txt:'Gros démarrage, oublié en deux jours'}};
export const FORMATS={short:{name:'Court',icon:'⚡',work:.5,views:.6,pay:.6,subs:1.4,txt:'Deux fois plus vite fait, attire des abonnés, rapporte peu'},std:{name:'Normal',icon:'▶️',work:1,views:1,pay:1,subs:1,txt:'L’équilibre'},long:{name:'Long',icon:'🎞️',work:1.8,views:1.35,pay:1.4,subs:.9,txt:'Presque deux fois plus de travail, bien mieux payé'}};
export const TRENDS=[{name:'🔥 Défi du moment',th:'defi',mult:2.1},{name:'🎮 Jeu de la semaine',th:'jeux',mult:1.8},{name:'📱 Nouveau gadget',th:'tech',mult:1.8},{name:'🍳 Recette virale',th:'cuisine',mult:2},{name:'🏖️ Destination à la mode',th:'vlog',mult:1.8},{name:'🛠️ Astuce que tout le monde essaie',th:'tuto',mult:1.8}];
const BRANDS=[['Boulette & Fils','🍝','cuisine'],['Poêlux','🍳','cuisine'],['Manette Royale','🎮','jeux'],['Pixelade','🕹️','jeux'],['Voltaro','🔋','tech'],['Oreille Fine','🎧','tech'],['Valise Folle','🧳','vlog'],['Brise de Mer','🧴','vlog'],['Clé de Douze','🔧','tuto'],['Bricobonheur','🪚','tuto'],['Zeste Énergie','🥤','defi'],['Tremplin','🛹','defi'],['Matin Calme','🍵',null],['Banque Pastel','💳',null],['Dodo Matelas','🛏️',null]];
export const SLOTS=4,MEMORY=8,AUTO='*';
// How much the audience still wants of a subject, by how many of the last eight videos were about it.
export const MOOD=[1.2,1.12,1.04,.95,.86,.77,.69,.61,.54];
const ids=Object.keys(THEMES),rnd=n=>Math.floor(Math.random()*n)%n,one=v=>(Math.round(v*10)/10).toString().replace('.',','),pct=v=>(v>=0?'+':'−')+Math.abs(Math.round(v*100))+' %';
export const newShow=()=>({slots:Array.from({length:SLOTS},()=>({t:AUTO,f:'std'})),at:0,tab:0,qi:[],qr:[],qc:[],last:[],offers:[],deals:[],trust:.5,ev:null,evAt:4,next:null,algo:null,seq:null});
const item=v=>v&&THEMES[v.t]&&FORMATS[v.f]?{t:v.t,f:v.f,...(v.b>1?{b:Math.min(3,+v.b)}:{})}:null,arr=v=>Array.isArray(v)?v:[],num=(v,d)=>Number.isFinite(v)?v:d;
export function fixShow(raw){const d=newShow();if(!raw||typeof raw!=='object')return d;
 const deal=o=>o&&typeof o.who==='string'&&(o.th==null||THEMES[o.th])&&o.n>=1&&o.pay>0&&Number.isFinite(o.until)?{who:o.who,icon:String(o.icon??'🤝'),th:o.th??null,n:o.n|0,done:Math.max(0,o.done|0),days:num(o.days,3),until:o.until,pay:+o.pay,neg:!!o.neg}:null;
 return {slots:d.slots.map((v,i)=>{const x=arr(raw.slots)[i];return {t:x&&THEMES[x.t]?x.t:AUTO,f:x&&FORMATS[x.f]?x.f:'std'};}),at:num(raw.at,0)|0,tab:clamp(num(raw.tab,0)|0,0,SLOTS-1),qi:arr(raw.qi).map(item).filter(Boolean),qr:arr(raw.qr).map(item).filter(Boolean),qc:arr(raw.qc).map(item).filter(Boolean),
  last:arr(raw.last).filter(v=>THEMES[v?.t]).map(v=>({t:v.t,s:v.s?1:0})).slice(-MEMORY),offers:arr(raw.offers).map(deal).filter(Boolean).slice(0,3),deals:arr(raw.deals).map(deal).filter(Boolean).slice(0,2),trust:clamp(num(raw.trust,.5),0,1),
  ev:EVENTS[raw.ev?.k]?{k:raw.ev.k,t:THEMES[raw.ev.t]?raw.ev.t:ids[0],cost:Math.max(0,num(raw.ev.cost,30)),until:num(raw.ev.until,0)}:null,evAt:num(raw.evAt,4),next:TRENDS.find(t=>t.th===raw.next?.th)??null,algo:FORMATS[raw.algo?.f]?{f:raw.algo.f,mult:clamp(num(raw.algo.mult,1.35),1,2),until:num(raw.algo.until,0)}:null,seq:item(raw.seq)};}
// ---- The line: each idea, rush and cut remembers its subject and its length ----
const seen=(w,t)=>w.last.filter(v=>v.t===t).length,queued=(w,t)=>[...w.qi,...w.qr,...w.qc].filter(v=>v.t===t).length;
export const moodOf=(s,t)=>MOOD[Math.min(MEMORY,seen(s.show,t))];
// « Au choix »: the subject seen the least lately; with an editor in chief, the trend first.
function auto(s){const w=s.show,hot=(s.levels.desk|0)>0?(s.trend?.th??w.next?.th):null;if(hot&&seen(w,hot)+queued(w,hot)<3)return hot;let best=[],m=1e9;for(const t of ids){const n=seen(w,t)+queued(w,t);if(n<m){m=n;best=[t];}else if(n===m)best.push(t);}return best[rnd(best.length)];}
function draw(s){const w=s.show;if(w.seq){const q=w.seq;w.seq=null;return q;}const v=w.slots[w.at%SLOTS];w.at=(w.at+1)%SLOTS;return {t:v.t===AUTO?auto(s):v.t,f:v.f};}
// The engine counts the videos at each step; the lists follow (old saves, tests).
export function sync(s){const w=s.show;for(const [q,n] of [['qi',s.ideas],['qr',s.raw],['qc',s.cut]]){const L=w[q],k=Math.max(0,Math.floor(n));if(L.length>k)L.length=k;while(L.length<k)L.push(draw(s));}return w;}
export const workOf=(s,q)=>FORMATS[sync(s)[q][0]?.f??'std'].work;
export const shift=(s,from,to)=>{const v=s.show[from].shift();if(v)s.show[to].push(v);};
const adsOf=w=>w.last.filter(v=>v.s).length;
// Too many sponsored videos among the last ones: the audience cools down.
export const adWeary=s=>.05*Math.max(0,adsOf(s.show)-3);
// A finished cut goes online: what its subject, its length, the mood of the audience and a sponsor make of it.
export function online(s,x){const w=s.show,v=w.qc.shift()??draw(s),T=THEMES[v.t],F=FORMATS[v.f],mood=moodOf(s,v.t),D=w.deals.find(d=>d.done<d.n&&(!d.th||d.th===v.t)),push=w.algo?.f===v.f?w.algo.mult:1;
 const o={t:v.t,f:v.f,m:+(T.views*F.views*mood*push*(v.b??1)*(D?.92:1)).toFixed(3),p:+(T.pay*F.pay).toFixed(3),g:+(T.subs*F.subs).toFixed(3),l:T.last,k:T.talk,mo:mood,...(D?{sp:1}:{})};
 w.last.push({t:v.t,s:D?1:0});if(w.last.length>MEMORY)w.last.shift();
 if(D&&++D.done>=D.n){w.deals=w.deals.filter(d=>d!==D);w.trust=clamp(w.trust+.1,0,1);const got=x.earn(D.pay);popup(s,`${D.icon} ${D.who} : +${fmtM(got)}`,x.at[0],x.at[1]-1,'money');}
 return o;}
// ---- Brands ----
export const dealGoal=d=>`${d.n-d.done>1?`${d.n-d.done} vidéos`:'1 vidéo'}${d.th?` ${THEMES[d.th].icon} ${THEMES[d.th].name}`:' au choix'}`;
export const negChance=s=>clamp(.4+.3*s.show.trust+.03*Math.min(8,s.levels.deal|0),0,.9);
function offer(s,x){const w=s.show,B=BRANDS.filter(b=>![...w.offers,...w.deals].some(o=>o.who===b[0])),[who,icon,th]=B[rnd(B.length)],days=3+rnd(3),n=clamp(Math.round(x.rate*days*(.15+.2*Math.random())),1,40);
 w.offers.push({who,icon,th,n,done:0,days,until:s.day+3,pay:Math.max(30,Math.round(x.worth*n*(.45+.45*Math.random())*(.7+.6*w.trust)*(th?1.2:1))),neg:false});}
// ---- What happens and asks for an answer. The last choice is the one taken when nobody answers in two days. ----
const sour=(s,v)=>{s.ghost=(s.ghost??0)+v/.012*6;};
export const EVENTS={
 droits:{icon:'©️',t:()=>'La musique d’une vidéo est réclamée par son auteur',o:[{t:'Payer les droits',s:'La vidéo reste en ligne',pay:1,run:()=>'Droits payés, la vidéo reste en ligne'},{t:'Contester',s:'Une chance sur deux de tout garder, sinon elle est retirée',run:s=>{if(Math.random()<.5)return 'Contestation acceptée : rien à payer';s.videos.pop();return 'Contestation refusée : la vidéo est retirée';}},{t:'Couper la musique',s:'Gratuit, moitié moins de vues sur cette vidéo',run:s=>{const v=s.videos.at(-1);if(v)v.m=(v.m??1)*.5;return 'Musique coupée : la vidéo intéresse moins';}}]},
 collab:{icon:'🎭',t:()=>'Une autre chaîne propose une vidéo à deux',o:[{t:'Accepter',s:'Prend une idée en réserve, amène une partie de son public',idea:1,run:s=>{const g=Math.min(2e6,30+.05*s.subs);s.subs+=g;return `Vidéo à deux : +${fmtN(g)} abonnés`;}},{t:'Décliner',s:'Rien ne change',run:()=>'Proposition déclinée'}]},
 buzz:{icon:'😡',t:()=>'Un extrait sorti de son contexte fait scandale',o:[{t:'Tourner une vraie réponse',s:'Prend une idée en réserve, le public est rassuré',idea:1,run:s=>{s.ghost=0;return 'Réponse bien reçue : le public est rassuré';}},{t:'Présenter des excuses écrites',s:'Gratuit, le public se refroidit un peu',run:s=>{sour(s,.06);return 'Excuses publiées : l’audience se refroidit un peu';}},{t:'Laisser passer',s:'Une chance sur deux que cela s’envenime',run:s=>{if(Math.random()<.5)return 'L’affaire est retombée toute seule';sour(s,.18);return 'L’affaire a enflé : l’audience se refroidit nettement';}}]},
 suite:{icon:'🚀',t:e=>`Votre vidéo ${THEMES[e.t].icon} fait un carton : on réclame une suite`,o:[{t:'Tourner la suite tout de suite',s:'Prochaine idée sur ce sujet, avec 80 % de vues en plus',run:(s,e)=>{s.show.seq={t:e.t,f:'std',b:1.8};return 'La suite est la prochaine idée à tourner';}},{t:'Ne pas en abuser',s:'Le public garde l’envie : ce sujet repart de zéro',run:(s,e)=>{const w=s.show;w.last=w.last.filter(v=>v.t!==e.t);return 'Le public en redemandera';}}]},
 fuite:{icon:'🔓',t:()=>'Un tournage a fuité avant sa sortie',o:[{t:'Le publier dès maintenant',s:'Une vidéo montée sort tout de suite',cut:1,run:(s,e,x)=>{x.publish();return 'La vidéo est sortie avant tout le monde';}},{t:'Faire retirer les copies',s:'La vidéo garde sa surprise',pay:1,run:()=>'Copies retirées'},{t:'Ne rien faire',s:'Gratuit, la vidéo perdra des vues',run:s=>{const v=s.videos.at(-1);if(v)v.m=(v.m??1)*.7;return 'La surprise est gâchée : moins de vues';}}]}};
const can=(s,o,e)=>(!o.pay||s.money>=e.cost)&&(!o.idea||s.ideas>=1)&&(!o.cut||s.cut>=1);
export function ask(s,k,t,x){const w=s.show;if(w.ev)return false;w.ev={k,t:t??ids[0],cost:Math.max(30,Math.round(.3*x.day)),until:s.day+2};w.evAt=s.day+4;return true;}
export function answer(s,j,x){const w=s.show,e=w.ev,o=e&&EVENTS[e.k].o[j];if(!o||!can(s,o,e))return '';w.ev=null;if(o.pay){s.money-=e.cost;s.today.fees+=e.cost;}if(o.idea){s.ideas--;w.qi.shift();}const r=o.run(s,e,x);popup(s,`${EVENTS[e.k].icon} ${r}`,s.player.x,s.player.z,'info');return r;}
// ---- The end of a day: rumours become trends, brands write, deadlines pass ----
export function endShow(s,x){const w=sync(s),d=s.day+1;
 if(w.next&&!s.trend){const t=w.next;w.next=null;s.trend={name:t.name,th:t.th,mult:t.mult,t:x.DAY*2.5};popup(s,`📈 Tendance : ${t.name}`,0,0,'money');}else if(!s.trend&&!w.next&&Math.random()<.55)w.next=TRENDS[rnd(TRENDS.length)];
 if(w.algo&&d>w.algo.until)w.algo=null;else if(!w.algo&&d>5&&Math.random()<.18)w.algo={f:Object.keys(FORMATS)[rnd(3)],mult:1.35,until:d+3};
 w.offers=w.offers.filter(o=>o.until>d);for(const o of w.deals.filter(o=>o.until<d)){w.trust=clamp(w.trust-.15,0,1);popup(s,`${o.icon} ${o.who} : contrat manqué`,0,0,'bad');}w.deals=w.deals.filter(o=>o.until>=d);
 if(s.subs>=200&&w.offers.length<3&&Math.random()<.7)offer(s,x);
 if(w.ev&&d>w.ev.until)answer(s,EVENTS[w.ev.k].o.length-1,x);else if(!w.ev&&d>=w.evAt&&s.videos.length&&Math.random()<.45)ask(s,['droits','collab','buzz','fuite'][rnd(4)],null,x);}
export function act(s,o,x){const w=sync(s),[k,a]=String(o).split(':'),i=+a;
 if(k==='slot'){if(!w.slots[i])return false;w.tab=i;return true;}
 if(k==='th'){if(a!==AUTO&&!THEMES[a])return false;w.slots[w.tab].t=a;return true;}
 if(k==='all'){for(const v of w.slots){v.t=w.slots[w.tab].t;v.f=w.slots[w.tab].f;}return true;}
 if(k==='fm'){if(!FORMATS[a])return false;w.slots[w.tab].f=a;return true;}
 if(k==='ev')return !!answer(s,i,x);
 const f=w.offers[i];if(!f)return false;
 if(k==='no'){w.offers.splice(i,1);return true;}
 if(k==='take'){if(w.deals.length>=2)return false;w.offers.splice(i,1);w.deals.push({...f,until:s.day+f.days});popup(s,`${f.icon} Contrat signé : ${f.who}`,s.player.x,s.player.z,'info');return true;}
 if(k==='neg'){if(f.neg)return false;if(Math.random()<negChance(s)){f.pay=Math.round(f.pay*1.25);f.neg=true;popup(s,`${f.icon} ${f.who} accepte : ${fmtM(f.pay)}`,s.player.x,s.player.z,'money');}else{w.offers.splice(i,1);popup(s,`${f.icon} ${f.who} s’en va`,s.player.x,s.player.z,'bad');}return true;}
 return false;}
// ---- Panels ----
const news=s=>{const w=s.show,out=[];if(s.trend?.th)out.push({icon:'📈',name:`Tendance : ${s.trend.name}`,sub:`${THEMES[s.trend.th].name} : vues ×${one(s.trend.mult)} pendant encore ${one(Math.max(.1,s.trend.t/90))} jour${s.trend.t>=180?'s':''}`,tone:'ok'});
 if(w.next)out.push({icon:'👂',name:`On en parle : ${w.next.name}`,sub:`Bientôt en tendance. Une vidéo ${THEMES[w.next.th].name} lancée maintenant arrivera à temps`,tone:'warn'});
 if(w.algo)out.push({icon:'🧭',name:`La plateforme pousse le format ${FORMATS[w.algo.f].name.toLowerCase()}`,sub:`${pct(w.algo.mult-1)} de vues jusqu’au jour ${w.algo.until}`,tone:'ok'});return out;};
const face=v=>v.t===AUTO?'🎲':THEMES[v.t].icon;
function planRows(s){const w=sync(s),v=w.slots[w.tab],row=L=>L.length?L.slice(0,10).map(face).join(' ')+(L.length>10?` +${L.length-10}`:''):'vide';
 return [...news(s),{group:'Les prochaines idées, dans l’ordre'},{tabs:w.slots.map((q,i)=>({label:`${i+1} · ${face(q)}${q.f==='std'?'':FORMATS[q.f].icon}`,act:'slot:'+i,on:i===w.tab}))},
  {icon:FORMATS[v.f].icon,name:`Vidéo ${w.tab+1} : ${v.t===AUTO?'au choix':THEMES[v.t].name}, format ${FORMATS[v.f].name.toLowerCase()}`,sub:FORMATS[v.f].txt,buttons:[...Object.entries(FORMATS).map(([k,F])=>({label:`${F.icon} ${F.name}`,act:'fm:'+k,on:v.f===k})),{label:'Pareil pour les 4',act:'all'}]},
  {group:`Sujet de la vidéo ${w.tab+1}`},{icon:'🎲',name:'Au choix de l’équipe',sub:(s.levels.desk|0)>0?'Suit les tendances, sinon le sujet le moins vu':'Le sujet le moins vu ces derniers temps, sans suivre les tendances',buttons:[{label:v.t===AUTO?'Choisi':'Choisir',act:'th:'+AUTO,on:v.t===AUTO}]},
  ...Object.entries(THEMES).map(([k,T])=>{const n=seen(w,k),m=moodOf(s,k),hot=s.trend?.th===k,soon=w.next?.th===k,D=w.deals.find(d=>d.th===k);return {icon:T.icon,name:T.name,sub:T.txt,tone:hot?'ok':m<.8?'bad':m<1?'warn':'',badges:[`${n} des ${MEMORY} dernières`,`envie ${pct(m-1)}`,...(hot?[`tendance ×${one(s.trend.mult)}`]:soon?['bientôt en tendance']:[]),...(D?[`${D.icon} contrat : encore ${D.n-D.done}`]:[])],buttons:[{label:v.t===k?'Choisi':'Choisir',act:'th:'+k,on:v.t===k}]};}),
  {group:'Déjà en préparation'},{icon:'🎬',name:'Sur la chaîne de production',sub:`Idées : ${row(w.qi)} · À monter : ${row(w.qr)} · À publier : ${row(w.qc)}`}];}
function brandRows(s){const w=s.show,left=n=>n<=0?'dernier jour':`encore ${n} jour${n>1?'s':''}`;
 return [{icon:'🤝',name:`Confiance des marques : ${Math.round(w.trust*100)} %`,sub:'Monte à chaque contrat tenu, baisse à chaque contrat manqué. Elle fait le prix des offres.',bar:w.trust,tone:w.trust<.35?'bad':w.trust<.6?'warn':'ok'},
  {icon:'📺',name:`${adsOf(w)} vidéo${adsOf(w)>1?'s':''} sponsorisée${adsOf(w)>1?'s':''} sur les ${MEMORY} dernières`,sub:adsOf(w)>3?'Trop de publicité : le public se lasse':'Jusqu’à 3, le public ne dit rien',tone:adsOf(w)>3?'bad':'ok'},
  {group:`Contrats en cours (${w.deals.length}/2)`},...(w.deals.length?w.deals.map(d=>({icon:d.icon,name:`${d.who} · ${fmtM(d.pay)}`,sub:`Reste à publier : ${dealGoal(d)}, ${left(d.until-s.day)}`,bar:d.done/d.n,tone:d.until-s.day<=0?'bad':d.until-s.day<=1?'warn':'ok'})):[{icon:'⏳',name:'Aucun contrat',sub:'Une marque paie quand toutes ses vidéos sont en ligne à temps.'}]),
  {group:'Offres reçues'},...(w.offers.length?w.offers.map((o,i)=>({icon:o.icon,name:`${o.who} · ${fmtM(o.pay)}`,sub:`${dealGoal(o)} en ${o.days} jours · répondre avant le jour ${o.until}`,buttons:[{label:'Signer',act:'take:'+i,off:w.deals.length>=2,title:w.deals.length>=2?'Deux contrats à la fois au plus':''},{label:o.neg?'Déjà négocié':`Demander +25 % (${Math.round(negChance(s)*100)} % de chances)`,act:'neg:'+i,off:o.neg},{label:'Refuser',act:'no:'+i}]})):[{icon:'📭',name:'Aucune offre',sub:s.subs<200?'Les marques écrivent à partir de 200 abonnés.':'Les marques écrivent presque tous les jours.'}])];}
// What the audience says: each remark comes from the state of the channel, with what it costs.
export function remarks(s,x){const w=s.show,out=[],add=(icon,name,sub,tone)=>out.push({icon,name,sub,tone});
 for(const t of ids)if(seen(w,t)>=4)add(THEMES[t].icon,`« Encore ${THEMES[t].name.toLowerCase()}… »`,`${seen(w,t)} des ${MEMORY} dernières vidéos : la suivante ferait ${pct(moodOf(s,t)-1)} de vues`,'bad');
 if(x.wait>6)add('💬','« Personne ne nous répond »',`${fmtN(x.wait)} commentaires attendent : la fidélité baisse`,'bad');
 if(adsOf(w)>3)add('📺','« C’est devenu une page de publicité »',`${adsOf(w)} vidéos sponsorisées sur les ${MEMORY} dernières`,'bad');
 if(s.subs>=1000&&x.quality<1.5)add('📷','« L’image fait amateur »','Caméra, son et lumière augmentent les vues de chaque vidéo','warn');
 if(s.trend?.th&&!s.videos.some(v=>v.t===s.trend.th&&v.age<x.DAY*1.5))add('📈',`« Et ${THEMES[s.trend.th].icon}, vous n’en parlez pas ? »`,'La tendance passe sans vous','warn');
 if(!out.length||(w.last.length>=6&&new Set(w.last.map(v=>v.t)).size>=5))add('😍',w.last.length?'« Jamais deux fois la même chose »':'« On attend la première vidéo ! »',w.last.length?'Des sujets variés : chaque vidéo part avec plus de vues':'Placez-vous sur 💡 Idées','ok');return out;}
export function eventRows(s){const e=s.show.ev;if(!e)return [];const E=EVENTS[e.k];return [{group:'À décider'},{icon:E.icon,name:E.t(e),sub:E.o.map(o=>`${o.t} : ${o.s.toLowerCase()}`).join('. ')+`. Sans réponse le jour ${e.until}, ce sera « ${E.o.at(-1).t} ».`,tone:'warn',buttons:E.o.map((o,j)=>({label:o.t+(o.pay?` · ${fmtM(e.cost)}`:''),act:'ev:'+j,off:!can(s,o,e),title:o.idea&&s.ideas<1?'Il faut une idée en réserve':o.cut&&s.cut<1?'Il faut une vidéo montée':''}))}];}
const publicRows=x=>s=>{const X=x(s),L=s.videos.slice().sort((a,b)=>a.age-b.age).slice(0,6);return [...eventRows(s),{icon:'❤️',name:`Fidélité : ${Math.round(X.loyalty*100)} %`,sub:'Elle multiplie les vues et les nouveaux abonnés.',bar:X.loyalty,tone:X.loyalty<.8?'bad':X.loyalty<.95?'warn':'ok'},{group:'Ce qu’on lit dans les commentaires'},...remarks(s,X),{group:'Vos dernières vidéos'},
  ...(L.length?L.map(v=>({icon:THEMES[v.t]?.icon??'🎞️',name:`Vidéo n°${v.id}${THEMES[v.t]?` · ${THEMES[v.t].name}`:''}`,sub:`${fmtN(X.views(v))} vues par jour · en ligne depuis ${one(v.age/X.DAY)} jour${v.age>=2*X.DAY?'s':''}`,badges:[...(v.f&&v.f!=='std'?[`${FORMATS[v.f].icon} ${FORMATS[v.f].name}`]:[]),...(v.boost>=4?['🚀 virale']:v.boost>1?['📈 tendance']:[]),...(v.sp?['🤝 sponsorisée']:[]),...(v.mo?[`envie ${pct(v.mo-1)}`]:[])],tone:v.boost>1?'ok':v.mo<.8?'bad':''})):[{icon:'🎬',name:'Rien en ligne pour l’instant',sub:'Une idée, un tournage, un montage, puis la publication.'}])];};
export const panels=x=>[{id:'plan',icon:'📅',label:'Programme',title:'Programme des vidéos',help:'Choisissez le sujet et la longueur des quatre prochaines idées. Elles reviennent en boucle. Répéter un sujet lasse le public.',view:planRows},
 {id:'spons',icon:'🤝',label:'Sponsors',title:'Marques et contrats',help:'Une marque paie si ses vidéos sortent à temps. Beaucoup veulent un sujet précis : mettez-le au programme.',view:brandRows},
 {id:'public',icon:'💬',label:'Public',title:'Ce que dit le public',help:'Ce qui plaît, ce qui lasse, et les affaires à régler.',view:publicRows(x)}];
export function showHint(s){const w=s.show;if(w.ev)return `${EVENTS[w.ev.k].icon} ${EVENTS[w.ev.k].t(w.ev)} : décidez dans 💬 Public.`;
 const d=w.deals.find(d=>d.until-s.day<=1&&d.n>d.done);if(d)return `${d.icon} ${d.who} attend encore ${dealGoal(d)} avant ${d.until<=s.day?'ce soir':'demain soir'}.`;
 if(s.trend?.th&&!w.slots.some(v=>v.t===s.trend.th)&&!(s.levels.desk>0&&w.slots.some(v=>v.t===AUTO)))return `📈 ${s.trend.name} est en tendance : mettez ${THEMES[s.trend.th].icon} au 📅 Programme.`;
 if(w.offers.length&&w.deals.length<2&&s.subs<5000)return `🤝 ${w.offers[0].who} propose ${fmtM(w.offers[0].pay)} : voyez 🤝 Sponsors.`;return '';}

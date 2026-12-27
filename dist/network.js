// « Le réseau » of a trade that has become regional: the player stops running one shop and runs all of them. Pure rules, no DOM and no storage.
// It completes the record `c` of expand.js (how many sites in each market) with `c.net`: what each site is like and what the player decided.
//  - Every own site has a state (it wears out), a manager, and the equipment rolled out to it. A franchise has a state and follows the brand, or not.
//  - An upgrade can only be rolled out once it has been tried in the pilot shop: the game the player started with.
//  - A few sites at a time ask for a decision. Left alone, their manager settles it, well or badly depending on their level.
//  - From the national scale: a goal for each market, the brand and the central purchasing.
// All this ends up in `c.net.f`, one factor per market that expand.js applies to the sales (o: own sites, f: franchises) and to the margin (g).
// A network nobody has touched yet sells exactly what it sold before (every factor is 1).
import {MARKETS,UNIT,marketsOf,price,sales,totals,dirCap,followed} from './expand.js';
export const NETS=['arcade'],CAP=24,MAXPB=3,WAIT=3,IDS=Object.keys(MARKETS);
export const has=kind=>NETS.includes(kind);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,Number.isFinite(v)?v:a)),int=v=>Number.isFinite(v)&&v>0?Math.floor(v):0;
// ---- What can be rolled out: `lv` reads the level reached in the pilot shop ----
export const PROG={borne:{i:'🖥️',n:'Bornes de commande',d:'Moins d’attente au comptoir',from:'Borne',lv:s=>s?.levels?.kiosk},
 retrait:{i:'🥡',n:'Comptoir retrait',d:'Les commandes à emporter ne bloquent plus la salle',from:'Comptoir retrait',lv:s=>s?.levels?.retrait},
 cuisine:{i:'🍳',n:'Cuisine rapide',d:'Plus de burgers servis aux heures pleines',from:'Cuisine rapide',lv:s=>s?.levels?.cuisine},
 prix:{i:'⭐',n:'Recettes premium',d:'Un panier moyen plus élevé',from:'Recettes premium',lv:s=>s?.levels?.prix}};
export const PK=Object.keys(PROG);
export const pilotLevels=list=>Object.fromEntries(PK.map(k=>[k,Math.max(0,...list.map(s=>int(+PROG[k].lv(s))))]));
export const GOALS={eq:{i:'⚖️',n:'Équilibre',d:'Rien ne change',s:1,g:1,w:1,p:1},vol:{i:'📈',n:'Volume',d:'+6 % de ventes, marge réduite, les magasins s’usent plus vite',s:1.06,g:.92,w:1.25,p:1.2},
 mar:{i:'💰',n:'Marge',d:'Marge +10 %, 5 % de ventes en moins',s:.95,g:1.1,w:1,p:1},qual:{i:'✨',n:'Qualité',d:'Moins d’usure et moins d’incidents, 2 % de ventes en moins',s:.98,g:1,w:.6,p:.55}};
const PLACES={r1:['Grand Carré','Les Arcades','La Rocade','Parc des Halles','Porte Sud','Le Triangle','Les Allées','Belle Étoile','Le Square','Cap Loisirs','Les Moulins','L’Esplanade'],
 r2:['Gare Centrale','Quai 9','Aire du Lac','Le Terminus','Hall Nord','Aire des Pins','Voie Express','Correspondance','Aire du Viaduc','Le Buffet','Quai Sud','Péage Ouest'],
 r3:['Grande Roue','Le Manège','Les Cascades','Le Bowling','La Patinoire','Ciné Plaza','Parc Aventure','Les Toboggans','Laser Park','La Ménagerie','Le Kiosque','Le Karting']};
const FIRST='Camille|Sacha|Alix|Charlie|Dominique|Lou|Maxence|Noa|Claude|Andréa|Swann|Morgan|Yaël|Eden|Ange|Kim'.split('|'),LAST='RBMDLTVGPC';
export const managerOf=st=>`${FIRST[st.p%16]} ${LAST[(st.p>>4)%10]}.`;
export const nameOf=st=>{const P=PLACES[st.m];return P?P[st.n%12]+(st.n>11?' '+(Math.floor(st.n/12)+1):''):`${MARKETS[st.m].sc==='nat'?'Secteur':'Filiale'} ${st.n+1}`;};
export const unitOf=st=>UNIT[MARKETS[st.m].sc];
// ---- The record ----
export const listOf=(c,id,k)=>c.net.st.filter(s=>s.m===id&&(!k||s.k===k));
export const findOf=(c,i)=>c.net?.st.find(s=>s.i===i)??null;
function add(N,m,k,e){const used=new Set(N.st.filter(s=>s.m===m).map(s=>s.n));let n=0;while(used.has(n))n++;const i=++N.id,s={i,m,k,n,p:(i*37+n*11)%160,e,d:k==='own'?1:0,q:Object.fromEntries(PK.map(q=>[q,0])),w:null,c:80};N.st.push(s);return s;}
// Creates what is missing and follows the number of sites of expand.js. `e`: the state of the sites that appear (83 leaves the sales as they were).
// Beyond CAP sites of a kind in a market, the others are like the average of those.
export function ensure(c,e=83){if(!c.net)e=83;const N=c.net&&typeof c.net==='object'?c.net:c.net={};N.id=int(N.id);N.st=(Array.isArray(N.st)?N.st:[]).filter(s=>s&&MARKETS[s.m]&&(s.k==='own'||s.k==='fr')&&s.i>0);N.pb=(Array.isArray(N.pb)?N.pb:[]).filter(p=>p&&PB[p.k]&&N.st.some(s=>s.i===p.i));
 for(const s of N.st){s.e=clamp(s.e,20,100);s.c=clamp(s.c,0,100);s.d=int(s.d);s.n=int(s.n);s.p=int(s.p);s.q=Object.fromEntries(PK.map(k=>[k,int(s.q?.[k])]));if(!(Array.isArray(s.w)&&s.w[1]>0))s.w=null;N.id=Math.max(N.id,s.i);}
 N.goal=N.goal&&typeof N.goal==='object'?N.goal:{};N.chief=N.chief&&typeof N.chief==='object'?N.chief:{};N.brand=int(N.brand);N.cen=int(N.cen);N.log=Array.isArray(N.log)?N.log.slice(0,12):[];N.pl=Object.fromEntries(PK.map(k=>[k,int(N.pl?.[k])]));N.n=int(N.n);
 for(const id of IDS)for(const k of ['own','fr']){const L=listOf(c,id,k),want=Math.min(CAP,c.mk[id][k]);for(let j=L.length;j<want;j++)add(N,id,k,e);for(let j=L.length;j>want;j--)drop(N,L[j-1].i);}
 return refresh(c);}
function drop(N,i){N.st=N.st.filter(s=>s.i!==i);N.pb=N.pb.filter(p=>p.i!==i);}
// ---- What a site sells against an ordinary one ----
const run=n=>1-.65**n;
export const condOf=e=>.751+.3*e/100,dirOf=d=>d?1+.2*(1-.75**(d-1)):.92,progOf=n=>1+.14*run(n);
export const siteFactor=(c,s)=>{const pb=c.net.pb.find(p=>p.i===s.i);return condOf(s.e)*(s.k==='own'?dirOf(s.d):.8+.25*s.c/100)*PK.reduce((t,k)=>t*progOf(s.q[k]),1)*(pb?PB[pb.k].x:1)*(s.w?.9:1);};
// Franchises that ignore the brand put customers off everywhere.
export const tarnish=c=>{const n=c.net.st.length;return n?1-.15*c.net.st.filter(s=>s.k==='fr'&&s.c<50).length/n:1;};
export const brandOf=n=>1+.2*(1-.7**n),cenOf=n=>1+.18*(1-.7**n);
export const goalOf=(c,id)=>GOALS[c.scope>1&&c.net.goal[id]]??GOALS.eq;
export const chiefPay=(c,id)=>.035*c.F*UNIT[MARKETS[id].sc];
export const chiefOn=(c,id)=>!!c.net.chief[id];
export function refresh(c){const N=c.net,t=tarnish(c)*brandOf(N.brand),avg=L=>L.length?L.reduce((a,s)=>a+siteFactor(c,s),0)/L.length:1,r=v=>Math.round(v*1e4)/1e4;N.f={};N.pay=0;
 for(const id of IDS){const G=goalOf(c,id);N.f[id]={o:r(avg(listOf(c,id,'own'))*t*G.s),f:r(avg(listOf(c,id,'fr'))*t),g:r(G.g*cenOf(N.cen))};if(N.chief[id])N.pay+=chiefPay(c,id);}N.pay=Math.round(N.pay);return c;}
// What one site sells in a year (the sales of a franchise are its own: the group gets a share of them).
export function siteYear(c,kind,s,note){const v=sales(c,kind,s.m,note)[s.k],L=listOf(c,s.m,s.k),sum=L.reduce((t,x)=>t+siteFactor(c,x),0);return v/c.mk[s.m][s.k]*L.length*siteFactor(c,s)/sum;}
// ---- Prices ----
const nice=v=>{const e=10**Math.max(1,Math.floor(Math.log10(Math.max(1,v)))-1);return Math.max(10,Math.round(v/e)*e);};
const base=(c,kind,id)=>price(c,kind,id,'own');
const COST={train:s=>.018*1.4**Math.max(0,s.d-1),hire:()=>.02,ctrl:()=>.008,help:()=>.03,take:()=>.42};
export const renoPrice=(c,kind,s)=>nice(.06*base(c,kind,s.m)*(100-s.e)/100);
export const costOf=(c,kind,s,what)=>what==='reno'?renoPrice(c,kind,s):nice(COST[what](s)*base(c,kind,s.m));
export const progPrice=(c,kind,s,k)=>nice(.018*1.45**s.q[k]*base(c,kind,s.m));
const extra=(c,id,k)=>{const n=listOf(c,id,k).length;return n?Math.max(1,c.mk[id][k]/n):1;};
// Rolling one level of `k` out to the markets `ids`: the own sites behind the pilot shop, at the group's expense; the franchises that follow the brand pay for theirs.
export const FOLLOW=70;
export function wave(c,kind,k,ids){const own=[],fr=[],no=[],top=c.net.pl[k];for(const s of c.net.st){if(!ids.includes(s.m)||s.q[k]>=top||s.w)continue;(s.k==='own'?own:s.c>=FOLLOW?fr:no).push(s);}
 return {own,fr,no,cost:nice(own.reduce((t,s)=>t+progPrice(c,kind,s,k)*extra(c,s.m,'own'),0))*(own.length?1:0)};}
export const zoneReno=(c,kind,id)=>{const L=listOf(c,id,'own').filter(s=>s.e<90&&!s.w);return {L,cost:L.length?nice(L.reduce((t,s)=>t+renoPrice(c,kind,s),0)*extra(c,id,'own')):0};};
export const levelPrice=(c,kind,note,k)=>nice(Math.max(.6*c.F,.04*totals(c,kind,note).rev)*1.35**c.net[k]);
// ---- What a site asks for. x: what it sells meanwhile; o: the answers [what, why, cost against a new site, effect, best]; a negative cost is money received ----
const up=(s,n)=>{s.e=clamp(s.e+n,20,100);},obey=(s,n)=>{s.c=clamp(s.c+n,0,100);};
export const PB={
 panne:{k:'own',i:'🔧',t:'Une friteuse est en panne',t2:'Une série de friteuses tombe en panne',x:.78,bad:s=>up(s,-14),o:[['Réparer','Repart tout de suite',.02,s=>up(s,4),1],['Remplacer','Matériel neuf, moins de pannes ensuite',.05,s=>up(s,25)],['Bricoler','Gratuit, mais le magasin s’abîme',0,s=>up(s,-10)]]},
 file:{k:'own',i:'⏳',t:'Trop d’attente le midi',t2:'Trop d’attente le midi dans tout le secteur',x:.86,bad:s=>up(s,-10),o:[['Renforcer l’équipe du midi','La file disparaît',.018,()=>{},1],['Raccourcir la carte','Gratuit, mais des habitués s’en vont',0,s=>up(s,-8)]]},
 depart:{k:'own',i:'🚪',t:s=>`${managerOf(s)} veut partir`,x:.96,when:s=>s.d>0,bad:s=>{s.d=0;},o:[['Augmenter','Vous gardez son expérience',.025,()=>{},1],['Promouvoir l’adjoint','Gratuit, mais moins d’expérience',0,s=>{s.d=Math.max(1,s.d>>1);s.p=(s.p+53)%160;}]]},
 hyg:{k:'own',i:'🧽',t:'Un contrôle d’hygiène s’est mal passé',t2:'Plusieurs contrôles d’hygiène se sont mal passés',x:.8,when:s=>s.e<62,bad:s=>up(s,-16),o:[['Tout remettre au propre','Le magasin repart sain',.03,s=>up(s,22),1],['Fermer deux jours','Gratuit, juste le minimum',0,s=>up(s,5)]]},
 fete:{k:'own',i:'🎪',t:'Un festival s’installe à côté',t2:'Un été de festivals s’annonce dans le secteur',x:1,quiet:1,bad:()=>{},o:[['Ouvrir tard le soir','Belle recette, équipe et matériel fatigués',-.022,s=>up(s,-7),1],['Ne rien changer','Le magasin reste en forme',0,()=>{}]]},
 carte:{k:'fr',i:'🍕',t:'Ce franchisé vend des pizzas',x:.94,bad:s=>obey(s,-20),o:[['Envoyer un formateur','Il revient à votre carte',.015,s=>obey(s,30),1],['Rappeler le contrat','Gratuit, à moitié suivi',0,s=>obey(s,8)]]},
 redev:{k:'fr',i:'🧾',t:'Une redevance n’est pas payée',x:1,bad:s=>obey(s,-12),o:[['Accorder un délai','Il vous en saura gré',0,s=>obey(s,10),1],['Réclamer une pénalité','Vous encaissez, il se braque',-.012,s=>obey(s,-22)]]},
 vente:{k:'fr',i:'🔑',t:'Ce franchisé veut vendre',x:.92,bad:s=>obey(s,-25),o:[['Reprendre le restaurant','Il devient à vous',.36,'take'],['Trouver un autre franchisé','Il repart sur de bonnes bases',.02,s=>{s.c=85;s.p=(s.p+53)%160;},1],['Le laisser choisir son acheteur','Gratuit, mais le nouveau connaît mal la marque',0,s=>{s.c=45;s.p=(s.p+53)%160;}]]}};
export const pbText=(p,s)=>{const t=unitOf(s)>1&&PB[p.k].t2||PB[p.k].t;return typeof t==='function'?t(s):t;};
// What a problem costs is worth one month of the site's decisions, so that a small zone and a continent feel the same.
export const answerCost=(c,kind,s,o)=>o[2]?Math.sign(o[2])*nice(Math.abs(o[2])*base(c,kind,s.m)):0;
const say=(N,t)=>{N.log.unshift([N.n,t]);N.log.length=Math.min(12,N.log.length);};
function toOwn(c,s){const m=c.mk[s.m];if(!(m.fr>0))return false;m.fr--;m.own++;s.k='own';s.d=1;s.w=null;c.net.pb=c.net.pb.filter(p=>p.i!==s.i);return true;}
function apply(c,s,o){if(o[3]==='take')toOwn(c,s);else o[3](s);c.net.pb=c.net.pb.filter(p=>p.i!==s.i);}
// ---- What the player does. `spend(n)`: takes the money from the HQ treasury (false when it cannot), a negative n brings some in. Returns what to tell, or ''. ----
export function act(c,kind,note,cmd,a,b,spend){ensure(c);const N=c.net;let out='';
 if(cmd==='site'){const s=findOf(c,a);if(!s||(s.w&&b!=='cut'))return '';const own=s.k==='own',nm=nameOf(s);
  if(b==='cut'){if(own)return '';c.mk[s.m].fr=Math.max(0,c.mk[s.m].fr-1);drop(N,s.i);out=`Contrat rompu : ${nm} quitte le réseau.`;}
  else{if(b==='train'&&!(own&&s.d)||b==='hire'&&(!own||s.d)||(b==='ctrl'||b==='take'||b==='help')&&own||b==='reno'&&(!own||s.e>=99))return '';if(!spend(costOf(c,kind,s,b)))return '';
   if(b==='reno'){s.w=['reno',1];out=`${nm} : travaux pendant un mois.`;}else if(b==='train'){s.d++;out=`${managerOf(s)} passe au niveau ${s.d}.`;}else if(b==='hire'){s.d=1;s.p=(s.p+53)%160;out=`${managerOf(s)} prend la direction de ${nm}.`;}
   else if(b==='ctrl'){obey(s,18);out=`${nm} contrôlé : le franchisé suit mieux la marque.`;}else if(b==='help'){up(s,30);obey(s,8);out=`${nm} : vous aidez à rénover.`;}else{toOwn(c,s);out=`${nm} est maintenant à vous.`;}}}
 else if(cmd==='zone'){const Z=zoneReno(c,kind,a);if(!Z.L.length||!spend(Z.cost))return '';for(const s of Z.L)s.w=['reno',1];out=`Travaux dans ${Z.L.length} magasin${Z.L.length>1?'s':''} pendant un mois.`;}
 else if(cmd==='prog'){if(!PROG[a])return '';const W=wave(c,kind,a,b);if(!W.own.length&&!W.fr.length||W.cost>0&&!spend(W.cost))return '';for(const s of [...W.own,...W.fr])s.w=[a,1];const n=W.own.length+W.fr.length;out=`${PROG[a].n} : installation dans ${n} magasin${n>1?'s':''}, prête le mois prochain.`;}
 else if(cmd==='answer'){const p=N.pb.find(p=>p.i===a),s=findOf(c,a),o=p&&PB[p.k].o[b];if(!o||!spend(answerCost(c,kind,s,o)))return '';apply(c,s,o);out=`${nameOf(s)} : c’est réglé.`;}
 else if(cmd==='chief'){if(!MARKETS[a])return '';if(N.chief[a])delete N.chief[a];else if(listOf(c,a).length>=CHIEF_MIN)N.chief[a]=1;else return '';out=N.chief[a]?'Un responsable suit cette zone.':'Vous suivez de nouveau cette zone vous-même.';}
 else if(cmd==='goal'){if(c.scope<2||!MARKETS[a]||!GOALS[b])return '';N.goal[a]=b;out=`Objectif : ${GOALS[b].n.toLowerCase()}.`;}
 else if(cmd==='brand'||cmd==='cen'){if(c.scope<2||!spend(levelPrice(c,kind,note,cmd)))return '';N[cmd]++;out=cmd==='brand'?`Votre marque passe au niveau ${N.brand}.`:`La centrale d’achats passe au niveau ${N.cen}.`;}
 if(out){ensure(c);say(N,out);}return out;}
export const CHIEF_MIN=4;
// ---- The end of a month (called by expand.js once the new sites are open). Returns what the zone managers spent, to be taken off the profit;
// `spend(n)` only says whether the treasury could afford it ----
export function month(c,kind,rand=Math.random,spend=()=>true){ensure(c,100);const N=c.net;let cost=0;N.n++;const pay=n=>{if(!spend(n))return false;cost+=n;return true;};
 for(const s of N.st){const G=goalOf(c,s.m);if(s.w&&--s.w[1]<=0){if(s.w[0]==='reno')s.e=100;else if(PROG[s.w[0]])s.q[s.w[0]]++;s.w=null;}
  up(s,-1.1*G.w/(1+.25*Math.max(0,(s.k==='own'?s.d:2)-1)));if(s.k==='fr'){obey(s,[.6,-.9,-1.8][s.p%3]);if(s.e<55&&s.c>60)up(s,2);}}
 for(const p of [...N.pb]){const s=findOf(c,p.i);if(!s)continue;const P=PB[p.k];if(chiefOn(c,s.m)){const o=P.o.find(o=>o[4]);if(pay(answerCost(c,kind,s,o))){apply(c,s,o);say(N,`${nameOf(s)} : réglé par le responsable de zone.`);continue;}}
  if(--p.left>0)continue;const ok=rand()<(s.k==='own'?1-.75*.8**s.d:.3+.4*s.c/100);if(!ok)P.bad(s);N.pb=N.pb.filter(q=>q!==p);if(!P.quiet)say(N,ok?`${nameOf(s)} s’en est sorti sans vous.`:`${nameOf(s)} : « ${pbText(p,s).toLowerCase()} », mal géré faute de réponse.`);}
 for(const s of N.st)if(s.k==='own'&&s.e<70&&!s.w&&chiefOn(c,s.m)&&pay(renoPrice(c,kind,s)))s.w=['reno',1];
 if(N.pb.length<MAXPB&&N.st.length&&rand()<Math.min(.5,.12+.03*N.st.length)){const L=N.st.filter(s=>!s.w&&!N.pb.some(p=>p.i===s.i)),s=L[Math.floor(rand()*L.length)];
  if(s&&rand()<goalOf(c,s.m).p*(s.e<60?1:.8)){const K=Object.keys(PB).filter(k=>PB[k].k===s.k&&(!PB[k].when||PB[k].when(s))),k=K[Math.floor(rand()*K.length)];N.pb.push({i:s.i,k,left:WAIT});}}
 refresh(c);return cost;}
// ---- What deserves a look, besides the decisions: at most five sites, the worst first ----
export function watch(c){const out=[];for(const s of c.net.st){if(s.w||c.net.pb.some(p=>p.i===s.i))continue;if(s.k==='own'&&!s.d)out.push([3,s,'Personne ne dirige ce magasin']);else if(s.k==='fr'&&s.c<50)out.push([2.5-s.c/100,s,`Franchisé qui s’éloigne de la marque (${Math.round(s.c)} %)`]);else if(s.k==='own'&&s.e<62)out.push([2-s.e/100,s,`Magasin fatigué : état ${Math.round(s.e)} %`]);}return out.sort((a,b)=>b[0]-a[0]).slice(0,5).map(([,s,t])=>({s,t}));}
export {marketsOf,dirCap,followed};

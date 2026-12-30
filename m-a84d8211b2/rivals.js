// BusinessFront — the competitors that attack. Pure rules, no storage and no DOM: holding.js keeps the record `r` and the money, pilot.js turns the
// attacks into decisions, group-tabs.js draws the « Rivaux » tab, and every game receives `viewFor` as `s.riv` (its sign, its prices).
//  - Each trade of the group has a market: the share of the group, three named competitors with a style (prices, openings, advertising), and the others.
//  - A competitor announces an attack, then leads it for a few days (or opens for good). The player answers in one of two ways, or lets it pass.
//  - Attacking tires a competitor, being answered tires it more: a tired one attacks no more and is cheaper to buy.
//  - Everything is bounded. Customers lost never take more than a quarter of the usual demand once the attacks are over, no buy-out goes above MAXP % of a
//    market, and a new competitor settles in after each buy-out.
//  - Day to day, customers compare: better reviews than the competitors bring some every month, people turned away send some to them (`pull`).
//    The player can also go and get the customers of one competitor (`lure`), once every few days.
// Time `t` is counted in days of the HQ (the clock of market.js).
import {SECTORS} from './ma.js';
export const MAXP=60,KEEP=.75,OTHERS=18,MARGIN=.6,WATCH=4,WEAK=35,START=4,AT_ONCE=3;
export const STYLES=['Casse les prix','Ouvre partout','Mise sur la publicité'];
const MORE={arcade:['Smash Club','La Friterie','Bistro Burger'],camping:['Les Cigales','Camping de la Baie','Le Grand Large'],saas:['Teamly','Datalo','Facturo'],tube:['Ciné Club','Mode & Moi','Science Express'],logi:['Colis Éclair','Trans Atlantique','Le Bon Transport'],
 bakery:['Les Deux Baguettes','Tartine & Cie','Le Moulin'],hotel:['Hôtel de la Gare','Villa Marine','Hôtel des Voyageurs'],gym:['Iron House','Studio Forme','Le Ring'],btp:['Pierre & Bois','Construct’Air','Maisons du Lac']};
// Attacks, by trade. s: style, days, loss: customers lost without an answer (perm: points of market lost for good instead), cost: what an attack that does
// not take customers costs, as a share of the takings. o: the two answers {t, s, pay | own (shares of the takings of a day: once | each day), k: what is
// left of the attack, hit: what it takes from the attacker each day, gain: points of market won, say}. {n} the attacker, {P} {a} {b} the product and its prices.
const promo=(t,s,own,k,hit,say)=>({t,s,own,k,hit,say}),once=(t,s,pay,k,hit,say)=>({t,s,pay,k,hit,say}),first=(t,s,pay,say)=>({t,s,pay,k:0,hit:10,gain:2,say});
export const ATT={
arcade:[{s:0,i:'🏷️',days:4,loss:.24,cut:.8,verb:'casse ses prix',d:'{P} à {b} au lieu de {a}, pendant 4 jours. Vos clients comparent et une partie ira chez lui.',o:[promo('S’aligner pendant l’attaque','{P} à {b}, puis retour à votre prix. Il s’épuise vite',.09,.1,16,'{P} : votre prix suit le sien le temps de l’attaque.'),once('Campagne « Le vrai goût »','Vos prix restent, vous gardez la moitié des hésitants',.13,.45,9,'La campagne tourne. Vos prix ne bougent pas.')]},
 {s:1,i:'🏪',perm:3,verb:'ouvre un restaurant',d:'Une ouverture ne s’arrête pas toute seule : les clients perdus le restent.',o:[first('Ouvrir une succursale avant lui','BurgerFront gagne 2 points au lieu d’en perdre 3',1.3,'Votre succursale ouvre la première.'),once('Offre de bienvenue','Un dessert offert aux habitués pendant l’ouverture',.14,.4,5,'Vos habitués reçoivent un dessert offert.')]},
 {s:2,i:'📣',days:3,loss:.14,verb:'fait une grande publicité',d:'Ses affiches sont partout pendant 3 jours.',o:[once('Contre-campagne','Vous récupérez l’essentiel des clients',.09,.25,8,'Vos affiches répondent aux siennes.'),promo('Menu du jour','Un menu moins cher à midi',.025,.35,6,'Le menu du jour est lancé.')]}],
camping:[{s:0,i:'🏷️',days:4,loss:.2,verb:'brade ses séjours',d:'La semaine au prix de cinq nuits, pendant 4 jours.',o:[promo('Une nuit offerte','Pour toute semaine réservée chez vous',.07,.12,14,'Une nuit offerte pour chaque semaine réservée.'),once('Relancer vos anciens clients','Un courrier à tous ceux qui ont déjà séjourné',.1,.45,8,'Vos anciens campeurs ont reçu votre courrier.')]},
 {s:1,i:'🏕️',perm:3,verb:'ouvre un second camping',d:'Une ouverture ne s’arrête pas toute seule : les campeurs perdus le restent.',o:[first('Ouvrir une annexe avant lui','CampingFront gagne 2 points au lieu d’en perdre 3',1.4,'Votre annexe ouvre la première.'),once('Tarif des habitués','Ceux qui reviennent gardent leur prix',.2,.4,5,'Vos habitués gardent leur prix.')]},
 {s:2,i:'📺',days:3,loss:.12,verb:'passe à la télévision',d:'Un reportage lui amène du monde pendant 3 jours.',o:[once('Inviter un guide de voyage','Il raconte aussi votre camping',.08,.25,8,'Un guide parle aussi de vous.'),promo('Animations offertes','Les spectacles sont gratuits pendant l’attaque',.02,.35,6,'Les animations sont offertes.')]}],
hotel:[{s:0,i:'🏷️',days:4,loss:.2,verb:'brade ses chambres',d:'Ses chambres sont 25 % moins chères pendant 4 jours.',o:[promo('S’aligner sur les réservations en ligne','Vos chambres suivent le temps de l’attaque',.07,.12,15,'Vos chambres en ligne suivent ses prix.'),once('Petit déjeuner offert','Vos tarifs restent, le matin est pour vous',.1,.45,8,'Le petit déjeuner est offert.')]},
 {s:1,i:'🏨',perm:3,verb:'ouvre un hôtel',d:'Une ouverture ne s’arrête pas toute seule : les voyageurs perdus le restent.',o:[first('Ouvrir une résidence avant lui','HotelFront gagne 2 points au lieu d’en perdre 3',1.6,'Votre résidence ouvre la première.'),once('Contrats avec les entreprises','Leurs voyageurs dorment chez vous toute l’année',.22,.35,5,'Les entreprises ont signé avec vous.')]},
 {s:2,i:'📣',days:3,loss:.12,verb:'fait une grande publicité',d:'Ses affiches attirent vos voyageurs pendant 3 jours.',o:[once('Contre-campagne','Vous récupérez l’essentiel des voyageurs',.07,.25,8,'Vos affiches répondent aux siennes.'),promo('Tarif dernière minute','Les chambres vides du soir partent à −15 %',.017,.3,6,'Les chambres vides partent à −15 % le soir.')]}],
btp:[{s:0,i:'📐',days:4,win:.31,cost:.045,verb:'casse les devis',d:'Ses offres sont 12 % moins chères : vous gagnez moins d’appels d’offres pendant 4 jours.',o:[promo('Serrer vos devis','−8 % sur vos offres : vos chances remontent presque au niveau habituel',.023,.12,12,'Vos devis sont serrés pendant l’attaque.'),once('Montrer vos références','Les clients visitent vos chantiers finis',.05,.35,8,'Les clients visitent vos chantiers finis.')]},
 {s:1,i:'🏢',perm:3,verb:'ouvre une agence',d:'Une ouverture ne s’arrête pas toute seule : les gros chantiers perdus le restent.',o:[first('Ouvrir une agence avant lui','BuildFront gagne 2 points au lieu d’en perdre 3',.9,'Votre agence ouvre la première.'),once('Garantie prolongée','Vos anciens clients vous recommandent',.12,.4,5,'La garantie prolongée rassure vos clients.')]},
 {s:2,i:'📣',days:3,loss:.12,verb:'ouvre une maison témoin',d:'Les plus beaux chantiers passent d’abord chez lui pendant 3 jours.',o:[once('Portes ouvertes','Vos chantiers finis se visitent aussi',.05,.25,8,'Vos portes ouvertes ont du succès.'),promo('Plans offerts','L’architecte est pour vous',.012,.35,6,'Les plans sont offerts.')]}],
bakery:[{s:0,i:'🏷️',days:4,loss:.2,verb:'casse le prix de la baguette',d:'La troisième baguette est offerte chez lui pendant 4 jours.',o:[promo('Formule du matin','Café et croissant moins chers le temps de l’attaque',.06,.12,14,'La formule du matin est lancée.'),once('Dégustation en boutique','On vient pour goûter, on repart avec du pain',.1,.45,8,'La dégustation attire du monde.')]},
 {s:1,i:'🏪',perm:3,verb:'ouvre 2 boutiques',d:'Une ouverture ne s’arrête pas toute seule : les clients perdus le restent.',o:[first('Ouvrir une boutique avant elle','CaféFront gagne 2 points au lieu d’en perdre 3',1.7,'Votre nouvelle boutique ouvre la première.'),once('Distribuer des cartes de fidélité','Deux tiers des habitués restent',.27,.35,4,'Vos habitués ont leur carte.')]},
 {s:2,i:'📣',days:3,loss:.12,verb:'gagne un concours',d:'Tout le monde veut goûter son pain pendant 3 jours.',o:[once('Présenter votre nouveauté','La presse passe aussi chez vous',.08,.25,8,'On parle aussi de votre nouveauté.'),promo('Un chocolat avec le café','Une petite attention à chaque table',.02,.35,6,'Un chocolat accompagne chaque café.')]}],
logi:[{s:0,i:'🏷️',days:4,loss:.22,verb:'casse les tarifs',d:'Ses colis sont 20 % moins chers pendant 4 jours.',o:[promo('S’aligner pour les gros clients','Les meilleurs contrats restent chez vous',.06,.12,16,'Vos gros clients gardent le même prix que chez lui.'),once('Promettre la ponctualité','Un colis en retard est remboursé',.09,.45,8,'Un colis en retard est remboursé.')]},
 {s:1,i:'🏭',perm:3,verb:'ouvre un dépôt',d:'Une ouverture ne s’arrête pas toute seule : les colis perdus le restent.',o:[first('Ouvrir un relais avant lui','LogiFront gagne 2 points au lieu d’en perdre 3',1.2,'Votre relais ouvre le premier.'),once('Contrats d’un an','Vos expéditeurs s’engagent',.18,.35,5,'Vos expéditeurs ont signé pour un an.')]},
 {s:2,i:'📣',days:3,loss:.12,verb:'fait une grande publicité',d:'Ses camions sont sur toutes les affiches pendant 3 jours.',o:[once('Contre-campagne','Vous récupérez l’essentiel des colis',.07,.25,8,'Vos affiches répondent aux siennes.'),promo('Premier colis offert','Les nouveaux expéditeurs essaient sans payer',.02,.3,6,'Le premier colis est offert.')]}],
saas:[{s:0,i:'🏷️',days:4,loss:.24,verb:'offre 3 mois gratuits',d:'Les prospects testent chez lui d’abord, pendant 4 jours.',o:[promo('Un mois offert chez vous','Le temps de l’attaque',.06,.15,14,'Le premier mois est offert.'),once('Comparatif public','Vos fonctions face aux siennes',.09,.45,9,'Le comparatif est en ligne.')]},
 {s:1,i:'🧩',perm:3,verb:'lance une version gratuite',d:'Une version gratuite ne disparaît pas : les prospects perdus le restent.',o:[first('Lancer la vôtre avant lui','SaaSFront gagne 2 points au lieu d’en perdre 3',1.3,'Votre version gratuite sort la première.'),once('Reprise des données offerte','Venir chez vous devient facile',.16,.4,5,'La reprise des données est offerte.')]},
 {s:2,i:'🎤',days:3,loss:.14,verb:'fait le tour des salons',d:'Il parle à tous vos prospects pendant 3 jours.',o:[once('Prendre un stand en face','Vous récupérez l’essentiel des prospects',.08,.25,8,'Votre stand est juste en face.'),promo('Démonstrations du soir','L’équipe rappelle chaque prospect',.02,.35,6,'Les prospects sont rappelés le soir même.')]}],
tube:[{s:0,i:'⏰',days:4,loss:.2,verb:'publie à la même heure que vous',d:'Vos spectateurs hésitent pendant 4 jours.',o:[once('Une exclusivité','Une vidéo que personne d’autre n’a',.1,.2,14,'Votre exclusivité est en ligne.'),promo('Publier plus tôt','L’équipe se lève avant lui',.02,.4,8,'Vos vidéos sortent avant les siennes.')]},
 {s:1,i:'📺',perm:3,verb:'lance une deuxième chaîne',d:'Une nouvelle chaîne reste : les spectateurs perdus le restent aussi.',o:[first('Lancer la vôtre avant lui','TubeFront gagne 2 points au lieu d’en perdre 3',1.2,'Votre deuxième chaîne sort la première.'),once('Un club des abonnés','Les fidèles ont leurs vidéos à eux',.15,.4,5,'Le club des abonnés est ouvert.')]},
 {s:2,i:'🌟',days:3,loss:.15,verb:'invite une vedette',d:'Tout le monde regarde son invité pendant 3 jours.',o:[once('Inviter la vôtre','Vous récupérez l’essentiel des vues',.09,.25,8,'Votre invité fait parler de lui.'),promo('Un direct chaque soir','Vos abonnés restent avec vous',.02,.35,6,'Un direct est diffusé chaque soir.')]}],
gym:[{s:0,i:'🏷️',days:4,loss:.22,verb:'offre le premier mois',d:'Le premier mois est à 1 € chez lui pendant 4 jours.',o:[promo('Frais d’inscription offerts','Le temps de l’attaque',.05,.12,14,'Les frais d’inscription sont offerts.'),once('Séance avec un coach','Une séance personnelle pour chaque essai',.1,.45,8,'Chaque visiteur a son coach.')]},
 {s:1,i:'🏟️',perm:3,verb:'ouvre une salle',d:'Une ouverture ne s’arrête pas toute seule : les abonnés perdus le restent.',o:[first('Ouvrir une salle avant lui','GymFront gagne 2 points au lieu d’en perdre 3',1.5,'Votre nouvelle salle ouvre la première.'),once('Parrainage','Un ami inscrit, un mois offert',.2,.35,5,'Le parrainage est lancé.')]},
 {s:2,i:'🏆',days:3,loss:.13,verb:'fait venir un champion',d:'Il attire les curieux pendant 3 jours.',o:[once('Organiser un défi','Vos abonnés amènent leurs amis',.08,.25,8,'Le défi remplit la salle.'),promo('Soirées portes ouvertes','On s’entraîne gratuitement chaque soir de l’attaque',.02,.3,6,'Les portes sont ouvertes chaque soir.')]}]};
export const DEF={watch:{i:'🔭',n:'Veille des concurrents',base:800,max:WATCH,now:l=>`Attaques annoncées ${l} jour${l>1?'s':''} avant`,next:l=>l>=WATCH?'':`puis ${l+1} jours`},
 loyal:{i:'💳',n:'Fidélité des clients',base:900,now:l=>l?`Attaques ${Math.round((1-loyalAt(l))*100)} % moins efficaces`:'Pas encore lancée',next:l=>`puis ${Math.round((1-loyalAt(l+1))*100)} % de moins`}};
// Going after the customers of one competitor, in the words of each trade.
export const LURE={every:3,pay:.3,gain:1.2,hit:14};
export const LURES={arcade:['Menu découverte','Un menu à moitié prix contre un ticket de chez lui'],camping:['Nuit d’essai','Une nuit offerte à ceux qui campaient chez lui'],saas:['Migration offerte','Vous reprenez toutes les données de ses clients'],tube:['Vidéo réponse','Son sujet préféré, traité mieux que lui'],logi:['Tournée d’essai','Un mois de livraisons à prix coûtant pour ses expéditeurs'],
 bakery:['Panier découverte','Un petit-déjeuner offert à ses habitués'],hotel:['Surclassement offert','Ses habitués dorment dans une meilleure chambre'],gym:['Semaine d’essai','Ses abonnés s’entraînent une semaine sans payer'],btp:['Devis comparé','Vous rechiffrez les projets qu’il croyait gagnés']};
// Loyalty has no last level, but its effect settles towards 60 %.
export const loyalAt=l=>.4+.6*.8**l;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),pos=v=>Number.isFinite(v)&&v>0?v:0,obj=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{};
export const newRiv=()=>({t:null,next:null,nid:1,tr:{},att:[],lv:{watch:1,loyal:0}});
export function fixRiv(r){if(!r||typeof r!=='object')return newRiv();r.tr=obj(r.tr);for(const [k,T] of Object.entries(r.tr))if(!ATT[k]||!(T?.you>0)||!(T.ref>0)||!Array.isArray(T.list))delete r.tr[k];
 for(const T of Object.values(r.tr))for(const x of T.list)x.q=qOf(x);
 r.att=(Array.isArray(r.att)?r.att:[]).filter(a=>r.tr[a?.kind]?.list.some(x=>x.id===a.r)&&ATT[a.kind][a.j]&&Number.isFinite(a.from)&&Number.isFinite(a.to));r.nid=Math.max(1,r.nid|0);r.lv={watch:clamp(r.lv?.watch|0,1,WATCH),loyal:Math.max(0,r.lv?.loyal|0)};
 if(!Number.isFinite(r.t))r.t=null;if(!Number.isFinite(r.next))r.next=null;return r;}
// ---- Reading
export const defOf=a=>ATT[a.kind][a.j];
export const ansOf=a=>a.ans==null?null:defOf(a).o[a.ans]??null;
export const rivalOf=(r,a)=>r.tr[a.kind].list.find(x=>x.id===a.r);
export const loyal=r=>loyalAt(r.lv.loyal);
export const live=(r,a)=>!defOf(a).perm&&r.t>=a.from&&r.t<a.to;
export const seen=(r,a)=>r.t>=a.from-r.lv.watch-(defOf(a).perm?2:0)&&(defOf(a).perm?r.t<a.from:r.t<a.to);
// What is left of an attack once answered and with loyal customers (1 = all of it).
export const left=(r,a)=>(ansOf(a)?.k??1)*loyal(r);
export const attackOn=(r,kind)=>r.att.filter(a=>a.kind===kind&&seen(r,a)).sort((a,b)=>live(r,b)-live(r,a)||a.from-b.from)[0]??null;
const others=T=>100-T.you-T.list.reduce((s,x)=>s+x.share,0);
export const othersOf=T=>Math.max(0,others(T));
// The rating of a competitor: a tired one serves its customers badly. `pull`, −1 to 1: what customers think when they compare. I: {note, lost}.
export const qOf=x=>x.q>=1&&x.q<=5?x.q:3.1+((x.id*37)%9)/10;
export const avgQ=T=>{const w=T.list.reduce((t,x)=>t+x.share,0);return w>0?T.list.reduce((t,x)=>t+x.share*qOf(x),0)/w:3.4;};
export const pull=(T,I)=>I?.note>0?clamp((I.note-avgQ(T))*.55-Math.max(0,pos(I.lost)-.04)*3,-1,1):0;
export const FLOW=.5,GROW=1.6;
// Points won or lost in a day of the HQ by the daily work alone.
export function flow(T,I){const p=FLOW*pull(T,I);return p>0?Math.min(p,Math.max(0,MAXP-T.you),Math.max(0,T.ref*GROW-T.home)):-Math.min(-p,Math.max(0,T.home-T.ref*KEEP));}
function drift(T,I,dt){for(const x of T.list)x.q=qOf(x)+(2.6+.015*x.f-qOf(x))*Math.min(1,.06*dt);const v=flow(T,I)*dt;if(!v)return;const w=x=>v>0?Math.max(0,x.home-2)*(5.3-x.q):x.home*x.q,W=T.list.reduce((t,x)=>t+w(x),0);T.home+=v;T.you+=v;if(W>0)for(const x of T.list){const d=v*w(x)/W;x.home=Math.max(2,x.home-d);x.share=Math.max(2,x.share-d);}}
// The demand of a business of this trade, as a multiple of what it is without competitors moving.
const steady=T=>clamp(T.you/T.ref,KEEP,3);
export function factor(r,kind){const T=r.tr[kind];if(!T)return 1;let f=steady(T);for(const a of r.att)if(a.kind===kind&&live(r,a))f*=1-(defOf(a).loss??0)*left(r,a);return Math.round(f*1000)/1000;}
// Money: D = the takings of the trade in a day of the HQ. What an attack costs a day without an answer, and what the competitors cost the group today.
export const attackCost=(r,a,D)=>{const d=defOf(a),T=r.tr[a.kind],l=loyal(r);return d.perm?D*MARGIN*d.perm*l/T.ref:D*(d.cost??d.loss*MARGIN)*l;};
// bill: true for what the accounts must charge (a price cut already shows in the takings of the game, so it is not charged twice).
export const ownCost=(r,kind,bill)=>r.att.reduce((t,a)=>t+(a.kind===kind&&live(r,a)&&!(bill&&defOf(a).cut)?ansOf(a)?.own??0:0),0);
export function lossDay(r,kind,D){const T=r.tr[kind];if(!T)return 0;let v=D*MARGIN*Math.max(0,1-factor(r,kind))+D*ownCost(r,kind);for(const a of r.att)if(a.kind===kind&&live(r,a)&&defOf(a).cost)v+=D*defOf(a).cost*left(r,a);return v;}
const nice=v=>{const e=10**Math.max(1,Math.floor(Math.log10(Math.max(1,v)))-1);return Math.max(50,Math.round(v/e)*e);};
export const payOf=(o,D)=>o.pay?nice(o.pay*D):0;
export const gainOf=x=>Math.max(1,Math.round(x.share*.7));
// A competitor is worth twice the usual price of its takings (its customers stay for good), and less than half when it is worn out. rev: takings of a day of the business.
export const priceOf=(r,kind,x,rev,discount=0)=>{const S=SECTORS[kind];return nice(Math.max(400,2*S.margin*S.mult*pos(rev)*x.share/r.tr[kind].ref)*(.45+.55*x.f/100)*(x.bust?.5:1)*(1-discount));};
// A bankrupt competitor (`x.bust`: until when its customers are for sale) goes for half that price.
export const stateOf=x=>x.bust?['En faillite','ok']:x.f>=65?['Solide','']:x.f>=WEAK?['Fatigué','am']:['À bout de forces','ok'];
export const tooBig=(T,x)=>T.you+gainOf(x)>MAXP;
export const defCost=(r,k)=>Math.round(DEF[k].base*1.6**(r.lv[k]-(k==='watch'?1:0))/10)*10;
export const defMax=(r,k)=>r.lv[k]>=(DEF[k].max??Infinity);
export const names=r=>Object.values(r.tr).flatMap(T=>T.list.map(x=>x.n));
// ---- Time. info: {kind: {D, rev, rep, day, n}} of the trades the group is in.
function open(r,kind,I,rnd){const you=clamp(Math.round(14+4*clamp(pos(I.rep),0,5)+Math.min(8,pos(I.day)*.15)+4*(Math.max(1,I.n)-1)),18,44),rest=100-you-OTHERS,ns=SECTORS[kind].names.slice().sort(()=>rnd()-.5),st=[0,1,2].sort(()=>rnd()-.5);
 r.tr[kind]={you,ref:you,home:you,shops:0,back:[],list:[.45,.34,.21].map((p,i)=>({id:r.nid++,n:ns[i],s:st[i],share:Math.round(rest*p),home:Math.round(rest*p),f:Math.round(70+25*rnd())}))};}
function launch(r,info,rnd,soon){const busy=r.att.filter(a=>r.t<a.to);if(busy.length>=AT_ONCE)return;
 const list=Object.keys(info).filter(k=>r.tr[k]&&info[k].D>0&&!r.att.some(a=>a.kind===k&&a.to>r.t-1.5)&&r.tr[k].list.some(x=>x.f>=45));if(!list.length)return;
 const w=list.map(k=>Math.sqrt(info[k].D));let x=rnd()*w.reduce((a,b)=>a+b,0),i=0;while(i<list.length-1&&(x-=w[i])>0)i++;const kind=list[i],T=r.tr[kind];
 const able=T.list.filter(x=>x.f>=45),riv=(soon&&able.find(x=>x.s!==1))||able[Math.floor(rnd()*able.length)],j=ATT[kind].findIndex(d=>d.s===riv.s),d=ATT[kind][j],from=r.t+(soon?1:(d.perm?WATCH+2:WATCH)+.05);
 r.att.push({id:r.nid++,kind,r:riv.id,j,from,to:from+(d.perm?.01:d.days),ans:null});}
// Now and then the most tired competitor of a trade goes bankrupt: its customers are for sale for a few days, then the others and the small independents share them.
const BUST=[22,20],SALE=4;
function fail(r,kind,T,rnd){const x=T.list.find(x=>x.bust);if(x){if(r.t<x.bust)return;T.list.splice(T.list.indexOf(x),1);r.att=r.att.filter(a=>a.r!==x.id);for(const y of T.list){y.share+=.5*x.share/T.list.length;y.home+=.5*x.home/T.list.length;}T.back.push(r.t+6);return;}
 if(!Number.isFinite(T.fail)){T.fail=r.t+BUST[0]+BUST[1]*rnd();return;}if(r.t<T.fail||T.list.length<2)return;const y=T.list.slice().sort((a,b)=>a.f-b.f)[0];y.bust=r.t+SALE;T.fail=y.bust+BUST[0]+BUST[1]*rnd();}
export function tick(r,t,info={},rnd=Math.random){if(r.t==null||t<r.t)r.t=t;const dt=Math.min(1,t-r.t);r.t=t;
 for(const [k,I] of Object.entries(info))if(ATT[k]&&!r.tr[k]&&I.D>0&&I.day>=START)open(r,k,I,rnd);
 const calm=new Set(Object.keys(r.tr));
 for(const a of r.att.slice()){const T=r.tr[a.kind],x=T&&rivalOf(r,a),d=defOf(a),o=ansOf(a);if(!x||!info[a.kind]){r.att.splice(r.att.indexOf(a),1);continue;}
  if(d.perm){if(t<a.from)continue;const g=o?.gain?Math.min(o.gain,MAXP-T.you):0;
   if(o?.gain){T.you+=g;T.home+=g;T.shops++;x.share=Math.max(2,x.share-g);x.home=Math.max(2,x.home-g);}else{const v=Math.min(d.perm*left(r,a),Math.max(0,T.home-T.ref*KEEP));T.home-=v;T.you-=Math.min(v,Math.max(0,T.you-T.ref*KEEP));x.share+=v;x.home+=v;}
   x.f=clamp(x.f-(o?.hit??0),8,100);r.att.splice(r.att.indexOf(a),1);continue;}
  if(t>=a.from){calm.delete(a.kind);const v=Math.min(.5*left(r,a)*dt,Math.max(0,T.you-T.ref*KEEP));T.you-=v;x.share+=v;x.f=clamp(x.f-(o?.hit??3)*dt,8,100);a.busy=1;}
  if(t>=a.to+1.5)r.att.splice(r.att.indexOf(a),1);}
 for(const [k,T] of Object.entries(r.tr)){
  if(info[k])drift(T,info[k],dt);
  // Between two attacks the temporary losses come back, and the competitors get their strength back.
  if(calm.has(k)||!r.att.some(a=>a.kind===k&&live(r,a))){T.you+=clamp(T.home-T.you,-.4*dt,.4*dt);for(const x of T.list){x.share+=clamp(x.home-x.share,-.4*dt,.4*dt);x.f=Math.min(90,x.f+3*dt);}}
  while(T.back.length&&t>=T.back[0]){T.back.shift();const used=names(r),n=[...MORE[k],...SECTORS[k].names].find(q=>!used.includes(q))??MORE[k][0],s=[0,1,2].find(q=>!T.list.some(x=>x.s===q))??0,share=clamp(Math.round(others(T)*.4),3,9);T.list.push({id:r.nid++,n,s,share,home:share,f:70});}}
 for(const [k,T] of Object.entries(r.tr))if(info[k])fail(r,k,T,rnd);
 if(r.next==null){if(Object.keys(r.tr).length){launch(r,info,rnd,true);r.next=t+2;}}else if(t>=r.next){launch(r,info,rnd,false);r.next=t+1.5+1.5*rnd();}
 return r;}
// ---- What the player does. `spend(n)` takes the money from the HQ treasury (false when it cannot).
export function answer(r,id,j,D,spend){const a=r.att.find(x=>x.id===id),o=a&&defOf(a).o[j];if(!o||a.ans!=null||!seen(r,a)||!spend(payOf(o,D)))return null;a.ans=j;return o;}
export function buy(r,kind,id,rev,discount,spend){const T=r.tr[kind],i=T?T.list.findIndex(x=>x.id===id):-1;if(i<0)return null;const x=T.list[i];if(tooBig(T,x))return null;const price=priceOf(r,kind,x,rev,discount);if(!spend(price))return null;
 const g=gainOf(x);T.you+=g;T.home+=g;T.list.splice(i,1);T.back.push(r.t+6);r.att=r.att.filter(a=>a.r!==id);return {n:x.n,gain:g,price};}
// Going after the customers of a competitor: worth more when one is better rated than it, and tiring for it.
export const lureCost=D=>nice(LURE.pay*pos(D)),lureWait=(r,kind)=>Math.max(0,(r.tr[kind]?.lure??-1e9)-r.t);
export const lureGain=(T,x,I)=>Math.max(0,Math.min(LURE.gain*clamp(.55+.35*((I?.note??3.5)-qOf(x)),.25,1.6),x.home-2,MAXP-T.you));
export function lure(r,kind,id,I,spend){const T=r.tr[kind],x=T?.list.find(x=>x.id===id);if(!x||x.bust||lureWait(r,kind)>0)return null;const g=lureGain(T,x,I);if(!(g>.05)||!spend(lureCost(I.D)))return null;
 T.you+=g;T.home+=g;x.share=Math.max(2,x.share-g);x.home-=g;x.f=clamp(x.f-LURE.hit,8,100);T.lure=r.t+LURE.every;return {n:x.n,gain:g,price:lureCost(I.D)};}
export function up(r,k,spend){if(!DEF[k]||defMax(r,k)||!spend(defCost(r,k)))return false;r.lv[k]++;return true;}
// A small independent bought in « Fusions » (ma.js already counts its customers in the demand): only the share shown grows, taken from the others.
export function joined(r,kind,clients){const T=r.tr[kind];if(!T)return;const v=clamp(T.ref*clients,0,Math.max(0,Math.min(others(T)-4,50-T.you)));if(v>0){const q=1+v/T.you;T.you*=q;T.home*=q;T.ref*=q;}}
// ---- What a game shows and applies: its attack, if any. cut: the product sold cheaper because the player follows; win: chances of winning a bid.
export function viewFor(r,kind,fill=x=>x,when=()=>''){const a=attackOn(r,kind);if(!a)return null;const d=defOf(a),on=live(r,a),o=ansOf(a),v={n:rivalOf(r,a).n,i:d.i,t:d.verb,on,ok:!!o,left:when(on?a.to-r.t:a.from-r.t)};
 if(d.cut){v.p=fill('{k}');v.cut=d.cut;v.follow=on&&!!o?.own;}if(d.win&&on)v.win=Math.round((1-d.win*left(r,a))*1000)/1000;return v;}

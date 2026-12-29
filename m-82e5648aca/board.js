// Who owns each business and who runs it. Pure rules: no DOM, no storage (holding.js keeps the record `g` and moves the money, hq-board.js
// draws it, dg.js lets the managing director decide).
//  - Shareholders: family, a private investor, a fund or the stock market hold up to 49 %. They pay at once, then get their share of every
//    yearly dividend and judge the year: their confidence sets what the shares are worth and, from 34 % held, allows the big decisions.
//  - The committee: five seats. Each acts on one real thing of the business (its charges, the speed of its robots, its demand, its reviews) and
//    brings the most where the business has a problem. Its members are paid every month by the till of the business.
// Seats are measured once a month from the state of the business (`needs`), so the figures do not jump while one reads them.
import {kindOf} from './instances.js';
import {FIXED,MONTHS,SOCIAL} from './finance.js';
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,Number.isFinite(v)?v:a)),pos=v=>Number.isFinite(v)&&v>0?v:0,r3=v=>Math.round(v*1000)/1000;
export const SEATS={dg:{i:'🧭',n:'Direction générale',d:'Décide à votre place et renforce toute l’équipe',who:'Camille Roy',c:'#4a5f8a'},
 fin:{i:'💰',n:'Finances',d:'Achats, loyer et entretien moins chers',who:'Dominique Lenoir',c:'#2f7d4a'},
 ops:{i:'⚙️',n:'Opérations',d:'Robots plus rapides, moins de pannes à payer',who:'Sacha Morel',c:'#c2771c'},
 com:{i:'📣',n:'Commercial',d:'Plus de clients',who:'Alix Perrin',c:'#b8407a'},
 qual:{i:'⭐',n:'Qualité',d:'Meilleure note, clients qui dépensent plus',who:'Charlie Vidal',c:'#5b3fb0'}};
export const KEYS=['fin','ops','com','qual'],ALL=['dg',...KEYS];
export const GRADE=[{n:'Junior',pay:.6,t:.6},{n:'Confirmé',pay:1,t:1},{n:'Expert',pay:1.7,t:1.35}];
export const HOLD={fam:{i:'👪',n:'Famille et amis',max:.10,k:.75,want:.10,d:'patients, peu d’argent',c:'#c2571a'},ang:{i:'👼',n:'Investisseur privé',max:.20,k:.85,want:.20,d:'veut voir l’entreprise grandir',c:'#7a4cc0'},
 fund:{i:'🏦',n:'Fonds d’investissement',max:.35,k:.95,want:.45,d:'paie bien, exige des dividendes',c:'#2b6fb0'},pub:{i:'🔔',n:'Bourse',max:.49,k:1,want:.30,d:'le cours suit la confiance',c:'#b8407a'}};
// The player's own shares, bought with the account « Moi » (wealth.js): they vote with the group.
export const ME={i:'💳',n:'Moi',d:'vote avec le groupe',c:'#a35f0e'};
export const PRIVATE=['fam','ang','fund'],BLOCK=.34,TRUST=50,DIVS=[0,.25,.5,.75],LOT=.05;
export const MAND={pr:{n:'Prudente',d:'Paie les factures et les charges en retard. Tout le reste attend votre accord.',b:0},eq:{n:'Équilibrée',d:'Accepte aussi les contrats rentables et dépense jusqu’à 10 % de la caisse et du QG par mois.',b:.10},am:{n:'Ambitieuse',d:'Investit jusqu’à 25 % de la caisse et du QG par mois pour grandir. Plus de risques.',b:.25}};
// One piece of advice per seat and per kind of business, good for two years.
export const TIPS={arcade:{fin:'Négocier la viande pour l’année',ops:'Réorganiser les trajets en cuisine',com:'Lancer un menu du midi',qual:'Mieux accueillir au comptoir'},
 camping:{fin:'Renégocier l’eau et l’énergie',ops:'Regrouper les tournées d’entretien',com:'Remplir le printemps avec des groupes',qual:'Passer plus souvent aux sanitaires'},
 saas:{fin:'Renégocier l’hébergement',ops:'Préparer les pannes à l’avance',com:'Vendre l’offre annuelle',qual:'Répondre plus vite aux cas simples'},
 tube:{fin:'Grouper les tournages',ops:'Préparer les vidéos à l’avance',com:'Échanger des invités avec d’autres chaînes',qual:'Répondre aux premiers commentaires'},
 logi:{fin:'Acheter le carburant en gros',ops:'Refaire les tournées',com:'Démarcher des clients réguliers',qual:'Prévenir avant chaque livraison'},
 bakery:{fin:'Acheter la farine à l’année',ops:'Mieux préparer les fournées',com:'Livrer des bureaux',qual:'Offrir un café aux habitués'},
 hotel:{fin:'Revoir le bail',ops:'Revoir les tournées de ménage',com:'Remplir les nuits de semaine',qual:'Soigner l’accueil'},
 gym:{fin:'Baisser la facture d’énergie',ops:'Entretenir avant la panne',com:'Vendre des abonnements du matin',qual:'Accompagner les nouveaux abonnés'},
 btp:{fin:'Commander les matériaux en gros',ops:'Préparer les chantiers la veille',com:'Relancer les anciens clients',qual:'Contrôler avant la remise des clés'}};
export const TIP={gain:.006,cost:.0072,years:2};
// ---- The record: {c:{[id]:{hold,conf,div,comex,mand,tip,y,years,need,log,acts,inv}}} ----
const fresh=()=>({hold:{},conf:60,div:0,comex:{},mand:'eq',tip:{},off:0,y:{n:0,net:0},years:0,need:null,log:null,acts:[],inv:null});
export const newGov=()=>({c:{},at:null});
export const of=(g,id)=>g.c[id]??=fresh();
export function fixGov(g){if(!g||typeof g!=='object')g=newGov();if(!g.c||typeof g.c!=='object')g.c={};
 for(const [id,c0] of Object.entries(g.c)){const d=fresh(),c=c0&&typeof c0==='object'?c0:d;g.c[id]=c;for(const k of Object.keys(d))if(c[k]===undefined)c[k]=d[k];c.conf=clamp(+c.conf,0,100);if(!DIVS.includes(c.div))c.div=0;if(!MAND[c.mand])c.mand='eq';
  for(const k of ['hold','comex','tip'])if(!c[k]||typeof c[k]!=='object')c[k]={};for(const k of Object.keys(c.hold))if(!(PRIVATE.includes(k)||k==='me')||!(c.hold[k]>0))delete c.hold[k];c.off=clamp(+c.off,0,.5);
  for(const k of Object.keys(c.comex)){const m=c.comex[k];if(!SEATS[k]||!GRADE[m?.g])delete c.comex[k];else m.lv=Math.max(0,m.lv|0);}
  if(!c.y||!(c.y.n>=0))c.y={n:0,net:0};c.y.net=+c.y.net||0;c.years=Math.max(0,c.years|0);if(!Array.isArray(c.acts))c.acts=[];}
 return g;}
// ---- Shareholders. `m`: the record of ma.js, whose `out` (private share) and `list` (listed shares) stay the truth of who owns what ----
// Shares sold before this record existed, or by the former panel, belong to a fund.
export function holders(g,m,id){const c=of(g,id),mine=pos(c.hold.me),out=Math.max(0,pos(m.out?.[id])-mine);let t=PRIVATE.reduce((s,k)=>s+pos(c.hold[k]),0);
 if(Math.abs(t-out)>.004){if(t<out)c.hold.fund=r3(pos(c.hold.fund)+out-t);else for(const k of PRIVATE)if(c.hold[k]){c.hold[k]=r3(c.hold[k]*out/t);if(!(c.hold[k]>.001))delete c.hold[k];}}
 const L={...c.hold},f=pos(m.list?.[id]?.float)/1000;if(f>0)L.pub=f;return L;}
export const outside=L=>r3(Object.values(L).reduce((t,v)=>t+v,0));
// The shares of those who judge: everybody but the group and the player.
export const others=L=>r3(outside(L)-pos(L.me));
export const expected=L=>{const o=others(L);return o>0?Object.entries(L).reduce((t,[k,v])=>t+v*(HOLD[k]?.want??0),0)/o:0;};
export const refused=(c,L)=>others(L)>=BLOCK-1e-9&&c.conf<TRUST;
export const trustMult=(c,L)=>others(L)>0?.8+.4*c.conf/100:1;
export const sellPrice=(c,L,k,f,value,bonus=0)=>Math.round(value*trustMult(c,L)*f*Math.min(1,HOLD[k].k+bonus));
export const backPrice=(c,L,f,value)=>Math.round(value*Math.max(1,trustMult(c,L))*f*1.1);
export const roomFor=(L,k)=>Math.max(0,Math.min(.49-outside(L),HOLD[k].max-(L[k]??0)));
export const status=(L)=>{const o=others(L);return o<=0?['Entrepreneur seul','Vous décidez de tout et gardez tout le bénéfice.']:o<BLOCK-1e-9?['Majorité confortable','Vous décidez seul. Les autres touchent leur part des dividendes.']:['Minorité de blocage',`Les grandes décisions demandent au moins ${TRUST} de confiance.`];};
// ---- The committee. `rev`: the turnover of a year ----
export const size=r=>r<1e7?r:1e7*(r/1e7)**.6;
export const payOf=(rev,k,g)=>(1000+.011*size(pos(rev)))*GRADE[g].pay*(k==='dg'?1.4:1)*(1+SOCIAL);
export const talent=(g,lv=0)=>GRADE[g].t*(1+.3*(1-.85**lv));
export const trainCost=(rev,k,m)=>.5*payOf(rev,k,m.g)*1.35**m.lv;
// What its members really cost: the teams' director of the group (group-board.js) gets a part off, kept in `c.off`.
export const cut=c=>1-pos(c.off);
export const costOf=(c,rev)=>Object.entries(c.comex).reduce((t,[k,m])=>t+payOf(rev,k,m.g),0)*cut(c);
const boost=c=>c.comex.dg?1+.12*talent(c.comex.dg.g,c.comex.dg.lv):1;
export const tipOn=(c,k)=>pos(c.tip[k])>c.years;
const BASE=.062,needN=(c,k)=>clamp(c.need?.[k]?.[0]??.5);
// What a seat brings, as a share of the turnover (m: who sits there, or a candidate).
const share0=(c,k,m)=>m?BASE*needN(c,k)*talent(m.g,m.lv)+(tipOn(c,k)?TIP.gain:0):0;
export const seatShare=(c,k,m=c.comex[k])=>!m?0:k==='dg'?KEYS.reduce((t,q)=>t+share0(c,q,c.comex[q]),0)*.12*talent(m.g,m.lv)+.012*talent(m.g,m.lv):share0(c,k,m);
// A committee that runs a whole network is paid for the turnover of all of it, and what it brings grows more slowly than the network (`reach`).
export const reach=rev=>pos(rev)>0?size(rev)/rev:1;
export const gains=(c,rev)=>ALL.reduce((t,k)=>t+seatShare(c,k),0)*pos(rev);
// What it does in the business. `save` (finances, operations and the managing director) is taken off the charges, as a share of the turnover. The
// engines read the rest in `s.gov`: more demand (sales), faster robots (operations), better reviews and more spent on each sale (quality). A sale
// more leaves what remains of it after purchases, rent and upkeep, so the sales grow by more than the gain that is announced.
export const left=kind=>{const F=FIXED[kind]??FIXED.arcade;return Math.max(.3,1-F.buy-F.fix-F.mach);};
// What it does to the sites of a network (`cx` of expand.js). pay: the part of its salaries the network bears.
export function netEffects(c,kind,rev,pay){if(!Object.keys(c.comex).length)return null;const e=effects(c,kind),k=reach(rev);return {s:r3(1+(e.share-1+e.sale-1)*k),sv:Math.round(e.save*k*1e4)/1e4,ex:left(kind),pay:Math.round(pay),dg:c.comex.dg?1:0};}
export function effects(c,kind){const b=boost(c),x=k=>share0(c,k,c.comex[k])*b/left(kind),dg=c.comex.dg;
 return {save:(share0(c,'fin',c.comex.fin)+share0(c,'ops',c.comex.ops))*b+(dg?.012*talent(dg.g,dg.lv):0),share:r3(1+x('com')),spd:r3(1+x('ops')),qual:r3(Math.min(.6,2*x('qual'))),sale:r3(1+x('qual'))};}
// What the page of the business receives: the effects, the refusal of the shareholders, and one line per member for its 🩺 Diagnostic.
const pct=v=>`${String(Math.round(v*1000)/10).replace('.',',')} %`;
export function viewFor(c,L,kind){const e=effects(c,kind),no=refused(c,L),cx=ALL.filter(k=>c.comex[k]).map(k=>{const S=SEATS[k];return [S.i,`${S.who} · ${S.n}`,k==='dg'?`Gère les décisions courantes, renforce l’équipe de ${pct(boost(c)-1)}`:k==='fin'?`Achats, loyer et entretien réduits de ${pct(share0(c,'fin',c.comex.fin)*boost(c))} du chiffre d’affaires`:k==='ops'?`Robots ${pct(e.spd-1)} plus rapides, pannes et entretien réduits de ${pct(share0(c,'ops',c.comex.ops)*boost(c))} du chiffre d’affaires`:k==='com'?`${pct(e.share-1)} de clients en plus`:`${pct(e.sale-1)} de plus par vente, avis meilleurs de ${String(Math.round(e.qual*10)/10).replace('.',',')} étoile`];});
 return cx.length||no?{spd:e.spd,qual:e.qual,sale:e.sale,no,cx}:null;}
// ---- What each seat would find to improve, from the real state of the business: [0..1, why] ----
const pc0=v=>`${Math.round(v*100)} %`,one=v=>(Math.round(v*10)/10).toLocaleString('fr-FR'),sumOf=o=>o&&typeof o==='object'?Object.values(o).reduce((t,v)=>t+pos(v),0):0;
export function needs(kind,o,y){const L=o?.lastDay??{},team=(o?.helpers??[]).filter(h=>h&&h.loop!=='rest'&&Number.isFinite(h.load)),load=team.length?team.reduce((t,h)=>t+h.load,0)/team.length:.5;
 // Finances: what is left of a sale before pay and taxes.
 const mg=y?.n&&y.revenue>0?(y.ebe+pos(y.comex))/y.revenue:null,owed=pos(o?.fin?.owed),fin=owed>=1?[.9,'charges en retard']:mg==null?[.5,'pas encore de comptes']:[clamp(.95-1.8*mg,.2,.95),mg<0?'elle perd de l’argent':mg<.12?`marge trop faible (${pc0(mg)})`:`marge de ${pc0(mg)}`];
 // Operations: how much slips through the team's hands.
 let ops=[clamp(1.5*load-.45,.1,.95),!team.length?'pas encore d’équipe':load>.85?'l’équipe est débordée':load>.6?`équipe occupée à ${pc0(load)}`:'l’équipe suit'];const more=(n,t)=>{if(n>ops[0])ops=[clamp(n,.1,1),t];};
 const lost=pos(L.lost)/Math.max(1,pos(L.lost)+pos(L.served??L.arrivals));if(lost>.03&&kind!=='hotel')more(.3+2*lost,`${pc0(lost)} des clients repartent`);
 if(kind==='saas'&&(o?.down||pos(L.down)))more(.95,'serveurs en panne');if(kind==='logi'&&pos(L.late)>.03*pos(L.served))more(.3+1.5*pos(L.late)/Math.max(1,pos(L.served)),`${pc0(clamp(pos(L.late)/Math.max(1,pos(L.served))))} des colis en retard`);
 if(kind==='bakery'){const miss=sumOf(L.miss),k=miss/Math.max(1,miss+sumOf(L.sold));if(k>.05)more(.3+1.5*k,`${pc0(k)} des envies sans produit`);}
 if(kind==='hotel'&&pos(L.why?.wait)>.03*Math.max(1,pos(L.served)))more(.3+1.5*pos(L.why.wait)/Math.max(1,pos(L.served)+pos(L.why.wait)),'des clients lassés d’attendre');
 // Sales: the room there is for more customers.
 let com=[clamp(1.05-1.2*ops[0],.05,.85),ops[0]>.7?'déjà trop de travail pour l’équipe':'l’équipe peut servir plus de monde'];
 if(kind==='camping'&&Array.isArray(o?.pitches)&&o.pitches.length){const f=o.pitches.filter(p=>p?.by==null).length/o.pitches.length;com=[clamp(.15+1.1*f,.15,.9),f>.15?`${pc0(f)} des emplacements libres`:'presque complet'];}
 if(kind==='hotel'&&o?.rooms?.some(Boolean)){const R=o.rooms.filter(Boolean),f=R.filter(r=>r.st==='free').length/R.length;com=[clamp(.15+1.1*f,.15,.9),f>.15?`${pc0(f)} des chambres vides`:'presque complet'];}
 if(kind==='saas'&&pos(o?.leads)+pos(o?.ql)+pos(o?.dm)>40)com=[.2,'des prospects attendent déjà'];
 if(kind==='btp')com=o?.sites?.[0]?[Math.max(.45,com[0]),'des marchés mieux payés à gagner']:[.8,'terrain sans chantier'];
 // Quality: the public rating, or the comments left unanswered.
 const rep=kind==='tube'?null:Number.isFinite(o?.rep)?o.rep:3,cold=clamp(pos(o?.comments)/60+pos(o?.ghost)/400),qual=rep==null?[clamp(.2+.8*cold,.15,.95),cold>.2?'commentaires sans réponse':'public fidèle']:[clamp((5-rep)/2.4,.08,1),`note de ${one(rep)} sur 5`];
 return {fin,ops,com,qual};}
// Half of the last month, half of this one: a bad day does not turn a seat upside down.
// `n`: the needs of a network (network.js), for a committee that runs one.
export function measure(c,kind,o,y,n=needs(kind,o,y)){const was=c.need;c.need=Object.fromEntries(KEYS.map(k=>[k,[r3(was?.[k]?(was[k][0]+n[k][0])/2:n[k][0]),n[k][1]]]));return c.need;}
// ---- The end of a month (a day of play), and of the year with its assembly ----
// b: the accounts of the month; cash: what the till holds after them. Returns null, or the dividend of the year: {net, paid, out (to the other
// shareholders), me (to the player), hq}.
export function month(c,L,b,cash,rev,base=rev){if(b.grace)return null;c.y.n++;c.y.net+=(+b.result||0)-(+b.is||0);if(c.y.n<MONTHS)return null;
 const net=c.y.net,o=others(L),paid=Math.round(Math.min(Math.max(0,net)*c.div,Math.max(0,cash)*.95)),out=Math.round(paid*o),me=Math.round(paid*pos(L.me)),log={net:Math.round(net),paid,out,me,hq:paid-out-me,was:Math.round(c.conf)};
 if(o>0){const real=net>0?paid/net:0,d=(real-expected(L))*50+(net>0?6:-18)+(costOf(c,rev)>0&&gains(c,base)>costOf(c,rev)?4:0);c.conf=Math.round(clamp(c.conf+clamp(d,-20,15),0,100));}else c.conf=60;
 log.conf=c.conf;c.log=log;c.years++;c.y={n:0,net:0};return log;}
// What the managing director may still spend this month, from the till and from the HQ (inv: {day, left, hq}), and the note of what was decided.
export function budget(c,day,cash,hq,mand=c.mand){if(c.inv?.day!==day)c.inv={day,left:Math.floor(pos(cash)*MAND[mand].b),hq:Math.floor(pos(hq)*MAND[mand].b)};return c.inv;}
export const acted=(c,t)=>{c.acts=[t,...c.acts].slice(0,4);};
export const kindRefused=(g,m,ids,kind)=>{const same=ids.filter(id=>kindOf(id)===kind);return same.length>0&&same.every(id=>refused(of(g,id),holders(g,m,id)));};

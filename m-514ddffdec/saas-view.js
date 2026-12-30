// SaaSFront — the « 🔗 Automatisation » panel and the machine room one can touch. Page only: the rules are in saas-chains.js and saas-engine.js,
// nothing here is saved except the three settings of the player (pace of growth, automatic reinforcement, what the developers make).
import {num as fmtN,money as fmtM} from './money.js';
import * as CH from './saas-chains.js';
import {holds,holdOf,signs,nextLink,weakLink,weakHold,toolWork,waiting,ceiling,PACE,AUTOS,DEVS} from './saas-engine.js';
import {onEnter} from './room.js';
// The room of the machines, east of the office: one line per chain, one machine per link.
export const HALL={x0:12.4,x1:24.4,z:[-5.4,-1.75,1.9,5.55]};
export const machineX=(k,i)=>{const n=CH.CHAINS[k].links.length;return HALL.x0+3.7+(HALL.x1-HALL.x0-3.9)/n*(i+.5);};
let tab='vue',chain='support';onEnter(()=>{tab='vue';chain='support';});
const nf=v=>fmtN(Math.round(v)),pc=v=>Math.round(v*100)+' %',afterBuy=(s,id)=>holdOf({...s,lim:null,levels:{...s.levels,[id]:(s.levels[id]|0)+1}});
const capText=(s,k,H)=>k==='sales'?`${nf(signs(s).all)} contrats par an`:`tient ${nf(H[k].all)} clients`;
function summary(s){const h=holds(s),H=holdOf(s,h),q=nextLink(s),L=CH.LINKS[q.id],r=H>0?s.users/H:1,wk=weakHold(s,h),after=afterBuy(s,q.id),ok=s.money>=q.price,lim=ceiling(s),free=Math.min(H,lim)-s.users;
 return [{icon:'👥',name:`${nf(s.users)} clients sur ${nf(H)}`,bar:Math.min(1,r),tone:r>1?'bad':r>.9?'warn':'ok',sub:r>1?`Débordé : ${nf(s.users-H)} clients de trop, la satisfaction baisse et ils partent.`:waiting(s)?'Le système est plein : renforcez-le pour grandir.':`Encore de la place pour ${nf(Math.max(0,free))} clients.`},
  {icon:L.icon,name:`Renforcer ${L.name} (${CH.CHAINS[q.k].name.toLowerCase()})`,sub:!ok?`Il manque ${fmtM(q.price-s.money)}.`:q.k==='sales'?'La place ne manque pas : ce sont les ventes qui limitent la croissance.':after>H*1.001?`Le système tiendra ${nf(after)} clients.`:'Un des maillons les plus faibles : les autres suivront.',buttons:[{label:fmtM(q.price),act:'shop:ch:'+q.id,off:!ok}]},
  {group:'Vos quatre chaînes'},...CH.KEYS.map(k=>{const C=CH.CHAINS[k],w=C.links[weakLink(s,k)],bad=k===wk&&r>.8;return {icon:C.icon,name:`${C.name} : ${capText(s,k,h)}`,tone:bad?'bad':undefined,sub:k==='sales'?`Ce qui limite les ventes : ${w[1]} ${w[2]}`:`${bad?`Maillon faible : ${w[1]} ${w[2]} · `:''}${h[k].rob>0?`dont ${nf(h[k].rob)} par vos robots`:'aucun robot à ce poste'}`,buttons:[{label:'Voir',act:'see:'+k}]};}),
  {group:'🚦 Rythme de croissance'},{icon:'🚦',name:PACE.find(p=>p[0]===s.pacing)[1],sub:s.pacing?`Les ventes s’arrêtent à ${pc(s.pacing)} de ce que le système tient. Les prospects attendent sans se fâcher.${lim===Infinity?' Actif dès que les trois chaînes tournent.':''}`:'Aucune limite : on signe tout, même si le système déborde.',buttons:PACE.map(([v,n])=>({label:n,act:'pace:'+v,on:s.pacing===v}))},
  {group:'⚡ Renforcement automatique'},{icon:'⚡',name:s.autoUp?`Jusqu’à ${pc(s.autoUp)} de la caisse par mois`:'Arrêté',sub:`Chaque mois, cette part de la caisse renforce seule le maillon faible.${s.autoUp&&s.autoN?` Le mois dernier : ${s.autoN} niveau${s.autoN>1?'x':''}.`:''}`,buttons:AUTOS.map(v=>({label:v?pc(v):'Non',act:'auto:'+v,on:s.autoUp===v}))}];}
export function chainRows(s,k){const C=CH.CHAINS[k],h=holds(s),w=weakLink(s,k),P=CH.chainPlan(s,k),S=k==='sales'?signs(s).steps:null;
 return [{icon:C.icon,name:`${C.name} : ${capText(s,k,h)}`,sub:k==='sales'?'La chaîne signe autant que son maillon le plus faible.':`La chaîne tient autant que son maillon le plus faible, plus la force de vos robots.${s.tool[k]?` ${CH.TOOLS[k][1]} : +${s.tool[k]*10} %.`:''}`},
  ...C.links.map(([id,icon,name,txt],i)=>{const n=s.levels[id]|0,p=CH.linkPrice(id,n);return {icon,name:`${name} · niveau ${n}`,tone:i===w?'bad':undefined,sub:`${txt} · ${S?`${nf(S[i])} contrats par an`:n?`tient ${nf(CH.linkCap(k,n)*CH.toolMul(s,k))} clients`:'à installer'}${i===w?' · le plus faible':''}`,buttons:[{label:`Améliorer · ${fmtM(p)}`,act:'shop:ch:'+id,off:s.money<p}]};}),
  {icon:'⏫',name:`Toute la chaîne au niveau ${P.to}`,sub:`${P.ids.length} maillon${P.ids.length>1?'s':''} à monter`,buttons:[{label:fmtM(P.price),act:'chain:'+k,off:s.money<P.price}]}];}
function software(s){const wk=weakHold(s),T=CH.TOOLS[wk],p=Math.min(1,s.toolP/toolWork(s));
 return [{icon:'⌨️',name:'Le temps de vos développeurs',sub:s.dev<1?`Des fonctions qui font connaître le logiciel (elles amènent ${pc(1-.3*s.dev)} de leurs prospects)${s.dev?', et des outils maison':''}.`:'Plus aucune fonction nouvelle : tout le temps va aux outils maison.',buttons:DEVS.map(([v,n])=>({label:n,act:'dev:'+v,on:s.dev===v}))},
  {icon:T[0],name:`Prochaine version : ${T[1]}`,bar:p,sub:s.dev?`${pc(p)} fait. Les développeurs choisissent la chaîne la plus faible.`:'À l’arrêt : personne n’y travaille.'},
  {group:'Outils maison'},...CH.HOLD.map(k=>({icon:CH.TOOLS[k][0],name:CH.TOOLS[k][1],sub:`Toute la chaîne ${CH.CHAINS[k].name} : +10 % par version`,badges:[s.tool[k]?`version ${s.tool[k]} · +${s.tool[k]*10} %`:'pas encore']}))];}
const TABS=[['vue','Résumé'],['ch','Chaînes'],['log','Logiciels']];
const view=s=>[{tabs:TABS.map(([v,label])=>({label,act:'tab:'+v,on:tab===v}))},...(tab==='vue'?summary(s):tab==='log'?software(s):[{tabs:CH.KEYS.map(k=>({label:CH.CHAINS[k].icon+' '+CH.CHAINS[k].name,act:'see:'+k,on:chain===k}))},...chainRows(s,chain)])];
export const PANELS=[{id:'auto',icon:'🔗',label:'Automatisation',title:'Automatisation',help:'Trois chaînes tiennent vos clients, la quatrième en amène. Une chaîne vaut ce que vaut son maillon le plus faible.',shift:true,view}];
export function act(s,o){const [k,v]=String(o).split(':'),set=(list,key)=>{const x=list.find(q=>String(q)===v);if(x===undefined||s[key]===x)return false;s[key]=x;s.lim=null;return true;};
 if(k==='tab'){tab=v;return true;}if(k==='see'){chain=v;tab='ch';return true;}
 if(k==='pace')return set(PACE.map(p=>p[0]),'pacing');if(k==='auto')return set(AUTOS,'autoUp');if(k==='dev')return set(DEVS.map(d=>d[0]),'dev');
 if(k==='chain'&&CH.CHAINS[v]){const P=CH.chainPlan(s,v);if(s.money<P.price)return false;s.money-=P.price;for(const id of P.ids)s.levels[id]=(s.levels[id]|0)+1;s.lim=null;return true;}
 return false;}
// A touch on a machine (seen from the front, its top hides the floor behind it) opens its chain.
export function tap(s,x,z){for(const [r,k] of CH.KEYS.entries())if(x>HALL.x0-.2&&z>HALL.z[r]-2.3&&z<HALL.z[r]+1.1)return k;return null;}
export const card=(s,k)=>CH.CHAINS[k]?{title:'Chaîne '+CH.CHAINS[k].name,rows:chainRows(s,k)}:null;

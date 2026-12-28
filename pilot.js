// « Piloter le groupe »: every decision that waits in the group, settled from anywhere, and the figures the panel shows. No DOM here
// (pilot-ui.js draws it). A decision is read from the state of a business or from the market; nothing is invented: when the bill is paid, the
// offer gone or the shortage over, the decision disappears by itself. What a choice does goes through holding.js or the engine of the business.
import * as HO from './holding.js';
import * as MK from './market.js';
import * as RV from './rivals.js';
import {TR,OLD,ageState,PROM} from './path.js';
import * as AD from './aid.js';
import {idleOf,idleCost} from './idle.js';
import {engineOf,actOn,playSave} from './background.js';
import {kindOf,keyOf,labelOf,iconOf} from './instances.js';
import {sites as branches} from './biz-kit.js';
import {cleanliness,CLEAN_OK,washPrice,washLevel,WASH,topGripe,shareOf} from './arcade-manage.js';
import {MONTHS} from './finance.js';
import {money as fmtM} from './money.js';
const usd=v=>(v<0?'−':'')+fmtM(Math.abs(v)),pc=v=>(v>=.005?'+':v<=-.005?'−':'')+Math.abs(Math.round(v*100))+' %',days=n=>`${String(Math.round(n*2)/2).replace('.',',')} jour${n>=2?'s':''}`;
const nice=v=>{const e=10**Math.max(1,Math.floor(Math.log10(Math.max(1,v)))-1);return Math.ceil(v/e)*e;};
const names=ids=>ids.map(id=>labelOf(id)).join(', ');
const order=(id,cmd,fund=0)=>HO.command(id,cmd,{fund,onLive:(s,c)=>actOn(kindOf(id),s,c),onSave:raw=>playSave(id,cmd,fund)(raw)});
// A machine just bought gets three minutes to show what it does before its next level is suggested.
const rest={};const late={};export const postpone=id=>{late[id]=Date.now();};
// ---- What waits, business by business. V: holding.pilotView(). Each: {id, b (business), pick (what a managing director would choose, in order: [option, cost for the HQ]), i, lvl red|am|ok, t, sub, v, vs, d, no, o:[{t,s,v,off,run}]}; run() returns what was done, or null.
function marketRows(V,out){const {m,uses,money}=V;for(const e of m.ev){if(m.ans[e.id]||m.t>=e.to||!(uses[e.k]>0))continue;const G=MK.GOODS[e.k],use=uses[e.k],on=m.t>=e.from,who=Object.keys(V.rows).filter(id=>V.rows[id].use[e.k]>0).sort((a,b)=>V.rows[b].use[e.k]-V.rows[a].use[e.k]),b=who[0];if(!b)continue;
  const len=e.to-Math.max(m.t,e.from),need=Math.ceil(len),room=MK.room(m,e.k,use),name=G.n.toLowerCase(),store=G.st&&MK.STORES[G.st];
  if(e.m<1){const n=Math.floor(room*2)/2,save=n*use*(1-e.m);if(!on||n<1)continue;out.push({id:'ev'+e.id,b,who,i:G.i,lvl:'ok',t:`${G.n} à ${pc(e.m-1)}`,sub:`Encore ${MK.left(e.to-m.t)}`,v:'+'+usd(save),vs:'d’économie',pick:[[0,MK.reserveCost(m,e.k,n,use)]],d:`${e.why} Le groupe en achète ${usd(use)} par jour.`,no:'',
    o:[{t:G.st==='fresh'?'Remplir la chambre froide':'Remplir l’entrepôt',s:`${days(n)} de réserve`,v:usd(MK.reserveCost(m,e.k,n,use)),off:money<MK.reserveCost(m,e.k,n,use),run:()=>HO.mktReserve(e.k,n)&&`${G.i} ${days(n)} de réserve. Le groupe y puisera dès que le prix remonte.`}]});continue;}
  const o=[],loss=use*(e.m-1),have=MK.daysOf(m,e.k,use);if(have>=len-.25)continue;
  const n=Math.min(Math.ceil(need-have),Math.floor(room*2)/2),cost=MK.reserveCost(m,e.k,n,use);
  if(!on&&G.st&&n>=.5)o.push({t:`Faire ${days(n)} de réserve`,s:`Payée au prix d’aujourd’hui${e.short?', livraisons couvertes':''}${n+have<need-.25?` · la place manque pour les ${need} jours`:''}`,v:usd(cost),off:money<cost,run:()=>HO.mktReserve(e.k,n)&&`${store.i} ${days(n)} de ${name} en réserve au QG. Vos entreprises y puiseront toutes seules.`});
  if(!on&&!MK.locked(m,e.k))o.push({t:`Bloquer le prix ${MK.LOCK_DAYS} jours`,s:`${pc(MK.LOCK-1)} au lieu de ${pc(e.m-1)}${e.short?', mais livraisons lentes':''}`,v:usd(use*(MK.LOCK-1)*MK.LOCK_DAYS)+' en tout',run:()=>HO.mktLock(e.k)&&`${G.i} Prix bloqué pendant ${MK.LOCK_DAYS} jours : ${name}.`});
  const P=MK.productOf(e.k),shops=P?who.filter(id=>kindOf(id)==='arcade'&&shareOf(V.rows[id].o,P)>0):[];
  if(shops.length){const gain=shops.reduce((t,id)=>t+dayRev(V,id)*shareOf(V.rows[id].o,P)*MK.RIVALS,0),W={burger:'Burger',nuggets:'Nuggets',icecream:'Glace',coffee:'Café'}[P];o.push({t:'Suivre les concurrents',s:`${W} à ${pc(MK.RIVALS)} pendant la hausse, puis retour à votre prix`,v:`+${usd(gain*len)} en tout`,run:()=>HO.mktFollow(e.id)&&`${G.i} ${W} : ${on?'le prix suit les concurrents':'le prix montera avec celui des concurrents'}, puis reviendra tout seul.`});}
  if(!o.length)continue;
  out.push({id:'ev'+e.id,b,who,pick:o.map((x,j)=>[j,x.t.startsWith('Faire')?cost:0]),i:G.i,lvl:'red',t:`${e.short?'Pénurie':'Hausse'} : ${name}`,sub:on?`En cours, encore ${MK.left(e.to-m.t)}`:`Dans ${MK.left(e.from-m.t)}, pendant ${days(e.to-e.from)}`,v:'−'+usd(loss*len),vs:'si rien',
   d:`${e.why} Prix ${pc(e.m-1)}${e.short?' et livraisons deux fois plus lentes':''}.${e.k==='viande'&&shops.some(id=>V.rows[id].o.unlocked?.farm)?' Votre élevage n’est pas touché.':''}`,no:`Sans réponse : environ ${usd(loss*Math.max(.5,e.to-Math.max(m.t,e.from)))} de plus en tout${e.short&&e.k==='viande'?', et des steaks qui manquent aux heures de pointe':''}.`,o});}}
// Turnover of a business in a day of the HQ.
export const dayRev=(V,id)=>{const y=V.rows[id].year,r=y.n?y.revenue/MONTHS:V.rows[id].o?.lastDay?.revenue??0;return r*MK.DAY/MK.lenOf(kindOf(id));};
function billRows(V,out){const list=HO.groupBills().filter(b=>b.late&&!b.queued),by={};for(const b of list)(by[b.id]??=[]).push(b);
 for(const [id,L] of Object.entries(by)){const sum=L.reduce((t,b)=>t+b.amount,0),n=L.length,pay=()=>HO.payBills({id})>0,off=V.money<sum,what=n>1?`${n} factures en retard`:`${L[0].label} : facture en retard`;
  out.push({id:'bill:'+id+':'+L.map(b=>b.bid).join('.'),b:id,i:'🧾',lvl:'red',t:what,sub:'Déjà 25 % de pénalité',v:usd(sum),vs:'à payer',pick:[[0,sum]],d:`${n>1?L.map(b=>`${b.label} ${usd(b.amount)}`).join(', ')+'. ':''}Une facture en retard fait aussi baisser les avis.`,no:'',
   o:[{t:'Payer depuis le QG',v:usd(sum),off,run:()=>payLate(id,L)&&(n>1?'Factures payées.':'Facture payée.')},...(V.rows[id].auto?[]:[{t:'Payer, et toujours automatiquement',s:'Le QG réglera ses factures dès leur arrivée',v:usd(sum),off,run:()=>{if(!payLate(id,L))return null;HO.setAutoPay(id,true);return 'Payé. Les prochaines factures partiront toutes seules.';}}])]});}}
const payLate=(id,L)=>{let n=0;for(const b of L)n+=HO.payBills({id,bid:b.bid});return n>0;};
function cashRows(V,out){for(const [id,r] of Object.entries(V.rows)){const o=r.o;if(!o||r.pend>0||r.path?.p.crisis||!(o.day>3))continue;const avg=r.year.n?r.year.revenue/MONTHS:o.lastDay?.revenue??0,owed=o.fin?.owed??0;if(!(avg>0)||!(owed>=1||r.money<avg*.03))continue;
  const a=nice(Math.max(200,owed+avg*.25)),b=nice(Math.max(600,owed+avg*.75)),send=n=>()=>HO.transfer(id,n)>0&&`${iconOf(id)} ${labelOf(id)} reçoit ${usd(n)}.`;
  out.push({id:'cash:'+id,b:id,i:'💸',lvl:'red',t:owed>=1?'Charges impayées':'Caisse presque vide',sub:`Il reste ${usd(r.money)}`,v:usd(owed>=1?owed:r.money),vs:owed>=1?'à payer':'en caisse',pick:[[0,a]],d:owed>=1?'La caisse n’a pas suffi pour les achats, le loyer ou les robots de la veille. La somme sera retirée dès qu’il y aura de l’argent.':'À zéro, plus d’achats ni d’améliorations.',no:owed>=1?'Sans réponse : les prochaines recettes serviront d’abord à rembourser.':'',
   o:[{t:'Envoyer de quoi repartir',v:usd(a),off:V.money<a,run:send(a)},{t:'Envoyer plus large',v:usd(b),off:V.money<b,run:send(b)}]});}}
// Its trajectory (path.js): a crisis to settle, a reserve that runs dry while it grows, an offer that got old.
function pathRows(V,out){for(const [id,r] of Object.entries(V.rows)){const X=r.path;if(!X)continue;const {p,kind}=X,T=TR[kind],nm=labelOf(id),go=(c,x)=>()=>HO.pathDo(id,c)&&`${iconOf(id)} ${x}`;
  if(p.crisis){out.push({id:'crisis:'+id,b:id,i:'🚨',lvl:'red',t:`${nm} ne peut plus payer`,sub:`Réponse avant ${4-p.crisis} mois`,v:usd(X.owed),vs:'à payer',pick:[[0,X.save],[1,0]],d:p.age>OLD?'Son offre est dépassée : les clients partent et la caisse ne suit plus.':'Elle a dépensé plus que sa caisse ne pouvait donner.',no:'Sans réponse : elle réduira d’elle-même sa taille de 40 %.',
    o:[{t:'Renflouer depuis le QG',s:'Rien ne ferme',v:usd(X.save),off:V.money<X.save,run:go('save',`${nm} est renflouée.`)},{t:'Réduire pour survivre',s:'40 % des clients en moins, les dettes sont effacées',v:'',run:go('cut',`${nm} repart plus petite, mais debout.`)}]});continue;}
  if(p.mode&&X.known&&X.left<3)out.push({id:'run:'+id,b:id,i:'🏦',lvl:'red',t:`${nm} : la réserve se vide`,sub:X.left<1?'Moins d’un mois devant elle':`${Math.floor(X.left)} mois devant elle`,v:usd(X.cash),vs:X.hqPays?'au QG':'en caisse',pick:[[0,0]],d:'Elle accélère, et dépense plus qu’elle ne gagne.',no:'Sans réponse : la caisse sera vide, et les charges ne seront plus payées.',
    o:[{t:'Consolider',s:'La croissance s’arrête, la caisse se remplit',v:'',run:go('mode0',`${nm} consolide.`)},...(X.canRaise?[{t:'Lever 10 %',s:`Promesse : doubler les recettes en ${PROM.months/12} ans`,v:'+'+usd(X.raise),run:go('raise',`${nm} a levé des fonds.`)}]:[])]});
  if(ageState(p.age)===2){const mine=!X.hqPays&&X.till>=X.renew,off=!mine&&V.money<X.renew;out.push({id:'offer:'+id+':'+p.gen,b:id,i:'✨',lvl:'am',t:`${T.what} : c’est dépassé`,sub:nm,v:usd(X.renew),vs:'à renouveler',pick:[[0,mine?0:X.renew]],d:'Des clients partent chaque mois, et les avis en parlent.',no:'',o:[{t:'Renouveler',s:mine?'Payé par sa caisse':'Payé par le QG',v:usd(X.renew),off,run:go('renew',`${T.what} : génération ${p.gen+1}.`)}]});}}}
// Robots paid for nothing: asked again every year if the player keeps them.
function idleRows(V,out){for(const [id,r] of Object.entries(V.rows)){const s=r.o,kind=kindOf(id);if(!s||!(s.day>3)||r.path?.p.crisis)continue;const L=idleOf(s),n=L.length,key=`idle:${id}:${Math.floor(s.day/12)}`;if(n<2||V.m.no.includes(key))continue;const c=idleCost(s,kind,L);
  out.push({id:key,b:id,i:'🤖',lvl:'am',t:`${n} robots presque sans travail`,sub:labelOf(id),v:'−'+usd(c),vs:'par an',pick:[[0,0]],d:`Ils ont travaillé moins de ${Math.max(5,Math.ceil(Math.max(...L.map(h=>(h.use??.5)*100))/5)*5)} % de leur temps ces dernières minutes, et sont payés tous les mois. Les autres peuvent reprendre leurs tâches.`,no:'',
   o:[{t:`Renvoyer ces ${n} robots`,s:'40 % de leur prix revient en caisse',v:'',run:()=>order(id,['idle'])&&`${n} robots de moins : ${usd(c)} économisés par an.`},{t:'Les garder',s:'Utile si vous allez agrandir bientôt',v:'',run:()=>{HO.pilotNote({no:key});return `${labelOf(id)} garde toute son équipe.`;}}]});}}
// A business that could work for the others and has never been asked to: one suggestion at a time, once each.
function aidRows(V,out){if(Object.keys(V.rows).length<2)return;const A=HO.aidView(),{a,rev,give}=A;if(V.m.no.filter(x=>String(x).startsWith('aid:')).length>=AD.KINDS.length)return;
 for(const k of ['tube','logi','saas','btp','bakery']){const L=rev[k]>0&&!a.g[k]&&!V.m.no.includes('aid:'+k)?AD.could(k,rev):[];if(!L.length)continue;const id=Object.keys(V.rows).find(x=>kindOf(x)===k),need=AD.AID[k].works?0:L.reduce((t,x)=>t+AD.AID[k].need*rev[x],0),r=AD.AID[k].works?.2:AD.KEEP.find(r=>r&&r*rev[k]>=need)??AD.KEEP.at(-1);if(!id||(V.rows[id].o?.day??0)<6)continue;
  out.push({id:'aid:'+k,b:id,i:AD.AID[k].i,lvl:'ok',t:`${labelOf(id)} peut aider le groupe`,sub:AD.AID[k].d,v:`${L.length}`,vs:L.length>1?'entreprises':'entreprise',pick:[[0,0]],d:`Chez les autres : ${AD.PROMISE[k]}${AD.AID[k].works?'':', si sa capacité suffit'}. En échange, elle vend un peu moins à ses propres clients. Réglable dans l’onglet 🧩 Entraide.`,no:'',
   o:[{t:`Réserver ${Math.round(r*100)} % de son travail`,s:AD.AID[k].works?'Perte de ventes seulement quand elle travaille pour vous':`${usd(AD.LOSS*Math.min(need,r*rev[k]))} de ventes en moins par an chez elle`,v:'',run:()=>HO.aidSet(k,r)&&`${labelOf(id)} travaille aussi pour le groupe.`},{t:'Non merci',s:'Possible plus tard dans l’onglet Entraide',v:'',run:()=>{HO.pilotNote({no:'aid:'+k});return `${labelOf(id)} garde tout pour ses clients.`;}}]});return;}}
const BY={
 arcade(V,id,s,out){if(!Array.isArray(s.dirt)||!s.notes||s.day<2)return;const c=cleanliness(s),g=topGripe(s),L=washLevel(s);if(c>=55||rest[id]>Date.now())return;const p=washPrice(s);
  out.push({id:'dirt:'+id+':'+L,b:id,i:'🧽',lvl:'am',t:g?.k==='clean'?'Les clients se plaignent du sol':'Le sol est sale',sub:g?.k==='clean'?`${Math.round(g.share*100)} % des clients récents`:`Propre à ${c} %`,v:c+' %',vs:'propreté',pick:[[0,p]],d:`Le sol est propre à ${c} %. Le contrôle d’hygiène demande ${CLEAN_OK} %, et la propreté compte pour un quart des avis.`,no:'',
   o:[{t:L?`Autolaveuse niveau ${L+1}`:'Acheter une autolaveuse',s:`Elle tourne seule, ${usd(WASH.day*(L+1))} par mois. Payée par le QG`,v:usd(p),off:V.money<p,run:()=>{if(!order(id,['wash'],p))return null;rest[id]=Date.now()+180000;return '🧽 L’autolaveuse est livrée et nettoie déjà la salle.';}}]});},
 btp(V,id,s,out){const m=engineOf('btp');if(!m||!s.offers?.length||m.freeLot(s)<0||s.modules?.sales)return;const x=s.offers.filter(o=>o.left>6).sort((a,b)=>b.value-a.value)[0];if(!x)return;const T=m.TYPES[x.t],k=branches(s),wood=V.m.res.bois?.q>0||(MK.eventOn(V.m,'bois')?.m??1)<1;
  out.push({id:'bid:'+id+':'+x.id,b:id,i:T.icon,lvl:'am',t:`Appel d’offres : ${T.name.toLowerCase()}`,sub:`Réponse avant ${Math.ceil(x.left)} s`,left:x.left,v:usd(x.value*k),vs:'en jeu',pick:[[0,0]],d:`${x.who}, ${x.days} jours de chantier${x.tight?', délai serré mais mieux payé':''}. Un terrain est libre${wood?' et le bois est bon marché':''}.`,no:'Sans réponse : le client choisit un autre constructeur.',
   o:['fair','low','high'].map(q=>({t:`Prix ${m.BIDS[q].name.toLowerCase()}`,s:`${Math.round(m.winOf(s,q)*100)} % de chances`,v:usd(x.value*m.BIDS[q].mult*k),run:()=>{const had=sites(id),r=order(id,[`bid:${x.id}:${q}`]);return !r?null:r==='queued'?'Offre envoyée.':sites(id)>had?`${T.icon} Marché gagné : le chantier démarre sur le terrain libre.`:'📄 Offre refusée cette fois.';}}))});},
 bakery(V,id,s,out){const m=engineOf('bakery');if(!m||!s.offers?.length||(s.specials?.length??0)>=2)return;for(const x of s.offers){const end=(m.PHASES[x.by+1]?.at??1)*90-s.clock,F=m.FOOD[x.p],key='spec:'+id+':'+x.id;if(end<16||V.m.no.includes(key))continue;const have=m.stock(s,x.p),bake=m.cooking(s,x.p);
   out.push({id:key,b:id,i:F.icon,lvl:'am',t:`${x.q} ${F.name.toLowerCase()} pour « ${m.PHASES[x.by].name.toLowerCase()} »`,sub:`${x.name} · réponse avant ${Math.ceil(end-12)} s`,left:end-12,v:'+'+usd(x.pay*branches(s)),vs:'payés',pick:have+bake>=x.q?[[0,0]]:[[1,0]],d:`${have} en vitrine${bake?`, ${bake} au four`:''}. Une commande acceptée puis manquée coûte un mauvais avis.`,no:'Sans réponse : le client commande ailleurs.',
    o:[{t:'Accepter',s:have>=x.q?'La vitrine suffit déjà':have+bake>=x.q?'Le four couvrira le reste':'Il faudra cuire davantage',v:'+'+usd(x.pay*branches(s)),run:()=>order(id,['take:'+x.id])&&`${F.icon} Commande de ${x.name} acceptée.`},{t:'Refuser',s:'Gardez tout pour la vitrine',v:'',run:()=>{HO.pilotNote({no:key});return 'Commande refusée, sans effet sur les avis.';}}]});break;}},
 logi(V,id,s,out){const m=engineOf('logi');if(!m||!s.offers?.length||(s.deals?.length??0)>=2)return;const x=s.offers.filter(o=>!V.m.no.includes('deal:'+id+':'+o.id)).sort((a,b)=>b.bonus-a.bonus)[0];if(!x)return;const K=m.KINDS[x.kind],key='deal:'+id+':'+x.id,L=s.lastDay,ok=L?.served?1-(L.late??0)/L.served:null;
  out.push({id:key,b:id,i:x.icon,lvl:'am',t:`Contrat : ${x.name}`,sub:`${x.per} ${K.icon} par jour pendant ${x.days} jours`,v:'+'+usd(x.bonus*branches(s)),vs:'de prime',pick:ok==null||ok>=.8?[[0,0]]:[[1,0]],d:`Livraisons vers ${m.NODES[x.to].name}. Il est tenu si 75 % des colis du jour arrivent à l’heure${ok!=null?` ; hier, ${Math.round(Math.max(0,ok)*100)} % l’étaient`:''}. Rompu, il coûte ${usd(x.bonus*.5*branches(s))}.`,no:'Sans réponse : l’offre change demain.',
   o:[{t:'Signer',s:'Colis payés 25 % de plus',v:'+'+usd(x.bonus*branches(s)),run:()=>order(id,['sign:'+x.id])&&`🤝 Contrat signé avec ${x.name}.`},{t:'Refuser',s:'Une autre offre prendra sa place',v:'',run:()=>{HO.pilotNote({no:key});return 'Offre refusée.';}}]});}};
// ---- The competitors (rivals.js): the attacks as decisions, and what the « Rivaux » tab shows. V.r: their record, V.tr: the trades of the group.
const bizOf=(V,kind)=>Object.keys(V.rows).filter(id=>kindOf(id)===kind).sort((a,b)=>dayRev(V,b)-dayRev(V,a));
// Days of the HQ in a year of this trade: what an attack or a material costs is told over the whole attack, or over a year.
export const yearOf=kind=>12*MK.lenOf(kind)/MK.DAY;
export function attack(V,a){const r=V.r,d=RV.defOf(a),D=V.tr[a.kind]?.D??0,T=HO.rivalText(V.tr,a),on=RV.live(r,a),cost=RV.attackCost(r,a,D),o=RV.ansOf(a),l=RV.loyal(r),N=d.perm?yearOf(a.kind):Math.max(0,a.to-Math.max(r.t,a.from)),per=d.perm?'par an':'en tout',pts=n=>`${String(Math.round(n*10)/10).replace('.',',')} point${n>=2?'s':''}`;
 return {id:a.id,on,ans:!!o,perm:!!d.perm,i:d.i,t:`${RV.rivalOf(r,a).n} ${d.verb}`,when:on?`Encore ${MK.left(a.to-r.t)}`:`Dans ${MK.left(a.from-r.t)}`,cost,left:o?cost*o.k+(o.own??0)*D:cost,sum:cost*N,leftSum:(o?cost*o.k+(o.own??0)*D:cost)*N,per,d:T(d.d),
  no:d.perm?`Sans réponse : ${pts(d.perm*l)} de part de marché perdus pour de bon, environ ${usd(cost*N)} par an.`:`Sans réponse : ${d.loss?`${Math.round(d.loss*l*100)} % de clients en moins, `:''}environ ${usd(cost*N)} en tout.`,
  pick:(()=>{const n=d.perm?12:Math.max(0,a.to-Math.max(r.t,a.from)),all=x=>RV.payOf(x,D)+(cost*x.k+(x.own??0)*D)*n;return d.o.map((x,j)=>[j,RV.payOf(x,D),all(x)]).filter(p=>p[2]<cost*n).sort((p,q)=>p[2]-q[2]);})(),
  o:d.o.map((x,j)=>({t:x.t,s:T(x.s),v:x.pay?usd(RV.payOf(x,D)):`−${usd(x.own*D*N)} en tout`,cost:RV.payOf(x,D),off:V.money<RV.payOf(x,D),run:()=>HO.rivAnswer(a.id,j)}))};}
export const buyOut=(V,kind,x)=>{const rev=V.tr[kind]?.rev??0,price=RV.priceOf(V.r,kind,x,rev,V.off);return {price,full:RV.priceOf(V.r,kind,{...x,f:100},rev,V.off),gain:RV.gainOf(x),big:RV.tooBig(V.r.tr[kind],x),no:!!V.refused?.[kind],run:()=>{const b=HO.rivBuy(kind,x.id);return b&&`${b.n} rejoint votre groupe : +${b.gain} point${b.gain>1?'s':''} de part de marché.`;}};};
function rivalRows(V,out){const r=V.r;for(const a of r.att){const who=bizOf(V,a.kind);if(!who.length||a.ans!=null||!RV.seen(r,a)||!(V.tr[a.kind]?.D>0))continue;const x=attack(V,a);
  out.push({id:'riv:'+a.id,b:who[0],who,i:x.i,lvl:x.on||RV.defOf(a).s===0?'red':'am',t:x.t,sub:x.when,v:'−'+usd(x.sum),vs:x.per,pick:x.pick,d:x.d,no:x.no,o:x.o});}
 for(const [kind,T] of Object.entries(r.tr)){const who=bizOf(V,kind);if(who.length)for(const x of T.list){const key='weak:'+x.id;if(x.f>=RV.WEAK||V.m.no.includes(key))continue;const B=buyOut(V,kind,x);if(B.big||B.no)continue;
  out.push({id:key,b:who[0],who,i:'🤝',lvl:'ok',t:`${x.n} est à bout de forces`,sub:'À racheter',v:usd(B.price),vs:`au lieu de ${usd(B.full)}`,pick:[[0,B.price]],d:`Ses attaques l’ont épuisé. Ses clients rejoindraient ${labelOf(who[0])}.`,no:'Sans réponse : il se refait une santé en quelques jours et son prix remonte.',
   o:[{t:'Le racheter',s:`+${B.gain} point${B.gain>1?'s':''} de part de marché`,v:usd(B.price),off:V.money<B.price,run:B.run},{t:'Laisser passer',s:'L’offre reste visible dans l’onglet Rivaux',v:'',run:()=>{HO.pilotNote({no:key});return `${x.n} reste votre concurrent.`;}}]});}}}
// The status line of a trade: [colour, text].
export function rivalLine(V,kind){const T=V.r.tr[kind];if(!T)return ['','Pas encore de concurrent sérieux'];const a=RV.attackOn(V.r,kind);if(a){const x=attack(V,a);return [x.ans?'ok':x.on?'bad':'am',`${x.t} · ${x.ans?'réponse en place':x.when.toLowerCase()}`];}
 const w=T.list.find(x=>x.f<RV.WEAK);return w?['ok',`${w.n} à bout de forces`]:['','Marché calme'];}
export const rivalLoss=(V,kind)=>RV.lossDay(V.r,kind,V.tr[kind]?.D??0);
export const lossOf=(V,id)=>{const k=kindOf(id),D=V.tr[k]?.D??0;return D>0?rivalLoss(V,k)*dayRev(V,id)/D:0;};
const sites=id=>{const s=HO.liveState(id)??(()=>{try{return JSON.parse(localStorage.getItem(keyOf(id)));}catch{return null;}})();return (s?.sites??[]).filter(Boolean).length;};
const RANK={red:0,am:1,ok:2};
export function decisions(V){const out=[];rivalRows(V,out);marketRows(V,out);billRows(V,out);cashRows(V,out);pathRows(V,out);idleRows(V,out);aidRows(V,out);for(const [id,r] of Object.entries(V.rows))if(r.o)try{BY[kindOf(id)]?.(V,id,r.o,out);}catch{}
 for(const d of out)d.late=(late[d.id]??0)>Date.now()-120000;
 return out.sort((a,b)=>a.late-b.late||RANK[a.lvl]-RANK[b.lvl]||(a.left??1e9)-(b.left??1e9));}
// Runs a choice and remembers it under « Réglé ». Returns the text shown to the player.
export function decide(d,j){const o=d?.o?.[j];if(!o||o.off)return null;const r=o.run();if(!r)return null;HO.pilotNote({done:d.i&&!r.startsWith(d.i)&&!/^\p{Emoji_Presentation}/u.test(r)?`${d.i} ${r}`:r});return r;}
// ---- Figures of the panel ----
export function summary(V){let net=0,known=false;for(const r of Object.values(V.rows))if(r.year.n){net+=r.year.net;known=true;}const extra=Object.keys(V.rows).reduce((t,id)=>t+extraOf(V,id)*yearOf(kindOf(id)),0),stock=Object.values(V.m.res).reduce((t,r)=>t+r.q*r.pay,0);
 const riv=Object.keys(V.r.tr).reduce((t,k)=>t+rivalLoss(V,k)*yearOf(k),0);
 return {money:V.money,net:known?net:null,extra,stock,riv};}
export const extraOf=(V,id)=>Object.entries(V.rows[id].use).reduce((t,[k,u])=>t+u*(MK.costNow(V.m,k)-1),0);
// Materials, the ones that need attention first.
export function goods(V){const {m,uses}=V,rank=k=>(MK.eventNext(m,k)?3:0)+(MK.eventOn(m,k)?2+Math.abs(MK.eventOn(m,k).m-1):0)+(uses[k]??0)/1e12;
 return Object.keys(MK.GOODS).filter(k=>uses[k]>0||m.res[k]).sort((a,b)=>rank(b)-rank(a)||(uses[b]??0)-(uses[a]??0));}
// The line of the purchasing sign in the hall: the news of the market, if any.
export function news(V){const m=V.m,list=m.ev.filter(e=>V.uses[e.k]>0),nx=list.filter(e=>m.t<e.from).sort((a,b)=>a.from-b.from)[0],on=list.find(e=>m.t>=e.from&&m.t<e.to&&e.m>1);
 return nx?`${MK.GOODS[nx.k].i} ${MK.GOODS[nx.k].n} : ${nx.short?'pénurie':'hausse'} dans ${MK.left(nx.from-m.t)}`:on?`${MK.GOODS[on.k].i} ${MK.GOODS[on.k].n} : ${pc(on.m-1)}`:null;}
export {usd,pc,days,names};

import './mobile.js';
import {pace} from './pace.js';
import {startBackground} from './background.js';
import {heartbeat,netView,netDo,netBooks,networked,boardView,boardDo,headId} from './holding.js';
import {comexHtml,boardCss} from './hq-board.js';
import {MAND,SEATS} from './board.js';
import {bilanHtml,CSS as BILAN_CSS} from './reseau-bilan.js';
import {createNetScene} from './reseau-scene.js';
import {mountExpand} from './hq-expand.js';
import {holdDraw} from './hold.js';
import {mountIdeas} from './ideas-ui.js';
import * as EX from './expand.js';
import * as NET from './network.js';
import {pageOf,labelOf,kindOf,INFO} from './instances.js';
import {COMPANIES} from './companies.js';
import {money as fmt,num} from './money.js';
import {room,visit,warm} from './room.js';

function start(){

// The page of a trade that has become regional (reseau.html?k=gym, BurgerFront without it): every site at once, and what the player does with
// them. The first business, now the pilot site, is a door away. Rules in network.js, money and saves in holding.js, drawing in reseau-scene.js.
const KIND=kindOf(new URLSearchParams(location.search).get('k'))??'arcade',HOME=COMPANIES.find(c=>c.id===KIND).href,ME=INFO[KIND],T=NET.words(KIND),cap=t=>t[0].toUpperCase()+t.slice(1),$=id=>document.getElementById(id),wide=()=>innerWidth>900;
if(!networked(KIND)){visit(HOME,{replace:true});return;}
const CSS=`#netpanel{width:min(460px,calc(100vw - 24px));font-size:14.5px;line-height:1.4;overscroll-behavior:contain}#netpanel *{min-width:0;box-sizing:border-box}#netpanel button{font:inherit;color:inherit;border:0;cursor:pointer}#netpanel button:disabled{cursor:not-allowed}#netpanel button:focus-visible,#dock :focus-visible{outline:3px solid #2b6fd6;outline-offset:2px}
#netpanel header b{font-size:16.5px}#netpanel header button,#exppanel header button{width:40px;height:40px;border-radius:10px;font-size:16px;background:#eef2f4}#netpanel h3{font-size:16px;margin:16px 0 4px;display:flex;justify-content:space-between;gap:8px}#netpanel h3 small{font-size:13.5px;font-weight:700;color:#4c5b64}#netpanel p{font-size:13.5px;color:#4c5b64;margin:5px 0;font-weight:600}
#netpanel .b{background:#2b6fd6;color:#fff;border-radius:10px;padding:7px 11px;font-weight:800;font-size:14px;min-height:44px;line-height:1.25;text-align:center}#netpanel .b small{display:block;font-weight:700;font-size:13px;color:inherit}#netpanel .b.s{background:#eef2f4;color:#26343f}#netpanel .b.r{background:#ffe9e5;color:#9c2a1d}#netpanel .b:disabled{background:#e6ebee;color:#55646d}
#netpanel .card{border-radius:14px;background:#fff6df;padding:11px 12px;margin:9px 0}#netpanel .card.q{background:#f2f5f7}#netpanel .card>b{display:block;font-size:15.5px}#netpanel .card .b.p small,#netpanel .card .b:not(.s) small{color:inherit}#netpanel .card>small,#netpanel .card>b small{color:#4c5b64;font-size:13px;font-weight:600}
#netpanel .opt{display:grid;gap:6px;margin-top:9px}#netpanel .opt .b{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2px 10px;text-align:left;align-items:center;background:#fff;color:#26343f;border:1.5px solid #d9c9a0}#netpanel .opt .b small{grid-column:1;color:#4c5b64}#netpanel .opt .b b{grid-row:1/3;grid-column:2;font-size:14px}#netpanel .opt .b:disabled{background:#f1ede2;color:#6b6557}
#netpanel .row{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 10px;align-items:center;width:100%;text-align:left;background:none;border-top:1px solid #e3e8eb;padding:8px 2px;min-height:54px;font-weight:800}#netpanel button.row:hover{background:#f2f5f7}#netpanel .row small{display:block;font-size:13px;font-weight:600;color:#4c5b64}#netpanel .row>span:last-child{text-align:right;font-variant-numeric:tabular-nums}
#netpanel .bar{display:block;height:9px;border-radius:5px;background:#dfe5e9;overflow:hidden;margin:4px 0 8px}#netpanel .bar i{display:block;height:100%;background:#2f7d46}#netpanel .bar i.m{background:#c98a14}#netpanel .bar i.l{background:#c23b2c}
#netpanel .two{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:8px 0}#netpanel .kv{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:3px 12px;font-weight:700;font-size:14px}#netpanel .kv b{text-align:right;font-variant-numeric:tabular-nums}
#netpanel .seg{display:flex;flex-wrap:wrap;gap:4px;background:#e9eef1;border-radius:12px;padding:4px;margin:8px 0}#netpanel .seg button{flex:1 1 auto;border-radius:9px;background:none;min-height:42px;padding:4px 8px;font-weight:800;font-size:13.5px}#netpanel .seg [aria-pressed=true]{background:#26343f;color:#fff}
#netpanel .lev{border-top:1px solid #e3e8eb;margin-top:12px;padding-top:10px}#netpanel .opts{display:grid;grid-template-columns:repeat(var(--n),1fr);gap:6px;margin-top:6px}#netpanel .opts [aria-pressed=true]{background:#26343f;color:#fff}
#netpanel .mk{width:100%;margin-top:4px}#netpanel .say{background:#26343f;color:#fff;border-radius:10px;padding:8px 12px;font-weight:700;font-size:13.5px;margin:8px 0}
@media(max-width:600px){#netpanel,#exppanel{max-height:min(62dvh,calc(100dvh - 190px))!important}}`;
document.head.append(Object.assign(document.createElement('style'),{textContent:CSS+BILAN_CSS+boardCss('#cx')+'#netpanel #cx{width:auto;font-size:14px}'}));
const esc=t=>String(t??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),pc=v=>`${Math.round(v)} %`,pl=(n,a,b=a+'s')=>`${num(n)} ${n>1?b:a}`;
let V=netView(KIND),tab=null,sel=null,zone='*',say='',sayAt=0,key='',tot={rev:0,net:0};
// Every market already open, whatever its scale: they are run together.
const open=()=>EX.SCALES.slice(1,V.c.scope+1).flatMap(s=>EX.marketsOf(s.id)),unfolded=new Set();
const read=()=>{V=netView(KIND)??V;if(V)tot=EX.totals(V.c,KIND,V.note);};
const side=()=>wide()&&(!$('netpanel').hidden||!$('exppanel').hidden)?470:0;
// On a phone the panel covers the bottom of the screen: what is looked at stays in the part left free.
const low=()=>{if(wide())return 0;const p=[$('netpanel'),$('exppanel')].find(p=>!p.hidden);return p?Math.max(0,innerHeight-p.getBoundingClientRect().top-90):0;};
const scene=createNetScene($('net'),()=>({c:V?.c,kind:KIND,note:V?.note??3,sel,side:side(),low:low()}),{onPick:i=>{if(i==null){sel=null;if(tab==='shops')draw(true);return;}openSite(i);}});
const expUi=mountExpand({panel:$('exppanel'),body:$('expbody'),kind:KIND,onChange:()=>{read();hud(true);}});
// ---- Panels ----
const LV=NET.LEVERS[KIND],TITLES={shops:`${ME.icon} ${cap(T.many)}`,own:LV?`${LV.i} ${LV.n}`:'',roll:'🚀 Déployer dans le réseau',plan:`👔 Direction de ${ME.name}`,bilan:`💰 Bilan de ${ME.name}`};
// The page speaks the words of its trade.
document.title=`${ME.name} — Le réseau`;$('brand').firstChild.data=`${ME.icon} ${ME.name.toUpperCase()}`;$('sites').textContent=cap(T.many);$('sites').parentElement.title=`${cap(T.many)} à vous et en franchise, ${T.one} pilote compris${T.e}`;$('res').parentElement.title=`Résultat par an de tout ${ME.name} : ${T.one} pilote et réseau, impôt payé, au rythme actuel. Touchez pour ouvrir le bilan`;
$('qg').href='./hq.html?from='+KIND;$('pilot').firstChild.data='⭐';$('pilot').querySelector('span').textContent=` ${cap(T.one)} pilote`;$('pilot').setAttribute('aria-label',`${cap(T.one)} pilote`);$('net').setAttribute('aria-label',`Le réseau : glissez pour vous déplacer, touchez ${T.un} pour ${T.fem?'la':'le'} voir.`);$('exptitle').textContent=`🏗️ Ouvrir des ${T.many}`;$('exppanel').setAttribute('aria-label',`Ouvrir des ${T.many}`);
{const b=document.querySelector('[data-tab=shops]');b.firstChild.data=ME.icon;b.querySelector('span').textContent=` ${cap(T.many)}`;b.setAttribute('aria-label',cap(T.many));const o=document.querySelector('[data-tab=own]');if(LV){o.hidden=false;o.firstChild.data=LV.i;o.querySelector('span').textContent=` ${LV.n.replace(/^(Les? |La |L’)/,'').replace(/^./,x=>x.toUpperCase())}`;o.setAttribute('aria-label',LV.n);}}
function show(t){tab=t;expUi.close();$('netpanel').hidden=!t||t==='open';if(t==='open')expUi.open();else if(t)draw(true);if(t)$('netpanel').scrollTop=0;for(const b of document.querySelectorAll('#dock [data-tab]'))b.setAttribute('aria-pressed',b.dataset.tab===t);}
function openSite(i){const s=NET.findOf(V.c,i);if(!s)return;sel=i;show('shops');setTimeout(()=>scene.focus(i),60);}
$('dock').addEventListener('click',e=>{const b=e.target.closest('[data-tab]');if(!b)return;if(b.dataset.tab!=='shops'||tab!=='shops')sel=null;show(tab===b.dataset.tab?null:b.dataset.tab);});
$('res').parentElement.addEventListener('click',()=>{sel=null;show(tab==='bilan'?null:'bilan');});
$('netclose').addEventListener('click',()=>{sel=null;scene.home();show(null);});$('expclose').addEventListener('click',()=>show(null));
addEventListener('keydown',e=>{if(e.key==='Escape'){sel=null;show(null);}});
const held=holdDraw($('netpanel')),body=$('netbody');
const go=(cmd,t,cost,{cls='',off=false,sub=null,title=''}={})=>`<button type="button" class="b ${cls}" data-do="${cmd}" ${off||cost>V.money?'disabled':''} ${title?`title="${esc(title)}"`:''}>${t}${sub??cost?`<small>${sub??fmt(cost)}</small>`:''}</button>`;
const bar=v=>`<span class="bar"><i class="${v<62?'l':v<75?'m':''}" style="width:${Math.max(3,Math.min(100,v))}%"></i></span>`;
const where=s=>{const I=EX.infoOf(KIND,s.m);return `${I.i} ${I.n}`;},size=s=>NET.unitOf(s)>1?` · ${NET.unitOf(s)} ${T.many}`:'';
const told=()=>say&&Date.now()-sayAt<7000?`<div class="say" role="status">${esc(say)}</div>`:'';
function shop(s){const c=V.c,own=s.k==='own',B=(w,t,o={})=>go(`site|${s.i}|${w}`,t,NET.costOf(c,KIND,s,w),{...o,off:!!s.w||o.off}),y=NET.siteYear(c,KIND,s,V.note);
 let h=`<button type="button" class="b s" data-back>‹ ${T.tous}</button><h3>${own?'🔴':'🔵'} ${esc(NET.nameOf(s))}<small>${own?'à vous':'franchise'}</small></h3><p>${where(s)}${size(s)}</p>`;
 if(s.w)h+=`<div class="card q"><b>🚧 Travaux en cours</b><small>${s.w[0]==='reno'?T.works:NET.PROG[s.w[0]].n} : terminé à la fin du mois. ${cap(T.le)} vend 10 % de moins d’ici là.</small></div>`;
 h+=`<div class="kv"><span>Ventes par an</span><b>${fmt(y)}</b>${own?'':`<span>Votre part (${pc(100*EX.TRADE[KIND].roy)})</span><b>${fmt(y*EX.TRADE[KIND].roy)}</b>`}<span>${T.state} ${T.du}</span><b>${pc(s.e)}</b></div>${bar(s.e)}`;
 if(own){h+=`<div class="two">${B('reno',T.reno,{off:s.e>=99})}${s.d?B('train',`🎓 Former ${esc(NET.managerOf(s))}`):B('hire',`👤 Recruter un ${T.boss}`)}</div><p>${s.d?`👤 ${esc(NET.managerOf(s))}, niveau ${s.d}${s.d>1?` : vend ${Math.round(100*NET.dirOf(s.d)-100)} % de plus qu’un débutant et garde tout en meilleur état`:' : débute. Formé, il vendrait plus et garderait tout en meilleur état'}.`:`👤 Personne ne dirige ${T.ce} : 8 % de ventes en moins.`}</p>`;}
 else{h+=`<div class="kv"><span>Respect de la marque</span><b>${pc(s.c)}</b></div>${bar(s.c)}<div class="two">${B('ctrl','🔍 Contrôler')}${B('help','🤝 L’aider à rénover')}${B('take','🔑 Le reprendre')}<button type="button" class="b r" data-do="site|${s.i}|cut">Rompre le contrat<small>gratuit, définitif</small></button></div><p>Vous ne commandez pas chez un franchisé. Sous 50 % il abîme votre marque partout ; à partir de ${NET.FOLLOW} % il installe vos nouveautés à ses frais.</p>`;}
 h+='<h3>Équipement déployé</h3><div class="kv">'+NET.PKOF[KIND].map(k=>`<span>${NET.PROG[k].i} ${NET.PROG[k].n}</span><b>${s.q[k]?'niveau '+s.q[k]:'—'}</b>`).join('')+'</div>';return h;}
// One manager for the region, one for the country, one for the world: what each costs and brings in.
function chiefs(){const L=NET.chiefsOf(V.c,KIND,V.note);if(!L.length)return `<p>Ouvrez d’abord quelques ${T.many}.</p>`;return L.map(z=>{const S=EX.SCALES.find(x=>x.id===z.id),d=z.gain-z.pay,nm=`Responsable ${S.n.toLowerCase()}`;
  return `<div class="card q"><b>🧑‍💼 ${nm}</b><p>${z.on||z.can?`${z.on?'Rapporte':'Rapporterait'} ${fmt(z.gain)} par an et coûte ${fmt(z.pay)}, charges comprises : ${d>=0?`${fmt(d)} de mieux pour vous`:`${fmt(-d)} de perte, vous n’avez pas encore assez de ventes`}.`:`Utile à partir de ${NET.CHIEF_MIN*EX.UNIT[z.id]} ${T.many}.`}</p>${go(`chief|${z.id}`,z.on?'S’en séparer':'Nommer',0,{cls:z.on||d<0?'s':'',off:!z.on&&!z.can,sub:z.on?'en poste':`${fmt(z.pay)} par an`})}</div>`;}).join('')+`<p>Un salarié à temps plein, pour ${T.fem?'toutes vos':'tous vos'} ${T.many} de cette échelle. Il fait vendre 8 % de plus à ${T.fem?'celles':'ceux'} qui sont à vous, améliore leur marge, tient les franchisés et paie les remises à neuf avec la caisse de l’entreprise.</p>`;}
function shops(){const s=sel!=null&&NET.findOf(V.c,sel);if(s)return shop(s);sel=null;const c=V.c;let h='';
 const P=V.pilots;h+=`<h3>${cap(T.one)} pilote</h3>`+P.map(p=>`<a class="row" style="color:inherit;text-decoration:none" href="${pageOf(HOME,p.id)}"><span>${ME.icon} ${esc(labelOf(p.id))}<small>Tenu par ses robots et son directeur${p.rep?` · note ${p.rep.toLocaleString('fr-FR',{maximumFractionDigits:1})}`:''}</small></span><span>${p.net==null?'':fmt(p.net)+' / an'}<small>Y aller ›</small></span></a>`).join('');
 h+='<h3>Responsables</h3>'+chiefs();
 for(const id of open()){const I=EX.infoOf(KIND,id),L=NET.listOf(c,id),n=c.mk[id].own+c.mk[id].fr,u=EX.UNIT[I.sc],Z=NET.zoneReno(c,KIND,id);h+=`<h3>${I.i} ${I.n}<small>${pl(n*u,T.one,T.many)}</small></h3>`;
  if(!n){h+=`<p>${c.mk[id].q.length?`${T.fem?'Vos premières':'Vos premiers'} ${T.many} sont en construction.`:`${T.aucun} ici : 🏗️ Ouvrir.`}</p>`;continue;}
  h+=go(`zone|${id}`,`${T.reno} ${Z.L.length>1?`(${num(Z.L.length)})`:''}`,Z.cost,{off:!Z.L.length,sub:Z.L.length?null:'rien à faire'});
  // With several markets, only the sites that need it most are shown until the market is unfolded.
  const few=c.scope>1&&L.length>4&&!unfolded.has(id);h+=[...L].sort((a,b)=>NET.siteFactor(c,a)-NET.siteFactor(c,b)).slice(0,few?3:L.length).map(s=>`<button type="button" class="row" data-site="${s.i}"><span>${s.k==='own'?'🔴':'🔵'} ${esc(NET.nameOf(s))}<small>${s.w?'🚧 en travaux':`${T.state.toLowerCase()} ${pc(s.e)}`} · ${s.k==='own'?s.d?`${T.boss} niveau ${s.d}`:`sans ${T.boss}`:`marque ${pc(s.c)}`}</small></span><span>${fmt(NET.siteYear(c,KIND,s,V.note))}<small>de ventes / an</small></span></button>`).join('');
  if(c.scope>1&&L.length>4)h+=`<button type="button" class="b s mk" data-fold="${id}" aria-expanded="${!few}">${few?`Voir les ${num(L.length-3)} autres`:'Replier'}</button>`;if(!few&&n>L.length)h+=`<p>Et ${pl((n-L.length)*u,'autre '+T.one,'autres '+T.many)}, dans le même état en moyenne.</p>`;}
 if(c.net.log.length)h+='<h3>Derniers événements</h3>'+c.net.log.slice(0,5).map(([,t])=>`<p>${esc(t)}</p>`).join('');
 return h+'<p>🔴 à vous · 🔵 en franchise. </p>';}
// How long a purchase takes to pay for itself, in game years.
const back=y=>y>100?'remboursé en plus de 100 ans':`remboursé en ${y<1?'moins d’un an':pl(Math.round(y),'an')}`;
function autoCard(){const c=V.c,on=c.net.auto,L=NET.autoPlan(c,KIND,V.note),busy=c.net.st.some(s=>s.k==='own'&&PROGS.includes(s.w?.[0])),cost=L.reduce((t,p)=>t+p.cost,0),
  now=L.length?`${pl(L.length,'installation')} à faire pour ${fmt(cost)}${L.length?' : '+(L.length>1?'remboursées':'remboursée')+` en ${pl(Math.max(1,Math.round(cost/L.reduce((t,p)=>t+p.gain,0))),'an')}`:''}.`:busy?'Installations en cours.':'Rien à installer qui vaille son prix pour le moment.';
 return `<div class="card"><b>🔁 Déploiement automatique</b><p>Chaque mois, il installe dans vos ${T.many} ce qui se rembourse le plus vite, avec au plus la moitié de la caisse. Il laisse les niveaux qui mettraient plus de ${NET.PAYBACK} ans à se rembourser.</p><p>${now}</p><div class="seg"><button type="button" data-do="auto|on" aria-pressed="${on}">En marche</button><button type="button" data-do="auto|off" aria-pressed="${!on}">Arrêté</button></div></div>`;}
const PROGS=NET.PKOF[KIND];
function roll(){const c=V.c,all=open(),ids=zone==='*'?all:[zone];if(zone!=='*'&&!all.includes(zone)){zone='*';return roll();}
 return `<p>Ce qui marche dans ${T.le} pilote peut être installé partout, jusqu’au même niveau. Chaque niveau fait vendre plus et réduit les coûts ; il s’installe en un mois. Une seule à la fois par ${T.one}.</p><div class="seg"><button type="button" data-zone="*" aria-pressed="${zone==='*'}">Partout</button>${all.map(id=>`<button type="button" data-zone="${id}" aria-pressed="${zone===id}">${EX.infoOf(KIND,id).i} ${EX.infoOf(KIND,id).n}</button>`).join('')}</div>`
 +autoCard()+NET.PKOF[KIND].map(k=>{const P=NET.PROG[k],top=c.net.pl[k],own=c.net.st.filter(s=>ids.includes(s.m)&&s.k==='own'),W=NET.wave(c,KIND,k,ids),min=Math.min(...own.map(s=>s.q[k]),top),max=Math.max(...own.map(s=>s.q[k]),0),n=W.own.length+W.fr.length;
  return `<div class="card q"><b>${P.i} ${P.n}</b><small>${P.d}</small><div class="kv" style="margin-top:6px"><span>${cap(T.one)} pilote</span><b>${top?'niveau '+top:'pas encore'}</b>${top&&own.length?`<span>Vos ${T.many}</span><b>${min>=top?'au même niveau':max>min?`niveau ${min} à ${max}`:min?'niveau '+min:'pas encore'}</b>`:''}</div>`
   +(top?`<div class="opt">${go(`prog|${k}`,n?`Installer dans ${pl(n,T.one,T.many)}`:W.busy.some(s=>s.w[0]===k)?'Installation en cours':W.busy.length?'Autres travaux en cours':'Tout est à jour',W.cost,{off:!n,sub:!n&&W.busy.length?W.busy.some(s=>s.w[0]===k)?'un niveau de plus le mois prochain':'une installation à la fois : possible le mois prochain':n?`${W.cost?fmt(W.cost):'gratuit pour vous'} · un niveau de plus${W.own.length?', '+back(NET.waveYears(c,KIND,V.note,k,W)):''}`:''})}</div>${W.fr.length?`<p>${pl(W.fr.length,'franchisé paie','franchisés paient')} sa propre installation.</p>`.replace('paient sa propre','paient leur propre'):''}${W.no.length?`<p>${pl(W.no.length,'franchisé refuse','franchisés refusent')} : respect de la marque sous ${NET.FOLLOW} %.</p>`:''}`:`<p>Améliorez d’abord « ${P.from} » dans ${T.le} pilote.</p>`)+'</div>';}).join('');}
// « Direction »: the committee of the whole network, as in the HQ (hq-board.js), and the strategy.
let ptab='com',seat=null;
function plan(){return `<div class="seg">${[['com','👔 Comex'],['str','📐 Stratégie']].map(([k,t])=>`<button type="button" data-ptab="${k}" aria-pressed="${k===ptab}">${t}</button>`).join('')}</div>`+(ptab==='com'?comex():strategy());}
function comex(){const id=headId(KIND),r=boardView().rows[id];if(!r)return '';const n=Object.keys(r.c.comex).length,k=(a,b)=>`<div><small>${a}</small><b>${b}</b></div>`;
 return `<div id="cx"><div class="name"><span>L’équipe de direction</span><span>${n} ${n>1?'postes pourvus':'poste pourvu'} sur 5</span></div><div class="kpi">${k('Salaires du comex par an',fmt(r.cost))}${k('Gain du comex par an',fmt(r.gain))}</div>${comexHtml(r,id,{open:seat,money:r.till,mand:true})}<p>Tout est payé par la caisse de l’entreprise. Actionnaires et assemblée : au QG, dans 👔 Direction.</p></div>`;}
function strategy(){const c=V.c;if(c.scope<2)return `<div class="card q"><b>🚆 S’ouvre à l’échelle nationale</b><small>Un objectif pour chaque région, une marque connue dans tout le pays et une centrale d’achats qui augmente la marge. Conditions et prix : 🏗️ Ouvrir.</small></div>`;
 const L=(k,i,n,d,v)=>`<div class="card q"><b>${i} ${n} · niveau ${c.net[k]}</b><small>${d}</small><div class="kv" style="margin-top:6px"><span>Aujourd’hui</span><b>+${v(c.net[k])} %</b><span>Niveau suivant</span><b>+${v(c.net[k]+1)} %</b></div><div class="opt">${go(k,'Améliorer',NET.levelPrice(c,KIND,V.note,k))}</div></div>`,f=x=>x.toLocaleString('fr-FR',{maximumFractionDigits:1});
 return L('brand','📣','La marque','Une campagne nationale : tout votre réseau vend plus.',n=>f(100*NET.brandOf(n)-100))+L('cen','🏭','Centrale d’achats','Des commandes groupées : chaque vente laisse plus de marge.',n=>f(100*NET.cenOf(n)-100))+'<h3>Objectif de chaque marché</h3>'
 +open().map(id=>{const I=EX.infoOf(KIND,id),g=c.net.goal[id]??'eq',v=EX.share(c,KIND,id,V.note);return `<div style="margin-top:10px"><b>${I.i} ${I.n}</b> <small style="color:#4c5b64;font-weight:700">${pc(v)} du marché</small><div class="seg">${Object.entries(NET.GOALS).map(([k,G])=>`<button type="button" data-do="goal|${id}|${k}" aria-pressed="${k===g}">${G.i} ${G.n}</button>`).join('')}</div><p>${NET.GOALS[g].d}.${v>45&&g==='vol'?' Ce marché est presque plein : la marge rapporterait plus.':''}</p></div>`;}).join('');}
// The decision that only this trade has (network-levers.js).
function own(){const v=NET.leverAll(V.c,KIND,V.note,V.sec);return `<p>${LV.d}</p><div class="card q"><small>${v.head}</small>${(v.bars??[]).map(([n,x,good])=>`<div class="kv" style="margin-top:6px"><span>${n}</span><b>${pc(x)}</b></div><span class="bar"><i class="${good?'':x>60?'l':'m'}" style="width:${Math.max(3,x)}%"></i></span>`).join('')}</div>`
 +v.rows.map(r=>`<div class="lev"><b>${r.t}</b><p>${r.sub}</p><div class="opts" style="--n:${r.o.length===4?2:Math.min(r.o.length,3)}">${r.o.map(o=>`<button type="button" class="b s" data-do="lever|${o.a}|${o.b}" ${o.cost==null?`aria-pressed="${!!o.on}"`:''} ${o.off||o.cost>V.money?'disabled':''}>${o.l}${o.cost!=null?`<small>${fmt(o.cost)}</small>`:o.s?`<small>${o.s}</small>`:''}</button>`).join('')}</div></div>`).join('')+(v.auto?`<p>🧑‍💼 ${v.auto}</p>`:'');}
// The accounts of the pilot and of the whole network (reseau-bilan.js).
let btab='res',bper='an';const bilan=()=>bilanHtml({c:V.c,kind:KIND,note:V.note,money:V.money,part:V.part,...netBooks(KIND),tab:btab,per:bper});
const DRAW={shops,own,roll,plan,bilan};
function draw(force){if($('netpanel').hidden||!DRAW[tab]||!V||!force&&held())return;const h=told()+DRAW[tab]();if(h===key&&!force)return;key=h;$('nettitle').textContent=TITLES[tab];const top=$('netpanel').scrollTop;body.innerHTML=h;$('netpanel').scrollTop=top;}
const BOARD={hire:k=>{seat=null;return `${SEATS[k].who} rejoint le comex.`;},train:k=>`${SEATS[k].who} travaille mieux après sa formation.`,fire:k=>`${SEATS[k].who} quitte l’entreprise.`,tip:()=>'C’est fait : l’effet commence tout de suite.',mand:k=>`Direction générale : ${MAND[k].n.toLowerCase()}.`};
body.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;const d=b.dataset;
 if(d.site){openSite(+d.site);return;}if('back' in d){sel=null;scene.home();draw(true);$('netpanel').scrollTop=0;return;}if(d.zone){zone=d.zone;draw(true);return;}if(d.fold){if(!unfolded.delete(d.fold))unfolded.add(d.fold);draw(true);return;}if(d.ptab){ptab=d.ptab;draw(true);return;}if(d.open){seat=seat===d.open?null:d.open;draw(true);return;}if(d.btab){btab=d.btab;draw(true);return;}if(d.bper){bper=d.bper;draw(true);return;}if(!d.do)return;
 const [cmd,a,x]=d.do.split('|');if(cmd==='auto'&&(a==='on')===V.c.net.auto)return;const all=open(),out=BOARD[cmd]?boardDo(headId(KIND),cmd,a,x==null?undefined:+x,true)&&BOARD[cmd](a):cmd==='site'?netDo(KIND,cmd,+a,x):cmd==='prog'?netDo(KIND,cmd,a,zone==='*'?all:[zone]):netDo(KIND,cmd,a,x);
 say=out||'Impossible pour le moment.';sayAt=Date.now();read();if(sel!=null&&!NET.findOf(V.c,sel))sel=null;draw(true);hud(true);});
// ---- Counters, clock ----
let hudAt=0,beatAt=0,paid=null;
function hud(force){const now=performance.now();if(!force&&now-hudAt<500)return;hudAt=now;if(!V)return;const c=V.c;$('money').textContent=fmt(V.money);$('res').textContent=fmt(V.home.net+tot.net);$('count').textContent=num(V.home.n+EX.sitesOf(c));
 $('sub').textContent=`Réseau ${EX.SCALES[c.scope].n.toLowerCase()} · ${pl(c.net.n,'mois','mois')}`;
 if(paid!=null&&c.net.n!==paid.n&&Math.abs(c.paid-paid.v)>=1)scene.paid(c.paid-paid.v);paid={n:c.net.n,v:c.paid};}
let last=performance.now(),readAt=-1e9;
function frame(now){const dt=Math.max(0,Math.min(.1,(now-last)/1000));last=now;if(now-beatAt>2000){beatAt=now;heartbeat();}if(now-readAt>1000){readAt=now;read();draw();if(expUi.isOpen)expUi.draw();}hud();scene.update(dt);}
window.__net={get V(){return V;},scene,show,openSite,do:(...a)=>{const r=netDo(KIND,...a);read();draw(true);return r;}};
if(V){if(V.pilots.length)$('pilot').href=pageOf(HOME,V.pilots[0].id);read();hud(true);if(wide())show('shops');mountIdeas({place:()=>`${ME.name}, réseau`,tag:ME.name,read:()=>({net:V?.c}),more:()=>({scale:`${EX.SCALES[V.c.scope].n.toLowerCase()}, ${V.home.n+EX.sitesOf(V.c)} établissements, mois ${V.c.net.n}`}),onOpen:()=>show(null)});startBackground(null);pace(frame);warm(['./hq.html',HOME]);}
}
room(import.meta.url,start);

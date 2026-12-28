import './mobile.js';
import {startBackground} from './background.js';
import {createHq,loadHq,KEY,moveHq,spotAt,roomsOf,arriveFrom,foundCompany,closeCompany,choices,freeSlot,nextId,expandHq,expandCost,slotsOf,buyControl,controlCost,CONTROL,companyRows,alerts,forecast,isFounded,SLOTS} from './hq-engine.js';
import {createHqScene} from './hq-scene.js';
import {COMPANIES} from './companies.js';
import {hrefOf,kindOf,labelOf,iconOf,netHref,INFO} from './instances.js';
import {holdingMoney,spend,netWorth,history as groupHistory,heartbeat} from './holding.js';
import {mountBank} from './hq-bank.js';
import {mountBuy} from './hq-buy.js';
import {groupBills,purchasing,maView} from './holding.js';
import {mountMa} from './hq-ma.js';
import {mountFin} from './hq-fin.js';
import {myMoney,ledger,ownView} from './holding.js';
import {mountOwn} from './wealth-ui.js';
import {mountBoard} from './hq-board.js';
import {grpView,expBrief} from './holding.js';
import {mountExpand} from './hq-expand.js';
import {mountPath} from './hq-path.js';
import {pathTags} from './holding.js';
import {SCALES} from './expand.js';
import {mountPilot} from './pilot-ui.js';
import {mountIdeas} from './ideas-ui.js';
import {GOODS,STORES,daysOf} from './market.js';
import {holdDraw} from './hold.js';
import {groupHtml,signsOf,seatOf,balanceAll,CSS as groupCss} from './group-bilan.js';
import {groupBooks} from './holding.js';
let ownCache=null,ownAtT=-1e9;const ownNow=()=>{const n=performance.now();if(n-ownAtT>400){ownAtT=n;const v=ownView();ownCache={goods:Object.fromEntries(Object.entries(v.o.goods).map(([k,g])=>[k,g.l])),log:v.o.log,fortune:v.fortune,line:'Fortune personnelle '+fmtM(v.fortune)};}return ownCache;};
let logCache=[],logAt=0;const logNow=()=>{const n=performance.now();if(n-logAt>500){logAt=n;logCache=ledger();}return logCache;};
import {money as fmtM,num as fmtN} from './money.js';

// Input, panels and local save of the HQ. The rules live in hq-engine.js, the drawing in hq-scene.js.
const $=id=>document.getElementById(id),phone=matchMedia('(max-width:600px)'),fmt=v=>fmtM(v);
const peek=k=>{try{return JSON.parse(localStorage.getItem(k));}catch{return null;}};
const has=k=>{try{return localStorage.getItem(k)!=null;}catch{return false;}};
let S;try{S=loadHq(localStorage.getItem(KEY),has);}catch{S=createHq();}
const from=new URLSearchParams(location.search).get('from');if(from&&arriveFrom(S,from)){S.visits++;history.replaceState?.(null,'',location.pathname);}
let rows=[],rowsAt=-9,moving=false;
const refreshRows=now=>{if(now-rowsAt>900){rowsAt=now;rows=companyRows(S,peek);}};
const line=r=>!r.started?'Pas encore ouverte':`${r.dayLabel} ${r.day??1}${r.stars?' · '+'★'.repeat(Math.max(0,Math.min(5,Math.round(r.stars)))):''}`;
// What the purchasing counter shows: bills waiting in the group, and how many are late.
let buyAt=0,buyVal={line:'Factures · fournisseurs',n:0,late:0};
function buyLine(){const now=performance.now();if(now-buyAt>2000){buyAt=now;try{const B=groupBills(),late=B.filter(b=>b.late).length;buyVal={line:pilot?.news()??(B.length?`${B.length} facture${B.length>1?'s':''}${late?` · ${late} en retard`:''}`:'Factures · fournisseurs'),n:B.length,news:!!pilot?.news(),late};}catch{}}return buyVal;}
// The cold room and the warehouse: how many days of each product they hold.
let stAt=-1e9,stVal=null,pilot=null;const dayTxt=d=>d<.95?'moins d’un jour':`${Math.round(d)} jour${Math.round(d)>1?'s':''}`;
function storesNow(){const now=performance.now(),V=pilot?.view();if(V&&now-stAt>500){stAt=now;const res=Object.keys(V.m.res).map(k=>[k,Math.min(99,daysOf(V.m,k,V.uses[k]??0))]).filter(x=>x[1]>0),line=t=>res.filter(([k])=>GOODS[k].st===t).map(([k,d])=>`${GOODS[k].i} ${dayTxt(d)}`).join(' · ')||'vide';stVal={res:Object.fromEntries(res),lv:V.m.lv,lines:Object.fromEntries(Object.keys(STORES).map(t=>[t,line(t)]))};}return stVal;}
// The year of a business on its sign: the same figures as in 💰 Bilan.
let sgAt=-1e9,sgVal={},cashVal=null;const readBooks=()=>{const n=performance.now();if(n-sgAt>1500){sgAt=n;try{const G=groupBooks();sgVal=signsOf(G);cashVal=balanceAll(G).cash-Math.max(0,G.money);}catch{}}};
const yearOfRoom=r=>{readBooks();return sgVal[r.id];};
// The cash of the whole group, as in 💰 Bilan › Cash: the tills and what is on its way (read with the books), plus the treasury of the moment.
const groupCash=m=>{readBooks();return cashVal==null?null:cashVal+Math.max(0,m);};
const scene=createHqScene($('hq'),()=>S,()=>({moving,own:ownNow(),log:logNow(),console:'Valorisation '+fmt(netWorth0),bank:'Épargne · crédit · bourse',buy:buyLine(),stores:storesNow(),ma:maLine(),board:boardNow(),rooms:Object.fromEntries(rows.map(r=>[r.id,{line:line(r),started:r.started,money:r.money,workers:r.workers,down:r.down,late:r.late,tag:tagNow()[r.id],year:yearOfRoom(r),scale:SCALES[expNow()[kindOf(r.id)]?.scope??0].n.toLowerCase()}]))}));
let netWorth0=0;
// What the M&A counter shows: the value of the group's businesses and the deals waiting.
let maAt=0,maVal='Valeur · cession · bourse · rachats';
function maLine(){const now=performance.now();if(now-maAt>3000){maAt=now;try{const V=maView(),w=Object.values(V.rows).reduce((t,r)=>t+r.value*r.owned,0);maVal=`Entreprises ${fmt(w)} · ${V.ma.deals.length} à racheter`;}catch{}}return maVal;}
// The committee table: who sits there, for the business last chosen in the panel.
// The scale of each trade (local, regional, national, worldwide), for the signs and the global view.
let tagAt=-1e9,tagVal={};const tagNow=()=>{const n=performance.now();if(n-tagAt>1500){tagAt=n;tagVal=pathTags();}return tagVal;};
let expUi=null,exAt=-1e9,exVal={};
function expNow(){const now=performance.now();if(now-exAt>1500){exAt=now;try{exVal=expBrief();}catch{}}return exVal;}
let boardUi=null,bdAt=-1e9,bdVal=null;
function boardNow(){const now=performance.now();if(now-bdAt>1000){bdAt=now;try{const G=grpView();bdVal={name:'du groupe',seats:G.g.off?[]:Object.keys(G.g.m)};}catch{}}return bdVal;}
// Keyboard and touch joystick, as in the games.
const keys=new Set(),stick={x:0,z:0,active:false,ox:0,oy:0,id:null};
const DIRS={z:[0,-1],w:[0,-1],arrowup:[0,-1],s:[0,1],arrowdown:[0,1],q:[-1,0],a:[-1,0],arrowleft:[-1,0],d:[1,0],arrowright:[1,0]};
addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName))return;if(DIRS[k]){keys.add(k);e.preventDefault();}if((k==='enter'||k===' ')&&!$('enter').hidden){e.preventDefault();act();}});
addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));addEventListener('blur',()=>keys.clear());
const canvas=$('hq'),base=$('stick'),knob=$('knob');
canvas.addEventListener('pointerdown',e=>{stick.active=true;stick.id=e.pointerId;stick.ox=e.clientX;stick.oy=e.clientY;stick.x=stick.z=0;canvas.setPointerCapture(e.pointerId);base.style.left=e.clientX+'px';base.style.top=e.clientY+'px';base.hidden=false;knob.style.transform='translate(-50%,-50%)';});
canvas.addEventListener('pointermove',e=>{if(!stick.active||e.pointerId!==stick.id)return;const dx=e.clientX-stick.ox,dy=e.clientY-stick.oy,d=Math.hypot(dx,dy),m=Math.min(d,48),ux=d?dx/d:0,uy=d?dy/d:0;stick.x=ux*m/48;stick.z=uy*m/48;knob.style.transform=`translate(calc(-50% + ${ux*m}px),calc(-50% + ${uy*m}px))`;});
const end=e=>{if(e.pointerId!==stick.id)return;stick.active=false;stick.x=stick.z=0;base.hidden=true;};canvas.addEventListener('pointerup',end);canvas.addEventListener('pointercancel',end);
const YAW=Math.atan2(6,15),CY=Math.cos(YAW),SY=Math.sin(YAW);
function input(){let x=stick.x,z=stick.z;for(const k of keys){x+=DIRS[k][0];z+=DIRS[k][1];}return {x:x*CY+z*SY,z:-x*SY+z*CY};}
// ---- Where the player stands: a door to go through, a site to buy, the console ----
let spot=null,hold=0;const HOLD=1.4;
const roomOfSpot=sp=>sp?.kind==='door'?roomsOf(S)[sp.slot]:null;
function save(){try{localStorage.setItem(KEY,JSON.stringify(S));}catch{}}
function enterRoom(r){S.at=r.id;save();location.href=hrefOf(r.company.href,r.id);}
function act(){const r=roomOfSpot(spot);pilot.close();if(spot?.kind==='store'){pilot.open('mkt');return;}if(spot?.kind==='console'){openGlobal();return;}if(spot?.kind==='bank'){openBank();return;}if(spot?.kind==='buy'){openBuy();return;}if(spot?.kind==='ma'){openMa();return;}if(spot?.kind==='own'){openOwn();return;}if(spot?.kind==='board'){openBoard();return;}if(spot?.kind==='expand'){openExpand();return;}if(!r)return;if(r.state==='open')enterRoom(r);else openFound(r);}
$('enter').addEventListener('click',act);
function updateSpot(dt){const sp=spotAt(S),r=roomOfSpot(sp),b=$('enter'),was=spot;spot=sp;
 if(!sp){b.hidden=true;hold=0;if(was){if(!$('foundpanel').hidden)$('foundpanel').hidden=true;}return;}
 b.hidden=false;b.className=sp.kind==='expand'?'build':sp.kind!=='door'?'console':r.state==='plot'?'build':'';
 $('enterlabel').textContent=sp.kind==='console'?'💰 Voir le bilan du groupe':sp.kind==='bank'?'🏦 Entrer à la banque':sp.kind==='buy'?'🧾 Ouvrir la direction des achats':sp.kind==='ma'?'🤝 Fusions & acquisitions':sp.kind==='store'?'📦 Voir le marché et les réserves':sp.kind==='own'?'💎 Ouvrir mon patrimoine':sp.kind==='board'?'👔 Voir la direction du groupe':sp.kind==='expand'?`🏗️ Construire un bureau · ${fmt(expandCost(S))}`:r.state==='plot'?'🏗️ Ouvrir un bureau : choisir l’entreprise':`${r.company.icon} Entrer dans ${r.name}`;
 if(r?.state==='open'){hold+=dt;b.lastElementChild.style.width=Math.min(100,hold/HOLD*100)+'%';if(hold>=HOLD)enterRoom(r);}else{hold=0;b.lastElementChild.style.width='0';}}
// ---- Global view: the console of the control room ----
const el=(t,txt,cls)=>{const e=document.createElement(t);if(txt!=null)e.textContent=txt;if(cls)e.className=cls;return e;};
function chart(){const H=groupHistory();if(H.length<2)return el('p','Les points s’ajoutent toutes les 30 secondes pendant que vous jouez : revenez dans une entreprise, la courbe se dessine.','lock');
 const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.id='chart';svg.setAttribute('viewBox','0 0 360 96');svg.setAttribute('preserveAspectRatio','none');
 const all=H.flatMap(p=>[p[1],p[2]]),mn=Math.min(...all),mx=Math.max(...all),X=i=>(i/(H.length-1)*352+4).toFixed(1),Y=v=>(90-(v-mn)/Math.max(1,mx-mn)*80).toFixed(1);
 for(const [col,w,ix] of [['#9aa8b1',1.5,1],['#2b6fd6',2.5,2]]){const pl=document.createElementNS(ns,'polyline');pl.setAttribute('points',H.map((p,i)=>X(i)+','+Y(p[ix])).join(' '));pl.setAttribute('fill','none');pl.setAttribute('stroke',col);pl.setAttribute('stroke-width',w);pl.setAttribute('stroke-linejoin','round');svg.append(pl);}
 const wrap=el('div');const cap=el('p',`Valorisation du groupe (bleu) et compte (gris) · de ${fmt(mn)} à ${fmt(mx)} sur ${Math.max(1,Math.round((H[H.length-1][0]-H[0][0])/60000))} min`);wrap.append(svg,cap);return wrap;}
let gTab='res',gPer='an',gCo=null,gHtml='';const gHeld=holdDraw($('globalpanel'));document.head.append(Object.assign(document.createElement('style'),{textContent:groupCss}));
const unitName=u=>u.net_?`Réseau ${INFO[u.kind].name}`:labelOf(u.id,S.names);
const seatNow=G=>seatOf({slots:slotsOf(S),slot0:SLOTS,control:S.control,costs:{slot:i=>expandCost({slots:SLOTS+i}),control:controlCost}},G.bank,G.mkt,G.opt,G.riv);
function renderGlobal(force=true){if(!force&&gHeld())return;const body=$('globalbody');const G=groupBooks(),html=groupHtml({G,seat:seatNow(G),worth:netWorth(),tab:gTab,per:gPer,co:gCo,name:unitName,icon:u=>u.net_?'🌍':iconOf(u.id),href:u=>u.net_?netHref(u.kind):hrefOf(COMPANIES.find(c=>c.id===u.kind).href,u.id)})+(gTab==='ctl'?'':'<h3>Aller plus loin</h3><div class="btns"><button type="button" data-gfin="books">📊 Charges de chaque entreprise</button><button type="button" data-gfin="opt">📒 Réduire charges et impôts</button></div>');
 if(gTab!=='ctl'&&html===gHtml&&!force)return;gHtml=html;const top=$('globalpanel').scrollTop;body.innerHTML=html;if(gTab==='ctl')renderControl(body);$('globalpanel').scrollTop=top;}
$('globalbody').addEventListener('click',e=>{const b=e.target.closest('[data-gtab],[data-gper],[data-gco],[data-gfin]');if(!b)return;const d=b.dataset;if(d.gfin){openFin(d.gfin);return;}if(d.gtab){gTab=d.gtab;$('globalpanel').scrollTop=0;}else if(d.gper)gPer=d.gper;else gCo=gCo===d.gco?null:d.gco;renderGlobal();
 const k=d.gtab?`[data-gtab="${d.gtab}"]`:d.gper?`[data-gper="${d.gper}"]`:`[data-gco="${d.gco}"]`;$('globalbody').querySelector(k)?.focus({preventScroll:true});});
// The tools of the control room: history, alerts, forecast, and the levels that open them.
function renderControl(body){refreshRows(performance.now());const W=netWorth(),C=S.control;
 const room=(()=>{try{return JSON.parse(sessionStorage.getItem('mf-room'));}catch{return null;}})();if(room?.code)body.append(el('p',`👥 Partie à plusieurs en cours (code ${room.code}) : elle reprend dès que vous retournez dans une entreprise.`,'lock'));
 if(C>=1){body.append(el('h3','📈 Historique'));body.append(chart());}
 if(C>=2){body.append(el('h3','🔔 Alertes'));const A=alerts(rows);if(!A.length)body.append(el('div','Tout va bien : rien ne demande votre visite.','alert ok'));for(const a of A)body.append(el('div',a.t,'alert'));}
 if(C>=3){body.append(el('h3','🔮 Prévisions'));const F=forecast(rows,W);body.append(el('div',F.perDay?`Recettes au rythme actuel : ${fmt(F.perDay*12)} par an pour l’ensemble des entreprises, réseaux à part.`:'Pas encore de mois terminé : les prévisions apparaîtront après le premier.','alert ok'));if(F.next&&F.days)body.append(el('div',`🏁 Prochain palier ${fmt(F.next)} : environ ${F.days} mois à ce rythme.`,'alert ok'));}
 if(C>=4){body.append(el('h3','🔎 Détails par entreprise'));for(const r of rows){if(!r.started)continue;const d=el('div',null,'co');d.append(el('span',r.icon,'ico'),el('b',r.name),el('span'),el('small',[...(r.rep!=null?['réputation '+(+r.rep).toFixed(1)]:[]),`${r.bills} facture${r.bills>1?'s':''}${r.late?' (retard)':''}`,...(r.lost!=null?[`${r.lost} client${r.lost>1?'s':''} perdu${r.lost>1?'s':''}`]:[])].join(' · ')));body.append(d);}}
 body.append(el('h3','🛠️ Salle de contrôle'));
 CONTROL.forEach((L,i)=>{const done=C>i,next=C===i,d=el('div',null,'lvl'+(done?' done':''));const t=el('div');t.append(el('b',`Niveau ${i+1} · ${L.name}`),el('small',L.desc));d.append(t);
  if(done)d.append(el('span','Installé'));else if(next){const b=el('button',fmt(controlCost(i)),'btn');b.disabled=(holdingMoney()??0)<controlCost(i);b.onclick=()=>{if(buyControl(S,spend)){save();renderGlobal();}};d.append(b);}else d.append(el('span','—'));body.append(d);});}
function openGlobal(){boardUi?.close();expUi?.close();$('foundpanel').hidden=true;$('globalpanel').hidden=false;renderGlobal();}
$('global').addEventListener('click',()=>{if($('globalpanel').hidden)openGlobal();else $('globalpanel').hidden=true;});$('globalclose').addEventListener('click',()=>$('globalpanel').hidden=true);
// The cash chip opens the accounts on their « Cash » tab (through the button of the dock, which closes the other panels).
const cashTap=()=>{const p=$('globalpanel'),on=!p.hidden&&gTab==='cash';gTab='cash';if(on||p.hidden)$('global').click();else renderGlobal();};$('cashchip').addEventListener('click',cashTap);$('cashchip').addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();cashTap();}});
// ---- Bank: transfers, savings and loan, market (bank panel) ----
const bankUi=mountBank({panel:$('bankpanel'),tabs:$('banktabs'),body:$('bankbody'),onChange:()=>{hudAt=0;}});
const openBank=tab=>{expUi?.close();$('globalpanel').hidden=true;$('foundpanel').hidden=true;buyUi.close();maUi.close();finUi.close();boardUi?.close();bankUi.open(tab);};
// ---- Purchasing: every bill of the group, suppliers and negotiation (purchasing panel) ----
const buyUi=mountBuy({panel:$('buypanel'),tabs:$('buytabs'),body:$('buybody'),onChange:()=>{hudAt=0;}});
const openBuy=tab=>{$('globalpanel').hidden=true;$('foundpanel').hidden=true;bankUi.close();expUi?.close();maUi?.close();finUi.close();boardUi?.close();buyUi.open(tab);};
// ---- Mergers and acquisitions: value, sale, capital, stock market, competitors to buy (M&A panel); the offices change here ----
const maUi=mountMa({panel:$('mapanel'),tabs:$('matabs'),body:$('mabody'),onChange:()=>{hudAt=0;rowsAt=-9;},ctx:{isFounded:id=>isFounded(S,id),freeSlot:()=>freeSlot(S),
 nextId:kind=>nextId(S,kind),nameOf:id=>labelOf(id,S.names),board:id=>openBoard(id),
 adopt:(kind,name)=>{const id=foundCompany(S,kind,()=>true,freeSlot(S),name);if(id){save();flash(`🎉 ${labelOf(id,S.names)} rejoint le groupe : entrez par sa porte.`);}return id;},
 sold:(id,got)=>{const n=labelOf(id,S.names);closeCompany(S,id);save();rowsAt=-9;flash(`🤝 ${n} cédée : +${fmt(got)} au QG. Son bureau est libre.`);}}});
const openMa=tab=>{$('globalpanel').hidden=true;$('foundpanel').hidden=true;bankUi.close();expUi?.close();buyUi.close();finUi.close();boardUi?.close();maUi.open(tab);};
// ---- Charges and taxes: the accounts of each business, optimisation (opened from 💰 Bilan; the player's pay is in 💳 Moi) ----
const finUi=mountFin({panel:$('finpanel'),tabs:$('fintabs'),body:$('finbody'),onChange:()=>{hudAt=0;}});
const openFin=tab=>{boardUi?.close();$('globalpanel').hidden=true;$('foundpanel').hidden=true;bankUi.close();expUi?.close();buyUi.close();maUi.close();finUi.open(tab);};
// ---- Shareholders and committee of each business (👔 Direction, or the table right of the hall) ----
boardUi=mountBoard({panel:$('boardpanel'),body:$('boardbody'),onChange:()=>{hudAt=0;bdAt=-1e9;},onPick:()=>{bdAt=-1e9;}});
const openExp=k=>{pilot.close();ownUi.close();$('globalpanel').hidden=true;$('foundpanel').hidden=true;bankUi.close();buyUi.close();maUi.close();finUi.close();boardUi.close();pathUi.close();expUi.open(typeof k==='string'?k:undefined);};
expUi=mountExpand({panel:$('exppanel'),body:$('expbody'),onChange:()=>{hudAt=0;exAt=-1e9;}});
// ---- The life of each business, from the workshop to the unicorn (📈 Trajectoire). Every other panel closes it with « Implantations ». ----
const pathUi=mountPath({panel:$('pathpanel'),body:$('pathbody'),names:()=>S.names,onChange:()=>{hudAt=0;rowsAt=-9;tagAt=-1e9;},onClosed:(id,t)=>{closeCompany(S,id);save();rowsAt=-9;flash('🚪 '+t);}});
const expClose=expUi.close;expUi.close=()=>{expClose();pathUi.close();};
const openPath=id=>{pilot.close();ownUi.close();$('globalpanel').hidden=true;$('foundpanel').hidden=true;bankUi.close();buyUi.close();maUi.close();finUi.close();boardUi.close();expUi.close();pathUi.open(typeof id==='string'?id:undefined);};
$('pathbtn').addEventListener('click',()=>{if(pathUi.isOpen)pathUi.close();else openPath();});$('pathclose').addEventListener('click',()=>pathUi.close());
$('expbtn').addEventListener('click',()=>{if(expUi.isOpen)expUi.close();else openExp();});$('expclose').addEventListener('click',()=>expUi.close());
const openBoard=id=>{pilot.close();ownUi.close();$('globalpanel').hidden=true;$('foundpanel').hidden=true;bankUi.close();expUi?.close();buyUi.close();maUi.close();finUi.close();boardUi.open(typeof id==='string'?id:undefined);};
$('boardbtn').addEventListener('click',()=>{if(boardUi.isOpen)boardUi.close();else openBoard();});$('boardclose').addEventListener('click',()=>boardUi.close());
// ---- The player's own wealth: investments, flats to let, way of life, pay (button and chip 💳 Moi, or the estate left of the hall) ----
const ownUi=mountOwn({chip:$('me').closest('.chip'),pay:(panel,body)=>mountFin({panel,body,pay:true,onChange:()=>{hudAt=0;}}),onChange:()=>{hudAt=0;ownAtT=-1e9;},onOpen:()=>{$('globalpanel').hidden=true;$('foundpanel').hidden=true;bankUi.close();expUi?.close();buyUi.close();maUi.close();finUi.close();boardUi?.close();}});
const openOwn=t=>{pilot.close();ownUi.open(t);};$('dock').addEventListener('click',e=>{if(!e.target.closest('#mebtn'))ownUi.close();pilot.close();});$('mebtn').addEventListener('click',()=>{if(ownUi.isOpen)ownUi.close();else openOwn();});$('me').closest('.chip').addEventListener('click',()=>pilot.close());
// ---- « Piloter »: decisions of the group, raw materials and reserves, businesses (pilot-ui.js) ----
pilot=mountPilot({button:$('pilbtn'),session:()=>{try{return JSON.parse(sessionStorage.getItem('mf-room'))?.code??null;}catch{return null;}},onOpen:()=>{$('globalpanel').hidden=true;$('foundpanel').hidden=true;bankUi.close();expUi?.close();buyUi.close();maUi.close();finUi.close();boardUi?.close();ownUi.close();}});
$('finclose').addEventListener('click',()=>finUi.close());
$('mabtn').addEventListener('click',()=>{if(maUi.isOpen)maUi.close();else openMa();});$('maclose').addEventListener('click',()=>maUi.close());
$('buybtn').addEventListener('click',()=>{if(buyUi.isOpen)buyUi.close();else openBuy();});$('buyclose').addEventListener('click',()=>buyUi.close());
$('bankbtn').addEventListener('click',()=>{if(bankUi.isOpen)bankUi.close();else openBank();});$('bankclose').addEventListener('click',()=>bankUi.close());
// ---- Founding a business ----
// A free office: the player chooses which business to open in it (or buys a competitor at the M&A counter).
function openFound(r){expUi?.close();$('globalpanel').hidden=true;const p=$('foundpanel'),b=$('foundbody');p.hidden=false;$('foundtitle').textContent=`🏗️ Bureau ${r.slot+1} : quelle entreprise ?`;b.textContent='';
 const m=holdingMoney()??0,list=choices(S);const sum=el('div',null,'sum');sum.append(el('span','Trésorerie du QG'),el('b',fmt(m)));b.append(sum);
 b.append(el('p','Choisissez l’entreprise à ouvrir dans ce bureau, même un métier que le groupe a déjà (un deuxième camping, un troisième restaurant…) : chacune a sa propre partie et sa propre caisse. La première de chaque métier coûte son prix de fondation, les suivantes un peu plus. Vous pouvez aussi racheter un concurrent déjà lancé au comptoir 🤝 Fusions & acquisitions.'));
 for(const c of list){const d=el('div',null,'co pick'),name=labelOf(c.next,S.names),price=c.price;d.append(el('span',c.icon,'ico'),el('b',`${name} · ${c.kind}`));const go=el('button',!price?'Ouvrir · gratuit':m>=price?`Fonder · ${fmt(price)}`:`Il manque ${fmt(price-m)}`,'btn');go.disabled=m<price;
  go.onclick=()=>{const id=foundCompany(S,c.id,spend,r.slot);if(id){save();p.hidden=true;flash(`🎉 ${labelOf(id,S.names)} s’installe dans le bureau ${r.slot+1} ! Entrez par sa porte.`);}else openFound(r);};d.append(go,el('small',c.count?`Le groupe en a déjà ${c.count}. ${c.intro}`:c.intro));b.append(d);}
 const deal=el('button','🛒 Voir les concurrents à racheter','big');deal.onclick=()=>openMa('buy');b.append(deal);}
// The building site at the end of the hall: one more office, without limit, each a little dearer.
function openExpand(){expUi?.close();$('globalpanel').hidden=true;const p=$('foundpanel'),b=$('foundbody');p.hidden=false;$('foundtitle').textContent='🏗️ Agrandir le QG';b.textContent='';
 const m=holdingMoney()??0,cost=expandCost(S);const sum=el('div',null,'sum');for(const [k,v] of [['Bureaux',String(slotsOf(S))],['Prix du prochain bureau',fmt(cost)],['Trésorerie du QG',fmt(m)]])sum.append(el('span',k),el('b',v));b.append(sum);
 b.append(el('p','Un bureau de plus au bout du hall, pour une entreprise de plus. Pas de limite : chaque bureau coûte un peu plus cher que le précédent.'));
 const go=el('button',m>=cost?`Construire · ${fmt(cost)}`:`Il manque ${fmt(cost-m)}`,'big');go.disabled=m<cost;go.onclick=()=>{if(expandHq(S,spend)){save();p.hidden=true;flash(`🏗️ Bureau ${slotsOf(S)} construit : choisissez son entreprise.`);}else openExpand();};b.append(go);}
$('foundclose').addEventListener('click',()=>$('foundpanel').hidden=true);
// ---- HUD ----
let msg='',msgAt=0;const flash=t=>{msg=t;msgAt=performance.now();};
function hint(){if(msg&&performance.now()-msgAt<5000)return msg;const sp=spot,r=roomOfSpot(sp);
 if(sp?.kind==='console')return 'La salle de contrôle : touchez le bouton pour voir tout le groupe.';
 if(sp?.kind==='bank')return 'La banque du groupe : virements vers les entreprises, épargne, crédit et bourse.';
 if(sp?.kind==='buy')return 'La direction des achats : toutes les factures du groupe, les fournisseurs et les économies.';
 if(sp?.kind==='ma')return 'Fusions & acquisitions : valeur des entreprises, cession, ouverture du capital, bourse et rachat de concurrents.';
 if(sp?.kind==='board')return 'La table du comex du groupe : qui dirige avec vous, et qui possède chaque entreprise.';
 if(sp?.kind==='store')return 'Les réserves du groupe : achetez les matières quand elles sont bon marché, vos entreprises y puiseront.';
 if(sp?.kind==='own')return 'Votre propriété : placez, louez et dépensez votre argent personnel ici.';
 if(sp?.kind==='expand')return 'Le chantier du QG : construisez un bureau de plus, sans limite.';
 if(r?.state==='plot')return 'Bureau libre : choisissez l’entreprise à y ouvrir (même un métier que vous avez déjà).';
 if(r)return `Restez sur la porte pour entrer chez ${r.name}.`;
 if(S.rooms.includes(null))return 'Marchez jusqu’à une porte pour entrer dans une entreprise, ou jusqu’au chantier pour en fonder une nouvelle.';
 return 'Chaque porte mène à une entreprise ; le bouton 🏛️ QG de chacune vous ramène ici. La banque est à gauche du hall, les achats à droite, votre propriété tout à gauche.';}
let hudAt=0;function hud(now){if(now-hudAt<250)return;hudAt=now;refreshRows(now);netWorth0=netWorth();const m=holdingMoney()??0;$('money').textContent=fmt(m);{const c=groupCash(m);$('cash').textContent=c==null?'…':fmt(c);}$('worth').textContent=fmt(netWorth0);$('me').textContent=fmt(myMoney());$('count').textContent=`${rows.length}/${slotsOf(S)}`;$('hint').textContent=hint();
 // On a phone the hint and the action button share the bottom of the screen: the hint sits above the button.
 {const h=$('hint').style;if(innerWidth<=600&&!$('enter').hidden)h.setProperty('bottom',`${Math.round(innerHeight-$('enter').getBoundingClientRect().top+8)}px`,'important');else h.removeProperty('bottom');}
 if(!$('globalpanel').hidden&&now-gAt>2500){gAt=now;renderGlobal(false);}if(bankUi.isOpen)bankUi.draw();if(buyUi.isOpen)buyUi.draw();if(maUi.isOpen)maUi.draw();if(finUi.isOpen)finUi.draw();if(boardUi.isOpen)boardUi.draw();if(expUi.isOpen)expUi.draw();if(pathUi.isOpen)pathUi.draw();if(now-beatAt>4000){beatAt=now;heartbeat();}}
let beatAt=0;
let gAt=0,last=performance.now(),saveAt=0;
function frame(now){const dt=Math.max(0,Math.min(.1,(now-last)/1000));last=now;moving=moveHq(S,dt,input());updateSpot(dt);scene.update(dt);hud(now);if(now-saveAt>3000){saveAt=now;save();}requestAnimationFrame(frame);}
addEventListener('pagehide',save);
window.__hq={get state(){return S},scene,rows:()=>rows,found:(kind,slot)=>foundCompany(S,kind,spend,slot),expand:()=>expandHq(S,spend),open:openGlobal,openBank,openBuy,openMa,openFin,openOwn,openBoard,openExp,openPath,pilot};
mountIdeas({place:()=>'QG',tag:'QG',more:()=>({group:rows.map(r=>r.started?`${r.name} jour ${r.day??1}`:`${r.name} pas ouverte`)})});
startBackground(null);requestAnimationFrame(frame);

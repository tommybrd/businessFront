import {hintOf} from './path.js';
import {mountComex} from './comex-ui.js';
import {mountDiag} from './diag-ui.js';
import {mountBilan} from './bilan-ui.js';
import {mountBizExpand} from './expand-ui.js';
import {mountRivals} from './rivals-ui.js';
import {arcadeDiag} from './diag.js';
import './mobile.js';
import {startBackground} from './background.js';
import {createArcade,stepArcade,loadArcade,visibleUnlocks,traffic,avgWait,PATIENCE,MISSIONS,missionsFor,assignMission,PICKABLE,setPick,emptyHands,guestOf,addGuest,removeGuest,guestInput,ITEMS,hourOf,isOpen,billsDue,wallet} from './arcade-engine.js';
import {createArcadeScene} from './arcade-scene.js';
import * as ENG from './arcade-engine.js';
import {createRoom} from './room.js';
import {pageId,keyOf,labelOf} from './instances.js';
import {mountBizIdeas} from './ideas-ui.js';
import {mountCompanies} from './companies.js';
import * as TEAM from './team-ui.js';
import {mountGestion} from './arcade-gestion.js';
import {syncMoney,leave,myMoney} from './holding.js';
import {mountOwn} from './wealth-ui.js';
import {money as fmtM,num as fmtN} from './money.js';

// Input (keyboard + touch joystick), HUD and local save of the arcade alpha.
// The instance of arcade this page plays (camping.html?i=camping2 for a second one); network play is for the first instance of each kind.
const ID=pageId('arcade'),KEY=keyOf(ID),FIRST=ID==='arcade',$=id=>document.getElementById(id),phone=matchMedia('(max-width:600px)');
let state;try{state=loadArcade(localStorage.getItem(KEY));}catch{state=createArcade();}
const scene=createArcadeScene($('arcade'),()=>state);
// Network play (see room.js): everybody is in the same game and may go from one business to the other; same rights for all.
const room=createRoom({game:'arcade',E:ENG,get:()=>state,set:v=>{state=v;},scene,input:()=>input(),save:()=>save(),phone,refresh:()=>{teamKey='';renderPicks();for(const id of ['teampanel','gestionpanel'])$(id).hidden=true;scene.setShowMissions(false);}});
mountCompanies(ID,$('dock'));
const guest=()=>room.guest(),me=()=>room.me();
// What this player does with their hands: done here at once, and sent to the host when the game is theirs.
const doEmpty=()=>{if(guest())room.send({t:'empty'});emptyHands(state,me());},doPick=(k,on)=>{if(guest())room.send({t:'pick',k,on});setPick(state,k,on,me());};
const keys=new Set(),stick={x:0,z:0,active:false,ox:0,oy:0,id:null};
const DIRS={z:[0,-1],w:[0,-1],arrowup:[0,-1],s:[0,1],arrowdown:[0,1],q:[-1,0],a:[-1,0],arrowleft:[-1,0],d:[1,0],arrowright:[1,0]};
addEventListener('keydown',e=>{const k=e.key.toLowerCase(),tag=document.activeElement?.tagName;if(/INPUT|TEXTAREA/.test(tag))return;if(k==='x'&&!e.repeat&&tag!=='SELECT'){doEmpty();return;}if(DIRS[k]){keys.add(k);e.preventDefault();}});addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));addEventListener('blur',()=>keys.clear());
const canvas=$('arcade'),base=$('stick'),knob=$('knob');
canvas.addEventListener('pointerdown',e=>{stick.active=true;stick.id=e.pointerId;stick.ox=e.clientX;stick.oy=e.clientY;stick.x=stick.z=0;canvas.setPointerCapture(e.pointerId);base.style.left=e.clientX+'px';base.style.top=e.clientY+'px';base.hidden=false;knob.style.transform='translate(-50%,-50%)';});
canvas.addEventListener('pointermove',e=>{if(!stick.active||e.pointerId!==stick.id)return;const dx=e.clientX-stick.ox,dy=e.clientY-stick.oy,d=Math.hypot(dx,dy),m=Math.min(d,48),ux=d?dx/d:0,uy=d?dy/d:0;stick.x=ux*m/48;stick.z=uy*m/48;knob.style.transform=`translate(calc(-50% + ${ux*m}px),calc(-50% + ${uy*m}px))`;});
const end=e=>{if(e.pointerId!==stick.id)return;stick.active=false;stick.x=stick.z=0;base.hidden=true;};canvas.addEventListener('pointerup',end);canvas.addEventListener('pointercancel',end);
// A short tap on a robot opens its mission menu (the Team panel's mission list, right where the robot stands).
let tap=null;canvas.addEventListener('pointerdown',e=>{tap={x:e.clientX,y:e.clientY,t:performance.now(),id:e.pointerId};});
canvas.addEventListener('pointerup',e=>{if(!tap||tap.id!==e.pointerId)return;const q=tap;tap=null;if(Math.hypot(e.clientX-q.x,e.clientY-q.y)>10||performance.now()-q.t>500)return;
 const id=scene.pickHelper(e.clientX,e.clientY),h=id==null?null:state.helpers.find(h=>h.id===id);if(!h){if(scene.comexAt(e.clientX,e.clientY)){if($('teampanel').hidden)$('team').click();COMEX.open();}return;}
 TEAM.robotMenu({x:e.clientX,y:e.clientY,title:h.name,sub:(ENG.workload(h)!=null?TEAM.loadText(ENG.workload(h)):''),missions:missionsFor(state,h),current:h.autoMode?'auto':h.loop,onpick:v=>{if(guest())room.send({t:'mission',id:h.id,loop:v});assignMission(state,h.id,v);teamKey='';if(!$('teampanel').hidden)renderTeam();}});});
// Screen directions turned into ground directions: the camera looks down from the front, turned by atan(6/15) to the right.
const YAW=Math.atan2(6,15),CY=Math.cos(YAW),SY=Math.sin(YAW);
function input(){let x=stick.x,z=stick.z;for(const k of keys){x+=DIRS[k][0];z+=DIRS[k][1];}return {x:x*CY+z*SY,z:-x*SY+z*CY};}
function hint(){const p=me(),u=visibleUnlocks(state);if(state.served===0&&!p.carry.length)return 'Marchez sur le champ pour récolter les pommes de terre 🥔';if(p.carry.includes('potato'))return 'Déposez-les sur le tapis orange devant la friteuse';if(p.carry.includes('fries'))return 'Prenez les frites sur le tapis vert, puis posez-les sur le tapis orange derrière le comptoir';if(state.customers.length&&!state.cashiers[0]&&state.served<3)return 'Allez sur le carré bleu derrière la caisse pour servir, puis ramassez l’argent 💵';if(!state.unlocked.cashier&&state.money>=40&&state.served<6)return 'Ouvrez 🤖 Équipe pour embaucher un robot caisse (40 $)';if(state.unlocked.megaphone&&state.rushCool<=0&&state.customers.length<4)return 'Montez sur le mégaphone 📣 près de l’entrée pour lancer un rush de clients';if(state.bills.some(b=>b.late)||(state.bills.length&&state.money>=state.bills[0].amount&&state.bills[0].due-state.t<60))return 'Payez vos factures au bureau 🧾 à droite du comptoir';if(state.dirt.length>=20)return 'Le sol est sale : marchez sur les taches, ou achetez une autolaveuse dans 📊 Gestion';if(!gSeen&&state.served>=20)return 'Nouveau : fixez vos prix, vos horaires et votre publicité dans 📊 Gestion';if(state.event?.kind==='panne')return 'Une machine est en panne : restez à côté pour la réparer 🔧';if(u.length&&state.money>=Math.min(...u.map(x=>x.price-(state.paid[x.key]??0))))return 'Restez une seconde sur une zone en pointillé pour l’acheter';return '';}
// Team panel: hire and let go of robots (carrying robots and till robots), upgrade each one's speed and automation, and give each a mission. Rebuilt only when the team, the choices or what is affordable change.
const hireDirect=(a,k,n)=>{if(guest())room.send({t:'manage',a,k,n});return ENG.manage(state,a,k,n);};
const vitAt=(what,level)=>what==='vit'?k=>Math.round(ENG.UPG.vit.base*ENG.UPG.vit.growth**(level+k)):what==='cashier'?k=>Math.round(ENG.UPG.vit.base*.6*ENG.UPG.vit.growth**(level+k)):null;
const speedRobots=S=>[...S.helpers.map(h=>({id:h.id,what:'vit',level:h.vit,priceAt:vitAt('vit',h.vit)})),...S.cashiers.map((c,i)=>c?{id:i,what:'cashier',level:c.vit??0,priceAt:vitAt('cashier',c.vit??0)}:null).filter(Boolean)];
let teamKey='';function renderTeam(){const S=state,kinds=['robot','cashier'],can=p=>S.money>=p?1:0,aff=kinds.map(k=>can(ENG.hirePrice(S,k))+'/'+ENG.hirePrice(S,k)+ENG.hireBlock(S,k)).join();
 const ups=[...S.helpers.map(h=>can(ENG.upgradePrice(S,'vit',h.id)??1e9)),...S.cashiers.map((c,i)=>c?can(ENG.upgradePrice(S,'cashier',i)):'-')].join('');
 const key=S.helpers.map(h=>h.id+h.loop+h.vit+h.auto+h.autoMode+missionsFor(S,h).length).join()+'|'+S.cashiers.map(c=>c?c.vit+1:0).join()+'|'+aff+'|'+ups+'|'+TEAM.maxSig(speedRobots(S),S.money)+'|'+TEAM.idleSig(S);if(key===teamKey)return;teamKey=key;const list=$('teamlist');list.textContent='';if(S.helpers.length)list.append(TEAM.loadSummary());
 const bulk=TEAM.teamUpgradeButton(speedRobots(S),S.money,buys=>{for(const b of buys)if(!hireDirect('upgrade',b.what,b.id))break;teamKey='';renderTeam();});if(bulk)list.append(bulk);
 const after=()=>{teamKey='';renderTeam();},up=(what,id,icon,label,level)=>({icon,label,level,price:ENG.upgradePrice(S,what,id),why:ENG.upgradeBlock(S,what,id),afford:S.money>=(ENG.upgradePrice(S,what,id)??1e9),money:S.money,priceAt:vitAt(what,level),onmax:n=>{for(let i=0;i<n;i++)if(!hireDirect('upgrade',what,id))break;after();},onclick:()=>{if(hireDirect('upgrade',what,id))after();}});
 {const idle=TEAM.idleBox(S,'arcade',id=>hireDirect('fire','helper',id),after);if(idle)list.append(idle);}
 S.cashiers.forEach((c,i)=>{if(!c)return;const r=TEAM.row('🤖','Robot caisse · caisse '+(i+1),'Tient la caisse en permanence');r.append(TEAM.badges(['⚡ Vitesse '+(c.vit??0),TEAM.costTag('arcade',c.paid)]),TEAM.upgradeBar([up('cashier',i,'⚡','Vitesse',c.vit??0)]),TEAM.fireBtn('Renvoyer le robot de la caisse '+(i+1)+(c.paid?' (remboursé '+Math.round(c.paid*ENG.HIRE.refund)+' $)':''),()=>{hireDirect('fire','cashier',i);after();}));list.append(r);});
 for(const h of S.helpers){const r=TEAM.row('🤖',h.name);r.append(TEAM.badges(['⚡ Vitesse '+h.vit,TEAM.costTag('arcade',h.paid)]));r.append(TEAM.loadBar(h.id));
  r.append(TEAM.missionSelect(h.id,h.name,missionsFor(S,h),h.autoMode?'auto':h.loop,v=>{if(guest())room.send({t:'mission',id:h.id,loop:v});assignMission(state,h.id,v);after();}));
  r.append(TEAM.upgradeBar([up('vit',h.id,'⚡','Vitesse',h.vit)]),TEAM.fireBtn('Renvoyer '+h.name+(h.paid?' (remboursé '+Math.round(h.paid*ENG.HIRE.refund)+' $)':''),()=>{hireDirect('fire','helper',h.id);after();}));list.append(r);}
 if(!list.children.length){const p=document.createElement('p');p.textContent='Personne pour l’instant : embauchez un robot ci-dessous.';list.append(p);}
 const bar=$('hirebar');bar.textContent='';
 for(const [k,icon,label] of [['robot','🤖','Robot'],['cashier','🤖','Robot caisse']])bar.append(TEAM.hireButton(icon,label,ENG.hirePrice(S,k),ENG.hireBlock(S,k),S.money>=ENG.hirePrice(S,k),()=>{if(hireDirect('hire',k))after();}));}
// ---- Factory: more machines of each kind, sharing the two trays of the first one ----
const MACH_ICON={fryer:'🍟',grill:'🥩',burger:'🍔',soda:'🥤',icecream:'🍦',nugget:'🍗',saladbar:'🥗',coffee:'☕'},IN_NAME={potato:'des pommes de terre',raw:'de la viande',steak:'des steaks',cup:'des gobelets',milk:'du lait',chicken:'du poulet',lettuce:'des salades',beans:'du café en grains'};
// What holds a kind of machine back, in one line: a breakdown, nothing to cook, full trays, or the machine itself.
function machineState(S,id){const st=S.stations[id],n=ENG.units(S,id),c=ENG.stationCaps(S,id);if(st.broken)return n>1?'🔧 Une machine est en panne, les autres continuent':'🔧 En panne : allez à côté pour la réparer';
 if(st.out>=c.outCap)return 'Plateau plein : un tapis ou un robot doit porter vers la suite';if((st.busy??0)>.85)return '🔥 Travaille sans arrêt : une machine de plus aidera';if(st.in<1)return `Attend ${IN_NAME[ENG.STATIONS[id].in]} : une machine de plus n’aidera pas`;return 'Suffit pour l’instant';}
const machLine=new Map();let machKey='';function renderMachines(){const S=state,W=ENG.wallet(S),ids=Object.keys(MACH_ICON).filter(id=>ENG.unitAvailable(S,id)),rate=id=>(1/ENG.stationTime(S,id)).toFixed(1).replace('.',',');
 const key=ids.map(id=>[id,ENG.units(S,id),ENG.unitPrice(S,id),W>=ENG.unitPrice(S,id)?1:0].join()).join('|'),text=id=>`${rate(id)} par seconde · ${machineState(S,id)}`;
 // The state line changes all the time: it is rewritten in place, so that a button is never replaced under the finger.
 if(key===machKey){for(const id of ids){const t=machLine.get(id),x=text(id);if(t&&t.textContent!==x)t.textContent=x;}return;}machKey=key;machLine.clear();
 const list=$('machlist');list.textContent='';const after=()=>{machKey='';renderMachines();};
 for(const id of ids){const n=ENG.units(S,id),p=ENG.unitPrice(S,id),r=TEAM.row(MACH_ICON[id],ENG.STATIONS[id].name+(n>1?` ×${n}`:''),text(id));machLine.set(id,r.querySelector('small'));
  r.append(TEAM.upgradeBar([{icon:'➕',label:'Machines',level:n,price:p,why:'',afford:W>=p,onclick:()=>{hireDirect('unit',id);after();}}]));list.append(r);}}
// ---- Factory: conveyor belts, one per leg, levelled without limit (bought here, like the team) ----
let beltKey='';function renderBelts(){const S=state,W=ENG.wallet(S),legs=ENG.BELT_LEGS.filter(l=>ENG.beltAvailable(S,l)),key=legs.map(l=>l+ENG.beltLevel(S,l)+(W>=ENG.beltPrice(S,l)?1:0)).join()+'|'+TEAM.maxSig(legs.map(l=>({id:l,what:'belt',level:ENG.beltLevel(S,l),priceAt:n=>Math.round(ENG.BELT_BASE*ENG.BELT_GROWTH**(ENG.beltLevel(S,l)+n))})),W);
 if(key===beltKey)return;beltKey=key;const list=$('beltlist');list.textContent='';const after=()=>{beltKey='';renderBelts();};
 for(const leg of legs){const m=MISSIONS.find(x=>x.id===leg),L=ENG.beltLevel(S,leg),r=TEAM.row(m.icon,m.label,L?`${ENG.beltRate(L).toFixed(2).replace('.',',')} objet/s · ${ENG.beltCap(L)} par envoi`:'Pas encore installé : un robot ou vous faites ce trajet');
  r.append(TEAM.upgradeBar([{icon:'🏭',label:'Tapis',level:L,price:ENG.beltPrice(S,leg),why:'',afford:W>=ENG.beltPrice(S,leg),money:W,priceAt:n=>Math.round(ENG.BELT_BASE*ENG.BELT_GROWTH**(L+n)),onclick:()=>{hireDirect('belt',leg);after();},onmax:n=>{for(let i=0;i<n;i++)if(!hireDirect('belt',leg))break;after();}}]));list.append(r);}
 if(!legs.length){const p=document.createElement('p');p.textContent='Débloquez d’abord une machine (grill, soda…) : ses trajets apparaîtront ici.';list.append(p);}}
// ---- Management: prices, opening hours, advertising, reviews, clean floor (panel in arcade-gestion.js, rules in arcade-manage.js) ----
let gSeen=false;try{gSeen=!!localStorage.getItem('flux-arcade-gestion');}catch{}
const GESTION=mountGestion({state:()=>state,act:hireDirect,openTeam:()=>$('team').click()});
$('gestion').addEventListener('click',()=>{const p=$('gestionpanel');p.hidden=!p.hidden;for(const id of ['teampanel','beltpanel','handspanel','multipanel'])$(id).hidden=true;scene.setShowMissions(false);if(!p.hidden)GESTION.open();if(!gSeen){gSeen=true;try{localStorage.setItem('flux-arcade-gestion','1');}catch{}}});
$('gestionclose').addEventListener('click',()=>$('gestionpanel').hidden=true);for(const id of ['usine','team','hands','multi'])$(id).addEventListener('click',()=>$('gestionpanel').hidden=true);
$('usine').addEventListener('click',()=>{$('beltpanel').hidden=!$('beltpanel').hidden;$('teampanel').hidden=true;$('handspanel').hidden=true;machKey=beltKey='';renderMachines();renderBelts();});$('beltclose').addEventListener('click',()=>{$('beltpanel').hidden=true;});
$('team').addEventListener('click',()=>{$('teampanel').hidden=!$('teampanel').hidden;$('beltpanel').hidden=true;$('handspanel').hidden=true;scene.setShowMissions(!$('teampanel').hidden);teamKey='';renderTeam();});$('teamclose').addEventListener('click',()=>{$('teampanel').hidden=true;scene.setShowMissions(false);});
// Hands panel: empty the stack in one tap, and choose which kinds of goods the player picks up while walking.
const PICK_ICON={chicken:'🍗',nuggets:'🍗',lettuce:'🥬',salad:'🥗',beans:'🫘',coffee:'☕',potato:'🥔',fries:'🍟',raw:'🥩',steak:'🍖',burger:'🍔',cup:'🥛',soda:'🥤',beef:'🐄',milk:'🍼',icecream:'🍦',tray:'🍽️'};
function renderPicks(){const box=$('picks');box.textContent='';const pick=me().pick??{};let off=0;
 for(const k of PICKABLE){const on=pick[k]!==false;if(!on)off++;const b=document.createElement('button');b.type='button';b.setAttribute('aria-pressed',on);b.title=(on?'Ne plus ramasser : ':'Ramasser : ')+ITEMS[k].name;b.innerHTML=`${PICK_ICON[k]}<small></small>`;b.querySelector('small').textContent=ITEMS[k].name;b.onclick=()=>{doPick(k,!on);renderPicks();};box.append(b);}
 $('hands').classList.toggle('filtered',off>0);$('hands').textContent=phone.matches?'✋':off===PICKABLE.length?'✋ Rien':off?'✋ Filtre':'✋ Mains';}
// On a phone the dock keeps only the icons, except for the management button.
const labels=()=>{$('team').textContent=phone.matches?'🤖':'🤖 Équipe';$('usine').textContent=phone.matches?'🏭':'🏭 Usine';$('gestion').textContent=innerWidth<370?'📊':'📊 Gestion';for(const [id,t] of [['team','Équipe'],['usine','Usine'],['hands','Mains'],['gestion','Gestion']])$(id).setAttribute('aria-label',t);renderPicks();};phone.addEventListener?.('change',labels);
$('hands').addEventListener('click',()=>{$('handspanel').hidden=!$('handspanel').hidden;$('teampanel').hidden=true;scene.setShowMissions(false);renderPicks();});$('handsclose').addEventListener('click',()=>$('handspanel').hidden=true);
$('empty').addEventListener('click',doEmpty);$('pickall').addEventListener('click',()=>{doPick('all');renderPicks();});$('picknone').addEventListener('click',()=>{doPick('none');renderPicks();});
labels();
mountDiag({after:$('gestion'),read:()=>({...arcadeDiag(state,ENG),gov:state.gov?.cx,aid:state.aid}),onOpen:()=>scene.setShowMissions(false)});
const COMEX=mountComex({panel:$('teampanel'),id:ID});
const BILAN=mountBilan({after:$('gestion'),id:ID,read:()=>state,onOpen:()=>scene.setShowMissions(false)});
mountBizExpand({after:$('bilan'),id:ID,read:()=>state,onOpen:()=>scene.setShowMissions(false)});
mountRivals({id:ID,read:()=>state,onOpen:()=>scene.setShowMissions(false)});
mountBizIdeas({id:ID,read:()=>state,diag:()=>arcadeDiag(state,ENG),load:h=>ENG.workload(h),onOpen:()=>scene.setShowMissions(false)});
let last=performance.now(),saveAt=0,hudAt=0,holdAt=0,meAt=-1e9;
const save=()=>{if(guest())return;try{localStorage.setItem(KEY,JSON.stringify(state));}catch{}};
function frame(now){const dt=Math.max(0,Math.min(.1,(now-last)/1000));last=now;
 // A guest moves its own character and lets the copy of the host's game run on between two refreshes.
 room.frame(dt,now);if(now-holdAt>500){holdAt=now;syncMoney(state,ID);}
 scene.update(state.pace===0?0:dt);
 if(now-hudAt>150){hudAt=now;COMEX.draw();$('money').textContent=fmtM(state.money);if(now-meAt>1000){meAt=now;$('me').textContent=fmtM(myMoney());}$('cashwait').textContent=fmtM(state.piles.reduce((a,b)=>a+b,0));$('served').textContent=state.served;$('traffic').textContent='×'+traffic(state).toFixed(1)+(state.rush>0?' 🔥':'');$('rep').textContent=state.rep.toFixed(1).replace('.',',')+' ★';{const c=ENG.cleanliness(state);$('clean').textContent=c+' %';$('clean').style.color=c<50?'#c4301f':'';}GESTION.render();const w=avgWait(state),f=Math.min(1,w/PATIENCE);$('wait').textContent=Math.round(w)+' s'+(phone.matches?'':' / '+PATIENCE+' s');$('gauge').style.width=(f*100)+'%';$('gauge').style.background=f<.4?'#4fbf5a':f<.7?'#f0a830':'#e8483a';$('lost').textContent=state.lost+(state.lost>1?' partis':' parti');$('hint').textContent=hintOf(state,hint());$('hint').hidden=!$('hint').textContent;$('team').hidden=false;hud2();$('safewait').textContent=state.unlocked.safe?` · 🔐 ${fmtM(state.safe)}`:'';if(room.net)room.renderMulti();if(!$('beltpanel').hidden){renderMachines();renderBelts();}if(!$('teampanel').hidden&&document.activeElement?.tagName!=='SELECT'){renderTeam();TEAM.updateLoads($('teamlist'),state.helpers.map(h=>({id:h.id,load:ENG.workload(h),note:h.loop==='rest'?'💤 en pause':h.charging?'🔋 en charge':'mesure en cours…'})));}}
 if(now-saveAt>3000){saveAt=now;save();}requestAnimationFrame(frame);}
// Clock, bills, current event and the report of the quarter or the year that just ended.
function hud2(){const s=state,h=hourOf(s)%24,hh=Math.floor(h),mm=Math.floor((h-hh)*6)*10;$('clock').textContent=`${isOpen(s)?(phone.matches?'':'🕐 '):'🌙 '}${hh}:${String(mm).padStart(2,'0')}`;$('day').textContent=`Jour ${s.day}${isOpen(s)?'':' · fermé'}`;
 const nb=s.bills.length,late=s.bills.some(b=>b.late);$('billchip').hidden=!nb;$('billchip').classList.toggle('late',late);$('bills').textContent=`🧾 ${fmtM(billsDue(s))}${late?' ⚠️':''}`;
 const ev=s.event;$('event').hidden=!ev;if(ev)$('event').textContent=ev.kind==='panne'?ev.label:ev.label+(ev.t?` · ${Math.ceil(ev.t)} s`:'');
 BILAN.report($('report'),s);}
// Two taps to restart (no browser dialog, which embedded pages cannot show).
// On a phone the restart button is only an icon; the confirmation text stays explicit.
const resetLabel=()=>phone.matches?'↺':'↺ Recommencer';$('reset').textContent=resetLabel();phone.addEventListener?.('change',()=>{if(!armed)$('reset').textContent=resetLabel();});
let armed=0;$('reset').addEventListener('click',()=>{const b=$('reset');if(performance.now()-armed>3000){armed=performance.now();b.textContent=phone.matches?'Encore ?':'Touchez encore pour recommencer';setTimeout(()=>{if(performance.now()-armed>=2900){armed=0;b.textContent=resetLabel();}},3000);return;}armed=0;b.textContent=resetLabel();if(room.net){room.reset();return;}state=createArcade();scene.reset();try{localStorage.removeItem(KEY);}catch{}});
$('multi').addEventListener('click',()=>{$('multipanel').hidden=!$('multipanel').hidden;$('teampanel').hidden=$('handspanel').hidden=true;scene.setShowMissions(false);});$('multiclose').addEventListener('click',()=>$('multipanel').hidden=true);
for(const id of ['hands','team'])$(id).addEventListener('click',()=>$('multipanel').hidden=true);
addEventListener('pagehide',()=>{syncMoney(state,ID);save();leave(ID);});
window.__arcade={get state(){return state},get net(){return room.net},room,scene,step:(dt,i)=>stepArcade(state,dt,i)};
if(FIRST)room.resume();else{$('multi').hidden=true;}startBackground(ID);mountOwn({chip:$('me').closest('.chip')});if(!FIRST){document.title=labelOf(ID)+' — MarketFront';const b=document.querySelector('.brand');if(b)b.firstChild.textContent=labelOf(ID).toUpperCase();}requestAnimationFrame(frame);

import {hintOf} from './path.js';
import {mountComex} from './comex-ui.js';
import {mountDiag} from './diag-ui.js';
import {mountBilan} from './bilan-ui.js';
import {mountBizExpand} from './expand-ui.js';
import {mountRivals} from './rivals-ui.js';
import {campingDiag} from './diag.js';
import './mobile.js';
import {startBackground} from './background.js';
import {createCamping,stepCamping,loadCamping,manage,seasonOf,SEASONS,nightPrice,powerLoad,powerCap,tankCap,TIERS,TIER_ORDER,RENTAL_PITCH,renovateCost,resaleValue,freeRental,ownerCount,BASINS,BASIN_ORDER,guardedBasins,guardCount,waterIssue,WATER_TEXT,barCap,loungeCount,priceMul,demandMul,forecast,KINDS,pitchCount,STAR_RULES,STAR_NAMES,starsReady,INSPECT_FEE,INSPECT_LEN,visibleUnlocks,avgMood,traffic,MISSIONS,missionsFor,assignMission,PICKABLE,setPick,emptyHands,guestOf,addGuest,removeGuest,guestInput,ITEMS,hourOf,isDay,billsDue,occupied,openPitches,starsOf,SHOWS,PATIENCE} from './camping-engine.js';
import {createCampingScene} from './camping-scene.js';
import * as ENG from './camping-engine.js';
import {createRoom} from './room.js';
import {pageId,keyOf,labelOf} from './instances.js';
import {mountBizIdeas} from './ideas-ui.js';
import {mountCompanies} from './companies.js';
import * as TEAM from './team-ui.js';
import {syncMoney,leave,myMoney} from './holding.js';
import {mountOwn} from './wealth-ui.js';
import {money as fmtM,num as fmtN} from './money.js';

// Input (keyboard + touch joystick), HUD and local save of the campsite.
// The instance of camping this page plays (camping.html?i=camping2 for a second one); network play is for the first instance of each kind.
const ID=pageId('camping'),KEY=keyOf(ID),FIRST=ID==='camping',$=id=>document.getElementById(id),phone=matchMedia('(max-width:600px)');
let state;try{state=loadCamping(localStorage.getItem(KEY));}catch{state=createCamping();}
const scene=createCampingScene($('arcade'),()=>state);
// Network play (see room.js): everybody is in the same game and may go from one business to the other; same rights for all.
const room=createRoom({game:'camping',E:ENG,get:()=>state,set:v=>{state=v;},scene,input:()=>input(),save:()=>save(),phone,refresh:()=>{teamKey=reviewKey='';renderPicks();for(const id of ['reviewspanel','teampanel'])$(id).hidden=true;scene.setShowMissions(false);}});
mountCompanies(ID,$('dock'));
const guest=()=>room.guest(),me=()=>room.me();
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
function hint(){const s=state,p=me(),u=visibleUnlocks(s),queue=s.campers.some(c=>c.phase==='queue');
 if(s.arrivals===0&&!queue&&!p.carry.length)return 'Les premiers campeurs arrivent vers midi : attendez-les sur le carré bleu 🛎️ derrière l’accueil';
 if(queue&&!s.posts.reception&&s.arrivals<4)return 'Restez sur le carré bleu 🛎️ derrière l’accueil pour enregistrer les campeurs';
 if(!s.posts.reception&&s.arrivals>=2&&s.money>=70)return 'Ouvrez 🤖 Équipe pour embaucher un robot de réception (70 $)';
 if(s.piles[0]>0&&s.arrivals<4)return 'Ramassez l’argent 💵 sur le carré vert, à côté de l’accueil';
 if(s.campers.some(c=>c.blocked&&c.phase==='queue'))return 'Un emplacement est sale : ramassez les sacs 🗑️ devant, puis jetez-les dans la benne verte';
 if(p.carry.includes('trash'))return 'Portez les sacs jusqu’à la benne 🚛 à l’entrée, côté épicerie';
 if(s.sanit.paper<2)return 'Plus de papier aux sanitaires : prenez des rouleaux 🧻 à la réserve, puis posez-les devant les WC';
 if(s.unlocked.bakery&&!s.posts.shop&&s.sources.bread.n>0&&s.oven.in===0&&s.oven.out===0)return 'Le boulanger a livré les pâtons 🍞 : portez-les au four (carré orange), puis le pain cuit 🥖 sur le stand';
 if(s.unlocked.bakery&&s.oven.out>3&&s.shop.bread<3)return 'Le pain est cuit 🥖 : prenez-le sur le carré vert du four et posez-le devant le stand';
 if(s.show.state==='call')return `Soirée « ${SHOWS[s.show.kind]} » : montez sur la scène 🎤`;
 if(s.event)return s.event.label+' — allez sur le carré rouge';
 if(s.bills.some(b=>b.late)||(s.bills.length&&s.money>=s.bills[0].amount&&s.bills[0].due-s.t<60))return 'Payez vos factures au bureau 🧾 près de l’accueil';
 if(s.pitches.some(q=>q.noisy))return 'Des campeurs font la fête : allez leur dire « chut ! » devant leur emplacement 🤫';
 if(u.length&&s.money>=Math.min(...u.map(x=>x.price-(s.paid[x.key]??0))))return 'Restez une seconde sur une zone en pointillé pour l’acheter';return '';}
// Team panel: hire and let go of robots, upgrade each one's speed and automation and give each a mission (same pieces as BurgerFront, see team-ui.js).
// Rebuilt only when the team, the choices, the levels or what is affordable change.
const hireDirect=(a,k,n)=>{if(guest())room.send({t:'manage',a,k,n});return ENG.manage(state,a,k,n);};
const vitAt=(what,level)=>what==='vit'?k=>Math.round(ENG.UPG.vit.base*ENG.UPG.vit.growth**(level+k)):null;
const speedRobots=S=>S.helpers.map(h=>({id:h.id,what:'vit',level:h.vit,priceAt:vitAt('vit',h.vit)}));
let teamKey='';function renderTeam(){const S=state,kinds=['reception','shop','stage','worker'],can=p=>S.money>=p?1:0,aff=kinds.map(k=>can(ENG.hirePrice(S,k))+'/'+ENG.hireBlock(S,k)+ENG.hirePrice(S,k)).join();
 const ups=S.helpers.map(h=>can(ENG.upgradePrice(S,'vit',h.id)??1e9)).join('');
 const key=S.helpers.map(h=>h.id+h.loop+h.vit+h.auto+h.autoMode+missionsFor(S,h).length).join()+'|'+['reception','shop','stage'].map(k=>S.posts[k]?1:0).join()+'|'+aff+'|'+ups+'|'+TEAM.maxSig(speedRobots(S),S.money)+'|'+TEAM.idleSig(S);if(key===teamKey)return;teamKey=key;const list=$('teamlist');list.textContent='';if(S.helpers.length)list.append(TEAM.loadSummary());
 const bulk=TEAM.teamUpgradeButton(speedRobots(S),S.money,buys=>{for(const b of buys)if(!hireDirect('upgrade',b.what,b.id))break;teamKey='';renderTeam();});if(bulk)list.append(bulk);
 const after=()=>{teamKey='';renderTeam();},up=(what,id,icon,label,level)=>({icon,label,level,price:ENG.upgradePrice(S,what,id),why:ENG.upgradeBlock(S,what,id),afford:S.money>=(ENG.upgradePrice(S,what,id)??1e9),money:S.money,priceAt:vitAt(what,level),onmax:n=>{for(let i=0;i<n;i++)if(!hireDirect('upgrade',what,id))break;after();},onclick:()=>{if(hireDirect('upgrade',what,id))after();}});
 {const idle=TEAM.idleBox(S,'camping',id=>hireDirect('fire','worker',id),after);if(idle)list.append(idle);}
 for(const k of ['reception','shop','stage'])if(S.posts[k]){const r=TEAM.row('🤖',ENG.HIRE.posts[k].label,'Tient son poste toute la journée');r.append(TEAM.fireBtn('Renvoyer '+ENG.HIRE.posts[k].label,()=>{hireDirect('fire',k);after();}));list.append(r);}
 for(const h of S.helpers){const r=TEAM.row('🤖',h.name);r.append(TEAM.badges(['⚡ Vitesse '+h.vit,TEAM.costTag('camping',h.paid)]));r.append(TEAM.loadBar(h.id));
  r.append(TEAM.missionSelect(h.id,h.name,missionsFor(S,h),h.autoMode?'auto':h.loop,v=>{if(guest())room.send({t:'mission',id:h.id,loop:v});assignMission(state,h.id,v);after();}));
  r.append(TEAM.upgradeBar([up('vit',h.id,'⚡','Vitesse',h.vit)]),TEAM.fireBtn('Renvoyer '+h.name+(h.paid?' (remboursé '+Math.round(h.paid*ENG.HIRE.refund)+' $)':''),()=>{hireDirect('fire','worker',h.id);after();}));list.append(r);}
 if(!list.children.length){const p=document.createElement('p');p.textContent='Personne pour l’instant : embauchez un robot de réception ci-dessous.';list.append(p);}
 const bar=$('hirebar');bar.textContent='';
 for(const k of kinds){const why=ENG.hireBlock(S,k);if(why==='déjà en poste')continue;bar.append(TEAM.hireButton('🤖',k==='worker'?'Robot':ENG.HIRE.posts[k].label,ENG.hirePrice(S,k),why,S.money>=ENG.hirePrice(S,k),()=>{if(hireDirect('hire',k))after();}));}}
// ---- Automatic equipment: drones that run a job by themselves, levelled without limit (bought here, like the team) ----
let equipKey='';function renderEquip(){const S=state,ks=Object.keys(ENG.EQUIP).filter(k=>ENG.equipAvailable(S,k)),key=ks.map(k=>k+ENG.equipLevel(S,k)+(S.money>=ENG.equipPrice(S,k)?1:0)).join()+'|'+TEAM.maxSig(ks.map(k=>({id:k,what:'equip',level:ENG.equipLevel(S,k),priceAt:n=>Math.round(ENG.EQUIP[k].base*ENG.EQUIP_GROWTH**(ENG.equipLevel(S,k)+n))})),S.money);
 if(key===equipKey)return;equipKey=key;const list=$('equiplist');list.textContent='';const after=()=>{equipKey='';renderEquip();};
 for(const k of ks){const E=ENG.EQUIP[k],L=ENG.equipLevel(S,k),m=ENG.MISSIONS.find(x=>x.id===k),r=TEAM.row(E.icon,E.name,k==='cash'?(L?`Vide l’accueil et l’épicerie, puis porte l’argent au bureau · une tournée toutes les ${Math.round(ENG.cashRest(L))} s environ`:'Billets de l’accueil et de l’épicerie · pas encore installé'):L?`${m.label} · travaille ${Math.round(ENG.equipDuty(L)*100)} % du temps · ${ENG.equipCap(L)} objets par tour`:`${m.label} · pas encore installé`);
  r.append(TEAM.upgradeBar([{icon:'🏭',label:'Niveau',level:L,price:ENG.equipPrice(S,k),why:'',afford:S.money>=ENG.equipPrice(S,k),money:S.money,priceAt:n=>Math.round(E.base*ENG.EQUIP_GROWTH**(L+n)),onclick:()=>{hireDirect('equip',k);after();},onmax:n=>{for(let i=0;i<n;i++)if(!hireDirect('equip',k))break;after();}}]));list.append(r);}}
$('usine').addEventListener('click',()=>{$('equippanel').hidden=!$('equippanel').hidden;$('teampanel').hidden=$('handspanel').hidden=$('reviewspanel').hidden=$('gestionpanel').hidden=true;equipKey='';renderEquip();});$('equipclose').addEventListener('click',()=>{$('equippanel').hidden=true;});
$('team').addEventListener('click',()=>{$('teampanel').hidden=!$('teampanel').hidden;$('equippanel').hidden=true;$('handspanel').hidden=$('reviewspanel').hidden=$('gestionpanel').hidden=true;scene.setShowMissions(!$('teampanel').hidden);teamKey='';renderTeam();});$('teamclose').addEventListener('click',()=>{$('teampanel').hidden=true;scene.setShowMissions(false);});
// Hands panel: empty the stack in one tap, and choose which kinds of goods the player picks up while walking.
const PICK_ICON={potato:'🥔',raw:'🥩',fries:'🍟',steak:'🍖',ph:'⚗️',towel:'🧖',paper:'🧻',dough:'🍞',bread:'🥖',ice:'🍦',drink:'🥤',cream:'🧴',gas:'🔥',souv:'🧲',chlor:'🧪',trash:'🗑️'};
function renderPicks(){const box=$('picks');box.textContent='';const pick=me().pick??{};let off=0;
 for(const k of PICKABLE){const on=pick[k]!==false;if(!on)off++;const b=document.createElement('button');b.type='button';b.setAttribute('aria-pressed',on);b.title=(on?'Ne plus ramasser : ':'Ramasser : ')+ITEMS[k].name;b.innerHTML=`${PICK_ICON[k]}<small></small>`;b.querySelector('small').textContent=ITEMS[k].name;b.onclick=()=>{doPick(k,!on);renderPicks();};box.append(b);}
 $('hands').classList.toggle('filtered',off>0);$('hands').textContent=off===PICKABLE.length?'✋ Rien':off?'✋ Filtre':phone.matches?'✋':'✋ Mains';}
const labels=()=>{$('gestion').textContent=phone.matches?'📊':'📊 Gestion';$('reviews').textContent=phone.matches?'📖':'📖 Avis';$('team').textContent=phone.matches?'🤖':'🤖 Équipe';$('usine').textContent=phone.matches?'🏭':'🏭 Équipements';for(const [id,t] of [['gestion','Gestion'],['reviews','Avis'],['team','Équipe'],['usine','Équipements']])$(id).setAttribute('aria-label',t);renderPicks();};
$('hands').addEventListener('click',()=>{$('handspanel').hidden=!$('handspanel').hidden;$('teampanel').hidden=$('reviewspanel').hidden=$('gestionpanel').hidden=true;scene.setShowMissions(false);renderPicks();});$('handsclose').addEventListener('click',()=>$('handspanel').hidden=true);
$('empty').addEventListener('click',doEmpty);$('pickall').addEventListener('click',()=>{doPick('all');renderPicks();});$('picknone').addEventListener('click',()=>{doPick('none');renderPicks();});
labels();phone.addEventListener?.('change',labels);
// Management panel: prices and seasons, bookings, classification. Every player may use it; a guest asks the host and applies the same
// change to its copy at once.
const direct=(a,k,n)=>{if(guest())room.send({t:'manage',a,k,n});return manage(state,a,k,n);};
let gTab='prices',gKey='';const GTABS=[['prices','💶 Tarifs'],['book','📅 Réserv.'],['aqua','🏊 Aqua'],['rent','🏠 Locatifs'],['res','🔌 Réseaux'],['stars','⭐ Étoiles']];
const gel=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;};
function gbtn(label,fn,ok=true){const b=gel('button','',label);b.type='button';b.disabled=!ok;b.onclick=()=>{fn();gKey='';renderGestion();};return b;}
function grow(title,sub,buttons,cls=''){const r=gel('div','grow '+cls),l=gel('div'),b=gel('b','',title);l.append(b);if(sub){const m=gel('small','',sub);l.append(m);}const bs=gel('div','btns');bs.append(...buttons);r.append(l,bs);return r;}
function renderGestion(){const s=state,P=s.pricing,key=JSON.stringify([gTab,P,s.promo,s.stars,s.inspect,s.day,Math.floor(s.money),s.bookings.length,s.rep>=3,Math.floor(s.rep*2),s.aqua.occ,s.aqua.day,s.aqua.spa.towels,s.aqua.bar,s.helpers.length,s.rent,s.owners,s.debt,Math.round(s.power.load),s.water.tank.toFixed(2),!!s.water.leak,s.water.ban,s.water.drought]);if(key===gKey)return;gKey=key;
 const tabs=$('gtabs');tabs.textContent='';for(const [id,label] of GTABS){const b=gel('button','',label);b.type='button';b.setAttribute('aria-pressed',gTab===id);b.onclick=()=>{gTab=id;gKey='';renderGestion();};tabs.append(b);}
 const body=$('gbody');body.textContent='';const sea=seasonOf(s);
 if(gTab==='prices'){const info=gel('p','',`${SEASONS[sea].name} · demande ×${SEASONS[sea].demand} · classement ${STAR_NAMES[s.stars-1]} (tarifs ×${[1,1.08,1.2,1.38,1.6][s.stars-1]})`);body.append(info);
  const step=(k,d)=>direct('price',k,(P[k]??1)+d);
  for(const k of Object.keys(KINDS)){if(!pitchCount(s,k))continue;body.append(grow(`${KINDS[k].icon} ${KINDS[k].name}`,`${nightPrice(s,k)} $ la nuit · demande ×${demandMul(s,k).toFixed(2)}`,[gbtn('−5 %',()=>step(k,-.05),P[k]>.6),gbtn(`×${P[k].toFixed(2)}`,()=>{}),gbtn('+5 %',()=>step(k,.05),P[k]<1.8)]));}
  for(const [k,name] of [['low','Basse saison'],['high','Haute saison']])body.append(grow(name,sea===k?'saison en cours':'',[gbtn('−5 %',()=>step(k,-.05),P[k]>.6),gbtn(`×${P[k].toFixed(2)}`,()=>{}),gbtn('+5 %',()=>step(k,.05),P[k]<1.8)],sea===k?'now':''));
  body.append(grow('📣 Promotion de dernière minute',s.promo>0?`en cours : −20 % encore ${s.promo} jour${s.promo>1?'s':''}`:'−20 % pendant 2 jours · 30 $',[gbtn('Lancer',()=>direct('promo'),s.promo<=0&&s.money>=30)]));}
 else if(gTab==='book'){body.append(gel('p','',`Surréservation autorisée : ${P.overbook} % de plus que les emplacements libres. Plus d'argent… et des campeurs furieux quand tout est plein.`));
  body.append(grow('Surréservation',`${P.overbook} %`,[gbtn('−5',()=>direct('overbook',null,P.overbook-5),P.overbook>0),gbtn('+5',()=>direct('overbook',null,P.overbook+5),P.overbook<40)]));
  for(let d=0;d<5;d++){const f=forecast(s,d),r=gel('div','gday'),when=gel('b','',d===0?'Aujourd’hui':d===1?'Demain':`Dans ${d} jours`),mid=gel('div'),bar=gel('div','gbar'),fill=gel('i');fill.style.width=Math.min(100,100*f.occupied/Math.max(1,f.capacity))+'%';if(f.occupied>f.capacity)fill.style.background='#e8483a';bar.append(fill);
   const txt=gel('small','',`${Object.keys(KINDS).filter(k=>f.byKind[k]).map(k=>`${KINDS[k].icon}${f.byKind[k]}`).join(' ')||'aucune arrivée prévue'}${d===0?` · ${f.left} à venir`:''}`);mid.append(bar,txt);r.append(when,mid,gel('b','',`${f.occupied}/${f.capacity}`));body.append(r);}}
 else if(gTab==='aqua'){if(!s.unlocked.pool){body.append(gel('p','','Achetez la piscine pour ouvrir le centre aquatique.'));return;}
  const A=s.aqua,g=guardedBasins(s),issue=waterIssue(s);body.append(gel('p','',`Maîtres-nageurs en poste : ${guardCount(s)} (chacun surveille 2 bassins ; le directeur sur la chaise en surveille un de plus). Un bassin sans surveillant est fermé.`));
  body.append(gel('p','',issue?`⚠️ ${WATER_TEXT[issue]}`:`💧 Eau en ordre · chlore ${Math.round(s.pool.chlor*100)} %${s.unlocked.tech?` · pH ${A.ph.toFixed(2)} · filtre ${Math.round(A.filter*100)} % · ${Math.round(14+A.temp*16)}°`:''}`));
  for(const id of BASIN_ORDER){if(!s.unlocked[id])continue;const occ=A.occ[id]??0,B=BASINS[id];body.append(grow(`${B.icon} ${B.name}`,g.has(id)?`ouvert · ${occ}/${B.cap} baigneurs`:'fermé : pas de maître-nageur',[],g.has(id)?'':'now'));}
  body.append(grow('🎟️ Entrées à la journée',`${A.day.quota?`${A.day.count}/${A.day.quota} visiteurs aujourd’hui`:'désactivées'} · ${A.day.price} $ l’entrée`,[gbtn('−1 $',()=>direct('daypass','price',A.day.price-1),A.day.price>2),gbtn('+1 $',()=>direct('daypass','price',A.day.price+1),A.day.price<25)]));
  body.append(grow('Quota de visiteurs',`${A.day.quota} par jour (13 h à 18 h) : plus d’argent, mais des bassins bondés`,[gbtn('−5',()=>direct('daypass','quota',A.day.quota-5),A.day.quota>0),gbtn('+5',()=>direct('daypass','quota',A.day.quota+5),A.day.quota<40)]));
  body.append(gel('p','',`Transats : ${loungeCount(s)} · bar de plage : ${s.unlocked.beachbar?`${A.bar.drink} boissons, ${A.bar.ice} glaces (max ${barCap(s)})`:'à construire'} · spa : ${s.unlocked.spa?`${A.spa.towels} serviettes propres`:'à construire'}`));}
 else if(gTab==='res'){const W=s.water,P=s.power,load=powerLoad(s),cap=powerCap(s);
  const bar=(f,txt,col)=>{const r=gel('div','gday'),b=gel('div','gbar'),i=gel('i');i.style.width=Math.min(100,100*f)+'%';if(col)i.style.background=col;b.append(i);r.append(gel('b','',txt),b);return r;};
  body.append(gel('p','',`Chaque caravane, locatif, machine, bassin chauffé, spa et lumière de nuit consomme de la puissance. Au-delà de la capacité, le disjoncteur saute. Transformateur niv. ${s.levels.transfo??0} · panneaux solaires niv. ${s.levels.solar??0} (+7 kW chacun, de jour).`));
  body.append(bar(load/cap,`⚡ ${Math.round(load)}/${Math.round(cap)} kW`,load>cap?'#e8483a':load>cap*.85?'#f0a830':''));
  if(s.unlocked.borehole){body.append(bar(W.tank/tankCap(s),`💧 ${Math.round(100*W.tank/tankCap(s))} % du château d’eau`,W.tank<.15?'#e8483a':W.tank<.4?'#f0a830':'#43b5e8'));}else body.append(gel('p','','Eau du réseau, payée à l’unité. Un forage avec château d’eau coûte à l’achat, mais l’eau devient bien moins chère.'));
  body.append(grow('☀️ Sécheresse',W.drought>0?`arrêté préfectoral : encore ${W.drought} jour${W.drought>1?'s':''} (eau ×2, pompe lente)`:'aucune pour l’instant',[]));
  body.append(grow('🚰 Restrictions d’eau',W.ban?'actives : consommation −40 %, des campeurs râlent':'désactivées',[gbtn(W.ban?'Lever':'Activer',()=>direct('restrict'))]));
  body.append(grow('💧 Fuite',W.leak?(W.leak.found?'repérée : allez la boucher':'quelque part dans le camping : suivez les flaques !'):'aucune',[]));
  body.append(gel('p','',`Consommation depuis la dernière facture : ${Math.round(P.kwh*.01*(1-.15*(s.levels.solar??0)))} $ d’électricité, ${Math.round(W.units*(s.unlocked.borehole?8:40)*(W.drought>0?2:1))} $ d’eau.`));}
 else if(gTab==='rent'){if(!s.unlocked.mobil){body.append(gel('p','','Achetez le « Quartier des locatifs » pour accueillir mobil-homes, lodges et cabanes.'));return;}
  body.append(gel('p','',`${s.rent.filter(r=>r.tier).length}/${s.rent.length} locatifs. Neufs : cases au sol dans le quartier. D’occasion : −40 %, mais état 55 %. Chaque séjour use le locatif ; en dessous de 40 %, les pannes se multiplient.`));
  s.rent.forEach((R,n)=>{if(!R.tier)return;const busy=s.pitches[RENTAL_PITCH[n]].by!=null,T=TIERS[R.tier];body.append(grow(`${T.icon} ${T.name}`,`état ${Math.round(R.cond)} %${R.broken?` · 🔧 ${R.broken}`:''} · ${nightPrice(s,'mobil',RENTAL_PITCH[n])} $ la nuit${busy?' · occupé':''}`,[gbtn(`Rénover ${renovateCost(R)} $`,()=>direct('renovate',null,n),R.cond<100&&s.money>=renovateCost(R)),gbtn(`Revendre ${resaleValue(R)} $`,()=>direct('sell',null,n),!busy)]));});
  if(true)body.append(grow('Acheter d’occasion',`${s.rent.length-s.rent.filter(r=>r.tier).length} place(s) libre(s)`,TIER_ORDER.map(k=>gbtn(`${TIERS[k].icon} ${Math.round(TIERS[k].price*.6)} $`,()=>direct('buyused',k),s.money>=Math.round(TIERS[k].price*.6)))));
  if(ownerCount(s)){body.append(gel('b','','🏡 Propriétaires à l’année'));s.owners.forEach((o,i)=>{if(i>=ownerCount(s))return;body.append(grow(o.on?`Parcelle ${i+1} · humeur ${Math.round(o.mood)} %`:`Parcelle ${i+1} · libre`,o.on?`loyer ${Math.round(28*[1,1.08,1.2,1.38,1.6][s.stars-1])} $ par nuit${o.sublet?' · sous-location (+40 % de la recette, plus de bruit)':''}`:'un nouveau propriétaire arrive bientôt',o.on?[gbtn(o.sublet?'Fin sous-loc.':'Sous-louer',()=>direct('sublet',null,i))]:[]));});}}
 else{const ready=starsReady(s),I=s.inspect;body.append(gel('p','',`Votre camping : ${STAR_NAMES[s.stars-1]}. Une inspection (${INSPECT_FEE} $) ouvre l’étoile suivante si tous ses critères sont remplis le lendemain matin, pendant que l’inspecteur fait sa visite (${INSPECT_LEN} s).`));
  const status=I.state==='asked'?'Inspection prévue demain matin.':I.state==='on'?'L’inspecteur est en visite !':ready>s.stars?`Prêt pour ${STAR_NAMES[ready-1]}.`:'Critères de l’étoile suivante pas encore remplis.';
  body.append(grow('📋 Demander l’inspection',status,[gbtn(`${INSPECT_FEE} $`,()=>direct('classify'),I.state==='idle'&&s.day>=I.next&&s.money>=INSPECT_FEE&&ready>s.stars)]));
  for(let k=s.stars+1;k<=5;k++){body.append(gel('b','',`${STAR_NAMES[k-1]}`));for(const r of STAR_RULES.filter(r=>r.star===k)){const ok=r.ok(s);body.append(gel('div','rule '+(ok?'ok':'no'),`${ok?'✔':'○'} ${r.label}`));}}
  if(s.stars>=5)body.append(gel('p','','Cinq étoiles : le camping est classé au plus haut niveau. Bravo, directeur !'));}}
$('gestion').addEventListener('click',()=>{$('gestionpanel').hidden=!$('gestionpanel').hidden;$('teampanel').hidden=$('handspanel').hidden=$('reviewspanel').hidden=$('multipanel').hidden=true;scene.setShowMissions(false);gKey='';renderGestion();});$('gestionclose').addEventListener('click',()=>$('gestionpanel').hidden=true);
mountDiag({after:$('gestion'),read:()=>({...campingDiag(state,ENG),gov:state.gov?.cx,aid:state.aid}),onOpen:()=>scene.setShowMissions(false)});
const COMEX=mountComex({panel:$('teampanel'),id:ID});
const BILAN=mountBilan({after:$('gestion'),id:ID,read:()=>state,onOpen:()=>scene.setShowMissions(false)});
mountBizExpand({after:$('bilan'),id:ID,read:()=>state,onOpen:()=>scene.setShowMissions(false)});
mountRivals({id:ID,read:()=>state,onOpen:()=>scene.setShowMissions(false)});
mountBizIdeas({id:ID,read:()=>state,diag:()=>campingDiag(state,ENG),load:h=>ENG.workload(h),onOpen:()=>scene.setShowMissions(false)});
// Guest book: the latest reviews left by campers when they leave.
let reviewKey='';function renderReviews(){const s=state,key=JSON.stringify(s.reviews.slice(0,3))+s.reviews.length;if(key===reviewKey)return;reviewKey=key;const list=$('reviewlist');list.textContent='';
 $('reviewsum').textContent=s.reviews.length?`Note moyenne du camping : ★ ${s.rep.toFixed(1)} sur 5 · ${s.reviews.length} dernier${s.reviews.length>1?'s':''} avis`:'Pas encore d’avis : ils arrivent quand les premiers campeurs repartent.';
 for(const r of s.reviews){const d=document.createElement('div');d.className='rev'+(r.stars<=2?' bad':'');const st=document.createElement('b');st.textContent='★'.repeat(r.stars)+'☆'.repeat(5-r.stars);const tx=document.createElement('span');tx.textContent='« '+r.text+' »';const w=document.createElement('small');w.textContent=` ${r.icon} ${r.who} · jour ${r.day}`;d.append(st,tx,document.createElement('br'),w);list.append(d);}}
$('reviews').addEventListener('click',()=>{$('reviewspanel').hidden=!$('reviewspanel').hidden;$('teampanel').hidden=$('handspanel').hidden=$('gestionpanel').hidden=true;scene.setShowMissions(false);reviewKey='';renderReviews();});$('reviewsclose').addEventListener('click',()=>$('reviewspanel').hidden=true);
let last=performance.now(),saveAt=0,hudAt=0,holdAt=0,meAt=-1e9;
const save=()=>{if(guest())return;try{localStorage.setItem(KEY,JSON.stringify(state));}catch{}};
function frame(now){const dt=Math.max(0,Math.min(.1,(now-last)/1000));last=now;
 // A guest moves its own character and lets the copy of the host's game run on between two refreshes.
 room.frame(dt,now);if(now-holdAt>500){holdAt=now;syncMoney(state,ID);}
 scene.update(state.pace===0?0:dt);
 if(now-hudAt>150){hudAt=now;COMEX.draw();const s=state;$('money').textContent=fmtM(s.money);if(now-meAt>1000){meAt=now;$('me').textContent=fmtM(myMoney());}$('cashwait').textContent=fmtM(s.piles[0]+s.piles[1]);$('pitches').textContent=occupied(s)+'/'+openPitches(s);
  $('traffic').textContent='×'+traffic(s).toFixed(1);$('rep').textContent='★ '+s.rep.toFixed(1);const m=avgMood(s);$('mood').textContent=m==null?'—':Math.round(m)+' %';const f=m==null?0:m/100;$('gauge').style.width=(f*100)+'%';$('gauge').style.background=f>.6?'#4fbf5a':f>.35?'#f0a830':'#e8483a';
  $('lost').textContent=s.lost+(s.lost>1?' partis':' parti');$('hint').textContent=hintOf(s,hint());$('hint').hidden=!$('hint').textContent;$('team').hidden=false;hud2();if(room.net)room.renderMulti();if(!$('equippanel').hidden)renderEquip();if(!$('teampanel').hidden&&document.activeElement?.tagName!=='SELECT'){renderTeam();TEAM.updateLoads($('teamlist'),state.helpers.map(h=>({id:h.id,load:ENG.workload(h),note:h.loop==='rest'?'💤 en pause':h.charging?'🔋 en charge':'mesure en cours…'})));}if(!$('reviewspanel').hidden)renderReviews();if(!$('gestionpanel').hidden)renderGestion();}
 if(now-saveAt>3000){saveAt=now;save();}requestAnimationFrame(frame);}
// Clock, bills, current event and the report of the quarter or the year that just ended.
function hud2(){const s=state,h=hourOf(s)%24,hh=Math.floor(h),mm=Math.floor((h-hh)*6)*10;$('clock').textContent=`${isDay(s)?(phone.matches?'':'🕐 '):'🌙 '}${hh}:${String(mm).padStart(2,'0')}`;$('day').textContent=`Épisode ${s.day} · ${SEASONS[seasonOf(s)].name.toLowerCase()}${isDay(s)?'':' · nuit'}`;document.querySelector('.brand small').textContent=`Camping du Paradis ${STAR_NAMES[s.stars-1]} · alpha`;
 const nb=s.bills.length,late=s.bills.some(b=>b.late);$('billchip').hidden=!nb;$('billchip').classList.toggle('late',late);$('bills').textContent=`🧾 ${fmtM(billsDue(s))}${late?' ⚠️':''}`;
 const ev=s.event,ins=s.inspect.state==='on',ctl=s.aqua.ctrl.t>0,dr=s.water.drought>0;$('event').hidden=!ev&&!ins&&!ctl&&!dr;if(!ev&&!ins&&!ctl&&dr)$('event').textContent=`☀️ Sécheresse : encore ${s.water.drought} jour${s.water.drought>1?'s':''} (voir Gestion > Réseaux)`;else if(ctl)$('event').textContent=`🧪 Contrôle sanitaire de l’eau : ${Math.ceil(s.aqua.ctrl.t)} s`;else if(ins)$('event').textContent=`🧑‍⚕️ Inspection en cours : ${Math.ceil(s.inspect.t)} s — gardez tout propre !`;else if(ev)$('event').textContent=ev.label;
 BILAN.report($('report'),s);}
const fmt=v=>fmtM(v);void fmt;void starsOf;void PATIENCE;
// Two taps to restart (no browser dialog, which embedded pages cannot show).
const resetLabel=()=>phone.matches?'↺':'↺ Recommencer';$('reset').textContent=resetLabel();phone.addEventListener?.('change',()=>{if(!armed)$('reset').textContent=resetLabel();});
let armed=0;$('reset').addEventListener('click',()=>{const b=$('reset');if(performance.now()-armed>3000){armed=performance.now();b.textContent=phone.matches?'Encore ?':'Touchez encore pour recommencer';setTimeout(()=>{if(performance.now()-armed>=2900){armed=0;b.textContent=resetLabel();}},3000);return;}armed=0;b.textContent=resetLabel();if(room.net){room.reset();return;}state=createCamping();scene.reset();try{localStorage.removeItem(KEY);}catch{}});
$('multi').addEventListener('click',()=>{$('multipanel').hidden=!$('multipanel').hidden;$('teampanel').hidden=$('handspanel').hidden=$('reviewspanel').hidden=true;scene.setShowMissions(false);});$('multiclose').addEventListener('click',()=>$('multipanel').hidden=true);
for(const id of ['gestion','reviews','hands','team'])$(id).addEventListener('click',()=>$('multipanel').hidden=true);
addEventListener('pagehide',()=>{syncMoney(state,ID);save();leave(ID);});
window.__camping={get state(){return state},get net(){return room.net},room,scene,step:(dt,i)=>stepCamping(state,dt,i)};
if(FIRST)room.resume();else{$('multi').hidden=true;}startBackground(ID);mountOwn({chip:$('me').closest('.chip')});if(!FIRST){document.title=labelOf(ID)+' — MarketFront';const b=document.querySelector('.brand');if(b)b.firstChild.textContent=labelOf(ID).toUpperCase();}requestAnimationFrame(frame);

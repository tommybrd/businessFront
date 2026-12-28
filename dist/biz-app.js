import {hintOf} from './path.js';
import {mountComex} from './comex-ui.js';
import {DIAG_CSS,DIAG_ICON,drawDiag} from './diag-ui.js';
import './mobile.js';
import {pageId,keyOf,labelOf} from './instances.js';
import {mountBizIdeas} from './ideas-ui.js';
import {startBackground} from './background.js';
import {createBizScene} from './biz-scene.js';
import {mountCompanies} from './companies.js';
import {syncMoney,leave} from './holding.js';
import {rate,play} from './speed.js';
import {AUTO_NAMES,UPG} from './biz-core.js';
import * as TEAM from './team-ui.js';
import {num as fmtN} from './money.js';
import {mountBilan} from './bilan-ui.js';
import {mountBizExpand} from './expand-ui.js';
import {mountRivals} from './rivals-ui.js';
import {makeCards} from './biz-cards.js';
import {makeTileBuyer} from './biz-tiles.js';
// The page of a desk business (SaaS, YouTuber): HUD, the director's controls, the "Équipe" and company panels, the report of each quarter and year and the local save.
// Everything business-specific comes from `game` (its engine's GAME object) and `decor` (its scene's furniture).
const CSS=`html,body{margin:0;height:100%;overflow:hidden;font-family:Inter,ui-sans-serif,system-ui,-apple-system,sans-serif;-webkit-user-select:none;user-select:none}
button,select,a{touch-action:manipulation;-webkit-tap-highlight-color:transparent}.panel{-webkit-overflow-scrolling:touch;overscroll-behavior:contain}
canvas{position:fixed;inset:0;width:100%;height:100%;display:block;touch-action:none}
.hud{position:fixed;top:max(12px,env(safe-area-inset-top));right:max(12px,env(safe-area-inset-right));display:flex;flex-wrap:wrap;justify-content:flex-end;max-width:calc(100vw - 24px);gap:8px;z-index:2}
.chip{background:#ffffffe8;color:#26343f;border-radius:14px;padding:7px 13px;font-weight:900;font-size:20px;box-shadow:0 3px 0 #0002}.chip small{display:block;font-size:10px;font-weight:700;color:#6b7a84}
.gauge{height:7px;border-radius:4px;background:#e3e8eb;margin-top:4px;overflow:hidden}.gauge i{display:block;height:100%;width:0;border-radius:4px;background:#4fbf5a;transition:width .3s}
.brand{position:fixed;top:max(12px,env(safe-area-inset-top));left:max(12px,env(safe-area-inset-left));z-index:2;background:#ffffffe8;color:#26343f;border-radius:14px;padding:7px 12px;font-weight:900;font-size:13px;letter-spacing:.3px;max-width:200px;box-shadow:0 3px 0 #0002}.brand small{display:block;font-size:10px;font-weight:700;color:#6b7a84}
#hint{position:fixed;left:50%;bottom:max(76px,calc(env(safe-area-inset-bottom) + 76px));transform:translateX(-50%);background:#26343fdd;color:#fff;padding:10px 16px;border-radius:12px;font-weight:700;font-size:15px;max-width:min(calc(100vw - 24px),560px);text-align:center;z-index:2;pointer-events:none}
#reset{position:fixed;left:max(12px,env(safe-area-inset-left));bottom:max(18px,env(safe-area-inset-bottom));z-index:3;border:0;border-radius:12px;background:#ffffffd0;padding:8px 10px;font:inherit;font-size:12px;font-weight:700;color:#26343f;cursor:pointer}
#dock{position:fixed;right:max(12px,env(safe-area-inset-right));bottom:max(18px,env(safe-area-inset-bottom));z-index:3;display:flex;gap:8px}
#dock button{border:0;border-radius:12px;background:#ffffffe8;padding:9px 13px;font:inherit;font-size:14px;font-weight:800;color:#26343f;cursor:pointer;box-shadow:0 3px 0 #0002}
.panel{position:fixed;right:max(12px,env(safe-area-inset-right));bottom:max(64px,calc(env(safe-area-inset-bottom) + 64px));z-index:5;width:min(360px,calc(100vw - 24px));max-height:min(70vh,560px);overflow:auto;background:#fffffff5;color:#26343f;border-radius:16px;box-shadow:0 8px 30px #0004;padding:12px 14px;box-sizing:border-box}
.panel header{display:flex;justify-content:space-between;align-items:center;font-size:16px}.panel header button{border:0;background:#eef2f4;border-radius:8px;width:30px;height:30px;font-size:14px;cursor:pointer}.panel p{margin:6px 0 10px;font-size:12.5px;color:#5b6a73}
.worker{display:grid;grid-template-columns:32px 1fr;gap:4px 10px;align-items:center;padding:8px 0;border-top:1px solid #e3e8eb}.worker .ico{grid-row:span 2;font-size:22px;text-align:center}.worker b{font-size:14px}.worker small{color:#6b7a84;font-weight:700}
.worker .own{grid-column:2}.own .card2{display:grid;grid-template-columns:1fr;border:0;padding:0}.own .card2>.ico{display:none}.worker:has(.own)>.ico{align-self:start}
.worker .fire{grid-column:2;justify-self:start;border:0;border-radius:8px;background:#fbe3e0;color:#a1281c;font:inherit;font-size:12.5px;font-weight:800;padding:5px 10px;cursor:pointer}
.worker select{grid-column:2;width:100%;font:inherit;font-size:14px;padding:6px 8px;border-radius:9px;border:1.5px solid #d3dbe0;background:#fff;color:#26343f}
#hirebar{display:grid;gap:8px;margin-top:12px;padding-top:12px;border-top:2px solid #e3e8eb}#hirebar .hire{border:0;border-radius:11px;background:#2f9e4f;color:#fff;font:inherit;font-size:14.5px;font-weight:800;padding:10px 12px;cursor:pointer;text-align:left}#hirebar .hire:disabled{background:#9db8a5;cursor:not-allowed}#hirebar .hire small{display:block;font-weight:700;opacity:.85}
.grow{display:grid;grid-template-columns:1fr auto;gap:4px 10px;align-items:center;padding:8px 0;border-top:1px solid #e3e8eb;font-size:13.5px}.grow b{font-size:14px}.grow small{display:block;color:#6b7a84;font-weight:700}
.grow button{border:0;background:#2b6fd6;color:#fff;border-radius:9px;padding:8px 12px;font:inherit;font-size:13px;font-weight:800;cursor:pointer}.grow button:disabled{background:#eef2f4;color:#8a98a1;cursor:not-allowed}.grow.max button{background:#effaf1;color:#2f9e4f}
.grp{margin:14px 0 2px;font-size:12px;font-weight:900;letter-spacing:.4px;text-transform:uppercase;color:#6b7a84}.grow .stop{margin-top:6px;background:#fbe3e0;color:#a1281c}.grow .maxbuy{margin-top:6px;background:#fff1d6;color:#8a5a00}.grow.owned b{color:#2f9e4f}
${DIAG_CSS}
.lvbar{height:6px;border-radius:3px;background:#e3e8eb;margin-top:4px;overflow:hidden}.lvbar i{display:block;height:100%;background:#2b6fd6;border-radius:3px}
#report{position:fixed;left:50%;bottom:max(76px,calc(env(safe-area-inset-bottom) + 76px));transform:translateX(-50%);z-index:6;width:max-content;max-width:calc(100vw - 24px);box-sizing:border-box;background:#fffffff5;color:#26343f;border-radius:18px;box-shadow:0 10px 36px #0005;padding:14px 20px;text-align:center}
#report h2{margin:0 0 8px;font-size:20px}#report dl{display:grid;grid-template-columns:auto auto;gap:4px 18px;margin:0;text-align:left;font-size:14px}#report dt{color:#6b7a84;font-weight:700}#report dd{margin:0;font-weight:900;text-align:right}
#stick{position:fixed;width:110px;height:110px;margin:-55px 0 0 -55px;border-radius:50%;background:#ffffff40;border:3px solid #ffffff90;z-index:4;pointer-events:none}#knob{position:absolute;left:50%;top:50%;width:46px;height:46px;border-radius:50%;background:#ffffffd8;transform:translate(-50%,-50%)}
#teampanel:focus-visible,.panel select:focus-visible,.panel button:focus-visible{outline:3px solid #e8483a;outline-offset:2px}
@media(max-width:600px){#dock.many span{display:none}#dock.many button{flex:1;padding:12px 4px;font-size:19px}.brand{display:none}.hud{top:max(6px,env(safe-area-inset-top));left:max(6px,env(safe-area-inset-left));right:max(6px,env(safe-area-inset-right));max-width:none;gap:5px;justify-content:stretch}.chip{flex:1 1 30%;box-sizing:border-box;min-width:0;font-size:17px;padding:5px 8px;border-radius:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.chip small{font-size:10px;overflow:hidden;text-overflow:ellipsis}#hint{max-width:calc(100vw - 24px);bottom:max(84px,calc(env(safe-area-inset-bottom) + 84px));font-size:13.5px;padding:8px 12px}#dock{left:max(8px,env(safe-area-inset-left));right:max(8px,env(safe-area-inset-right));bottom:max(10px,env(safe-area-inset-bottom));justify-content:flex-end}#dock button{padding:12px 12px;font-size:14px;min-height:44px;box-sizing:border-box}#reset{bottom:auto;top:auto;left:max(8px,env(safe-area-inset-left));bottom:max(64px,calc(env(safe-area-inset-bottom) + 64px));padding:8px 10px}.panel{left:max(8px,env(safe-area-inset-left));right:max(8px,env(safe-area-inset-right));width:auto;bottom:max(66px,calc(env(safe-area-inset-bottom) + 66px));max-height:calc(100dvh - 200px)}.worker select,.grow button{min-height:40px}#report{bottom:max(130px,calc(env(safe-area-inset-bottom) + 130px));width:calc(100vw - 24px)}}
@media(max-height:500px){.brand{display:none}.chip{font-size:15px;padding:4px 9px;border-radius:11px}.chip small{font-size:9px}.hud{top:max(6px,env(safe-area-inset-top))}#hint{bottom:max(56px,calc(env(safe-area-inset-bottom) + 56px));font-size:12.5px;padding:6px 10px;max-width:min(calc(100vw - 24px),460px)}#dock{bottom:max(8px,env(safe-area-inset-bottom))}#dock button{padding:8px 11px;font-size:13px}#reset{bottom:max(8px,env(safe-area-inset-bottom));padding:6px 8px}.panel{bottom:max(52px,calc(env(safe-area-inset-bottom) + 52px));top:max(54px,calc(env(safe-area-inset-top) + 54px));max-height:none;width:min(380px,calc(100vw - 24px))}#report{bottom:max(56px,calc(env(safe-area-inset-bottom) + 56px));padding:8px 14px}#report h2{font-size:16px;margin-bottom:4px}#report dl{font-size:12.5px;gap:2px 14px}}`;
const el=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e;};
export function startBiz(game,decor){{const id=pageId(game.id);game={...game,kind:game.id,id,key:keyOf(id),name:id===game.id?game.name:labelOf(id)};}
 document.body.classList.add('biz');document.title=game.name+' — alpha';const st=el('style');st.textContent=CSS+`html,body{background:${game.bg}}`;document.head.append(st);
 const canvas=document.getElementById('arcade'),phone=matchMedia('(max-width:600px)'),$=id=>document.getElementById(id);
 const root=el('div');document.body.append(root);
 const fmt=v=>fmtN(v);
 root.innerHTML=`<div class="brand">${game.name.toUpperCase()}<small>${game.tagline} · alpha · ZQSD / doigt</small></div>
 <div class="hud" id="hud"><div class="chip money" title="Caisse de cette entreprise (l’argent du groupe est au QG)"><small>Caisse</small><b id="money">0 €</b></div><div class="chip growth" id="growth"><small>Croissance</small><b>à venir</b></div><div class="chip" title="Une journée dure 90 secondes"><small id="daylabel">Jour 1</small><div class="gauge"><i id="daygauge"></i></div></div></div>
 <div id="hint" hidden></div><button id="reset">↺ Recommencer</button><div id="report" hidden aria-live="polite"></div>
 <div id="dock">${(game.panels??[]).map(p=>`<button id="b-${p.id}" title="${p.title}">${p.icon}<span> ${p.label}</span></button>`).join('')}<button id="up">${game.upgradesTitle.split(' ')[0]}<span> ${game.upgradesTitle.split(' ').slice(1).join(' ')}</span></button>${game.diagnostics?`<button id="diag" title="Diagnostic" aria-label="Diagnostic">${DIAG_ICON}<span> Diagnostic</span></button>`:''}<button id="team" title="${game.team?.title??'Équipe'}">🤖<span> Équipe</span></button></div>
 ${(game.panels??[]).map(p=>`<section id="p-${p.id}" class="panel" hidden aria-label="${p.title}"><header><b>${p.icon} ${p.title}</b><button aria-label="Fermer">✕</button></header><p>${p.help??''}</p><div class="cards"></div></section>`).join('')}
 <section id="teampanel" class="panel" hidden aria-label="${game.team?.title??'Mon équipe'}"><header><b>🤖 ${game.team?.title??'Mon équipe'}</b><button id="teamclose" aria-label="Fermer">✕</button></header><p>${game.team?game.team.help+' ':''}Pas de limite d’effectif. 📊 La barre de charge montre la part du temps où chaque robot travaille vraiment : en dessous de 35 % il est sous-utilisé, au-dessus de 85 % il est saturé. 🧠 Dans la liste de missions, « Autonome » laisse le robot choisir seul le poste où l’on manque de bras (gratuit, pour tous les robots). Vous pouvez aussi toucher un robot dans la scène.</p><div id="teamtop"></div><div id="teamlist"></div><div id="hirebar"></div></section>
 <section id="uppanel" class="panel" hidden aria-label="${game.upgradesTitle}"><header><b>${game.upgradesTitle}</b><button id="upclose" aria-label="Fermer">✕</button></header><p>${game.upgradesHelp}</p><div id="uplist"></div></section>
 <section id="diagpanel" class="panel" hidden aria-label="Diagnostic"><header><b>${DIAG_ICON} Diagnostic : le stock à vendre</b><button id="diagclose" aria-label="Fermer">✕</button></header><div id="diagbody"></div></section>
 <div id="stick" hidden><div id="knob"></div></div>`;
 let state;try{const raw=localStorage.getItem(game.key);state=raw?game.load(JSON.parse(raw)):game.create();}catch{state=game.create();}
 const scene=createBizScene(canvas,game,()=>state,decor);
 const dock=$('dock');mountCompanies(game.id,dock);
 // ---- Controls: keyboard and touch stick, turned from screen directions to ground directions (the camera looks from the front right) ----
 const keys=new Set(),stick={x:0,z:0,active:false,ox:0,oy:0,id:null},DIRS={z:[0,-1],w:[0,-1],arrowup:[0,-1],s:[0,1],arrowdown:[0,1],q:[-1,0],a:[-1,0],arrowleft:[-1,0],d:[1,0],arrowright:[1,0]},TH=Math.atan(6/16),C=Math.cos(TH),Sn=Math.sin(TH);
 addEventListener('keydown',e=>{const k=e.key.toLowerCase(),tag=document.activeElement?.tagName;if(/INPUT|TEXTAREA|SELECT/.test(tag))return;if(DIRS[k]){keys.add(k);e.preventDefault();}});addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));addEventListener('blur',()=>keys.clear());
 const input=()=>{let sx=stick.x,sy=stick.z;for(const k of keys){sx+=DIRS[k][0];sy+=DIRS[k][1];}const l=Math.hypot(sx,sy);if(l>1){sx/=l;sy/=l;}return {x:sx*C+sy*Sn,z:-sx*Sn+sy*C};};
 const base=$('stick'),knob=$('knob');let tap=null;
 canvas.addEventListener('pointerdown',e=>{stick.active=true;stick.id=e.pointerId;stick.ox=e.clientX;stick.oy=e.clientY;stick.x=stick.z=0;canvas.setPointerCapture(e.pointerId);base.style.left=e.clientX+'px';base.style.top=e.clientY+'px';base.hidden=false;knob.style.transform='translate(-50%,-50%)';tap={x:e.clientX,y:e.clientY,t:performance.now(),id:e.pointerId};});
 canvas.addEventListener('pointermove',e=>{if(!stick.active||e.pointerId!==stick.id)return;const dx=e.clientX-stick.ox,dy=e.clientY-stick.oy,d=Math.hypot(dx,dy),m=Math.min(d,48),ux=d?dx/d:0,uy=d?dy/d:0;stick.x=ux*m/48;stick.z=uy*m/48;knob.style.transform=`translate(calc(-50% + ${ux*m}px),calc(-50% + ${uy*m}px))`;});
 const end=e=>{if(e.pointerId!==stick.id)return;stick.active=false;stick.x=stick.z=0;base.hidden=true;};canvas.addEventListener('pointerup',end);canvas.addEventListener('pointercancel',end);
 // A short tap on a robot opens its mission menu.
 canvas.addEventListener('pointerup',e=>{if(!tap||tap.id!==e.pointerId)return;const q=tap;tap=null;if(Math.hypot(e.clientX-q.x,e.clientY-q.y)>10||performance.now()-q.t>500)return;
  const id=scene.pickHelper(e.clientX,e.clientY),h=id==null?null:state.helpers.find(h=>h.id===id);if(!h){if(scene.comexAt(e.clientX,e.clientY)){closeCard();if($('teampanel').hidden)$('team').click();COMEX.open();return;}touch(e.clientX,e.clientY);return;}const l=game.workload(h);
  TEAM.robotMenu({x:e.clientX,y:e.clientY,title:h.name,sub:(l!=null?TEAM.loadText(l):''),missions:game.crew.missionsFor(state,h),current:h.autoMode?'auto':h.loop,onpick:v=>{game.crew.assign(state,h.id,v);teamKey='';if(!$('teampanel').hidden)renderTeam();}});});
 // ---- Team panel ----
 const vitAt=(what,level)=>what==='vit'?k=>Math.round(UPG.vit.base*UPG.vit.growth**(level+k)):null;
 const speedRobots=S=>S.helpers.map(h=>({id:h.id,what:'vit',level:h.vit,priceAt:vitAt('vit',h.vit)}));
 let teamKey='';function renderTeam(){const S=state,C=game.crew,can=p=>S.money>=p?1:0,price=C.hirePrice(S);
  const key=S.helpers.map(h=>h.id+h.loop+h.vit+h.autoMode).join()+'|'+can(price)+'/'+price+C.hireBlock(S)+'|'+S.helpers.map(h=>can(C.upgradePrice(S,'vit',h.id)??1e9)).join('')+'|'+TEAM.maxSig(speedRobots(S),S.money)+'|'+TEAM.idleSig(S),list=$('teamlist');if(key===teamKey)return;teamKey=key;list.textContent='';
  const after=()=>{teamKey='';renderTeam();},up=(what,id,icon,label,level,note)=>({icon,label,level,price:C.upgradePrice(S,what,id),why:C.upgradeBlock(S,what,id),afford:S.money>=(C.upgradePrice(S,what,id)??1e9),note,money:S.money,priceAt:vitAt(what,level),onmax:n=>{for(let i=0;i<n;i++)if(!C.upgrade(S,what,id))break;after();},onclick:()=>{if(C.upgrade(S,what,id))after();}});
  if(S.helpers.length)list.append(TEAM.loadSummary());
  {const idle=TEAM.idleBox(S,game.kind,id=>C.fire(S,id),after);if(idle)list.append(idle);}
  {const bulk=TEAM.teamUpgradeButton(speedRobots(S),S.money,buys=>{for(const b of buys)if(!C.upgrade(S,b.what,b.id))break;after();});if(bulk)list.append(bulk);}
  for(const h of S.helpers){const r=TEAM.row('🤖',h.name);if(game.team){const o=el('div','own');o.dataset.own=h.id;r.append(o);}r.append(TEAM.badges(['⚡ Vitesse '+h.vit,TEAM.costTag(game.kind,h.paid)]),TEAM.loadBar(h.id),
   TEAM.missionSelect(h.id,h.name,C.missionsFor(S,h),h.autoMode?'auto':h.loop,v=>{C.assign(S,h.id,v);after();}),
   TEAM.upgradeBar([up('vit',h.id,'⚡','Vitesse',h.vit)]),
   TEAM.fireBtn('Renvoyer '+h.name+(h.paid?' (remboursé '+fmt(h.paid*.4)+' €)':''),()=>{C.fire(S,h.id);after();}));list.append(r);}
  if(!list.children.length){const p=el('p',null,'Personne pour l’instant : embauchez un robot ci-dessous.');list.append(p);}
  const bar=$('hirebar');bar.textContent='';bar.append(TEAM.hireButton('🤖','Robot',price,C.hireBlock(S),S.money>=price,()=>{if(C.hire(S,null))after();}));}
 const COMEX=mountComex({panel:$('teampanel'),id:game.id});
 // What a business adds to its team (`game.team`: {title, help, top(S): rows, icon(S,h), row(S,h)}), e.g. the vehicle of each driver: patched in place while the panel is open.
 function drawOwn(){if(!game.team||$('teampanel').hidden)return;CARDS.draw($('teamtop'),game.team.top(state));for(const h of state.helpers){const o=$('teamlist').querySelector(`[data-own="${h.id}"]`);if(!o)continue;CARDS.draw(o,[game.team.row(state,h)]);const i=o.parentElement.querySelector('.ico'),t=game.team.icon(state,h);if(i.textContent!==t)i.textContent=t;}}
 const loads=()=>TEAM.updateLoads($('teamlist'),state.helpers.map(h=>({id:h.id,load:game.workload(h),note:h.loop==='rest'?'💤 en pause':'mesure en cours…'})));
 // ---- Company panel: the business's levels ----
 let upKey='';function renderUp(){const S=state,list=game.upgrades(S),key=JSON.stringify(list.map(u=>[u.id,u.level,u.name,u.afford,u.owned,u.priceAt?TEAM.levelPlan(u.priceAt,S.money).n:0]));if(key===upKey)return;upKey=key;const box=$('uplist');box.textContent='';let group=null;
  for(const u of list){if(u.group&&u.group!==group){group=u.group;box.append(el('div','grp',group));}
   const d=el('div','grow'+(u.price==null?' max':'')+(u.owned?' owned':'')),tx=el('div');tx.append(el('b',null,`${u.icon} ${u.name}`),el('small',null,u.desc+(u.max>1?` · niveau ${u.level}/${u.max}`:u.max==null?` · niveau ${u.level}`:'')));
   if(u.max>1||u.max==null){const bar=el('div','lvbar'),i=el('i');i.style.width=(u.max?u.level/u.max*100:Math.min(100,u.level*10))+'%';bar.append(i);tx.append(bar);}
   const col=el('div');const b=el('button',null,u.price==null?(u.why||'Max'):(u.priceLabel||fmt(u.price)+' €'));b.type='button';b.disabled=u.price==null||!u.afford;b.onclick=()=>{if(game.buy(S,u.id)){upKey='';renderUp();}};col.append(b);
   if(u.priceAt){const pl=TEAM.levelPlan(u.priceAt,S.money);if(pl.n>=2){const m=el('button','maxbuy',`⏫ Max +${pl.n} · ${fmt(pl.total)} €`);m.type='button';m.onclick=()=>{let k=0;while(k<pl.n&&game.buy(S,u.id))k++;upKey='';renderUp();};col.append(m);}}
   if(u.cancel){const c=el('button','stop','Résilier');c.type='button';c.onclick=()=>{if(game.buy(S,u.cancel)){upKey='';renderUp();}};col.append(c);}
   d.append(tx,col);box.append(d);}}
 // ---- Diagnostic panel: what the business can sell right now ----
 function renderDiag(){if(game.diagnostics)drawDiag($('diagbody'),{...game.diagnostics(state),gov:state.gov?.cx,aid:state.aid});}
 const panels=['teampanel','uppanel','diagpanel',...(game.panels??[]).map(p=>'p-'+p.id)],closeAll=except=>{for(const id of panels)if(id!==except)$(id).hidden=true;scene.setShowMissions(!$('teampanel').hidden);};
 $('team').addEventListener('click',()=>{const p=$('teampanel');closeAll('teampanel');p.hidden=!p.hidden;scene.setShowMissions(!p.hidden);teamKey='';renderTeam();loads();drawOwn();});$('teamclose').addEventListener('click',()=>{$('teampanel').hidden=true;scene.setShowMissions(false);});
 if(game.diagnostics){$('diag').addEventListener('click',()=>{const p=$('diagpanel');closeAll('diagpanel');p.hidden=!p.hidden;if(!p.hidden)renderDiag();});$('diagclose').addEventListener('click',()=>$('diagpanel').hidden=true);}
 $('up').addEventListener('click',()=>{const p=$('uppanel');closeAll('uppanel');p.hidden=!p.hidden;upKey='';if(!p.hidden)renderUp();});$('upclose').addEventListener('click',()=>$('uppanel').hidden=true);
 // ---- The business's own panels and the card of a touched object: plain rows given by the engine (`view(S)`, `card(S,target)`), orders sent back with `act(S,order)` ----
 const act=o=>{if(o.startsWith('shop:')?game.buy(state,o.slice(5)):game.act(state,o)){upKey='';drawCards();}},CARDS=makeCards(act);const drawPanel=p=>CARDS.draw($('p-'+p.id).querySelector('.cards'),p.view(state));
 function drawCards(){for(const p of game.panels??[])if(!$('p-'+p.id).hidden)drawPanel(p);if(touched)showCard();}
 for(const p of game.panels??[]){const box=$('p-'+p.id);$('b-'+p.id).addEventListener('click',()=>{closeAll(box.id);closeCard();box.hidden=!box.hidden;if(!box.hidden)drawPanel(p);});box.querySelector('header button').addEventListener('click',()=>box.hidden=true);}
 $('dock').classList.add('many');const BILAN=mountBilan({chip:$('growth'),after:$('up'),id:game.id,read:()=>state,onOpen:()=>{closeAll();closeCard();}});panels.push('bilanpanel');if(mountBizExpand({after:$('bilan'),id:game.id,read:()=>state,onOpen:()=>{closeAll();closeCard();}}))panels.push('exppanel');mountRivals({id:game.id,read:()=>state,onOpen:()=>{closeAll();closeCard();}});panels.push('rivpanel');mountBizIdeas({id:game.id,read:()=>state,diag:()=>game.diagnostics?.(state),load:h=>game.workload(h),onOpen:()=>{closeAll();closeCard();}});panels.push('ideapanel');
 let touched=null;const card=el('section','panel objcard');card.hidden=true;document.body.append(card);
 function closeCard(){touched=null;card.hidden=true;scene.select(null);}
 function showCard(){const c=game.card?.(state,touched);if(!c){closeCard();return;}card.hidden=false;let hd=card.querySelector('header');if(!hd){hd=el('header');const x=el('button',null,'✕');x.setAttribute('aria-label','Fermer');x.onclick=closeCard;hd.append(el('b'),x);card.append(hd,el('div','cards'));}hd.firstChild.textContent=c.title;CARDS.draw(card.querySelector('.cards'),[...c.rows,...gearRows()]);}
 // Under what a touched object is doing: the levels of the equipment it belongs to (`game.gear(target)` gives their ids).
 function gearRows(){const ids=game.gear?.(touched)??[],L=ids.map(id=>game.upgrades(state).find(u=>u.id===id)).filter(Boolean);return L.length?[{group:'Améliorer l’équipement'},...L.map(u=>({icon:u.icon,name:u.name,sub:u.desc,badges:[`niveau ${u.level}${u.max?' / '+u.max:''}`],buttons:[{label:u.price==null?(u.why||'Au maximum'):`Améliorer · ${fmt(u.price)} €`,act:'shop:'+u.id,off:u.price==null||!u.afford}]}))]:[];}
 const touch=(cx,cy)=>{const g=game.tap?scene.ground(cx,cy):null,o=g&&game.tap(state,g.x,g.z);if(!o){closeCard();return;}closeAll();touched=o;scene.select(o);showCard();};
 // ---- HUD, report, save ----
 let chips=null;
 function hud(){const s=state;$('money').textContent=fmt(s.money)+' €';$('daylabel').textContent=`${game.dayLabel} ${s.day}`;$('daygauge').style.width=(s.clock/90*100)+'%';
  const list=game.hud(s);if(!chips){chips=new Map();for(const c of list){const d=el('div','chip');d.title=c.title??'';d.append(el('small',null,c.label),el('b',null,''));$('hud').append(d);chips.set(c.id,d);}}
  for(const c of list){const d=chips.get(c.id);if(d){d.querySelector('b').textContent=c.value;d.querySelector('small').textContent=c.label;d.title=c.title??'';}}
  const shown=BILAN.report($('report'),s),h=s.moved>=s.day?`🌍 Votre réseau${s.impl?.n>1?` (×${s.impl.n})`:''} a maintenant sa page, 🌍 Réseau : il rapporte chaque mois dans votre caisse`:hintOf(s,game.hint(s));$('hint').textContent=h;$('hint').hidden=!h||(!!game.act&&shown);}
 const save=()=>{try{localStorage.setItem(game.key,JSON.stringify(state));}catch{}};
 let last=performance.now(),saveAt=0,hudAt=0,holdAt=0;
 const buyer=makeTileBuyer(game);
 function frame(now){const dt=Math.max(0,Math.min(.1,(now-last)/1000));last=now;const v=rate();play(state,dt,v,(s,d)=>game.step(s,d,input()));if(v&&buyer.step(state,dt)){upKey='';if(!card.hidden)showCard();}scene.tiles?.(buyer);if(now-holdAt>500){holdAt=now;syncMoney(state,game.id);}scene.update(v?dt:0);
  if(now-hudAt>150){hudAt=now;hud();{const sh=innerWidth>900&&((game.span&&!card.hidden)||(game.panels??[]).some(p=>p.shift&&!$('p-'+p.id).hidden))?'translateX(-190px)':'';if(canvas.style.transform!==sh)canvas.style.transform=sh;}if(!$('teampanel').hidden&&document.activeElement?.tagName!=='SELECT'){renderTeam();loads();}drawOwn();COMEX.draw();if(!$('uppanel').hidden)renderUp();if(!$('diagpanel').hidden)renderDiag();if(game.act)drawCards();}
  if(now-saveAt>3000){saveAt=now;save();}requestAnimationFrame(frame);}
 // Two taps to restart (no browser dialog, which embedded pages cannot show).
 const resetLabel=()=>phone.matches?'↺':'↺ Recommencer';$('reset').textContent=resetLabel();let armed=0;
 $('reset').addEventListener('click',()=>{const b=$('reset');if(performance.now()-armed>3000){armed=performance.now();b.textContent=phone.matches?'Encore ?':'Touchez encore pour recommencer';setTimeout(()=>{if(performance.now()-armed>=2900){armed=0;b.textContent=resetLabel();}},3000);return;}
  armed=0;b.textContent=resetLabel();state=game.create();scene.reset();if(game.act)closeCard();teamKey=upKey='';save();});
 addEventListener('pagehide',()=>{syncMoney(state,game.id);save();leave(game.id);});
 window.__biz={get state(){return state},scene,game,step:(dt,i)=>game.step(state,dt,i)};
 startBackground(game.id);requestAnimationFrame(frame);}

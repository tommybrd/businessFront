// The team panel pieces shared by BurgerFront and CampingFront, so both look and behave the same: a worker row (robot), its level buttons
// (speed, automation), a fire button and the hire buttons. The games decide what a robot is and costs; this only draws and calls back.
import {money as fmtM,num as fmtN} from './money.js';
import {idleOf,idleCost,dismiss} from './idle.js';
import {robotYear} from './finance.js';
const CSS=`.worker .lv{grid-column:2;display:grid;gap:6px;margin:2px 0}.worker .lv .up{min-height:34px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.worker .lv .up small{white-space:normal}.worker .lv .up{border:0;border-radius:9px;background:#e8f0fd;color:#1d4fa8;font:inherit;font-size:12.5px;font-weight:800;padding:6px 9px;cursor:pointer;text-align:left;line-height:1.25}.worker .lv .up small{display:block;font-weight:700;color:#5b6a73;font-size:10.5px}
.worker .lv .up.bulk{background:#fff1d6;color:#8a5a00}.worker .lv .up.bulk:disabled{background:#eef2f4;color:#8a98a1}.teambulk{display:block;width:100%;margin:6px 0 8px;border:0;border-radius:11px;background:#fff1d6;color:#8a5a00;font:inherit;font-size:13.5px;font-weight:900;padding:10px 12px;cursor:pointer;text-align:left}.teambulk{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.teambulk small{display:block;font-weight:700;color:#7a6a40;font-size:11.5px;margin-top:2px}.teambulk:disabled{background:#eef2f4;color:#8a98a1;cursor:not-allowed}
.worker .lv .up:disabled{background:#eef2f4;color:#8a98a1;cursor:not-allowed}.worker .lv .up.max{background:#effaf1;color:#2f9e4f}.worker .badges{grid-column:2;display:flex;gap:6px;flex-wrap:wrap}.worker .badges i{font-style:normal;font-size:11.5px;font-weight:800;background:#eef2f4;border-radius:7px;padding:2px 7px;color:#44535c}`;
let styled=null;const style=()=>{if(typeof document==='undefined'||styled?.isConnected)return;const s=styled=document.createElement('style');s.textContent=CSS;document.head.append(s);};
const el=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e;};
export const money=n=>fmtM(n);
// What a robot costs in a year, among its badges.
export const costTag=(kind,paid)=>`💸 ${fmtM(robotYear(kind,paid))} / an`;
export function row(icon,title,sub){style();const r=el('div','worker');r.append(el('span','ico',icon),el('b',null,title));if(sub)r.append(el('small',null,sub));return r;}
export function badges(list){const d=el('div','badges');for(const t of list)d.append(el('i',null,t));return d;}
export function fireBtn(label,onclick){const b=el('button','fire','Renvoyer');b.type='button';b.title=label;b.setAttribute('aria-label',label);b.onclick=onclick;return b;}
// ---- Buying several levels at once ----
// priceAt(k) is the price of the k-th next level (0 = the very next one), null when there is none. levelPlan tells how many levels the money pays for.
export function levelPlan(priceAt,money,limit=300){let n=0,total=0;for(;n<limit;n++){const p=priceAt(n);if(p==null||total+p>money)break;total+=p;}return {n,total};}
// teamPlan spreads the money over several robots, always raising the lowest level first so that nobody is left behind.
// robots: [{id,what,level,priceAt}] → {buys:[{id,what}...], total, levels}
export function teamPlan(robots,money,limit=600){const st=robots.map(r=>({...r,k:0})),buys=[];let left=money,total=0;
 for(let i=0;i<limit;i++){let best=null,bp=0;for(const r of st){const p=r.priceAt(r.k);if(p==null||p>left)continue;if(!best||r.level+r.k<best.level+best.k){best=r;bp=p;}}
  if(!best)break;left-=bp;total+=bp;buys.push({id:best.id,what:best.what});best.k++;}return {buys,total};}
export const maxSig=(robots,money)=>robots.map(r=>levelPlan(r.priceAt,money).n).join('.')+'/'+teamPlan(robots,money).buys.length;
// The big button of the team panel: every robot's speed as high as the cash allows. apply(buys) performs the purchases one by one.
export function teamUpgradeButton(robots,money,apply){style();if(robots.length<2)return null;const plan=teamPlan(robots,money);const b=el('button','teambulk');b.type='button';
 b.textContent=plan.buys.length?`⚡ Toute l’équipe : +${plan.buys.length} niveau${plan.buys.length>1?'x':''} · ${money_(plan.total)}`:'⚡ Toute l’équipe : pas assez d’argent';
 b.append(el('small',null,'Vitesse : les robots les plus lents d’abord'));b.title='Répartit la caisse en montant d’abord la vitesse des robots les plus lents';
 b.disabled=!plan.buys.length;b.onclick=()=>apply(plan.buys);return b;}
// ---- A list that never jumps ----
// The panel is described again from scratch in `next` (a loose element), then only what differs changes in the list on screen: the same buttons stay
// in place under the finger, an open list stays open, and what the player is looking at keeps its height on the screen when a line comes or goes.
const kept=['load','loadsum','own','keep'],same=e=>e.tagName+(kept.map(k=>e.dataset?.[k]!=null?k+e.dataset[k]:'').join('')||(e.classList?.contains('worker')?'w'+(e.querySelector('[data-load]')?.dataset.load??e.querySelector('b')?.textContent):e.classList?.[0]??''));
const scroller=e=>{for(let p=e;p&&p!==document.body;p=p.parentElement)if(p.scrollHeight>p.clientHeight+1&&/auto|scroll/.test(getComputedStyle(p).overflowY))return p;return null;};
function morph(a,b){if(kept.some(k=>b.dataset?.[k]!=null)||a.classList?.contains('ico'))return;
 for(const n of ['class','title','aria-label','disabled','id'])if(a.getAttribute(n)!==b.getAttribute(n)){if(b.hasAttribute(n))a.setAttribute(n,b.getAttribute(n));else a.removeAttribute(n);}
 a.onclick=b.onclick;a.onchange=b.onchange;
 if(a.tagName==='SELECT'){const L=x=>[...x.options].map(o=>o.value+o.textContent).join('|');if(L(a)!==L(b)){const v=b.value;a.replaceChildren(...b.childNodes);a.value=v;}else if(a!==document.activeElement&&a.value!==b.value)a.value=b.value;return;}
 merge(a,b);}
function merge(a,b){const old=[...a.childNodes],used=new Set();let at=a.firstChild;
 for(const n of [...b.childNodes]){const k=n.nodeType===1?same(n):'#',o=old.find(x=>!used.has(x)&&(x.nodeType===1?same(x):'#')===k);
  if(!o){a.insertBefore(n,at);continue;}used.add(o);if(o===at)at=at.nextSibling;else a.insertBefore(o,at);if(o.nodeType===1)morph(o,n);else if(o.data!==n.data)o.data=n.data;}
 for(const o of old)if(!used.has(o))o.remove();}
export function patch(list,next){const box=list.isConnected?scroller(list):null;let mark=null,y=0;
 if(box){const top=box.getBoundingClientRect().top,f=document.activeElement?.closest?.('.worker');mark=f&&list.contains(f)?f:[...list.children].find(e=>e.classList.contains('worker')&&e.getBoundingClientRect().bottom>top+40);y=mark?.getBoundingClientRect().top;box.style.overflowAnchor='none';}
 merge(list,next);if(mark?.isConnected&&box.scrollTop>0){const d=mark.getBoundingClientRect().top-y;if(Math.abs(d)>=1)box.scrollTop+=d;}}
const money_=n=>fmtM(n);
// items: {icon,label,level,max,price,why,afford,onclick,note, and for the "Max" button: priceAt,money,onmax(n)}
export function upgradeBar(items){style();const d=el('div','lv');for(const u of items){const b=el('button','up');b.type='button';
  if(u.price==null||u.why==='niveau maximum'){b.className='up max';b.disabled=true;b.textContent=`${u.icon} ${u.label} ${u.level} · max`;}
  else{b.disabled=!!u.why||!u.afford;b.textContent=`${u.icon} ${u.label} ${u.level} → ${u.level+1} · ${money(u.price)}`;if(u.note||u.why){const s=el('small',null,u.why||u.note);b.append(s);}b.title=u.why||u.note||'';b.onclick=u.onclick;}
  d.append(b);
  // Always there, even when it can buy nothing: the buttons never move under the finger.
  if(u.priceAt&&u.onmax&&u.price!=null&&!u.why){const pl=levelPlan(u.priceAt,u.money??0),m=el('button','up bulk');m.type='button';m.disabled=!pl.n;m.textContent=pl.n?`⏫ Max : +${pl.n} → ${u.level+pl.n} · ${money(pl.total)}`:'⏫ Max : pas assez d’argent';m.title=`Monte ${u.label.toLowerCase()} autant que l’argent disponible le permet`;m.onclick=()=>u.onmax(pl.n);d.append(m);}}
 return d;}
export function hireButton(icon,label,price,why,afford,onclick){const b=el('button','hire');b.type='button';b.disabled=!!why||!afford;b.title=why||'';b.textContent=`${icon} ${label} · ${money(price)}`;if(why)b.append(el('small',null,why));b.onclick=onclick;return b;}
export function missionSelect(id,name,missions,current,onchange){const sel=el('select');sel.id='mission-'+id;sel.setAttribute('aria-label','Mission de '+name);for(const m of missions){const o=el('option',null,m.icon+'  '+m.label);o.value=m.id;o.selected=m.id===current;sel.append(o);}sel.onchange=()=>onchange(sel.value);return sel;}
// A small menu next to a robot the player tapped in the scene: pick its mission without opening the Team panel.
// `missions` are {id,label,icon}; `current` the mission (or 'auto') now in force; `onpick(id)` applies the choice.
const MENU_CSS=`.robotmenu{position:fixed;z-index:30;min-width:190px;max-width:260px;background:#fffffff2;border-radius:14px;box-shadow:0 6px 24px #0004;padding:10px;font:inherit;color:#26343f}
.robotmenu header{display:flex;justify-content:space-between;gap:8px;align-items:baseline;margin-bottom:6px}.robotmenu header b{font-size:14px}.robotmenu header small{font-weight:700;color:#6b7a84;font-size:11.5px}
.robotmenu button{display:block;width:100%;border:0;border-radius:9px;background:#eef2f4;padding:8px 10px;margin:4px 0 0;font:inherit;font-size:13.5px;font-weight:800;color:#26343f;text-align:left;cursor:pointer}.robotmenu button.on{background:#26343f;color:#fff}.robotmenu button:hover:not(.on){background:#e0e8ec}`;
let menuStyled=null,menuEl=null,menuOff=null;
export function closeRobotMenu(){menuEl?.remove();menuEl=null;menuOff?.();menuOff=null;}
export function robotMenu({x,y,title,sub,missions,current,onpick}){if(typeof document==='undefined')return;closeRobotMenu();
 if(!menuStyled?.isConnected){const s=menuStyled=document.createElement('style');s.textContent=MENU_CSS;document.head.append(s);}
 const m=el('div','robotmenu');m.setAttribute('role','dialog');m.setAttribute('aria-label','Mission de '+title);const hd=el('header');hd.append(el('b',null,'🤖 '+title),el('small',null,sub??''));m.append(hd);
 for(const o of missions){const b=el('button',o.id===current?'on':'',o.icon+'  '+o.label);b.type='button';b.onclick=()=>{closeRobotMenu();onpick(o.id);};m.append(b);}
 document.body.append(m);const r=m.getBoundingClientRect();m.style.left=Math.max(8,Math.min(innerWidth-r.width-8,x-r.width/2))+'px';m.style.top=Math.max(8,Math.min(innerHeight-r.height-8,y+18))+'px';menuEl=m;
 const away=e=>{if(!m.contains(e.target))closeRobotMenu();},esc=e=>{if(e.key==='Escape')closeRobotMenu();};
 setTimeout(()=>{if(menuEl!==m)return;document.addEventListener('pointerdown',away,true);document.addEventListener('keydown',esc);menuOff=()=>{document.removeEventListener('pointerdown',away,true);document.removeEventListener('keydown',esc);};},0);}
// Workload: how much of its time each robot really works (0..1, smoothed by the engine). Under a third it is wasted, over 85 % it is the
// bottleneck. The bars are updated in place (every frame the panel is open) so the panel is not rebuilt as the figures drift.
const LOAD_CSS=`.worker .load{grid-column:2;display:grid;grid-template-columns:auto 1fr auto;gap:2px 8px;align-items:center;font-size:12px;font-weight:800;color:#44535c}
.worker .load .track{height:9px;border-radius:5px;background:#e3e8eb;overflow:hidden}.worker .load .fill{display:block;height:100%;width:0;border-radius:5px;background:#9aa8b0;transition:width .4s}
.worker .load.ok .fill{background:#2f9e4f}.worker .load.low .fill{background:#6aa6e8}.worker .load.high .fill{background:#e8903a}.worker .load.none .fill{background:#c9d3d8}
.worker .load small{grid-column:1/-1;font-weight:700;color:#6b7a84;font-size:11px;line-height:14px;height:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.loadsum{background:#f4f7f9;border-radius:10px;padding:8px 10px;margin:4px 0 8px;font-size:12.5px;font-weight:800;color:#26343f;display:grid;gap:2px}.loadsum small{font-weight:700;color:#6b7a84;line-height:16px;min-height:32px}.idlebox{background:#fff1d6;color:#6d4600;border-radius:12px;padding:10px 12px;margin:6px 0 8px;display:grid;gap:4px;font-size:13.5px}.idlebox small{font-size:12.5px;font-weight:600}.idlebox button{border:0;border-radius:10px;background:#8a5a00;color:#fff;font:inherit;font-weight:800;min-height:44px;padding:8px 12px;cursor:pointer;margin-top:4px}`;
const loadCss=()=>{if(typeof document!=='undefined'&&!loadStyled?.isConnected){const s=loadStyled=document.createElement('style');s.textContent=LOAD_CSS;document.head.append(s);}};
let loadStyled=null;
// The robots that cost without working: how many, what they cost in a year, and one button (pressed twice) to let them go. fire(id) dismisses one.
export function idleBox(s,kind,fire,after){const L=idleOf(s);if(!L.length)return null;loadCss();const n=L.length,c=idleCost(s,kind,L),d=el('div','idlebox'),b=el('button',null,`Renvoyer ${n>1?`ces ${n} robots`:'ce robot'}`);d.append(el('b',null,`🤖 ${n} robot${n>1?'s':''} presque sans travail : ${fmtM(c)} par an`),el('small',null,n>1?'Les autres peuvent reprendre leurs tâches.':'Un autre peut reprendre ses tâches.'),b);b.type='button';d.dataset.keep=L.map(h=>h.id).join('.');let sure=false;
 b.onclick=()=>{if(!sure){sure=true;b.textContent='Confirmer (40 % du prix remboursé)';return;}dismiss(s,fire);after();};return d;}
export const idleSig=s=>idleOf(s).map(h=>h.id).join('.');
export const LOAD_LOW=.35,LOAD_HIGH=.85;
export const loadLevel=l=>l==null?'none':l<LOAD_LOW?'low':l>LOAD_HIGH?'high':'ok';
export const loadText=l=>l==null?'':`charge ${Math.round(l*100)} %`;
const HINT={low:'sous-utilisé : changez sa mission ou renvoyez-le',ok:'bien utilisé',high:'saturé : ajoutez un robot ou montez sa vitesse',none:''};
export function loadBar(id){loadCss();
 const d=el('div','load none');d.dataset.load=id;d.append(el('span',null,'📊 Charge'));const tr=el('span','track');tr.append(el('i','fill'));d.append(tr,el('b',null,'—'),el('small',null,''));return d;}
export function loadSummary(){style();const d=el('div','loadsum');d.dataset.loadsum='1';d.append(el('span',null,'📊 Charge de travail de l’équipe'),el('small',null,''));return d;}
// list: [{id, load (0..1 or null), note}] — note says why there is no figure (paused, charging, measuring).
export function updateLoads(root,list){if(!root)return;let sum=0,n=0,low=0,high=0;
 for(const it of list){const d=root.querySelector(`[data-load="${it.id}"]`),lv=loadLevel(it.load);if(it.load!=null){sum+=it.load;n++;if(lv==='low')low++;if(lv==='high')high++;}if(!d)continue;
  const cls='load '+lv;if(d.className!==cls)d.className=cls;d.querySelector('.fill').style.width=it.load==null?'0%':Math.round(it.load*100)+'%';d.querySelector('b').textContent=it.load==null?'—':Math.round(it.load*100)+' %';d.querySelector('small').textContent=it.load==null?it.note??'':HINT[lv];}
 const s=root.querySelector('[data-loadsum]');if(!s)return;const t=s.querySelector('small');
 t.textContent=n?`Moyenne ${Math.round(sum/n*100)} %`+(high?` · ${high} saturé${high>1?'s':''} : embauchez ou améliorez`:'')+(low?` · ${low} sous-utilisé${low>1?'s':''} : changez leur mission`:'')+(!high&&!low?' · l’équipe est bien employée':''):'Pas encore de mesure : laissez tourner quelques secondes.';}

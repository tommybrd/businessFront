// The team panel pieces shared by BurgerFront and CampingFront, so both look and behave the same: a worker row (robot), its level buttons
// (speed, automation), a fire button and the hire buttons. The games decide what a robot is and costs; this only draws and calls back.
const CSS=`.worker .lv{grid-column:2;display:flex;flex-wrap:wrap;gap:6px;margin:2px 0}.worker .lv .up{border:0;border-radius:9px;background:#e8f0fd;color:#1d4fa8;font:inherit;font-size:12.5px;font-weight:800;padding:6px 9px;cursor:pointer;text-align:left;line-height:1.25}.worker .lv .up small{display:block;font-weight:700;color:#5b6a73;font-size:10.5px}
.worker .lv .up:disabled{background:#eef2f4;color:#8a98a1;cursor:not-allowed}.worker .lv .up.max{background:#effaf1;color:#2f9e4f}.worker .badges{grid-column:2;display:flex;gap:6px;flex-wrap:wrap}.worker .badges i{font-style:normal;font-size:11.5px;font-weight:800;background:#eef2f4;border-radius:7px;padding:2px 7px;color:#44535c}`;
let styled=false;const style=()=>{if(styled||typeof document==='undefined')return;styled=true;const s=document.createElement('style');s.textContent=CSS;document.head.append(s);};
const el=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e;};
export const money=n=>Math.round(n).toLocaleString('fr-FR')+' $';
export function row(icon,title,sub){style();const r=el('div','worker');r.append(el('span','ico',icon),el('b',null,title));if(sub)r.append(el('small',null,sub));return r;}
export function badges(list){const d=el('div','badges');for(const t of list)d.append(el('i',null,t));return d;}
export function fireBtn(label,onclick){const b=el('button','fire','Renvoyer');b.type='button';b.title=label;b.setAttribute('aria-label',label);b.onclick=onclick;return b;}
// items: {icon,label,level,max,price,why,afford,onclick,note}
export function upgradeBar(items){style();const d=el('div','lv');for(const u of items){const b=el('button','up');b.type='button';
  if(u.price==null||u.why==='niveau maximum'){b.className='up max';b.disabled=true;b.textContent=`${u.icon} ${u.label} ${u.level} · max`;}
  else{b.disabled=!!u.why||!u.afford;b.textContent=`${u.icon} ${u.label} ${u.level} → ${u.level+1} · ${money(u.price)}`;if(u.note||u.why){const s=el('small',null,u.why||u.note);b.append(s);}b.title=u.why||u.note||'';b.onclick=u.onclick;}
  d.append(b);}return d;}
export function hireButton(icon,label,price,why,afford,onclick){const b=el('button','hire');b.type='button';b.disabled=!!why||!afford;b.title=why||'';b.textContent=`${icon} ${label} · ${money(price)}`;if(why)b.append(el('small',null,why));b.onclick=onclick;return b;}
export function missionSelect(id,name,missions,current,onchange){const sel=el('select');sel.id='mission-'+id;sel.setAttribute('aria-label','Mission de '+name);for(const m of missions){const o=el('option',null,m.icon+'  '+m.label);o.value=m.id;o.selected=m.id===current;sel.append(o);}sel.onchange=()=>onchange(sel.value);return sel;}
// A small menu next to a robot the player tapped in the scene: pick its mission without opening the Team panel.
// `missions` are {id,label,icon}; `current` the mission (or 'auto') now in force; `onpick(id)` applies the choice.
const MENU_CSS=`.robotmenu{position:fixed;z-index:30;min-width:190px;max-width:260px;background:#fffffff2;border-radius:14px;box-shadow:0 6px 24px #0004;padding:10px;font:inherit;color:#26343f}
.robotmenu header{display:flex;justify-content:space-between;gap:8px;align-items:baseline;margin-bottom:6px}.robotmenu header b{font-size:14px}.robotmenu header small{font-weight:700;color:#6b7a84;font-size:11.5px}
.robotmenu button{display:block;width:100%;border:0;border-radius:9px;background:#eef2f4;padding:8px 10px;margin:4px 0 0;font:inherit;font-size:13.5px;font-weight:800;color:#26343f;text-align:left;cursor:pointer}.robotmenu button.on{background:#26343f;color:#fff}.robotmenu button:hover:not(.on){background:#e0e8ec}`;
let menuStyled=false,menuEl=null,menuOff=null;
export function closeRobotMenu(){menuEl?.remove();menuEl=null;menuOff?.();menuOff=null;}
export function robotMenu({x,y,title,sub,missions,current,onpick}){if(typeof document==='undefined')return;closeRobotMenu();
 if(!menuStyled){menuStyled=true;const s=document.createElement('style');s.textContent=MENU_CSS;document.head.append(s);}
 const m=el('div','robotmenu');m.setAttribute('role','dialog');m.setAttribute('aria-label','Mission de '+title);const hd=el('header');hd.append(el('b',null,'🤖 '+title),el('small',null,sub??''));m.append(hd);
 for(const o of missions){const b=el('button',o.id===current?'on':'',o.icon+'  '+o.label);b.type='button';b.onclick=()=>{closeRobotMenu();onpick(o.id);};m.append(b);}
 document.body.append(m);const r=m.getBoundingClientRect();m.style.left=Math.max(8,Math.min(innerWidth-r.width-8,x-r.width/2))+'px';m.style.top=Math.max(8,Math.min(innerHeight-r.height-8,y+18))+'px';menuEl=m;
 const away=e=>{if(!m.contains(e.target))closeRobotMenu();},esc=e=>{if(e.key==='Escape')closeRobotMenu();};
 setTimeout(()=>{if(menuEl!==m)return;document.addEventListener('pointerdown',away,true);document.addEventListener('keydown',esc);menuOff=()=>{document.removeEventListener('pointerdown',away,true);document.removeEventListener('keydown',esc);};},0);}

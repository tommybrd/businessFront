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

// The « Diagnostic » panel, drawn the same way in every business. BurgerFront and CampingFront add their button and panel with mountDiag;
// the businesses built on biz-app.js already have them and only use drawDiag.
export const DIAG_ICON='🩺';
export const DIAG_CSS=`.dgh{padding:10px 12px;border-radius:12px;font-weight:800;font-size:14px;margin:4px 0 8px}.dgh.ok{background:#effaf1;color:#2a7d44}.dgh.bad{background:#fbe3e0;color:#a1281c}.dgh.warn{background:#fff3dc;color:#8a5a00}
.dr{padding:8px 0;border-top:1px solid #e3e8eb;font-size:13px}.dr .top{display:flex;justify-content:space-between;gap:8px;font-weight:800}.dr .top span+span{text-align:right}.dr small{display:block;color:#5b6a73;font-weight:600;margin-top:3px;line-height:1.35}.dr .who{font-size:12px;font-weight:800;color:#5b6a73}
.dbar{height:7px;border-radius:4px;background:#e3e8eb;margin-top:4px;overflow:hidden}.dbar i{display:block;height:100%;border-radius:4px;background:#4fbf5a}.dr.warn .dbar i{background:#f0a830}.dr.bad .dbar i{background:#e8483a}
.dsum{display:grid;grid-template-columns:auto auto;gap:3px 14px;font-size:13px;margin:6px 0}.dsum dt{color:#5b6a73;font-weight:700}.dsum dd{margin:0;font-weight:900;text-align:right}.dgrp{margin:14px 0 4px;font-size:14px;font-weight:900}`;
const el=(t,cls,txt)=>{const e=document.createElement(t);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e;};
export function drawDiag(box,D){const y=box.parentElement?.scrollTop??0;box.textContent='';const worst=['bad','warn'].find(k=>D.rows.some(r=>r.status===k))??'ok';
 box.append(el('div','dgh '+worst,D.headline));const dl=el('dl','dsum');for(const [k,v] of D.summary??[])dl.append(el('dt',null,k),el('dd',null,String(v)));box.append(dl);
 for(const r of D.rows){const d=el('div','dr '+r.status),top=el('div','top');top.append(el('span',null,`${r.icon} ${r.label}`),el('span',null,r.value));d.append(top);if((r.fill??r.ratio)!=null){const bar=el('div','dbar'),i=el('i');i.style.width=Math.min(100,Math.round((r.fill??r.ratio)*100))+'%';bar.append(i);d.append(bar);}
  if(r.staff!=null)d.append(el('div','who',r.staff?`🤖 ${r.staff} au poste`:'⚠️ personne au poste'));d.append(el('small',null,r.note));box.append(d);}
 if(D.gov?.length){box.append(el('div','dgrp','👔 Votre comex'));for(const [i,who,what] of D.gov){const d=el('div','dr'),top=el('div','top');top.append(el('span',null,`${i} ${who}`));d.append(top,el('small',null,what));box.append(d);}}
 if(D.aid?.length){box.append(el('div','dgrp','🧩 Entraide du groupe'));for(const [i,who,what] of D.aid){const d=el('div','dr'),top=el('div','top');top.append(el('span',null,`${i} ${who}`));d.append(top,el('small',null,what));box.append(d);}}
 if(D.list?.length){box.append(el('div','grp',D.listTitle??'Liste'));for(const r of D.list){const d=el('div','dr'),top=el('div','top');top.append(el('span',null,r.label),el('span',null,r.value));d.append(top,el('small',null,r.note));box.append(d);}}
 if(box.parentElement)box.parentElement.scrollTop=y;}
// read(): the diagnosis of the moment. The button sits right after `after` in the dock; opening it closes the other panels, and the other way round.
export function mountDiag({after,read,onOpen}){document.head.append(Object.assign(el('style'),{textContent:DIAG_CSS}));const dock=after.parentElement,phone=matchMedia('(max-width:900px)');
 const b=el('button');b.id='diag';b.type='button';b.title='Diagnostic : le stock à vendre';b.setAttribute('aria-label','Diagnostic');const label=()=>{b.textContent=DIAG_ICON+(phone.matches?'':' Diagnostic');};label();phone.addEventListener?.('change',label);after.after(b);
 const p=el('section','panel');p.id='diagpanel';p.hidden=true;p.setAttribute('aria-label','Diagnostic');const hd=el('header'),x=el('button',null,'✕'),box=el('div');x.type='button';x.setAttribute('aria-label','Fermer');hd.append(el('b',null,DIAG_ICON+' Diagnostic : le stock à vendre'),x);p.append(hd,box);document.body.append(p);
 const draw=()=>drawDiag(box,read());x.onclick=()=>{p.hidden=true;};dock.addEventListener('click',e=>{if(!b.contains(e.target))p.hidden=true;});
 b.addEventListener('click',()=>{const show=p.hidden;if(show){for(const o of document.querySelectorAll('.panel,#teampanel,#copanel'))o.hidden=true;onOpen?.();p.scrollTop=0;draw();}p.hidden=!show;});
 setInterval(()=>{if(!p.hidden&&!document.hidden)draw();},1000);}

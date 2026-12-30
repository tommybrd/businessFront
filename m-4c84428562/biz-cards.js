// Rows of a panel described by plain data, so that an engine can offer its own controls without touching the page:
// {group:'title'}, {tabs:[{label,act,on}]} or {icon,name,sub,tone:'ok'|'warn'|'bad',badges:[text],bar:0..1,buttons:[{label,act,on,off,title}]}.
// Rows are patched in place while their structure stays the same: a button never disappears under the finger.
const CSS=`.card2{display:grid;grid-template-columns:30px 1fr;gap:3px 10px;padding:9px 0;border-top:1px solid #e3e8eb;font-size:13.5px}.card2 .ico{font-size:21px;text-align:center;grid-row:span 5}.card2 b{font-size:14px}.card2 small{color:#5b6a73;font-weight:650;line-height:1.35}
.card2 .bd{display:flex;gap:5px;flex-wrap:wrap}.card2 .bd i{font-style:normal;font-size:11.5px;font-weight:800;background:#eef2f4;border-radius:7px;padding:2px 7px;color:#44535c}.card2 .pg{height:8px;border-radius:4px;background:#e3e8eb;overflow:hidden;margin:3px 0}.card2 .pg i{display:block;height:100%;background:#2b6fd6;border-radius:4px}
.card2.ok .pg i{background:#2f9e4f}.card2.warn .pg i{background:#e8903a}.card2.bad .pg i{background:#d8392c}.card2.ok b{color:#24823f}.card2.warn b{color:#9a5b00}.card2.bad b{color:#a1281c}
.card2 .bt{display:flex;gap:6px;flex-wrap:wrap;margin-top:4px}.card2 .bt button{border:0;border-radius:9px;background:#e8f0fd;color:#1d4fa8;font:inherit;font-size:13px;font-weight:800;padding:8px 10px;min-height:36px;cursor:pointer}.card2 .bt button.on{background:#26343f;color:#fff}.card2 .bt button:disabled{background:#eef2f4;color:#8a98a1;cursor:not-allowed}
.ctabs{display:flex;gap:4px;background:#eef2f4;border-radius:11px;padding:4px;margin:4px 0 8px}.ctabs button{flex:1;border:0;background:none;border-radius:8px;min-height:36px;padding:4px 3px;font:inherit;font-size:13px;font-weight:800;color:#26343f;cursor:pointer}.ctabs .on{background:#26343f;color:#fff}
.objcard{width:min(320px,calc(100vw - 24px))}@media(max-width:600px){.objcard{width:auto;max-height:46dvh}}`;
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e;};
export function makeCards(act){{const st=el('style');st.textContent=CSS;document.head.append(st);}
 const shape=r=>r.group!=null?'g':r.tabs?'t~'+r.tabs.map(t=>t.act).join('~'):[r.icon!=null,r.sub!=null,r.badges?.length??0,r.bar!=null,...(r.buttons??[]).map(b=>b.act)].join('~');
 function make(r){if(r.group!=null){const e=el('div','grp');return {e,set(q){if(e.textContent!==q.group)e.textContent=q.group;}};}
  if(r.tabs){const e=el('div','ctabs');for(const t of r.tabs){const x=el('button',null,t.label);x.type='button';x.onclick=()=>act(t.act);e.append(x);}return {e,set(q){q.tabs.forEach((t,i)=>{const x=e.children[i];if(x.textContent!==t.label)x.textContent=t.label;if(x.className!==(t.on?'on':''))x.className=t.on?'on':'';x.setAttribute('aria-pressed',!!t.on);});}};}
  const e=el('div','card2'),ico=el('span','ico'),name=el('b');e.append(ico,name);const sub=r.sub!=null?el('small'):null;if(sub)e.append(sub);
  const bd=r.badges?.length?el('div','bd'):null;if(bd){for(const _ of r.badges)bd.append(el('i'));e.append(bd);}const pg=r.bar!=null?el('div','pg'):null;if(pg){pg.append(el('i'));e.append(pg);}
  const bt=r.buttons?.length?el('div','bt'):null;if(bt){for(const b of r.buttons){const x=el('button');x.type='button';x.onclick=()=>act(b.act);bt.append(x);}e.append(bt);}
  const put=(n,v)=>{if(n.textContent!==v)n.textContent=v;};
  return {e,set(q){const c='card2'+(q.tone?' '+q.tone:'');if(e.className!==c)e.className=c;put(ico,q.icon??'');put(name,q.name??'');if(sub)put(sub,q.sub);if(bd)q.badges.forEach((t,i)=>put(bd.children[i],t));
   if(pg)pg.firstChild.style.width=Math.round(Math.max(0,Math.min(1,q.bar))*100)+'%';if(bt)q.buttons.forEach((b,i)=>{const x=bt.children[i];put(x,b.label);x.disabled=!!b.off;x.className=b.on?'on':'';x.title=b.title??'';});}};}
 const kept=new WeakMap();
 return {draw(box,rows){let K=kept.get(box);const key=rows.map(shape).join('|');if(!K||K.key!==key){box.textContent='';K={key,rows:rows.map(r=>{const m=make(r);box.append(m.e);return m;})};kept.set(box,K);}rows.forEach((r,i)=>K.rows[i].set(r));}};}

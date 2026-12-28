// The committee inside each business: a second tab of 🤖 Équipe, for the robots on one side and the people who help to run the company on the
// other. Same rows and same orders as the 👔 Direction panel of the HQ (hq-board.js); the figures come from holding.js.
import {holdDraw} from './hold.js';
import {boardView,boardDo,netDo} from './holding.js';
import {comexHtml,comexTitle,boardCss} from './hq-board.js';
import {SEATS} from './board.js';
import {kindOf} from './instances.js';
import {money as fmt} from './money.js';
let styled=false;
export function mountComex({panel,id}){if(!styled){styled=true;document.head.append(Object.assign(document.createElement('style'),{textContent:boardCss('.cxbody')+'.cxbody{width:auto!important}.cxseg{display:grid;grid-template-columns:1fr 1fr;gap:4px;background:#e9eef1;border-radius:12px;padding:4px;margin:8px 0 10px}.cxseg button{border:0;border-radius:9px;background:none;min-height:44px;font:inherit;font-weight:800;font-size:13.5px;color:inherit;cursor:pointer}.cxseg [aria-pressed=true]{background:#26343f;color:#fff}.cxhide{display:none!important}'}));}
 const robots=[...panel.children].slice(1),seg=document.createElement('div'),body=document.createElement('div');seg.className='cxseg';seg.innerHTML='<button type="button" data-t="0" aria-pressed="true">🤖 Robots</button><button type="button" data-t="1" aria-pressed="false">👔 Comex</button>';body.className='cxbody cxhide';panel.firstElementChild.after(seg,body);
 let on=false,open=null,key='',say='',sayAt=0,at=0;const held=holdDraw(panel);
 const show=v=>{on=v;[...seg.children].forEach((b,i)=>b.setAttribute('aria-pressed',(i===1)===v));for(const e of robots)e.classList.toggle('cxhide',v);body.classList.toggle('cxhide',!v);};
 function draw(force){if(!force&&(held()||panel.hidden))return;const now=performance.now();if(!force&&now-at<1000)return;at=now;let V=null;try{V=boardView();}catch{}const r=V?.rows[id];seg.classList.toggle('cxhide',!r);if(!r){if(on)show(false);return;}
  const n=Object.keys(r.c.comex).length,t=`👔 ${comexTitle(r)} ${n}/5`;if(seg.lastChild.textContent!==t)seg.lastChild.textContent=t;if(!on)return;
  const told=say&&Date.now()-sayAt<6000,h=(told?`<div class="say" role="status">${say}</div>`:'')+`<div class="kpi"><div><small>Salaires par an</small><b>${fmt(r.cost)}</b></div><div><small>Gain par an</small><b>${fmt(r.gain)}</b></div></div>`+comexHtml(r,id,{open,money:V.money,mand:true})+`<p>Les salaires sont payés par la caisse de l’entreprise. Formations, conseils et départs sont payés par le QG (${fmt(V.money)}).</p>`;
  if(h===key)return;key=h;const top=panel.scrollTop;body.innerHTML=h;panel.scrollTop=top;}
 seg.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;show(b.dataset.t==='1');panel.scrollTop=0;draw(true);});
 body.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;if(b.dataset.open)open=open===b.dataset.open?null:b.dataset.open;
  else if(b.dataset.do){const [w,k,n]=b.dataset.do.split('|'),x=w==='chief'?netDo(kindOf(id),'chief',k):boardDo(id,w,k,n==null?undefined:+n);if(x&&w==='hire')open=null;
   say=!x?'Impossible pour le moment.':w==='chief'?String(x):w==='hire'?`${SEATS[k].who} rejoint le comex.`:w==='train'?`${SEATS[k].who} travaille mieux après sa formation.`:w==='fire'?`${SEATS[k].who} quitte l’entreprise.`:w==='tip'?'C’est fait : l’effet commence tout de suite.':'';sayAt=Date.now();}
  draw(true);});
 return {draw:()=>draw(false),open:()=>{show(true);draw(true);},get on(){return on;}};}

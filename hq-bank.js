// The bank panel of the HQ: transfers between the HQ treasury and each business, the group's savings and loan, the market, and the bank's levels.
// Everything is read from and written to holding.js; nothing here knows the rules of a business.
import {holdDraw} from './hold.js';
import {accounts,transfer,setSweep,ledger,holdingMoney,bank,bankDo,bankLevel,groupRevenue,bankWorth} from './holding.js';
import {kindOf,labelOf,iconOf,validId,netPage} from './instances.js';
import {listed,rate,loanLimit,portfolio,levelCost,LEVELS,loanRate,loanCost,LOAN_STEPS,NIGHT,YEAR,STOCK_EVERY,savingsCap} from './bank.js';
import {money as fmtM,num as fmtN} from './money.js';
const fmt=v=>fmtM(v),pct=v=>(v*100).toLocaleString('fr-FR',{maximumFractionDigits:1})+' %';
const el=(t,cls,txt)=>{const e=document.createElement(t);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e;};
const TABS=[['transfers','💸 Virements'],['savings','🏦 Épargne et crédit'],['market','📈 Bourse'],['levels','🛠️ Banque']];
function spark(hist){const w=84,h=34,mn=Math.min(...hist),mx=Math.max(...hist),ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox',`0 0 ${w} ${h}`);svg.setAttribute('width',w);svg.setAttribute('height',h);
 const pl=document.createElementNS(ns,'polyline');pl.setAttribute('points',hist.map((v,i)=>`${(i/Math.max(1,hist.length-1)*w).toFixed(1)},${(h-2-(v-mn)/Math.max(.01,mx-mn)*(h-4)).toFixed(1)}`).join(' '));pl.setAttribute('fill','none');pl.setAttribute('stroke',hist[hist.length-1]>=hist[0]?'#2f9e4f':'#e8483a');pl.setAttribute('stroke-width','2');svg.append(pl);return svg;}
export function mountBank({panel,tabs,body,onChange}){let tab='transfers',key='',sure=0;
 const held=holdDraw(panel),draw=force=>{if(!force&&held())return;const h=holdingMoney()??0,A=accounts(),b=bank(),k=JSON.stringify([tab,Math.floor(h),A,b.savings,b.debt,b.slate,sure>Date.now(),b.level,Object.values(b.stocks).map(s=>[s.owned,Math.round(s.price)]),ledger().length]);if(!force&&k===key)return;key=k;
  tabs.textContent='';for(const [id,label] of TABS){const x=el('button',null,label);x.type='button';x.setAttribute('aria-pressed',id===tab);x.onclick=()=>{tab=id;draw(true);};tabs.append(x);}
  body.textContent='';const again=()=>{onChange?.();draw(true);};
  const btn=(label,fn,ok=true)=>{const x=el('button',null,label);x.type='button';x.disabled=!ok;x.onclick=()=>{fn();again();};return x;};
  const sum=(rows)=>{const d=el('div','sum');for(const [a,c] of rows)d.append(el('span',null,a),el('b',null,c));return d;};
  const sec=(title,note,buttons)=>{const hd=el('h3',null,title);if(note)hd.append(el('small',null,note));const r=el('div','btns');r.append(...buttons);body.append(hd,r);return r;};
  // Amounts are shares of what is there (the treasury, a till, the savings, the loan), worked out again at the moment of the touch.
  const shares=(label,of,fn,list=[.1,.25,.5,1],top=()=>Infinity)=>list.map(p=>{const amt=()=>Math.floor(Math.min(of()*p,top())),v=amt();const x=btn('',()=>{const n=amt();if(n>=1)fn(n);},v>=1),k=el('small',null,fmt(v));k.style.cssText='display:block;font-size:11px;font-weight:700;opacity:.75;white-space:nowrap';x.append(el('span',null,label(p)),k);x.style.cssText='padding:6px 4px;min-width:0';return x;}),four=r=>{r.style.cssText='display:grid;grid-template-columns:repeat(4,1fr);gap:6px';for(const l of r.querySelectorAll('.lab'))l.style.gridColumn='1/-1';return r;};
  const pc=p=>p===1?'Tout':Math.round(p*100)+' %',cash=()=>Math.max(0,holdingMoney()??0);
  if(tab==='transfers'){
   body.append(sum([['Trésorerie du QG',fmt(h)],['Dans les entreprises',fmt(Object.values(A).reduce((t,a)=>t+a.money,0))]]));
   body.append(el('p',null,'Chaque entreprise a sa propre caisse. Envoyez-lui de l’argent pour investir, ou rapatriez ses bénéfices au QG, qui paie la banque, la fondation de nouvelles entreprises et les améliorations du QG.'));
   for(const id of Object.keys(A)){const a=A[id],c={id,icon:iconOf(id),name:labelOf(id)};if(!a?.exists){const d=el('div','xfer');d.append(el('b',null,`${c.icon} ${c.name}`),el('small',null,'Pas encore ouverte : envoyez-lui un capital de départ, il l’attendra.'));const r=el('div','btns');for(const v of [100,500])r.append(btn('→ '+fmt(v),()=>transfer(c.id,v),h>=v));d.append(r);body.append(d);continue;}
    const d=el('div','xfer');d.append(el('b',null,`${c.icon} ${c.name} · caisse ${fmt(a.money)}`));
    const extra=[];if(a.pend)extra.push((a.pend>0?'+':'−')+fmt(Math.abs(a.pend))+' en route');if(a.tills+a.safe>0)extra.push(`${fmt(a.tills)} en caisses, ${fmt(a.safe)} au coffre`);if(extra.length)d.append(el('small',null,extra.join(' · ')));
    const r1=el('div','btns');r1.append(el('span','lab','Envoyer'));r1.append(...shares(pc,cash,v=>transfer(c.id,v)));
    const r2=el('div','btns');r2.append(el('span','lab','Rapatrier'));r2.append(...shares(pc,()=>Math.max(0,accounts()[c.id]?.money??0),v=>transfer(c.id,-v)));
    const rule=el('label','rule','Versement automatique chaque jour : ');const sel=el('select');for(const p of [0,.25,.5,.75,1]){const o=el('option',null,p?`${Math.round(p*100)} % des recettes`:'aucun');o.value=p;o.selected=Math.abs(a.sweep-p)<.001;sel.append(o);}sel.onchange=()=>{setSweep(c.id,+sel.value);again();};rule.append(sel);
    d.append(four(r1),four(r2),rule);if(netPage(kindOf(c.id)))d.append(el('small',null,'Sa caisse est aussi celle de son réseau : la même part du bénéfice des autres sites est versée chaque mois.'));body.append(d);}
   const L=ledger().slice(0,8);body.append(el('h3',null,'📒 Derniers mouvements'));if(!L.length)body.append(el('p',null,'Rien pour l’instant.'));
   for(const [t,id,amt,why] of L){const name=validId(id)?iconOf(id)+' '+labelOf(id):id==='bank'?'🏦 Banque':'🏛️ QG',d=el('div','mv');d.append(el('span',null,`${new Date(t).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'})} · ${name} · ${why}`),el('b',amt>0?'up':amt<0?'down':'',amt?(amt>0?'+':'−')+fmt(Math.abs(amt)):''));body.append(d);}
  }
  else if(tab==='savings'){const lim=loanLimit(b,groupRevenue());
   body.append(sum([['Trésorerie du QG',fmt(h)],[`Épargne (+${pct(rate(b)*YEAR/NIGHT)} par an jusqu’à ${fmt(savingsCap(b))})`,fmt(b.savings)],['Actions',fmt(portfolio(b))],[`Crédit (${pct(loanRate(b.debt))} par an)`,fmt(b.debt)],...(b.debt>0?[['Intérêts du crédit par an',fmt(Math.round(loanCost(b)))]]:[]),...(b.slate>0?[['Ardoise (sans intérêt)',fmt(b.slate)]]:[]),['Valeur nette de la banque',fmt(bankWorth({bank:b}))]]));
   body.append(el('p',null,`Le crédit coûte ${LOAN_STEPS.map(([top,r],i)=>`${pct(r)} par an ${i===0?`jusqu’à ${fmt(top)}`:top<Infinity?`de ${fmt(LOAN_STEPS[i-1][0])} à ${fmt(top)}`:'au-delà'}`).join(', ')}. Les intérêts sont payés par la trésorerie du QG : ils ne gonflent plus la dette. La part couverte par votre épargne ne coûte rien et ne rapporte rien. Le plafond suit les recettes de toutes vos entreprises.`));
   four(sec('Placer sur l’épargne','en % de la trésorerie du QG',shares(pc,cash,v=>bankDo('deposit',null,v))));
   four(sec('Retirer de l’épargne','en % de l’épargne',shares(pc,()=>bank().savings,v=>bankDo('withdraw',null,v))));
   four(sec('Emprunter',`en % du crédit encore disponible · plafond ${fmt(lim)}`,shares(p=>p===1?'Maximum':pc(p),()=>Math.max(0,loanLimit(bank(),groupRevenue())-Math.ceil(bank().debt)),v=>bankDo('borrow',null,v))));
   if(b.debt>0)four(sec('Rembourser le crédit','en % de la trésorerie du QG',shares(p=>pc(p),cash,v=>bankDo('repay',null,v),[.1,.25,.5,1],()=>Math.ceil(bank().debt))));
   if(b.slate>0){const ask=sure>Date.now();four(sec('📝 Ardoise : '+fmt(b.slate),'remboursez quand vous voulez, en % de la trésorerie du QG',shares(pc,cash,v=>bankDo('slate',null,v),[.1,.25,.5,1],()=>Math.ceil(bank().slate))));
    body.append(el('p',null,'L’ancien crédit avait gonflé à cause d’un bug : les intérêts s’ajoutaient à la dette chaque nuit. Il est liquidé et noté ici. Il ne coûte rien, n’a pas de date limite, ne bloque pas un nouveau crédit et ne compte pas dans votre valorisation.'));
    const r=el('div','btns');r.append(btn(ask?'Toucher encore pour effacer':'Effacer l’ardoise pour de bon',()=>{if(ask){sure=0;bankDo('forgive');}else sure=Date.now()+6000;}));body.append(r);}}
  else if(tab==='market'){body.append(sum([['Trésorerie du QG',fmt(h)],['Valeur du portefeuille',fmt(portfolio(b))]]));body.append(el('p',null,`Les cours changent toutes les ${STOCK_EVERY} secondes, même quand vous êtes dans une entreprise. Plus de niveaux de salle des marchés, plus d’actions cotées.`));
   for(const k of listed(b)){const st=b.stocks[k.id],row=el('div','stock'),first=st.hist[0],ch=(st.price/first-1)*100,t=el('div');t.append(el('b',null,`${k.name} · ${st.price.toFixed(2)} $ `),el('span',ch>=0?'up':'down',`${ch>=0?'+':''}${ch.toFixed(1)} %`));
    const o=el('div',null,st.owned?`${st.owned} titres · ${fmt(st.owned*st.price)} (${st.owned*st.price-st.paid>=0?'+':''}${Math.round(st.owned*st.price-st.paid)} $)`:'Aucun titre');
    const r=el('div','btns');r.append(btn('Acheter 1',()=>bankDo('buy',k.id,1),h>=st.price),btn('Acheter 10',()=>bankDo('buy',k.id,10),h>=st.price*10),btn('Vendre 1',()=>bankDo('sell',k.id,1),st.owned>=1),btn('Tout vendre',()=>bankDo('sell',k.id,st.owned),st.owned>=1));
    row.append(t,spark(st.hist),o,r);body.append(row);}}
  else{body.append(sum([['Trésorerie du QG',fmt(h)]]));body.append(el('p',null,'Améliorez la banque avec la trésorerie du QG.'));
   for(const [id,L] of Object.entries(LEVELS)){const lv=b.level[id],cost=levelCost(b,id),d=el('div','lvl'+(cost==null?' done':'')),t=el('div');t.append(el('b',null,`${L.name} · niveau ${lv}/${L.max}`),el('small',null,L.desc));d.append(t);
    if(cost==null)d.append(el('span',null,'Maximum'));else{const x=el('button',null,fmt(cost),'btn');x.className='btn';x.type='button';x.disabled=h<cost;x.onclick=()=>{bankLevel(id);again();};d.append(x);}body.append(d);}}
 };
 return {draw,open(t){if(t)tab=t;panel.hidden=false;draw(true);},close(){panel.hidden=true;},toggle(){panel.hidden=!panel.hidden;if(!panel.hidden)draw(true);},get isOpen(){return !panel.hidden;}};}

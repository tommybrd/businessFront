// The bank panel of the HQ: transfers between the HQ treasury and each business, the group's savings and loan, the market, and the bank's levels.
// Everything is read from and written to holding.js; nothing here knows the rules of a business.
import {holdDraw} from './hold.js';
import {accounts,transfer,setSweep,ledger,holdingMoney,bank,bankDo,bankLevel,groupRevenue,bankWorth} from './holding.js';
import {kindOf,labelOf,iconOf,validId} from './instances.js';
import {listed,rate,loanLimit,portfolio,levelCost,LEVELS,LOAN_RATE,STOCK_EVERY,savingsCap} from './bank.js';
import {money as fmtM,num as fmtN} from './money.js';
const fmt=v=>fmtM(v);
const el=(t,cls,txt)=>{const e=document.createElement(t);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e;};
const TABS=[['transfers','💸 Virements'],['savings','🏦 Épargne et crédit'],['market','📈 Bourse'],['levels','🛠️ Banque']];
function spark(hist){const w=84,h=34,mn=Math.min(...hist),mx=Math.max(...hist),ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox',`0 0 ${w} ${h}`);svg.setAttribute('width',w);svg.setAttribute('height',h);
 const pl=document.createElementNS(ns,'polyline');pl.setAttribute('points',hist.map((v,i)=>`${(i/Math.max(1,hist.length-1)*w).toFixed(1)},${(h-2-(v-mn)/Math.max(.01,mx-mn)*(h-4)).toFixed(1)}`).join(' '));pl.setAttribute('fill','none');pl.setAttribute('stroke',hist[hist.length-1]>=hist[0]?'#2f9e4f':'#e8483a');pl.setAttribute('stroke-width','2');svg.append(pl);return svg;}
export function mountBank({panel,tabs,body,onChange}){let tab='transfers',key='';
 const held=holdDraw(panel),draw=force=>{if(!force&&held())return;const h=holdingMoney()??0,A=accounts(),b=bank(),k=JSON.stringify([tab,Math.floor(h),A,b.savings,b.debt,b.level,Object.values(b.stocks).map(s=>[s.owned,Math.round(s.price)]),ledger().length]);if(!force&&k===key)return;key=k;
  tabs.textContent='';for(const [id,label] of TABS){const x=el('button',null,label);x.type='button';x.setAttribute('aria-pressed',id===tab);x.onclick=()=>{tab=id;draw(true);};tabs.append(x);}
  body.textContent='';const again=()=>{onChange?.();draw(true);};
  const btn=(label,fn,ok=true)=>{const x=el('button',null,label);x.type='button';x.disabled=!ok;x.onclick=()=>{fn();again();};return x;};
  const sum=(rows)=>{const d=el('div','sum');for(const [a,c] of rows)d.append(el('span',null,a),el('b',null,c));return d;};
  const sec=(title,note,buttons)=>{const hd=el('h3',null,title);if(note)hd.append(el('small',null,note));const r=el('div','btns');r.append(...buttons);body.append(hd,r);};
  if(tab==='transfers'){
   body.append(sum([['Trésorerie du QG',fmt(h)],['Dans les entreprises',fmt(Object.values(A).reduce((t,a)=>t+a.money,0))]]));
   body.append(el('p',null,'Chaque entreprise a sa propre caisse. Envoyez-lui de l’argent pour investir, ou rapatriez ses bénéfices au QG, qui paie la banque, la fondation de nouvelles entreprises et les améliorations du QG.'));
   for(const id of Object.keys(A)){const a=A[id],c={id,icon:iconOf(id),name:labelOf(id)};if(!a?.exists){const d=el('div','xfer');d.append(el('b',null,`${c.icon} ${c.name}`),el('small',null,'Pas encore ouverte : envoyez-lui un capital de départ, il l’attendra.'));const r=el('div','btns');for(const v of [100,500])r.append(btn('→ '+fmt(v),()=>transfer(c.id,v),h>=v));d.append(r);body.append(d);continue;}
    const d=el('div','xfer');d.append(el('b',null,`${c.icon} ${c.name} · caisse ${fmt(a.money)}`));
    const extra=[];if(a.pend)extra.push((a.pend>0?'+':'−')+fmt(Math.abs(a.pend))+' en route');if(a.tills+a.safe>0)extra.push(`${fmt(a.tills)} en caisses, ${fmt(a.safe)} au coffre`);if(extra.length)d.append(el('small',null,extra.join(' · ')));
    const r1=el('div','btns');r1.append(el('span','lab','Envoyer'));for(const v of [100,500,1000])r1.append(btn(fmt(v),()=>transfer(c.id,v),h>=v));r1.append(btn('Tout',()=>transfer(c.id,Math.floor(h)),h>=1));
    const r2=el('div','btns');r2.append(el('span','lab','Rapatrier'));for(const v of [100,500,1000])r2.append(btn(fmt(v),()=>transfer(c.id,-v),a.money>=v));r2.append(btn('Tout',()=>transfer(c.id,-a.money),a.money>=1));
    const rule=el('label','rule','Versement automatique chaque jour : ');const sel=el('select');for(const p of [0,.25,.5,.75,1]){const o=el('option',null,p?`${Math.round(p*100)} % des recettes`:'aucun');o.value=p;o.selected=Math.abs(a.sweep-p)<.001;sel.append(o);}sel.onchange=()=>{setSweep(c.id,+sel.value);again();};rule.append(sel);
    d.append(r1,r2,rule);body.append(d);}
   const L=ledger().slice(0,8);body.append(el('h3',null,'📒 Derniers mouvements'));if(!L.length)body.append(el('p',null,'Rien pour l’instant.'));
   for(const [t,id,amt,why] of L){const name=validId(id)?iconOf(id)+' '+labelOf(id):id==='bank'?'🏦 Banque':'🏛️ QG',d=el('div','mv');d.append(el('span',null,`${new Date(t).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'})} · ${name} · ${why}`),el('b',amt>0?'up':amt<0?'down':'',amt?(amt>0?'+':'−')+fmt(Math.abs(amt)):''));body.append(d);}
  }
  else if(tab==='savings'){const lim=loanLimit(b,groupRevenue());
   body.append(sum([['Trésorerie du QG',fmt(h)],[`Épargne (+${(rate(b)*100).toFixed(1).replace('.',',')} %/nuit jusqu’à ${fmt(savingsCap(b))})`,fmt(b.savings)],['Actions',fmt(portfolio(b))],[`Crédit (${LOAN_RATE*100} %/nuit)`,fmt(b.debt)],['Valeur nette de la banque',fmt(bankWorth({bank:b}))]]));
   body.append(el('p',null,'Banque fictive du groupe. Une nuit dure 5 minutes : l’épargne rapporte, le crédit coûte. Le plafond de crédit suit les recettes de toutes vos entreprises.'));
   sec('Épargne','',[btn('+100',()=>bankDo('deposit',null,100),h>=100),btn('+1 000',()=>bankDo('deposit',null,1000),h>=1000),btn('+ tout',()=>bankDo('deposit',null,h),h>=1),btn('−100',()=>bankDo('withdraw',null,100),b.savings>=100),btn('− tout',()=>bankDo('withdraw',null,b.savings),b.savings>=1)]);
   sec('Crédit',`plafond ${fmt(lim)}`,[btn('+100',()=>bankDo('borrow',null,100),b.debt+100<=lim),btn('+1 000',()=>bankDo('borrow',null,1000),b.debt+1000<=lim),btn('+ max',()=>bankDo('borrow',null,lim-b.debt),b.debt<lim),btn('Rembourser 100',()=>bankDo('repay',null,100),b.debt>0&&h>=1),btn('Tout rembourser',()=>bankDo('repay',null,b.debt),b.debt>0&&h>=1)]);}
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

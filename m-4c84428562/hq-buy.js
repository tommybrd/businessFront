// The purchasing panel of the HQ: every bill of the group in one inbox (paid by the HQ treasury, by hand or by an automatic rule),
// the suppliers of each category of spending, and the savings. Everything is read from and written to holding.js / procure.js.
import {holdDraw} from './hold.js';
import {purchasing,groupBills,payBills,setAutoPay,setReserve,signSupplier,negotiateMore,accounts} from './holding.js';
import {kindOf,labelOf,iconOf} from './instances.js';
import {CATS,SUPPLIERS,supplierOf,multOf,negCost,NEG_STEP,FLOOR} from './procure.js';
import {money as fmtM,num as fmtN} from './money.js';
import {groupTabs} from './group-tabs.js';
const fmt=v=>fmtM(v);
const el=(t,cls,txt)=>{const e=document.createElement(t);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e;};
const TABS=[['bills','🧾 Factures'],['suppliers','🤝 Fournisseurs'],['mkt','📈 Marché'],['aid','🧩 Entraide'],['savings','📉 Économies']];
const nameOf=id=>`${iconOf(id)} ${labelOf(id)}`;
const when=b=>b.late?'EN RETARD (+25 %)':b.left<=0?'à payer maintenant':`échéance dans ${b.left} s`;
export function mountBuy({panel,tabs,body,onChange}){let tab='bills',key='';const shared=groupTabs({body,again:()=>{onChange?.();draw(true);}}),SHARED=['mkt','aid'];
 const held=holdDraw(panel),draw=force=>{if(!force&&held())return;const P=purchasing(),B=groupBills(),heads=()=>{tabs.textContent='';for(const [id,label] of TABS){const x=el('button',null,label+(id==='bills'&&B.length?` (${B.length})`:''));x.type='button';x.setAttribute('aria-pressed',id===tab);x.onclick=()=>{tab=id;draw(true);};tabs.append(x);}},A=accounts(),mine=k=>Object.keys(A).filter(id=>kindOf(id)===k&&A[id].exists),has=k=>mine(k).length,k=JSON.stringify([tab,Math.floor(P.money),B.map(b=>[b.bid,b.amount,b.late,b.queued]),P.sup,P.neg,P.auto,P.reserve,P.saved]);if(SHARED.includes(tab)){const s=tab+B.length;if(s!==key){key=s;heads();body.textContent='';}shared(tab,force);return;}if(!force&&k===key)return;key=k;
  heads();
  body.textContent='';const again=()=>{onChange?.();draw(true);};
  const btn=(label,fn,ok=true,cls)=>{const x=el('button',cls,label);x.type='button';x.disabled=!ok;x.onclick=()=>{fn();again();};return x;};
  const sum=rows=>{const d=el('div','sum');for(const [a,c] of rows)d.append(el('span',null,a),el('b',null,c));return d;};
  if(tab==='bills'){const due=B.reduce((t,b)=>t+b.amount,0),late=B.filter(b=>b.late);
   body.append(sum([['Trésorerie du QG',fmt(P.money)],['Factures en attente',`${B.length} · ${fmt(due)}`],['Dont en retard',late.length?`${late.length} · ${fmt(late.reduce((t,b)=>t+b.amount,0))}`:'aucune']]));
   body.append(el('p',null,'Toutes les factures du groupe arrivent ici. Le QG peut les payer à la place du directeur (plus besoin de passer au bureau), à la main ou automatiquement dès qu’elles arrivent. Une facture en retard coûte 25 % de plus et fait baisser la réputation.'));
   const r=el('div','btns');r.append(btn(`Tout payer · ${fmt(due)}`,()=>payBills('all'),B.length>0&&P.money>=Math.min(...B.map(b=>b.amount))));body.append(r);
   for(const id of Object.keys(A).filter(id=>(kindOf(id)==='arcade'||kindOf(id)==='camping')&&A[id].exists)){const mine=B.filter(b=>b.id===id),d=el('div','xfer');d.append(el('b',null,`${nameOf(id)} · ${mine.length} facture${mine.length>1?'s':''}`));
    const rule=el('label','rule');const cb=el('input');cb.type='checkbox';cb.checked=!!P.auto[id];cb.onchange=()=>{setAutoPay(id,cb.checked);again();};rule.append(cb,document.createTextNode(' Payer automatiquement ses factures dès leur arrivée'));d.append(rule);
    for(const b of mine){const row=el('div','mv');row.append(el('span',b.late?'down':null,`${b.label} · ${when(b)}${b.queued?' · paiement en route':''}`));const x=btn(fmt(b.amount),()=>payBills({id,bid:b.bid}),!b.queued&&P.money>=b.amount,'btn');row.append(x);d.append(row);}
    if(!mine.length)d.append(el('small',null,'Rien à payer.'));body.append(d);}
   const rv=el('label','rule','Réserve minimale de la trésorerie pour les paiements automatiques : ');const sel=el('select');for(const v of [0,500,2000,10000,50000]){const o=el('option',null,v?fmt(v):'aucune');o.value=v;o.selected=P.reserve===v;sel.append(o);}sel.onchange=()=>{setReserve(+sel.value);again();};rv.append(sel);body.append(rv);}
  else if(tab==='suppliers'){body.append(sum([['Trésorerie du QG',fmt(P.money)],['Négociation',`niveau ${P.neg} · −${Math.round((1-NEG_STEP**P.neg)*100)} % partout`]]));
   body.append(el('p',null,'Choisissez un fournisseur par catégorie pour tout le groupe. Un contrat coûte des frais de signature une fois, puis baisse les prix de toutes les entreprises concernées. Plus le contrat couvre d’entreprises, plus la remise de volume est grande.'));
   for(const [c,C] of Object.entries(CATS)){const cur=supplierOf(P,c),m=multOf(P,c,has),d=el('div','xfer');d.append(el('b',null,`${C.icon} ${C.name} · vous payez ${Math.round(m*100)} % du prix catalogue`),el('small',null,`${C.desc}. Entreprises couvertes : ${C.covers.flatMap(mine).map(nameOf).join(', ')||'aucune pour l’instant'}.`));
    for(const s of SUPPLIERS[c]){const row=el('div','mv'),on=s.id===cur.id;row.append(el('span',on?'up':null,`${on?'✅ ':''}${s.name} · ${s.note}`));
     row.append(on?el('b','up','Actuel'):btn(s.setup?`Signer · ${fmt(s.setup)}`:'Revenir',()=>signSupplier(c,s.id),P.money>=s.setup,'btn'));d.append(row);}
    body.append(d);}
   const n=el('div','lvl'),t=el('div');t.append(el('b',null,`🗣️ Négociation · niveau ${P.neg}`),el('small',null,`Chaque niveau retire encore 3 % sur toutes les catégories (jamais moins de ${Math.round(FLOOR*100)} % du prix catalogue). Sans limite.`));n.append(t);
   const nb=el('button','btn',fmt(negCost(P.neg)));nb.type='button';nb.disabled=P.money<negCost(P.neg);nb.onclick=()=>{negotiateMore();again();};n.append(nb);body.append(n);}
  else{const spent=Object.values(P.spent).reduce((t,v)=>t+v,0);
   body.append(sum([['Factures payées par le QG',String(P.paid)],['Montant payé',fmt(spent)],['Économies grâce aux contrats',fmt(P.saved)]]));
   for(const [c,C] of Object.entries(CATS)){const m=multOf(P,c,has),d=el('div','mv');d.append(el('span',null,`${C.icon} ${C.name} · ${supplierOf(P,c).name}`),el('b',m<1?'up':null,m<1?`−${Math.round((1-m)*100)} %`:'prix catalogue'));body.append(d);
    if(P.spent[c])body.append(el('small',null,`Déjà payé : ${fmt(P.spent[c])}`));}
   const tips=[];for(const [c,C] of Object.entries(CATS)){const best=SUPPLIERS[c][SUPPLIERS[c].length-1];if(supplierOf(P,c).id!==best.id&&C.covers.some(has))tips.push(`${C.icon} ${C.name} : « ${best.name} » ferait payer ${Math.round(multOf({...P,sup:{...P.sup,[c]:best.id}},c,has)*100)} % au lieu de ${Math.round(multOf(P,c,has)*100)} %.`);}
   body.append(el('h3',null,'💡 Pistes'));if(!tips.length)tips.push('Tous les meilleurs contrats sont signés : continuez la négociation.');for(const x of tips)body.append(el('div','alert ok',x));}};
 return {draw,open(t){if(t)tab=t;panel.hidden=false;draw(true);},close(){panel.hidden=true;},get isOpen(){return !panel.hidden;}};}

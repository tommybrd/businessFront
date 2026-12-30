// The bank panel of the HQ: transfers between the HQ treasury and each business, the group's savings and loan, the market, and the bank's levels.
// Everything is read from and written to holding.js; nothing here knows the rules of a business.
import {holdDraw} from './hold.js';
import {accounts,transfer,setSweep,ledger,statement,WIRE,wireFee,holdingMoney,bank,bankDo,bankLevel,groupRevenue,bankWorth} from './holding.js';
import {kindOf,labelOf,iconOf,netPage} from './instances.js';
import {listed,rate,loanLimit,portfolio,levelCost,LEVELS,loanRate,loanCost,LOAN_STEPS,NIGHT,YEAR,STOCK_EVERY,savingsCap} from './bank.js';
import {money as fmtM,num as fmtN} from './money.js';
const fmt=v=>fmtM(v),pct=v=>(v*100).toLocaleString('fr-FR',{maximumFractionDigits:1})+' %';
const el=(t,cls,txt)=>{const e=document.createElement(t);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e;};
const TABS=[['transfers','💸 Virements'],['book','📒 Relevés'],['savings','🏦 Épargne et crédit'],['market','📈 Bourse'],['levels','🛠️ Banque']];
function spark(hist){const w=84,h=34,mn=Math.min(...hist),mx=Math.max(...hist),ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox',`0 0 ${w} ${h}`);svg.setAttribute('width',w);svg.setAttribute('height',h);
 const pl=document.createElementNS(ns,'polyline');pl.setAttribute('points',hist.map((v,i)=>`${(i/Math.max(1,hist.length-1)*w).toFixed(1)},${(h-2-(v-mn)/Math.max(.01,mx-mn)*(h-4)).toFixed(1)}`).join(' '));pl.setAttribute('fill','none');pl.setAttribute('stroke',hist[hist.length-1]>=hist[0]?'#2f9e4f':'#e8483a');pl.setAttribute('stroke-width','2');svg.append(pl);return svg;}
export function mountBank({panel,tabs,body,onChange}){let tab='transfers',key='',sure=0,who='hq',month=0;
 const held=holdDraw(panel),draw=force=>{if(!force&&held())return;const h=holdingMoney()??0,A=accounts(),b=bank(),k=JSON.stringify([tab,...(tab==='book'?[who,month,Math.floor(statement(who)?.money??0)]:[]),Math.floor(h),A,b.savings,b.debt,b.slate,sure>Date.now(),b.level,Object.values(b.stocks).map(s=>[s.owned,Math.round(s.price)]),ledger().length]);if(!force&&k===key)return;key=k;
  tabs.textContent='';for(const [id,label] of TABS){const x=el('button',null,label);x.type='button';x.setAttribute('aria-pressed',id===tab);x.onclick=()=>{tab=id;draw(true);};tabs.append(x);}
  body.textContent='';const again=()=>{onChange?.();draw(true);};
  const btn=(label,fn,ok=true)=>{const x=el('button',null,label);x.type='button';x.disabled=!ok;x.onclick=()=>{fn();again();};return x;};
  const sum=(rows)=>{const d=el('div','sum');for(const [a,c] of rows)d.append(el('span',null,a),el('b',null,c));return d;};
  const sec=(title,note,buttons)=>{const hd=el('h3',null,title);if(note)hd.append(el('small',null,note));const r=el('div','btns');r.append(...buttons);body.append(hd,r);return r;};
  // Amounts are shares of what is there (the treasury, a till, the savings, the loan), worked out again at the moment of the touch.
  const shares=(label,of,fn,list=[.1,.25,.5,1],top=()=>Infinity,fee)=>list.map(p=>{const amt=()=>Math.floor(Math.min(of()*p,top())),v=amt();const x=btn('',()=>{const n=amt();if(n>=1)fn(n);},v>=1),k=el('small',null,fmt(v)),f=fee?.(v)??0;if(f)x.title=`Frais : ${fmt(f)}`;k.style.cssText='display:block;font-size:11px;font-weight:700;opacity:.75;white-space:nowrap';x.append(el('span',null,label(p)),k);x.style.cssText='padding:6px 4px;min-width:0';return x;}),four=r=>{r.style.cssText='display:grid;grid-template-columns:repeat(4,1fr);gap:6px';for(const l of r.querySelectorAll('.lab'))l.style.gridColumn='1/-1';return r;};
  const pc=p=>p===1?'Tout':Math.round(p*100)+' %',cash=()=>Math.max(0,holdingMoney()??0);
  if(tab==='transfers'){
   body.append(sum([['Trésorerie du QG',fmt(h)],['Dans les entreprises',fmt(Object.values(A).reduce((t,a)=>t+a.money,0))]]));
   body.append(el('p',null,'Chaque entreprise a sa propre caisse. Envoyez-lui de l’argent pour investir, ou rapatriez ses bénéfices au QG, qui paie la banque, la fondation de nouvelles entreprises et les améliorations du QG.'));
   body.append(el('p',null,`Ces virements sont permis entre sociétés d’un même groupe : une convention de trésorerie les encadre et chacun est noté dans les comptes. La banque prend ${pct(WIRE.rate)} par virement, ${fmt(WIRE.top)} au plus, payés par le QG. Le versement automatique est gratuit.`));
   for(const id of Object.keys(A)){const a=A[id],c={id,icon:iconOf(id),name:labelOf(id)};if(!a?.exists){const d=el('div','xfer');d.append(el('b',null,`${c.icon} ${c.name}`),el('small',null,'Pas encore ouverte : envoyez-lui un capital de départ, il l’attendra.'));const r=el('div','btns');for(const v of [100,500])r.append(btn('→ '+fmt(v),()=>transfer(c.id,v),h>=v));d.append(r);body.append(d);continue;}
    const d=el('div','xfer');d.append(el('b',null,`${c.icon} ${c.name} · caisse ${fmt(a.money)}`));
    const extra=[];if(a.pend)extra.push(a.pend>0?`${fmt(a.pend)} envoyés par le QG, reçus dans un instant`:`${fmt(-a.pend)} demandés par le QG, rapatriés dans un instant`);if(a.tills+a.safe>0)extra.push(`${fmt(a.tills)} en caisses, ${fmt(a.safe)} au coffre`);if(extra.length)d.append(el('small',null,extra.join(' · ')));
    const r1=el('div','btns');r1.append(el('span','lab','Envoyer'));r1.append(...shares(pc,cash,v=>transfer(c.id,v),undefined,undefined,wireFee));
    const r2=el('div','btns');r2.append(el('span','lab','Rapatrier'));r2.append(...shares(pc,()=>Math.max(0,accounts()[c.id]?.money??0),v=>transfer(c.id,-v),undefined,undefined,wireFee));
    const rule=el('label','rule','Versement automatique chaque jour : ');const sel=el('select');for(const p of [0,.25,.5,.75,1]){const o=el('option',null,p?`${Math.round(p*100)} % des recettes`:'aucun');o.value=p;o.selected=Math.abs(a.sweep-p)<.001;sel.append(o);}sel.onchange=()=>{setSweep(c.id,+sel.value);again();};rule.append(sel);
    d.append(four(r1),four(r2),rule);if(netPage(kindOf(c.id)))d.append(el('small',null,'Sa caisse est aussi celle de son réseau : la même part du bénéfice des autres sites est versée chaque mois.'));body.append(d);}
   body.append(btn('📒 Voir les relevés de compte',()=>{tab='book';panel.scrollTop=0;}));
  }
  else if(tab==='book'){const S=statement(who)??(who='hq',statement('hq')),names=[['me','💳 Moi'],['hq','🏛️ QG'],...Object.keys(A).filter(id=>A[id]?.exists).map(id=>[id,iconOf(id)+' '+labelOf(id)])];
   const pick=el('div','btns');for(const [id,n] of names){const x=btn(n,()=>{who=id;month=0;panel.scrollTop=0;});x.setAttribute('aria-pressed',id===who);if(id===who)x.style.cssText='background:#26343f;color:#fff';pick.append(x);}pick.style.marginBottom='10px';body.append(pick);
   const M=S.months,tot=k=>M.reduce((t,m)=>t+m[k],0),n=M.length;body.append(sum([['Solde',fmt(S.money)],...(n?[[`Entrées${n>1?`, sur ${n} mois`:' du mois'}`,(tot('in')>=.5?'+':'')+fmt(tot('in'))],[`Sorties${n>1?`, sur ${n} mois`:' du mois'}`,(tot('out')>=.5?'−':'')+fmt(tot('out'))]]:[])]));
   body.append(el('h3',null,'Mois par mois'));if(!n)body.append(el('p',null,'Le premier relevé arrive à la fin du premier mois.'));
   M.forEach((m,i)=>{const on=i===month,x=el('button','mv');x.type='button';x.setAttribute('aria-expanded',on);x.style.cssText='width:100%;background:none;border-width:1px 0 0;font:inherit;font-size:13px;font-weight:700;color:#26343f;cursor:pointer;padding:9px 0;text-align:left;align-items:center';
    const a=el('span',null,`${on?'▾':'▸'} ${m.cur?'Mois en cours':i===1&&M[0].cur?'Le mois dernier':`Il y a ${M[0].cur?i:i+1} mois`}`),q=el('span');q.append(...(m.in>=.5?[el('b','up','+'+fmt(m.in)),' ']:[]),...(m.out>=.5?[el('b','down','−'+fmt(m.out))]:[]));q.style.cssText='white-space:nowrap;font-variant-numeric:tabular-nums';x.append(a,q);x.onclick=()=>{month=on?-1:i;draw(true);};body.append(x);
    if(on){const line=(t,v,c)=>{const d=el('div','mv');d.style.paddingLeft='16px';d.append(el('span',null,t),el('b',c,v));body.append(d);};line('Solde au début',fmt(m.start));for(const [t,v] of m.lines)line(t,(v>0?'+':'−')+fmt(Math.abs(v)),v>0?'up':'down');line(m.cur?'Solde maintenant':'Solde à la fin',fmt(m.end));}});
   if(n===1)body.append(el('p',null,'Le relevé se remplit mois après mois, jusqu’à 12.'));
   body.append(el('h3',null,'Derniers mouvements'));if(!S.moves.length)body.append(el('p',null,'Rien pour l’instant.'));
   for(const [t,v,why] of S.moves.slice(0,20)){const d=el('div','mv');d.append(el('span',null,(who==='me'?'':new Date(t).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'})+' · ')+why),el('b',v>0?'up':'down',(v>0?'+':'−')+fmt(Math.abs(v))));body.append(d);}
   if(who!=='me'&&who!=='hq')body.append(el('p',null,'Ses ventes et ses charges de chaque jour sont comptées dans les mois. Ici, seulement ses échanges avec le reste du groupe.'));}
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
   for(const k of listed(b)){const st=b.stocks[k.id],row=el('div','stock'),first=st.hist[0],ch=(st.price/first-1)*100,t=el('div');t.append(el('b',null,`${k.name} · ${st.price.toFixed(2)} € `),el('span',ch>=0?'up':'down',`${ch>=0?'+':''}${ch.toFixed(1)} %`));
    const o=el('div',null,st.owned?`${st.owned} titres · ${fmt(st.owned*st.price)} (${st.owned*st.price-st.paid>=0?'+':''}${Math.round(st.owned*st.price-st.paid)} €)`:'Aucun titre');
    const r=el('div','btns');r.append(btn('Acheter 1',()=>bankDo('buy',k.id,1),h>=st.price),btn('Acheter 10',()=>bankDo('buy',k.id,10),h>=st.price*10),btn('Vendre 1',()=>bankDo('sell',k.id,1),st.owned>=1),btn('Tout vendre',()=>bankDo('sell',k.id,st.owned),st.owned>=1));
    row.append(t,spark(st.hist),o,r);body.append(row);}}
  else{body.append(sum([['Trésorerie du QG',fmt(h)]]));body.append(el('p',null,'Améliorez la banque avec la trésorerie du QG.'));
   for(const [id,L] of Object.entries(LEVELS)){const lv=b.level[id],cost=levelCost(b,id),d=el('div','lvl'+(cost==null?' done':'')),t=el('div');t.append(el('b',null,`${L.name} · niveau ${lv}/${L.max}`),el('small',null,L.desc));d.append(t);
    if(cost==null)d.append(el('span',null,'Maximum'));else{const x=el('button',null,fmt(cost),'btn');x.className='btn';x.type='button';x.disabled=h<cost;x.onclick=()=>{bankLevel(id);again();};d.append(x);}body.append(d);}}
 };
 return {draw,open(t,w){if(t)tab=t;if(w){who=w;month=0;}panel.hidden=false;draw(true);},close(){panel.hidden=true;},toggle(){panel.hidden=!panel.hidden;if(!panel.hidden)draw(true);},get isOpen(){return !panel.hidden;}};}

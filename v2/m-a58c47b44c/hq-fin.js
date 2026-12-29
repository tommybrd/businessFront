// Two uses of the same drawing. `pay`: the player's own pay in each business (a fixed part and a share of the profit), dividends and
// contributions, shown inside 💳 Moi (wealth-ui.js). Otherwise, the panel of the group opened from 💰 Bilan: the accounts of each business
// (charges, pay, corporate tax), and the levels that lower charges and taxes.
// Everything is read from and written to holding.js / finance.js.
import {holdDraw} from './hold.js';
import {finView,setPay,setGroupPay,finOpt,payDividend,contribute} from './holding.js';
import {kindOf,labelOf,iconOf} from './instances.js';
import {OPT,optCost,optMult,SOCIAL,FLAT,IS,FIXED,perYear,perDay} from './finance.js';
import {money as fmt} from './money.js';
const el=(t,cls,txt)=>{const e=document.createElement(t);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e;};
const TABS=[['books','📊 Comptes'],['opt','📒 Optimiser']];
const nameOf=id=>`${iconOf(id)} ${labelOf(id)}`,pct=v=>Math.round(v*100)+' %',pc=v=>Number.isFinite(v)?(v*100).toLocaleString('fr-FR',{maximumFractionDigits:Math.abs(v)<.1?1:0})+' %':'—';
// What the group pays now: nothing as soon as the pay is stopped, whatever the last slip said.
const paid=(g,k)=>g.book&&(g.pay.fixed||g.pay.pct)?g.book[k]:0,GSHARES=[0,.01,.02,.05,.1];
const FIXES=[0,12e3,24e3,36e3,50e3,75e3,100e3,150e3,250e3,500e3,1e6,2.5e6,5e6,10e6],SHARES=[0,.05,.1,.15,.2,.3,.4,.5];
export function mountFin({panel,tabs,body,onChange,pay=false}){let tab=pay?'pay':'books',key='',cash={};
 // The cash moves all the time: its lines are refreshed in place, without rebuilding the panel (which would lose the scroll position).
 const groupCash=V=>Object.values(V.rows).reduce((t,r)=>t+r.cash,0),putCash=V=>{for(const [id,e] of Object.entries(cash)){const t=id==='*'?`${fmt(groupCash(V)+V.money)} · dont QG ${fmt(V.money)}`:fmt(V.rows[id]?.cash??0);if(e.textContent!==t)e.textContent=t;}};
 const held=holdDraw(panel),draw=force=>{if(!force&&held())return;const V=finView(),k=JSON.stringify([tab,Math.floor(V.money),Math.floor(V.me),V.opt,V.grp.pay,V.grp.book,Object.values(V.rows).map(r=>[r.pay,r.book?.day,r.owed,r.year?.n])]);if(!force&&k===key){putCash(V);return;}key=k;cash={};
  if(!pay){tabs.textContent='';for(const [id,label] of TABS){const x=el('button',null,label);x.type='button';x.setAttribute('aria-pressed',id===tab);x.onclick=()=>{tab=id;draw(true);};tabs.append(x);}}
  body.textContent='';const again=()=>{onChange?.();draw(true);};
  const btn=(label,fn,ok=true,cls='btn')=>{const x=el('button',cls,label);x.type='button';x.disabled=!ok;x.onclick=()=>{fn();again();};return x;};
  const sum=rows=>{const d=el('div','sum');for(const [a,c] of rows)d.append(el('span',null,a),el('b',null,c));return d;};
  const ids=Object.keys(V.rows).filter(id=>V.rows[id].exists);
  if(tab==='pay'){
   const yr=ids.reduce((t,id)=>{const b=V.rows[id].book;return t+(b&&!b.grace?perYear(b.salary):0);},perYear(paid(V.grp,'salary'))),yrNet=ids.reduce((t,id)=>{const b=V.rows[id].book;return t+(b&&!b.grace?perYear(b.net):0);},perYear(paid(V.grp,'net')));
   body.append(sum([['Mon salaire au rythme actuel',`${fmt(yr)} brut / an · ${fmt(yrNet)} net / an`],['Trésorerie du QG',fmt(V.money)],['Mon taux d’impôt sur le revenu',`${pct(V.rate)} en moyenne · ${pct(V.cmp.marginal)} sur le dernier euro`]]));
   body.append(el('p',null,`Vous dirigez le groupe et chaque entreprise : chacun peut vous payer. Fixez votre salaire, un fixe annuel et une part du bénéfice d’exploitation (la performance). Une journée de jeu compte comme un mois : chaque fin de journée, la caisse de l’entreprise vous verse un douzième du fixe et votre part du bénéfice du jour, s’il y a de quoi, avec ${pct(SOCIAL)} de charges sociales en plus ; il arrive sur votre compte après l’impôt sur le revenu (barème progressif).`));
   if(!ids.length)body.append(el('small',null,'Aucune entreprise ouverte pour l’instant.'));
   const mk=(label,list,cur,show,set)=>{const lab=el('label','rule',label+' ');const sel=el('select');const L=list.includes(cur)?list:[...list,cur].sort((a,b)=>a-b);for(const v of L){const o=el('option',null,show(v));o.value=v;o.selected=v===cur;sel.append(o);}sel.onchange=()=>{set(+sel.value);again();};lab.append(sel);return lab;};
   if(ids.length){const g=V.grp,b=g.book,on=g.pay.fixed||g.pay.pct,d=el('div','xfer'),row=el('div','btns');d.append(el('b',null,'🏛️ Gestion du groupe'));
    row.append(mk('Fixe',FIXES,Math.round(perYear(g.pay.fixed)),v=>v?fmt(v)+' / an':'aucun',v=>setGroupPay(perDay(v),g.pay.pct)),mk('Variable',GSHARES,g.pay.pct,v=>v?pct(v)+' du bénéfice du groupe':'aucune',v=>setGroupPay(g.pay.fixed,v)));d.append(row);
    d.append(el('small',null,!on?`Payée par la trésorerie du QG, en plus de vos salaires. Bénéfice du groupe au dernier mois : ${fmt(g.profit)}, réseaux compris.`:!b?'Première fiche de paie à la fin du mois en cours.':b.salary>0?`Dernière paie (un mois) : ${fmt(b.salary)} brut · ${fmt(b.social)} de charges pour le QG · ${fmt(b.ir)} d’impôt · ${fmt(b.net)} net pour vous, soit ${fmt(perYear(b.net))} net / an${b.salary<b.want-1?'. Réduite : la trésorerie du QG ne suffisait pas':''}`:'Dernier mois : rien, faute de trésorerie au QG ou de bénéfice.'));body.append(d);}
   for(const id of ids){const r=V.rows[id],d=el('div','xfer');d.append(el('b',null,nameOf(id)));const row=el('div','btns');
    row.append(mk('Fixe',FIXES,Math.round(perYear(r.pay.fixed)),v=>v?fmt(v)+' / an':'aucun',v=>setPay(id,perDay(v),r.pay.pct)),mk('Variable',SHARES,r.pay.pct,v=>v?pct(v)+' du bénéfice':'aucune',v=>setPay(id,r.pay.fixed,v)));d.append(row);
    const b=r.book;d.append(el('small',null,!b?'Première fiche de paie à la fin du mois en cours.':b.grace?'Les 2 premiers jours d’une entreprise sont sans charges ni salaire.':b.salary>0?`Dernière paie (un mois) : ${fmt(b.salary)} brut · ${fmt(b.social)} de charges pour l’entreprise · ${fmt(b.ir)} d’impôt · ${fmt(b.net)} net pour vous, soit ${fmt(perYear(b.net))} net / an`:r.pay.fixed||r.pay.pct?'Dernière journée : pas assez de trésorerie ou de bénéfice pour vous payer.':'Vous ne vous versez rien ici pour l’instant.'));body.append(d);}
   body.append(el('h3',null,'💶 Dividendes et apports'));
   body.append(el('p',null,`Le QG peut aussi vous verser des dividendes sur sa trésorerie : la flat tax prend ${pct(FLAT)}, sans charges sociales. Pour 1 000 € de bénéfice, il vous reste environ ${fmt(V.cmp.salary)} en salaire et ${fmt(V.cmp.dividend)} en dividendes (impôt sur les sociétés de ${pct(IS.high)} puis flat tax) : ${V.cmp.salary>V.cmp.dividend?'le salaire est plus avantageux à votre niveau de revenus':'au-delà de ce niveau de salaire, les dividendes deviennent plus avantageux'}.`));
   const dv=el('div','btns');dv.append(el('span','lab','Se verser'));for(const f of [.05,.25,1]){const n=Math.floor(V.money*f);dv.append(btn(f===1?`Tout · ${fmt(n)}`:`${pct(f)} · ${fmt(n)}`,()=>payDividend(n),n>0));}body.append(dv);
   const ap=el('div','btns');ap.append(el('span','lab','Apporter'));for(const f of [.25,1]){const n=Math.floor(V.me*f);ap.append(btn(f===1?`Tout · ${fmt(n)}`:`${pct(f)} · ${fmt(n)}`,()=>contribute(n),n>0));}body.append(ap);
   body.append(el('small',null,'Un apport remet votre argent personnel dans la trésorerie du QG, sans impôt.'));
   const T=V.tot;body.append(el('h3',null,'🧾 Depuis le début'),sum([['Salaires bruts versés',fmt(T.salary)],['Charges sociales',fmt(T.social)],['Impôt sur le revenu',fmt(T.ir)],['Dividendes (flat tax)',`${fmt(T.div)} (${fmt(T.flat)})`]]));}
  else if(tab==='books'){const T=V.tot,G={rev:0,net:0,is:0,chg:0,ebe:0};
   for(const id of ids){const y=V.rows[id].year;G.rev+=y.revenue;G.net+=y.net;G.is+=y.is;G.chg+=y.buy+y.fixed+y.staff+y.upkeep+y.comex;G.ebe+=y.ebe;}
   const of=v=>G.rev>0?` · ${pc(v/G.rev)}`:'';
   body.append(sum([['Chiffre d’affaires du groupe',`${fmt(G.rev)} / an`],['Bénéfice d’exploitation',`${fmt(G.ebe)} / an${of(G.ebe)}`],['Achats, loyer, robots et entretien',`${fmt(G.chg)} / an${of(G.chg)}`],['Impôt sur les sociétés',`${fmt(G.is)} / an${of(G.is)}`],['Résultat net du groupe',`${fmt(G.net)} / an${of(G.net)}`],['Payé depuis le début',`${fmt(T.is)} d’impôt · ${fmt(T.charges)} de charges`],['Cash du groupe','']]));cash['*']=body.lastChild.lastChild;
   body.append(el('p',null,`Une journée de jeu compte comme un mois. Chaque fin de journée, chaque entreprise paie ses achats (matières, énergie, marketing : une part du chiffre d’affaires propre à son métier), son loyer et ses charges fixes (selon sa taille), ses robots (location et maintenance, comme du personnel), l’entretien de ses machines, votre salaire, puis l’impôt sur son bénéfice (${pct(IS.low)} jusqu’à ${fmt(perYear(IS.upTo))} par an, ${pct(IS.high)} au-delà). Les montants ci-dessous sont ceux des 12 derniers mois, ou une projection sur un an pour une entreprise plus jeune, avec leur part du chiffre d’affaires. Une perte réduit l’impôt des mois suivants ; sans trésorerie, ce qui n’est pas payé attend le mois suivant.`));
   for(const id of ids){const r=V.rows[id],y=r.year,c=r.charges,d=el('div','xfer');d.append(el('b',null,nameOf(id)));
    if(c){const F=FIXED[kindOf(id)]??{};d.append(el('small',null,`Au niveau actuel, par an : achats ${pc(c.buyRate)} du CA (${F.buyWhat??'achats'}) · ${fmt(perYear(c.fixed))} de charges fixes (${F.what??'frais généraux'}) · ${fmt(perYear(c.staff))} pour ${c.robots} robot${c.robots>1?'s':''} (location et maintenance) · ${fmt(perYear(c.upkeep))} d’entretien de ${c.machines} niveau${c.machines>1?'x':''} de machines`));}
    const row=(a,v,neg,share,cls='mv')=>{const m=el('div',cls),b=el('b',neg?'down':null,v);m.append(el('span',null,a),b,el('i','pc',share));d.append(m);return b;};
    if(!y.n)d.append(el('small',null,r.book?.grace?'Ses 2 premiers mois sont offerts (création d’entreprise) : pas encore de comptes.':'Pas encore de mois clos.'));
    else{d.append(el('small',null,y.n>=12?'Sur les 12 derniers mois':`Projection sur un an, d’après ${y.n} mois connu${y.n>1?'s':''}`));
     row('','Par an',false,'% du CA','mv head');
     const L=[['Chiffre d’affaires',y.revenue,0]];if(y.sat>0)L.push(['Marché saturé (manque à gagner)',y.sat,-1]);
     L.push(['Achats, énergie et marketing',y.opex+y.buy,-1],['Loyer et charges fixes',y.fixed,-1],['Robots (location et maintenance)',y.staff,-1],['Entretien des machines',y.upkeep,-1],...(y.comex>0?[['Salaires du comex',y.comex,-1]]:[]),...(y.grow>0?[['Croissance accélérée',y.grow,-1]]:[]),['Bénéfice d’exploitation',y.ebe,0],['Votre salaire + charges sociales',y.salary+y.social,-1],['Résultat avant impôt',y.result,0],['Impôt sur les sociétés',y.is,-1],['Résultat net',y.net,0]);
     for(const [a,v,sg] of L){const neg=sg<0&&Math.round(v)!==0;row(a,neg?`−${fmt(v)}`:fmt(v),neg||v<0,pc(y.share(v)));}
     }
    cash[id]=row('Cash (en caisse maintenant)',fmt(r.cash),false,'');if(r.owed>0)row('Reste à payer',fmt(r.owed),true,'');if(r.carry>0)row('Déficits à reporter',fmt(r.carry),false,'');
    body.append(d);}
   putCash(V);
   if(!ids.length)body.append(el('small',null,'Aucune entreprise ouverte pour l’instant.'));}
  else{body.append(sum([['Trésorerie du QG',fmt(V.money)]]));
   body.append(el('p',null,'Des leviers pour tout le groupe, payés par le QG, sans limite : chaque niveau économise un peu moins que le précédent, jamais en dessous d’un plancher.'));
   for(const [k,O] of Object.entries(OPT)){const n=V.opt[k],m=optMult(V.opt,k),c=optCost(V.opt,k),d=el('div','lvl'),t=el('div');
    t.append(el('b',null,`${O.icon} ${O.name} · niveau ${n}`),el('small',null,`${O.desc}. Aujourd’hui : ${k==='tax'?'bénéfice imposé à':'vous payez'} ${pct(m)}${m<=O.floor+1e-9?' (plancher atteint)':''}.`));d.append(t);
    const b=el('button','btn',fmt(c));b.type='button';b.disabled=V.money<c||m<=O.floor+1e-9;b.onclick=()=>{finOpt(k);again();};d.append(b);body.append(d);}}};
 return {draw,open(t){if(t)tab=t;panel.hidden=false;draw(true);},close(){panel.hidden=true;},get isOpen(){return !panel.hidden;}};}

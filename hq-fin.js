// The pay & taxes panel of the HQ: the player's own pay in each business (a fixed part and a share of the profit), dividends and the
// player's own account, the accounts of each business's last day (charges, pay, corporate tax), and the levels that lower charges and taxes.
// Everything is read from and written to holding.js / finance.js.
import {finView,setPay,finOpt,payDividend,contribute} from './holding.js';
import {kindOf,labelOf,iconOf} from './instances.js';
import {OPT,optCost,optMult,SOCIAL,FLAT,IS,FIXED,perYear,perDay} from './finance.js';
import {money as fmt} from './money.js';
const el=(t,cls,txt)=>{const e=document.createElement(t);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e;};
const TABS=[['pay','💼 Ma paie'],['books','📊 Comptes'],['opt','📒 Optimiser']];
const nameOf=id=>`${iconOf(id)} ${labelOf(id)}`,pct=v=>Math.round(v*100)+' %';
const FIXES=[0,12e3,24e3,36e3,50e3,75e3,100e3,150e3,250e3,500e3,1e6,2.5e6,5e6,10e6],SHARES=[0,.05,.1,.15,.2,.3,.4,.5];
export function mountFin({panel,tabs,body,onChange}){let tab='pay',key='';
 const draw=force=>{const V=finView(),k=JSON.stringify([tab,Math.floor(V.money),Math.floor(V.me),V.opt,Object.values(V.rows).map(r=>[r.pay,r.book?.day,r.owed])]);if(!force&&k===key)return;key=k;
  tabs.textContent='';for(const [id,label] of TABS){const x=el('button',null,label);x.type='button';x.setAttribute('aria-pressed',id===tab);x.onclick=()=>{tab=id;draw(true);};tabs.append(x);}
  body.textContent='';const again=()=>{onChange?.();draw(true);};
  const btn=(label,fn,ok=true,cls='btn')=>{const x=el('button',cls,label);x.type='button';x.disabled=!ok;x.onclick=()=>{fn();again();};return x;};
  const sum=rows=>{const d=el('div','sum');for(const [a,c] of rows)d.append(el('span',null,a),el('b',null,c));return d;};
  const ids=Object.keys(V.rows).filter(id=>V.rows[id].exists);
  if(tab==='pay'){
   const yr=ids.reduce((t,id)=>{const b=V.rows[id].book;return t+(b&&!b.grace?perYear(b.salary):0);},0),yrNet=ids.reduce((t,id)=>{const b=V.rows[id].book;return t+(b&&!b.grace?perYear(b.net):0);},0);
   body.append(sum([['Mon compte personnel',fmt(V.me)],['Mon salaire au rythme actuel',`${fmt(yr)} brut / an · ${fmt(yrNet)} net / an`],['Trésorerie du QG',fmt(V.money)],['Mon taux d’impôt sur le revenu',`${pct(V.rate)} en moyenne · ${pct(V.cmp.marginal)} sur le dernier dollar`]]));
   body.append(el('p',null,`Vous êtes le directeur de chaque entreprise : fixez votre salaire, un fixe annuel et une part du bénéfice d’exploitation (la performance). Une journée de jeu compte comme un mois : chaque fin de journée, la caisse de l’entreprise vous verse un douzième du fixe et votre part du bénéfice du jour, s’il y a de quoi, avec ${pct(SOCIAL)} de charges sociales en plus ; il arrive sur votre compte après l’impôt sur le revenu (barème progressif).`));
   if(!ids.length)body.append(el('small',null,'Aucune entreprise ouverte pour l’instant.'));
   for(const id of ids){const r=V.rows[id],d=el('div','xfer');d.append(el('b',null,nameOf(id)));const row=el('div','btns');
    const mk=(label,list,cur,show,set)=>{const lab=el('label','rule',label+' ');const sel=el('select');const L=list.includes(cur)?list:[...list,cur].sort((a,b)=>a-b);for(const v of L){const o=el('option',null,show(v));o.value=v;o.selected=v===cur;sel.append(o);}sel.onchange=()=>{set(+sel.value);again();};lab.append(sel);return lab;};
    row.append(mk('Fixe',FIXES,Math.round(perYear(r.pay.fixed)),v=>v?fmt(v)+' / an':'aucun',v=>setPay(id,perDay(v),r.pay.pct)),mk('Variable',SHARES,r.pay.pct,v=>v?pct(v)+' du bénéfice':'aucune',v=>setPay(id,r.pay.fixed,v)));d.append(row);
    const b=r.book;d.append(el('small',null,!b?'Première fiche de paie à la fin de sa journée en cours.':b.grace?'Les 2 premiers jours d’une entreprise sont sans charges ni salaire.':b.salary>0?`Dernière paie (un mois) : ${fmt(b.salary)} brut · ${fmt(b.social)} de charges pour l’entreprise · ${fmt(b.ir)} d’impôt · ${fmt(b.net)} net pour vous, soit ${fmt(perYear(b.net))} net / an`:r.pay.fixed||r.pay.pct?'Dernière journée : pas assez de trésorerie ou de bénéfice pour vous payer.':'Vous ne vous versez rien ici pour l’instant.'));body.append(d);}
   body.append(el('h3',null,'💶 Dividendes et apports'));
   body.append(el('p',null,`Le QG peut aussi vous verser des dividendes sur sa trésorerie : la flat tax prend ${pct(FLAT)}, sans charges sociales. Pour 1 000 $ de bénéfice, il vous reste environ ${fmt(V.cmp.salary)} en salaire et ${fmt(V.cmp.dividend)} en dividendes (impôt sur les sociétés de ${pct(IS.high)} puis flat tax) : ${V.cmp.salary>V.cmp.dividend?'le salaire est plus avantageux à votre niveau de revenus':'au-delà de ce niveau de salaire, les dividendes deviennent plus avantageux'}.`));
   const dv=el('div','btns');dv.append(el('span','lab','Se verser'));for(const f of [.05,.25,1]){const n=Math.floor(V.money*f);dv.append(btn(f===1?`Tout · ${fmt(n)}`:`${pct(f)} · ${fmt(n)}`,()=>payDividend(n),n>0));}body.append(dv);
   const ap=el('div','btns');ap.append(el('span','lab','Apporter'));for(const f of [.25,1]){const n=Math.floor(V.me*f);ap.append(btn(f===1?`Tout · ${fmt(n)}`:`${pct(f)} · ${fmt(n)}`,()=>contribute(n),n>0));}body.append(ap);
   body.append(el('small',null,'Un apport remet votre argent personnel dans la trésorerie du QG, sans impôt.'));
   const T=V.tot;body.append(el('h3',null,'🧾 Depuis le début'),sum([['Salaires bruts versés',fmt(T.salary)],['Charges sociales',fmt(T.social)],['Impôt sur le revenu',fmt(T.ir)],['Dividendes (flat tax)',`${fmt(T.div)} (${fmt(T.flat)})`]]));}
  else if(tab==='books'){const T=V.tot;
   body.append(sum([['Impôt sur les sociétés payé',fmt(T.is)],['Charges fixes et entretien',fmt(T.charges)],['Impôt sur les sociétés',`${pct(IS.low)} jusqu’à ${fmt(IS.upTo)} de bénéfice par jour, ${pct(IS.high)} au-delà`]]));
   body.append(el('p',null,'Chaque fin de journée, chaque entreprise paie ses charges fixes (assurances, comptable, locaux, taxes locales), l’entretien de ses robots et de ses machines, votre salaire, puis l’impôt sur son bénéfice. Une journée en perte réduit l’impôt des suivantes (report des déficits). Sans trésorerie, ce qui n’est pas payé attend le lendemain.'));
   for(const id of ids){const r=V.rows[id],b=r.book,c=r.charges,d=el('div','xfer');d.append(el('b',null,nameOf(id)));
    if(c)d.append(el('small',null,`Charges d’une journée : ${fmt(c.fixed)} de fixes (${FIXED[kindOf(id)]?.what??'frais généraux'}) + ${fmt(c.upkeep)} d’entretien (${c.robots} robot${c.robots>1?'s':''}, ${c.machines} niveau${c.machines>1?'x':''} de machines)`));
    if(!b)d.append(el('small',null,'Pas encore de journée close.'));else if(b.grace)d.append(el('small',null,`Jour ${b.day} : offert (création d’entreprise).`));
    else{const L=[[`Chiffre d’affaires (jour ${b.day})`,fmt(b.revenue)],['Achats et frais',`−${fmt(b.opex)}`],['Charges fixes',`−${fmt(b.fixed)}`],['Entretien robots et machines',`−${fmt(b.upkeep)}`],['Bénéfice d’exploitation',fmt(b.ebe)],['Votre salaire + charges sociales',`−${fmt(b.salary+b.social)}`],['Résultat avant impôt',fmt(b.result)],['Impôt sur les sociétés',`−${fmt(b.is)}`],['Résultat net',fmt(b.result-b.is)]];
     if(b.sat>0)L.splice(1,0,['Marché saturé (manque à gagner)',`−${fmt(b.sat)}`]);if(b.carry>0)L.push(['Déficits à reporter',fmt(b.carry)]);if(r.owed>0)L.push(['Reste à payer',fmt(r.owed)]);
     for(const [a,v] of L){const m=el('div','mv');m.append(el('span',null,a),el('b',/^−/.test(v)?'down':null,v));d.append(m);}}
    body.append(d);}
   if(!ids.length)body.append(el('small',null,'Aucune entreprise ouverte pour l’instant.'));}
  else{body.append(sum([['Trésorerie du QG',fmt(V.money)]]));
   body.append(el('p',null,'Des leviers pour tout le groupe, payés par le QG, sans limite : chaque niveau économise un peu moins que le précédent, jamais en dessous d’un plancher.'));
   for(const [k,O] of Object.entries(OPT)){const n=V.opt[k],m=optMult(V.opt,k),c=optCost(V.opt,k),d=el('div','lvl'),t=el('div');
    t.append(el('b',null,`${O.icon} ${O.name} · niveau ${n}`),el('small',null,`${O.desc}. Aujourd’hui : ${k==='tax'?'bénéfice imposé à':'vous payez'} ${pct(m)}${m<=O.floor+1e-9?' (plancher atteint)':''}.`));d.append(t);
    const b=el('button','btn',fmt(c));b.type='button';b.disabled=V.money<c||m<=O.floor+1e-9;b.onclick=()=>{finOpt(k);again();};d.append(b);body.append(d);}}};
 return {draw,open(t){if(t)tab=t;panel.hidden=false;draw(true);},close(){panel.hidden=true;},get isOpen(){return !panel.hidden;}};}

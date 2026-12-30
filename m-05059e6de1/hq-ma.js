// The M&A panel of the HQ: what each business is worth and why, selling it, opening its capital, the stock market, competitors to buy and
// the levels of the desk. Rules in ma.js, money and saves in holding.js; the offices (which business is where) belong to hq.js (`ctx`).
import {holdDraw} from './hold.js';
import {sheetOf,sheetRows,sheetWarn,marginOf,keepRows} from './sheet.js';
import {maView,maSale,maAccept,maIpo,maSellShares,maBuyShares,maBuyDeal,maDesk} from './holding.js';
import {COMPANIES} from './companies.js';
import {kindOf,labelOf,iconOf} from './instances.js';
import {SECTORS,SHARES,IPO_MIN,IPO_FEE,DESK,deskCost,ipoPrice,buySharesPrice,bidBonus,auditTime,dealCount,dealDiscount} from './ma.js';
import {money as fmtM,num as fmtN} from './money.js';
import {groupTabs} from './group-tabs.js';
const fmt=v=>fmtM(v),pct=v=>Math.round(v*100)+' %';
const el=(t,cls,txt)=>{const e=document.createElement(t);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e;};
// Who gets what of the price of a sale: the HQ, the player for their own shares, the other shareholders.
const share=(r,p)=>{const o=Math.max(0,1-r.owned-r.me);return [`QG ${pct(r.owned)}, ${fmt(p*r.owned)}`,...(r.me>.0005?[`vous ${pct(r.me)}, ${fmt(p*r.me)} avant impôt`]:[]),...(o>.0005?[`autres actionnaires ${pct(o)}, ${fmt(p*o)}`]:[])].join(' · ');};
const TABS=[['value','💎 Valeur'],['sell','🤝 Cession'],['market','🔔 Bourse'],['buy','🛒 Rachats'],['riv','⚔️ Rivaux'],['desk','🛠️ Comptoir']];
const ok0=(d,V)=>V.money>=d.price,sheet=rows=>{const s=el('div','sheet');for(const [a,v,c] of rows){const r=el('div',c||null);r.append(el('span',null,a),el('b',null,v));s.append(r);}return s;};
const co=id=>COMPANIES.find(c=>c.id===kindOf(id)),nameOf=id=>`${iconOf(id)} ${labelOf(id)}`;
function spark(hist){const w=84,h=30,mn=Math.min(...hist),mx=Math.max(...hist),ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox',`0 0 ${w} ${h}`);svg.setAttribute('width',w);svg.setAttribute('height',h);
 const pl=document.createElementNS(ns,'polyline');pl.setAttribute('points',hist.map((v,i)=>`${(i/Math.max(1,hist.length-1)*w).toFixed(1)},${(h-2-(v-mn)/Math.max(.01,mx-mn)*(h-4)).toFixed(1)}`).join(' '));
 pl.setAttribute('fill','none');pl.setAttribute('stroke',hist[hist.length-1]>=hist[0]?'#2f9e4f':'#e8483a');pl.setAttribute('stroke-width','2');svg.append(pl);return svg;}
export function mountMa({panel,tabs,body,ctx,onChange}){let tab='value',key='';const shared=groupTabs({body,again:()=>{onChange?.();draw(true);}});
 const held=holdDraw(panel),draw=force=>{if(!force&&held())return;const V=maView(),R=V.rows,ids=Object.keys(R),now=V.now,M=V.ma,heads=()=>{tabs.textContent='';for(const [id,label] of TABS){const x=el('button',null,label);x.type='button';x.setAttribute('aria-pressed',id===tab);x.onclick=()=>{tab=id;draw(true);};tabs.append(x);}};
  if(tab==='riv'){if(key!=='riv'){key='riv';heads();body.textContent='';}shared('riv',force);return;}
  const k=JSON.stringify([tab,Math.floor(V.money/10),ids.map(id=>[R[id].value,R[id].owned,R[id].list?.price,R[id].sale&&(R[id].bids?.length??-1),R[id].open]),M.deals.map(d=>d.id),M.level,
   ids.some(id=>R[id].sale&&!R[id].bids?.length)||tab==='buy'?Math.floor(now/1000):0]);if(!force&&k===key)return;key=k;
  heads();
  body.textContent='';const again=()=>{onChange?.();draw(true);};
  const btn=(label,fn,ok=true,cls)=>{const x=el('button',cls,label);x.type='button';x.disabled=!ok;x.onclick=()=>{fn();again();};return x;};
  const sum=rows=>{const d=el('div','sum');for(const [a,c] of rows)d.append(el('span',null,a),el('b',null,c));return d;};
  const mine=ids.reduce((t,id)=>t+R[id].value*R[id].owned,0);
  if(!ids.length){body.append(el('p',null,'Aucune entreprise dans le groupe : ouvrez un bureau dans le hall ou rachetez un concurrent (onglet 🛒 Rachats).'));}
  if(tab==='value'){body.append(sum([['Trésorerie du QG',fmt(V.money)],['Valeur des entreprises (part du groupe)',fmt(mine)]]));
   body.append(el('p',null,'Ce que vaut chaque entreprise : sa trésorerie, la moitié du prix de ses robots, et un multiple de son bénéfice récent selon le secteur, la croissance et la réputation, moins les factures impayées. C’est cette valeur que comptent la Valorisation du groupe, les acheteurs et la bourse.'));
   for(const id of ids){const r=R[id],S=SECTORS[kindOf(id)],d=el('div','xfer');d.append(el('b',null,`${nameOf(id)} · ${fmt(r.value)}${r.owned<1?` · le groupe en détient ${pct(r.owned)}`:''}`));
    if(r.empty){d.append(el('small',null,'Pas encore ouverte : elle vaut son prix sur le papier. Entrez-y pour la faire grandir.'));body.append(d);continue;}
    const lines=[['💰 Trésorerie',r.cash],['🤖 Robots (50 % de leur prix)',r.robots],[`🏪 Fonds de commerce · ${fmt(r.revenue)}/mois × ${pct(r.margin)} de marge × ${r.mult} mois`,r.goodwill],...(r.network?[['🌍 Implantations',r.network]]:[]),['🧾 Factures impayées',-r.debts]];
    for(const [a,v] of lines){if(!v)continue;const m=el('div','mv');m.append(el('span',null,a),el('b',v<0?'down':null,(v<0?'− ':'+ ')+fmt(Math.abs(v))));d.append(m);}
    const why=[`Secteur ${S?.label??''}`,`croissance ${r.growth>=0?'+':''}${pct(r.growth)}`,`réputation ×${r.rep.toFixed(2).replace('.',',')}`];if(r.demand>1)why.push(`clientèle rachetée +${pct(r.demand-1)}`);
    if(r.value<=r.floor)why.push('valeur plancher (prix de fondation)');d.append(el('small',null,why.join(' · ')));
    if(r.days.length>1){const w=el('div','btns');w.append(el('span','lab','Recettes'),spark(r.days.map(x=>x[1])));d.append(w);}body.append(d);}
   body.append(el('h3',null,'💡 Faire monter la valeur'));for(const t of ['Des recettes en hausse plusieurs mois de suite (la croissance compte jusqu’à ×1,8).','Une bonne réputation, aucun client ni prospect laissé sans réponse.','Payer les factures (la Direction des achats peut le faire seule).','Racheter des concurrents : leur clientèle s’ajoute à la vôtre.'])body.append(el('div','alert ok',t));}
  else if(tab==='sell'){body.append(sum([['Trésorerie du QG',fmt(V.money)],['Audit des acheteurs',`${auditTime(M)} s`],['Bonus sur les offres',`+${pct(bidBonus(M))}`]]));
   body.append(el('p',null,'Mettez une entreprise en vente : après l’audit, des acheteurs font leurs offres (valables 10 minutes, puis un nouveau tour). La vente libère son bureau et archive sa partie. Pour n’en vendre qu’une part et garder le contrôle, passez par 👔 Direction.'));
   for(const id of ids){const r=R[id],d=el('div','xfer');d.append(el('b',null,`${nameOf(id)} · valeur ${fmt(r.value)} · détenue à ${pct(r.owned)}`));
    if(r.sale){if(!r.bids?.length)d.append(el('small',null,`🔎 Audit en cours… offres dans ${Math.max(0,Math.ceil((r.sale.ready-now)/1000))} s`));
     else{if(r.open)d.append(el('small','down','Fermez l’onglet où elle est ouverte pour pouvoir la céder.'));
      for(const b of r.bids){const m=el('div','mv');m.append(el('span',null,`${b.who} · ${fmt(b.price)} (${b.price>=r.value?'+':''}${pct(b.price/r.value-1)})· encore ${Math.max(0,Math.ceil((b.until-now)/60000))} min`));
       m.append(btn('Accepter',()=>{if(confirm(`Céder ${labelOf(id)} pour ${fmt(b.price)} ? ${r.owned<.9995?`Partage : ${share(r,b.price)}. `:''}Sa partie sera archivée et son bureau libéré. C’est définitif.`)){const got=maAccept(id,b.id);if(got!=null)ctx.sold(id,got);}},!r.open,'btn'));d.append(m);if(r.owned<.9995)d.append(el('small',null,'Partagé selon les parts : '+share(r,b.price)));}}
     d.append(btn('Retirer de la vente',()=>maSale(id,false)));}
    else{const row=el('div','btns');row.append(btn('🤝 Mettre en vente',()=>maSale(id,true),(!r.empty||r.value>0)&&!r.refused));
     if(!r.empty)row.append(btn('👔 Actionnaires',()=>ctx.board(id)));
     d.append(row);if(r.refused)d.append(el('small','down','Vos actionnaires refusent la vente : remontez leur confiance dans 👔 Direction.'));else if(r.out>0)d.append(el('small',null,`Actionnaires privés : ${pct(r.out)}.`));}
    body.append(d);}
   if(M.done.length){body.append(el('h3',null,'📜 Opérations'));for(const o of M.done.slice(0,6)){const m=el('div','mv');m.append(el('span',null,`${new Date(o.at).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'})} · ${o.what==='sale'?'Cession de '+(o.name??nameOf(o.id)):'Rachat de '+o.name}`),el('b',o.what==='sale'?'up':'down',(o.what==='sale'?'+ ':'− ')+fmt(o.what==='sale'?o.got:o.price)));body.append(m);}}}
  else if(tab==='market'){body.append(sum([['Trésorerie du QG',fmt(V.money)],['Seuil d’introduction',fmt(IPO_MIN)+' de valeur'],['Frais d’introduction',pct(IPO_FEE)]]));
   body.append(el('p',null,`Introduisez une entreprise en bourse : ${SHARES.toLocaleString('fr-FR')} actions, vous en vendez une partie au public (10 à 49 %) et touchez l’argent tout de suite. Le cours suit ensuite la valeur de l’entreprise, avec l’humeur du marché. Vous pouvez vendre d’autres actions ou les racheter.`));
   for(const id of ids){const r=R[id],L=r.list,d=el('div','xfer');
    if(L){const first=L.hist[0],ch=L.price/first-1;const t=el('div');t.append(el('b',null,`${nameOf(id)} · ${L.price.toFixed(2).replace('.',',')} € `),el('span',ch>=0?'up':'down',`${ch>=0?'+':''}${(ch*100).toFixed(1).replace('.',',')} %`));d.append(t,spark(L.hist));
     d.append(el('small',null,`Capitalisation ${fmt(L.price*SHARES)} · valeur ${fmt(r.value)} · ${L.float.toLocaleString('fr-FR')} actions au public (${pct(L.float/SHARES)}), vous détenez ${pct(r.owned)}`));
     const row=el('div','btns'),n=50;if(r.room*SHARES>=n)row.append(btn(`Vendre ${n} actions · +${fmt(n*L.price*.98)}`,()=>maSellShares(id,n),!r.refused));
     row.append(btn(`Racheter ${Math.min(n,L.float)} · ${fmt(buySharesPrice(M,id,n))}`,()=>maBuyShares(id,n),V.money>=buySharesPrice(M,id,n)));
     row.append(btn(`Tout racheter (retrait de la cote) · ${fmt(buySharesPrice(M,id,L.float))}`,()=>maBuyShares(id,L.float),V.money>=buySharesPrice(M,id,L.float)));d.append(row);}
    else{d.append(el('b',null,`${nameOf(id)} · valeur ${fmt(r.value)}`));
     if(r.value<IPO_MIN||r.empty){d.append(el('small',null,`Pas encore cotable : il faut une valeur de ${fmt(IPO_MIN)} (${pct(Math.min(1,r.value/IPO_MIN))} du chemin).`));}
     else if(r.sale)d.append(el('small',null,'En vente : retirez-la de la vente pour l’introduire en bourse.'));
     else{const p=ipoPrice(M,r);d.append(el('small',null,`Prix d’introduction : ${p.toFixed(2).replace('.',',')} € par action (valeur ${(r.value/SHARES).toFixed(2).replace('.',',')} €)`));
      const row=el('div','btns');for(const f of [.1,.25,.49])if(f<=r.room+1e-9)row.append(btn(`🔔 ${pct(f)} · +${fmt(Math.round(SHARES*f)*p*(1-IPO_FEE))}`,()=>maIpo(id,f),!r.refused));d.append(row);}}
    body.append(d);}}
  else if(tab==='buy'){const left=Math.max(0,Math.ceil((M.deals[0]?.until??now)-now)/60000);
   body.append(sum([['Trésorerie du QG',fmt(V.money)],['Entreprises à reprendre',`${M.deals.length} (réseau : ${dealCount(M)})`],['Remise sur les rachats',`−${pct(dealDiscount(M))}`]]));
   body.append(el('p',null,'Deux façons de reprendre un concurrent. Fusionner : ses clients et sa trésorerie vont à une de vos entreprises du même métier. Garder : il devient une entreprise de plus, à aménager dans un bureau libre.'));
   for(const d0 of M.deals){const same=ids.filter(id=>kindOf(id)===d0.kind),slot=ctx.freeSlot()>=0,c=co(d0.kind),d=el('div','xfer');
    d.append(el('b',null,`${c?.icon??''} ${d0.name} · ${SECTORS[d0.kind].label} · ${d0.tag}`));if(!ok0(d0,V))d.append(el('small','down',`Il manque ${fmt(d0.price-V.money)} à la trésorerie du QG.`));
    d.append(el('small',null,`Recettes ${fmt(d0.rev*12)} par an · trésorerie ${fmt(d0.cash)} · clientèle +${pct(d0.clients)} · offre valable ${Math.max(0,Math.ceil((d0.until-now)/60000))} min`));
    const row=el('div','btns'),ok=V.money>=d0.price;
    for(const id of same){const y=R[id].year,sh=sheetOf({price:d0.price,cash:d0.cash,year:y.revenue,more:d0.clients/R[id].demand,margin:marginOf(d0.kind,y),lost:R[id].lost});d.append(el('b','shh',`➕ Fusionner avec ${labelOf(id)}`),y.revenue>0?sheet(sheetRows(sh)):el('small',null,'Cette entreprise n’a pas encore de ventes : ses comptes diront ce que la fusion rapporte.'));const w=y.revenue>0?sheetWarn(sh):'';if(w)d.append(el('small','down','⚠️ '+w));const g=el('div','btns');g.append(btn(`Fusionner · ${fmt(d0.price)}`,()=>maBuyDeal(d0.id,id),ok&&!R[id].refused));d.append(g);}if(same.length&&same.every(id=>R[id].refused))d.append(el('small','down','Vos actionnaires refusent cette fusion : remontez leur confiance dans 👔 Direction.'));
    d.append(el('b','shh',`🏢 Garder « ${d0.name} » dans un bureau`),sheet(keepRows(d0)));row.append(btn(`Garder · ${fmt(d0.price)}`,()=>{if(ctx.freeSlot()<0)return;const t=ctx.nextId(d0.kind);if(maBuyDeal(d0.id,t))ctx.adopt(d0.kind,d0.name);},ok&&slot));
    if(!slot)d.append(el('small',null,'Aucun bureau libre pour la garder à part : construisez-en un au bout du hall.'));d.append(row);body.append(d);}
   if(!M.deals.length)body.append(el('p',null,'Aucune affaire pour le moment : revenez dans quelques minutes.'));
   body.append(el('small',null,`Nouvelles affaires toutes les ${Math.round(8/(1+.25*M.level.network))} min environ${left?'':''}.`));}
  else{body.append(sum([['Trésorerie du QG',fmt(V.money)]]));body.append(el('p',null,'Les niveaux du comptoir, payés par la trésorerie du QG. Sans limite.'));
   for(const [id,L] of Object.entries(DESK)){const lv=M.level[id]|0,cost=deskCost(M,id),d=el('div','lvl'),t=el('div');
    const now2=id==='analysts'?`offres +${pct(bidBonus(M))}`:id==='network'?`${dealCount(M)} affaires à la fois`:`audit ${auditTime(M)} s · rachats −${pct(dealDiscount(M))}`;
    t.append(el('b',null,`${L.name} · niveau ${lv}`),el('small',null,`${L.desc} (aujourd’hui : ${now2})`));d.append(t);const x=el('button','btn',fmt(cost));x.type='button';x.disabled=V.money<cost;x.onclick=()=>{maDesk(id);again();};d.append(x);body.append(d);}}};
 return {draw,open(t){if(t)tab=t;panel.hidden=false;draw(true);},close(){panel.hidden=true;},get isOpen(){return !panel.hidden;}};}

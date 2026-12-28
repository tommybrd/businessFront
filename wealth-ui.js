// The panel « Mon patrimoine »: what the player does with the money of the account « Moi ». Opened from the chip 💳 Moi, in every game and at the
// HQ, so it brings its own box and style. Rules in wealth.js, storage in holding.js; the rows are drawn by biz-cards.js (patched in place).
import {ownView,ownAct,shareDo} from './holding.js';
import * as W from './wealth.js';
import {makeCards} from './biz-cards.js';
import {money as fmt} from './money.js';
const CSS=`#ownpanel{position:fixed;right:12px;bottom:max(64px,calc(env(safe-area-inset-bottom) + 64px));z-index:30;width:min(440px,calc(100vw - 24px));max-height:min(calc(100dvh - 150px),720px);overflow:auto;background:#fffffff7;color:#26343f;border-radius:16px;box-shadow:0 8px 30px #0004;padding:0 14px 14px;box-sizing:border-box;font-family:Inter,ui-sans-serif,system-ui,-apple-system,sans-serif}#ownpanel[hidden]{display:none}
#ownpanel header{position:sticky;top:0;z-index:1;background:#fff;display:flex;justify-content:space-between;align-items:center;font-size:16px;padding:12px 0 8px}#ownpanel header button{border:0;background:#eef2f4;border-radius:8px;width:36px;height:36px;font-size:14px;cursor:pointer}
#ownpanel .ot{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin:4px 0 8px}#ownpanel .ot button{border:0;border-radius:9px;background:#eef2f4;padding:8px 4px;min-height:40px;font:inherit;font-size:12.5px;font-weight:800;color:#26343f;cursor:pointer}#ownpanel .ot button[aria-pressed="true"]{background:#26343f;color:#fff}
#ownpanel .osum{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:4px 0}#ownpanel .osum div{background:#f4f7f9;border-radius:12px;padding:8px 11px}#ownpanel .osum small{display:block;font-size:11px;font-weight:700;color:#6b7a84}#ownpanel .osum b{font-size:19px;font-variant-numeric:tabular-nums}
#ownpanel svg.och{display:block;width:100%;height:70px;background:#f4f7f9;border-radius:10px;margin:8px 0 2px}#ownpanel .grp{font-size:12px;font-weight:900;text-transform:uppercase;letter-spacing:.4px;color:#6b7a84;margin:14px 0 4px}#ownpanel .card2 .ico{font-size:22px}
.chip.own{cursor:pointer;outline-offset:2px}.chip.own small::after{content:' ▾'}`;
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e;};
const pct=(v,d=1)=>(v*100).toLocaleString('fr-FR',{maximumFractionDigits:d})+' %',sg=v=>(v>=0?'+':'')+fmt(v);
const TABS=[['me','📊 Fortune'],['inv','📈 Placer'],['let','🏘️ Louer'],['life','🛥️ Vivre']];
// Buttons that sell something ask twice: the first touch turns them into « Confirmer ».
const SELLS=/^(sell|ungood|unfund|unshare):/;
export function mountOwn({chip,openPay,onChange,onOpen}={}){
 {const st=el('style');st.textContent=CSS;document.head.append(st);}
 const p=el('section');p.id='ownpanel';p.hidden=true;p.setAttribute('aria-label','Mon patrimoine');const hd=el('header'),title=el('b',null,'💎 Mon patrimoine'),x=el('button',null,'✕');x.type='button';x.setAttribute('aria-label','Fermer');hd.append(title,x);
 const big=el('div','osum'),cell=l=>{const d=el('div'),b=el('b');d.append(el('small',null,l),b);big.append(d);return b;},cash=cell('Compte « Moi »'),fort=cell('Fortune personnelle'),pass=cell('Revenus sans travailler'),life=cell('Train de vie');
 const tabs=el('div','ot'),chart=el('div'),rows=el('div');p.append(hd,big,tabs,chart,rows);document.body.append(p);
 let tab='me',ask='',askAt=0,chartKey='';
 const act=o=>{if(o==='pay'){close();openPay?.();return;}if(SELLS.test(o)&&!(ask===o&&performance.now()-askAt<4000)){ask=o;askAt=performance.now();draw();return;}ask='';
  const [a,k,n]=o.split(':'),v=ownView(),me=v.me;if(a==='share'||a==='unshare'){shareDo(k,a==='share'?1:-1);onChange?.();draw();return;}let q=n==null?1:+n;if(a==='save'||a==='fund')q=Math.floor(me*q);else if(a==='unsave')q=v.o.save*q;ownAct(a,k||null,q);onChange?.();draw();};
 const cards=makeCards(act),bt=(label,act,off,title)=>({label:ask===act&&performance.now()-askAt<4000?'Confirmer ?':label,act,off,on:ask===act&&performance.now()-askAt<4000,title});
 for(const [id,l] of TABS){const b=el('button',null,l);b.type='button';b.dataset.t=id;b.onclick=()=>{tab=id;ask='';p.scrollTop=0;draw();};tabs.append(b);}
 function drawChart(o){const H=o.hist;if(tab!=='me'||H.length<2){chart.textContent='';chartKey='';return;}const key=H.length+':'+H[H.length-1];if(key===chartKey)return;chartKey=key;chart.textContent='';
  const ns='http://www.w3.org/2000/svg',s=document.createElementNS(ns,'svg'),l=document.createElementNS(ns,'polyline'),v=H.map(h=>h[1]),mn=Math.min(...v),mx=Math.max(...v);s.setAttribute('class','och');s.setAttribute('viewBox','0 0 360 70');s.setAttribute('preserveAspectRatio','none');
  l.setAttribute('points',v.map((y,i)=>`${(4+i/(v.length-1)*352).toFixed(1)},${(64-(y-mn)/Math.max(1,mx-mn)*58).toFixed(1)}`).join(' '));l.setAttribute('fill','none');l.setAttribute('stroke','#2b6fd6');l.setAttribute('stroke-width','2.5');l.setAttribute('vector-effect','non-scaling-stroke');s.append(l);chart.append(s);}
 // ---- The four tabs, as plain rows ----
 const VIEW={
  me({o,w},y){const open=W.GOALS.filter(g=>!o.done[g.id]),done=W.GOALS.length-open.length,L=o.last,R=[];
   if(o.due)R.push({icon:'⚠️',name:`${fmt(o.due)} de factures impayées`,tone:'bad',sub:`Remettez de l’argent sur votre compte : au bout de 6 mois, un bien est vendu à perte (${Math.round(o.late)} mois déjà passés).`});
   R.push({group:'De quoi est faite votre fortune'},{icon:'💳',name:`Compte · ${fmt(w.me)}`,sub:'Se remplit avec vos salaires et vos dividendes',buttons:openPay?[bt('💼 Régler ma paie','pay')]:undefined},
    {icon:'📈',name:`Placements · ${fmt(o.save+Object.keys(W.FUNDS).reduce((t,k)=>t+W.fundValue(o,k),0))}`,sub:`Rapportent environ ${fmt(y.save+y.funds)} par an, impôt déduit`},
    {icon:'🏢',name:`Parts de vos entreprises · ${fmt(o.eq)}`,sub:o.eq?`Rapportent environ ${fmt(y.eq)} par an, impôt déduit`:'Achetez-en dans « Placer »'},
    {icon:'🏘️',name:`Biens loués · ${fmt(Object.keys(W.REALTY).reduce((t,k)=>t+W.flatValue(o,k),0))}`,sub:`Rapportent environ ${fmt(y.rent)} par an, impôt déduit`},
    {icon:'🛥️',name:`Train de vie · ${fmt(W.goodsValue(o))}`,sub:`Coûte ${fmt(y.life)} par an d’entretien`});
   R.push({group:`Standing : ${W.titleOf(o)} (${W.prestige(o)})`},...open.slice(0,3).map(g=>{const v=Math.max(0,g.v(o,w));return {icon:'🎯',name:g.t,sub:g.m||g.n>=5000?`${fmt(Math.floor(v))} sur ${fmt(g.n)}`:`${Math.min(g.n,Math.floor(v))} sur ${g.n}`,bar:v/g.n};}),
    {icon:'🏆',name:`${done} objectif${done>1?'s':''} atteint${done>1?'s':''} sur ${W.GOALS.length}`,sub:'Chaque objectif et chaque bien ajoutent un point de standing. Il ouvre l’accès aux plus gros biens à louer.'});
   if(L)R.push({group:'Le mois dernier'},{icon:'🧾',name:`${sg(L.net)} au total`,tone:L.net>=0?'ok':'warn',sub:`Placements ${fmt(L.save+L.funds)} · loyers ${fmt(L.rent)} · impôts ${fmt(L.tax+L.isf)} · train de vie ${fmt(L.life)}`});return R;},
  inv({o,w,cos},y){const S=W.SAVE,R=[...(cos.length?[{group:'Vos entreprises, à titre personnel'}]:[]),...cos.map(s=>({icon:s.icon,name:`${s.name} · ${pct(s.me,0)}${s.me?` · ${fmt(s.worth)}`:''}`,sub:s.sale?'En vente : ses parts ne bougent plus.':s.pays?`Vous rapporte environ ${fmt(s.pays)} par an, impôt déduit.`:s.gain?`5 % rapportent environ ${fmt(s.gain)} par an, impôt déduit.`:'Aucun dividende versé : réglez-le au QG, dans 👔 Direction.',
     badges:s.me?[`payé ${fmt(s.cost)}`,`${s.worth>=s.cost?'gain':'perte'} ${fmt(Math.abs(s.worth-s.cost))}`]:undefined,buttons:[bt(s.buy?`Acheter ${pct(s.buy,0)} · ${fmt(s.price)}`:'Maximum atteint',`share:${s.id}`,!s.buy||s.sale||w.me<s.price,s.buy?'L’argent va au QG':'Le groupe garde au moins 51 %'),bt(s.me&&!s.back?'QG à court d’argent':`Revendre${s.sell?` ${pct(s.sell,0)} · ${fmt(s.get)}`:''}`,`unshare:${s.id}`,!s.me||s.sale||!s.back)]})),{group:'Sans risque'},{icon:S.icon,name:`${S.name} · ${fmt(o.save)}`,sub:`${pct(S.rate)} par an, sans impôt, plafonné à ${fmt(S.cap)}`,bar:o.save/S.cap,buttons:[bt('Verser 25 %','save::.25',!(w.me>=4)||o.save>=S.cap),bt('Verser le maximum','save::1',!(w.me>=1)||o.save>=S.cap),bt('Tout retirer','unsave::1',!(o.save>0))]},{group:'Fonds : un revenu chaque mois, une valeur qui bouge'}];
   for(const [k,F] of Object.entries(W.FUNDS)){const f=o.funds[k],v=W.fundValue(o,k),d=v-f.cost,H=f.hist,ch=H.length>1?H[H.length-1]/H[H.length-2]-1:0,full=f.cost>=F.cap-10;
    R.push({icon:F.icon,name:`${F.name} · ${fmt(v)}`,sub:`${F.desc}. Verse ${pct(F.pay)} par an.`,badges:[`cours ${f.p.toFixed(0)} (${ch>=0?'+':''}${pct(ch)})`,f.p<92?'bon marché':f.p>108?'cher':'prix normal',v?`${d>=0?'gain':'perte'} ${fmt(Math.abs(d))}`:'rien placé',`maximum ${fmt(F.cap)}`],
     buttons:[bt('Placer 10 %',`fund:${k}:.1`,!(w.me>=100)||full),bt('Placer 50 %',`fund:${k}:.5`,!(w.me>=20)||full),bt('Vendre la moitié',`unfund:${k}:.5`,!v),bt('Tout vendre',`unfund:${k}:1`,!v)]});}
   R.push({group:'À savoir'},{icon:'🏛️',name:'Impôts',sub:`${pct(W.FLAT,0)} sur les revenus et sur les gains à la vente ; les pertes se déduisent. Au-delà de 2 M $ investis, un impôt sur la fortune s’ajoute${y.tax?` : ${fmt(y.tax)} par an pour vous`:''}. Frais de ${pct(W.FEE,0)} à l’achat et à la vente.`});return R;},
  let({o,w}){const n=Object.values(o.flats).reduce((t,f)=>t+f.n,0),R=[{icon:'🔑',name:n?`${n} bien${n>1?'s':''} loué${n>1?'s':''}`:'Devenez propriétaire bailleur',sub:`Les loyers tombent chaque mois. Il y a des mois sans locataire et des travaux imprévus. Frais de notaire ${pct(W.NOTARY,0)} à l’achat, agence ${pct(W.AGENCY,0)} à la vente.`}];
   for(const [k,Q] of Object.entries(W.REALTY)){const f=o.flats[k],c=W.flatCost(k,f.renov),lock=W.locked(o,k),rc=W.renovCost(o,k),rg=W.renovGain(o,k);
    if(lock&&!f.n){R.push({icon:'🔒',name:`${Q.name} · ${fmt(c)}`,sub:`Demande un standing de ${Q.pres} (vous avez ${W.prestige(o)})`});continue;}
    R.push({icon:Q.icon,name:`${Q.name} · ${fmt(c)}`,sub:`Loyer ${fmt(W.rentYear(o,k)/W.YEAR)} par mois. ${f.n?`Le mois dernier : ${sg(f.net)} avant impôt${f.empty?`, ${f.empty} vide${f.empty>1?'s':''}`:''}${f.works?`, travaux ${fmt(f.works)}`:''}.`:'Vous n’en avez pas encore.'}${f.n?` Prochaine rénovation : +${fmt(rg)} par an après impôt, remboursée en ${(rc/rg).toLocaleString('fr-FR',{maximumFractionDigits:rc/rg<10?1:0})} ans.`:''}`,tone:f.n&&f.net<0?'warn':undefined,badges:[`${f.n} à vous`,`rénovation niveau ${f.renov}`,...(f.renov?[`loyer +${pct(W.rentUp(f.renov)-1,0)}`]:[])],
     buttons:[bt('Acheter 1',`buy:${k}:1`,w.me<c||lock),bt('Acheter 10',`buy:${k}:10`,w.me<10*c||lock),bt(`Rénover · ${fmt(rc)}`,`renov:${k}:1`,!f.n||w.me<rc,'Loyer plus élevé, moins de mois vides et de travaux'),bt('Vendre 1',`sell:${k}:1`,!f.n)]});}
   return R;},
  life({o,w}){const R=[{icon:'✨',name:`Standing : ${W.titleOf(o)} (${W.prestige(o)})`,sub:'Vos biens sont visibles en 3D dans votre propriété, à gauche du hall du QG. Chacun coûte de l’entretien.'}];
   for(const [k,G] of Object.entries(W.GOODS)){const g=o.goods[k],c=W.goodCost(o,k),next=W.stepName(k,g.l+1);
    R.push({icon:G.icon,name:g.l?W.stepName(k,g.l):`${G.name} : rien pour l’instant`,sub:g.l?`Vaut ${fmt(g.v)} · entretien ${fmt(W.stepPrice(k,g.l)*G.up)} par an${G.fall?' · perd de la valeur avec le temps':''}`:`Premier choix : ${next}, ${fmt(W.stepPrice(k,1)*G.up)} d’entretien par an`,badges:[`niveau ${g.l}`,`ensuite : ${next}`],
     buttons:[bt(`${g.l?'Passer à':'Acheter'} : ${next} · ${fmt(c)}`,`good:${k}:1`,w.me<c,g.l?'L’ancien est repris à sa valeur':''),bt('Revendre',`ungood:${k}:1`,!g.l,`Commission ${pct(W.COMMISSION,0)}`)]});}
   return R;}};
 function draw(){const v=ownView(),y=W.yearly(v.o);cash.textContent=fmt(v.me);fort.textContent=fmt(v.fortune);pass.textContent=fmt(y.passive)+' / an';life.textContent=(y.life?'−':'')+fmt(y.life)+' / an';for(const b of tabs.children)b.setAttribute('aria-pressed',b.dataset.t===tab);drawChart(v.o);cards.draw(rows,VIEW[tab](v,y));}
 const open=t=>{if(t)tab=t;onOpen?.();p.hidden=false;draw();},close=()=>{p.hidden=true;ask='';};x.onclick=close;
 if(chip){chip.classList.add('own');chip.setAttribute('role','button');chip.tabIndex=0;chip.title='Votre compte personnel : touchez pour ouvrir « Mon patrimoine » (placer, louer, dépenser)';const t=()=>p.hidden?open():close();chip.addEventListener('click',t);chip.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();t();}});}
 setInterval(()=>{if(!p.hidden)draw();},700);
 return {open,close,draw,get isOpen(){return !p.hidden;}};}

// The player's own wealth: what the director does with the money of the account « Moi » (h.fin.me). Pure rules on a record `o` (no DOM, no
// storage: holding.js keeps it); the cash is always read and written on the wallet `w` ({me}). Three parts: investments in the player's
// name (savings account, funds, flats to let), a way of life (home, car, boat, art) and the personal fortune with its goals.
// A month lasts 90 seconds, like a day in the games, so a year of 12 months goes by in 18 minutes: nothing here may compound by itself.
// Funds and flats pay their income out in cash, prices swing around a fixed value, every fund has a ceiling, and the tax on fortunes takes
// more and more: that keeps yields between 2 and 8 % a year and the total bounded, however long the game runs.
import {gameNow} from './speed.js';
export const MONTH=90,YEAR=12,FLAT=.30;
const pos=v=>Number.isFinite(v)&&v>0?v:0,int=v=>Math.floor(pos(v)),clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
// ---- Investments ----
export const SAVE={name:'Livret',icon:'🐷',rate:.025,cap:50000};
export const FUNDS={
 calm:{name:'Fonds prudent',icon:'🛡️',pay:.035,vol:.03,cap:1e9,desc:'Obligations : bouge très peu'},
 world:{name:'Fonds monde',icon:'🌍',pay:.05,vol:.12,cap:5e8,desc:'Actions de grandes entreprises : la valeur monte et descend'},
 bold:{name:'Fonds audacieux',icon:'🚀',pay:.075,vol:.25,cap:1e8,desc:'Jeunes entreprises : gros revenus, fortes secousses'}};
export const FEE=.01;
// Flats to let: gross rent a year, chance of an empty month, chance of works in a month. `pres`: the standing needed to be offered such a deal.
export const REALTY={
 studio:{name:'Studio',icon:'🛏️',price:90000,rent:.072,empty:.07,works:.015},
 flat:{name:'Appartement',icon:'🏢',price:220000,rent:.066,empty:.06,works:.015},
 villa:{name:'Maison',icon:'🏡',price:380000,rent:.062,empty:.05,works:.02,pres:2},
 block:{name:'Immeuble',icon:'🏬',price:1.4e6,rent:.072,empty:.07,works:.03,pres:5},
 shop:{name:'Local commercial',icon:'🏪',price:3.2e6,rent:.08,empty:.12,works:.02,pres:8},
 tower:{name:'Tour de bureaux',icon:'🏙️',price:4.5e7,rent:.07,empty:.08,works:.02,pres:14}};
export const NOTARY=.07,AGENCY=.05,CHARGES=.2,WORKS=.03;
// ---- Way of life: named steps, then more of the last one without limit (each dearer). `keep`: how the resale value goes; `up`: upkeep a year. ----
export const GOODS={
 home:{name:'Résidence',icon:'🏠',up:.02,fall:0,floor:1,steps:[['Appartement',18e4],['Maison',42e4],['Maison d’architecte',12e5],['Villa avec piscine',4e6],['Domaine',15e6],['Château',6e7],['Île privée',25e7]]},
 car:{name:'Voiture',icon:'🚗',up:.08,fall:.15,floor:.3,steps:[['Citadine',15e3],['Berline',45e3],['Sportive électrique',12e4],['Coupé de luxe',35e4],['Supercar',15e5],['Voiture de collection',8e6],['Garage de collection',4e7]]},
 boat:{name:'Bateau',icon:'⛵',up:.1,fall:.08,floor:.4,steps:[['Barque à moteur',12e3],['Voilier',9e4],['Vedette',4e5],['Catamaran',15e5],['Yacht',8e6],['Superyacht',6e7],['Yacht d’exception',3e8]]},
 art:{name:'Œuvres d’art',icon:'🖼️',up:.01,fall:0,floor:1,steps:[['Affiche signée',2e3],['Lithographie',15e3],['Toile d’un jeune talent',8e4],['Sculpture',4e5],['Tableau de maître',3e6],['Collection privée',2e7],['Fondation d’art',15e7]]}};
export const COMMISSION=.08,OVER=1.6;
export const stepName=(k,l)=>{const S=GOODS[k].steps;return l<=0?'':l<=S.length?S[l-1][0]:`${S[S.length-1][0]} +${l-S.length}`;};
export const stepPrice=(k,l)=>{const S=GOODS[k].steps;return l<=0?0:l<=S.length?S[l-1][1]:Math.round(S[S.length-1][1]*OVER**(l-S.length)/1e6)*1e6;};
// ---- Tax on large fortunes: on investments only (never on the account, the home or the other goods), by brackets, a year ----
export const FORTUNE_TAX=[[2e6,0],[1e7,.005],[1e8,.01],[1e9,.02],[Infinity,.03]];
// (never more than what the investments bring in: a fortune stops growing by itself, it is not eaten up)
export function fortuneTax(x){let t=0,lo=0;for(const [hi,r] of FORTUNE_TAX){if(x<=lo)break;t+=(Math.min(x,hi)-lo)*r;lo=hi;}return t;}
// ---- The record ----
export const newOwn=(now=gameNow())=>({at:now,month:0,save:0,funds:Object.fromEntries(Object.keys(FUNDS).map(k=>[k,{q:0,cost:0,p:100,hist:[100]}])),flats:Object.fromEntries(Object.keys(REALTY).map(k=>[k,{n:0,cost:0,renov:0,empty:0,works:0,net:0}])),
 goods:Object.fromEntries(Object.keys(GOODS).map(k=>[k,{l:0,v:0}])),loss:0,due:0,late:0,done:{},hist:[],log:[],last:null,tot:{in:0,tax:0,life:0},shares:{},eq:0,dv:0,riv:{},rv:0,rd:0,bk:null});
export function fixOwn(o,now=gameNow()){const d=newOwn(now);if(!o||typeof o!=='object')return d;o.at=Number.isFinite(o.at)?o.at:now;o.month=int(o.month);o.save=Math.min(SAVE.cap,pos(o.save));
 for(const [part,def] of [['funds',FUNDS],['flats',REALTY],['goods',GOODS]]){const src=o[part]&&typeof o[part]==='object'?o[part]:{};o[part]={};for(const k of Object.keys(def))o[part][k]={...d[part][k],...(src[k]&&typeof src[k]==='object'?src[k]:{})};}
 for(const f of Object.values(o.funds)){f.q=pos(f.q);f.cost=pos(f.cost);f.p=clamp(+f.p||100,20,400);if(!Array.isArray(f.hist)||!f.hist.length)f.hist=[f.p];f.hist=f.hist.filter(Number.isFinite).slice(-36);}
 for(const f of Object.values(o.flats)){for(const k of ['n','renov','empty'])f[k]=int(f[k]);f.cost=pos(f.cost);f.works=pos(f.works);f.net=Number.isFinite(f.net)?f.net:0;}
 for(const g of Object.values(o.goods)){g.l=int(g.l);g.v=g.l?pos(g.v):0;}
 for(const k of ['loss','due','late','eq','dv','rv','rd'])o[k]=pos(o[k]);o.riv=o.riv&&typeof o.riv==='object'?o.riv:{};for(const [k,x] of Object.entries(o.riv))if(!(x?.q>0)||typeof x.kind!=='string'||!Number.isFinite(x.id))delete o.riv[k];o.bk=fixBk(o.bk);if(!o.shares||typeof o.shares!=='object')o.shares={};for(const k of Object.keys(o.shares))if(!(o.shares[k]>=0))delete o.shares[k];o.done=o.done&&typeof o.done==='object'?o.done:{};o.tot={...d.tot,...(o.tot??{})};for(const k of ['hist','log'])o[k]=Array.isArray(o[k])?o[k]:[];o.last=o.last&&typeof o.last==='object'?o.last:null;return o;}
const say=(o,kind,amount,text,now=gameNow())=>{o.log.push([now,kind,Math.round(amount),text]);if(o.log.length>40)o.log.shift();};
// ---- The book of the account « Moi », for its statement (statement.js): twelve months of what came in and went out, by kind. `post` notes a movement; `i`: what came in alone.
const newBk=start=>({start,i:{}}),okM=m=>m&&typeof m==='object'&&Number.isFinite(m.start);
function fixBk(b){if(!okM(b?.cur))return null;const fix=m=>{const c={start:m.start,i:{}};for(const [k,v] of Object.entries(m))if(k!=='i'&&Number.isFinite(v))c[k]=v;for(const [k,v] of Object.entries(m.i&&typeof m.i==='object'?m.i:{}))if(v>0)c.i[k]=v;return c;};return {cur:fix(b.cur),L:(Array.isArray(b.L)?b.L:[]).filter(okM).slice(-YEAR).map(fix)};}
export const openBk=(o,w)=>o.bk??={cur:newBk(pos(w.me)),L:[]};
// To be called once the money has moved: a first movement opens the book on what the account held before it.
export function post(o,w,k,v){if(!Number.isFinite(v)||!v)return;o.bk??={cur:newBk(pos(w.me)-v),L:[]};const c=o.bk.cur;c[k]=(c[k]??0)+v;if(v>0)c.i[k]=(c.i[k]??0)+v;}
const turnBk=(o,w)=>{o.bk.L=[...o.bk.L,o.bk.cur].slice(-YEAR);o.bk.cur=newBk(pos(w.me));};
// ---- What it is all worth ----
export const fundValue=(o,k)=>o.funds[k].q*o.funds[k].p,flatValue=(o,k)=>o.flats[k].n*REALTY[k].price;
const total=(def,f)=>Object.keys(def).reduce((t,k)=>t+f(k),0);
export const invested=o=>total(FUNDS,k=>fundValue(o,k))+total(REALTY,k=>flatValue(o,k))+pos(o.rv);
export const goodsValue=o=>total(GOODS,k=>o.goods[k].v);
export const fortune=(o,w)=>Math.round(pos(w.me)+o.save+invested(o)+goodsValue(o)+pos(o.eq)-o.due);
// The standing: one point per step of the way of life and per goal reached. It opens the doors of the larger property deals.
export const prestige=o=>total(GOODS,k=>o.goods[k].l)+Object.keys(o.done).length;
export const upkeep=o=>total(GOODS,k=>stepPrice(k,o.goods[k].l)*GOODS[k].up);
// Renovations: each level cuts empty months and works by 15 % and raises the rent, by 8 % at first and a little less each time (never more than
// +80 % in all), for a price that keeps rising: the first ones pay back faster than buying another flat, the later ones do not.
const risk=(o,k)=>.85**o.flats[k].renov;
export const rentUp=l=>1+.8*(1-.9**l),rentYear=(o,k,l=o.flats[k].renov)=>REALTY[k].price*REALTY[k].rent*rentUp(l);
// What a kind of flat brings in an average year, before tax: rent, minus empty months, charges and works.
const yieldOf=(k,l)=>{const R=REALTY[k],r=.85**l;return R.price*(R.rent*rentUp(l)*(1-R.empty*r-CHARGES)-R.works*r*WORKS*YEAR);};
export const rentOf=(o,k)=>o.flats[k].n*yieldOf(k,o.flats[k].renov);
// What the next renovation adds in an average year, after the flat tax.
export const renovGain=(o,k)=>{const f=o.flats[k];return f.n*(yieldOf(k,f.renov+1)-yieldOf(k,f.renov))*(1-FLAT);};
// The average year: what comes in (after the flat tax), the tax on fortunes and the way of life.
export function yearly(o){const y={save:o.save*SAVE.rate,funds:total(FUNDS,k=>fundValue(o,k)*FUNDS[k].pay)*(1-FLAT),rent:total(REALTY,k=>rentOf(o,k))*(1-FLAT),eq:pos(o.dv),riv:pos(o.rd),life:upkeep(o)};y.tax=Math.min(fortuneTax(invested(o)),Math.max(0,y.funds+y.rent));y.passive=y.save+y.funds+y.rent+y.eq+y.riv-y.tax;y.net=y.passive-y.life;return y;}
// ---- Goals: any order; each gives one point of standing ----
export const GOALS=[
 {id:'save',t:'Mettre 5 000 € de côté sur votre livret',v:o=>o.save,n:5000},
 {id:'good',t:'Vous offrir un premier bien',v:o=>total(GOODS,k=>o.goods[k].l),n:1},
 {id:'fund',t:'Placer 25 000 € dans des fonds',v:o=>total(FUNDS,k=>o.funds[k].cost),n:25000,m:1},
 {id:'let',t:'Louer un premier logement',v:o=>total(REALTY,k=>o.flats[k].n),n:1},
 {id:'eq',t:'Détenir 50 000 € de parts de vos entreprises',v:o=>pos(o.eq),n:5e4,m:1},
 {id:'home',t:'Devenir propriétaire de votre résidence',v:o=>o.goods.home.l,n:1},
 {id:'p1',t:'Toucher 20 000 € par an sans travailler',v:o=>yearly(o).passive,n:20000,m:1},
 {id:'f1',t:'Atteindre 1 M € de fortune personnelle',v:fortune,n:1e6,m:1},
 {id:'four',t:'Posséder une résidence, une voiture, un bateau et une œuvre',v:o=>Object.values(o.goods).filter(g=>g.l>0).length,n:4},
 {id:'let10',t:'Louer 10 biens',v:o=>total(REALTY,k=>o.flats[k].n),n:10},
 {id:'p2',t:'Toucher 250 000 € par an sans travailler',v:o=>yearly(o).passive,n:25e4,m:1},
 {id:'f2',t:'Atteindre 10 M € de fortune personnelle',v:fortune,n:1e7,m:1},
 {id:'villa',t:'Vivre dans une villa avec piscine',v:o=>o.goods.home.l,n:4},
 {id:'p3',t:'Toucher 2 M € par an sans travailler',v:o=>yearly(o).passive,n:2e6,m:1},
 {id:'f3',t:'Atteindre 100 M € de fortune personnelle',v:fortune,n:1e8,m:1},
 {id:'yacht',t:'Naviguer sur un superyacht',v:o=>o.goods.boat.l,n:6},
 {id:'f4',t:'Atteindre 1 Md € de fortune personnelle',v:fortune,n:1e9,m:1}];
function goals(o,w,now){for(const g of GOALS)if(!o.done[g.id]&&g.v(o,w)>=g.n){o.done[g.id]=o.month||1;say(o,'goal',0,`🎯 ${g.t}`,now);}}
export const TITLES=[[0,'Locataire'],[2,'Épargnant'],[5,'Propriétaire'],[9,'Notable'],[14,'Fortuné'],[20,'Magnat'],[28,'Grande fortune']];
export const titleOf=o=>TITLES.filter(([n])=>prestige(o)>=n).pop()[1];
// ---- Selling, with the tax on the gain (losses are carried forward) ----
function taxGain(o,gain){if(gain<=0){o.loss+=-gain;return 0;}const use=Math.min(o.loss,gain);o.loss-=use;const t=(gain-use)*FLAT;o.tot.tax+=t;return t;}
function sellFund(o,w,k,part){const f=o.funds[k];if(!(f.q>0))return 0;part=clamp(part,0,1);const gross=f.q*part*f.p,cost=f.cost*part,net=gross*(1-FEE),got=net-taxGain(o,net-cost);f.q-=f.q*part;f.cost-=cost;if(part===1||f.q*f.p<1){f.q=0;f.cost=0;}w.me+=got;return got;}
function sellFlat(o,w,k,n,cut=AGENCY){const f=o.flats[k];n=Math.min(int(n),f.n);if(!n)return 0;const cost=f.cost*n/f.n,net=n*REALTY[k].price*(1-cut),got=net-taxGain(o,net-cost);f.cost-=cost;f.n-=n;if(!f.n)f.renov=0;f.empty=Math.min(f.empty,f.n);w.me+=got;return got;}
function sellGood(o,w,k,cut=COMMISSION){const g=o.goods[k];if(!g.l)return 0;const got=g.v*(1-cut);g.l=0;g.v=0;w.me+=got;return got;}
// ---- Shares of the businesses of the group, in the player's own name. Who owns what is kept in board.js (`hold.me`), what was paid for them here
// (`o.shares[id]`), and holding.js gives their worth (`o.eq`) and the dividends they bring in a year after tax (`o.dv`). They are working assets:
// the tax on fortunes leaves them out, but a gain is taxed when they are sold. ----
const bookOf=id=>id.startsWith('riv:')?'riv':'eq';
export function buyShares(o,w,id,price,text,now=gameNow()){if(!(price>0)||w.me<price)return false;w.me-=price;post(o,w,bookOf(id),-price);o.shares[id]=(o.shares[id]??0)+price;say(o,'eq',-price,text,now);goals(o,w,now);return true;}
// `part`: how much of what is held is sold (1: all of it), for `gross`. Returns what is left after tax.
export function sellShares(o,w,id,part,gross,text,now=gameNow()){part=clamp(part,0,1);const cost=pos(o.shares[id])*part,got=gross-taxGain(o,gross-cost);o.shares[id]=pos(o.shares[id])-cost;if(part===1)delete o.shares[id];w.me+=got;post(o,w,bookOf(id),got);say(o,'eq',got,text,now);return got;}
// Their part of a profit, after the flat tax.
export function dividend(o,w,gross,text,now=gameNow()){if(!(gross>0))return 0;const got=gross*(1-FLAT);w.me+=got;post(o,w,'div',got);o.tot.in+=got;o.tot.tax+=gross*FLAT;if(text)say(o,'eq',got,text,now);return got;}
// ---- Shares of the competitors, in the player's own name (`o.riv`: key → {kind, id, n: its name, q: the part held}; what was paid is in `o.shares`). holding.js
// gives the price of a competitor, which follows its customers and its strength; a tired one pays less, a bankrupt one is worth nothing any more. ----
export const RIV={lot:.05,max:.45,pay:.06,min:45},rivKey=(kind,id)=>`riv:${kind}:${id}`;
// What a whole competitor pays its owners in a year, before tax.
// A competitor grows with the trade: regional, national, then worldwide like you (`m`: how many times what it is worth in one town). It raises money for it, so that
// a part bought before is worth the same, in a smaller percentage.
export const REACH=[1,6,40,250];
export function dilute(x,m){if(!(x.m>0))x.m=m;if(x.m!==m){x.q=r5(x.q*x.m/m);x.m=m;}return x;}
const r5=v=>Math.round(v*1e5)/1e5;
export const rivPays=(price,force)=>force>=RIV.min?price*RIV.pay*force/100:0;
export function buyRival(o,w,x,price,now=gameNow()){const k=rivKey(x.kind,x.id),had=o.riv[k]?.q??0,q=Math.min(RIV.lot,RIV.max-had),c=Math.round(price*q*(1+FEE));if(q<.001||!buyShares(o,w,k,c,`⚔️ ${x.n} : ${Math.round(q*100)} % achetés`,now))return 0;o.riv[k]={kind:x.kind,id:x.id,n:x.n,m:x.m??1,q:r5(had+q)};return c;}
// why: '' for an order of the player, else what happened to the company (bought: at `price`; bankrupt: at 0).
export function sellRival(o,w,k,part,price,why='',now=gameNow()){const x=o.riv[k];if(!x)return 0;const q=Math.min(x.q,part),got=sellShares(o,w,k,Math.min(1,q/x.q),price*q*(why?1:1-FEE),why?`⚔️ ${x.n} ${why}`:`⚔️ ${x.n} : ${Math.round(q*100)} % revendus`,now);x.q=r5(x.q-q);if(!(x.q>1e-5)){delete o.riv[k];delete o.shares[k];}return got;}
// ---- The player's moves; true when something happened ----
export const goodCost=(o,k)=>Math.round(Math.max(stepPrice(k,o.goods[k].l+1)*.1,stepPrice(k,o.goods[k].l+1)-o.goods[k].v));
const renovUnit=(k,l)=>.03*REALTY[k].price*1.15**l;
// A flat bought next to renovated ones is brought to the same level: its price includes those works.
export const flatCost=(k,l=0)=>{let c=REALTY[k].price*(1+NOTARY);for(let i=0;i<l;i++)c+=renovUnit(k,i);return Math.round(c);};
export const renovCost=(o,k)=>Math.round(renovUnit(k,o.flats[k].renov)*Math.max(1,o.flats[k].n)/100)*100;
export const locked=(o,k)=>prestige(o)<(REALTY[k].pres??0);
export function act(o,w,action,k,n=1,now=gameNow()){const done=(kind,amount,text)=>{post(o,w,GOODS[kind]?'good':kind,amount);say(o,kind,amount,text,now);goals(o,w,now);return true;};if(!(n>0))return false;
 if(action==='save'){const v=Math.floor(Math.min(n,w.me,SAVE.cap-o.save));if(v<=0)return false;w.me-=v;o.save+=v;return done('save',-v,'🐷 Versement sur le livret');}
 if(action==='unsave'){const v=Math.min(n,o.save);if(v<=0)return false;o.save-=v;w.me+=v;return done('save',v,'🐷 Retrait du livret');}
 if(action==='fund'&&FUNDS[k]){const f=o.funds[k],v=Math.floor(Math.min(n,w.me,FUNDS[k].cap-f.cost));if(v<10)return false;w.me-=v;f.q+=v*(1-FEE)/f.p;f.cost+=v;return done('fund',-v,`${FUNDS[k].icon} ${FUNDS[k].name} : placement`);}
 if(action==='unfund'&&FUNDS[k]){const got=sellFund(o,w,k,n);return got>0&&done('fund',got,`${FUNDS[k].icon} ${FUNDS[k].name} : vente`);}
 if(action==='buy'&&REALTY[k]){if(locked(o,k))return false;const c=flatCost(k,o.flats[k].renov),q=Math.min(int(n),Math.floor(w.me/c));if(q<=0)return false;w.me-=q*c;o.flats[k].n+=q;o.flats[k].cost+=q*c;return done('flat',-q*c,`${REALTY[k].icon} ${REALTY[k].name}${q>1?' ×'+q:''} : achat`);}
 if(action==='sell'&&REALTY[k]){const got=sellFlat(o,w,k,n);return got>0&&done('flat',got,`${REALTY[k].icon} ${REALTY[k].name} : vente`);}
 if(action==='renov'&&REALTY[k]){const f=o.flats[k],c=renovCost(o,k);if(!f.n||w.me<c)return false;w.me-=c;f.renov++;return done('flat',-c,`${REALTY[k].icon} ${REALTY[k].name} : rénovation`);}
 if(action==='good'&&GOODS[k]){const g=o.goods[k],c=goodCost(o,k);if(w.me<c)return false;w.me-=c;g.v=Math.max(g.v,stepPrice(k,g.l+1));g.l++;return done(k,-c,`${GOODS[k].icon} ${stepName(k,g.l)}`);}
 if(action==='ungood'&&GOODS[k]){const was=stepName(k,o.goods[k].l),got=sellGood(o,w,k);return got>0&&done(k,got,`${GOODS[k].icon} ${was} : vente`);}
 return false;}
// ---- One month goes by ----
const gauss=r=>Math.sqrt(-2*Math.log(1-r()))*Math.cos(2*Math.PI*r());
// How many of `n` units have an event of chance `p`: drawn one by one for a few, around the average for many.
const draw=(n,p,r)=>{if(n<=30){let c=0;for(let i=0;i<n;i++)if(r()<p)c++;return c;}return clamp(Math.round(n*p+gauss(r)*Math.sqrt(n*p*(1-p))),0,n);};
function month(o,w,r,now){openBk(o,w);const was=pos(w.me);o.month++;const L={save:0,funds:0,rent:0,tax:0,isf:0,life:0,empty:0,works:0};
 L.save=o.save*SAVE.rate/YEAR;const room0=Math.min(L.save,SAVE.cap-o.save);o.save+=room0;w.me+=L.save-room0;post(o,w,'save',L.save-room0);
 for(const [k,F] of Object.entries(FUNDS)){const f=o.funds[k];L.funds+=f.q*f.p*F.pay/YEAR;f.p=clamp(f.p*Math.exp(.08*Math.log(100/f.p)+F.vol/Math.sqrt(YEAR)*gauss(r)),20,400);f.hist.push(Math.round(f.p*100)/100);if(f.hist.length>36)f.hist.shift();}
 for(const [k,R] of Object.entries(REALTY)){const f=o.flats[k];if(!f.n){f.empty=f.works=f.net=0;continue;}const q=risk(o,k),rent=rentYear(o,k)/YEAR;f.empty=draw(f.n,R.empty*q,r);const nw=draw(f.n,R.works*q,r);f.works=nw*R.price*WORKS;
  f.net=(f.n-f.empty)*rent-f.n*rent*CHARGES-f.works;L.rent+=f.net;L.empty+=f.empty;L.works+=f.works;if(nw)say(o,'flat',-f.works,`🔧 ${R.name} : travaux${nw>1?` dans ${nw} biens`:''}`,now);}
 // Tax: the flat tax on what came in, then the tax on fortunes. Then the way of life has to be paid.
 L.tax=Math.max(0,L.funds+L.rent)*FLAT;L.life=upkeep(o)/YEAR;const net=L.funds+L.rent-L.tax;L.isf=Math.min(fortuneTax(invested(o))/YEAR,Math.max(0,net));const need=o.due+L.isf+L.life+Math.max(0,-net);if(net>0)w.me+=net;
 const paid=Math.min(pos(w.me),need);w.me-=paid;o.due=need-paid<.01?0:need-paid;o.tot.in+=L.save+Math.max(0,net);o.tot.tax+=L.tax+L.isf;o.tot.life+=L.life;L.net=L.save+net-L.isf-L.life;o.last=L;
 for(const [k,G] of Object.entries(GOODS)){const g=o.goods[k];if(g.l)g.v=Math.max(Math.min(g.v,stepPrice(k,g.l)*G.floor),g.v*(1-G.fall/YEAR));}
 // Six months of unpaid bills: something is sold (cheaply) to pay them, the dearest good to keep first, then the investments.
 o.late=o.due?o.late+1:0;if(o.late>=6)settleDebt(o,w,now);
 if(w.me>0&&o.due){const p=Math.min(w.me,o.due);w.me-=p;o.due-=p;}
 // The statement: the rents and the funds, what they were taxed, the way of life; what could not be paid (or was sold for it) is the rest.
 {post(o,w,'fund',L.funds);post(o,w,'rent',L.rent);post(o,w,'tax',-(L.tax+L.isf));post(o,w,'life',-L.life);const d=pos(w.me)-was-(L.save-room0)-(L.funds+L.rent-L.tax-L.isf-L.life);if(Math.abs(d)>=.01)post(o,w,'due',d);turnBk(o,w);}
 o.hist.push([o.month,fortune(o,w)]);if(o.hist.length>120)o.hist.shift();goals(o,w,now);}
function settleDebt(o,w,now){const pay=()=>{const p=Math.min(pos(w.me),o.due);w.me-=p;o.due=o.due-p<.01?0:o.due-p;return !o.due;};
 const list=Object.keys(GOODS).filter(k=>o.goods[k].l).sort((a,b)=>stepPrice(b,o.goods[b].l)*GOODS[b].up-stepPrice(a,o.goods[a].l)*GOODS[a].up);
 for(const k of list){if(pay())break;const name=stepName(k,o.goods[k].l);say(o,k,sellGood(o,w,k,.2),`⚖️ ${name} : vendu pour payer vos factures`,now);}
 if(!pay()){w.me+=o.save;o.save=0;}for(const k of Object.keys(FUNDS))if(!pay())sellFund(o,w,k,1);for(const k of Object.keys(REALTY))while(!pay()&&o.flats[k].n)sellFlat(o,w,k,Math.max(1,Math.ceil(o.due/REALTY[k].price)),.2);
 pay();o.due=0;o.late=0;}
// Time only goes by while a page of the game is open: after an absence, at most one month is counted (no bills pile up while away).
export function tick(o,w,now=gameNow(),r=Math.random){if(!(now>=o.at)){o.at=now;return 0;}const n=Math.floor((now-o.at)/1000/MONTH);if(!n)return 0;if(n>1)o.at=now;else o.at+=MONTH*1000;month(o,w,r,now);return 1;}

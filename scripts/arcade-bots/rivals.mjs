// Competitors (dist/rivals.js): 120 days with five trades, for each way of playing. Shares stay bounded, answering pays off, nothing snowballs.
import assert from 'node:assert';
const store=new Map();globalThis.localStorage={getItem:k=>store.has(k)?store.get(k):null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)};globalThis.addEventListener??=()=>{};let clock=1.8e12;Date.now=()=>clock;
const RV=await import('../../dist/rivals.js'),HO=await import('../../dist/holding.js'),P=await import('../../dist/pilot.js'),A=await import('../../dist/arcade-engine.js');
const kinds=Object.keys(RV.ATT).slice(0,5),rng=s=>()=>(s=(s*1103515245+12345)%2147483648)/2147483648;
function run(ans,buying){let cost=0,min=9,max=0;for(let seed=1;seed<=8;seed++){const r=RV.newRiv(),rnd=rng(seed*77),info=Object.fromEntries(kinds.map(k=>[k,{D:10000,rev:10000,rep:3.5,day:10,n:1}])),pay=p=>{cost+=p;return true;};
  for(let t=0;t<120;t+=.05){RV.tick(r,t,info,rnd);if(ans!=null)for(const a of r.att)if(a.ans==null&&RV.seen(r,a))RV.answer(r,a.id,ans,10000,pay);
   for(const k of Object.keys(r.tr)){const T=r.tr[k];if(buying)for(const x of T.list.slice())if(x.f<RV.WEAK)RV.buy(r,k,x.id,10000,0,()=>true);
    const f=RV.factor(r,k);min=Math.min(min,f);max=Math.max(max,f);cost+=RV.lossDay(r,k,10000)*.05;assert(T.you<=RV.MAXP+.01&&T.you+T.list.reduce((s,x)=>s+x.share,0)<=100.5,'parts de marché bornées');}}}
 return {cost,min,max};}
const none=run(null),a=run(0),b=run(1),c=run(0,true);
assert(none.min>.5&&none.max<=1&&c.max<=3,'demande bornée');assert(a.cost<none.cost*.7&&b.cost<none.cost*.7,'répondre coûte moins que laisser passer');
{const r=RV.fixRiv({tr:{arcade:{you:0}},att:[{kind:'x'}],lv:{watch:99}});assert(!r.tr.arcade&&!r.att.length&&r.lv.watch===RV.WATCH,'sauvegarde abîmée réparée');}
// Every trade: each attack as the panel, the sign of the game and the HQ show it, and what each answer costs.
const hole=x=>/undefined|NaN|\[object|\{[kPab]\}/.test(JSON.stringify(x)),KIND=Object.keys(RV.ATT);
const view=(kind,j,ans=null,dt=.5)=>{const r=RV.newRiv();r.t=10;r.tr[kind]={you:30,ref:30,home:30,shops:0,back:[],list:[0,1,2].map(i=>({id:i+1,n:'Rival '+i,s:i,share:15,home:15,f:80}))};const d=RV.ATT[kind][j];r.att=[{id:9,kind,r:1,j,from:d.perm?12:10-dt,to:14,ans}];return {r,m:{no:[],ev:[],res:{},lv:{}},tr:{[kind]:{D:3000,rev:3000,rep:4,day:9,n:1,good:'burger',price:9}},rows:{[kind]:{o:{lastDay:{revenue:3000}},year:{n:0},use:{}}},money:1e6,off:0,uses:{}};};
for(const kind of KIND)for(let j=0;j<3;j++){const V=view(kind,j),D=P.decisions(V),d=D.find(x=>x.id==='riv:9');
 assert(d&&d.o.length===2&&!hole(D)&&!hole(P.rivalLine(V,kind)),`${kind} ${j} : la décision est complète`);
 const v=RV.viewFor(V.r,kind,HO.rivalText(V.tr,kind),()=>'2 jours');assert(v&&!hole(v),`${kind} ${j} : les effets en jeu sont complets`);
 const c0=RV.attackCost(V.r,V.r.att[0],3000);for(const a of [0,1]){const x=P.attack(view(kind,j,a),view(kind,j,a).r.att[0]);assert(x.left<c0*.75,`${kind} ${j} réponse ${a} : elle laisse moins de pertes (${Math.round(x.left)} contre ${Math.round(c0)})`);}}
// In BurgerFront: following the attacker sells the burger at their price without looking dear, and the price comes back by itself.
{const s=A.createArcade();s.unlocked.burger=true;const p0=A.price(s,'burger');s.riv={n:'X',on:true,ok:true,p:'burger',cut:.8,follow:true,left:'2 jours'};assert(Math.abs(A.price(s,'burger')/p0-.8)<1e-9&&Math.abs(A.priceRel(s,'burger')-1)<1e-9);s.riv=null;assert(A.price(s,'burger')===p0);}
// The group: money leaves the treasury, the customers move, and a buy-out raises the demand.
{const a=A.createArcade();Object.assign(a,{day:9,money:5000,rep:4,lastDay:{day:8,revenue:3800,served:200,lost:0}});store.set('flux-arcade-v1',JSON.stringify(a));store.set('marketfront-holding',JSON.stringify({v:2,money:90000,pend:{},rules:{},seen:{},log:[],hist:[]}));HO.heartbeat();clock+=4000;HO.heartbeat();
 const read=()=>JSON.parse(store.get('marketfront-holding')),edit=f=>{const h=read();f(h);store.set('marketfront-holding',JSON.stringify(h));};edit(h=>{h.fin.year.arcade=[{day:8,revenue:3800}];});clock+=9000;HO.heartbeat();
 let V=HO.pilotView();assert(V.r.tr.arcade&&V.r.att.length===1,'une première attaque est annoncée');edit(h=>{const x=h.riv.att[0];x.j=0;x.from=h.riv.t-.1;x.to=h.riv.t+3;x.ans=null;});V=HO.pilotView();
 const s=JSON.parse(store.get('flux-arcade-v1'));HO.syncMoney(s,'arcade');assert(s.share<.8&&s.riv.on,'des clients partent');const d=P.decisions(V).find(x=>x.id.startsWith('riv:')),m0=HO.holdingMoney();assert(P.decide(d,1),'la campagne part');assert(HO.holdingMoney()<m0,'elle est payée par le QG');assert(!P.decide(d,1),'une seule réponse par attaque');
 HO.syncMoney(s,'arcade');const q=s.share;assert(q>.85,'la moitié des clients reste');V=HO.pilotView();const x=V.r.tr.arcade.list[2],m1=HO.holdingMoney();assert(HO.rivBuy('arcade',x.id)&&HO.holdingMoney()<m1);HO.syncMoney(s,'arcade');assert(s.share>q,'le rachat amène des clients');assert(HO.rivUp('loyal')&&HO.rivUp('watch'));assert(!hole(P.summary(HO.pilotView())));}
// Day to day: well rated and nobody turned away wins customers, a poor service sends them to the others, always within bounds; the rating of a tired rival falls.
{const mk=()=>{const r=RV.newRiv();r.tr.gym={you:25,ref:25,home:25,shops:0,back:[],list:[0,1,2].map(i=>({id:i+1,n:'R'+i,s:i,share:17,home:17,f:70}))};return r;},go=(r,I,n=200)=>{for(let i=0;i<n*20;i++){RV.tick(r,r.t+.05,{gym:{D:1000,rev:1000,rep:I.note,day:0,n:1,...I}},()=>.999);const T=r.tr.gym,sum=T.you+T.list.reduce((s,x)=>s+x.share,0);assert(T.you<=RV.MAXP+.01&&T.you>=T.ref*RV.KEEP*.5&&sum<=100.5,`parts bornées (${T.you}, ${sum})`);}return r.tr.gym.you;};
 const good=go(mk(),{note:4.8,lost:0},40),bad=go(mk(),{note:1.5,lost:.3},40);assert(good>30&&bad<20,`le travail quotidien compte (${good}, ${bad})`);go(mk(),{note:5,lost:0},300);go(mk(),{note:1,lost:1},300);
 const r=mk(),I={D:1000,note:4.5,lost:0},you=r.tr.gym.you,x=r.tr.gym.list[0];let paid=0;const o=RV.lure(r,'gym',1,I,c=>{paid+=c;return true;});assert(o&&paid===300&&r.tr.gym.you>you&&x.f<70&&!RV.lure(r,'gym',2,I,()=>true),'attirer : une seule fois, puis une pause');r.t+=RV.LURE.every+.01;assert(RV.lure(r,'gym',2,I,()=>true));assert(!RV.lure(mk(),'gym',1,I,()=>false),'pas sans argent');
 x.f=8;const q0=x.q??RV.qOf(x);for(let i=0;i<40;i++){x.f=8;RV.tick(r,r.t+.5,{gym:{D:1000,rev:1000,rep:3,note:3,lost:0,day:0,n:1}},()=>.999);}assert(RV.qOf(x)<q0,'un concurrent fatigué est moins bien noté');}
// What the panel of a game says, for every trade, and the sheet of a take-over.
{const {rivalsOf,verdictOf,sheetHtml}=await import('../../dist/rivals-ui.js'),SH=await import('../../dist/sheet.js');for(const kind of KIND)for(let j=0;j<3;j++){const V=view(kind,j);V.tr[kind].note=3.6;V.tr[kind].lost=.12;V.rows[kind].year={n:3,revenue:36000,net:5000};const R=rivalsOf(V,kind,1e6);assert(R.list.length===3&&!hole(R)&&!hole(verdictOf(R)),`${kind} : le panneau est complet`);for(const l of R.list)assert(!hole(sheetHtml(l.sheet))&&l.sheet.profit>0,`${kind} : la fiche est complète`);}
 const s=SH.sheetOf({price:1000,cash:200,year:10000,more:.1,margin:.2});assert(s.net===800&&Math.abs(s.profit-200)<1e-6&&SH.backText(s)==='en 4,0 ans',SH.backText(s));assert(SH.backText(SH.sheetOf({price:1,year:1,more:.1,margin:-.2}))==='jamais, au rythme actuel');}
console.log('rivals: ok');
process.exit(0);

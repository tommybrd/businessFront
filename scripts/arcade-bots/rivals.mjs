// Competitors (dist/rivals.js): 120 days with five trades, for each way of playing. Shares stay bounded, answering pays off, nothing snowballs.
import assert from 'node:assert';
import * as RV from '../../dist/rivals.js';
const kinds=Object.keys(RV.ATT).slice(0,5),rng=s=>()=>(s=(s*1103515245+12345)%2147483648)/2147483648;
function run(ans,buying){let cost=0,min=9,max=0;for(let seed=1;seed<=8;seed++){const r=RV.newRiv(),rnd=rng(seed*77),info=Object.fromEntries(kinds.map(k=>[k,{D:10000,rev:10000,rep:3.5,day:10,n:1}])),pay=p=>{cost+=p;return true;};
  for(let t=0;t<120;t+=.05){RV.tick(r,t,info,rnd);if(ans!=null)for(const a of r.att)if(a.ans==null&&RV.seen(r,a))RV.answer(r,a.id,ans,10000,pay);
   for(const k of Object.keys(r.tr)){const T=r.tr[k];if(buying)for(const x of T.list.slice())if(x.f<RV.WEAK)RV.buy(r,k,x.id,10000,0,()=>true);
    const f=RV.factor(r,k);min=Math.min(min,f);max=Math.max(max,f);cost+=RV.lossDay(r,k,10000)*.05;assert(T.you<=RV.MAXP+.01&&T.you+T.list.reduce((s,x)=>s+x.share,0)<=100.5,'parts de marché bornées');}}}
 return {cost,min,max};}
const none=run(null),a=run(0),b=run(1),c=run(0,true);
assert(none.min>.5&&none.max<=1&&c.max<=3,'demande bornée');assert(a.cost<none.cost*.7&&b.cost<none.cost*.7,'répondre coûte moins que laisser passer');
{const r=RV.fixRiv({tr:{arcade:{you:0}},att:[{kind:'x'}],lv:{watch:99}});assert(!r.tr.arcade&&!r.att.length&&r.lv.watch===RV.WATCH,'sauvegarde abîmée réparée');}
console.log('rivals: ok');

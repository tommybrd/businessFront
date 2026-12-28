// What a business owns besides its cash: its robots (what was paid for them) and its equipment, machines and rooms at their purchase price.
// Pure: `m` is the engine module of the business (background.js knows them), `s` its state. Nothing is stored: the prices of the levels
// already bought are the ones the engines charge. Used by the balance sheet of each game (bilan-ui.js) and the cash book (holding.js).
const pos=v=>Number.isFinite(v)&&v>0?v:0,sum=(n,f)=>{let t=0;for(let i=0;i<Math.min(n|0,999);i++)t+=pos(f(i));return t;},vals=o=>Object.values(o??{});
export function robotsPaid(s){return Math.round([...(s?.helpers??[]),...(Array.isArray(s?.cashiers)?s.cashiers:[])].reduce((t,h)=>t+pos(h?.paid),0)+vals(s?.postPaid).reduce((t,v)=>t+pos(v),0));}
// The two games of the first engine: floor tiles, endless levels, then what each has of its own.
const floor=(m,s,skip=()=>false)=>(m.UNLOCKS??[]).reduce((t,u)=>t+(s.unlocked?.[u.id]?pos(u.price):0),0)+(m.LEVELS??[]).reduce((t,L)=>t+(skip(L)?0:sum(s.levels?.[L.id],n=>Math.round(L.base*L.growth**n))),0);
const OWN={
 arcade:(m,s)=>floor(m,s)+vals(s.belts).reduce((t,n)=>t+sum(n,i=>Math.round(m.BELT_BASE*m.BELT_GROWTH**i)),0)+Object.entries(s.copies??{}).reduce((t,[k,n])=>t+(m.UNIT_BASE?.[k]?sum(n,i=>Math.round(m.UNIT_BASE[k]*m.UNIT_GROWTH**i)):0),0),
 // Rental homes count one by one (they are resold and bought second-hand), not by the number of purchases.
 camping:(m,s)=>floor(m,s,L=>L.id.startsWith('t_'))+(s.rent??[]).reduce((t,R)=>t+(R?.tier?pos(R.paid??m.TIERS[R.tier]?.price):0),0)+Object.entries(s.equip??{}).reduce((t,[k,n])=>t+(m.EQUIP[k]?sum(n,i=>Math.round(m.EQUIP[k].base*m.EQUIP_GROWTH**i)):0),0),
 logi:(m,s)=>Object.entries(s.relay??{}).reduce((t,[i,n])=>t+sum(n,j=>m.relayCost({relay:{[i]:j}},+i)),0),
 saas:(m,s)=>m.chainSpent(s),
 bakery:(m,s)=>Object.entries(m.FOOD).reduce((t,[k,F])=>t+(s.known?.[k]?pos(F.learn):0),0),
 hotel:(m,s)=>{const seen=[];let t=0;(s.rooms??[]).forEach((r,i)=>{if(!r)return;t+=m.buildCost({rooms:seen},i,r.type)+sum(r.level,l=>m.renoCost(s,{type:r.type,level:l}));seen.push(r);});(s.office??[]).forEach((L,f)=>{t+=sum(L,l=>m.officeCost(f,l));});return t;},
 gym:(m,s)=>{const seen=[];let t=0;for(const g of s.gear??[]){if(!g)continue;t+=m.gearCost({gear:seen},g.t)+sum(g.level,l=>m.upCost({t:g.t,level:l}));seen.push(g);}return t;}};
export function equipPaid(kind,m,s){if(!m||!s)return null;try{let t=OWN[kind]?.(m,s)??0;if(m.GAME?.upgrades)for(const u of m.GAME.upgrades(s))t+=pos(u.spent?.());return Math.round(t+vals(s.paid).reduce((a,v)=>a+pos(v),0));}catch{return null;}}
// All the cash of a business: its account, its safe, its tills, and what the robots or the tubes are carrying to the safe.
export function cashAll(s){if(!s)return 0;const add=(l,k)=>(Array.isArray(l)?l:[]).reduce((t,x)=>t+pos(k?x?.[k]:x),0);return pos(s.money)+pos(s.safe)+add(s.piles)+add(s.helpers,'cashAmt')+add(s.capsules,'amt')+pos(s.autoBots?.cash?.cash);}

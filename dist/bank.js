// The group's bank, kept at the HQ (not in any business): savings that earn interest every night, a loan, and shares of made-up companies
// whose price wanders. Pure rules on a bank record `b`; the money itself is the HQ treasury `h.money` (see holding.js). Nothing here touches
// the storage or the DOM, so it can be played in Node.
import {gameNow} from './speed.js';
export const STOCKS=[{id:'frit',name:'FritCo',price:20,vol:.045,drift:.0015},{id:'burg',name:'BurgerCorp',price:50,vol:.03,drift:.001},{id:'sodt',name:'SodaTech',price:10,vol:.07,drift:.0008},
 {id:'camp',name:'CampTour',price:35,vol:.035,drift:.0012,level:1},{id:'agro',name:'AgriFront',price:80,vol:.025,drift:.0011,level:2}];
export const SAVINGS_RATE=.02,STOCK_EVERY=5,NIGHT=300,YEAR=1080,MAX_CATCH_UP=7200;
// Levels of the bank, paid with the HQ treasury: a better savings rate, a higher credit ceiling, more shares on the market.
export const LEVELS={rate:{name:'Taux d’épargne',desc:'+1,8 point d’intérêt par an, et un plafond d’épargne rémunérée 4 fois plus haut',base:600,growth:2.2,max:4},credit:{name:'Plafond de crédit',desc:'+50 % de crédit possible',base:500,growth:2,max:4},markets:{name:'Salle des marchés',desc:'Une nouvelle action cotée par niveau',base:1500,growth:3,max:2}};
export const levelCost=(b,k)=>b.level[k]>=LEVELS[k].max?null:Math.round(LEVELS[k].base*LEVELS[k].growth**b.level[k]/10)*10;
export const newBank=(now=gameNow())=>({savings:0,debt:0,slate:0,v:2,stocks:Object.fromEntries(STOCKS.map(k=>[k.id,{price:k.price,owned:0,paid:0,hist:[k.price]}])),level:{rate:0,credit:0,markets:0},at:now,night:now,tickAt:now});
// Fixes a record read from a save (missing parts are created, silly numbers dropped).
export function fixBank(b,now=gameNow()){if(!b||typeof b!=='object')b=newBank(now);const n=v=>Number.isFinite(v)&&v>0?v:0;b.savings=n(b.savings);b.debt=n(b.debt);b.slate=n(b.slate);b.level={rate:0,credit:0,markets:0,...(b.level??{})};
 for(const k of Object.keys(LEVELS))b.level[k]=Math.max(0,Math.min(LEVELS[k].max,b.level[k]|0));b.stocks??={};
 for(const k of STOCKS){const o=b.stocks[k.id]??={price:k.price,owned:0,paid:0,hist:[k.price]};o.price=o.price>0?o.price:k.price;o.owned=Math.floor(n(o.owned));o.paid=n(o.paid);if(!Array.isArray(o.hist)||!o.hist.length)o.hist=[o.price];}
 b.at??=now;b.night??=now;b.tickAt??=now;return b;}
export const listed=b=>STOCKS.filter(k=>(k.level??0)<=b.level.markets);
export const rate=b=>SAVINGS_RATE+.005*b.level.rate;
// The loan is priced by the year (12 months of 90 s, like everywhere in the group) and the rate goes down with the amount, slice by slice.
// What the savings already cover costs nothing and earns nothing, so borrowing to fill the savings account never pays.
export const LOAN_STEPS=[[1e6,.05],[5e7,.04],[Infinity,.03]];
export const loanYear=d=>{let t=0,low=0;for(const [top,r] of LOAN_STEPS){if(d<=low)break;t+=(Math.min(d,top)-low)*r;low=top;}return t;};
export const loanRate=d=>d>0?loanYear(d)/d:LOAN_STEPS[0][1];
export const loanCost=b=>loanYear(Math.max(0,b.debt-b.savings));
export const savingsYear=b=>Math.min(Math.max(0,b.savings-b.debt),savingsCap(b))*rate(b)*YEAR/NIGHT;
// Realistic ceilings: interest is only paid on savings up to a cap (like a savings account), so savings never snowball; above it the money sleeps.
export const savingsCap=b=>50000*4**b.level.rate;
// Share prices wander around a fair value that grows slowly (about ×2 a week of play), instead of drifting up for ever.
export const fairOf=(k,o)=>Math.min(100*k.price,o.fair>0?o.fair:o.price>0?Math.min(o.price,10*k.price):k.price);
export const loanLimit=(b,revenue=0)=>Math.round(Math.max(300,2*revenue)*(1+.5*b.level.credit));
// « L'ardoise »: until version 2 the interest of the loan was added to the debt at 5 % a night, and small loans became billions; nobody can tell any
// more what was really borrowed. Once, the whole old loan (but what the savings cover, which never cost anything) leaves for `b.slate`: no interest,
// no date, never in the way of a new loan. The player pays it back one day, or strikes it out. Returns what was moved.
export function toSlate(b){if(b.v>=2)return 0;b.v=2;const x=Math.floor(b.debt-Math.min(b.savings,b.debt));if(!(x>0))return 0;b.debt-=x;b.slate=(b.slate||0)+x;return x;}
export const portfolio=b=>listed(b).reduce((t,k)=>t+b.stocks[k.id].owned*b.stocks[k.id].price,0);
const gauss=r=>Math.sqrt(-2*Math.log(1-r()))*Math.cos(2*Math.PI*r());
// Time passes: share prices move every few seconds, interest is paid every night. Called with the real clock; what happened while nobody
// looked is caught up (at most two hours of it). Returns what was paid as {gain,cost}. `pay(n)` takes the interest of the loan from the treasury and
// returns what it could give; only the rest is added to the debt, which interest alone never takes beyond the credit ceiling (`limit`).
export function tick(b,now=gameNow(),rand=Math.random,pay=null,limit=()=>Infinity){const out={gain:0,cost:0};if(now<b.tickAt){b.tickAt=b.night=b.at=now;return out;}
 const steps=Math.min(Math.floor((now-b.tickAt)/1000/STOCK_EVERY),MAX_CATCH_UP/STOCK_EVERY);
 for(let i=0;i<steps;i++)for(const k of STOCKS){const st=b.stocks[k.id];st.fair=Math.min(100*k.price,fairOf(k,st)*Math.exp(k.drift*.004));st.price=Math.max(1,Math.round(st.price*Math.exp(.02*Math.log(st.fair/st.price)+k.vol*gauss(rand))*100)/100);st.hist.push(st.price);if(st.hist.length>60)st.hist.shift();}
 if(steps)b.tickAt+=steps*STOCK_EVERY*1000;if(now-b.tickAt>MAX_CATCH_UP*1000)b.tickAt=now;
 const nights=Math.min(12,Math.floor((now-b.night)/1000/NIGHT));
 for(let i=0;i<nights;i++){const gain=Math.round(savingsYear(b)*NIGHT/YEAR),cost=Math.round(loanCost(b)*NIGHT/YEAR);b.savings+=gain;const rest=cost-(pay&&cost>0?pay(cost):0);if(rest>0)b.debt=Math.max(b.debt,Math.min(b.debt+rest,limit()));out.gain+=gain;out.cost+=cost;}
 if(nights)b.night+=nights*NIGHT*1000;if(now-b.night>NIGHT*12*1000)b.night=now;b.at=now;return out;}
// The player's moves. `h` is the HQ record ({money, bank}); `revenue` is the group's daily takings (for the credit ceiling). True when something happened.
export function act(h,action,arg,n=1,revenue=0){const b=h.bank;n=Math.floor(n);if(!(n>0))return false;
 if(action==='deposit'){const v=Math.min(n,Math.floor(h.money));if(v<=0)return false;h.money-=v;b.savings+=v;return true;}
 if(action==='withdraw'){const v=Math.min(n,Math.floor(b.savings));if(v<=0)return false;b.savings-=v;h.money+=v;return true;}
 if(action==='borrow'){const v=Math.min(n,loanLimit(b,revenue)-Math.ceil(b.debt));if(v<=0)return false;b.debt+=v;h.money+=v;return true;}
 if(action==='repay'){const v=Math.min(n,Math.ceil(b.debt),Math.floor(h.money));if(v<=0)return false;h.money-=v;b.debt=Math.max(0,b.debt-v);return true;}
 if(action==='slate'){const v=Math.min(n,Math.ceil(b.slate),Math.floor(h.money));if(v<=0)return false;h.money-=v;b.slate=Math.max(0,b.slate-v);return true;}
 if(action==='forgive'){if(!(b.slate>0))return false;b.slate=0;return true;}
 const k=listed(b).find(k=>k.id===arg);if(!k)return false;const st=b.stocks[k.id];
 if(action==='buy'){const q=Math.min(n,Math.floor(h.money/st.price));if(q<=0)return false;h.money-=q*st.price;st.owned+=q;st.paid+=q*st.price;return true;}
 if(action==='sell'){const q=Math.min(n,st.owned);if(q<=0)return false;const was=st.owned;h.money+=q*st.price;st.owned-=q;st.paid=st.owned?st.paid*st.owned/was:0;return true;}
 return false;}
export function upgrade(h,kind){const b=h.bank,L=LEVELS[kind];if(!L)return false;const p=levelCost(b,kind);if(p==null||h.money<p)return false;h.money-=p;b.level[kind]++;return true;}

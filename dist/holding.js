// The MarketFront holding: one account shared by every business of the group. A game keeps playing with its own `money`
// field; this module makes that field a window on the shared account. Each sync adds to the account what the game earned
// or spent since the previous sync, then hands the account back to the game, so two businesses (or two tabs) never overwrite
// each other. Cash lying in a till or a safe stays in its business until it is banked.
const KEY='marketfront-holding';
const SAVES=['flux-arcade-v1','flux-camping-v1'];
const read=()=>{try{const o=JSON.parse(localStorage.getItem(KEY));if(o&&Number.isFinite(o.money))return o;}catch{}return null;};
const write=o=>{try{localStorage.setItem(KEY,JSON.stringify(o));}catch{}};
// The first time, the account is what the player already owned in all the businesses together.
function opening(){let sum=0;for(const k of SAVES){try{const o=JSON.parse(localStorage.getItem(k));if(o&&Number.isFinite(o.money))sum+=o.money;}catch{}}return sum;}
const seen=new WeakMap();
export const holdingMoney=()=>read()?.money??null;
// What the HQ may do with the account: pay a founding fee or an upgrade (false when the group cannot afford it).
export function spend(n){const h=read();if(!h||!(n>=0)||h.money<n)return false;h.money-=n;h.at=Date.now();write(h);return true;}
// What one save is worth beyond the shared account: cash waiting in tills and safe, savings and shares, less the debt (read-only).
export function wealthOf(o){if(!o||typeof o!=='object')return 0;let w=(o.safe>0?o.safe:0)+(Array.isArray(o.piles)?o.piles.reduce((a,b)=>a+(b>0?b:0),0):0);
 const B=o.bank;if(B){w+=(B.savings>0?B.savings:0)-(B.debt>0?B.debt:0);for(const k of Object.values(B.stocks??{}))w+=(k.owned>0&&k.price>0?k.owned*k.price:0);}return Math.round(w);}
// Net worth of the group = the shared account + what every business keeps on its side.
export function netWorth(){const h=holdingMoney()??0;let w=0;for(const k of SAVES)w+=wealthOf(peek(k));return Math.round(h+w);}
// History of the group for the HQ chart: [time, account, net worth], one point every half minute while any business runs (kept to 240 points).
export const history=()=>{const h=read();return Array.isArray(h?.hist)?h.hist:[];};
// Exchanges between the businesses, read from the other saves (never written): a well-rated camping sends holidaymakers to the burger
// restaurant, and the burger restaurant's name on the camping's menu lifts what a meal sells for. Both fade in with the other business's progress.
const peek=k=>{try{return JSON.parse(localStorage.getItem(k));}catch{return null;}};
export function groupReport(){const a=peek(SAVES[0]),c=peek(SAVES[1]);
 const burger=c&&c.stars>=3?1+.05*(c.stars-2):1,menu=a&&a.day>=3?1+Math.min(.25,.03*(a.day-2)):1;
 return {money:holdingMoney(),arcade:a&&{day:a.day,rep:a.rep},camping:c&&{day:c.day,stars:c.stars,rep:c.rep},syn:{burger:+burger.toFixed(2),menu:+menu.toFixed(2)}};}
let synAt=0,synVal={burger:1,menu:1};
const refreshSyn=()=>{const t=Date.now();if(t-synAt>4000){synAt=t;synVal=groupReport().syn;}return synVal;};
// Called a couple of times a second by the page that owns the game (never for a copy received from a host).
export function syncMoney(s){if(!s||s.replica||!Number.isFinite(s.money))return;
 s.syn=refreshSyn();
 let h=read();if(!h)h={money:Math.max(opening(),s.money)};
 if(!seen.has(s)){s.money=h.money;seen.set(s,h.money);h.at=Date.now();write(h);return;}
 h.money=Math.max(0,h.money+(s.money-seen.get(s)));s.money=h.money;seen.set(s,h.money);h.at=Date.now();
 const H=h.hist??=[],last=H[H.length-1];if(!last||h.at-last[0]>=30000){H.push([h.at,Math.round(h.money),netWorth0(h.money)]);if(H.length>240)H.splice(0,H.length-240);}
 write(h);}
function netWorth0(money){let w=0;for(const k of SAVES)w+=wealthOf(peek(k));return Math.round(money+w);}

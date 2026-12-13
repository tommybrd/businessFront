// The MarketFront holding. The HQ has its own treasury (and the group's bank, see bank.js); every business keeps its own cash in its own save.
// Money moves between them only through transfers decided at the HQ: the player sends cash to a business or brings it back, and may set a
// rule that a share of each day's takings goes up to the HQ by itself. A game calls `syncMoney` a couple of times a second: that applies
// what is waiting for it (a transfer made while it was open), the daily rule, and the first-time conversion of old saves.
import {newBank,fixBank,tick as bankTick,act as bankAct,upgrade as bankUpgrade,portfolio} from './bank.js';
const KEY='marketfront-holding',VER=2;
// Businesses, by id: the key of their save.
export const SAVES={arcade:'flux-arcade-v1',camping:'flux-camping-v1',saas:'flux-saas-v1',tube:'flux-tube-v1'};
const IDS=Object.keys(SAVES);
const peek=k=>{try{return JSON.parse(localStorage.getItem(k));}catch{return null;}};
const putSave=(k,o)=>{try{localStorage.setItem(k,JSON.stringify(o));}catch{}};
const raw=()=>{try{const o=JSON.parse(localStorage.getItem(KEY));if(o&&Number.isFinite(o.money))return o;}catch{}return null;};
const write=o=>{try{localStorage.setItem(KEY,JSON.stringify(o));}catch{}};
// Reads the record, creating it (or converting the old shared account) when needed.
// Old saves had ONE account shared by every business: it is split in equal parts between the HQ and each business that exists (their saves are rewritten at once).
function load(){let h=raw();
 if(!h){h={v:VER,money:0,pend:{},rules:{},seen:{},log:[],hist:[]};}
 else if(h.v!==VER){const ids=IDS.filter(id=>peek(SAVES[id])),share=Math.floor(h.money/(ids.length+1));h.v=VER;for(const id of ids){const o=peek(SAVES[id]);o.money=share;putSave(SAVES[id],o);}h.money=h.money-share*ids.length;h.log=[[Date.now(),'*',0,'Ancien compte commun réparti à parts égales entre le QG et chaque entreprise']];}
 h.pend??={};h.rules??={};h.seen??={};h.log??=[];h.hist??=[];h.bank=fixBank(h.bank);return h;}
const hq=()=>{const old=raw()&&raw().v!==VER,h=load();if(old)write(h);return h;};
const note=(h,id,amount,why)=>{h.log.push([Date.now(),id,Math.round(amount),why]);if(h.log.length>40)h.log.shift();};
export const holdingMoney=()=>raw()?hq().money:null;
// What the HQ may do with its treasury: pay a founding fee or an upgrade (false when it cannot afford it).
export function spend(n){const h=hq();if(!(n>=0)||h.money<n)return false;h.money-=n;write(h);return true;}
// ---- Net worth: the HQ treasury, the bank, and what each business keeps (cash, tills, safe), all read-only ----
export function wealthOf(o){if(!o||typeof o!=='object')return 0;let w=(o.money>0?o.money:0)+(o.safe>0?o.safe:0)+(Array.isArray(o.piles)?o.piles.reduce((a,b)=>a+(b>0?b:0),0):0);return Math.round(w);}
export function bankWorth(h){const b=h.bank;return Math.round(b.savings+portfolio(b)-b.debt);}
export function netWorth(){const h=hq();let w=h.money+bankWorth(h);for(const id of IDS)w+=wealthOf(peek(SAVES[id]));return Math.round(w);}
// History of the group for the HQ chart: [time, HQ treasury, net worth], one point every half minute (kept to 240 points).
export const history=()=>{const h=raw();return Array.isArray(h?.hist)?h.hist:[];};
function sample(h,now){const H=h.hist,last=H[H.length-1];if(!last||now-last[0]>=30000){let w=h.money+bankWorth(h);for(const id of IDS)w+=wealthOf(peek(SAVES[id]));H.push([now,Math.round(h.money),Math.round(w)]);if(H.length>240)H.splice(0,H.length-240);}}
// ---- Exchanges between the businesses, read from the saves (never written): a well-rated camping sends holidaymakers to the burger
// restaurant, and the burger restaurant's name on the camping's menu lifts what a meal sells for. Both fade in with the other business's progress.
export function groupReport(){const a=peek(SAVES.arcade),c=peek(SAVES.camping);
 const burger=c&&c.stars>=3?1+.05*(c.stars-2):1,menu=a&&a.day>=3?1+Math.min(.25,.03*(a.day-2)):1;
 return {money:holdingMoney(),arcade:a&&{day:a.day,rep:a.rep},camping:c&&{day:c.day,stars:c.stars,rep:c.rep},syn:{burger:+burger.toFixed(2),menu:+menu.toFixed(2)}};}
let synAt=0,synVal={burger:1,menu:1};
const refreshSyn=()=>{const t=Date.now();if(t-synAt>4000){synAt=t;synVal=groupReport().syn;}return synVal;};
// Takings of the last day of every business: the credit ceiling follows them.
export const groupRevenue=()=>IDS.reduce((t,id)=>t+(peek(SAVES[id])?.lastDay?.revenue>0?peek(SAVES[id]).lastDay.revenue:0),0);
// ---- Called by the page that owns a game (never for a copy received from a host) ----
const dayOf=new WeakMap();
export function syncMoney(s,id){if(!s||s.replica||!Number.isFinite(s.money)||!SAVES[id])return;
 s.syn=refreshSyn();const h=hq(),now=Date.now();let moved=false;
 // First time after the split: the old per-business bank (savings, loan, shares) moves to the group's bank.
 if(!s.bankMoved){const B=s.bank,b=h.bank;let any=false;
  if(B&&typeof B==='object'){if(B.savings>0){b.savings+=B.savings;any=true;}if(B.debt>0){b.debt+=B.debt;any=true;}
   for(const [k,o] of Object.entries(B.stocks??{}))if(b.stocks[k]&&o.owned>0){b.stocks[k].owned+=o.owned;b.stocks[k].paid+=o.paid??0;any=true;}delete s.bank;}
  if(s.debt>0){b.debt+=s.debt;s.debt=0;any=true;}
  s.bankMoved=true;if(any)note(h,id,0,'Épargne, crédit et actions transférés à la banque du QG');moved=true;}
 // A transfer waiting for this business: positive = cash sent by the HQ (already taken from its treasury), negative = a request to bring cash back.
 const p=h.pend[id];if(p){if(p>0){s.money+=p;note(h,id,p,'Reçu du QG');}else{const take=Math.min(-p,Math.max(0,Math.floor(s.money)));s.money-=take;h.money+=take;note(h,id,-take,'Rapatrié au QG');}delete h.pend[id];moved=true;}
 // Daily rule: a share of yesterday's takings goes up to the HQ when a new day starts.
 const sw=h.rules[id]?.sweep??0,prev=dayOf.get(s);dayOf.set(s,s.day);
 if(prev!=null&&s.day>prev&&sw>0){const amt=Math.min(Math.floor(s.money),Math.floor((s.lastDay?.revenue??0)*sw));if(amt>0){s.money-=amt;h.money+=amt;note(h,id,-amt,`Versement du jour (${Math.round(sw*100)} % des recettes)`);moved=true;}}
 const r=h.seen[id]??={};r.at=now;r.open=true;r.day=s.day;r.money=Math.round(s.money);
 const out=bankTick(h.bank,now);if(out.gain||out.cost)note(h,'bank',out.gain-out.cost,'Nuit à la banque');sample(h,now);write(h);return moved;}
// The page of a game is closing: the HQ may write straight into its save from now on.
// Is another page of this device running that business right now? (its page syncs every half second; a page that crashed goes stale after 4 s)
export const openElsewhere=id=>{const r=raw()?.seen?.[id];return !!r&&!!r.open&&Date.now()-r.at<4000;};
export function leave(id){const h=raw();if(!h||!h.seen?.[id])return;h.seen[id].open=false;h.seen[id].at=Date.now();write(h);}
// ---- Transfers decided at the HQ ----
// amount > 0: the HQ sends cash to the business; amount < 0: the HQ brings cash back from it. Returns the amount that moved (or was queued), 0 if refused.
// A business that is open applies it itself within a second (`pend`); a closed one is changed in its save at once.
export function transfer(id,amount){if(!SAVES[id]||!Number.isFinite(amount))return 0;amount=Math.trunc(amount);if(!amount)return 0;const h=hq(),key=SAVES[id],o=peek(key),open=!!h.seen[id]?.open;
 if(amount>0){if(h.money<amount)amount=Math.floor(h.money);if(amount<=0)return 0;h.money-=amount;
  if(open||!o)h.pend[id]=(h.pend[id]??0)+amount;else{o.money=(o.money||0)+amount;putSave(key,o);note(h,id,amount,'Envoyé par le QG');}
  if(open||!o)note(h,id,amount,'Envoyé par le QG (en route)');write(h);return amount;}
 const want=-amount;
 if(open){const have=Math.max(0,Math.floor(o?.money??0)),take=Math.min(want,have);if(take<=0)return 0;h.pend[id]=(h.pend[id]??0)-take;write(h);return -take;}
 if(!o)return 0;const take=Math.min(want,Math.max(0,Math.floor(o.money||0)));if(take<=0)return 0;o.money-=take;putSave(key,o);h.money+=take;note(h,id,-take,'Rapatrié au QG');write(h);return -take;}
export function setSweep(id,share){if(!SAVES[id])return false;const h=hq();share=Math.max(0,Math.min(1,Math.round(share*100)/100));(h.rules[id]??={}).sweep=share;write(h);return true;}
export const sweepOf=id=>raw()?.rules?.[id]?.sweep??0;
// What is on its way (sent but not yet applied by an open business), the last known cash of each business, and the ledger.
export function accounts(){const h=hq(),out={};for(const id of IDS){const o=peek(SAVES[id]);out[id]={exists:!!o,money:Math.max(0,Math.floor(o?.money??0)),pend:h.pend[id]??0,open:!!h.seen[id]?.open,sweep:h.rules[id]?.sweep??0,safe:Math.round(o?.safe??0),tills:Array.isArray(o?.piles)?Math.round(o.piles.reduce((a,b)=>a+b,0)):0};}return out;}
export const ledger=()=>(raw()?.log??[]).slice().reverse();
// ---- The group's bank, at the HQ ----
export function bank(){const h=hq();bankTick(h.bank);write(h);return h.bank;}
export function bankDo(action,arg,n){const h=hq();bankTick(h.bank);const ok=bankAct(h,action,arg,n,groupRevenue());if(ok)write(h);return ok;}
export function bankLevel(kind){const h=hq();const ok=bankUpgrade(h,kind);if(ok)write(h);return ok;}
// Run by the HQ page every few seconds: the bank's clock and the history of the group.
export function heartbeat(){const h=hq(),now=Date.now(),out=bankTick(h.bank,now);if(out.gain||out.cost)note(h,'bank',out.gain-out.cost,'Nuit à la banque');sample(h,now);write(h);}

// The BusinessFront holding. The HQ has its own treasury (and the group's bank, see bank.js); every business keeps its own cash in its own save.
// Money moves between them only through transfers decided at the HQ: the player sends cash to a business or brings it back, and may set a
// rule that a share of each day's takings goes up to the HQ by itself. A game calls `syncMoney` a couple of times a second: that applies
// what is waiting for it (a transfer made while it was open) and the daily rule.
import {gameNow} from './speed.js';
import {fixBank,loanLimit,loanCost,tick as bankTick,act as bankAct,upgrade as bankUpgrade,portfolio} from './bank.js';
import {fixBuy,procFor,catOfBill,sign as signSup,negotiate as negBuy} from './procure.js';
import * as MA from './ma.js';
import {kitOf} from './sheet.js';
import {BASE,INFO,kindOf,keyOf,knownIds,labelOf} from './instances.js';
import * as FIN from './finance.js';
import * as OWN from './wealth.js';
import * as ST from './statement.js';
import * as MK from './market.js';
import * as RV from './rivals.js';
import * as BD from './board.js';
import * as GB from './group-board.js';
import * as EX from './expand.js';
import * as PT from './path.js';
import * as NET from './network.js';
import * as AD from './aid.js';
import {equipPaid,robotsPaid,cashAll} from './assets.js';
const KEY='marketfront-holding',VER=2;
// Businesses, by id: the key of their save.
// Businesses: the first instance of each kind (their keys); every instance of the group is in ids() (see instances.js).
export const SAVES=BASE;
const ids=()=>knownIds();
const peek=k=>{try{return JSON.parse(localStorage.getItem(k));}catch{return null;}};
const putSave=(k,o)=>{try{localStorage.setItem(k,JSON.stringify(o));}catch{}};
const raw=()=>{try{const o=JSON.parse(localStorage.getItem(KEY));if(o&&Number.isFinite(o.money))return o;}catch{}return null;};
// The same record, only to read one value of it: it weighs more than 100 kB in a big group, so it is decoded again only when it has changed. Never write into it.
let lookS=null,lookO=null;const look=()=>{let s=null;try{s=localStorage.getItem(KEY);}catch{}if(s===null||s!==lookS){lookS=s;lookO=raw();}return lookO;};
// ---- The cash book of the HQ: twelve months (90 s of play) of what came into its treasury and left it, by kind. `book` notes a movement; whatever
// was not noted when the record is written is ordinary spending of the HQ (`qg`), so that start + movements is always the treasury.
// int: exchanges with the businesses; net: the networks; act: ideas of the committees and answers to the competitors, paid by the HQ; open: sites and decisions of the networks; bank: loan, savings, shares; intr: interest of
// the loan; ma: businesses and shares bought or sold; gcx: the committee of the group; boss: the pay of the player for running the group; div: between the HQ and the player;
// fee: what the bank takes on a transfer. `i`: what came in alone, by kind (statement.js).
export const BOOK=['int','net','act','open','bank','intr','ma','gcx','boss','div','fee','qg'],BOOK_MONTH=90;
const BASE_AT=new WeakMap(),newMonth=m=>({start:m,...Object.fromEntries(BOOK.map(k=>[k,0])),i:{}});
const book=(h,k,v)=>{if(!v||!h.book)return;const c=h.book.cur;c[k]+=v;if(v>0&&c.i)c.i[k]=(c.i[k]??0)+v;const b=BASE_AT.get(h);if(b)b.known+=v;};
const mv=(h,v,k='int')=>{h.money+=v;book(h,k,v);};
function settleBook(h){const b=BASE_AT.get(h);if(!b||!h.book)return;const rest=h.money-b.money-b.known;if(Math.abs(rest)>1e-6){const c=h.book.cur;c.qg+=rest;if(rest>0&&c.i)c.i.qg=(c.i.qg??0)+rest;}b.money=h.money;b.known=0;}
function openBook(h){const B=h.book,ok=o=>o&&typeof o==='object'&&Number.isFinite(o.start),fix=o=>({...Object.fromEntries(['start',...BOOK].map(k=>[k,Number.isFinite(o[k])?o[k]:0])),...(o.i&&typeof o.i==='object'?{i:o.i}:{})});h.book={at:Number.isFinite(B?.at)?B.at:null,cur:ok(B?.cur)?fix(B.cur):newMonth(h.money),L:(Array.isArray(B?.L)?B.L:[]).filter(ok).slice(-FIN.MONTHS).map(fix)};BASE_AT.set(h,{money:h.money,known:0});}
function turnBook(h,clock){const B=h.book;if(B.at==null||clock<B.at)B.at=clock;if(clock-B.at<BOOK_MONTH*1000)return false;settleBook(h);B.L=[...B.L,B.cur].slice(-FIN.MONTHS);B.cur=newMonth(h.money);B.at=clock;return true;}
// The pay of the player for running the group, besides the one of each business: a fixed amount and a share of what all of them (networks included) made in
// their last month. The treasury of the HQ pays it every month, with its social charges, never more than it has.
const GRP='*';
const groupProfit=h=>ownedIds().reduce((t,id)=>{const b=h.fin.books[id];return t+(b&&!b.grace?(b.result||0)-(b.is||0):0);},0)+Object.values(h.exp.c).reduce((t,c)=>t+(c.scope?c.bk.at(-1)?.net??0:0),0);
function myMonth(h){const F=h.fin,P=FIN.fixPay(F.pay[GRP]);if(!P.fixed&&!P.pct){delete F.slips[GRP];return;}
 const b=FIN.groupPay(P,groupProfit(h),h.money,g=>FIN.householdRate(F.slips,GRP,g));F.slips[GRP]=b.salary;F.grp=b;if(!(b.salary>0))return;
 mv(h,-(b.salary+b.social),'boss');F.me+=b.net;OWN.post(h.own,F,'pay',b.net);const T=F.tot;T.salary+=b.salary;T.social+=b.social;T.ir+=b.ir;note(h,GRP,-(b.salary+b.social),`💼 Votre rémunération de gestion du groupe : ${eur(b.net)} net`);}
const write=o=>{settleBook(o);try{localStorage.setItem(KEY,JSON.stringify(o));}catch{}};
// Reads the record, creating it when needed.
function load(h=raw()){
 if(!h){h={v:VER,money:0,pend:{},rules:{},seen:{},log:[],hist:[]};}
 h.pend??={};h.net??={};h.rules??={};h.seen??={};h.log??=[];h.hist??=[];h.bank=fixBank(h.bank);h.buy=fixBuy(h.buy);h.payq??={};h.ma=MA.fixMa(h.ma);h.fin=FIN.fixFin(h.fin);h.own=OWN.fixOwn(h.own);h.mkt=MK.fixMkt(h.mkt);h.riv=RV.fixRiv(h.riv);h.gov=BD.fixGov(h.gov);h.gov.grp=GB.fixGrp(h.gov.grp);h.exp=EX.fixExp(h.exp);h.path=PT.fixPath(h.path);h.aid=AD.fixAid(h.aid);h.cmds??={};
 openBook(h);return h;}
const hq=()=>load();
// The journal: [when, who, amount, why, what it is for the treasury of the HQ, what it is for the till of the business] (read by statement.js).
const note=(h,id,amount,why,hqv,biz)=>{const own=id==='*'||id==='bank',r=v=>Math.round(Number.isFinite(v)?v:0);h.log.push([Date.now(),id,Math.round(amount),why,r(hqv??(own?amount:-amount)),r(biz??(own?0:amount))]);if(h.log.length>100)h.log.shift();};
// The bank's clock. The interest of the loan is paid by the treasury of the HQ.
function night(h,clock=gameNow()){if(turnBook(h,clock)){const own=ownedIds();for(const id of Object.keys(h.fin.year))if(!own.includes(id))forget(h,id);myMonth(h);}grpMonth(h,clock);const cheap=1-grpNow(h).loan;let less=0;AD.tick(h.aid,clock);const out=bankTick(h.bank,clock,Math.random,n=>{const cut=n-Math.round(n*cheap);less+=cut;const v=Math.max(0,Math.min(n-cut,Math.floor(h.money)));mv(h,-v,'intr');return v+cut;},()=>loanLimit(h.bank,groupRevenue()));out.cost-=less;if(out.gain||out.cost)note(h,'bank',out.gain-out.cost,out.cost?'Intérêts du crédit':'Intérêts de l’épargne, gardés sur l’épargne',-out.cost);return out;}
export const holdingMoney=()=>look()?hq().money:null;
// What the HQ may do with its treasury: pay a founding fee or an upgrade (false when it cannot afford it).
export function spend(n){const h=hq();if(!(n>=0)||h.money<n)return false;h.money-=n;write(h);return true;}
// ---- Net worth: the HQ treasury, the bank, and what each business keeps (cash, tills, safe), all read-only ----
export function wealthOf(o){if(!o||typeof o!=='object')return 0;let w=(o.money>0?o.money:0)+(o.safe>0?o.safe:0)+(Array.isArray(o.piles)?o.piles.reduce((a,b)=>a+(b>0?b:0),0):0)+(o.autoBots?.cash?.cash>0?o.autoBots.cash.cash:0);return Math.round(w);}
export function bankWorth(h){const b=h.bank;return Math.round(b.savings+portfolio(b)-b.debt);}
export function netWorth(){const h=hq();return Math.round(h.money+bankWorth(h)+companiesWorth(h));}
// History of the group for the HQ chart: [time, HQ treasury, net worth], one point every half minute (kept to 240 points).
export const history=()=>{const h=raw();return Array.isArray(h?.hist)?h.hist:[];};
function sample(h,now){const H=h.hist,last=H[H.length-1];if(!last||now-last[0]>=30000){const w=h.money+bankWorth(h)+companiesWorth(h);H.push([now,Math.round(h.money),Math.round(w)]);if(H.length>240)H.splice(0,H.length-240);}}
// ---- Exchanges between the businesses, read from the saves (never written): a well-rated camping sends holidaymakers to the burger
// restaurant, and the burger restaurant's name on the camping's menu lifts what a meal sells for. Both fade in with the other business's progress.
export function groupReport(){const a=peek(SAVES.arcade),c=peek(SAVES.camping);
 const burger=c&&c.stars>=3?1+.05*(c.stars-2):1,menu=a&&a.day>=3?1+Math.min(.25,.03*(a.day-2)):1;
 return {money:holdingMoney(),arcade:a&&{day:a.day,rep:a.rep},camping:c&&{day:c.day,stars:c.stars,rep:c.rep},syn:{burger:+burger.toFixed(2),menu:+menu.toFixed(2)}};}
let synAt=0,synVal={burger:1,menu:1};
const refreshSyn=()=>{const t=Date.now();if(t-synAt>4000){synAt=t;synVal=groupReport().syn;}return synVal;};
// Takings of the last day of every business: the credit ceiling follows them.
export const groupRevenue=()=>ids().reduce((t,id)=>t+(peek(keyOf(id))?.lastDay?.revenue>0?peek(keyOf(id)).lastDay.revenue:0),0);
// ---- Called by the page that owns a game (never for a copy received from a host) ----
const dayOf=new WeakMap();
// A transfer waiting for this business: positive = cash sent by the HQ (already taken from its treasury), negative = a request to bring cash back.
// Applied by its page, or by the one that plays it when it is closed: a page that crashed must not keep the money on its way for ever.
function applyPend(h,id,s){const p=h.pend[id];if(!p)return false;if(p>0){s.money+=p;hqIn(s,p);note(h,id,p,'Reçu du QG',0);}else{const take=Math.min(-p,Math.max(0,Math.floor(s.money))),fee=wireFee(take);if(take>0){s.money-=take;hqIn(s,-take);mv(h,take);mv(h,-fee,'fee');note(h,id,-take,'Rapatrié au QG'+feeText(fee),take-fee);}}delete h.pend[id];return true;}
export function syncMoney(s,id){if(!s||s.replica||!Number.isFinite(s.money)||!keyOf(id))return;
 s.syn=refreshSyn();const h=hq(),now=Date.now(),clock=gameNow();let moved=netToSites(h,id,s);if(applyNet(h,id,s))moved=true;
 if(applyPend(h,id,s))moved=true;
 // Daily rule: a share of yesterday's takings goes up to the HQ when a new day starts.
 const sw=h.rules[id]?.sweep??0,prev=dayOf.get(s);dayOf.set(s,s.day);
 if(prev!=null&&s.day>prev&&sw>0){const amt=Math.min(Math.floor(s.money),Math.floor((s.lastDay?.revenue??0)*sw));if(amt>0){s.money-=amt;hqIn(s,-amt);mv(h,amt);note(h,id,-amt,`Versement du jour (${Math.round(sw*100)} % des recettes)`);moved=true;}}
 // Purchasing: the prices negotiated by the HQ, the bills it was asked to pay, and its automatic payment rule.
 s.proc=procFor(h.buy,kindOf(id),countKind);if(applyPay(h,id,s))moved=true;
 // The market of raw materials, and the orders given by the managing directors from another page.
 live[id]={s,at:now};MK.tick(h.mkt,clock,usesOf(h));RV.tick(h.riv,h.mkt.t,tradesOf(h));expTick(h,clock);
 const q=h.cmds[id];if(q&&actor){delete h.cmds[id];for(const c of q){s.money+=c.fund;if(!actor(id,s,c.cmd)){s.money-=c.fund;mv(h,c.fund);}else hqIn(s,c.fund);}moved=true;}
 s.share=demandFor(h,id);MA.recordDay(h.ma,id,s);if(closeBooks(h,id,s))moved=true;s.mkt=viewOf(h,id,s);s.riv=rivalView(h,id);s.gov=govView(h,id);s.aid=aidLines(h,id);s.impl=implOf(h,id);pathSync(h,id,s);
 const r=h.seen[id]??={};r.at=now;r.open=true;r.day=s.day;r.money=Math.round(s.money);
 night(h,clock);eqSync(h);ownTick(h,clock);sample(h,now);write(h);return moved;}
// The page of a game is closing: the HQ may write straight into its save from now on.
// Is another page of this device running that business right now? (its page syncs every half second; a page that crashed goes stale after 4 s)
export const openElsewhere=id=>{const r=look()?.seen?.[id];return !!r&&!!r.open&&Date.now()-r.at<4000;};
export function leave(id){delete live[id];const h=raw();if(!h||!h.seen?.[id])return;h.seen[id].open=false;h.seen[id].at=Date.now();write(h);}
// ---- Transfers decided at the HQ ----
// amount > 0: the HQ sends cash to the business; amount < 0: the HQ brings cash back from it. Returns the amount that moved (or was queued), 0 if refused.
// A business that is open applies it itself within a second (`pend`); a closed one is changed in its save at once.
// The bank takes a small part of each transfer ordered by hand, always from the HQ; the automatic ones (set once and for all) are free.
export const WIRE={rate:.001,top:2000},wireFee=n=>Math.min(WIRE.top,Math.round(Math.abs(n)*WIRE.rate));
const feeText=n=>n?` · frais ${eur(n)}`:'';
export function transfer(id,amount){if(!keyOf(id)||!Number.isFinite(amount))return 0;amount=Math.trunc(amount);if(!amount)return 0;const h=hq(),key=keyOf(id),o=peek(key),open=openElsewhere(id);
 if(amount>0){const fit=n=>n+wireFee(n)<=h.money;if(!fit(amount)){amount=Math.floor(h.money);amount-=wireFee(amount);}if(amount<=0)return 0;const fee=wireFee(amount);mv(h,-amount);mv(h,-fee,'fee');
  if(open||!o)h.pend[id]=(h.pend[id]??0)+amount;else{o.money=(o.money||0)+amount;hqIn(o,amount);putSave(key,o);note(h,id,amount,'Envoyé par le QG'+feeText(fee),-amount-fee);}
  if(open||!o)note(h,id,amount,'Envoyé par le QG (en route)'+feeText(fee),-amount-fee,0);write(h);return amount;}
 const want=-amount;
 if(open){const have=Math.max(0,Math.floor((o?.money??0)+Math.min(0,h.pend[id]??0))),take=Math.min(want,have);if(take<=0)return 0;h.pend[id]=(h.pend[id]??0)-take;write(h);return -take;}
 if(!o)return 0;const take=Math.min(want,Math.max(0,Math.floor(o.money||0)));if(take<=0)return 0;o.money-=take;hqIn(o,-take);const fee=wireFee(take);putSave(key,o);mv(h,take);mv(h,-fee,'fee');note(h,id,-take,'Rapatrié au QG'+feeText(fee),take-fee);write(h);return -take;}
export function setSweep(id,share){if(!keyOf(id))return false;const h=hq();share=Math.max(0,Math.min(1,Math.round(share*100)/100));(h.rules[id]??={}).sweep=share;write(h);return true;}
export const sweepOf=id=>look()?.rules?.[id]?.sweep??0;
// What is on its way (sent but not yet applied by an open business), the last known cash of each business, and the ledger.
export function accounts(){const h=hq(),out={};for(const id of ids()){const o=peek(keyOf(id));out[id]={exists:!!o,money:Math.max(0,Math.floor(o?.money??0)),pend:h.pend[id]??0,open:openElsewhere(id),sweep:h.rules[id]?.sweep??0,safe:Math.round(o?.safe??0),tills:Array.isArray(o?.piles)?Math.round(o.piles.reduce((a,b)=>a+b,0)):0};}return out;}
export const ledger=()=>(look()?.log??[]).slice().reverse();
// The statement of one account: 'me', 'hq' or a business. {money, months, moves} (see statement.js).
export function statement(who){const h=hq();if(who==='me'){const o=h.own,b=OWN.openBk(o,h.fin);return {money:h.fin.me,months:ST.meMonths(b,h.fin.me),moves:o.log.filter(l=>Math.abs(l[2])>=1).map(l=>[l[0],l[2],l[3]]).reverse()};}
 if(who==='hq')return {money:h.money,months:ST.hqMonths(h.book,h.money),moves:ST.moves(h.log,'hq',id=>{try{return labelOf(id);}catch{return 'Entreprise';}})};
 const o=stateOf(who);if(!o)return null;return {money:Math.max(0,o.money??0),months:ST.firmMonths(Array.isArray(o.fin?.flow)?o.fin.flow:[],Math.max(0,o.money??0)),moves:ST.moves(h.log,who)};}
// ---- The group's bank, at the HQ ----
export function bank(){const h=hq();night(h);write(h);return h.bank;}
export function bankDo(action,arg,n){const h=hq();night(h);const was=h.money,ok=bankAct(h,action,arg,n,groupRevenue());book(h,'bank',h.money-was);if(ok&&action==='forgive')note(h,'bank',0,'📝 Ardoise effacée');write(h);return ok;}
export function bankLevel(kind){const h=hq();const ok=bankUpgrade(h,kind);if(ok)write(h);return ok;}
// Run by the HQ page every few seconds: the bank's clock and the history of the group.
export function heartbeat(){{const h=hq();for(const id of ids())if(!openElsewhere(id))closedPurchasing(h,id);maTick(h);MK.tick(h.mkt,gameNow(),usesOf(h));RV.tick(h.riv,h.mkt.t,tradesOf(h));expTick(h,gameNow());write(h);}const h=hq(),now=Date.now(),clock=gameNow();night(h,clock);eqSync(h);ownTick(h,clock);sample(h,now);write(h);}
// ---- Purchasing department: every bill of the group in one place, paid by the HQ treasury; suppliers and negotiation (rules in procure.js) ----
const exists=id=>!!peek(keyOf(id));
// How many businesses of a kind the group runs (purchasing contracts cover each of them: the volume discount counts them all).
const countKind=k=>ids().filter(id=>kindOf(id)===k&&exists(id)).length;
const billers=()=>ids().filter(id=>kindOf(id)==='arcade'||kindOf(id)==='camping');
// Pays one bill of a business state (live or read from its save) out of the HQ treasury; false when the treasury cannot.
function payIn(h,o,bl){if(h.money<bl.amount)return false;const i=o.bills.indexOf(bl);if(i<0)return false;o.bills.splice(i,1);mv(h,-bl.amount);hqIn(o,bl.amount);
 if(o.today&&typeof o.today==='object')o.today.bills=(o.today.bills??0)+bl.amount;const c=catOfBill(bl),m=c?o.proc?.[c]??1:1;
 if(c){h.buy.spent[c]=Math.round((h.buy.spent[c]??0)+bl.amount);if(m<1)h.buy.saved=Math.round(h.buy.saved+bl.amount*(1/m-1));}h.buy.paid++;return true;}
// The automatic rule and the bills queued while the business was open. Returns true when something was paid.
function applyPay(h,id,o){if(!Array.isArray(o.bills))return false;let n=0,sum=0;
 const q=h.payq[id];if(q?.length){for(const {bid,amt} of q){mv(h,amt);const bl=o.bills.find(b=>b.id===bid);if(bl&&payIn(h,o,bl)){n++;sum+=bl.amount;}}delete h.payq[id];}
 if(h.buy.auto[id])for(const bl of o.bills.slice())if(h.money-bl.amount>=h.buy.reserve&&payIn(h,o,bl)){n++;sum+=bl.amount;}
 if(n)note(h,id,-sum,`🧾 ${n} facture${n>1?'s':''} payée${n>1?'s':''} par le QG`,-sum,0);return n>0;}
// Its trajectory (path.js): what its page shows of it, and the debts erased when it shrank.
const pathOf=(h,id)=>h.path[id]??={...PT.fresh(),wipe:1};
function pathSync(h,id,o){const p=pathOf(h,id);let ch=false;if(p.wipe&&o.fin&&typeof o.fin==='object'){p.wipe=0;if(o.fin.owed>0){o.fin.owed=0;ch=true;}}const v=PT.viewFor(p,kindOf(id));if(JSON.stringify(o.path??null)!==JSON.stringify(v)){o.path=v;ch=true;}return ch;}
// A closed business: the HQ writes its prices and pays its bills straight in its save.
function closedPurchasing(h,id){const k=keyOf(id),o=peek(k);if(!o)return;let dirty=netToSites(h,id,o);if(applyNet(h,id,o))dirty=true;const pr=procFor(h.buy,kindOf(id),countKind);MA.recordDay(h.ma,id,o);
 const sh=demandFor(h,id);if((o.share??1)!==sh){o.share=sh;dirty=true;}
 if(JSON.stringify(o.proc??null)!==JSON.stringify(pr)){o.proc=pr;dirty=true;}const mk=viewOf(h,id,o);if(JSON.stringify(o.mkt??null)!==JSON.stringify(mk)){o.mkt=mk;dirty=true;}const rv=rivalView(h,id);if(JSON.stringify(o.riv??null)!==JSON.stringify(rv)){o.riv=rv;dirty=true;}const gv=govView(h,id);if(JSON.stringify(o.gov??null)!==JSON.stringify(gv)){o.gov=gv;dirty=true;}const ad=aidLines(h,id);if(JSON.stringify(o.aid??null)!==JSON.stringify(ad)){o.aid=ad;dirty=true;}const im=implOf(h,id);if(JSON.stringify(o.impl??null)!==JSON.stringify(im)){o.impl=im;dirty=true;}if(pathSync(h,id,o))dirty=true;if(applyPay(h,id,o))dirty=true;if(dirty)putSave(k,o);}
export function purchasing(){const h=hq();return {...h.buy,money:h.money};}
// All the bills waiting in the group: [{id (business), bid, label, amount, late, left (seconds before the deadline), cat}]
export function groupBills(){const h=hq(),out=[];for(const id of billers()){const o=peek(keyOf(id));if(!Array.isArray(o?.bills))continue;const queued=new Set((h.payq[id]??[]).map(x=>x.bid));
 for(const bl of o.bills)out.push({id,bid:bl.id,label:bl.label,amount:bl.amount,late:!!bl.late,left:Math.round((bl.due??0)-(o.t??0)),cat:catOfBill(bl),queued:queued.has(bl.id)});}
 return out.sort((a,b)=>(b.late-a.late)||(a.left-b.left));}
// Pays bills now (an open business gets them paid within a second); `which` = 'all', a business id, or {id,bid}. Returns how many were paid or queued.
export function payBills(which='all'){const h=hq();let n=0;
 for(const id of billers()){if(which!=='all'&&which!==id&&which?.id!==id)continue;const k=keyOf(id),o=peek(k);if(!Array.isArray(o?.bills))continue;
  const list=o.bills.filter(bl=>which?.bid==null||bl.id===which.bid),open=openElsewhere(id);
  if(open){h.payq[id]??=[];for(const bl of list){if(h.payq[id].some(x=>x.bid===bl.id)||h.money<bl.amount)continue;mv(h,-bl.amount);h.payq[id].push({bid:bl.id,amt:bl.amount});n++;}}
  else{let any=false;for(const bl of list)if(payIn(h,o,bl)){n++;any=true;note(h,id,-bl.amount,`🧾 ${bl.label} payée par le QG`,-bl.amount,0);}if(any)putSave(k,o);}}
 write(h);return n;}
export function setAutoPay(id,on){if(!billers().includes(id))return false;const h=hq();h.buy.auto[id]=!!on;write(h);return true;}
export function setReserve(v){const h=hq();h.buy.reserve=Math.max(0,Math.round(+v||0));write(h);return true;}
export function signSupplier(c,sid){const h=hq(),ok=signSup(h.buy,c,sid,n=>{if(h.money<n)return false;h.money-=n;return true;});if(ok){note(h,'*',0,'🤝 Nouveau fournisseur signé');for(const id of ids())if(!openElsewhere(id))closedPurchasing(h,id);write(h);}return ok;}
export function negotiateMore(){const h=hq(),ok=negBuy(h.buy,n=>{if(h.money<n)return false;h.money-=n;return true;});if(ok){for(const id of ids())if(!openElsewhere(id))closedPurchasing(h,id);write(h);}return ok;}
export const procNow=id=>procFor(hq().buy,kindOf(id),countKind);
// ---- Mergers and acquisitions (rules in ma.js): what each business is worth, selling it, opening its capital, the stock market, buying competitors ----
// Which businesses the HQ founded (its own save, read-only here) and what each is worth on paper before it ever opened.
const HQKEY='marketfront-hq-v1',FLOOR={arcade:300,camping:500,saas:900,tube:700,logi:800,bakery:400,hotel:1000,gym:900,btp:1200};
const founded=()=>{const o=peek(HQKEY);return o&&typeof o.founded==='object'?o.founded:{};};
const ownedIds=()=>{const f=founded();return ids().filter(id=>id in f||exists(id));};
// The sites of a trade are valued like its businesses. They belong to its only business (and leave with it when it is sold), or to the group when it runs several.
const soleOf=kind=>{const L=ownedIds().filter(id=>kindOf(id)===kind);return L.length===1?L[0]:null;};
const netValue=(h,kind)=>{const c=h.exp.c[kind],S=MA.SECTORS[kind];return c?.scope?Math.round(S.margin*S.mult*EX.totals(c,kind,noteNow(h,kind)).rev/FIN.MONTHS):0;};
// Sales of a year at the pace of the last quarter, with the sites when they belong to this business alone.
const yearNow=(h,id)=>{const L=(Array.isArray(h.fin.year[id])?h.fin.year[id]:[]).filter(b=>b&&!b.grace).slice(-3),k=kindOf(id),c=h.exp.c[k];return (L.length?L.reduce((t,b)=>t+(+b.revenue||0),0)/L.length:peek(keyOf(id))?.lastDay?.revenue||0)*FIN.MONTHS+(c?.scope&&soleOf(k)===id?EX.totals(c,k,noteNow(h,k)).rev:0);};
// A large business is worth more for each euro it sells, an old offer or a broken promise takes some of it away (path.js).
const worthOf=(h,id)=>{const k=kindOf(id),S=MA.SECTORS[k];return PT.worth(h.path[id],k,yearNow(h,id),S.margin*S.mult/FIN.MONTHS);};
const valOf=(h,id)=>{const k=kindOf(id),v=MA.valuation(h.ma,id,peek(keyOf(id)),FLOOR[k]??0);if(v.empty)return v;const f=worthOf(h,id),n=soleOf(k)===id?Math.round(netValue(h,k)*f):0,g=Math.round(v.goodwill*f);
 return {...v,goodwill:g,mult:Math.round(v.mult*f*10)/10,...(n?{network:n}:{}),value:Math.max(v.floor,v.value+g-v.goodwill+n)};};
function companiesWorth(h){let w=0;for(const id of ownedIds())w+=valOf(h,id).value*MA.owned(h.ma,id);for(const k of Object.keys(h.exp.c))if(!soleOf(k))w+=netWorthOf(h,k);return w;}
// The sites of a trade that several businesses share, at the price of the one that leads them.
function netWorthOf(h,k){const id=headOf(k);return Math.round(netValue(h,k)*(id?worthOf(h,id):1));}
function maTick(h,now=gameNow()){const fair={};for(const id of Object.keys(h.ma.list))fair[id]=valOf(h,id).value/MA.SHARES*BD.trustMult(BD.of(h.gov,id),BD.holders(h.gov,h.ma,id));MA.tickMarket(h.ma,now,fair);
 MA.refreshDeals(h.ma,now,kind=>peek(SAVES[kind])?.lastDay?.revenue??(peek(SAVES[kind])?200:150),Math.random,RV.names(h.riv));}
const maPay=h=>n=>{if(!(n>=0)||h.money<n)return false;h.money-=n;return true;};
// Everything the M&A panel shows.
export function maView(){const h=hq();maTick(h);const now=gameNow(),rows={};
 for(const id of ownedIds()){const v=valOf(h,id);rows[id]={...v,year:FIN.yearOf(h.fin.year[id]),lost:useNow(h).tr[kindOf(id)]?.lost??0,owned:MA.owned(h.ma,id),me:myPart(h,id),out:h.ma.out[id]??0,list:h.ma.list[id]??null,sale:h.ma.sale[id]??null,bids:MA.saleBids(h.ma,id,v.value,now),room:MA.room(h.ma,id),open:openElsewhere(id),refused:refusedBy(h,id),demand:MA.demandOf(h.ma,id),days:h.ma.days[id]??[]};}
 write(h);return {money:h.money,rows,ma:h.ma,now};}
export const valueOf=id=>valOf(hq(),id);
export function maSale(id,on){const h=hq();if(on&&refusedBy(h,id))return false;const ok=on?MA.startSale(h.ma,id):MA.cancelSale(h.ma,id);if(ok)write(h);return ok;}
// A business leaves the group (sold or closed): its save is archived, everything the HQ kept about it goes.
function leaveGroup(h,id,got,sole){
 try{const arch=JSON.parse(localStorage.getItem('marketfront-archive')||'[]').filter(Boolean);arch.unshift({id,at:Date.now(),got,save:localStorage.getItem(keyOf(id))});localStorage.setItem('marketfront-archive',JSON.stringify(arch.slice(0,3)));}catch{}
 try{localStorage.removeItem(keyOf(id));}catch{}delete h.pend[id];delete h.net[id];delete h.rules[id];delete h.payq[id];delete h.seen[id];delete h.gov.c[id];delete h.path[id];if(sole)delete h.exp.c[kindOf(id)];if(h.buy.auto)delete h.buy.auto[id];delete h.own.shares[id];forget(h,id);delete h.fin.pay[id];}
// Accepting a bid: the money comes to the HQ, the save of the business is archived (the 3 last sales are kept) and removed. A business open in another tab cannot be sold.
export function maAccept(id,bidId){if(openElsewhere(id))return null;const h=hq(),name=labelOf(id),sole=soleOf(kindOf(id))===id,all=h.ma.sale[id]?.bids.find(b=>b.id===bidId)?.price??0,got=MA.acceptBid(h.ma,id,bidId);if(got==null)return null;mv(h,got,'ma');if(h.ma.done[0])h.ma.done[0].name=name;cashShares(h,id,all);
 leaveGroup(h,id,got,sole);
 note(h,'*',got,`🤝 ${id} cédée`);write(h);return got;}
export function maIpo(id,frac){const h=hq();if(refusedBy(h,id))return 0;const got=MA.ipo(h.ma,id,frac,valOf(h,id));if(!got)return 0;mv(h,got,'ma');note(h,'*',got,`🔔 Introduction en bourse de ${id}`);write(h);return got;}
export function maSellShares(id,n){const h=hq();if(refusedBy(h,id))return 0;maTick(h);const got=MA.sellShares(h.ma,id,n);if(!got)return 0;mv(h,got,'ma');write(h);return got;}
export function maBuyShares(id,n){const h=hq();maTick(h);const was=h.money,ok=MA.buyShares(h.ma,id,n,maPay(h));book(h,'ma',h.money-was);if(ok)write(h);return ok;}
// Buying a competitor. Its cash goes to the business of that kind (straight into its save when it is closed, on its next visit otherwise).
export function maBuyDeal(dealId,target){const h=hq();if(h.gov.c[target]&&refusedBy(h,target))return null;const was=h.money,kept=!!target&&!ownedIds().includes(target),d=MA.buyDeal(h.ma,dealId,maPay(h),target);if(!d)return null;book(h,'ma',h.money-was);const t=d.target,k=keyOf(t),o=peek(k);if(kept)d.cash+=kitOf(d);RV.joined(h.riv,d.kind,d.clients);
 if(o&&!openElsewhere(t)){o.money=(o.money||0)+d.cash;hqIn(o,d.cash);o.share=demandFor(h,t);putSave(k,o);}else h.pend[t]=(h.pend[t]??0)+d.cash;
 note(h,t,d.cash,`🤝 Rachat de ${d.name} (trésorerie${kept?' et matériel':''} repris${kept?'':'e'})`,h.money-was);write(h);return d;}
export function maDesk(k){const h=hq(),ok=MA.deskUp(h.ma,k,maPay(h));if(ok)write(h);return ok;}
// ---- Accounts: charges, the director's pay, taxes (rules in finance.js) ----
// When a business starts a new day, its last day is closed: charges and corporate tax leave its cash, the player's pay goes to the player's
// own account (after income tax). A save seen for the first time starts counting from its current day (nothing is charged backwards).
// The cash book, kept in the save of the business: one line a month (the last 12) from the cash at its start to the cash at its end. What was
// taken in, sent or received by the HQ (`hq`) and spent on equipment and robots (`inv`) is known; the rest is what the charges, the pay and
// the taxes really took. `f.at` is the snapshot at the last close, without what the day already running has earned or paid.
const hqIn=(o,v)=>{if(o?.fin&&typeof o.fin==='object'&&Number.isFinite(v))o.fin.hq=(o.fin.hq??0)+v;};
// ---- The treasury of a trade: the till of the business that leads it holds the money of the pilot and of every other site. Its sites are opened and run
// with it, and their profit goes into it. `fin.nt` counts these movements apart, so that the accounts of the pilot stay its own.
const netIn=(o,v)=>{if(o?.fin&&typeof o.fin==='object'&&Number.isFinite(v))o.fin.nt=(o.fin.nt??0)+v;};
// Moves `n` in a till, of which `up` goes to the HQ. A business run by another page gets it at its next exchange (h.net), like the transfers.
function tillMove(h,id,n,up=0){const s=liveState(id),k=keyOf(id),o=s?null:peek(k),put=x=>{x.money=(x.money||0)+n-up;netIn(x,n);hqIn(x,-up);};if(s)put(s);else if(o&&!openElsewhere(id)){put(o);putSave(k,o);}else h.net[id]=(h.net[id]??0)+n-up;}
function applyNet(h,id,s){const v=h.net[id];if(!v)return false;const x=v<0?-Math.min(-v,Math.max(0,s.money)):v;s.money+=x;netIn(s,x);if(Math.abs(v-x)<.01)delete h.net[id];else h.net[id]=v-x;return x!==0;}
const tillOf=(h,id)=>{const s=liveState(id);if(s)return Math.max(0,s.money);const m=openElsewhere(id)?h.seen[id].money:peek(keyOf(id))?.money;return Math.max(0,(m||0)+(h.net[id]??0)+Math.min(0,h.pend[id]??0));};
// What a trade can spend, all its pilots together. `pay` only counts; `close` moves the money, once, from the first of them that has it.
function wallet(h,kind,only=null){const L=(only?[only]:ownedIds().filter(id=>kindOf(id)===kind)).filter(id=>stateOf(id)),at=L.map(id=>tillOf(h,id)),was=at.reduce((t,v)=>t+v,0),w={left:was,pay:n=>{if(!Number.isFinite(n)||w.left<n)return false;w.left-=n;return true;},spent:()=>was-w.left,
  close(){let d=w.left-was;if(!L.length||!d)return;if(d>0)return tillMove(h,L[0],d);L.forEach((id,i)=>{const x=Math.min(at[i],-d);if(x>0){tillMove(h,id,-x);d+=x;}});}};return w;}
const ownsNow=(id,s)=>{const q=equipPaid(kindOf(id),engine?.(kindOf(id)),s);return q==null?null:q+robotsPaid(s);};
function cashBook(id,s,f,b){const T=s.today??{},cash=Math.round(cashAll(s)-(+T.revenue||0)+(+T.bills||0)+(+T.fees||0)+(+T.own||0)),own=ownsNow(id,s),was=f.at;
 if(was&&Number.isFinite(was.cash)){const d=own==null||was.own==null?0:own-was.own,inv=Math.round(d>=0?d:d*.4),hq=Math.round(f.hq??0),nt=Math.round(f.nt??0),rev=b.revenue;
  f.flow=[...(Array.isArray(f.flow)?f.flow:[]),{day:b.day,start:was.cash,rev,hq,inv,...(nt?{nt}:{}),...(f.div>0?{div:f.div}:{}),out:was.cash+rev+hq+nt-inv-(f.div>0?f.div:0)-cash,end:cash}].slice(-FIN.MONTHS);}
 f.at={cash,own};f.hq=0;f.nt=0;}
// The accounts the HQ keeps of a business belong to one life of it: sold, closed or started again, the next one of the same name begins with nothing.
// (Its former months counted in its turnover, and in its charges, which follow the turnover.)
function forget(h,id){delete h.fin.year[id];delete h.fin.books[id];delete h.fin.slips[id];}
function closeBooks(h,id,s){if(!s||s.replica||!Number.isFinite(s.money)||!s.day)return false;const f=s.fin;
 if(!f||typeof f!=='object'||!(f.day>0)){forget(h,id);s.fin={day:s.day,carry:0,owed:0,last:null};return false;}if(!(s.day>f.day)||!s.lastDay)return false;
 const F=h.fin,day=s.day-1,X=day<=FIN.GRACE?{extra:0,refund:0}:MK.settleDay(h.mkt,{id,kind:kindOf(id),s,rev:s.lastDay.revenue,mult:FIN.optMult(F.opt,'buy')}),b=FIN.settle({mkt:X.extra,riv:day<=FIN.GRACE?0:RV.ownCost(h.riv,kindOf(id),true)*(s.lastDay.revenue||0),L:s.lastDay,kind:kindOf(id),s,opt:F.opt,avg:FIN.avgMonth(F.year[id],s.lastDay?.revenue),pay:F.pay[id],carry:f.carry,owed:f.owed,cash:Math.max(0,s.money),day,...cxOf(h,id,day),grow:PT.cost(pathOf(h,id)),siege:PT.siege(yearNow(h,id)),taxRate:g=>FIN.householdRate(F.slips,id,g)});
 s.money-=b.paid;
 // What it took from the reserve of the HQ, paid back at the price the HQ paid.
 const back=r2(Math.min(X.refund,b.paid));if(back>=.5){mv(h,back);note(h,id,-back,'📦 Matières prises dans la réserve du QG');}
 f.day=s.day;f.carry=b.carry;f.owed=b.owed;f.last=b;F.books[id]=b;F.year[id]=FIN.pushYear(F.year[id],b);f.div=boardMonth(h,id,s,b);cashBook(id,s,f,b);if(!b.grace)F.slips[id]=b.salary;F.me+=b.net;OWN.post(h.own,F,'pay',b.net);
 const T=F.tot;T.is+=b.is;T.ir+=b.ir;T.social+=b.social;T.salary+=b.salary;T.charges+=b.buy+b.fixed+b.staff+b.upkeep+b.comex+(b.grow??0);
 if(!b.grace)pathMonth(h,id,f);
 if(b.salary>0)note(h,id,0,`💼 Salaire du directeur : ${Math.round(b.net)} € net (brut ${Math.round(b.salary)} €)`);return true;}
// A month of its trajectory: the offer gets older, the customers bought arrive, a promise falls due, a debt becomes a crisis (path.js).
function pathMonth(h,id,f){const p=pathOf(h,id),k=kindOf(id),v=valOf(h,id).value;for(const e of PT.month(p,k,{R:yearNow(h,id),month:FIN.avgMonth(h.fin.year[id]),owed:f.owed,value:v})){p.say=PT.SAY[e](PT.TR[k],v);note(h,id,0,p.say);}if(p.wipe){p.wipe=0;f.owed=0;}}
// The background runner (background.js) closes the days of the businesses it plays while they are closed.
export function settleClosed(id,s){const h=hq(),got=applyPend(h,id,s),conv=netToSites(h,id,s),done=closeBooks(h,id,s);if(done||conv||got)write(h);s.impl=implOf(h,id);s.mkt=viewOf(h,id,s);s.share=demandFor(h,id);s.riv=rivalView(h,id);s.gov=govView(h,id);s.aid=aidLines(h,id);if(pathSync(h,id,s))write(h);return done;}
export function finView(){const h=hq(),F=h.fin,rows={};for(const id of ownedIds()){const o=peek(keyOf(id));{const bk=F.books[id]??o?.fin?.last??null;rows[id]={pay:FIN.fixPay(F.pay[id]),book:bk,year:FIN.yearOf(F.year[id]?.length?F.year[id]:FIN.pushYear([],bk)),cash:Math.max(0,Math.floor(stateOf(id)?.money??0)),owed:o?.fin?.owed??0,carry:o?.fin?.carry??0,charges:o?FIN.chargesOf(o,kindOf(id),F.opt,FIN.avgMonth(F.year[id],o.lastDay?.revenue)):null,exists:!!o};}}
 return {money:h.money,me:F.me,opt:F.opt,tot:F.tot,slips:F.slips,rows,grp:{pay:FIN.fixPay(F.pay[GRP]),book:F.grp??null,profit:groupProfit(h)},cmp:FIN.compare(F.slips),rate:FIN.householdRate(F.slips,null,0)};}
// The accounts of one business for its own page (bilan-ui.js), read from its live state.
export function bilanOf(id,s){const h=hq(),F=h.fin,f=s?.fin??{},L=(Array.isArray(F.year[id])?F.year[id]:[]).filter(b=>b&&!b.grace),k=kindOf(id),v=valOf(h,id);
 return {kind:k,months:L,year:FIN.yearOf(L),quarter:L.length?FIN.yearOf(L.slice(-3)):null,grace:!L.length&&(s?.day??1)<=FIN.GRACE,cash:Math.max(0,Math.floor(s?.money??0)),tills:Math.max(0,Math.round(cashAll(s)-Math.max(0,s?.money??0))),
  owed:Math.round(f.owed??0),bills:Math.round((s?.bills??[]).reduce((t,b)=>t+(b?.amount>0?b.amount:0),0)),flow:Array.isArray(f.flow)?f.flow:[],value:v.value};}
export const myMoney=()=>look()?hq().fin.me:0;
// ---- The player's own wealth (rules in wealth.js): investments, way of life, personal fortune ----
export function ownView(){const h=hq();eqSync(h,true);return {o:h.own,w:h.fin,me:h.fin.me,fortune:OWN.fortune(h.own,h.fin),cos:sharesOf(h)};}
// ---- The businesses the player owns a part of, in person. Bought from the group and sold back to it at today's value, five hundredths at a time.
const myPart=(h,id)=>h.gov.c[id]?.hold.me??0;
// What the business pays its owners in a year, before the player's tax, for the whole of it: its dividend, on the profit of the business and of its network.
function paysOf(h,id){const k=kindOf(id),c=h.exp.c[k],net=FIN.yearOf(h.fin.year[id]).net;return Math.max(0,net+(c?.scope&&soleOf(k)===id?EX.totals(c,k,noteNow(h,k)).net:0))*(h.gov.c[id]?.div??0);}
let eqAt=-1e9;
function eqSync(h,force){const t=Date.now();if(!force&&t-eqAt<3000&&t>=eqAt)return;eqAt=t;let eq=0,dv=0;for(const id of ownedIds()){const q=myPart(h,id);if(!(q>0))continue;eq+=valOf(h,id).value*q;dv+=paysOf(h,id)*q*(1-FIN.FLAT);}h.own.eq=Math.round(eq);h.own.dv=Math.round(dv);rivSync(h);}
// ---- The competitors the player owns a part of, in person (rules in wealth.js): at the price of the whole company, wherever the trade has gone. ----
const rivalOf=(h,kind,id)=>h.riv.tr[kind]?.list.find(x=>x.id===id),reachOf=(h,kind)=>OWN.REACH[h.exp.c[kind]?.scope??0]??1,rivPrice=(h,kind,x)=>RV.priceOf(h.riv,kind,x,useNow(h).tr[kind]?.rev??0)*reachOf(h,kind);
// Their worth of the day. One that is no longer there went bankrupt: what was put in it is lost (a competitor bought by the group is paid by `rivGone`).
function rivSync(h){let v=0,d=0;for(const [k,o] of Object.entries(h.own.riv)){const x=rivalOf(h,o.kind,o.id);if(!x){if(h.riv.tr[o.kind])OWN.sellRival(h.own,h.fin,k,1,0,'a fait faillite : vos parts ne valent plus rien');continue;}OWN.dilute(o,reachOf(h,o.kind));const p=rivPrice(h,o.kind,x);v+=p*o.q;d+=x.bust?0:OWN.rivPays(p,x.f)*o.q*(1-FIN.FLAT);}h.own.rv=Math.round(v);h.own.rd=Math.round(d);}
const rivGone=(h,kind,id,price)=>OWN.sellRival(h.own,h.fin,OWN.rivKey(kind,id),1,price,'racheté par votre groupe : vos parts sont payées');
// One month goes by for the player: the dividends of the competitors come with it.
function ownTick(h,clock){const m=h.own.month;OWN.openBk(h.own,h.fin);OWN.tick(h.own,h.fin,clock);if(h.own.month===m||!Object.keys(h.own.riv).length)return;rivSync(h);const g=h.own.rd/(1-FIN.FLAT)/12;if(g>=1)payMe(h,g,'⚔️ Dividendes de vos parts chez les concurrents');}
export function rivalShares(){const h=hq(),out=[];rivSync(h);for(const [kind,T] of Object.entries(h.riv.tr)){if(!useNow(h).tr[kind])continue;out.push({kind,name:INFO[kind].name,icon:INFO[kind].icon,list:T.list.map(x=>{const p=rivPrice(h,kind,x),k=OWN.rivKey(kind,x.id),me=h.own.riv[k]?.q??0,q=Math.min(OWN.RIV.lot,OWN.RIV.max-me);return {key:k,id:x.id,n:x.n,share:x.share,state:RV.stateOf(x)[0],bust:!!x.bust,me,worth:Math.round(p*me),cost:h.own.shares[k]??0,buy:q>=.001?q:0,price:Math.round(p*q*(1+OWN.FEE)),sell:Math.min(me,OWN.RIV.lot),get:Math.round(p*Math.min(me,OWN.RIV.lot)*(1-OWN.FEE)),pays:x.bust?0:Math.round(OWN.rivPays(p,x.f)*(1-FIN.FLAT)*(me||OWN.RIV.lot))};})});}return out;}
export function rivalDo(key,dir){const h=hq(),[,kind,n]=String(key).split(':'),x=rivalOf(h,kind,+n);if(!x)return 0;rivSync(h);const p=rivPrice(h,kind,x),ok=dir>0?!x.bust&&OWN.buyRival(h.own,h.fin,{kind,id:x.id,n:x.n,m:reachOf(h,kind)},p):OWN.sellRival(h.own,h.fin,key,OWN.RIV.lot,p);if(!ok)return 0;eqSync(h,true);write(h);return ok;}
// The size of the next order: five hundredths, or a single one when the account (or the treasury, for a resale) cannot follow. 0: impossible.
function lots(h,id,v=valOf(h,id).value){const L=BD.holders(h.gov,h.ma,id),room=.49-BD.outside(L)+1e-9,me=(L.me??0)+1e-9,F=BD.LOT;return {buy:room>=F&&h.fin.me>=Math.round(v*F)?F:room>=.01?.01:0,sell:me>=F&&h.money>=Math.round(v*F)?F:me>=.01?.01:0};}
function sharesOf(h){return ownedIds().filter(id=>stateOf(id)).map(id=>{const L=BD.holders(h.gov,h.ma,id),v=valOf(h,id).value,me=L.me??0,q=lots(h,id,v);return {id,name:labelOf(id),icon:INFO[kindOf(id)].icon,me,worth:Math.round(v*me),buy:q.buy,price:Math.round(v*q.buy),sell:q.sell,get:Math.round(v*q.sell),sale:!!h.ma.sale[id],back:h.money>=Math.round(v*q.sell),div:h.gov.c[id]?.div??0,gain:Math.round(paysOf(h,id)*BD.LOT*(1-FIN.FLAT)),pays:Math.round(paysOf(h,id)*me*(1-FIN.FLAT)),cost:h.own.shares[id]??0};});}
export const sharesView=()=>sharesOf(hq());
// dir: 1 buys a lot, -1 sells one back. The money goes to the HQ, or comes from it.
export function shareDo(id,dir){const h=hq();if(!ownedIds().includes(id)||!stateOf(id)||h.ma.sale[id])return 0;const q=lots(h,id),c=BD.of(h.gov,id),f=dir>0?q.buy:q.sell,p=Math.round(valOf(h,id).value*f),n=Math.round(f*100),nm=labelOf(id),ic=INFO[kindOf(id)].icon;
 if(!f)return 0;if(dir>0){if(!OWN.buyShares(h.own,h.fin,id,p,`${ic} ${nm} : ${n} % achetés`))return 0;c.hold.me=r2((c.hold.me??0)+f);h.ma.out[id]=r2((h.ma.out[id]??0)+f);mv(h,p,'ma');note(h,'*',p,`💳 Vous achetez ${n} % de ${nm} à titre personnel`);}
 else{if(h.money<p)return 0;mv(h,-p,'ma');OWN.sellShares(h.own,h.fin,id,Math.min(1,f/c.hold.me),p,`${ic} ${nm} : ${n} % revendus`);c.hold.me=r2(c.hold.me-f);if(!(c.hold.me>.001))delete c.hold.me;h.ma.out[id]=r2((h.ma.out[id]??0)-f);if(!(h.ma.out[id]>.001))delete h.ma.out[id];note(h,'*',-p,`💳 Vous revendez ${n} % de ${nm} au groupe`);}
 eqSync(h,true);write(h);return p;}
// The business is sold or closed for `all`: the player gets the price of those shares.
function cashShares(h,id,all){const q=myPart(h,id);if(q>0)OWN.sellShares(h.own,h.fin,id,1,Math.round(all*q),`${INFO[kindOf(id)].icon} ${labelOf(id)} : vos ${Math.round(q*100)} % vendus avec l’entreprise`);delete h.own.shares[id];}
// A profit paid to its owners: the player's part, straight to the account « Moi ».
function payMe(h,gross,text){if(!(gross>0))return;OWN.dividend(h.own,h.fin,gross,text);h.fin.tot.div+=gross;h.fin.tot.flat+=gross*FIN.FLAT;}
export function ownAct(action,k,n){const h=hq();const ok=OWN.act(h.own,h.fin,action,k,n);if(ok)write(h);return ok;}
export function setPay(id,fixed,pct){if(!keyOf(id))return false;const h=hq();h.fin.pay[id]=FIN.fixPay({fixed,pct});write(h);return true;}
export function setGroupPay(fixed,pct){const h=hq();h.fin.pay[GRP]=FIN.fixPay({fixed,pct});write(h);return true;}
export function finOpt(k){if(!FIN.OPT[k])return false;const h=hq(),c=FIN.optCost(h.fin.opt,k);if(h.money<c)return false;h.money-=c;h.fin.opt[k]++;note(h,'*',-c,`📒 ${FIN.OPT[k].name} : niveau ${h.fin.opt[k]}`);write(h);return true;}
// Dividends: the HQ pays the player out of its treasury, minus the flat tax. A contribution: the player puts own money back into the HQ (no tax).
export function payDividend(n){const h=hq();n=Math.floor(Math.min(n,h.money));if(!(n>0))return 0;const tax=n*FIN.FLAT;mv(h,-n,'div');h.fin.me+=n-tax;OWN.post(h.own,h.fin,'div',n-tax);h.fin.tot.div+=n;h.fin.tot.flat+=tax;note(h,'*',-n,`💶 Dividendes versés : ${Math.round(n-tax)} € net (flat tax ${Math.round(tax)} €)`);write(h);return n;}
export function contribute(n){const h=hq();n=Math.floor(Math.min(n,h.fin.me));if(!(n>0))return 0;h.fin.me-=n;OWN.post(h.own,h.fin,'hq',-n);mv(h,n,'div');note(h,'*',n,'💼 Apport personnel au QG');write(h);return n;}
// ---- Raw materials: prices, reserves, blocked prices (rules in market.js), and what pilot.js and the tabs of the HQ read and do ----
const r2=v=>Math.round(v*100)/100;
// The state of the businesses this page is running, given by syncMoney, and who applies the orders (background.js knows the engines).
const live={};let actor=null,engine=null;
export const setActor=(fn,mod=null)=>{actor=fn;engine=mod;};
export const liveState=id=>{const l=live[id];return l&&Date.now()-l.at<2500?l.s:null;};
const stateOf=id=>liveState(id)??peek(keyOf(id));
// What the group buys of each material in a day of the HQ, from the average turnover of its businesses (read from the saves every 3 seconds).
let useAt=-1e9,useVal={all:{},by:{},tr:{}};
function computeUses(h){const all={},by={},tr={},mult=FIN.optMult(h.fin.opt,'buy');for(const id of ownedIds()){const o=stateOf(id),kind=kindOf(id);if(!o)continue;
  const month=FIN.avgMonth(h.fin.year[id],o.lastDay?.revenue),rev=month*MK.DAY/MK.lenOf(kind),T=tr[kind]??={D:0,rev:0,rep:0,day:0,n:0};if(rev>0){T.D+=rev;T.rev+=month;}T.n++;T.day=Math.max(T.day,o.day??0);T.rep=Math.max(T.rep,+o.rep||0);T.note=Math.max(T.note??1,noteOf(kind,o));if(kind!=='hotel'){const L=o.lastDay,a=+L?.lost>0?+L.lost:0,b=+(L?.served??L?.arrivals)>0?+(L.served??L.arrivals):0;if(a+b>=5)T.lost=Math.max(T.lost??0,a/(a+b));}if(kind==='arcade'&&!T.good){T.good=o.unlocked?.burger?'burger':'fries';T.price=(T.good==='burger'?9:4)*(1+.1*(o.levels?.prix??0));}if(!(rev>0))continue;by[id]={};for(const [k,v] of Object.entries(MK.mixOf(kind,o))){const u=v*rev*mult;by[id][k]=u;all[k]=(all[k]??0)+u;}}return {all,by,tr};}
function useNow(h,force){const t=Date.now();if(force||t-useAt>3000||t<useAt){useAt=t;useVal=computeUses(h);}return useVal;}
const usesOf=h=>useNow(h).all;
// The trades the group is in, and what the competitors do to each (rules in rivals.js): the demand of a business, the texts, and what its page shows.
const tradesOf=h=>useNow(h).tr;
const demandFor=(h,id)=>Math.round(MA.demandOf(h.ma,id)*RV.factor(h.riv,kindOf(id))*(h.gov.c[id]?BD.effects(h.gov.c[id],kindOf(id)).share:1)*PT.demand(h.path[id])*aidFor(h,id).dem*1000)/1000;
const eur=v=>v.toLocaleString('fr-FR',{minimumFractionDigits:v%1?2:0,maximumFractionDigits:2})+' €';
export const rivalText=(tr,a)=>t=>{const T=tr[a.kind??a]??{},p=T.price??9;return t.replaceAll('{k}',T.good??'burger').replaceAll('{P}',T.good==='fries'?'Frites':'Burger').replaceAll('{a}',eur(p)).replaceAll('{b}',eur(Math.round(p*80)/100));};
const rivalView=(h,id)=>{const k=kindOf(id);return RV.viewFor(h.riv,k,rivalText(tradesOf(h),k),MK.left);};
const viewOf=(h,id,s)=>MK.viewFor(h.mkt,kindOf(id),s,usesOf(h));
const payer=h=>n=>{if(!(n>=0)||h.money<n)return false;h.money-=n;return true;};
// What the panel shows: treasury, market, uses, and one row per business with its state, its accounts of the year and its cash.
export function pilotView(){const h=hq(),U=useNow(h),rows={};for(const id of ownedIds()){const o=stateOf(id),y=FIN.yearOf(h.fin.year[id]);rows[id]={o,year:y,use:U.by[id]??{},money:Math.max(0,Math.floor(o?.money??0)),pend:h.pend[id]??0,auto:!!h.buy.auto[id],dg:dgOf(h,id),refused:refusedBy(h,id),path:o?pathRow(h,id,o):null};}
 return {money:h.money,m:h.mkt,uses:U.all,rows,r:h.riv,tr:U.tr,off:MA.dealDiscount(h.ma),refused:Object.fromEntries(Object.keys(U.tr).map(k=>[k,BD.kindRefused(h.gov,h.ma,ownedIds(),k)]))};}
// Money for the competitors: from the till of the business that acts (`from`, shown in its accounts), else from the HQ.
const payFrom=(h,from)=>n=>{const s=from&&liveState(from);if(s&&s.money>=n&&n>0){s.money-=n;if(s.today)s.today.own=(s.today.own??0)+n;return true;}return payer(h)(n);};
// Going after the customers of a competitor.
export function rivLure(id,rid,from=id){const h=hq(),k=kindOf(id),I=useNow(h,true).tr[k],was=h.money;if(!I)return null;const o=RV.lure(h.riv,k,rid,I,payFrom(h,from));if(!o)return null;book(h,'act',h.money-was);note(h,'*',h.money-was,`⚔️ ${RV.LURES[k][0]} : clients de ${o.n}`);write(h);return o;}
// Competitors: answering an attack, buying one of them, and the two defences.
export function rivAnswer(id,j,from=null){const h=hq(),a=h.riv.att.find(x=>x.id===id),D=a?useNow(h,true).tr[a.kind]?.D??0:0,was=h.money,o=RV.answer(h.riv,id,j,D,payFrom(h,from));if(!o)return null;book(h,'act',h.money-was);if(o.pay)note(h,'*',h.money-was,`⚔️ ${o.t}`);write(h);return rivalText(tradesOf(h),a)(o.say);}
export function rivBuy(kind,id,from=null,own=false){const h=hq();if(BD.kindRefused(h.gov,h.ma,ownedIds(),kind))return null;const W=own?wallet(h,kind):null,was=h.money,b=RV.buy(h.riv,kind,id,useNow(h,true).tr[kind]?.rev??0,MA.dealDiscount(h.ma),W?W.pay:payFrom(h,from));if(!b)return null;W?.close();book(h,'ma',h.money-was);rivGone(h,kind,id,b.price*reachOf(h,kind));note(h,'*',h.money-was,`🤝 Rachat de ${b.n}`);write(h);return b;}
export function rivUp(k){const h=hq(),ok=RV.up(h.riv,k,payer(h));if(ok){note(h,'*',0,`${RV.DEF[k].i} ${RV.DEF[k].n} : niveau ${h.riv.lv[k]}`);write(h);}return ok;}
export function mktReserve(k,days){const h=hq(),use=useNow(h,true).all[k]??0,n=MK.reserve(h.mkt,k,days,use,payer(h));if(n){note(h,'*',0,`📦 Réserve : ${MK.GOODS[k].n.toLowerCase()}`);write(h);}return n;}
export function mktLock(k){const h=hq(),ok=MK.lock(h.mkt,k);if(ok)write(h);return ok;}
export function mktStore(t){const h=hq(),ok=MK.upStore(h.mkt,t,payer(h));if(ok){note(h,'*',0,`${MK.STORES[t].i} ${MK.STORES[t].n} : niveau ${h.mkt.lv[t]}`);write(h);}return ok;}
export function mktFollow(evId){const h=hq();if(!h.mkt.ev.some(e=>e.id===evId))return false;h.mkt.follow[evId]=1;h.mkt.ans[evId]=1;write(h);return true;}
// Decisions already answered with a no, and the last ones settled (shown under « Réglé »).
export function pilotNote({done,no}){const h=hq();if(done)h.mkt.done=[done,...h.mkt.done].slice(0,5);if(no)h.mkt.no=[...h.mkt.no,no].slice(-40);write(h);}
// An order given to a business from anywhere, with the money for it (`fund`, taken from the treasury): done at once in the state of this page
// or in a closed save (`onSave` plays it there), left for the page that runs it otherwise. Returns 'done', 'queued' or null (refused).
export function command(id,cmd,{fund=0,onLive,onSave}){const h=hq(),k=keyOf(id);if(h.money<fund)return null;const s=liveState(id);
 if(s){mv(h,-fund);write(h);s.money+=fund;if(onLive(s,cmd)){hqIn(s,fund);return 'done';}s.money-=fund;mv(h,fund);write(h);return null;}
 if(h.seen[id]?.open&&openElsewhere(id)){mv(h,-fund);(h.cmds[id]??=[]).push({cmd,fund});write(h);return 'queued';}
 let raw=null;try{raw=localStorage.getItem(k);}catch{}if(!raw)return null;const out=onSave(raw,cmd,fund);if(!out)return null;mv(h,-fund);write(h);try{localStorage.setItem(k,out);}catch{return null;}return 'done';}
// ---- Who owns and who runs each business (rules in board.js): shareholders, committee, yearly assembly ----
const revOf=(h,id)=>FIN.avgMonth(h.fin.year[id],stateOf(id)?.lastDay?.revenue)*FIN.MONTHS;
// ---- The committee of the group (rules in group-board.js): it works for every business, and the HQ pays it ----
const revAll=h=>Object.values(aidNow(h).rev).reduce((t,v)=>t+v,0);
let grpAt=-1e9,grpVal=null,grpKey='';
function grpNow(h){const g=h.gov.grp;if(!GB.some(g))return GB.effects(g,0);const t=Date.now(),k=JSON.stringify([g.m,g.off,g.mand]);if(k!==grpKey||t-grpAt>3000||t<grpAt){grpAt=t;grpKey=k;grpVal=GB.effects(g,revAll(h));}return grpVal;}
// The other committees and the deals follow at once.
function grpSync(h){const E=grpNow(h);for(const c of Object.values(h.gov.c))c.off=E.off;MA.setGrp(h.ma,E.bid,E.deal);}
function grpMonth(h,clock){const g=h.gov.grp;if(!GB.some(g)){if(h.ma.grp?.bid||h.ma.grp?.deal)grpSync(h);g.at=clock;return;}const v=GB.due(g,revAll(h),clock);if(!v)return;const ok=h.money>=v,was=g.off;g.off=ok?0:1;if(ok)mv(h,-v,'gcx');if(g.off!==was)note(h,'*',0,ok?'👔 Le comex du groupe est payé : il reprend le travail':'👔 Le QG n’a pas pu payer le comex du groupe : il s’arrête jusqu’au mois prochain');grpSync(h);}
const rollOf=h=>ownedIds().reduce((t,id)=>{const c=h.gov.c[id];return c?t+BD.costOf(c,scopeOf(h,id).rev)/BD.cut(c):t;},0);
export function grpView(){const h=hq();return grpRow(h);}
function grpRow(h){const g=h.gov.grp,rev=revAll(h),x={rev,loan:loanCost(h.bank),roll:rollOf(h)},gain=Object.keys(g.m).reduce((t,k)=>t+(GB.gainG(k,g.m[k],x)??0),0);return {g,x,rev,cost:GB.costG(g,rev),gain,E:grpNow(h),left:g.at==null?GB.MONTH:Math.max(0,GB.MONTH-(gameNow()-g.at)/1000)};}
export function grpDo(what,k,n){const h=hq(),g=h.gov.grp,m=g.m[k],rev=revAll(h),pay=v=>{v=Math.round(v);if(h.money<v)return false;mv(h,-v,'gcx');return true;},end=why=>{grpSync(h);for(const q of Object.keys(h.exp.c))cxSync(h,q);if(why)note(h,'*',0,why);write(h);return 1;};
 if(what==='mand'){if(!BD.MAND[k])return 0;g.mand=k;return end();}
 if(!GB.GS[k])return 0;const who=GB.GS[k].who;
 if(what==='hire'){if(m||!BD.GRADE[n])return 0;if(!GB.some(g))g.at=gameNow();g.m[k]={g:n,lv:0};return end(`👔 ${who} rejoint le comex du groupe`);}
 if(what==='train'){if(!m||!pay(GB.trainG(rev,k,m)))return 0;m.lv++;return end(`👔 ${who} suit une formation`);}
 if(what==='fire'){if(!m||!pay(GB.payG(rev,k,m.g)/4))return 0;delete g.m[k];return end(`👔 ${who} quitte le comex du groupe`);}
 return 0;}
const refusedBy=(h,id)=>!!h.gov.c[id]&&BD.refused(h.gov.c[id],BD.holders(h.gov,h.ma,id));
const govView=(h,id)=>{const v=h.gov.c[id]?BD.viewFor(h.gov.c[id],BD.holders(h.gov,h.ma,id),kindOf(id)):null,a=aidFor(h,id),E=grpNow(h);if(!(a.spd>1||a.sale>1||E.save>0))return v;
 return {qual:0,no:false,...v,spd:(v?.spd??1)*a.spd,sale:(v?.sale??1)*a.sale,cx:[...(v?.cx??[]),...(E.save>0?[['🏛️','Comex du groupe',`Charges réduites de ${String(Math.round(E.save*1000)/10).replace('.',',')} % du chiffre d’affaires. Il est payé par le QG.`]]:[])]};};
// ---- « Entraide »: the businesses of the group work for each other (rules in aid.js) ----
// Yearly sales of each trade, network included, read again every 3 seconds with what each gives and receives.
let aidAt=-1e9,aidVal=null;
function aidNow(h,force){const t=Date.now();if(force||!aidVal||t-aidAt>3000||t<aidAt){aidAt=t;const rev={};for(const k of expKinds()){const c=h.exp.c[k];rev[k]=homeYear(h,k).rev+(c?.scope?EX.totals(c,k,noteNow(h,k)).rev:0);}aidVal={rev,...AD.compute(h.aid,rev)};}return aidVal;}
const aidFor=(h,id)=>Object.keys(h.aid.g).length?aidNow(h).get[kindOf(id)]??AD.none:AD.none;
// What the 🩺 Diagnostic of a business says of it: [icon, who, what].
function aidLines(h,id){if(!Object.keys(h.aid.g).length)return null;const V=aidNow(h),k=kindOf(id),r=AD.part(h.aid,k).r,L=(V.get[k]?.by??[]).map(b=>[AD.AID[b.k].i,`${INFO[b.k].name} · ${AD.AID[b.k].n}`,AD.effect(b.k,b.cov)]);if(V.give[k])L.unshift([AD.AID[k].i,'Votre part pour le groupe',`${Math.round(r*100)} % de votre travail sert les autres entreprises, à prix réduit`]);return L.length?L:null;}
// BuildFront gives back a part of the works the HQ has just paid. Returns the amount.
const worksBack=(h,kind,paid)=>{const back=AD.worksBack(h.aid,aidNow(h).rev,kind,paid);if(back>0){aidAt=-1e9;note(h,'btp',back,`🏗️ Prix réduit sur les travaux de ${INFO[kind].name}`,0,0);}return back;};
export function aidView(){const h=hq(),V=aidNow(h,true);return {a:h.aid,...V,worth:AD.worth(h.aid,V.rev,BD.left)};}
export function aidSet(k,r){const h=hq(),ok=AD.set(h.aid,k,r);if(ok){note(h,'*',0,r?`🧩 ${INFO[k].name} réserve ${Math.round(r*100)} % de son travail au groupe`:`🧩 ${INFO[k].name} ne travaille plus pour le groupe`);aidSync(h);}return ok;}
export function aidToggle(k,x){const h=hq(),ok=AD.toggle(h.aid,k,x);if(ok)aidSync(h);return ok;}
function aidSync(h){aidNow(h,true);for(const k of Object.keys(h.exp.c)){cxSync(h,k);ptSync(h,k);}write(h);}
// Once a trade is a network, the committee of its first business runs all of it: paid for the turnover of the whole, each part bearing its share, and
// useful everywhere. rev: turnover of the whole; base: what its gains are counted on. The franchises keep their own costs, so only own sites count.
const headOf=kind=>ownedIds().find(id=>kindOf(id)===kind);
const leads=(h,id)=>inNet(h,id)&&headOf(kindOf(id))===id;
function scopeOf(h,id){const own=revOf(h,id);if(!leads(h,id))return {rev:own,base:own,part:1};const k=kindOf(id),P=EX.parts({...h.exp.c[k],cx:null},k,noteNow(h,k)),rev=own+P.own+P.roy;return {rev,base:own+BD.reach(rev)*P.own,part:rev>0?own/rev:1};}
// Writes what the committee does to its network, and measures its needs again when the network has just been born or has changed scale.
function cxSync(h,kind){const c=h.exp.c[kind],id=headOf(kind),g=id&&h.gov.c[id];if(!c?.scope||!NET.has(kind))return;const a0=id?aidFor(h,id):AD.none,sv=grpNow(h).save,a=sv>0?{...a0,save:a0.save+sv}:a0,help=()=>{const s=(a.sale-1)+.4*(a.spd-1);if(s>0||a.save>0){const x=c.cx??{s:1,sv:0,ex:BD.left(kind),pay:0,dg:0};c.cx={...x,s:Math.round((x.s+s)*1000)/1000,sv:Math.round((x.sv+a.save)*1e4)/1e4};}};if(!g){c.cx=null;help();return;}
 const S=scopeOf(h,id);c.cx=BD.netEffects(g,kind,S.rev,BD.costOf(g,S.rev)*(1-S.part));help();if(g.ns!==c.scope){g.ns=c.scope;g.need=null;needsNow(h,id);}}
function needsNow(h,id,s=stateOf(id)){const k=kindOf(id),c=BD.of(h.gov,id),y=FIN.yearOf(h.fin.year[id]);return leads(h,id)?BD.measure(c,k,s,y,NET.netNeeds(h.exp.c[k],k,noteNow(h,k))):BD.measure(c,k,s,y);}
const cxOf=(h,id,day)=>{const c=h.gov.c[id],S=c&&scopeOf(h,id),a=aidFor(h,id).save+grpNow(h).save;return day>FIN.GRACE?{comex:c?BD.costOf(c,S.rev)*S.part/FIN.MONTHS:0,save:(c?BD.effects(c,kindOf(id)).save:0)+a}:{};};
// The end of a month: what each seat could improve is measured again; after twelve, the assembly shares the profit of the year out.
// Returns what the shareholders took from the till.
function boardMonth(h,id,s,b){const c=BD.of(h.gov,id),L=BD.holders(h.gov,h.ma,id),S=scopeOf(h,id);needsNow(h,id,s);const a=BD.month(c,L,b,s.money,S.rev,S.base);if(!a||!(a.paid>0))return 0;
 s.money-=a.paid;hqIn(s,-a.hq);mv(h,a.hq);note(h,id,-a.hq,`🗳️ Dividende de l’année${a.out>0?` (et ${Math.round(a.out)} € aux actionnaires)`:''}`);payMe(h,a.me,`${INFO[kindOf(id)].icon} ${labelOf(id)} : dividende de l’année`);return a.out+a.me;}
const netLine=(h,k)=>{const c=h.exp.c[k];return {scope:c.scope,n:EX.sitesOf(c),net:EX.totals(c,k,noteNow(h,k)).net,zones:NET.chiefsOf(c,k,noteNow(h,k))};};
// What the 👔 Direction panel shows: one row per business already opened.
export function boardView(){const h=hq();maTick(h);const rows={};for(const id of ownedIds()){const o=stateOf(id);if(!o)continue;const kind=kindOf(id),c=BD.of(h.gov,id),L=BD.holders(h.gov,h.ma,id),y=FIN.yearOf(h.fin.year[id]),v=valOf(h,id),S=scopeOf(h,id),lead=leads(h,id);if(lead)cxSync(h,kind);if(!c.need)needsNow(h,id,o);
  rows[id]={c,L,y,sites:lead&&soleOf(kind)===id?EX.totals(h.exp.c[kind],kind,noteNow(h,kind)).net:0,till:wallet(h,kind,lead?null:id).left,rev:S.rev,base:S.base,lead:lead?netLine(h,kind):null,under:!lead&&inNet(h,id)?headOf(kind):null,value:v.value,refused:BD.refused(c,L),listed:!!h.ma.list[id],canList:MA.canList(h.ma,id,v),sale:!!h.ma.sale[id],net:!!(o.levels&&'net' in o.levels),day:o.day??1,cost:BD.costOf(c,S.rev),gain:BD.gains(c,S.base),
   sell:Object.fromEntries(BD.PRIVATE.map(k=>[k,BD.sellPrice(c,L,k,BD.LOT,v.value,MA.bidBonus(h.ma))])),back:Object.fromEntries(Object.keys(L).map(k=>[k,k==='pub'?MA.buySharesPrice(h.ma,id,Math.min(MA.SHARES*BD.LOT,h.ma.list[id].float)):BD.backPrice(c,L,Math.min(BD.LOT,L[k]),v.value)])),
   pub:h.ma.list[id]?Math.round(MA.SHARES*.1*h.ma.list[id].price*.98):Math.round(MA.SHARES*.1*MA.ipoPrice(h.ma,v)*(1-MA.IPO_FEE))};}
 write(h);return {money:h.money,rows,at:h.gov.at,grp:grpRow(h),shares:sharesOf(h),me:h.fin.me};}
// Every order of the panel. Returns a truthy value when it is done (the amount for a sale).
export function boardDo(id,what,k,n,own=false){const h=hq();if(!ownedIds().includes(id)||!peek(keyOf(id)))return 0;const W=own?wallet(h,kindOf(id),leads(h,id)?null:id):null,c=BD.of(h.gov,id),L=BD.holders(h.gov,h.ma,id),{rev,base}=scopeOf(h,id),pay=W?W.pay:maPay(h),end=(why,amt=0)=>{W?.close();if(leads(h,id))cxSync(h,kindOf(id));if(why)note(h,'*',amt,why);write(h);return amt>0?amt:1;},nm=labelOf(id);
 if(what==='at'){h.gov.at=id;return end();}
 if(what==='sell'){if(BD.refused(c,L)||h.ma.sale[id])return 0;if(k==='pub'){write(h);return h.ma.list[id]?maSellShares(id,MA.SHARES*.1):maIpo(id,.1);}if(!BD.PRIVATE.includes(k)||BD.roomFor(L,k)<BD.LOT-1e-9)return 0;
  const got=BD.sellPrice(c,L,k,BD.LOT,valOf(h,id).value,MA.bidBonus(h.ma));c.hold[k]=r2((c.hold[k]??0)+BD.LOT);h.ma.out[id]=r2((h.ma.out[id]??0)+BD.LOT);mv(h,got,'ma');return end(`🤝 5 % de ${nm} vendus (${BD.HOLD[k].n.toLowerCase()})`,got);}
 if(what==='back'){if(k==='pub')return maBuyShares(id,Math.min(MA.SHARES*BD.LOT,h.ma.list[id]?.float??0))?1:0;const f=Math.min(BD.LOT,c.hold[k]??0),was=h.money;if(!(f>0)||!pay(BD.backPrice(c,L,f,valOf(h,id).value)))return 0;book(h,'ma',h.money-was);
  c.hold[k]=r2(c.hold[k]-f);if(!(c.hold[k]>.001))delete c.hold[k];h.ma.out[id]=r2((h.ma.out[id]??0)-f);if(!(h.ma.out[id]>.001))delete h.ma.out[id];return end(`🤝 Parts de ${nm} rachetées`);}
 if(what==='hire'){if(!BD.SEATS[k]||!BD.GRADE[n]||c.comex[k])return 0;c.comex[k]={g:n,lv:0};return end(`👔 ${BD.SEATS[k].who} rejoint le comex de ${nm}`);}
 if(what==='train'){const m=c.comex[k],was=h.money;if(!m||!pay(Math.round(BD.trainCost(rev,k,m)*BD.cut(c))))return 0;book(h,'act',h.money-was);m.lv++;return end(`👔 Formation au comex de ${nm}`);}
 if(what==='fire'){const m=c.comex[k],was=h.money;if(!m||!pay(Math.round(BD.payOf(rev,k,m.g)*BD.cut(c)/4)))return 0;book(h,'act',h.money-was);delete c.comex[k];return end(`👔 ${BD.SEATS[k].who} quitte ${nm}`);}
 if(what==='tip'){const was=h.money;if(!c.comex[k]||k==='dg'||BD.tipOn(c,k)||!pay(Math.round(BD.TIP.cost*base)))return 0;book(h,'act',h.money-was);c.tip[k]=c.years+BD.TIP.years;return end(`💡 ${BD.TIPS[kindOf(id)]?.[k]??'Conseil'} (${nm})`,h.money-was);}
 if(what==='div'){if(!BD.DIVS.includes(k))return 0;c.div=k;return end();}
 if(what==='mand'){if(!BD.MAND[k])return 0;c.mand=k;c.inv=null;return end();}
 return 0;}
// Who settles its everyday decisions: its own managing director, the one of the group, or the manager of a pilot shop.
const dgOf=(h,id)=>{const c=h.gov.c[id];return c?.comex.dg?c.mand:grpNow(h).dg??(inNet(h,id)?'pr':null);};
// For the managing directors (dg.js): what each may still spend this month, and the note of what they decided.
export function dgView(id){const h=hq(),c=BD.of(h.gov,id),o=stateOf(id),mand=dgOf(h,id);if(!o||!mand)return null;if(!c.comex.dg&&mand==='pr')return {mand:'pr',left:0,hqLeft:0,money:Math.max(0,o.money??0),tip:0,c};const inv=BD.budget(c,o.day??1,o.money,c.comex.dg?h.money:h.money/ownedIds().length,mand);write(h);return {mand,left:inv.left,hqLeft:inv.hq,money:Math.max(0,o.money??0),tip:Math.round(BD.TIP.cost*scopeOf(h,id).base),c};}
export function dgDone(id,text,cost=0,from='left'){const h=hq(),c=h.gov.c[id];if(c&&cost>0&&c.inv)c.inv[from]=Math.max(0,c.inv[from]-cost);if(c)BD.acted(c,text);if(!c?.comex.dg&&grpNow(h).dg)GB.acted(h.gov.grp,`${labelOf(id)} : ${text}`);write(h);}
// ---- « Implantations »: a trade of the group in its region, its country and the world (rules in expand.js) ----
// The rating of a business, for its other sites. A channel has no public rating: the comments left unanswered lower it.
const noteOf=(kind,o)=>kind==='tube'?Math.max(1,4.8-1.8*Math.min(1,(o.comments>0?o.comments:0)/60+(o.ghost>0?o.ghost:0)/400)):Number.isFinite(+o.rep)&&+o.rep>0?+o.rep:3;
const noteNow=(h,kind)=>tradesOf(h)[kind]?.note??EX.NOTE;
const implOf=(h,id)=>{const k=kindOf(id),c=h.exp.c[k];return c?.scope?{n:1+EX.sitesOf(c),sc:c.scope}:null;};
// The part of the network that belongs to the group: its shareholders own theirs too when the trade has only one business.
const expPart=(h,kind)=>{const id=soleOf(kind);return id?MA.owned(h.ma,id):1;};
function expTick(h,clock){if(!Object.keys(h.exp.c).length){h.exp.at=clock;return;}const info={};for(const [k,T] of Object.entries(tradesOf(h)))if(h.exp.c[k]){info[k]={note:T.note,sec:MK.lenOf(k)};cxSync(h,k);ptSync(h,k);}
 EX.tick(h.exp,clock,info,(k,net,year)=>{const id=headOf(k);if(!id)return;if(soleOf(k)===id)BD.of(h.gov,id).y.net+=net;
  if(net>=0){const up=Math.floor(net*(h.rules[id]?.sweep??0));tillMove(h,id,net,up);if(up){mv(h,up);note(h,id,-up,'Versement du mois : la part du réseau');}}
  else{const W=wallet(h,k);if(!W.pay(-net)){W.pay(W.left);if(h.path[id]&&PT.setMode(h.path[id],0))note(h,id,0,h.path[id].say='La caisse n’a plus de quoi payer la croissance : retour au rythme prudent.');}W.close();}
  rollOut(h,k);
  if(year!=null)note(h,id,0,`🌍 Réseau ${INFO[k].name} : ${year<0?'−':''}${eur(Math.abs(Math.round(year)))} de résultat sur l’année, en caisse`,0,0);},
 (k,c)=>{if(!NET.has(k))return 0;let left=wallet(h,k).left;return NET.month(c,k,Math.random,n=>n<=left&&((left-=n),true),noteNow(h,k));});}
// ---- « Le réseau »: once regional, a trade is run as a whole from reseau.html (rules in network.js). Its first business becomes the pilot shop, held by a manager. ----
export const networked=kind=>NET.has(kind)&&(hq().exp.c[kind]?.scope??0)>0;
const inNet=(h,id)=>NET.has(kindOf(id))&&(h.exp.c[kindOf(id)]?.scope??0)>0;
const netOf=(h,kind)=>{const c=h.exp.c[kind];if(!NET.has(kind)||!c?.scope)return null;NET.ensure(c,kind);const L=ownedIds().filter(id=>kindOf(id)===kind).map(stateOf).filter(Boolean),pl=NET.pilotLevels(kind,L);for(const k of NET.PKOF[kind])c.net.pl[k]=pl[k];cxSync(h,kind);ptSync(h,kind);return c;};
export const headId=kind=>headOf(kind)??null;
export function netView(kind){const h=hq(),c=netOf(h,kind);if(!c)return null;const nt=noteNow(h,kind);return {money:wallet(h,kind).left,c,note:nt,home:homeYear(h,kind),part:expPart(h,kind),sec:MK.lenOf(kind),pilots:ownedIds().filter(id=>kindOf(id)===kind).map(id=>{const o=stateOf(id),y=FIN.yearOf(h.fin.year[id]);return {id,rev:revOf(h,id),net:y.n?y.net:null,rep:o?noteOf(kind,o):null,cash:Math.max(0,o?.money??0)};})};}
// The accounts of a trade run as a network, for its « Bilan » (reseau-bilan.js): the pilot business(es) and what everything would be worth.
export function netBooks(kind){const h=hq(),L=ownedIds().filter(id=>kindOf(id)===kind).map(id=>[id,stateOf(id)]).filter(x=>x[1]);return {pilots:L.map(([id,s])=>bilanOf(id,s)),value:L.reduce((t,[id])=>t+valOf(h,id).value,0)+(soleOf(kind)?0:netWorthOf(h,kind))};}
// Everything the consolidated accounts are made of (group-bilan.js): each business, each network, the treasury, the bank and the cash book of the HQ.
export function groupBooks(){const h=hq();return {cos:ownedIds().map(id=>[id,stateOf(id)]).filter(x=>x[1]).map(([id,s])=>{const b=bilanOf(id,s);if(soleOf(b.kind)===id)b.value-=netWorthOf(h,b.kind);return {id,owned:MA.owned(h.ma,id),b};}),
 nets:Object.entries(h.exp.c).filter(([,c])=>c.scope).map(([kind,c])=>({kind,c,note:noteNow(h,kind),part:expPart(h,kind),value:netWorthOf(h,kind)})),money:h.money,bank:h.bank,cheap:grpNow(h).loan,book:h.book,
 way:Object.values(h.pend).reduce((t,v)=>t+(v>0?v:0),0)+Object.values(h.payq).flat().reduce((t,q)=>t+(q?.amt>0?q.amt:0),0)+Object.values(h.net).reduce((t,v)=>t+v,0)};}
export function netDo(kind,cmd,a,b){const h=hq(),c=netOf(h,kind);if(!c)return '';const W=wallet(h,kind),out=NET.act(c,kind,noteNow(h,kind),cmd,a,b,W.pay);if(!out)return '';netPaid(h,kind,c,W,out,['site','zone','prog'].includes(cmd));if(cmd==='auto')rollOut(h,kind);write(h);return out;}
function netPaid(h,kind,c,W,out,works){if(works)W.left+=worksBack(h,kind,W.spent());const n=W.spent();EX.spent(c,n);W.close();if(n)note(h,headOf(kind),0,`${INFO[kind].icon} Réseau ${INFO[kind].name} : ${out}`,0,-n);}
// « Déploiement automatique » (network.js): once the month is paid, with a part of the till only.
function rollOut(h,kind){if(!NET.has(kind)||!h.exp.c[kind]?.net?.auto)return;const c=netOf(h,kind);if(!c)return;const W=wallet(h,kind),max=W.left*NET.SHARE,out=NET.autoRoll(c,kind,noteNow(h,kind),n=>W.spent()+n<=max&&W.pay(n));if(out)netPaid(h,kind,c,W,out,true);}
// The « network » levels some businesses used to sell become sites. Their accounts are restated without them, so that the year stays comparable.
function netToSites(h,id,s){const n=s?.levels?.net|0,kind=kindOf(id);if(!(n>0)||s.replica||!['bakery','hotel','logi','gym','btp'].includes(kind))return false;const F=h.fin,k=EX.netMult(n),year=FIN.avgMonth(F.year[id],s.lastDay?.revenue)*FIN.MONTHS;
 EX.convert(h.exp,kind,n,year,Math.max(EX.NOTE,noteOf(kind,s)));s.levels.net=0;s.moved=s.day;if(s.fin?.at&&Number.isFinite(s.fin.at.own))s.fin.at.own-=EX.netSpent(kind,n);
 for(const b of Array.isArray(F.year[id])?F.year[id]:[])for(const q of FIN.YEAR_KEYS)b[q]=Math.round((+b[q]||0)/k);for(const d of h.ma.days[id]??[])d[1]=Math.round(d[1]/k);
 note(h,id,0,'🌍 Votre réseau a maintenant sa page : 🌍 Réseau');return true;}
const homeYear=(h,kind)=>{const L=ownedIds().filter(id=>kindOf(id)===kind);return {n:L.length,rev:L.reduce((t,id)=>t+revOf(h,id),0),net:L.reduce((t,id)=>t+FIN.yearOf(h.fin.year[id]).net,0)};};
const expOf=(h,kind)=>{const H=homeYear(h,kind);return h.exp.c[kind]??EX.fresh(H.rev/Math.max(1,H.n));};
// What the panel shows of one trade, and one line per trade for the rest of the HQ.
export function expKinds(){return [...new Set(ownedIds().filter(id=>stateOf(id)).map(kindOf))];}
export function expBrief(){const h=hq(),out={};for(const [k,c] of Object.entries(h.exp.c))if(c.scope){const t=EX.totals(c,k,noteNow(h,k)),f=expPart(h,k);out[k]={scope:c.scope,n:EX.sitesOf(c),rev:t.rev,net:t.net*f,sole:soleOf(k)};}return out;}
export function expView(kind){const h=hq(),T=h.riv.tr[kind],I=useNow(h).tr[kind],c=expOf(h,kind),rev=I?.rev??0,off=MA.dealDiscount(h.ma);
 return {money:wallet(h,kind).left,c,note:I?.note??3,home:homeYear(h,kind),lost:I?.lost??0,part:expPart(h,kind),sec:MK.lenOf(kind),refused:BD.kindRefused(h.gov,h.ma,ownedIds(),kind),
  loc:T?{you:T.you,others:RV.othersOf(T),list:T.list.map(x=>({id:x.id,n:x.n,share:x.share,gain:RV.gainOf(x),big:RV.tooBig(T,x),price:RV.priceOf(h.riv,kind,x,rev,off)}))}:null};}
// Orders of the panel: 'enter', 'dir', 'loc' (a competitor of the home market), or 'own' | 'buy' | 'fr' | 'ad' in a market.
export function expDo(kind,what,id,n=1){if(what==='loc')return rivBuy(kind,id,null,true);const h=hq(),W=wallet(h,kind),had=h.exp.c[kind],c=expOf(h,kind),nt=useNow(h,true).tr[kind]?.note??3,pay=W.pay,nm=INFO[kind]?.name;if(!nm||!homeYear(h,kind).n)return 0;
 if(what!=='ad'&&what!=='dir'&&BD.kindRefused(h.gov,h.ma,ownedIds(),kind))return 0;let ok=0;
 if(what==='enter'){ok=EX.enter(c,kind,nt,h.riv.tr[kind]?.you??0,pay)?1:0;if(ok)h.exp.c[kind]=c;}else if(!had?.scope)return 0;else if(what==='dir')ok=EX.growDir(c,pay)?1:0;else ok=EX.act(c,kind,id,what,n,nt,pay);
 if(!ok)return 0;if(['enter','dir','own'].includes(what))W.left+=worksBack(h,kind,W.spent());EX.spent(h.exp.c[kind],W.spent());W.close();if(NET.has(kind)&&h.exp.c[kind]?.scope)NET.ensure(h.exp.c[kind],kind,what==='buy'?65:83);note(h,headOf(kind),0,what==='enter'?`${EX.SCALES[c.scope].i} ${nm} devient ${['','régional','national','mondial'][c.scope]}`:`🌍 ${nm} : ${what==='dir'?'direction agrandie':EX.infoOf(kind,id).n}`);write(h);return ok;}
// ---- « Trajectoire »: the pace of each business, its offer, the money it raises and its crises (rules in path.js) ----
// What the business that leads a network does to all its sites: customers won or lost, and the cost of accelerating.
function ptSync(h,kind){const c=h.exp.c[kind],id=headOf(kind),p=id&&h.path[id];if(!c?.scope)return;const s=(p?PT.demand(p):1)*(id?aidFor(h,id).dem:1),gr=p?PT.cost(p):0;c.pt=s!==1||gr?{s,gr}:null;}
function pathRow(h,id,o=stateOf(id)){const p=pathOf(h,id),k=kindOf(id),v=valOf(h,id),R=yearNow(h,id),L=(h.fin.year[id]??[]).filter(b=>b&&!b.grace).slice(-3),n=L.length,own=n?L.reduce((t,b)=>t+b.result-b.is,0)/n:0,c=h.exp.c[k],net=c?.scope&&soleOf(k)===id?EX.totals(c,k,noteNow(h,k)).net:0,
 till=Math.max(0,Math.floor(o?.money??0)),owed=o?.fin?.owed??0,home=n?L.reduce((t,b)=>t+b.revenue,0)/n:o?.lastDay?.revenue??0,
 // The till holds the money of the whole trade: its sites pay there, and are paid from there.
 res=own+net/FIN.MONTHS,H=BD.holders(h.gov,h.ma,id),room=BD.roomFor(H,'fund');
 return {p,kind:k,R,value:v.value,stage:PT.stageOf(v.value),growth:PT.growth(p,k,R),known:n>0,result:own*FIN.MONTHS+net,own:res*FIN.MONTHS,cash:till,till,owed,left:res<0?till/-res:Infinity,siege:PT.siege(R),you:MA.owned(h.ma,id),open:openElsewhere(id),
  renew:PT.renewCost(R),raise:Math.round(v.value*PT.RAISE*BD.trustMult(BD.of(h.gov,id),H)),canRaise:PT.canRaise(p,v.value,room)&&!h.ma.sale[id]&&!refusedBy(h,id),save:PT.saveCost(owed,home*FIN.MONTHS),sell:Math.round(PT.SELL*home*FIN.MONTHS),bust:bustOf(h,k)};}
// A competitor going bankrupt in this trade: its customers at half price.
const bustOf=(h,kind)=>{const T=h.riv.tr[kind],x=T?.list.find(x=>x.bust);return x?{id:x.id,n:x.n,gain:RV.gainOf(x),more:RV.gainOf(x)/T.you,big:RV.tooBig(T,x),left:MK.left(x.bust-h.riv.t),price:RV.priceOf(h.riv,kind,x,useNow(h).tr[kind]?.rev??0,MA.dealDiscount(h.ma))}:null;};
export function pathView(){const h=hq(),rows={};for(const id of ownedIds())if(stateOf(id))rows[id]=pathRow(h,id);write(h);return {money:h.money,rows};}
export const pathTags=()=>{const h=look(),out={};if(h)for(const [id,p] of Object.entries(h.path??{}))out[id]=p.crisis?'🚨':PT.stageOf(p.h?.at(-1)??0)===3?'🦄':'';return out;};
// Money put into the till of a business, or taken from it (false when it is not there, or when another page is running it).
function toTill(h,id,n){const s=liveState(id),k=keyOf(id),o=s?null:peek(k);if(s){s.money+=n;hqIn(s,n);}else if(o&&!openElsewhere(id)){o.money=(o.money||0)+n;hqIn(o,n);putSave(k,o);}else h.pend[id]=(h.pend[id]??0)+n;}
function fromTill(id,n){const s=liveState(id),k=keyOf(id);if(s){if(s.money<n)return false;s.money-=n;return true;}if(openElsewhere(id))return false;const o=peek(k);if(!o||!(o.money>=n))return false;o.money-=n;putSave(k,o);return true;}
// Every order of the panel. Returns what to tell the player, or '' when it cannot be done.
export function pathDo(id,cmd){const h=hq();if(!ownedIds().includes(id)||!stateOf(id))return '';const X=pathRow(h,id),p=X.p,T=PT.TR[X.kind],nm=labelOf(id),end=t=>{p.say=t;ptSync(h,X.kind);write(h);return t;};
 if(cmd==='mode0')return PT.setMode(p,0)?end('Elle consolide : la caisse se remplit.'):'';
 if(cmd==='mode1')return PT.setMode(p,1)?end('Elle accélère : surveillez la réserve.'):'';
 if(cmd==='renew'){if(p.crisis)return '';const c=X.renew;if(X.till>=c&&fromTill(id,c)){const b=worksBack(h,X.kind,c);if(b)toTill(h,id,b);}else if(h.money>=c){mv(h,-c,'act');note(h,id,-c,`✨ ${T.what} : renouvellement payé par le QG`,-c,0);const b=worksBack(h,X.kind,c);if(b)mv(h,b,'act');}else return '';PT.renew(p);return end(`${T.what} : génération ${p.gen}. Les clients reviennent.`);}
 if(cmd==='raise'){if(!X.canRaise)return '';const c=BD.of(h.gov,id);c.hold.fund=r2((c.hold.fund??0)+PT.RAISE);h.ma.out[id]=r2((h.ma.out[id]??0)+PT.RAISE);toTill(h,id,X.raise);PT.raise(p,X.R);note(h,id,X.raise,`🤝 Levée de fonds : 10 % de ${nm}`,0);return end(`Les fonds sont en caisse. Il faut doubler les recettes en deux ans.`);}
 if(!p.crisis)return '';
 if(cmd==='save'){if(h.money<X.save)return '';mv(h,-X.save);toTill(h,id,X.save);PT.saved(p);note(h,id,X.save,'🚨 Renflouée par le QG');return end('Le QG a renfloué. Changez vite ce qui n’allait pas.');}
 if(cmd==='cut'){PT.cut(p);note(h,id,0,'🚨 Elle a réduit sa taille pour survivre');return end('Vous repartez plus petit, mais debout.');}
 if(cmd==='close'){if(X.open||ownedIds().length<2)return '';const got=Math.round(X.sell*X.you),sole=soleOf(X.kind)===id;mv(h,got,'ma');cashShares(h,id,X.sell);delete h.ma.sale[id];delete h.ma.out[id];delete h.ma.list[id];delete h.ma.share[id];delete h.ma.days[id];leaveGroup(h,id,got,sole);note(h,'*',got,`🚪 ${nm} a fermé, son matériel est vendu`);write(h);return `${nm} a fermé. La vente du matériel rapporte ${eur(got)}.`;}
 return '';}
// The customers of a bankrupt competitor.
export const pathTake=kind=>{const b=bustOf(hq(),kind);return b?rivBuy(kind,b.id):null;};

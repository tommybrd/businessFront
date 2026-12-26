// MarketFront — mergers and acquisitions, kept at the HQ. Pure rules, no storage and no DOM (holding.js stores the record `m` and the
// money; hq-ma.js draws it), so it can be played in Node.
//  - Valuation: what a business is worth = its cash + half of what its robots cost + a multiple of its recent profit (sector, growth,
//    reputation), minus its unpaid bills, never below what its business is worth on paper (`floor`).
//  - Sale: buyers bid after an audit; the player accepts a bid, waits for the next round or withdraws.
//  - Opening the capital: a stake (up to 49 %, the group always keeps control) sold to private investors or floated on the stock market.
//    A listed business has a share price that follows its value with the mood of the market; shares can be sold or bought back.
//  - Acquisitions: competitors to buy. Their customers join the business of the same kind (more demand, without limit), their cash
//    comes with them; when the group has no business of that kind yet, the competitor becomes it, in a free office.
//  - The M&A desk has three lines of levels, without limit: analysts (better bids), network (more deals), lawyers (shorter audits).
import {gameNow} from './speed.js';
import {kindOf} from './instances.js';
export const SECTORS={
 arcade:{label:'Restauration',margin:.35,mult:14,names:['Burger du Port','Snack Gourmand','Grill Express','Le Bun d’Or','Frites & Co','Le Comptoir à Burgers']},
 camping:{label:'Hôtellerie de plein air',margin:.4,mult:16,names:['Camping Les Pins','Domaine des Dunes','Camping du Lac','Les Flots Bleus','Camping de la Forêt','Le Petit Paradis']},
 saas:{label:'Logiciel',margin:.6,mult:30,names:['Cloudly','Factura','PlanUp','Ticketo','Stockr','Bookify']},
 tube:{label:'Médias',margin:.5,mult:20,names:['Cuisine Facile','GameZone','Vlog Voyage','TechTalk','Bricolo TV','Sport Max']},
 logi:{label:'Logistique',margin:.25,mult:10,names:['Rapide Colis', 'TransEurope', 'Hub Express', 'LogiNord', 'Colis du Sud', 'Fret Alpin']},
 bakery:{label:'Boulangerie',margin:.3,mult:12,names:['Au Bon Pain', 'La Mie Dorée', 'Fournil du Coin', 'Café Croissant', 'Le Pétrin', 'Maison Brioche']},
 hotel:{label:'Hôtellerie',margin:.35,mult:15,names:['Hôtel du Parc', 'Le Grand Hôtel', 'Hôtel des Arts', 'Résidence Azur', 'Hôtel Bellevue', 'Le Relais']},
 gym:{label:'Sport et loisirs',margin:.3,mult:14,names:['FitClub', 'Muscle Factory', 'Énergie Sport', 'Cardio Plus', 'Gym Tonic', 'Active Center']},
 btp:{label:'Construction',margin:.15,mult:8,names:['Bâti Ouest', 'Construire Plus', 'Maçons Réunis', 'BTP Horizon', 'Les Bâtisseurs', 'Béton & Co']}};
export const SHARES=1000,MAX_OUT=.49,IPO_MIN=15000,IPO_FEE=.05,PRIVATE_DISCOUNT=.85,PRIVATE_BUYBACK=1.1,TICK=5,BID_LIFE=600,DEAL_EVERY=480;
export const DESK={analysts:{name:'Analystes',desc:'Meilleures offres des acheteurs et des investisseurs',base:800,growth:1.8},
 network:{name:'Réseau d’affaires',desc:'Plus d’entreprises à racheter, renouvelées plus souvent',base:700,growth:1.8},
 lawyers:{name:'Avocats d’affaires',desc:'Audits plus courts, rachats moins chers',base:900,growth:1.8}};
export const deskCost=(m,k)=>Math.round(DESK[k].base*DESK[k].growth**(m.level[k]|0)/10)*10;
const lv=(m,k)=>m.level?.[k]|0;
export const bidBonus=m=>.15*(1-.85**lv(m,'analysts'));
export const auditTime=m=>Math.round(90/(1+.5*lv(m,'lawyers')));
export const dealCount=m=>2+lv(m,'network');
export const dealDiscount=m=>.2*(1-.88**lv(m,'lawyers'));
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const gauss=r=>Math.sqrt(-2*Math.log(1-r()))*Math.cos(2*Math.PI*r());

export const newMa=(now=gameNow())=>({level:{analysts:0,network:0,lawyers:0},share:{},out:{},list:{},sale:{},deals:[],dealAt:0,tickAt:now,days:{},seq:1,done:[]});
export function fixMa(m,now=gameNow()){if(!m||typeof m!=='object')m=newMa(now);const d=newMa(now);for(const k of Object.keys(d))m[k]??=d[k];
 m.level={...d.level,...m.level};for(const k of Object.keys(DESK))m.level[k]=Math.max(0,m.level[k]|0);
 for(const [id,v] of Object.entries(m.share))if(!(v>=0))delete m.share[id];for(const [id,v] of Object.entries(m.out))if(!(v>0))delete m.out[id];
 if(!Array.isArray(m.deals))m.deals=[];if(!Array.isArray(m.done))m.done=[];return m;}

// ---- Valuation ----
// Revenue of the last days, recorded by the HQ each time a business starts a new day: [[day, revenue], …] (7 kept).
export function recordDay(m,id,o){if(!o?.lastDay||!Number.isFinite(o.lastDay.revenue))return false;const D=m.days[id]??=[],day=o.lastDay.day??o.day;
 if(D.length&&D[D.length-1][0]===day)return false;D.push([day,Math.max(0,Math.round(o.lastDay.revenue))]);if(D.length>7)D.splice(0,D.length-7);return true;}
const avg=a=>a.length?a.reduce((t,x)=>t+x,0)/a.length:0;
// `o` is the save of the business (null when it was never opened), `floor` what it is worth on paper (its founding price).
export function valuation(m,id,o,floor=0){const S=SECTORS[kindOf(id)]??{margin:.4,mult:15,label:'Entreprise'};
 if(!o)return {value:Math.round(floor),floor:Math.round(floor),cash:0,robots:0,debts:0,goodwill:0,revenue:0,growth:0,rep:1,mult:S.mult,margin:S.margin,empty:true};
 const cash=Math.max(0,o.money||0)+Math.max(0,o.safe||0)+(Array.isArray(o.piles)?o.piles.reduce((a,b)=>a+(b>0?b:0),0):0);
 const robots=.5*(Array.isArray(o.helpers)?o.helpers.reduce((t,h)=>t+(h.paid>0?h.paid:0),0):0);
 const debts=Array.isArray(o.bills)?o.bills.reduce((t,b)=>t+(b.amount>0?b.amount:0),0):0;
 const R=(m.days[id]??[]).map(d=>d[1]),last=R.slice(-3),prev=R.slice(-6,-3),revenue=last.length?avg(last):Math.max(0,o.lastDay?.revenue??0);
 const growth=prev.length&&avg(prev)>0?clamp(avg(last)/avg(prev)-1,-.5,1):0;
 const rep=o.rep!=null&&Number.isFinite(+o.rep)?clamp(.7+.12*o.rep,.6,1.4):1,ghost=1-clamp((o.ghost??0)*.003,0,.3);
 const goodwill=S.margin*revenue*S.mult*clamp(1+.8*growth,.6,1.8)*rep*ghost;
 const value=Math.max(floor,cash+robots+goodwill-debts);
 return {value:Math.round(value),floor:Math.round(floor),cash:Math.round(cash),robots:Math.round(robots),debts:Math.round(debts),goodwill:Math.round(goodwill),revenue:Math.round(revenue),growth,rep:rep*ghost,mult:S.mult,margin:S.margin,empty:false};}
// Share of the business still held by the group.
export const owned=(m,id)=>1-(m.out[id]??0)-(m.list[id]?m.list[id].float/SHARES:0);

// ---- Sale ----
export function startSale(m,id,now=gameNow()){if(m.sale[id])return false;m.sale[id]={at:now,ready:now+auditTime(m)*1000,bids:[],round:0};return true;}
export function cancelSale(m,id){if(!m.sale[id])return false;delete m.sale[id];return true;}
// Bids appear once the audit is over, and a new round replaces them when they expire. `value` is today's valuation.
export function saleBids(m,id,value,now=gameNow(),rand=Math.random){const S=m.sale[id];if(!S||now<S.ready)return S?[]:null;
 if(!S.bids.length||now>S.bids[0].until){S.round++;const n=2+Math.floor(rand()*3),until=now+BID_LIFE*1000;S.bids=[];
  for(let i=0;i<n;i++)S.bids.push({id:m.seq++,who:['Fonds d’investissement','Concurrent','Groupe familial','Entrepreneur','Groupe coté'][Math.floor(rand()*5)],price:Math.round(value*(.85+.3*rand()+bidBonus(m))),until});
  S.bids.sort((a,b)=>b.price-a.price);}
 return S.bids;}
// Accepting a bid: the buyer takes the whole business; the group gets its share, the other shareholders theirs. Returns what the group receives.
export function acceptBid(m,id,bidId){const S=m.sale[id],b=S?.bids.find(x=>x.id===bidId);if(!b)return null;const got=Math.round(b.price*owned(m,id));
 delete m.sale[id];delete m.out[id];delete m.list[id];delete m.share[id];delete m.days[id];m.done.unshift({what:'sale',id,price:b.price,got,at:Date.now()});m.done.length=Math.min(m.done.length,12);return got;}

// ---- Opening the capital ----
export const room=(m,id)=>Math.max(0,MAX_OUT-(1-owned(m,id)));
// Private investors: a stake `frac` of the business at a discount. Returns the cash raised (0 if impossible).
export function sellStake(m,id,frac,value){frac=Math.round(frac*100)/100;if(!(frac>0)||frac>room(m,id)+1e-9||m.sale[id])return 0;
 m.out[id]=Math.round(((m.out[id]??0)+frac)*100)/100;return Math.round(value*frac*(PRIVATE_DISCOUNT+bidBonus(m)));}
export const buybackPrice=(m,id,frac,value)=>Math.round(value*Math.min(frac,m.out[id]??0)*PRIVATE_BUYBACK);
export function buyBack(m,id,frac,value,pay){frac=Math.min(frac,m.out[id]??0);if(!(frac>0))return false;if(!pay(buybackPrice(m,id,frac,value)))return false;
 m.out[id]=Math.round((m.out[id]-frac)*100)/100;if(m.out[id]<=0)delete m.out[id];return true;}
// Stock market: the price of one share at the IPO (a premium when the business grows), what floating `frac` brings in.
export const ipoPrice=(m,v)=>Math.round(v.value/SHARES*clamp(1.05+.25*v.growth+bidBonus(m),.9,1.5)*100)/100;
export const canList=(m,id,v)=>!m.list[id]&&!m.sale[id]&&!v.empty&&v.value>=IPO_MIN;
export function ipo(m,id,frac,v,now=gameNow()){frac=Math.round(frac*100)/100;if(!canList(m,id,v)||!(frac>=.1)||frac>room(m,id)+1e-9)return 0;const p=ipoPrice(m,v),n=Math.round(SHARES*frac);
 m.list[id]={float:n,price:p,hist:[p],fair:v.value/SHARES,at:now};return Math.round(n*p*(1-IPO_FEE));}
// Share prices move every few seconds: they drift back towards the value of the business and wander with the market (same clock as the bank).
export function tickMarket(m,now=gameNow(),fair={},rand=Math.random){const steps=Math.min(Math.floor((now-m.tickAt)/1000/TICK),720);if(steps<=0){if(now<m.tickAt)m.tickAt=now;return 0;}
 for(const [id,L] of Object.entries(m.list)){if(fair[id]>0)L.fair=fair[id];for(let i=0;i<steps;i++){L.price=Math.max(.01,Math.round(L.price*Math.exp(.04*Math.log(L.fair/L.price)+.025*gauss(rand))*100)/100);L.hist.push(L.price);}if(L.hist.length>60)L.hist.splice(0,L.hist.length-60);}
 m.tickAt+=steps*TICK*1000;if(now-m.tickAt>TICK*720*1000)m.tickAt=now;return steps;}
// Selling more shares on the market (2 % below the price) or buying them back (2 % above). n shares.
export function sellShares(m,id,n){const L=m.list[id];n=Math.floor(n);if(!L||!(n>0)||n/SHARES>room(m,id)+1e-9)return 0;L.float+=n;return Math.round(n*L.price*.98);}
export const buySharesPrice=(m,id,n)=>{const L=m.list[id];return L?Math.round(Math.min(n,L.float)*L.price*1.02):0;};
export function buyShares(m,id,n,pay){const L=m.list[id];n=Math.min(Math.floor(n),L?.float??0);if(!(n>0)||!pay(buySharesPrice(m,id,n)))return false;L.float-=n;
 if(L.float<=0)delete m.list[id];return true;}

// ---- Acquisitions ----
// The list of competitors for sale, renewed every few minutes. `sizeOf(kind)` gives the daily revenue of the group's business of that kind
// (or a small default), so that deals stay in proportion with the game.
const pick=(L,rand)=>L[Math.floor(rand()*L.length)];
export function refreshDeals(m,now=gameNow(),sizeOf=()=>200,rand=Math.random,taken=[]){m.deals=m.deals.filter(d=>d.until>now);
 if(m.deals.length&&now-m.dealAt<DEAL_EVERY*1000/(1+.25*lv(m,'network')))return false;m.dealAt=now;
 const kinds=Object.keys(SECTORS);while(m.deals.length<dealCount(m)){const kind=kinds[Math.floor(rand()*kinds.length)],S=SECTORS[kind],base=Math.max(80,sizeOf(kind));
  const rev=Math.round(base*(.25+.9*rand())),q=.75+.6*rand(),cash=Math.round(rev*(1+3*rand())),clients=Math.round((.04+.16*rand())*100)/100;
  const price=Math.round((cash+S.margin*rev*S.mult*q)*(1-dealDiscount(m)));
  m.deals.push({id:m.seq++,kind,name:pick(S.names.filter(n=>!taken.includes(n)),rand)??S.names[0],rev,cash,clients,q:Math.round(q*100)/100,price,until:now+DEAL_EVERY*2000,tag:q>1.15?'Pépite':q<.9?'En difficulté':'Solide'});}
 return true;}
// Buying a deal: its customers join `target`, a business of that kind (merged into one the group has, or the competitor kept as a new
// business of the group), as `share`, added up without limit. Returns the deal, or null.
export function buyDeal(m,dealId,pay,target){const i=m.deals.findIndex(d=>d.id===dealId);if(i<0)return null;const d=m.deals[i];target??=d.kind;if(kindOf(target)!==d.kind||!pay(d.price))return null;m.deals.splice(i,1);d.target=target;
 m.share[target]=Math.round(((m.share[target]??0)+d.clients)*100)/100;m.done.unshift({what:'buy',id:d.kind,name:d.name,price:d.price,at:Date.now()});m.done.length=Math.min(m.done.length,12);return d;}
// Demand multiplier of a business: 1 + the customers of every competitor it absorbed.
export const demandOf=(m,id)=>1+(m.share?.[id]??0);
export function deskUp(m,k,pay){if(!DESK[k])return false;if(!pay(deskCost(m,k)))return false;m.level[k]=(m.level[k]|0)+1;return true;}

// BurgerFront, the manager's choices (panel 📊 Gestion): price of each product, opening hours, advertising, what customers say, and a clean floor.
// Pure rules on the saved state `s`: no DOM, no 3D. The engine (arcade-engine.js) calls them and re-exports them.
// Everything a choice costs (campaigns, night hours, scrubber) leaves the till little by little during the day and is counted in `today.own`,
// so that finance.js books it on top of the ordinary purchases.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),r2=v=>Math.round(v*100)/100;

// ---- Opening hours. A day always lasts DAY seconds: a closed hour takes little time, the open hours share the rest.
// The default (8:00 → 23:00) gives the OPEN and NIGHT seconds the game was balanced with.
export const OPEN=280,NIGHT=20,DAY=OPEN+NIGHT,REF_HOURS=15,MIN_HOURS=4;
const hoursIn=h=>h??{open:8,close:23};
export const openHours=s=>{const h=hoursIn(s.hours);return h.close-h.open;};
export const openLen=s=>DAY-NIGHT*(24-openHours(s))/(24-REF_HOURS);
export const isOpen=s=>s.clock<openLen(s);
export const hourOf=s=>{const h=hoursIn(s.hours),n=h.close-h.open,L=openLen(s);return (s.clock<L?h.open+n*s.clock/L:h.close+(24-n)*(s.clock-L)/Math.max(1e-6,DAY-L))%24;};
// People around at a given hour: quiet mornings, a peak at lunch and one at dinner, a few night owls.
export const footfall=h=>h<2?.34:h<5?.16:h<8?.22+.11*(h-5):h<23?.55+1.1*Math.exp(-(((h-12.8)/1.1)**2))+.95*Math.exp(-(((h-19.8)/1.1)**2)):.42;
// The same number of people come at a given hour whatever the opening hours: a longer day means a denser flow for the same team.
const flow=s=>openHours(s)/REF_HOURS*OPEN/openLen(s);
export const dayMul=s=>isOpen(s)?1.2*footfall(hourOf(s))*flow(s):0;
// Robots need the closed hours to recharge for good: under REST hours of rest their battery drains faster during service.
export const REST=6;
export const restHours=s=>24-openHours(s);
export const drainMul=s=>1+Math.max(0,REST-restHours(s))/2;
// Hours open between 23:00 and 7:00 are paid more (night watch, lighting): a share of the usual takings for each one.
export const nightHours=h=>{const o=hoursIn(h);let n=0;for(let k=o.open;k<o.close;k++)if(k%24>=23||k%24<7)n++;return n;};
export const nightCost=(s,h=s.hours)=>Math.round(nightHours(h)*Math.max(10,.008*(s.lastDay?.revenue??0)));
export const nextHours=s=>s.hoursNext??hoursIn(s.hours);
function setHours(s,k,n){const h={...nextHours(s)};h[k]+=n;const len=h.close-h.open;if(h.open<0||h.open>23||h.close>30||len<MIN_HOURS||len>24)return false;
 const c=hoursIn(s.hours);if(h.open===c.open&&h.close===c.close)delete s.hoursNext;else s.hoursNext=h;return true;}

// ---- Prices: each product is sold at its market price times a factor the player chooses, by steps of 5 %.
// EL: how fast sales fall when the price rises (fries are bought on price, salads are not). MIX: usual units per customer.
export const EL={fries:1.9,burger:.5,soda:.8,icecream:1,nuggets:1.4,salad:.4,coffee:.45},MIX={fries:1.4,burger:.83,soda:.65,icecream:.35,nuggets:.3,salad:.25,coffee:.17};
const NEEDS={fries:null,burger:'burger',soda:'soda',icecream:'dessert',nuggets:'nuggets',salad:'salad',coffee:'coffee'};
const BASE={fries:4,burger:9,soda:3,icecream:6,nuggets:5,salad:6,coffee:3};
export const GOODS=Object.keys(EL),STEP=.05,PMIN=.6,PMAX=1.6,PROMO_CUT=.8;
export const sells=(s,k)=>!NEEDS[k]||!!s.unlocked[NEEDS[k]];
export const warCut=(s,k)=>s.riv?.follow&&s.riv.p===k?s.riv.cut:1;
export const priceSet=(s,k)=>s.prices?.[k]??1;
export const priceMul=(s,k)=>priceSet(s,k)*(s.promo===k?PROMO_CUT:warCut(s,k));
// During a shortage the competitors raise their prices too (`s.mkt.ref`, from market.js): customers compare with what the others ask that day.
// A price war (`s.riv`, from rivals.js): while the player follows the attacker, the product is sold at the attacker's price, and that is what customers compare with.
export const rivals=(s,k)=>(s.mkt?.ref?.[k]??1)*warCut(s,k);
export const priceRel=(s,k)=>priceMul(s,k)/rivals(s,k);
// Following the competitors: the price goes up with theirs, then comes back by itself when the shortage ends.
export function followRivals(s){const up=s.mkt?.up;if(!up&&!s.upped)return;for(const k of GOODS){const want=up?.[k]??0,had=s.upped?.[k]??0;if(!want===!had)continue;const p=priceSet(s,k);
  if(want){const v=clamp(r2(p+want),PMIN,PMAX);s.prices[k]=v;(s.upped??={})[k]=r2(v-p)||.001;}else{s.prices[k]=clamp(r2(p-had),PMIN,PMAX);delete s.upped[k];}}}
// Share of the takings a product usually makes, among those on sale.
export const shareOf=(s,k)=>{let t=0;for(const g of GOODS)if(sells(s,g))t+=MIX[g]*BASE[g];return sells(s,k)?MIX[k]*BASE[k]/t:0;};
// Share of the usual sales at factor r of the market price (above 1 when it is cheaper).
export const demand=(k,r)=>Math.max(.05,1-EL[k]*(r-1));
// How dear the whole menu is compared with the market (1 = the same): word gets around, so it also moves the number of visitors.
export const priceIndex=s=>{let a=0,b=0;for(const k of GOODS)if(sells(s,k)){const w=MIX[k]*BASE[k];a+=w*priceRel(s,k);b+=w;}return b?a/b:1;};
export const priceDraw=s=>clamp(1-.2*(priceIndex(s)-1),.7,1.1);
// What one visitor orders once the prices are seen: some units are given up, some are added when it is cheap.
export function shop(s,wants,rnd=Math.random){let n=0;for(const k of GOODS){const d=demand(k,priceRel(s,k));let q=0;for(let i=0;i<(wants[k]??0);i++){if(d>=1)q+=1+(rnd()<d-1?1:0);else if(rnd()<d)q++;}wants[k]=q;n+=q;}return n;}
// Sales history: for each price tried, visitors seen and money ordered (the promotion days are left out).
export function recordOrder(s,wants,priceOf){for(const k of GOODS){if(!sells(s,k)||s.promo===k||rivals(s,k)!==1)continue;const H=s.hist[k]??={},key=Math.round(priceSet(s,k)*100),e=H[key]??={n:0,v:0,t:0};
  e.n++;e.v+=(wants[k]??0)*priceOf(k);e.t=Math.round(s.t);if(e.n>600){e.n/=2;e.v/=2;}const keys=Object.keys(H);if(keys.length>5){keys.sort((a,b)=>H[a].t-H[b].t);delete H[keys[0]];}}}
export const HIST_MIN=40;
export function historyOf(s,k,visitors){const list=Object.entries(s.hist?.[k]??{}).map(([key,e])=>({r:key/100,n:e.n,v:e.n?e.v/e.n*visitors:0,sure:e.n>=HIST_MIN})).sort((a,b)=>a.r-b.r),sure=list.filter(x=>x.sure);
 const best=sure.length>1?Math.max(...sure.map(x=>x.v)):null;for(const x of list)x.best=x.sure&&x.v===best;return list;}

// ---- Advertising. Two channels, levels without limit, paid every day. Posters: slow to work and slow to fade. Social networks: at once, but
// people get used to them (`heat` falls while a campaign runs and comes back when it stops). Levels bought on the floor in older versions stay free.
export const ADS={net:{name:'Réseaux sociaux',icon:'📱',cost:60,tip:'Effet immédiat, mais le public se lasse. À utiliser par à-coups.'},aff:{name:'Affiches',icon:'🪧',cost:45,tip:'Effet lent mais durable : il faut environ une journée.'}};
const curve=l=>(1+Math.max(0,l))**.65-1;
const affPull=l=>.72*curve(l),netPull=(l,heat)=>.4*curve(l)*heat;
export const newAds=()=>({net:{l:0,heat:1},aff:{l:0,free:0,eff:0},off:false});
export const adsMul=(s,a=s.ads)=>1+affPull(a.aff.eff)+(a.off?0:netPull(a.net.l,a.net.heat));
export const adsLevel=s=>Math.min(3,Math.ceil(s.ads?.aff.eff??0));
const tri=l=>l*(l+1)/2;
export const adCost=(s,k,l=s.ads[k].l)=>ADS[k].cost*(tri(l)-tri(s.ads[k].free??0));
export const adsCost=s=>adCost(s,'net')+adCost(s,'aff');
// The multiplier once `k` has one more level and has had the time to work.
export const adsNext=(s,k)=>{const a=s.ads,b={off:false,net:{...a.net,l:a.net.l+(k==='net'?1:0)},aff:{...a.aff,eff:a.aff.l+(k==='aff'?1:0)}},c={off:false,net:a.net,aff:{...a.aff,eff:a.aff.l}};return adsMul(s,b)/adsMul(s,c);};
// Old saves: the advertising tiles bought on the floor become free poster levels.
export function foldAds(s){let n=0;for(const id of ['ads1','ads2','ads3'])if(s.unlocked[id]){n++;delete s.unlocked[id];}n+=s.levels.pub??0;delete s.levels.pub;
 for(const k of Object.keys(s.paid))if(/^(ads\d|pub#\d+)$/.test(k)){s.money+=s.paid[k];delete s.paid[k];}
 if(n){const a=s.ads.aff;a.free+=n;a.l+=n;a.eff+=n;}}
// Promotion: -20 % on one product draws people in; each product's effect wears off while it runs and comes back when it stops.
export const PULL={burger:.18,fries:.1,nuggets:.07,icecream:.07,soda:.05,salad:.05,coffee:.03};
export const promoPull=(s,k=s.promo)=>k?PULL[k]*(1-.8*(s.tired?.[k]??0)):0;

// ---- What customers say: each one leaves four marks out of 5; their average moves the reputation, which brings (or loses) visitors.
export const TOPICS={wait:{name:'Attente',icon:'⏱️',w:.3},price:{name:'Prix',icon:'🏷️',w:.3},choice:{name:'Choix',icon:'🍔',w:.15},clean:{name:'Propreté',icon:'🧽',w:.25}};
const SAY={wait:[['Servi avant d’avoir choisi.','À peine assis, déjà servi.','Rapide, même à midi.'],['J’ai eu le temps de lire toute la carte. Deux fois.','La file avance, mais lentement.','J’ai vieilli dans cette file.']],
 price:[['Bon et pas cher.','Le juste prix.','J’en ai pris deux, à ce prix-là.'],['À ce prix-là, je pensais garder le plateau.','C’est bon, mais c’est cher.','Mon portefeuille a pleuré.']],
 choice:[['Il y avait tout ce que je voulais.','De quoi contenter toute la famille.','La carte est bien fournie.'],['Il manquait la moitié de ma commande.','Étagère vide, ventre aussi.','La carte est un peu courte.']],
 clean:[['On mangerait par terre.','Tout brille, bravo.','Sol impeccable.'],['Mes chaussures sont restées collées.','J’ai glissé sur une frite.','Un coup de serpillière ne ferait pas de mal.']]};
const TOPIC_IDS=Object.keys(TOPICS),avg=n=>TOPIC_IDS.reduce((t,k)=>t+n[k]*TOPICS[k].w,0);
export const newNotes=()=>({wait:4,price:4.4,choice:4,clean:5});
export const starsOf=s=>avg(s.notes);
// c: the customer leaving (wait in seconds, `dear` = what it paid against the market, `miss` = share of its wishes that were out of stock).
export function review(s,c,{lost=false,patience=60,inside=true,rnd=Math.random}={}){
 const goods=GOODS.filter(k=>sells(s,k)).length;
 const n={wait:clamp(5-4*(c.wait-15)/(patience-15),1,5),price:clamp(4.4-6*((c.dear??1)-1),1,5),choice:clamp(3.5+.22*goods-3*(c.miss??0),1,5),clean:inside?clamp(1+cleanliness(s)/25-.6*dirtyTables(s),1,5):s.notes.clean};
 // An old menu (path.js) tires the customers, and they say so.
 if(s.path?.old)n.choice=clamp(n.choice-1-1.5*s.path.k,1,5);
 const raw=avg(n),stars=lost?Math.min(1.3,raw):Math.min(5,raw+(s.gov?.qual??0));
 for(const k of TOPIC_IDS){s.notes[k]+=(n[k]-s.notes[k])*.04;s.gripes[k]=s.gripes[k]*.98+(n[k]<3?.02:0);}
 s.rep=clamp(s.rep+(stars-s.rep)*(lost?.09:.05),0,5);
 if(rnd()<(lost?.5:.12)){const worst=TOPIC_IDS.reduce((a,b)=>n[a]<=n[b]?a:b),best=TOPIC_IDS.reduce((a,b)=>n[a]>=n[b]?a:b),bad=lost||n[worst]<3,k=bad?worst:best;
  s.reviews.unshift({stars:clamp(Math.round(stars),bad?1:4,bad?3:5),k,text:bad&&k==='choice'&&s.path?.old?s.path.t+'.':SAY[k][bad?1:0][Math.floor(rnd()*3)],look:Math.floor(rnd()*6)});s.reviews.length=Math.min(8,s.reviews.length);}
 return stars;}
// The most frequent complaint of the recent customers and how many make it (null when fewer than one in twelve).
export function topGripe(s){const k=TOPIC_IDS.reduce((a,b)=>s.gripes[a]>=s.gripes[b]?a:b);return s.gripes[k]>=1/12?{k,share:Math.min(1,s.gripes[k]),text:SAY[k][1][0]}:null;}

// ---- A clean floor. Customers leave spots where they walk; walking on a spot wipes it, and a scrubber (levels without limit) drives around by itself.
export const FLOORS=[[5.2,-1.9,11.6,5.9],[-2.6,-1.2,4.6,4]],MAX_SPOTS=40,WASH={base:900,growth:1.6,day:12,park:[-2.3,-.5]},CLEAN_OK=70;
export const cleanliness=s=>Math.round(100-100/MAX_SPOTS*(s.dirt?.length??0));
const dirtyTables=s=>{const t=s.tables??[];return s.unlocked.terrace&&t.length?t.filter(x=>x.dirty).length/t.length:0;};
export const onFloor=(x,z)=>FLOORS.some(([a,b,c,d])=>x>a&&x<c&&z>b&&z<d);
export const washLevel=s=>s.levels.wash??0;
export const washPrice=(s,k=0)=>Math.round(WASH.base*WASH.growth**(washLevel(s)+k));
export const washStats=L=>({speed:1.3*(1+.3*(L-1)),reach:Math.min(1.5,.75+.05*L)});
// Square metres a minute, for the panel.
export const washRate=L=>L>0?Math.round(washStats(L).speed*washStats(L).reach*2*60):0;
export const wipe=(s,x,z,r)=>{let n=0;for(let i=s.dirt.length-1;i>=0;i--)if(Math.hypot(s.dirt[i].x-x,s.dirt[i].z-z)<r){s.dirt.splice(i,1);n++;}return n;};
const SPOT_RATE=.024;
function stepFloor(s,dt,walk){
 // Not in the first minutes of a new restaurant, and never below "fairly clean" while the player is away (see background.js).
 if(!s.replica&&s.served>=20&&s.dirt.length<MAX_SPOTS&&!(s.away&&cleanliness(s)<=CLEAN_OK))for(const c of s.customers)if(c.moving&&Math.random()<SPOT_RATE*dt&&onFloor(c.x,c.z)&&s.dirt.length<MAX_SPOTS)s.dirt.push({id:s.nextId++,x:r2(c.x),z:r2(c.z),k:Math.floor(Math.random()*4)});
 const L=washLevel(s);if(!L)return;const w=s.washer??={x:WASH.park[0],z:WASH.park[1],heading:0,moving:false},st=washStats(L);w.speed=st.speed;
 if(s.money<=0){w.moving=false;return;}
 let t=null,best=Infinity;for(const d of s.dirt){const q=Math.hypot(d.x-w.x,d.z-w.z)-(d.id===w.to?.8:0);if(q<best){best=q;t=d;}}
 w.to=t?.id??null;walk(w,t?[t.x,t.z]:WASH.park,dt,.15);wipe(s,w.x,w.z,st.reach);}

// ---- One step of everything above. `walk(body,[x,z],dt,stop)` moves a body in a straight line.
const ease=(v,to,dt,days)=>v+(to-v)*(1-Math.exp(-dt/(DAY*days)));
function charge(s,amount,k){if(!(amount>0))return true;if(s.money<amount)return false;s.money-=amount;s.today.own=(s.today.own??0)+amount;s.today[k]=(s.today[k]??0)+amount;return true;}
export function stepManage(s,dt,walk){followRivals(s);const a=s.ads,open=isOpen(s),L=openLen(s);
 if(open){const c=adsCost(s);a.off=c>0&&!charge(s,c*dt/L,'ads');charge(s,nightCost(s)*dt/L,'night');}
 charge(s,WASH.day*washLevel(s)*dt/DAY,'wash');
 a.aff.eff=ease(a.aff.eff,a.off?a.aff.free:a.aff.l,dt,.4);if(Math.abs(a.aff.eff-a.aff.l)<.02)a.aff.eff=a.off?a.aff.eff:a.aff.l;a.net.heat=ease(a.net.heat,a.net.l>0&&!a.off?.45:1,dt,1.5);
 for(const k of GOODS){const v=s.tired[k]??0;if(v>0||s.promo===k)s.tired[k]=ease(v,s.promo===k?1:0,dt,1.5);}
 stepFloor(s,dt,walk);}
// A new day: the hours chosen the day before start now.
export function openDay(s){if(s.hoursNext){s.hours=s.hoursNext;delete s.hoursNext;}}
export function fixManage(s){s.prices??={};s.hist??={};s.hours??={open:8,close:23};s.ads??=newAds();s.promo??=null;s.tired??={};s.notes??=newNotes();s.gripes??={wait:0,price:0,choice:0,clean:0};s.reviews??=[];s.dirt??=[];delete s.away;foldAds(s);}

// ---- What the panel (or a network guest) may do. Returns true when it did something.
export const MANAGE=['price','market','hours','ad','promo','wash'];
export function act(s,action,k,n){
 if(action==='price'){if(!GOODS.includes(k)||!Number.isInteger(n)||!sells(s,k))return false;const v=clamp(r2(priceSet(s,k)+n*STEP),PMIN,PMAX);if(v===priceSet(s,k))return false;s.prices[k]=v;return true;}
 if(action==='market'){s.prices={};delete s.upped;return true;}
 if(action==='hours')return (k==='open'||k==='close')&&(n===1||n===-1)&&setHours(s,k,n);
 if(action==='ad'){if(!Object.hasOwn(ADS,k??'')||(n!==1&&n!==-1))return false;const c=s.ads[k],l=c.l+n;if(l<(c.free??0))return false;if(n>0&&s.money<adCost(s,k,l)-adCost(s,k))return false;c.l=l;return true;}
 if(action==='promo'){const v=GOODS.includes(k)&&sells(s,k)?k:null;if(v===s.promo)return false;s.promo=v;return true;}
 if(action==='wash'){const p=washPrice(s);if(s.money<p)return false;s.money-=p;s.levels.wash=washLevel(s)+1;return true;}
 return false;}

// ---- Forecast of a day with the present choices (no luck, no rush): visitors, takings, and what the choices cost.
export const visitMul=s=>adsMul(s)*(.6+.16*s.rep)*priceDraw(s)*(1+promoPull(s));
export function forecast(s,{hours=nextHours(s),priceOf}={}){let w=0;for(let h=hours.open;h<hours.close;h++)w+=(footfall(h%24)+footfall((h+.5)%24))/2;
 const ads={off:false,net:s.ads.net,aff:{...s.ads.aff,eff:s.ads.aff.l}},m=visitMul(s)*adsMul(s,ads)/adsMul(s)*(s.syn?.burger??1)*(s.share??1);
 const perSec=1.2*OPEN/REF_HOURS*m*w,visitors=perSec/((s.unlocked.burger?3.2:4.5)+1),cars=s.unlocked.drive?perSec/18:0;
 const L=s.lastDay,seen=L?(L.served??0)+(L.lost??0):0,kept=seen>20?clamp(L.served/seen,.3,1):1;
 let basket=0;for(const k of GOODS)if(sells(s,k)){const r=priceMul(s,k);basket+=(k==='fries'&&!s.unlocked.burger?2:MIX[k])*demand(k,r/rivals(s,k))*priceOf(k);}
 const total=visitors+cars;return {visitors:total,basket,revenue:total*kept*basket*1.05,own:adsCost(s)+nightCost(s,hours)+WASH.day*washLevel(s)};}

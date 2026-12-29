// The accounts of the group: pure rules, no DOM, no storage (holding.js keeps the state and moves the money).
// Each business closes every day of play like a month of a real company: fixed charges (insurance, accountant, local taxes, offices), the
// upkeep of its robots and machines, the director's pay (the player: a fixed part and a share of the day's operating profit) with its social
// charges, then corporate tax on what is left. The pay reaches the player's own account after income tax; the HQ may also pay the player
// dividends (flat tax). Levels bought at the HQ lower the charges and the taxable profit, never below a floor.
// Corporate tax: 15 % on the first 3 500 € of a day's profit, 25 % above. Social charges: 45 % on top of the director's gross pay.
// Income tax: progressive brackets on the director's pay of a day (a day of play counts as a month). Dividends: flat tax of 30 %.
export const IS={low:.15,upTo:3500,high:.25},SOCIAL=.45,FLAT=.30,GRACE=2;
export const BRACKETS=[[950,0],[2400,.11],[6900,.30],[14800,.41],[Infinity,.45]];
// The cost structure of each trade, so that the accounts look like a real company's (a day of play is a month):
// - buy: purchases, energy, marketing and commissions as a share of the turnover (what the game already bills counts in it);
// - fix: rent, insurance, accountant, local taxes: a share of the average turnover of the last months (the size of the place), never
//   under `base` (grows with robots and machines);
// - mach: upkeep of the machines, up to this share of the average turnover as the business automates;
// - robot: each robot is leased and serviced like a member of staff: `robot` € a month plus 3 % of what it cost (hiring and upgrades).
export const FIXED={
 arcade:{what:'loyer, assurances, expert-comptable, taxes locales',buy:.32,fix:.10,mach:.06,robot:60,base:40,buyWhat:'matières premières, énergie, emballages, marketing'},
 camping:{what:'terrain, assurances, taxe de séjour, expert-comptable',buy:.20,fix:.18,mach:.06,robot:60,base:50,buyWhat:'eau, énergie, linge, animations, marketing'},
 saas:{what:'bureaux, licences, assurances',buy:.25,fix:.08,mach:.05,robot:80,base:40,buyWhat:'hébergement cloud, outils, commissions, marketing'},
 tube:{what:'studio, assurances, droits musicaux',buy:.25,fix:.05,mach:.05,robot:60,base:30,buyWhat:'tournages, matériel, monteurs, promotion'},
 logi:{what:'entrepôt, assurances, licences de transport',buy:.40,fix:.08,mach:.08,robot:60,base:40,buyWhat:'carburant, péages, emballages, sous-traitance'},
 bakery:{what:'boutique, assurances, expert-comptable',buy:.35,fix:.16,mach:.05,robot:50,base:35,buyWhat:'farine, beurre, café, énergie des fours, marketing'},
 hotel:{what:'murs, assurances, taxe de séjour',buy:.27,fix:.32,mach:.06,robot:60,base:60,buyWhat:'linge, produits d’accueil, énergie, commissions des plateformes'},
 gym:{what:'salle, assurances, licences musicales',buy:.17,fix:.35,mach:.08,robot:50,base:50,buyWhat:'énergie, entretien des vestiaires, marketing'},
 btp:{what:'dépôt, assurance décennale, expert-comptable',buy:.48,fix:.06,mach:.07,robot:70,base:40,buyWhat:'matériaux, location d’engins, carburant, sous-traitance'}};
// Optimisation, paid by the HQ for the whole group, without limit (each level a little dearer, each saving a little smaller, never below a floor).
export const OPT={
 buy:{name:'Achats groupés',icon:'🛒',desc:'Contrats cadres, marketing ciblé, énergie négociée : −4 % sur les achats par niveau',base:900,growth:1.7,step:.96,floor:.6},
 maint:{name:'Maintenance prédictive',icon:'🔧',desc:'Capteurs et pièces d’avance : −6 % sur les robots et l’entretien des machines par niveau',base:800,growth:1.7,step:.94,floor:.4},
 site:{name:'Locaux',icon:'🏢',desc:'Baux renégociés, bâtiments sobres : −5 % de charges fixes par niveau',base:700,growth:1.7,step:.95,floor:.5},
 tax:{name:'Expert-comptable',icon:'📒',desc:'Amortissements et crédits d’impôt : −3 % de bénéfice imposable par niveau',base:1000,growth:1.8,step:.97,floor:.7}};
export const optMult=(opt,k)=>Math.max(OPT[k].floor,OPT[k].step**(opt?.[k]|0));
export const optCost=(opt,k)=>Math.round(OPT[k].base*OPT[k].growth**(opt?.[k]|0)/10)*10;
const r2=v=>Math.round(v*100)/100,pos=v=>Number.isFinite(v)&&v>0?v:0;
export const newFin=()=>({me:0,pay:{},opt:{buy:0,maint:0,site:0,tax:0},books:{},year:{},slips:{},tot:{is:0,ir:0,social:0,salary:0,charges:0,div:0,flat:0},log:[]});
export function fixFin(f){const d=newFin();f=f&&typeof f==='object'?f:d;f.me=pos(f.me);f.opt={...d.opt,...(f.opt??{})};for(const k of Object.keys(OPT))f.opt[k]=Math.max(0,f.opt[k]|0);
 f.tot={...d.tot,...(f.tot??{})};for(const k of ['pay','books','year','slips'])f[k]=f[k]&&typeof f[k]==='object'?f[k]:{};f.log=Array.isArray(f.log)?f.log:[];
 for(const [id,p] of Object.entries(f.pay))f.pay[id]=fixPay(p);return f;}
// The pay of the director in one business: a fixed amount a day and a share (0 to 50 %) of the day's operating profit.
// The fixed pay is chosen per year in the HQ (k/an) and kept per day of play, a month: in cents, so 50 k/an stays exactly 50 k/an.
export const MONTHS=12,perYear=d=>d*MONTHS,perDay=y=>y/MONTHS;
export const fixPay=p=>({fixed:Math.max(0,Math.round((+p?.fixed||0)*100)/100),pct:Math.max(0,Math.min(.5,Math.round((+p?.pct||0)*100)/100))});
// What a business runs: robots (and their speed levels) and machine levels (every engine names them a little differently).
export function sizeOf(s){const robots=(s.helpers??[]).filter(h=>h&&h.robot!==false).length,speed=(s.helpers??[]).reduce((t,h)=>t+pos(h?.vit),0);
 let machines=0;for(const k of ['levels','belts','equip','copies'])for(const v of Object.values(s[k]??{}))machines+=pos(v);return {robots,speed,machines};}
export function sizeCost(s){return (s.helpers??[]).filter(h=>h&&h.robot!==false).reduce((t,h)=>t+pos(h.paid),0);}
// avg: the average monthly turnover of the business (its last months), which sets its size.
// What a robot costs in a year: its lease and its service.
export const robotYear=(kind,paid)=>MONTHS*((FIXED[kind]??FIXED.arcade).robot+.03*pos(paid));
export function chargesOf(s,kind,opt,avg=0){const z=sizeOf(s),F=FIXED[kind]??FIXED.arcade,A=pos(avg);
 const fixed=r2(Math.max(F.base*(1+.03*z.machines+.08*z.robots),F.fix*A)*optMult(opt,'site'));
 const staff=r2((F.robot*z.robots+.03*sizeCost(s))*optMult(opt,'maint'));
 const upkeep=r2((F.mach*A*z.machines/(z.machines+20)+1.5*z.machines)*optMult(opt,'maint'));
 return {...z,fixed,staff,upkeep,buyRate:F.buy*optMult(opt,'buy')};}
export function incomeTax(x){let t=0,lo=0;for(const [hi,r] of BRACKETS){if(x<=lo)break;t+=(Math.min(x,hi)-lo)*r;lo=hi;}return t;}
export const marginal=x=>BRACKETS.find(([hi])=>x<hi)?.[1]??.45;
export const corpTax=x=>x<=0?0:IS.low*Math.min(x,IS.upTo)+IS.high*Math.max(0,x-IS.upTo);
// Closing one day of one business. L: its report of that day (`own`: what the manager's own choices cost, on top of the usual purchases); cash: what it has; pay: {fixed,pct}; carry: losses carried forward;
// grow: what accelerating costs and siege: what the head office of a large business costs, as shares of the turnover (path.js);
// owed: what it could not pay before; taxRate(gross): the director's household income-tax rate for that pay. Returns the book of the day
// (every amount, what leaves the business `paid`, what is still owed, the net pay for the player).
// comex: the pay of the committee this month, charges included; save: what it takes off the charges, as a share of the turnover (board.js).
export function settle({L,kind,s,opt,pay,carry=0,owed=0,cash=0,day=0,avg,taxRate=()=>0,mkt=0,riv=0,comex=0,save=0,grow=0,siege=0}){riv=r2(pos(riv));
 const b={day,revenue:Math.round(pos(L?.revenue)),opex:Math.round(pos(L?.bills)+pos(L?.fees)+pos(L?.own)+riv),own:Math.round(pos(L?.own)+riv),sat:Math.round(pos(L?.sat)),buy:0,fixed:0,staff:0,upkeep:0,comex:0,grow:0,ebe:0,salary:0,social:0,result:0,taxable:0,is:0,ir:0,net:0,paid:0,owed:0,carry:pos(carry),grace:day<=GRACE};
 if(b.grace){b.owed=pos(owed);return b;}
 const c=chargesOf(s,kind,opt,avg??pos(L?.revenue)),usual=Math.max(0,c.buyRate*b.revenue-(b.opex-b.own));
 // The market of the day (market.js): dearer or cheaper materials change the purchases; `mkt` keeps the difference for the reports.
 b.buy=r2(Math.max(0,c.buyRate*b.revenue+(Number.isFinite(mkt)?mkt:0)-(b.opex-b.own)));b.mkt=r2(b.buy-usual);b.fixed=c.fixed;b.staff=c.staff;b.upkeep=c.upkeep;b.comex=r2(pos(comex));
 if(save>0){const T=b.buy+b.fixed+b.staff+b.upkeep,k=T>0?1-Math.min(.5,save*b.revenue/T):1;for(const x of ['buy','fixed','staff','upkeep'])b[x]=r2(b[x]*k);}
 b.fixed=r2(b.fixed+pos(siege)*b.revenue);b.grow=r2(pos(grow)*b.revenue);
 b.ebe=r2(b.revenue-b.opex-b.buy-b.fixed-b.staff-b.upkeep-b.comex-b.grow);
 if(riv)b.riv=riv;let left=pos(cash);const take=v=>{const x=Math.min(left,pos(v));left-=x;b.paid+=x;return x;};
 // 1. What was owed and the charges of the day (unpaid charges wait for the next day).
 const need=pos(owed)+riv+b.buy+b.fixed+b.staff+b.upkeep+b.comex+b.grow;b.owed=r2(need-take(need));
 // 2. The director's pay, only out of the cash that is left (with its social charges).
 const P=fixPay(pay),want=P.fixed+P.pct*Math.max(0,b.ebe),afford=left/(1+SOCIAL);b.salary=r2(Math.min(want,afford));b.social=r2(b.salary*SOCIAL);take(b.salary+b.social);
 // 3. Corporate tax on the result, after the losses of the past days; the expert-accountant's deductions lower the taxable profit.
 b.result=r2(b.ebe-b.salary-b.social);if(b.result<0){b.carry=r2(b.carry-b.result);}else{const use=Math.min(b.carry,b.result);b.carry=r2(b.carry-use);b.taxable=r2((b.result-use)*optMult(opt,'tax'));}
 b.is=r2(corpTax(b.taxable));const isPaid=take(b.is);b.owed=r2(b.owed+b.is-isPaid);
 b.ir=r2(b.salary*taxRate(b.salary));b.net=r2(b.salary-b.ir);b.paid=r2(b.paid);return b;}
// The pay for running the group: P: {fixed,pct} a month, profit: what the group made in the month, cash: the treasury of the HQ.
export function groupPay(P,profit,cash,taxRate){const want=P.fixed+P.pct*pos(profit),top=Math.floor(100*pos(cash)/(1+SOCIAL)-1)/100,salary=Math.max(0,Math.min(r2(want),top)),ir=r2(salary*taxRate(salary));return {want:r2(want),salary,social:r2(salary*SOCIAL),ir,net:r2(salary-ir)};}
// The household rate of the player: the brackets applied to the latest pay of every business together (`slips`, id → gross of its last day).
export function householdRate(slips,id,gross){let t=gross;for(const [k,v] of Object.entries(slips??{}))if(k!==id)t+=pos(v);return t>0?incomeTax(t)/t:0;}
// What 1 000 € of profit becomes in the player's pocket: as pay (social charges, then income tax at the marginal rate) or as dividends (corporate tax, then flat tax).
export function compare(slips){const total=Object.values(slips??{}).reduce((t,v)=>t+pos(v),0),m=marginal(total),gross=1000/(1+SOCIAL);
 return {salary:Math.round(gross*(1-m)),dividend:Math.round(1000*(1-IS.high)*(1-FLAT)),marginal:m};}
// The rolling year of a business: its last 12 days of play (12 months), kept small. yearOf sums them; with fewer than 12 months known it
// projects them to a year (scale 12/n). Grace days (no charges) are left out. Lines are given with their share of the turnover.
export const YEAR_KEYS=['revenue','opex','sat','buy','fixed','staff','upkeep','comex','grow','ebe','salary','social','result','is'];
export function pushYear(list,b){const L=Array.isArray(list)?list:[];if(b&&!b.grace){const o={day:b.day};for(const k of YEAR_KEYS)o[k]=Math.round(+b[k]||0);L.push(o);while(L.length>MONTHS)L.shift();}return L;}
export function yearOf(list){const L=(Array.isArray(list)?list:[]).filter(b=>b&&!b.grace),n=L.length,y={n,scale:n?MONTHS/n:0};
 for(const k of YEAR_KEYS)y[k]=n?L.reduce((t,b)=>t+(+b[k]||0),0)*MONTHS/n:0;y.net=y.result-y.is;
 // Growth: turnover of the latest months against as many months before them (6 against 6 on a full year), once 4 months are known.
 const k=Math.min(MONTHS/2,Math.floor(n/2)),rev=l=>l.reduce((t,b)=>t+(+b.revenue||0),0),was=rev(L.slice(n-2*k,n-k));y.span=k;y.growth=k>=2&&was>0?rev(L.slice(n-k))/was-1:null;y.share=v=>y.revenue>0?v/y.revenue:NaN;return y;}
// The average monthly turnover of a business from its rolling year (or `fallback`, its last day, when it has no closed month yet).
export const avgMonth=(list,fallback=0)=>{const y=yearOf(list);return y.n?y.revenue/MONTHS:pos(fallback);};

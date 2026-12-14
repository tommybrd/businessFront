// The accounts of the group: pure rules, no DOM, no storage (holding.js keeps the state and moves the money).
// Each business closes every day of play like a month of a real company: fixed charges (insurance, accountant, local taxes, offices), the
// upkeep of its robots and machines, the director's pay (the player: a fixed part and a share of the day's operating profit) with its social
// charges, then corporate tax on what is left. The pay reaches the player's own account after income tax; the HQ may also pay the player
// dividends (flat tax). Levels bought at the HQ lower the charges and the taxable profit, never below a floor.
import {money as fmtM} from './money.js';
// Corporate tax: 15 % on the first 3 500 $ of a day's profit, 25 % above. Social charges: 45 % on top of the director's gross pay.
// Income tax: progressive brackets on the director's pay of a day (a day of play counts as a month). Dividends: flat tax of 30 %.
export const IS={low:.15,upTo:3500,high:.25},SOCIAL=.45,FLAT=.30,GRACE=2;
export const BRACKETS=[[950,0],[2400,.11],[6900,.30],[14800,.41],[Infinity,.45]];
// Fixed charges of a day by kind of business (they grow with the size of the place), and the upkeep of what works in it.
export const FIXED={arcade:{base:10,what:'assurances, expert-comptable, taxes locales'},camping:{base:15,what:'assurances, taxe de séjour, expert-comptable'},
 saas:{base:12,what:'bureaux, licences, assurances'},tube:{base:8,what:'studio, assurances, droits musicaux'}};
export const UPKEEP={robot:6,speed:1.5,machine:2};
// Optimisation, paid by the HQ for the whole group, without limit (each level a little dearer, each saving a little smaller, never below a floor).
export const OPT={
 maint:{name:'Maintenance prédictive',icon:'🔧',desc:'Capteurs et pièces d’avance : −6 % sur l’entretien des robots et des machines par niveau',base:800,growth:1.7,step:.94,floor:.4},
 site:{name:'Locaux et énergie',icon:'🏢',desc:'Baux renégociés, bâtiments sobres : −5 % de charges fixes par niveau',base:700,growth:1.7,step:.95,floor:.5},
 tax:{name:'Expert-comptable',icon:'📒',desc:'Amortissements et crédits d’impôt : −3 % de bénéfice imposable par niveau',base:1000,growth:1.8,step:.97,floor:.7}};
export const optMult=(opt,k)=>Math.max(OPT[k].floor,OPT[k].step**(opt?.[k]|0));
export const optCost=(opt,k)=>Math.round(OPT[k].base*OPT[k].growth**(opt?.[k]|0)/10)*10;
const r2=v=>Math.round(v*100)/100,pos=v=>Number.isFinite(v)&&v>0?v:0;
export const newFin=()=>({me:0,pay:{},opt:{maint:0,site:0,tax:0},books:{},year:{},slips:{},tot:{is:0,ir:0,social:0,salary:0,charges:0,div:0,flat:0},log:[]});
export function fixFin(f){const d=newFin();f=f&&typeof f==='object'?f:d;f.me=pos(f.me);f.opt={...d.opt,...(f.opt??{})};for(const k of Object.keys(OPT))f.opt[k]=Math.max(0,f.opt[k]|0);
 f.tot={...d.tot,...(f.tot??{})};for(const k of ['pay','books','year','slips'])f[k]=f[k]&&typeof f[k]==='object'?f[k]:{};f.log=Array.isArray(f.log)?f.log:[];
 for(const [id,p] of Object.entries(f.pay))f.pay[id]=fixPay(p);return f;}
// The pay of the director in one business: a fixed amount a day and a share (0 to 50 %) of the day's operating profit.
// The fixed pay is chosen per year in the HQ (k/an) and kept per day of play, a month: in cents, so 50 k/an stays exactly 50 k/an.
export const MONTHS=12,perYear=d=>d*MONTHS,perDay=y=>y/MONTHS;
export const fixPay=p=>({fixed:Math.max(0,Math.round((+p?.fixed||0)*100)/100),pct:Math.max(0,Math.min(.5,Math.round((+p?.pct||0)*100)/100))});
// What a business runs: robots (and their speed levels) and machine levels (every engine names them a little differently).
export function sizeOf(s){const robots=(s.helpers??[]).filter(h=>h&&h.robot!==false).length,speed=(s.helpers??[]).reduce((t,h)=>t+pos(h?.vit),0);
 let machines=0;for(const k of ['levels','belts','equip'])for(const v of Object.values(s[k]??{}))machines+=pos(v);return {robots,speed,machines};}
export function chargesOf(s,kind,opt){const z=sizeOf(s),F=FIXED[kind]??FIXED.arcade;
 return {...z,fixed:r2(F.base*(1+.03*z.machines+.08*z.robots)*optMult(opt,'site')),upkeep:r2((UPKEEP.robot*z.robots+UPKEEP.speed*z.speed+UPKEEP.machine*z.machines)*optMult(opt,'maint'))};}
export function incomeTax(x){let t=0,lo=0;for(const [hi,r] of BRACKETS){if(x<=lo)break;t+=(Math.min(x,hi)-lo)*r;lo=hi;}return t;}
export const marginal=x=>BRACKETS.find(([hi])=>x<hi)?.[1]??.45;
export const corpTax=x=>x<=0?0:IS.low*Math.min(x,IS.upTo)+IS.high*Math.max(0,x-IS.upTo);
// Closing one day of one business. L: its report of that day; cash: what it has; pay: {fixed,pct}; carry: losses carried forward;
// owed: what it could not pay before; taxRate(gross): the director's household income-tax rate for that pay. Returns the book of the day
// (every amount, what leaves the business `paid`, what is still owed, the net pay for the player).
export function settle({L,kind,s,opt,pay,carry=0,owed=0,cash=0,day=0,taxRate=()=>0}){
 const b={day,revenue:Math.round(pos(L?.revenue)),opex:Math.round(pos(L?.bills)+pos(L?.fees)),sat:Math.round(pos(L?.sat)),fixed:0,upkeep:0,ebe:0,salary:0,social:0,result:0,taxable:0,is:0,ir:0,net:0,paid:0,owed:0,carry:pos(carry),grace:day<=GRACE};
 if(b.grace){b.owed=pos(owed);return b;}
 const c=chargesOf(s,kind,opt);b.fixed=c.fixed;b.upkeep=c.upkeep;b.ebe=r2(b.revenue-b.opex-b.fixed-b.upkeep);
 let left=pos(cash);const take=v=>{const x=Math.min(left,pos(v));left-=x;b.paid+=x;return x;};
 // 1. What was owed and the charges of the day (unpaid charges wait for the next day).
 const need=pos(owed)+b.fixed+b.upkeep;b.owed=r2(need-take(need));
 // 2. The director's pay, only out of the cash that is left (with its social charges).
 const P=fixPay(pay),want=P.fixed+P.pct*Math.max(0,b.ebe),afford=left/(1+SOCIAL);b.salary=r2(Math.min(want,afford));b.social=r2(b.salary*SOCIAL);take(b.salary+b.social);
 // 3. Corporate tax on the result, after the losses of the past days; the expert-accountant's deductions lower the taxable profit.
 b.result=r2(b.ebe-b.salary-b.social);if(b.result<0){b.carry=r2(b.carry-b.result);}else{const use=Math.min(b.carry,b.result);b.carry=r2(b.carry-use);b.taxable=r2((b.result-use)*optMult(opt,'tax'));}
 b.is=r2(corpTax(b.taxable));const isPaid=take(b.is);b.owed=r2(b.owed+b.is-isPaid);
 b.ir=r2(b.salary*taxRate(b.salary));b.net=r2(b.salary-b.ir);b.paid=r2(b.paid);return b;}
// The household rate of the player: the brackets applied to the latest pay of every business together (`slips`, id → gross of its last day).
export function householdRate(slips,id,gross){let t=gross;for(const [k,v] of Object.entries(slips??{}))if(k!==id)t+=pos(v);return t>0?incomeTax(t)/t:0;}
// What 1 000 $ of profit becomes in the player's pocket: as pay (social charges, then income tax at the marginal rate) or as dividends (corporate tax, then flat tax).
export function compare(slips){const total=Object.values(slips??{}).reduce((t,v)=>t+pos(v),0),m=marginal(total),gross=1000/(1+SOCIAL);
 return {salary:Math.round(gross*(1-m)),dividend:Math.round(1000*(1-IS.high)*(1-FLAT)),marginal:m};}
// Lines for the end-of-day report of a game (its `fin.last`, written by holding.js).
export function finLines(s){const b=s?.fin?.last;if(!b)return [];if(b.grace)return [['Charges et impôts','offerts les 2 premiers jours']];
 const out=[['Charges fixes et entretien','−'+fmtM(b.fixed+b.upkeep)]];if(b.salary>0)out.push(['Votre salaire (+ charges)','−'+fmtM(b.salary+b.social)]);
 out.push(['Impôt sur les sociétés',b.is>0?'−'+fmtM(b.is):'0 $']);out.push(['Résultat après impôt',fmtM(b.result-b.is)]);if(b.owed>0)out.push(['Reste à payer (trésorerie vide)',fmtM(b.owed)]);return out;}
// The rolling year of a business: its last 12 days of play (12 months), kept small. yearOf sums them; with fewer than 12 months known it
// projects them to a year (scale 12/n). Grace days (no charges) are left out. Lines are given with their share of the turnover.
export const YEAR_KEYS=['revenue','opex','sat','fixed','upkeep','ebe','salary','social','result','is'];
export function pushYear(list,b){const L=Array.isArray(list)?list:[];if(b&&!b.grace){const o={day:b.day};for(const k of YEAR_KEYS)o[k]=Math.round(+b[k]||0);L.push(o);while(L.length>MONTHS)L.shift();}return L;}
export function yearOf(list){const L=(Array.isArray(list)?list:[]).filter(b=>b&&!b.grace),n=L.length,y={n,scale:n?MONTHS/n:0};
 for(const k of YEAR_KEYS)y[k]=n?L.reduce((t,b)=>t+(+b[k]||0),0)*MONTHS/n:0;y.net=y.result-y.is;y.share=v=>y.revenue>0?v/y.revenue:NaN;return y;}

// The committee of the group, at the HQ: five people who work for every business at once, on top of the committee each one may have (board.js).
// Pure rules: no DOM, no storage (holding.js keeps the record in `gov.grp` and moves the money, hq-board.js draws it).
//  - They are paid every month (90 s of play) by the treasury of the HQ, for the yearly sales of the whole group. When it cannot pay, nobody
//    works until the next month: no debt is ever made.
//  - Finances and purchasing take a share of the turnover off the charges everywhere, finances also lighten the loan, development gets better
//    prices for acquisitions and sales, the teams' director cuts the pay of the other committees, and the managing director settles what is
//    waiting (pilot.js) for the businesses that have nobody for it.
import {GRADE,MAND,ALL,SEATS,talent,size,reach} from './board.js';
import {SOCIAL,MONTHS} from './finance.js';
const pos=v=>Number.isFinite(v)&&v>0?v:0,r4=v=>Math.round(v*1e4)/1e4;
export const MONTH=90;
export const GS={dg:{i:'🧭',n:'Direction générale du groupe',who:'Andréa Faure',d:'Règle les affaires courantes des entreprises sans direction générale : factures en retard, hausses de prix, attaques des rivaux'},
 fin:{i:'🏦',n:'Finances du groupe',who:'Maxime Colin',d:'Charges et crédit moins chers partout'},
 ops:{i:'🧾',n:'Achats du groupe',who:'Noa Perret',d:'Achats, loyers et entretien négociés pour toutes les entreprises'},
 com:{i:'🤝',n:'Développement',who:'Lou Bertin',d:'Rachats moins chers, ventes d’entreprises et de parts mieux payées'},
 qual:{i:'🎓',n:'Équipes du groupe',who:'Morgan Blanc',d:'Salaires et formations des comex moins chers'}};
for(const k of ALL)GS[k].c=SEATS[k].c;
// What a confirmed member brings: a share of the turnover off the charges (`save`), of the interest of the loan, of the price of an acquisition,
// of the pay of the other committees.
export const SAVE={fin:.0062,ops:.0085,dg:.005},LOAN=.1,DEAL=.06,BID=.04,TEAMS=.12;
export const newGrp=()=>({m:{},at:null,off:0,mand:'pr',acts:[]});
export function fixGrp(g){const d=newGrp();if(!g||typeof g!=='object')return d;for(const k of Object.keys(d))if(g[k]===undefined)g[k]=d[k];if(!g.m||typeof g.m!=='object')g.m={};for(const k of Object.keys(g.m)){const m=g.m[k];if(!GS[k]||!GRADE[m?.g])delete g.m[k];else m.lv=Math.max(0,m.lv|0);}
 g.at=Number.isFinite(g.at)?g.at:null;g.off=g.off?1:0;if(!MAND[g.mand])g.mand='pr';if(!Array.isArray(g.acts))g.acts=[];return g;}
export const some=g=>Object.keys(g.m).length>0;
// `rev`: the yearly sales of the whole group, networks included.
export const payG=(rev,k,q)=>(2000+.0032*size(pos(rev)))*GRADE[q].pay*(k==='dg'?1.3:1)*(1+SOCIAL);
export const trainG=(rev,k,m)=>.5*payG(rev,k,m.g)*1.35**m.lv;
export const costG=(g,rev)=>Object.entries(g.m).reduce((t,[k,m])=>t+payG(rev,k,m.g),0);
const tal=m=>m?talent(m.g,m.lv):0;
// What they do, everywhere. save: share of the turnover taken off the charges; loan, deal, bid, off: see above; dg: the mandate, or null.
export function effects(g,rev){const M=g.off?{}:g.m,k=reach(rev);return {save:r4((SAVE.fin*tal(M.fin)+SAVE.ops*tal(M.ops)+SAVE.dg*tal(M.dg))*k),loan:r4(LOAN*tal(M.fin)),deal:r4(DEAL*tal(M.com)),bid:r4(BID*tal(M.com)),off:r4(TEAMS*tal(M.qual)),dg:M.dg?g.mand:null};}
// What a seat brings in a year (m: who sits there, or a candidate). loan: yearly interest; roll: yearly pay of the other committees. Development
// is told in % of each deal: null.
export const gainG=(k,m,{rev=0,loan=0,roll=0}={})=>!m?0:k==='com'?null:k==='qual'?TEAMS*tal(m)*pos(roll):SAVE[k]*tal(m)*size(pos(rev))+(k==='fin'?LOAN*tal(m)*pos(loan):0);
// The monthly pay. Returns what the treasury must give now (0: nothing due); `paid` tells whether it could.
export function due(g,rev,now){if(!some(g)){g.at=now;g.off=0;return 0;}if(g.at==null||now<g.at){g.at=now;return 0;}if(now-g.at<MONTH*1000)return 0;g.at=now-g.at<2*MONTH*1000?g.at+MONTH*1000:now;return Math.round(costG(g,rev)/MONTHS);}
export const acted=(g,t)=>{g.acts=[t,...g.acts].slice(0,5);};

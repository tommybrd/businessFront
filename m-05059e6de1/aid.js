// « Entraide »: the businesses of the group work for each other. Pure rules, no DOM and no storage: holding.js keeps the record `h.aid` and applies
// the effects, group-tabs.js draws the tab.
//  - Five trades can set aside a part of their work for the group. What they sell to it is sold cheap: they lose LOSS of what that work brought.
//  - Their capacity is real: a part of what they sell in a year. When the businesses served need more than that, each gets its share only.
//  - Deliveries lower the charges, advertising brings customers, software makes robots faster, breakfasts lift each sale, works are paid back in part.
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,Number.isFinite(v)?v:a)),pos=v=>Number.isFinite(v)&&v>0?v:0,r3=v=>Math.round(v*1000)/1000;
// need: what one business uses, for 1 € it sells in a year. save (off its charges, share of its sales), dem (customers), spd (robots), sale (each sale), works (share paid back).
export const AID={logi:{i:'🚚',n:'Livraisons',d:'Livre vos commandes et vos matières',to:['arcade','camping','bakery','hotel','btp'],need:.05,save:.03},
 tube:{i:'📺',n:'Publicité',d:'Parle de vous dans ses vidéos',to:['arcade','camping','saas','logi','bakery','hotel','gym','btp'],need:.04,dem:.08},
 btp:{i:'🏗️',n:'Travaux',d:'Construit vos sites et rénove votre offre',to:['arcade','camping','saas','tube','logi','bakery','hotel','gym'],works:.25},
 saas:{i:'💻',n:'Logiciels',d:'Équipe vos robots et vos plannings',to:['arcade','camping','tube','logi','bakery','hotel','gym','btp'],need:.03,spd:.1},
 bakery:{i:'🥐',n:'Petits-déjeuners',d:'Livre chaque matin vos clients',to:['camping','hotel'],need:.05,sale:.05}};
export const KINDS=Object.keys(AID),KEEP=[0,.1,.2,.35,.5],LOSS=.4,YEAR=1080;
export const newAid=()=>({g:{},y:{at:null,used:0,was:0},saved:0});
export function fixAid(a){if(!a||typeof a!=='object')a=newAid();if(!a.g||typeof a.g!=='object')a.g={};
 for(const [k,c] of Object.entries(a.g)){if(!AID[k]||!c||typeof c!=='object'){delete a.g[k];continue;}if(!KEEP.includes(c.r))c.r=0;c.off=(Array.isArray(c.off)?c.off:[]).filter(x=>AID[k].to.includes(x));}
 const y=a.y&&typeof a.y==='object'?a.y:{};a.y={at:Number.isFinite(y.at)?y.at:null,used:pos(y.used),was:pos(y.was)};a.saved=pos(a.saved);return a;}
// A year of the group goes by: the works of the year start again from zero.
export function tick(a,clock){const y=a.y;if(y.at==null||clock<y.at)y.at=clock;if(clock-y.at>=YEAR*1000){y.was=clock-y.at<2*YEAR*1000?y.used:0;y.used=0;y.at=clock;return true;}return false;}
export const part=(a,k)=>a.g[k]??{r:0,off:[]};
// Who could be served by a trade among those the group owns, and who is. `rev`: yearly sales by trade.
export const could=(k,rev)=>AID[k].to.filter(x=>x!==k&&rev[x]>0),served=(a,k,rev)=>could(k,rev).filter(x=>!part(a,k).off.includes(x));
export const none=Object.freeze({dem:1,save:0,spd:1,sale:1,by:[]});
// give[k]: {cap, need, cov, use, lost, f (what is left of its usual demand)}; get[k]: what each trade receives, `by` one entry per provider.
export function compute(a,rev){const give={},get={},of=k=>get[k]??={dem:1,save:0,spd:1,sale:1,by:[]};
 for(const k of KINDS){const R=pos(rev[k]),{r}=part(a,k),D=AID[k],L=served(a,k,rev);if(!R||!r||!L.length)continue;const cap=r*R;
  if(D.works){const use=Math.min(cap,Math.max(a.y.used,a.y.was)),lost=LOSS*use;give[k]={cap,need:null,cov:1,use,left:Math.max(0,cap-a.y.used),lost,f:1-lost/R};for(const x of L)of(x).by.push({k,cov:a.y.used<cap?1:0});}
  else{const need=L.reduce((t,x)=>t+D.need*rev[x],0),cov=clamp(cap/need),use=need*cov,lost=LOSS*use;give[k]={cap,need,cov,use,lost,f:1-lost/R};
   for(const x of L){const g=of(x);g.save+=pos(D.save)*cov;g.dem*=1+pos(D.dem)*cov;g.spd*=1+pos(D.spd)*cov;g.sale*=1+pos(D.sale)*cov;g.by.push({k,cov});}}}
 for(const [k,g] of Object.entries(give))of(k).dem*=clamp(g.f,.5,1);
 for(const g of Object.values(get)){g.dem=r3(g.dem);g.spd=r3(g.spd);g.sale=r3(g.sale);g.save=Math.round(g.save*1e4)/1e4;}return {give,get};}
// The part of a bill of works that is paid back, within what is left of the capacity of the year.
export function worksBack(a,rev,kind,paid){const c=part(a,'btp'),R=pos(rev.btp);if(!c.r||!R||!(paid>0)||!served(a,'btp',rev).includes(kind))return 0;const n=Math.min(paid,Math.max(0,c.r*R-a.y.used));if(!(n>0))return 0;a.y.used+=n;const back=Math.round(n*AID.btp.works);a.saved+=back;return back;}
// What it is worth in a year: `left(kind)`, what remains of one more sale. Faster robots are not turned into money.
export function worth(a,rev,left){const {give,get}=compute(a,rev);let plus=0;for(const [k,g] of Object.entries(get)){const f=give[k]?.f??1;plus+=rev[k]*(g.save+left(k)*(g.dem/f-1+g.sale-1));}
 return {plus,works:part(a,'btp').r?a.y.used*AID.btp.works:0,cost:Object.entries(give).reduce((t,[k,g])=>t+g.lost*left(k),0)};}
export function set(a,k,r){if(!AID[k]||!KEEP.includes(r))return false;const c=a.g[k]??={r:0,off:[]};if(c.r===r)return false;c.r=r;return true;}
export function toggle(a,k,x){if(!AID[k]?.to.includes(x))return false;const c=a.g[k]??={r:0,off:[]},i=c.off.indexOf(x);if(i<0)c.off.push(x);else c.off.splice(i,1);return true;}
const pct=v=>`${String(Math.round(v*1000)/10).replace('.',',')} %`;
export const PROMISE={logi:`charges plus basses de ${pct(.03)} des recettes`,tube:`${pct(.08)} de clients en plus`,btp:`${pct(.25)} rendus sur les travaux payés par le QG`,saas:`robots ${pct(.1)} plus rapides`,bakery:`${pct(.05)} de plus par vente`};
// One line for a business served by k, with the share of its need that is covered.
export function effect(k,cov){const D=AID[k];if(D.works)return cov?PROMISE.btp:'plus de travaux cette année : la capacité est épuisée';return D.save?`Achats et livraisons réduits de ${pct(D.save*cov)} des recettes`:D.dem?`${pct(D.dem*cov)} de clients en plus`:D.spd?`Robots ${pct(D.spd*cov)} plus rapides`:`${pct(D.sale*cov)} de plus par vente`;}

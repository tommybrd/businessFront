// « Trajectoire »: the life of each business, from the workshop to the unicorn, or down to its closing. Pure rules, no DOM and no storage:
// holding.js keeps one record per business (`h.path[id]`), moves the money and passes the months; hq-path.js draws the panel.
//  - Its offer (menu, software, rooms…) gets old. An old offer loses customers; renewing it costs a share of the yearly sales, without limit.
//  - Its pace: consolidating keeps the money, accelerating buys customers month after month and costs more than the business earns.
//  - Raising money sells 10 % against a promise: twice the sales within two years. A broken promise weighs on its value for two years.
//  - What it cannot pay for good is a crisis: the HQ bails it out, it shrinks, or it closes. The player is always warned before.
// A month is a day of play. Everything is bounded: customers bought (PUSH), what an old offer can lose, and the sales a trade can reach (cap).
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,Number.isFinite(v)?v:a)),pos=v=>Number.isFinite(v)&&v>0?v:0;
// g: best growth in a year; f: how fast the offer gets old; cap: the most it can sell in a year; k: what a very large one is worth for 1 $ of
// yearly sales; what: the offer; old: what customers say of an old one; mood: the temper of the trade.
export const TR={saas:{g:1.7,f:1.5,cap:900e6,k:5,what:'Le logiciel',old:'Logiciel vieillissant',mood:'très rapide, fragile'},tube:{g:1.9,f:2,cap:600e6,k:4,what:'Les formats',old:'Toujours les mêmes vidéos',mood:'très rapide, très fragile'},
 arcade:{g:.9,f:1,cap:1.5e9,k:2.2,what:'La carte',old:'Toujours la même carte',mood:'rapide'},camping:{g:.6,f:.6,cap:800e6,k:2.6,what:'Les équipements',old:'Équipements démodés',mood:'posée, solide'},
 logi:{g:.8,f:.7,cap:1.6e9,k:1.8,what:'La flotte',old:'Camions d’un autre âge',mood:'régulière'},bakery:{g:.7,f:.9,cap:700e6,k:2.2,what:'Les recettes',old:'Rien de nouveau en vitrine',mood:'régulière'},
 hotel:{g:.5,f:.5,cap:1.2e9,k:3,what:'Les chambres',old:'Chambres démodées',mood:'lente, très solide'},gym:{g:.7,f:1,cap:700e6,k:2.4,what:'Les machines',old:'Machines dépassées',mood:'régulière'},btp:{g:.6,f:.6,cap:1.4e9,k:1.6,what:'Les méthodes',old:'Méthodes d’un autre temps',mood:'lente, solide'}};
export const STAGES=[{i:'🛠️',n:'Atelier',at:0,d:'Ce qui vous freine : vos bras. Embauchez des robots et montez vos machines.'},{i:'🏢',n:'PME',at:1e6,d:'Ce qui vous freine : l’équipe. Renforcez-la et nommez un comex.'},
 {i:'🏙️',n:'Groupe',at:50e6,d:'Ce qui vous freine : la trésorerie. Grandir coûte avant de rapporter.'},{i:'🦄',n:'Licorne',at:1e9,d:'Ce qui vous freine : la nouveauté. À cette taille, tout le monde vous copie.'}];
export const stageOf=v=>STAGES.reduce((a,S,i)=>v>=S.at?i:a,0);
export const NEW=.35,OLD=.65,ACC=.34,PUSH=8,LOW=.3,RAISE=.1,PROM={mult:2,months:24},LOST=24,DEBT=1.5,WAIT=3,SELL=.12;
export const fresh=()=>({m:0,mode:0,age:0,gen:1,push:1,prom:null,lost:0,crisis:0,bad:0,calm:0,ref:null,last:null,h:[],hs:1,say:'',wipe:0});
export function fixPath(p){p=p&&typeof p==='object'&&!Array.isArray(p)?p:{};for(const [id,c0] of Object.entries(p)){if(!c0||typeof c0!=='object'){delete p[id];continue;}const d=fresh(),c=c0;for(const k of Object.keys(d))if(c[k]===undefined)c[k]=d[k];
  c.m=Math.max(0,c.m|0);c.mode=c.mode?1:0;c.age=clamp(c.age);c.gen=Math.max(1,c.gen|0);c.push=clamp(c.push,LOW,PUSH);for(const k of ['lost','crisis','bad','calm','wipe'])c[k]=Math.max(0,c[k]|0);c.hs=Math.max(1,c.hs|0);
  if(!(c.prom?.R>0&&Number.isFinite(c.prom.by)))c.prom=null;if(!(c.ref?.R>0&&c.ref.push>0))c.ref=null;if(!Number.isFinite(c.last))c.last=null;c.h=(Array.isArray(c.h)?c.h:[]).filter(v=>Number.isFinite(v)&&v>=0);if(typeof c.say!=='string')c.say='';}
 return p;}
// ---- Reading. R: the sales of a year at today's pace, network included.
export const ageState=a=>a<NEW?0:a<OLD?1:2;
// What the age of the offer leaves of the usual demand.
export const appeal=a=>a<NEW?1:a<OLD?1-.08*(a-NEW)/(OLD-NEW):.92-.22*(a-OLD)/(1-OLD);
export const demand=p=>p?Math.round(p.push*appeal(p.age)*(p.crisis?.85:1)*1000)/1000:1;
// Growth of the customers in a year with today's choices. `follow`: how much of the customers bought last time became sales.
export const follow=(p,R)=>{const f=p.ref;if(!f||p.push/f.push<1.02)return 1;return clamp((R/f.R-1)/(p.push/f.push-1),.15,1);};
export function growth(p,kind,R){const T=TR[kind],q=1-.9*p.age**1.5,room=Math.max(0,1-R/T.cap),drop=p.age>OLD?(p.age-OLD)*1.4:0;
 return (p.mode?T.g*q*room*(p.lost?.6:1)*(p.last??1):p.push<1?.32*T.g*q:0)-drop;}
// What the head office takes on each sale once the business is large, and what accelerating costs, as shares of the sales.
export const siege=R=>clamp(.025*Math.log10(Math.max(1,pos(R)/1e6)),0,.08);
export const cost=p=>p?.mode?ACC:0;
// What a business is worth, against the usual price of its trade (`base`: value for 1 $ of yearly sales): a large one is worth more, an old offer or a broken promise less.
export const worth=(p,kind,R,base)=>{const T=TR[kind],t=clamp(Math.log10(Math.max(1,pos(R)/1e6))/3);return Math.max(1,T.k/Math.max(.01,base))**t*(p?(p.age>OLD?1-.3*(p.age-OLD)/(1-OLD):1)*(p.lost?.7:1):1);};
export const renewCost=R=>Math.round((.12*pos(R)+1000)/10)*10;
// ---- A month goes by. R: yearly sales; month: sales of the month; owed: what it still cannot pay; value: today's. Returns what happened.
export function month(p,kind,{R,month:rev=0,owed=0,value=0}){const T=TR[kind],out=[],was=stageOf(p.h.at(-1)??value);p.m++;if(p.lost)p.lost--;if(p.calm)p.calm--;
 const old=ageState(p.age);p.age=clamp(p.age+.014*T.f*(1+.25*stageOf(value)));if(ageState(p.age)>old)out.push(p.age>=OLD?'old':'mid');
 // Every quarter, what was bought is compared with what was sold: a business that cannot serve more people stops attracting them.
 if(p.mode){if(!p.ref)p.ref={push:p.push,R:Math.max(1,R),at:p.m};else if(p.m-p.ref.at>=3){p.last=follow(p,R);p.ref={push:p.push,R:Math.max(1,R),at:p.m};if(p.last<.4)out.push('full');}}else{p.ref=null;p.last=null;}
 p.push=clamp(p.push*(1+clamp(growth(p,kind,R),-.6,2.5))**(1/12),LOW,p.mode?PUSH:Math.max(1,p.push));
 if(p.prom){if(R>=p.prom.R){out.push('kept');p.prom=null;p.lost=0;}else if(p.m>=p.prom.by){out.push('broken');p.prom=null;p.lost=LOST;}}
 // Two months in a row with more than a month and a half of sales unpaid: a crisis. Unanswered for three months, the business shrinks by itself.
 p.bad=owed>Math.max(500,DEBT*pos(rev))&&!p.calm?p.bad+1:0;
 if(p.crisis){p.crisis++;if(p.bad===0&&!p.calm&&owed<1){p.crisis=0;out.push('saved');}else if(p.crisis>WAIT){cut(p);out.push('cut');}}else if(p.bad>=2){p.crisis=1;p.mode=0;out.push('crisis');}
 if(p.m%p.hs===0){p.h.push(Math.round(pos(value)));if(p.h.length>96){p.h=p.h.filter((_,i)=>i%2===1);p.hs*=2;}}
 const now=stageOf(value);if(now>was)out.push('up');else if(now<was)out.push('down');return out;}
// ---- The decisions (the money is moved by holding.js) ----
export const setMode=(p,m)=>{if(p.crisis||p.mode===(m?1:0))return false;p.mode=m?1:0;p.ref=null;p.last=null;return true;};
export const renew=p=>{p.age=0;p.gen++;};
export const canRaise=(p,value,room)=>value>=STAGES[1].at&&!p.prom&&!p.lost&&!p.crisis&&room>=RAISE-1e-9;
export const raise=(p,R)=>{p.prom={R:Math.round(PROM.mult*Math.max(1,R)),by:p.m+PROM.months};};
export const saved=p=>{p.crisis=0;p.bad=0;p.calm=3;p.mode=0;};
export function cut(p){p.push=clamp(p.push*.6,LOW,PUSH);p.age=Math.min(p.age,.4);p.lost=0;p.prom=null;p.wipe=1;saved(p);}
export const saveCost=(owed,R)=>Math.round((pos(owed)+pos(R)/12)/10)*10;
// ---- What the page of the business receives (`s.path`): its offer when it gets old, and its crisis.
export const viewFor=(p,kind)=>p&&(p.age>=OLD||p.crisis)?{what:TR[kind].what,t:TR[kind].old,old:p.age>=OLD?1:0,k:Math.round(clamp((p.age-OLD)/(1-OLD))*100)/100,cr:p.crisis?1:0}:null;
// The line at the bottom of the game: a crisis always shows, an old offer shows now and then, between the usual advice.
export const hintOf=(s,h)=>{const p=s.path;if(!p)return h;if(p.cr)return '🚨 Les dettes s’accumulent : au 🏛️ QG, ouvrez 📈 Trajectoire pour décider';return p.old&&(!h||(s.t??0)%45<9)?`✨ ${p.what} : c’est dépassé, des clients partent. Renouvellement au 🏛️ QG, dans 📈 Trajectoire`:h;};
export const SAY={mid:T=>`${T.what} : les concurrents rattrapent.`,old:T=>`${T.what} : c’est dépassé, des clients partent.`,full:()=>'Les ventes ne suivent plus : agrandissez avant d’attirer plus de monde.',kept:()=>'Promesse tenue : les investisseurs sont prêts à remettre.',broken:()=>'Promesse non tenue : pendant deux ans, valeur et croissance en souffrent.',
 crisis:()=>'🚨 Elle ne peut plus payer.',saved:()=>'Les dettes sont payées : la crise est passée.',cut:()=>'Sans réponse, elle a réduit sa taille pour survivre.',up:(T,v)=>v>=1e9?'🦄 Licorne ! Elle vaut plus d’un milliard.':`${STAGES[stageOf(v)].i} Vous voilà ${STAGES[stageOf(v)].n==='Groupe'?'un groupe':'une PME'}.`,down:(T,v)=>`Elle redescend : ${STAGES[stageOf(v)].n}.`};

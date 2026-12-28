// Jobs in space: the shared "who does what, where" of the hands-on businesses (HotelFront, CaféFront, GymFront, BuildFront). A job is a task at a
// place ({m: mission, x, z, w: work left, item?: what to bring from its source}). Robots pick the best job of their mission (any job when
// autonomous), fetch what it needs, walk there and do it; the director does it by standing there. A source marked `one` gives what is really
// waiting there (a dough, a tray): never more than there are jobs for it. Each business decides which jobs exist and
// what finishing one does: nothing here knows about hotels or ovens. Pure JSON state (s.jobs, s.helpers, s.player), no DOM.
import {track} from './idle.js';
import {makeCrew,speedOf,teamSpeed,DAY,LOAD_WINDOW,PLAYER_WORK,popup} from './biz-core.js';
export const REACH=1.55,CARRY=3;
const walkOf=h=>Math.min(12,3.6*(1+.08*h.vit));
export function makeWorkers({missions,dock,sources={},mult=()=>1,done,ok=()=>true,way=null}){
 const ids=missions.filter(m=>m.id!=='rest').map(m=>m.id),stations=Object.fromEntries(ids.map(id=>[id,{x:dock[0],z:dock[1]}]));
 const waiting=(s,m)=>{let n=0;for(const j of s.jobs)if(j.m===m&&ok(s,j))n++;return n;};
 const pressure=(s,m)=>Math.min(1.2,waiting(s,m)/4);
 const mostNeeded=(s,h)=>{let best=ids[0],bv=-1;for(const m of ids){const v=(waiting(s,m)+.1)/(1+s.helpers.filter(o=>o!==h&&o.loop===m&&!o.autoMode).length);if(v>bv){bv=v;best=m;}}return best;};
 const crew=makeCrew({missions,stations,dock,work:()=>0,backlog:waiting,pressure,mostNeeded});
 // A new robot is autonomous: it takes whatever job matters most. A fixed mission remains a choice in the team panel.
 const hire0=crew.hire;crew.hire=(s,loop)=>{const okk=hire0(s,loop);if(okk){const h=s.helpers[s.helpers.length-1];h.autoMode=!loop;h.job=null;}return okk;};
 crew.manage=(s,a,k,n)=>{if(a==='hire'&&typeof k==='string'&&k.split(':')[0]==='robot')return crew.hire(s,k.split(':')[1]);if(a==='fire'&&k==='helper')return crew.fire(s,Number(n));if(a==='upgrade'&&k==='vit')return crew.upgrade(s,k,Number(n));return false;};
 const add=(s,j)=>{const o={id:s.nextId++,by:null,t:0,pri:1,w:4,...j};o.w0=o.w;s.jobs.push(o);flow(s,o.m).i++;return o;};
 // What came in and was done over the last day or so, per mission: the figures of the diagnostic.
 const flow=(s,m)=>((s.flow??={})[m]??={i:0,o:0});
 const drop=(s,f)=>{s.jobs=s.jobs.filter(j=>!f(j));};
 const has=(s,f)=>s.jobs.some(f);
 function finish(s,j,by){const i=s.jobs.indexOf(j);if(i<0)return;s.jobs.splice(i,1);flow(s,j.m).o++;done(s,j,by);}
 function choose(s,h){let best=null,bv=-1e9;for(const j of s.jobs){if(j.by||!ok(s,j)||(!h.autoMode&&j.m!==h.loop))continue;const src=j.item?sources[j.item]:null,d=src?Math.hypot(src.x-h.x,src.z-h.z)+Math.hypot(src.x-j.x,src.z-j.z):Math.hypot(j.x-h.x,j.z-h.z),v=j.pri*12+Math.min(20,j.t*.4)-d*.5;if(v>bv){bv=v;best=j;}}return best;}
 // `way` gives the next corner to walk to, and at what speed when something carries them (a lift).
 function go(h,x,z,dt,s){if(way&&Math.hypot(x-h.x,z-h.z)>.15){const q=way(h.x,h.z,x,z,s);if(q){walk(h,q[0],q[1],dt,q[2]);return false;}}return walk(h,x,z,dt);}
 function walk(h,x,z,dt,v=0){const dx=x-h.x,dz=z-h.z,d=Math.hypot(dx,dz);if(d<.15){h.moving=false;return true;}const st=Math.min(d,Math.max(v,walkOf(h))*dt);h.x+=dx/d*st;h.z+=dz/d*st;h.heading=Math.atan2(dx,dz);h.moving=true;return false;}
 function step(s,real){const dt=real*teamSpeed(s);for(const j of s.jobs)j.t+=real;{const k=Math.exp(-real/DAY);for(const m of ids){const f=flow(s,m);f.i*=k;f.o*=k;}}let idle=0;for(const j of s.jobs)if(j.by&&j.by!=='me'&&!s.helpers.some(h=>h.id===j.by))j.by=null;
  for(const h of s.helpers){let busy=0;if(h.loop==='rest'){if(h.job){const j=s.jobs.find(x=>x.id===h.job);if(j&&j.by===h.id)j.by=null;h.job=null;h.carry=null;}h.moving=false;h.load=null;continue;}
   let j=h.job?s.jobs.find(x=>x.id===h.job):null;if(j&&(j.by!==h.id||!ok(s,j))){if(j.by===h.id)j.by=null;j=null;}if(!j){h.job=null;h.carry=null;j=choose(s,h);if(j){j.by=h.id;h.job=j.id;if(h.autoMode)h.loop=j.m;}}
   if(j){busy=1;const src=j.item?sources[j.item]:null;if(src&&h.carry!==src.icon){if(go(h,src.x+((h.id%3)-1)*.5,src.z+.8,dt,s))h.carry=src.icon;}
    else if(go(h,j.x+((h.id%3)-1)*.25,j.z,dt,s)){j.w-=speedOf(h)*mult(s,j.m,j)*dt;if(j.w<=0){h.job=null;h.carry=null;finish(s,j,h);}}}
   else{const k=idle++;go(h,dock[0]+((k%6)-2.5)*.85,dock[1]+Math.floor(k/6)*.8,dt,s);}
   const l=h.load??.5;h.load=l+(busy-l)*(1-Math.exp(-dt/LOAD_WINDOW));track(h,busy,dt);h.at=h.loop;}}
 // The director: picks what a source gives by standing next to it (three at a time), and does the nearest job within reach. What they already
 // hold is kept while it is of use right here, and hands full of something that comes from no source (a hot tray) stay full until it is put down.
 function player(s,dt){const p=s.player;p.working=null;const near=j=>Math.hypot(p.x-j.x,p.z-j.z)<REACH;if(p.carry&&!sources[p.carry.item]&&!s.jobs.some(j=>j.item===p.carry.item))p.carry=null;
  const hold=p.carry&&(!sources[p.carry.item]||s.jobs.some(j=>j.item===p.carry.item&&ok(s,j)&&near(j)));
  for(const [k,S] of Object.entries(sources)){if(!near(S)||(hold&&p.carry.item!==k))continue;const w=waitItem(s,k),q=S.one?Math.min(CARRY,w):w?CARRY:0;if(q>(p.carry?.item===k?p.carry.n:0)){p.carry={item:k,n:q,icon:S.icon};popup(s,`${S.icon} ×${q}`,p.x,p.z);break;}}
  let best=null,bd=REACH;for(const j of s.jobs){if(!ok(s,j)||(j.item&&!(p.carry?.item===j.item&&p.carry.n>0)))continue;const d=Math.hypot(p.x-j.x,p.z-j.z);if(d<bd){bd=d;best=j;}}
  if(!best)return null;p.working=best.m;best.w-=PLAYER_WORK*1.5*mult(s,best.m,best)*dt;if(best.w<=0){if(best.item&&--p.carry.n<=0)p.carry=null;finish(s,best,p);}return best;}
 const waitItem=(s,k)=>s.jobs.reduce((n,j)=>n+(j.item===k&&ok(s,j)?1:0),0);
 // A machine: `units` of work on the oldest jobs of a mission (only those `f` accepts), wherever they are, without anybody.
 function machine(s,m,units,f=null){let g=0;while(units>0&&g++<40){let j=null;for(const x of s.jobs)if(x.m===m&&ok(s,x)&&(!f||f(x))&&(!j||x.t>j.t))j=x;if(!j)return;const u=Math.min(units,j.w);j.w-=u;units-=u;if(j.w<=1e-9)finish(s,j,null);}}
 // Machines that each serve their own place: `take(j)` gives the budget ({u: units left}) that pays for a job, or nothing. Oldest jobs first.
 function spread(s,take){for(const j of [...s.jobs]){const b=take(j);if(!b||!(b.u>0)||!ok(s,j))continue;const u=Math.min(b.u,j.w);j.w-=u;b.u-=u;if(j.w<=1e-9)finish(s,j,null);}}
 function fix(s){s.jobs=Array.isArray(s.jobs)?s.jobs.filter(j=>j&&ids.includes(j.m)&&Number.isFinite(j.x)&&Number.isFinite(j.z)&&j.w>0):[];for(const j of s.jobs)j.by=null;crew.fix(s);for(const h of s.helpers){h.job=null;h.carry=null;}if(s.player.carry&&!sources[s.player.carry.item])s.player.carry=null;return s;}
 return {crew,add,drop,has,step,player,machine,spread,fix,waiting,pressure,flow,missions};}
// Milestones that lead the first hours: one at a time, each with a reward. list: [{t: text, n: target, v(s): progress, r: reward €}].
export const makeGoals=list=>({step(s){const g=list[s.goal|0];if(g&&g.v(s)>=g.n){s.money+=g.r;s.goal=(s.goal|0)+1;popup(s,`🎯 Objectif atteint : +${g.r} €`,s.player.x,s.player.z,'money');}},
 text(s){const g=list[s.goal|0];return g?`🎯 ${g.t}${g.n>1?` (${Math.min(g.n,Math.floor(g.v(s)))}/${g.n})`:''} · +${g.r} €`:'';},list});
// Saves of the first version of these businesses (a plain line of stations): the cash, the day, the robots, the reputation and the accounts are
// kept, and everything that was spent on levels, services and contracts is paid back.
const OLD={logi:{mkt:[150,1.5],racks:[120,1.5],wms:[160,1.5],fleet:[200,1.55],scan:[140,1.5],eco:[130,1.5]},bakery:{mkt:[120,1.5],oven:[150,1.5],flour:[120,1.5],coffee:[140,1.5],pastry:[160,1.55],terrace:[180,1.55]},
 hotel:{mkt:[150,1.5],beds:[150,1.5],rooms:[220,1.55],pms:[160,1.5],laundry:[150,1.5],breakfast:[140,1.5]},gym:{mkt:[150,1.5],weights:[160,1.5],cardio:[150,1.5],classes:[170,1.55],app:[140,1.5],lockers:[120,1.5]},
 btp:{mkt:[180,1.5],crane:[220,1.55],tools:[180,1.5],bim:[200,1.5],norms:[200,1.55],prefab:[240,1.55]}};
const LINE={queue:[200,1.5],m0:[240,1.5],m1:[300,1.5],m2:[360,1.5],m3:[420,1.5],mCare:[220,1.5]};
const OPTIONS={express:900,cold:1600,track:700,market:800,temp:500,carrier:1000,lunch:900,deliver:1300,brunch:1700,apps:600,miller:700,offices:1200,spa:1800,resto:1500,seminar:1200,ota:700,tour:1000,wash:600,h24:1500,coach:1200,pool:2500,corp:900,pass:700,nutri:600,reno:1500,public:2200,design:1300,rent:800,sub:900,promo:1500};
export function migrate(raw,kind){if(!raw||typeof raw!=='object'||raw.schema===2)return raw;let back=0;const T={...OLD[kind],...LINE};
 for(const [k,n] of Object.entries(raw.levels??{}))if(T[k])for(let i=0;i<Math.min(300,n|0);i++)back+=Math.round(T[k][0]*T[k][1]**i/5)*5;
 for(const k of [...Object.keys(raw.modules??{}),...Object.keys(raw.partners??{})])back+=OPTIONS[k]??0;
 const {money,day,clock,helpers,rep,fin,proc,share,bankMoved,nextId}=raw;const team=Array.isArray(helpers)?helpers.filter(h=>h&&typeof h==='object').map(h=>({...h,autoMode:h.loop!=='rest'})):[];return {money:(Number.isFinite(money)?money:80)+back,day,clock,helpers:team,rep,fin,proc,share,bankMoved,nextId,schema:2,refund:back};}

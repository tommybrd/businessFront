// What the hands-on businesses share besides the jobs (biz-jobs.js): the start state, the levels and one-off options they buy, the network of
// identical sites, public reviews and the reputation they make, daily contracts, and saves (including those of the first, simpler version).
import {DAY,clamp,cost,earn,popup} from './biz-core.js';
import {migrate} from './biz-jobs.js';
import {money as fmtM} from './money.js';
export const REVCAP=1e9;
export const baseState=(money,x,z)=>({schema:2,money,day:1,clock:0,report:0,t:0,player:{x,z,heading:0,moving:false,working:null,carry:null},helpers:[],nextId:1,popups:[],jobs:[],levels:{},modules:{},
 rep:3,reviews:[],goal:0,served:0,event:null,lastDay:null,today:{revenue:0,served:0,lost:0,bills:0,fees:0}});
// The network: other sites run exactly like this one. Each level opens more of them; what is sold (and spent) here counts for all.
export const sites=s=>1.35**(s.levels.net|0),siteCount=s=>Math.max(1,Math.round(sites(s)));
export const netLevel=(name,icon,what,base=25000)=>({name,icon,group:'Réseau',desc:`Ouvre d’autres ${what} qui copient vos réglages : ventes et achats ×1,35 par niveau. Demande une réputation d’au moins ★ 3,8`,base,growth:1.9,block:s=>s.rep>=3.8?'':'★ 3,8 requis'});
export function makeShop(LEVELS,OPTIONS={}){const n=(s,k)=>s.levels[k]|0,has=(s,k)=>!!s.modules[k];
 const price=(k,L)=>cost(LEVELS[k].base,LEVELS[k].growth,L);
 function list(s){const out=[];for(const [id,L] of Object.entries(LEVELS)){const k=n(s,id),top=L.max!=null&&k>=L.max,why=top?'Max':L.block?.(s)||'',p=why?null:price(id,k);
   out.push({id,group:L.group,name:L.name,icon:L.icon,desc:L.desc,level:k,max:L.max,price:p,why,afford:p!=null&&s.money>=p,priceAt:why?null:j=>L.max!=null&&k+j>=L.max?null:price(id,k+j)});}
  for(const [id,O] of Object.entries(OPTIONS)){const own=has(s,id);out.push({id:'mod:'+id,group:O.group??(O.fee?'Contrats':'Services'),name:O.name,icon:O.icon,desc:O.desc+(O.fee?` · ${O.fee} $ par jour`:''),level:own?1:0,max:1,price:own?null:O.price,why:own?'En place':'',afford:!own&&s.money>=O.price,owned:own,cancel:own&&O.fee?'stop:'+id:null});}
  const order=[...new Set(out.map(u=>u.group))];return out.sort((a,b)=>order.indexOf(a.group)-order.indexOf(b.group));}
 function buy(s,id){if(id.startsWith('stop:')){const k=id.slice(5);if(!has(s,k))return false;delete s.modules[k];popup(s,`${OPTIONS[k].icon} Contrat résilié`,s.player.x,s.player.z,'bad');return true;}
  const u=list(s).find(x=>x.id===id);if(!u||u.price==null||s.money<u.price)return false;s.money-=u.price;if(id.startsWith('mod:'))s.modules[id.slice(4)]=true;else s.levels[id]=n(s,id)+1;popup(s,`${u.icon} ${u.name}`,s.player.x,s.player.z,'info');return true;}
 const fees=(s,dt)=>{for(const [k,O] of Object.entries(OPTIONS))if(O.fee&&has(s,k))pay(s,O.fee*(s.proc?.services??1)*dt/DAY,'fees');};
 const fix=s=>{const L={};for(const k of Object.keys(LEVELS))L[k]=clamp(s.levels?.[k]|0,0,LEVELS[k].max??999);s.levels=L;const m={};for(const k of Object.keys(OPTIONS))if(s.modules?.[k])m[k]=true;s.modules=m;return s;};
 return {n,has,list,buy,fees,fix,LEVELS,OPTIONS};}
// Money in: `v` $ sold on this site, times the network, under the daily ceiling. Money out: bills never take the cash below zero.
export function sell(s,v,x,z,label=''){const got=earn(s,v*sites(s),REVCAP);s.money+=got;s.today.revenue+=got;if(x!=null)popup(s,`+${fmtM(got)}${label?' '+label:''}`,x,z,'money');return got;}
export function pay(s,v,what='bills'){const f=Math.min(Math.max(0,s.money),v);s.money-=f;s.today[what]=(s.today[what]??0)+f;return f;}
// A public review: r stars (1..5) and why. The reputation follows the reviews; the last ones are kept for the panel.
export function review(s,who,r,txt,weight=.05){r=clamp(r,1,5);s.rep=clamp(s.rep+(r-s.rep)*weight,1,5);s.reviews.unshift({who,r:Math.round(r*10)/10,txt,day:s.day});if(s.reviews.length>14)s.reviews.length=14;s.today.stars=(s.today.stars??0)+r;s.today.notes=(s.today.notes??0)+1;}
export const starsOf=r=>'★ '+r.toFixed(1).replace('.',',');
export const reviewRows=s=>s.reviews.length?s.reviews.map(v=>({icon:v.who,name:starsOf(v.r),sub:`${v.txt} · jour ${v.day}`,tone:v.r>=4?'ok':v.r>=2.8?'warn':'bad'})):[{icon:'💬',name:'Aucun avis pour l’instant',sub:'Chaque client laisse une note avec sa raison.'}];
// What people complain about most in the last reviews: the first thing to fix.
export function complaint(s){const c={};for(const v of s.reviews)if(v.r<3.6)c[v.txt]=(c[v.txt]??0)+1;const b=Object.entries(c).sort((a,b)=>b[1]-a[1])[0];return b&&b[1]>=2?b[0]:'';}
export function closeDay(s,extra={}){const T=s.today,r=v=>Math.round(v??0),L={day:s.day,revenue:r(T.revenue),served:r(T.served),lost:r(T.lost),bills:r(T.bills),fees:r(T.fees),sat:r(T.sat),rep:+s.rep.toFixed(2),stars:T.notes?+(T.stars/T.notes).toFixed(1):null,...extra};
 s.today={revenue:0,served:0,lost:0,bills:0,fees:0};return L;}
export function loadBase(raw,kind,create,shop){const d=create();if(!raw||typeof raw!=='object')return d;raw=migrate(raw,kind);const s={...d};for(const [k,v] of Object.entries(raw))if(v!==undefined)s[k]=v;
 s.schema=2;s.player={...d.player,...(raw.player??{})};s.today={...d.today,...(raw.today??{})};for(const k of ['money','day','clock','t','rep','served','goal','report'])if(!Number.isFinite(s[k]))s[k]=d[k];
 s.rep=clamp(s.rep,1,5);for(const k of ['helpers','reviews'])if(!Array.isArray(s[k]))s[k]=[];s.helpers=s.helpers.filter(h=>h&&typeof h==='object');s.popups=[];shop.fix(s);
 let top=s.nextId|0;for(const v of Object.values(s))if(Array.isArray(v))for(const o of v)if(o&&Number.isFinite(o.id))top=Math.max(top,o.id+1);s.nextId=Math.max(1,top);return s;}
export const refundHint=s=>s.refund>0&&s.t<45?`🔄 Nouvelle version : vos anciens équipements ont été remboursés (+${fmtM(s.refund)}). À vous de réinvestir !`:'';
export const pct=v=>Math.round(v*100)+' %';

// Events announced two days ahead, so that there is time to get ready. EV: {id:{name,icon,days,txt}}.
export function planEvents(s,EV,chance=.6){const d=s.day+1,ids=Object.keys(EV);if(s.event&&s.event.until<d)s.event=null;
 if(s.next&&s.next.day<=d){const e=EV[s.next.k];s.event={k:s.next.k,until:d+(e.days??1)-1};s.next=null;popup(s,`${e.icon} ${e.name}`,s.player.x,s.player.z,'money');}
 if(!s.next&&!s.event&&Math.random()<chance)s.next={k:ids[Math.floor(Math.random()*ids.length)],day:d+2};}
export const fixEvents=(s,EV)=>{if(!EV[s.event?.k])s.event=null;if(!EV[s.next?.k])s.next=null;return s;};
export const eventRows=(s,EV)=>[...(s.event?[{icon:EV[s.event.k].icon,name:`Aujourd’hui : ${EV[s.event.k].name}`,sub:EV[s.event.k].txt,tone:'ok'}]:[]),...(s.next?[{icon:EV[s.next.k].icon,name:`${s.next.day-s.day<=1?'Demain':'Dans '+(s.next.day-s.day)+' jours'} : ${EV[s.next.k].name}`,sub:EV[s.next.k].txt,tone:'warn'}]:[])];
// The diagnostic of a business of jobs: for every mission what comes in, what gets done and what waits. machines: {mission: rate per second}.
export function jobRows(s,W,notes,machines={}){return W.missions.filter(m=>m.id!=='rest').map(m=>{const n=W.waiting(s,m.id),f=W.flow(s,m.id),ratio=Math.min(1.2,n/6+(f.i>4&&f.o<f.i*.7?.4:0)),fixed=s.helpers.filter(h=>h.loop===m.id&&!h.autoMode).length;
 return {id:m.id,icon:m.icon,label:m.label,value:`${n} en attente`,ratio,status:ratio>=1?'bad':ratio>=.6?'warn':'ok',note:`Sur un jour : ${Math.round(f.i)} à faire, ${Math.round(f.o)} faites${fixed?` · 🤖 ${fixed} dédié(s)`:''}${machines[m.id]>0?` · ⚙️ machine ${machines[m.id].toFixed(1)}/s`:''}. ${notes[m.id]??''}`};});}
export function diagnose(s,rows,summary,extra=''){const w=rows.slice().sort((a,b)=>b.ratio-a.ratio)[0],c=complaint(s);return {rows,summary,list:[],headline:w.ratio>=.6?`Goulot : ${w.icon} ${w.label} (${w.value})`:extra||(c?`Les clients se plaignent surtout : ${c}`:'Tout tourne bien.')};}
// A machine works alone; each level adds a little more than the last.
export const machineRate=L=>L>0?.6*L*1.035**L:0;
export const reportOf=(s,unit)=>s.lastDay?[['Recettes',fmtM(s.lastDay.revenue)],[unit,String(s.lastDay.served)],...(s.lastDay.lost>0?[['Clients perdus',String(s.lastDay.lost)]]:[]),...(s.lastDay.bills>0?[['Achats',fmtM(s.lastDay.bills)]]:[]),...(s.lastDay.fees>0?[['Contrats',fmtM(s.lastDay.fees)]]:[]),...(s.lastDay.stars!=null?[['Note moyenne du jour','★ '+s.lastDay.stars]]:[]),...(s.lastDay.sat>0?[['Marché saturé (manque à gagner)','−'+fmtM(s.lastDay.sat)]]:[])]:[];

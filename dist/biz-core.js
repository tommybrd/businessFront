// Shared rules of the desk businesses (SaaS, YouTuber): a day clock, a walking director, and a crew of robots that each work at one station.
// Pure JSON state, no DOM, no Three: a business engine gives `makeCrew` its stations and queues and gets hiring, upgrades, missions,
// automation levels and the workload gauge back. (A game also gives pressure(s,loop): how urgently a station needs hands, about 0..1.) The robots follow the same rules as BurgerFront's and CampingFront's (speed level,
// automation level 1 "Programmé" / 2 "Polyvalent" / 3 "Autonome", 40 % refund, no limit on the team).
import {track} from './idle.js';
export const DAY=90,WALK=3.4,PLAYER_SPEED=4.4,PLAYER_WORK=1.6,PAD=1.5,LOAD_WINDOW=60;
export const HIRE={base:200,growth:1.22,refund:.4};
export const UPG={vit:{base:150,growth:1.5,max:Infinity},auto:[500,1500]};
export const AUTO_NAMES=['','Programmé','Polyvalent','Autonome'];
export const speedOf=h=>1+.3*h.vit;
// What the committee of the business brings (s.gov, set by holding.js, rules in board.js): faster robots, better reviews, more spent on each sale (see earn).
export const teamSpeed=s=>s.gov?.spd??1,careOf=s=>s.gov?.qual??0;
export const near=(a,b,r)=>Math.hypot(a.x-b[0],a.z-b[1])<=r;
export function popup(s,text,x,z,kind='info'){s.popups.push({id:s.nextId++,text,x,z,kind,t:0});if(s.popups.length>10)s.popups.shift();}
// The walking director (the player): moves in the room, and works by standing on a station's pad.
export function movePlayer(s,dt,input,bounds){dt/=s.pace||1;const p=s.player,len=Math.hypot(input.x,input.z);p.moving=len>.05;
 if(p.moving){const k=Math.min(1,len),vx=input.x/len*PLAYER_SPEED*k,vz=input.z/len*PLAYER_SPEED*k;p.x=Math.max(bounds.x0,Math.min(bounds.x1,p.x+vx*dt));p.z=Math.max(bounds.z0,Math.min(bounds.z1,p.z+vz*dt));p.heading=Math.atan2(vx,vz);}}
export function playerWork(s,dt,stations,work){const p=s.player;p.working=null;for(const [id,S] of Object.entries(stations)){if(!near(p,[S.x,S.z+PAD*.5],PAD))continue;const used=work(s,id,PLAYER_WORK*dt);if(used>0){p.working=id;return;}}}
// A crew bound to one business. `game` gives: missions [{id,label,icon,needs?}], stations {id:{x,z}}, dock [x,z], work(s,loop,units)→units used,
// backlog(s,loop)→units waiting, pressure(s,loop)→urgency, mostNeeded(s,h)→loop id, and `unlocked(s,m)` (optional) telling whether a mission is available.
export function makeCrew(game){
 const avail=(s,m)=>m.id==='rest'||!game.unlocked||game.unlocked(s,m);
 const missionsOf=s=>game.missions.filter(m=>m.id!=='rest'&&(!game.unlocked||game.unlocked(s,m)));
 const AUTO_MISSION={id:'auto',label:'Autonome : le poste où ça manque',icon:'🧠'};
 const missionsFor=(s,h)=>[...(h.auto>=3?[AUTO_MISSION]:[]),...game.missions.filter(m=>avail(s,m))];
 const hirePrice=s=>Math.round(HIRE.base*HIRE.growth**s.helpers.length);
 const hireBlock=s=>missionsOf(s).length?'':'aucun poste ouvert';
 function helper(s,loop,name){const [x,z]=game.dock;return {id:s.nextId++,robot:true,name,loop,vit:0,auto:UPG.auto.length+1,autoMode:false,paid:0,x,z,heading:0,moving:false,at:loop,load:null,rethink:0};}
 function hire(s,loop){if(hireBlock(s))return false;const price=hirePrice(s);if(s.money<price)return false;const m=missionsOf(s);if(!m.some(x=>x.id===loop))loop=game.mostNeeded(s,null)??m[0].id;
  s.money-=price;const h=helper(s,loop,'Robot '+(s.helpers.length+1));h.paid=price;s.helpers.push(h);popup(s,'🤖 en service',h.x,h.z,'info');return true;}
 function fire(s,id){const i=s.helpers.findIndex(h=>h.id===id);if(i<0)return false;s.money+=Math.round(s.helpers[i].paid*HIRE.refund);s.helpers.splice(i,1);return true;}
 const upgradePrice=(s,what,id)=>{const h=s.helpers.find(x=>x.id===id);if(!h)return null;if(what==='vit')return h.vit>=UPG.vit.max?null:Math.round(UPG.vit.base*UPG.vit.growth**h.vit);
  if(what==='auto')return h.auto>UPG.auto.length?null:UPG.auto[h.auto-1];return null;};
 const upgradeBlock=(s,what,id)=>{if(!s.helpers.some(x=>x.id===id)||!['vit','auto'].includes(what))return 'inconnu';return upgradePrice(s,what,id)==null?'niveau maximum':'';};
 function upgrade(s,what,id){if(upgradeBlock(s,what,id))return false;const p=upgradePrice(s,what,id);if(s.money<p)return false;const h=s.helpers.find(x=>x.id===id);s.money-=p;h.paid+=p;h[what]++;return true;}
 function assign(s,id,loop){const h=s.helpers.find(x=>x.id===id);if(!h)return false;const auto=loop==='auto'&&h.auto>=3;if(auto)loop=game.mostNeeded(s,h);
  if(loop!=='rest'&&!missionsOf(s).some(m=>m.id===loop))return false;h.autoMode=auto;h.loop=loop;h.at=loop;h.rethink=15;return true;}
 // One call for the game, the network and the tests: hire (k 'robot' or 'robot:loop'), fire (k 'helper', n id), upgrade (k 'vit'|'auto', n id).
 function manage(s,a,k,n){if(a==='hire'&&typeof k==='string'&&k.split(':')[0]==='robot')return hire(s,k.split(':')[1]);if(a==='fire'&&k==='helper')return fire(s,Number(n));
  if(a==='upgrade'&&(k==='vit'||k==='auto'))return upgrade(s,k,Number(n));return false;}
 // Robots walk to the station of their mission and work there. A "Polyvalent" robot (auto 2) helps the neediest station when its own has nothing waiting or is far less urgent.
 function step(s,dt){const count={};
  for(const h of s.helpers){if(h.autoMode&&(h.rethink=(h.rethink??0)-dt)<=0){h.rethink=15;h.loop=game.mostNeeded(s,h)??h.loop;}
   if(h.loop==='rest'){h.moving=false;h.at=null;continue;}
   let tgt=h.loop;h.at=tgt;
   const S=game.stations[tgt],i=count[tgt]=(count[tgt]??-1)+1,sx=S.x+((i%6)-2.5)*.78,sz=S.z+1.5+Math.floor(i/6)*.8,dx=sx-h.x,dz=sz-h.z,d=Math.hypot(dx,dz);
   if(d>.12){const st=Math.min(d,WALK*(1+.04*h.vit)*teamSpeed(s)*dt);h.x+=dx/d*st;h.z+=dz/d*st;h.heading=Math.atan2(dx,dz);h.moving=true;}else h.moving=false;
   const units=speedOf(h)*teamSpeed(s)*dt,used=d<=.4?game.work(s,tgt,units,h):0,busy=d<=.4?Math.min(1,used/units):.35,l=h.load??.5;h.load=l+(busy-l)*(1-Math.exp(-dt/LOAD_WINDOW));track(h,busy,dt);}}
 const workload=h=>h.loop==='rest'||h.load==null?null:h.load;
 // Saves from before a field existed get it.
 function fix(s){for(const h of s.helpers){h.vit=Math.max(0,Math.min(UPG.vit.max,h.vit|0));h.auto=UPG.auto.length+1;h.paid=h.paid>0?h.paid:0;h.x=Number.isFinite(h.x)?h.x:game.dock[0];h.z=Number.isFinite(h.z)?h.z:game.dock[1];
   if(h.loop!=='rest'&&!game.missions.some(m=>m.id===h.loop))h.loop=game.missions[0].id;h.robot=true;h.at=h.loop;}return s;}
 return {missionsFor,hirePrice,hireBlock,hire,fire,upgradePrice,upgradeBlock,upgrade,assign,manage,step,workload,fix,AUTO_MISSION};}
// The day: the clock runs, a new day starts after DAY seconds and `endDay` (the game's) closes the books and returns the report figures.
export function tickClock(s,dt,endDay){s.clock+=dt;s.report=Math.max(0,s.report-dt/(s.pace||1));if(s.clock>=DAY){s.clock-=DAY;s.lastDay=endDay(s);s.day++;s.report=9;}}
export function stepPopups(s,dt){if(!s.popups.length)return;dt/=s.pace||1;let old=false;for(const p of s.popups){p.t+=dt;if(p.t>=1.8)old=true;}if(old)s.popups=s.popups.filter(p=>p.t<1.8);}
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
// Realistic ceilings. `soft(x,C)` is x while x is small next to C, and never more than C: a market that saturates, not a wall.
export const soft=(x,C)=>x<=0||!(C>0)?x:C*x/Math.sqrt(C*C+x*x);
// What a business keeps of `amount` earned now when its market is worth at most `cap` $ a day: the day's gross takings (today.gross) go
// through `soft`, so the first million counts in full and the next ones less and less (never more than `cap` in a day). today.sat = lost.
export function earn(s,amount,cap){if(!(amount>0))return amount;amount*=s.gov?.sale??1;const T=s.today,g=T.gross??0,kept=soft(g+amount,cap)-soft(g,cap);T.gross=g+amount;T.sat=(T.sat??0)+amount-kept;return kept;}
export const cost=(base,growth,n)=>Math.round(base*growth**n/5)*5;

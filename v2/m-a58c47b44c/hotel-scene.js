// HotelFront seen from above without its roof: the lobby in front, then one row of rooms per floor, the lift on the right. Rooms are drawn from
// the state (type, renovation, dirty bed, breakdown); services bought appear on the terrace; guests carry their wish above their head.
import {num as fmtN} from './money.js';
import {COLS,GAP,LIFT,DESK,LINEN,KITCHEN,DOOR,GUESTS,TYPES,slotPos,floorsOf,officeOf,laneOf,cor} from './hotel-engine.js';
import {plant} from './models.js';
import {createCrowd,createKeyed,createMarks} from './biz-people.js';
const RUG={std:'#7fa8d8',fam:'#f2b45a',biz:'#5a7396',duo:'#e58aa8',suite:'#9a6fd0'},BED={std:'#4a90e8',fam:'#f2a33a',biz:'#34506e',duo:'#d8486a',suite:'#6d3fb0'};
export function hotelDecor(api){const {THREE,scene,camera,group:F,mat,box,cyl,ball,glow,sign,emoji}=api,crowd=createCrowd(api),keyed=createKeyed(api),marks=createMarks({THREE,scene,crowd}),L=(txt,x,y,z,bg='#26343f',w=2.6)=>{const s=sign(w*1.3,.73);s.userData.set(txt,'',{bg});s.position.set(x,y,z);scene.add(s);return s;};
 // Lobby
 box(F,26,.04,6.4,-.3,.03,5.6,'marble:#d8cdbd',false);box(F,3,.05,2.6,DOOR.x,.05,7.6,'carpet:#8c3040',false);
 box(F,3.4,1,.8,DESK.x,.5,DESK.z-.2,'#8a5a3a');box(F,3.6,.1,1,DESK.x,1.05,DESK.z-.2,'#f4e2b8');ball(F,.12,DESK.x+1.2,1.2,DESK.z-.1,'#d4b04a',.7);box(F,.5,.35,.08,DESK.x-.8,1.3,DESK.z-.3,'#1b2a33');
 box(F,2,1.8,.7,LINEN.x-.6,.9,LINEN.z-1.1,'#cfd6dc');for(let i=0;i<6;i++)box(F,.5,.16,.45,LINEN.x-1.3+(i%3)*.7,.75+Math.floor(i/3)*.6,LINEN.z-.95,['#ffffff','#bfe0f5','#f6d3d0'][i%3],false);box(F,1,.7,.7,LINEN.x+.9,.35,LINEN.z-.8,'#e8c98f');
 box(F,3.2,1,.8,KITCHEN.x,.5,KITCHEN.z-.8,'#c9ced3');box(F,3.2,.08,.9,KITCHEN.x,1.04,KITCHEN.z-.8,'#8f9aa3');cyl(F,.28,.3,KITCHEN.x-.9,1.2,KITCHEN.z-.8,'#d8392c');cyl(F,.32,.06,KITCHEN.x+.5,1.12,KITCHEN.z-.8,'#ffffff');
 box(F,2.2,.45,.9,-6,.25,4.4,'#8e5fd0');box(F,2.2,.7,.25,-6,.6,4,'#7a4cc0');cyl(F,.5,.35,-6,.2,5.7,'#8a5a3a');for(const x of [-8.3,1.2]){plant(F,x,3.9,mat,1.1);}
 box(F,23.4,.04,1.5,.4,.035,cor(0),'carpet:#8c3f50',false);
 box(F,1.7,2.4,1.3,LIFT+.9,1.2,.2,'#9aa8b1');
 // The lift shaft stretches with the building; its cabin is where the last traveller is.
 const shaft=box(scene,1.8,.04,1,LIFT,.03,0,'#b9aecb',false),shaftK=shaft.scale.z;
 L('🛎️ Accueil',DESK.x,2.1,DESK.z-.4);L('🧺 Linge',LINEN.x,2.5,LINEN.z-1.2,'#3f8fa8',2.1);L('🍽️ Cuisine',KITCHEN.x,2.1,KITCHEN.z-.8,'#b0483a',2.3);
 // Only the floors in sight are drawn: their signs come from a pool, always the same sign for the same floor nearby.
 const TAGS=16,floorTags=Array.from({length:TAGS},()=>L('',LIFT+.9,2.6,0,'#5b4a78',2.2));
 // The office of a floor: linen cupboard, trolley and its machine, one lamp per level.
 const office=(g,f,n)=>{const z=-GAP*f;box(g,1.3,1.9,1.1,-13.5,.95,z-.6,'#7a6aa0');box(g,1.1,.7,.06,-13.5,1.25,z-.03,'#efe6fb',false);for(let i=0;i<4;i++)box(g,.42,.13,.05,-13.75+(i%2)*.5,1.1+(i>>1)*.28,z,['#ffffff','#bfe0f5','#f6d3d0','#ffffff'][i],false);
  box(g,.8,.5,.55,-13.4,.45,z+.75,'#c9ced3');cyl(g,.09,.06,-13.7,.09,z+1.05,'#26343f');cyl(g,.09,.06,-13.1,.09,z+1.05,'#26343f');box(g,.7,.14,.45,-13.4,.78,z+.75,'#ffffff');for(let i=0;i<Math.min(n,5);i++)ball(g,.09,-13.95+i*.22,1.98,z-.1,'#38e07a');};
 // One room: floor, low walls, bed and what makes its kind; gold and plants with renovations.
 function build(g,i,r){const p=slotPos(i),W='#f3edf8',w=3.5,d=3;g.position.set(p.x,0,p.z);
  if(!r){box(g,w-.3,.06,d-.3,0,.05,0,'concrete:#a9a3ad',false);for(const [a,b,x,z] of [[w-.3,.08,0,-1.4],[w-.3,.08,0,1.4],[.08,d-.3,-1.6,0],[.08,d-.3,1.6,0]])box(g,a,.12,b,x,.1,z,'#8e7fae',false);return;}
  box(g,w,.06,d,0,.05,0,'wood:#b48a62',false);box(g,2.2,.03,1.5,.2,.1,.5,RUG[r.type],false);box(g,w,1.1,.12,0,.55,-d/2,W);box(g,.12,1.1,d,-w/2,.55,0,W);box(g,.12,1.1,d,w/2,.55,0,W);box(g,1.1,1.1,.12,-1.2,.55,d/2,W);box(g,1.1,1.1,.12,1.2,.55,d/2,W);
  const big=r.type==='suite'||r.type==='duo',bw=big?1.7:1.2,bx=r.type==='fam'?-.85:0,dirty=r.st!=='free'&&r.st!=='busy';
  const bed=(x,ww)=>{box(g,ww,.3,1.6,x,.22,-.6,'#a87a4a');box(g,ww,.18,1.5,x,.45,-.58,'#ffffff');box(g,ww+.1,.75,.12,x,.5,-1.36,'#8a5a3a');const b=box(g,ww*.98,.1,.95,x,.58,-.3,BED[r.type]);if(dirty){b.rotation.y=.5;b.position.z+=.35;}else box(g,ww*.7,.12,.32,x,.6,-1.1,'#ffffff');};bed(bx,bw);if(r.type==='fam'){bed(.75,.8);ball(g,.16,1.35,.25,.7,'#e8483a');}
  if(r.type==='biz'){box(g,1,.6,.5,1.15,.35,-.9,'#7a5a3a');box(g,.45,.32,.05,1.15,.85,-1,'#1b2a33',false);}if(r.type==='duo'){ball(g,.13,1.3,.75,-1.1,'#d8486a');cyl(g,.05,.6,1.3,.35,-1.1,'#3f8f4a');}
  if(r.type==='suite'){box(g,1.2,.4,.6,-1,.25,.8,'#f4c542');cyl(g,.25,.45,1.2,.3,.7,'#ffffff');cyl(g,.4,.35,1.25,.2,-.9,'#e8f4fa');}
  if(r.level>=1)plant(g,-1.45,-1.15,mat,.62);if(r.level>=3)box(g,.8,.45,.04,1,.8,-1.42,'#f4c542',false);if(r.level>=5)for(const x of [-1,1])box(g,1.1,.08,.16,x*1.2,1.13,d/2,'#f4c542',false);}
 // Terrace: what the hotel offers
 const EXTRA={pool:g=>{box(g,5,.12,6,17,.03,-1,'tile:#cdbfa6',false);box(g,3.6,.08,4.4,17,.1,-1,'water:#4aa9cf',false);for(const z of [-2.4,0])box(g,.6,.2,1.3,14.95,.2,z,'#ffffff');cyl(g,.05,1.8,14.95,.9,-1.2,'#8a5a3a');cyl(g,.9,.08,14.95,1.8,-1.2,'#e8483a');},
  spa:g=>{box(g,4,.12,4,17,.03,-8,'tile:#b9cfc6',false);cyl(g,1.2,.5,17,.3,-8,'#8a5a3a');cyl(g,1.05,.1,17,.56,-8,'#7fd8e8');for(const x of [15.6,18.4]){cyl(g,.15,.8,x,.4,-9.4,'#3f8f4a');}},
  resto:g=>{for(const [x,z] of [[9.6,6],[9.6,7.6],[11.6,6.8]]){cyl(g,.5,.08,x,.72,z,'#ffffff');cyl(g,.07,.7,x,.35,z,'#8f9aa3');for(const a of [-.75,.75])box(g,.4,.45,.4,x+a,.23,z,'#b0483a');}},
  wifi:g=>{box(g,.5,.12,.35,DESK.x-1.3,1.17,DESK.z-.4,'#1b2a33');for(const x of [-.12,.12])cyl(g,.02,.4,DESK.x-1.3+x,1.4,DESK.z-.4,'#1b2a33');},
  kiosk:g=>{for(const x of [.9,1.7])box(g,.45,1.2,.3,DESK.x+1.6+x*.8,.6,DESK.z-1.2,'#2b6fd6'),box(g,.36,.4,.05,DESK.x+1.6+x*.8,.95,DESK.z-1.03,'#bfe8ff',false);},
  cleaners:g=>{for(let k=0;k<3;k++)cyl(g,.3,.12,-9.2+k*.8,.1,7.4,'#e8eef2');},lift:g=>{box(g,1,1.7,.8,KITCHEN.x+2.4,.85,KITCHEN.z-.9,'#6f7d88');box(g,.7,.9,.05,KITCHEN.x+2.4,.95,KITCHEN.z-.48,'#38e0f0',false);},laundry:g=>{for(const x of [0,.9]){box(g,.8,1,.7,LINEN.x+2+x,.5,LINEN.z-1.2,'#f6f8fa');cyl(g,.25,.06,LINEN.x+2+x,1.03,LINEN.z-1.2,'#4a90e8');}}};
 const chain=L('',DOOR.x,3.1,8.3,'#6d3fb0',3.4);
 const ring=new THREE.Mesh(new THREE.BoxGeometry(3.7,.05,3.2),new THREE.MeshBasicMaterial({color:'#ffd23f',transparent:true,opacity:.45}));ring.visible=false;scene.add(ring);
 return {select(v){ring.visible=v!=null&&v[0]==='r';if(ring.visible){const p=slotPos(+v.slice(1));ring.position.set(p.x,.12,p.z);}},dynamic(S,t){const F=floorsOf(S),here=laneOf(S.player.z),cz=camera.userData.fz??0,reach=camera.top*1.3+camera.right*.36+2,f0=Math.max(0,Math.ceil((-cz-reach)/GAP)),f1=Math.min(F-1,Math.floor((reach-cz)/GAP)),seen=z=>z>cz-reach-2&&z<cz+reach+2;marks.begin();
  shaft.scale.z=shaftK*(GAP*F+2);shaft.position.z=-GAP*(F-1)/2+1.4;
  for(let i=f0*COLS;i<(f1+1)*COLS;i++){const r=S.rooms[i],p=slotPos(i);keyed.set('r'+i,r?`${r.type}${r.level}${r.st==='dirty'||r.st==='broken'?'d':''}`:'0',g=>build(g,i,r));
   if(!r)marks.put('➕','',p.x,.8,p.z,.75);else if(r.st==='dirty')marks.put('🧹','warn',p.x,1.6,p.z-.4,.95);else if(r.st==='broken')marks.put('🔧','bad',p.x,1.6+Math.sin(t*5)*.08,p.z-.4,1);}
  for(let f=f0;f<=f1;f++){const n=officeOf(S,f);if(n)keyed.set('o'+f,String(Math.min(n,5)),g=>office(g,f,n));}
  for(let f=Math.max(1,f0);f<=f1;f++)keyed.set('f'+f,'1',g=>box(g,23.4,.04,1.5,.4,.035,cor(f),'carpet:#8c3f50',false));
  for(const [k,b] of Object.entries(EXTRA))if((S.levels[k]|0)>0)keyed.set('x'+k,'1',b);keyed.sweep();
  for(const s of floorTags)s.visible=false;for(let f=f0;f<=f1&&f<f0+TAGS;f++){const s=floorTags[f%TAGS];s.visible=true;s.position.z=-GAP*f;s.userData.set(f?`Étage ${f}`:'Rez-de-ch.','',{bg:f===here?'#2b6fd6':'#5b4a78'});}
  const list=S.guests.filter(g=>seen(g.z)).map(g=>{const G=GUESTS[g.kind],q=g.t/(G.wait*(g.asked?1.5:1)),ask=g.ask;return {id:g.id,x:g.x,z:g.z,c:G.c,k:g.kind==='family'?1.05:1,icon:ask?ask.icon:g.st==='in'?null:g.st==='wait'&&g.asked?TYPES[G.likes[0]].icon:g.icon,tone:ask?(ask.t<12?'bad':'warn'):g.st==='wait'?(q>.7?'bad':q>.4?'warn':'ok'):g.mood};});
  crowd.update(list,t);marks.end();const c=S.impl?.n??1;chain.visible=c>1;if(c>1)chain.userData.set(`🌍 ${fmtN(c)} hôtels`,'',{bg:'#6d3fb0'});}};}

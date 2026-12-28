import * as THREE from 'three';
import {bakeGroup} from './static-bake.js';
import {ground,apron,ring,HALL} from './surfaces.js';
import {studio,look,kit,person,robot,pose,release,plant} from './models.js';
import {zoom,initZoom} from './zoom.js';
import {gameNow} from './speed.js';
import {COLD,DEPOT,STORE,OWN,LOBBY,ROOM_W,BACK,WALL,CONSOLE,BANK,BUY,MA,TABLE,BOARD,doorOf,roomsOf,roomKey,CONTROL,roomX,slotsOf,lobbyOf,expandCost} from './hq-engine.js';
import {kindOf} from './instances.js';
import {createEstate,PLOTS} from './hq-estate.js';
import {ALL,SEATS} from './board.js';
import {money as fmtM,num as fmtN} from './money.js';

// Low-poly view of the HQ: a lobby with a control console, and one room per business along the back wall. Nothing here decides anything.
export function createHqScene(canvas,getState,getInfo){
 initZoom(canvas);
 const renderer=new THREE.WebGLRenderer({canvas,antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.setClearColor('#b7c9d6');
 const scene=new THREE.Scene(),camera=new THREE.OrthographicCamera(-12,12,9,-9,.1,200),sun=new THREE.DirectionalLight('#fff4e0',2.05),small=matchMedia('(max-width:700px),(pointer:coarse)').matches;
 sun.castShadow=true;sun.shadow.mapSize.set(small?1024:2048,small?1024:2048);Object.assign(sun.shadow.camera,{left:-26,right:26,top:26,bottom:-26,near:1,far:90});const hemi=new THREE.HemisphereLight('#ffffff','#8fa3b0',1.5);scene.add(sun,sun.target,hemi);
 const mats=new Map(),mat=c=>{if(!mats.has(c))mats.set(c,look(c));return mats.get(c);},{box,cyl,ball}=kit(mat);studio(renderer,scene,hemi);
 const geo={box:new THREE.BoxGeometry(1,1,1),cyl:new THREE.CylinderGeometry(1,1,1,18),sphere:new THREE.SphereGeometry(1,14,10),cone:new THREE.ConeGeometry(1,1,4)};
 // A flat canvas drawing used as a sign: redrawn only when its text changes. `sub` may be a list of lines: the sign grows by `row` for each one more.
 const trend=g=>Math.abs(g)<.005?'stable':`${g>0?'▲':'▼'} ${Math.min(999,Math.round(Math.abs(g)*100))} %`;
 // The share of the turnover kept as profit: one decimal under 10 %.
 const rate=v=>`${Math.max(-999,Math.min(999,v*100)).toLocaleString('fr-FR',{maximumFractionDigits:Math.abs(v)<.1?1:0}).replace('-','−')} %`;
 function sign(w,h,cw=512){const c=document.createElement('canvas');c.width=cw;c.height=Math.round(cw*h/w);const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map,depthTest:false,transparent:true}));s.scale.set(w,h,1);s.renderOrder=20;let key='';
  s.userData.set=(title,sub,{bg='#26343f',fg='#fff',subfg='#cfe3ee',big=0,row=.46}={})=>{const k=title+'|'+sub+bg;if(k===key)return;key=k;const T=Array.isArray(sub)?sub:[sub],hh=h+row*(T.length-1),px=Math.round(cw*hh/w);if(c.height!==px){c.height=px;map.dispose();s.scale.set(w,hh,1);}const x=c.getContext('2d'),W=c.width,H=c.height,U=cw*h/w;x.clearRect(0,0,W,H);x.fillStyle=bg;x.beginPath();x.roundRect(4,4,W-8,H-8,U*.22);x.fill();
   x.textAlign='center';x.textBaseline='middle';x.fillStyle=fg;x.font=`900 ${Math.round(U*(sub?.4:.5))}px system-ui`;x.fillText(title,W/2,sub?U*.36:H/2,W-30);if(sub){x.fillStyle=subfg;x.font=`${big?800:700} ${Math.round(U*(big?.3:.24))}px system-ui`;T.forEach((l,i)=>x.fillText(l,W/2,U*.74+i*cw*row/w,W-30));}map.needsUpdate=true;};
  return s;}
 const emoji=(e,size=1.6)=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');x.font='96px system-ui';x.textAlign='center';x.textBaseline='middle';x.fillText(e,64,72);const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map,transparent:true}));s.scale.set(size,size,1);return s;};
 // ---- Lobby: floor, back wall, plants, the HQ logo on the ground ----
 const fixed=new THREE.Group();scene.add(fixed);let hall=null,hallW=0;
 function buildHall(L){if(hall){scene.remove(hall);hall.traverse(o=>{o.geometry?.dispose?.();});}hall=new THREE.Group();scene.add(hall);hallW=L.x1;const w=L.x1-L.x0,d=L.z1-L.z0,c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');for(let i=0;i<8;i++)for(let j=0;j<8;j++){x.fillStyle=(i+j)%2?'#e9edf0':'#d6dde2';x.fillRect(i*32,j*32,32,32);}
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(w/4,d/4);t.colorSpace=THREE.SRGBColorSpace;const f=new THREE.Mesh(new THREE.PlaneGeometry(w,d),ground('#cbccca','marble'));f.rotation.x=-Math.PI/2;f.position.set((L.x0+L.x1)/2,0,(L.z0+L.z1)/2);f.receiveShadow=true;hall.add(f);
  box(hall,w+1,.5,.5,(L.x0+L.x1)/2,.25,L.z1+.1,'#7d8e99');for(const [a,b] of [[L.z0,-4.6],[-1.6,L.z1]])box(hall,.5,.5,b-a,L.x0-.2,.25,(a+b)/2,'#7d8e99');box(hall,.5,.5,d,L.x1+.2,.25,(L.z0+L.z1)/2,'#7d8e99');}
 {buildHall(lobbyOf(getState()));{const Y=new THREE.Mesh(new THREE.PlaneGeometry(320,260),ground('#8d9294','concrete'));Y.rotation.x=-Math.PI/2;Y.position.y=-.18;Y.receiveShadow=true;scene.add(Y);}
  const rug=new THREE.Mesh(new THREE.PlaneGeometry(7,7),ground('#2f4a6b','carpet'));rug.rotation.x=-Math.PI/2;rug.position.set(CONSOLE.x,.02,CONSOLE.z);rug.receiveShadow=true;scene.add(rug);
  const logo=sign(7,1.2);logo.userData.set('🏛️ MARKETFRONT','Siège du groupe',{bg:'#ffffff00',fg:'#7d8e99',subfg:'#9aa8b1'});logo.position.set(0,.05,6.6);logo.material.depthTest=true;scene.add(logo);
  for(const px of [-12.8,-9,5.2,16.4]){plant(fixed,px,7.6,mat,1.6);}
  for(const [px,pz] of [[-6,-5.6],[6,-5.6]]){box(fixed,1.3,.45,.7,px,.22,pz,'#9aa8b1');box(fixed,1.3,.5,.18,px,.65,pz-.3,'#9aa8b1');}}
 // ---- Rooms: one group per slot, rebuilt when the building changes ----
 const rooms=[];let builtKey='';
 // Signs and door pads, one per office (and one for the building site), made when the building grows.
 const signs=[],pads=[];
 const signAt=i=>signs[i]??=(()=>{const s=sign(5.4,1.15);s.position.y=4;scene.add(s);return s;})();
 const padAt=i=>pads[i]??=(()=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(1,1,.08,32),ring('#2f9e4f',.6));m.scale.set(1.15,1,1.15);scene.add(m);return m;})();
 const floors=new Map(),made=(k,c)=>{const q=k+c;if(!floors.has(q))floors.set(q,ground(c,k));return floors.get(q);};
 function shell(g,cx,floor,kind){const [FK,FC,WK,WC]=HALL[kind]??['concrete',floor,'paint','#c9cdcf'],put=(m,k,c)=>{m.material=made(k,c);};put(box(g,ROOM_W,.12,BACK-WALL<0?WALL-BACK:8,cx,.06,(WALL+BACK)/2,floor,false),FK,FC);put(box(g,ROOM_W,3.2,.3,cx,1.6,BACK+.15,'#fff'),WK,WC);for(const e of [-1,1])put(box(g,.3,2.2,WALL-BACK,cx+e*(ROOM_W/2+.15),1.1,(WALL+BACK)/2,'#fff'),'paint','#cfd0ce');
  box(g,.45,3,.45,cx-ROOM_W/2+.2,1.5,WALL-.1,'#7d8e99');box(g,.45,3,.45,cx+ROOM_W/2-.2,1.5,WALL-.1,'#7d8e99');box(g,ROOM_W,.45,.45,cx,3.1,WALL-.1,'#7d8e99');}
 const decor={
  arcade(g,cx){box(g,4,.9,1,cx,.55,BACK+2,'#c8643a');box(g,4.2,.14,1.2,cx,1.05,BACK+2,'#f6ecd6');for(const i of [-1.4,0,1.4]){cyl(g,.34,.5,cx+i,.3,BACK+3.6,'#d8342a');cyl(g,.06,.5,cx+i,.3,BACK+3.6,'#9aa8b1');}
   box(g,1.2,1.5,.9,cx-2,.8,BACK+.9,'#9aa8b1');box(g,1.2,1.5,.9,cx+2,.8,BACK+.9,'#d8342a');for(let i=0;i<7;i++)box(g,.6,.08,.9,cx-1.8+i*.6,2.6,BACK+.7,i%2?'#d8342a':'#f6f2e6',false);},
  camping(g,cx){const tent=new THREE.Mesh(geo.cone,mat('#e8483a'));tent.scale.set(1.5,1.5,1.5);tent.position.set(cx-1.6,.85,BACK+2.2);tent.rotation.y=Math.PI/4;tent.castShadow=true;g.add(tent);
   const t2=tent.clone();t2.material=mat('#3a8ee0');t2.position.set(cx+1.5,.85,BACK+3.4);g.add(t2);box(g,2.6,.18,1.6,cx+.4,.15,BACK+1.3,'#58b5e8');cyl(g,.18,1,cx-2.5,.5,BACK+4.6,'#8a5a3a');ball(g,.9,cx-2.5,1.5,BACK+4.6,'#3f9a4f');
   for(let i=0;i<5;i++)box(g,.1,.9,.1,cx-2.8+i*1.4,.5,BACK+5.6,'#f1e2c4',false);},
  build(g,cx,c){for(const [dx,dz] of [[-2.2,-5.5],[2.2,-5.5],[-2.2,-3],[2.2,-3]])cyl(g,.08,2.6,cx+dx,1.3,WALL+dz*.75,'#b0b8bd');box(g,4.6,.1,.1,cx,2.55,WALL-4.1,'#b0b8bd');box(g,4.6,.1,.1,cx,1.6,WALL-4.1,'#b0b8bd');
   box(g,1.1,.8,1.1,cx-1.6,.4,BACK+1.6,'#c79a5a');box(g,1,.7,1,cx-.3,.35,BACK+1.8,'#b88748');box(g,1.2,.6,.9,cx+1.7,.3,BACK+1.3,'#c79a5a');cyl(g,.35,.5,cx+1.4,.3,BACK+3,'#f2b233');cyl(g,.3,.5,cx+2.1,.3,BACK+3.4,'#f2b233');},
  saas(g,cx){for(const dx of [-1.6,0,1.6]){box(g,1.2,.1,.9,cx+dx,.8,BACK+2.2,'#e6d2b8');box(g,.1,.8,.8,cx+dx-.5,.4,BACK+2.2,'#9d7f5a');box(g,.1,.8,.8,cx+dx+.5,.4,BACK+2.2,'#9d7f5a');box(g,.8,.55,.06,cx+dx,1.25,BACK+1.8,'#26343f');box(g,.7,.45,.02,cx+dx,1.25,BACK+1.83,'#4a90e8',false);}
   for(let i=0;i<3;i++)box(g,.9,2.2,.8,cx-1.8+i*1.1,1.1,BACK+.8,'#3b4a55');for(let i=0;i<3;i++)cyl(g,.25,.3,cx+.2+i*.6,.15,BACK+4.2,'#8a5a3a');},
  tube(g,cx){box(g,4.2,2.4,.1,cx,1.2,BACK+.5,'#6fc7a3');box(g,3.6,.05,2.4,cx,.04,BACK+2,'#f6efe4',false);box(g,.5,.35,.4,cx,1.2,BACK+3.9,'#26343f');for(const dx of [-.4,0,.4])box(g,.05,1,.05,cx+dx,.5,BACK+3.9,'#26343f',false);
   for(const sx of [-2,2]){box(g,.05,1.6,.05,cx+sx,.8,BACK+2.8,'#9aa8b1');box(g,.6,.6,.1,cx+sx,1.7,BACK+2.8,'#fff4d6',false);}},
  logi(g,cx){for(let i=0;i<3;i++)box(g,.08,2.2,.6,cx-1.8+i*1.2,1.1,BACK+1,'#4a5f73');for(let y=0;y<3;y++)box(g,3,.06,.6,cx-.6,.5+y*.7,BACK+1,'#9aa8b1',false);for(let i=0;i<4;i++)box(g,.7,.5,.6,cx-1.6+i*.9,.25,BACK+3.2,'#b88748');
   box(g,2.2,1.3,1.2,cx+1.6,.75,BACK+4.6,'#f6f8fa');box(g,.8,.9,1.2,cx+3,.55,BACK+4.6,'#4a90e8');},
  bakery(g,cx){box(g,2.6,1.8,1,cx-1,.9,BACK+.8,'#5b4636');box(g,1.8,.4,.05,cx-1,1.1,BACK+1.32,'#f28a3a',false);box(g,3,.9,.8,cx+.6,.45,BACK+3,'#d8b98a');for(let i=0;i<5;i++)ball(g,.16,cx-.6+i*.6,.98,BACK+3,'#e0a050',.6);
   for(const dx of [-1.6,1.8]){cyl(g,.45,.06,cx+dx,.75,BACK+4.8,'#f6f2e6');cyl(g,.06,.72,cx+dx,.36,BACK+4.8,'#9aa8b1');}},
  hotel(g,cx){box(g,2.2,.45,1.6,cx-1.4,.3,BACK+1.4,'#f6f8fa');box(g,2.2,.9,.15,cx-1.4,.6,BACK+.6,'#8e5fd0');box(g,3,1,.8,cx+1.2,.5,BACK+3.6,'#8a5a3a');box(g,3.2,.12,1,cx+1.2,1.05,BACK+3.6,'#f4e2b8');
   for(let i=0;i<6;i++)box(g,.12,.18,.04,cx+.4+(i%3)*.5,2.1-Math.floor(i/3)*.4,BACK+.66,'#f4c542',false);},
  gym(g,cx){for(let i=0;i<3;i++){box(g,.7,.25,1.6,cx-1.6+i*1.4,.15,BACK+2.4,'#26343f');box(g,.7,1.1,.1,cx-1.6+i*1.4,.65,BACK+1.65,'#5b6a73');}box(g,1.6,.4,.5,cx,.3,BACK+4.4,'#26343f');
   for(const dx of [-1.1,1.1]){cyl(g,.22,.18,cx+dx,.2,BACK+4.2,'#5b6a73');}},
  btp(g,cx){for(let i=0;i<4;i++)for(let j=0;j<3;j++)box(g,.5,.25,.25,cx-2+i*.55,.13+j*.26,BACK+1.2,'#c4533a');cyl(g,.45,.8,cx+1.6,.8,BACK+1.4,'#f2a33a');box(g,1.8,1.2,1.4,cx+.4,.6,BACK+3.6,'#f2e2c4');
   const roof=new THREE.Mesh(new THREE.ConeGeometry(1.4,.9,4),mat('#c4533a'));roof.position.set(cx+.4,1.65,BACK+3.6);roof.rotation.y=Math.PI/4;roof.castShadow=true;g.add(roof);},
  plot(g,cx){for(let i=-3;i<=3;i++)box(g,.12,.9,.12,cx+i*.9,.45,WALL-.4,'#a1792d');box(g,5.4,.1,.1,cx,.8,WALL-.4,'#a1792d');box(g,5.4,.1,.1,cx,.4,WALL-.4,'#a1792d');}};
 function build(){const S=getState(),list=roomsOf(S),L=lobbyOf(S);builtKey=roomKey(S);if(L.x1!==hallW)buildHall(L);for(const g of rooms)scene.remove(g);rooms.length=0;for(let i=0;i<RL.length;i++)clearRoom(i);
  {const n=list.length,g=new THREE.Group(),cx=roomX(n);shell(g,cx,'#b9a77a');decor.build(g,cx);for(let k=0;k<ROOM_W;k+=.6)box(g,.3,.06,.12,cx-ROOM_W/2+.3+k,.14,BACK+.5,k%1.2<.6?'#f2b233':'#26343f',false);scene.add(g);bakeGroup(g);rooms.push(g);}
  list.forEach((r,i)=>{const g=new THREE.Group(),cx=roomX(i);
   shell(g,cx,r.state==='open'?r.company.floor:r.state==='build'?'#b9a77a':'#c4cdd2',r.state==='open'?r.kind:null);(decor[r.state==='open'?r.kind:r.state]||decor.plot)(g,cx,r);
   if(r.state==='open'){const e=emoji(r.company.icon,2.4);e.position.set(cx,2.3,BACK+.5);g.add(e);}
   if(r.state==='build')for(let k=0;k<ROOM_W;k+=.6)box(g,.3,.06,.12,cx-ROOM_W/2+.3+k,.14,BACK+.5,k%1.2<.6?'#f2b233':'#26343f',false);
   scene.add(g);bakeGroup(g);rooms.push(g);});}
 // ---- Life in the rooms: staff walking, visitors coming in through the door, props that move, coins flying to the console, alerts ----
 const live=new THREE.Group();scene.add(live);
 const mini=(col,bot)=>bot?robot(col,.82,mat):person({shirt:col,scale:.72});
 const RX=ROOM_W/2-.8,Z0=BACK+2.9,Z1=WALL-1.3,GUESTC=['#e86fa8','#4a90e8','#f2a33a','#8e5fd0','#3fbf6a','#d8342a'],ACC={arcade:'#f0a43a',camping:'#3fbf6a',saas:'#4a90e8',tube:'#e8483a',logi:'#f2a33a',bakery:'#e8603a',hotel:'#8e5fd0',gym:'#3fbf6a',btp:'#f2a33a'};
 const RL=[],rl=i=>RL[i]??={last:null,rate:0,staff:[],guests:[],spawn:0,pg:null,propsFor:'',ups:[]};
 const fx=[],pops=[];let coinKick=0;
 // Banknotes: they fly only when real money moves between a business, the HQ, the purchasing desk, M&A and the director (read from the
 // ledger of the group), never for a mere change of value. Business cash earned from customers only shows as a +/- popup over its office.
 const billTex=(()=>{const c=document.createElement('canvas');c.width=128;c.height=64;const x=c.getContext('2d');x.fillStyle='#2f8a4f';x.beginPath();x.roundRect(3,6,122,52,7);x.fill();
  x.strokeStyle='#bfe8c8';x.lineWidth=3;x.beginPath();x.roundRect(10,12,108,40,5);x.stroke();x.fillStyle='#d9f2de';x.beginPath();x.ellipse(64,32,16,15,0,0,Math.PI*2);x.fill();
  x.fillStyle='#1f6b3a';x.font='bold 24px system-ui';x.textAlign='center';x.textBaseline='middle';x.fillText('$',64,33);x.font='bold 11px system-ui';x.fillStyle='#d9f2de';x.fillText('100',27,32);x.fillText('100',101,32);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;})();
 let ledgerAt=Date.now();const HQP={x:CONSOLE.x,z:CONSOLE.z},BUYP={x:BUY.x,z:BUY.z-2},MAP={x:MA.x,z:MA.z};
 function flyBills(from,to,amount){if(!from||!to)return;const n=Math.min(5,1+Math.floor(Math.log10(Math.abs(amount)+1)*.6));
  for(let k=0;k<n;k++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:billTex,transparent:true,depthTest:false}));s.scale.set(1,.5,1);s.renderOrder=22;s.visible=false;live.add(s);
   fx.push({k:'bill',s,t:-k*.16,life:1.9,x0:from.x+(Math.random()-.5)*1.4,z0:from.z+(Math.random()-.5)*1.2,to,spin:(Math.random()-.5)*7,home:to===HQP});}}
 function ledgerFx(log,list){if(!Array.isArray(log))return;let top=ledgerAt;const room=id=>{const i=list.findIndex(r=>r.id===id);return i>=0?{x:roomX(i),z:BACK+3.4}:null;},me={get x(){return hero.position.x},get z(){return hero.position.z}};
  for(const [ts,id,amt,why] of log){if(!(ts>ledgerAt))continue;top=Math.max(top,ts);const w=String(why??'');
   if(w.startsWith('💼 Salaire'))flyBills(room(id),me,1000);
   else if(w.startsWith('🧾'))flyBills(HQP,BUYP,amt);
   else if(w.startsWith('💶'))flyBills(HQP,me,amt);
   else if(w.startsWith('💼 Apport'))flyBills(me,HQP,amt);
   else if(w.startsWith('🤝')||w.startsWith('🔔')){if(amt>0)flyBills(MAP,HQP,amt);}
   else if(w.startsWith('Envoyé par le QG'))flyBills(HQP,room(id),amt);
   else if(amt<0&&id!=='*'&&id!=='bank'&&!w.startsWith('📒'))flyBills(room(id),HQP,amt);}
  ledgerAt=top;}
 const beaconList=[],beaconAt=i=>beaconList[i]??=(()=>{const e=emoji('🔥',1.5);e.visible=false;live.add(e);return e;})();
 function popup(i,text,bg){let s=pops.pop();if(!s){s=sign(2.4,.62,256);live.add(s);}s.userData.set(text,'',{bg});s.visible=true;s.position.set(roomX(i)+(Math.random()-.5)*1.6,6.7,WALL-.2);fx.push({k:'pop',s,t:0,life:2.2});}
 function moneyFx(i,d){popup(i,(d>0?'+':'−')+fmtM(Math.abs(d)),d>0?'#2f9e4fee':'#e8483aee');}
 function addPerson(i,robot){const cx=roomX(i),id=roomsOf(getState())[i]?.id,g=mini(robot?ACC[kindOf(id)]??'#4a90e8':GUESTC[Math.floor(Math.random()*GUESTC.length)],robot);Object.assign(g.userData,{wait:0,path:[],robot,speed:robot?1.6:1.9+Math.random()*.6});
  if(robot){g.position.set(cx+(Math.random()-.5)*2*RX,0,Z0+Math.random()*(Z1-Z0));rl(i).staff.push(g);}
  else{const sx=cx+(Math.random()-.5)*2.2;g.position.set(sx,0,WALL+2.6);g.userData.path=[{x:cx,z:WALL-.4},{x:cx+(Math.random()-.5)*2*RX,z:Z0+Math.random()*(Z1-Z0)*.8,wait:2+Math.random()*4},{x:cx,z:WALL-.4},{x:sx,z:WALL+3.2,end:1}];rl(i).guests.push(g);}g.scale.setScalar(1.35);live.add(g);return g;}
 const dropG=(L,g)=>{live.remove(g);release(g);const a=L.guests.indexOf(g);if(a>=0)L.guests.splice(a,1);const b=L.staff.indexOf(g);if(b>=0)L.staff.splice(b,1);};
 function clearRoom(i){const L=rl(i);for(const g of [...L.staff,...L.guests]){live.remove(g);release(g);}L.staff.length=L.guests.length=0;if(L.pg){live.remove(L.pg);L.pg=null;}L.propsFor='';L.ups=[];L.last=null;L.rate=0;beaconAt(i).visible=false;}
 function makeProps(i,r){const L=rl(i),cx=roomX(i),pg=new THREE.Group();live.add(pg);L.pg=pg;const ups=[];
  const led=(x,y,z,c)=>{const m=new THREE.Mesh(geo.box,new THREE.MeshStandardMaterial({color:'#10202b',emissive:c,emissiveIntensity:1}));m.scale.set(.09,.09,.04);m.position.set(x,y,z);pg.add(m);return m;};
  if(r.kind==='arcade'){const puffs=[0,1,2,3].map(()=>{const m=new THREE.Mesh(geo.sphere,new THREE.MeshBasicMaterial({color:'#e3e6e8',transparent:true,opacity:.5,depthWrite:false}));pg.add(m);return m;});
   ups.push(t=>puffs.forEach((m,k)=>{const u=(t*.45+k/4)%1;m.position.set(cx+2+Math.sin(u*6+k)*.2,1.9+u*1.8,BACK+.9);m.scale.setScalar(.18+u*.42);m.material.opacity=.55*(1-u);}));}
  if(r.kind==='camping'){const fire=new THREE.Mesh(geo.cone,new THREE.MeshStandardMaterial({color:'#f2a33a',emissive:'#f26a1a',emissiveIntensity:1.2})),f2=new THREE.Mesh(geo.cone,new THREE.MeshStandardMaterial({color:'#f6d54a',emissive:'#f4c542',emissiveIntensity:1.2}));pg.add(fire,f2);
   for(const a of [0,2,4])box(pg,.7,.12,.14,cx-.6+Math.cos(a)*.45,.08,BACK+4.7+Math.sin(a)*.45,'#7a5a3a',false);
   ups.push(t=>{const k=1+.25*Math.sin(t*13)+.15*Math.sin(t*23);fire.scale.set(.5,.9*k,.5);fire.position.set(cx-.6,.12+.45*k,BACK+4.7);f2.scale.set(.28,.55*k,.28);f2.position.set(cx-.6,.1+.28*k,BACK+4.7);});}
  if(r.kind==='saas'){const leds=[];for(let a=0;a<3;a++)for(let k=0;k<4;k++)leds.push(led(cx-1.8+a*1.1-.25,.6+k*.42,BACK+1.22,'#38e07a'));
   ups.push((t,inf)=>leds.forEach((m,k)=>{const on=inf?.down?Math.sin(t*6)>0:Math.sin(t*5+k*1.9)>-.35;m.material.emissive.set(on?(inf?.down?'#e8483a':'#38e07a'):'#10321c');}));}
  if(r.kind==='tube'){const rec=led(cx,1.36,BACK+3.7,'#e8483a');rec.scale.set(.16,.16,.08);const fl=new THREE.Mesh(geo.box,new THREE.MeshStandardMaterial({color:'#fff',emissive:'#fff4d6',emissiveIntensity:.4}));fl.scale.set(.7,.7,.1);fl.position.set(cx+2,1.7,BACK+2.8);pg.add(fl);
   ups.push(t=>{rec.material.emissiveIntensity=Math.sin(t*4)>0?1.4:.1;fl.material.emissiveIntensity=.5+.4*Math.max(0,Math.sin(t*1.3));});}
  L.ups=ups;L.propsFor=r.id;}
 function life(dt,S,I,list){ledgerFx(I.log,list);
  list.forEach((r,i)=>{const L=rl(i),cx=roomX(i),inf=I.rooms?.[r.id],open=r.state==='open'&&inf?.started;
   if(!open){if(L.propsFor||L.staff.length||L.guests.length)clearRoom(i);return;}
   if(L.propsFor!==r.id)makeProps(i,r);
   if(Number.isFinite(inf.money)){if(L.last!=null){const d=inf.money-L.last;if(Math.abs(d)>=1)moneyFx(i,d);if(d>0)L.rate+=d/20;}L.last=inf.money;}L.rate*=Math.exp(-dt/20);
   const want=Math.min(6,inf.workers|0);while(L.staff.length<want)addPerson(i,true);while(L.staff.length>want)dropG(L,L.staff[L.staff.length-1]);
   L.spawn+=dt*Math.min(1,.18+L.rate/4);if(L.spawn>=1&&L.guests.length<8){L.spawn=0;addPerson(i,false);}
   for(const g of [...L.staff,...L.guests]){const u=g.userData;if(u.wait>0){u.wait-=dt;pose(g,t,{work:u.robot});continue;}
    if(!u.path.length){if(u.robot)u.path=[{x:cx+(Math.random()-.5)*2*RX,z:Z0+Math.random()*(Z1-Z0),wait:.8+Math.random()*2.5}];else{dropG(L,g);continue;}}
    const p=u.path[0],dx=p.x-g.position.x,dz=p.z-g.position.z,d=Math.hypot(dx,dz),st=u.speed*dt;
    if(d<=st){g.position.x=p.x;g.position.z=p.z;u.wait=p.wait||0;u.path.shift();if(p.end){dropG(L,g);continue;}}else{g.position.x+=dx/d*st;g.position.z+=dz/d*st;const a=Math.atan2(dx,dz);let da=a-g.rotation.y;da=Math.atan2(Math.sin(da),Math.cos(da));g.rotation.y+=da*Math.min(1,dt*10);}
    pose(g,t,{move:true});}
   for(const f of L.ups)f(t,inf);
   const b=beaconAt(i),alert=inf.down?'🔥':inf.late?'⚠️':null;b.visible=!!alert;if(alert){b.position.set(cx+2.6,6,WALL-.2);const k=1.4+.25*Math.sin(t*7);b.scale.set(k,k,1);}});
  for(let k=fx.length-1;k>=0;k--){const e=fx[k];e.t+=dt;if(e.t<0)continue;const u=e.t/e.life;
   if(e.k==='bill'){e.s.visible=true;const v=Math.min(1,u),x=e.x0+(e.to.x-e.x0)*v,z=e.z0+(e.to.z-e.z0)*v;e.s.position.set(x,1.6+Math.sin(Math.PI*v)*2.6,z);e.s.material.rotation=Math.sin(e.t*e.spin)*.5;e.s.material.opacity=v>.85?(1-v)/.15+.05:1;if(u>=1){if(e.home)coinKick=1;live.remove(e.s);e.s.material.dispose();fx.splice(k,1);}}
   else{e.s.position.y=6.7+u*1.4;e.s.material.opacity=u>.7?(1-u)/.3:1;if(u>=1){e.s.visible=false;e.s.material.opacity=1;pops.push(e.s);fx.splice(k,1);}}}
  coinKick=Math.max(0,coinKick-dt*3);}
 
// ---- Control console: more screens at each level ----
 const con=new THREE.Group();con.position.set(CONSOLE.x,0,CONSOLE.z);scene.add(con);let conLevel=-1;const coin=new THREE.Mesh(new THREE.CylinderGeometry(.5,.5,.1,24),new THREE.MeshStandardMaterial({color:'#f4c542',emissive:'#f4c542',emissiveIntensity:.35,metalness:.6,roughness:.3}));coin.geometry.rotateX(Math.PI/2);coin.position.y=2.35;coin.castShadow=true;
 const consoleSign=sign(4.2,1);consoleSign.position.set(0,3.4,0);scene.add(consoleSign);consoleSign.position.set(CONSOLE.x,3.5,CONSOLE.z);
 const conPad=new THREE.Mesh(new THREE.CylinderGeometry(1,1,.06,32),ring('#2b6fd6',.55));conPad.scale.set(1.9,1,1.9);conPad.position.set(CONSOLE.x,.05,CONSOLE.z);scene.add(conPad);
 function buildConsole(level){conLevel=level;while(con.children.length)con.remove(con.children[0]);const g=new THREE.Group();
  box(g,3.2,.9,1.1,0,.45,-.2,'#3b4a55');box(g,3.4,.12,1.3,0,.95,-.2,'#9aa8b1');
  const n=1+level;for(let i=0;i<n;i++){const x=(i-(n-1)/2)*1.05,m=new THREE.Mesh(geo.box,new THREE.MeshStandardMaterial({color:'#12212b',emissive:i%2?'#3fbf7a':'#4a90e8',emissiveIntensity:.8}));m.scale.set(.95,.7,.08);m.position.set(x,1.65,-.6);m.rotation.x=-.12;g.add(m);box(g,.08,.5,.08,x,1.2,-.6,'#9aa8b1');}
  con.add(g);con.add(coin);}
 // ---- The group's bank: a counter with a vault door and a pad to stand on ----
 {const g=new THREE.Group(),bx=BANK.x,bz=BANK.z-2.6;box(g,4.6,.9,1.1,bx,.45,bz,'#8a6a2f');box(g,4.8,.12,1.3,bx,.95,bz,'#f2e3b8');box(g,4.6,2.4,.35,bx,1.2,bz-.9,'#d9d2bd');
  cyl(g,.85,.25,bx+1.2,1.3,bz-.7,'#a9b3b9').rotation.x=Math.PI/2;cyl(g,.55,.3,bx+1.2,1.3,bz-.55,'#6b7a84').rotation.x=Math.PI/2;box(g,.08,.5,.08,bx+1.2,1.3,bz-.4,'#f4c542',false);
  for(let i=-1;i<=1;i+=2){box(g,.35,2.4,.35,bx+i*2.4,1.2,bz-.2,'#c9bf9f');}box(g,5.3,.3,.7,bx,2.55,bz-.2,'#c9bf9f');
  for(let i=0;i<3;i++)box(g,.5,.25,.35,bx-1.4+i*.6,1.15,bz,'#2f9e4f');scene.add(g);bakeGroup(g);}
 const bankSign=sign(4.4,1);bankSign.position.set(BANK.x,3.7,BANK.z-2.8);scene.add(bankSign);
 const bankPad=new THREE.Mesh(new THREE.CylinderGeometry(1,1,.06,32),ring('#2f9e4f',.5));bankPad.scale.set(1.6,1,1.6);bankPad.position.set(BANK.x,.05,BANK.z);scene.add(bankPad);
 const bankMat=new THREE.Mesh(new THREE.PlaneGeometry(4,3),new THREE.MeshStandardMaterial({color:'#e9dfc0',roughness:.9}));bankMat.rotation.x=-Math.PI/2;bankMat.position.set(BANK.x,.02,BANK.z-1);bankMat.receiveShadow=true;scene.add(bankMat);
 // ---- Purchasing department: a desk with the group's invoices piled on it (one sheet per bill, red when late) and a pad to stand on ----
 {const g=new THREE.Group(),bx=BUY.x,bz=BUY.z-2.6;box(g,4.6,.9,1.1,bx,.45,bz,'#4a5f73');box(g,4.8,.12,1.3,bx,.95,bz,'#e8eef2');box(g,4.6,2.4,.35,bx,1.2,bz-.9,'#d5dde3');
  for(let i=0;i<3;i++){box(g,1.1,1.6,.5,bx-1.6+i*1.6,.8,bz-1.6,'#8a9aa6');for(let k=0;k<3;k++)box(g,.9,.04,.04,bx-1.6+i*1.6,.4+k*.5,bz-1.34,'#5b6a73',false);}
  box(g,.9,.6,.06,bx+1.3,1.45,bz-.2,'#26343f');scene.add(g);bakeGroup(g);{const sc=new THREE.Mesh(geo.box,new THREE.MeshStandardMaterial({color:'#12212b',emissive:'#f2a33a',emissiveIntensity:.8}));sc.scale.set(.82,.5,.02);sc.position.set(bx+1.3,1.45,bz-.16);scene.add(sc);}}
 const buySign=sign(4.4,1);buySign.position.set(BUY.x,3.7,BUY.z-2.8);scene.add(buySign);
 const buyPad=new THREE.Mesh(new THREE.CylinderGeometry(1,1,.06,32),ring('#f2a33a',.5));buyPad.scale.set(1.6,1,1.6);buyPad.position.set(BUY.x,.05,BUY.z);scene.add(buyPad);
 const buyMat=new THREE.Mesh(new THREE.PlaneGeometry(4,3),new THREE.MeshStandardMaterial({color:'#dfe6ea',roughness:.9}));buyMat.rotation.x=-Math.PI/2;buyMat.position.set(BUY.x,.02,BUY.z-1);buyMat.receiveShadow=true;scene.add(buyMat);
 const sheets=[];for(let i=0;i<36;i++){const m=new THREE.Mesh(geo.box,new THREE.MeshStandardMaterial({color:'#f6f8fa',roughness:.8}));m.scale.set(.55,.035,.4);const pile=i%3,lvl=Math.floor(i/3);m.position.set(BUY.x-1.4+pile*.75,1.03+lvl*.04,BUY.z-2.55);m.rotation.y=((i*37)%7-3)*.05;m.visible=false;scene.add(m);sheets.push(m);}
 // ---- Reserves of raw materials: a cold room and a warehouse, one crate for each day kept (8 at most drawn for a product, the sign gives the true figure) ----
 {const g=new THREE.Group(),{x,z}=COLD;box(g,3.4,.1,2.4,x,.05,z,'#cfe3ee');box(g,3.4,1.7,.14,x,.85,z-1.2,'#f4f8fa');for(const d of [-1.7,1.7]){box(g,.14,1.7,2.4,x+d,.85,z,'#f4f8fa');box(g,.2,.16,2.5,x+d,1.76,z,'#2b8fd6');}box(g,3.5,.16,.2,x,1.76,z-1.2,'#2b8fd6');box(g,.9,.5,.5,x+1,2.05,z-1.1,'#9fb3bf');
  const r=DEPOT;box(g,3.6,.06,2.2,r.x,.04,r.z,'#c9d1d6');for(const dx of [-1.75,0,1.75])for(const dz of [-.7,.5])box(g,.1,2.3,.1,r.x+dx,1.15,r.z+dz,'#2b6fd6');for(const y of [.25,1.2])for(const dz of [-.7,.5])box(g,3.6,.1,.1,r.x,y,r.z+dz,'#e08a1f');scene.add(g);bakeGroup(g);}
 const CRATE={viande:'#d9534a',lait:'#dfeaf2',poulet:'#f0c08e',bois:'#c98f4e',acier:'#9aa8b1',emb:'#d8b98a',farine:'#f1e6c8',grain:'#7a4a28'},crates={};
 ['viande','lait','poulet'].forEach((k,i)=>{crates[k]=Array.from({length:8},(_,j)=>box(scene,.7,.38,.7,COLD.x-1.2+i*.9,.31+(j>>1)*.42,COLD.z+(j%2?-.55:.35),CRATE[k]));});
 ['bois','acier','emb','farine','grain'].forEach((k,i)=>{crates[k]=Array.from({length:8},(_,j)=>box(scene,.58,.33,.5,DEPOT.x-1.4+i*.7,(j>3?1.42:.47)+(j%4>>1)*.36,DEPOT.z+(j%2?-.42:.2),CRATE[k]));});
 const coldSign=sign(3.2,.86),depotSign=sign(3.2,.86);coldSign.position.set(COLD.x,2.9,COLD.z-1);depotSign.position.set(DEPOT.x,3.1,DEPOT.z-.6);scene.add(coldSign,depotSign);
 const storePad=new THREE.Mesh(new THREE.CylinderGeometry(1,1,.06,32),ring('#2b8fd6',.5));storePad.scale.set(1.3,1,1.3);storePad.position.set(STORE.x,.05,STORE.z);scene.add(storePad);
 function drawStores(I){for(const [k,L] of Object.entries(crates)){const n=Math.min(8,Math.ceil((I?.res?.[k]??0)-.05));L.forEach((m,j)=>{m.visible=j<n;});}coldSign.userData.set('❄️ Chambre froide',I?.lines?.fresh??'vide');depotSign.userData.set('📦 Entrepôt',I?.lines?.dry??'vide');storePad.material.emissiveIntensity=.4+.25*Math.sin(t*3+1);}
 // ---- M&A counter, at the front of the hall: a low counter with a ticker screen and a bell, the pad in front of it ----
 {const g=new THREE.Group(),bx=MA.x,bz=MA.z+1.25;box(g,3.6,.8,.7,bx,.4,bz,'#3b2f5c');box(g,3.8,.1,.9,bx,.85,bz,'#e8e2f4');box(g,.5,.25,.5,bx-1.3,1,bz,'#c9a227');scene.add(g);bakeGroup(g);}
 const maScreen=new THREE.Mesh(geo.box,new THREE.MeshStandardMaterial({color:'#12212b',emissive:'#7a5cd6',emissiveIntensity:.8}));maScreen.scale.set(1.6,.5,.05);maScreen.position.set(MA.x+.6,1.2,MA.z+1.1);maScreen.rotation.x=-.5;scene.add(maScreen);
 const maSign=sign(4.4,1);maSign.position.set(MA.x,2.5,MA.z+1.6);maSign.scale.multiplyScalar(.8);scene.add(maSign);
 const maPad=new THREE.Mesh(new THREE.CylinderGeometry(1,1,.06,32),ring('#7a5cd6',.5));maPad.scale.set(1.3,1,1.3);maPad.position.set(MA.x,.05,MA.z);scene.add(maPad);
 // ---- The director's own estate, left of the hall ----
 const estate=createEstate({THREE,scene,box,cyl,ball,sign,mat,geo,bake:bakeGroup});let ownAt=gameNow();
 // Personal money really spent or received: it flies between the director and what was bought (or the bank for investments).
 function ownFx(log){if(!Array.isArray(log))return;let top=ownAt;for(const [ts,kind,amt] of log){if(!(ts>ownAt))continue;top=Math.max(top,ts);if(!amt)continue;const me={get x(){return hero.position.x},get z(){return hero.position.z}},P=PLOTS[kind]??(kind==='flat'?{x:OWN.x,z:OWN.z-1.5}:BANK),to={x:P.x,z:P.z};if(amt<0)flyBills(me,to,amt);else flyBills(to,me,amt);}ownAt=top;}
 // ---- The committee of the group (group-board.js): a chair for each seat, taken once somebody is appointed (the empty one is the player's) ----
 const members=[],boardSign=sign(4.6,1);{const g=new THREE.Group(),{x,z}=TABLE,rg=new THREE.Mesh(new THREE.PlaneGeometry(8.6,4.4),ground('#3a4650','carpet'));rg.rotation.x=-Math.PI/2;rg.position.set(x,.02,z-.1);rg.receiveShadow=true;scene.add(rg);
  box(g,5.4,.14,1.5,x,.86,z+.15,'#8a5a34');for(const d of [-1.9,1.9])box(g,.5,.8,.9,x+d,.4,z+.15,'#5b3a22');
  const chair=(cx,cz,a)=>{const c=new THREE.Group();c.position.set(cx,0,cz);c.rotation.y=a;box(c,.72,.12,.7,0,.5,0,'#26343f');box(c,.72,.95,.12,0,1.02,-.36,'#26343f');box(c,.12,.5,.12,0,.25,0,'#9aa8b1');box(c,.6,.06,.6,0,.05,0,'#9aa8b1');g.add(c);};
  const at=[[x+3.25,z+.15,-Math.PI/2],...[-1.95,-.65,.65,1.95].map(d=>[x+d,z-1.15,0])];for(const p of at)chair(...p);chair(x-3.25,z+.15,Math.PI/2);
  for(let i=0;i<4;i++)box(g,.46,.03,.34,x-1.95+i*1.3,.95,z-.25,'#f6f8fa');box(g,.34,.03,.46,x+2.3,.95,z+.15,'#f6f8fa');scene.add(g);bakeGroup(g);
  ALL.forEach((k,i)=>{const p=person({shirt:SEATS[k].c,suit:'#e8eef2',pants:i?'#2b2a40':'#1f2f4d',seed:[1,3,6,2,7][i]});p.position.set(at[i][0],.12,at[i][1]);p.rotation.y=at[i][2];p.visible=false;scene.add(p);members.push([k,p]);});
  boardSign.position.set(x,3.5,z-1.2);scene.add(boardSign);}
 const boardPad=new THREE.Mesh(new THREE.CylinderGeometry(1,1,.06,32),ring('#4a5f8a',.5));boardPad.scale.set(1.2,1,1.2);boardPad.position.set(BOARD.x,.05,BOARD.z);scene.add(boardPad);
 // ---- The player ----
 const hero=person({shirt:'#23395d',suit:'#c9302c',pants:'#1f2f4d',seed:0});scene.add(hero);
 const sun0=new THREE.Vector3(8,22,10);let t=0,face=0;
 function resize(){const w=canvas.clientWidth||innerWidth,h=canvas.clientHeight||innerHeight;if(canvas.width!==Math.round(w*renderer.getPixelRatio())||canvas.height!==Math.round(h*renderer.getPixelRatio()))renderer.setSize(w,h,false);
  const a=w/h,v=(a<1?16:13.5)/zoom();camera.top=v;camera.bottom=-v;camera.left=-v*a;camera.right=v*a;camera.updateProjectionMatrix();}
 function update(dt){t+=dt;const S=getState(),I=getInfo();resize();if(roomKey(S)!==builtKey)build();if(S.control!==conLevel)buildConsole(S.control);
  roomsOf(S).forEach((r,i)=>{const sg=signAt(i),pad=padAt(i),d=doorOf(i),cx=roomX(i);pad.position.set(d.x,.1,d.z);
   const inf=I.rooms?.[r.id];sg.position.set(cx,r.state==='open'&&inf?.year?.n?4.93:4.7,WALL-.2);
   if(r.state==='open'){const y=inf?.year,loss=y?.n&&y.net<0;sg.userData.set((inf?.tag||r.company.icon)+' '+r.name+(inf?.started&&inf.scale?' · '+inf.scale:''),y?.n?[`Résultat ${loss?'−':''}${fmtM(Math.abs(y.net))} / an${y.rate==null?'':` · ${rate(y.rate)}`}`,`CA ${fmtM(y.rev)} / an${y.growth==null?'':` · ${trend(y.growth)}`}`]:(inf?.line??r.company.kind)+(inf?.started?' · bénéfice à venir':''),{big:y?.n?1:0,subfg:y?.n?'#fff':undefined,bg:inf?.down||loss||inf?.tag==='🚨'?'#b3261e':inf?.late?'#a1792d':'#26343f'});pad.material.color.set('#2f9e4f');pad.material.emissive.set('#2f9e4f');}
   else{sg.userData.set('🏗️ Bureau libre','Choisissez l’entreprise à ouvrir',{bg:'#6b7a84'});pad.material.color.set('#9aa8b1');pad.material.emissive.set('#6b7a84');}
   pad.material.emissiveIntensity=.35+.25*Math.sin(t*3+i);});
  {const n=slotsOf(S),sg=signAt(n),pad=padAt(n),d=doorOf(n);sg.position.set(roomX(n),4.7,WALL-.2);pad.position.set(d.x,.1,d.z);sg.userData.set('🏗️ Agrandir le QG',`+1 bureau · ${fmtM(expandCost(S))}`,{bg:'#a1792d'});pad.material.color.set('#f2b233');pad.material.emissive.set('#f2b233');pad.material.emissiveIntensity=.35+.25*Math.sin(t*3+n);}
  life(dt,S,I,roomsOf(S));ownFx(I.own?.log);estate.update(I.own,t);
  drawStores(I.stores);maSign.userData.set('🤝 Fusions & acquisitions',I.ma??'Valeur · cession · bourse · rachats',{bg:'#5b3fb0'});maPad.material.emissiveIntensity=.4+.25*Math.sin(t*3+2);maScreen.material.emissiveIntensity=.6+.3*Math.sin(t*7);
  consoleSign.userData.set('📊 Salle de contrôle',I.console??'Vue du groupe',{bg:'#2b6fd6'});conPad.material.emissiveIntensity=.4+.25*Math.sin(t*3);bankSign.userData.set('🏦 Banque du groupe',I.bank??'Épargne · crédit · bourse',{bg:'#2f7d4a'});{const B=I.buy??{line:'Factures · fournisseurs',n:0,late:0};buySign.userData.set('🧾 Direction des achats',B.line,{bg:B.late?'#b3261e':B.news?'#a35f0e':'#c2771c'});buyPad.material.emissiveIntensity=.4+.25*Math.sin(t*3+2);sheets.forEach((m,i)=>{m.visible=i<Math.min(36,B.n*2);m.material.color.set(i<B.late*2?'#f3b2ad':'#f6f8fa');});}bankPad.material.emissiveIntensity=.4+.25*Math.sin(t*3+1);coin.rotation.y=t*1.6;coin.position.y=2.4+Math.sin(t*2)*.08;coin.scale.setScalar(1+coinKick*.6);
  {const B=I.board,n=B?.seats.length??0;boardSign.userData.set(B?`👔 Comex ${B.name}`:'👔 Comex',n?`${n} membre${n>1?'s':''} sur 5`:'personne pour le moment',{bg:'#4a5f8a'});for(const [k,m] of members){m.visible=!!B?.seats.includes(k);if(m.visible)pose(m,t,{sit:true});}boardPad.material.emissiveIntensity=.4+.25*Math.sin(t*3+3);}
  const p=S;let da=p.face-face;da=Math.atan2(Math.sin(da),Math.cos(da));face+=da*Math.min(1,dt*12);hero.rotation.y=face;
  const moving=I.moving;hero.position.set(p.x,0,p.z);pose(hero,t,{move:moving});
  const cx=camera.userData.x??p.x,cz=camera.userData.z??p.z,nx=cx+(p.x-cx)*Math.min(1,dt*4),nz=cz+(p.z-cz)*Math.min(1,dt*4);camera.userData.x=nx;camera.userData.z=nz;
  camera.position.set(nx+6,20,nz+15);camera.lookAt(nx,0,nz-3.5);sun.position.copy(sun0).add(new THREE.Vector3(nx,0,nz));sun.target.position.set(nx,0,nz);
  renderer.render(scene,camera);}
 return {update,camera,three:scene,renderer};}

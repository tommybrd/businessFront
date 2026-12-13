import * as THREE from 'three';
import {bakeGroup} from './static-bake.js';
import {LOBBY,ROOM_X,ROOM_W,BACK,WALL,CONSOLE,BANK,SLOTS,doorOf,roomsOf,roomKey,CONTROL} from './hq-engine.js';

// Low-poly view of the HQ: a lobby with a control console, and one room per business along the back wall. Nothing here decides anything.
export function createHqScene(canvas,getState,getInfo){
 const renderer=new THREE.WebGLRenderer({canvas,antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.setClearColor('#b7c9d6');
 const scene=new THREE.Scene(),camera=new THREE.OrthographicCamera(-12,12,9,-9,.1,200),sun=new THREE.DirectionalLight('#fff4e0',2.4),small=matchMedia('(max-width:700px),(pointer:coarse)').matches;
 sun.castShadow=true;sun.shadow.mapSize.set(small?1024:2048,small?1024:2048);Object.assign(sun.shadow.camera,{left:-26,right:26,top:26,bottom:-26,near:1,far:90});scene.add(sun,sun.target,new THREE.HemisphereLight('#ffffff','#8fa3b0',1.5));
 const mats=new Map(),mat=c=>{if(!mats.has(c))mats.set(c,new THREE.MeshStandardMaterial({color:c,roughness:.85}));return mats.get(c);};
 const geo={box:new THREE.BoxGeometry(1,1,1),cyl:new THREE.CylinderGeometry(1,1,1,18),sphere:new THREE.SphereGeometry(1,14,10),cone:new THREE.ConeGeometry(1,1,4)};
 const box=(p,w,h,d,x,y,z,c,shadow=true)=>{const m=new THREE.Mesh(geo.box,mat(c));m.scale.set(w,h,d);m.position.set(x,y,z);m.castShadow=shadow;m.receiveShadow=true;p.add(m);return m;};
 const cyl=(p,r,h,x,y,z,c)=>{const m=new THREE.Mesh(geo.cyl,mat(c));m.scale.set(r,h,r);m.position.set(x,y,z);m.castShadow=true;p.add(m);return m;};
 const ball=(p,r,x,y,z,c,sy=1)=>{const m=new THREE.Mesh(geo.sphere,mat(c));m.scale.set(r,r*sy,r);m.position.set(x,y,z);m.castShadow=true;p.add(m);return m;};
 // A flat canvas drawing used as a sign: redrawn only when its text changes.
 function sign(w,h,cw=512){const c=document.createElement('canvas');c.width=cw;c.height=Math.round(cw*h/w);const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map,depthTest:false,transparent:true}));s.scale.set(w,h,1);s.renderOrder=20;let key='';
  s.userData.set=(title,sub,{bg='#26343f',fg='#fff',subfg='#cfe3ee'}={})=>{const k=title+'|'+sub+bg;if(k===key)return;key=k;const x=c.getContext('2d'),W=c.width,H=c.height;x.clearRect(0,0,W,H);x.fillStyle=bg;x.beginPath();x.roundRect(4,4,W-8,H-8,H*.22);x.fill();
   x.textAlign='center';x.textBaseline='middle';x.fillStyle=fg;x.font=`900 ${Math.round(H*(sub?.4:.5))}px system-ui`;x.fillText(title,W/2,sub?H*.36:H/2,W-30);if(sub){x.fillStyle=subfg;x.font=`700 ${Math.round(H*.24)}px system-ui`;x.fillText(sub,W/2,H*.74,W-30);}map.needsUpdate=true;};
  return s;}
 const emoji=(e,size=1.6)=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');x.font='96px system-ui';x.textAlign='center';x.textBaseline='middle';x.fillText(e,64,72);const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map,transparent:true}));s.scale.set(size,size,1);return s;};
 // ---- Lobby: floor, back wall, plants, the HQ logo on the ground ----
 const fixed=new THREE.Group();scene.add(fixed);
 {const w=LOBBY.x1-LOBBY.x0,d=LOBBY.z1-LOBBY.z0,c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');for(let i=0;i<8;i++)for(let j=0;j<8;j++){x.fillStyle=(i+j)%2?'#e9edf0':'#d6dde2';x.fillRect(i*32,j*32,32,32);}
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(w/4,d/4);t.colorSpace=THREE.SRGBColorSpace;const f=new THREE.Mesh(new THREE.PlaneGeometry(w,d),new THREE.MeshStandardMaterial({map:t,roughness:.6}));f.rotation.x=-Math.PI/2;f.position.set((LOBBY.x0+LOBBY.x1)/2,0,(LOBBY.z0+LOBBY.z1)/2);f.receiveShadow=true;scene.add(f);
  box(fixed,w+1,.5,.5,0,.25,LOBBY.z1+.1,'#7d8e99');box(fixed,.5,.5,d,LOBBY.x0-.2,.25,(LOBBY.z0+LOBBY.z1)/2,'#7d8e99');box(fixed,.5,.5,d,LOBBY.x1+.2,.25,(LOBBY.z0+LOBBY.z1)/2,'#7d8e99');
  const rug=new THREE.Mesh(new THREE.PlaneGeometry(7,7),new THREE.MeshStandardMaterial({color:'#2b6fd6',roughness:.9}));rug.rotation.x=-Math.PI/2;rug.position.set(CONSOLE.x,.02,CONSOLE.z);rug.receiveShadow=true;scene.add(rug);
  const logo=sign(7,1.2);logo.userData.set('🏛️ MARKETFRONT','Siège du groupe',{bg:'#ffffff00',fg:'#7d8e99',subfg:'#9aa8b1'});logo.position.set(0,.05,6.6);logo.material.depthTest=true;scene.add(logo);
  for(const px of [-12.8,-9,9,12.8]){cyl(fixed,.5,.5,px,.25,7.6,'#8a5a3a');ball(fixed,.75,px,1.2,7.6,'#3f9a4f');}
  for(const [px,pz] of [[-6,-5.6],[6,-5.6]]){box(fixed,1.3,.45,.7,px,.22,pz,'#9aa8b1');box(fixed,1.3,.5,.18,px,.65,pz-.3,'#9aa8b1');}}
 // ---- Rooms: one group per slot, rebuilt when the building changes ----
 const rooms=[];let builtKey='';
 const signs=Array.from({length:SLOTS},()=>{const s=sign(5.4,1.15);s.position.y=4;scene.add(s);return s;});
 const pads=Array.from({length:SLOTS},()=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(1,1,.08,32),new THREE.MeshStandardMaterial({color:'#2f9e4f',emissive:'#2f9e4f',emissiveIntensity:.6,roughness:.5}));m.scale.set(1.15,1,1.15);scene.add(m);return m;});
 function shell(g,cx,floor){box(g,ROOM_W,.12,BACK-WALL<0?WALL-BACK:8,cx,.06,(WALL+BACK)/2,floor,false);box(g,ROOM_W,3.2,.3,cx,1.6,BACK+.15,'#e6ebee');box(g,.3,2.2,WALL-BACK,cx-ROOM_W/2-.15,1.1,(WALL+BACK)/2,'#cfd8dd');box(g,.3,2.2,WALL-BACK,cx+ROOM_W/2+.15,1.1,(WALL+BACK)/2,'#cfd8dd');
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
  plot(g,cx){for(let i=-3;i<=3;i++)box(g,.12,.9,.12,cx+i*.9,.45,WALL-.4,'#a1792d');box(g,5.4,.1,.1,cx,.8,WALL-.4,'#a1792d');box(g,5.4,.1,.1,cx,.4,WALL-.4,'#a1792d');}};
 function build(){const S=getState(),list=roomsOf(S);builtKey=roomKey(S);for(const g of rooms)scene.remove(g);rooms.length=0;
  list.forEach((r,i)=>{const g=new THREE.Group(),cx=ROOM_X[i];
   shell(g,cx,r.state==='open'?r.company.floor:r.state==='build'?'#b9a77a':'#c4cdd2');(decor[r.state==='open'?r.id:r.state]||decor.plot)(g,cx,r);
   if(r.state==='open'){const e=emoji(r.company.icon,2.4);e.position.set(cx,2.3,BACK+.5);g.add(e);}
   if(r.state==='build')for(let k=0;k<ROOM_W;k+=.6)box(g,.3,.06,.12,cx-ROOM_W/2+.3+k,.14,BACK+.5,k%1.2<.6?'#f2b233':'#26343f',false);
   scene.add(g);bakeGroup(g);rooms.push(g);});}
 // ---- Control console: more screens at each level ----
 const con=new THREE.Group();con.position.set(CONSOLE.x,0,CONSOLE.z);scene.add(con);let conLevel=-1;const coin=new THREE.Mesh(new THREE.CylinderGeometry(.5,.5,.1,24),new THREE.MeshStandardMaterial({color:'#f4c542',emissive:'#f4c542',emissiveIntensity:.35,metalness:.6,roughness:.3}));coin.geometry.rotateX(Math.PI/2);coin.position.y=2.35;coin.castShadow=true;
 const consoleSign=sign(4.2,1);consoleSign.position.set(0,3.4,0);scene.add(consoleSign);consoleSign.position.set(CONSOLE.x,3.5,CONSOLE.z);
 const conPad=new THREE.Mesh(new THREE.CylinderGeometry(1,1,.06,32),new THREE.MeshStandardMaterial({color:'#2b6fd6',emissive:'#4a90e8',emissiveIntensity:.55,roughness:.5}));conPad.scale.set(1.9,1,1.9);conPad.position.set(CONSOLE.x,.05,CONSOLE.z);scene.add(conPad);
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
 const bankPad=new THREE.Mesh(new THREE.CylinderGeometry(1,1,.06,32),new THREE.MeshStandardMaterial({color:'#2f9e4f',emissive:'#3fbf6a',emissiveIntensity:.5,roughness:.5}));bankPad.scale.set(1.6,1,1.6);bankPad.position.set(BANK.x,.05,BANK.z);scene.add(bankPad);
 const bankMat=new THREE.Mesh(new THREE.PlaneGeometry(4,3),new THREE.MeshStandardMaterial({color:'#e9dfc0',roughness:.9}));bankMat.rotation.x=-Math.PI/2;bankMat.position.set(BANK.x,.02,BANK.z-1);bankMat.receiveShadow=true;scene.add(bankMat);
 // ---- The player ----
 const hero=new THREE.Group(),body=new THREE.Mesh(new THREE.CapsuleGeometry(.28,.5,4,10),mat('#2b6fd6')),head=ball(hero,.24,0,1.12,0,'#f1c9a0');body.position.y=.55;body.castShadow=true;hero.add(body);box(hero,.1,.4,.06,0,.75,.27,'#d8342a',false);scene.add(hero);
 const sun0=new THREE.Vector3(8,22,10);let t=0,face=0,bob=0;
 function resize(){const w=canvas.clientWidth||innerWidth,h=canvas.clientHeight||innerHeight;if(canvas.width!==Math.round(w*renderer.getPixelRatio())||canvas.height!==Math.round(h*renderer.getPixelRatio()))renderer.setSize(w,h,false);
  const a=w/h,v=a<1?16:13.5;camera.top=v;camera.bottom=-v;camera.left=-v*a;camera.right=v*a;camera.updateProjectionMatrix();}
 function update(dt){t+=dt;const S=getState(),I=getInfo();resize();if(roomKey(S)!==builtKey)build();if(S.control!==conLevel)buildConsole(S.control);
  roomsOf(S).forEach((r,i)=>{const sg=signs[i],pad=pads[i],d=doorOf(i),cx=ROOM_X[i];sg.position.set(cx,3.9,WALL-.2);pad.position.set(d.x,.1,d.z);
   const inf=I.rooms?.[r.id];
   if(r.state==='open'){sg.userData.set(r.company.icon+' '+r.company.name,inf?.line??r.company.kind,{bg:'#26343f'});pad.material.color.set('#2f9e4f');pad.material.emissive.set('#2f9e4f');}
   else if(r.state==='build'){sg.userData.set('🚧 '+r.company.name,`À fonder · ${r.cost.toLocaleString('fr-FR')} $`,{bg:'#a1792d'});pad.material.color.set('#f2b233');pad.material.emissive.set('#f2b233');}
   else{sg.userData.set('Terrain libre','Prochaine entreprise, bientôt',{bg:'#6b7a84'});pad.material.color.set('#9aa8b1');pad.material.emissive.set('#6b7a84');}
   pad.material.emissiveIntensity=.35+.25*Math.sin(t*3+i);});
  consoleSign.userData.set('📊 Salle de contrôle',I.console??'Vue du groupe',{bg:'#2b6fd6'});conPad.material.emissiveIntensity=.4+.25*Math.sin(t*3);bankSign.userData.set('🏦 Banque du groupe',I.bank??'Épargne · crédit · bourse',{bg:'#2f7d4a'});bankPad.material.emissiveIntensity=.4+.25*Math.sin(t*3+1);coin.rotation.y=t*1.6;coin.position.y=2.4+Math.sin(t*2)*.08;
  const p=S;let da=p.face-face;da=Math.atan2(Math.sin(da),Math.cos(da));face+=da*Math.min(1,dt*12);hero.rotation.y=face;
  const moving=I.moving;bob=moving?bob+dt*12:0;hero.position.set(p.x,Math.abs(Math.sin(bob))*.08,p.z);
  const cx=camera.userData.x??p.x,cz=camera.userData.z??p.z,nx=cx+(p.x-cx)*Math.min(1,dt*4),nz=cz+(p.z-cz)*Math.min(1,dt*4);camera.userData.x=nx;camera.userData.z=nz;
  camera.position.set(nx+6,20,nz+15);camera.lookAt(nx,0,nz-3.5);sun.position.copy(sun0).add(new THREE.Vector3(nx,0,nz));sun.target.position.set(nx,0,nz);
  renderer.render(scene,camera);}
 return {update,camera,three:scene,renderer};}

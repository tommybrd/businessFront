import * as THREE from 'three';
import {smoothCanvas} from './render.js';import {fitCanvas} from './memory.js';
import {bakeGroup} from './static-bake.js';
import {zoom,initZoom} from './zoom.js';
import {PAD} from './biz-core.js';
import {createTiles} from './biz-tiles.js';
import {money} from './money.js';
import {ROOMS,ground as made,apron,ring} from './surfaces.js';
import {studio,look,kit,person,robot,pose,release} from './models.js';
import {comexRoom,roomAt} from './comex-room.js';
// Low-poly view of a desk business (SaaS, YouTuber): a room with one station per job, the director and the robots walking between them.
// Nothing here decides anything. `decor(api)` (one per business) draws the fixed furniture and may return {colors:{stationId:'#hex'}, dynamic(S,t)}.
export function createBizScene(canvas,game,getState,decor){
 initZoom(canvas);
 const renderer=new THREE.WebGLRenderer({canvas,antialias:smoothCanvas()});renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.setClearColor(game.bg);
 const scene=new THREE.Scene(),camera=new THREE.OrthographicCamera(-12,12,9,-9,.1,200),sun=new THREE.DirectionalLight('#fff4e0',2.2),small=matchMedia('(max-width:700px),(pointer:coarse)').matches;
 sun.castShadow=true;sun.shadow.mapSize.set(small?1024:2048,small?1024:2048);Object.assign(sun.shadow.camera,{left:-20,right:20,top:20,bottom:-20,near:1,far:80});sun.position.set(13,19,10);const hemi=new THREE.HemisphereLight('#ffffff','#9fb0bc',1.6);scene.add(sun,sun.target,hemi);if(game.reach){Object.assign(sun.shadow.camera,{left:-game.reach,right:game.reach,top:game.reach,bottom:-game.reach});}
 const mats=new Map(),mat=(c,o={})=>{const k=c+JSON.stringify(o);if(!mats.has(k))mats.set(k,look(c,o));return mats.get(k);},{box,cyl,ball}=kit(mat);studio(renderer,scene,hemi);
 const geo={box:new THREE.BoxGeometry(1,1,1),cyl:new THREE.CylinderGeometry(1,1,1,18),sphere:new THREE.SphereGeometry(1,14,10),cone:new THREE.ConeGeometry(1,1,4)};
 const glow=(p,w,h,d,x,y,z,c)=>{const m=new THREE.Mesh(geo.box,new THREE.MeshStandardMaterial({color:'#10202b',emissive:c,emissiveIntensity:.9,roughness:.4}));m.scale.set(w,h,d);m.position.set(x,y,z);p.add(m);return m;};
 function sign(w,h,cw=512){const c=document.createElement('canvas');c.width=cw;c.height=Math.round(cw*h/w);const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map,depthTest:false,transparent:true}));s.scale.set(w,h,1);s.renderOrder=20;let key='';
  s.userData.set=(title,sub,{bg='#26343f',fg='#fff',subfg='#cfe3ee',bar=null}={})=>{const pc=bar==null?null:Math.round(Math.max(0,Math.min(1,bar))*20)/20,k=title+'|'+sub+bg+pc;if(k===key)return;key=k;const x=c.getContext('2d'),W=c.width,H=c.height;x.clearRect(0,0,W,H);x.fillStyle=bg;x.beginPath();x.roundRect(4,4,W-8,H-8,H*.22);x.fill();
   x.textAlign='center';x.textBaseline='middle';x.fillStyle=fg;x.font=`900 ${Math.round(H*(sub?.4:.5))}px system-ui`;x.fillText(title,W/2,sub?H*.36:pc!=null?H*.4:H/2,W-30);if(pc!=null){x.fillStyle='#ffffff40';x.beginPath();x.roundRect(W*.08,H*.68,W*.84,H*.15,H*.07);x.fill();if(pc>0){x.fillStyle='#ffd23f';x.beginPath();x.roundRect(W*.08,H*.68,W*.84*pc,H*.15,H*.07);x.fill();}}if(sub){x.fillStyle=subfg;x.font=`700 ${Math.round(H*.24)}px system-ui`;x.fillText(sub,W/2,H*.74,W-30);}map.needsUpdate=true;};
  return s;}
 const emoji=(e,size=1.4)=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');x.font='96px system-ui';x.textAlign='center';x.textBaseline='middle';x.fillText(e,64,72);const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map,transparent:true}));s.scale.set(size,size,1);return s;};
 // The icon above a carrier changes at every trip: one picture per icon, shared by everyone.
 const badges=new Map(),badge=icon=>{let b=badges.get(icon);if(!b){b=emoji(icon,.75);badges.set(icon,b);}return b.clone();},unsign=s=>{scene.remove(s);s.material.map.dispose();s.material.dispose();};
 // ---- Room: floor, back and left walls ----
 const B=game.bounds,fixed=new THREE.Group(),W=B.x1-B.x0+3,D=B.z1-B.z0+3,cxr=(B.x0+B.x1)/2,czr=(B.z0+B.z1)/2,[FK,FC,WK,WC]=ROOMS[game.id]??['concrete',game.floor??'#e4e9ee','paint',game.wall??'#f2f4f6'];scene.add(fixed);
 const wallMat=WK?made(WC,WK):null,dress=m=>{m.material=wallMat;return m;},yard=game.outdoor?null:apron(scene,cxr,czr,W,D,game.bg);
 if(game.outdoor){const f=new THREE.Mesh(new THREE.PlaneGeometry(W+70,D+70),made(new THREE.Color(FC??game.floor??'#a9cf86').multiplyScalar(.76),FK));f.rotation.x=-Math.PI/2;f.position.set(cxr,-.02,czr);f.receiveShadow=true;scene.add(f);}
 // A place that grows towards the back (`game.back(S)`: where it ends now) gets a floor and walls that stretch with it.
 let stretch=null;if(game.back){const f=new THREE.Mesh(new THREE.PlaneGeometry(1,1),made(FC,FK));f.rotation.x=-Math.PI/2;f.receiveShadow=true;scene.add(f);
  const wall=dress(box(scene,W,3.6,.3,cxr,1.8,0,'#ffffff')),side=dress(box(scene,.3,3.6,1,B.x0-1.5,1.8,0,'#ffffff')),foot=box(scene,W,.2,.3,cxr,.1,0,'#9aa8b1',false),k=side.scale.z;let last=null;
  stretch=S=>{const z0=game.back(S);if(z0===last)return;last=z0;const d=B.z1-z0+3,c=(z0+B.z1)/2;f.scale.set(W,d,1);f.position.set(cxr,0,c);side.scale.z=k*d;side.position.z=c;yard.slab.scale.z=(d+1.4)/(D+1.4);yard.slab.position.z=c;wall.position.z=z0-1.5;foot.position.z=z0-1.3;};}
 else if(!game.outdoor){const f=new THREE.Mesh(new THREE.PlaneGeometry(W,D),made(FC,FK));f.rotation.x=-Math.PI/2;f.position.set(cxr,0,czr);f.receiveShadow=true;scene.add(f);
  dress(box(fixed,W,3.6,.3,cxr,1.8,B.z0-1.5,'#ffffff'));dress(box(fixed,.3,3.6,D,B.x0-1.5,1.8,czr,'#ffffff'));box(fixed,W,.2,.3,cxr,.1,B.z0-1.3,'#9aa8b1',false);}
 const api={THREE,scene,sun,hemi,renderer,camera,group:fixed,mat,box,cyl,ball,glow,sign,emoji,B,stations:game.stations};
 const D0=decor?.(api)??{};const colors=D0.colors??{};bakeGroup(fixed);
 const committee=comexRoom(scene,roomAt(game.id,B));
 // ---- Stations: a pad to stand on and a label ----
 const pads={},labels={};
 for(const [id,S] of Object.entries(game.stations)){const c=colors[id]??'#4a90e8',m=new THREE.Mesh(new THREE.CylinderGeometry(1,1,.07,32),ring(c,.4));m.scale.set(1.15,1,1.15);m.position.set(S.x,.06,S.z+PAD*.5);scene.add(m);pads[id]=m;
  const l=sign(3.1,.72);l.position.set(S.x,3.1,S.z-.2);scene.add(l);labels[id]=l;}
 // ---- Robots and the director ----
 // What a character carries: a real object in its hands when the business draws one (`held`), the icon above its head otherwise.
 const carried=(g,icon)=>{const k=icon??'';if(g.userData.ck===k)return;g.userData.ck=k;const H=D0.held;if(H&&g.userData.back){const b=g.userData.back;b.clear();const o=icon&&H[icon]?.();if(o){b.add(o);if(g.userData.cs){g.remove(g.userData.cs);g.userData.cs=null;}return;}}if(g.userData.cs){g.remove(g.userData.cs);g.userData.cs=null;}if(icon){const e=badge(icon);e.position.set(0,1.95,0);e.renderOrder=17;g.add(e);g.userData.cs=e;}};
 const hero=D0.hero??person({shirt:'#2b6fd6',seed:0,...D0.look}),helpers=new Map(),popups=new Map();scene.add(hero);let showMissions=false;
 const tagOf=(g,h)=>{const t=sign(.85,.55,256);t.position.set(0,1.95,0);g.add(t);g.userData.tag=t;return t;};
 const drop=g=>{scene.remove(g);release(g);const t=g.userData.tag;if(t){t.material.map.dispose();t.material.dispose();}};
 const missionIcon=id=>game.missions.find(m=>m.id===id)?.icon??'';
 const POP={money:'#2f9e4f',info:'#26343f',bad:'#e8483a'};
 let t=0,face=0;
 // The part of the place that is in use (`game.view`): the camera frames it and widens smoothly as the business grows.
 const cam={x:cxr,z:czr,w:W,d:D,on:false},seen=()=>cam;
 const frameView=dt=>{const V=game.view?.(getState());if(!V)return;const k=cam.on?Math.min(1,dt*1.5):1,to={x:(V.x0+V.x1)/2,z:(V.z0+V.z1)/2,w:V.x1-V.x0+3,d:V.z1-V.z0+3};cam.on=true;for(const q of ['x','z','w','d'])cam[q]+=(to[q]-cam[q])*k;};
 function resize(){const w=canvas.clientWidth||innerWidth,h=canvas.clientHeight||innerHeight;fitCanvas(renderer,w,h);
  const a=w/h;if(game.fit){const q=seen(),W=q.w,D=q.d,hw=(W*.937+D*.35)/2,hh=(D*.937+W*.35)/2*.8+1,v=Math.max(hh*(a<1?1:1.12),hw/a*(a<1?.62:1.02))/zoom();camera.top=v;camera.bottom=-v;camera.left=-v*a;camera.right=v*a;camera.updateProjectionMatrix();return;}
  // `game.span`: how much of a wide place an upright phone shows; the view then follows the director.
  const v=(a<1?(game.span??B.x1-B.x0)/a*.78:(B.z1-B.z0)*(h<500?.94:1.05))/zoom();camera.top=v;camera.bottom=-v;camera.left=-v*a;camera.right=v*a;camera.updateProjectionMatrix();}
 function update(dt){t+=dt;const S=getState();stretch?.(S);frameView(dt);resize();
  // director
  const p=S.player;let da=p.heading-face;da=Math.atan2(Math.sin(da),Math.cos(da));face+=da*Math.min(1,dt*12);hero.rotation.y=face;hero.position.set(p.x,0,p.z);carried(hero,p.carry?.icon);pose(hero,t,{move:p.moving,carry:!!p.carry,work:!!p.working&&!p.moving});
  // stations: the pad glows with how much work waits there
  for(const id of Object.keys(game.stations)){const pr=game.pressure(S,id),m=pads[id].material;m.emissiveIntensity=.25+.5*Math.min(1,pr)+(p.working===id?.5:0)+(pr>.8?.15*Math.sin(t*6):0);
   {const k=Math.min(1,1/Math.sqrt(zoom()));labels[id].scale.set(3.1*k,.72*k,1);}labels[id].userData.set(game.stations[id].icon+' '+game.stations[id].label,pr>.8?'à traiter !':p.working===id?'vous y travaillez':'',{bg:pr>.8?'#e8483a':p.working===id?'#2f9e4f':'#26343f'});}
  // robots
  for(const h of S.helpers){let g=helpers.get(h.id);if(!g){g=D0.robotModel?.(h)??robot(colors[h.loop]??D0.team??'#4a90e8',.95,mat);tagOf(g,h);helpers.set(h.id,g);scene.add(g);}
   g.position.set(h.x,0,h.z);carried(g,h.carry);pose(g,t,{move:h.moving,carry:!!h.carry,work:!h.moving&&h.loop!=='rest'&&(h.job?true:h.st==null&&(h.load??0)>.4)});let d=h.heading-g.rotation.y;d=Math.atan2(Math.sin(d),Math.cos(d));g.rotation.y+=d*Math.min(1,dt*10);
   if(g.userData.accent)g.userData.accent.material=mat(colors[h.at??h.loop]??D0.team??'#4a90e8');g.scale.setScalar(1+.03*h.vit);if(g.userData.b2){g.userData.b2.visible=h.auto>=2;g.userData.b3.visible=h.auto>=3;}
   const tag=g.userData.tag;tag.visible=showMissions||h.loop==='rest';{const k=Math.min(1,1/Math.sqrt(zoom()));tag.scale.set(.85*k,.55*k,1);}tag.userData.set(missionIcon(h.loop),'',{bg:h.loop==='rest'?'#9aa8b1':'#26343f'});}
  for(const [id,g] of helpers)if(!S.helpers.some(h=>h.id===id)){drop(g);helpers.delete(id);}
  // floating texts
  for(const q of S.popups){let sp=popups.get(q.id);if(!sp){sp=sign(2.6,.5);sp.userData.set(q.text,'',{bg:POP[q.kind]??POP.info});sp.material.depthTest=false;scene.add(sp);popups.set(q.id,sp);}sp.position.set(q.x,2.2+q.t*.9,q.z);sp.material.opacity=Math.max(0,1-Math.max(0,q.t-1.2)/.6);}
  for(const [id,sp] of popups)if(!S.popups.some(q=>q.id===id)){unsign(sp);popups.delete(id);}
  D0.dynamic?.(S,t);committee.update(t,S.gov);
  {const f=Math.max(camera.right<camera.top?(game.span?1:game.fit?.85:0):0,Math.max(0,Math.min(1,(zoom()-1)/.7))),k=Math.min(1,dt*4),tx=cam.x+(S.player.x-cam.x)*f,tz=cam.z+(S.player.z-cam.z)*f,ux=camera.userData.fx??tx,uz=camera.userData.fz??tz,fx=ux+(tx-ux)*k,fz=uz+(tz-uz)*k;camera.userData.fx=fx;camera.userData.fz=fz;camera.position.set(fx+6,22,fz+16);camera.lookAt(fx,0,fz-.5);sun.target.position.set(fx,0,fz);}
  renderer.render(scene,camera);}
 function pickHelper(cx,cy){const r=canvas.getBoundingClientRect(),v=new THREE.Vector3();let best=null,bd=48;for(const [id,g] of helpers){g.getWorldPosition(v);v.y+=.7;v.project(camera);const d=Math.hypot(r.left+(v.x+1)/2*r.width-cx,r.top+(1-v.y)/2*r.height-cy);if(d<bd){bd=d;best=id;}}return best;}
 const ray=new THREE.Raycaster(),plane=new THREE.Plane(new THREE.Vector3(0,1,0),0);
 function ground(cx,cy){const r=canvas.getBoundingClientRect(),q=new THREE.Vector3();ray.setFromCamera(new THREE.Vector2((cx-r.left)/r.width*2-1,1-(cy-r.top)/r.height*2),camera);return ray.ray.intersectPlane(plane,q)?{x:q.x,z:q.z}:null;}
 const floorTiles=game.tiles?createTiles(THREE,scene,money):null;
 return {update,tiles:st=>floorTiles?.update(st),camera,three:scene,renderer,ground,select:v=>D0.select?.(v),pickHelper,comexAt:(x,y)=>committee.touched(canvas,camera,x,y),setShowMissions(v){showMissions=!!v;},reset(){for(const g of helpers.values())drop(g);helpers.clear();for(const sp of popups.values())unsign(sp);popups.clear();}};}

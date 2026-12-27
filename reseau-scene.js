import * as THREE from 'three';
import {bakeGroup} from './static-bake.js';
import {studio,look,kit,person,pose,release} from './models.js';
import {zoom,initZoom,onZoom} from './zoom.js';
import {MARKETS,UNIT,SCALES,marketsOf,infoOf,share} from './expand.js';
import {PB,PK,findOf,listOf,nameOf,siteYear,siteFactor} from './network.js';
import {money as fmtM,num as fmtN} from './money.js';

// The network seen as miniatures on the table of the head office: one tray per market, one small restaurant per site. What is drawn is the real
// state of each site: the colour of its walls (wear), its equipment, its works, its customers (its sales) and the bubble of what it asks for.
const CW=2.9,CD=3.3,COLS=4,MAX=12,W=COLS*CW+1,BACK=2.6,YAW=Math.atan2(6,15),CY=Math.cos(YAW),SY=Math.sin(YAW),STEP=(W+1.1)/CY; // the trays follow the line of the screen
export function createNetScene(canvas,getView,{onPick}){
 initZoom(canvas);
 const renderer=new THREE.WebGLRenderer({canvas,antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.setClearColor('#b7c9d6');
 const scene=new THREE.Scene(),camera=new THREE.OrthographicCamera(-12,12,9,-9,.1,260),sun=new THREE.DirectionalLight('#fff4e0',1.75),small=matchMedia('(max-width:700px),(pointer:coarse)').matches;
 sun.castShadow=true;sun.shadow.mapSize.set(small?1024:2048,small?1024:2048);Object.assign(sun.shadow.camera,{left:-32,right:32,top:32,bottom:-32,near:1,far:110});sun.shadow.normalBias=.04;const hemi=new THREE.HemisphereLight('#ffffff','#8fa3b0',1.15);scene.add(sun,sun.target,hemi);
 const mats=new Map(),mat=c=>{if(!mats.has(c))mats.set(c,look(c));return mats.get(c);},{box,cyl,ball}=kit(mat);studio(renderer,scene,hemi);
 const cone=new THREE.ConeGeometry(1,1,9),up=(g,r,h,x,y,z,c)=>{const o=new THREE.Mesh(cone,mat(c));o.scale.set(r,h,r);o.position.set(x,y,z);o.castShadow=true;g.add(o);return o;};
 {const f=new THREE.Mesh(new THREE.PlaneGeometry(400,400),new THREE.MeshStandardMaterial({color:'#a9bac6',roughness:.9}));f.rotation.x=-Math.PI/2;f.position.y=-.42;f.receiveShadow=true;scene.add(f);}
 function sign(w,h,cw=512){const c=document.createElement('canvas');c.width=cw;c.height=Math.round(cw*h/w);const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;const s=new THREE.Sprite(new THREE.SpriteMaterial({map,depthTest:false,transparent:true}));s.scale.set(w,h,1);s.renderOrder=20;let key='';
  s.userData.set=(title,sub,bg='#26343f')=>{const k=title+'|'+sub+bg;if(k===key)return;key=k;const x=c.getContext('2d'),A=c.width,B=c.height;x.clearRect(0,0,A,B);x.fillStyle=bg;x.beginPath();x.roundRect(4,4,A-8,B-8,B*.24);x.fill();x.textAlign='center';x.textBaseline='middle';x.fillStyle='#fff';x.font=`900 ${Math.round(B*(sub?.4:.52))}px system-ui`;x.fillText(title,A/2,sub?B*.35:B/2,A-30);if(sub){x.font=`700 ${Math.round(B*.29)}px system-ui`;x.fillText(sub,A/2,B*.73,A-30);}map.needsUpdate=true;};return s;}
 const icons=new Map(),icon=e=>{if(!icons.has(e)){const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');x.fillStyle='#fff';x.strokeStyle='#26343f';x.lineWidth=6;x.beginPath();x.arc(64,56,48,0,7);x.fill();x.stroke();x.fillStyle='#26343f';x.beginPath();x.moveTo(50,100);x.lineTo(78,100);x.lineTo(64,124);x.fill();x.font='56px system-ui';x.textAlign='center';x.textBaseline='middle';x.fillText(e,64,60);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;icons.set(e,new THREE.SpriteMaterial({map:t,depthTest:false,transparent:true}));}
  const s=new THREE.Sprite(icons.get(e));s.scale.set(1.25,1.25,1);s.renderOrder=22;return s;};
 // ---- One miniature. Sites are drawn at the middle of their cell, the front towards the player ----
 const WALL=e=>e>=75?'#f6ecd6':e>=62?'#ddd0b0':'#a99f88';
 function burger(g,x,y,z,k=1){cyl(g,.34*k,.1*k,x,y,z,'#d9963f');cyl(g,.36*k,.08*k,x,y+.1*k,z,'#5b3420');cyl(g,.38*k,.04*k,x,y+.16*k,z,'#5fae3e');ball(g,.35*k,x,y+.2*k,z,'#e0a04c',.62);}
 function house(g,x,z,k,roof,wall){box(g,1.7*k,.9*k,1.3*k,x,.45*k,z,wall);box(g,1.92*k,.15*k,1.52*k,x,.97*k,z,roof);box(g,.95*k,.5*k,.05,x-.24*k,.42*k,z+.66*k,'#7fc4e8',false);box(g,.36*k,.66*k,.05,x+.52*k,.34*k,z+.66*k,'#5b4636',false);}
 function site(g,s,x,z,u){const own=s.k==='own',roof=own?'#d8342a':'#2b6fb0',wall=WALL(s.e);box(g,2.6,.06,2.9,x,.05,z,'#c3cace',false);
  if(u>=100){box(g,1.5,3,1.1,x,1.5,z-.55,own?'#8fb7cf':'#7f9fc6');for(let i=0;i<4;i++)box(g,1.54,.06,1.14,x,.6+i*.65,z-.55,'#f6f8fa',false);box(g,1.6,.18,1.2,x,3.06,z-.55,roof);house(g,x,z+.45,.62,roof,wall);burger(g,x,3.2,z-.55,.9);}
  else if(u>=10){house(g,x-.62,z-.75,.6,roof,wall);house(g,x+.62,z-.75,.6,roof,wall);house(g,x,z+.4,.72,roof,wall);burger(g,x-.1,.82,z+.4,.8);}
  else{house(g,x,z-.3,1,roof,wall);burger(g,x-.35,1.1,z-.3);for(let i=0;i<5;i++)box(g,.34,.07,.4,x-.68+i*.34,.8,z+.52,i%2?roof:'#ffffff',false);}
  const f=u>=100?z+.95:u>=10?z+1:z+.62;
  // What has been rolled out: kiosks in front, the pickup counter on the side, the kitchen's chimney, the star of the premium menu.
  for(let i=0;i<Math.min(2,s.q.borne);i++){box(g,.15,.46,.1,x-1.05+i*.24,.29,f+.32,'#26343f');box(g,.11,.2,.02,x-1.05+i*.24,.4,f+.38,'#5fd0ff',false);}
  if(s.q.retrait)box(g,.42,.62,.62,x+1.02,.34,z-.1,'#f2a33a');if(s.q.cuisine)cyl(g,.12,.5,x+.62,u>=10?.85:1.28,z-.55,'#9aa8b1');if(s.q.prix){ball(g,.13,x+.05,u>=100?3.75:u>=10?1.3:1.55,u>=100?z-.55:z-.3,'#f4c542');}
  if(!own){cyl(g,.035,1.5,x-1.12,.75,z-1.1,'#8796a0');box(g,.5,.3,.03,x-.86,1.36,z-1.1,s.c<50?'#e8483a':'#2b6fb0');}
  if(s.w){for(const [a,b] of [[-1,-1.05],[1,-1.05],[-1,.6],[1,.6]])cyl(g,.045,1.5,x+a,.75,z+b,'#f2b233');for(const y of [.55,1.15]){box(g,2.05,.06,.12,x,y,z+.62,'#c98f4e',false);box(g,.12,.06,1.7,x-1.02,y,z-.2,'#c98f4e',false);}for(let i=0;i<4;i++)box(g,.4,.26,.06,x-.75+i*.5,.2,z+1.15,i%2?'#ffffff':'#e8483a');}}
 function build(g,x,z){box(g,2.5,.05,2.7,x,.03,z,'#b9a77a',false);box(g,1.7,.14,1.3,x,.12,z-.3,'#c9ced1');for(const [a,b] of [[-.8,-.9],[.8,-.9],[-.8,.3],[.8,.3]])box(g,.12,.95,.12,x+a,.6,z+b,'#9aa8b1');cyl(g,.06,2.5,x+1.05,1.25,z-1,'#f2b233');box(g,1.7,.1,.1,x+.4,2.45,z-1,'#f2b233');box(g,.03,.8,.03,x-.3,2.05,z-1,'#26343f',false);for(let i=0;i<4;i++)box(g,.4,.26,.06,x-.75+i*.5,.2,z+1.1,i%2?'#ffffff':'#e8483a');}
 // ---- What stands behind the sites of a market: its landscape ----
 const DECOR={r1(g,z){box(g,6.4,1.5,1.3,-1.6,.75,z,'#d5dde3');box(g,6.6,.16,1.5,-1.6,1.55,z,'#8a9aa6');box(g,1.6,1,.1,-1.6,.5,z+.68,'#7fc4e8',false);for(let i=0;i<4;i++){box(g,.04,.02,1,2.6+i*.8,.02,z+.1,'#ffffff',false);if(i<3){box(g,.5,.26,.9,3+i*.8,.2,z+.1,['#d8342a','#4a90e8','#f2b233'][i]);box(g,.42,.2,.45,3+i*.8,.42,z+.05,'#26343f');}}},
  r2(g,z){box(g,W-.6,.08,1.1,0,.04,z,'#a09684',false);for(let i=0;i<16;i++)box(g,.16,.05,.95,-5.6+i*.75,.1,z,'#6e5238',false);for(const d of [-.3,.3])box(g,W-.6,.06,.07,0,.15,z+d,'#9aa8b1',false);for(let i=0;i<3;i++){box(g,2.3,.8,.7,-3.6+i*2.45,.62,z,i?'#f6f8fa':'#d8342a');box(g,1.9,.26,.72,-3.6+i*2.45,.76,z,'#26343f',false);}},
  r3(g,z){for(const d of [-.35,.35]){const a=box(g,.09,2.5,.09,-3.6+d,1.15,z,'#9aa8b1');a.rotation.z=d*.55;}up(g,1,1.1,.4,1.75,z,'#e8483a');cyl(g,.9,.9,.4,.6,z,'#f6ecd6');up(g,.75,.9,3.2,1.55,z,'#f2b233');cyl(g,.68,.9,3.2,.6,z,'#ffffff');},
  sud(g,z){box(g,W-.5,.04,1.5,0,.03,z,'#e9d6a2',false);for(const x of [-4.6,-.6,3.8]){cyl(g,.09,1.7,x,.85,z,'#8a5a3a');ball(g,.62,x,1.8,z,'#4c9040',.45);}for(const [x,c] of [[-2.7,'#e8483a'],[1.6,'#3a8ee0']]){cyl(g,.035,.95,x,.48,z,'#ffffff');up(g,.6,.35,x,1.05,z,c);}},
  ouest(g,z){box(g,W-.4,.05,1.7,0,.03,z,'#4fa3d9',false);for(const x of [-3.4,2.6]){box(g,1.2,.25,.5,x,.18,z,'#f6f8fa');cyl(g,.035,1.2,x,.8,z,'#8a5a3a');box(g,.03,.8,.6,x+.12,.85,z,'#ffffff',false);}cyl(g,.3,1.7,5.2,.85,z,'#f6f8fa');cyl(g,.32,.3,5.2,1.2,z,'#d8342a');up(g,.36,.4,5.2,1.9,z,'#d8342a');},
  est(g,z){for(let i=0;i<11;i++){const h=1.2+(i*7%5)*.2;cyl(g,.08,.4,-5.4+i*1.08,.2,z+(i%2)*.5-.2,'#6e4b2a');up(g,.45,h,-5.4+i*1.08,.35+h/2,z+(i%2)*.5-.2,i%3?'#3b7d48':'#2f6b45');}},
  eur(g,z){for(let i=0;i<4;i++)ball(g,1,-4.6+i*3,-.1,z,['#6fa35a','#7dae58'][i%2],.7);for(const x of [-3,.2,3.2]){cyl(g,.07,1.1,x,.9,z,'#f6f8fa');for(let k=0;k<3;k++){const b=box(g,.08,.62,.04,x+Math.sin(k*2.09)*.28,1.5+Math.cos(k*2.09)*.28,z+.1,'#ffffff',false);b.rotation.z=-k*2.09;}}},
  amn(g,z){box(g,W-.5,.04,1.5,0,.03,z,'#d9a066',false);for(const [x,h] of [[-4.6,1.5],[-3.4,1],[3.9,1.8],[5,1.1]])box(g,1,h,.9,x,h/2,z,'#b8653a');for(const x of [-1.4,1.3]){cyl(g,.16,1.2,x,.6,z,'#4c9040');box(g,.6,.16,.16,x,.7,z,'#4c9040');cyl(g,.09,.4,x-.3,.9,z,'#4c9040');cyl(g,.09,.4,x+.3,.95,z,'#4c9040');}},
  asi(g,z){for(const x of [-4.8,-2.9,2.7,4.7]){cyl(g,.09,.9,x,.45,z,'#6e4b2a');ball(g,.62,x,1.25,z,'#f0a8c0',.75);}for(const d of [-.8,.8])cyl(g,.09,1.7,d,.85,z,'#c8342a');box(g,2.3,.14,.24,0,1.72,z,'#c8342a');box(g,1.9,.1,.16,0,1.35,z,'#c8342a');}};
 const GROUND={r1:'#9fabb3',r2:'#b3a88f',r3:'#84ab58',sud:'#c9b37a',ouest:'#8fae66',est:'#6f9a5c',eur:'#84ab58',amn:'#c79a63',asi:'#93b070'};
 const trays=new Map(),people=[],cash=sign(5.4,1.25),ring=new THREE.Mesh(new THREE.TorusGeometry(1.75,.09,8,40),new THREE.MeshStandardMaterial({color:'#2b6fd6',emissive:'#2b6fd6',emissiveIntensity:.8})),tag=sign(4.6,1.05);ring.rotation.x=Math.PI/2;scene.add(ring,tag,cash);cash.visible=false;
 let near=1,rows=2,t=0,layoutKey='',spots=new Map(),center={x:0,z:0},span={w:0,d:0};
 const pan={x:0,z:0,tx:0,tz:0};
 function clear(T){scene.remove(T.g);T.g.traverse(o=>{if(o.isMesh&&o.userData.baked)o.geometry.dispose();});for(const s of T.sprites){scene.remove(s);if(s.userData.set){s.material.map.dispose();s.material.dispose();}}for(let i=people.length-1;i>=0;i--)if(people[i].m===T.id){scene.remove(people[i].g);release(people[i].g);people.splice(i,1);}}
 // The sites drawn in a market: those that ask for something first, then in order; the ones under way last.
 function chosen(c,id){const L=listOf(c,id),hot=s=>c.net.pb.some(p=>p.i===s.i)?2:s.w?1:0,q=c.mk[id].q.flatMap(j=>Array.from({length:Math.min(4,j[2])},()=>j)),room=Math.max(1,MAX-Math.min(4,q.length));
  const show=L.length>room?[...L].sort((a,b)=>hot(b)-hot(a)||a.i-b.i).slice(0,room).sort((a,b)=>a.i-b.i):L;return {show,q:q.slice(0,MAX-show.length),more:c.mk[id].own+c.mk[id].fr-show.length};}
 function tray(id,V,cx,cz){const c=V.c,I=infoOf(V.kind,id),u=UNIT[I.sc],{show,q,more}=chosen(c,id),D=rows*CD+BACK+.6,g=new THREE.Group(),T={id,g,sprites:[],x:cx,z:cz};g.position.set(cx,0,cz);
  box(g,W+.4,.4,D+.4,0,-.22,0,'#8a6a4a');box(g,W,.1,D,0,-.03,0,GROUND[id],false);const zb=-D/2+BACK/2;DECOR[id]?.(g,zb);
  const cell=n=>[(n%COLS-(COLS-1)/2)*CW,-D/2+BACK+.3+CD*(Math.floor(n/COLS)+.5)];
  show.forEach((s,n)=>{const [x,z]=cell(n);site(g,s,x,z,u);spots.set(s.i,{x:cx+x,z:cz+z,u});const pb=c.net.pb.find(p=>p.i===s.i),e=pb?PB[pb.k].i:s.w?'🚧':s.k==='own'&&!s.d?'👤':s.k==='fr'&&s.c<50?'⚠️':s.e<62?'🔧':null;
   if(e){const b=icon(e);b.position.set(cx+x,u>=100?4.6:2.5,cz+z-.3);b.userData={y:b.position.y,hot:!!pb};scene.add(b);T.sprites.push(b);}
   const k=siteFactor(c,s),n2=pb?.k==='file'?4:Math.max(1,Math.min(3,Math.round(2*k)));for(let i=0;i<(small?Math.min(n2,2):n2)&&people.length<(small?26:44);i++){const p=person({scale:.62,seed:s.i*3+i,shirt:['#4a78b8','#d8342a','#f2b233','#3f9a4f','#8e5fd0'][(s.i+i)%5]});scene.add(p);people.push({g:p,m:id,x:cx+x+(i-1)*.42,z:cz+z+.75,q:i,wait:pb?.k==='file',ph:((s.i*7+i*13)%20)/20});}});
  q.forEach((j,n)=>{const [x,z]=cell(show.length+n);build(g,x,z);const s=sign(1.9,.62,256);s.userData.set(`${j[0]==='fr'?'🤝':'🏗️'} ${j[1]} mois`,'','#a1792d');s.position.set(cx+x,2.9,cz+z);scene.add(s);T.sprites.push(s);});
  scene.add(g);bakeGroup(g);for(const m of g.children)if(m.isMesh)m.userData.baked=true;const top=sign(7.4,1.5,640);top.position.set(cx,3.7,cz-D/2+.6);scene.add(top);T.sprites.push(top);T.top=top;T.more=more;
  if(id==='r3'){const w=new THREE.Group(),r=new THREE.Mesh(new THREE.TorusGeometry(1.25,.06,8,30),mat('#d8342a'));w.add(r);for(let i=0;i<8;i++){const a=i*Math.PI/4,b=box(w,.05,1.25,.05,Math.sin(a)*.62,Math.cos(a)*.62,0,'#ffffff',false);b.rotation.z=-a;box(w,.26,.26,.26,Math.sin(a)*1.25,Math.cos(a)*1.25,0,['#f2b233','#4a90e8','#3f9a4f'][i%3]);}w.position.set(-3.6,2.35,zb);g.add(w);T.wheel=w;}
  return T;}
 const keyOf=(c,id)=>{const {show,q,more}=chosen(c,id);return JSON.stringify([show.map(s=>[s.i,s.k,s.e>=75?2:s.e>=62?1:0,!!s.d,PK.map(k=>Math.min(2,s.q[k])),!!s.w,s.c<50,c.net.pb.find(p=>p.i===s.i)?.k,Math.round(2*siteFactor(c,s))]),q.map(j=>[j[0],j[1]]),more]);};
 function sync(V){const L=marketsOf(SCALES[V.sc].id),wide=innerWidth/innerHeight>1,need=Math.max(2,...L.map(id=>{const {show,q}=chosen(V.c,id);return Math.ceil((show.length+q.length)/COLS);})),k=V.sc+'|'+wide+'|'+need,D=need*CD+BACK+.6;rows=need;
  if(k!==layoutKey){const keep=layoutKey.split('|',2).join()===k.split('|',2).join();layoutKey=k;for(const T of trays.values())clear(T);trays.clear();spots.clear();span=wide?{w:2*STEP+W*CY+D*SY,d:D}:{w:W,d:3*D+5};if(!keep){pan.fresh=true;pan.tx=pan.tz=pan.x=pan.z=0;if(!wide){pan.tz=pan.z=-(D+2.8)*.7;pan.tx=pan.x=pan.z*SY/CY;}}}
  const turned=pan.fresh;pan.fresh=false;L.forEach((id,i)=>{const key=keyOf(V.c,id),T=trays.get(id);if(T?.key!==key){if(T){for(const s of listOf(V.c,id))spots.delete(s.i);clear(T);}const N=tray(id,V,wide?(i-1)*STEP*CY:(i-1)*(D+2.8)*SY/CY,wide?-(i-1)*STEP*SY:(i-1)*(D+2.8));N.key=key;trays.set(id,N);}
   const X=trays.get(id),I=infoOf(V.kind,id),n=(V.c.mk[id].own+V.c.mk[id].fr)*UNIT[I.sc];X.top.userData.set(`${I.i} ${I.n}`,`${fmtN(n)} restaurant${n>1?'s':''} · ${share(V.c,V.kind,id,V.note).toLocaleString('fr-FR',{maximumFractionDigits:1})} % du marché`);});if(turned&&spots.has(V.sel)){const s=spots.get(V.sel);pan.tx=s.x;pan.tz=s.z;}}
 // ---- Pan, tap ----
 let drag=null;const ray=new THREE.Raycaster(),plane=new THREE.Plane(new THREE.Vector3(0,1,0),0),hit=new THREE.Vector3();
 const ground=(x,y)=>{const r=canvas.getBoundingClientRect();ray.setFromCamera(new THREE.Vector2((x-r.left)/r.width*2-1,1-(y-r.top)/r.height*2),camera);return ray.ray.intersectPlane(plane,hit)?{x:hit.x,z:hit.z}:null;};
 canvas.addEventListener('pointerdown',e=>{drag={id:e.pointerId,x:e.clientX,y:e.clientY,at:ground(e.clientX,e.clientY),far:0};canvas.setPointerCapture?.(e.pointerId);});
 canvas.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;drag.far=Math.max(drag.far,Math.hypot(e.clientX-drag.x,e.clientY-drag.y));if(drag.far<8)return;const p=ground(e.clientX,e.clientY);if(!p||!drag.at)return;move(drag.at.x-p.x,drag.at.z-p.z);place();});
 const lim=(v,m)=>Math.max(-m,Math.min(m,v));function move(dx,dz){pan.tx=pan.x=lim(pan.x+dx,span.w/2+2);pan.tz=pan.z=lim(pan.z+dz,span.d/2+2);}
 const stop=e=>{if(!drag||drag.id!==e.pointerId)return;const d=drag;drag=null;if(e.type==='pointerup'&&d.far<8)onPick(pick(e.clientX,e.clientY));};canvas.addEventListener('pointerup',stop);canvas.addEventListener('pointercancel',stop);
 // A site is picked by the point of the ground touched, or by its walls: the nearest of the two within a cell.
 function pick(x,y){let best=null,bd=1.75;for(const h of [0,.9]){plane.constant=-h;const p=ground(x,y);plane.constant=0;if(!p)continue;for(const [i,s] of spots){const d=Math.max(Math.abs(p.x-s.x)/CW,Math.abs(p.z-s.z+(h?.3:0))/CD)*3.4;if(d<bd){bd=d;best=i;}}}return best;}
 const keys=new Set();addEventListener('keydown',e=>{if(/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName))return;const k={arrowup:'u',z:'u',w:'u',arrowdown:'d',s:'d',arrowleft:'l',q:'l',a:'l',arrowright:'r',d:'r'}[e.key.toLowerCase()];if(k){keys.add(k);e.preventDefault();}});addEventListener('keyup',e=>keys.delete({arrowup:'u',z:'u',w:'u',arrowdown:'d',s:'d',arrowleft:'l',q:'l',a:'l',arrowright:'r',d:'r'}[e.key.toLowerCase()]));addEventListener('blur',()=>keys.clear());
 function place(){const w=canvas.clientWidth||innerWidth,h=canvas.clientHeight||innerHeight;if(canvas.width!==Math.round(w*renderer.getPixelRatio())||canvas.height!==Math.round(h*renderer.getPixelRatio()))renderer.setSize(w,h,false);
  const {side:wide=0,low=0}=getView(),side=w>900?wide:0,a=w/h,free=(w-side)/w,v=(a<1?Math.max(13,8.6/a):Math.max(9.5,(span.w/2+.8)/(a*free)))/near/zoom(),off=side/h*v,down=w>900?0:low/h*v;camera.top=v-down;camera.bottom=-v-down;camera.left=-v*a+off;camera.right=v*a+off;camera.updateProjectionMatrix();
  const x=center.x+pan.x,z=center.z+pan.z;camera.position.set(x+6*2.6,20*2.6,z+15*2.6);camera.lookAt(x,0,z);camera.updateMatrixWorld();sun.position.set(x+8,30,z+12);sun.target.position.set(x,0,z);}
 onZoom(place);let cashAt=-9;canvas.style.cursor='grab';
 return {camera,three:scene,renderer,pick,spots,
  home(){if(innerWidth>900)pan.tx=pan.tz=0;},
  focus(i){const s=spots.get(i);if(s){pan.tx=s.x;pan.tz=s.z;}},
  paid(v){cash.userData.set(`${v<0?'−':'+'}${fmtM(Math.abs(v))}`,'résultat du mois, au QG',v<0?'#b3261e':'#24823f');cashAt=t;},
  update(dt){t+=dt;const V=getView();if(!V.c)return;sync(V);const sp=14*dt;if(keys.size)move((keys.has('r')-keys.has('l'))*sp*Math.cos(YAW)+(keys.has('d')-keys.has('u'))*sp*Math.sin(YAW),(keys.has('d')-keys.has('u'))*sp*Math.cos(YAW)-(keys.has('r')-keys.has('l'))*sp*Math.sin(YAW));
   near+=((V.sel!=null&&spots.has(V.sel)?(innerWidth>900?1.6:1.2):1)-near)*Math.min(1,dt*4);pan.x+=(pan.tx-pan.x)*Math.min(1,dt*5);pan.z+=(pan.tz-pan.z)*Math.min(1,dt*5);place();
   for(const T of trays.values()){if(T.wheel)T.wheel.rotation.z=t*.25;for(const s of T.sprites)if(s.userData.y)s.position.y=s.userData.y+(s.userData.hot?.18*Math.sin(t*4+s.position.x):0);}
   // Customers come from the front, reach the door and go back; those of a site with a queue stay in line.
   for(const p of people){if(p.wait){p.g.position.set(p.x,.06,p.z+.1+p.q*.05);p.g.rotation.y=Math.PI;pose(p.g,t+p.ph*9,{});continue;}const f=(t*.07+p.ph)%1,go=f<.35,inn=f>=.35&&f<.6,k=go?f/.35:1-(f-.6)/.4;p.g.visible=!inn;p.g.position.set(p.x+(1-k)*.5,.06,p.z+(1-k)*1.05);p.g.rotation.y=go?Math.PI:0;pose(p.g,t+p.ph*9,{move:true});}
   const s=V.sel!=null?spots.get(V.sel):null,o=s&&findOf(V.c,V.sel);ring.visible=tag.visible=!!o;if(o){ring.position.set(s.x,.1,s.z);tag.position.set(s.x,s.u>=100?5.8:3.9,s.z);tag.userData.set(nameOf(o),`${fmtM(siteYear(V.c,V.kind,o,V.note))} de ventes par an`,o.k==='own'?'#a3271f':'#24598f');}
   cash.visible=t-cashAt<4;if(cash.visible)cash.position.set(center.x+pan.x,5.4+(t-cashAt)*.6,center.z+pan.z);renderer.render(scene,camera);}};}

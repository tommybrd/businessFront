// The look shared by every game: characters with real limbs, clothes and hair, rounded robots, softened edges, leafy trees, and materials that
// answer to the light (steel, wood, paint). Drawing only: nothing here decides anything. A character is one skinned mesh (one draw call) whose
// joints are moved by `pose`; characters of the same look share their geometry.
import * as THREE from 'three';
import {cinema} from './render.js';import {onEnter} from './room.js';import {guardMemory} from './memory.js';
import {ground} from './surfaces.js';
const PI=Math.PI,V=new THREE.Vector3(),C=new THREE.Color(),HSL={h:0,s:0,l:0};
const T=new THREE.Object3D();
// ---- Light: a small room drawn once is what steel and paint reflect ----
// It is the same in every room: drawn once by the 3D engine, then kept from one room to the next.
let lit=null,litBy=null;
function light(renderer){if(litBy===renderer)return lit;const s=new THREE.Scene(),add=(x,y,z,w,h,d,c,m=1)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(m),side:THREE.BackSide}));o.position.set(x,y,z);s.add(o);return o;};
 add(0,0,0,20,12,20,'#b4b2a8');for(const [x,y,z,w,h,d,c] of [[0,5.8,0,9,.1,5,'#ffffff'],[-9.8,1,0,.1,5,6,'#fff1d8'],[9.8,2,3,.1,5,4,'#dcecff']])add(x,y,z,w,h,d,c,5).material.side=THREE.DoubleSide;
 const g=new THREE.PMREMGenerator(renderer);lit=g.fromScene(s,.04).texture;litBy=renderer;g.dispose();s.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});return lit;}
export function studio(renderer,scene,hemi,k=.3){scene.environment=light(renderer);scene.environmentIntensity=k;if(hemi){hemi.color.multiplyScalar(.36);hemi.groundColor.multiplyScalar(.36);}const plain=renderer.render;guardMemory(renderer,scene,cinema(renderer,scene),plain);}
// ---- Materials: what a flat colour of the decor is made of ----
const grain=m=>{m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vGrain;').replace('#include <begin_vertex>','#include <begin_vertex>\n#ifdef USE_BATCHING\nvGrain=position*vec3(length(batchingMatrix[0].xyz),length(batchingMatrix[1].xyz),length(batchingMatrix[2].xyz));\n#else\nvGrain=position*vec3(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz),length(modelMatrix[2].xyz));\n#endif');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vGrain;\nfloat gN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec4 q=fract(sin(vec4(dot(i,vec2(127.1,311.7)),dot(i+vec2(1.,0.),vec2(127.1,311.7)),dot(i+vec2(0.,1.),vec2(127.1,311.7)),dot(i+vec2(1.,1.),vec2(127.1,311.7))))*43758.55);return mix(mix(q.x,q.y,f.x),mix(q.z,q.w,f.x),f.y);}')
   .replace('#include <color_fragment>','#include <color_fragment>\n{float a=vGrain.y*13.+vGrain.z*17.,g=gN(vec2(vGrain.x*1.3,a))*.6+gN(vec2(vGrain.x*3.1+7.,a*2.7))*.4;diffuseColor.rgb*=.8+.36*g;}');};m.customProgramCacheKey=()=>'grain';return m;};
export const kindOfColor=c=>{C.set(c).getHSL(HSL,THREE.SRGBColorSpace);const h=HSL.h*360,{s,l}=HSL;if(s<.2&&l>.5&&l<.82&&(s<.04||(h>185&&h<225)))return 'steel';if(h>16&&h<41&&s>.2&&s<.7&&l>.22&&l<.66)return 'wood';if(l<.26)return 'dark';if(s>.55&&l<.72)return 'paint';return 'plain';};
const KIND={steel:{metalness:.42,roughness:.36},wood:{roughness:.68},dark:{roughness:.45},paint:{roughness:.5},plain:{roughness:.82}};
// Grass: soft light and dark patches with short blades, so that a large field does not read as one flat colour. `size` is the side of the ground.
export const GRASS='#84ab58';
export function grassMap(size,tile=16){const n=512,c=document.createElement('canvas');c.width=c.height=n;const x=c.getContext('2d');x.fillStyle='#e6e6e6';x.fillRect(0,0,n,n);let q=7;const R=()=>(q=q*16807%2147483647)/2147483647,wrap=(u,v,r,f)=>{for(const du of [-n,0,n])for(const dv of [-n,0,n])if(u+du>-r&&u+du<n+r&&v+dv>-r&&v+dv<n+r)f(u+du,v+dv);};
 for(let i=0;i<46;i++){const r=40+R()*80,light=i%2;wrap(R()*n,R()*n,r,(u,v)=>{const g=x.createRadialGradient(u,v,0,u,v,r);g.addColorStop(0,light?'#ffffff40':'#9fa88a38');g.addColorStop(1,light?'#ffffff00':'#9fa88a00');x.fillStyle=g;x.fillRect(u-r,v-r,2*r,2*r);});}
 for(let i=0;i<2600;i++){const h=4+R()*6,s=(R()-.5)*4,col=R()<.5?'#ffffff66':'#7c8a6266';x.strokeStyle=col;x.lineWidth=1.6;wrap(R()*n,R()*n,12,(u,v)=>{x.beginPath();x.moveTo(u,v);x.lineTo(u+s,v-h);x.stroke();});}
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(size/tile,size/tile);t.anisotropy=8;return t;}
// A colour may name what it is painted on: 'wood:#b98a5e', 'tile:#cfe6e2' (dist/surfaces.js).
export function look(c,o={}){if(typeof c==='string'&&c.includes(':')){const [k,q]=c.split(':');return ground(q,k,o);}const k=o.roughness===undefined?kindOfColor(c):'plain',m=new THREE.MeshStandardMaterial({color:c,...KIND[k],...o});return k==='wood'&&!o.map?grain(m):m;}
// ---- Shapes: boxes with softened edges (unit size, to be scaled by w,h,d), foliage, firs ----
const boxes=new Map();
export function softBox(w,h,d){const a=Math.min(w,h,d);if(a<.07||Math.max(w,h,d)>40)return null;const r=Math.min(.07,a*.2),k=[w,h,d].map(v=>v.toFixed(2)).join();if(boxes.has(k))return boxes.get(k);
 const H=[w/2,h/2,d/2],g=new THREE.BoxGeometry(1,1,1,3,3,3),P=g.attributes.position,N=g.attributes.normal;
 for(let i=0;i<P.count;i++){const p=[P.getX(i),P.getY(i),P.getZ(i)].map((v,j)=>Math.sign(v)*(Math.abs(v)>.4?H[j]:H[j]-r)),q=p.map((v,j)=>Math.max(r-H[j],Math.min(H[j]-r,v))),n=V.set(p[0]-q[0],p[1]-q[1],p[2]-q[2]).normalize();
  P.setXYZ(i,(q[0]+n.x*r)/w,(q[1]+n.y*r)/h,(q[2]+n.z*r)/d);n.set(n.x*w,n.y*h,n.z*d).normalize();N.setXYZ(i,n.x,n.y,n.z);}
 g.computeBoundingSphere();boxes.set(k,g);return g;}
const at=(g,{x=0,y=0,z=0,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0}={})=>{T.position.set(x,y,z);T.rotation.set(rx,ry,rz);T.scale.set(sx,sy,sz);T.updateMatrix();const c=g.index?g.toNonIndexed():g.clone();return c.applyMatrix4(T.matrix);};
const join=list=>{const n=list.reduce((t,g)=>t+g.attributes.position.count*3,0),p=new Float32Array(n),m=new Float32Array(n);let i=0;for(const g of list){p.set(g.attributes.position.array,i);m.set(g.attributes.normal.array,i);i+=g.attributes.position.array.length;}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('normal',new THREE.BufferAttribute(m,3));g.computeBoundingSphere();return g;};
export {at as placed,join as joined};
let leaf=null,fir=null;
// A crown of leaves the size of a unit ball, and a fir as tall as a unit cone.
export const foliage=()=>leaf??=join(Array.from({length:30},(_,i)=>{const n=30,y=1-2*(i+.5)/n,r=Math.sqrt(1-y*y),a=i*2.4,q=.3+.08*Math.sin(i*3.1),g=new THREE.SphereGeometry(q,10,7),P=g.attributes.position;for(let k=0;k<P.count;k++){const f=1+.13*Math.sin(P.getX(k)*21+i)*Math.cos(P.getY(k)*19);P.setXYZ(k,P.getX(k)*f,P.getY(k)*f*.88,P.getZ(k)*f);}g.computeVertexNormals();return at(g,{x:Math.cos(a)*r*.72,y:y*.7,z:Math.sin(a)*r*.72});}));
export const firTree=()=>fir??=join([[-.28,1,.46],[.02,.76,.42],[.29,.5,.42]].map(([y,r,h],i)=>{const g=new THREE.ConeGeometry(r,h,9,1,true),P=g.attributes.position;for(let k=0;k<P.count;k++)if(P.getY(k)<0&&k%2)P.setXYZ(k,P.getX(k)*.8,P.getY(k)+.05,P.getZ(k)*.8);g.computeVertexNormals();return at(g,{y,ry:i*.5});}));
const GREEN=c=>{C.set(c).getHSL(HSL,THREE.SRGBColorSpace);const h=HSL.h*360;return h>80&&h<165&&HSL.s>.2&&HSL.l<.6;};
// The three drawing helpers of every scene: a soft box, a cylinder, a ball (a big green ball is a crown of leaves).
export function kit(mat){const cylG=new THREE.CylinderGeometry(1,1,1,22),ballG=new THREE.SphereGeometry(1,18,13),boxG=new THREE.BoxGeometry(1,1,1);
 const mesh=(p,g,m,sx,sy,sz,x,y,z,shadow,get)=>{const o=new THREE.Mesh(g,m);o.scale.set(sx,sy,sz);o.position.set(x,y,z);o.castShadow=shadow;o.receiveShadow=get;p.add(o);return o;};
 return {box:(p,w,h,d,x,y,z,c,shadow=true,o)=>mesh(p,(shadow&&softBox(w,h,d))||boxG,mat(c,o),w,h,d,x,y,z,shadow,true),cyl:(p,r,h,x,y,z,c,o)=>mesh(p,cylG,mat(c,o),r,h,r,x,y,z,true,false),ball:(p,r,x,y,z,c,sy=1)=>mesh(p,r>=.24&&GREEN(c)?foliage():ballG,mat(c),r,r*sy,r,x,y,z,true,false)};}
// ---- Characters ----
// Joints: 0 body, 1 head, 2-3 left arm and forearm, 4-5 right, 6-7 legs. Pieces are written in the resting pose: [joint, geometry, colour, place].
const skinMat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.66}),robotMat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.34,metalness:.08});
const sph=(r,a=12,b=8)=>new THREE.SphereGeometry(r,a,b),cap=(r,l,a=10)=>new THREE.CapsuleGeometry(r,l,3,a),cyl=(a,b,h,n=14)=>new THREE.CylinderGeometry(a,b,h,n),lathe=(p,n=16)=>new THREE.LatheGeometry(p.map(q=>new THREE.Vector2(q[0],q[1])),n),rbox=(w,h,d)=>{const g=softBox(w,h,d)??new THREE.BoxGeometry(1,1,1);return at(g,{sx:w,sy:h,sz:d});};
function skinned(pieces){let n=0;const L=pieces.map(([j,g,c,p])=>{const q=at(g,p);n+=q.attributes.position.count;return [j,q,c];}),P=new Float32Array(n*3),N=new Float32Array(n*3),K=new Uint8Array(n*4),J=new Uint8Array(n*4),W=new Uint8Array(n*4);let i=0;
 for(const [j,g,c] of L){P.set(g.attributes.position.array,i*3);N.set(g.attributes.normal.array,i*3);C.set(c);const col=[C.r,C.g,C.b].map(v=>Math.round(Math.max(0,Math.min(1,v))*255));for(let k=0;k<g.attributes.position.count;k++,i++){K.set([...col,255],i*4);J[i*4]=j;W[i*4]=255;}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(N,3));g.setAttribute('color',new THREE.BufferAttribute(K,4,true));g.setAttribute('skinIndex',new THREE.BufferAttribute(J,4));g.setAttribute('skinWeight',new THREE.BufferAttribute(W,4,true));g.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,.8,0),1.3);return g;}
// joints: [parent, x, y, z] in the model
function figure(geo,mat,joints){const B=joints.map(()=>new THREE.Bone());joints.forEach(([p,x,y,z],i)=>{const q=p==null?[0,0,0,0]:joints[p];B[i].position.set(x-q[1],y-q[2],z-q[3]);if(p!=null)B[p].add(B[i]);});
 const m=new THREE.SkinnedMesh(geo,mat);m.add(B[0]);m.updateMatrixWorld(true);m.bind(new THREE.Skeleton(B),new THREE.Matrix4());m.boundingSphere=geo.boundingSphere;m.castShadow=true;m.receiveShadow=true;return {m,B};}
const PJ=[[null,0,0,0],[0,0,1.22,0],[0,-.235,1.05,0],[2,-.235,.79,0],[0,.235,1.05,0],[4,.235,.79,0],[0,-.1,.64,0],[0,.1,.64,0]],RJ=[[null,0,.1,0],[0,0,.86,0],[0,-.29,.66,0],[2,-.29,.45,0],[0,.29,.66,0],[4,.29,.45,0],[0,0,.2,0],[0,0,.2,0]];
const SKIN=['#f0c3a0','#c98f63','#7d4f34','#f5d3b8','#e0ac82'],HAIR=['#3b2a20','#26201c','#a8692e','#6b4a2e','#17120f','#c9a24a','#8a8580'],PANTS=['#39434d','#2f3f5a','#8a7355','#4a5560','#5b4636'];
const people=new Map(),HEAD=.76;
function personPieces(o){const S=o.skin,H=o.hair,q=[];const p=(j,g,c,a)=>q.push([j,g,c,a]);
 for(const [j,x] of [[6,-.1],[7,.1]]){p(j,cap(.092,.34),o.pants,{x,y:.39});p(j,rbox(.16,.1,.27),o.shoes,{x,y:.055,z:.04});}
 p(0,lathe([[0,.56],[.17,.57],[.195,.66],[.185,.8],[.215,.98],[.2,1.07],[.13,1.13],[.06,1.15]],16),o.shirt,{sz:.7});p(0,cyl(.193,.193,.05,16),'#2a2320',{y:.645,sz:.72});p(0,cyl(.062,.07,.12,10),S,{y:1.17});
 for(const [a,f,s] of [[2,3,-1],[4,5,1]]){const x=s*.235;p(a,sph(.078,10,7),o.shirt,{x,y:1.05});p(a,cap(.066,.17,8),o.shirt,{x,y:.93});p(f,cap(.05,.16,8),o.sleeves?o.shirt:S,{x,y:.69,z:.01});p(f,sph(.06,8,6),S,{x,y:.555,z:.02});}
 const h={y:1.36};p(1,sph(.185,18,13),S,{...h,sx:.92,sy:1.08,sz:.96});for(const s of [-1,1]){p(1,sph(.036,6,5),S,{x:s*.168,y:1.35});p(1,sph(.021,6,5),'#1d2226',{x:s*.066,y:1.382,z:.166});p(1,rbox(.062,.013,.02),H,{x:s*.066,y:1.434,z:.166,rz:-s*.08});}p(1,sph(.026,6,5),S,{y:1.338,z:.182});p(1,rbox(.066,.013,.015),'#a8584a',{y:1.277,z:.165});
 if(o.style!==3)p(1,new THREE.SphereGeometry(.2,16,9,0,PI*2,0,PI*.56),H,{y:1.378,z:-.018,rx:-.36,sx:.95,sy:1.06});else p(1,new THREE.SphereGeometry(.192,14,6,0,PI*2,0,PI*.42),H,{y:1.372,z:-.02,rx:-.5,sx:.95});
 if(o.style===1)p(1,cap(.13,.13,10),H,{y:1.27,z:-.095,sx:1.2,sz:.62});if(o.style===2)p(1,sph(.08,10,7),H,{y:1.5,z:-.17});if(o.beard)p(1,sph(.12,10,7),H,{y:1.265,z:.07,sx:1.05,sy:.7,sz:.85});if(o.glasses)for(const s of [-1,1])p(1,new THREE.TorusGeometry(.042,.008,5,12),'#26343f',{x:s*.066,y:1.38,z:.184});
 if(o.apron){const a=[];const A=new THREE.CylinderGeometry(.226,.26,.62,12,1,true,-1,2);p(0,A,o.apron,{y:.76,sz:.8});const b=A.clone();const I=b.index.array;for(let i=0;i<I.length;i+=3){const t=I[i];I[i]=I[i+2];I[i+2]=t;}p(0,b,o.apron,{y:.76,sz:.79,sx:.99});p(0,cyl(.206,.206,.035,14),'#ffffff',{y:.8,sz:.74});}
 if(o.suit){p(0,rbox(.09,.3,.03),'#f6f8fa',{y:.98,z:.135});p(0,rbox(.045,.27,.03),o.suit,{y:.965,z:.15});for(const s of [-1,1])p(0,rbox(.05,.3,.03),o.shirt,{x:s*.07,y:.98,z:.145,rz:s*.16});}
 if(o.hat==='#ffffff'){p(1,cyl(.165,.17,.1),'#ffffff',{y:1.52,z:-.01});p(1,sph(.2,14,9),'#ffffff',{y:1.62,z:-.01,sy:.62});}
 else if(o.hat==='helmet'){p(1,new THREE.SphereGeometry(.215,16,8,0,PI*2,0,PI*.5),'#f4c542',{y:1.41});p(1,cyl(.25,.25,.025,18),'#f4c542',{y:1.415,z:.02});}
 else if(o.hat){p(1,new THREE.SphereGeometry(.208,16,8,0,PI*2,0,PI*.5),o.hat,{y:1.405,z:-.012,sy:.92});p(1,cyl(.15,.15,.022,14),o.hat,{y:1.42,z:.16,sx:.95,sz:1.05});}
 // Proportions of a real person: a smaller head on the same neck.
 return q.map(([j,g,c,a])=>j===1?[j,at(at(g,a),{y:1.2*(1-HEAD),sx:HEAD,sy:HEAD,sz:HEAD}),c]:[j,g,c,a]);}
function personGeo(o){const k=JSON.stringify(o);if(!people.has(k))people.set(k,skinned(personPieces(o)));return people.get(k);}
// What someone looks like, from their number (0 to 9).
const traits=(i,hat)=>{const style=[0,1,0,2,3,1,0,2,3,0][i];return {pants:PANTS[i%5],skin:SKIN[(i*3+(i>4?1:0))%5],hair:HAIR[(i*2+(i>5?1:0))%7],style:hat&&style===2?0:style,beard:i===4||i===8,glasses:i===6||i===3,shoes:i%2?'#2a2320':'#5b4636'};};
let turn=0;onEnter(()=>{turn=0;});
// A person: {shirt, hat ('#ffffff' is a chef's hat, 'helmet' a site helmet, any colour a cap), apron, suit: tie colour, seed: who they are}. `scale` is their size.
export function person({shirt='#4a78b8',hat=null,apron=null,suit=null,sleeves=false,pants,seed=turn++,scale=1}={}){const i=Math.abs(seed|0)%10,T=traits(i,hat),geo=personGeo({shirt,hat,apron,suit,sleeves:sleeves||!!suit,...T,pants:pants??T.pants}),{m,B}=figure(geo,skinMat,PJ),g=new THREE.Group();
 m.scale.setScalar(scale);g.add(m);const back=new THREE.Group();back.position.set(0,.84*scale,.42*scale);g.add(back);g.userData={B,m,back,k:0,c:0,seed:i,ph:i*1.7};return g;}
// A crowd: the same people cut at their joints, so that a whole room of them takes a handful of draw calls. `heads[i]` is in its own colours; the
// trunk, the arm, the forearm and the leg are painted by each instance (shirt, shirt, skin, trousers). Every piece is written from its joint.
let cut=null;
export function crowdPieces(){if(cut)return cut;const part=(L,j)=>{const [,x,y,z]=PJ[j],g=skinned(L);g.translate(-x,-y,-z);g.deleteAttribute('skinIndex');g.deleteAttribute('skinWeight');g.computeBoundingSphere();return g;},W='#ffffff',body=personPieces({...traits(1),shirt:W,skin:W,pants:W}),of=j=>body.filter(q=>q[0]===j);
 return cut={mat:skinMat,heads:Array.from({length:10},(_,i)=>part(personPieces({...traits(i),shirt:'#010203'}).filter(q=>q[0]===1||(q[0]===0&&q[2]===traits(i).skin)),1)),trunk:part(of(0).slice(0,2),0),arm:part(of(2),2),fore:part(of(3),3),leg:part(of(6),6),look:i=>{const T=traits(i);return {skin:T.skin,pants:T.pants};}};}
// The joints alone of a person, for `pose`: the pieces above are drawn where they are.
export function joints(seed=0,scale=1){const B=PJ.map(()=>new THREE.Object3D());PJ.forEach(([p,x,y,z],i)=>{const q=p==null?[0,0,0,0]:PJ[p];B[i].position.set(x-q[1],y-q[2],z-q[3]);if(p!=null)B[p].add(B[i]);});const i=Math.abs(seed|0)%10,g=new THREE.Group(),m=new THREE.Group();m.scale.setScalar(scale);m.add(B[0]);g.add(m);g.userData={B,m,k:0,c:0,seed:i,ph:i*1.7};return g;}
const robots=new Map();
export function robot(accent='#3fbf9a',scale=1,mat=look){let geo=robots.get('r');if(!geo){const q=[],p=(j,g,c,a)=>q.push([j,g,c,a]),W='#f4f6f7',D='#39444c';p(0,rbox(.5,.16,.46),D,{y:.17});for(const [x,z] of [[-.24,.14],[.24,.14],[-.24,-.14],[.24,-.14]]){p(0,cyl(.085,.085,.07,12),'#1b2126',{x,y:.09,z,rz:PI/2});p(0,cyl(.035,.035,.076,8),'#aeb7bc',{x,y:.09,z,rz:PI/2});}
  p(0,rbox(.5,.5,.42),W,{y:.5});p(0,rbox(.44,.44,.46),W,{y:.5});p(0,rbox(.2,.13,.03),'#10202b',{y:.57,z:.228});p(0,cyl(.06,.08,.09,12),D,{y:.79});p(1,rbox(.44,.31,.36),W,{y:.98});p(1,rbox(.38,.36,.32),W,{y:.98});p(1,rbox(.35,.2,.05),'#0e1a22',{y:.985,z:.172});for(const s of [-1,1]){p(1,cap(.026,.04,8),'#7ff0ff',{x:s*.075,y:.99,z:.193});p(1,cyl(.055,.055,.05,12),D,{x:s*.235,y:.98,rz:PI/2});}p(1,cyl(.011,.011,.13,6),D,{x:.12,y:1.18,z:-.05});
  for(const [a,f,s] of [[2,3,-1],[4,5,1]]){const x=s*.29;p(a,sph(.072,10,7),D,{x,y:.66});p(a,cap(.045,.13,8),W,{x,y:.55});p(f,sph(.05,8,6),D,{x,y:.45});p(f,cap(.04,.11,8),W,{x,y:.36});for(const t of [-1,1])p(f,rbox(.025,.09,.045),D,{x:x+t*.03,y:.25});}geo=skinned(q);robots.set('r',geo);}
 const {m,B}=figure(geo,robotMat,RJ),g=new THREE.Group(),bar=(j,w,h,d,y,c)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(c));o.position.y=y-RJ[j][2];B[j].add(o);return o;};m.scale.setScalar(scale);g.add(m);
 const acc=bar(0,.512,.075,.468,.4,accent),band2=bar(0,.512,.04,.468,.47,'#f4c542'),band3=bar(1,.452,.035,.372,1.09,'#5fe0ff');bar(1,.12,.03,.05,1.14,accent).visible=false;const lamp=new THREE.Mesh(sph(.036,10,7),mat(accent));lamp.position.set(.12,1.255-RJ[1][2],-.05);B[1].add(lamp);band2.visible=band3.visible=false;
 const back=new THREE.Group();back.position.set(0,.66*scale,.42*scale);g.add(back);g.userData={B,m,back,k:0,c:0,ph:(turn++%10)*1.3,robot:true,accent:acc,band2,band3,b2:band2,b3:band3,lamp};return g;}
const soft=(a,b,f)=>a+(b-a)*f;
// Moves the joints. t: seconds; move: walking; carry: holding something in front; sit; work: busy with the hands; fit: exercising.
export function pose(g,t,{move=false,carry=false,sit=false,work=false,fit=false}={}){const u=g.userData,B=u.B;if(!B)return;const dt=Math.min(.1,Math.max(0,t-(u.t??t)));u.t=t;const f=Math.min(1,dt*9);u.k=soft(u.k,move?1:0,f);u.c=soft(u.c,carry?1:0,f);u.w=soft(u.w??0,work?1:0,f);const k=u.k,c=u.c,w=u.w,q=t+u.ph;
 if(u.robot){for(const [i,s] of [[2,-1],[4,1]]){B[i].rotation.x=-.8*c+s*Math.sin(q*3)*.12*k-w*(.75+.25*Math.sin(q*7+s));B[i+1].rotation.x=-.3-.55*c-w*.4;}B[1].rotation.y=k>.3||w>.3?0:Math.sin(q*.9)*.28;B[0].rotation.x=.05*k;return;}
 const g1=Math.sin(q*8.5)*.62*k;B[6].rotation.x=sit?-1.45:g1;B[7].rotation.x=sit?-1.45:-g1;
 for(const [i,s] of [[2,-1],[4,1]]){B[i].rotation.z=s*.1;B[i].rotation.x=(1-c)*(1-w)*(s*g1*.75+Math.sin(q*1.7)*.03+(sit?-.5:0))-.85*c-w*(1-c)*(.95+.3*Math.sin(q*7+s*1.3));B[i+1].rotation.x=-.2-.25*k-.55*c-w*.5-(sit?.7:0);if(fit){B[i].rotation.x=-1.5+.9*Math.sin(q*5);B[i+1].rotation.x=-.7+.5*Math.sin(q*5);}}
 B[0].position.y=Math.abs(Math.cos(q*8.5))*.028*k+(fit?.03*Math.abs(Math.sin(q*5)):0);B[0].rotation.y=g1*.1;B[1].rotation.y=k>.3?0:Math.sin(q*.7)*.18;B[1].rotation.x=w*.22+c*.05;}
// Frees what belongs to one character (its joints' texture); the shapes stay shared.
export const release=g=>g.traverse(o=>{if(o.isSkinnedMesh)o.skeleton.dispose();});
// True when the tray of a character holds something that is drawn.
export const loaded=g=>g.userData.back?.children.some(c=>c.visible&&(c.count===undefined||c.count>0))??false;
// ---- Pot plant ----
let leaves=null;
export function plant(p,x,z,mat,k=1){const g=new THREE.Group();g.position.set(x,0,z);g.scale.setScalar(k);p.add(g);const put=(q,c)=>{const m=new THREE.Mesh(q,mat(c));m.castShadow=true;g.add(m);};leaves??=[0,1].map(v=>join(Array.from({length:9},(_,n)=>n*2+v).map(i=>{const a=i*2.4,t=.2+.8*(i%5)/4,L=at(new THREE.SphereGeometry(.2,8,6),{y:.55,z:.02,rx:.25,sx:.62,sy:1.15,sz:.12});L.applyMatrix4(new THREE.Matrix4().makeRotationX(t));L.applyMatrix4(new THREE.Matrix4().makeRotationY(a));L.translate(0,.42,0);return L;})));
 put(lathe([[0,0],[.22,0],[.31,.42],[.34,.44],[.3,.46],[.27,.4],[0,.38]],18),'#b0623c');put(leaves[0],'#4c9040');put(leaves[1],'#3b7d38');return g;}

import {bakeGroup} from './static-bake.js';
import {person,pose,release,crowdPieces,joints} from './models.js';
// People of a business (guests, customers, members…), drawn from plain lists: {id,x,z,c:body colour,icon?:what they want,tone?:'ok'|'warn'|'bad',
// k?:scale,sit?,hide?}. They turn where they walk; a round bubble shows what they want. One pool per scene, shared materials and textures.
// `many`: a business that can hold hundreds of people draws them all together (see `createPack`).
export function createCrowd({THREE,scene,mat},{many=false}={}){const pool=new Map(),tex=new Map(),live=new THREE.Group();scene.add(live);
 const RING={ok:'#3fbf6a',warn:'#f0a830',bad:'#e8483a'};
 const bubble=(e,tone)=>{const k=e+tone;if(!tex.has(k)){const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');x.fillStyle='#fff';x.strokeStyle=RING[tone]??'#26343f';x.lineWidth=9;x.beginPath();x.arc(64,58,50,0,7);x.fill();x.stroke();x.font='58px system-ui';x.textAlign='center';x.textBaseline='middle';x.fillText(e,64,63);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;tex.set(k,new THREE.SpriteMaterial({map:t,transparent:true,depthTest:false}));}return tex.get(k);};
 const pack=many?createPack(THREE,live):null;
 function make(p){const g=pack?joints(p.id,.86):person({shirt:p.c,hat:p.hat??null,seed:p.id,scale:.86});if(!pack)live.add(g);const o={g,s:null,x:p.x,z:p.z,mv:0,c:p.c};pool.set(p.id,o);return o;}
 return {bubble,group:live,update(list,t){const seen=new Set();pack?.begin();for(const p of list){seen.add(p.id);let o=pool.get(p.id);if(o&&o.c!==p.c){if(pack)o.c=p.c;else{live.remove(o.g);release(o.g);o=null;}}o??=make(p);const dx=p.x-o.x,dz=p.z-o.z,mv=Math.hypot(dx,dz)>.004;o.g.visible=!p.hide;o.g.position.set(p.x,p.sit?-.08:0,p.z);if(!p.hide)pose(o.g,t,{move:mv&&!p.fit,sit:!!p.sit,fit:!!p.fit});if(mv&&!p.fit)o.g.rotation.y=Math.atan2(dx,dz);else if(p.h!=null)o.g.rotation.y=p.h;o.x=p.x;o.z=p.z;o.g.scale.setScalar(p.k??1);if(pack&&!p.hide)pack.put(o.g,p.c);
   if(p.icon&&!p.hide){const m=bubble(p.icon,p.tone??'');if(!o.s){o.s=new THREE.Sprite(m);o.s.position.y=1.85;o.s.scale.set(.8,.8,1);o.s.renderOrder=18;(pack?live:o.g).add(o.s);}if(pack)o.s.position.set(p.x,1.85,p.z);o.s.material=m;o.s.visible=true;}else if(o.s)o.s.visible=false;}
  for(const [id,o] of pool)if(!seen.has(id)){live.remove(o.g);if(pack&&o.s)live.remove(o.s);release(o.g);pool.delete(id);}pack?.end();}};}
// ---- Many of the same thing in one draw call ----
// A growing list of places for one shape. `add` returns where to write the matrix; `end` sends what changed to the graphics card.
function createRun(THREE,parent,geo,mat,{cast=true,receive=true,color=false}={}){let m=null,cap=0,n=0;const grow=()=>{const o=m;cap=Math.max(16,cap*2);m=new THREE.InstancedMesh(geo,mat,cap);m.castShadow=cast;m.receiveShadow=receive;m.frustumCulled=false;m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);if(color)m.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(cap*3).fill(1),3).setUsage(THREE.DynamicDrawUsage);
  if(o){m.instanceMatrix.array.set(o.instanceMatrix.array);if(color)m.instanceColor.array.set(o.instanceColor.array);parent.remove(o);o.dispose();}parent.add(m);};
 return {begin(){n=0;},add(M,c){if(n>=cap)grow();M.toArray(m.instanceMatrix.array,n*16);if(c)c.toArray(m.instanceColor.array,n*3);n++;},end(dirty=true){if(!m)return;m.count=n;m.visible=n>0;if(n&&dirty){m.instanceMatrix.needsUpdate=true;if(color)m.instanceColor.needsUpdate=true;}}};}
// Hundreds of people: 14 draw calls, whatever their number. They look and move like the others (same shapes, same `pose`), without hats.
function createPack(THREE,parent){const P=crowdPieces(),run=(g,color=true)=>createRun(THREE,parent,g,P.mat,{color}),heads=P.heads.map(g=>run(g,false)),R={trunk:run(P.trunk),arm:run(P.arm),fore:run(P.fore),leg:run(P.leg)},all=[...heads,...Object.values(R)],cols=new Map(),col=c=>{if(!cols.has(c))cols.set(c,new THREE.Color(c));return cols.get(c);},L=P.heads.map((_,i)=>P.look(i));
 return {begin(){for(const r of all)r.begin();},put(g,shirt){g.updateMatrixWorld(true);const {B,seed}=g.userData,s=col(shirt),k=col(L[seed].skin),p=col(L[seed].pants);heads[seed].add(B[1].matrixWorld);R.trunk.add(B[0].matrixWorld,s);R.arm.add(B[2].matrixWorld,s);R.arm.add(B[4].matrixWorld,s);R.fore.add(B[3].matrixWorld,k);R.fore.add(B[5].matrixWorld,k);R.leg.add(B[6].matrixWorld,p);R.leg.add(B[7].matrixWorld,p);},end(){for(const r of all)r.end();}};}
// Fixed objects that come in many copies (the machines of a gym). `put` says every frame what stands where; `build(group)` draws one, at the origin.
export function createStock({THREE,scene}){const kinds=new Map(),M=new THREE.Matrix4();
 const make=build=>{const g=new THREE.Group();build(g);bakeGroup(g);g.updateMatrixWorld(true);return {runs:g.children.map(m=>[createRun(THREE,scene,m.geometry,m.material,{cast:m.castShadow,receive:m.receiveShadow}),m.matrixWorld.clone()]),at:[],n:0,dirty:true};};
 return {begin(){for(const k of kinds.values()){k.was=k.n;k.n=0;k.dirty=false;}},
  put(key,build,x,z,y=0){let k=kinds.get(key);if(!k)kinds.set(key,k=make(build));const i=k.n++*3,a=k.at;if(a[i]!==x||a[i+1]!==y||a[i+2]!==z){a[i]=x;a[i+1]=y;a[i+2]=z;k.dirty=true;}},
  end(){for(const k of kinds.values()){if(!k.dirty&&k.n===k.was)continue;for(const [r,m] of k.runs){r.begin();for(let i=0;i<k.n;i++){M.makeTranslation(k.at[i*3],k.at[i*3+1],k.at[i*3+2]).multiply(m);r.add(M);}r.end();}}}};}


// Pieces of decor that change rarely (a room, a machine, a building phase): rebuilt only when their key changes, merged by material.
export function createKeyed({THREE,scene}){const all=new Map(),used=new Set();
 return {set(id,key,build,bake=true){used.add(id);let o=all.get(id);if(o?.key!==key){if(o)drop(o);const g=new THREE.Group();build(g);if(bake)bakeGroup(g);scene.add(g);o={key,g,bake};all.set(id,o);}return o.g;},
  sweep(){for(const [id,o] of all)if(!used.has(id)){drop(o);all.delete(id);}used.clear();}};
 function drop(o){scene.remove(o.g);if(o.bake)o.g.children.forEach(m=>{if(m.isMesh&&m.geometry.type==='BufferGeometry')m.geometry.dispose();});}}
// Floating icons over places (a dirty room, a broken machine), taken from one pool.
export function createMarks({THREE,scene,crowd}){const pool=[];let n=0;return {begin(){n=0;},put(icon,tone,x,y,z,k=1){let s=pool[n];if(!s){s=new THREE.Sprite(crowd.bubble(icon,tone));s.renderOrder=19;scene.add(s);pool.push(s);}s.material=crowd.bubble(icon,tone);s.visible=true;s.position.set(x,y,z);s.scale.set(k,k,1);n++;},end(){for(let i=n;i<pool.length;i++)pool[i].visible=false;}};}

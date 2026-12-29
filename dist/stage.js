// The stage of version 2: what really reaches the graphics card.
//
// The scenes keep describing the world as a tree of small objects (a crate, a wall, a customer's arm). Drawn one by one they cost several
// orders each, a thousand per picture. The stage reads that tree and keeps a flat copy of it, grouped by material: every plain object of the
// same matter goes out in one order, and so do all the characters. Only what moved since the last picture is computed and sent again.
//
//   const stage=createStage(scene);  stage.sync() → true when something changed;  renderer.render(stage.main,camera);  renderer.render(stage.labels,camera)
//
// Drawing only: nothing here decides anything, and the scenes do not know it exists (positions, picking and cameras work as before).
import * as THREE from 'three';
const JOINTS=8,IDENT=new THREE.Matrix4(),M=new THREE.Matrix4(),WHITE=new THREE.Color(1,1,1);
// ---- The tree says when it gains or loses something: the flat list is only built again then ----
let changes=0;for(const k of ['add','remove']){const f=THREE.Object3D.prototype[k];THREE.Object3D.prototype[k]=function(...a){changes++;return f.apply(this,a);};}
// ---- What may be grouped: opaque, one material, no picture, nothing special. The rest is drawn alone, as before ----
const drawnAlone=new WeakSet();
const plainMat=m=>m&&!Array.isArray(m)&&m.type==='MeshStandardMaterial'&&!m.transparent&&m.opacity===1&&!m.alphaTest&&m.visible&&m.depthTest&&m.depthWrite&&m.colorWrite&&!m.wireframe&&!m.polygonOffset&&!m.map&&!m.normalMap&&!m.roughnessMap&&!m.metalnessMap&&!m.emissiveMap&&!m.alphaMap&&!m.aoMap&&!m.lightMap&&!m.bumpMap&&!m.displacementMap&&!m.envMap&&!m.clippingPlanes&&!drawnAlone.has(m);
const plainGeo=g=>g?.isBufferGeometry&&g.attributes.position&&g.attributes.normal&&!g.attributes.position.isInterleavedBufferAttribute&&g.drawRange.start===0&&g.drawRange.count===Infinity&&!Object.keys(g.morphAttributes).length&&!drawnAlone.has(g);
// The matter of a material, colour apart: two materials with the same signature are drawn together, each object with its own colour.
const signature=m=>[m.roughness,m.metalness,m.side,m.shadowSide,m.flatShading,m.vertexColors,m.envMapIntensity,m.toneMapped,m.emissiveIntensity>0?m.emissive.getHex()+'*'+m.emissiveIntensity*(m.emissive.getHex()?1:0):0,m.customProgramCacheKey===THREE.Material.prototype.customProgramCacheKey?'':m.customProgramCacheKey()].join('|');
const rigid=o=>o.skeleton?.bones.length===JOINTS&&o.bindMode==='attached'&&o.bindMatrix.equals(IDENT)&&o.geometry.attributes.skinIndex&&o.geometry.attributes.color;
const kindOf=o=>{if(!o.isMesh||o.isInstancedMesh||o.isBatchedMesh)return null;if(o.renderOrder||o.customDepthMaterial||o.morphTargetInfluences||o.onBeforeRender!==THREE.Object3D.prototype.onBeforeRender||!plainMat(o.material)||!plainGeo(o.geometry))return null;if(o.isSkinnedMesh)return rigid(o)?'skin':null;return o.material.vertexColors?null:'plain';};
// ---- One group: a material, a shadow setting, every shape and every object made of it ----
// Characters: each corner belongs to one joint (body, head, arm…). All the joints of all the characters are in one small picture, sent once.
const JOINT_VS=['#include <batching_vertex>',`#include <batching_vertex>
#ifdef USE_BATCHING
 {int q=(int(getIndirectIndex(gl_DrawID))*${JOINTS}+int(joint+.5))*4,w=textureSize(tJoints,0).x;ivec2 a=ivec2(q%w,q/w);
 batchingMatrix=mat4(texelFetch(tJoints,a,0),texelFetch(tJoints,a+ivec2(1,0),0),texelFetch(tJoints,a+ivec2(2,0),0),texelFetch(tJoints,a+ivec2(3,0),0));}
#endif`];
function jointed(m,uniform,key){m.onBeforeCompile=s=>{s.uniforms.tJoints=uniform;s.vertexShader='attribute float joint;uniform highp sampler2D tJoints;\n'+s.vertexShader.replace(...JOINT_VS);};m.customProgramCacheKey=()=>key;return m;}
class Group{
 constructor(kind,like,cast,receive){this.kind=kind;this.skin=kind==='skin';this.cast=cast;this.receive=receive;this.shapes=new Map();this.count=0;this.dirty=false;
  const m=this.mat=like.clone();m.name='v2 '+kind;m.color.copy(this.skin?like.color:WHITE);
  if(this.skin){this.tJoints={value:null};jointed(m,this.tJoints,'v2-joints');this.depth=jointed(new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking}),this.tJoints,'v2-joints-depth');}
  else{m.onBeforeCompile=like.onBeforeCompile;m.customProgramCacheKey=like.customProgramCacheKey;this.depth=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking});}
  this.build(32,8192,16384);}
 build(n,v,i){this.mesh?.dispose();const b=this.mesh=new THREE.BatchedMesh(n,v,i,this.mat);b.frustumCulled=b.perObjectFrustumCulled=b.sortObjects=false;b.matrixAutoUpdate=b.matrixWorldAutoUpdate=false;b.castShadow=this.cast;b.receiveShadow=this.receive;b.customDepthMaterial=this.depth;this.shapes.clear();
  if(this.skin){const w=JOINTS*4*8,h=Math.ceil(n/8);this.tJoints.value?.dispose();this.tJoints.value=new THREE.DataTexture(new Float32Array(w*h*4),w,h,THREE.RGBAFormat,THREE.FloatType);this.tJoints.value.needsUpdate=true;}}
 shape(g){let s=this.shapes.get(g);if(s)return s;const q=new THREE.BufferGeometry(),n=g.attributes.position.count;q.setAttribute('position',g.attributes.position);q.setAttribute('normal',g.attributes.normal);
  if(this.skin){q.setAttribute('color',g.attributes.color);const J=new Uint8Array(n);for(let k=0;k<n;k++)J[k]=g.attributes.skinIndex.getX(k);q.setAttribute('joint',new THREE.BufferAttribute(J,1));}
  q.setIndex(g.index??new THREE.BufferAttribute(Uint32Array.from({length:n},(_,k)=>k),1));
  const id=this.mesh.addGeometry(q);s={id,users:0,v:g.attributes.position.version};this.shapes.set(g,s);return s;}
 // Room for one more; false when the group is full and has to be made again, larger.
 put(r){const g=r.geo;try{const s=this.shape(g);r.id=this.mesh.addInstance(s.id);s.users++;}catch{return false;}r.group=this;this.count++;this.dirty=true;return true;}
 drop(r){const s=this.shapes.get(r.geo);this.mesh.deleteInstance(r.id);this.count--;if(s&&--s.users===0){this.mesh.deleteGeometry(s.id);this.shapes.delete(r.geo);}r.group=null;r.id=-1;}
 free(){this.mesh.dispose();this.mat.dispose();this.depth.dispose();this.tJoints?.value?.dispose();}}
export function createStage(scene){
 const main=new THREE.Scene(),labels=new THREE.Scene(),groups=new Map(),mats=new Map();for(const s of [main,labels])s.matrixAutoUpdate=s.matrixWorldAutoUpdate=false;
 let list=[],seen=-1,solo=true,touched=true,gen=0;const root={o:scene,vis:true,moved:false,p:null},recs=new WeakMap(),stats={nodes:0,grouped:0,alone:0,groups:0,moved:0};
 // ---- Placing an object in its group ----
 const put=r=>{const o=r.o;r.mat=o.material;r.geo=o.geometry;r.kind=kindOf(o);r.alone=false;if(!r.kind){r.alone=!!(o.isMesh||o.isSprite||o.isLight||o.isLine||o.isPoints);solo=true;return;}
  const k=r.kind+'|'+signature(r.mat)+(r.kind==='skin'?r.mat.color.getHexString():'')+(o.castShadow?'c':'')+(o.receiveShadow?'r':'');let G=groups.get(k);if(!G){G=new Group(r.kind,r.mat,o.castShadow,o.receiveShadow);groups.set(k,G);solo=true;}
  if(!G.put(r)&&!grow(G,r)){drawnAlone.add(r.geo);put(r);return;}watch(r.mat);r.cast=o.castShadow;r.fresh=true;};
 const watch=m=>{if(!mats.has(m))mats.set(m,{sig:signature(m),r:m.color.r,g:m.color.g,b:m.color.b});};
 // A group that is full is built again with what it really holds and room to spare: rare, and it also gives back what was thrown away.
 function grow(G,extra){const mine=list.filter(r=>r.group===G);if(extra&&!mine.includes(extra))mine.push(extra);let v=0,i=0;const once=new Set();for(const r of mine)if(!once.has(r.geo)){once.add(r.geo);const n=r.geo.attributes.position.count;v+=n;i+=r.geo.index?.count??n;}
  G.build(Math.ceil(mine.length*1.5)+16,Math.ceil(v*1.5)+4096,Math.ceil(i*1.5)+8192);G.count=0;solo=true;for(const r of mine){r.group=null;if(!G.put(r))return false;r.fresh=true;}return true;}
 const out=r=>{if(r.group)r.group.drop(r);else if(r.alone)solo=true;r.kind=null;r.alone=false;};
 // ---- The flat list: parents before children, each with the end of its own family ----
 function relist(){gen++;if(gen%64===0){const used=new Set(list.map(r=>r.mat));for(const m of mats.keys())if(!used.has(m))mats.delete(m);}const old=list;list=[];const walk=(o,p)=>{let r=recs.get(o);if(!r){r={o,p,group:null,id:-1,kind:null,alone:false,vis:false,moved:true,fresh:true,gen:0,end:0,mat:null,geo:null,x:NaN,y:0,z:0,a:0,b:0,c:0,d:0,sx:0,sy:0,sz:0,skin:null,joint:0};recs.set(o,r);}
   if(r.p!==p){r.p=p;r.fresh=true;}if(r.gen!==gen-1||!old.length)r.vis=false;r.gen=gen;const at=list.push(r)-1;for(const c of o.children)walk(c,r);r.end=list.length;r.at=at;};
  for(const c of scene.children)walk(c,root);for(const r of old)if(r.gen!==gen)out(r);
  for(const r of list){const o=r.o;if(!r.group&&!r.alone&&(o.isMesh||o.isSprite||o.isLight||o.isLine||o.isPoints))put(r);if(o.isSkinnedMesh&&r.group)o.skeleton.bones.forEach((b,j)=>{const q=recs.get(b);if(q){q.skin=r;q.joint=j;q.inv=o.skeleton.boneInverses[j];}});}
  solo=true;}
 const show=(r,v)=>{r.vis=v;if(r.group){r.group.mesh.setVisibleAt(r.id,v);touched=true;}else if(r.alone)solo=true;};
 // ---- Once per picture ----
 function sync(){let n=0;stats.moved=0;touched=false;if(seen!==changes){seen=changes;relist();touched=true;}
  for(const [m,w] of mats){const c=m.color;if(c.r!==w.r||c.g!==w.g||c.b!==w.b){w.r=c.r;w.g=c.g;w.b=c.b;for(const r of list)if(r.mat===m&&r.group){r.group.mesh.setColorAt(r.id,c);touched=true;}}
   // A material that glows or fades while the game runs is drawn alone from then on: it would change group at every picture.
   if(signature(m)!==w.sig||!plainMat(m)){drawnAlone.add(m);mats.delete(m);for(const r of list)if(r.mat===m){out(r);put(r);}touched=true;}}
  for(let i=0;i<list.length;){const r=list[i],o=r.o,p=r.p;
   if(!o.visible){if(r.vis||r.fresh)for(let k=i;k<r.end;k++){const q=list[k];if(q.vis||q.fresh){show(q,false);q.fresh=true;}}r.moved=false;i=r.end;continue;}
   if(!r.vis){show(r,true);r.fresh=true;}
   if(o.isMesh&&(o.material!==r.mat||o.geometry!==r.geo||(r.group&&o.castShadow!==r.cast))){out(r);put(r);touched=true;if(o.isSkinnedMesh)seen=-1;}
   const P=o.position,Q=o.quaternion,S=o.scale;let moved=r.fresh||p.moved;
   if(!moved)moved=P.x!==r.x||P.y!==r.y||P.z!==r.z||Q._x!==r.a||Q._y!==r.b||Q._z!==r.c||Q._w!==r.d||S.x!==r.sx||S.y!==r.sy||S.z!==r.sz||!o.matrixAutoUpdate;
   r.moved=moved;if(moved){n++;r.x=P.x;r.y=P.y;r.z=P.z;r.a=Q._x;r.b=Q._y;r.c=Q._z;r.d=Q._w;r.sx=S.x;r.sy=S.y;r.sz=S.z;if(o.matrixAutoUpdate)o.updateMatrix();if(p===root)o.matrixWorld.copy(o.matrix);else o.matrixWorld.multiplyMatrices(p.o.matrixWorld,o.matrix);
    const G=r.group;if(G){if(!G.skin){o.matrixWorld.toArray(G.mesh._matricesTexture.image.data,r.id*16);G.dirty=true;}if(r.fresh){if(!G.skin)G.mesh.setColorAt(r.id,r.mat.color);G.mesh.setVisibleAt(r.id,true);}}
    if(r.skin?.group){const K=r.skin.group;M.multiplyMatrices(o.matrixWorld,r.inv).toArray(K.tJoints.value.image.data,(r.skin.id*JOINTS+r.joint)*16);K.dirty=true;}
    if(o.isSkinnedMesh&&r.fresh)for(let k=i+1;k<r.end;k++)list[k].fresh=true;r.fresh=false;}
   i++;}
  for(const [k,G] of groups){if(!G.count){G.free();groups.delete(k);solo=true;continue;}if(G.dirty){G.dirty=false;(G.skin?G.tJoints.value:G.mesh._matricesTexture).needsUpdate=true;touched=true;}}
  if(solo){solo=false;touched=true;const a=main.children=[],b=labels.children=[];for(const G of groups.values())a.push(G.mesh);
   // An object with a family is shown without it: each member is already on the stage by itself.
   for(const r of list)if(r.alone&&r.vis){const o=r.o,x=o.children.length?(r.lone??=Object.create(o,{children:{value:[]}})):o;(o.isSprite&&o.material.depthTest===false?b:a).push(x);}}
  if(n)touched=true;stats.moved=n;main.environment=scene.environment;main.environmentIntensity=scene.environmentIntensity;main.background=scene.background;main.fog=scene.fog;return touched;}
 return {main,labels,sync,scene,groups,get stats(){let g=0,a=0;for(const r of list){if(r.group)g++;else if(r.alone)a++;}return {...stats,nodes:list.length,grouped:g,alone:a,groups:groups.size};},dispose(){for(const G of groups.values())G.free();groups.clear();list=[];seen=-1;}};}

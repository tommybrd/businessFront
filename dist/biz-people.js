import {bakeGroup} from './static-bake.js';
import {person,pose,release} from './models.js';
// People of a business (guests, customers, members…), drawn from plain lists: {id,x,z,c:body colour,icon?:what they want,tone?:'ok'|'warn'|'bad',
// k?:scale,sit?,hide?}. They turn where they walk; a round bubble shows what they want. One pool per scene, shared materials and textures.
export function createCrowd({THREE,scene,mat}){const pool=new Map(),tex=new Map(),live=new THREE.Group();scene.add(live);
 const RING={ok:'#3fbf6a',warn:'#f0a830',bad:'#e8483a'};
 const bubble=(e,tone)=>{const k=e+tone;if(!tex.has(k)){const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');x.fillStyle='#fff';x.strokeStyle=RING[tone]??'#26343f';x.lineWidth=9;x.beginPath();x.arc(64,58,50,0,7);x.fill();x.stroke();x.font='58px system-ui';x.textAlign='center';x.textBaseline='middle';x.fillText(e,64,63);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;tex.set(k,new THREE.SpriteMaterial({map:t,transparent:true,depthTest:false}));}return tex.get(k);};
 function make(p){const g=person({shirt:p.c,hat:p.hat??null,seed:p.id,scale:.86});live.add(g);const o={g,s:null,x:p.x,z:p.z,mv:0,c:p.c};pool.set(p.id,o);return o;}
 return {bubble,group:live,update(list,t){const seen=new Set();for(const p of list){seen.add(p.id);let o=pool.get(p.id);if(o&&o.c!==p.c){live.remove(o.g);release(o.g);o=null;}o??=make(p);const dx=p.x-o.x,dz=p.z-o.z,mv=Math.hypot(dx,dz)>.004;o.g.visible=!p.hide;o.g.position.set(p.x,p.sit?-.08:0,p.z);if(!p.hide)pose(o.g,t,{move:mv&&!p.fit,sit:!!p.sit,fit:!!p.fit});if(mv&&!p.fit)o.g.rotation.y=Math.atan2(dx,dz);else if(p.h!=null)o.g.rotation.y=p.h;o.x=p.x;o.z=p.z;o.g.scale.setScalar(p.k??1);
   if(p.icon&&!p.hide){const m=bubble(p.icon,p.tone??'');if(!o.s){o.s=new THREE.Sprite(m);o.s.position.y=1.85;o.s.scale.set(.8,.8,1);o.s.renderOrder=18;o.g.add(o.s);}o.s.material=m;o.s.visible=true;}else if(o.s)o.s.visible=false;}
  for(const [id,o] of pool)if(!seen.has(id)){live.remove(o.g);release(o.g);pool.delete(id);}}};}

// Pieces of decor that change rarely (a room, a machine, a building phase): rebuilt only when their key changes, merged by material.
export function createKeyed({THREE,scene}){const all=new Map(),used=new Set();
 return {set(id,key,build,bake=true){used.add(id);let o=all.get(id);if(o?.key!==key){if(o)drop(o);const g=new THREE.Group();build(g);if(bake)bakeGroup(g);scene.add(g);o={key,g,bake};all.set(id,o);}return o.g;},
  sweep(){for(const [id,o] of all)if(!used.has(id)){drop(o);all.delete(id);}used.clear();}};
 function drop(o){scene.remove(o.g);if(o.bake)o.g.children.forEach(m=>{if(m.isMesh&&m.geometry.type==='BufferGeometry')m.geometry.dispose();});}}
// Floating icons over places (a dirty room, a broken machine), taken from one pool.
export function createMarks({THREE,scene,crowd}){const pool=[];let n=0;return {begin(){n=0;},put(icon,tone,x,y,z,k=1){let s=pool[n];if(!s){s=new THREE.Sprite(crowd.bubble(icon,tone));s.renderOrder=19;scene.add(s);pool.push(s);}s.material=crowd.bubble(icon,tone);s.visible=true;s.position.set(x,y,z);s.scale.set(k,k,1);n++;},end(){for(let i=n;i<pool.length;i++)pool[i].visible=false;}};}

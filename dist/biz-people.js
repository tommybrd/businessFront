import {bakeGroup} from './static-bake.js';
// People of a business (guests, customers, members…), drawn from plain lists: {id,x,z,c:body colour,icon?:what they want,tone?:'ok'|'warn'|'bad',
// k?:scale,sit?,hide?}. They turn where they walk; a round bubble shows what they want. One pool per scene, shared materials and textures.
export function createCrowd({THREE,scene,mat}){const pool=new Map(),tex=new Map(),live=new THREE.Group();scene.add(live);
 const capsule=new THREE.CapsuleGeometry(.24,.42,4,8),head=new THREE.SphereGeometry(.2,12,8),SKIN=['#f1c9a0','#c98f63','#8a5a3c','#f4d6b8'],HAIR=['#3b2a20','#8a5a2a','#26343f','#c9a24a'],RING={ok:'#3fbf6a',warn:'#f0a830',bad:'#e8483a'};
 const bubble=(e,tone)=>{const k=e+tone;if(!tex.has(k)){const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');x.fillStyle='#fff';x.strokeStyle=RING[tone]??'#26343f';x.lineWidth=9;x.beginPath();x.arc(64,58,50,0,7);x.fill();x.stroke();x.font='58px system-ui';x.textAlign='center';x.textBaseline='middle';x.fillText(e,64,63);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;tex.set(k,new THREE.SpriteMaterial({map:t,transparent:true,depthTest:false}));}return tex.get(k);};
 function make(p){const g=new THREE.Group(),b=new THREE.Mesh(capsule,mat(p.c)),h=new THREE.Mesh(head,mat(SKIN[p.id%4])),r=new THREE.Mesh(head,mat(HAIR[(p.id>>2)%4]));b.position.y=.47;b.castShadow=true;h.position.y=1;r.position.set(0,1.07,-.04);r.scale.set(1.04,.8,1.04);g.add(b,h,r);live.add(g);const o={g,b,s:null,x:p.x,z:p.z};pool.set(p.id,o);return o;}
 return {bubble,group:live,update(list,t){const seen=new Set();for(const p of list){seen.add(p.id);const o=pool.get(p.id)??make(p),dx=p.x-o.x,dz=p.z-o.z,mv=Math.hypot(dx,dz)>.004;o.g.visible=!p.hide;o.g.position.set(p.x,(p.sit?-.18:0)+(mv?Math.abs(Math.sin(t*9+p.id))*.06:0),p.z);if(mv)o.g.rotation.y=Math.atan2(dx,dz);else if(p.h!=null)o.g.rotation.y=p.h;o.x=p.x;o.z=p.z;o.g.scale.setScalar(p.k??1);o.b.material=mat(p.c);
   if(p.icon&&!p.hide){const m=bubble(p.icon,p.tone??'');if(!o.s){o.s=new THREE.Sprite(m);o.s.position.y=1.85;o.s.scale.set(.8,.8,1);o.s.renderOrder=18;o.g.add(o.s);}o.s.material=m;o.s.visible=true;}else if(o.s)o.s.visible=false;}
  for(const [id,o] of pool)if(!seen.has(id)){live.remove(o.g);pool.delete(id);}}};}

// Pieces of decor that change rarely (a room, a machine, a building phase): rebuilt only when their key changes, merged by material.
export function createKeyed({THREE,scene}){const all=new Map(),used=new Set();
 return {set(id,key,build,bake=true){used.add(id);let o=all.get(id);if(o?.key!==key){if(o)drop(o);const g=new THREE.Group();build(g);if(bake)bakeGroup(g);scene.add(g);o={key,g,bake};all.set(id,o);}return o.g;},
  sweep(){for(const [id,o] of all)if(!used.has(id)){drop(o);all.delete(id);}used.clear();}};
 function drop(o){scene.remove(o.g);if(o.bake)o.g.children.forEach(m=>{if(m.isMesh&&m.geometry.type==='BufferGeometry')m.geometry.dispose();});}}
// Floating icons over places (a dirty room, a broken machine), taken from one pool.
export function createMarks({THREE,scene,crowd}){const pool=[];let n=0;return {begin(){n=0;},put(icon,tone,x,y,z,k=1){let s=pool[n];if(!s){s=new THREE.Sprite(crowd.bubble(icon,tone));s.renderOrder=19;scene.add(s);pool.push(s);}s.material=crowd.bubble(icon,tone);s.visible=true;s.position.set(x,y,z);s.scale.set(k,k,1);n++;},end(){for(let i=n;i<pool.length;i++)pool[i].visible=false;}};}

// The committee room of a business: a small glass room beside it, with a chair for each seat of the committee (board.js). It only shows who is
// really appointed there (`S.gov.cx`, written by holding.js): an empty chair is an empty seat. Touching the room opens the 👔 Comex tab.
import * as THREE from 'three';
import {ALL,SEATS} from './board.js';
import {person,pose,look,kit} from './models.js';
import {bakeGroup} from './static-bake.js';
import {zoom} from './zoom.js';
const W=8,D=4.6,DARK='#26343f';
// Where it stands: against the front of the place, on the left; on free ground when the business is outdoors.
const OUT={logi:{x:.9,z:14.4,k:.75},btp:{x:18.4,z:7.6,k:.8}};
export const roomAt=(kind,B)=>OUT[kind]??{x:B.x0+2.7,z:B.z1+4,k:1};
export const inRoom=(kind,x,z,m=.8)=>{const r=OUT[kind];return !!r&&Math.abs(x-r.x)<W/2*r.k+m&&Math.abs(z-r.z)<D/2*r.k+m;};
export const seatsOf=gov=>ALL.filter(k=>gov?.cx?.some(l=>l[0]===SEATS[k].i));
// x, z: the middle of the room; k: its size; floor: its colour, taken from the business.
export function comexRoom(scene,{x,z,k=1,floor='#b98a5e'}){const mats=new Map(),mat=(c,o={})=>{const q=c+JSON.stringify(o);if(!mats.has(q))mats.set(q,look(c,o));return mats.get(q);},{box}=kit(mat),root=new THREE.Group(),g=new THREE.Group();root.position.set(x,0,z);root.scale.setScalar(k);scene.add(root);root.add(g);
 const glass=new THREE.MeshStandardMaterial({color:'#bfe3f2',transparent:true,opacity:.3,roughness:.15,metalness:.1,depthWrite:false}),pane=(sx,sz,px,pz)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(sx,1.5,sz),glass);m.position.set(px,.95,pz);root.add(m);box(g,Math.max(.12,sx),.12,Math.max(.12,sz),px,1.74,pz,DARK);box(g,Math.max(.14,sx),.22,Math.max(.14,sz),px,.13,pz,DARK);};
 box(g,W,.14,D,0,.02,0,floor);box(g,W-1,.03,D-1,0,.11,0,'#2f4a5e');pane(W,.06,0,-D/2+.05);for(const e of [-1,1]){pane(.06,D,e*(W/2-.05),0);pane(W*.3,.06,e*W*.35,D/2-.05);}
 for(const a of [-1,1])for(const b of [-1,1])box(g,.16,1.8,.16,a*(W/2-.05),.9,b*(D/2-.05),DARK);
 box(g,4.7,.14,1.3,0,.9,.1,'#8a5a34');for(const q of [-1.6,1.6])box(g,.45,.8,.8,q,.45,.1,'#5b3a22');
 const chair=(cx,cz,a)=>{const c=new THREE.Group();c.position.set(cx,.08,cz);c.rotation.y=a;box(c,.68,.12,.66,0,.5,0,DARK);box(c,.68,.9,.12,0,1,-.34,DARK);box(c,.12,.5,.12,0,.25,0,'#9aa8b1');g.add(c);};
 const at=[[2.85,.1,-Math.PI/2],...[-1.65,-.55,.55,1.65].map(q=>[q,-1.05,0])];for(const p of at)chair(...p);chair(-2.85,.1,Math.PI/2);for(let i=0;i<4;i++)box(g,.4,.03,.3,-1.65+i*1.1,.99,-.22,'#f6f8fa');bakeGroup(g);
 const members=new Map(),sit=i=>{const m=person({shirt:SEATS[ALL[i]].c,suit:'#e8eef2',pants:i?'#2b2a40':'#1f2f4d',seed:[1,3,6,2,7][i]});m.position.set(at[i][0],.2,at[i][1]);m.rotation.y=at[i][2];root.add(m);return m;};
 const cv=document.createElement('canvas');cv.width=512;cv.height=120;const map=new THREE.CanvasTexture(cv);map.colorSpace=THREE.SRGBColorSpace;const tag=new THREE.Sprite(new THREE.SpriteMaterial({map,depthTest:false,transparent:true}));tag.renderOrder=20;tag.position.set(x,3*k,z-1.2*k);scene.add(tag);let told=null;
 const write=n=>{if(n===told)return;told=n;const c=cv.getContext('2d');c.clearRect(0,0,512,120);c.fillStyle=n?'#4a5f8a':'#6b7a84';c.beginPath();c.roundRect(4,4,504,112,26);c.fill();c.fillStyle='#fff';c.textAlign='center';c.textBaseline='middle';c.font='900 46px system-ui';c.fillText('👔 Comex',256,42,480);c.font='700 29px system-ui';c.fillText(n?`${n} membre${n>1?'s':''} sur 5`:'personne pour le moment',256,88,480);map.needsUpdate=true;};
 const lid=new THREE.Box3(new THREE.Vector3(x-W/2*k,0,z-D/2*k),new THREE.Vector3(x+W/2*k,1.8*k,z+D/2*k)),ray=new THREE.Raycaster(),hit=new THREE.Vector3();
 return {box:lid,update(t,gov){const on=seatsOf(gov);write(on.length);{const q=Math.min(1,1/Math.sqrt(zoom()));tag.scale.set(3.4*q,.8*q,1);}ALL.forEach((id,i)=>{let m=members.get(id);const is=on.includes(id);if(is&&!m)members.set(id,m=sit(i));if(m){m.visible=is;if(is)pose(m,t+i*.7,{sit:true});}});},
  touched(canvas,camera,cx,cy){const r=canvas.getBoundingClientRect();ray.setFromCamera(new THREE.Vector2((cx-r.left)/r.width*2-1,1-(cy-r.top)/r.height*2),camera);return !!ray.ray.intersectBox(lid,hit);}};}

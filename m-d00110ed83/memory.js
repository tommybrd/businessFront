// Keeps the memory of a page bounded. A 3D page holds several hundred megabytes on the graphics card, which the browser neither counts nor
// frees by itself; it even keeps the pages just left (« back » button) with everything they hold. Shared by the HQ and every game:
//  1. a page that is left gives everything back at once, and starts afresh if the browser shows it again;
//  2. what was removed from the scene without being freed is found and freed;
//  3. the picture never has more than MAX_PIXELS, and a hidden tab gives its off-screen images back;
//  4. above the caps, the game is loaded again from its save, at most once in RELOAD_EVERY.
import * as THREE from 'three';
import {onLeave} from './room.js';
export const MAX_PIXELS=8.3e6,MAX_ITEMS=6000,MAX_BYTES=1.2e9,MAX_HEAP=.8,SPARE=24,RELOAD_EVERY=10*60e3,CHECK_EVERY=10e3,HIDDEN_AFTER=15e3;
const KEY='marketfront-memory-reload';
// ---- What the graphics card holds: the renderer listens to « dispose » on every texture and shape it uploads, and stops when it is freed ----
const held=new Set(),mine=o=>!o.isRenderTargetTexture&&!o.isDepthTexture;
for(const C of [THREE.Texture,THREE.BufferGeometry]){const on=THREE.EventDispatcher.prototype.addEventListener,off=THREE.EventDispatcher.prototype.removeEventListener;
 C.prototype.addEventListener=function(t,f){if(t==='dispose'&&mine(this))held.add(this);return on.call(this,t,f);};
 C.prototype.removeEventListener=function(t,f){off.call(this,t,f);if(t==='dispose')held.delete(this);};}
export const heldCount=()=>held.size;
const sizeOf=o=>{if(o.isTexture){const i=o.image,w=i?.width??0,h=i?.height??0;return w*h*4*(i?.depth??1)*(o.generateMipmaps?1.33:1);}let n=o.index?.array.byteLength??0;for(const k in o.attributes)n+=o.attributes[k].array?.byteLength??0;return n;};
export const heldBytes=()=>{let n=0;for(const o of held)n+=sizeOf(o);return n;};
// Everything a scene draws with, visible or not.
export function usedBy(scene,out=new Set()){const tex=v=>{if(v?.isTexture)out.add(v);},mat=m=>{if(!m||out.has(m))return;out.add(m);for(const k in m)tex(m[k]);if(m.uniforms)for(const k in m.uniforms)tex(m.uniforms[k]?.value);};
 tex(scene.environment);tex(scene.background);scene.traverse(o=>{if(o.geometry)out.add(o.geometry);if(Array.isArray(o.material))o.material.forEach(mat);else mat(o.material);mat(o.customDepthMaterial);if(o.skeleton)tex(o.skeleton.boneTexture);tex(o.morphTexture);});
 for(const G of scene.userData?.stage?.groups.values()??[]){const b=G.mesh;out.add(b.geometry);for(const t of [b._matricesTexture,b._indirectTexture,b._colorsTexture,G.tJoints?.value])tex(t);}return out;}
// Frees what has been out of the scene at two checks in a row. Freeing is always safe: what comes back into the scene is simply uploaded again.
export function makeSweeper(scene){let idle=new Set();return ()=>{const used=usedBy(scene),now=new Set();let n=0;for(const o of [...held]){if(used.has(o))continue;if(idle.has(o)){o.dispose();n++;}else now.add(o);}idle=now;return n;};}
// ---- Size of the picture ----
export const ratioFor=(w,h,dpr=1)=>Math.max(.5,Math.min(dpr||1,2,Math.sqrt(MAX_PIXELS/Math.max(1,w*h))));
// Gives the canvas its size, only when it changes. The renderer rounds down: comparing with a rounded size would rebuild the picture at every frame.
export function fitCanvas(renderer,w,h){const r=ratioFor(w,h,globalThis.devicePixelRatio),c=renderer.domElement;if(Math.abs(renderer.getPixelRatio()-r)>1e-4)renderer.setPixelRatio(r);if(c.width!==Math.floor(w*r)||c.height!==Math.floor(h*r))renderer.setSize(w,h,false);}
// ---- The guard of a page ----
export const tooMuch=({items,bytes,heap})=>items>MAX_ITEMS||bytes>MAX_BYTES||heap>MAX_HEAP;
export function mayReload(now,store){try{const at=+store.getItem(KEY)||0;if(now-at<RELOAD_EVERY)return false;store.setItem(KEY,String(now));return true;}catch{return false;}}
export function guardMemory(renderer,scene,freeImages=()=>{},plain=renderer.render){let gone=false,over=0,hid=0;const draw=renderer.render,sweep=makeSweeper(scene),store=globalThis.sessionStorage;
 renderer.render=(s,c)=>{if(!gone)draw(s,c);};
 const heap=()=>{const m=performance.memory;return m?m.usedJSHeapSize/m.jsHeapSizeLimit:0;},state=()=>({items:held.size,bytes:heldBytes(),heap:heap()});
 const empty=()=>{gone=true;freeImages();for(const o of [...held])o.dispose();held.clear();scene.traverse(o=>{o.shadow?.dispose?.();if(o.isInstancedMesh)o.dispose();});};
 const leave=()=>{if(gone)return;empty();renderer.dispose();renderer.setPixelRatio(1);renderer.setSize(1,1,false);
  // The page is about to be frozen: without this, the orders above would stay in the queue and free nothing.
  renderer.getContext().finish();renderer.forceContextLoss();};
 // A page kept by the browser is over: it must not write its old save over what happened since (its businesses went on without it).
 addEventListener('pagehide',e=>{if(e.door)return;leave();if(e.persisted)Storage.prototype.setItem=()=>{};});
 addEventListener('pageshow',e=>{if(e.persisted)location.reload();});
 document.addEventListener('visibilitychange',()=>{clearTimeout(hid);if(document.hidden)hid=setTimeout(()=>{if(document.hidden&&!gone)freeImages();},HIDDEN_AFTER);});
 setInterval(()=>{if(gone||document.hidden)return;if(held.size-usedCount()>SPARE)sweep();if(!tooMuch(state())){over=0;return;}
  // Three checks in a row, sweeping each time: only then is it a real overflow. The games save every three seconds.
  if(++over>=3&&mayReload(Date.now(),store))location.reload();},CHECK_EVERY);
 function usedCount(){const u=usedBy(scene);let n=0;for(const o of held)if(u.has(o))n++;return n;}
 // Going to another room of the same page (room.js): the engine stays, with its shaders; everything this scene had put on the card goes.
 onLeave(()=>{if(gone)return;for(const p of renderer.info.programs??[])if(!p.kept){p.kept=true;p.usedTimes++;}
  empty();scene.userData.stage?.dispose();scene.clear();renderer.render=plain;renderer.setRenderTarget(null);renderer.userData={};renderer.renderLists.dispose();});
 renderer.userData={...(renderer.userData??{}),memory:state};return {leave,sweep,state};}

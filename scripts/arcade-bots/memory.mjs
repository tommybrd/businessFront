// The memory guard: what leaves the scene is freed, what is still drawn never is, and the caps hold.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import * as M from '../../dist/memory.js';
// The renderer's side of the contract: it listens to « dispose » on what it uploads and stops listening once it is freed.
const freed=[],upload=o=>{const f=()=>{o.removeEventListener('dispose',f);freed.push(o);};o.addEventListener('dispose',f);return o;};
const tex=()=>{const t=new THREE.Texture();t.image={width:512,height:98};return upload(t);},label=()=>new THREE.Sprite(new THREE.SpriteMaterial({map:tex()}));
const scene=new THREE.Scene(),kept=label(),hidden=new THREE.Mesh(upload(new THREE.BoxGeometry()),new THREE.MeshBasicMaterial({map:tex()}));hidden.visible=false;scene.add(kept,hidden);
const base=M.heldCount(),sweep=M.makeSweeper(scene);assert.equal(base,3);
// A thousand floating texts come and go without being freed by the game: the count comes back to what is drawn.
for(let i=0;i<1000;i++){const s=label();scene.add(s);scene.remove(s);}
assert.equal(M.heldCount(),base+1000);assert.equal(sweep(),0,'nothing is freed at the first check');assert.equal(sweep(),1000);assert.equal(M.heldCount(),base);
assert(!freed.includes(kept.material.map)&&!freed.includes(hidden.geometry)&&!freed.includes(hidden.material.map),'drawn or hidden, what is in the scene stays');
// Something that comes back between two checks is kept.
const back=label();scene.add(back);scene.remove(back);sweep();scene.add(back);assert.equal(sweep(),0);assert(!freed.includes(back.material.map));
// Images owned by a render target are not ours to free.
const t=new THREE.Texture();t.isRenderTargetTexture=true;const n=M.heldCount();upload(t);assert.equal(M.heldCount(),n);
assert(M.heldBytes()>512*98*4&&M.heldBytes()<1e7);
// Size of the picture: full on a laptop, bounded on a very large screen, and never blurred below half.
assert.equal(M.ratioFor(1728,1000,2),2);assert.equal(M.ratioFor(400,800,3),2);const r=M.ratioFor(5120,2880,2);assert(5120*2880*r*r<=M.MAX_PIXELS*1.001);assert(M.ratioFor(20000,20000,2)===.5);
// The canvas is rebuilt only when its size changes, at any zoom of the browser (the renderer rounds down).
{const c={width:0,height:0};let pr=1,n=0;const R={domElement:c,getPixelRatio:()=>pr,setPixelRatio:v=>{pr=v;},setSize(w,h){n++;c.width=Math.floor(w*pr);c.height=Math.floor(h*pr);}};
 for(const z of [1,1.1,1.25,1.5,1.8,2]){globalThis.devicePixelRatio=z;n=0;for(let i=0;i<50;i++)M.fitCanvas(R,1727,913);assert(n<=1,`zoom ${z}: ${n} rebuilds`);}}
// Last resort: only above a cap, and at most once in a while.
assert(!M.tooMuch({items:900,bytes:2e8,heap:.2}));assert(M.tooMuch({items:M.MAX_ITEMS+1,bytes:0,heap:0}));assert(M.tooMuch({items:1,bytes:0,heap:.9}));assert(M.tooMuch({items:1,bytes:2e9,heap:0}));
{const d={},st={getItem:k=>d[k]??null,setItem(k,v){d[k]=v;}};assert(M.mayReload(1e9,st));assert(!M.mayReload(1e9+60e3,st));assert(M.mayReload(1e9+M.RELOAD_EVERY,st));assert(!M.mayReload(1e9,null));}
console.log('memory: ok');

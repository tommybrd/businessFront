// Zoom shared by every scene (orthographic cameras): mouse wheel / trackpad pinch, two-finger pinch on touch screens, + / − keys and two small buttons.
// The scenes only ask `zoom()` (1 = the default view) and divide their view size by it; the level is remembered per page.
import {mountSpeed} from './speed-ui.js';
const MIN=.6,MAX=2.8,page=(typeof location!=='undefined'?location.pathname.split('/').pop():'')||'index';
const KEY='flux-zoom-v1:'+page,clamp=v=>Math.max(MIN,Math.min(MAX,v));
let Z=1;try{Z=clamp(parseFloat(localStorage.getItem(KEY))||1);}catch{}
const subs=new Set();
export const zoom=()=>Z;
export const onZoom=f=>{subs.add(f);return ()=>subs.delete(f);};
export function setZoom(v){const n=clamp(v);if(Math.abs(n-Z)<1e-4)return;Z=n;try{localStorage.setItem(KEY,String(Math.round(n*100)/100));}catch{}for(const f of subs)f(Z);}
const CSS=`#zoomctl{position:fixed;left:max(10px,env(safe-area-inset-left));top:calc(max(10px,env(safe-area-inset-top)) + 74px);z-index:3;display:flex;flex-direction:column;gap:6px}
#zoomctl button{width:42px;height:42px;border:0;border-radius:12px;background:#ffffffe8;color:#26343f;font:inherit;font-size:22px;font-weight:900;line-height:1;cursor:pointer;box-shadow:0 3px 0 #0002;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
#zoomctl button:active{transform:translateY(2px);box-shadow:0 1px 0 #0002}#zoomctl small{display:block;text-align:center;font-size:11px;font-weight:800;color:#26343f;background:#ffffffc8;border-radius:8px;padding:2px 0}
@media(max-height:500px){#zoomctl{top:calc(max(6px,env(safe-area-inset-top)) + 58px)}#zoomctl button{width:38px;height:38px;font-size:20px}}`;
export function initZoom(canvas){if(typeof document==='undefined'||document.getElementById('zoomctl'))return;
 const st=document.createElement('style');st.textContent=CSS;document.head.append(st);
 const box=document.createElement('div');box.id='zoomctl';box.setAttribute('role','group');box.setAttribute('aria-label','Zoom');
 const mk=(txt,label,f)=>{const b=document.createElement('button');b.type='button';b.textContent=txt;b.title=label;b.setAttribute('aria-label',label);b.addEventListener('click',f);return b;};
 const lvl=document.createElement('small');lvl.title='Niveau de zoom (toucher pour revenir à 100 %)';lvl.style.cursor='pointer';lvl.addEventListener('click',()=>setZoom(1));
 const show=()=>{lvl.textContent=Math.round(Z*100)+' %';};show();subs.add(show);
 box.append(mk('+','Zoom avant',()=>setZoom(Z*1.25)),lvl,mk('−','Zoom arrière',()=>setZoom(Z/1.25)));mountSpeed(box);document.body.append(box);
 // On a phone the counters fill the whole width on several rows: the buttons go right under them.
 const place=()=>{const h=document.querySelector('.hud')?.getBoundingClientRect();box.style.top=h&&h.height&&h.left<56?Math.round(h.bottom+8)+'px':'';};
 place();addEventListener('resize',place);const hud=document.querySelector('.hud');if(hud&&typeof ResizeObserver!=='undefined')new ResizeObserver(place).observe(hud);else setTimeout(place,800);
 // Firefox may count the wheel in lines or pages rather than pixels; one event never moves the view by more than about 40 %.
 canvas.addEventListener('wheel',e=>{e.preventDefault();const px=e.deltaY*(e.deltaMode===1?33:e.deltaMode===2?innerHeight:1);setZoom(Z*Math.exp(Math.max(-.35,Math.min(.35,-px*(e.ctrlKey?.012:.0013)))));},{passive:false});
 // A list or a box that was clicked keeps the keyboard: the next arrow or ZQSD key gives it back to the player. Reached with Tab, it keeps its arrows.
 let tapped=false;addEventListener('pointerdown',()=>{tapped=true;},true);
 addEventListener('keydown',e=>{if(e.key==='Tab')tapped=false;const a=document.activeElement;if(tapped&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&/^(arrow(up|down|left|right)|[zqsdwa])$/i.test(e.key)&&a?.matches('select,input[type=checkbox],input[type=range]'))a.blur();},true);
 addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey||/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName))return;
  if(e.key==='+'||e.key==='='){setZoom(Z*1.2);}else if(e.key==='-'||e.key==='_'){setZoom(Z/1.2);}else if(e.key==='0'||e.code==='Digit0'){setZoom(1);}});
 // Two fingers: the first finger's joystick is cancelled, the second one never reaches the game's own handlers, and neither does the last finger left on the glass (`multi`).
 const ptr=new Map();let d0=1,z0=1,pinching=false,multi=false,own=false;const dist=()=>{const p=[...ptr.values()];return Math.max(20,Math.hypot(p[0][0]-p[1][0],p[0][1]-p[1][1]));};
 canvas.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse')return;ptr.set(e.pointerId,[e.clientX,e.clientY]);
  if(ptr.size>=2){if(ptr.size===2){const first=[...ptr.keys()][0];own=true;canvas.dispatchEvent(new PointerEvent('pointercancel',{pointerId:first,bubbles:true}));own=false;d0=dist();z0=Z;pinching=multi=true;}e.stopImmediatePropagation();}},true);
 canvas.addEventListener('pointermove',e=>{if(!ptr.has(e.pointerId))return;ptr.set(e.pointerId,[e.clientX,e.clientY]);if(pinching&&ptr.size>=2)setZoom(z0*dist()/d0);if(multi)e.stopImmediatePropagation();},true);
 const up=e=>{if(own||!ptr.delete(e.pointerId))return;if(multi)e.stopImmediatePropagation();if(ptr.size===2){d0=dist();z0=Z;}if(ptr.size<2)pinching=false;if(!ptr.size)multi=false;};
 // A finger forgotten when the page loses the focus must not turn the next touch into a pinch.
 addEventListener('blur',()=>{ptr.clear();pinching=multi=false;});
 // Safari on a Mac sends its own events for a trackpad pinch (and would zoom the whole page).
 let g0=1;canvas.addEventListener('gesturestart',e=>{e.preventDefault();g0=Z;});canvas.addEventListener('gesturechange',e=>{e.preventDefault();if(!ptr.size&&e.scale>0)setZoom(g0*e.scale);});canvas.addEventListener('gestureend',e=>e.preventDefault());
 canvas.addEventListener('pointerup',up,true);canvas.addEventListener('pointercancel',up,true);}

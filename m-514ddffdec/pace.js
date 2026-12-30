// How often a page draws. Nobody sees the difference between 30 and 60 pictures a second when only the robots walk, but the processor does the
// work twice (and so does whatever drives the screens). Shared by the HQ, the networks and every game:
//  - LIVE pictures a second while the player acts (key held, finger or button down, wheel), and for CALM ms after;
//  - IDLE the rest of the time;
//  - AWAY when the player works in another window and this one is only left in sight. A hidden tab draws nothing at all: the browser stops it.
// Drawing only: the games receive the time really passed (at most a tenth of a second), so they run at the same speed.
import {always,onEnter,onLeave} from './room.js';
export const LIVE=60,IDLE=30,AWAY=15,CALM=2500;
const now=()=>performance.now(),held=new Set();let touched=now(),down=false;
export const rateFor=({since,holding,focus})=>holding||since<CALM?(focus?LIVE:IDLE):focus?IDLE:AWAY;
export const rate=()=>rateFor({since:now()-touched,holding:down||held.size>0,focus:document.hasFocus()});
// Is it time to draw? A little early counts: a screen never gives its pictures at the exact millisecond.
export const due=(gap,r)=>gap>=1000/r-4;
// The counters are written several times a second, nearly always with what they already say: the browser would lay the page out and paint it again
// each time. A text that does not change is left alone.
if(typeof Node!=='undefined'){const D=Object.getOwnPropertyDescriptor(Node.prototype,'textContent');Object.defineProperty(Node.prototype,'textContent',{...D,set(v){const a=this.firstChild;if(a&&a===this.lastChild&&a.nodeType===3&&a.data===String(v))return;D.set.call(this,v);}});}
// Once for all the rooms, and away from their own things: a listener that stays would keep the first scene in memory.
const listen=()=>always(()=>{const on=(t,f)=>addEventListener(t,e=>{f(e);touched=now();},{capture:true,passive:true}),free=()=>{held.clear();down=false;};
  on('keydown',e=>held.add(e.code));on('keyup',e=>{if(e.key==='Meta')held.clear();held.delete(e.code);});on('pointerdown',()=>{down=true;});on('pointerup',()=>{down=false;});on('pointercancel',()=>{down=false;});on('wheel',()=>{});on('resize',()=>{});on('focus',()=>{});addEventListener('blur',free);document.addEventListener('visibilitychange',free);onEnter(free);});
let heard=false;export function pace(frame){if(!heard){heard=true;listen();}
 let last=-1e9;const step=t=>{requestAnimationFrame(step);if(!due(t-last,rate()))return;last=t;at=t;frame(t);};requestAnimationFrame(step);run=frame;onLeave(()=>{run=null;});}
// A hidden tab is given no picture to draw: `beat`, called once a second by the separate thread (background.js), lets the time go by instead, in
// steps the games accept and without drawing (render.js).
let run=null,at=0;export function beat(t=now()){if(!run||!document.hidden)return;if(t-at>5000)at=t-1000;while(at+100<=t){at+=100;run(at);}}

// The speed button, under the zoom buttons on every page: it shows the current speed; a tap opens the other ones.
import {RATES,rate,setRate,onRate,rateName} from './speed.js';
const CSS=`#spd{position:relative;height:42px}#spd button{font-size:16px}#spd>button.fast{background:#2b6fd6;color:#fff}#spd>button.stop{background:#e8890c;color:#fff}#spd>button:disabled{opacity:.75;cursor:default}
#spd>div{position:absolute;left:48px;top:0;display:flex;gap:6px}#spd>div[hidden]{display:none}@media(max-height:500px){#spd{height:38px}#spd button{font-size:15px}#spd>div{left:44px}}`;
const say=v=>v?`Vitesse ×${v}`:'Pause';
let draw=null;onRate(()=>draw?.());
export function mountSpeed(box){if(document.getElementById('spd'))return;
 const st=document.createElement('style');st.textContent=CSS;document.head.append(st);
 const w=document.createElement('div');w.id='spd';w.setAttribute('role','group');w.setAttribute('aria-label','Vitesse du jeu');
 const main=document.createElement('button'),menu=document.createElement('div');main.type='button';menu.hidden=true;
 const open=on=>{menu.hidden=!on;main.setAttribute('aria-expanded',String(on));};
 draw=()=>{const v=rate();main.textContent=rateName(v);main.className=v===0?'stop':v>1?'fast':'';main.title=say(v)+' · toucher pour changer';main.setAttribute('aria-label',main.title);
  menu.textContent='';for(const r of RATES)if(r!==v){const b=document.createElement('button');b.type='button';b.textContent=rateName(r);b.title=say(r);b.setAttribute('aria-label',say(r));b.addEventListener('click',()=>{setRate(r);open(false);main.focus({preventScroll:true});main.blur();});menu.append(b);}};
 main.addEventListener('click',()=>open(menu.hidden));addEventListener('pointerdown',e=>{if(!w.contains(e.target))open(false);},true);
 draw();open(false);w.append(main,menu);box.append(w);}

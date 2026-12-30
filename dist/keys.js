// The keyboard, the same in the HQ, the networks and every game: arrows, ZQSD (or WASD) and the arrows of the number pad.
//  - A Mac never says that a letter was released while Cmd was held: a shortcut (Cmd+S, Cmd+Z…) left the key pushed for ever, and the opposite arrow did
//    nothing any more. A shortcut is never a step, and Cmd lets everything go.
//  - A list, a box or an empty text field that was clicked gives the keyboard back at the first arrow. A text being written keeps its arrows.
export const LETTERS={z:'u',w:'u',s:'d',q:'l',a:'l',d:'r'},ARROWS={arrowup:'u',arrowdown:'d',arrowleft:'l',arrowright:'r'},PAD={Numpad8:'u',Numpad2:'d',Numpad4:'l',Numpad6:'r'};
const SIGN={u:'↑',d:'↓',l:'←',r:'→'},LOG=[];
// Some keyboards and programs send an arrow without its name: its old number says it as well (only when a key goes down or up).
const NUMBERS={37:'l',38:'u',39:'r',40:'d'};
export const arrowOf=e=>ARROWS[String(e.key).toLowerCase()]??ARROWS[String(e.code).toLowerCase()]??PAD[e.code]??NUMBERS[e.keyCode]??null;
export const wayOf=e=>e.ctrlKey||e.metaKey||e.altKey?null:arrowOf(e)??LETTERS[String(e.key).toLowerCase()]??null;
// What has the keyboard: 'free' (the game plays), 'give' (it gives it back), 'keep' (the player is writing, or came with Tab).
export function focusOf(a,arrow,tapped){if(!a?.matches)return 'free';
 if(a.matches('select,input[type=checkbox],input[type=radio],input[type=range]'))return tapped?'give':'keep';
 if(a.isContentEditable||a.matches('textarea,input:not([type=button]):not([type=submit]):not([type=file])'))return arrow&&a.matches('textarea,input[type=text],input:not([type])')&&!a.value?'give':'keep';
 return 'free';}
// For the recap sent with an idea: the last arrows, received or refused and why; the special keys that are none (an arrow may come under another
// name); how many steps were asked with letters. Never a letter typed in a text, nor which letter.
let letters=0;const push=s=>{LOG.push(s);if(LOG.length>8)LOG.shift();},note=(d,s)=>push(SIGN[d]+(s?' '+s:' reçue'));
const PLAIN=/^(Shift|Control|Alt|AltGraph|Meta|CapsLock|Tab|Enter|Escape|Backspace|Delete|Dead|Process)$/;
const withKeys=e=>[e.ctrlKey&&'Ctrl',e.altKey&&'Option',e.metaKey&&'Cmd'].filter(Boolean).join('+');
export const keysTold=()=>(LOG.length?LOG.join(', '):'aucune flèche reçue')+` ; pas avec les lettres : ${letters}`;
export function createKeys(){const held=new Map(),down=new Set(),clear=()=>held.clear();let tapped=false;
 addEventListener('pointerdown',()=>{tapped=true;},true);
 addEventListener('keydown',e=>{if(e.key==='Tab')tapped=false;if(e.key==='Meta'){clear();return;}const d=wayOf(e),lost=d?null:arrowOf(e);
  if(!d){if(!e.repeat){if(lost){down.add(lost);note(lost,'refusée avec '+withKeys(e));}else if(String(e.key).length>1&&!PLAIN.test(e.key))push(`touche ${e.key}`);}return;}
  const arrow=!!arrowOf(e),a=document.activeElement,f=focusOf(a,arrow&&!PAD[e.code],tapped);if(f==='keep'){if(arrow&&!e.repeat){down.add(d);note(d,'gardée par un champ');}return;}if(f==='give')a.blur();
  held.set(e.code||e.key,d);if(!e.repeat){if(arrow){note(d);down.add(d);}else letters++;}e.preventDefault();},true);
 // An arrow let go that was never seen going down: something else took it (another program, an extension of the browser).
 addEventListener('keyup',e=>{if(e.key==='Meta')clear();else held.delete(e.code||e.key);const d=arrowOf(e);if(d&&!down.delete(d)&&!PAD[e.code]&&!withKeys(e)&&focusOf(document.activeElement,true,tapped)==='free')note(d,'relâchée sans appui');},true);
 addEventListener('blur',clear);document.addEventListener('visibilitychange',clear);
 const on=d=>{for(const v of held.values())if(v===d)return 1;return 0;};
 return {clear,get size(){return held.size;},x:()=>on('r')-on('l'),z:()=>on('d')-on('u')};}

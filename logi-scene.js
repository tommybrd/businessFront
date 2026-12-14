// Furniture of LogiFront: loading dock, shelving, packing table, a van at the shipping door, the customer-service desk.
import {LINE} from './logi-engine.js';
import {makeLineDecor} from './line-scene.js';
export const logiDecor=makeLineDecor(LINE,{colors:['#8a6a4a','#f2a33a','#4a90e8','#3fbf6a','#e86fa8'],item:{w:.36,h:.26,d:.3},props({box,glow,cyl,group:g},S){
 for(let i=0;i<3;i++)box(g,.9,.7,.9,S.rec.x-1.6+i*1.1,.35,S.rec.z-1.9,'#b88748');box(g,3.6,.2,1.2,S.rec.x,.1,S.rec.z+1.3,'#f2c542',false);
 for(const dx of [-1.2,0,1.2]){box(g,.08,2.4,.6,S.pick.x+dx-.5,1.2,S.pick.z-1.6,'#4a5f73');for(let y=0;y<3;y++)box(g,1,.06,.6,S.pick.x+dx,.5+y*.75,S.pick.z-1.6,'#9aa8b1',false);}
 box(g,.6,.4,.5,S.pack.x+1,1.1,S.pack.z-.9,'#c79a5a');cyl(g,.18,.3,S.pack.x+.2,1.06,S.pack.z-.7,'#d8dde2');
 box(g,2.6,1.4,1.3,S.ship.x,.9,S.ship.z+1.9,'#f6f8fa');box(g,.9,1,1.3,S.ship.x+1.6,.7,S.ship.z+1.9,'#4a90e8');for(const dx of [-.8,.9])cyl(g,.28,.2,S.ship.x+dx,.28,S.ship.z+2.6,'#26343f');
 glow(g,.8,.5,.04,S.care.x-.4,1.4,S.care.z-1.15,'#e86fa8');}});

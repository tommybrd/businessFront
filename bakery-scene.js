// Furniture of CaféFront: flour sacks and the kneader, the oven, the glass shop window, the till and café tables.
import {LINE} from './bakery-engine.js';
import {makeLineDecor} from './line-scene.js';
export const bakeryDecor=makeLineDecor(LINE,{colors:['#d9c39a','#e8603a','#f2b84a','#3fbf6a','#8e5fd0'],item:{w:.34,h:.14,d:.26},props({box,glow,cyl,ball,group:g},S){
 for(let i=0;i<3;i++)box(g,.6,.8,.4,S.dough.x-1.4+i*.7,.4,S.dough.z-1.8,'#efe6d2');cyl(g,.45,.5,S.dough.x+.9,1.15,S.dough.z-.9,'#c9ced3');
 box(g,2.6,1.9,1,S.oven.x,.95,S.oven.z-1.9,'#5b4636');glow(g,1.8,.5,.04,S.oven.x,1.1,S.oven.z-1.38,'#f28a3a');
 box(g,3,.9,.8,S.shelf.x,.45,S.shelf.z+.8,'#d8b98a');box(g,3,.6,.04,S.shelf.x,1.2,S.shelf.z+.4,'#cfeaf5',false);for(let i=0;i<5;i++)ball(g,.14,S.shelf.x-1.2+i*.6,.98,S.shelf.z+.8,'#e0a050',.6);
 box(g,.5,.35,.4,S.till.x+.9,1.08,S.till.z-.9,'#26343f');glow(g,.3,.18,.02,S.till.x+.9,1.15,S.till.z-.69,'#3fbf6a');
 for(const [dx,dz] of [[-1,1.8],[1.2,1.8]]){cyl(g,.45,.06,S.room.x+dx,.75,S.room.z+dz,'#f6f2e6');cyl(g,.06,.72,S.room.x+dx,.36,S.room.z+dz,'#9aa8b1');}}});

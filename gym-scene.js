// Furniture of GymFront: the welcome desk, the sign-up desk, a coach's corner with a bench and dumbbells, treadmills, the locker room.
import {LINE} from './gym-engine.js';
import {makeLineDecor} from './line-scene.js';
export const gymDecor=makeLineDecor(LINE,{colors:['#3fbf6a','#4a90e8','#e8603a','#38b0c8'],item:{w:.3,h:.04,d:.22},props({box,glow,cyl,group:g},S){
 glow(g,.8,.5,.04,S.tour.x-.6,1.45,S.tour.z-1.15,'#3fbf6a');box(g,2.4,.05,1.8,S.tour.x,.03,S.tour.z+1.4,'#2f8a4f',false);
 glow(g,.8,.5,.04,S.sign.x-.6,1.45,S.sign.z-1.15,'#4a90e8');
 box(g,1.6,.4,.5,S.plan.x,.3,S.plan.z-2,'#26343f');for(const dx of [-1.1,1.1]){cyl(g,.22,.18,S.plan.x+dx,.2,S.plan.z-2.2,'#5b6a73');cyl(g,.04,.9,S.plan.x+dx,.2,S.plan.z-2.2,'#9aa8b1');}
 for(let i=0;i<3;i++){box(g,.7,.25,1.6,-1.6+i*1.4,.15,2.6,'#26343f');box(g,.7,1.1,.1,-1.6+i*1.4,.65,1.85,'#5b6a73');glow(g,.4,.25,.03,-1.6+i*1.4,1.15,1.9,'#38e0f0');}
 for(let i=0;i<5;i++)box(g,.5,1.8,.5,S.floor.x-1.4+i*.55,.9,S.floor.z+2.4,'#7d8e99');}});

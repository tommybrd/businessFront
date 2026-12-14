// Furniture of HotelFront: the booking desk, the reception bell and key board, a made bed and a housekeeping trolley, the billing desk.
import {LINE} from './hotel-engine.js';
import {makeLineDecor} from './line-scene.js';
export const hotelDecor=makeLineDecor(LINE,{colors:['#4a90e8','#c79a3a','#3fbf9a','#3fbf6a','#e8b83a'],item:{w:.3,h:.04,d:.22},props({box,glow,cyl,ball,group:g},S){
 glow(g,.9,.55,.04,S.book.x-.6,1.45,S.book.z-1.15,'#4a90e8');
 box(g,2.4,1.5,.1,S.desk.x,1.9,S.desk.z-1.7,'#8a5a3a');for(let i=0;i<8;i++)box(g,.12,.18,.04,S.desk.x-.9+(i%4)*.6,2.2-Math.floor(i/4)*.5,S.desk.z-1.63,'#f4c542',false);ball(g,.12,S.desk.x+.9,1.0,S.desk.z-.8,'#d4b04a',.6);
 box(g,2.2,.45,1.6,S.clean.x,.3,S.clean.z-2,'#f6f8fa');box(g,2.2,.9,.15,S.clean.x,.6,S.clean.z-2.8,'#8e5fd0');box(g,.6,.15,.45,S.clean.x-.6,.6,S.clean.z-2.4,'#ffffff');
 box(g,.7,.8,.45,S.clean.x+1.8,.45,S.clean.z-.1,'#c9ced3');cyl(g,.25,.4,S.clean.x+1.8,1.05,S.clean.z-.1,'#3fbf9a');
 glow(g,.6,.4,.04,S.out.x-.5,1.4,S.out.z-1.15,'#3fbf6a');box(g,3,.08,1.6,S.concierge.x,.04,S.concierge.z+1.4,'#b03a4a',false);}});

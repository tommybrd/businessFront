// Furniture of BuildFront: the drawing table, stacks of bricks and a cement mixer, window frames, a finished little house, the after-sales van.
import {LINE} from './btp-engine.js';
import {makeLineDecor} from './line-scene.js';
export const btpDecor=makeLineDecor(LINE,{colors:['#4a90e8','#c4533a','#6fb0d8','#3fbf6a','#f2a33a'],item:{w:.4,h:.12,d:.2},props({box,glow,cyl,group:g,THREE},S){
 box(g,1.6,.05,1,S.quote.x+.4,1.2,S.quote.z-.9,'#f6f8fa',false);glow(g,.7,.45,.04,S.quote.x-.8,1.45,S.quote.z-1.15,'#4a90e8');
 for(let i=0;i<4;i++)for(let j=0;j<3;j++)box(g,.5,.25,.25,S.frame.x-1.8+i*.55,.13+j*.26,S.frame.z-1.9,'#c4533a');cyl(g,.45,.8,S.frame.x+1.5,.8,S.frame.z-1.8,'#f2a33a');
 for(let i=0;i<3;i++){box(g,.8,1.1,.08,S.finish.x-1.2+i*1,.7,S.finish.z-1.9,'#f6f8fa');box(g,.64,.94,.04,S.finish.x-1.2+i*1,.7,S.finish.z-1.86,'#9fd4ee',false);}
 box(g,2,1.3,1.6,S.hand.x,.65,S.hand.z+2.1,'#f2e2c4');const roof=new THREE.Mesh(new THREE.ConeGeometry(1.6,1,4),new THREE.MeshStandardMaterial({color:'#c4533a',roughness:.8}));roof.position.set(S.hand.x,1.8,S.hand.z+2.1);roof.rotation.y=Math.PI/4;roof.castShadow=true;g.add(roof);
 box(g,.4,.8,.05,S.hand.x,.4,S.hand.z+1.28,'#8a5a3a');box(g,2.2,1.2,1.1,S.sav.x,.75,S.sav.z+2.2,'#f2a33a');}});

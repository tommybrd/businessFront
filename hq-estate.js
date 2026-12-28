// The director's own estate, left of the HQ hall: the home, the car, the boat and the works of art bought with personal money (wealth.js).
// Drawing only: each plot is rebuilt when its level changes; an empty plot shows what could stand there.
import {ESTATE,OWN} from './hq-engine.js';
import {GOODS,stepName} from './wealth.js';
import {ring} from './surfaces.js';
export const PLOTS={home:{x:-30.5,z:-10.6},car:{x:-19.6,z:-9.4},boat:{x:-31,z:5.2},art:{x:-20,z:4.6}};
const SIGN={home:[4.6,.3],car:[3,2.4],boat:[4.2,3.4],art:[3.2,2.2]};
export function createEstate({THREE,scene,box,cyl,ball,sign,mat,geo,bake}){
 const cone=(g,r,h,x,y,z,c,sides=18)=>{const m=new THREE.Mesh(sides===4?geo.cone:coneR,mat(c));m.scale.set(r,h,r);m.position.set(x,y,z);if(sides===4)m.rotation.y=Math.PI/4;m.castShadow=true;g.add(m);return m;},coneR=new THREE.ConeGeometry(1,1,18);
 const roof=(g,w,h,d,x,y,z,c)=>{const s=new THREE.Shape();s.moveTo(-w/2,0);s.lineTo(w/2,0);s.lineTo(0,h);s.closePath();const m=new THREE.Mesh(new THREE.ExtrudeGeometry(s,{depth:d,bevelEnabled:false}),mat(c));m.position.set(x,y,z-d/2);m.castShadow=true;g.add(m);return m;};
 const wins=(g,n,x0,dx,y,z,c='#9fd3ee')=>{for(let i=0;i<n;i++)box(g,.5,.6,.05,x0+i*dx,y,z,c,false);};
 const tree=(g,x,z,k=1)=>{cyl(g,.13*k,1*k,x,.5*k,z,'#7a5236');ball(g,.7*k,x,1.45*k,z,'#3f8f4a',1.15);},palm=(g,x,z)=>{cyl(g,.1,2.2,x,1.1,z,'#a07a4a');for(let i=0;i<6;i++){const a=i*Math.PI/3,m=box(g,1.1,.06,.28,x+Math.cos(a)*.5,2.2,z+Math.sin(a)*.5,'#4aa455');m.rotation.y=-a;}};
 const pool=(g,x,z,w,d)=>{box(g,w+.7,.1,d+.7,x,.05,z,'#efe6d6',false);box(g,w,.06,d,x,.11,z,'water:#4aa9cf',false);};
 const flag=(g,x,y,z)=>{cyl(g,.04,1,x,y+.5,z,'#59646b');box(g,.5,.3,.04,x+.27,y+.8,z,'#2b6fd6');};
 // ---- The ground: grass, the drive from the hall, the lake ----
 {const g=new THREE.Group(),E=ESTATE,w=E.x1-E.x0+3,x=(E.x0+E.x1)/2-1.5;box(g,w,.1,28,x,-.09,-2.5,'yard:#7f9b58',false);box(g,E.x1-E.x0+.6,.04,E.z1-E.z0-1.2,(E.x0+E.x1)/2+.3,.0,(E.z0+E.z1)/2,'concrete:#bdb19a',false);
  const L=PLOTS.boat;box(g,12.6,.06,7.6,L.x,-.03,L.z+.4,'yard:#d3c294',false);box(g,11.6,.06,6.6,L.x,.02,L.z+.4,'water:#4397bb',false);for(const [tx,tz] of [[-38,-13],[-37.5,-6],[-24.4,-14.6],[-15.8,-13],[-16,.8],[-24.2,9.4],[-15.6,9]])tree(g,tx,tz,1.1);
  for(let i=0;i<5;i++)for(const z of [E.z0-.3,E.z1+.3])ball(g,.32,E.x0+3+i*4.2,.25,z,'#4a9a52',.8);cyl(g,.7,.12,-25,.06,OWN.z-0,'#d8c79c');scene.add(g);bake(g);}
 // ---- The four plots ----
 const HOME=[g=>{box(g,3,3.6,2.6,0,1.8,0,'#e9d6bd');box(g,3.2,.2,2.8,0,3.7,0,'#8a6a52');for(let f=0;f<3;f++)wins(g,3,-.9,.9,.8+f*1.1,1.33,f===1?'#ffe08a':'#9fd3ee');},
  g=>{box(g,4,1.9,3,0,.95,0,'#f6ead0');roof(g,4.6,1.5,3.4,0,1.9,0,'#c4533a');box(g,.8,1.3,.08,0,.65,1.52,'#7a4a2f',false);wins(g,2,-1.3,2.6,1.1,1.53);box(g,.45,1.1,.45,1.2,3,-.4,'#a8553a');tree(g,3.2,1);},
  g=>{box(g,5.4,1.5,3.2,0,.75,0,'#ffffff');box(g,3.6,1.4,2.8,1.4,2.2,-.2,'#d8dde2');box(g,3.8,.14,3,1.4,2.95,-.2,'#4a555e');box(g,3,1,.06,-.6,.75,1.62,'#8fc8e6',false);box(g,2.6,.9,.06,1.4,2.2,1.22,'#8fc8e6',false);box(g,2,.1,1.6,-3.4,.06,1,'#c8a070',false);tree(g,-3.6,-1);},
  g=>{box(g,6.4,1.7,3.2,0,.85,-.8,'#fff8ec');box(g,3.6,1.5,2.6,-1,2.4,-1,'#fff8ec');roof(g,7,1,3.6,0,1.7,-.8,'#d8794a').scale.y=.35;roof(g,4.2,1,3,-1,3.15,-1,'#d8794a');wins(g,5,-2.4,1.2,.9,.83);wins(g,3,-2,1,2.4,.33);pool(g,1.2,2.6,4,1.7);for(const x of [-2,-3])box(g,.6,.2,1.2,x,.2,2.6,'#ffffff');palm(g,4.4,2.2);},
  g=>{box(g,6,3,3,0,1.5,-1,'#f0e2c4');roof(g,6.6,1.5,3.5,0,3,-1,'#5b6a73');for(const s of [-1,1]){box(g,2.4,2,4,s*4,1,-.4,'#f0e2c4');roof(g,2.9,1.1,4.4,s*4,2,-.4,'#5b6a73');wins(g,2,s*4-.5,1,1.1,1.63);}wins(g,5,-2.4,1.2,.9,.53);wins(g,5,-2.4,1.2,2.2,.53);for(const x of [-.6,.6])cyl(g,.12,2.2,x,1.1,.9,'#ffffff');box(g,1.8,.2,.9,0,2.3,.8,'#ffffff');cyl(g,1,.3,0,.15,3,'#d9d2c4');cyl(g,.85,.06,0,.32,3,'#5db7e2');for(const x of [-3.4,3.4])tree(g,x,3,.8);},
  g=>chateau(g,'#e9e2d2','#3f5a7a'),
  g=>{box(g,12,.08,8.4,0,.03,.4,'#f0dfae',false);chateau(g,'#ffffff','#d9a92f');for(const [x,z] of [[-5.4,3],[5.4,3],[-5.4,-2.6],[5.4,-2.6]])palm(g,x,z);pool(g,0,3.6,4.4,1.2);}];
 function chateau(g,w,r){box(g,6.4,3.2,3.2,0,1.6,-.8,w);roof(g,3.4,1.6,3.4,0,3.2,-.8,r);for(const s of [-1,1])roof(g,1.8,1.2,3.4,s*2.4,3.2,-.8,r);for(const [x,z] of [[-3.6,.8],[3.6,.8],[-3.6,-2.4],[3.6,-2.4]]){cyl(g,.8,4.6,x,2.3,z,w);cone(g,1,1.7,x,5.4,z,r);}wins(g,5,-2.2,1.1,1,.83);wins(g,5,-2.2,1.1,2.3,.83,'#ffe08a');box(g,1,1.6,.1,0,.8,.86,'#6b4630',false);flag(g,0,4.8,-.8);}
 const auto=(g,x,z,c,{l=2.6,w=1.3,h=.5,top=.5,spoil=false,old=false}={})=>{box(g,w,h,l,x,.3+h/2,z,c);box(g,w*.86,top,l*.5,x,.3+h+top/2,z-l*.06,old?c:'#25323b');if(!old)box(g,w*.88,.06,l*.4,x,.3+h+top,z-l*.06,c);
  for(const sx of [-1,1])for(const sz of [-1,1]){const m=cyl(g,.3,.2,x+sx*w*.5,.3,z+sz*l*.32,'#20282e');m.rotation.z=Math.PI/2;if(old)ball(g,.38,x+sx*w*.5,.5,z+sz*l*.32,c,.7);}
  for(const sx of [-1,1])box(g,.24,.14,.05,x+sx*w*.32,.3+h*.6,z+l/2+.01,'#fff4c0',false);if(spoil){box(g,w,.06,.4,x,.3+h+.42,z-l*.46,'#20282e');for(const sx of [-.4,.4])box(g,.06,.4,.06,x+sx,.3+h+.2,z-l*.46,'#20282e',false);}};
 const CAR=[g=>auto(g,0,0,'#e8c23a',{l:2,w:1.15,top:.55}),g=>auto(g,0,0,'#6f8fae',{l:2.9}),g=>auto(g,0,0,'#2b8fe0',{l:2.8,h:.44,top:.4}),g=>auto(g,0,0,'#2a2f3a',{l:3.1,w:1.4,top:.42}),g=>auto(g,0,0,'#e0352a',{l:3,w:1.5,h:.38,top:.32,spoil:true}),
  g=>auto(g,0,0,'#7a1f2e',{l:3.1,w:1.2,h:.5,top:.6,old:true}),g=>{auto(g,-1.9,0,'#e0352a',{l:3,w:1.4,h:.38,top:.32,spoil:true});auto(g,0,0,'#d9a92f',{l:3,w:1.4,h:.42,top:.36});auto(g,1.9,0,'#1f4a7a',{l:3,w:1.2,top:.55,old:true});}];
 // A hull seen from above: straight sides, a round bow; a thin darker band along the waterline.
 const hull=(g,l,w,c,y=.3)=>{const s=new THREE.Shape();s.moveTo(-l*.5,-w*.42);s.quadraticCurveTo(-l*.2,-w*.5,l*.15,-w*.5);s.quadraticCurveTo(l*.5,-w*.42,l*.68,0);s.quadraticCurveTo(l*.5,w*.42,l*.15,w*.5);s.quadraticCurveTo(-l*.2,w*.5,-l*.5,w*.42);s.closePath();const e=new THREE.ExtrudeGeometry(s,{depth:.5,bevelEnabled:false});e.rotateX(-Math.PI/2);
  for(const [k,h,col] of [[1,1,c],[1.02,.3,'#26343f']]){const m=new THREE.Mesh(e,mat(col));m.scale.set(k,h,k);m.position.set(0,y-.25,0);m.castShadow=true;g.add(m);}};
 const yacht=(g,l,w,decks,c='#ffffff')=>{hull(g,l,w,c,.4);box(g,l*.66,.06,w*.82,-l*.12,.67,0,'#c8a070',false);for(let i=0;i<decks;i++){const dl=l*(.66-.14*i);box(g,dl,.55,w*(.76-.1*i),-l*.08-i*.15,1+i*.62,0,'#ffffff');box(g,dl*.92,.24,w*(.77-.1*i),-l*.08-i*.15,1.04+i*.62,0,'#25445a',false);}cyl(g,.04,1,-l*.1,1.2+decks*.62,0,'#59646b');};
 const BOAT=[g=>{hull(g,2,.9,'#a8653a');box(g,.3,.5,.3,-1.1,.6,0,'#26343f');},g=>{hull(g,2.8,1,'#ffffff');cyl(g,.05,4,.1,2.4,0,'#8a5a3a');const s=new THREE.Shape();s.moveTo(0,0);s.lineTo(1.5,0);s.lineTo(0,3.2);const m=new THREE.Mesh(new THREE.ShapeGeometry(s),new THREE.MeshStandardMaterial({color:'#fff6e0',side:THREE.DoubleSide}));m.position.set(.18,.9,0);m.castShadow=true;g.add(m);const b=m.clone();b.scale.set(-.8,.9,1);b.position.x=0;g.add(b);},
  g=>{hull(g,3.4,1.2,'#e8483a');box(g,1.5,.6,.9,-.2,.85,0,'#ffffff');box(g,.06,.4,.86,.6,.95,0,'#25445a',false);},g=>{for(const z of [-.8,.8])box(g,4.4,.5,.45,0,.28,z,'#ffffff');box(g,3.4,.14,2,-.1,.6,0,'#d8dde2');box(g,1.8,.6,1.4,-.3,.95,0,'#ffffff');box(g,1.7,.26,1.42,-.3,1,0,'#25445a',false);cyl(g,.05,3.6,.2,2.6,0,'#8f9aa3');box(g,.04,2.6,1.3,-.1,2.7,.3,'#fff6e0');},
  g=>yacht(g,5.4,1.7,2),g=>yacht(g,7,2.1,3),g=>{yacht(g,8,2.4,4,'#1f3a56');cyl(g,.7,.06,2.6,.8,0,'#f4c542');}];
 const frame=(g,x,z,w,h,c,c2)=>{for(const s of [-1,1])box(g,.07,1.5,.07,x+s*w*.35,.75,z-.12,'#8a5a3a');box(g,w,h,.1,x,1.5,z,'#c9a227');box(g,w-.2,h-.2,.04,x,1.5,z+.06,c,false);box(g,w*.4,h*.35,.03,x-w*.1,1.45,z+.09,c2,false);ball(g,.12,x+w*.22,1.5+h*.2,z+.09,'#f4c542',.9);},plinth=(g,x,z)=>{box(g,.9,.8,.9,x,.4,z,'#f2f4f6');};
 const ART=[g=>frame(g,0,0,1.1,1.4,'#e8483a','#ffffff'),g=>frame(g,0,0,1.6,1.3,'#3f8fa8','#f4e2b8'),g=>{frame(g,-1.1,0,1.6,1.4,'#8e5fd0','#f2a33a');frame(g,1.1,0,1.2,1.1,'#3fbf6a','#26343f');},g=>{plinth(g,0,0);ball(g,.45,0,1.2,0,'#c98a4a');ball(g,.32,.2,1.8,0,'#c98a4a',1.2);frame(g,-2,0,1.4,1.2,'#8e5fd0','#f2a33a');},
  g=>{frame(g,0,0,2.6,1.7,'#23456a','#f4c542');for(const x of [-1.9,1.9]){cyl(g,.08,.9,x,.45,.6,'#c9a227');ball(g,.12,x,.95,.6,'#c9a227');}box(g,3.8,.06,.06,0,.85,.6,'#b03a4a',false);},g=>gallery(g,'#ffffff'),g=>{gallery(g,'#fff3cf');flag(g,0,3.4,-1);for(const x of [-3.2,3.2]){plinth(g,x,1.4);ball(g,.4,x,1.15,1.4,'#c9a227',1.3);}}];
 function gallery(g,c){box(g,5.4,.2,3.4,0,.1,-.4,'#d9dde0');box(g,5.4,2.6,.2,0,1.4,-2,c);for(const x of [-2.5,-.85,.85,2.5])cyl(g,.16,2.5,x,1.35,1,'#ffffff');roof(g,5.8,1,3.4,0,2.6,-.5,'#e6e0d2');frame(g,-1.5,-1.7,1.4,1.2,'#e8483a','#26343f');frame(g,1.5,-1.7,1.4,1.2,'#3f8fa8','#f4c542');plinth(g,0,-.6);ball(g,.35,0,1.15,-.6,'#c98a4a',1.4);}
 const BUILD={home:HOME,car:CAR,boat:BOAT,art:ART},made={},labels={};let boat=null;
 function build(k,l){if(made[k]){scene.remove(made[k]);}const g=new THREE.Group(),P=PLOTS[k];g.position.set(P.x,0,P.z);
  if(k==='car')box(g,6,.06,4.6,0,.02,0,'concrete:#a4a8a8',false);if(k==='art'&&l<6)box(g,6,.06,3.4,0,.02,0,'tile:#cfc8ba',false);
  if(!l){if(k==='home')box(g,6,.05,4,0,.02,0,'yard:#b3a27e',false);if(k!=='boat')for(const [x,z] of [[-2.6,-1.6],[2.6,-1.6],[-2.6,1.6],[2.6,1.6]])cyl(g,.07,.8,x,.4,z,'#e8a020');else box(g,3,.14,1,3.6,.2,2.6,'#a07a4a');}
  else{BUILD[k][Math.min(l,BUILD[k].length)-1](g);for(let i=0;i<Math.min(8,l-BUILD[k].length);i++){cyl(g,.09,.9,-2+i*.55,.45,2.4,'#c9a227');ball(g,.16,-2+i*.55,1,2.4,'#f4c542');}}
  scene.add(g);made[k]=g;if(k==='boat')boat=l?g:null;else bake(g);
  const [y,dz]=SIGN[k],s=labels[k]??=(()=>{const q=sign(3.8,.86);scene.add(q);return q;})();s.position.set(P.x,l?({home:l>=5?6.8:l>=4?5.2:4.8,car:2.4,boat:[1.8,5.2,2.4,5,3.6,4.2,4.8][Math.min(l,7)-1],art:l>=6?4.6:3})[k]:1.7,P.z);
  s.userData.set(`${GOODS[k].icon} ${l?stepName(k,l):GOODS[k].name}`,l?'':'Terrain libre',{bg:l?'#26343f':'#6b7a84'});}
 const pad=new THREE.Mesh(new THREE.CylinderGeometry(1,1,.06,32),ring('#d9a92f',.5));pad.scale.set(1.5,1,1.5);pad.position.set(OWN.x,.07,OWN.z);scene.add(pad);
 const board=sign(4.2,1);board.position.set(OWN.x,2.9,OWN.z-.6);scene.add(board);const gate=sign(3.6,.82);gate.position.set(-14.4,2.3,OWN.z-.2);scene.add(gate);gate.userData.set('💎 Ma propriété','par ici ⬅️',{bg:'#a1792d'});
 const was={};
 return {update(own,t){if(!own)return;for(const k of Object.keys(PLOTS))if(was[k]!==own.goods[k]){was[k]=own.goods[k];build(k,own.goods[k]);}board.userData.set('💎 Mon patrimoine',own.line,{bg:'#a1792d'});pad.material.emissiveIntensity=.4+.25*Math.sin(t*3);if(boat){boat.position.y=.04+Math.sin(t*1.3)*.05;boat.rotation.z=Math.sin(t*.9)*.015;}}};}

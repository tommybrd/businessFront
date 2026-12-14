// Furniture of a production line business (biz-line.js), drawn by biz-scene.js: a work desk per station with the trade's own props (given by
// `props`), the piles of work waiting at each station (one object per order, see stacks.js), the machines of the line along the east wall
// (more lit pips per level), the options bought shown in the room, and a banner with the size of the business.
import {createStacks} from './stacks.js';
import {machineRate} from './biz-line.js';
export function makeLineDecor(L,{colors,item,props,tierColors=['#9aa8b1','#4a90e8','#8e5fd0','#f2c94c']}){
 const {cfg,TIERS,qcap,maxWait,MODULES,PARTNERS}=L,ST=cfg.stages,C=cfg.care,ids=ST.map(x=>x.id),n=ST.length;
 const COLORS={};ST.forEach((x,i)=>COLORS[x.id]=colors[i]);COLORS[C.id]=colors[n]??'#e86fa8';
 return function decor(a){const {box,cyl,ball,glow,group:g,stations:S,emoji,sign,B,THREE}=a;
  const desk=(x,z,w=3,c='#e6d2b8')=>{box(g,w,.12,1.1,x,.85,z,c);box(g,.1,.85,.9,x-w/2+.2,.42,z,'#9d7f5a');box(g,.1,.85,.9,x+w/2-.2,.42,z,'#9d7f5a');};
  for(const id of [...ids,C.id])desk(S[id].x,S[id].z-.9,3);
  props?.(a,S,{desk});
  for(const [x,z] of [[B.x0+.2,B.z1-.4],[B.x1-.2,B.z0+.4],[B.x0+.2,B.z0+.4]]){cyl(g,.3,.5,x,.25,z,'#8a5a3a');ball(g,.55,x,.95,z,'#3f9a4f');}
  const logo=emoji(cfg.icon,2);logo.position.set(0,3.55,B.z0-1.2);g.add(logo);
  const live=new THREE.Group();a.scene.add(live);
  const banner=sign(4.8,.9);banner.position.set(-5.4,3.05,B.z0-1.2);live.add(banner);
  // Piles of work: the orders waiting at the first station, then what waits between two stations. Each sale flies to the logo.
  const staffed=id=>St=>St.player.working===id||St.helpers.some(h=>h.at===id&&!h.moving&&h.loop!=='rest');
  const piles=ST.map((x,i)=>({id:x.id,x:S[x.id].x+(i===0?-1.1:-.9),y:.91,z:S[x.id].z-.75,w:item.w,h:item.h,d:item.d,color:i===0?'#9aa8b1':colors[i-1],max:i===0?40:30,nd:2,hd:10,dir:i%2?1:-1,
   count:St=>i===0?Math.floor(St.orders):St.q[i-1],icon:i===0?'📥':ST[i-1].icon,sub:i===0?`${cfg.orders[1]} en attente`:`à traiter ici`,out:[S[x.id].x,1.0,S[x.id].z-.9],staffed:staffed(x.id)}));
  piles.push({id:C.id,x:S[C.id].x+1.1,y:.91,z:S[C.id].z-.75,w:.4,h:.05,d:.3,color:COLORS[C.id],max:60,nd:2,hd:10,dir:1,count:St=>Math.round(St.care/L.CARE_WORK),icon:C.icon,sub:'réclamations',out:St=>[S[C.id].x,3.2,S[C.id].z-.6],staffed:staffed(C.id)});
  const last=S[ids[n-1]];const stk=createStacks(a,piles,[{get:St=>St.served,from:[last.x,1.0,last.z-.9],to:[0,2.9,B.z0-1.2],color:colors[n-1],w:item.w,h:item.h,d:item.d}]);
  // The machines of the line along the east wall.
  const MACH=[...ST.map((x,i)=>({k:'m'+i,c:colors[i],icon:x.icon,name:L.LEVELS['m'+i].name})),{k:'mCare',c:COLORS[C.id],icon:C.icon,name:L.LEVELS.mCare.name}].map((m,j)=>{
   const mg=new THREE.Group();mg.visible=false;mg.position.set(B.x1-.8,0,-4.8+j*1.75);mg.rotation.y=-Math.PI/2;live.add(mg);box(mg,1.3,1.3,.8,0,.65,0,'#34465a');glow(mg,1,.5,.02,0,.95,.42,m.c);box(mg,1.5,.08,.55,0,1.34,0,'#5b6a73',false);
   const fo=[0,1,2].map(()=>box(mg,.28,.05,.2,0,1.42,0,m.c,false)),pips=[];for(let k=0;k<8;k++)pips.push(glow(mg,.11,.11,.03,-.56+k*.16,.3,.42,m.c));
   const sg=sign(2.6,.75);sg.position.set(0,2.35,0);mg.add(sg);return {...m,mg,fo,pips,sg};});
  // Options: one emoji per format and partner, over the back wall and the entrance.
  const items={};const put=(k,e,x,y,z)=>{if(items[k])return;const sp=emoji(e,.95);sp.position.set(x,y,z);live.add(sp);items[k]=sp;};
  return {colors:COLORS,dynamic(St,t){stk.update(St,t);
   for(const m of MACH){const lv=St.levels[m.k]|0;m.mg.visible=lv>0;if(!lv)continue;m.sg.userData.set(`${m.icon} ${m.name} · niv. ${lv}`,`${machineRate(lv).toFixed(1)} unités/s`,{bg:m.c+'ee',fg:'#fff',subfg:'#f4f8fb'});
    m.pips.forEach((p,i)=>{p.visible=i<Math.min(8,lv);p.material.emissive.set(Math.sin(t*3+i)>-.5?m.c:'#1b2a38');});m.fo.forEach((f,i)=>{f.position.x=-.62+(((t*(.4+.08*Math.min(lv,8))+i/3)%1)*1.24);});}
   Object.keys(MODULES).forEach((k,i)=>{if(St.modules[k])put('m'+k,MODULES[k].icon,1.4+i*1.1,2.9,B.z0-1.2);});
   Object.keys(PARTNERS).forEach((k,i)=>{if(St.partners[k])put('p'+k,PARTNERS[k].icon,-9.2+i*1.2,3.15,B.z1+.55);});
   const tr=L.tierOf(St),size=cfg.recurring?St.members:St.served;
   banner.userData.set(`${TIERS[tr][1]} · ${Math.floor(size).toLocaleString('fr-FR')} ${cfg.unit[1]}`,`★ ${St.rep.toFixed(1)} · ${Math.floor(St.orders)}/${maxWait(St)} ${cfg.orders[1]} en attente`,{bg:tierColors[tr]+'ee',fg:tr===3?'#26343f':'#fff',subfg:tr===3?'#4a3b00':'#eef4f8'});}};};}

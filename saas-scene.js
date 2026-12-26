// Furniture of the SaaS office (fixed decor, drawn once by biz-scene.js): a desk per job, a server room, a sales wall.
export const COLORS={dev:'#4a90e8',bugs:'#3fbf6a',support:'#f2a33a',ops:'#8e5fd0',sales:'#e86fa8',qualif:'#4aa3e8',demo:'#8e5fd0'};
import {outage,loc,tierOf,TIERS,rateText} from './saas-engine.js';
import {plant} from './models.js';
import {createStacks} from './stacks.js';
export function saasDecor(a){const {box,cyl,ball,glow,group:g,stations:S,emoji,sign,B}=a;
 const desk=(x,z,w=3)=>{box(g,w,.12,1.1,x,.85,z,'#c8a878');box(g,.1,.85,.9,x-w/2+.2,.42,z,'#8a6d47');box(g,.1,.85,.9,x+w/2-.2,.42,z,'#8a6d47');};
 const monitor=(x,z,c)=>{box(g,.9,.6,.06,x,1.45,z,'#26343f');glow(g,.82,.5,.02,x,1.45,z+.04,c);box(g,.1,.3,.1,x,1.1,z,'#5b6a73');};
 const chair=(x,z,c='#3b4a55')=>{cyl(g,.28,.12,x,.5,z,c);box(g,.5,.5,.1,x,.85,z-.28,c);cyl(g,.05,.4,x,.25,z,'#9aa8b1');};
 // Development: two coders' desks with two monitors each
 for(const dx of [-1.4,1.4]){desk(S.dev.x+dx,S.dev.z-.9,2.6);monitor(S.dev.x+dx-.5,S.dev.z-1.1,'#4a90e8');monitor(S.dev.x+dx+.5,S.dev.z-1.1,'#6fd0ff');chair(S.dev.x+dx,S.dev.z-.1);}
 // Quality: a desk with a green test board
 desk(S.bugs.x,S.bugs.z-.9,3.4);monitor(S.bugs.x-.7,S.bugs.z-1.1,'#3fbf6a');monitor(S.bugs.x+.7,S.bugs.z-1.1,'#e8483a');chair(S.bugs.x,S.bugs.z-.1);
 // Support: a headset desk and a phone
 desk(S.support.x,S.support.z-.9,3.4);monitor(S.support.x-.6,S.support.z-1.1,'#f2a33a');box(g,.4,.12,.3,S.support.x+.9,.97,S.support.z-.9,'#26343f');cyl(g,.18,.1,S.support.x+.3,.97,S.support.z-.9,'#f2a33a');chair(S.support.x,S.support.z-.1);
 // Funnel: qualification and demo desks in the middle, closing desk on the right; folders flow from one pile to the next
 desk(S.qualif.x,S.qualif.z-.9,3.2);monitor(S.qualif.x-.5,S.qualif.z-1.1,'#4aa3e8');chair(S.qualif.x,S.qualif.z-.1);
 desk(S.demo.x,S.demo.z-.9,3.2);monitor(S.demo.x-.5,S.demo.z-1.1,'#8e5fd0');monitor(S.demo.x+.5,S.demo.z-1.1,'#c9a6f2');chair(S.demo.x,S.demo.z-.1);
 // Sales (closing): a desk and a whiteboard with a rising chart
 desk(S.sales.x,S.sales.z-.9,3.2);monitor(S.sales.x-.5,S.sales.z-1.1,'#e86fa8');chair(S.sales.x,S.sales.z-.1);
 box(g,3.2,1.8,.08,S.sales.x+3.2,1.7,B.z1+1.35,'#f6f8fa');for(let i=0;i<5;i++)box(g,.3,.3+i*.3,.05,S.sales.x+2.2+i*.5,1.05+(.3+i*.3)/2-.15,B.z1+1.3,i>2?'#2f9e4f':'#e86fa8',false);
 // Servers: a row of racks whose lights turn red during an outage
 const leds=[];for(let i=0;i<3;i++){const x=S.ops.x-1.2+i*1.2,z=S.ops.z-1.1;box(g,1,2.4,.9,x,1.2,z,'#26343f');for(let k=0;k<5;k++){box(g,.85,.12,.02,x,.5+k*.42,z+.46,'#3b4a55',false);leds.push(glow(g,.08,.08,.03,x-.32,.5+k*.42,z+.48,'#38e07a'));}}
 // Lounge: a plant, a coffee machine, the company wall
 for(const [x,z] of [[B.x0+.2,B.z1-.4],[B.x1-.2,B.z0+.4],[0,B.z1-.3]]){plant(g,x,z,a.mat,1.15);}
 box(g,1,1.2,.8,B.x0+1.2,.6,0,'#9aa8b1');glow(g,.5,.3,.02,B.x0+1.2,1.05,.42,'#4a90e8');
 const logo=emoji('💻',2.2);logo.position.set(0,2.6,B.z0-1.3);g.add(logo);
 // ---- Living part: grows with the company (racks, code tower, module wall, staff, banner) ----
 const THREE=a.THREE,live=new THREE.Group();a.scene.add(live);
 const TIERC=['#9aa8b1','#4a90e8','#8e5fd0','#f2c94c'],MODS={api:'🔌',mobile:'📱',ai:'🤖',analytics:'📊',market:'🧩'},PCOL=['#4a90e8','#3fbf6a','#f2a33a','#8e5fd0','#e86fa8'];
 const racks=[];const addRack=k=>{const col=k%4,row=Math.floor(k/4),x=S.ops.x-1.2+col*1.2,z=S.ops.z-1.1-1.3*row,gr=new THREE.Group();live.add(gr);box(gr,1,2.4,.9,x,1.2,z,'#26343f');const ls=[];for(let n=0;n<5;n++){box(gr,.85,.12,.02,x,.5+n*.42,z+.46,'#3b4a55',false);ls.push(glow(gr,.08,.08,.03,x-.32,.5+n*.42,z+.48,'#38e07a'));}racks.push(ls);};
 const rackSign=sign(2.8,.8);rackSign.position.set(S.ops.x+1.2,4.15,S.ops.z-1.2);live.add(rackSign);
 const layers=[];const addLayer=i=>{const m=box(live,1.15,.2,1.15,-9.3,.12+i*.22,B.z0+.9,PCOL[i%5],false);m.castShadow=true;layers.push(m);};
 const beacon=glow(live,.3,.3,.3,-9.3,.5,B.z0+.9,'#6fd0ff');
 const wall={},banner=sign(4.4,.9);banner.position.set(-5.4,3.05,B.z0-1.2);live.add(banner);
 const staff=[];const addStaff=(x,z,c)=>{const gr=new THREE.Group();live.add(gr);box(gr,2.4,.12,1,x,.85,z,'#c8a878');box(gr,.1,.85,.9,x-1.1,.42,z,'#8a6d47');box(gr,.1,.85,.9,x+1.1,.42,z,'#8a6d47');box(gr,.8,.55,.06,x,1.4,z-.3,'#26343f');glow(gr,.72,.45,.02,x,1.4,z-.26,c);
  box(gr,.36,.55,.3,x,.7,z+.65,'#5b6a73',false);ball(gr,.2,x,1.15,z+.65,'#f1c9a0');gr.visible=false;staff.push(gr);};
 [[-3,6.2],[3,6.2],[-8,6.2],[8.4,6.2]].forEach(([x,z],i)=>addStaff(x,z,PCOL[i%5]));
 const strip=glow(live,B.x1-B.x0+2,.03,.14,0,.05,B.z1+.9,'#f2c94c');strip.visible=false;
 // ---- Piles of work on the desks: folders to process, bug cards, support tickets, request packets at the servers, commits flying to the tower ----
 const staffed=id=>St=>St.player.working===id||St.helpers.some(h=>h.at===id&&!h.moving&&h.loop!=='rest');
 const towerTop=St=>[-9.3,.45+Math.min(40,Math.floor(loc(St)/1.5))*.22,B.z0+.9];
 const stk=createStacks(a,[
  {id:'dev',x:S.dev.x-1.9,y:.91,z:S.dev.z-.62,w:.5,h:.07,d:.4,color:'#4a90e8',max:10,nd:1,hd:10,count:St=>St.devP/45*10,icon:'⌨️',sub:'fonctionnalité en cours',title:St=>[`⌨️ ${Math.round(St.devP/45*100)} %`,'fonctionnalité en cours'],out:St=>towerTop(St),staffed:staffed('dev')},
  {id:'qualif',x:S.qualif.x-.4,y:.91,z:S.qualif.z-.75,w:.55,h:.05,d:.4,color:'#e86fa8',max:170,nd:3,hd:12,hf:20,cc:4,dir:-1,count:St=>St.leads,icon:'📁',sub:'prospects à qualifier',out:St=>[S.demo.x-.4,1.0,S.demo.z-.75],staffed:staffed('qualif'),lx:-.6},
  {id:'demo',x:S.demo.x-.4,y:.91,z:S.demo.z-.75,w:.55,h:.05,d:.4,color:'#b98af2',max:170,nd:3,hd:12,hf:20,cc:4,dir:1,count:St=>St.ql,icon:'🎯',sub:'prospects qualifiés',out:St=>[S.sales.x-.4,1.0,S.sales.z-.75],staffed:staffed('demo'),lx:-.6},
  {id:'sales',x:S.sales.x-.4,y:.91,z:S.sales.z-.75,w:.55,h:.05,d:.4,color:'#4fd08a',max:170,nd:3,hd:12,hf:20,cc:4,dir:-1,count:St=>St.dm,icon:'📝',sub:'contrats à conclure',out:St=>[S.sales.x+1.4,1.0,S.sales.z-.75],staffed:staffed('sales'),lx:-.6},
  {id:'bugs',x:S.bugs.x-.4,y:.91,z:S.bugs.z-.75,w:.4,h:.04,d:.3,color:'#e8483a',max:170,nd:3,hd:12,hf:20,cc:4,dir:1,count:St=>St.bugs,icon:'🐞',sub:'bugs à corriger',out:St=>[S.bugs.x+1.5,1.0,S.bugs.z-.75],staffed:staffed('bugs'),lx:-.6},
  {id:'support',x:S.support.x-.4,y:.91,z:S.support.z-.75,w:.45,h:.04,d:.34,color:'#f2a33a',max:170,nd:3,hd:12,hf:20,cc:4,dir:-1,count:St=>St.tickets/8,icon:'🎧',sub:'tickets en attente',out:St=>[S.support.x+1.5,1.0,S.support.z-.75],staffed:staffed('support'),lx:-.6},
  {id:'ops',x:S.ops.x+2.7,y:.14,z:S.ops.z-.4,w:.25,h:.2,d:.25,color:'#4a90e8',max:20,nd:5,hd:4,axis:'z',count:St=>Math.ceil(20*Math.min(1,St.opsQ/outage(St).cap)),icon:'🖥️',sub:'requêtes',title:St=>{const o=outage(St);return [`🖥️ file ${o.queue}/${o.cap}`,St.down?'PANNE':'requêtes en attente'];},out:St=>[S.ops.x+.6,1.2,S.ops.z-.55],staffed:staffed('ops'),lx:.4,lz:-.2}],
  [{get:St=>St.features,from:[S.dev.x,1.05,S.dev.z-.9],to:towerTop,color:'#6fd0ff',w:.5,h:.2,d:.5}]);
 // ---- Sales automation: machines that work the funnel without robots; one cabinet per kind, more pips lit per level ----
 const MACH=[{k:'crm',z:-1.9,c:'#4aa3e8',icon:'🔎',name:'CRM',rate:L=>`qualifie ${rateText('crm',L)}/s`},{k:'bot',z:-.3,c:'#b98af2',icon:'💬',name:'Chatbot',rate:L=>`démos ${rateText('bot',L)}/s`},
  {k:'sign',z:1.3,c:'#e86fa8',icon:'✍️',name:'Signature',rate:L=>`contrats ${rateText('sign',L)}/s`},{k:'drip',z:2.9,c:'#f2a33a',icon:'📧',name:'Relances',rate:L=>`refroidissement −${Math.round(100-100/(1+.35*L))} %`},
  {k:'trial',z:4.5,c:'#4fd08a',icon:'🆓',name:'Essai gratuit',rate:L=>`conversion directe ${(L*.04).toFixed(2)}/s`}].map(m=>{
  // Cabinets line the east wall, turned toward the room, away from where the robots stand.
  const mg=new THREE.Group();mg.visible=false;mg.position.set(B.x1-.8,0,m.z);mg.rotation.y=-Math.PI/2;live.add(mg);box(mg,1.3,1.3,.8,0,.65,0,'#34465a');glow(mg,1,.5,.02,0,.95,.42,m.c);box(mg,1.5,.08,.55,0,1.34,0,'#5b6a73',false);
  const fo=[0,1,2].map(()=>box(mg,.28,.05,.2,0,1.42,0,'#e86fa8',false)),pips=[];for(let n=0;n<8;n++)pips.push(glow(mg,.11,.11,.03,-.56+n*.16,.3,.42,m.c));
  const sg=sign(2.4,.75);sg.position.set(0,2.35,0);mg.add(sg);return {...m,mg,fo,pips,sg};});
 let dts=0;
 return {look:{shirt:'#3b5f8f',seed:6},colors:COLORS,dynamic(St,t){const o=outage(St),c=St.down?'#e8483a':'#38e07a';stk.update(St,t);
  for(const m of MACH){const L=St.levels[m.k]|0;m.mg.visible=L>0;if(!L)continue;m.sg.userData.set(`${m.icon} ${m.name} · niveau ${L}`,m.rate(L),{bg:m.c+'ee',fg:'#fff',subfg:'#f4f8fb'});
   m.pips.forEach((p,i)=>{p.visible=i<Math.min(8,L);p.material.emissive.set(Math.sin(t*3+i)>-.5?m.c:'#1b2a38');});
   m.fo.forEach((f,i)=>{f.position.x=-.62+(((t*(.4+.08*Math.min(L,8))+i/3)%1)*1.24);});}
  const want=Math.min(12,St.levels.servers);while(racks.length<want)addRack(racks.length+3);
  leds.forEach((l,i)=>{l.material.emissive.set(St.down||(Math.sin(t*5+i*1.7)>-.4)?c:'#10321c');});racks.forEach((ls,r)=>ls.forEach((l,i)=>{l.material.emissive.set(St.down||(Math.sin(t*4+i*1.3+r)>-.4)?c:'#10321c');}));
  rackSign.userData.set(St.down?`🔥 PANNE ${o.eta!=null?'~'+o.eta+' s':'bloquée'}`:`Charge ${Math.round(Math.min(1,o.load)*100)} %`,`file ${o.queue}/${o.cap}${St.down?' · cible < '+o.target:''}`,{bg:St.down?'#e8483aee':o.load>.75?'#f2a33aee':'#26343fdd'});
  const n=Math.min(40,Math.floor(loc(St)/1.5));while(layers.length<n)addLayer(layers.length);layers.forEach((m,i)=>{m.visible=i<n;});beacon.position.y=.3+Math.max(1,n)*.22;beacon.material.emissive.set(St.down?'#e8483a':TIERC[tierOf(St)]);
  for(const [k,e] of Object.entries(MODS)){if(St.modules[k]&&!wall[k]){const sp=emoji(e,.95);sp.position.set(-8.6+Object.keys(wall).length*1.15,2.2,B.z0-1.2);live.add(sp);wall[k]=sp;}}
  const tr=tierOf(St);banner.userData.set(`${TIERS[tr]} · ${loc(St)} kLOC`,`${Math.floor(St.users)} clients · ${St.features} fonctionnalités`,{bg:TIERC[tr]+'ee',fg:tr===3?'#26343f':'#fff',subfg:tr===3?'#4a3b00':'#e6f0f7'});
  staff.forEach((g,i)=>{g.visible=(i<2&&tr>=1)||(i>=2&&tr>=2);});strip.visible=tr>=3;}};}

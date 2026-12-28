// Furniture of the YouTuber's studio (fixed decor, drawn once by biz-scene.js): idea wall, film set, editing desk, publishing desk, community corner.
export const COLORS={idea:'#f2c542',film:'#e8483a',edit:'#4a90e8',thumb:'#3fbf6a',community:'#e86fa8'};
import {TIERS,tierOf,MACHINES,qcap} from './tube-engine.js';
import {THEMES} from './tube-show.js';
import {plant} from './models.js';
import {createStacks} from './stacks.js';
export function tubeDecor(a){const {box,cyl,ball,glow,group:g,stations:S,emoji,sign,B}=a;
 const desk=(x,z,w=3)=>{box(g,w,.12,1.1,x,.85,z,'#e6d2b8');box(g,.1,.85,.9,x-w/2+.2,.42,z,'#9d7f5a');box(g,.1,.85,.9,x+w/2-.2,.42,z,'#9d7f5a');};
 const monitor=(x,z,c,w=.9)=>{box(g,w,.6,.06,x,1.45,z,'#26343f');glow(g,w-.08,.5,.02,x,1.45,z+.04,c);box(g,.1,.3,.1,x,1.1,z,'#5b6a73');};
 const chair=(x,z,c='#3b4a55')=>{cyl(g,.28,.12,x,.5,z,c);box(g,.5,.5,.1,x,.85,z-.28,c);cyl(g,.05,.4,x,.25,z,'#9aa8b1');};
 // Ideas: a wall of sticky notes
 box(g,3.4,1.8,.08,S.idea.x,1.8,S.idea.z-.8,'#f6f8fa');const cols=['#f2c542','#e86fa8','#6fd0ff','#8ad06a'];for(let i=0;i<8;i++)box(g,.4,.4,.04,S.idea.x-1.3+(i%4)*.85,2.3-Math.floor(i/4)*.7,S.idea.z-.74,cols[i%4],false);
 desk(S.idea.x,S.idea.z-.2,2.4);chair(S.idea.x,S.idea.z+.6);
 // Film set: coloured backdrop, a camera on a tripod and two softboxes
 const set=box(g,4,2.6,.1,S.film.x,1.3,S.film.z-1.1,'#6fc7a3');set.userData.keep=true;box(g,4,.05,1.8,S.film.x,.04,S.film.z-.2,'wood:#a87f56',false);
 for(const dx of [-.5,0,.5]){box(g,.06,1.1,.06,S.film.x+dx*1.2,.55,S.film.z+.9,'#26343f');}box(g,.5,.35,.4,S.film.x,1.35,S.film.z+.9,'#26343f');glow(g,.16,.16,.05,S.film.x,1.36,S.film.z+.72,'#e8483a');
 for(const sx of [-1.8,1.8]){box(g,.05,1.6,.05,S.film.x+sx,.8,S.film.z+.3,'#9aa8b1');glow(g,.7,.7,.1,S.film.x+sx,1.7,S.film.z+.3,'#fff4d6');}
 // Editing: a wide screen with a timeline
 desk(S.edit.x,S.edit.z-.9,3.4);monitor(S.edit.x-.2,S.edit.z-1.15,'#4a90e8',1.8);box(g,1.4,.08,.04,S.edit.x-.2,1.2,S.edit.z-1.08,'#e8483a',false);chair(S.edit.x,S.edit.z-.1);
 // Publishing: a desk with a tablet and the play-button wall
 desk(S.thumb.x,S.thumb.z-.9,3);monitor(S.thumb.x-.4,S.thumb.z-1.1,'#3fbf6a');box(g,.5,.05,.35,S.thumb.x+.8,.93,S.thumb.z-.9,'#26343f');chair(S.thumb.x,S.thumb.z-.1);
 // Community: a corner sofa and a phone
 box(g,2.6,.5,1,S.community.x,.35,S.community.z-.8,'#e86fa8');box(g,2.6,.8,.3,S.community.x,.9,S.community.z-1.2,'#d8559a');box(g,.36,.04,.2,S.community.x+.4,.7,S.community.z-.7,'#26343f',false);glow(g,.3,.02,.16,S.community.x+.4,.73,S.community.z-.7,'#38e0f0');
 for(const [x,z] of [[B.x0+.2,B.z1-.4],[B.x1-.2,B.z0+.4]]){plant(g,x,z,a.mat,1.15);}
 // The play buttons on the back wall turn silver then gold with the audience
 const plaques=[0,1,2].map(i=>{const m=box(g,1.2,.9,.08,-2.2+i*2.2,2.6,B.z0-1.3,'#9aa8b1',false);m.userData.keep=true;return m;});
 const logo=emoji('🎬',2);logo.position.set(0,3.55,B.z0-1.2);g.add(logo);
 const SILVER='#d6dde2',GOLD='#f4c542';let last=-1;
 // ---- Living part: the studio grows with the channel (gear, formats, partners, trophies, video counter) ----
 const THREE=a.THREE,live=new THREE.Group();a.scene.add(live);
 const banner=sign(4.6,.9);banner.position.set(5.6,3.05,B.z0-1.2);live.add(banner);
 const tally=sign(2.8,.8);tally.position.set(S.thumb.x,3.3,S.thumb.z-.9);live.add(tally);
 const items={};const put=(k,fn)=>{if(!items[k]){const gr=new THREE.Group();live.add(gr);fn(gr);items[k]=gr;}};
 const TIERC=['#9aa8b1','#4a90e8','#8e5fd0','#f2c94c'];
 const gear={cam:gr=>{box(gr,.4,.3,.3,S.film.x+1.4,1.35,S.film.z+.9,'#3b4a55');glow(gr,.12,.12,.04,S.film.x+1.4,1.36,S.film.z+.72,'#e8483a');box(gr,.05,1.1,.05,S.film.x+1.4,.55,S.film.z+.9,'#26343f');},
  mic:gr=>{box(gr,.06,1.6,.06,S.film.x-.9,.8,S.film.z+.5,'#9aa8b1');glow(gr,.12,.5,.12,S.film.x-.9,1.6,S.film.z+.5,'#26343f');},
  light:gr=>{for(const sx of [-2.4,2.4]){box(gr,.05,1.9,.05,S.film.x+sx,.95,S.film.z+.3,'#9aa8b1');glow(gr,.9,.9,.1,S.film.x+sx,2,S.film.z+.3,'#fff4d6');}},
  pc:gr=>{box(gr,.9,.6,.06,S.edit.x+1.5,1.45,S.edit.z-1.15,'#26343f');glow(gr,.82,.5,.02,S.edit.x+1.5,1.45,S.edit.z-1.11,'#6fd0ff');box(gr,.1,.3,.1,S.edit.x+1.5,1.1,S.edit.z-1.15,'#5b6a73');},
  seo:gr=>{for(let n=0;n<3;n++)glow(gr,.7,.45,.03,S.thumb.x-1.1+n*.9,2.0,S.thumb.z-1.62,['#e8483a','#f2c542','#4a90e8'][n]);},
  subt:gr=>{const e=emoji('🌍',.9);e.position.set(S.thumb.x+2,2,S.thumb.z-1.6);gr.add(e);},
  ads:gr=>{const e=emoji('💶',.9);e.position.set(S.edit.x-2.2,2.2,S.edit.z-1.6);gr.add(e);},
  deal:gr=>{const e=emoji('🤝',.9);e.position.set(S.idea.x+2.2,2.4,S.idea.z-1.2);gr.add(e);}};
 const MODS={shorts:['📲',-8.2],live:['🔴',-7.1],merch:['👕',-6]},PARS={agency:['📈',1],editor:['🧑‍💻',2.1],studio:['🏬',3.2],brand:['🏷️',4.3]};
 // The set shows the subject of the next video to shoot, and the wall of notes those of the ideas in reserve.
 const props={},notes=[];for(const [k,T] of Object.entries(THEMES)){const e=emoji(T.icon,1.5);e.position.set(S.film.x,1.75,S.film.z-.95);e.visible=false;live.add(e);props[k]=e;}let shot;
 for(let i=0;i<4;i++){notes.push(Object.fromEntries(Object.entries(THEMES).map(([k,T])=>{const e=emoji(T.icon,.42);e.position.set(S.idea.x-1.3+i*.85,2.3,S.idea.z-.6);e.visible=false;live.add(e);return [k,e];})));}
 const show=St=>{const Q=St.show?.qi??[],t=Q[0]?.t??null;if(t!==shot){shot=t;for(const k in props)props[k].visible=k===t;set.material=set.material.clone();set.material.color.set(t?THEMES[t].color:'#6fc7a3');}notes.forEach((N,i)=>{for(const k in N)N[k].visible=Q[i]?.t===k;});};
 // Subscribers' wall: a tile per power of two, so the room visibly fills up
 const tiles=[];const addTile=n=>{const x=-9.2+(n%12)*.55,y=.35+Math.floor(n/12)*.5;tiles.push(box(live,.4,.4,.05,x,y+.4,B.z0-1.32,['#e8483a','#f2c542','#4a90e8','#3fbf6a','#e86fa8'][n%5],false));};
 // ---- Piles of work: ideas on sticky notes, tapes to edit, finished cuts, comments to answer; each published video flies to the play-button wall ----
 const staffed=id=>St=>St.player.working===id||St.helpers.some(h=>h.at===id&&!h.moving&&h.loop!=='rest');
 const stk=createStacks(a,[
  {id:'idea',x:S.idea.x-.6,y:.91,z:S.idea.z-.2,w:.32,h:.04,d:.32,color:'#f2c542',max:30,nd:2,hd:12,count:St=>St.ideas,icon:'💡',sub:'idées en réserve',out:[S.film.x,1.1,S.film.z],staffed:staffed('idea'),lx:-.4},
  {id:'film',x:S.film.x+2.9,y:.1,z:S.film.z+.4,w:.4,h:.13,d:.28,color:'#e8483a',max:24,nd:2,hd:6,axis:'z',count:St=>St.raw,icon:'🎞️',sub:'rushs à monter',out:[S.edit.x,1.0,S.edit.z-.9],staffed:staffed('film')},
  {id:'edit',x:S.edit.x-1.2,y:.91,z:S.edit.z-.75,w:.42,h:.07,d:.3,color:'#4a90e8',max:30,nd:2,hd:8,dir:1,count:St=>St.cut,icon:'💾',sub:'montages à publier',out:[S.thumb.x,1.0,S.thumb.z-.9],staffed:staffed('edit')},
  {id:'thumb',x:S.thumb.x+1.1,y:.91,z:S.thumb.z-.75,w:.42,h:.04,d:.3,color:'#3fbf6a',max:6,nd:1,hd:6,count:St=>0,icon:'▶️',sub:'',title:St=>['▶️ '+St.videos.length+' en ligne','publication'],out:null,staffed:staffed('thumb')},
  {id:'community',x:S.community.x+2.0,y:.08,z:S.community.z-.6,w:.45,h:.05,d:.32,color:'#e86fa8',max:200,nd:3,hd:12,hf:20,cc:3,dir:1,fy:0,count:St=>St.comments,icon:'💬',sub:'commentaires',out:St=>[S.community.x+2.0,3.2,S.community.z-.6],staffed:staffed('community')}],
  [{get:St=>St.published,from:[S.thumb.x,1.0,S.thumb.z-.9],to:[0,2.6,B.z0-1.3],color:'#f4c542',w:.6,h:.4,d:.08}]);
 // ---- Production automation: cabinets along the east wall, one per machine, more lit pips per level; tapes slide on top while they work ----
 const MACH=[{k:'mIdea',z:-4.6,c:'#f2c542',icon:'🧠',name:'IA d’idées',loop:'idea'},{k:'mFilm',z:-2.9,c:'#e8483a',icon:'🎥',name:'Studio robotisé',loop:'film'},{k:'mEdit',z:-1.2,c:'#4a90e8',icon:'🎞️',name:'Rendu auto',loop:'edit'},
  {k:'mPub',z:.5,c:'#3fbf6a',icon:'📅',name:'Planificateur',loop:'thumb'},{k:'mMod',z:2.2,c:'#e86fa8',icon:'🛡️',name:'Modération',loop:'community'}].map(m=>{
  const mg=new THREE.Group();mg.visible=false;mg.position.set(B.x1-.8,0,m.z);mg.rotation.y=-Math.PI/2;live.add(mg);box(mg,1.3,1.3,.8,0,.65,0,'#34465a');glow(mg,1,.5,.02,0,.95,.42,m.c);box(mg,1.5,.08,.55,0,1.34,0,'#5b6a73',false);
  const fo=[0,1,2].map(()=>box(mg,.28,.05,.2,0,1.42,0,m.c,false)),pips=[];for(let n=0;n<8;n++)pips.push(glow(mg,.11,.11,.03,-.56+n*.16,.3,.42,m.c));
  const sg=sign(2.4,.75);sg.position.set(0,2.35,0);mg.add(sg);return {...m,mg,fo,pips,sg};});
 return {look:{shirt:'#d8453a',seed:3},colors:COLORS,dynamic(St,t){stk.update(St,t);show(St);
  for(const m of MACH){const L=St.levels[m.k]|0;m.mg.visible=L>0;if(!L)continue;m.sg.userData.set(`${m.icon} ${m.name} · niveau ${L}`,`${(L*MACHINES[m.k].rate).toFixed(1)} unités/s`,{bg:m.c+'ee',fg:m.c==='#f2c542'?'#26343f':'#fff',subfg:'#f4f8fb'});
   m.pips.forEach((p,i)=>{p.visible=i<Math.min(8,L);p.material.emissive.set(Math.sin(t*3+i)>-.5?m.c:'#1b2a38');});
   m.fo.forEach((f,i)=>{f.position.x=-.62+(((t*(.4+.08*Math.min(L,8))+i/3)%1)*1.24);});}const lvl=St.subs>=100000?3:St.subs>=10000?2:St.subs>=1000?1:0;if(lvl!==last){last=lvl;plaques.forEach((p,i)=>{p.material=p.material.clone();p.material.color.set(i<lvl?(i===2?GOLD:SILVER):'#7d8e99');});}
  for(const [k,fn] of Object.entries(gear))if(St.levels[k]>0)put('g'+k,fn);
  for(const [k,[e,x]] of Object.entries(MODS))if(St.modules[k]&&!items['m'+k])put('m'+k,gr=>{const sp=emoji(e,.95);sp.position.set(x,1.5,B.z0-1.2);gr.add(sp);});
  for(const [k,[e,dx]] of Object.entries(PARS))if(St.partners[k]&&!items['p'+k])put('p'+k,gr=>{const sp=emoji(e,.95);sp.position.set(-9.2+(dx-1)*1.2,3.15,B.z1+.55);gr.add(sp);});
  const n=Math.min(36,Math.floor(Math.log2(Math.max(1,St.subs/10))*3));while(tiles.length<n)addTile(tiles.length);
  const tr=tierOf(St);banner.userData.set(`${TIERS[tr]} · ${Math.floor(St.subs).toLocaleString('fr-FR')} abonnés`,`${St.published} vidéos · ${Object.keys(St.partners).length} partenaire(s)`,{bg:TIERC[tr]+'ee',fg:tr===3?'#26343f':'#fff',subfg:tr===3?'#4a3b00':'#fde8e6'});
  tally.userData.set(`▶️ ${St.videos.length} en ligne`,`${St.cut}/${qcap(St)} montage(s) attendent`,{bg:St.cut>=qcap(St)?'#e8483aee':'#26343fdd'});}};}

// Furniture of the YouTuber's studio (fixed decor, drawn once by biz-scene.js): idea wall, film set, editing desk, publishing desk, community corner.
export const COLORS={idea:'#f2c542',film:'#e8483a',edit:'#4a90e8',thumb:'#3fbf6a',community:'#e86fa8'};
export function tubeDecor(a){const {box,cyl,ball,glow,group:g,stations:S,emoji,B}=a;
 const desk=(x,z,w=3)=>{box(g,w,.12,1.1,x,.85,z,'#e6d2b8');box(g,.1,.85,.9,x-w/2+.2,.42,z,'#9d7f5a');box(g,.1,.85,.9,x+w/2-.2,.42,z,'#9d7f5a');};
 const monitor=(x,z,c,w=.9)=>{box(g,w,.6,.06,x,1.45,z,'#26343f');glow(g,w-.08,.5,.02,x,1.45,z+.04,c);box(g,.1,.3,.1,x,1.1,z,'#5b6a73');};
 const chair=(x,z,c='#3b4a55')=>{cyl(g,.28,.12,x,.5,z,c);box(g,.5,.5,.1,x,.85,z-.28,c);cyl(g,.05,.4,x,.25,z,'#9aa8b1');};
 // Ideas: a wall of sticky notes
 box(g,3.4,1.8,.08,S.idea.x,1.8,S.idea.z-.8,'#f6f8fa');const cols=['#f2c542','#e86fa8','#6fd0ff','#8ad06a'];for(let i=0;i<8;i++)box(g,.4,.4,.04,S.idea.x-1.3+(i%4)*.85,2.3-Math.floor(i/4)*.7,S.idea.z-.74,cols[i%4],false);
 desk(S.idea.x,S.idea.z-.2,2.4);chair(S.idea.x,S.idea.z+.6);
 // Film set: coloured backdrop, a camera on a tripod and two softboxes
 box(g,4,2.6,.1,S.film.x,1.3,S.film.z-1.1,'#6fc7a3');box(g,4,.05,1.8,S.film.x,.04,S.film.z-.2,'#f6efe4',false);
 for(const dx of [-.5,0,.5]){box(g,.06,1.1,.06,S.film.x+dx*1.2,.55,S.film.z+.9,'#26343f');}box(g,.5,.35,.4,S.film.x,1.35,S.film.z+.9,'#26343f');glow(g,.16,.16,.05,S.film.x,1.36,S.film.z+.72,'#e8483a');
 for(const sx of [-1.8,1.8]){box(g,.05,1.6,.05,S.film.x+sx,.8,S.film.z+.3,'#9aa8b1');glow(g,.7,.7,.1,S.film.x+sx,1.7,S.film.z+.3,'#fff4d6');}
 // Editing: a wide screen with a timeline
 desk(S.edit.x,S.edit.z-.9,3.4);monitor(S.edit.x-.2,S.edit.z-1.15,'#4a90e8',1.8);box(g,1.4,.08,.04,S.edit.x-.2,1.2,S.edit.z-1.08,'#e8483a',false);chair(S.edit.x,S.edit.z-.1);
 // Publishing: a desk with a tablet and the play-button wall
 desk(S.thumb.x,S.thumb.z-.9,3);monitor(S.thumb.x-.4,S.thumb.z-1.1,'#3fbf6a');box(g,.5,.05,.35,S.thumb.x+.8,.93,S.thumb.z-.9,'#26343f');chair(S.thumb.x,S.thumb.z-.1);
 // Community: a corner sofa and a phone
 box(g,2.6,.5,1,S.community.x,.35,S.community.z-.8,'#e86fa8');box(g,2.6,.8,.3,S.community.x,.9,S.community.z-1.2,'#d8559a');box(g,.36,.04,.2,S.community.x+.4,.7,S.community.z-.7,'#26343f',false);glow(g,.3,.02,.16,S.community.x+.4,.73,S.community.z-.7,'#38e0f0');
 for(const [x,z] of [[B.x0+.2,B.z1-.4],[B.x1-.2,B.z0+.4]]){cyl(g,.3,.5,x,.25,z,'#8a5a3a');ball(g,.55,x,.95,z,'#3f9a4f');}
 // The play buttons on the back wall turn silver then gold with the audience
 const plaques=[0,1,2].map(i=>{const m=box(g,1.2,.9,.08,-2.2+i*2.2,2.6,B.z0-1.3,'#9aa8b1',false);m.userData.keep=true;return m;});
 const logo=emoji('🎬',2);logo.position.set(0,3.55,B.z0-1.2);g.add(logo);
 const SILVER='#d6dde2',GOLD='#f4c542';let last=-1;
 return {colors:COLORS,dynamic(St){const lvl=St.subs>=100000?3:St.subs>=10000?2:St.subs>=1000?1:0;if(lvl===last)return;last=lvl;plaques.forEach((p,i)=>{p.material=p.material.clone();p.material.color.set(i<lvl?(i===2?GOLD:SILVER):'#7d8e99');});}};}

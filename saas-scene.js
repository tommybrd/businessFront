// Furniture of the SaaS office (fixed decor, drawn once by biz-scene.js): a desk per job, a server room, a sales wall.
export const COLORS={dev:'#4a90e8',bugs:'#3fbf6a',support:'#f2a33a',ops:'#8e5fd0',sales:'#e86fa8'};
export function saasDecor(a){const {box,cyl,ball,glow,group:g,stations:S,emoji,B}=a;
 const desk=(x,z,w=3)=>{box(g,w,.12,1.1,x,.85,z,'#c8a878');box(g,.1,.85,.9,x-w/2+.2,.42,z,'#8a6d47');box(g,.1,.85,.9,x+w/2-.2,.42,z,'#8a6d47');};
 const monitor=(x,z,c)=>{box(g,.9,.6,.06,x,1.45,z,'#26343f');glow(g,.82,.5,.02,x,1.45,z+.04,c);box(g,.1,.3,.1,x,1.1,z,'#5b6a73');};
 const chair=(x,z,c='#3b4a55')=>{cyl(g,.28,.12,x,.5,z,c);box(g,.5,.5,.1,x,.85,z-.28,c);cyl(g,.05,.4,x,.25,z,'#9aa8b1');};
 // Development: two coders' desks with two monitors each
 for(const dx of [-1.4,1.4]){desk(S.dev.x+dx,S.dev.z-.9,2.6);monitor(S.dev.x+dx-.5,S.dev.z-1.1,'#4a90e8');monitor(S.dev.x+dx+.5,S.dev.z-1.1,'#6fd0ff');chair(S.dev.x+dx,S.dev.z-.1);}
 // Quality: a desk with a green test board
 desk(S.bugs.x,S.bugs.z-.9,3.4);monitor(S.bugs.x-.7,S.bugs.z-1.1,'#3fbf6a');monitor(S.bugs.x+.7,S.bugs.z-1.1,'#e8483a');chair(S.bugs.x,S.bugs.z-.1);
 // Support: a headset desk and a phone
 desk(S.support.x,S.support.z-.9,3.4);monitor(S.support.x-.6,S.support.z-1.1,'#f2a33a');box(g,.4,.12,.3,S.support.x+.9,.97,S.support.z-.9,'#26343f');cyl(g,.18,.1,S.support.x+.3,.97,S.support.z-.9,'#f2a33a');chair(S.support.x,S.support.z-.1);
 // Sales: a desk and a whiteboard with a rising chart
 desk(S.sales.x,S.sales.z-.9,3.2);monitor(S.sales.x-.5,S.sales.z-1.1,'#e86fa8');chair(S.sales.x,S.sales.z-.1);
 box(g,3.2,1.8,.08,S.sales.x+3.2,1.7,B.z1+1.35,'#f6f8fa');for(let i=0;i<5;i++)box(g,.3,.3+i*.3,.05,S.sales.x+2.2+i*.5,1.05+(.3+i*.3)/2-.15,B.z1+1.3,i>2?'#2f9e4f':'#e86fa8',false);
 // Servers: a row of racks whose lights turn red during an outage
 const leds=[];for(let i=0;i<3;i++){const x=S.ops.x-1.2+i*1.2,z=S.ops.z-1.1;box(g,1,2.4,.9,x,1.2,z,'#26343f');for(let k=0;k<5;k++){box(g,.85,.12,.02,x,.5+k*.42,z+.46,'#3b4a55',false);leds.push(glow(g,.08,.08,.03,x-.32,.5+k*.42,z+.48,'#38e07a'));}}
 // Lounge: a plant, a coffee machine, the company wall
 for(const [x,z] of [[B.x0+.2,B.z1-.4],[B.x1-.2,B.z0+.4],[0,B.z1-.3]]){cyl(g,.3,.5,x,.25,z,'#8a5a3a');ball(g,.55,x,.95,z,'#3f9a4f');}
 box(g,1,1.2,.8,B.x0+1.2,.6,0,'#9aa8b1');glow(g,.5,.3,.02,B.x0+1.2,1.05,.42,'#4a90e8');
 const logo=emoji('💻',2.2);logo.position.set(0,2.6,B.z0-1.3);g.add(logo);
 return {colors:COLORS,dynamic(St,t){const c=St.down?'#e8483a':'#38e07a';leds.forEach((l,i)=>{l.material.emissive.set(St.down||(Math.sin(t*5+i*1.7)>-.4)?c:'#10321c');});}};}

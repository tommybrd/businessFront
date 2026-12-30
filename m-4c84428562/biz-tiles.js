// Upgrade tiles on the floor, as in BurgerFront: each stands next to the equipment it improves; the director stops on it and the next level is
// bought. A game lists them in `game.tiles` ({levelId: [x,z] or s => [x,z] or null}), in the order they should appear. The prices and the effects
// stay those of `game.upgrades` / `game.buy`: a tile is only another way to press the same button. Nothing is saved here.
export const TILE_R=.85,TILE_WAIT=.6,TILE_FILL=.9,SHOWN=3,IN_A_ROW=3;
// Tiles to show: a few at first, more with each goal reached, always those already bought once. Never one that is at its maximum or locked.
export function tilesOf(game,s){if(!game.tiles)return [];const by=new Map(game.upgrades(s).map(u=>[u.id,u])),out=[];let i=0;
 for(const [id,at] of Object.entries(game.tiles)){const u=by.get(id),k=i++;if(!u||u.price==null||(!(u.level>0)&&k>=SHOWN+(s.goal|0)))continue;const pos=typeof at==='function'?at(s):at;if(pos)out.push({id,pos,name:u.name,icon:u.icon,level:u.level+1,max:u.max,price:u.price,desc:u.desc,afford:s.money>=u.price});}
 return out;}
// One per page: how long the director has been standing on a tile. Walking across one, or working next to it, never buys anything. Nor does
// standing where the game was opened, and one stop buys IN_A_ROW levels at most: a director left there must not empty the till.
export function makeTileBuyer(game){const st={id:null,t:0,hold:0,n:0,moved:false,list:[]};
 st.step=(s,dt)=>{st.list=tilesOf(game,s);const p=s.player;if(p.moving){st.moved=true;st.n=0;}const q=!st.moved||p.moving||p.working?null:st.list.find(u=>Math.hypot(u.pos[0]-p.x,u.pos[1]-p.z)<TILE_R);
  if(!q||!q.afford||st.n>=IN_A_ROW){st.id=q?.id??null;st.t=0;st.hold=0;return false;}if(q.id!==st.id){st.id=q.id;st.t=0;}st.t+=dt;st.hold=Math.max(0,Math.min(1,(st.t-TILE_WAIT)/TILE_FILL));
  if(st.t<TILE_WAIT+TILE_FILL)return false;st.t=TILE_WAIT*.5;st.hold=0;st.n++;return game.buy(s,q.id);};return st;}
// ---- Drawing: a dashed square on the floor with the name, the price and what it brings ----
export function createTiles(THREE,scene,money){const all=new Map(),geo=new THREE.PlaneGeometry(1.9,1.9);
 function make(){const c=document.createElement('canvas');c.width=c.height=256;const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;const m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false}));m.rotation.x=-Math.PI/2;m.renderOrder=2;scene.add(m);let last='';
  return {m,map,draw(u,hold,on){const key=[u.level,Math.round(u.price),u.afford,Math.round(hold*20),on].join();if(key===last)return;last=key;const x=c.getContext('2d'),dim=!u.afford;x.clearRect(0,0,256,256);x.setLineDash([]);x.fillStyle=dim?'#ffffffa8':'#fff6d2f0';x.beginPath();x.roundRect(12,12,232,232,26);x.fill();
    if(hold>0){x.save();x.clip();x.fillStyle='#7fdc8a';x.fillRect(12,244-232*hold,232,232*hold);x.restore();}x.setLineDash([24,16]);x.lineWidth=9;x.strokeStyle=dim?'#9aa8b1':on?'#2f9e4f':'#e8a020';x.beginPath();x.roundRect(14,14,228,228,24);x.stroke();
    x.textAlign='center';x.fillStyle=dim?'#6b7a84':'#26343f';x.font='58px system-ui';x.fillText(u.icon,128,78);x.font='800 27px system-ui';const w=u.name.split(' '),a=[''];for(const q of w){if((a[a.length-1]+' '+q).trim().length>15&&a[a.length-1])a.push(q);else a[a.length-1]=(a[a.length-1]+' '+q).trim();}const L=a.slice(0,2);L.forEach((q,i)=>x.fillText(q,128,L.length>1?112+i*29:126,220));
    x.font='700 22px system-ui';x.fillText('niveau '+u.level+(u.max?'/'+u.max:''),128,170);x.font='900 48px system-ui';x.fillStyle=dim?'#8a5a50':'#1f7a38';x.fillText(money(u.price),128,218,218);map.needsUpdate=true;}};}
 return {update(st){const seen=new Set();for(const u of st.list){seen.add(u.id);let o=all.get(u.id);if(!o){o=make();all.set(u.id,o);}o.m.position.set(u.pos[0],.1,u.pos[1]);o.draw(u,st.id===u.id?st.hold:0,st.id===u.id);}
  for(const [id,o] of all)if(!seen.has(id)){scene.remove(o.m);o.map.dispose();o.m.material.dispose();all.delete(id);}}};}

// Simulated players of the businesses with their own gameplay: they walk to the most useful job (fetching what it needs), decide like a sensible
// human (build, prices, plans) and buy levels. Used by trades.mjs.
const walk=(s,x,z)=>{const dx=x-s.player.x,dz=z-s.player.z,d=Math.hypot(dx,dz);return d<.4?{x:0,z:0}:{x:dx/d,z:dz/d};};
const chase=(src)=>(s)=>{const j=s.jobs.filter(j=>!j.by).sort((a,b)=>b.pri*8+b.t*.3-Math.hypot(b.x-s.player.x,b.z-s.player.z)-(a.pri*8+a.t*.3-Math.hypot(a.x-s.player.x,a.z-s.player.z)))[0];if(!j)return {x:0,z:0};if(j.item&&s.player.carry?.item!==j.item)return walk(s,src[j.item].x,src[j.item].z);return walk(s,j.x,j.z);};
const cheapest=(s,G,keep=1.5,skip=()=>false)=>{const u=G.upgrades(s).filter(x=>x.price!=null&&x.afford&&!skip(x)).sort((a,b)=>a.price-b.price)[0];if(u&&s.money>u.price*keep)return G.buy(s,u.id);};
const hire=(s,G,max=6,k=2)=>{if(s.helpers.length<max&&s.money>G.crew.hirePrice(s)*k)G.manage(s,'hire','robot');};
const vit=(s,G)=>{for(const h of s.helpers){const p=G.crew.upgradePrice(s,'vit',h.id);if(p&&s.money>p*6)G.crew.upgrade(s,'vit',h.id);}};
const H=await import('../../dist/hotel-engine.js');
const hotel={play:chase({linen:H.LINEN,meal:H.KITCHEN}),manage(s,G){hire(s,G);const free=s.rooms.findIndex((r,i)=>!r&&i<H.openSlots(s));if(free>=0){const T=['std','biz','duo','fam','suite'];const t=T.sort((a,b)=>s.rooms.filter(r=>r?.type===a).length-s.rooms.filter(r=>r?.type===b).length)[0];if(s.money>H.buildCost(s,free,t)*1.3)G.act(s,`build:${free}:${t}`);}
  for(const t of Object.keys(s.rates)){const f=s.occ?.[t]??0;if(Math.random()<.05)G.act(s,`rate:${t}:${f>.8?'+':'-'}`);}vit(s,G);cheapest(s,G);if(Math.random()<.1&&s.money>5000)G.act(s,'renoall');},spots:s=>s.rooms.map((_,i)=>{const p=H.slotPos(i);return [p.x,p.z];}),info:(s,G)=>`ch ${H.built(s)} net ${s.levels.net} arr ${H.arrivals(s).toFixed(1)} why ${JSON.stringify(s.lastDay.why)}`};
export const PLAYERS={hotel};

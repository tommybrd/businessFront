// The speed of the game: one clock for the group, no jump when it changes, and the player keeps its normal pace.
import assert from 'node:assert/strict';
const M=new Map();globalThis.localStorage={getItem:k=>M.has(k)?M.get(k):null,setItem:(k,v)=>M.set(k,String(v)),removeItem:k=>M.delete(k)};
let T=1.8e12;Date.now=()=>T;
const {rate,setRate,gameNow,play}=await import('../../dist/speed.js');
assert.equal(rate(),1);assert.equal(gameNow(),T,'at ×1, untouched, the group lives in real time');
setRate(3);let g=gameNow();T+=1000;assert.equal(gameNow()-g,3000);
setRate(0);g=gameNow();T+=60000;assert.equal(gameNow(),g,'pause stands still');setRate(2);assert.equal(gameNow(),g,'no jump when it restarts');T+=500;assert.equal(gameNow()-g,1000);
assert.equal(setRate(7),false);assert.equal(rate(),2);
// Bank and market follow the clock.
const B=await import('../../dist/bank.js'),MK=await import('../../dist/market.js');
for(const v of [0,1,2,3]){setRate(v);const b=B.newBank(),m=MK.newMkt(),n0=b.night;for(let i=0;i<600;i++){T+=1000;B.tick(b);MK.tick(m,gameNow());}
 assert.equal((b.night-n0)/3e5,2*v,`×${v}: ${2*v} bank nights in 10 minutes`);assert.ok(Math.abs(m.t-2*v)<.01,`market days at ×${v}: ${m.t}`);}
// Every business: days pass v times faster, the player walks the same distance in the same real time.
const A=await import('../../dist/arcade-engine.js'),C=await import('../../dist/camping-engine.js');
const list=[['arcade',A.createArcade,A.stepArcade],['camping',C.createCamping,C.stepCamping]];
for(const k of ['saas','tube','logi','bakery','hotel','gym','btp']){const {GAME}=await import(`../../dist/${k}-engine.js`);list.push([k,()=>GAME.create(),(s,d,i)=>GAME.step(s,d,i)]);}
for(const [id,make,step] of list){const far=[];
 for(const v of [1,2,3]){const s=make();const x=s.player.x,z=s.player.z,t0=s.t;for(let i=0;i<18;i++)play(s,1/60,v,(q,d)=>step(q,d,{x:0,z:1}));
  assert.ok(Math.abs(s.t-t0-.3*v)<1e-6,`${id} ×${v} time ${s.t-t0}`);far.push(Math.hypot(s.player.x-x,s.player.z-z));}
 assert.ok(far[0]>.2&&Math.abs(far[1]-far[0])<.05&&Math.abs(far[2]-far[0])<.05,`${id}: walked ${far}`);
 const p=make(),was=JSON.stringify({...p,pace:0});play(p,1,0,(q,d)=>step(q,d,{x:0,z:1}));assert.equal(JSON.stringify(p),was,id+': pause changes nothing');}
// Closed businesses follow too.
const G=(await import('../../dist/bakery-engine.js')).GAME,{tickBackground,startBackground}=await import('../../dist/background.js');globalThis.addEventListener??=()=>{};
const IN=await import('../../dist/instances.js');startBackground(null);
for(const v of [1,3,0]){setRate(v);M.set(IN.keyOf('bakery'),JSON.stringify(G.create()));await tickBackground();const s=JSON.parse(M.get(IN.keyOf('bakery')));T+=2000;await tickBackground();const o=JSON.parse(M.get(IN.keyOf('bakery')));assert.ok(Math.abs(o.t-s.t-2*v)<1e-6,`closed at ×${v}: ${o.t-s.t}`);T+=5000;startBackground(null);}
// Going from one room to the next (startBackground again) takes nothing from the others: the seconds in between are played.
{setRate(1);await tickBackground();const s=JSON.parse(M.get(IN.keyOf('bakery')));T+=3000;startBackground('gym');startBackground(null);await tickBackground();const o=JSON.parse(M.get(IN.keyOf('bakery')));assert.ok(Math.abs(o.t-s.t-3)<1e-6,`between two rooms: ${o.t-s.t}`);}
console.log('speed: ok');process.exit(0);

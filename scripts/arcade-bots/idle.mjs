// Idle robots: who can leave, what they cost, and that nobody useful goes.
import assert from 'node:assert/strict';
import {idleOf,idleCost,dismiss,track} from '../../dist/idle.js';
import {robotYear} from '../../dist/finance.js';
const R=(id,use,loop='a',x={})=>({id,use,loop,paid:1000,...x}),T=(...h)=>({helpers:h});
assert.deepEqual(idleOf(T(R(1,.8),R(2,.4),R(3,.02),R(4,.01))).map(h=>h.id),[4,3],'les moins occupés d’abord');
assert.equal(idleOf(T(R(1,.01))).length,0,'le dernier robot reste');
assert.equal(idleOf(T(R(1,.98),R(2,.95),R(3,.05))).length,0,'une équipe saturée garde ses bras');
assert.equal(idleOf(T(R(1,.4),R(2,.01,'rest'))).length,0,'un robot en pause est laissé tranquille');
assert.equal(idleOf(T(R(1,.4,'a'),R(2,.01,'b'))).length,0,'seul sur sa mission : il reste');
assert.equal(idleOf(T(R(1,.4,'a',{autoMode:true}),R(2,.01,'b'))).length,1,'un robot polyvalent peut reprendre');
assert.equal(idleOf({}).length,0);assert.equal(idleOf(null).length,0);
assert.equal(idleCost(T(R(1,.4),R(2,.01)),'gym'),robotYear('gym',1000));assert.ok(robotYear('gym',1000)>360&&robotYear('gym',5000)>robotYear('gym',1000));
{const h={};for(let i=0;i<3000;i++)track(h,0,.1);assert.ok(h.use>.12,'cinq minutes creuses ne suffisent pas');for(let i=0;i<6000;i++)track(h,0,.1);assert.ok(h.use<.12);}
{const s=T(R(1,.4),R(2,.01),R(3,.02));assert.equal(dismiss(s,id=>{s.helpers=s.helpers.filter(h=>h.id!==id);return true;}),2);assert.equal(s.helpers.length,1);}
for(const k of ['btp','logi','bakery','hotel','gym','tube','saas']){const {GAME:G}=await import(`../../dist/${k}-engine.js`),s=G.create();s.money=1e6;for(let i=0;i<3;i++)G.manage(s,'hire','robot');assert.ok(s.helpers.length>=2,k);s.helpers.forEach((h,i)=>{h.use=i?.01:.4;h.autoMode=!i;h.loop=s.helpers[0].loop==='rest'?G.missions[0].id:s.helpers[0].loop;});const n=s.helpers.length;assert.equal(dismiss(s,id=>G.manage(s,'fire','helper',id)),n-1,k);
 const j=G.load(JSON.parse(JSON.stringify(s)));assert.ok(j.helpers.length===1,k);}
{const {GAME:G}=await import('../../dist/hotel-engine.js'),s=G.create();s.money=1e6;const w=G.wish(s);if(w){assert.deepEqual(w.hold,['floors']);const n=s.rooms.filter(Boolean).length,m=s.money;assert.ok(G.act(s,w.more[0].cmd[0]));assert.equal(s.rooms.filter(Boolean).length,n+1);assert.equal(Math.round(m-s.money),Math.round(w.more[0].p));}while(G.wish(s))G.act(s,G.wish(s).more[0].cmd[0]);assert.equal(G.wish(s),null);}
console.log('Robots sans travail : tout est vert.');

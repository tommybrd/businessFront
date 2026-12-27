// BurgerFront — the pickup counter with its robot arms and the lockers (levels « retrait » and « casiers » of dist/arcade-engine.js).
// Usage: node scripts/arcade-bots/pickup.mjs
let seed = 7; Math.random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const E = await import('../../dist/arcade-engine.js');
const assert = (c, m) => { if (!c) { console.error('ÉCHEC :', m); process.exit(1); } console.log('ok', m); };
const still = { x: 0, z: 0 };
const make = (kiosk, retrait, casiers, extra = {}) => { const s = E.loadArcade({ schema: 1, player: {}, plots: [], money: 0, unlocked: Object.fromEntries([...E.STAFF_IDS, ...E.UNLOCKS.map(u => u.id)].map(id => [id, true])), }); if (extra.slots) s.slots = extra.slots; Object.assign(s.levels, { kiosk }, retrait ? { retrait } : {}, casiers ? { casiers } : {}); E.syncGrowth(s); s.eventTimer = 1e12; return s; };
const stock = s => { for (const k of E.PRODUCTS) s.shelves[k] = E.shelfCap(s, k); s.bills = []; s.dirt = []; s.rep = 5; s.share = 4.5; s.clock = 120; };

console.log('— Cases au sol');
{ const none = make(0, 0, 0), one = make(1, 0, 0), ids = s => E.visibleUnlocks(s).map(u => u.id);
  assert(!ids(none).includes('retrait') && ids(one).includes('retrait') && ids(one).includes('casiers'), 'elles apparaissent avec la première borne');
  const U = id => E.visibleUnlocks(one).find(u => u.id === id); assert(U('retrait').price === 900 && U('casiers').price === 1200, 'premier niveau à 900 $ et 1 200 $');
  one.money = 1e6; for (const id of ['retrait', 'casiers']) { const u = U(id); one.player.x = u.pos[0]; one.player.z = u.pos[1]; for (let t = 0; t < 40 && !E.lvl(one, id); t += .05) E.stepArcade(one, .05, still); }
  assert(E.lvl(one, 'retrait') >= 1 && E.lockerCount(one) === 4 * E.lvl(one, 'casiers') && E.lockerCount(one) >= 4, 'on les achète en restant dessus');
  const far = make(4, 40, 40); assert(E.visibleUnlocks(far).some(u => u.id === 'retrait') && E.lockerCount(far) === 160 && E.lockerCols(far) === 5, 'sans plafond, mais le dessin reste borné'); }

console.log('— Anciennes parties');
{ const in_ = ([x, z]) => { const [a, b, c, d] = E.LOCKERS.zone; return x >= a && x <= c && z >= b && z <= d; };
  const s = make(8, 0, 0, { slots: { kiosk: [[-.3, 3.5], [-2.2, -.4], [-4.1, 1.5], [1.6, 3.4]], table: [], cow: [], spud: [], leaf: [] } }); assert(s.slots.kiosk.filter(in_).length === 2, 'sans casiers, rien ne bouge');
  s.levels.casiers = 1; E.syncGrowth(s); assert(!s.slots.kiosk.some(in_) && s.slots.kiosk.length === 4 && new Set(s.slots.kiosk.map(String)).size === 4, 'avec les casiers, les bornes gênantes trouvent une autre place'); }

console.log('— En plein rush, 12 bornes');
const rush = (H, K) => { seed = 7; const s = make(12, H, K), seen = new Set(), W = []; let lost = 0, bad = 0, doors = 0, arms = 0;
  for (let i = 0; i < 6000; i++) { if (i % 5 === 0) stock(s); E.stepArcade(s, .1, still); const P = s.customers.filter(c => c.phase === 'pickup'), L = P.filter(c => c.lock != null);
    if (E.PRODUCTS.some(k => s.shelves[k] < 0) || L.length > 4 * K || new Set(L.map(c => c.lock)).size !== L.length || P.some(c => E.PRODUCTS.some(k => c.got[k] > c.wants[k]))) bad++;
    doors += L.length; arms = Math.max(arms, (s.arms ?? []).filter(a => a?.id != null).length);
    if (i > 2000) for (const c of s.customers) if (c.kiosk != null && !seen.has(c.id) && (c.phase === 'leave' || c.phase === 'eat')) { seen.add(c.id); W.push(c.wait); if (c.wait >= E.PATIENCE) lost++; } }
  return { wait: W.reduce((a, v) => a + v, 0) / W.length, lost: lost / W.length, bad, doors, arms, n: W.length }; };
{ const now = rush(0, 0), arm = rush(1, 0), lock = rush(0, 1), both = rush(3, 3), f = r => `${r.wait.toFixed(0)} s, ${Math.round(100 * r.lost)} % partis`;
  assert(now.bad + arm.bad + lock.bad + both.bad === 0, 'jamais plus de commandes que de casiers, ni deux clients pour une porte, ni un produit de trop');
  assert(arm.wait < now.wait * .5, `un bras : ${f(now)} → ${f(arm)}`); assert(lock.wait < now.wait * .5 && lock.doors > 0, `quatre casiers : ${f(lock)}`); assert(both.wait < 15 && both.lost < .02 && both.arms > 1, `niveau 3 partout : ${f(both)}`); }
{ const s = make(4, 1, 1); s.helpers = []; for (let i = 0; i < 1500; i++) { stock(s); if (i > 600) for (const k of E.PRODUCTS) s.shelves[k] = 0; E.stepArcade(s, .1, still); if (i > 700 && (s.arms.some(a => a?.id != null) || (s.fills ?? []).some(a => a?.id != null))) assert(false, 'rayons vides : personne ne prépare'); }
  assert(true, 'rayons vides : ni les bras ni les casiers n’inventent de produits'); const back = E.loadArcade(JSON.stringify(s)); E.stepArcade(back, .1, still); assert(E.armCount(back) === 1, 'la sauvegarde se recharge'); }
console.log('Retrait : tout est vert.');

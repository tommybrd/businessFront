// The « Diagnostic » panel exists in every business (dist/diag.js, GAME.diagnostics): only the stock customers can buy, real figures, no hole.
// Usage: node scripts/arcade-bots/diagnostics.mjs
let seed = 3; Math.random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const { arcadeDiag, campingDiag } = await import('../../dist/diag.js'), A = await import('../../dist/arcade-engine.js'), C = await import('../../dist/camping-engine.js');
const assert = (c, m) => { if (!c) { console.error('ÉCHEC :', m); process.exit(1); } console.log('ok', m); }, still = { x: 0, z: 0 };
const sound = D => D.headline && D.rows.length >= 1 && D.rows.every(r => r.label && r.note && r.value != null && (r.ratio == null || Number.isFinite(r.ratio)) && ['ok', 'warn', 'bad'].includes(r.status)) && !/undefined|NaN|\[object|null/.test(JSON.stringify([D.headline, D.summary, D.rows.map(r => [r.label, r.value, r.note]), D.list ?? []]));
for (const k of ['saas', 'tube', 'logi', 'bakery', 'hotel', 'gym', 'btp']) { const { GAME } = await import(`../../dist/${k}-engine.js`), s = GAME.create(); let ok = sound(GAME.diagnostics(s)); for (let i = 0; i < 2400; i++) { GAME.step(s, .1, still); if (i % 200 === 0) ok &&= sound(GAME.diagnostics(s)); } assert(ok, `${GAME.name} : diagnostic complet`); }
const full = () => A.loadArcade({ schema: 1, player: {}, plots: [], money: 5000, unlocked: Object.fromEntries([...A.STAFF_IDS, ...A.UNLOCKS.map(u => u.id)].map(id => [id, true])) });
{ const n = A.createArcade(); assert(sound(arcadeDiag(n, A)), 'BurgerFront neuf : rien ne manque'); const s = full(), was = JSON.stringify(s); arcadeDiag(s, A); assert(JSON.stringify(s) === was, 'le diagnostic ne change rien à la partie');
  let ok = true; for (let i = 0; i < 6000; i++) { A.stepArcade(s, .1, still); if (i % 200 === 0) ok &&= sound(arcadeDiag(s, A)); } assert(ok, 'BurgerFront complet : 10 minutes de jeu sans trou');
  const b = full(); for (const k in b.shelves) b.shelves[k] = 5; b.short.burger = .7; b.shelves.burger = 0; const top = () => arcadeDiag(b, A).rows[0];
  b.stations.burger.out = 9; assert(top().id === 'burger' && top().status === 'bad' && /Rien à vendre/.test(top().note), 'plus de burger au comptoir : il passe en premier, en rouge');
  assert(arcadeDiag(b, A).rows.every(r => r.id in b.shelves) && !/grill|friteuse|robot|bras|tapis|livraison/i.test(JSON.stringify(arcadeDiag(b, A))), 'seulement le stock du comptoir, jamais la fabrication'); }
{ const n = C.createCamping(); assert(sound(campingDiag(n, C)), 'CampingFront neuf : rien ne manque'); const s = C.createCamping(); for (const u of C.UNLOCKS) s.unlocked[u.id] = true; const was = JSON.stringify(s); campingDiag(s, C); assert(JSON.stringify(s) === was, 'le diagnostic ne change rien au camping');
  let ok = true; for (let i = 0; i < 6000; i++) { C.stepCamping(s, .1, still); if (i % 200 === 0) ok &&= sound(campingDiag(s, C)); } assert(ok, 'CampingFront complet : 10 minutes de jeu sans trou');
  s.shop.drink = 0; const D = campingDiag(s, C); assert(D.rows.find(r => r.id === 'drink').status === 'bad' && /Boissons/.test(D.headline) && !D.rows.some(r => r.id === 'sanit'), 'plus de boissons à l’épicerie : c’est dit, et rien sur les sanitaires'); console.log(campingDiag(s, C).rows.map(r => `${r.status} ${r.label} — ${r.value} — ${r.note}`).join('\n')); }
process.exit(0);

// BusinessFront — three things that run by themselves: cups and milk delivered faster (BurgerFront), the drone that collects the cash
// (CampingFront) and the automatic rates (HotelFront). Checks the effect of each level, that no money is lost, and old saves.
// Usage: node scripts/arcade-bots/auto.mjs
let seed = 11; Math.random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const assert = (c, m) => { if (!c) { console.error('ÉCHEC :', m); process.exit(1); } console.log('ok', m); };
const still = { x: 0, z: 0 }, copy = o => JSON.parse(JSON.stringify(o));
const A = await import('../../dist/arcade-engine.js'), C = await import('../../dist/camping-engine.js'), H = await import('../../dist/hotel-engine.js');
const { cashAll } = await import('../../dist/assets.js');

console.log('— BurgerFront : gobelets et lait');
{ const all = () => { const s = A.loadArcade({ schema: 1, player: {}, plots: [], money: 0, unlocked: Object.fromEntries([...A.STAFF_IDS, ...A.UNLOCKS.map(u => u.id)].map(id => [id, true])) }); s.eventTimer = 1e12; s.helpers = []; return s; };
  const got = (src, id, l) => { const s = all(); s.levels[id] = l; let t = 0; s.sources[src].n = 0; for (let i = 0; i < 1200; i++) { A.stepArcade(s, .05, still); t += s.sources[src].n; s.sources[src].n = 0; } return t; };
  for (const [src, id, name] of [['cups', 'cupFeed', 'gobelets'], ['milk', 'milkFeed', 'lait'], ['meat', 'meatFeed', 'viande']]) {
    const s = all(); s.money = 1e5; const u = A.visibleUnlocks(s).find(x => x.id === id); assert(u, `${name} : la case d’amélioration est proposée`);
    const cap = A.sourceCap(s, src); s.player.x = u.pos[0]; s.player.z = u.pos[1]; for (let t = 0; t < 40 && !A.lvl(s, id); t += .05) A.stepArcade(s, .05, still);
    assert(A.lvl(s, id) === 1 && A.sourceCap(s, src) > cap, `${name} : acheté en restant sur la case, plus de stock (${cap} → ${A.sourceCap(s, src)})`);
    const n = [0, 1, 4].map(l => got(src, id, l)); assert(n[1] > n[0] * 1.1 && n[2] > n[0] * 1.7, `${name} livrés en une minute : ${n.join(', ')} aux niveaux 0, 1 et 4`); }
  { const cut = l => { const s = all(); s.levels.lvButcher = l; let t = 0; for (let i = 0; i < 1200; i++) { s.stations.butcher.in = 12; A.stepArcade(s, .05, still); t += s.stations.butcher.out; s.stations.butcher.out = 0; } return t; }, n = [0, 2, 8].map(cut); assert(n[1] > n[0] * 1.3 && n[2] > n[1] * 1.6, `boucherie : ${n.join(', ')} viandes par minute aux niveaux 0, 2 et 8`);
    const s = all(), u = A.visibleUnlocks(s).find(x => x.id === 'lvButcher'); assert(u, 'la boucherie s’améliore'); s.money = 1e5; s.player.x = u.pos[0]; s.player.z = u.pos[1]; for (let t = 0; t < 40 && !A.lvl(s, 'lvButcher'); t += .05) A.stepArcade(s, .05, still); assert(A.lvl(s, 'lvButcher') === 1, 'en restant sur sa case');
    const near = A.LEVELS.filter(L => ['meatFeed', 'lvButcher'].includes(L.id)).flatMap(L => [...A.LEVELS.filter(o => o !== L && Array.isArray(o.pos)).map(o => [o.id, o.pos]), ...Object.entries(A.STATIONS).flatMap(([k, o]) => [[k, o.pos], [k + ' entrée', A.inZone(o.pos)], [k + ' sortie', A.outZone(o.pos)]])].map(([k, p]) => [L.id, k, Math.hypot(p[0] - L.pos[0], p[1] - L.pos[1])])).filter(x => x[2] < 1.6); assert(!near.length, 'leurs cases ne touchent rien ' + JSON.stringify(near)); }
  const s = all(), t0 = A.stationTime(s, 'icecream'); s.levels.milkFeed = 2; assert(A.stationTime(s, 'icecream') < t0, 'la machine à glaces suit');
  assert(!A.visibleUnlocks(A.createArcade()).some(u => ['cupFeed', 'milkFeed', 'meatFeed', 'lvButcher'].includes(u.id)), 'rien avant d’avoir ouvert les sodas et les glaces'); }

console.log('— CampingFront : le cash');
{ const mk = l => { const s = C.createCamping(); s.money = 1e4; s.player.x = -10; s.player.z = 0; s.unlocked.shop = true; for (let i = 0; i < l; i++) assert(C.manage(s, 'equip', 'cash'), `collecte achetée, niveau ${i + 1}`); return s; };
  const total = s => cashAll(s), none = C.createCamping(); none.player.x = -10; none.piles = [50, 0]; for (let i = 0; i < 1200; i++) C.stepCamping(none, .05, still); assert(none.piles[0] >= 50, 'sans elle, les billets attendent');
  const s = mk(1); s.piles = [300, 200]; const all = total(s), m = s.money; let carried = 0, prev = all, lost = 0;
  for (let i = 0; i < 1200; i++) { C.stepCamping(s, .05, still); carried = Math.max(carried, s.autoBots.cash.cash); if (total(s) < prev - 1) lost++; prev = total(s); }
  assert(carried >= 499 && s.piles[0] + s.piles[1] < 499 && s.money >= m + 499, `les deux caisses vidées en une tournée, ${Math.round(carried)} € portés au bureau`);
  assert(!lost, 'pas un dollar perdu en route');
  const mean = l => { const s = mk(l); let w = 0; for (let i = 0; i < 6000; i++) { s.piles[0] += .5; C.stepCamping(s, .05, still); w += s.piles[0]; } return w / 6000; };
  const a = mean(1), b = mean(5); assert(b < a * .75, `chaque niveau laisse moins d’argent dehors : ${Math.round(a)} € puis ${Math.round(b)} € en attente`);
  const q = mk(1); q.piles = [300, 0]; while (!(q.autoBots?.cash?.cash > 0)) C.stepCamping(q, .05, still); const r = C.loadCamping(copy(q)), t = total(r); for (let i = 0; i < 600; i++) C.stepCamping(r, .05, still); assert(r.money >= q.money + 299 && total(r) >= t - 1, 'partie rechargée en pleine tournée : l’argent arrive'); }

console.log('— HotelFront : les tarifs');
{ const G = H.GAME;
  // The same finished hotel, only the rates differ.
  const play = (rooms, level, aim) => { let rev = 0, s; for (const sd of [3, 5, 9]) { seed = sd; s = G.create(); const T = ['std', 'biz', 'fam', 'duo', 'std', 'suite']; s.levels.floors = rooms / 6 - 1; s.rooms = s.rooms.map((_, i) => i < rooms ? { type: T[i % 6], level: 1, st: 'free', wear: 0, g: null } : null);
      for (const k of ['kiosk', 'cleaners', 'lift', 'care']) s.levels[k] = 10; for (const k of ['wifi', 'pool', 'resto', 'spa', 'mkt']) s.levels[k] = 3; s.rep = 4; s.levels.yield = level; s.auto.aim = aim ?? 'even';
      for (let i = 0; i < 27000; i++) { const d = s.day; G.step(s, .1, still); if (s.day !== d && s.day > 10) rev += s.lastDay.revenue / 60; } } return { rev, s }; };
  for (const rooms of [6, 24]) { const out = {}; for (const [k, l, aim] of [['fixes', 0], ['fill', 1, 'fill'], ['even', 1], ['high', 1, 'high'], ['even8', 8], ['even20', 20]]) { out[k] = play(rooms, l, aim); console.log(`   ${rooms} chambres, ${k} : ${Math.round(out[k].rev)} € par jour, ★ ${out[k].s.rep.toFixed(2)}, tarifs ${Object.values(out[k].s.rates).join(' ')}`); }
    assert(['fill', 'even', 'high', 'even8', 'even20'].every(k => out[k].rev > out.fixes.rev * 1.1), 'elle rapporte plus que des tarifs jamais touchés, quel que soit son but');
    assert(out.even20.rev < out.even.rev * 1.4 && out.even20.rev > out.even.rev * .9, 'les hauts niveaux aident sans s’emballer');
    assert(Object.values(out.even.s.rates).every(r => r >= .75), 'elle ne brade pas une chambre vide que personne ne trouve trop chère'); }
  const s = G.create(); s.money = 1e5; assert(!G.act(s, 'auto:fill') && G.buy(s, 'yield') && H.regulated(s, 'std'), 'achetée, elle démarre seule');
  G.act(s, 'rate:std:+'); assert(!H.regulated(s, 'std') && s.rates.std === 1.1, 'un tarif changé à la main reste manuel'); for (let i = 0; i < 1800; i++) G.step(s, .1, still); assert(s.rates.std === 1.1, 'et la régulation n’y touche plus');
  assert(G.act(s, 'auto:std') && H.regulated(s, 'std') && G.act(s, 'auto:off') && !H.regulated(s, 'std') && G.act(s, 'auto:high') && s.auto.on, 'on la remet, on l’arrête, on change son but');
  const old = copy(G.create()); old.modules = { yield: true }; delete old.auto; const o = G.load(old); assert(o.levels.yield === 1 && o.auto.on && !o.modules.yield, 'l’ancien logiciel devient le premier niveau');
  const p = G.panels[0].view(o).flatMap(r => r.buttons ?? []); assert(['auto:fill', 'auto:off', 'shop:yield', 'auto:std'].every(a => p.some(b => b.act === a)), 'tout se règle dans 🏷️ Tarifs'); }
console.log('Automatismes : tout est vert.');

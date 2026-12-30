// HotelFront as a tower: floors without limit, ready-made floors, floor offices, key on the phone, fast lifts. Checks that the hotel scales
// (what it earns follows its floors when it is equipped, and does not when it is not), that building stays worth it, speed, and old saves.
// Usage: node scripts/arcade-bots/tower.mjs
let seed = 5; Math.random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const H = await import('../../dist/hotel-engine.js'), G = H.GAME, { equipPaid } = await import('../../dist/assets.js');
const assert = (c, m) => { if (!c) { console.error('ÉCHEC :', m); process.exit(1); } console.log('ok', m); };
const still = { x: 0, z: 0 }, copy = o => JSON.parse(JSON.stringify(o)), kE = v => Math.round(v / 1000) + ' k€';
console.log('— Construire');
{ const s = G.create(); s.money = 1e12; for (let i = 0; i < 40; i++) if (!G.buy(s, 'floors')) assert(false, 'un étage refusé');
  assert(H.floorsOf(s) === 41 && s.rooms.length === 246, '41 étages achetés un par un, sans plafond');
  assert(G.act(s, 'build:245:suite') && G.tap(s, H.slotPos(245).x, H.slotPos(245).z) === 'r245' && !G.act(s, 'build:246:std'), 'on construit tout en haut, pas au-dessus');
  assert(G.act(s, 'fillall') && H.built(s) === 246 && !G.act(s, 'fillall'), 'tout aménager d’un coup');
  const m = s.money, c = H.towerCost(s, 5); assert(G.act(s, 'tower:5') && Math.abs(m - s.money - c) < 1 && H.floorsOf(s) === 46 && H.built(s) === 276 && s.office.slice(41).every(v => v === 1), 'cinq étages clé en main, au prix annoncé');
  const poor = G.create(); assert(!G.act(poor, 'tower:1') && !G.act(poor, 'tower:99') && !G.act(poor, 'tower:x') && !G.act(poor, 'office:0') && !G.act(poor, 'office:9') && !G.act(poor, 'go:3') && H.floorsOf(poor) === 1, 'rien sans argent, ni ordre absurde');
  assert(G.act(s, 'go:40') && Math.abs(s.player.z - H.cor(40)) < 1e-9, 'l’ascenseur mène au 40e'); for (let i = 0; i < 60; i++) G.step(s, .05, { x: 0, z: -1 }); assert(H.laneOf(s.player.z) > 40, 'et on y marche');
  assert(G.tap(s, H.LIFT, H.slotPos(6 * 7).z) === 'f7' && G.card(s, 'f7').rows.length === 2, 'toucher l’ascenseur ouvre la fiche de l’étage');
  const r = G.load(copy(s)); assert(H.floorsOf(r) === 46 && H.built(r) === 276 && JSON.stringify(r.office) === JSON.stringify(s.office), 'sauvegarde rechargée'); assert(equipPaid('hotel', H, s) > equipPaid('hotel', H, G.create()), 'compté dans le bilan');
  const old = copy(G.create()); old.levels.floors = 3; delete old.office; delete old.fit; delete old.page; const o = G.load(old); for (let i = 0; i < 100; i++) G.step(o, .1, still); assert(H.floorsOf(o) === 4 && o.office.every(v => v === 0) && o.fit === 'mix', 'une partie d’avant garde ses quatre niveaux'); }
console.log('— Passer à l’échelle');
const tower = (F, on) => { seed = 5; const s = G.create(); s.levels.floors = F - 1; s.money = 1e15; G.act(s, 'fillall'); for (const k of ['wifi', 'pool', 'resto', 'spa', 'mkt', 'stand', 'kiosk', 'cleaners', 'lift', 'care']) s.levels[k] = 6; s.levels.yield = 4; s.rep = 4; if (on) { s.office = Array(F).fill(2); s.levels.key = 10; s.levels.elev = Math.round(F / 4); }
  s.money = 0; let rev = 0, jobs = 0; const t0 = performance.now(); for (let i = 0; i < 9000; i++) { const d = s.day; G.step(s, .1, still); if (s.day !== d && s.day > 4) rev += s.lastDay.revenue / 7; jobs = Math.max(jobs, s.jobs.length); } return { rev, jobs, s, ms: (performance.now() - t0) / 9000 }; };
{ const a = tower(4, true), b = tower(20, false), c = tower(20, true), d = tower(60, true);
  console.log(`   4 étages ${kE(a.rev)} · 20 sans équipement ${kE(b.rev)} · 20 équipés ${kE(c.rev)} · 60 équipés ${kE(d.rev)} par jour ; ${d.ms.toFixed(2)} ms par pas à 60 étages`);
  assert(c.rev > a.rev * 3.8, 'cinq fois plus d’étages équipés, presque cinq fois plus de ventes'); assert(c.rev > b.rev * 1.4, 'sans offices ni clé sur téléphone, l’hôtel s’étouffe');
  assert(d.rev > c.rev * 2.4 && d.jobs < 200, 'à 60 étages, il tient encore'); assert(d.ms < 3, 'et le calcul reste léger');
  for (const [x, F] of [[a, 4], [c, 20], [d, 60]]) { const days = H.towerCost(x.s, 1) / (x.rev / F); console.log(`   étage suivant après ${F} : ${kE(H.towerCost(x.s, 1))}, soit ${Math.round(days)} jours de ses ventes`); assert(days > 15 && days < 260, 'un étage de plus vaut encore la peine, sans être donné'); } }
{ const go = elev => { seed = 9; const s = G.create(); s.levels.floors = 29; s.levels.elev = elev; s.rooms = s.rooms.map(() => null); while (s.rooms.length < 180) s.rooms.push(null); s.rooms[179] = { type: 'std', level: 0, st: 'dirty', wear: 0, g: null }; const l = G.load(copy(s)); l.money = 1e4; G.crew.hire(l); let t = 0; for (; t < 400 && l.rooms[179].st === 'dirty'; t += .05) G.step(l, .05, still); return t; }; const a = go(0), b = go(8); assert(a < 60 && b < a * .7, `un robot va nettoyer au 29e en ${Math.round(a)} s, ${Math.round(b)} s avec des ascenseurs rapides`); }
// A full hotel: the lobby never overflows, nobody is hidden behind people waiting for a room, and the robot of the desk stays at the desk.
{ const s = G.create(); s.money = 1e9; s.rep = 4.6; Object.assign(s.levels, { key: 11, kiosk: 14, mkt: 14, floors: 3 }); s.modules.ota = true; while (s.rooms.length < 24) s.rooms.push(null); s.rooms = s.rooms.map((r, i) => ({ type: ['std', 'biz', 'fam'][i % 3], level: 2, st: 'free', wear: 0, g: null }));
  G.manage(s, 'hire', 'robot:desk'); const h = s.helpers.at(-1); h.loop = 'desk'; h.autoMode = false; let max = 0, hidden = 0, away = 0, full = 0;
  for (let t = 0; t < 400; t += .05) { G.step(s, .05); const w = s.guests.filter(g => g.st === 'wait'); max = Math.max(max, w.length); if (w.length === H.LOBBY) full++; if (w.some(g => !g.asked) && !H.nextGuest(s)) hidden++; if (t > 30 && Math.hypot(h.x - H.DESK.x, h.z - H.DESK.z + 1.3) > 2.5) away++; }
  assert(full > 0 && max <= H.LOBBY, `hôtel complet : jamais plus de ${H.LOBBY} personnes dans le hall (${max})`); assert(hidden === 0, 'l’accueil voit tout le monde, même derrière ceux qui attendent une chambre'); assert(away === 0, 'le robot d’accueil reste au comptoir'); }
console.log('Tour : tout est vert.');

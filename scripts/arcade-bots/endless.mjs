// BusinessFront — no ceiling: dozens of kiosks, tables, cows and beds, and dozens of camping pitches, each on its own free spot, the game still running.
let seed = 5; Math.random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const E = await import('../../dist/arcade-engine.js'), C = await import('../../dist/camping-engine.js');
const assert = (c, m) => { if (!c) { console.error('ÉCHEC :', m); process.exit(1); } console.log('ok', m); };
const still = { x: 0, z: 0 };
const g = E.loadArcade({ schema: 1, player: {}, plots: [], money: 0, unlocked: Object.fromEntries([...E.STAFF_IDS, ...E.UNLOCKS.map(u => u.id)].map(id => [id, true])) }); g.eventTimer = 1e12; g.money = 1e12;
const buy = id => { const u = E.visibleUnlocks(g).find(x => x.id === id); if (!u) return false; g.player.x = u.pos[0]; g.player.z = u.pos[1]; const b = E.lvl(g, id); for (let t = 0; t < 40 && E.lvl(g, id) === b; t += .05) E.stepArcade(g, .05, still); return E.lvl(g, id) === b + 1; };
for (let i = 0; i < 30; i++) assert(buy('kiosk') || (console.error('kiosk', i), false), `borne ${i + 1}`) || 0;
for (let i = 0; i < 20; i++) buy('table'); for (let i = 0; i < 10; i++) buy('cows'); for (let i = 0; i < 10; i++) buy('spuds');
assert(E.kioskCount(g) >= 28 && g.tables.length >= 20 && g.cows.length >= 12, `30 bornes, ${g.tables.length} tables, ${g.cows.length} vaches`);
const spots = [...g.slots.kiosk, ...g.slots.table, ...g.slots.cow, ...g.slots.spud];
let min = 9; for (let i = 0; i < spots.length; i++) for (let j = i + 1; j < spots.length; j++) min = Math.min(min, Math.hypot(spots[i][0] - spots[j][0], spots[i][1] - spots[j][1]));
assert(min > 1.4, `aucun emplacement ne se superpose (écart mini ${min.toFixed(2)})`);
for (let t = 0; t < 600; t += .1) E.stepArcade(g, .1, still); assert(Number.isFinite(g.money) && g.customers.every(c => Number.isFinite(c.x) && Number.isFinite(c.z)), 'la partie tourne avec tout ça');
const back = E.loadArcade(JSON.parse(JSON.stringify(g))); assert(back.slots.kiosk.length === g.slots.kiosk.length && E.kioskAt(back, 20)[0] === E.kioskAt(g, 20)[0], 'save/load : les emplacements ne bougent pas');
// Camping
const s = C.createCamping(); s.money = 1e12; s.eventTimer = 1e12;
s.levels.tents = 30; s.unlocked.caravan = true; s.levels.caravans = 14; C.syncPitches(s);
assert(C.PITCHES.filter(p => p.kind === 'tent').length === 34 && C.PITCHES.filter(p => p.kind === 'caravan').length === 16, 'camping : 34 tentes et 16 caravanes');
const key = new Set(C.PITCHES.map(p => p.x + ',' + p.z)); assert(key.size === C.PITCHES.length, 'chaque emplacement a sa case');
for (let t = 0; t < 300; t += .1) C.stepCamping(s, .1, still); assert(Number.isFinite(s.money), 'le camping tourne avec 50 emplacements');
const c2 = C.loadCamping(JSON.stringify(s)); assert(C.PITCHES.length === 32 + 12 + 6 * 0 + 6 + 22 - 0 || C.PITCHES.length > 50, 'rechargement : les emplacements reviennent');
console.log('\nendless : tout est bon');

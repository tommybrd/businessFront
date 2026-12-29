// BusinessFront — industrial automation of the two physical businesses: conveyor belts in BurgerFront (one per leg, no robot) and
// automatic equipment in CampingFront (drones that do a job in bursts). Levels without limit, bought in a panel like the team.
// Usage: node scripts/arcade-bots/factory.mjs
const A = await import('../../dist/arcade-engine.js'), C = await import('../../dist/camping-engine.js');
const assert = (c, m) => { if (!c) { console.error('ÉCHEC :', m); process.exit(1); } console.log('ok', m); };
const still = { x: 0, z: 0 }, run = (step, s, sec) => { for (let t = 0; t < sec; t += .1) step(s, .1, still); };

console.log('— BurgerFront : tapis roulants');
{ const s = A.createArcade(); s.eventTimer = 1e12; s.money = 100;
  assert(!A.manage(s, 'belt', 'sodaRun') && !A.beltAvailable(s, 'sodaRun'), 'pas de tapis vers une machine pas encore achetée');
  s.unlocked.soda = true; assert(A.beltAvailable(s, 'cupRun') && A.beltPrice(s, 'cupRun') === A.BELT_BASE, 'machine à soda achetée : ses trajets peuvent recevoir un tapis');
  s.money = 10; assert(!A.manage(s, 'belt', 'cupRun') && A.beltLevel(s, 'cupRun') === 0, 'sans argent, pas de tapis');
  s.money = 1e6; const p0 = A.beltPrice(s, 'cupRun'); assert(A.manage(s, 'belt', 'cupRun') && A.beltLevel(s, 'cupRun') === 1 && s.money === 1e6 - p0 && A.beltPrice(s, 'cupRun') > p0, 'un tapis acheté, le niveau suivant coûte plus cher');
  assert(!A.manage(s, 'belt', 'potato') && !A.manage(s, 'belt', 'rien'), 'pas de tapis pour les champs (trajets libres) ni pour une mission inconnue');
  A.manage(s, 'belt', 'sodaRun'); run(A.stepArcade, s, 120);
  assert(s.helpers.length === 0 && (s.shelves.soda ?? 0) > 5, `sans aucun robot, les deux tapis remplissent l’étagère de sodas (${s.shelves.soda})`);
  const lo = A.createArcade(), hi = A.createArcade(); for (const x of [lo, hi]) { x.eventTimer = 1e12; x.money = 1e9; x.unlocked.soda = true; }
  A.manage(lo, 'belt', 'cupRun'); for (let i = 0; i < 8; i++) A.manage(hi, 'belt', 'cupRun'); run(A.stepArcade, lo, 30); run(A.stepArcade, hi, 30);
  assert(hi.beltBots.cupRun.sent > lo.beltBots.cupRun.sent * 2, `un tapis de niveau 8 transporte bien plus qu’un tapis de niveau 1 (${hi.beltBots.cupRun.sent} contre ${lo.beltBots.cupRun.sent})`);
  assert(A.beltRate(20) > A.beltRate(8) && Number.isFinite(A.beltRate(200)), 'pas de plafond de niveau');
  const back = A.loadArcade(JSON.stringify(s)); assert(back.belts.cupRun === 1 && back.belts.sodaRun === 1, 'les tapis sont sauvegardés');
  const [a, b] = A.beltEnds(s, 'cupRun'); assert(a.length === 2 && b.length === 2 && Math.hypot(a[0] - b[0], a[1] - b[1]) > 1, 'chaque tapis a un départ et une arrivée (pour le dessin)'); }

console.log('— CampingFront : équipements automatiques');
{ const s = C.createCamping(); s.eventTimer = 1e12; s.money = 1e6;
  assert(!C.manage(s, 'equip', 'pool') && !C.equipAvailable(s, 'pool'), 'pas de station de piscine avant la piscine');
  const p0 = C.equipPrice(s, 'clean'); assert(C.manage(s, 'equip', 'clean') && C.equipLevel(s, 'clean') === 1 && s.money === 1e6 - p0 && C.equipPrice(s, 'clean') > p0, 'collecte automatique installée, le niveau suivant coûte plus cher');
  s.pitches.forEach(p => p.trash = 3); const t0 = s.pitches.reduce((a, p) => a + p.trash, 0); run(C.stepCamping, s, 120);
  const t1 = s.pitches.reduce((a, p) => a + p.trash, 0); assert(s.helpers.length === 0 && t1 < t0, `sans robot, le drone ramasse les sacs des emplacements (${t0} → ${t1})`);
  const n = C.createCamping(); n.eventTimer = 1e12; n.sanit.paper = 0; n.money = 1e6; C.manage(n, 'equip', 'sanit'); run(C.stepCamping, n, 60); assert(n.sanit.paper > 0, 'les sanitaires automatiques remettent du papier');
  const lo = C.createCamping(), hi = C.createCamping(); for (const x of [lo, hi]) { x.eventTimer = 1e12; x.money = 1e9; x.pitches.forEach(p => p.trash = 3); }
  C.manage(lo, 'equip', 'clean'); for (let i = 0; i < 8; i++) C.manage(hi, 'equip', 'clean'); run(C.stepCamping, lo, 60); run(C.stepCamping, hi, 60);
  const left = x => x.pitches.reduce((a, p) => a + p.trash, 0); assert(left(hi) < left(lo), `un équipement de niveau 8 travaille plus qu’un niveau 1 (${left(hi)} sacs restants contre ${left(lo)})`);
  assert(C.equipDuty(30) > C.equipDuty(1) && C.equipDuty(30) < 1, 'chaque niveau travaille un peu plus longtemps, sans limite');
  const back = C.loadCamping(JSON.stringify(s)); assert(back.equip.clean === 1, 'les équipements sont sauvegardés'); run(C.stepCamping, back, 20); assert(true, 'la partie rechargée tourne'); }
console.log('\nUsine et équipements : tout est vert.');

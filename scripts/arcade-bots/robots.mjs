// BurgerFront — the team is robots only, hired and let go of in the team panel (never as floor tiles): carrying robots and till robots,
// each with its own speed level and automation level. Checks the prices, what blocks a hire, the upgrades, that robots work their leg or
// their whole chain and feed the shelves, firing (refund), the network entry point (`manage`), save/load and the conversion of old teams.
// Usage: node scripts/arcade-bots/robots.mjs   (ENGINE=<path> to check another copy of arcade-engine.js, e.g. the site's)
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const enginePath = process.env.ENGINE ? pathToFileURL(resolve(process.env.ENGINE)).href : new URL('../../dist/arcade-engine.js', import.meta.url).href;
let seed = 42; Math.random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const E = await import(enginePath);
const assert = (c, m) => { if (!c) { console.error('ÉCHEC :', m); process.exit(1); } console.log('ok', m); };
const still = { x: 0, z: 0 };

// No staff tile is left on the floor.
const staffTiles = E.UNLOCKS.filter(u => E.STAFF_IDS.includes(u.id)).map(u => u.id);
assert(!staffTiles.length && !E.LEVELS.some(l => l.id === 'equipe' || l.id === 'robotLvl'), 'plus aucune case de personnel sur le plateau, ni niveau global « Robots »');

// A new game: the team starts empty, a till robot can be hired at once, a carrying robot needs the field. There are no humans any more.
{ const s = E.createArcade(); s.eventTimer = 1e12;
  assert(s.helpers.length === 0 && !s.cashiers.some(Boolean), 'une nouvelle partie démarre sans personnel');
  assert(E.hireBlock(s, 'cashier') === '' && E.hireBlock(s, 'robot') !== '' && E.hireBlock(s, 'human') === 'inconnu', 'dès le début : robot caisse possible ; robot porteur demande le champ ; plus d’employé humain');
  s.money = 10; assert(!E.manage(s, 'hire', 'cashier') && !s.cashiers[0], 'sans argent, on n’embauche pas');
  s.money = 100; assert(E.manage(s, 'hire', 'cashier') && s.cashiers[0] && s.money === 60 && s.unlocked.cashier && s.cashiers[0].vit === 0, 'robot caisse embauché pour 40 $ (la suite des cases se débloque)');
  assert(E.visibleUnlocks(s).some(u => u.id === 'grill'), 'le grill apparaît une fois le premier robot caisse en place');
  assert(!E.manage(s, 'hire', 'cashier'), 'une seule caisse : pas de second robot caisse');
  // The till robot has a speed level too.
  s.money = 1000; const p0 = E.upgradePrice(s, 'cashier', 0);
  assert(E.manage(s, 'upgrade', 'cashier', 0) && s.cashiers[0].vit === 1 && s.money === 1000 - p0, `vitesse du robot caisse niveau 1 pour ${p0} $`);
  assert(E.upgradePrice(s, 'cashier', 0) > p0, 'le niveau suivant coûte plus cher');
  assert(E.manage(s, 'fire', 'cashier', 0) && !s.cashiers[0] && s.money > 1000 - p0, 'robot caisse renvoyé : 40 % remboursés (amélioration comprise)');
  assert(!E.manage(s, 'upgrade', 'cashier', 0), 'on n’améliore pas une caisse vide');
  assert(!E.manage(s, 'hire', 'dieu') && !E.manage(s, 'hire', 'human') && !E.manage(s, 'fire', 'helper', 999) && !E.manage(s, 'hire', 5) && !E.manage(s, 'upgrade', 'vit', 999) && !E.manage(s, 'upgrade', 'rien', 1), 'demandes invalides ignorées'); }

// Late game: everything bought, no staff yet.
const ids = [...E.UNLOCKS.map(u => u.id)];
const s = E.loadArcade({ schema: 1, player: {}, plots: [], money: 0, unlocked: Object.fromEntries(ids.map(id => [id, true])) });
s.eventTimer = 1e12; s.money = 50000;
assert(s.helpers.length === 0, 'une grosse partie sans personnel');
// Robots: each costs more, a chain cannot be asked at hire (legs only), they start at the dock with speed 0 and automation 1.
const p1 = E.hirePrice(s, 'robot');
assert(E.manage(s, 'hire', 'robot:cupRun') && s.helpers.length === 1 && s.helpers[0].robot && s.helpers[0].loop === 'cupRun' && s.helpers[0].vit === 0 && s.helpers[0].auto === 1 && s.unlocked.helper, 'un robot embauché sur un trajet, vitesse 0, automatisation 1');
assert(E.hirePrice(s, 'robot') > p1, `le robot suivant coûte plus cher (${p1} $ puis ${E.hirePrice(s, 'robot')} $)`);
assert(E.manage(s, 'hire', 'robot:soda') && s.helpers[1].loop !== 'soda' && E.missionsFor(s, s.helpers[1]).some(m => m.id === s.helpers[1].loop), 'on ne peut pas embaucher un robot directement sur une chaîne entière');
for (const leg of ['sodaRun', 'milkRun', 'iceRun']) assert(E.manage(s, 'hire', 'robot:' + leg), `robot embauché sur ${leg}`);
const robots = () => s.helpers;
assert(s.helpers.every(h => h.robot) && s.unlocked.robotPotato && s.unlocked.helper2 && s.unlocked.helper3, 'embaucher débloque la suite (sacs des aides…)');
assert(E.manage(s, 'hire', 'robot') && robots()[5].loop && E.missionsFor(s, robots()[5]).some(m => m.id === robots()[5].loop), 'robot sans choix : un trajet disponible lui est confié');
// Upgrades of one robot: speed (faster, carries more, bigger battery), automation (chains, then autonomous).
{ const h = robots()[0], c0 = h.cap, v0 = h.speed, b0 = h.battMax, m0 = s.money, pr = E.upgradePrice(s, 'vit', h.id);
  assert(E.manage(s, 'upgrade', 'vit', h.id) && h.vit === 1 && h.cap > c0 && h.speed > v0 && h.battMax > b0 && s.money === m0 - pr, `vitesse 1 : plus rapide, plus chargé, batterie + (${pr} $)`);
  assert(E.upgradePrice(s, 'vit', h.id) > pr, 'chaque niveau de vitesse coûte plus cher');
  assert(robots()[1].speed === v0 && robots()[1].vit === 0, 'les autres robots ne changent pas : chaque robot a ses propres niveaux');
  const keep = s.money; s.money = 1e12; while (h.vit < 20) assert(E.manage(s, 'upgrade', 'vit', h.id), 'un niveau de vitesse de plus'); s.money = keep;
  assert(h.vit === 20 && E.UPG.vit.max === Infinity && E.upgradeBlock(s, 'vit', h.id) === '' && Number.isFinite(h.speed) && h.speed > 3.6 * 3, `la vitesse n’a pas de plafond (niveau ${h.vit} : ${h.speed.toFixed(1)})`);
  const poor = s.money; s.money = 10; assert(!E.manage(s, 'upgrade', 'auto', h.id) && h.auto === 1 && s.money === 10, 'sans argent, pas d’amélioration'); s.money = poor;
  assert(!E.missionsFor(s, h).some(m => m.id === 'soda') && !E.missionsFor(s, h).some(m => m.id === 'auto'), 'automatisation 1 : trajets seuls');
  assert(!E.assignMission(s, h.id, 'soda') && !E.assignMission(s, h.id, 'auto'), 'une chaîne entière est refusée à l’automatisation 1');
  assert(E.manage(s, 'upgrade', 'auto', h.id) && h.auto === 2, 'automatisation 2');
  const m = E.missionsFor(s, h).map(x => x.id); assert(m.includes('soda') && m.includes('dessert') && !m.includes('auto'), 'automatisation 2 : chaînes entières, pas encore autonome');
  assert(E.assignMission(s, h.id, 'soda') && h.loop === 'soda' && !h.autoMode, 'une chaîne entière confiée');
  assert(E.manage(s, 'upgrade', 'auto', h.id) && h.auto === 3 && E.upgradeBlock(s, 'auto', h.id) === 'niveau maximum', 'automatisation 3 (dernier niveau)');
  assert(E.missionsFor(s, h)[0].id === 'auto', 'automatisation 3 : « Autonome » en tête de liste');
  assert(E.assignMission(s, h.id, 'auto') && h.autoMode && E.missionsFor(s, h).some(x => x.id === h.loop && x.humans), 'autonome : le robot choisit seul une chaîne');
  assert(E.assignMission(s, h.id, 'fries') && !h.autoMode, 'on peut reprendre la main sur un robot autonome'); }
// Autonomous robot: it moves to the chain that is short of goods.
{ const h = robots()[0]; E.assignMission(s, h.id, 'auto'); s.short.soda = 1; s.shelves.soda = 0; s.short.fries = 0; s.short.burger = 0;
  E.assignMission(s, h.id, 'auto'); assert(h.loop === 'soda', 'autonome : va vers la chaîne dont les étagères sont vides (sodas)'); s.short.soda = 0; }
// They work: over two minutes the soda and ice-cream shelves get fed, by single legs and by a whole chain.
s.player.x = -6.4; s.player.z = -4.6; s.shelves.soda = 0; s.shelves.icecream = 0;
const four = [robots()[1], robots()[2], robots()[3], robots()[4]], last = four.map(h => [h.x, h.z]), path = last.map(() => 0), fed = { soda: 0, icecream: 0 }, prev = { ...s.shelves };
for (let t = 0; t < 120; t += .05) { E.stepArcade(s, .05, still);
  four.forEach((h, i) => { path[i] += Math.hypot(h.x - last[i][0], h.z - last[i][1]); last[i] = [h.x, h.z]; });
  for (const k of ['soda', 'icecream']) { if (s.shelves[k] > prev[k]) fed[k] += s.shelves[k] - prev[k]; prev[k] = s.shelves[k]; } }
assert(path.every(d => d > 20), 'les robots se déplacent : ' + path.map(d => Math.round(d) + ' m').join(', '));
assert(fed.soda > 0 && fed.icecream > 0, `étagères remplies en 2 min : sodas +${fed.soda}, glaces +${fed.icecream}`);
{ const w = robots()[5]; w.auto = 2; assert(E.assignMission(s, w.id, 'dessert'), 'robot automatisation 2 : chaîne glaces entière'); s.shelves.icecream = 0; s.stations.icecream && (s.stations.icecream.out = 0);
  let got = 0, p = s.shelves.icecream; for (let t = 0; t < 180; t += .05) { E.stepArcade(s, .05, still); if (s.shelves.icecream > p) got += s.shelves.icecream - p; p = s.shelves.icecream; }
  assert(got > 0, `la chaîne entière tourne : glaces +${got}`); }
// A robot of speed 8 is nearly twice as fast, carries about three times more and runs longer on its battery than one of speed 0.
{ const q = E.loadArcade({ schema: 1, player: {}, plots: [], money: 0, unlocked: Object.fromEntries(ids.map(id => [id, true])) }); q.eventTimer = 1e12; q.money = 1e6; E.manage(q, 'hire', 'robot:cupRun'); const h = q.helpers[0], s0 = h.speed, c0 = h.cap, b0 = h.battMax; while (h.vit < 8) E.manage(q, 'upgrade', 'vit', h.id);
  assert(h.speed > s0 * 1.9 && h.cap >= c0 * 2.5 && h.battMax > b0 * 2.5, `niveau 8 : vitesse ${s0.toFixed(1)} → ${h.speed.toFixed(1)}, charge ${c0} → ${h.cap}, batterie ${b0} → ${h.battMax}`);
  for (let t = 0; t < 60; t += .05) E.stepArcade(q, .05, still); assert(h.batt <= h.battMax && h.batt >= 0, 'un robot rapide tourne sans accroc'); }
// Letting go: the robot disappears, what it carried goes back, part of the price (upgrades included) is refunded.
const victim = robots()[0], n0 = s.helpers.length, m0 = s.money, paid = victim.paid;
victim.carry = ['potato']; assert(E.manage(s, 'fire', 'helper', victim.id) && s.helpers.length === n0 - 1 && !s.helpers.some(h => h.id === victim.id) && s.money === m0 + Math.round(paid * E.HIRE.refund) && paid > E.hirePrice(s, 'robot') * 0, 'robot renvoyé et remboursé en partie (améliorations comprises)');
assert(!E.manage(s, 'fire', 'helper', victim.id), 'on ne renvoie pas deux fois le même robot');
for (let t = 0; t < 20; t += .05) E.stepArcade(s, .05, still);
assert(true, 'le jeu continue après un renvoi');
// No cap on the team: the price keeps growing, that is all.
s.money = 1e12; for (let i = 0; i < 40; i++) E.manage(s, 'hire', 'robot');
assert(robots().length >= 40 && E.hireBlock(s, 'robot') === '' && E.HIRE.robot.max === undefined, `pas de limite d’effectif (${robots().length} robots)`);
// Cashiers: a second till needs a second till robot.
s.cashiers[0] = null; s.cashiers[1] = null; assert(E.manage(s, 'hire', 'cashier') && E.manage(s, 'hire', 'cashier') && s.cashiers[0] && s.cashiers[1] && !E.manage(s, 'hire', 'cashier'), 'deux caisses, deux robots caisse');
// Save / load keeps the team and its levels.
robots()[1].vit = 3; robots()[1].auto = 2; const t = E.loadArcade(JSON.parse(JSON.stringify(s)));
assert(t.helpers.length === s.helpers.length && t.helpers[1].vit === 3 && t.helpers[1].auto === 2 && t.cashiers.filter(Boolean).length === 2, 'save/load garde l’équipe et ses niveaux');
assert(t.helpers[1].cap === 5 + 2 * 3 + 4 && Math.abs(t.helpers[1].speed - 3.6 * 1.36) < 1e-9, 'capacité et vitesse suivent le niveau de vitesse');

// Old teams become robots. A human becomes a robot of automation 2 (it ran whole chains); an old robot keeps its leg and takes the level of the former global "Robots" upgrade.
{ const base = E.loadArcade({ schema: 1, player: {}, plots: [], money: 0, unlocked: Object.fromEntries(ids.map(id => [id, true])) });
  const sv = JSON.parse(JSON.stringify(base)); delete sv.helpers; sv.schema = 2;
  const human = { id: 9001, role: 'helper', name: 'Employé 1', loop: 'burger', step: 0, x: 0, z: 0, heading: 0, carry: [], cap: 6, speed: 3.2, cool: 0, moving: false, idle: 0, wants: null, paid: 100 };
  const bot = { id: 9002, role: 'helper', robot: 'robot', name: 'Robot 2', loop: 'cupRun', step: 0, x: 0, z: 0, heading: 0, carry: [], cap: 9, speed: 4.4, cool: 0, moving: false, idle: 0, wants: null, batt: 50, battMax: 75, paid: 200 };
  sv.helpers = [human, bot]; sv.levels = { ...(sv.levels ?? {}), robotLvl: 2 }; sv.nextId = 9100;
  const o = E.loadArcade(sv), [a, b] = o.helpers;
  assert(a.robot && a.auto === 2 && a.vit === 0 && /^Robot/.test(a.name) && a.loop === 'burger' && a.paid === 100, 'un ancien employé devient un robot d’automatisation 2 sur sa chaîne');
  assert(b.robot && b.auto === 1 && b.vit === 2 && b.cap === 5 + 4 + 4 && b.loop === 'cupRun', 'un ancien robot garde son trajet et reçoit le niveau de vitesse de l’ancien niveau « Robots »');
  assert(o.levels.robotLvl === undefined && !o.helpers.some(h => h.robot !== 'robot' && !h.robot), 'plus de niveau global « Robots » ni d’humains');
  const again = E.loadArcade(JSON.parse(JSON.stringify(o)));
  assert(again.helpers[0].auto === 2 && again.helpers[1].vit === 2, 'relire la partie convertie ne change plus rien');
  for (let t = 0; t < 30; t += .05) E.stepArcade(o, .05, still); assert(true, 'la partie convertie tourne'); }
// An old save (staff bought as tiles) keeps its team, as robots.
const old = E.loadArcade({ schema: 1, player: {}, plots: [], money: 0, unlocked: { cashier: true, helper: true, robotPotato: true } });
assert(old.cashiers[0] && old.helpers.length === 2 && old.helpers.every(h => h.robot) && old.helpers.some(h => h.auto === 2), 'une ancienne partie garde son personnel, en robots');
// Nuggets, salad and coffee have one-leg missions too, so a level-1 robot can serve them (not only a whole chain at automation 2).
{ const w = E.createArcade(); w.eventTimer = 1e12; w.money = 1e6; for (const id of ids) w.unlocked[id] = true; w.unlocked.field2 = true;
  const legs = ['chickenRun', 'nuggetRun', 'gardenRun', 'saladRun', 'beansRun', 'coffeeRun'];
  E.manage(w, 'hire', 'robot'); const r0 = w.helpers[0]; const offered = E.missionsFor(w, r0).map(m => m.id);
  assert(r0.auto === 1 && legs.every(l => offered.includes(l)), 'un robot de niveau 1 se voit proposer les trajets poulet, nuggets, salade et café');
  for (const l of legs) assert(E.assignMission(w, r0.id, l) && r0.loop === l, `mission ${l} acceptée`);
  for (const [a, b, shelf] of [['chickenRun', 'nuggetRun', 'nuggets'], ['gardenRun', 'saladRun', 'salad'], ['beansRun', 'coffeeRun', 'coffee']]) {
    const x = E.createArcade(); x.eventTimer = 1e12; x.money = 1e6; for (const id of ids) x.unlocked[id] = true; x.unlocked.field2 = true;
    E.manage(x, 'hire', 'robot:' + a); E.manage(x, 'hire', 'robot:' + b); const before = x.shelves[shelf] ?? 0, st = { x: 0, z: 0 };
    for (let t = 0; t < 240; t += .05) { for (const p of x.plots) if (p.zone === 3) p.ripe = true; E.stepArcade(x, .05, st); }
    assert((x.stations[{ nuggets: 'nugget', salad: 'saladbar', coffee: 'coffee' }[shelf]].out ?? 0) + (x.shelves[shelf] ?? 0) > before || (x.shelves[shelf] ?? 0) > before, `deux robots (${a}, ${b}) alimentent l’étagère ${shelf}`); } }
// Workload: a robot that keeps walking and carrying reads high; one that waits for goods that never come reads low; paused robots have no figure.
{ const w = E.createArcade(); w.eventTimer = 1e12; w.money = 1e6; w.unlocked.field2 = true; E.manage(w, 'hire', 'robot'); E.manage(w, 'hire', 'robot');
  const [busy, idle] = w.helpers; E.assignMission(w, busy.id, 'potato'); E.assignMission(w, idle.id, 'meatRun');
  assert(E.workload(busy) == null && E.workload(idle) == null, 'sans mesure au départ : pas de chiffre');
  for (let t = 0; t < 180; t += .05) { for (const p of w.plots) if (p.zone !== 3) p.ripe = true; for (const k of Object.values(w.stations)) k.in = 0; E.stepArcade(w, .05, still); }
  const lb = E.workload(busy), li = E.workload(idle);
  assert(lb != null && lb >= 0 && lb <= 1 && li != null && li >= 0 && li <= 1, `charges mesurées entre 0 et 1 (${lb?.toFixed(2)} et ${li?.toFixed(2)})`);
  assert(lb > .5 && lb > li, `un robot qui a toujours du travail (champ mûr, machine qui se vide) a une forte charge (${lb.toFixed(2)})`);
  E.assignMission(w, busy.id, 'rest'); assert(E.workload(busy) === null, 'un robot en pause n’a pas de charge');
  const keep = JSON.parse(JSON.stringify(w)); assert(E.loadArcade(keep).helpers[1].load === idle.load, 'la charge est sauvegardée'); }
console.log('robots BurgerFront : tout est bon');

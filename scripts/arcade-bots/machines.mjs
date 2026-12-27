// BurgerFront: a breakdown can always be repaired, and several machines of a kind work as one line.
import * as A from '../../dist/arcade-engine.js';
import { ENGINES } from '../../dist/background.js';
import { wishes } from '../../dist/dg.js';
import { equipPaid } from '../../dist/assets.js';
const assert = (ok, msg) => { if (!ok) { console.error('ÉCHEC : ' + msg); process.exit(1); } console.log('ok ' + msg); };
const STILL = { x: 0, z: 0 }, IDS = Object.keys(A.UNIT_BASE);
const all = () => { const s = A.createArcade(); for (const u of A.UNLOCKS) s.unlocked[u.id] = true; s.eventTimer = 1e9; s.money = 1e7; return s; };
const run = (s, sec, each) => { for (let t = 0; t < sec; t += .05) { each?.(s); A.stepArcade(s, .05, STILL); } };
const stand = (id, dx = 0, dz = 1.4) => s => { const [x, z] = A.STATIONS[id].pos; s.player.x = x + dx; s.player.z = z + dz; };

console.log('— Pannes');
for (const id of IDS) { const s = all(); s.stations[id].broken = { fix: 0 }; s.event = null; run(s, 4, stand(id)); assert(!s.stations[id].broken && !s.event, `${id} : une panne sans alerte (ancienne partie) se répare en restant à côté`); }
for (const id of IDS) for (const [zone, n] of [[A.inZone, 'orange'], [A.outZone, 'vert']]) { const s = all(); s.stations[id].broken = { fix: 0 }; const [x, z] = zone(A.STATIONS[id].pos); run(s, 4, s => { s.player.x = x; s.player.z = z; }); if (s.stations[id].broken) assert(false, `${id} : réparable depuis son tapis ${n}`); }
assert(true, 'chaque machine se répare aussi depuis ses tapis orange et vert');
{ const s = all(); s.stations.coffee.broken = { fix: 0 }; s.event = null; stand('butcher')(s); run(s, .1); assert(s.event?.kind === 'panne' && s.event.id === 'coffee', 'l’alerte revient toute seule'); run(s, A.TECH_DELAY + 1); assert(!s.stations.coffee.broken && s.bills.some(b => b.label === 'Dépannage'), 'si personne ne vient, le technicien répare'); }
{ const s = all(); s.stations.coffee.broken = { fix: 0 }; s.event = { kind: 'panne', id: 'coffee', label: 'x' }; for (let i = 0; i < 5; i++) { ENGINES.arcade.guard(s); run(s, 1); } assert(s.event?.kind === 'panne', 'quitter le restaurant pendant une panne garde l’alerte'); for (let i = 0; i < A.TECH_DELAY; i++) { ENGINES.arcade.guard(s); run(s, 1); } assert(!s.stations.coffee.broken, 'et le technicien passe pendant votre absence'); }

console.log('— Plusieurs machines');
const made = (id, n, broken) => { const s = all(); for (let i = 1; i < n; i++) A.manage(s, 'unit', id); s.stations[id].in = 1e5; s.player.x = 5; s.player.z = 8; let out = 0; const st = s.stations[id]; for (let t = 0; t < 60; t += .05) { if (broken) { st.broken = { fix: 0, u: 0 }; s.event = { kind: 'panne', id }; } st.in = 1e5; A.stepArcade(s, .05, STILL); out += st.out; st.out = 0; } return out; };
for (const id of IDS) { const one = made(id, 1), three = made(id, 3), hurt = made(id, 3, true), dead = made(id, 1, true);
  assert(Math.abs(three / one - 3) < .25 && Math.abs(hurt / one - 2) < .25 && dead === 0, `${id} : ${one} produits par minute, ${three} avec trois machines, ${hurt} si l’une est en panne`); }
{ const s = all(), c = A.stationCaps(s, 'burger').outCap, e = A.machinesCount(s), p = A.unitPrice(s, 'burger'), m = s.money;
  assert(A.manage(s, 'unit', 'burger') && s.money === m - p && A.units(s, 'burger') === 2 && A.unitPrice(s, 'burger') > p, `un deuxième poste burger coûte ${p} $, le troisième ${A.unitPrice(s, 'burger')} $`);
  assert(A.stationCaps(s, 'burger').outCap === 2 * c && A.machinesCount(s) === e + 1, 'deux fois plus de place, et une machine de plus sur la facture d’électricité');
  assert(equipPaid('arcade', A, s) - equipPaid('arcade', A, { ...s, copies: {} }) === p, 'elle compte dans la valeur de l’équipement');
  const L = A.loadArcade(JSON.stringify(s)); assert(A.units(L, 'burger') === 2, 'elle est sauvegardée'); const bad = A.loadArcade(JSON.stringify({ ...JSON.parse(JSON.stringify(s)), copies: { burger: -3, rien: 4, grill: 'x' } })); assert(A.units(bad, 'burger') === 1 && !Object.keys(bad.copies).length, 'une sauvegarde abîmée est réparée'); }
{ const s = all(); s.money = 5; assert(!A.manage(s, 'unit', 'burger') && !A.manage(s, 'unit', 'butcher') && !A.manage(s, 'unit', 'zz') && !A.manage(s, 'unit'), 'sans argent ou pour une machine inconnue, rien ne se passe'); const f = A.createArcade(); f.money = 1e6; assert(!A.manage(f, 'unit', 'burger') && A.manage(f, 'unit', 'fryer'), 'il faut d’abord avoir la première'); }
{ const s = all(); s.stations.grill.busy = .95; s.stations.soda.busy = .1; const W = wishes('arcade', A, s, {}).filter(w => w.cmd[0] === 'unit'); assert(W.length === 1 && W[0].cmd[1] === 'grill', 'un directeur n’ajoute une machine que là où elle travaille sans arrêt'); }

console.log('— Place en cuisine');
{ const s = all(); for (const id of IDS) for (let i = 0; i < 6; i++) A.manage(s, 'unit', id); const B = A.obstacles(s), free = ([x, z], r) => B.every(([a, b, c, d]) => Math.hypot(x - Math.max(a, Math.min(x, c)), z - Math.max(b, Math.min(z, d))) >= r);
  // Everything the player must reach stays reachable on foot from the counter, whatever the number of machines.
  const R = .34, S = .2, seen = new Set(), q = [[5, -5]], key = (x, z) => Math.round(x / S) + ':' + Math.round(z / S); seen.add(key(5, -5)); while (q.length) { const [x, z] = q.pop(); for (const [dx, dz] of [[S, 0], [-S, 0], [0, S], [0, -S]]) { const n = [x + dx, z + dz], k = key(...n); if (seen.has(k) || n[0] < A.WORLD.minX || n[0] > A.WORLD.maxX || n[1] < A.WORLD.minZ || n[1] > A.WORLD.maxZ || !free(n, R)) continue; seen.add(k); q.push(n); } }
  const reach = ([x, z], r) => { for (let a = -r; a <= r; a += S) for (let b = -r; b <= r; b += S) if (Math.hypot(a, b) <= r && seen.has(key(x + a, z + b))) return true; return false; };
  for (const id of IDS) assert(reach(A.inZone(A.STATIONS[id].pos), .6) && reach(A.outZone(A.STATIONS[id].pos), .6), `${id} : ses deux plateaux restent accessibles`);
  for (const [k, S0] of Object.entries(A.SOURCES)) assert(reach(S0.pos, 1.3), `livraison ${k} accessible`);
  for (const L of A.LEVELS) { const p = typeof L.pos === 'function' ? L.pos(s) : L.pos; assert(reach(p, .6), `dalle « ${L.name} » accessible`); } }
console.log('\nMachines : tout est vert.');

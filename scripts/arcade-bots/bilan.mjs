// BusinessFront — the « Bilan » of each business: price paid for its equipment, the monthly cash book (always balanced), the verdict.
// Played with a fake browser storage. Usage: node scripts/arcade-bots/bilan.mjs
const store = new Map();
globalThis.localStorage = { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const HO = await import('../../dist/holding.js'), BG = await import('../../dist/background.js'), AS = await import('../../dist/assets.js'), UI = await import('../../dist/bilan-ui.js'), I = await import('../../dist/instances.js');
const assert = (c, m) => { if (!c) { console.error('ÉCHEC :', m); process.exit(1); } console.log('ok', m); };
const KINDS = Object.keys(BG.ENGINES), mods = {};
for (const k of KINDS) { mods[k] = await BG.ENGINES[k].mod(); BG.engineOf(k); }
await new Promise(r => setTimeout(r, 50));
HO.setActor((i, s, c) => BG.actOn(I.kindOf(i), s, c), BG.engineOf);
const fresh = k => { const m = mods[k], g = m.GAME; return k === 'arcade' ? m.createArcade() : k === 'camping' ? m.createCamping() : g.create(); };

console.log('— Prix payé pour l’équipement');
for (const k of KINDS) { const m = mods[k], s = fresh(k), v0 = AS.equipPaid(k, m, s); assert(Number.isFinite(v0) && v0 >= 0, `${k} : équipement de départ ${v0} €`);
  if (k === 'arcade' || k === 'camping') continue; s.money = 1e7; s.rep = 5; let spent = 0, n = 0;
  for (let i = 0; i < 40; i++) { const u = m.GAME.upgrades(s).filter(x => x.price > 0 && x.afford)[i % 5]; if (!u) break; const was = s.money; if (m.GAME.buy(s, u.id)) { spent += was - s.money; n++; } }
  const got = AS.equipPaid(k, m, s) - v0; assert(n > 5 && Math.abs(got - spent) <= 1, `${k} : ${n} achats, ${Math.round(spent)} € payés = ${got} € au bilan`); }
{ const m = mods.arcade, s = fresh('arcade'), v0 = AS.equipPaid('arcade', m, s); s.money = 1e6; Object.assign(s.levels ??= {}, { sac: 3 }); assert(AS.equipPaid('arcade', m, s) - v0 === 150 + 240 + 384, 'BurgerFront : trois niveaux de sac = 774 €'); }
{ const m = mods.camping, s = fresh('camping'); s.money = 1e5; s.unlocked.mobil = true; const v0 = AS.equipPaid('camping', m, s); assert(m.manage(s, 'buyused', 'premium') !== false && 1e5 - s.money === AS.equipPaid('camping', m, s) - v0, 'CampingFront : un locatif d’occasion compte au prix payé'); }

console.log('— Livre de caisse');
for (const k of KINDS) { store.clear(); const id = k, E = BG.ENGINES[k], m = mods[k], s = fresh(k); s.money = 40000; localStorage.setItem(I.keyOf(id), JSON.stringify(s)); HO.syncMoney(s, id);
  let bought = 0, sent = 0, day = s.day; const len = k === 'arcade' ? 300 : k === 'camping' ? 150 : 90;
  for (let t = 0; t < len * 5.2; t += .1) { E.step(m, s, .1); if (Math.round(t * 10) % 5 === 0) HO.syncMoney(s, id);
    if (s.day !== day) { day = s.day; if (day === 4) { const was = s.money; if (k === 'camping' ? m.manage(s, 'hire', 'worker') : m.GAME?.manage ? m.GAME.manage(s, 'hire', 'robot') : m.manage(s, 'hire', 'robot')) bought = was - s.money; HO.transfer(id, -500); sent = 500; } } }
  const F = s.fin.flow ?? []; assert(F.length >= 2 && F.every(f => Math.abs(f.start + f.rev + f.hq - f.inv - f.out - f.end) <= 1) && F.every((f, i) => !i || f.start === F[i - 1].end), `${k} : ${F.length} mois, chaque mois tombe juste et reprend la caisse du précédent`);
  const inv = F.reduce((t, f) => t + f.inv, 0), hq = F.reduce((t, f) => t + f.hq, 0), out = F.reduce((t, f) => t + f.out, 0);
  assert(Math.abs(hq + sent) <= 1 && (!bought || inv >= bought - 1), `${k} : ${sent} € versés au QG, ${bought} € de robot, retrouvés (${hq} et ${inv})`);
  const B = HO.bilanOf(id, s); assert(B.cash === Math.floor(s.money) && B.equip != null && B.year.n >= 1 && Number.isFinite(out) && UI.verdict(B).t, `${k} : « ${UI.verdict(B).t} », charges payées ${Math.round(out)} € sur ${F.length} mois`); }

console.log('— Trimestre et année');
{ const M = Array.from({ length: 12 }, (_, i) => ({ day: 13 + i, revenue: 100 * (i + 1), opex: 10, buy: 20, fixed: 5, staff: 5, upkeep: 0, salary: 10, social: 5, result: 45, is: 5 })), P = d => UI.periodOf(d, M.filter(m => m.day <= d));
  assert([13, 14, 16, 17, 19, 20, 22, 23].every(d => P(d) === null), 'aucun bilan après une journée ordinaire');
  const q = P(18), y = P(24); assert(q.title === 'Bilan du trimestre 2' && q.revenue === 1500 && q.charges === 120 && q.net === 120 && Math.abs(q.growth - 1.5) < 1e-9, 'trimestre : trois mois additionnés, comparés aux trois précédents');
  assert(y.title === 'Bilan de l’année 2' && y.revenue === 7800 && y.net === 480 && y.n === 12, 'année : douze mois additionnés');
  assert(UI.periodOf(3, []) === null && UI.periodOf(3, [{ day: 3, revenue: 50 }]).n === 1 && UI.periodOf(6, M) === null, 'rien tant que le dernier mois n’est pas clos ; les mois offerts sont signalés'); }

console.log('— Verdict et étapes');
assert(UI.verdict({ year: { n: 0 }, grace: true }).cls === 'wait' && UI.cashSteps([]) === null, 'sans mois clos : pas de chiffres inventés');
{ const y = { n: 12, revenue: 1000, net: -140, opex: 0, buy: 300, fixed: 200, staff: 530, upkeep: 60, salary: 0, social: 0 }, V = UI.verdict({ year: y }); assert(V.cls === 'bad' && /114/.test(V.x) && /robots/.test(V.x), V.x); }
{ const G = UI.growthOf, y = g => ({ n: 12, revenue: 1.2e6, growth: g, span: 6 }); assert(G({ n: 0 }).big === 'à venir' && /M €$/.test(G({ ...y(null), n: 2 }).big) && G(y(.12)).big.startsWith('▲ 12') && G(y(.12)).tone === 'up' && G(y(-.3)).big.startsWith('▼ 30') && G(y(-.3)).tone === 'down' && G(y(.001)).big === 'stable', `compteur du haut : « ${G(y(.12)).small} », « ${G(y(.12)).big} »`); }
{ store.clear(); const s = { money: 100, day: 4, fin: { day: 4, carry: 0, owed: 0 } }; localStorage.setItem(I.keyOf('gym'), JSON.stringify(s)); localStorage.setItem('marketfront-holding', JSON.stringify({ v: 2, money: 900 })); HO.transfer('gym', 300); assert(JSON.parse(localStorage.getItem(I.keyOf('gym'))).fin.hq === 300, 'un envoi du QG à une entreprise fermée est noté'); }
console.log('Bilan : tout est bon.');
process.exit(0);

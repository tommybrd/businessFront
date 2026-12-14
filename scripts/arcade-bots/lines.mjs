// MarketFront — the five production line businesses (dist/biz-line.js): LogiFront, CaféFront, HotelFront, GymFront, BuildFront.
// Each one: in the catalogue and the group, a line that only advances with someone at each station, robots and machines that take over,
// an economy that grows without running away (market and daily ceilings), saves that reload, the background runner and the accounts.
// Usage: node scripts/arcade-bots/lines.mjs
let seed = 7; Math.random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const store = new Map();
globalThis.localStorage = { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const assert = (c, m) => { if (!c) { console.error('ÉCHEC :', m); process.exit(1); } console.log('ok', m); };
const { COMPANIES } = await import('../../dist/companies.js');
const I = await import('../../dist/instances.js'), BG = await import('../../dist/background.js'), F = await import('../../dist/finance.js'), MA = await import('../../dist/ma.js');
const { CATS } = await import('../../dist/procure.js');
const M = await import('../../dist/money.js');
const KINDS = ['logi', 'bakery', 'hotel', 'gym', 'btp'];
for (const k of KINDS) {
  const E = await import(`../../dist/${k}-engine.js`), G = E.GAME, L = E.LINE;
  console.log('\n— ' + G.name);
  const c = COMPANIES.find(x => x.id === k);
  assert(c && c.key === E.KEY && I.BASE[k] === E.KEY && I.kindOf(k) === k && I.kindOf(k + '2') === k && BG.ENGINES[k] && MA.SECTORS[k] && F.FIXED[k] && CATS.services.covers.includes(k), 'au catalogue, au groupe, en arrière-plan, aux fusions, aux comptes et aux achats');
  const s = G.create();
  assert(s.money > 0 && s.helpers.length === 0 && G.hud(s).length === 5 && G.hint(s).length > 0 && G.upgrades(s).length >= 12 && typeof G.diagnostics(s).headline === 'string', 'une nouvelle partie : compteurs, conseil, améliorations, diagnostic');
  // Nobody at work: orders pile up, nothing is sold, and past the waiting room they leave.
  for (let d = 0; d < 40 && !(s.lastDay?.lost > 0); d++) for (let i = 0; i < 900; i++) G.step(s, .1);
  assert(s.served === 0 && s.orders <= L.maxWait(s) && s.lastDay.lost > 0, `sans personne : rien n’avance, les ${L.cfg.orders[1]} partent ailleurs`);
  // A robot at each station: the line runs and earns money.
  const w = G.create(); w.money = 1e4;
  for (const m of G.missions) if (m.id !== 'rest') assert(G.manage(w, 'hire', 'robot:' + m.id), `robot embauché au poste ${m.icon} ${m.label}`);
  for (let i = 0; i < 900 * 6; i++) G.step(w, .1);
  assert(w.served > 0 && w.lastDay.revenue > 0 && w.helpers.every(h => G.workload(h) != null), `avec des robots : ${w.served} ${L.cfg.unit[1]}, ${M.money(w.lastDay.revenue)} le dernier jour`);
  // Growth over 60 days, buying the cheapest level each day and hiring now and then: it grows and stays sane.
  for (let d = 0; d < 60; d++) { for (let i = 0; i < 900; i++) G.step(w, .1); const u = G.upgrades(w).filter(x => x.price != null && x.afford && !x.id.startsWith('par:')).sort((a, b) => a.price - b.price)[0]; if (u) G.buy(w, u.id); if (d % 4 === 0 && w.money > G.crew.hirePrice(w) * 3) G.manage(w, 'hire', 'robot'); }
  assert(w.money > 1e4 && w.lastDay.revenue > 500 && Number.isFinite(w.money) && w.rep >= 1 && w.rep <= 5, `60 jours plus tard : ${M.money(w.lastDay.revenue)} par jour, ★ ${w.rep.toFixed(1)}`);
  // Ceilings: everything at level 120 still earns at most the daily ceiling and never more members than the market.
  const big = G.create(); big.money = 0; for (const key of Object.keys(L.LEVELS)) big.levels[key] = 120; big.members = L.cfg.recurring ? L.cfg.market * .99 : 0;
  for (let i = 0; i < 900 * 2; i++) G.step(big, .1);
  assert(big.lastDay.revenue <= L.cfg.revCap * 1.001 && Number.isFinite(big.money) && big.members <= L.cfg.market && L.demandPerDay(big) <= L.cfg.market, `niveaux 120 : ${M.money(big.lastDay.revenue)} par jour au plus, plafond ${M.money(L.cfg.revCap)}`);
  // Formats and partners: bought once, a partner can be cancelled.
  const o = G.create(); o.money = 1e5; const mod = G.upgrades(o).find(x => x.id.startsWith('mod:')), par = G.upgrades(o).find(x => x.id.startsWith('par:'));
  assert(G.buy(o, mod.id) && G.upgrades(o).find(x => x.id === mod.id).owned && G.buy(o, par.id) && G.buy(o, 'stop:' + par.id.slice(4)) && !G.upgrades(o).find(x => x.id === par.id).owned, 'un service s’achète une fois, un contrat se signe et se résilie');
  // Saves: a reload gives the same business, a broken save is repaired.
  const back = G.load(JSON.parse(JSON.stringify(w)));
  assert(back.served === w.served && back.helpers.length === w.helpers.length && back.levels.mkt === w.levels.mkt && Math.abs(back.money - w.money) < 1e-6, 'la sauvegarde se recharge à l’identique');
  const broken = G.load({ money: 'x', q: null, rep: 99, levels: { nope: 3 }, helpers: 'x' });
  assert(broken.money > 0 && broken.rep === 5 && Array.isArray(broken.q) && !('nope' in broken.levels) && broken.helpers.length === 0, 'une sauvegarde abîmée est réparée');
  // The accounts of the group close its days with the costs of its trade.
  const b = F.settle({ L: w.lastDay, kind: k, s: w, opt: {}, cash: w.money, day: 30, avg: w.lastDay.revenue });
  assert(b.buy > 0 && b.fixed > 0 && b.staff > 0 && b.ebe < b.revenue * .8, `comptes : achats ${Math.round((b.buy + b.opex) / b.revenue * 100)} % du CA, marge d’exploitation ${Math.round(b.ebe / b.revenue * 100)} %`);
  // Played in the background while closed.
  store.set(E.KEY, JSON.stringify(w)); const day0 = w.day; await BG.tickBackground(Date.now(), 100);
  assert(JSON.parse(store.get(E.KEY)).day > day0 || JSON.parse(store.get(E.KEY)).t > w.t, 'l’arrière-plan la fait tourner quand elle est fermée');
}
console.log('\nLes cinq nouvelles entreprises : tout est vert.');

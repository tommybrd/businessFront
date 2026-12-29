// BusinessFront — realistic money: short amounts (k, M, Md), ceilings that stop runaway growth (TubeFront, SaaSFront, bank, shares), and the
// accounts of the group (dist/finance.js): charges, the director's pay, corporate and income tax, dividends, optimisation levels.
// Played with a fake browser storage. Usage: node scripts/arcade-bots/finance.mjs
const store = new Map();
globalThis.localStorage = { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const M = await import('../../dist/money.js'), F = await import('../../dist/finance.js'), HO = await import('../../dist/holding.js'), BK = await import('../../dist/bank.js');
const T = await import('../../dist/tube-engine.js'), SA = await import('../../dist/saas-engine.js'), C = await import('../../dist/biz-core.js'), CA = await import('../../dist/camping-engine.js');
const BG = await import('../../dist/background.js'), I = await import('../../dist/instances.js');
const assert = (c, m) => { if (!c) { console.error('ÉCHEC :', m); process.exit(1); } console.log('ok', m); };
const near = (a, b, e = .02) => Math.abs(a - b) <= e;
const N = x => String(x).replace(/[\u202f\u00a0]/g, ' ');

console.log('— Montants lisibles');
assert(N(M.money(9999)) === '9 999 €' && N(M.money(12345)) === '12,3 k €' && N(M.money(4.56e6)) === '4,56 M €' && N(M.money(2.1e9)) === '2,1 Md €' && N(M.money(999949)) === '1 M €', 'k, M, Md (et 999 949 s’arrondit à 1 M)');
assert(N(M.num(-5e6)) === '−5 M' && M.money(NaN) === '—', 'négatifs et valeurs absurdes');

console.log('— Plafonds réalistes');
assert(C.soft(1, 1e6) > .999 && C.soft(1e30, 1e6) <= 1e6 && near(C.soft(1e6, 1e6), 707106.78, 1), 'soft : linéaire au début, jamais au-dessus du plafond');
{ const s = { today: {} }; let kept = 0; for (let i = 0; i < 1000; i++) kept += C.earn(s, 1e7, 1e9); assert(kept < 1e9 && kept > 9e8 && near(kept + s.today.sat, 1e10, 1), `un marché à 1 Md €/jour : 10 Md bruts → ${M.money(kept)} gardés`); }
{ const s = T.createTube(); s.money = 1e9; for (const k of Object.keys(T.LEVELS)) s.levels[k] = 60; s.subs = 4.9e8; let max = 0;
  for (let d = 0; d < 30; d++) { for (let i = 0; i < 900; i++) T.stepTube(s, .1001); max = Math.max(max, s.lastDay?.revenue ?? 0); }
  assert(s.subs <= T.AUDIENCE && max < T.REV_CAP && T.rpm(s) <= 70, `TubeFront au maximum : ${M.num(s.subs)} abonnés, ${M.money(max)} par jour au plus, RPM ${T.rpm(s)} €`);
  assert(T.loadTube({ ...s, subs: 1e20 }).subs === T.AUDIENCE, 'une ancienne chaîne emballée revient à l’audience mondiale'); }
{ const run = dt => { const s = SA.createSaas(); s.users = 1000; s.rep = 5; let m0 = s.money; for (let t = 0; t < SA.DAY; t += dt) SA.stepSaas(s, dt); return s.lastDay?.revenue ?? s.today.revenue; };
  const a = run(.1), b = run(1 / 60); assert(a > 0 && Math.abs(a - b) / a < .05, `SaaSFront : les recettes ne dépendent plus de la vitesse d’affichage (${Math.round(a)} contre ${Math.round(b)})`); }
{ const b = BK.newBank(0); b.savings = 1e9; const out = BK.tick(b, BK.NIGHT * 1000 + 1); assert(out.gain === Math.round(BK.savingsCap(b) * BK.rate(b)), `épargne : intérêts plafonnés (${M.money(out.gain)} sur 1 Md)`);
  for (let i = 1; i < 400; i++) BK.tick(b, (BK.NIGHT * 12 * i + 1) * 1000); assert(BK.STOCKS.every(k => b.stocks[k.id].price < 100 * k.price), 'les actions restent autour de leur valeur (jamais ×100)'); }

console.log('— Comptes d’une journée');
assert(F.incomeTax(950) === 0 && near(F.incomeTax(2400), 159.5) && near(F.incomeTax(10000), .11 * 1450 + .3 * 4500 + .41 * 3100), 'impôt sur le revenu : barème progressif');
assert(F.corpTax(3500) === 525 && F.corpTax(13500) === 3025 && F.corpTax(-5) === 0, 'impôt sur les sociétés : 15 % puis 25 %');
const camp = CA.createCamping();
const base = { L: { revenue: 2000, bills: 300 }, kind: 'camping', s: camp, opt: {}, cash: 5000, day: 5 };
const b0 = F.settle(base);
const chg = b => b.buy + b.fixed + b.staff + b.upkeep;
assert(b0.fixed > 0 && b0.buy > 0 && near(b0.ebe, 2000 - 300 - chg(b0)) && b0.salary === 0 && near(b0.is, F.corpTax(b0.result)) && near(b0.paid, chg(b0) + b0.is), `charges ${M.money(chg(b0))}, impôt ${M.money(b0.is)}`);
{ // A grown BurgerFront (24 robots, 73 machine levels, 12 k€ a month): a restaurant's margins, not 92 %.
  const big = { helpers: Array.from({ length: 24 }, () => ({ robot: true, paid: 4400 })), levels: { a: 73 } };
  const r = F.settle({ L: { revenue: 12000, bills: 572 }, kind: 'arcade', s: big, opt: {}, cash: 1e6, day: 40, avg: 12000 }), m = r.ebe / r.revenue, net = (r.result - r.is) / r.revenue;
  assert(m > .1 && m < .4 && net > .05 && net < .3 && (r.opex + r.buy) / r.revenue > .3 && r.staff / r.revenue > .15, `marges réalistes : achats ${Math.round((r.opex + r.buy) / r.revenue * 100)} %, robots ${Math.round(r.staff / r.revenue * 100)} %, EBE ${Math.round(m * 100)} %, net ${Math.round(net * 100)} %`);
  for (const k of Object.keys(F.FIXED)) { const x = F.settle({ L: { revenue: 1e6 }, kind: k, s: big, opt: {}, cash: 1e9, day: 40, avg: 1e6 }); assert(x.ebe / x.revenue < .75 && x.ebe > 0, `${k} : marge d’exploitation ${Math.round(x.ebe / x.revenue * 100)} % à 1 M€/mois`); } }
const b1 = F.settle({ ...base, pay: { fixed: 200, pct: .2 }, taxRate: () => .1 });
assert(near(b1.salary, 200 + .2 * b1.ebe) && near(b1.social, b1.salary * F.SOCIAL) && b1.is < b0.is && near(b1.net, b1.salary * .9), `salaire : 200 € + 20 % du bénéfice = ${M.money(b1.salary)} brut, ${M.money(b1.net)} net ; l’impôt sur les sociétés baisse`);
const poor = F.settle({ ...base, cash: 10, pay: { fixed: 500, pct: 0 } });
assert(poor.salary === 0 && poor.owed > 0 && poor.paid <= 10, 'sans trésorerie : pas de salaire, le reste attend le lendemain');
const loss = F.settle({ ...base, L: { revenue: 0 } }), after = F.settle({ ...base, carry: loss.carry });
assert(loss.carry > 0 && loss.is === 0 && after.is < b0.is, 'une journée en perte réduit l’impôt de la suivante');
assert(F.settle({ ...base, day: 2 }).paid === 0, 'les 2 premiers jours sont offerts');
assert(F.settle({ ...base, opt: { buy: 50, maint: 50, site: 50, tax: 50 } }).paid < b0.paid && F.optMult({ maint: 99 }, 'maint') === F.OPT.maint.floor, 'les niveaux d’optimisation baissent les charges, jusqu’à un plancher');

console.log('— Au QG : salaire, dividendes, arrière-plan');
store.set('marketfront-holding', JSON.stringify({ v: 2, money: 10000, pend: {}, rules: {}, seen: {}, log: [], hist: [] }));
const g = CA.createCamping(); g.day = 4; g.money = 5000; HO.syncMoney(g, 'camping'); assert(g.fin?.day === 4 && g.money === 5000, 'première visite : la comptabilité commence, rien n’est prélevé');
store.set(I.keyOf('camping'), JSON.stringify(g)); assert(HO.setPay('camping', 300, .1) && HO.finView().rows.camping?.pay.fixed === 300 && HO.finView().rows.camping.pay.pct === .1, 'salaire réglé : 300 € par jour + 10 %');
assert(HO.setPay('camping', F.perDay(50000), .1) && Math.abs(F.perYear(HO.finView().rows.camping.pay.fixed) - 50000) < 1 && M.money(Math.round(F.perYear(HO.finView().rows.camping.pay.fixed))) === M.money(50000), 'fixe annuel : 50 k€/an gardé tel quel');
HO.setPay('camping', 300, .1);
g.lastDay = { revenue: 3000, bills: 200 }; g.day = 5; HO.syncMoney(g, 'camping');
const V = HO.finView(), bk = g.fin.last;
assert(V.rows.camping.cash === Math.max(0, Math.floor(g.money)) && g.money < 5000, 'comptes : le cash affiché est celui de la caisse');
assert(V.rows.camping.year.n === 1 && V.rows.camping.year.revenue === 12 * bk.revenue && Math.abs(V.rows.camping.year.share(V.rows.camping.year.revenue) - 1) < 1e-9, `comptes annuels : CA ${M.money(V.rows.camping.year.revenue)} / an (1 mois connu × 12)`);
{ let L = []; for (let d = 1; d <= 15; d++) L = F.pushYear(L, { day: d, revenue: d * 100, ebe: 10, grace: d <= 2 }); const y = F.yearOf(L);
  assert(L.length === 12 && L[0].day === 4 && y.n === 12 && y.revenue === (4 + 15) * 12 / 2 * 100 && F.yearOf([]).n === 0 && F.yearOf([{ day: 3, revenue: 500 }, { day: 4, revenue: 700 }]).revenue === 7200, 'année glissante : 12 derniers mois, projection si moins'); }
assert(bk.salary > 300 && g.money === 5000 - bk.paid && near(V.me, bk.net) && V.tot.is === bk.is, `fin du jour 4 : ${M.money(bk.salary)} brut, ${M.money(bk.net)} net sur votre compte, ${M.money(bk.is)} d’impôt`);
const hq0 = HO.holdingMoney(), me0 = HO.myMoney(); assert(HO.payDividend(1000) === 1000 && HO.holdingMoney() === hq0 - 1000 && near(HO.myMoney(), me0 + 700), 'dividendes : 1 000 € du QG, 700 € pour vous (flat tax 30 %)');
assert(HO.contribute(100) === 100 && HO.holdingMoney() === hq0 - 900, 'apport personnel : retour au QG sans impôt');
const c0 = F.optCost(HO.finView().opt, 'site'); assert(HO.finOpt('site') && HO.finView().opt.site === 1 && HO.holdingMoney() === hq0 - 900 - c0, 'optimisation achetée par le QG');
HO.leave('camping'); g.day = 5; store.set(I.keyOf('camping'), JSON.stringify(g)); const t0 = g.t;
for (let i = 0; i < 9; i++) await BG.tickBackground(Date.now() + i, 20);
const back = JSON.parse(store.get(I.keyOf('camping')));
assert(back.t > t0 && back.day > 5 && back.fin.day === back.day && back.fin.last.day === back.day - 1, `entreprise fermée : l’arrière-plan clôt aussi ses journées (jour ${back.fin.last.day})`);
console.log('\nArgent réaliste, charges et impôts : tout est vert.');

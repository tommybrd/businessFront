// The « Bilan » of a trade run as a network (dist/reseau-bilan.js, the monthly book of expand.js, netBooks in holding.js).
// Usage: node scripts/arcade-bots/reseau-bilan.mjs
const store = new Map();
globalThis.localStorage = { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
globalThis.addEventListener ??= () => {};
const X = await import('../../dist/expand.js'), N = await import('../../dist/network.js'), B = await import('../../dist/reseau-bilan.js'), HO = await import('../../dist/holding.js'), I = await import('../../dist/instances.js'), AR = await import('../../dist/arcade-engine.js');
const assert = (c, m) => { if (!c) { console.error('ÉCHEC :', m); process.exit(1); } console.log('ok', m); };
const near = (a, b, e = 1) => Math.abs(a - b) <= e, copy = o => JSON.parse(JSON.stringify(o)), rng = (q = 7) => () => (q = q * 16807 % 2147483647) / 2147483647;
const net = (kind, sc = 1, own = 3, fr = 2) => { const c = X.fresh(98e3); c.scope = sc; c.dir = 8; X.SCALES.forEach((s, i) => { if (i && i <= sc) for (const id of X.marketsOf(s.id)) { c.mk[id].own = own; c.mk[id].fr = fr; } }); N.ensure(c, kind); return c; };
const month = (c, kind, r) => X.month(c, kind, 4, (k, q) => N.month(q, k, r, () => true));
const pilot = (n = 12, rev = 9000) => ({ kind: 'arcade', months: Array.from({ length: n }, (_, i) => ({ day: i + 3, revenue: rev + i * 100, opex: 1000, sat: 0, buy: 3000, fixed: 1500, staff: 300, upkeep: 200, comex: 0, ebe: rev + i * 100 - 6000, salary: 1000, social: 400, result: rev + i * 100 - 7400, is: 300 })), flow: Array.from({ length: n }, (_, i) => ({ day: i + 3, start: 5000 + i * 1000, end: 6000 + i * 1000, rev: rev + i * 100, out: 6000, inv: 1500 + i * 100, hq: -300, nt: 0, div: 200 })), cash: 5000, tills: 200, robots: 3000, equip: 40000, owed: 100, bills: 60, value: 9e5 });

console.log('— Le livre de comptes');
{ const c = net('arcade'), r = rng(); N.act(c, 'arcade', 4, 'chief', 'reg', 0, () => true); let paid = 0; for (let i = 0; i < 15; i++) { if (i === 14) X.spent(c, 5000); paid = month(c, 'arcade', r); }
  assert(c.bk.length === 12, 'les douze derniers mois sont gardés'); assert(c.bk.every(b => near(b.own + b.roy - b.cost - b.pay - b.work - b.tax, b.net, 4)), 'chaque mois, les lignes font le résultat'); assert(near(c.bk.at(-1).net, paid) && c.bk.at(-1).inv === 5000 && c.sp === 0, 'le résultat noté est celui versé, avec ce que le QG a remis');
  const P = X.parts(c, 'arcade', 4), t = X.totals(c, 'arcade', 4); assert(near(P.net, t.net) && near(P.own + P.roy, t.rev), 'le détail et le total disent la même chose'); assert(near(B.marketRows(c, 'arcade', 4).reduce((s, m) => s + m.gain, 0), P.own + P.roy - P.cost - P.pay), 'les marchés font le total, responsables payés');
  const e = X.fixExp({ at: 1, c: { arcade: { ...copy(c), bk: [{ own: 'x', net: 5 }, null, 3], sp: -4 } } }).c.arcade; assert(e.bk.length === 1 && e.bk[0].own === 0 && e.bk[0].net === 5 && e.sp === 0, 'un livre abîmé est réparé'); }

console.log('— Le compte de résultat');
{ const c = net('arcade'), r = rng(3), p = pilot(); const E = B.resultOf(c, 'arcade', 4, [p]), t = X.totals(c, 'arcade', 4); assert(E.est && near(E.rev, t.rev + p.months.reduce((s, m) => s + m.revenue, 0), 5), 'une partie d’avant : le rythme actuel, en attendant le premier mois');
  for (let i = 0; i < 5; i++) month(c, 'arcade', r); const y = B.resultOf(c, 'arcade', 4, [p]), q = B.resultOf(c, 'arcade', 4, [p], 3), s = k => c.bk.reduce((a, b) => a + b[k], 0), last = c.bk.slice(-3).reduce((a, b) => a + b.net, 0) + p.months.slice(-3).reduce((a, m) => a + m.result - m.is, 0);
  assert(!y.est && y.n === 5 && near(y.own, s('own') * 12 / 5) && near(y.net, s('net') * 12 / 5 + p.months.reduce((a, m) => a + m.result - m.is, 0), 40), 'un an : les mois connus, ramenés à douze'); assert(q.n === 3 && near(q.net, last, 8), 'un trimestre : la somme des trois derniers mois');
  const M = B.monthsOf(c, [p]); assert(M.length === 5 && near(M.at(-1).rev, c.bk.at(-1).own + c.bk.at(-1).roy + p.months.at(-1).revenue), 'le graphique additionne le pilote et le réseau, mois par mois'); assert(B.growthOf(M) != null && B.growthOf(M.slice(0, 3)) == null, 'la croissance attend quatre mois'); }

console.log('— Une seule vue : celle du statut atteint');
for (const [sc, n, home] of [[1, 3, null], [2, 4, 'Votre région'], [3, 4, 'Votre pays']]) { const c = net('gym', sc), A = B.areaRows(c, 'gym', 4), M = B.marketRows(c, 'gym', 4), tot = (L, q) => L.reduce((t, m) => t + m[q], 0), h = B.bilanHtml({ c, kind: 'gym', note: 4, pilots: [pilot()], money: 1e6, value: 5e6, part: 1, tab: 'mk', per: 'an' });
  assert(A.length === n && (home ? A[0].n === home : A.every(m => m.sc === 1)) && ['sites', 'rev', 'gain'].every(q => near(tot(A, q), tot(M, q), 1e-3)) && !/Régional|National|Mondial|pilote/.test(h), `${X.SCALES[sc].n} : ${n} lignes, ${home ? '« ' + home + ' » en une ligne, ' : ''}même total`); }

console.log('— Le premier site compte avec les autres');
for (const sc of [1, 2, 3]) { const c = net('gym', sc), r = rng(5), p = [pilot()]; for (let i = 0; i < 12; i++) month(c, 'gym', r); const R = B.resultOf(c, 'gym', 4, p), A = B.areaRows(c, 'gym', 4), W = B.withHome(A, c, R, 1), tot = (L, q) => L.reduce((t, m) => t + m[q], 0);
  assert(W.length === (sc === 1 ? A.length + 1 : A.length) && tot(W, 'sites') === tot(A, 'sites') + 1 && near(tot(W, 'rev'), tot(A, 'rev') + R.home) && near(tot(W, 'gain'), tot(A, 'gain') + R.home - R.homeCost - R.boss), `${X.SCALES[sc].n} : le premier site est dans les lieux, rien ne se perd`);
  const page = t => B.bilanHtml({ c, kind: 'gym', note: 4, pilots: p, money: 1e6, value: 5e6, part: 1, tab: t, per: 'an' }); assert(['res', 'mk', 'cash'].every(t => !/pilote/i.test(page(t))) && /Redevances des franchisés/.test(page('res')) && /Suivi des franchisés/.test(page('res')), 'seuls les franchisés sont à part'); }

console.log('— Tous les métiers, toutes les échelles');
{ let n = 0; const bad = /undefined|NaN|null|Infinity|\[object/; for (const kind of N.NETS) for (const sc of [1, 2, 3]) for (const [own, fr, months] of [[0, 0, 0], [3, 2, 0], [3, 2, 1], [0, 4, 14], [6, 3, 14]]) { const c = net(kind, sc, own, fr), r = rng(sc + own); for (let i = 0; i < months; i++) month(c, kind, r); if (months) { X.spent(c, 9e6); month(c, kind, r); }
    for (const tab of ['res', 'mk', 'cash']) for (const per of ['an', 'tri']) for (const part of [1, .6]) { const h = B.bilanHtml({ c, kind, note: 4, pilots: n % 3 ? [pilot(n % 13)] : [], money: 1e6, value: 5e6, part, tab, per }); if (bad.test(h)) { console.error(kind, sc, tab, h.match(bad)[0], h.slice(Math.max(0, h.search(bad) - 120), h.search(bad) + 60)); process.exit(1); } n++; } }
  assert(n > 1000, `${n} pages dessinées, aucun chiffre manquant`); }

console.log('— Au QG');
{ const s = AR.createArcade(); s.day = 9; s.rep = 4.5; s.money = 1e7; store.set(I.keyOf('arcade'), JSON.stringify(s)); HO.heartbeat(); const h = JSON.parse(store.get('marketfront-holding')); h.money = 1e7; const c = net('arcade'); delete c.bk; delete c.sp; h.exp.c.arcade = c; store.set('marketfront-holding', JSON.stringify(h));
  const V = HO.netView('arcade'), K = HO.netBooks('arcade'); assert(V && K.pilots.length === 1 && K.pilots[0].cash === 1e7 && K.value > 0, 'les comptes du pilote arrivent sur la page du réseau'); const m = HO.netView('arcade').money, site = V.c.net.st.find(x => x.k === 'own');
  assert(HO.netDo('arcade', 'site', site.i, 'reno') || HO.netDo('arcade', 'site', site.i, 'train'), 'une décision payée par la caisse'); const a = m - HO.netView('arcade').money; assert(a > 0 && near(HO.netView('arcade').c.sp, a), 'est notée dans les comptes du réseau'); assert(HO.expDo('arcade', 'own', 'r1') && near(HO.netView('arcade').c.sp, m - HO.netView('arcade').money), 'une ouverture aussi');
  assert(!/undefined|NaN/.test(B.bilanHtml({ ...HO.netView('arcade'), ...HO.netBooks('arcade'), kind: 'arcade', tab: 'cash', per: 'an' })), 'et la page se dessine'); }
console.log('Bilan du réseau : tout est vert.');

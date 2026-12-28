// MarketFront — the consolidated accounts of the group (dist/group-bilan.js) and the cash book of the HQ: the lines add up, both sides of the
// balance are equal, transfers inside the group are not counted, the treasury is explained to the dollar.
// Usage: node scripts/arcade-bots/group-bilan.mjs
const store = new Map(); globalThis.localStorage = { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const assert = (c, m) => { if (!c) { console.error('ÉCHEC :', m); process.exit(1); } console.log('ok', m); };
const save = (k, o) => store.set(k, JSON.stringify(o)), near = (a, b, e = 1) => Math.abs(a - b) <= e;
const HO = await import('../../dist/holding.js'), GB = await import('../../dist/group-bilan.js'), GY = await import('../../dist/gym-engine.js'), HT = await import('../../dist/hotel-engine.js'), I = await import('../../dist/instances.js');
let clock = Date.now(); Date.now = () => clock;
const month = (day, rev, k = .6) => { const cost = Math.round(rev * k), ebe = rev - cost, is = Math.max(0, Math.round(ebe * .2)); return { day, revenue: rev, opex: Math.round(cost * .3), sat: 0, buy: Math.round(cost * .2), fixed: Math.round(cost * .2), staff: cost - Math.round(cost * .3) - 2 * Math.round(cost * .2) - Math.round(cost * .1), upkeep: Math.round(cost * .1), comex: 0, ebe, salary: 0, social: 0, result: ebe, is }; };
const gym = GY.create(), hotel = HT.create(); gym.money = 40000; gym.day = 13; hotel.money = 9000; hotel.day = 4; for (const s of [gym, hotel]) { s.bankMoved = true; s.lastDay = { revenue: 5000 }; s.fin = { day: s.day, carry: 0, owed: 0, last: null }; } hotel.fin.owed = 1200;
save(I.keyOf('gym'), gym); save(I.keyOf('hotel'), hotel);
save('marketfront-holding', { v: 2, money: 1e6, pend: {}, rules: {}, seen: {}, log: [], hist: [], bank: { savings: 5000, debt: 2e9, stocks: {} }, fin: { me: 0, year: { gym: Array.from({ length: 12 }, (_, i) => month(i + 1, 1e5 + 2000 * i)), hotel: [month(1, 4e4, 1.3), month(2, 4e4, 1.3), month(3, 4e4, 1.3)] } } });

console.log('— Résultat');
{ const G = HO.groupBooks(); assert(G.cos.length === 2 && !G.nets.length, 'deux entreprises, aucun réseau');
  for (const n of [12, 3]) { const r = GB.resultAll(G, n), left = r.home + r.nets - r.buy - r.fixed - r.staff - r.upkeep - r.cx - r.cost - r.pay - r.work - r.act; assert(near(left, r.ebe, 5), `${n} mois : les lignes donnent le bénéfice d’exploitation (${Math.round(r.ebe)} €)`); assert(near(r.ebe - r.boss - r.tax + r.intr, r.net, 5), 'puis le résultat net'); }
  const r = GB.resultAll(G), g = G.cos.find(x => x.id === 'gym').b.year, h = G.cos.find(x => x.id === 'hotel').b.year; assert(near(r.net - r.intr, g.net + h.net, 2) && near(r.rev, g.revenue + h.revenue, 2), 'le total est la somme des bilans de chaque entreprise');
  const gr = GB.growthAll(r.units); assert(gr > 0 && gr < .2, `croissance ${(gr * 100).toFixed(1)} % : l’hôtel, trop jeune, ne la fausse pas`); assert(GB.monthsAll(r.units).length >= 3, 'des mois à dessiner'); }

{ const G = HO.groupBooks(), S = GB.signsOf(G), y = G.cos.find(x => x.id === 'gym').b.year; assert(near(S.gym.net, y.net) && near(S.gym.rev, y.revenue) && near(S.gym.rate, y.net / y.revenue, 1e-6) && S.gym.growth > 0, 'l’enseigne du QG dit le même résultat, le même CA et la même croissance que le bilan');
  const alone = { ...G, nets: [] }, L = GB.unitsOf(G); assert(Object.keys(S).join() === L.filter(u => !u.net_).map(u => u.id).join() && Object.keys(GB.signsOf(alone)).length === 2, 'une enseigne par entreprise');
  const EX = await import('../../dist/expand.js'), c = EX.fresh(1e6); c.scope = 1; const net = bk => ({ ...G, nets: [{ kind: 'gym', c: { ...c, bk }, note: 4, part: 1, value: 0 }] }), bks = n => Array.from({ length: n }, (_, i) => ({ ...(c.bk?.[0] ?? {}), own: 1e6 * (1 + i / 10), roy: 0, net: 1e5, cost: 0, pay: 0, tax: 0, cx: 0, work: 0 }));
  const young = GB.signsOf(net([])), old = GB.signsOf(net(bks(12))); assert(young.gym.growth === null && old.gym.growth > .3 && old.gym.rev > 1e6 && old.hotel.rev === S.hotel.rev, 'le réseau compte sur l’enseigne, sans croissance tant qu’il est trop jeune'); }

console.log('— Bilan');
{ const G = HO.groupBooks(), A = GB.balanceAll(G, 5000); assert(near(A.me + A.minor + A.debt + A.owed + A.bills, A.all), 'les deux côtés sont égaux'); assert(A.debt === 5000 && G.bank.slate === 2e9 - 5000 && A.me > 0, 'l’ardoise est hors bilan : le groupe est de nouveau dans le vert'); assert(A.owed === 1200 && A.cash >= 1049000, 'reste à payer et cash du groupe');
  const cash0 = A.cash; HO.transfer('gym', 1e5); assert(near(GB.balanceAll(HO.groupBooks()).cash, cash0, 2), 'un virement ne change pas le cash du groupe'); HO.transfer('gym', -5e4);
  const seat = GB.seatOf({ slots: 6, slot0: 4, control: 2, costs: { slot: i => 100 * (i + 1), control: i => 10 } }, G.bank, G.mkt, G.opt, G.riv); assert(seat === 320, 'le siège : bureaux et salle de contrôle au prix payé'); }

console.log('— Livre de trésorerie');
{ const exact = m => { const c = GB.cashSteps(HO.groupBooks()); assert(near(c.start + c.int + c.net + c.act + c.open + c.bank + c.intr + c.ma + c.div + c.qg, c.end, .01), `${m} : départ + mouvements = trésorerie`); return c; };
  let c = exact('virements'); assert(c.int === -5e4, 'net envoyé aux entreprises : 50 000 €');
  HO.spend(2000); HO.bankDo('borrow', null, 3000); HO.bankDo('deposit', null, 1000); HO.payDividend(700); HO.bankLevel('rate'); HO.finOpt('buy'); c = exact('dépenses, banque, dividendes'); assert(c.bank === 2000 && c.div === -700 && c.qg <= -2600, `classés : banque ${c.bank}, dividendes ${c.div}, QG ${c.qg}`);
  for (let i = 0; i < 30; i++) { clock += 45e3; HO.heartbeat(); if (i % 5 === 0) HO.transfer('gym', 100); } c = exact('quinze mois plus tard'); assert(c.n === 12, 'douze mois gardés, pas plus');
  const o = JSON.parse(store.get('marketfront-holding')); o.book = { at: 'x', cur: { start: 'z' }, L: [null, 3] }; save('marketfront-holding', o); exact('livre abîmé'); delete o.book; save('marketfront-holding', o); exact('sauvegarde d’avant'); }

{ const o = JSON.parse(store.get('marketfront-holding')); o.gov = { c: { gym: { comex: { com: { g: 'jr', lv: 0 } } } } }; save('marketfront-holding', o); const G0 = HO.groupBooks(), S = Object.keys((await import('../../dist/board.js')).GRADE)[0]; HO.boardDo('gym', 'fire', 'com'); HO.boardDo('gym', 'hire', 'com', S);
  const m0 = HO.holdingMoney(); assert(HO.boardDo('gym', 'tip', 'com'), 'une idée du comex'); const c = GB.cashSteps(HO.groupBooks()), paid = m0 - HO.holdingMoney(); assert(paid > 0 && c.act <= -paid, `payée ${paid} € par le QG, sur sa propre ligne`); assert(HO.ledger()[0][2] === -Math.round(paid), 'et son prix est dans les derniers mouvements');
  for (let i = 0; i < 3; i++) { clock += 91e3; HO.heartbeat(); } const G = HO.groupBooks(), r = GB.resultAll(G, 12), u = r.units.reduce((t, x) => t + x.net, 0); assert(r.act > 0 && near(r.net, u + r.intr - r.act, 1), 'elle pèse sur le résultat du groupe'); }

console.log('— Affichage');
{ const x = tab => ({ G: HO.groupBooks(), seat: 0, worth: HO.netWorth(), tab, per: 'an', co: 'gym', name: u => u.id + '<b>', icon: () => '🏢', href: () => './x.html?a=1&b="2"' });
  for (const t of ['res', 'bil', 'cash', 'ent', 'ctl']) { const h = GB.groupHtml(x(t)); assert(!/NaN|undefined|Infinity|null/.test(h) && !h.includes('gym<b>'), `onglet ${t} : complet, noms protégés`); } assert(GB.groupHtml(x('bil')).includes('Ardoise'), 'l’ardoise est annoncée'); assert(/ent" aria-pressed="true/.test(GB.groupHtml(x('ent'))), 'onglet choisi');
  store.clear(); const h = ['res', 'bil', 'cash', 'ent'].map(t => GB.groupHtml({ ...x(t), G: HO.groupBooks(), worth: 0 })).join(''); assert(!/NaN|undefined|Infinity/.test(h) && h.includes('Pas encore de comptes'), 'une nouvelle partie s’affiche aussi'); }
console.log('Bilan du groupe : tout est vert.');

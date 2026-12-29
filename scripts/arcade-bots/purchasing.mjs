// BusinessFront — the purchasing department of the HQ (dist/procure.js, dist/holding.js): every bill of the group paid centrally,
// by hand or automatically, and suppliers / negotiation that lower the prices the businesses pay. Played with a fake browser storage.
// Usage: node scripts/arcade-bots/purchasing.mjs
const store = new Map();
globalThis.localStorage = { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const H = await import('../../dist/holding.js'), P = await import('../../dist/procure.js');
const A = await import('../../dist/arcade-engine.js'), C = await import('../../dist/camping-engine.js'), S = await import('../../dist/saas-engine.js');
const assert = (c, m) => { if (!c) { console.error('ÉCHEC :', m); process.exit(1); } console.log('ok', m); };
const save = (k, o) => store.set(k, JSON.stringify(o)), load = k => JSON.parse(store.get(k));
const AK = H.SAVES.arcade, CK = H.SAVES.camping;
const hqMoney = v => { const h = JSON.parse(store.get('marketfront-holding')); h.money = v; store.set('marketfront-holding', JSON.stringify(h)); };

console.log('— Factures centralisées');
H.holdingMoney(); H.heartbeat(); hqMoney(5000);
const a = A.createArcade(); a.bills = [{ id: 1, label: 'Loyer', amount: 40, due: a.t + 100, late: false }, { id: 2, label: 'Fournisseurs', cat: 'goods', amount: 60, due: a.t + 5, late: true }]; save(AK, a);
const c = C.createCamping(); c.bills = [{ id: 9, label: 'Eau', amount: 30, due: c.t + 50, late: false }]; save(CK, c);
const B = H.groupBills(); assert(B.length === 3 && B[0].late && B[0].bid === 2, 'toutes les factures du groupe dans une seule liste, les retards en tête');
assert(H.payBills({ id: 'arcade', bid: 2 }) === 1 && load(AK).bills.length === 1 && H.holdingMoney() === 4940, 'payer une facture d’une entreprise fermée : retirée de sa sauvegarde, payée par la trésorerie du QG');
assert(H.payBills('all') === 2 && load(AK).bills.length === 0 && load(CK).bills.length === 0 && H.holdingMoney() === 4870, 'tout payer d’un coup');
hqMoney(10); save(AK, { ...load(AK), bills: [{ id: 3, label: 'Loyer', amount: 50, due: 99, late: false }] });
assert(H.payBills('all') === 0 && load(AK).bills.length === 1, 'sans trésorerie suffisante, rien n’est payé');

console.log('— Entreprise ouverte : paiement en route, appliqué par la page du jeu');
hqMoney(1000); const live = load(AK); H.syncMoney(live, 'arcade'); // the page of the game is open
assert(H.payBills('arcade') === 1 && H.holdingMoney() === 950 && live.bills.length === 1, 'pour une entreprise ouverte, le paiement part et l’argent est réservé');
H.syncMoney(live, 'arcade'); assert(live.bills.length === 0 && H.holdingMoney() === 950, 'la page du jeu applique le paiement à la synchronisation suivante');
live.bills.push({ id: 4, label: 'Loyer', amount: 20, due: 5, late: false }); H.payBills('arcade'); live.bills.length = 0; H.syncMoney(live, 'arcade');
assert(H.holdingMoney() === 950, 'facture déjà payée au bureau entre-temps : le QG récupère l’argent réservé');

console.log('— Paiement automatique');
assert(H.setAutoPay('arcade', true) && !H.setAutoPay('saas', true), 'règle de paiement automatique (seulement pour les entreprises qui reçoivent des factures)');
live.bills.push({ id: 5, label: 'Électricité', cat: 'energy', amount: 30, due: live.t + 200, late: false }); H.syncMoney(live, 'arcade');
assert(live.bills.length === 0 && H.holdingMoney() === 920, 'une facture qui arrive est payée aussitôt par le QG');
H.setReserve(900); live.bills.push({ id: 6, label: 'Loyer', amount: 30, due: live.t + 200, late: false }); H.syncMoney(live, 'arcade');
assert(live.bills.length === 1 && H.holdingMoney() === 920, 'la réserve minimale protège la trésorerie');
H.setReserve(0); H.leave('arcade'); save(AK, live); H.heartbeat(); assert(load(AK).bills.length === 0, 'entreprise fermée : le QG paie aussi ses factures automatiquement');

console.log('— Fournisseurs et négociation');
hqMoney(100000); save(CK, C.createCamping());
const has = () => true, b0 = H.purchasing();
assert(P.multOf(b0, 'goods', has) === 1 && P.multOf(b0, 'energy', has) === 1, 'au départ, prix catalogue partout');
assert(H.signSupplier('goods', 'wholesale') && H.holdingMoney() === 99400, 'signer avec le grossiste coûte ses frais de signature');
const g1 = P.multOf(H.purchasing(), 'goods', has); assert(Math.abs(g1 - .88 * .97) < 1e-9, `remise du grossiste + volume (deux entreprises couvertes) : ${Math.round(g1 * 100)} %`);
assert(H.signSupplier('goods', 'central') && P.multOf(H.purchasing(), 'goods', has) < g1, 'la centrale d’achat du groupe fait encore mieux');
assert(!H.signSupplier('goods', 'central') && !H.signSupplier('goods', 'rien'), 'demandes invalides refusées');
const n0 = H.purchasing().neg; assert(H.negotiateMore() && H.purchasing().neg === n0 + 1, 'un niveau de négociation de plus');
{ const keep = H.holdingMoney(); hqMoney(1e15); for (let i = 0; i < 60; i++) H.negotiateMore(); hqMoney(keep); }
assert(P.multOf(H.purchasing(), 'goods', has) >= P.FLOOR && H.purchasing().neg > 20, 'la négociation n’a pas de limite, mais on ne paie jamais moins de la moitié du prix');
assert(load(CK).proc?.goods === +P.multOf(H.purchasing(), 'goods', () => true).toFixed(4), 'les nouveaux prix sont écrits dans les sauvegardes des entreprises fermées');
const s = A.createArcade(); s.supply = 100; s.proc = { goods: .5, energy: .8 }; s.clock = 1e9; A.stepArcade(s, .1, { x: 0, z: 0 });
const f = s.bills.find(x => x.label === 'Fournisseurs'); assert(f && f.amount === 50 && f.cat === 'goods', `BurgerFront facture ses fournisseurs au prix négocié (${f?.amount} € au lieu de 100 €)`);
const sa = S.createSaas(); sa.money = 1000; sa.partners.cloud = true; sa.proc = { services: .5 }; const m0 = sa.money; for (let i = 0; i < 900; i++) S.stepSaas(sa, .1, { x: 0, z: 0 });
assert(Math.abs(sa.today.fees + (sa.lastDay?.fees ?? 0) - 9) < 1.5, `SaaSFront paie ses prestataires au prix négocié (${(sa.today.fees + (sa.lastDay?.fees ?? 0)).toFixed(1)} € au lieu de 18 € par jour)`);
const live2 = A.createArcade(); H.syncMoney(live2, 'arcade'); assert(live2.proc && live2.proc.goods < 1 && !('services' in live2.proc), 'un jeu ouvert reçoit ses prix à chaque synchronisation (seulement ses catégories)');
assert(H.purchasing().saved >= 0 && H.purchasing().paid >= 5, 'le QG compte les factures payées et les économies');
console.log('\nDirection des achats : tout est vert.');

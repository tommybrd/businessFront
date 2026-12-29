// BusinessFront — mergers and acquisitions at the HQ (dist/ma.js + holding.js) and the free offices (dist/hq-engine.js).
// Usage: node scripts/arcade-bots/ma.mjs
const store = new Map();
globalThis.localStorage = { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const MA = await import('../../dist/ma.js'), H = await import('../../dist/hq-engine.js'), A = await import('../../dist/arcade-engine.js');
const HO = await import('../../dist/holding.js');
const assert = (c, m) => { if (!c) { console.error('ÉCHEC :', m); process.exit(1); } console.log('ok', m); };
const peek = k => { try { return JSON.parse(store.get(k)); } catch { return null; } };
const money = n => { const h = JSON.parse(store.get('marketfront-holding')); h.money = n; store.set('marketfront-holding', JSON.stringify(h)); };
const hqSave = s => store.set(H.KEY, JSON.stringify(s));

console.log('— Bureaux libres');
{ const old = { schema: 1, founded: { arcade: 0, saas: 1 }, rooms: ['arcade', null, 'saas', null], control: 0, x: 0, z: 6 };
  const s = H.loadHq(JSON.stringify(old), () => false);
  assert(s.rooms[0] === 'arcade' && s.rooms[2] === 'saas' && s.rooms[1] === null, 'les bureaux gardent leur place, les autres sont libres');
  assert(H.foundCompany(s, 'tube', () => true, 1) && s.rooms[1] === 'tube' && H.freeSlot(s) === 3, 'on choisit l’entreprise du bureau 2 : TubeFront');
  assert(H.closeCompany(s, 'tube') && s.rooms[1] === null && !H.isFounded(s, 'tube'), 'une entreprise cédée libère son bureau'); }

console.log('— Valorisation');
{ const m = MA.newMa();
  const empty = MA.valuation(m, 'camping', null, 500); assert(empty.empty && empty.value === 500, 'jamais ouverte : elle vaut son prix sur le papier');
  const o = { money: 1000, helpers: [{ paid: 400 }, { paid: 200 }], bills: [{ amount: 100 }], rep: 2.5, lastDay: { day: 1, revenue: 500 } };
  const v = MA.valuation(m, 'arcade', o, 300);
  assert(v.cash === 1000 && v.robots === 300 && v.debts === 100 && v.goodwill === Math.round(.35 * 500 * 14), `trésorerie + robots à moitié prix + fonds de commerce − factures (${JSON.stringify(v)})`);
  assert(v.value === 1000 + 300 + v.goodwill - 100, 'la valeur est la somme expliquée');
  for (let d = 1; d <= 6; d++) MA.recordDay(m, 'arcade', { lastDay: { day: d, revenue: d <= 3 ? 300 : 600 } });
  assert(!MA.recordDay(m, 'arcade', { lastDay: { day: 6, revenue: 999 } }) && m.days.arcade.length === 6, 'une journée n’est comptée qu’une fois');
  const up = MA.valuation(m, 'arcade', { money: 0, rep: 2.5 }, 0); assert(up.growth > .9 && up.goodwill > .35 * 600 * 14 * 1.7, 'des recettes qui doublent font monter le multiple');
  assert(MA.valuation(m, 'saas', { money: 0, lastDay: { revenue: 500 } }).goodwill > MA.valuation(m, 'camping', { money: 0, lastDay: { revenue: 500 } }).goodwill, 'à recettes égales, un logiciel vaut plus qu’un camping');
  assert(MA.valuation(m, 'camping', { rep: 5, money: 0, lastDay: { revenue: 500 } }).value > MA.valuation(m, 'camping', { rep: 1, money: 0, lastDay: { revenue: 500 } }).value, 'la réputation compte'); }

console.log('— Cession');
store.set('marketfront-holding', JSON.stringify({ v: 2, money: 0, pend: {}, rules: {}, seen: {}, log: [], hist: [] }));
const hq = H.createHq(); H.foundCompany(hq, 'camping', () => true, 1); hqSave(hq);
store.set('flux-arcade-v1', JSON.stringify({ money: 2000, day: 5, rep: 3, lastDay: { day: 4, revenue: 800 } }));
store.set('flux-camping-v1', JSON.stringify({ money: 500, day: 3, rep: 2.5, lastDay: { day: 2, revenue: 300 } }));
{ const w = HO.netWorth(), va = HO.valueOf('arcade').value, vc = HO.valueOf('camping').value;
  assert(w === va + vc && va > 2000, `la Fortune compte la valeur des entreprises, pas seulement leur caisse (${w} €)`);
  assert(HO.maSale('camping', true) && !HO.maSale('camping', true), 'mise en vente (une seule fois)');
  let V = HO.maView(); assert(V.rows.camping.sale && V.rows.camping.bids.length === 0, 'pendant l’audit, pas encore d’offre');
  const h = JSON.parse(store.get('marketfront-holding')); h.ma.sale.camping.ready = Date.now() - 1; store.set('marketfront-holding', JSON.stringify(h));
  V = HO.maView(); const bids = V.rows.camping.bids; assert(bids.length >= 2 && bids.every(b => b.price > vc * .8 && b.price < vc * 1.2), `après l’audit, des offres autour de la valeur (${bids.map(b => b.price)})`);
  const h2 = JSON.parse(store.get('marketfront-holding')); h2.seen.camping = { open: true, at: Date.now() }; store.set('marketfront-holding', JSON.stringify(h2));
  assert(HO.maAccept('camping', bids[0].id) === null && store.has('flux-camping-v1'), 'une entreprise ouverte dans un autre onglet ne peut pas être cédée');
  h2.seen.camping.open = false; store.set('marketfront-holding', JSON.stringify(h2));
  const got = HO.maAccept('camping', bids[0].id); assert(got === bids[0].price && HO.holdingMoney() === got, `cédée : ${got} € arrivent au QG`);
  assert(!store.has('flux-camping-v1') && JSON.parse(store.get('marketfront-archive'))[0].id === 'camping', 'sa partie est archivée puis retirée');
  H.closeCompany(hq, 'camping'); hqSave(hq); assert(HO.netWorth() === got + HO.valueOf('arcade').value, 'elle ne compte plus dans la Fortune'); }

console.log('— Ouverture du capital et bourse');
{ money(0); const v = HO.valueOf('arcade').value;
  const got = HO.boardDo('arcade', 'sell', 'fund'); assert(got > 0 && got < v * .05 && HO.holdingMoney() === got, `5 % vendus à un fonds : ${got} € (avec une décote)`);
  money(1e9); assert(HO.boardDo('arcade', 'back', 'fund') && HO.maView().rows.arcade.owned === 1, 'les parts se rachètent (plus cher qu’elles ont été vendues)');
  money(0); assert(!HO.maIpo('arcade', .25), `pas d’introduction en bourse sous ${MA.IPO_MIN} € de valeur`);
  store.set('flux-arcade-v1', JSON.stringify({ money: 30000, day: 9, rep: 4, lastDay: { day: 8, revenue: 3000 } }));
  const v2 = HO.valueOf('arcade').value, ipo = HO.maIpo('arcade', .25); assert(ipo > 0 && HO.maView().rows.arcade.list.float === 250 && HO.maView().rows.arcade.owned === .75, `introduction de 25 % : ${ipo} € levés (valeur ${v2} €)`);
  const m = MA.newMa(); m.list.x = { float: 100, price: 50, hist: [50], fair: 10 }; m.tickAt = Date.now() - 600e3; MA.tickMarket(m, Date.now(), { x: 10 }, () => .5);
  assert(m.list.x.price < 20, `le cours revient vers la valeur de l’entreprise (${m.list.x.price})`);
  assert(!HO.maSellShares('arcade', 300) && HO.maSellShares('arcade', 200) > 0, 'vendre d’autres actions, sans dépasser 49 %');
  money(1e9); assert(HO.maBuyShares('arcade', 450) && !HO.maView().rows.arcade.list && HO.maView().rows.arcade.owned === 1, 'tout racheter retire l’entreprise de la cote'); }

console.log('— Rachats de concurrents');
{ const m = MA.newMa(); MA.refreshDeals(m, Date.now(), () => 500, Math.random); assert(m.deals.length === MA.dealCount(m) && m.deals.every(d => d.price > 0 && d.clients > 0), `${m.deals.length} entreprises à reprendre`);
  m.level.network = 5; assert(MA.dealCount(m) === 7 && MA.deskCost(m, 'network') > MA.deskCost(MA.newMa(), 'network'), 'le réseau montre plus d’affaires, chaque niveau coûte plus cher, sans limite');
  money(1e9); const h = JSON.parse(store.get('marketfront-holding')); h.ma.deals = [{ id: 901, kind: 'arcade', name: 'Grill Express', rev: 400, cash: 1234, clients: .2, price: 5000, until: Date.now() + 9e5 }, { id: 902, kind: 'tube', name: 'GameZone', rev: 100, cash: 50, clients: .1, price: 900, until: Date.now() + 9e5 }]; store.set('marketfront-holding', JSON.stringify(h));
  const before = peek('flux-arcade-v1').money, d = HO.maBuyDeal(901);
  assert(d && peek('flux-arcade-v1').money === before + 1234 && peek('flux-arcade-v1').share === 1.2, 'fusion : la trésorerie du concurrent arrive dans la caisse, sa clientèle s’ajoute (+20 %)');
  const g = A.createArcade(), t0 = A.traffic(g); g.share = 1.2; assert(Math.abs(A.traffic(g) / t0 - 1.2) < 1e-9, 'BurgerFront reçoit 20 % de clients en plus');
  const g2 = { money: 0, day: 1 }; HO.syncMoney(g2, 'arcade'); assert(g2.share === 1.2, 'une entreprise ouverte reçoit aussi sa clientèle rachetée');
  const d2 = HO.maBuyDeal(902); assert(d2 && H.foundCompany(hq, 'tube', () => true) && JSON.parse(store.get('marketfront-holding')).pend.tube === 50, 'un métier pas encore dans le groupe : le concurrent devient TubeFront, sa trésorerie l’attend');
  {const SH=await import('../../dist/sheet.js'),d={price:5000,cash:1000,rev:400,clients:.1,kind:'gym'};assert(SH.kitOf(d)===1600&&SH.keepRows(d).length===7&&d.price-d.cash-SH.kitOf(d)>0,'garder un concurrent : son matériel revendu attend en caisse, jamais plus que le prix');}
  assert(!HO.maBuyDeal(902), 'une affaire ne se rachète qu’une fois'); }
console.log('\nFusions & acquisitions : tout est vert.');

// BusinessFront — several businesses of the same kind (dist/instances.js): ids and saves, founding a second camping, the HQ that grows,
// money, background play, purchasing, valuation and M&A by business. Played with a fake browser storage.
// Usage: node scripts/arcade-bots/instances.mjs
const store = new Map();
globalThis.localStorage = { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const I = await import('../../dist/instances.js'), H = await import('../../dist/hq-engine.js'), HO = await import('../../dist/holding.js');
const BG = await import('../../dist/background.js'), C = await import('../../dist/camping-engine.js');
const assert = (c, m) => { if (!c) { console.error('ÉCHEC :', m); process.exit(1); } console.log('ok', m); };
const peek = k => { try { return JSON.parse(store.get(k)); } catch { return null; } };
const hqSave = s => store.set(H.KEY, JSON.stringify(s));

console.log('— Identifiants et sauvegardes');
assert(I.kindOf('camping') === 'camping' && I.kindOf('camping2') === 'camping' && I.kindOf('camping1') === null && I.kindOf('casino') === null && I.kindOf('camping-2') === null, 'camping, camping2… ; rien d’autre');
assert(I.keyOf('camping') === 'flux-camping-v1' && I.keyOf('camping3') === 'flux-camping-v1-3', 'la 1ʳᵉ garde son ancienne sauvegarde, les suivantes ont la leur');
assert(I.hrefOf('./camping.html', 'camping') === './camping.html' && I.hrefOf('./camping.html', 'camping2') === './camping.html?i=camping2', 'l’adresse de la page désigne l’entreprise');
assert(I.labelOf('camping2', {}) === 'CampingFront 2' && I.labelOf('camping2', { camping2: 'Camping Les Pins' }) === 'Camping Les Pins', 'nom : le métier et son numéro, ou le nom donné');

console.log('— Fonder un deuxième camping');
store.set('marketfront-holding', JSON.stringify({ v: 2, money: 1e6, pend: {}, rules: {}, seen: {}, log: [], hist: [] }));
const s = H.createHq();
const c1 = H.foundCompany(s, 'camping', HO.spend), p2 = H.foundCost(s, 'camping'), m0 = HO.holdingMoney(), c2 = H.foundCompany(s, 'camping', HO.spend);
assert(c1 === 'camping' && c2 === 'camping2' && m0 - HO.holdingMoney() === p2 && p2 > 500, `deux campings : le second coûte ${p2} €`);
assert(H.roomsOf(s).filter(r => r.kind === 'camping').map(r => r.name).join() === 'CampingFront,CampingFront 2', 'chacun a son bureau et son nom');
hqSave(s); assert(I.knownIds().includes('camping2'), 'le groupe connaît le second camping');

console.log('— Le QG s’agrandit');
H.foundCompany(s, 'saas', () => true); assert(H.freeSlot(s) === -1, 'les 4 bureaux sont pris');
const cost = H.expandCost(s); assert(H.expandHq(s, HO.spend) && H.slotsOf(s) === 5 && H.freeSlot(s) === 4 && H.expandCost(s) > cost, `5ᵉ bureau construit (${cost} €), le suivant coûte plus`);
const site = H.doorOf(5); assert(H.walkable(site.x, site.z, s) && H.walkable(H.roomX(4), -10, s) && !H.walkable(H.roomX(5) + 4.5, 0, s) && H.walkable(H.roomX(5), 0, s), 'le hall s’allonge jusqu’au nouveau chantier, pas plus loin');
s.x = site.x; s.z = site.z; assert(H.spotAt(s)?.kind === 'expand', 'au bout du hall : le chantier pour un bureau de plus');
const back = H.loadHq(JSON.stringify(s), () => false); assert(back.slots === 5 && back.rooms[2] === 'camping2' && back.rooms.length === 5, 'le QG agrandi se relit tel quel');
hqSave(s);

console.log('— Argent, arrière-plan, achats');
assert(HO.transfer('camping2', 300) === 300 && HO.accounts().camping2.pend === 300, 'virement vers le second camping (pas encore ouvert : il l’attend)');
const g = C.createCamping(); HO.syncMoney(g, 'camping2'); assert(g.money === C.createCamping().money + 300, 'en ouvrant sa page, le second camping reçoit son virement');
store.set(I.keyOf('camping2'), JSON.stringify(g)); HO.leave('camping2'); const t0 = g.t ?? 0;
const ran = await BG.tickBackground(Date.now(), 3); assert(ran.includes('camping2') && (peek(I.keyOf('camping2')).t ?? 0) > t0, `les deux campings tournent en arrière-plan (${ran})`);
store.set(I.keyOf('camping'), JSON.stringify(C.createCamping()));
const one = HO.procNow('camping'); HO.signSupplier('energy', 'pro');
const j1 = HO.procNow('camping2').energy; store.delete(I.keyOf('camping2')); const j0 = HO.procNow('camping').energy; store.set(I.keyOf('camping2'), JSON.stringify(g));
assert(one && j1 < j0, `la remise de volume compte chaque camping (${j1} contre ${j0} avec un seul)`);

console.log('— Valeur et rachats par entreprise');
assert(HO.valueOf('camping2').value > 0 && HO.maView().rows.camping2, 'le second camping a sa valeur au comptoir');
const h = JSON.parse(store.get('marketfront-holding')); h.ma.deals = [{ id: 801, kind: 'camping', name: 'Camping du Lac', rev: 200, cash: 100, clients: .15, price: 1000, until: Date.now() + 9e5 }, { id: 802, kind: 'camping', name: 'Les Flots Bleus', rev: 200, cash: 70, clients: .1, price: 900, until: Date.now() + 9e5 }]; store.set('marketfront-holding', JSON.stringify(h));
const before = peek(I.keyOf('camping2')).money; assert(HO.maBuyDeal(801, 'camping2') && peek(I.keyOf('camping2')).money === before + 100 && peek(I.keyOf('camping2')).share === 1.15 && (peek(I.keyOf('camping')).share ?? 1) === 1, 'fusion avec le second camping seulement');
assert(!HO.maBuyDeal(802, 'arcade'), 'pas de fusion d’un camping dans un restaurant');
const t = H.nextId(s, 'camping'); assert(t === 'camping3' && HO.maBuyDeal(802, t) && H.foundCompany(s, 'camping', () => true, H.freeSlot(s), 'Les Flots Bleus') === 'camping3', 'gardé à part : il devient le 3ᵉ camping, dans le bureau libre');
assert(H.roomsOf(s)[4].name === 'Les Flots Bleus' && JSON.parse(store.get('marketfront-holding')).pend.camping3 === 70 + 332 && JSON.parse(store.get('marketfront-holding')).ma.share.camping3 === .1, 'sous son nom, avec sa trésorerie, le prix de son matériel et sa clientèle');
hqSave(s); H.closeCompany(s, 'camping3'); assert(!s.names.camping3 && H.nextId(s, 'camping') === 'camping3', 'cédé, son numéro et son nom se libèrent');
console.log('\nPlusieurs entreprises du même métier : tout est vert.');

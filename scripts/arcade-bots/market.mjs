// MarketFront — raw materials (dist/market.js): announced shortages, promotions, reserves at the HQ, blocked prices, what they change in the
// accounts, and the decisions of the « Piloter » panel (dist/pilot.js). Usage: node scripts/arcade-bots/market.mjs
const store = new Map();
globalThis.localStorage = { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
globalThis.addEventListener ??= () => {}; let seed = 11; Math.random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
let clock = 1.8e12; const realNow = Date.now; Date.now = () => clock;
const MK = await import('../../dist/market.js'), HO = await import('../../dist/holding.js'), P = await import('../../dist/pilot.js'), BG = await import('../../dist/background.js'), F = await import('../../dist/finance.js');
const A = await import('../../dist/arcade-engine.js'), B = await import('../../dist/btp-engine.js'), BK = await import('../../dist/bakery-engine.js'), L = await import('../../dist/logi-engine.js');
const assert = (c, m) => { if (!c) { console.error('ÉCHEC :', m); process.exit(1); } console.log('ok', m); };
const near = (a, b, e = .02) => Math.abs(a - b) <= e, still = { x: 0, z: 0 }, txt = x => String(x).replace(/[\u202f\u00a0]/g, ' ');

console.log('— Le marché');
for (const [kind, mix] of Object.entries(MK.MIX)) { const t = Object.values(mix).reduce((a, b) => a + b, 0); assert(t > 0 && t <= F.FIXED[kind].buy + 1e-9, `${kind} : les matières (${Math.round(t * 100)} % du chiffre d’affaires) tiennent dans ses achats`); }
{ const m = MK.newMkt(0), uses = { viande: 400, carbu: 300, bois: 200, emb: 100, elec: 60 }; let ups = 0, promos = 0, most = 0, bad = 0, hidden = 0; const known = new Map();
  for (let t = 1; t < 400 * MK.DAY; t += 5) { MK.tick(m, t * 1000, uses); for (const e of m.ev) if (!known.has(e.id)) { known.set(e.id, e); if (e.m > 1) { ups++; if (e.from - m.t < MK.NOTICE - .1) hidden++; } else { promos++; if (!MK.GOODS[e.k].st) bad++; } if (e.m > 1.75 || e.m < .7) bad++; }
    most = Math.max(most, m.ev.filter(e => e.m > 1 && m.t >= e.from && m.t < e.to).length); }
  const first = [...known.values()][0]; assert(first.k === 'viande' && first.m === 1.6 && first.from < 3, 'la première hausse touche ce que le groupe achète le plus, au début de la partie');
  assert(ups + promos > 90 && ups + promos < 190 && promos > 15 && !bad, `${ups} hausses et ${promos} promotions en 400 jours, toujours entre −30 % et +75 %`);
  assert(!hidden && most <= 3, `chaque hausse est annoncée 2 jours avant, ${most} à la fois au plus`); assert(m.ev.length < 20, 'les vieux événements sont oubliés'); }
{ const m = MK.newMkt(0); for (let i = 0; i < 2000; i++) MK.tick(m, i * 5000, {}); assert(m.ev.length === 0, 'aucune hausse tant que le groupe n’achète rien'); const t = m.t; MK.tick(m, 1e10, {}); assert(m.t - t < .1, 'fermer le site arrête le temps du marché'); }

console.log('— Réserves et prix bloqués');
const shock = (m, k, mult, from, to, short = 1) => { m.ev = [{ id: 99, k, m: mult, from, to, short, why: 'essai' }]; m.next = 1e9; };
{ const m = MK.newMkt(0); shock(m, 'viande', 1.6, 2, 6); let cash = 1e5; const pay = n => n <= cash && ((cash -= n), true);
  assert(near(MK.reserve(m, 'viande', 10, 100, pay), 4) && near(1e5 - cash, 400 * MK.price(m, 'viande'), 1) && MK.room(m, 'viande', 100) < .01, 'la chambre froide de niveau 1 garde 4 jours, payés au prix du jour');
  assert(!MK.reserve(m, 'viande', 1, 100, pay) && !MK.reserve(m, 'carbu', 1, 100, pay), 'pleine, elle refuse ; le carburant ne se stocke pas');
  assert(MK.upStore(m, 'fresh', pay) && MK.room(m, 'viande', 100) > .9, 'un niveau de plus, un jour de plus'); assert(!MK.inUse(m, 'viande'), 'la réserve attend tant que le prix est normal');
  const arc = A.createArcade(); m.t = 3; const x0 = MK.settleDay(m, { id: 'arcade', kind: 'arcade', s: arc, rev: 1000 }); assert(near(x0.refund, 110 * MK.price(m, 'viande', 0), .6) && Math.abs(x0.extra) < 5, 'pendant la pénurie, le restaurant prend dans la réserve et la paie au prix du QG');
  m.res = {}; m.t = 4; const x1 = MK.settleDay(m, { id: 'arcade', kind: 'arcade', s: arc, rev: 1000 }); assert(near(x1.extra, 66, .5) && x1.refund === 0, `sans réserve : +60 % sur la viande (${x1.extra.toFixed(0)} $ sur 1 000 $ de ventes)`);
  arc.unlocked.farm = true; arc.levels.cows = 2; m.t = 5; const x2 = MK.settleDay(m, { id: 'arcade', kind: 'arcade', s: arc, rev: 1000 }); assert(x2.extra < 50 && x2.extra > 20, 'avec un élevage, la hausse pèse moins');
  assert(!MK.lock(m, 'viande'), 'trop tard pour bloquer le prix une fois la hausse commencée'); m.t = 1; assert(MK.lock(m, 'viande') && MK.costAt(m, 'viande', 3) === MK.LOCK && MK.costAt(m, 'viande', 11.5) === 1, 'bloqué avant : +8 % pendant 10 jours, puis prix normal'); }
{ // Buying in a promotion never makes money out of nothing: a reserve only lowers what is spent.
  const m = MK.newMkt(0); shock(m, 'bois', .75, 0, 2); let cash = 1e5; MK.reserve(m, 'bois', 7, 100, n => ((cash -= n), true)); const paid = 1e5 - cash; let back = 0; m.t = 2.01; for (let i = 0; i < 60; i++) { back += MK.settleDay(m, { id: 'btp', kind: 'btp', s: {}, rev: 1000 * .3 }).refund; m.t += .3; }
  assert(near(paid, 525, 1) && near(back, paid, 6) && !m.res.bois, `une réserve de promotion est remboursée au prix payé, pas plus (${paid} $ payés, ${back.toFixed(0)} $ rendus)`); }

console.log('— Les comptes');
{ const b0 = F.settle({ L: { revenue: 4000, bills: 200 }, kind: 'arcade', s: { helpers: [] }, opt: {}, cash: 1e5, day: 9 }), b1 = F.settle({ L: { revenue: 4000, bills: 200 }, kind: 'arcade', s: { helpers: [] }, opt: {}, cash: 1e5, day: 9, mkt: 264 }), b2 = F.settle({ L: { revenue: 4000, bills: 200 }, kind: 'arcade', s: { helpers: [] }, opt: {}, cash: 1e5, day: 9, mkt: -100 });
  assert(near(b1.buy - b0.buy, 264) && near(b0.ebe - b1.ebe, 264) && b1.mkt === 264 && b2.mkt === -100 && near(b2.ebe - b0.ebe, 100), 'la hausse s’ajoute aux achats du jour, la promotion s’en retire');
  assert(b1.ebe > 0, `une pénurie de viande ne ruine pas un restaurant : bénéfice ${b0.ebe.toFixed(0)} → ${b1.ebe.toFixed(0)} $`);
  const lines = F.finLines({ fin: { last: b1 } }).map(x => txt(x.join(' '))); assert(lines.some(x => x === 'Dont hausse des matières −264 $'), 'le rapport de fin de journée le dit'); }

console.log('— Dans les jeux');
{ const s = A.loadArcade({ schema: 1, player: {}, plots: [], money: 0, unlocked: Object.fromEntries([...A.STAFF_IDS, ...A.UNLOCKS.map(u => u.id)].map(id => [id, true])) }), m = MK.newMkt(0); shock(m, 'viande', 1.6, 2, 6);
  m.t = 1; s.mkt = MK.viewFor(m, 'arcade', s, { viande: 400 }); assert(s.mkt.news.viande.on === false && s.mkt.news.viande.left === '1 jour' && !s.mkt.slow.meat, 'une pénurie annoncée se voit, sans rien changer encore');
  const feed = () => { const q = structuredClone(s); q.sources.meat = { n: 0, timer: 0 }; q.guests = []; q.helpers = []; for (let i = 0; i < 60; i++) A.stepArcade(q, .1, still); return q.sources.meat.n; }; const n0 = feed();
  m.t = 3; s.mkt = MK.viewFor(m, 'arcade', s, { viande: 400 }); assert(feed() <= Math.ceil(n0 / 2) && s.mkt.ref.burger === 1.1, `livraisons deux fois plus lentes (${n0} → ${feed()} steaks), concurrents à +10 %`);
  assert(A.priceRel(s, 'burger') < 1 && near(A.price(s, 'burger'), A.market(s, 'burger')), 'à prix égal, le burger devient une bonne affaire');
  m.follow[99] = 1; s.mkt = MK.viewFor(m, 'arcade', s, { viande: 400 }); A.stepArcade(s, .1, still); assert(near(A.price(s, 'burger') / A.market(s, 'burger'), 1.1, .001) && near(A.priceRel(s, 'burger'), 1), 'suivre les concurrents : +10 %, sans être plus cher qu’eux');
  A.manage(s, 'price', 'burger', 1); m.t = 7; s.mkt = MK.viewFor(m, 'arcade', s, { viande: 400 }); A.stepArcade(s, .1, still); A.stepArcade(s, .1, still); assert(near(A.priceSet(s, 'burger'), 1.05, .001) && !s.upped.burger, 'la pénurie finie, le prix revient, réglage du joueur compris');
  m.t = 3; m.res.viande = { q: 800, pay: 1 }; s.mkt = MK.viewFor(m, 'arcade', s, { viande: 400 }); assert(!s.mkt.slow.meat && !s.mkt.p.viande && s.mkt.news.viande.res === 2, 'la réserve du QG couvre le prix et les livraisons'); }
{ const s = B.create(), p0 = B.priceOf(s, 'steel'); s.mkt = { p: { acier: 1.5 } }; assert(near(B.priceOf(s, 'steel') / p0, 1.5, 1e-6) && !B.EVENTS.steel, 'BuildFront : l’acier suit le marché du groupe'); }

console.log('— Piloter');
{ await Promise.all(['arcade', 'btp', 'bakery', 'logi'].map(k => BG.ENGINES[k].mod())); for (const k of ['arcade', 'btp', 'bakery', 'logi']) BG.engineOf(k); await new Promise(r => setTimeout(r, 50));
  const put = (id, s) => store.set({ arcade: 'flux-arcade-v1', btp: 'flux-btp-v1', bakery: 'flux-bakery-v1', logi: 'flux-logi-v1' }[id], JSON.stringify(s)), get = id => JSON.parse(store.get({ arcade: 'flux-arcade-v1', btp: 'flux-btp-v1', bakery: 'flux-bakery-v1', logi: 'flux-logi-v1' }[id]));
  const a = A.createArcade(); Object.assign(a, { day: 6, money: 5000, lastDay: { day: 5, revenue: 3800, served: 200, lost: 0 }, bills: [{ id: 1, label: 'Loyer', amount: 212, due: 0, late: true }] }); a.dirt = Array.from({ length: 24 }, (_, i) => ({ id: 1000 + i, x: 7, z: 1, k: 0 })); put('arcade', a);
  const b = B.create(); b.day = 5; b.sites = b.sites.map(() => null); b.lastDay = { revenue: 1500 }; put('btp', b); const c = BK.create(); c.lastDay = { revenue: 300 }; put('bakery', c); const l = L.create(); l.day = 6; l.money = 4; l.lastDay = { revenue: 500 }; put('logi', l);
  store.set('marketfront-holding', JSON.stringify({ v: 2, money: 20000, pend: {}, rules: {}, seen: {}, log: [], hist: [] })); HO.heartbeat();
  const h0 = JSON.parse(store.get('marketfront-holding')); h0.fin.year.logi = [{ day: 5, revenue: 500 }]; h0.fin.year.arcade = [{ day: 5, revenue: 3800, buy: 1000, ebe: 900, result: 900, is: 135 }]; Object.assign(h0.mkt, { next: 1e9, nid: 5, ev: [{ id: 4, k: 'viande', m: 1.6, from: h0.mkt.t + 1.9, to: h0.mkt.t + 5.9, short: 1, why: 'essai' }] }); store.set('marketfront-holding', JSON.stringify(h0));
  clock += 4000; HO.heartbeat(); let V = HO.pilotView(), D = P.decisions(V); const ids = D.map(d => d.id.split(':')[0].replace(/\d+/, ''));
  assert(V.uses.viande > 300 && V.uses.carbu > 0 && near(V.uses.farine, .105 * 300 * 300 / 90, 1), 'ce que le groupe achète vient des recettes de ses entreprises');
  for (const k of ['ev', 'bill', 'cash', 'dirt', 'bid', 'spec', 'deal']) assert(ids.includes(k), `décision proposée : ${k}`);
  assert(D[0].lvl === 'red' && D.findIndex(d => d.lvl === 'am') > D.findLastIndex(d => d.lvl === 'red'), 'les urgences d’abord');
  const pick = (p, j = 0) => { V = HO.pilotView(); D = P.decisions(V); const d = D.find(d => d.id.startsWith(p)); return P.decide(d, j); }, money = () => HO.holdingMoney();
  let m0 = money(); assert(pick('ev') && money() < m0 && JSON.parse(store.get('marketfront-holding')).mkt.res.viande.q > 0, 'faire une réserve paie la viande et la garde au QG');
  m0 = money(); assert(pick('bill', 1) && get('arcade').bills.length === 0 && m0 - money() === 212 && HO.purchasing().auto.arcade, 'payer la facture en retard, et toujours');
  m0 = money(); const cash = get('logi').money; assert(pick('cash') && near(get('logi').money - cash, m0 - money(), .01) && m0 > money(), 'renflouer une caisse vide');
  m0 = money(); const am = get('arcade').money; assert(pick('dirt') && get('arcade').levels.wash === 1 && get('arcade').money === am && m0 - money() === 900, 'l’autolaveuse est payée par le QG, livrée dans l’entreprise fermée');
  const off = get('btp').offers.length; assert(pick('bid', 1) && get('btp').offers.length === off - 1, 'répondre à un appel d’offres sans entrer dans BuildFront');
  assert(pick('spec') && get('bakery').specials.length === 1, 'accepter une commande de CaféFront'); assert(pick('deal') && get('logi').deals.length === 1, 'signer un contrat de LogiFront');
  V = HO.pilotView(); D = P.decisions(V); const spec = D.find(d => d.id.startsWith('spec')); if (spec) { P.decide(spec, 1); assert(!P.decisions(HO.pilotView()).some(d => d.id === spec.id), 'une commande refusée ne revient pas'); }
  assert(!P.decisions(HO.pilotView()).some(d => ['bill', 'cash', 'dirt'].includes(d.id.split(':')[0]) && d.b === 'arcade'), 'ce qui est réglé disparaît'); assert(HO.pilotView().m.done.length === 5, 'les cinq dernières décisions restent affichées');
  // A business open in this page answers at once; one open in another page receives the order at its next turn.
  const live = A.loadArcade(store.get('flux-arcade-v1')); HO.syncMoney(live, 'arcade'); live.dirt = Array.from({ length: 24 }, (_, i) => ({ id: 2000 + i, x: 7, z: 1, k: 0 })); BG.startBackground('arcade'); clock += 200000; HO.syncMoney(live, 'arcade');
  assert(pick('dirt') && live.levels.wash === 2, 'dans la page du jeu, la décision agit tout de suite sur la partie en cours'); assert(live.mkt && live.mkt.news, 'la partie en cours connaît le marché');
  clock += 3000; const hq = JSON.parse(store.get('marketfront-holding')); hq.seen.arcade = { open: true, at: clock }; store.set('marketfront-holding', JSON.stringify(hq)); m0 = money();
  assert(HO.command('arcade', ['wash'], { fund: 5000, onLive: () => false, onSave: () => null }) === 'queued' && m0 - money() === 5000, 'ouverte dans un autre onglet : l’ordre attend'); const w = live.levels.wash; HO.syncMoney(live, 'arcade'); assert(live.levels.wash === w + 1, 'puis il est exécuté par la page du jeu'); }

console.log('— Équilibre sur la durée');
{ const run = (mode) => { store.clear(); seed = 5; clock += 1e7; const mk = () => ({ money: 3000, day: 3, helpers: [], levels: {}, unlocked: { dessert: true, soda: true, nuggets: true, coffee: true }, cows: [], lastDay: { revenue: 4000, bills: 150 } }); const s = mk();
    store.set('marketfront-holding', JSON.stringify({ v: 2, money: 60000, pend: {}, rules: {}, seen: {}, log: [], hist: [] })); store.set('flux-arcade-v1', JSON.stringify(s)); HO.syncMoney(s, 'arcade'); const m0 = HO.holdingMoney() + s.money; let ebe = 0;
    for (let d = 0; d < 60; d++) { for (let i = 0; i < 30; i++) { clock += 10000; HO.syncMoney(s, 'arcade'); if (mode && i % 10 === 0) { const V = HO.pilotView(); for (const x of P.decisions(V)) if (x.id.startsWith('ev')) P.decide(x, 0); } } s.lastDay = { revenue: 4000, bills: 150 }; s.money += 3850; s.day++; HO.syncMoney(s, 'arcade'); ebe += s.fin.last.ebe; }
    return { total: HO.holdingMoney() + s.money - m0, ebe: ebe / 60 }; };
  const lazy = run(false), keen = run(true), base = F.settle({ L: { revenue: 4000, bills: 150 }, kind: 'arcade', s: { helpers: [] }, opt: {}, cash: 1e6, day: 9 }).ebe;
  assert(lazy.ebe > base * .8 && lazy.ebe < base, `sans jamais répondre : bénéfice moyen ${base.toFixed(0)} → ${lazy.ebe.toFixed(0)} $ par jour`); assert(keen.ebe > lazy.ebe && keen.ebe < base * 1.12, `en répondant toujours : ${keen.ebe.toFixed(0)} $ par jour`); assert(keen.total > lazy.total - 2500, `trésorerie du groupe : ${keen.total.toFixed(0)} $ contre ${lazy.total.toFixed(0)} $`); }
Date.now = realNow; process.exit(0);

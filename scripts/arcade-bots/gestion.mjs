// BurgerFront — the manager's choices: prices, opening hours, advertising, reviews, clean floor, and what they cost in the accounts.
// Usage: node scripts/arcade-bots/gestion.mjs
let seed = 7; Math.random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const E = await import('../../dist/arcade-engine.js'), F = await import('../../dist/finance.js');
const assert = (c, m) => { if (!c) { console.error('ÉCHEC :', m); process.exit(1); } console.log('ok', m); };
const still = { x: 0, z: 0 }, near = (a, b, e = 1e-6) => Math.abs(a - b) < e;
const full = () => { const s = E.loadArcade({ schema: 1, player: {}, plots: [], money: 0, unlocked: Object.fromEntries([...E.STAFF_IDS, ...E.UNLOCKS.map(u => u.id)].map(id => [id, true])) }); s.eventTimer = 1e12; s.money = 1e6; return s; };
const run = (s, sec, dt = .05) => { for (let t = 0; t < sec; t += dt) { E.stepArcade(s, dt, still); s.eventTimer = 1e12; } };

console.log('— Prix');
{ const s = full(); assert(near(E.price(s, 'burger'), E.market(s, 'burger')), 'au départ, chaque produit est au prix du marché');
  assert(E.manage(s, 'price', 'burger', 1) && near(E.price(s, 'burger'), 9.45) && near(E.price(s, 'fries'), 4), 'un pas de +5 % sur un seul produit');
  for (let i = 0; i < 60; i++) E.manage(s, 'price', 'burger', 1); assert(s.prices.burger === E.PMAX && !E.manage(s, 'price', 'burger', 1), 'le prix a un maximum');
  for (let i = 0; i < 60; i++) E.manage(s, 'price', 'burger', -1); assert(s.prices.burger === E.PMIN, 'et un minimum');
  assert(!E.manage(s, 'price', 'tray', 1) && !E.manage(s, 'price', 'burger', .5) && !E.manage(s, 'price', '__proto__', 1) && !E.manage(s, 'ad', 'constructor', 1), 'demandes invalides refusées');
  assert(E.manage(s, 'market') && near(E.price(s, 'burger'), 9), 'retour au prix du marché');
  const count = r => { s.prices = { burger: r }; let n = 0; for (let i = 0; i < 4000; i++) { const w = { burger: 1 }; E.shop(s, w); n += w.burger; } return n / 4000; };
  assert(near(count(1), 1) && near(count(1.4), E.demand('burger', 1.4), .04) && near(count(.8), E.demand('burger', .8), .04), 'plus cher se vend moins, moins cher se vend plus');
  s.prices = {}; const t0 = E.visitMul(s); for (const k of E.GOODS) s.prices[k] = 1.4; assert(E.visitMul(s) < t0, 'une carte trop chère fait venir moins de monde');
  run(s, 200); assert(s.today.dear > 0 && s.notes.price < 3, `des clients repartent devant les prix (${s.today.dear}) et la note Prix baisse (${s.notes.price.toFixed(1)})`);
  s.prices = {}; run(s, 700); const h = E.historyOf(s, 'burger', 100); assert(h.length === 2 && h.every(x => x.v > 0) && h.filter(x => x.best).length === 1, 'l’historique compare les prix essayés et désigne le meilleur'); }

console.log('— Horaires');
{ const s = full(); assert(near(E.openLen(s), E.OPEN) && near(E.dayMul({ ...s, clock: 100 }), 1.2 * E.footfall(8 + 15 * 100 / 280)), 'les horaires de départ gardent exactement le rythme d’avant');
  s.clock = 0; assert(near(E.hourOf(s), 8), 'ouverture à 8 h'); s.clock = E.OPEN + .001; assert(!E.isOpen(s) && near(E.hourOf(s), 23, .01), 'fermeture à 23 h');
  s.clock = 50; assert(E.manage(s, 'hours', 'close', 1) && E.nextHours(s).close === 24 && E.openHours(s) === 15, 'un changement vaut pour le lendemain');
  run(s, E.DAY - 49); assert(E.openHours(s) === 16 && !s.hoursNext && s.clock < 5, 'le lendemain, les nouveaux horaires s’appliquent, et la journée dure toujours autant');
  for (let i = 0; i < 40; i++) { E.manage(s, 'hours', 'close', 1); E.manage(s, 'hours', 'open', -1); } const h = E.nextHours(s); assert(h.close - h.open <= 24 && h.close <= 30 && h.open >= 0, 'jamais plus de 24 h par jour');
  for (let i = 0; i < 40; i++) { E.manage(s, 'hours', 'close', -1); E.manage(s, 'hours', 'open', 1); } const g = E.nextHours(s); assert(g.close - g.open === E.MIN_HOURS, 'jamais moins de 4 h');
  const at = (open, close) => { const q = full(); q.hours = { open, close }; let t = 0; for (let i = 0; i < 3000; i++) { q.clock = i * .1; t += E.dayMul(q) * .1; } return t; };
  assert(at(8, 26) > at(8, 23) && at(6, 30) > at(8, 26) && at(11, 15) < at(8, 23) * .6, 'ouvrir plus longtemps amène plus de clients');
  assert(E.drainMul({ hours: { open: 8, close: 23 } }) === 1 && E.drainMul({ hours: { open: 6, close: 30 } }) > 2, 'sans nuit de repos, les batteries des robots se vident plus vite');
  const n = full(); n.hours = { open: 6, close: 30 }; run(n, E.DAY * 2); assert(Number.isFinite(n.rep) && n.day >= 3 && n.lastDay.night > 0, 'ouvert 24 h/24 : les jours s’enchaînent et la nuit se paie');
  const bill = h => { const q = full(); q.hours = h; q.clock = 1e9; q.supply = 0; E.stepArcade(q, .1, still); return q.bills.find(b => b.cat === 'energy').amount; }; assert(bill({ open: 6, close: 30 }) > bill({ open: 8, close: 23 }), 'l’électricité suit les heures d’ouverture'); }

console.log('— Publicité');
{ const old = E.createArcade(); delete old.ads; old.unlocked.megaphone = old.unlocked.ads1 = old.unlocked.ads2 = old.unlocked.ads3 = true; old.levels.pub = 4; old.paid = { 'pub#5': 120 }; old.money = 100;
  const s = E.loadArcade(JSON.parse(JSON.stringify(old))); assert(s.ads.aff.l === 7 && s.ads.aff.free === 7 && s.money === 220 && s.levels.pub == null, 'les pubs déjà achetées deviennent des affiches gratuites, et un achat entamé est remboursé');
  assert(E.adsMul(s) > 1.7 && near(E.adsMul(s) / (1 + 1.05 + .2 * 4), 1, .08), 'leur effet reste le même qu’avant'); const again = E.loadArcade(JSON.parse(JSON.stringify(s))); assert(again.ads.aff.l === 7 && again.money === 220, 'la conversion ne se fait qu’une fois');
  assert(!E.manage(s, 'ad', 'aff', -1) && E.adsCost(s) === 0, 'les niveaux déjà payés ne coûtent rien et restent');
  const m0 = E.adsMul(s); assert(E.manage(s, 'ad', 'net', 1) && E.adsMul(s) > m0, 'réseaux sociaux : effet immédiat'); const h0 = s.ads.net.heat; run(s, 300); assert(s.ads.net.heat < h0, 'mais le public se lasse');
  const q = full(); q.unlocked.megaphone = true; E.manage(q, 'ad', 'aff', 1); const a0 = q.ads.aff.eff; assert(a0 < .01, 'affiches : rien tout de suite'); run(q, 300); assert(q.ads.aff.eff > .8, 'presque tout l’effet après une journée');
  q.money = 1e6; for (let i = 0; i < 3; i++) E.manage(q, 'ad', 'net', 1); q.clock = E.DAY - .01; run(q, E.DAY + .1); assert(near(q.lastDay.ads, 60 * 6 + 45, 6), `une journée de campagne coûte ce qui est affiché (${q.lastDay.ads.toFixed(0)} $)`);
  const gains = [1, 2, 3, 4, 5].map(l => { const z = full(); z.ads.net.l = l; return E.adsMul(z); }); assert(gains.every((g, i) => i < 2 || g - gains[i - 1] < gains[i - 1] - gains[i - 2]), 'chaque niveau rapporte un peu moins que le précédent');
  const p = full(); for (let i = 0; i < 5; i++) E.manage(p, 'ad', 'net', 1); p.money = 0; p.helpers = []; p.cashiers = [null, null]; p.customers = []; p.drive.cars = []; E.stepArcade(p, .05, still); assert(p.ads.off && p.money >= 0, 'caisse vide : campagnes en pause, jamais de dette');
  const r = full(); const v0 = E.visitMul(r); assert(E.manage(r, 'promo', 'burger') && near(E.price(r, 'burger'), 7.2) && E.visitMul(r) > v0, 'promotion : −20 % et plus de monde'); const pull = E.promoPull(r); run(r, 600); assert(E.promoPull(r) < pull * .7, 'une promotion s’use'); assert(E.manage(r, 'promo', null) && r.promo === null, 'on peut l’arrêter'); }

console.log('— Avis');
{ const s = full(), rep = s.rep; const r0 = s.rep = 3; for (let i = 0; i < 60; i++) E.review(s, { wait: 5, dear: 1, miss: 0 }); assert(s.rep > r0 + 1 && s.rep <= 5, 'des clients contents font monter la note');
  for (let i = 0; i < 80; i++) E.review(s, { wait: 60, dear: 1, miss: 0 }, { lost: true }); assert(s.rep < 2 && E.topGripe(s)?.k === 'wait', 'l’attente la fait chuter, et le panneau dit pourquoi');
  s.dirt = Array.from({ length: 40 }, (_, i) => ({ id: i, x: 6, z: 1, k: 0 })); s.gripes = { wait: 0, price: 0, choice: 0, clean: 0 }; for (let i = 0; i < 60; i++) E.review(s, { wait: 5, dear: 1, miss: 0 }); assert(E.topGripe(s)?.k === 'clean' && s.notes.clean < 2, 'un sol sale est la plainte principale');
  assert(s.reviews.length <= 8 && s.reviews.every(r => r.text && r.stars >= 1 && r.stars <= 5), 'les derniers avis sont gardés, en nombre limité'); }

console.log('— Propreté');
{ const s = full(); run(s, 600); assert(s.dirt.length > 5 && s.dirt.length <= E.MAX_SPOTS && s.dirt.every(d => E.onFloor(d.x, d.z)), `les clients salissent le sol (${s.dirt.length} taches, propreté ${E.cleanliness(s)} %)`);
  const d = s.dirt[0], n = s.dirt.length; s.player.x = d.x; s.player.z = d.z; E.stepArcade(s, .05, { x: .3, z: 0 }); assert(s.dirt.length < n, 'marcher sur une tache la nettoie');
  s.dirt = Array.from({ length: 20 }, (_, i) => ({ id: 1e6 + i, x: 6, z: 1, k: 0 })); assert(!E.inspectionOk(s), 'le contrôle d’hygiène regarde aussi le sol');
  const p = E.washPrice(s), m = s.money; assert(E.manage(s, 'wash') && s.money === m - p && E.washLevel(s) === 1 && E.washPrice(s) > p, 'autolaveuse achetée, niveau suivant plus cher');
  run(s, 300); assert(E.cleanliness(s) > 85, `elle nettoie toute seule (${E.cleanliness(s)} %)`); assert(E.washRate(12) > E.washRate(3) && E.manage(s, 'wash'), 'niveaux sans limite, toujours plus rapides');
  const a = full(); a.away = true; for (let i = 0; i < 1200; i++) { a.away = true; run(a, .5, .1); } assert(E.cleanliness(a) >= E.CLEAN_OK - 3, `en votre absence le sol ne se dégrade pas au-delà de ${E.cleanliness(a)} %`);
  const z = full(); z.replica = true; z.customers = [{ ...z.customers[0] }]; run(z, 1); assert(z.dirt.length === 0, 'la copie d’un invité ne crée pas de tache elle-même'); }

console.log('— Comptabilité et prévision');
{ const s = full(), base = { revenue: 4000, bills: 300, fees: 0 }, k = { kind: 'arcade', s, opt: {}, cash: 1e6, day: 9, avg: 4000 }, a = F.settle({ L: base, ...k }), b = F.settle({ L: { ...base, own: 500 }, ...k });
  assert(near(a.ebe - b.ebe, 500, .02) && near(a.paid - b.paid, a.is - b.is, 1), 'les choix du directeur pèsent en entier sur le bénéfice, sans être payés deux fois');
  const f0 = E.forecast(s, { priceOf: x => E.price(s, x) }); s.ads.aff.l += 3; const f1 = E.forecast(s, { priceOf: x => E.price(s, x) }); assert(f1.visitors > f0.visitors && f1.own > f0.own, 'la prévision suit les choix, coût compris');
  const t = E.loadArcade(JSON.parse(JSON.stringify(s))); run(t, 60); assert(t.ads.aff.l === s.ads.aff.l, 'tout est dans la sauvegarde');
  const o = JSON.parse(JSON.stringify(E.createArcade())); for (const x of ['prices', 'hist', 'hours', 'ads', 'promo', 'tired', 'notes', 'gripes', 'reviews', 'dirt']) delete o[x]; o.today = { revenue: 5, served: 1, tips: 0, lost: 0, bills: 0 }; const u = E.loadArcade(o); run(u, 320); assert(Number.isFinite(u.lastDay.came) && Number.isFinite(u.rep) && Number.isFinite(u.money), 'une ancienne sauvegarde reprend sans valeur aberrante'); }
console.log('\ngestion : tout est bon');

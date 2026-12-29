// BusinessFront — the player's own wealth (dist/wealth.js, holding.js): investments, flats to let, way of life, goals, bills, long play.
// Usage: node scripts/arcade-bots/wealth.mjs
const store = new Map();
globalThis.localStorage = { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const W = await import('../../dist/wealth.js'), HO = await import('../../dist/holding.js'), H = await import('../../dist/hq-engine.js'), { money } = await import('../../dist/money.js');
const assert = (c, m) => { if (!c) { console.error('ÉCHEC :', m); process.exit(1); } console.log('ok', m); };
const near = (a, b, e = .02) => Math.abs(a - b) <= e * Math.max(1, Math.abs(b));
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const MS = W.MONTH * 1000, run = (o, w, months, each) => { for (let i = 0; i < months; i++) { W.tick(o, w, o.at + MS, rnd); each?.(i); } };

console.log('— Placements');
{ const o = W.newOwn(0), w = { me: 1000 }; assert(W.fortune(o, w) === 1000 && W.prestige(o) === 0 && W.titleOf(o) === 'Locataire', 'au départ : seulement votre compte');
  assert(!W.act(o, w, 'save', null, -5) && !W.act(o, w, 'save', null, NaN) && !W.act(o, w, 'fund', 'rien', 100) && !W.act(o, w, 'buy', 'studio', 1) && w.me === 1000, 'montant absurde, placement inconnu ou trop cher : refusé, rien ne bouge');
  assert(W.act(o, w, 'save', null, 1e9) && o.save === 1000 && w.me === 0 && W.act(o, w, 'unsave', null, 400) && w.me === 400, 'livret : on ne verse que ce qu’on a, on retire quand on veut');
  w.me = 1e6; W.act(o, w, 'save', null, 1e9); assert(o.save === W.SAVE.cap, 'livret : plafonné'); const m0 = w.me; run(o, w, 12); assert(near(w.me - m0, W.SAVE.cap * W.SAVE.rate, .01), `un an de livret plein : +${money(w.me - m0)} sans impôt`); }
{ const o = W.newOwn(0), w = { me: 1e6 }; W.act(o, w, 'fund', 'world', 1e6); assert(w.me === 0 && near(W.fundValue(o, 'world'), 990000), 'fonds : 1 % de frais d’entrée'); const f = o.funds.world;
  f.p = 120; const gain = f.q * 120 * .99 - f.cost; W.act(o, w, 'unfund', 'world', 1); assert(near(w.me, f.cost + 1e6 + gain * .7) && f.q === 0, 'vente en gain : 30 % d’impôt sur le gain seulement');
  const a = w.me; W.act(o, w, 'fund', 'bold', 1e5); f.p = 100; o.funds.bold.p = 80; W.act(o, w, 'unfund', 'bold', 1); assert(o.loss > 0 && w.me < a, 'vente en perte : la perte se déduira du prochain gain');
  w.me = 1e12; W.act(o, w, 'fund', 'bold', 1e12); assert(o.funds.bold.cost === W.FUNDS.bold.cap && !W.act(o, w, 'fund', 'bold', 1000), 'chaque fonds a un plafond'); }
for (const k of Object.keys(W.FUNDS)) { const o = W.newOwn(0), w = { me: 0 }; let mn = 1e9, mx = 0; run(o, w, 4000, () => { mn = Math.min(mn, o.funds[k].p); mx = Math.max(mx, o.funds[k].p); }); assert(mn >= 20 && mx <= 400 && o.funds[k].hist.length <= 36, `${W.FUNDS[k].name} : cours entre ${mn.toFixed(0)} et ${mx.toFixed(0)} en 4 000 mois, autour de 100`); }

console.log('— Biens loués');
for (const k of Object.keys(W.REALTY)) { const o = W.newOwn(0), w = { me: 0 }; for (const q of W.GOALS) o.done[q.id] = 1; w.me = W.flatCost(k) * 20; assert(W.act(o, w, 'buy', k, 20) && near(w.me, 0, 1), `${W.REALTY[k].name} : achat de 20 biens`); const want = W.yearly(o).rent, inv = W.flatCost(k) * 20; w.me = 0; let tax = 0; run(o, w, 240, () => { tax += o.last.isf; });
  const y = (w.me + tax) / 20 / inv, e = want / inv; assert(y > .02 && y < .06 && Math.abs(y - e) < .008, `  rendement net ${(y * 100).toFixed(1)} % par an (annoncé ${(e * 100).toFixed(1)} %)`); }
{ const o = W.newOwn(0), w = { me: 1e9 }; assert(W.locked(o, 'tower') && !W.act(o, w, 'buy', 'tower', 1), 'les gros biens demandent du standing'); W.act(o, w, 'buy', 'studio', 1); const r0 = W.rentOf(o, 'studio'); assert(W.act(o, w, 'renov', 'studio', 1) && W.rentOf(o, 'studio') > r0, 'rénover rapporte plus'); const m = w.me; assert(W.act(o, w, 'sell', 'studio', 5) && o.flats.studio.n === 0 && w.me > m && w.me < 1e9, 'revendre tout de suite coûte de l’argent'); }
for (const k of Object.keys(W.REALTY)) { const o = W.newOwn(0), f = o.flats[k]; f.n = 1; const years = () => W.renovCost(o, k) / W.renovGain(o, k), first = years(), buy = W.flatCost(k) / (W.rentOf(o, k) * .7); f.renov = 10; assert(first < 9 && first < buy / 3 && years() > buy && W.rentUp(500) <= 1.8, `${W.REALTY[k].name} : première rénovation remboursée en ${first.toFixed(1)} ans, sans emballement`); }
{ const o = W.newOwn(0), w = { me: 1e9 }; W.act(o, w, 'buy', 'studio', 1); const c0 = W.renovCost(o, 'studio'), g = W.renovGain(o, 'studio'), y0 = W.yearly(o).rent; W.act(o, w, 'renov', 'studio', 1); assert(near(W.yearly(o).rent - y0, g, .01), 'le gain annoncé est celui obtenu'); assert(W.flatCost('studio', 1) === W.flatCost('studio') + c0, 'un bien ajouté paie la même rénovation'); W.act(o, w, 'sell', 'studio', 1); assert(o.flats.studio.renov === 0, 'tout vendre remet la rénovation à zéro'); }

console.log('— Train de vie');
for (const k of Object.keys(W.GOODS)) { const o = W.newOwn(0), w = { me: 1e12 }; let last = 0; for (let l = 1; l <= 12; l++) { const c = W.goodCost(o, k); assert(c > 0 && W.stepPrice(k, l) > last, `${W.stepName(k, l)} : ${money(W.stepPrice(k, l))}`); last = W.stepPrice(k, l); W.act(o, w, 'good', k, 1); }
  const v0 = o.goods[k].v; run(o, w, 60); assert(o.goods[k].v <= v0 && o.goods[k].v >= last * W.GOODS[k].floor * .999, `  au bout de 5 ans : ${Math.round(o.goods[k].v / v0 * 100)} % de sa valeur`); const m = w.me; assert(W.act(o, w, 'ungood', k, 1) && o.goods[k].l === 0 && w.me > m && w.me < 1e12, '  revente avec commission, jamais de gain'); }
{ const o = W.newOwn(0), w = { me: 0 }; w.me = W.goodCost(o, 'boat'); W.act(o, w, 'good', 'boat', 1); run(o, w, 5); assert(o.due > 0 && o.goods.boat.l === 1 && W.fortune(o, w) < o.goods.boat.v, 'sans argent, les factures s’accumulent'); run(o, w, 1); assert(o.goods.boat.l === 0 && o.due === 0 && w.me > 0, 'au bout de 6 mois, le bien est vendu pour les payer'); }
{ const o = W.newOwn(0), w = { me: 1e6 }; W.act(o, w, 'good', 'home', 1); const m = w.me; W.tick(o, w, 1000 * MS, rnd); assert(o.month === 1 && w.me > m * .99, 'après une longue absence, un seul mois est compté'); W.tick(o, w, 5, rnd); assert(o.at === 5 && o.month === 1, 'une horloge qui recule ne casse rien'); }

console.log('— Objectifs et durée');
{ const o = W.newOwn(0), w = { me: 0 }; let mx = 0; for (let m = 0; m < 12000; m++) { w.me += 50000; W.tick(o, w, o.at + MS, rnd); W.act(o, w, 'save', null, w.me); if (m % 6 === 0) { for (const k of Object.keys(W.GOODS)) if (W.goodCost(o, k) < w.me * .2) W.act(o, w, 'good', k, 1); for (const k of ['tower', 'shop', 'block', 'villa', 'flat', 'studio']) W.act(o, w, 'buy', k, 1e6); for (const k of ['bold', 'world', 'calm']) W.act(o, w, 'fund', k, w.me); }
    mx = Math.max(mx, W.yearly(o).passive); if ([240, 2400, 11999].includes(m)) console.log(`   mois ${m} : fortune ${money(W.fortune(o, w))}, ${money(W.yearly(o).passive)} par an sans travailler, standing ${W.prestige(o)} (${W.titleOf(o)})`); }
  assert(mx < 1e8 && W.fortune(o, w) < 5e10 && Number.isFinite(W.fortune(o, w)), `1 000 ans de jeu : jamais plus de ${money(mx)} par an sans travailler, pas d’emballement`);
  assert(Object.keys(o.done).length >= 12 && o.log.length <= 40 && o.hist.length <= 120, `${Object.keys(o.done).length} objectifs sur ${W.GOALS.length}, sauvegarde qui reste petite (${JSON.stringify(o).length} octets)`);
  const back = W.fixOwn(JSON.parse(JSON.stringify(o)), 1); assert(JSON.stringify(back) === JSON.stringify(o), 'la sauvegarde se recharge à l’identique');
  const y = W.yearly(Object.assign(W.newOwn(0), { flats: { ...W.newOwn(0).flats, tower: { n: 1e4, cost: 1, renov: 0, empty: 0, works: 0, net: 0 } } })); assert(y.passive >= 0, 'l’impôt sur la fortune ne dépasse jamais ce que rapportent les placements'); }
for (const bad of [null, 5, {}, { save: -3, funds: { bold: null }, flats: { studio: { n: 'x' } }, goods: { car: { l: -2, v: NaN } }, done: 3, hist: 'a', log: null }]) { const o = W.fixOwn(bad, 0), w = { me: 1e6 }; run(o, w, 3); assert(Number.isFinite(W.fortune(o, w)) && W.act(o, w, 'good', 'car', 1), 'sauvegarde abîmée ou ancienne : réparée'); }

console.log('— Au QG');
store.set('marketfront-holding', JSON.stringify({ v: 2, money: 5000, pend: {}, rules: {}, seen: {}, log: [], hist: [], fin: { me: 40000 } }));
assert(HO.ownView().fortune === 40000 && HO.netWorth() === 5000, 'une partie d’avant s’ouvre : votre compte est intact, la fortune du groupe reste à part');
assert(HO.ownAct('good', 'car', 1) && HO.myMoney() === 25000 && HO.ownView().o.goods.car.l === 1 && HO.holdingMoney() === 5000, 'une voiture se paie avec votre argent, jamais avec celui du QG');
const s = H.createHq(); assert(H.walkable(H.OWN.x, H.OWN.z, s) && !H.walkable(-25, 5, s) && !H.walkable(-25, -10, s), 'on marche dans l’allée de la propriété, pas dans le lac');
Object.assign(s, { x: -10, z: H.OWN.z }); for (let i = 0; i < 400 && s.x > H.OWN.x; i++) H.moveHq(s, .05, { x: -1, z: 0 }); assert(H.spotAt(s)?.kind === 'own', 'du hall, on y va à pied par l’ouverture à gauche');
console.log('\nLe patrimoine personnel : tout est vert.');

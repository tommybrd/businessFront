// BusinessFront — « Implantations »: a trade from its home market to the world (dist/expand.js, holding.js).
// Usage: node scripts/arcade-bots/expand.mjs
const store = new Map();
globalThis.localStorage = { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
globalThis.addEventListener ??= () => {};
const X = await import('../../dist/expand.js'), FIN = await import('../../dist/finance.js');
const HO = await import('../../dist/holding.js'), BK = await import('../../dist/bakery-engine.js');
const assert = (c, m) => { if (!c) { console.error('ÉCHEC :', m); process.exit(1); } console.log('ok', m); };
const rec = () => JSON.parse(store.get('marketfront-holding')), edit = f => { const h = rec(); f(h); store.set('marketfront-holding', JSON.stringify(h)); };
const rich = () => true, yr = (c, k, n = 4) => X.totals(c, k, n);

console.log('— Règles');
{ const c = X.fresh(98e3); let m = 0; const pay = n => m >= n ? (m -= n, true) : false;
  assert(!X.ready(c, 'camping', 4, 39) && !X.ready(c, 'camping', 3.9, 50) && X.ready(c, 'camping', 4, 40), 'la région demande 40 % du marché local et une note de 4');
  assert(!X.enter(c, 'camping', 4, 50, pay) && c.scope === 0, 'sans argent, rien ne s’ouvre'); m = 1e6; assert(X.enter(c, 'camping', 4, 50, pay) && c.scope === 1 && m === 1e6 - X.enterPrice(X.fresh(98e3)), 'la région s’ouvre et se paie une fois');
  assert(!X.act(c, 'camping', 'sud', 'own', 1, 4, pay) && !X.act(c, 'camping', 'r1', 'ad', 1, 4, pay), 'pas de site dans un pays fermé, pas d’adaptation sans site');
  assert(X.act(c, 'camping', 'r1', 'own', 1, 4, pay) === 1 && c.mk.r1.own === 0, 'un site construit n’ouvre pas tout de suite'); for (let i = 0; i < 3; i++) X.month(c, 'camping', 4);
  assert(c.mk.r1.own === 1 && yr(c, 'camping').rev > 0, 'il ouvre après trois mois'); const riv = Math.max(...c.mk.r1.riv);
  assert(X.act(c, 'camping', 'r1', 'buy', 1, 4, pay) === 1 && c.mk.r1.own === 2 && Math.max(...c.mk.r1.riv) < riv, 'un rachat ouvre aussitôt et réduit un concurrent');
  const a = yr(c, 'camping').rev; X.act(c, 'camping', 'r1', 'ad', 1, 4, pay); assert(yr(c, 'camping').rev > a, 's’adapter fait vendre plus'); assert(yr(c, 'camping', 5).rev > yr(c, 'camping', 3).rev, 'une meilleure note fait vendre plus partout'); }
{ const few = X.fresh(98e3), many = X.fresh(98e3); few.scope = many.scope = 1; few.mk.r1.own = 6; many.mk.r1.own = 60; many.dir = few.dir = 12;
  assert(X.share(many, 'camping', 'r1', 5) <= 60.0001 && X.adds(many, 'camping', 'r1', 5) < X.adds(few, 'camping', 'r1', 5) * .3, 'un marché sature sous 60 %'); many.dir = 1; assert(X.care(many) === .5, 'une direction débordée ralentit le réseau, jamais de plus de moitié'); }
for (const kind of Object.keys(X.TRADE)) { const c = X.fresh(1e9); c.scope = 3; c.dir = 40; for (const [id, m] of Object.entries(c.mk)) { m.own = 5000; m.ad = 30; } const t = yr(c, kind, 5);
  assert(t.rev < 12e9 && t.net / t.rev > .05 && t.net / t.rev < .3 && new Set(X.TRADE[kind].riv.split('|')).size === 27, `${kind} : au plus ${(t.rev / 1e9).toFixed(1)} Md € par an, ${Math.round(100 * t.net / t.rev)} % de résultat, 27 concurrents`); }
{ const T = Object.values(X.TRADE), sig = T.map(t => [t.cost, t.time, t.marg, t.roy, t.raw, t.syn].join()); assert(new Set(sig).size === T.length && new Set(T.map(t => t.trait)).size === T.length, 'chaque métier a ses propres chiffres et sa particularité'); }
{ const e = X.fixExp({ c: { camping: { scope: 9, F: 'x', mk: { r1: { own: -2, q: [['own', 2, 1], ['zz', 1, 1]] } } }, inconnu: {} } }), c = e.c.camping; assert(!e.c.inconnu && c.scope === 3 && c.mk.r1.own === 0 && c.mk.r1.q.length === 1 && c.mk.asi.riv.length === 3, 'une sauvegarde abîmée est réparée'); }

console.log('— Anciens niveaux de réseau');
for (const [n, year] of [[1, 3e5], [4, 4e6], [10, 8e7]]) { const c = X.convert(X.newExp(), 'bakery', n, year, 4), lost = year - year / X.netMult(n), got = yr(c, 'bakery').rev; assert(got >= lost * .99 && c.scope >= 1 && X.care(c) === 1, `niveau ${n} : ${Math.round(lost / 1e3)} k € de ventes deviennent ${X.sitesOf(c)} sites (${Math.round(got / 1e3)} k €)`); }
{ const s = BK.GAME.load(JSON.parse(JSON.stringify(BK.GAME.create()))); s.levels.net = 3; s.day = 20; s.rep = 4.3; s.lastDay = { day: 19, revenue: 1e5 }; s.money = 5e4;
  const again = BK.GAME.load(JSON.parse(JSON.stringify(s))); assert(again.levels.net === 3, 'le niveau payé survit au chargement'); assert(!BK.GAME.upgrades(again).some(u => u.id === 'net'), 'il n’est plus en vente dans le jeu');
  HO.syncMoney(again, 'bakery'); assert(again.levels.net === 0 && again.impl?.n > 1 && rec().exp.c.bakery.scope >= 1, `CaféFront passe à ${again.impl.n} boutiques au QG`); const k = rec().exp.c.bakery; HO.syncMoney(again, 'bakery'); assert(JSON.stringify(rec().exp.c.bakery.mk) === JSON.stringify(k.mk), 'une seule fois'); store.set('flux-bakery-v1', JSON.stringify(again)); }

console.log('— Au QG');
{ const K = 'flux-bakery-v1', till = () => JSON.parse(store.get(K)).money, fill = v => { const o = JSON.parse(store.get(K)); o.money = v; store.set(K, JSON.stringify(o)); };
  const realNow = Date.now; let T = realNow(); Date.now = () => T; const go = sec => { for (let t = 0; t < sec; t += 4) { T += 4000; HO.heartbeat(); } };
  HO.heartbeat(); T += 5000; HO.heartbeat(); fill(0); edit(h => { h.money = 0; h.exp.c.bakery.t = 0; }); const V = HO.expView('bakery'); assert(V.home.n === 1 && V.c.scope >= 1 && V.sec === 90, 'la page de CaféFront se lit'); const net = X.totals(V.c, 'bakery', V.note).net;
  // Shops wear out and have their own surprises, so what is announced changes every month: the money must follow it month by month.
  let told = 0, worst = 0; for (let i = 0; i < 12; i++) { const W = HO.expView('bakery'), month = X.totals(W.c, 'bakery', W.note).net / 12, had = till(); go(90); told += month; worst = Math.max(worst, Math.abs((till() - had) / month - 1)); } go(8);
  const got = till(); assert(rec().money === 0, 'le QG ne touche rien sans l’avoir demandé'); assert(Math.abs(got / told - 1) < .02 && worst < .08, `en une année de jeu, la caisse reçoit ${Math.round(got)} € (annoncé mois par mois ${Math.round(told)} €, écart d’un mois au plus ${(100 * worst).toFixed(1)} %)`);
  assert(got < net * 1.02 && got > net * .9, `laissé seul, le réseau rapporte ${Math.round(100 - 100 * got / net)} % de moins que le premier jour`);
  assert(rec().log.some(l => /de résultat sur l’année/.test(l[3])), 'le journal du QG le dit une fois par an'); const w = HO.maView().rows.bakery; assert(w.network > 0 && w.value > w.network, 'le réseau compte dans la valeur de l’entreprise');
  fill(1e6); const before = till(), one = X.price(HO.expView('bakery').c, 'bakery', 'r1', 'own'); assert(HO.expDo('bakery', 'own', 'r1', 5) === 5 && Math.round(before - till()) === 5 * one && rec().money === 0, 'cinq sites d’un coup, au prix annoncé, payés par la caisse');
  { edit(h => { h.money = 1e9; }); fill(10); assert(!HO.expDo('bakery', 'own', 'r1', 1) && HO.expView('bakery').money === 10, 'caisse vide : l’argent du QG ne sert pas à sa place'); edit(h => { h.money = 0; h.rules.bakery = { sweep: .5 }; }); fill(0); go(90); const up = rec().money, t = till(); assert(up > 0 && Math.abs(up - t) < 2, 'versement automatique à 50 % : la moitié du mois monte au QG'); edit(h => { h.rules = {}; }); }
  { fill(1e6); const seen = open => edit(h => { h.seen.bakery = { at: T, open, day: 20, money: 1e6 }; }); seen(true); const m = HO.expView('bakery').money, p = X.price(HO.expView('bakery').c, 'bakery', 'r2', 'own'); assert(m === 1e6 && HO.expDo('bakery', 'own', 'r2', 1) === 1 && till() === 1e6 && Math.round(HO.expView('bakery').money) === 1e6 - p, 'jeu ouvert dans un autre onglet : la dépense l’attend, et ne se dépense pas deux fois'); seen(false); HO.heartbeat(); assert(Math.round(till()) === 1e6 - p && !rec().net.bakery, 'puis sort de la caisse une seule fois'); }

  edit(h => { h.ma.out.bakery = .4; h.gov.c.bakery = { ...(h.gov.c.bakery ?? {}), conf: 20, hold: { fund: .4 } }; }); assert(HO.expView('bakery').refused && !HO.expDo('bakery', 'own', 'r1', 1) && Math.abs(HO.expView('bakery').part - .6) < 1e-9, 'des actionnaires mécontents refusent une ouverture, et touchent leur part');
  assert(!HO.expDo('gym', 'enter') && !HO.expDo('bakery', 'fr', 'zz'), 'un ordre impossible est refusé'); Date.now = realNow; }
console.log('Implantations : tout est vert.');

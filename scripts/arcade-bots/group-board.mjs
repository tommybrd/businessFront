// BusinessFront — the committee of the group (dist/group-board.js) and the shares the player buys with the account « Moi » (dist/wealth.js, holding.js).
// Usage: node scripts/arcade-bots/group-board.mjs
const store = new Map();
globalThis.localStorage = { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
globalThis.addEventListener ??= () => {};
const GB = await import('../../dist/group-board.js'), BD = await import('../../dist/board.js'), FIN = await import('../../dist/finance.js'), I = await import('../../dist/instances.js');
const HO = await import('../../dist/holding.js'), BG = await import('../../dist/background.js'), OWN = await import('../../dist/wealth.js'), CR = await import('../../dist/comex-room.js').catch(() => null);
const assert = (c, m) => { if (!c) { console.error('ÉCHEC :', m); process.exit(1); } console.log('ok', m); };
const near = (a, b, e = 1e-6) => Math.abs(a - b) < e;
const rec = () => JSON.parse(store.get('marketfront-holding')), edit = f => { const h = rec(); f(h); store.set('marketfront-holding', JSON.stringify(h)); };
const later = s => edit(h => { h.gov.grp.at -= s * 1000; });

console.log('— Règles du comex du groupe');
{ const full = (g, lv = 0) => GB.fixGrp({ m: Object.fromEntries(BD.ALL.map(k => [k, { g, lv }])) });
  assert(JSON.stringify(GB.effects(GB.newGrp(), 1e8)) === JSON.stringify({ save: 0, loan: 0, deal: 0, bid: 0, off: 0, dg: null }), 'sans personne, aucun effet');
  const pays = (rev, g, x = {}) => { const G = full(g); return BD.ALL.reduce((t, k) => t + (GB.gainG(k, G.m[k], { rev, ...x }) ?? 0), 0) / GB.costG(G, rev); };
  assert(pays(2e5, 0) < 1, `un petit groupe n’y gagne rien (${pays(2e5, 0).toFixed(2)})`);
  const big = [1e7, 1e8, 1e9, 1e10].map(r => pays(r, 1, { roll: r * .02, loan: r * .01 })); assert(big.every(v => v > .8 && v < 4), `un grand groupe s’y retrouve, sans s’envoler (${big.map(v => v.toFixed(2)).join(' · ')})`);
  const E = GB.effects(full(2, 60), 1e12); assert(E.save < .06 && E.loan < .3 && E.deal < .2 && E.bid < .15 && E.off < .5, `même formé au maximum, les effets restent bornés (${JSON.stringify(E)})`);
  assert(GB.effects({ ...full(2), off: 1 }, 1e9).save === 0, 'non payé, il ne travaille pas');
  assert(!GB.fixGrp({ m: { fin: { g: 9 }, x: { g: 0 }, ops: { g: 1, lv: 'a' } }, mand: 'zz' }).m.fin && GB.fixGrp(null).mand === 'pr', 'une sauvegarde abîmée est réparée'); }

console.log('— Au QG');
const E = BG.ENGINES.bakery, m = await E.mod(), key = I.keyOf('bakery'); let s = m.GAME.create(); s.money = 4e5;
store.set('marketfront-holding', JSON.stringify({ v: 2, money: 5e6, pend: {}, rules: {}, seen: {}, log: [], hist: [] }));
const save = () => store.set(key, JSON.stringify(s)); let day = s.day;
const play = n => { const end = s.day + n; while (s.day < end) { E.step(m, s, .1); if (s.day !== day) { day = s.day; HO.settleClosed('bakery', s); save(); } } };
save(); HO.settleClosed('bakery', s); play(8); HO.heartbeat();
{ const q = HO.holdingMoney(); for (const k of BD.ALL) assert(HO.grpDo('hire', k, 1), `${GB.GS[k].n} : nomination`);
  assert(!HO.grpDo('hire', 'fin', 2) && HO.holdingMoney() === q, 'un seul membre par poste, et rien à payer le jour même');
  const V = HO.grpView(); assert(V.cost > 0 && V.E.save > 0 && V.E.dg === 'pr', `les salaires s’affichent (${Math.round(V.cost)} € par an)`);
  const m0 = HO.holdingMoney(); HO.heartbeat(); assert(HO.holdingMoney() === m0, 'pas de paie avant la fin du mois'); later(90); HO.heartbeat(); const paid = m0 - HO.holdingMoney(); assert(near(paid, V.cost / FIN.MONTHS, V.cost * .02 + 2), `un mois de salaires quitte le QG (${paid} €)`);
  HO.heartbeat(); assert(HO.holdingMoney() === m0 - paid, 'une seule fois par mois');
  play(1); assert(s.gov.cx.some(l => l[0] === '🏛️'), 'l’entreprise voit le comex du groupe'); if (CR) assert(CR.seatsOf(s.gov).length === 0, 'mais sa salle reste vide : personne n’y est nommé');
  HO.boardDo('bakery', 'hire', 'fin', 0); play(1); if (CR) assert(CR.seatsOf(s.gov).join() === 'fin', 'un membre nommé dans l’entreprise s’assoit dans la salle');
  assert(rec().gov.c.bakery.off > 0, 'les salaires du comex de l’entreprise baissent');
  const lv = HO.holdingMoney(); assert(HO.grpDo('train', 'ops') && HO.holdingMoney() < lv && rec().gov.grp.m.ops.lv === 1, 'former coûte et fait progresser'); assert(HO.grpDo('mand', 'am') || HO.grpDo('mand', Object.keys(BD.MAND)[2]), 'le mandat se règle');
  edit(h => { h.money = 3; }); later(90); HO.heartbeat(); assert(HO.holdingMoney() >= 0 && rec().gov.grp.off === 1 && HO.grpView().E.save === 0, 'QG à sec : ni dette ni travail');
  edit(h => { h.money = 5e6; }); later(90); HO.heartbeat(); assert(rec().gov.grp.off === 0 && HO.grpView().E.save > 0, 'payé de nouveau, il reprend');
  const b = HO.groupBooks(); assert(b, 'le bilan du groupe se lit'); for (const k of BD.ALL) assert(HO.grpDo('fire', k), `${GB.GS[k].n} : départ`); assert(HO.grpView().E.save === 0 && !rec().gov.c.bakery.off, 'sans lui, tout revient comme avant'); }

console.log('— Parts achetées avec « Moi »');
{ const me = () => rec().fin.me, row = () => HO.sharesView().find(r => r.id === 'bakery'); edit(h => { h.fin.me = 0; }); assert(!HO.shareDo('bakery', 1) && !HO.shareDo('bakery', -1), 'sans argent ni part, rien ne se passe');
  const v5 = Math.round(row().price * 5); edit(h => { h.fin.me = Math.ceil(row().price * 1.5); }); const q0 = HO.holdingMoney(), r = row(); assert(near(r.buy, .01), 'trop cher par 5 % : on peut acheter 1 %'); const p1 = HO.shareDo('bakery', 1); assert(p1 > 0 && HO.holdingMoney() === q0 + p1 && near(row().me, .01), `1 % acheté, ${p1} € au QG`);
  edit(h => { h.fin.me = v5 * 30; }); const m0 = me(), q1 = HO.holdingMoney(), p = HO.shareDo('bakery', 1); assert(near(row().me, .06) && near(m0 - me(), p, 1) && HO.holdingMoney() === q1 + p, 'puis 5 % d’un coup, de compte à compte, sans création d’argent');
  for (let i = 0; i < 40; i++) HO.shareDo('bakery', 1); const L = HO.boardView().rows.bakery.L; assert(near(row().me, .49) && BD.outside(L) <= .4901 && !row().buy, 'le groupe garde toujours 51 %'); assert(!HO.boardView().rows.bakery.refused && BD.others(L) < 1e-9, 'vous ne votez jamais contre vous-même');
  const o = HO.ownView(), f0 = o.fortune; edit(h => { h.own.eq = 0; }); assert(o.o.eq > 0 && near(o.o.eq, row().worth, 2) && near(OWN.fortune({ ...o.o, eq: 0 }, o.w), f0 - o.o.eq, 1), 'vos parts comptent dans votre fortune');
  HO.boardDo('bakery', 'div', .5); edit(h => { h.gov.c.bakery.y = { n: FIN.MONTHS - 1, net: 60000 }; }); s.money = 4e5; save(); const a = me(); play(1); const last = rec().gov.c.bakery.log[0] ?? rec().gov.c.bakery.log;
  assert(last.me > 0 && near(last.me, last.paid * .49, 2) && near(last.me + last.hq + last.out, last.paid, 2), `l’assemblée verse votre part (${JSON.stringify(last)})`); assert(me() - a > 0 && near(me() - a, last.me * (1 - FIN.FLAT), 3), `elle arrive sur votre compte, impôt déduit (${Math.round(me() - a)} €)`);
  edit(h => { h.money = 0; }); assert(!HO.shareDo('bakery', -1), 'un QG à sec ne peut pas racheter'); edit(h => { h.money = 1e9; });
  const w0 = me() + HO.holdingMoney(); let n = 0; while (HO.shareDo('bakery', -1) && n++ < 60); assert(row().me === 0 && !rec().own.shares.bakery && me() + HO.holdingMoney() <= w0 + 2, 'tout revendre n’invente pas d’argent'); }
console.log('\nComex du groupe et parts personnelles : tout est vert.'); process.exit(0);

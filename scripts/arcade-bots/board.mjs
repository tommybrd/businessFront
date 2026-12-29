// BusinessFront — shareholders, yearly assembly, committee and managing directors (dist/board.js, holding.js, dg.js).
// Usage: node scripts/arcade-bots/board.mjs
const store = new Map();
globalThis.localStorage = { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
globalThis.addEventListener ??= () => {};
const BD = await import('../../dist/board.js'), FIN = await import('../../dist/finance.js'), I = await import('../../dist/instances.js');
const HO = await import('../../dist/holding.js'), BG = await import('../../dist/background.js'), DG = await import('../../dist/dg.js');
const assert = (c, m) => { if (!c) { console.error('ÉCHEC :', m); process.exit(1); } console.log('ok', m); };
const near = (a, b, e = 1e-6) => Math.abs(a - b) < e;
const rec = () => JSON.parse(store.get('marketfront-holding')), edit = f => { const h = rec(); f(h); store.set('marketfront-holding', JSON.stringify(h)); };

console.log('— Actionnaires');
{ const g = BD.newGov(), m = { out: {}, list: {} }, c = BD.of(g, 'bakery');
  assert(BD.outside(BD.holders(g, m, 'bakery')) === 0 && BD.status({})[0] === 'Entrepreneur seul', 'au départ, vous possédez tout');
  m.out.bakery = .2; assert(near(BD.holders(g, m, 'bakery').fund, .2), 'une part vendue avant cette version appartient à un fonds');
  m.list.bakery = { float: 200 }; const L = BD.holders(g, m, 'bakery'); assert(near(BD.outside(L), .4) && near(BD.roomFor(L, 'ang'), .09), 'jamais plus de 49 % hors du groupe, bourse comprise');
  c.conf = 40; assert(BD.refused(c, L), 'à 34 % et plus, une confiance sous 50 bloque les grandes décisions'); c.conf = 60; assert(!BD.refused(c, L), 'elle les débloque en remontant');
  assert(BD.sellPrice(c, L, 'fund', .05, 1e5) < BD.backPrice(c, L, .05, 1e5) && BD.sellPrice({ conf: 100 }, L, 'pub', .05, 1e5, 9) < BD.backPrice({ conf: 100 }, L, .05, 1e5), 'racheter une part coûte toujours plus que la vendre'); }

console.log('— Assemblée');
{ const c = BD.of(BD.newGov(), 'gym'), L = { fund: .3 }; c.div = .5; let r;
  assert(BD.month(c, L, { grace: true, result: 9 }, 1e6, 1e5) === null && c.y.n === 0, 'les mois offerts du début ne comptent pas');
  for (let i = 0; i < FIN.MONTHS; i++) r = BD.month(c, L, { result: 1200, is: 200 }, 1e6, 1e5);
  assert(r && r.net === 12000 && r.paid === 6000 && r.out === 1800 && r.hq === 4200, 'une fois par an : la moitié du bénéfice est versée, 30 % aux actionnaires et le reste au QG');
  assert(c.conf > 60 && c.y.n === 0 && c.years === 1, `le dividende attendu est versé : la confiance monte (${c.conf})`);
  c.div = 0; for (let y = 0; y < 3; y++) for (let i = 0; i < FIN.MONTHS; i++) BD.month(c, L, { result: 1000, is: 0 }, 1e6, 1e5);
  assert(c.conf < 50, `trois ans sans dividende : la confiance tombe (${c.conf})`);
  c.div = .75; for (let i = 0; i < FIN.MONTHS; i++) r = BD.month(c, L, { result: -500, is: 0 }, 1e6, 1e5); assert(r.paid === 0, 'aucun dividende sur une perte');
  for (let i = 0; i < FIN.MONTHS; i++) r = BD.month(c, L, { result: 1000, is: 0 }, 100, 1e5); assert(r.paid <= 95, 'jamais plus que la caisse'); }

console.log('— Comex');
{ const c = BD.of(BD.newGov(), 'saas'), rev = 1e6; assert(BD.viewFor(c, {}, 'saas') === null, 'sans comex, rien ne change dans l’entreprise');
  c.need = { fin: [.9, ''], ops: [.1, ''], com: [.5, ''], qual: [.5, ''] };
  assert(BD.seatShare(c, 'fin', { g: 1, lv: 0 }) * rev > BD.payOf(rev, 'fin', 1) && BD.seatShare(c, 'ops', { g: 1, lv: 0 }) * rev < BD.payOf(rev, 'ops', 1), 'un poste se rembourse là où il y a un problème, pas ailleurs');
  for (const k of BD.ALL) c.comex[k] = { g: 2, lv: 40 }; for (const k of BD.KEYS) { c.need[k] = [1, '']; c.tip[k] = 9; } const e = BD.effects(c, 'saas');
  assert(e.save < .4 && e.share < 1.6 && e.spd < 1.6 && e.sale < 1.6 && e.qual <= .6, `même au maximum, les effets restent bornés (${JSON.stringify(e)})`);
  assert(BD.trainCost(rev, 'fin', { g: 1, lv: 5 }) > 4 * BD.trainCost(rev, 'fin', { g: 1, lv: 0 }), 'chaque formation coûte plus cher'); 
  for (const k of I.KINDS) assert(BD.KEYS.every(q => BD.TIPS[k]?.[q]), `${I.INFO[k].name} : un conseil par poste`); }

console.log('— Dans une entreprise');
const E = BG.ENGINES.bakery, m = await E.mod(); let s = m.GAME.create(); s.money = 4e5; const key = I.keyOf('bakery');
store.set('marketfront-holding', JSON.stringify({ v: 2, money: 5e6, pend: {}, rules: {}, seen: {}, log: [], hist: [] }));
const save = () => store.set(key, JSON.stringify(s)); let day = s.day; const play = n => { const end = s.day + n; while (s.day < end) { E.step(m, s, .1); if (s.day !== day) { day = s.day; HO.settleClosed('bakery', s); save(); } } };
save(); HO.settleClosed('bakery', s); play(10);
{ const before = HO.boardView().rows.bakery; assert(before && before.rev > 0 && before.cost === 0, 'le QG voit l’entreprise et son chiffre d’affaires');
  const hq0 = HO.holdingMoney(), got = HO.boardDo('bakery', 'sell', 'fund'); assert(got > 0 && HO.holdingMoney() === hq0 + got && near(HO.boardView().rows.bakery.L.fund, .05), `vendre 5 % à un fonds : ${got} € au QG`);
  for (const k of BD.ALL) assert(HO.boardDo('bakery', 'hire', k, 1), `${BD.SEATS[k].n} : nomination`); assert(!HO.boardDo('bakery', 'hire', 'fin', 2), 'un seul membre par poste');
  play(1); assert(s.gov?.cx?.length === 5 && s.gov.spd > 1 && s.gov.sale > 1, 'l’entreprise reçoit les effets et la liste de son comex');
  assert(FIN.yearOf(rec().fin.year.bakery).comex > 0, 'les salaires du comex sont dans ses comptes');
  HO.boardDo('bakery', 'div', .5); const hist = rec().hist?.length; play(13); const log = rec().gov.c.bakery.log; assert(log, `assemblée tenue (${JSON.stringify(log)})`); void hist; }

console.log('— Direction générale');
{ edit(h => { h.gov.c.bakery.mand = 'pr'; h.gov.c.bakery.inv = null; h.gov.c.bakery.acts = []; }); s.money = 3e5; save();
  const lv = JSON.stringify(s.lv ?? s.levels ?? {}), q = HO.holdingMoney(); DG.invest(); assert(HO.holdingMoney() === q && !rec().gov.c.bakery.acts.length, 'prudente : elle n’investit pas');
  HO.boardDo('bakery', 'mand', 'eq'); const v = HO.dgView('bakery'); assert(near(v.left, Math.floor(v.money * .1), 1.01), 'équilibrée : au plus 10 % de la caisse par mois'); void lv;
  let spent = 0; BG.engineOf('bakery'); await new Promise(r => setTimeout(r, 50)); for (let i = 0; i < 40; i++) DG.direct(); const after = JSON.parse(store.get(key)); spent = 3e5 - after.money; assert(rec().gov.c.bakery.acts.length > 0, `elle agit et le note (${rec().gov.c.bakery.acts[0]})`);
  assert(spent > 0 && spent <= v.left + 1, `elle dépense dans son budget (${Math.round(spent)} € sur ${v.left} €)`);
  assert(q - HO.holdingMoney() <= v.hqLeft + 1, 'et dans celui du QG');
  assert(BD.KEYS.every(k => BD.tipOn(rec().gov.c.bakery, k)) || HO.dgView('bakery').hqLeft < HO.dgView('bakery').tip, 'elle suit les conseils de ses membres');
  assert(HO.boardDo('bakery', 'fire', 'dg') && HO.dgView('bakery') === null, 'remerciée, elle ne décide plus'); }
{ edit(h => { h.ma.out.bakery = .4; h.gov.c.bakery.conf = 30; }); assert(HO.boardView().rows.bakery.refused && !HO.boardDo('bakery', 'sell', 'fam') && !HO.maSale('bakery', true), 'des actionnaires mécontents refusent la vente'); assert(HO.pilotView().refused?.bakery, 'et le rachat d’un concurrent'); }
console.log('— Comex d’un réseau');
{ const X = await import('../../dist/expand.js'), N = await import('../../dist/network.js'), HB = await import('../../dist/hq-board.js'), full = g => ({ hold: {}, conf: 60, div: 0, comex: Object.fromEntries(BD.ALL.map(k => [k, { g, lv: 0 }])), mand: 'eq', tip: {}, y: { n: 0, net: 0 }, years: 0, need: null, acts: [] });
  const net = (kind, sc, own = 4, fr = 2, F = 98e3) => { const c = X.fresh(F); c.scope = sc; c.dir = 12; X.SCALES.forEach((s, i) => { if (i && i <= sc) for (const id of X.marketsOf(s.id)) { c.mk[id].own = own; c.mk[id].fr = fr; } }); N.ensure(c, kind); return c; };
  // What the panel announces is what the network really gains, before the salaries and the tax.
  let worst = 9, best = 0, top = 0; for (const kind of N.NETS) for (const sc of [1, 2, 3]) for (const g of [0, 2]) { const c = net(kind, sc), gov = full(g); gov.need = N.netNeeds(c, kind, 4); if (!BD.KEYS.every(k => gov.need[k][0] >= .08 && gov.need[k][0] <= .95 && gov.need[k][1] && !/NaN|undefined/.test(gov.need[k][1]))) assert(false, kind + ' : besoins'); const P = X.parts(c, kind, 4), rev = P.own + P.roy, pre = p => p.own + p.roy - p.cost - p.pay;
    c.cx = BD.netEffects(gov, kind, rev, BD.costOf(gov, rev)); const Q = X.parts(c, kind, 4), real = pre(Q) - pre(P), said = BD.gains(gov, BD.reach(rev) * P.own); worst = Math.min(worst, real / said); best = Math.max(best, real / said); top = Math.max(top, Q.net / (Q.own + Q.roy)); }
  assert(worst > .6 && best < 1.35, `le gain annoncé est le gain réel (de ${Math.round(worst * 100)} à ${Math.round(best * 100)} %)`); assert(top < .36, `la marge reste raisonnable (au plus ${Math.round(top * 100)} %)`);
  edit(h => { h.ma.out.bakery = 0; h.money = 5e6; h.gov.c.bakery = full(1); h.gov.c.bakery.need = { fin: [.5, 'x'], ops: [.5, 'x'], com: [.5, 'x'], qual: [.5, 'x'] }; }); const a = HO.boardView().rows.bakery; assert(!a.lead && HB.comexTitle(a) === 'Comex', 'un seul établissement : un comex simple');
  edit(h => { h.exp.c.bakery = net('bakery', 1); }); const b = HO.boardView().rows.bakery, V = HO.netView('bakery'); assert(b.lead?.scope === 1 && HB.comexTitle(b) === 'Comex régional' && b.rev > a.rev && b.cost > a.cost && b.gain > a.gain, `en régional, il dirige tout le réseau (salaires ${Math.round(a.cost)} → ${Math.round(b.cost)} €)`);
  assert(b.c.need.fin[1] !== 'x' && V.c.cx.pay > 0 && V.c.cx.s > 1, 'ses postes regardent le réseau, et l’améliorent'); const pilot = a.rev / b.rev; assert(near(V.c.cx.pay + b.cost * pilot, b.cost, 3), 'le pilote et le réseau se partagent les salaires, sans les payer deux fois');
  const w0 = HO.netView('bakery').c.cx.pay; HO.boardDo('bakery', 'fire', 'com'); assert(HO.netView('bakery').c.cx.pay < w0, 'un départ se voit tout de suite dans le réseau');
  for (const sc of [1, 2, 3]) { edit(h => { h.exp.c.bakery = net('bakery', sc); }); const r = HO.boardView().rows.bakery; for (const open of [null, 'com']) { const t = HB.comexHtml(r, 'bakery', { open, money: 1e6, mand: true }); if (/undefined|NaN|null/.test(t)) { console.error(t.match(/.{80}(undefined|NaN|null).{40}/)?.[0]); process.exit(1); } } assert(r.lead.zones.length === sc * 3 && HB.comexTitle(r) === ['', 'Comex régional', 'Comex national', 'Comex mondial'][sc], `${HB.comexTitle(r)} : ${r.lead.zones.length} zones`); }
  const z = HO.boardView().rows.bakery.lead.zones[0]; assert(HO.netDo('bakery', 'chief', z.id) && HO.boardView().rows.bakery.lead.zones[0].on, 'un responsable de zone se nomme depuis la direction');
  { const c = net('gym', 1), s = N.listOf(c, 'r1', 'own')[0]; c.cx = { s: 1, sv: 0, ex: .5, pay: 0, dg: 1 }; let n = 0; for (let i = 0; i < 40; i++) { const k = N.pbFor('gym', s)[0]; c.net.pb = [{ i: s.i, k, left: 1 }]; N.month(c, 'gym', () => .99, () => true); if (/réglé à temps/.test(c.net.log.map(l => l[1]).join())) n++; } assert(n > 30, 'avec une direction générale, un imprévu oublié est quand même réglé'); }
  for (const k of BD.ALL) if (HO.boardView().rows.bakery.c.comex[k]) HO.boardDo('bakery', 'fire', k); assert(HO.netView('bakery').c.cx === null, 'sans comex, le réseau retrouve ses chiffres'); }
console.log('\nDirection et comex : tout est vert.'); process.exit(0);

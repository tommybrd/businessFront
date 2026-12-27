// MarketFront — shareholders, yearly assembly, committee and managing directors (dist/board.js, holding.js, dg.js).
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
  const hq0 = HO.holdingMoney(), got = HO.boardDo('bakery', 'sell', 'fund'); assert(got > 0 && HO.holdingMoney() === hq0 + got && near(HO.boardView().rows.bakery.L.fund, .05), `vendre 5 % à un fonds : ${got} $ au QG`);
  for (const k of BD.ALL) assert(HO.boardDo('bakery', 'hire', k, 1), `${BD.SEATS[k].n} : nomination`); assert(!HO.boardDo('bakery', 'hire', 'fin', 2), 'un seul membre par poste');
  play(1); assert(s.gov?.cx?.length === 5 && s.gov.spd > 1 && s.gov.sale > 1, 'l’entreprise reçoit les effets et la liste de son comex');
  assert(FIN.yearOf(rec().fin.year.bakery).comex > 0, 'les salaires du comex sont dans ses comptes');
  HO.boardDo('bakery', 'div', .5); const hist = rec().hist?.length; play(13); const log = rec().gov.c.bakery.log; assert(log, `assemblée tenue (${JSON.stringify(log)})`); void hist; }

console.log('— Direction générale');
{ edit(h => { h.gov.c.bakery.mand = 'pr'; h.gov.c.bakery.inv = null; h.gov.c.bakery.acts = []; }); s.money = 3e5; save();
  const lv = JSON.stringify(s.lv ?? s.levels ?? {}), q = HO.holdingMoney(); DG.invest(); assert(HO.holdingMoney() === q && !rec().gov.c.bakery.acts.length, 'prudente : elle n’investit pas');
  HO.boardDo('bakery', 'mand', 'eq'); const v = HO.dgView('bakery'); assert(near(v.left, Math.floor(v.money * .1), 1.01), 'équilibrée : au plus 10 % de la caisse par mois'); void lv;
  let spent = 0; BG.engineOf('bakery'); await new Promise(r => setTimeout(r, 50)); for (let i = 0; i < 40; i++) DG.direct(); const after = JSON.parse(store.get(key)); spent = 3e5 - after.money; assert(rec().gov.c.bakery.acts.length > 0, `elle agit et le note (${rec().gov.c.bakery.acts[0]})`);
  assert(spent > 0 && spent <= v.left + 1, `elle dépense dans son budget (${Math.round(spent)} $ sur ${v.left} $)`);
  assert(q - HO.holdingMoney() <= v.hqLeft + 1, 'et dans celui du QG');
  assert(BD.KEYS.every(k => BD.tipOn(rec().gov.c.bakery, k)) || HO.dgView('bakery').hqLeft < HO.dgView('bakery').tip, 'elle suit les conseils de ses membres');
  assert(HO.boardDo('bakery', 'fire', 'dg') && HO.dgView('bakery') === null, 'remerciée, elle ne décide plus'); }
{ edit(h => { h.ma.out.bakery = .4; h.gov.c.bakery.conf = 30; }); assert(HO.boardView().rows.bakery.refused && !HO.boardDo('bakery', 'sell', 'fam') && !HO.maSale('bakery', true), 'des actionnaires mécontents refusent la vente'); assert(HO.pilotView().refused?.bakery, 'et le rachat d’un concurrent'); }
console.log('\nDirection et comex : tout est vert.'); process.exit(0);

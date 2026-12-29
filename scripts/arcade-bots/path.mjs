// BusinessFront — the trajectory of each business: pace, offer, money raised, crises (dist/path.js + holding.js).
// Usage: node scripts/arcade-bots/path.mjs
const store = new Map();
globalThis.localStorage = { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const PT = await import('../../dist/path.js'), HO = await import('../../dist/holding.js'), RV = await import('../../dist/rivals.js'), A = await import('../../dist/arcade-engine.js'), FIN = await import('../../dist/finance.js');
const { pageOf } = { pageOf: null, ...(await import('../../dist/hq-path.js').catch(() => ({}))) };
const assert = (c, m) => { if (!c) { console.error('ÉCHEC :', m); process.exit(1); } console.log('ok', m); };
const HK = 'marketfront-holding', rec = () => JSON.parse(store.get(HK)), put = h => store.set(HK, JSON.stringify(h));

console.log('— Règles');
for (const [k, T] of Object.entries(PT.TR)) {
  const slow = PT.fresh(), fast = { ...PT.fresh(), mode: 1 }; let R = 1e6;
  for (let i = 0; i < 24; i++) PT.month(slow, k, { R, month: R / 12, value: 2e6 });
  assert(slow.push <= 1 && PT.demand(slow) <= 1 && slow.age > .1, `${k} : consolider n’attire personne de plus, et l’offre vieillit`);
  for (let i = 0; i < 24; i++) { PT.month(fast, k, { R: R * fast.push, month: R / 12, value: 2e6 }); if (fast.age > .65) PT.renew(fast); }
  assert(fast.push > 1.3 && fast.push < 8, `${k} : accélérer deux ans multiplie la clientèle par ${fast.push.toFixed(1)}`);
  let q = { ...PT.fresh(), mode: 1 }; for (let i = 0; i < 600; i++) { PT.month(q, k, { R: T.cap * .5 * q.push, month: 1, value: 1e9 }); if (q.age > .5) PT.renew(q); }
  assert(T.cap * .5 * q.push <= T.cap * 1.01, `${k} : les ventes ne dépassent pas le plafond du métier`); }
{ const p = { ...PT.fresh(), mode: 1 }; for (let i = 0; i < 12; i++) PT.month(p, 'arcade', { R: 1e6, month: 8e4, value: 1e6 }); assert(p.last < .4 && p.push < 1.7, 'si les ventes ne suivent pas, la clientèle cesse vite de grandir'); }
{ const p = PT.fresh(); for (let i = 0; i < 200; i++) PT.month(p, 'saas', { R: 1e6, month: 8e4, value: 1e6 }); assert(PT.demand(p) >= .2 && PT.demand(p) < .35, 'une offre jamais renouvelée perd les deux tiers des clients, pas plus'); assert(PT.growth(p, 'saas', 1e6) < 0, 'sa clientèle baisse'); PT.renew(p); assert(p.gen === 2 && PT.growth(p, 'saas', 1e6) > 0, 'renouvelée, elle remonte'); assert(p.h.length <= 97, 'l’historique reste court'); }
{ const p = { ...PT.fresh(), mode: 1 }; assert(PT.canRaise(p, 2e6, .35) && !PT.canRaise(p, 9e5, .35) && !PT.canRaise(p, 2e6, .05), 'on lève à partir de la PME, s’il reste une part à vendre'); PT.raise(p, 1e6); assert(!PT.canRaise(p, 2e6, .35), 'une seule promesse à la fois');
  let ev = []; for (let i = 0; i < 24; i++) ev.push(...PT.month(p, 'gym', { R: 1.2e6, month: 1e5, value: 2e6 })); assert(ev.includes('broken') && p.lost > 0 && !PT.canRaise(p, 2e6, .35), 'promesse non tenue : deux ans sans investisseur');
  PT.raise(p, 1e6); p.lost = 0; assert(PT.month(p, 'gym', { R: 2.1e6, month: 1e5, value: 2e6 }).includes('kept') && !p.prom, 'recettes doublées : promesse tenue'); }
{ const p = { ...PT.fresh(), mode: 1 }, M = { R: 1e6, month: 1e5, value: 2e6, owed: 2e5 }; PT.month(p, 'btp', M); assert(!p.crisis, 'un mauvais mois ne suffit pas'); assert(PT.month(p, 'btp', M).includes('crisis') && p.crisis && !p.mode, 'deux mois de dettes : la crise, et la croissance s’arrête');
  const push = p.push; let ev = []; for (let i = 0; i < 3; i++) ev.push(...PT.month(p, 'btp', M)); assert(ev.includes('cut') && !p.crisis && p.wipe && p.push < push * .7, 'sans réponse pendant trois mois, elle réduit toute seule'); assert(!PT.month(p, 'btp', M).includes('crisis'), 'elle a le temps de repartir'); }
assert(PT.stageOf(9e5) === 0 && PT.stageOf(1e6) === 1 && PT.stageOf(5e7) === 2 && PT.stageOf(1e9) === 3, 'atelier, PME, groupe, licorne');
assert(PT.worth(null, 'arcade', 5e5, .41) === 1 && PT.worth(null, 'arcade', 1e9, .41) > 5, 'petite, elle garde son prix ; grande, elle vaut plus par dollar vendu');
assert(PT.siege(5e5) === 0 && PT.siege(1e8) < .06 && PT.siege(1e15) === .08, 'le siège prend au plus 8 %');

console.log('— Dans le groupe');
const s = A.createArcade(); Object.assign(s, { day: 9, money: 5e5, rep: 4.5, lastDay: { day: 8, revenue: 1e5, bills: 0 }, fin: { day: 9, carry: 0, owed: 4e4, last: null } });
store.set('marketfront-hq-v1', JSON.stringify({ schema: 1, founded: { arcade: 0, gym: 0 } })); store.set('flux-arcade-v1', JSON.stringify(s)); put({ v: 2, money: 1e6, pend: {}, rules: {}, seen: {}, log: [], hist: [] });
HO.syncMoney(s, 'arcade'); assert(s.fin.owed === 0 && !s.path && rec().path.arcade.age === 0, 'une partie en cours démarre avec une offre neuve et sans dette');
const share = s.share, day = () => { s.lastDay = { day: s.day, revenue: 1e5, bills: 0 }; s.day++; HO.syncMoney(s, 'arcade'); };
for (let i = 0; i < 3; i++) day(); const calm = s.fin.last; assert(calm.grow === 0, 'consolider ne coûte rien');
assert(HO.pathDo('arcade', 'mode1') && !HO.pathDo('arcade', 'mode1'), 'on choisit d’accélérer'); day();
assert(s.fin.last.grow === PT.ACC * 1e5 && s.fin.last.ebe < calm.ebe - 3e4 && s.fin.year === undefined && rec().fin.year.arcade.at(-1).grow > 0, 'accélérer est payé dans les comptes, sur sa ligne'); HO.syncMoney(s, 'arcade'); assert(s.share > share, 'et amène du monde');
{ const V = HO.pathView().rows.arcade; assert(V.value > 1e6 && V.stage >= 1 && V.R === 1.2e6, `valeur ${V.value}, recettes ${V.R}`); const c = s.money, h = rec().money; assert(V.canRaise && HO.pathDo('arcade', 'raise') && s.money > c + .05 * V.value && rec().money === h && Math.abs(HO.pathView().rows.arcade.you - .9) < .001, 'lever 10 % remplit la caisse de l’entreprise, pas celle du QG'); }
{ const h = rec(); h.path.arcade.age = .9; put(h); HO.syncMoney(s, 'arcade'); assert(s.path?.old && s.path.what === 'La carte', 'une offre dépassée se voit dans le jeu'); const c = s.money, g = HO.pathView().rows.arcade.renew; assert(HO.pathDo('arcade', 'renew') && Math.abs(s.money - (c - g)) < 1, 'renouveler est payé par sa caisse quand elle peut');
  const h2 = rec(); h2.path.arcade.age = .9; put(h2); s.money = 10; const m = rec().money; assert(HO.pathDo('arcade', 'renew') && rec().money === m - g && s.money === 10, 'sinon par le QG'); HO.syncMoney(s, 'arcade'); assert(!s.path, 'l’offre neuve ne s’affiche plus'); }
{ s.money = 0; s.fin.owed = 4e5; const poor = () => { s.lastDay = { day: s.day, revenue: 1e4, bills: 0 }; s.day++; s.money = 0; HO.syncMoney(s, 'arcade'); }; poor(); poor(); assert(rec().path.arcade.crisis && s.path?.cr, 'trop de dettes deux mois de suite : crise');
  const D = (await import('../../dist/pilot.js')).decisions(HO.pilotView()).find(d => d.id === 'crisis:arcade'); assert(D && D.o.length === 2 && D.pick.length, 'la crise attend dans 🎯 Piloter');
  const snap = store.get(HK), V = HO.pathView().rows.arcade; assert(HO.pathDo('arcade', 'save') && s.money === V.save && !rec().path.arcade.crisis, 'le QG renfloue'); s.money = 0;
  store.set(HK, snap); assert(HO.pathDo('arcade', 'cut'), 'ou elle réduit'); HO.syncMoney(s, 'arcade'); assert(s.fin.owed === 0, 'ses dettes sont effacées');
  store.set(HK, snap); assert(HO.pathDo('arcade', 'close') === '', 'on ne ferme pas la seule entreprise du groupe, ni une page ouverte'); }
{ const g = (await import('../../dist/gym-engine.js')).GAME.create(); g.day = 5; store.set('flux-gym-v1', JSON.stringify(g)); const o = JSON.parse(store.get('flux-arcade-v1')); o.fin = s.fin; store.set('flux-arcade-v1', JSON.stringify(o)); HO.leave('arcade'); const h = rec(); h.path.arcade.crisis = 1; h.seen.arcade = { open: false, at: 0 }; put(h);
  const real = Date.now; Date.now = () => real() + 6000; const m = rec().money, V = HO.pathView().rows.arcade; assert(HO.pathDo('arcade', 'close') && !store.has('flux-arcade-v1') && rec().money >= m && !rec().path.arcade && JSON.parse(store.get('marketfront-archive'))[0].id === 'arcade', `fermer vend le matériel (${V.sell}) et garde une archive`); Date.now = real; }

console.log('— Faillite d’un concurrent');
{ const r = RV.newRiv(), I = { gym: { D: 1000, rev: 1000, rep: 4, day: 9, n: 1 } }; let seen = 0, max = 0, t = 0; for (; t < 200; t += .25) { RV.tick(r, t, I); const L = r.tr.gym?.list ?? [], b = L.filter(x => x.bust).length; max = Math.max(max, b); if (b && !seen) { seen = t; const x = L.find(x => x.bust), full = RV.priceOf(r, 'gym', { ...x, bust: 0 }, 1000); assert(Math.abs(RV.priceOf(r, 'gym', x, 1000) - full / 2) <= full * .06, 'ses clients sont à moitié prix'); }
    if (r.tr.gym) { const T = r.tr.gym, sum = T.you + T.list.reduce((a, x) => a + x.share, 0); if (sum > 100.01 || T.list.length < 1) assert(false, 'parts de marché incohérentes ' + sum); } }
  assert(seen > 15 && max === 1, `un concurrent fait faillite de temps en temps (jour ${Math.round(seen)}), jamais deux à la fois`); }
console.log('Trajectoire : tout est bon');

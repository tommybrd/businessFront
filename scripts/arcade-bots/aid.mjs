// BusinessFront — the businesses of the group work for each other (dist/aid.js + holding.js).
// Usage: node scripts/arcade-bots/aid.mjs
const store = new Map();
globalThis.localStorage = { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const AD = await import('../../dist/aid.js'), HO = await import('../../dist/holding.js'), T = await import('../../dist/tube-engine.js'), G = await import('../../dist/gym-engine.js'), B = await import('../../dist/btp-engine.js'), FIN = await import('../../dist/finance.js');
const assert = (c, m) => { if (!c) { console.error('ÉCHEC :', m); process.exit(1); } console.log('ok', m); };
const near = (a, b, e = .002) => Math.abs(a - b) <= e;
console.log('— Règles');
const rev = { tube: 1e6, gym: 1e6, logi: 1e6, bakery: 1e6, hotel: 1e6, btp: 1e6, arcade: 1e6 };
{ const a = AD.newAid(); assert(!Object.keys(AD.compute(a, rev).give).length, 'sans réserve, rien ne change'); }
{ const a = AD.newAid(); AD.set(a, 'tube', .5); const V = AD.compute(a, rev); assert(V.give.tube.cov === 1 && near(V.get.gym.dem, 1.08), 'capacité suffisante : +8 % de clients'); assert(V.get.tube.dem < 1 && V.give.tube.lost > 0, 'la chaîne vend moins'); assert(near(V.give.tube.lost, AD.LOSS * V.give.tube.use, 1), 'elle ne perd que ce qu’elle donne vraiment'); }
{ const a = AD.newAid(), big = { ...rev, gym: 5e7 }; AD.set(a, 'tube', .1); const V = AD.compute(a, big); assert(V.give.tube.cov < .06 && V.get.gym.dem < 1.006, 'capacité trop petite : chacun n’en reçoit qu’une part'); for (const x of AD.AID.tube.to) if (x !== 'gym') AD.toggle(a, 'tube', x); assert(AD.compute(a, big).give.tube.need < V.give.tube.need && !AD.compute(a, big).get.hotel, 'on choisit qui est servi'); }
{ const a = AD.newAid(); AD.set(a, 'logi', .35); const V = AD.compute(a, rev); assert(near(V.get.hotel.save, .03, 1e-6) && !V.get.gym, 'livraisons : charges réduites de 3 %, seulement là où on livre'); }
{ const a = AD.newAid(); AD.tick(a, 1000); AD.set(a, 'btp', .1); const one = AD.worksBack(a, rev, 'gym', 8e4), two = AD.worksBack(a, rev, 'gym', 8e4), three = AD.worksBack(a, rev, 'gym', 8e4); assert(one === 2e4 && two === 5e3 && three === 0, 'travaux : un quart rendu, jusqu’à la capacité de l’année'); assert(AD.worksBack(a, rev, 'btp', 1e4) === 0, 'BuildFront ne se rend rien à lui-même'); AD.tick(a, 1000 + AD.YEAR * 1000); assert(AD.worksBack(a, rev, 'gym', 1e4) === 2500, 'la capacité revient l’année suivante'); }
for (const r of AD.KEEP.slice(1)) for (const k of AD.KINDS) { const a = AD.newAid(); AD.set(a, k, r); const V = AD.compute(a, rev); for (const g of Object.values(V.get)) assert(g.dem > .75 && g.dem < 1.1 && g.save <= .03 && g.spd <= 1.1 && g.sale <= 1.05, `${k} ${r * 100} % : effets bornés`); }
{ const a = AD.newAid(); for (const k of AD.KINDS) AD.set(a, k, .2); const W = AD.worth(a, rev, () => .5); assert(W.plus > W.cost && W.plus - W.cost < .08 * 7e6, `le groupe y gagne, sans excès (${Math.round(W.plus - W.cost)} € sur 7 M€)`); }
{ const a = AD.fixAid({ g: { tube: { r: 3, off: ['lune', 'gym'] }, x: {} }, y: 'non', saved: -4 }); assert(a.g.tube.r === 0 && a.g.tube.off.join() === 'gym' && !a.g.x && a.saved === 0, 'une sauvegarde abîmée est réparée'); }
console.log('— Dans le groupe');
const put = (id, s) => store.set({ tube: 'flux-tube-v1', gym: 'flux-gym-v1', btp: 'flux-btp-v1' }[id], JSON.stringify(s));
const mk = (E, id, r) => { const s = (E.createTube ?? E.createGym ?? E.createBtp ?? E.create)(); s.day = 12; s.lastDay = { ...(s.lastDay ?? {}), revenue: r }; put(id, s); return s; };
const t = mk(T, 'tube', 9e3), g = mk(G, 'gym', 9e3), b = mk(B, 'btp', 9e3); HO.syncMoney(g, 'gym'); HO.syncMoney(t, 'tube'); HO.syncMoney(b, 'btp');
const g0 = g.share, t0 = t.share; assert(!g.aid && !t.aid, 'au départ, aucune entraide');
assert(HO.aidSet('tube', .5), 'la chaîne réserve la moitié de son travail'); HO.syncMoney(g, 'gym'); HO.syncMoney(t, 'tube');
assert(near(g.share / g0, 1.08, .004), `la salle reçoit 8 % de clients en plus (${(g.share / g0).toFixed(3)})`); assert(t.share < t0, 'la chaîne en perd'); assert(g.aid?.[0][1].startsWith('TubeFront') && t.aid?.[0][1].startsWith('Votre part'), 'le diagnostic des deux le dit');
{ const P = await import('../../dist/pilot.js'); const ids = P.decisions(HO.pilotView()).map(d => d.id); assert(ids.includes('aid:btp') && !ids.includes('aid:tube'), 'Piloter propose l’aide encore possible, une seule à la fois'); const d = P.decisions(HO.pilotView()).find(x => x.id === 'aid:btp'); assert(P.decide(d, 0) && HO.aidView().a.g.btp.r > 0, 'un choix suffit pour la lancer'); assert(!P.decisions(HO.pilotView()).some(x => x.id.startsWith('aid:')), 'elle ne revient pas'); }
{ const h = JSON.parse(store.get('marketfront-holding')); h.money = 5e6; store.set('marketfront-holding', JSON.stringify(h)); g.money = 0; HO.syncMoney(g, 'gym'); const m = HO.holdingMoney(), c = HO.pathView().rows.gym.renew; assert(HO.pathDo('gym', 'renew'), 'l’offre de la salle est renouvelée'); const paid = m - HO.holdingMoney(); assert(paid < c && paid >= c * .74, `BuildFront rend une partie des travaux (${paid} € au lieu de ${c} €)`); }
assert(HO.aidToggle('tube', 'gym'), 'on retire la salle'); HO.syncMoney(g, 'gym'); assert(near(g.share, g0, .02) || g.share <= g0 * 1.02, 'elle ne reçoit plus rien');
HO.aidSet('tube', 0); HO.aidSet('btp', 0); HO.syncMoney(t, 'tube'); assert(near(t.share, t0, .03) && !t.aid, 'tout arrêter rend la situation de départ');
console.log('Entraide : tout est vert.');

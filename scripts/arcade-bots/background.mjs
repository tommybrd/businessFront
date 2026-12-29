// BusinessFront — the other businesses keep running while you are somewhere else on the site (dist/background.js).
let seed = 3; Math.random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
globalThis.addEventListener = () => {};
const B = await import('../../dist/background.js'), H = await import('../../dist/holding.js');
const S = await import('../../dist/saas-engine.js'), T = await import('../../dist/tube-engine.js'), A = await import('../../dist/arcade-engine.js'), C = await import('../../dist/camping-engine.js');
const assert = (c, m) => { if (!c) { console.error('ÉCHEC :', m); process.exit(1); } console.log('ok', m); };
const sv = (k, s) => store.set(k, JSON.stringify(s)), ld = k => JSON.parse(store.get(k));
// Four businesses with a bit of staff.
const sa = S.GAME.create(); sa.money = 1e5; S.manage(sa, 'hire', 'robot:dev'); S.manage(sa, 'hire', 'robot:qualif'); S.manage(sa, 'hire', 'robot:demo'); S.manage(sa, 'hire', 'robot:sales'); sa.player.x = 0; sa.player.z = 0; sv(H.SAVES.saas, sa);
const tu = T.GAME.create(); tu.money = 1e5; for (const l of ['idea', 'film', 'edit', 'thumb']) T.manage(tu, 'hire', 'robot:' + l); sv(H.SAVES.tube, tu);
const ar = A.createArcade(); ar.money = 500; ar.bills = [{ id: 1, label: 'x', amount: 50, due: ar.t + 5, late: false }]; sv(H.SAVES.arcade, ar);
const ca = C.createCamping(); sv(H.SAVES.camping, ca);
const ran = await B.tickBackground(Date.now(), 60);
assert(ran.length === 4, `un tour : les quatre entreprises avancent (${ran.join(', ')})`);
const sa2 = ld(H.SAVES.saas), tu2 = ld(H.SAVES.tube), ar2 = ld(H.SAVES.arcade);
assert(sa2.t > sa.t + 50 && tu2.t > tu.t + 50 && ar2.t > ar.t + 50, 'chaque entreprise a joué une minute');
assert(sa2.features > sa.features && tu2.published >= tu.published && tu2.ideas + tu2.raw + tu2.cut + tu2.published > 0, 'les robots ont travaillé (code livré, vidéos en cours)');
assert(!ar2.bills.some(b => b.late), 'les factures attendent le joueur (pas de pénalité en son absence)');
// An open business is left to its own page; the current page's business is never played by itself.
H.heartbeat(); const h = JSON.parse(store.get('marketfront-holding')); h.seen = { ...(h.seen ?? {}), saas: { open: true, at: Date.now() } }; store.set('marketfront-holding', JSON.stringify(h));
const before = ld(H.SAVES.saas).t, r2 = await B.tickBackground(Date.now(), 30);
assert(!r2.includes('saas') && ld(H.SAVES.saas).t === before && r2.includes('tube'), 'une entreprise ouverte dans un autre onglet n’est pas jouée deux fois');
// A second page does not play the same businesses at the same time.
store.set('flux-bg-lock-v1', JSON.stringify({ by: 'autre', at: Date.now() }));
assert((await B.tickBackground(Date.now(), 30)).length === 0, 'une seule page par appareil joue les autres entreprises');
console.log('\nbackground : tout est bon');

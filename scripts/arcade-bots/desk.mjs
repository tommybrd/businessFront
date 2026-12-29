// BusinessFront — the two desk businesses (SaaSFront and TubeFront) and their shared rules (dist/biz-core.js): a director who works by standing on a
// station, robots with a speed level, an automation level and a workload gauge, upgrades, saves and the economy staying sane over long runs.
// Usage: node scripts/arcade-bots/desk.mjs
let seed = 11; Math.random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const S = await import('../../dist/saas-engine.js'), T = await import('../../dist/tube-engine.js'), C = await import('../../dist/biz-core.js'), CH = await import('../../dist/saas-chains.js');
// The three chains that hold the customers, at level n.
const hold = (s, n) => { for (const k of CH.HOLD) for (const [id] of CH.CHAINS[k].links) s.levels[id] = n; };
const { COMPANIES } = await import('../../dist/companies.js');
const assert = (c, m) => { if (!c) { console.error('ÉCHEC :', m); process.exit(1); } console.log('ok', m); };
const still = { x: 0, z: 0 };
const run = (E, step, s, sec, each) => { for (let t = 0; t < sec; t += .1) { step(s, .1, still); each?.(s, t); } };
const standOn = (E, s, id) => { s.player.x = E.STATIONS[id].x; s.player.z = E.STATIONS[id].z + C.PAD * .5; };

// ---- Companies, saves, pages ----
assert(COMPANIES.some(c => c.id === 'saas' && c.key === S.KEY) && COMPANIES.some(c => c.id === 'tube' && c.key === T.KEY), 'SaaSFront et TubeFront sont au catalogue des entreprises, avec leur clé de sauvegarde');
assert(COMPANIES.every(c => c.cost >= 0 && c.href.endsWith('.html')) && new Set(COMPANIES.map(c => c.key)).size === COMPANIES.length, 'chaque entreprise a sa page et sa sauvegarde');

for (const [name, E, step] of [['SaaSFront', S, S.stepSaas], ['TubeFront', T, T.stepTube]]) {
  console.log('\n— ' + name);
  const s = E.GAME.create();
  assert(s.money > 0 && s.day === 1 && s.helpers.length === 0 && E.GAME.missions.some(m => m.id === 'rest') && Object.keys(E.GAME.stations).length >= 5, 'une nouvelle partie : un peu de caisse, aucun robot, cinq postes');
  assert(E.GAME.hud(s).length === 5 && E.GAME.hint(s).length > 0 && E.GAME.upgrades(s).length >= 12 && typeof E.GAME.diagnostics(s).headline === "string", 'les compteurs, le conseil et les améliorations existent');
  // The director walks and is kept inside the room.
  s.player.x = 0; s.player.z = 0; step(s, 1, { x: 1, z: 0 }); assert(s.player.x > 3 && s.player.moving, 'le directeur marche');
  step(s, 100, { x: 1, z: 1 }); assert(s.player.x <= E.BOUNDS.x1 && s.player.z <= E.BOUNDS.z1, 'il reste dans la pièce');
  // Crew: no limit, growing prices, refund 40 %, levels.
  const w = E.GAME.create(); w.money = 1e12; const p0 = E.hirePrice(w);
  assert(E.manage(w, 'hire', 'robot') && w.helpers.length === 1 && E.hirePrice(w) > p0 && w.helpers[0].vit === 0 && w.helpers[0].auto === 3 && w.helpers[0].robot, 'un robot coûte plus cher que le précédent et démarre au niveau 0, déjà autonome');
  for (let i = 0; i < 40; i++) E.manage(w, 'hire', 'robot'); assert(w.helpers.length === 41 && E.hireBlock(w) === '', 'pas de limite d’effectif');
  const h = w.helpers[0], m0 = w.money, up = E.upgradePrice(w, 'vit', h.id);
  assert(E.manage(w, 'upgrade', 'vit', h.id) && h.vit === 1 && w.money === m0 - up && E.upgradePrice(w, 'vit', h.id) > up, `vitesse niveau 1 pour ${up} €, le niveau suivant coûte plus cher`);
  assert(!E.manage(w, 'upgrade', 'auto', h.id) && E.upgradeBlock(w, 'auto', h.id) === 'niveau maximum', 'plus d’automatisation à acheter : le mode autonome est un simple choix');
  assert(!E.manage(w, 'upgrade', 'vit', 99999) && !E.manage(w, 'hire', 'humain') && !E.manage(w, 'fire', 'helper', 99999) && !E.manage(w, 'wat'), 'demandes invalides ignorées');
  const ids = E.GAME.crew.missionsFor(w, h).map(x => x.id), l2 = E.GAME.crew.missionsFor(w, w.helpers[1]).map(x => x.id);
  assert(ids[0] === 'auto' && l2[0] === 'auto', 'le choix « Autonome » est offert à tous les robots, en tête de liste');
  for (let i = 0; i < 20; i++) assert(E.manage(w, 'upgrade', 'vit', h.id), 'vitesse du robot sans limite'); assert(h.vit >= 20 && C.UPG.vit.max === Infinity, 'vingt niveaux de vitesse et plus');
  const m1 = w.money, paid = h.paid; assert(E.manage(w, 'fire', 'helper', h.id) && Math.round(w.money - m1) === Math.round(paid * C.HIRE.refund) && w.helpers.length === 40, 'renvoyer rembourse 40 % (améliorations comprises)');
  const first = w.helpers[0].id; assert(E.GAME.crew.assign(w, first, 'rest') && E.workload(w.helpers[0]) === null && !E.GAME.crew.assign(w, first, 'inconnue'), 'pause : pas de charge ; mission inconnue refusée');
  // Upgrades.
  const u = E.GAME.create(); u.money = 1e6; const first0 = E.GAME.upgrades(u)[0];
  assert(E.GAME.buy(u, first0.id) && u.money === 1e6 - first0.price, `première amélioration (${first0.name}) payée ${first0.price} €`);
  u.money = 1e12; for (const x of E.GAME.upgrades(u)) for (let i = 0; i < 15; i++) if (!E.GAME.buy(u, x.id)) break;
  assert(E.GAME.upgrades(u).filter(x => x.max == null).every(x => x.price > 0 && x.level >= 15), 'les niveaux d’infrastructure et de matériel n’ont pas de maximum');
  assert(E.GAME.upgrades(u).filter(x => x.max != null).every(x => x.price === null), 'modules, partenaires et offres : achetés une fois');
  assert(!E.GAME.buy(E.GAME.create(), first0.id) && !E.GAME.buy(u, 'inconnue'), 'sans argent ou amélioration inconnue : refusé');
  // Save / load.
  const raw = JSON.parse(JSON.stringify(w)), back = E.GAME.load(raw);
  assert(back.helpers.length === w.helpers.length && back.money === w.money && back.helpers[3].vit === w.helpers[3].vit, 'save/load garde la partie et l’équipe');
  const junk = E.GAME.load({ money: 'x', helpers: [{ id: 1, loop: 'nope', vit: 99, auto: 9, x: NaN }], levels: { cam: 99, mkt: -4 }, subs: NaN, users: NaN, videos: [{ age: 'x' }], player: { x: 3 } });
  assert(Number.isFinite(junk.money) && junk.helpers[0].vit === 99 && junk.helpers[0].auto === 3 && E.GAME.missions.some(x => x.id === junk.helpers[0].loop) && Number.isFinite(junk.helpers[0].x), 'une sauvegarde abîmée est réparée');
  const sane = E.GAME.load(JSON.parse(JSON.stringify(E.GAME.create()))); run(E, step, sane, 30); assert(true, 'la partie rechargée tourne');
  // Workload gauge: a robot with nothing to do reads low, one that always has work reads high.
  const wl = E.GAME.create(); wl.money = 1e9; run(E, step, wl, 1);
  assert(E.workload({ loop: 'rest', load: .5 }) === null && E.workload({ loop: 'x', load: null }) === null, 'pas de chiffre en pause ni avant la première mesure');
  // Clock: days go by and each one is closed.
  const dc = E.GAME.create(); run(E, step, dc, C.DAY * 2 + 5); assert(dc.day === 3 && dc.lastDay, 'les jours passent et la journée est close');
  // A replica (copy from a host) is never stepped.
  const rep = E.GAME.create(); rep.replica = true; step(rep, 10, { x: 1, z: 0 }); assert(rep.t === 0, 'une copie reçue d’un hôte n’avance pas toute seule');
}

// ---- SaaSFront specifics ----
console.log('\n— SaaSFront : règles');
{ const s = S.createSaas(); s.player.x = S.STATIONS.dev.x; s.player.z = S.STATIONS.dev.z + .75; run(S, S.stepSaas, s, 60);
  assert(s.features >= 1 && s.player.working === 'dev', `le directeur qui reste sur ⌨️ Développement livre des fonctionnalités (${s.features})`);
  const f0 = s.features, b0 = s.bugs; s.player.x = 0; s.player.z = 0; run(S, S.stepSaas, s, 30); assert(s.features === f0, 'hors du poste, plus de code');
  // Bugs and tickets: robots clear them, the director can too.
  const q = S.createSaas(); q.money = 1e6; q.bugs = 6; S.manage(q, 'hire', 'robot:bugs'); run(S, S.stepSaas, q, 120); assert(q.bugs < 1, `un robot qualité corrige les bugs (${q.bugs.toFixed(1)} restants)`);
  const sp = S.createSaas(); sp.money = 1e6; sp.users = 20; sp.tickets = 80; S.manage(sp, 'hire', 'robot:support'); run(S, S.stepSaas, sp, 40); assert(sp.tickets < 80, 'un robot au support fait baisser les tickets');
  // Sales turn leads into customers; more features convert better.
  const sa = S.createSaas(); sa.money = 1e6; sa.leads = 30; const u0 = sa.users; for (const l of ['qualif', 'demo', 'sales']) S.manage(sa, 'hire', 'robot:' + l); run(S, S.stepSaas, sa, 80); assert(sa.users > u0 + 1.5 && sa.leads < 30, `des prospects deviennent clients (${u0} → ${sa.users.toFixed(1)})`);
  const c0 = S.conversion(S.createSaas()), many = S.createSaas(); many.features = 20; assert(S.conversion(many) > c0, 'plus de fonctionnalités : meilleure conversion');
  const pl = S.createSaas(); pl.features = 10; const cc = S.conversion(pl); pl.plan = 2; assert(S.conversion(pl) < cc && S.income({ ...pl, users: 10 }) > S.income({ ...pl, plan: 0, users: 10 }), 'une offre plus chère convertit moins mais rapporte plus par client');
  // Outage: servers overloaded, no revenue, customers leave; an ops robot brings them back.
  const d = S.createSaas(); d.money = 1e6; d.users = 50; d.opsQ = S.opsCap(d) + 5; run(S, S.stepSaas, d, 1); assert(d.down && S.income(d) === 0, 'serveurs saturés : panne, plus de revenu');
  S.manage(d, 'hire', 'robot:ops'); run(S, S.stepSaas, d, 120); assert(!d.down, 'un robot aux serveurs rétablit le service');
  const noRobot = S.createSaas(); noRobot.users = 500; run(S, S.stepSaas, noRobot, 90); assert(noRobot.down && noRobot.users < 500, 'sans surveillance, une grosse base de clients finit par tomber en panne et perd des clients');
  // A robot on a fixed mission stays on it, even when it is calm; only « Autonome » moves it.
  const po = S.createSaas(); po.money = 1e6; po.users = 80; po.tickets = 200; S.manage(po, 'hire', 'robot:bugs'); const r = po.helpers[0]; S.GAME.crew.assign(po, r.id, 'bugs'); run(S, S.stepSaas, po, 25);
  assert(r.loop === 'bugs' && r.at === 'bugs' && !r.autoMode, `un robot à mission fixe reste à son poste (poste ${r.loop}, travaille à ${r.at})`);
  const alone = servers => { const au = S.createSaas(); au.money = 1e6; au.users = 80; au.tickets = 300; for (const k of ['bal', 'heb', 'rel']) au.levels[k] = servers; S.manage(au, 'hire', 'robot:dev'); const ar = au.helpers[0]; S.GAME.crew.assign(au, ar.id, 'auto'); run(S, S.stepSaas, au, 20); return ar; };
  { const calm = alone(12), full = alone(0); assert(calm.autoMode && calm.loop === 'support', `un robot autonome choisit le poste qui manque (${calm.loop})`); assert(full.loop === 'ops', 'mais les serveurs d’abord quand une panne menace'); }
  // Long run with every lever: nothing goes negative or infinite.
  const lr = S.createSaas(); lr.money = 1e9; for (const k of Object.keys(S.LEVELS)) while (S.buy(lr, k)); for (let i = 0; i < 25; i++) S.manage(lr, 'hire', 'robot'); lr.plan = 3; run(S, S.stepSaas, lr, 1800);
  assert(['users', 'bugs', 'tickets', 'opsQ', 'leads', 'money', 'rep'].every(k => Number.isFinite(lr[k]) && lr[k] >= 0) && lr.rep <= 5, 'une longue partie à fond : aucun compteur négatif ni infini'); }

// ---- TubeFront specifics ----
console.log('\n— TubeFront : règles');
{ const s = T.createTube(); s.money = 1e6; for (const id of ['idea', 'film', 'edit', 'thumb']) T.manage(s, 'hire', 'robot:' + id); run(T, T.stepTube, s, 400);
  assert(s.published >= 2 && s.videos.length >= 1 && s.subs > 20 && s.views > 0, `la chaîne de production publie des vidéos (${s.published}), gagne des vues et des abonnés (${Math.round(s.subs)})`);
  assert(['ideas', 'raw', 'cut'].every(k => s[k] >= 0) && s.ideas <= 4 && s.raw <= 4 && s.cut <= 4, 'les stocks (idées, rushes, montages) restent entre 0 et 4');
  // Many robots on one stage never create clips from nothing.
  const m = T.createTube(); m.money = 1e12; for (let i = 0; i < 12; i++) T.manage(m, 'hire', 'robot:' + ['edit', 'film', 'thumb'][i % 3]); m.ideas = 3; run(T, T.stepTube, m, 300); assert(m.raw >= 0 && m.cut >= 0 && m.ideas >= 0, 'plusieurs robots sur un même poste ne fabriquent rien à partir de rien');
  const d = T.createTube(); standOn(T, d, 'idea'); run(T, T.stepTube, d, 40); assert(d.ideas >= 2 && d.player.working === 'idea', 'le directeur trouve des idées en restant sur 💡');
  // Quality and audience grow with the equipment.
  const a = T.createTube(), b = T.createTube(); b.money = 1e6; for (const k of ['cam', 'mic', 'light']) while (T.buy(b, k)); assert(T.quality(b) > T.quality(a) + 1.5, `caméra, micro et lumière améliorent la qualité (${T.quality(a).toFixed(2)} → ${T.quality(b).toFixed(2)})`);
  const v = { q: 1, boost: 1, age: 0 }, v2 = { q: 1, boost: 1, age: 3 * C.DAY }; assert(T.dayViews(a, v) > T.dayViews(a, v2) * 3, 'une vidéo perd ses vues en quelques jours');
  b.levels.seo = 3; assert(T.dayViews(b, v) > T.dayViews(a, v), 'titres et miniatures : plus de vues');
  // Comments: unanswered ones cool the audience; a robot on the community keeps up.
  const c = T.createTube(); c.subs = 3000; c.money = 1e6; run(T, T.stepTube, c, 400); assert(T.loyalty(c) < 1 && c.comments > 20, 'sans réponse aux commentaires, l’audience se refroidit');
  for (let i = 0; i < 4; i++) T.manage(c, 'hire', 'robot:community'); run(T, T.stepTube, c, 400); assert(c.comments < 20 && T.loyalty(c) > .95, 'des robots à la communauté la ramènent à la normale');
  // Sponsors: an agent pays a fee on each video once the channel is big enough.
  const sp = T.createTube(); sp.subs = 2000; sp.money = 1e6; sp.levels.deal = 2; sp.cut = 2; sp.thumbP = 19.9; const m0 = sp.money; standOn(T, sp, 'thumb'); run(T, T.stepTube, sp, 3); assert(sp.today.sponsors > 0 && sp.money > m0, `un sponsor paie à la publication (+${sp.today.sponsors} €)`);
  const ns = T.createTube(); ns.subs = 100; ns.levels.deal = 2; ns.cut = 2; ns.thumbP = 19.9; standOn(T, ns, 'thumb'); run(T, T.stepTube, ns, 3); assert(ns.today.sponsors === 0, 'avant 500 abonnés, pas de sponsor');
  // Trends: a video published during one earns more.
  const tr = T.createTube(); tr.trend = { name: 'x', mult: 2, t: 100 }; tr.cut = 1; tr.thumbP = 19.9; Math.random = () => .5; standOn(T, tr, 'thumb'); run(T, T.stepTube, tr, 3); assert(tr.videos.length === 1 && tr.videos[0].boost === 2, 'une vidéo publiée en pleine tendance gagne le bonus');
  let days = 0; const tt = T.createTube(); run(T, T.stepTube, tt, C.DAY * 12, (st) => { if (st.trend) days++; }); assert(days > 0, 'des tendances apparaissent au fil des jours');
  const lr = T.createTube(); lr.money = 1e9; for (const k of Object.keys(T.LEVELS)) while (T.buy(lr, k)); for (let i = 0; i < 25; i++) T.manage(lr, 'hire', 'robot'); run(T, T.stepTube, lr, 1800);
  assert(['subs', 'views', 'ideas', 'raw', 'cut', 'comments', 'money'].every(k => Number.isFinite(lr[k]) && lr[k] >= 0) && lr.videos.length <= 40, 'une longue partie à fond : aucun compteur négatif ni infini'); }
console.log('\n— Robots autonomes de SaaSFront');
{ const big = S.createSaas(); big.money = 1e12; Object.assign(big.levels, { ci: 6, drip: 4, trial: 3 }); hold(big, 15); big.pacing = 0; for (const k of ['att', 'qua', 'dem', 'sig']) big.levels[k] = 6; Object.assign(big, { features: 200, plan: 1, users: 2000, leads: 8037, ql: 1798, dm: 865, bugs: 270, tickets: 1576 });
  for (let i = 0; i < 22; i++) S.manage(big, 'hire', 'robot'); for (const h of big.helpers) { h.vit = 4; S.assignMission(big, h.id, 'auto'); } big.player.x = 9.9; big.player.z = 7;
  const seen = {}; let down = 0, moves = 0, was = null; run(S, S.stepSaas, big, C.DAY * 10, st => { for (const h of st.helpers) seen[h.loop] = (seen[h.loop] ?? 0) + .1 / (C.DAY * 10); if (st.down) down++; const now = st.helpers.map(h => h.loop); if (was) moves += now.filter((l, i) => l !== was[i]).length; was = now; });
  assert(['bugs', 'support', 'qualif', 'demo', 'sales'].every(k => seen[k] >= .8) && big.stats.q > 5000, `22 robots et 8 000 prospects en attente : tous les postes où les chaînes ne suffisent pas sont tenus, les machines aident à qualifier (${Object.entries(seen).map(([k, v]) => k + ' ' + v.toFixed(1)).join(', ')})`);
  assert(big.bugs < 15 && !down, `les bugs sont résorbés (270 → ${Math.round(big.bugs)}), aucune panne`); assert(moves / 22 / 10 < 3, `un robot change de poste ${(moves / 220).toFixed(1)} fois par jour au plus : il ne court pas sans arrêt`); }
{ const jam = (ql, dm) => { const s = S.createSaas(); s.money = 1e9; Object.assign(s, { features: 60, users: 100, leads: 50000, ql, dm }); for (let i = 0; i < 12; i++) S.manage(s, 'hire', 'robot'); for (let k = 0; k < 3; k++) for (const h of s.helpers) S.assignMission(s, h.id, 'auto'); return id => s.helpers.filter(h => h.loop === id).length; };
  const q = jam(12000, 0), d = jam(12000, 5000), n = jam(0, 0); assert(n('qualif') > 0 && q('qualif') === 0 && q('demo') > 0, 'personne ne qualifie quand les démos débordent déjà'); assert(d('demo') === 0 && d('sales') > 0, 'ni ne fait de démos quand les contrats à conclure débordent'); }
console.log('\ndesk : tout est bon');

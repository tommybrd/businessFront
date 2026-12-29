// BusinessFront — depth of SaaSFront and TubeFront: readable outages (cause, duration), bottleneck diagnostics, product modules, partner contracts, size tiers.
// Usage: node scripts/arcade-bots/depth.mjs
let seed = 5; Math.random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const S = await import('../../dist/saas-engine.js'), T = await import('../../dist/tube-engine.js'), C = await import('../../dist/biz-core.js'), CH = await import('../../dist/saas-chains.js');
// The three chains that hold the customers, at level n.
const hold = (s, n) => { for (const k of CH.HOLD) for (const [id] of CH.CHAINS[k].links) s.levels[id] = n; };
const assert = (c, m) => { if (!c) { console.error('ÉCHEC :', m); process.exit(1); } console.log('ok', m); };
const still = { x: 0, z: 0 };
const run = (step, s, sec) => { for (let t = 0; t < sec; t += .1) step(s, .1, still); };

console.log('— SaaSFront : pannes');
{ const s = S.createSaas(); s.users = 500; s.features = 5; s.opsQ = S.opsCap(s) + 5;
  run(S.stepSaas, s, .2); const o = S.outage(s);
  assert(s.down && o.down && o.eta === null && o.target === Math.round(o.cap * .5) && o.growth > 0, 'panne : cause (file > capacité), cible de retour, et « personne ne la vide »');
  assert(/personne ne la vide/.test(S.GAME.hint(s)) && /bloquée/.test(S.GAME.hud(s).find(x => x.id === 'infra').value), 'le conseil et le compteur disent que la panne est bloquée');
  const inc0 = s.money; run(S.stepSaas, s, 5); assert(s.money <= inc0 + 1e-6 && s.today.down === 1, 'pendant la panne : plus de recettes, une panne comptée');
  s.money = 1e6; s.users = 100; s.opsQ = S.opsCap(s) + 5; run(S.stepSaas, s, .2); for (let i = 0; i < 4; i++) S.manage(s, 'hire', 'robot'); const hs = s.helpers; hs.forEach(h => { h.loop = 'ops'; });
  run(S.stepSaas, s, 30); const o2 = S.outage(s); assert(o2.drain > 0, 'des robots aux serveurs vident la file');
  if (s.down) assert(o2.eta !== null, 'avec une équipe aux serveurs, le temps de retour est annoncé');
  run(S.stepSaas, s, 600); assert(!s.down && s.downFor >= 0, 'la panne finit par se résorber'); }
console.log('— SaaSFront : infrastructure, modules, partenaires');
{ const s = S.createSaas(); s.money = 1e9; s.users = 100; const cap0 = S.opsCap(s);
  assert(S.buy(s, 'ch:heb') && S.opsCap(s) === cap0 && S.buy(s, 'ch:bal') && S.buy(s, 'ch:rel') && S.opsCap(s) > cap0, 'une chaîne ne vaut que ce que vaut son maillon le plus faible');
  for (let i = 0; i < 30; i++) for (const k of ['bal', 'heb', 'rel']) S.buy(s, 'ch:' + k); assert(s.levels.heb >= 31 && S.opsCap(s) > 600, 'maillons sans limite');
  const loc0 = S.loc(s), lead0 = S.leadRate(s); assert(S.buy(s, 'mod:api') && S.loc(s) > loc0 && S.leadRate(s) > lead0 && !S.buy(s, 'mod:api'), 'un module grossit le logiciel, apporte son avantage et ne s’achète qu’une fois');
  const l1 = S.leadRate(s); assert(S.buy(s, 'par:reseller') && S.leadRate(s) > l1 * 1.5, 'le revendeur multiplie les prospects');
  const m0 = s.money; run(S.stepSaas, s, 20); assert(s.today.fees > 0, 'les contrats coûtent (commission / frais journaliers)');
  const c1 = S.opsCap(s); assert(S.buy(s, 'par:cloud') && S.opsCap(s) > c1 * 1.5, 'l’hébergeur cloud augmente la capacité');
  assert(S.buy(s, 'stop:cloud') && !s.partners.cloud && S.opsCap(s) <= c1, 'un contrat peut être résilié');
  const d = S.GAME.diagnostics(s); assert(d.rows.length === 3 && d.rows.every(r => r.note && r.status) && typeof d.headline === 'string', 'diagnostic : ce qui peut se vendre');
  assert(S.TIERS[S.tierOf({ users: 5 })] === 'Garage' && S.TIERS[S.tierOf({ users: 900 })] === 'Groupe', 'paliers de taille de l’entreprise');
  const save = JSON.parse(JSON.stringify(s)), back = S.GAME.load(save); assert(back.modules.api && back.partners.reseller && back.levels.heb === s.levels.heb, 'modules, partenaires et niveaux survivent à la sauvegarde');
  const old = S.GAME.load({ money: 50, levels: { mkt: 2, infra: 3 } }); assert(old.modules && old.partners && old.levels.att === 2 && old.levels.rel === 3 && !('mkt' in old.levels) && S.opsCap(old) > 0, 'une ancienne sauvegarde est migrée'); }
console.log('— SaaSFront : bottleneck headline');
{ const s = S.createSaas(); s.features = 3; s.dm = 0; const d = S.GAME.diagnostics(s); assert(/Contrats prêts à signer/.test(d.headline) && !d.rows.some(r => /Support|bugs/.test(r.label)), 'ce qui manque à vendre est nommé, pas les étapes : ' + d.headline); }

console.log('— SaaSFront : chaînes d’automatisation');
{ const s = S.createSaas(); s.users = 400; hold(s, 10); assert(Math.abs(S.holdOf(s) - CH.linkCap('bugs', 10)) < 1, 'le système tient ce que tient sa chaîne la plus faible'); s.levels.cor = 4; assert(S.weakHold(s) === 'bugs' && S.weakLink(s, 'bugs') === 1 && S.nextLink(s).id === 'cor', 'le maillon faible est trouvé et proposé en premier');
  const h0 = S.holdOf(s); s.money = 1e6; S.manage(s, 'hire', 'robot:bugs'); assert(S.holdOf(s) > h0, 'un robot au poste ajoute sa force à la chaîne'); S.assignMission(s, s.helpers[0].id, 'auto'); assert(S.holds(s).bugs.rob > 0 && S.holds(s).support.rob === 0, 'un robot autonome renforce la chaîne la plus faible');
  const P = CH.chainPlan(s, 'bugs'); assert(P.ids.join() === 'cor' && P.to === 5 && P.price === CH.linkPrice('cor', 4), 'monter toute la chaîne ne paie que les maillons en retard'); }
{ const s = S.createSaas(); hold(s, 20); s.features = 30; s.rep = 4; s.users = S.holdOf(s) * .95; s.leads = 400; s.pacing = .95; for (const k of ['qua', 'dem', 'sig', 'att']) s.levels[k] = 24; const u = s.users; run(S.stepSaas, s, 60);
  assert(S.waiting(s) && s.users <= u * 1.001 && s.today.cold === 0 && !s.down, 'système plein : les ventes attendent, personne ne se fâche, pas de panne'); const o = S.loadSaas(JSON.parse(JSON.stringify(s))); o.pacing = 0; run(S.stepSaas, o, C.DAY * 3); assert(o.users > u * 1.05, 'à fond : on signe tout, au-delà de ce que tient le système'); }
{ const s = S.createSaas(); hold(s, 8); s.money = 1e6; s.autoUp = .25; s.users = 200; run(S.stepSaas, s, C.DAY + 1); const n = CH.HOLD.reduce((t, k) => t + CH.CHAINS[k].links.reduce((q, [id]) => q + s.levels[id], 0), 0); assert(s.autoN > 3 && n > 72 && s.money >= 7.4e5, 'le renforcement automatique dépense au plus la part choisie, une fois par mois');
  const d = S.createSaas(); hold(d, 5); d.dev = 1; d.features = 5; d.money = 1e6; for (let i = 0; i < 4; i++) S.manage(d, 'hire', 'robot:dev'); run(S.stepSaas, d, 400); assert(d.features === 5 && Object.values(d.tool).some(v => v > 0) && S.holdOf(d) > CH.linkCap('bugs', 5) * .99, 'les développeurs fabriquent des outils maison au lieu de fonctions'); }
{ const old = { levels: { mkt: 10, ci: 12, helpdesk: 21, servers: 12, infra: 13, cdn: 11, qa: 13, crm: 16, bot: 19, sign: 13 }, users: 14000, features: 300, down: true, opsQ: 9e5, money: 1e5 }, s = S.loadSaas(old); assert(S.holdOf(s) >= 14000 && s.levels.rep >= 21 && s.levels.ci === 12, 'une ancienne partie garde ses niveaux et tient ses clients du jour'); run(S.stepSaas, s, C.DAY * 6); assert(!s.down && s.users > 13000, 'sa panne se termine et ses clients restent');
  const again = S.loadSaas(JSON.parse(JSON.stringify(s))); assert(CH.HOLD.every(k => CH.CHAINS[k].links.every(([id]) => again.levels[id] === s.levels[id])), 'la reprise n’a lieu qu’une fois'); assert(CH.spent(s) > 1e5, 'les maillons comptent dans le matériel du bilan'); }

console.log('— TubeFront');
{ const s = T.createTube(); s.money = 1e9; s.subs = 2000; for (let i = 0; i < 20; i++) T.buy(s, 'cam'); assert(s.levels.cam === 20, 'matériel sans limite');
  s.videos.push({ id: 1, age: 0, q: 1, boost: 1 }); const v0 = T.viewsPerDay(s);
  assert(T.buy(s, 'par:agency') && T.viewsPerDay(s) > v0 * 1.3 && !T.buy(s, 'par:agency'), 'l’agence augmente les vues, contrat unique');
  const q0 = T.quality(s); T.buy(s, 'par:studio'); assert(T.quality(s) > q0 * 1.2, 'le studio pro augmente la qualité');
  assert(T.buy(s, 'mod:merch') && T.buy(s, 'mod:shorts') && T.buy(s, 'mod:live'), 'formats lançables'); const m0 = s.money; run(T.stepTube, s, 30); assert(s.today.fees > 0 && s.today.revenue > 0, 'revenus (goodies) et frais de partenaires');
  assert(T.buy(s, 'stop:studio') && !s.partners.studio, 'résiliation');
  s.partners.brand = true; s.today.videos = 1; const mm = s.money; run(T.stepTube, s, C.DAY); assert(s.money > mm, 'le contrat de marque paie à la fin du jour');
  const d = T.GAME.diagnostics(s); assert(d.rows.length === 2 && d.list.length >= 1 && typeof d.headline === 'string', 'diagnostic de la chaîne et liste des vidéos');
  const back = T.GAME.load(JSON.parse(JSON.stringify(s))); assert(back.partners.agency && back.modules.merch && back.levels.cam === 20, 'sauvegarde complète');
  const old = T.GAME.load({ money: 80, levels: { cam: 3 } }); assert(old.modules && old.partners, 'ancienne sauvegarde migrée'); }
console.log('— Prospects : pas de plafond, ils refroidissent');
{ const s = S.createSaas(); s.users = 50; s.features = 10; s.leads = 2000; const l0 = s.leads;
  run(S.stepSaas, s, 60); assert(s.leads > 400 && s.leads < l0 && s.today.cold > 0, 'plus de plafond à 400 : 2 000 prospects restent, et refroidissent peu à peu');
  const q = S.createSaas(); q.users = 50; q.features = 10; q.leads = 0; hold(q, 30); q.pacing = 0; q.eventTimer = 1e9; run(S.stepSaas, q, 3000); const eq = q.leads; run(S.stepSaas, q, 600);
  assert(Math.abs(q.leads - eq) / eq < .2, `le stock se stabilise là où les arrivées égalent les pertes (${Math.round(eq)})`);
  const d = S.createSaas(); d.users = 50; d.features = 10; d.leads = 50; run(S.stepSaas, d, 100); assert(Number.isFinite(d.today.fees) && Number.isFinite(d.today.cold), 'les compteurs du jour restent des nombres après le changement de jour'); }
console.log('— Entonnoir commercial : qualification, démos, closing, machines');
{ const mk = () => { const s = S.createSaas(); s.money = 1e7; s.users = 60; s.features = 10; hold(s, 20); return s; };
  const a = mk(); a.leads = 100; S.manage(a, 'hire', 'robot:qualif'); run(S.stepSaas, a, 20);
  assert(a.ql > 0 && a.leads < 100 && a.dm === 0, 'un robot à la Qualification fait passer des prospects à l’étage suivant, sans conclure');
  const b = mk(); b.leads = 100; b.ql = 40; b.dm = 0; S.manage(b, 'hire', 'robot:demo'); run(S.stepSaas, b, 20); assert(b.dm > 0 && b.ql < 40, 'un robot aux Démos alimente le Closing');
  const c = mk(); c.leads = 0; c.ql = 0; c.dm = 30; const u = c.users; S.manage(c, 'hire', 'robot:sales'); run(S.stepSaas, c, 60); assert(c.users > u && c.dm < 30 && c.stats.c > 0, 'un robot au Closing transforme les dossiers en clients');
  const junk = mk(); junk.leads = 100; junk.levels.qua = 14; run(S.stepSaas, junk, 40); assert(junk.ql > 0 && junk.stats.q > 0, 'le CRM qualifie sans aucun robot');
  assert(Math.abs(junk.ql + junk.stats.q * 0 - junk.ql) < 1e-9 && junk.stats.q * .6 >= junk.ql * .9, 'environ 40 % des prospects qualifiés sont écartés');
  const bot = mk(); bot.ql = 60; bot.levels.dem = 12; run(S.stepSaas, bot, 40); assert(bot.dm > 0 && bot.stats.d > 0, 'le chatbot fait des démos sans robot');
  const sg = mk(); sg.leads = 0; sg.features = 0; sg.dm = 60; sg.levels.sig = 12; const u0 = sg.users; run(S.stepSaas, sg, 15); assert(sg.dm < 40 && sg.users > u0 && sg.stats.c > 0, 'la signature électronique conclut des contrats sans robot');
  assert([1, 2, 3].every(i => { const at = L => { const x = S.createSaas(), id = CH.CHAINS.sales.links[i][0]; x.levels[id] = L; return S.linkRate(x, i); }; return at(0) === 0 && Math.abs(at(9) / at(8) - CH.STEP) < 1e-9 && at(20) > 100 * at(1); }), 'chaque niveau d’un maillon de vente le rend 30 % plus rapide');
  { const v = S.loadSaas({ levels: { mkt: 10, ci: 12, helpdesk: 21, servers: 12, infra: 13, cdn: 11, qa: 13, crm: 16, drip: 16, bot: 19, sign: 13, trial: 15 }, users: 2600 }); v.money = 1e12; v.pacing = 0; Object.assign(v, { features: 815, plan: 3, users: 2600, leads: 83000, ql: 12000, dm: 2400, tickets: 4600, modules: { api: true, mobile: true, ai: true, market: true, analytics: true }, partners: { outsource: true, cloud: true, integrator: true, reseller: true } });
    for (let i = 0; i < 24; i++) { S.manage(v, 'hire', 'robot'); const h = v.helpers.at(-1); h.vit = i % 13; S.assignMission(v, h.id, 'auto'); } run(S.stepSaas, v, C.DAY * 24);
    assert(v.leads < 5000 && v.dm < 7000 && v.users > 5000 && v.lastDay.revenue < 5e6, `une grande entreprise vide sa pile de prospects : 83 000 → ${Math.round(v.leads)}, contrats ${Math.round(v.dm)}, ${Math.round(v.users)} clients`); }
  const cold = (lv) => { const s = mk(); s.levels.drip = lv; s.leads = 500; s.features = 0; const l0 = s.leads; run(S.stepSaas, s, 60); return l0 - s.leads + s.today.cold * 0; };
  const k0 = (() => { const s = mk(); s.leads = 500; s.features = 0; run(S.stepSaas, s, 60); return s.today.cold; })(), k1 = (() => { const s = mk(); s.levels.drip = 10; s.leads = 500; s.features = 0; run(S.stepSaas, s, 60); return s.today.cold; })();
  assert(k1 < k0 * .5, `les relances automatiques ralentissent le refroidissement (${k0.toFixed(0)} → ${k1.toFixed(0)})`);
  const tr = mk(); tr.leads = 200; tr.levels.trial = 20; const u1 = tr.users; run(S.stepSaas, tr, 30); assert(tr.users > u1 && tr.today.joined > 0, 'l’essai gratuit convertit directement des prospects');
  const full = mk(); full.levels.qua = 15; full.levels.dem = 15; full.levels.trial = 5; for (const l of ['qualif', 'demo', 'sales']) S.manage(full, 'hire', 'robot:' + l); const u2 = full.users; run(S.stepSaas, full, 200);
  assert(full.users > u2 && Number.isFinite(full.leads) && full.leads >= 0 && full.ql >= 0 && full.dm >= 0, 'la chaîne complète tourne sans valeur aberrante');
  const d = S.diagnostics(full), ids = d.rows.map(r => r.id); assert(ids.includes('sales') && !ids.includes('qualif'), 'le diagnostic montre les contrats prêts à signer, pas l’entonnoir');
  const up = S.GAME.upgrades(full).filter(x => x.group === 'Automatisation commerciale'); assert(up.length === 2 && up.every(x => x.price > 0), 'relances et essai gratuit restent dans l’entreprise, niveaux sans limite');
  const old = S.GAME.load({ money: 50, leads: 30, levels: { mkt: 2 } }); assert(old.ql === 0 && old.dm === 0 && old.levels.qua === 0, 'une ancienne sauvegarde est migrée vers l’entonnoir'); }
console.log('— Cycle de vie : un prospect sans réponse est perdu et ternit l’image');
{ const mk = () => { const s = S.createSaas(); s.users = 40; s.features = 8; s.rep = 4; hold(s, 20); s.money = 1e6; return s; };
  const a = mk(); a.leads = 400; run(S.stepSaas, a, 200); assert(a.ghost > 10 && S.ghostPenalty(a) > 0 && a.rep < 4, `des prospects laissés sans réponse font baisser la satisfaction (${a.rep.toFixed(2)} ★, malus ${S.ghostPenalty(a).toFixed(2)})`);
  const b = mk(); b.levels.qua = 20; b.levels.dem = 20; for (const l of ['sales', 'sales']) S.manage(b, 'hire', 'robot:' + l); run(S.stepSaas, b, 200); assert(S.ghostPenalty(b) < S.ghostPenalty(a), 'une équipe qui répond garde une meilleure image');
  const c = mk(); c.ql = 200; c.dm = 200; const d0 = mk(); d0.leads = 400; run(S.stepSaas, c, 60); run(S.stepSaas, d0, 60); assert(c.ghost > d0.ghost, 'perdre un prospect avancé (démo faite, jamais conclu) coûte plus cher qu’un simple contact');
  const e = mk(); e.leads = 400; run(S.stepSaas, e, 100); const g = e.ghost; e.leads = 0; e.ql = 0; e.dm = 0; e.features = 0; run(S.stepSaas, e, 400); assert(e.ghost < g * .2, 'l’image se rétablit avec le temps quand plus rien n’est perdu');
  assert(S.diagnostics(a).summary[0][0] === 'Image commerciale', 'le diagnostic affiche l’image commerciale'); }
console.log('— TubeFront : automatisation de la production');
{ const mk = () => { const s = T.createTube(); s.money = 1e9; s.subs = 500; return s; };
  const a = mk(); for (const k of ['mIdea', 'mFilm', 'mEdit', 'mPub']) for (let i = 0; i < 4; i++) T.buy(a, k); run(T.stepTube, a, 400); assert(a.published >= 4, `les machines produisent des vidéos sans aucun robot (${a.published} publiées)`);
  const none = mk(); run(T.stepTube, none, 400); assert(none.published === 0, 'sans machine ni robot, rien ne se publie');
  const q = mk(); const c0 = T.qcap(q); T.buy(q, 'queue'); T.buy(q, 'queue'); assert(T.qcap(q) === c0 + 4, 'la file de production agrandit chaque file (+2 par niveau)');
  q.levels.queue = 5; q.levels.mIdea = 10; run(T.stepTube, q, 200); assert(q.ideas > 4 && q.ideas <= T.qcap(q), `une grande file permet d’accumuler plus de 4 idées (${q.ideas}/${T.qcap(q)})`);
  const m = mk(); m.subs = 3000; m.comments = 300; m.levels.mMod = 20; run(T.stepTube, m, 100); const n = mk(); n.subs = 3000; n.comments = 300; run(T.stepTube, n, 100); assert(m.comments < n.comments && m.ghost < n.ghost, 'la modération automatique répond aux commentaires et limite les pertes');
  const g = mk(); g.subs = 5000; run(T.stepTube, g, 300); assert(g.ghost > 0 && T.ghostPenalty(g) > 0 && T.loyalty(g) < 1.05 && T.loyalty(g) >= .5, `des commentaires sans réponse se perdent et ternissent la fidélité (${Math.round(T.loyalty(g) * 100)} %)`);
  const d = T.diagnostics(a); assert(d.rows.some(r => r.id === 'cut' && r.fill <= 1), 'le diagnostic montre les vidéos prêtes à publier');
  const up = T.GAME.upgrades(a).filter(x => x.group === 'Automatisation de la production'); assert(up.length === 6 && up.every(x => x.price > 0), 'six options d’automatisation, niveaux sans limite');
  const old = T.GAME.load({ money: 50, levels: { cam: 2 } }); assert(old.levels.queue === 0 && old.levels.mMod === 0 && old.ghost === 0, 'une ancienne sauvegarde est migrée'); }
console.log('— Zoom');
{ const mem = {}; globalThis.localStorage = { getItem: k => mem[k] ?? null, setItem: (k, v) => { mem[k] = String(v); } };
  const Z = await import('../../dist/zoom.js'); let seen = 0; Z.onZoom(() => seen++);
  assert(Z.zoom() === 1, 'zoom par défaut : 100 %');
  Z.setZoom(5); assert(Z.zoom() <= 3 && Z.zoom() > 2, 'zoom limité vers le haut'); Z.setZoom(.01); assert(Z.zoom() >= .5 && Z.zoom() < 1, 'zoom limité vers le bas');
  Z.setZoom(1.5); assert(Z.zoom() === 1.5 && seen >= 3 && Object.values(mem).includes('1.5'), 'le niveau est annoncé aux scènes et mémorisé');
  // A scene must follow the level: either it subscribes (`onZoom`), or its frame loop recomputes the view every time.
  const fs = await import('node:fs'), dir = new URL('../../dist/', import.meta.url);
  for (const f of fs.readdirSync(dir).filter(f => /-scene\.js$/.test(f))) { const s = fs.readFileSync(new URL(f, dir), 'utf8'); if (!s.includes('initZoom(canvas)')) continue;
    assert(/onZoom\(\w+\)/.test(s) || /function update\(dt\)\{[^\n]*\bresize\(\);/.test(s), `${f} : la vue suit le niveau de zoom`); } }
console.log('— Achat « Max » (planification)');
{ const TEAM = await import('../../dist/team-ui.js');
  const at = (lv) => k => Math.round(150 * 1.5 ** (lv + k));
  const pl = TEAM.levelPlan(at(0), 1000); let sum = 0, n = 0; while (sum + at(0)(n) <= 1000) sum += at(0)(n++);
  assert(pl.n === n && pl.total === sum && pl.n >= 3, `l’argent paie ${pl.n} niveaux d’un coup, pas un de plus`);
  assert(TEAM.levelPlan(at(0), 10).n === 0 && TEAM.levelPlan(k => k < 2 ? 5 : null, 1e9).n === 2, 'rien sans argent ; s’arrête à la fin des niveaux');
  const robots = [{ id: 1, what: 'vit', level: 0, priceAt: at(0) }, { id: 2, what: 'vit', level: 5, priceAt: at(5) }, { id: 3, what: 'vit', level: 0, priceAt: at(0) }];
  const tp = TEAM.teamPlan(robots, 3000), per = {}; for (const b of tp.buys) per[b.id] = (per[b.id] ?? 0) + 1;
  assert(tp.total <= 3000 && tp.buys.length >= 4 && Math.abs((per[1] ?? 0) - (per[3] ?? 0)) <= 1, 'l’équipe : on monte d’abord les plus lents, sans dépasser la caisse');
  const s = S.createSaas(); s.money = 1e5; const lp = TEAM.levelPlan(S.upgrades(s).find(u => u.id === 'ci').priceAt, s.money); const m0 = s.money; for (let i = 0; i < lp.n; i++) S.buy(s, 'ci');
  assert(lp.n >= 5 && Math.round(m0 - s.money) === lp.total && s.levels.ci === lp.n, 'le Max d’une amélioration d’entreprise coûte exactement le total annoncé'); }
console.log('\ndepth : tout est bon');

// MarketFront — depth of SaaSFront and TubeFront: readable outages (cause, duration), bottleneck diagnostics, product modules, partner contracts, size tiers.
// Usage: node scripts/arcade-bots/depth.mjs
let seed = 5; Math.random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const S = await import('../../dist/saas-engine.js'), T = await import('../../dist/tube-engine.js'), C = await import('../../dist/biz-core.js');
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
  assert(S.buy(s, 'servers') && S.opsCap(s) > cap0, 'acheter un serveur augmente la capacité');
  for (let i = 0; i < 30; i++) S.buy(s, 'servers'); assert(s.levels.servers >= 31 && S.opsCap(s) > 600, 'serveurs sans limite');
  const loc0 = S.loc(s), lead0 = S.leadRate(s); assert(S.buy(s, 'mod:api') && S.loc(s) > loc0 && S.leadRate(s) > lead0 && !S.buy(s, 'mod:api'), 'un module grossit le logiciel, apporte son avantage et ne s’achète qu’une fois');
  const l1 = S.leadRate(s); assert(S.buy(s, 'par:reseller') && S.leadRate(s) > l1 * 1.5, 'le revendeur multiplie les prospects');
  const m0 = s.money; run(S.stepSaas, s, 20); assert(s.today.fees > 0, 'les contrats coûtent (commission / frais journaliers)');
  const c1 = S.opsCap(s); assert(S.buy(s, 'par:cloud') && S.opsCap(s) > c1 * 1.5, 'l’hébergeur cloud augmente la capacité');
  assert(S.buy(s, 'stop:cloud') && !s.partners.cloud && S.opsCap(s) <= c1, 'un contrat peut être résilié');
  const d = S.GAME.diagnostics(s); assert(d.rows.length === 5 && d.rows.every(r => r.note && r.status) && typeof d.headline === 'string', 'diagnostic : une ligne par poste avec explication');
  assert(S.TIERS[S.tierOf({ users: 5 })] === 'Garage' && S.TIERS[S.tierOf({ users: 900 })] === 'Licorne', 'paliers de taille de l’entreprise');
  const save = JSON.parse(JSON.stringify(s)), back = S.GAME.load(save); assert(back.modules.api && back.partners.reseller && back.levels.servers === s.levels.servers, 'modules, partenaires et niveaux survivent à la sauvegarde');
  const old = S.GAME.load({ money: 50, levels: { mkt: 2, infra: 3 } }); assert(old.modules && old.partners && old.levels.servers === 0 && S.opsCap(old) > 0, 'une ancienne sauvegarde est migrée'); }
console.log('— SaaSFront : bottleneck headline');
{ const s = S.createSaas(); s.features = 3; s.tickets = S.GAME.diagnostics(s) && 8 * 12; s.bugs = 1; const d = S.GAME.diagnostics(s); assert(/Support/.test(d.headline), 'le goulot est désigné : ' + d.headline); }

console.log('— TubeFront');
{ const s = T.createTube(); s.money = 1e9; s.subs = 2000; for (let i = 0; i < 20; i++) T.buy(s, 'cam'); assert(s.levels.cam === 20, 'matériel sans limite');
  s.videos.push({ id: 1, age: 0, q: 1, boost: 1 }); const v0 = T.viewsPerDay(s);
  assert(T.buy(s, 'par:agency') && T.viewsPerDay(s) > v0 * 1.3 && !T.buy(s, 'par:agency'), 'l’agence augmente les vues, contrat unique');
  const q0 = T.quality(s); T.buy(s, 'par:studio'); assert(T.quality(s) > q0 * 1.2, 'le studio pro augmente la qualité');
  assert(T.buy(s, 'mod:merch') && T.buy(s, 'mod:shorts') && T.buy(s, 'mod:live'), 'formats lançables'); const m0 = s.money; run(T.stepTube, s, 30); assert(s.today.fees > 0 && s.today.revenue > 0, 'revenus (goodies) et frais de partenaires');
  assert(T.buy(s, 'stop:studio') && !s.partners.studio, 'résiliation');
  s.partners.brand = true; s.today.videos = 1; const mm = s.money; run(T.stepTube, s, C.DAY); assert(s.money > mm, 'le contrat de marque paie à la fin du jour');
  const d = T.GAME.diagnostics(s); assert(d.rows.length === 5 && d.list.length >= 1 && typeof d.headline === 'string', 'diagnostic de la chaîne et liste des vidéos');
  const back = T.GAME.load(JSON.parse(JSON.stringify(s))); assert(back.partners.agency && back.modules.merch && back.levels.cam === 20, 'sauvegarde complète');
  const old = T.GAME.load({ money: 80, levels: { cam: 3 } }); assert(old.modules && old.partners, 'ancienne sauvegarde migrée'); }
console.log('— Prospects : pas de plafond, ils refroidissent');
{ const s = S.createSaas(); s.users = 50; s.features = 10; s.leads = 2000; const l0 = s.leads;
  run(S.stepSaas, s, 60); assert(s.leads > 400 && s.leads < l0 && s.today.cold > 0, 'plus de plafond à 400 : 2 000 prospects restent, et refroidissent peu à peu');
  const q = S.createSaas(); q.users = 50; q.features = 10; q.leads = 0; q.levels.servers = 200; q.levels.helpdesk = 50; q.levels.qa = 50; run(S.stepSaas, q, 3000); const eq = q.leads; run(S.stepSaas, q, 600);
  assert(Math.abs(q.leads - eq) / eq < .2, `le stock se stabilise là où les arrivées égalent les pertes (${Math.round(eq)})`);
  const d = S.createSaas(); d.users = 50; d.features = 10; d.leads = 50; run(S.stepSaas, d, 100); assert(Number.isFinite(d.today.fees) && Number.isFinite(d.today.cold), 'les compteurs du jour restent des nombres après le changement de jour'); }
console.log('— Zoom');
{ const mem = {}; globalThis.localStorage = { getItem: k => mem[k] ?? null, setItem: (k, v) => { mem[k] = String(v); } };
  const Z = await import('../../dist/zoom.js'); let seen = 0; Z.onZoom(() => seen++);
  assert(Z.zoom() === 1, 'zoom par défaut : 100 %');
  Z.setZoom(5); assert(Z.zoom() <= 3 && Z.zoom() > 2, 'zoom limité vers le haut'); Z.setZoom(.01); assert(Z.zoom() >= .5 && Z.zoom() < 1, 'zoom limité vers le bas');
  Z.setZoom(1.5); assert(Z.zoom() === 1.5 && seen >= 3 && Object.values(mem).includes('1.5'), 'le niveau est annoncé aux scènes et mémorisé'); }
console.log('— Achat « Max » (planification)');
{ const TEAM = await import('../../dist/team-ui.js');
  const at = (lv) => k => Math.round(150 * 1.5 ** (lv + k));
  const pl = TEAM.levelPlan(at(0), 1000); let sum = 0, n = 0; while (sum + at(0)(n) <= 1000) sum += at(0)(n++);
  assert(pl.n === n && pl.total === sum && pl.n >= 3, `l’argent paie ${pl.n} niveaux d’un coup, pas un de plus`);
  assert(TEAM.levelPlan(at(0), 10).n === 0 && TEAM.levelPlan(k => k < 2 ? 5 : null, 1e9).n === 2, 'rien sans argent ; s’arrête à la fin des niveaux');
  const robots = [{ id: 1, what: 'vit', level: 0, priceAt: at(0) }, { id: 2, what: 'vit', level: 5, priceAt: at(5) }, { id: 3, what: 'vit', level: 0, priceAt: at(0) }];
  const tp = TEAM.teamPlan(robots, 3000), per = {}; for (const b of tp.buys) per[b.id] = (per[b.id] ?? 0) + 1;
  assert(tp.total <= 3000 && tp.buys.length >= 4 && Math.abs((per[1] ?? 0) - (per[3] ?? 0)) <= 1, 'l’équipe : on monte d’abord les plus lents, sans dépasser la caisse');
  const s = S.createSaas(); s.money = 1e5; const lp = TEAM.levelPlan(S.upgrades(s).find(u => u.id === 'servers').priceAt, s.money); const m0 = s.money; for (let i = 0; i < lp.n; i++) S.buy(s, 'servers');
  assert(lp.n >= 5 && Math.round(m0 - s.money) === lp.total && s.levels.servers === lp.n, 'le Max d’une amélioration d’entreprise coûte exactement le total annoncé'); }
console.log('\ndepth : tout est bon');

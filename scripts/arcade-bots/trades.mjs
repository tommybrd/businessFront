// BusinessFront — the businesses with a gameplay of their own (HotelFront…): a player who walks to the jobs, takes the decisions of the trade
// and buys levels. Checks the first minutes by hand, growth over weeks, what goes wrong when nobody works, the ceilings, saves (and those of the
// first version, refunded), the background runner, the accounts, and that every order offered by a panel or a card is understood.
// Usage: node scripts/arcade-bots/trades.mjs [kind]
let seed = 7; Math.random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const store = new Map();
globalThis.localStorage = { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const assert = (c, m) => { if (!c) { console.error('ÉCHEC :', m); process.exit(1); } console.log('ok', m); };
const { COMPANIES } = await import('../../dist/companies.js');
const I = await import('../../dist/instances.js'), BG = await import('../../dist/background.js'), F = await import('../../dist/finance.js'), MA = await import('../../dist/ma.js');
const { CATS } = await import('../../dist/procure.js'), M = await import('../../dist/money.js');
const { PLAYERS } = await import('./players.mjs');
const only = process.argv[2], KINDS = Object.keys(PLAYERS).filter(k => !only || k === only);
const run = (G, s, sec, P) => { for (let i = 0; i < sec * 10; i++) { G.step(s, .1, P?.play?.(s, i) ?? { x: 0, z: 0 }); if (P && i % 50 === 0) P.manage(s, G); } };
const buttons = rows => rows.flatMap(r => r.buttons ?? []);
for (const k of KINDS) {
  const E = await import(`../../dist/${k}-engine.js`), G = E.GAME, P = PLAYERS[k];
  console.log('\n— ' + G.name);
  // A robot must reach every room of every floor and come back, at any speed: it once went up and down for ever in front of the lift.
  if (k === 'hotel') { let stuck = 0, n = 0; const spots = [[E.LINEN.x, E.LINEN.z + .8], [E.KITCHEN.x, E.KITCHEN.z + .8]]; for (let i = 0; i < E.COLS * E.FLOORS; i++) { const p = E.slotPos(i); spots.push([p.x, p.z + .6], [p.x + 1.15, p.z + .9]); }
    for (const st of [.06, .36, 1.2]) for (const a of spots) for (const b of spots) { let [x, z] = a, i = 0; for (; i < 3000; i++) { const q = Math.hypot(b[0] - x, b[1] - z) > .15 ? E.way(x, z, ...b) : null, [u, v] = q ?? b, d = Math.hypot(u - x, v - z); if (d < .15) { if (q) i = 3000; break; } const m = Math.min(d, st); x += (u - x) / d * m; z += (v - z) / d * m; } n++; if (i >= 3000) stuck++; }
    assert(!stuck, `${n} trajets de robot entre tous les étages, aucun bloqué à l’ascenseur`); }
  const c = COMPANIES.find(x => x.id === k);
  assert(c && c.key === E.KEY && I.BASE[k] === E.KEY && BG.ENGINES[k] && MA.SECTORS[k] && F.FIXED[k] && CATS.services.covers.includes(k), 'au catalogue, au groupe, en arrière-plan, aux fusions, aux comptes et aux achats');
  const s = G.create();
  assert(s.money > 0 && G.hud(s).length === 5 && G.hint(s).length > 0 && G.upgrades(s).length >= 12 && G.panels.length >= 1 && G.diagnostics(s).rows.length >= 1, 'une nouvelle partie : compteurs, objectif, améliorations, panneaux du métier, diagnostic');
  // By hand, without any robot: the first two days already sell something.
  run(G, s, 200, { play: P.play, manage() {} });
  assert(s.served > 0 && s.lastDay.revenue > 0 && s.goal >= 1, `à la main, sans robot : ${s.served} ventes, ${M.money(s.lastDay.revenue)} par jour, objectif ${s.goal} atteint`);
  // Nobody at work: business is lost and the reputation falls.
  const idle = G.create(); let lost = 0; for (let d = 0; d < 12; d++) { run(G, idle, 90.5); lost += idle.lastDay.lost; }
  assert(lost > 0 && idle.rep <= 3, `personne au travail : ${lost} clients perdus, ★ ${idle.rep.toFixed(1)}`);
  // A player for 60 days.
  const w = G.create(); run(G, w, 90 * 60, P);
  assert(w.lastDay.revenue > s.lastDay.revenue * 4 && w.rep > 2 && Number.isFinite(w.money) && w.jobs.length < 200, `60 jours joués : ${M.money(w.lastDay.revenue)} par jour, ★ ${w.rep.toFixed(1)}, ${w.helpers.length} robots, objectif ${w.goal}`);
  // A robot that keeps the same task for more than 20 s is stuck on its way (seen on 23/12/2026 at CaféFront's counter).
  { const r = G.create(), seen = new Map(); let worst = 0, what = ''; r.money = 1e5; for (let i = 0; i < 5; i++) G.crew.hire(r); r.money = 300;
    for (let i = 0; i < 20 * 300; i++) { G.step(r, .05); for (const h of r.helpers) { const j = r.jobs.find(j => j.id === h.job), key = `${h.job}/${h.carry ?? ''}/${j ? j.w < j.w0 : ''}`, o = seen.get(h.id); if (!h.job || o?.key !== key) { seen.set(h.id, { key, t: 0 }); continue; } o.t += .05; if (o.t > worst) { worst = o.t; what = j?.m; } } }
    assert(worst < 20, `aucun robot bloqué en chemin (au plus ${worst.toFixed(0)} s sur une tâche${what ? ' : ' + what : ''})`); }
  // Upgrade tiles on the floor: in the walkable area, apart from each other, never where the director works; stopping there buys, walking across does not.
  { const { tilesOf, makeTileBuyer } = await import('../../dist/biz-tiles.js'), r = G.create(); r.goal = 99; r.money = 1e7; const T = tilesOf(G, r), B = G.bounds, bad = [];
    T.forEach((u, i) => { const [x, z] = u.pos; if (x < B.x0 || x > B.x1 || z < B.z0 || z > B.z1) bad.push(u.id + ' hors de portée'); T.slice(i + 1).forEach(v => { if (Math.hypot(v.pos[0] - x, v.pos[1] - z) < 1.95) bad.push(`${u.id} touche ${v.id}`); }); });
    const spots = new Set(); for (let i = 0; i < 20 * 400; i++) { G.step(r, .05); for (const j of r.jobs ?? []) spots.add(j.x.toFixed(1) + ',' + j.z.toFixed(1)); }
    for (const u of T) for (const q of spots) { const [x, z] = q.split(',').map(Number); if (typeof G.tiles[u.id] !== 'function' && Math.hypot(u.pos[0] - x, u.pos[1] - z) < 1.55) { bad.push(`${u.id} sur un poste (${q})`); break; } }
    assert(T.length >= 6 && !bad.length, `${T.length} cases d’amélioration au sol${bad.length ? ' : ' + bad.join(', ') : ', toutes accessibles et bien espacées'}`);
    let ok = 0; for (const u of T) { const s2 = G.create(), b = makeTileBuyer(G); s2.goal = 99; s2.money = 1e7; const q = tilesOf(G, s2).find(v => v.id === u.id); Object.assign(s2.player, { x: q.pos[0], z: q.pos[1], moving: true, working: null }); for (let i = 0; i < 60; i++) b.step(s2, .05); const walked = s2.levels[u.id]; s2.player.moving = false; for (let i = 0; i < 40 && !s2.levels[u.id]; i++) b.step(s2, .05); if (!walked && s2.levels[u.id] === 1) ok++; }
    { const s3 = G.create(), b = makeTileBuyer(G); s3.goal = 99; s3.money = 1e9; const q = tilesOf(G, s3).find(u => u.max == null), n = () => s3.levels[q.id] | 0; Object.assign(s3.player, { x: q.pos[0], z: q.pos[1], moving: false, working: null }); for (let i = 0; i < 1200; i++) b.step(s3, .05); const idle = n(); s3.player.moving = true; b.step(s3, .05); s3.player.moving = false; for (let i = 0; i < 1200; i++) b.step(s3, .05); assert(idle === 0 && n() === 3, `directeur oublié sur une case : rien à l’ouverture, ${n()} niveaux au plus ensuite`); }
    assert(ok === T.length, `${ok} cases achètent quand on s’arrête dessus, aucune en passant`); const first = tilesOf(G, G.create()).length; assert(first >= 1 && first <= 5, `${first} cases au départ, les autres viennent avec les objectifs`); }
  // Every button of the panels and cards is an order the engine knows: when it is not greyed out, it changes something.
  const rich = G.load(JSON.parse(JSON.stringify(w))); rich.money = 1e12; let nb = 0;
  for (const p of G.panels) for (const b of buttons(p.view(rich))) { const t = G.load(JSON.parse(JSON.stringify(rich))); if (b.off || b.on) continue; assert.quiet ??= 0; if (!(b.act.startsWith('shop:') ? G.buy(t, b.act.slice(5)) : G.act(t, b.act))) assert(false, `panneau ${p.id} : « ${b.label} » (${b.act}) ne fait rien`); nb++; }
  const cards = P.spots(rich).map(([x, z]) => G.tap(rich, x, z)).filter(Boolean); assert(cards.length > 0, `${cards.length} objets touchables dans la scène`);
  for (const t of cards) { const C = G.card(rich, t); if (!C) continue; for (const b of buttons(C.rows)) { if (b.off || b.on) continue; const u = G.load(JSON.parse(JSON.stringify(rich))); if (!G.act(u, b.act)) assert(false, `fiche ${t} : « ${b.label} » (${b.act}) ne fait rien`); nb++; } }
  assert(nb >= 8, `${nb} décisions proposées, toutes comprises`);
  assert(!G.act(rich, 'nimporte:quoi') && !G.act(rich, ''), 'un ordre inconnu est refusé');
  // LogiFront: the vehicles are chosen in the team panel, one per robot; chosen on the road, the new one is paid at once and waits at the depot.
  if (G.team) { const veh = [...new Set(rich.helpers.map(h => h.veh))].length; assert(!G.panels.some(p => p.id === 'fleet') && rich.helpers.every(h => G.team.row(rich, h).buttons.length === 3 && G.team.row(rich, h).buttons.filter(b => b.on).length === 1), `${rich.helpers.length} robots, chacun avec son véhicule à choisir dans l’équipe (${veh} types)`);
    for (const st of ['dock', 'road']) { const t = G.load(JSON.parse(JSON.stringify(rich))), h = t.helpers.find(h => h.st === st); if (!h) continue; const b = G.team.row(t, h).buttons.find(b => !b.on), v = b.act.split(':')[2], m = t.money; assert(!b.off && G.act(t, b.act) && t.money < m && (st === 'dock' ? h.veh === v : h.next === v && h.veh !== v), st === 'dock' ? 'au dépôt, le véhicule change tout de suite' : 'en tournée, il est payé et réservé'); if (st === 'dock') continue;
      assert(!G.act(t, `veh:${h.id}:${h.veh}`) && G.load(JSON.parse(JSON.stringify(t))).helpers.find(x => x.id === h.id).next === v, 'une seule réservation à la fois, gardée par la sauvegarde'); for (let i = 0; i < 6000 && h.next; i++) G.step(t, .05); assert(h.veh === v && !h.next, 'il est remplacé au retour au dépôt'); } }
  // Ceilings.
  const big = G.load(JSON.parse(JSON.stringify(w))); for (const u of G.upgrades(big)) if (!u.id.includes(':')) big.levels[u.id] = u.max ?? 120; big.money = 1e6; run(G, big, 200, { play: P.play, manage() {} });
  assert(big.lastDay.revenue <= 1.001e9 && big.lastDay.revenue > w.lastDay.revenue && Number.isFinite(big.money), `niveaux 120 : ${M.money(big.lastDay.revenue)} par jour, plafond 1 Md €`);
  // One-off options and contracts.
  const o = G.create(); o.money = 1e6; const ups = G.upgrades(o), one = ups.find(x => x.id.startsWith('mod:')); assert(G.buy(o, one.id) && G.upgrades(o).find(x => x.id === one.id).owned && !G.buy(o, one.id), 'une option s’achète une fois');
  for (const u of ups.filter(x => x.id.startsWith('mod:') && x.id !== one.id)) G.buy(o, u.id); const con = G.upgrades(o).find(x => x.cancel); assert(con && G.buy(o, con.cancel) && !G.upgrades(o).find(x => x.id === con.id).owned, 'un contrat se signe et se résilie');
  // Saves.
  const back = G.load(JSON.parse(JSON.stringify(w)));
  assert(back.served === w.served && back.helpers.length === w.helpers.length && Math.abs(back.money - w.money) < 1e-6 && JSON.stringify(back.levels) === JSON.stringify(w.levels), 'la sauvegarde se recharge à l’identique'); run(G, back, 60, P);
  const broken = G.load({ schema: 2, money: 'x', jobs: 3, rep: 99, levels: { nope: 3 }, helpers: 'x', reviews: null }); run(G, broken, 30, P);
  assert(broken.money >= 0 && broken.rep <= 5 && !('nope' in broken.levels), 'une sauvegarde abîmée est réparée');
  const old = G.load({ schema: 1, money: 500, day: 9, clock: 3, rep: 3.4, q: [1, 2, 3], p: [0, 0, 0], levels: { mkt: 2, m0: 1 }, modules: {}, partners: {}, helpers: [{ id: 4, name: 'Robot 1', loop: 'ancien', vit: 2, auto: 3, paid: 300, x: 0, z: 0 }], fin: { day: 9 } });
  assert(old.money > 900 && old.day === 9 && old.helpers.length === 1 && old.helpers[0].vit === 2 && old.fin.day === 9 && old.schema === 2, `une partie de l’ancienne version garde caisse, robots et comptes, l’ancien matériel est remboursé (${M.money(old.money)})`); run(G, old, 120, P);
  // Accounts and background.
  const b = F.settle({ L: w.lastDay, kind: k, s: w, opt: {}, cash: w.money, day: 30, avg: w.lastDay.revenue });
  assert(b.fixed > 0 && b.staff > 0 && b.ebe < b.revenue * .8, `comptes : achats ${Math.round((b.buy + b.opex) / b.revenue * 100)} % du CA, marge d’exploitation ${Math.round(b.ebe / b.revenue * 100)} %`);
  store.set(E.KEY, JSON.stringify(w)); await BG.tickBackground(Date.now(), 100);
  assert(JSON.parse(store.get(E.KEY)).t > w.t, 'l’arrière-plan la fait tourner quand elle est fermée'); store.delete(E.KEY);
}
console.log('\nLes métiers : tout est vert.');

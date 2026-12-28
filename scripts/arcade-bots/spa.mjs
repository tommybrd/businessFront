// GymFront's spa: baths without limit, two decisions that matter, water that needs care, the old sauna converted, money that stays reasonable.
import * as G from '../../dist/gym-engine.js';
import * as SPA from '../../dist/gym-spa.js';
let seed = 5; Math.random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
let bad = 0; const assert = (c, t) => { console.log((c ? 'ok    ' : 'ÉCHEC ') + t); if (!c) { bad++; process.exitCode = 1; } };
const g = G.GAME, copy = o => JSON.parse(JSON.stringify(o)), run = (s, d) => { for (let i = 0; i < 900 * d; i++) g.step(s, .1); return s; };
const club = (lv = {}, f = () => {}) => { seed = 5; const s = G.create(); Object.assign(s.levels, { area: 3, stand: 6, mkt: 5, gate: 8, mist: 8, iot: 8, filter: 6, ...lv }); s.money = 1e6; G.grow(s); g.act(s, 'equip'); s.rep = 4; s.club = { run: 60, lift: 60, zen: 60, fit: 60 }; s.event = s.next = null; f(s); return s; };
const text = JSON.stringify([SPA.rows(club({ sauna: 1 }), G.shop), SPA.BATHS, SPA.ACCESS, SPA.HEAT, SPA.LEVELS]); assert(!/\bcours\b|coach|planning|horaire/i.test(text), 'ni cours, ni planning');
const none = club(), rows = G.PANELS.find(p => p.id === 'spa').view(none); assert(SPA.seats(none) === 0 && rows.filter(r => r.buttons?.some(b => /Installer/.test(b.label))).length === 5, 'cinq bains à installer depuis le panneau');
{ const s = club({}, s => { s.money = 1e15; }); let ok = true; for (let i = 0; i < 40; i++) ok &&= g.act(s, 'spa:buy:pool'); assert(ok && SPA.seats(s) === 320, 'aucun plafond de niveaux'); s.money = 0; assert(!g.act(s, 'spa:buy:sauna') && !g.act(s, 'spa:buy:area') && !g.act(s, 'spa:acc:zz'), 'rien sans argent, ni ordre absurde'); }
const all = { sauna: 4, cold: 4, jet: 4, massage: 3, pool: 3 }, A = run(club(), 8), B = run(club(all), 8);
assert(B.spa.last.got > 100 && B.spa.last.cash > 0 && B.lastDay.revenue > A.lastDay.revenue * 1.1 && B.lastDay.own > 0, `avec un spa : ${A.lastDay.revenue} → ${B.lastDay.revenue} $ par mois, dont ${B.spa.last.cash} de tickets, ${B.spa.last.got} entrées`);
assert(B.spa.in <= SPA.seats(B) + 1e-6 && Object.values(B.happy).reduce((a, b) => a + b) > Object.values(A.happy).reduce((a, b) => a + b), 'jamais plus de monde que de places, et des membres plus contents');
const C = run(club(all, s => { s.spa.acc = 'club'; }), 8); assert(C.spa.last.cash === 0 && G.fairFee(C) > G.fairFee(club(all, s => { s.spa.acc = 'ticket'; })), 'membres seuls : pas de tickets, un abonnement qui vaut plus');
const H = run(club(all, s => { s.spa.heat = 'hot'; }), 3), E = run(club(all, s => { s.spa.heat = 'eco'; }), 3); assert(H.lastDay.own > E.lastDay.own * 2 && SPA.guests(H) / H.rep > SPA.guests(E) / E.rep, 'plus chaud : plus de monde, plus de factures');
const D = run(club({ ...all, filter: 0 }), 3); assert(D.spa.water < .3 && D.jobs.some(j => j.m === 'spa'), 'sans entretien, l’eau se trouble et une tâche attend'); g.manage(D, 'hire', 'robot'); run(D, 2); assert(D.spa.water > .5, 'un robot suffit à la rendre claire');
const old = copy(G.create()); delete old.spa; old.modules.sauna = true; const L = g.load(old); assert(L.levels.sauna === 2 && L.spa.acc === 'all' && !L.modules.sauna && g.load(copy(L)).levels.sauna === 2, 'l’ancien sauna devient deux niveaux du nouveau, une seule fois');
const broken = g.load({ ...copy(B), spa: { acc: 'x', heat: 4, water: 'a', in: null } }); assert(broken.spa.acc === 'all' && broken.spa.water === 1, 'une sauvegarde abîmée se recharge');
const big = run(club({ sauna: 25, cold: 25, jet: 25, massage: 25, pool: 25, filter: 25 }), 6); assert(big.spa.last.cash < 2e6, `un spa immense reste raisonnable : ${big.spa.last.cash} $ de tickets par mois`);
assert(g.diagnostics(B).rows.some(r => r.id === 'spa') && !g.diagnostics(none).rows.some(r => r.id === 'spa'), 'le diagnostic montre les places du spa');
console.log(bad ? `${bad} échec(s)` : 'Spa de GymFront : tout est vert.');

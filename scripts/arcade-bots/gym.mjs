// GymFront without classes: nothing of them is left in play, older saves load safely and get their money back once.
import * as G from '../../dist/gym-engine.js';
let bad = 0; const assert = (c, t) => { console.log((c ? 'ok    ' : 'ÉCHEC ') + t); if (!c) { bad++; process.exitCode = 1; } };
const text = s => JSON.stringify([G.PANELS.map(p => [p.label, p.title, p.help, p.view(s)]), G.GAME.upgrades(s).map(u => [u.name, u.desc]), G.MISSIONS, G.EVENTS, G.GOALS.list.map(g => g.t), G.diagnostics(s), G.hint(s), G.GAME.upgradesHelp]);
const s = G.create(); assert(!/\bcours\b(?! de)|coach/i.test(text(s)), 'plus aucun cours ni coach dans les panneaux');
const old = JSON.parse(JSON.stringify(G.create())); Object.assign(old, { money: 1000, goal: 7, timetable: ['yoga', 'spin', 'none', 'cross'], lesson: { c: 'yoga', i: 0, t: 3, ok: false }, taught: 0, event: { k: 'star', until: 9 } });
old.levels.studio = 2; old.levels.screen = 1; old.helpers = [{ id: 50, robot: true, name: 'Robot 1', loop: 'coach', vit: 2, x: 0, z: 0 }]; old.nextId = 60; old.jobs = [{ id: 51, m: 'coach', x: 9, z: -6, w: 7, pri: 3, t: 0 }];
old.people = [{ id: 52, prof: 'zen', trial: false, st: 'class', t: 4, x: 9, z: -4, to: null, steps: ['calm'], log: [], w: 0, did: true }];
const n = G.load(old); assert(n.money === 1000 + 220 + 330 + 420, 'les niveaux achetés pour les cours sont remboursés'); assert(n.goal === 7 && !n.event && !n.lesson && !n.timetable && !n.jobs.some(j => j.m === 'coach') && G.MISSIONS.some(m => m.id === n.helpers[0].loop), 'une ancienne partie se charge proprement');
for (let i = 0; i < 600; i++) G.step(n, .1); assert(!n.people.some(p => p.id === 52), 'les membres qui étaient en cours finissent leur séance');
const again = G.load(JSON.parse(JSON.stringify(n))), cash = n.money; assert(again.money === cash, 'le remboursement n’arrive qu’une fois');
console.log(bad ? `${bad} échec(s)` : 'GymFront sans cours : tout est bon');

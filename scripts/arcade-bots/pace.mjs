// How often a page draws (dist/pace.js) and the light reading of the group record (dist/holding.js).
// Usage: node scripts/arcade-bots/pace.mjs
import { readFileSync } from 'node:fs';
const P = await import('../../dist/pace.js');
const assert = (c, m) => { if (!c) { console.error('ÉCHEC :', m); process.exit(1); } console.log('ok', m); };
const R = (since, holding, focus) => P.rateFor({ since, holding, focus });
assert(R(0, false, true) === 60 && R(9e9, true, true) === 60, 'soixante images par seconde quand le joueur agit');
assert(R(P.CALM + 1, false, true) === 30, 'trente quand il regarde');
assert(R(P.CALM + 1, false, false) === 15, 'quinze quand il travaille dans une autre fenêtre');
// Pictures really drawn on usual screens: the rate asked for is never passed by much, and never missed by half.
for (const hz of [60, 75, 120, 144]) for (const r of [60, 30, 15]) { let last = -1e9, n = 0; for (let i = 0; i < hz * 10; i++) { const t = i * 1000 / hz + (i % 3 - 1) * .8; if (P.due(t - last, r)) { last = t; n++; } } assert(n / 10 <= r * 1.27 && n / 10 >= r * .74, `écran à ${hz} images : ${(n / 10).toFixed(0)} dessinées pour ${r} demandées`); }
for (const f of ['arcade', 'camping', 'biz-app', 'hq', 'reseau']) { const s = readFileSync(new URL(`../../dist/${f}.js`, import.meta.url), 'utf8'); assert(s.includes('pace(frame)') && !s.includes('requestAnimationFrame(frame)'), `${f} suit le rythme commun`); }
console.log('Rythme des images : tout est vert.');

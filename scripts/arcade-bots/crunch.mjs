// BusinessFront — the closed businesses are played in a separate thread (dist/crunch.js): they must earn exactly what they earned in the page.
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
globalThis.addEventListener = () => {};
let seed = 1; Math.random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
let clock = 1.8e12; Date.now = () => clock;
const B = await import('../../dist/background.js'), C = await import('../../dist/crunch.js'), I = await import('../../dist/instances.js');
const assert = (c, m) => { if (!c) { console.error('ÉCHEC :', m); process.exit(1); } console.log('ok', m); };
// The thread, played here: every message is copied as the browser would.
function thread() { let back; const on = C.serve(m => back(structuredClone(m))); let q = Promise.resolve(); back = C.connect(m => { const x = structuredClone(m); q = q.then(() => on(x)); }); }
const START = {}; for (const k of Object.keys(B.ENGINES)) { const m = await B.ENGINES[k].mod(), E = B.ENGINES[k]; seed = 5; const s = m.GAME?.create ? m.GAME.create() : k === 'arcade' ? m.createArcade() : m.createCamping(); s.money = 4e4;
  // A little staff, so that something is under way at every moment.
  for (let i = 0; i < 4; i++) m.GAME?.crew ? m.GAME.crew.hire(s, null) : m.manage(s, 'hire', 'robot'); START[k] = JSON.stringify(s); }
const tick = async () => { clock += 1000; const p = B.tickBackground(); await p; for (let i = 0; i < 12; i++) await new Promise(r => setImmediate(r)); };
async function run(k, apart, secs) { store.clear(); store.set(I.keyOf(k), START[k]); clock = 1.8e12; C.disconnect(); if (apart) thread(); B.startBackground(null); seed = 9; await tick(); for (let i = 0; i < secs; i++) await tick(); C.disconnect(); return JSON.parse(store.get(I.keyOf(k))); }
const real = globalThis.setInterval; globalThis.setInterval = () => 0;
for (const k of Object.keys(B.ENGINES)) { const a = await run(k, false, 240), b = await run(k, true, 240), clean = s => { const c = { ...s }; delete c.popups; return JSON.stringify(c); };
  assert(b.t > 230 && Math.abs(a.t - b.t) < 1e-6, `${k} : quatre minutes jouées à part, comme dans la page`);
  assert(clean(a) === clean(b), `${k} : même partie à l’arrivée (${Math.round(a.money)} / ${Math.round(b.money)} €)${clean(a) === clean(b) ? '' : ' — ' + Object.keys(a).filter(x => JSON.stringify(a[x]) !== JSON.stringify(b[x])).join()}`); }
// The player spends from the HQ while a round is under way: the purchase stays, and the time is not lost.
{ const K = I.keyOf('saas'); store.clear(); store.set(K, START.saas); clock = 1.8e12; C.disconnect(); thread(); B.startBackground(null); await tick(); const t0 = JSON.parse(store.get(K)).t; clock += 1000; const p = B.tickBackground(); await p; const s = JSON.parse(store.get(K)); s.money = 123; s.mark = 1; store.set(K, JSON.stringify(s)); for (let i = 0; i < 12; i++) await new Promise(r => setImmediate(r));
  assert(JSON.parse(store.get(K)).mark === 1 && JSON.parse(store.get(K)).money === 123, 'un achat fait pendant le calcul n’est jamais écrasé'); await tick(); const e = JSON.parse(store.get(K)); assert(e.t - t0 > 1.9, 'le temps du tour jeté est rejoué ensuite'); }
// A hidden tab: the beat of the thread lets the time go by.
{ const P = await import('../../dist/pace.js'), T = []; globalThis.document = { hidden: true, hasFocus: () => false, addEventListener() {} }; let raf = null; globalThis.requestAnimationFrame = f => { raf = f; }; P.pace(t => T.push(t)); P.beat(1e6); T.length = 0;
  P.beat(1e6 + 1000); assert(T.length === 10 && T.at(-1) === 1e6 + 1000, 'onglet caché : une seconde passe en dix pas'); }
globalThis.setInterval = real; console.log('\ncalcul à part : tout est bon'); process.exit(0);

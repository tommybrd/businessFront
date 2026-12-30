// One page for the whole game (dist/room.js): every page of the game registers its room, nothing goes from one to the other by loading a page, nothing
// takes a 3D engine of its own; and what a room installs is taken away when it is left (played here on a pretended page).
import { readFileSync, readdirSync } from 'node:fs';
import assert from 'node:assert/strict';
const D = new URL('../../dist/', import.meta.url), text = f => readFileSync(new URL(f, D), 'utf8'), files = readdirSync(D).filter(f => f.endsWith('.js'));
const pages = readdirSync(D).filter(f => f.endsWith('.html') && f !== 'accueil.html'), src = text('room.js');
for (const p of pages) { const m = [...text(p).matchAll(/<script type="module" src="\.\/(\w+\.js)">/g)]; assert.equal(m.length, 1, `${p} : un seul fichier de jeu`);
  assert.match(text(m[0][1]), /\broom\(import\.meta\.url,/, `${m[0][1]} n’enregistre pas sa salle`); assert.equal((text(p).match(/<canvas /g) ?? []).length, 1, `${p} : une seule toile`);
  assert.match(src, new RegExp(`\\b${p.replace('.html', '')}\\b`), `room.js ne connaît pas ${p}`); }
for (const f of files) { const s = text(f); if (f !== 'room.js') assert.doesNotMatch(s, /location\.(href\s*=(?!=)|replace\(|assign\()/, `${f} : passer par visit()`); if (f !== 'engine3d.js') assert.doesNotMatch(s, /new THREE\.WebGLRenderer/, `${f} : passer par engineOn()`); }
// ---- A room installs, then goes ----
const target = () => { const L = []; return { L, addEventListener(k, f) { L.push([k, f]); }, removeEventListener(k, f) { const i = L.findIndex(x => x[0] === k && x[1] === f); if (i >= 0) L.splice(i, 1); }, fire(k, e = {}) { for (const [t, f] of [...L]) if (t === k) f.call(this, e); } }; };
const base = 'https://jeu.test/x/', H = {}, el = name => ({ nodeName: name, attributes: [], childNodes: [], remove() {}, setAttribute() {}, removeAttribute() {}, insertBefore() {}, querySelector: () => null, querySelectorAll: () => [], firstChild: null });
const win = target(), doc = Object.assign(target(), { head: el('HEAD'), body: el('BODY'), title: '', querySelectorAll: () => [{ src: new URL('hq.js', D).href }], querySelector: () => null, importNode: n => n });
const timers = new Map(); let n = 0; Object.assign(win, { setTimeout: (f, ms) => { timers.set(++n, f); return n; }, setInterval: (f, ms) => { timers.set(++n, f); return n; }, requestAnimationFrame: f => { timers.set(++n, f); return n; }, matchMedia: () => target() });
Object.assign(globalThis, { window: win, document: doc, location: { href: base + 'hq.html', origin: 'https://jeu.test', pathname: '/x/hq.html', reload() { H.reload = 1; } }, history: { pushState: (a, b, u) => { location.href = u; } } });
globalThis.addEventListener = (...x) => win.addEventListener(...x); globalThis.setTimeout = (...x) => win.setTimeout(...x);
globalThis.clearTimeout = globalThis.clearInterval = id => { timers.delete(id); };
// The other room is described by its page, as on the site (a file that needs no page stands for its game).
globalThis.fetch = async u => ({ ok: true, text: async () => u }); globalThis.DOMParser = class { parseFromString(u) { const f = u.endsWith('saas.html') ? 'money.js' : 'hq.js'; return { title: f, head: el('HEAD'), body: el('BODY'), querySelector: q => /script/.test(q) ? { getAttribute: () => new URL(f, D).href } : null }; } };
const R = await import(new URL('room.js', D)); const seen = [];
R.room(new URL('hq.js', D).href, () => { seen.push('hq'); win.addEventListener('keydown', () => seen.push('touche')); win.addEventListener('pagehide', e => seen.push('sauvé ' + !!e.door)); doc.addEventListener('click', () => {}); win.setInterval(() => {}, 1000); win.setTimeout(() => {}, 1000); win.requestAnimationFrame(() => seen.push('image'));
  R.onLeave(() => seen.push('rendu')); R.always(() => win.addEventListener('online', () => {})); });
assert.deepEqual(seen, ['hq'], 'la page ouverte démarre seule'); const image = [...timers.values()].at(-2), before = [win.L.length, doc.L.length, timers.size];
assert.deepEqual(before.slice(0, 2), [5, 1]); R.room(new URL('money.js', D).href, () => seen.push('saas ' + location.href.split('/').pop())); assert.equal(seen.length, 1, 'les autres attendent');
await R.visit('./saas.html?i=saas2'); assert.deepEqual(seen, ['hq', 'sauvé true', 'rendu', 'saas saas.html?i=saas2'], 'la salle quittée est sauvée, puis la suivante démarre');
win.fire('keydown'); image?.(); assert.equal(seen.length, 4, 'plus rien de la salle quittée ne répond'); assert.deepEqual([win.L.map(x => x[0]).sort(), doc.L.length], [['click', 'online', 'popstate'], 0], 'il ne reste que ce qui doit durer'); assert.equal(H.reload, undefined);
console.log(`ok ${pages.length} salles dans une seule page`); process.exit(0);

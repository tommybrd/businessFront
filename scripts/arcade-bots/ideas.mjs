// BusinessFront — ideas sent from the game (dist/ideas.js): recap, issue, prefilled link, waiting list. No request ever leaves this test.
// Usage: node scripts/arcade-bots/ideas.mjs
const store = new Map(), st = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
globalThis.localStorage = st; globalThis.addEventListener ??= () => {};
globalThis.fetch = () => { console.error('ÉCHEC : une requête est partie'); process.exit(1); };
const ID = await import('../../dist/ideas.js'), BG = await import('../../dist/background.js'), D = await import('../../dist/diag.js');
const assert = (c, m) => { if (!c) { console.error('ÉCHEC :', m); process.exit(1); } console.log('ok', m); };
const KEY = 'github_pat_' + 'A1b2'.repeat(20);

console.log('— Clé');
assert(ID.goodKey(KEY) && !ID.goodKey('ghp_' + 'a'.repeat(36)) && !ID.goodKey('') && !ID.goodKey(KEY + ' x'), 'seule une clé limitée est acceptée');
{ const i = ID.issueOf({ place: 'QG', tag: 'QG', type: 'bug', text: `ma clé ${KEY} et ghp_${'z'.repeat(36)}`, recap: [['Erreurs', KEY]], state: `{"a":"${KEY}"}` }), l = decodeURIComponent(ID.linkOf({ place: 'QG', type: 'bug', text: KEY, recap: [['x', KEY]] }).url);
  assert(!JSON.stringify(i).includes('A1b2A1b2') && !JSON.stringify(i).includes('zzzz') && !l.includes('A1b2A1b2'), 'une clé collée par erreur n’est jamais envoyée'); }

console.log('— Récap de chaque jeu');
for (const [k, E] of Object.entries(BG.ENGINES)) { const m = await E.mod(); let s; try { s = (m.GAME?.create ?? m.createArcade ?? m.createCamping ?? m.createState)?.(); } catch { s = null; } if (!s) { console.log('   (pas d’état pour', k + ')'); continue; }
  s.guests = [{ name: 'Prénom-Secret' }]; s.player.name = 'Prénom-Secret'; s.levels = { ...s.levels, four: 3 }; const R = ID.recapOf({ place: k, state: s, hud: ['Caisse 10 €'], errors: [], acts: ['Bilan'], loads: [.2, null, .9], device: 'x', version: 'y' }), t = ID.stateText(s);
  if (!R.length || R.some(r => /undefined|NaN|\[object/.test(r[1])) || t.length > 18000 || /Prénom-Secret/.test(t + JSON.stringify(R)) || !t.startsWith('{')) assert(false, k + ' : ' + JSON.stringify(R) + t.slice(0, 200)); console.log('ok', k, ':', R.length, 'lignes,', t.length, 'caractères d’état, aucun nom de joueur'); }
assert(ID.recapOf().length >= 1 && ID.recapOf({ state: null, diag: { rows: [null] }, loads: [NaN] }), 'un récap se fait même sans données');

console.log('— Issue');
{ const text = 'Quand il pleut, je veux un bouton « boissons chaudes » pour ne plus rien régler à la main dans le plan de la journée.\nDeuxième ligne @quelquun', recap = [['Jeu', 'CaféFront | jour 4'], ['Erreurs', '<b>x</b>\nligne']], i = ID.issueOf({ place: 'Ma boutique', tag: 'CaféFront', type: 'idee', text, recap, state: '{"a":"``` fin"}'.replace(/`/g, 'ʼ') });
  assert(i.title.length < 95 && i.title.startsWith('Ma boutique : Quand il pleut') && !i.title.includes('\n'), i.title); assert(i.labels.join() === 'idée,CaféFront', 'étiquettes : type et entreprise');
  assert(!/@quelquun/.test(i.body) && /&lt;b>x/.test(i.body) && /\\\|/.test(i.body), 'personne n’est interpellé, le tableau tient'); assert(ID.bodyOf({ type: 'bug', text: 'é'.repeat(9e4), recap, state: 'x'.repeat(9e4) }).length <= ID.MAX_BODY, 'jamais trop long pour GitHub'); }
{ const recap = Array.from({ length: 14 }, (_, i) => ['Ligne ' + i, 'é'.repeat(500)]), a = ID.linkOf({ place: 'QG', type: 'bug', text: 'court', recap: recap.slice(0, 1) }), b = ID.linkOf({ place: 'QG', type: 'bug', text: 'long '.repeat(1100), recap });
  assert(!a.cut && a.url.startsWith('https://github.com/tommybrd/businessFront/issues/new?title='), 'lien pré-rempli'); assert(b.cut && b.url.length <= ID.MAX_LINK && !/labels=/.test(b.url), `un lien trop long est raccourci (${b.url.length} caractères)`); assert(new URL(b.url).searchParams.get('title').startsWith('QG : long'), 'il reste lisible par GitHub'); }

console.log('— Envoi');
{ const ans = (status, h = {}, j = {}) => ({ status, headers: { get: k => h[k] ?? null }, json: async () => j }); let calls = [], next = []; const f = async (url, o) => { calls.push([url, o]); const r = next.shift(); if (r === 'net') throw new Error('net'); return r; };
  const issue = ID.issueOf({ place: 'QG', tag: 'QG', type: 'idee', text: 'a', recap: [] }), a = ID.enqueue(st, issue), b = ID.enqueue(st, issue); assert(ID.readQueue(st).length === 2, 'écrit dans la file avant de partir');
  assert(Object.keys(await ID.flush(st, null, f)).length === 0 && !calls.length, 'sans clé, rien ne part'); next = ['net']; let r = await ID.flush(st, KEY, f); assert(r[a].wait && ID.readQueue(st).length === 2 && calls.length === 1, 'sans réseau, tout est gardé');
  assert(calls[0][0] === 'https://api.github.com/repos/tommybrd/businessFront/issues' && !calls[0][1].body.includes(KEY), 'la clé ne part que dans l’en-tête, vers GitHub'); next = [ans(401)]; r = await ID.flush(st, KEY, f); assert(r[a].bad && ID.readQueue(st).length === 2, 'clé refusée : gardé');
  next = [ans(403, { 'retry-after': '60' })]; assert((await ID.flush(st, KEY, f))[a].wait, 'trop de demandes : plus tard'); next = [ans(201, {}, { number: 7, html_url: 'https://github.com/x/y/issues/7' }), ans(201, {}, { number: 8, html_url: 'javascript:alert(1)' })]; r = await ID.flush(st, KEY, f);
  assert(r[a].n === 7 && r[b].url === ID.LIST && ID.readQueue(st).length === 0, 'au retour, tout part une seule fois, dans l’ordre'); const c = ID.enqueue(st, issue), d = ID.enqueue(st, issue); next = [ans(422), ans(201, {}, { number: 9 })]; r = await ID.flush(st, KEY, f); assert(r[c].no && r[d].ok, 'un message refusé ne bloque pas les autres');
  store.set(ID.KEYS.queue, '{cassé'); assert(ID.readQueue(st).length === 0, 'une file abîmée ne casse rien'); void D; }
console.log('\nIdées depuis le jeu : tout est vert.'); process.exit(0);

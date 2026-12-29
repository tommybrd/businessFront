// BusinessFront — the HQ (dist/hq-engine.js): plan, walking, founding, control room levels, figures. Played with a fake browser storage.
// Usage: node scripts/arcade-bots/hq.mjs
const store = new Map();
globalThis.localStorage = { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const H = await import('../../dist/hq-engine.js');
const { syncMoney, holdingMoney, spend, netWorth, history, wealthOf, heartbeat } = await import('../../dist/holding.js');
const { COMPANIES } = await import('../../dist/companies.js');
const assert = (c, m) => { if (!c) { console.error('ÉCHEC :', m); process.exit(1); } console.log('ok', m); };
const peek = k => { try { return JSON.parse(store.get(k)); } catch { return null; } };

// A new player: only the first business (free) is founded, the others are building sites (and any slot without a business would be an empty plot).
let s = H.createHq();
assert(H.isFounded(s, 'arcade') && !H.isFounded(s, 'camping'), 'au départ seule la première entreprise (gratuite) existe');
let R = H.roomsOf(s);
assert(R.length === H.SLOTS && R[0].state === 'open' && R.slice(1).every(r => r.state === 'plot'), 'plan : un bureau ouvert, les autres sont libres');
assert(H.choices(s).map(c => c.id).join() === COMPANIES.map(c => c.id).join() && H.choices(s)[0].next === 'arcade2' && H.choices(s)[0].price > 0 && H.choices(s)[1].price === COMPANIES[1].cost, 'dans un bureau libre, on choisit n’importe quel métier : un 2ᵉ restaurant coûte plus cher, le 1ᵉʳ camping son prix de fondation');

// Walking: the lobby and the rooms are walkable, the walls are not.
assert(H.walkable(0, 6) && H.walkable(H.ROOM_X[0], -10) && !H.walkable(0, -10), 'on marche dans le hall et dans les pièces, pas à travers les murs');
assert(!H.walkable(-30, 0) && !H.walkable(0, 12), 'on ne sort pas du bâtiment');
s.x = 0; s.z = 6; for (let i = 0; i < 400; i++) H.moveHq(s, .05, { x: 1, z: -1 }); assert(H.walkable(s.x, s.z), 'se déplacer ne mène jamais hors du plan');
s.x = 0; s.z = -6; for (let i = 0; i < 100; i++) H.moveHq(s, .05, { x: 0, z: -1 }); assert(H.walkable(s.x, s.z) && s.z >= H.LOBBY.z0 - .01, 'le mur entre deux pièces arrête le joueur (on entre par la porte)');
// Doors: standing on the pad of room 0 is "door 0"; the console is another spot.
const d0 = H.doorOf(0); s.x = d0.x; s.z = d0.z; assert(H.spotAt(s)?.kind === 'door' && H.spotAt(s).slot === 0, 'sur le palier de la pièce 1 : la porte de la pièce 1');
s.x = H.CONSOLE.x; s.z = H.CONSOLE.z; assert(H.spotAt(s)?.kind === 'console', 'sur la console : la salle de contrôle');
s.x = 5; s.z = 8; assert(H.spotAt(s) === null, 'ailleurs : rien');
s.x = H.MA.x; s.z = H.MA.z; assert(H.spotAt(s)?.kind === 'ma' && H.walkable(H.MA.x, H.MA.z), 'devant le comptoir : fusions et acquisitions');
assert(H.arriveFrom(s, 'arcade') && Math.abs(s.x - H.ROOM_X[0]) < .01 && H.spotAt(s) === null, 'en revenant d’une entreprise, on se tient devant sa porte (pas dessus)');
assert(!H.arriveFrom(s, 'inconnue'), 'une entreprise inconnue ne déplace personne');

// Money: the HQ pays with its own treasury, never more than it holds.
store.set('marketfront-holding', JSON.stringify({ v: 2, money: 300, pend: {}, rules: {}, seen: {}, log: [], hist: [] }));
assert(holdingMoney() === 300, 'la trésorerie du QG vaut 300 €');
assert(!H.foundCompany(s, 'camping', spend) && !H.isFounded(s, 'camping') && holdingMoney() === 300, 'fonder sans assez d’argent échoue et ne débite rien');
store.set('marketfront-holding', JSON.stringify({ v: 2, money: 600, pend: {}, rules: {}, seen: {}, log: [], hist: [] }));
assert(H.foundCompany(s, 'camping', spend, 3) && H.isFounded(s, 'camping') && holdingMoney() === 600 - COMPANIES[1].cost && H.roomsOf(s)[3].id === 'camping', 'fonder le camping dans le bureau choisi (le 4ᵉ) débite la trésorerie du QG');
assert(!H.foundCompany(s, 'saas', () => true, 0), 'un bureau déjà occupé ne reçoit pas une autre entreprise');
assert(!H.foundCompany(s, 'camping', spend) && holdingMoney() === 600 - COMPANIES[1].cost && !H.isFounded(s, 'camping2'), 'un deuxième camping coûte plus cher : sans assez d’argent, rien ne se passe');
assert(!H.foundCompany(s, 'hotel', spend), 'une entreprise qui n’existe pas ne se fonde pas');
store.set('flux-arcade-v1', JSON.stringify({ money: 300, day: 4, rep: 3 })); const g = { money: 300, day: 4 }; syncMoney(g, 'arcade'); assert(g.money === 300 && holdingMoney() === 600 - COMPANIES[1].cost, 'la caisse d’une entreprise n’est pas touchée par les dépenses du QG');

// Saves: whoever already plays a business owns its room, in a fresh HQ.
store.set('flux-camping-v1', JSON.stringify({ money: 10, day: 2 }));
const old = H.loadHq(null, k => store.has(k)); assert(H.isFounded(old, 'camping') && H.isFounded(old, 'arcade'), 'une partie déjà commencée donne droit à sa pièce');
const none = H.loadHq('pas du json', () => false); assert(H.isFounded(none, 'arcade') && !H.isFounded(none, 'camping') && none.control === 0, 'une sauvegarde illisible repart du début');
const rt = H.loadHq(JSON.stringify(s), () => false); assert(H.isFounded(rt, 'camping') && rt.x === s.x, 'le QG se relit tel qu’il a été enregistré');
const outside = H.createHq(); outside.x = 99; assert(H.loadHq(JSON.stringify(outside), () => false).x === 0, 'un joueur enregistré hors du plan revient dans le hall');

// Control room levels: increasing costs, a ceiling, effects on the information.
assert(H.controlCost(0) < H.controlCost(1) && H.controlCost(1) < H.controlCost(3), 'les niveaux de la salle de contrôle coûtent de plus en plus cher');
store.set('marketfront-holding', JSON.stringify({ v: 2, money: 1e6, pend: {}, rules: {}, seen: {}, log: [], hist: [] }));
for (let i = 0; i < H.CONTROL.length; i++) assert(H.buyControl(s, spend) && s.control === i + 1, `niveau ${i + 1} : ${H.CONTROL[i].name}`);
assert(!H.buyControl(s, spend) && s.control === H.CONTROL.length, 'au dernier niveau, plus d’amélioration');
const poor = H.createHq(); store.set('marketfront-holding', JSON.stringify({ v: 2, money: 10, pend: {}, rules: {}, seen: {}, log: [], hist: [] })); assert(!H.buyControl(poor, spend) && poor.control === 0, 'sans argent, pas d’amélioration');

// Figures read from the businesses' saves.
store.set('flux-arcade-v1', JSON.stringify({ money: 1, day: 6, rep: 3.2, lastDay: { revenue: 480, lost: 2 }, bills: [{ late: true }] }));
store.set('flux-camping-v1', JSON.stringify({ money: 1, day: 3, stars: 2.4, rep: 2, lastDay: { revenue: 200, lost: 40 }, bills: [] }));
const rows = H.companyRows(s, peek);
assert(rows.length === 2 && rows[0].revenue === 480 && rows[1].stars === 2.4, 'un tableau par entreprise fondée (recettes, étoiles…)');
const A = H.alerts(rows);
assert(A.some(a => a.id === 'arcade' && /factures/.test(a.t)) && A.some(a => a.id === 'camping' && /clients/.test(a.t)) && A.some(a => a.id === 'camping' && /réputation/.test(a.t)), 'alertes : factures en retard, clients perdus, réputation basse');
const F = H.forecast(rows, 3000);
assert(F.perDay === 680 && F.next === 5000 && F.days === 3, `prévision : 680 €/jour, palier 5 000 € dans 3 jours (${JSON.stringify(F)})`);
assert(H.companyRows(H.createHq(), peek).length === 1, 'une entreprise non fondée n’apparaît pas dans le tableau');
assert(H.alerts([{ id: 'x', icon: '🏢', name: 'X', started: false }]).length === 1, 'une entreprise jamais ouverte invite à entrer');

// The bank spot of the lobby.
s.x = H.BANK.x; s.z = H.BANK.z; assert(H.spotAt(s)?.kind === 'bank' && H.walkable(H.BANK.x, H.BANK.z), 'sur le palier de la banque : la banque, et on peut y marcher');
console.log('\nHQ : tout est bon');

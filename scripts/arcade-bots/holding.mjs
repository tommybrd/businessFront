// BusinessFront — the holding (dist/holding.js) and the group's bank (dist/bank.js), played with a fake browser storage.
// The HQ has its own treasury, every business keeps its own cash, and money only moves through transfers decided at the HQ.
// Usage: node scripts/arcade-bots/holding.mjs
const store = new Map();
globalThis.localStorage = { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const H = await import('../../dist/holding.js');
const B = await import('../../dist/bank.js');
const { syncMoney, holdingMoney, groupReport, spend, transfer, setSweep, accounts, ledger, leave, bank, bankDo, bankLevel, netWorth, wealthOf, history, heartbeat } = H;
const assert = (c, m) => { if (!c) { console.error('ÉCHEC :', m); process.exit(1); } console.log('ok', m); };
const save = (k, o) => store.set(k, JSON.stringify(o)), load = k => JSON.parse(store.get(k));
const AK = 'flux-arcade-v1', CK = 'flux-camping-v1';

// ---- 1. An old shared account is split between the HQ and each business ----
save('marketfront-holding', { money: 1500 }); save(AK, { money: 1500, day: 4 }); save(CK, { money: 1500, day: 2 });
const burger = { money: 1500, day: 4 }, camping = { money: 1500, day: 2 };
assert(holdingMoney() === 500 && load(AK).money === 500 && load(CK).money === 500, 'au premier accès, les sauvegardes sont réécrites avec leur part');
burger.money = 500; camping.money = 500; syncMoney(burger, 'arcade'); syncMoney(camping, 'camping');
assert(burger.money === 500 && camping.money === 500 && holdingMoney() === 500, 'l’ancien compte commun (1 500 €) est réparti à parts égales : 500 € au QG, 500 € par entreprise');
syncMoney(burger, 'arcade'); assert(burger.money === 500 && holdingMoney() === 500, 'la répartition ne se refait pas');
burger.money += 100; syncMoney(burger, 'arcade'); assert(burger.money === 600 && camping.money === 500 && holdingMoney() === 500, 'les gains d’une entreprise restent dans sa caisse');

// ---- 2. A new player: the HQ starts empty ----
store.clear(); syncMoney({ money: 10, day: 1 }, 'arcade'); assert(holdingMoney() === 0, 'une nouvelle partie : la trésorerie du QG est vide, la caisse de l’entreprise garde son capital de départ');
const fresh = { money: 10, day: 1 }; syncMoney(fresh, 'arcade'); assert(fresh.money === 10, 'la caisse d’une nouvelle entreprise n’est pas touchée');
const copy = { money: 777, replica: true, day: 1 }; syncMoney(copy, 'arcade'); assert(copy.money === 777, 'la copie reçue d’un hôte n’est jamais touchée');
const bad = { money: NaN }; syncMoney(bad, 'arcade'); syncMoney({ money: 5 }, 'inconnue'); assert(holdingMoney() === 0, 'un montant invalide ou une entreprise inconnue sont ignorés');

// ---- 3. Transfers ----
store.clear(); save('marketfront-holding', { v: 2, money: 1000, pend: {}, rules: {}, seen: {}, log: [], hist: [] }); save(AK, { money: 200, day: 3 });
assert(transfer('arcade', 300) === 300 && holdingMoney() === 700 && load(AK).money === 500, 'entreprise fermée : l’envoi est écrit tout de suite dans sa sauvegarde (500 €), le QG passe à 700 €');
assert(transfer('arcade', -100) === -100 && holdingMoney() === 800 && load(AK).money === 400, 'rapatriement : 100 € reviennent au QG');
assert(transfer('arcade', -9999) === -400 && load(AK).money === 0 && holdingMoney() === 1200, 'on ne rapatrie jamais plus que la caisse (tout : 400 €)');
assert(transfer('arcade', 5000) === 1200 && holdingMoney() === 0, 'on n’envoie jamais plus que la trésorerie du QG');
assert(transfer('arcade', 10) === 0 && transfer('arcade', 0) === 0 && transfer('arcade', NaN) === 0 && transfer('rien', 10) === 0, 'montant nul, invalide ou entreprise inconnue : refusé');
assert(transfer('camping', -50) === 0, 'rien à rapatrier d’une entreprise jamais ouverte');
// An open business applies the transfer itself, within a second.
store.clear(); save('marketfront-holding', { v: 2, money: 1000, pend: {}, rules: {}, seen: {}, log: [], hist: [] });
const live = { money: 100, day: 2, lastDay: null }; syncMoney(live, 'arcade');
assert(transfer('arcade', 400) === 400 && holdingMoney() === 600 && live.money === 100 && accounts().arcade.pend === 400, 'entreprise ouverte : l’envoi part « en route » (400 € affichés), la caisse n’a pas encore bougé');
syncMoney(live, 'arcade'); assert(live.money === 500 && accounts().arcade.pend === 0, 'à la synchronisation suivante, la caisse reçoit les 400 €');
save(AK, live);
assert(transfer('arcade', -200) === -200 && live.money === 500, 'rapatriement demandé à une entreprise ouverte : en attente');
syncMoney(live, 'arcade'); assert(live.money === 300 && holdingMoney() === 800, 'la caisse remet 200 € au QG à la synchronisation');
leave('arcade'); assert(accounts().arcade.open === false, 'à la fermeture de la page, l’entreprise n’est plus « ouverte » : le QG écrit directement dans sa sauvegarde');
save(AK, live); transfer('arcade', 50); assert(load(AK).money === 350, 'écriture directe après fermeture');
assert(ledger().length >= 4 && ledger()[0][3].length > 0, 'chaque mouvement est inscrit au journal');

// ---- 4. Daily rule: a share of the takings goes up to the HQ ----
store.clear(); save('marketfront-holding', { v: 2, money: 0, pend: {}, rules: {}, seen: {}, log: [], hist: [] });
const day = { money: 1000, day: 5, lastDay: { revenue: 400 } }; syncMoney(day, 'arcade');
assert(setSweep('arcade', .25) && !setSweep('rien', .5), 'on règle un versement quotidien de 25 %');
day.day = 6; syncMoney(day, 'arcade'); const c5 = day.fin?.last?.paid; assert(c5 > 0 && day.money === 900 - c5 && holdingMoney() === 100, `au changement de jour, 25 % des recettes de la veille (100 €) montent au QG, puis la journée est close (charges et impôt : ${c5} €)`);
syncMoney(day, 'arcade'); assert(day.money === 900 - c5 && holdingMoney() === 100, 'une seule fois par jour');
setSweep('arcade', 1); day.day = 7; day.lastDay = { revenue: 5000 }; syncMoney(day, 'arcade'); assert(day.money >= 0 && day.money < 1 && holdingMoney() === 100 + Math.floor(900 - c5), 'le versement ne dépasse jamais la caisse');
setSweep('arcade', 0); day.money = 300; day.day = 8; const hq8 = holdingMoney(); syncMoney(day, 'arcade'); assert(day.money === 300 - day.fin.last.paid && holdingMoney() === hq8, 'sans règle, rien ne monte (seules les charges du jour sortent)');

// ---- 5. The old per-business bank moves to the group's bank ----
store.clear(); save('marketfront-holding', { v: 2, money: 0, pend: {}, rules: {}, seen: {}, log: [], hist: [] });
const oldA = { money: 50, day: 3, bank: { savings: 800, debt: 300, stocks: { frit: { price: 20, owned: 5, paid: 90 }, burg: { price: 50, owned: 0, paid: 0 } } } };
syncMoney(oldA, 'arcade'); const b1 = bank();
assert(b1.savings === 800 && b1.debt === 300 && b1.stocks.frit.owned === 5 && !oldA.bank && oldA.bankMoved, 'épargne, crédit et actions de BurgerFront passent à la banque du QG');
syncMoney(oldA, 'arcade'); assert(bank().savings === 800, 'une seule fois');
const oldC = { money: 50, day: 2, debt: 500 }; syncMoney(oldC, 'camping'); assert(bank().debt === 800 && oldC.debt === 0, 'le prêt du camping passe lui aussi à la banque du QG');

// ---- 6. The group's bank (bank.js) ----
const h = { money: 2000, bank: B.newBank(0) }; const rev = 400;
assert(!B.act(h, 'deposit', null, 0) && !B.act(h, 'buy', 'inconnue', 1) && !B.act(h, 'zzz', null, 1), 'actions invalides refusées');
assert(B.act(h, 'deposit', null, 1500) && h.money === 500 && h.bank.savings === 1500, 'dépôt sur l’épargne');
assert(B.act(h, 'deposit', null, 9999) && h.money === 0, 'on ne dépose pas plus que la trésorerie');
assert(B.act(h, 'withdraw', null, 500) && h.money === 500 && h.bank.savings === 1500, 'retrait');
assert(B.loanLimit(h.bank, rev) === 800 && B.act(h, 'borrow', null, 5000, rev) && h.bank.debt === 800 && h.money === 1300, 'crédit plafonné à 2 × les recettes du groupe (800 €)');
assert(!B.act(h, 'borrow', null, 1, rev), 'plafond atteint');
assert(B.act(h, 'repay', null, 300) && h.bank.debt === 500 && h.money === 1000, 'remboursement partiel');
const st = h.bank.stocks.frit; assert(B.act(h, 'buy', 'frit', 10) && st.owned === 10 && h.money === 1000 - 10 * st.price, 'achat d’actions');
assert(B.act(h, 'sell', 'frit', 4) && st.owned === 6, 'vente d’actions');
assert(!B.act(h, 'buy', 'camp', 1), 'une action de la salle des marchés n’est pas cotée au niveau 0');
// Time: nights pay interest, prices move, a long absence is caught up but capped.
const t1 = h.bank; const s0 = t1.savings, d0 = t1.debt; let seed = 7; const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const out = B.tick(t1, 5 * 60 * 1000 + 1, rand); assert(out.gain === Math.round((s0 - d0) * .02) && out.cost === 0 && t1.savings === s0 + out.gain && t1.debt === d0 + out.cost, `une nuit (5 min) : l’épargne rapporte ${out.gain} €, le crédit qu’elle couvre ne coûte rien`);
{ const year = d => { const b = B.newBank(0); b.debt = d; for (let i = 1; i <= 18; i++) B.tick(b, B.NIGHT * 1000 * i + 1, rand); return b.debt / d - 1; }; // 18 nights = 5 years
  const [a, m, g] = [1e5, 1e7, 1e9].map(year); assert(a > .25 && a < .29 && m < a && g < m && g > .15, `crédit sur 5 ans : +${(a * 100).toFixed(0)} % pour 100 k€, +${(m * 100).toFixed(0)} % pour 10 M€, +${(g * 100).toFixed(0)} % pour 1 Md€`);
  assert(B.loanYear(1e6) === 5e4 && B.loanYear(5e7) === 5e4 + 49e6 * .04, 'le taux baisse par tranche, sans saut');
  // Never worse than the former 5 % a night, and borrowing to fill the savings account earns nothing.
  for (const level of [0, 4]) for (const sv of [0, 1e4, 1e6, 1e8]) for (const d of [0, 1e4, 1e6, 1e8]) { const b = B.newBank(0); b.level.rate = level; b.savings = sv; b.debt = d; const o = B.tick(b, B.NIGHT * 1000 + 1, rand), old = Math.min(sv, B.savingsCap(b)) * B.rate(b) - d * .05;
    if (o.gain - o.cost < old - 1) assert(false, `plus cher qu’avant : épargne ${sv}, crédit ${d}`); const c = B.newBank(0); c.level.rate = level; c.savings = sv + d; c.debt = d; const o2 = B.tick(c, B.NIGHT * 1000 + 1, rand), e = B.newBank(0); e.level.rate = level; e.savings = sv; if (o2.gain - o2.cost > B.tick(e, B.NIGHT * 1000 + 1, rand).gain + 1) assert(false, 'emprunter pour épargner rapporte'); }
  assert(true, 'jamais plus cher qu’avant, et emprunter pour épargner ne rapporte rien'); }
assert(Object.values(t1.stocks).every(x => x.hist.length > 1 && x.price >= 1), 'les cours ont bougé');
const far = B.newBank(0); far.savings = 1000; B.tick(far, 10 * 24 * 3600 * 1000, rand); assert(far.savings < 1000 * 1.02 ** 13 && far.savings > 1000 * 1.02 ** 11, `longue absence : au plus 12 nuits rattrapées (${far.savings} €)`);
const back = B.newBank(10000); const sv = back.savings; B.tick(back, 0, rand); assert(back.savings === sv && back.tickAt === 0, 'une horloge qui recule ne casse rien');
// Levels.
const lv = { money: 1e6, bank: B.newBank(0) }; const c0 = B.levelCost(lv.bank, 'rate');
assert(B.upgrade(lv, 'rate') && lv.bank.level.rate === 1 && B.rate(lv.bank) > .02 && lv.money === 1e6 - c0, `taux d’épargne niveau 1 (${c0} €)`);
assert(B.levelCost(lv.bank, 'rate') > c0, 'chaque niveau coûte plus cher');
while (B.upgrade(lv, 'rate')); assert(lv.bank.level.rate === B.LEVELS.rate.max && B.levelCost(lv.bank, 'rate') === null, 'plafond du niveau');
assert(B.upgrade(lv, 'credit') && B.loanLimit(lv.bank, 400) === 1200, 'plafond de crédit +50 %');
assert(B.upgrade(lv, 'markets') && B.listed(lv.bank).some(k => k.id === 'camp') && !B.listed(lv.bank).some(k => k.id === 'agro'), 'salle des marchés niveau 1 : une action de plus');
assert(!B.upgrade({ money: 10, bank: B.newBank(0) }, 'markets') && !B.upgrade(lv, 'inconnu'), 'sans argent ou niveau inconnu : refusé');
const fixed = B.fixBank({ savings: -5, debt: 'x', level: { rate: 99 }, stocks: { frit: { price: -1, owned: 2.7 } } }); assert(fixed.savings === 0 && fixed.debt === 0 && fixed.level.rate === B.LEVELS.rate.max && fixed.stocks.frit.owned === 2 && fixed.stocks.frit.price === 20, 'une sauvegarde de banque abîmée est réparée');
// Through the holding (storage).
store.clear(); save('marketfront-holding', { v: 2, money: 1000, pend: {}, rules: {}, seen: {}, log: [], hist: [] }); save(AK, { money: 1, day: 1, lastDay: { revenue: 500 } });
assert(bankDo('deposit', null, 400) && holdingMoney() === 600 && bank().savings === 400, 'dépôt via le QG');
assert(bankDo('borrow', null, 900) && bank().debt === 900 && bankDo('borrow', null, 500) && bank().debt === 1000 && !bankDo('borrow', null, 1), 'crédit via le QG : plafond 2 × recettes (1 000 €), la demande est réduite au plafond');
assert(holdingMoney() === 1600 && spend(100) && holdingMoney() === 1500, 'dépense du QG (fondation, amélioration…)');
assert(!spend(1e9) && !spend(-5), 'le QG ne dépense pas plus qu’il n’a');
assert(bankLevel('rate') && bank().level.rate === 1 && holdingMoney() === 900 && !bankLevel('inconnu'), 'niveau de la banque payé par le QG (600 €)');

// The slate: the old loan, swollen by its own interest, is struck off once; the interest of a new loan never makes it grow while the treasury can pay.
store.clear(); save('marketfront-holding', { v: 2, money: 5e6, pend: {}, rules: {}, seen: {}, log: [], hist: [[1, 5e6, -2e9]], bank: { savings: 1e6, debt: 2e9, stocks: {} } }); save(AK, { money: 1, day: 9, lastDay: { revenue: 5e8 } });
{ const worth = netWorth(); let b = bank(); assert(b.slate === 2e9 - 1e6 && b.debt === 1e6 && worth >= 5e6, `crédit de 2 Md€ : ${b.slate / 1e9} Md€ sur l’ardoise, valorisation de nouveau positive`);
  const seen = () => JSON.parse(store.get('marketfront-holding')); bankDo('withdraw', null, 1e6); assert(seen().bank.v === 2 && seen().log.some(l => /ardoise/.test(l[3])), 'le passage est noté, une seule fois');
  const back = n => { const o = seen(); o.bank.night -= n * 300 * 1000; save('marketfront-holding', o); };
  const d0 = bank().debt, m0 = holdingMoney(); back(10); b = bank(); bankDo('zzz'); assert(b.debt === d0, 'dix nuits : le crédit ne grossit plus'); assert(holdingMoney() < m0 && holdingMoney() > m0 - 2e5, `les intérêts sortent de la trésorerie (${Math.round(m0 - holdingMoney())} €)`); assert(bank().slate === 2e9 - 1e6, 'l’ardoise ne bouge pas');
  assert(bankDo('borrow', null, 1000), 'l’ardoise ne bloque pas un nouveau crédit'); const m1 = holdingMoney(); assert(bankDo('slate', null, 1e6) && bank().slate === 2e9 - 2e6 && holdingMoney() === m1 - 1e6, 'on peut la rembourser petit à petit');
  const o = seen(); o.money = 0; o.bank.debt = 1e9; save('marketfront-holding', o); for (let i = 0; i < 40; i++) { back(12); bankDo('zzz'); } const lim = B.loanLimit(bank(), 5e8); assert(bank().debt <= Math.max(1e9, lim), 'sans trésorerie, les intérêts s’arrêtent au plafond de crédit');
  assert(bankDo('forgive') && bank().slate === 0 && !bankDo('forgive'), 'on peut l’effacer pour de bon'); const f = B.newBank(0); f.debt = 5; assert(!B.toSlate(f) && f.debt === 5, 'une banque neuve n’a pas d’ardoise'); }

// ---- 7. Net worth and history ----
store.clear(); save('marketfront-holding', { v: 2, money: 100, pend: {}, rules: {}, seen: {}, log: [], hist: [], bank: { savings: 50, debt: 20, stocks: { frit: { price: 20, owned: 2, paid: 30 } } } });
save(AK, { money: 70, safe: 40, piles: [10, 0], day: 1 }); save(CK, { money: 30, day: 1 });
assert(wealthOf({ money: 50, safe: 100, piles: [20, 30] }) === 200 && wealthOf(null) === 0 && wealthOf({}) === 0, 'richesse d’une entreprise : caisse, caisses enregistreuses, coffre');
{ const { valueOf } = await import('../../dist/holding.js'); const va = valueOf('arcade').value, vc = valueOf('camping').value;
 assert(va >= 70 + 40 + 10 && vc >= 30 && netWorth() === 100 + (50 + 40 - 20) + va + vc, `fortune = trésorerie + banque + valeur des entreprises (${netWorth()} €)`); }
heartbeat(); assert(history().length === 1 && history()[0][1] === 100 && history()[0][2] === netWorth(), 'un point d’historique : trésorerie et fortune');
heartbeat(); assert(history().length === 1, 'pas plus d’un point toutes les 30 secondes');
const hh = JSON.parse(store.get('marketfront-holding')); hh.hist = Array.from({ length: 300 }, (_, i) => [Date.now() - (300 - i) * 40000, i, i]); store.set('marketfront-holding', JSON.stringify(hh)); heartbeat(); assert(history().length <= 240, 'l’historique garde au plus 240 points');

// ---- 8. Exchanges between the businesses ----
store.clear(); let g = groupReport(); assert(g.syn.burger === 1 && g.syn.menu === 1, 'sans camping 3★ ni BurgerFront avancé, aucun échange');
save(CK, { money: 1, stars: 4, day: 5, rep: 4 }); save(AK, { money: 1, day: 6, rep: 3 });
g = groupReport(); assert(g.syn.burger === 1.1 && g.syn.menu === 1.12, 'un camping 4★ et BurgerFront au jour 6 : affluence +10 %, repas +12 %');
const { traffic, createArcade } = await import('../../dist/arcade-engine.js');
const a = createArcade(), t0 = traffic(a); a.syn = { burger: 1.1 }; assert(Math.abs(traffic(a) / t0 - 1.1) < 1e-9, 'l’affluence de BurgerFront suit l’échange');
console.log('holding : tout est bon');

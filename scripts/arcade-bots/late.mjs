// A BurgerFront game far along, for the checks: the purchases `ids` made in order (all of them by default) and, with `staff`, the robots of a full team
// on their usual missions. Everything goes through the engine, as if it had been played.
export const TEAM = ['fries', 'burger', 'fries', 'burger', 'soda', 'farm', 'trays', 'dessert', 'drive', 'cashRun', 'potato', 'friesRun', 'meatRun', 'steakRun', 'burgerRun', 'cupRun', 'sodaRun', 'milkRun', 'iceRun'];
export function late(E, { ids = E.UNLOCKS.map(u => u.id), staff = true, money = 0, skip = new Set() } = {}) {
  const s = E.createArcade(); for (const u of E.UNLOCKS) if (ids.includes(u.id) && !skip.has(u.id)) E.unlock(s, u);
  if (staff) { s.money = 1e12; for (let i = 0; i < 2; i++) E.manage(s, 'hire', 'cashier');
    for (const loop of TEAM) { if (skip.has(loop) || !E.manage(s, 'hire', 'robot')) continue; const h = s.helpers.at(-1); if (!E.assignMission(s, h.id, loop)) h.loop = loop; h.paid = 0; } for (const c of s.cashiers) if (c) c.paid = 0; }
  s.money = money; s.popups = []; return s; }

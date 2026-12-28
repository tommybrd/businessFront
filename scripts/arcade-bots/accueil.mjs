// The home page (dist/accueil.html) against the games: every business is there with its opening price, every picture and link exists.
// Usage: node scripts/arcade-bots/accueil.mjs
import { readFileSync, existsSync } from 'node:fs';
const assert = (c, m) => { if (!c) { console.error('ÉCHEC :', m); process.exit(1); } console.log('ok', m); };
const { COMPANIES } = await import('../../dist/companies.js'), { SCALES } = await import('../../dist/expand.js');
const D = new URL('../../dist/', import.meta.url), t = readFileSync(new URL('accueil.html', D), 'utf8').replace(/[\u00a0\u202f]/g, ' ');
const panel = id => t.split(`id="p-${id}"`)[1]?.split('</article>')[0] ?? '';
for (const c of COMPANIES) assert(panel(c.id).includes(`<h3>${c.name}</h3>`) && (!c.cost || panel(c.id).includes(`${c.cost.toLocaleString('fr-FR').replace(/[\u00a0\u202f]/g, ' ')} € pour l’ouvrir`)), `${c.name} : présentée, au bon prix`);
assert((t.match(/role="tabpanel" /g) ?? []).length === COMPANIES.length, `${COMPANIES.length} entreprises, pas une de plus`);
assert(SCALES.slice(1).every(s => t.includes(`${s.need[0]} % du marché ${s.need[1]}`)), 'les seuils de croissance sont ceux du jeu');
const files = [...t.matchAll(/(?:src|href)="\.\/([^"?#]+)"/g)].map(m => m[1]);
assert(files.includes('hq.html') && files.every(f => existsSync(new URL(f, D))) && existsSync(new URL('images/partage.jpg', D)), 'images et liens existent, Jouer mène au QG');
const ids = [...t.matchAll(/href="#([^"]+)"/g)].map(m => m[1]); assert(ids.every(i => t.includes(`id="${i}"`)), 'le menu mène à de vraies sections');
assert((t.match(/<time data-maj /g) ?? []).length === 1, 'la date de mise à jour est à sa place');
console.log('Accueil : tout est vert.');

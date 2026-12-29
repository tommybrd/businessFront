// Every name a file of the site imports, or reads on a module (`E.name`), must exist in the module it comes from: a page with one missing name does not
// start at all, and neither `node --check` nor the engine tests see it.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
const D = new URL('../../dist/', import.meta.url), text = f => readFileSync(new URL(f, D), 'utf8'), files = readdirSync(D).filter(f => f.endsWith('.js')), memo = new Map(), bad = [];
function names(f) { if (memo.has(f)) return memo.get(f); const S = new Set(), s = text(f); memo.set(f, S);
  for (const m of s.matchAll(/\bexport\s+(?:async\s+)?(?:function\*?|class)\s+([\w$]+)/g)) S.add(m[1]);
  for (const m of s.matchAll(/\bexport\s*\{([^}]*)\}/g)) for (const p of m[1].split(',')) if (p.trim()) S.add(p.trim().split(/\s+as\s+/).pop());
  for (const m of s.matchAll(/\bexport\s*\*\s*from\s*['"]\.\/([\w.-]+)['"]/g)) for (const n of names(m[1])) S.add(n);
  for (const m of s.matchAll(/\bexport\s+(?:const|let|var)\s/g)) S.add('?' + m.index);
  return S; }
// `export const a = …, b = …` can hold any code: the module itself says what it exports when it can be loaded without a page.
globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {}, key: () => null, length: 0 };
const mods = new Map(); for (const f of files) try { if (!/document\.|\bwindow\.|vendor\//.test(text(f))) mods.set(f, await import(new URL(f, D).href)); } catch { /* needs a page: read as text only */ }
const has = (f, n) => { if (mods.has(f)) return n in mods.get(f); for (const m of text(f).matchAll(/\bexport\s*\*\s*from\s*['"]\.\/([\w.-]+)['"]/g)) if (has(m[1], n)) return true; const S = names(f); return S.has(n) || ([...S].some(x => x[0] === '?') && new RegExp(`[,;\\s]${n.replace(/\$/g, '\\$')}\\s*=(?!=)`).test(text(f))); };
let count = 0;
for (const f of files) { const s = text(f);
  for (const m of s.matchAll(/\bimport\s*(?:([\w$]+)\s*,?\s*)?(?:\{([^}]*)\}|\*\s*as\s+([\w$]+))?\s*from\s*['"]\.\/([\w./-]+)['"]/g)) { const t = m[4]; if (!existsSync(new URL(t, D))) { bad.push(`${f} : ${t} n’existe pas`); continue; } if (t.startsWith('vendor/')) continue;
    for (const p of (m[2] ?? '').split(',')) { const n = p.trim().split(/\s+as\s+/)[0]; if (n && ++count && !has(t, n)) bad.push(`${f} : « ${n} » n’existe pas dans ${t}`); }
    if (m[3] && mods.has(t)) for (const u of new Set([...s.matchAll(new RegExp(`(?<![\\w$.'"\`])${m[3]}\\.([A-Za-z_$][\\w$]*)`, 'g'))].map(x => x[1]))) { count++; if (!(u in mods.get(t)) && !new RegExp(`\\b${m[3]}\\.${u}\\?\\.|\\b${m[3]}\\.${u}\\s*(?:\\?\\?|&&)|(?:const|let|function\\s+[\\w$]*\\([^)]*|[(,])\\s*${m[3]}\\s*(?:=(?!=)|=>|[,)])`).test(s)) bad.push(`${f} : ${m[3]}.${u} n’existe pas dans ${t}`); } } }
if (bad.length) { console.error('ÉCHEC :\n ' + bad.join('\n ')); process.exit(1); }
console.log(`ok ${count} liens entre ${files.length} fichiers`); process.exit(0);

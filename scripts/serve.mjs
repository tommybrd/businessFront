// A plain file server for dist/, to look at the site on this computer.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
const root = resolve(import.meta.dirname, '../dist'), port = Number(process.env.PORT || 3000);
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg' };
createServer(async (req, res) => {
  try {
    const path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname), file = resolve(root, '.' + (path === '/' ? '/accueil.html' : path));
    if (!file.startsWith(root + sep) || path.split('/').some(p => p.startsWith('.'))) { res.writeHead(403).end(); return; }
    const content = await readFile(file); res.writeHead(200, { 'Content-Type': types[extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); res.end(content);
  } catch { res.writeHead(404).end('Introuvable'); }
}).listen(port, '127.0.0.1', () => console.log(`BusinessFront : http://localhost:${port}`));

// The keyboard shared by every page (dist/keys.js): arrows, ZQSD, number pad, Mac shortcuts, fields.
import assert from 'node:assert/strict';
const on = {}, listen = (t, f) => (on[t] ??= []).push(f);
globalThis.addEventListener = listen; globalThis.document = { activeElement: null, addEventListener: listen };
const K = await import('../../dist/keys.js'), keys = K.createKeys();
const ok = (c, m) => { assert(c, m); console.log('ok ' + m); };
const send = (type, key, code = key, o = {}) => { const e = { key, code, preventDefault() { this.done = true; }, ...o }; for (const f of on[type] ?? []) f(e); return e; };
const at = () => keys.x() + ',' + keys.z(), field = (sel, value = '') => ({ value, matches: q => q.split(',').includes(sel), blur() { document.activeElement = null; } });
for (const [k, c, w] of [['ArrowUp', 'ArrowUp', '0,-1'], ['ArrowDown', 'ArrowDown', '0,1'], ['ArrowLeft', 'ArrowLeft', '-1,0'], ['ArrowRight', 'ArrowRight', '1,0'], ['z', 'KeyW', '0,-1'], ['w', 'KeyW', '0,-1'], ['q', 'KeyA', '-1,0'], ['a', 'KeyA', '-1,0'], ['s', 'KeyS', '0,1'], ['d', 'KeyD', '1,0'], ['4', 'Numpad4', '-1,0'], ['8', 'Numpad8', '0,-1']]) {
  const e = send('keydown', k, c); assert.equal(at(), w, k); assert(e.done); send('keyup', k, c); assert.equal(at(), '0,0');
}
ok(true, 'flèches, ZQSD, WASD et pavé numérique, dans le bon sens');
send('keydown', 'ArrowUp'); send('keydown', 'z', 'KeyW'); ok(at() === '0,-1', 'deux touches du même sens ne vont pas deux fois plus vite'); send('keyup', 'ArrowUp'); send('keyup', 'z', 'KeyW');
send('keydown', 'Q', 'KeyA'); send('keyup', 'q', 'KeyA'); ok(at() === '0,0', 'majuscule relâchée en route : rien ne reste enfoncé');
send('keydown', 'Meta', 'MetaLeft'); const e = send('keydown', 'd', 'KeyD', { metaKey: true }); send('keyup', 'Meta', 'MetaLeft'); ok(at() === '0,0' && !e.done, 'Cmd+D n’est pas un pas, et le raccourci reste au navigateur');
send('keydown', 'ArrowLeft'); ok(at() === '-1,0', 'la flèche opposée marche après un raccourci'); send('keyup', 'ArrowLeft');
send('keydown', 's', 'KeyS'); send('keydown', 'Meta', 'MetaLeft'); ok(at() === '0,0', 'Cmd relâche les touches tenues'); send('keyup', 'Meta', 'MetaLeft');
document.activeElement = field('textarea', 'bonjour'); send('keydown', 'ArrowUp'); ok(at() === '0,0' && document.activeElement, 'un texte en cours garde ses flèches');
document.activeElement = field('textarea'); send('keydown', 'd', 'KeyD'); ok(at() === '0,0', 'une lettre tapée dans un champ vide reste au champ'); send('keyup', 'd', 'KeyD');
send('keydown', '4', 'Numpad4'); ok(at() === '0,0' && document.activeElement, 'un chiffre du pavé aussi'); send('keyup', '4', 'Numpad4');
send('keydown', 'ArrowUp'); ok(at() === '0,-1' && !document.activeElement, 'un champ vide rend les flèches au jeu'); send('keyup', 'ArrowUp');
document.activeElement = field('select'); send('keydown', 'ArrowUp'); ok(at() === '0,0', 'une liste atteinte avec Tab garde ses flèches');
send('pointerdown'); send('keydown', 'ArrowUp'); ok(at() === '0,-1' && !document.activeElement, 'une liste cliquée les rend au jeu');
send('blur'); ok(at() === '0,0', 'une autre fenêtre : tout est relâché');
ok(/↑ reçue/.test(K.keysTold()) && !/bonjour/.test(K.keysTold()), 'le récap dit les dernières flèches : ' + K.keysTold());
send('keydown', 'Unidentified', '', { keyCode: 38 }); ok(at() === '0,-1', 'une flèche sans nom est reconnue à son numéro'); send('keyup', 'Unidentified', '', { keyCode: 38 }); ok(at() === '0,0', 'et se relâche');
send('keydown', 'ArrowLeft', 'ArrowLeft', { ctrlKey: true }); ok(at() === '0,0' && /← refusée avec Ctrl/.test(K.keysTold()), 'le récap dit quelle touche a fait refuser une flèche'); send('keyup', 'ArrowLeft', 'ArrowLeft', { ctrlKey: true });
send('keyup', 'ArrowRight'); ok(/→ relâchée sans appui/.test(K.keysTold()), 'le récap voit une flèche prise par un autre programme');
send('keydown', 'PageUp'); send('keydown', 'x', 'KeyX'); ok(/touche PageUp/.test(K.keysTold()) && !/touche x/.test(K.keysTold()), 'une touche spéciale est nommée, jamais une lettre');
{ const n = () => +K.keysTold().match(/lettres : (\d+)/)[1], a = n(); send('keydown', 'd', 'KeyD'); send('keyup', 'd', 'KeyD'); ok(n() === a + 1, 'les pas faits avec les lettres sont comptés'); }
console.log('Clavier : tout est vert.');

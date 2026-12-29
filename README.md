# BusinessFront

Des jeux de gestion en 3D, en français, dans le navigateur : neuf entreprises à monter et un groupe à diriger. Jeu en ligne : https://tommybrd.github.io/businessFront/

| Entreprise | Fichiers | Métier |
| --- | --- | --- |
| BurgerFront | `dist/arcade*` | restaurant et ferme |
| CampingFront | `dist/camping*` | camping |
| SaaSFront | `dist/saas*` | éditeur de logiciel |
| TubeFront | `dist/tube*` | chaîne vidéo |
| LogiFront | `dist/logi*` | transport et livraison |
| CaféFront | `dist/bakery*` | café et boulangerie |
| HotelFront | `dist/hotel*` | hôtel |
| GymFront | `dist/gym*` | salle de sport et spa |
| BuildFront | `dist/btp*` | construction |

Le **QG** (`dist/hq.html`) réunit le groupe : fonder ou racheter une entreprise, banque, achats, comex, bilan, patrimoine personnel. `dist/reseau.html` montre le réseau régional puis national d’une entreprise. `dist/accueil.html` est la page d’accueil du site.

Commandes : ZQSD, flèches ou glisser le doigt.

## Comment c’est fait

Modules JavaScript sans compilation et Three.js. Pour chaque entreprise : `*-engine.js` calcule (sans page ni dessin), `*-scene.js` dessine, et le fichier du même nom tient l’interface. `dist/holding.js` tient les comptes du groupe, `dist/background.js` fait vivre les entreprises fermées.

Les parties sont enregistrées dans le navigateur (`localStorage`). Seul le format actuel est lu : une sauvegarde BurgerFront d’un autre format démarre une nouvelle partie.

## Développement

Node.js 22.13 ou supérieur.

```sh
npm ci
npm run check
npm test
npm run build
npm run dev
```

`npm run build` recopie Three.js et PeerJS dans `dist/vendor`. `scripts/publish.sh` met le site en ligne (branche `gh-pages`). L’historique du projet est dans `REPRISE.md`.

Licence MIT (voir `LICENSE`). Three.js et PeerJS gardent leur propre licence, dans `dist/vendor`.

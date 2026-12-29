# Reprise du projet — Flux Arcade (dépôt businessFront)

Document de passation rédigé le 11 novembre 2026 pour reprendre le projet dans une nouvelle session Claude. Il décrit l'état réel du dépôt à cette date (dernier commit `49bf9da`).

> **Mise à jour du 11 novembre 2026 (nouvelle session).** L'ancien dossier de travail (`~/Documents/Codex/2026-10-04/li/work`) n'existe pas sur ce Mac. Le dépôt a été recloné depuis GitHub dans `/Users/tommy.bourdin/claude/businessfront` (branche locale `main` qui suit `github/flux-arcade`, même commit `49bf9da`). Ce qui n'était pas suivi par Git n'a pas été récupéré : les scripts `scripts/arcade-bots/` (roadmap, mp, diag, bench) et les prototypes `dist/ville.html`, `dist/city*.js`, `dist/proto-chaines.html`. Ce fichier a été recréé à partir du texte de passation.

> **Ménage du 29 décembre 2026.** L'ancien jeu Flux Burger (page `dist/index.html`, moteurs restaurant, entrepôt et supermarché, `worker/`, `db/`, `drizzle/`, `test/`) est supprimé du dépôt, ainsi que toutes les conversions d'anciens formats de sauvegarde. Tout reste dans l'historique Git (dernier commit avec : `c0ff932a93`). `.openai/hosting.json` est gardé. Les sections plus bas qui parlent de conversions décrivent le passé.

> **Version 2 (30 décembre 2026).** Le dessous du jeu est refait, sans changer les règles : voir `V2.md` (architecture, garde-fous, étapes). `scripts/publish.sh "message"` reconstruit tout le site, il n'y a plus de liste de fichiers à donner. Le multijoueur est retiré (`room.js`, `arcade-net.js`, PeerJS). La v1 se retrouve aux repères Git `v1-finale` et `site-v1-finale`.

> **Marque (11 novembre) :** la marque est **BusinessFront** (appelée MarketFront jusqu’au 29 décembre 2026), jamais « Flux ». Les clés de sauvegarde `marketfront-*` gardent l’ancien nom pour ne pas perdre les parties. Les jeux s'appellent **BurgerFront** (dist/arcade*, anciennement « Flux Arcade ») et **CampingFront** (dist/camping*, in-game : Camping du Paradis). Les clés de sauvegarde `flux-arcade-v1` / `flux-camping-v1` et les préfixes de salle `flux-arcade-` / `flux-camping-` gardent l'ancien nom pour ne pas casser les parties. Les noms de fichiers et de commits plus bas utilisent encore « Flux Arcade » : lire BurgerFront.

> **QG BusinessFront (12 décembre 2026).** Nouvelle page `dist/hq.html` (+ `hq.js`, `hq-engine.js`, `hq-scene.js`) : un hall 3D où le joueur marche ; une pièce par entreprise du catalogue `COMPANIES` (companies.js, champ `cost` = prix de fondation, 0 pour la première), les pièces restantes sont des terrains libres. Marcher sur la porte d'une entreprise ouverte (1,4 s ou bouton) y mène ; un chantier se fonde avec le compte du groupe (`foundCompany`, `holding.spend`). Les joueurs qui ont déjà une sauvegarde d'une entreprise en possèdent la pièce. Retour : bouton « 🏛️ QG » du dock de chaque jeu (`companies.js`, lien `hq.html?from=<id>`, on réapparaît devant la porte). Console de la salle de contrôle (4 niveaux achetés avec le compte du groupe : historique, alertes, prévisions, détails) ; l'historique du groupe est écrit par `holding.js` (`hist`, un point toutes les 30 s, 240 max) avec `netWorth()`/`wealthOf()`. État du QG : `marketfront-hq-v1`. Test : `scripts/arcade-bots/hq.mjs`. Ajouter une entreprise = une ligne dans `COMPANIES` (4 pièces au plan, `SLOTS`). Depuis le 12 décembre, la page d'accueil du site public (`index.html` de gh-pages) est le QG : `publish.sh` y copie `dist/hq.html` (avant : arcade.html). Le QG est solo (une partie à plusieurs en cours reprend en retournant dans une entreprise).

> **Équipe 100 % robots (12 décembre 2026).** Plus d'employés humains dans BurgerFront ni dans CampingFront : tout le personnel est un robot (`h.robot='robot'`) qui a ses propres niveaux : **vitesse** `vit` (0–8 : plus rapide, plus chargé, batterie plus grande) et **automatisation** `auto` (BurgerFront 1–3 : trajet seul → chaîne entière → « Autonome » qui choisit la chaîne où l'on manque ; CampingFront 1–2 : poste donné → « Autonome » qui change de poste toutes les 25 s). API moteur : `manage(s,'upgrade','vit'|'auto',id)` (+ `'cashier'` pour la vitesse d'un robot caisse dans BurgerFront), `upgradePrice`, `upgradeBlock`, `UPG`, `AUTO_NAMES`, mission `auto` (`AUTO_MISSION`, `h.autoMode`). Le niveau global « Robots » (`robotLvl`) est supprimé ; les anciennes sauvegardes sont converties dans `fill()` / chargement (ancien employé → robot automatisation 2 en BurgerFront, 1 en camping ; ancien robot → vitesse = ancien niveau). Panneau Équipe commun : `dist/team-ui.js`. Les robots grossissent avec la vitesse, une bande dorée = automatisation 2, cyan = 3.

> **Industrialisation, achats, hors ligne (13 décembre 2026).**
> - **Robots** : plus de niveau d'automatisation à acheter ; « 🧠 Autonome » est un choix gratuit dans la liste de missions (tous les jeux). Un robot à mission fixe reste à son poste.
> - **SaaSFront** : entonnoir commercial en 3 étages (`qualif` → `demo` → `sales`, états `leads`/`ql`/`dm`), 40 % de prospects écartés, 70 % des démos aboutissent ; machines à niveaux sans limite (CRM, chatbot, relances, essai gratuit, groupe « Automatisation commerciale ») ; un prospect sans réponse refroidit et alimente `ghost`, qui baisse la satisfaction (×1/×2/×3 selon l'étage). Plus de plafond à 400.
> - **TubeFront** : files de production extensibles (`qcap`, niveau `queue`), 5 machines (`MACHINES` : idées, studio, montage, planificateur, modération), commentaires perdus → `ghost` → fidélité.
> - **BurgerFront** : tapis roulants par trajet (`BELT_LEGS`, `s.belts`, `s.beltBots`, panneau 🏭 Usine, `manage(s,'belt',leg)`). Un tapis est un acteur invisible qui exécute le trajet comme un robot mais sans marcher, par lots.
> - **CampingFront** : équipements automatiques (`EQUIP`, `s.equip`, `s.autoBots`, panneau 🏭 Équipements, `manage(s,'equip',k)`) : drones qui font un métier par séries.
> - **Piles** (`dist/stacks.js`) : au plus `max` objets dessinés, au-delà « 1 pile = N ». Machines SaaS/Tube alignées au mur est.
> - **QG, Direction des achats** (`dist/procure.js`, `dist/hq-buy.js`, comptoir à droite du hall) : toutes les factures du groupe payées par la trésorerie du QG (à la main, ou automatiquement avec réserve minimale) ; fournisseurs par catégorie (marchandises, énergie, prestataires), remise de volume, négociation sans limite (plancher 50 %). Les moteurs lisent `s.proc` (écrit par `syncMoney` ou, pour une entreprise fermée, par `heartbeat`).
> - **Hors ligne** : `dist/mf-sw.js` (modèle ; `publish.sh` y écrit la version et la liste des fichiers) enregistré par chaque page ; badge « 📴 Hors ligne ». L'ancien `sw.js` du prototype n'est plus utilisé.
> - Tests : `scripts/arcade-bots/purchasing.mjs` et `factory.mjs` ajoutés à `npm test`.

> **Fusions & acquisitions et bureaux libres (13 décembre 2026).**
> - **Bureaux** : `hq-engine.js` garde `s.rooms[i]` (entreprise du bureau i, `null` = libre). Dans un bureau libre, le joueur choisit l'entreprise à ouvrir (`choices`, `foundCompany(s,id,spend,slot)`) ; une entreprise cédée libère son bureau (`closeCompany`). Les anciennes parties gardent leur disposition (`fixRooms`).
> - **Comptoir 🤝 Fusions & acquisitions** (devant, au centre du hall ; `dist/ma.js` pour les règles, `dist/hq-ma.js` pour le panneau, fonctions `ma*` dans `holding.js`, état `h.ma`) :
>   - **Valorisation** = trésorerie + 50 % du prix des robots + fonds de commerce (marge × recettes moyennes des 3 derniers jours × multiple du secteur, corrigé par la croissance et la réputation) − factures impayées, avec un plancher. La **Fortune** du groupe compte maintenant cette valeur × la part détenue.
>   - **Cession** : audit, puis offres valables 10 min ; accepter archive la sauvegarde (`marketfront-archive`, 3 dernières) et la supprime. C'est impossible si l'entreprise est ouverte dans un autre onglet.
>   - **Capital** : jusqu'à 49 % vendus à des investisseurs privés (avec décote) ou en **bourse** (seuil de 15 000 $ de valeur, 1 000 actions, cours qui revient vers la valeur). Rachat possible ; tout racheter retire l'entreprise de la cote.
>   - **Rachats de concurrents** : leur clientèle s'ajoute (`s.share`, lue par les 4 moteurs : affluence, arrivées, prospects, vues), et leur trésorerie est versée. Pour un métier absent du groupe, le concurrent devient l'entreprise, dans un bureau libre.
>   - Niveaux du comptoir sans limite : analystes, réseau, avocats.
> - Tests : `scripts/arcade-bots/ma.mjs`.

> **Patrimoine personnel (23 décembre 2026).** L'argent du compte « Moi » (`h.fin.me`) se place, se loue et se dépense : `wealth.js` (règles pures, enregistrement `h.own`), `wealth-ui.js` (panneau « Mon patrimoine », ouvert depuis la puce 💳 Moi dans tous les jeux et au QG), `hq-estate.js` (propriété en 3D à gauche du hall). Un mois = 90 s de page ouverte, donc **rien ne doit capitaliser tout seul** : revenus versés en espèces, cours qui oscillent autour d'une valeur fixe, plafond par fonds, impôt sur la fortune (jamais supérieur aux revenus des placements). Rendements nets de 2 à 5 % par an. La fortune personnelle reste séparée de celle du groupe. Test : `scripts/arcade-bots/wealth.mjs`.
>
> **Argent réaliste, charges, impôts et salaire (14 décembre 2026).**
> - **Montants** : `dist/money.js` (`money`, `num`) affiche 12,3 k $, 4,56 M $, 2,1 Md $. Toute nouvelle interface l'utilise.
> - **Plafonds** (l'utilisateur avait vu TubeFront partir en 10¹⁵–10²⁰ ; au-delà d'environ 1 Md $ par jour, c'est trop) : `soft`/`earn` dans `biz-core.js` (marché qui sature, jamais au-dessus du plafond). TubeFront : audience mondiale de 500 M d'abonnés, environ 2 vues par abonné et par jour, RPM de 70 $ au plus, 300 M $ par jour au plus. SaaSFront : 20 M de clients, 1 Md $ par jour au plus ; ses recettes sont désormais multipliées par `dt` (avant, elles dépendaient du nombre d'images par seconde). Banque : intérêts versés seulement jusqu'à `savingsCap` ; les actions tournent autour d'une valeur `fair` qui croît lentement. BurgerFront et CampingFront sont limités par leur capacité physique.
> - **Comptes** (`dist/finance.js`, état dans `h.fin` et `s.fin` de chaque sauvegarde) : à chaque nouveau jour, `holding.closeBooks` (pages ouvertes) et `settleClosed` (arrière-plan) prélèvent dans la caisse de l'entreprise :
>   - les charges fixes et l'entretien des robots et des machines ;
>   - le salaire du directeur (fixe + % du bénéfice d'exploitation, réglé au QG), plus 45 % de charges sociales ;
>   - l'impôt sur les sociétés (15 % jusqu'à 3 500 $, 25 % au-delà), après report des déficits.
>   Les 2 premiers jours sont offerts ; ce qui ne peut pas être payé attend le lendemain (`owed`). Le salaire net, après impôt sur le revenu (barème mensuel, une journée = un mois), va sur le compte perso `h.fin.me` (puce « Moi » du QG). Dividendes : flat tax de 30 % ; apport perso : sans impôt. Niveaux d'optimisation illimités avec plancher : maintenance, locaux, expert-comptable.
> - Interface : panneau « 💼 Paie » du QG (`hq-fin.js` : Ma paie / Comptes / Optimiser) ; lignes de charges et d'impôts ajoutées au bilan de chaque jeu (`finLines`).
> - Tests : `scripts/arcade-bots/finance.mjs`. Les tests purchasing, factory, ma, instances et finance sont maintenant dans `npm test` (ils étaient par erreur dans `arcade:diag`).

> **Plusieurs entreprises du même métier (14 décembre 2026).**
> - **Identifiants** : une entreprise est une *instance* d'un métier, gérée par `dist/instances.js`. La 1ʳᵉ s'appelle `camping`, les suivantes `camping2`, `camping3`… Sauvegardes : `flux-camping-v1` pour la 1ʳᵉ (les anciennes parties restent intactes), puis `flux-camping-v1-2`… La page joue l'instance de son adresse (`camping.html?i=camping2`) via `pageId`/`keyOf`. Noms : `labelOf` (« CampingFront 2 », ou le nom d'un concurrent gardé, rangé dans `names` de la sauvegarde du QG).
> - Tout ce qui était par métier est maintenant par instance : `holding.js` (`ids()` = `knownIds()`), arrière-plan, menu 🏢, banque, achats (la remise de volume compte chaque instance : `multOf` accepte un compte), comptoir F&A (valeur, cession, bourse). Le multijoueur reste limité à la 1ʳᵉ instance de BurgerFront et de CampingFront : le bouton 👥 est caché dans les autres.
> - **QG** : `foundCompany(s,kind,…)` renvoie l'id créé. La 2ᵉ instance d'un métier coûte `max(prix,400)×1,6^n` (`foundCost`). Le hall s'allonge : `s.slots` bureaux, puis un chantier « 🏗️ Agrandir le QG » au bout (`expandHq`, `expandCost`), sans limite. La scène est construite à partir de `roomX(i)` et `lobbyOf(s)`.
> - **Rachats** : un concurrent peut être fusionné dans l'entreprise de son métier qu'on choisit (`maBuyDeal(id, cible)`), ou gardé à part sous son nom, dans un bureau libre.
> - Tests : `scripts/arcade-bots/instances.mjs`.

Le dépôt s'appelle `businessfront` sur GitHub et `business-front` dans `package.json`. Le jeu sur lequel on travaille est **Flux Arcade**.

## 1. En deux phrases

Flux Arcade est un jeu de gestion « idle-arcade » sans fin, en français : on dirige un personnage dans une ferme-restaurant de burgers en 3D, on porte les marchandises à la main, on sert, on encaisse et on achète des améliorations. Il tourne entièrement dans le navigateur (aucun serveur), sur ordinateur et téléphone, seul ou jusqu'à 4 joueurs.

## 2. Où se trouve quoi

| Élément | Emplacement |
|---|---|
| Dossier de travail | `/Users/tommy.bourdin/claude/businessfront` (recloné le 11 novembre ; l'ancien était `/Users/tommy.bourdin/Documents/Codex/2026-10-04/li/work`) |
| Dépôt GitHub | https://github.com/tommybrd/businessfront.git (remote nommé `github`) |
| Branche de code | `main` en local, poussée vers la branche distante `flux-arcade` (il n'y a pas de `main` distant) |
| Site public | https://tommybrd.github.io/businessFront/ (branche `gh-pages`) |
| Artifact du jeu | Flux Arcade (version 19, privé) |
| Page d'idées / roadmap | Idées Flux Arcade (base de données, collection `ideas`) |
| Consignes du projet | `AGENTS.md` (à respecter, voir §8) |

## 3. Les jeux présents dans le dépôt

Le dépôt contient plusieurs générations de jeux. Seul Flux Arcade est en développement actif.

| Jeu | Fichiers | État |
|---|---|---|
| Flux Arcade | `dist/arcade.html`, `dist/arcade.js`, `dist/arcade-engine.js`, `dist/arcade-scene.js`, `dist/arcade-net.js` | Actif, en ligne |
| **Flux Camping** (ajouté le 11 novembre) | `dist/camping.html`, `dist/camping.js`, `dist/camping-engine.js`, `dist/camping-scene.js`, `dist/companies.js` | Actif, en ligne sur `…/camping.html` |
| Flux Groupe (ville) | `dist/ville.html`, `dist/city.js`, `dist/city-engine.js`, `dist/city-scene.js` | Prototype non suivi par Git, daté du 1er novembre — **absent de ce clone** |
| Flux Chaînes | `dist/proto-chaines.html` | Prototype non suivi par Git — **absent de ce clone** |

Les deux prototypes non suivis n'ont jamais été commités ni déployés : ne pas les supprimer, ne pas les inclure dans un commit sans demande explicite.

## 4. Architecture de Flux Arcade

Modules ES sans framework ni bundler, Three.js ^0.180. La séparation est stricte :

- `dist/arcade-engine.js` — la simulation. Aucun accès au DOM ni à Three.js, donc testable dans Node. Tout l'état du jeu est un objet JSON simple (`createArcade()`), avancé par `stepArcade(state, dt, input)` en secondes réelles. `loadArcade()` relit une sauvegarde (`SAVE_SCHEMA = 2`). Les achats sont décrits par `UNLOCKS` (achats uniques) et `LEVELS` (améliorations à niveaux, sans fin).
- `dist/arcade-scene.js` — la vue 3D. `createArcadeScene()` ne fait que dessiner l'état : aucune règle de jeu. Les piles d'objets sont des maillages instanciés (un seul dessin par type d'objet).
- `dist/arcade.js` + `dist/arcade.html` — l'interface. Boucle d'affichage, clavier (ZQSD, WASD, flèches, X pour vider les mains), manette tactile, panneaux (Mains, Équipe, Banque, Multi), sauvegarde locale (`localStorage`, clé `flux-arcade-v1`, prénom sous `flux-arcade-v1-name`).
- `dist/arcade-net.js` — le transport réseau. Enveloppe de PeerJS (WebRTC), chargée seulement quand on ouvre ou rejoint une partie.
- `dist/vendor/` — Three.js et PeerJS 1.5.4 copiés depuis `node_modules` par `npm run build`.

### Contenu du jeu

- **Chaînes de production** : champ → pommes de terre → friteuse → frites ; livraison ou ferme (vaches, boucherie) → steak → grill → poste burger ; gobelets → machine à soda ; lait → glaces. Jusqu'à 3 machines de chaque type.
- **Vente** : 2 caisses avec caissiers, terminaux carte (frais de 5 %), bornes de commande, drive, terrasse avec tables à débarrasser.
- **Argent** : espèces en piles à ramasser, coffre-fort, convoyeur de fonds, tubes à billets, banque (épargne, crédit, actions FritCo / BurgerCorp / SodaTech).
- **Équipe** : employés et robots affectés à des missions réglables ; un nouvel employé va là où l'étagère manque le plus.
- **Rythme** : journée avec horaires d'ouverture, bilan du jour, factures, imprévus, réputation en étoiles, mégaphone (rush), publicité, pourboire de 10 % si le client est servi en moins de 15 s.

### Jeu à plusieurs (ajouté le 10–11 novembre)

- L'hôte fait autorité : son état contient `state.guests[]` (les personnages invités). Il diffuse l'état complet en JSON au plus toutes les 100 ms.
- L'invité marque l'état reçu `replica = true` et le fait avancer localement entre deux images (une réplique ne tire aucun dé : pas d'arrivée de clients ni d'imprévus). Il garde la main sur la position de son propre personnage et l'envoie toutes les 80 ms.
- Messages invité → hôte : `in` (déplacement), `pick`, `empty`, `mission`. Hôte → invité : `hi`, `no`, `s` (état).
- 4 joueurs maximum (`MAX_GUESTS = 3`). Code de partie à 5 caractères, identifiant PeerJS `flux-arcade-<CODE>`, lien d'invitation `?join=CODE`.
- L'invité ne sauvegarde pas, n'a pas accès à la banque ni à la remise à zéro ; son restaurant solo est mis de côté puis rendu quand il quitte.
- Si l'onglet de l'hôte est masqué ou ralenti, un minuteur fait avancer la simulation à la place de l'affichage. Un invité muet depuis 15 s est retiré.

### Jeu à plusieurs, version du 12-13 novembre (remplace la description du §4 sur ce point)

Une seule partie pour toutes les entreprises, code dans `dist/room.js` (partagé par BurgerFront et CampingFront). Le code de partie donne accès à la partie de l'hôte : **chacun, hôte compris, passe d'une entreprise à l'autre avec 🏢** (la page se recharge ; l'hôte rouvre le même code, les invités se reconnectent seuls ; reprise mémorisée dans `sessionStorage`, valable 40 s). L'hôte fait tourner l'autre entreprise (depuis sa sauvegarde locale) tant qu'un invité s'y trouve. **Mêmes droits pour tous** : banque, recommencer, missions, achats. Salle PeerJS `marketfront-<CODE>`. Testé à deux onglets sur le site public (invité dans le restaurant pendant que l'hôte est dans le camping, passages dans les deux sens, banque et remise à zéro par l'invité). Jamais essayé entre deux appareils.

**Achats** : il faut rester 1,2 s (`BUY_DELAY`) sur une case avant que le premier dollar parte ; une jauge « Restez pour acheter… » se remplit sur la case.

### Entreprises : le camping (11 novembre)

Thème « **Camping du Paradis** » (clin d'œil à la série TV, sans ses noms ni ses personnages) : palmiers, flamants roses, enseignes turquoise ; chaque jour est un **épisode** titré d'après ce qui s'y est passé (`episodeTitle` dans le moteur, affiché dans le bilan) ; campeurs « beau-frère qui sait tout » et « mamie et les petits-enfants » ; petites phrases du directeur à chaque imprévu. À garder dans ce ton pour les ajouts.

Un deuxième commerce, sur sa propre page avec sa propre sauvegarde (`flux-camping-v1`). Même découpage que les burgers : `camping-engine.js` (simulation JSON, aucun DOM), `camping-scene.js` (vue 3D), `camping.js` + `camping.html` (interface). Le menu **🏢 Entreprises** (`companies.js`, un seul tableau `COMPANIES`) est monté dans les deux jeux : pour ajouter une entreprise, créer sa page et ajouter une ligne.

- Le joueur est le directeur : il enregistre les campeurs à l'accueil (carré bleu), encaisse, ramasse les sacs-poubelle des emplacements libérés (un emplacement sale bloque l'arrivée suivante), réapprovisionne papier et chlore, paie les factures au bureau.
- Contenu : tentes, caravanes (bornes électriques), mobil-homes ; sanitaires (papier, saleté, files) ; épicerie (pain livré à l'aube par le boulanger, jeté à 22 h ; glaces) ; piscine (chlore, canards) ; scène et soirée (karaoké, loto…) ; benne et éboueurs ; fêtards après l'extinction des feux ; imprévus (disjoncteur, WC bouchés, guêpes, canards, coup de vent, sanglier).
- Les campeurs ont une humeur ; en repartant ils laissent un avis (livre d'or, bouton 📖) qui fait bouger la réputation. Personnel réglable comme les employés des burgers (réceptionniste, épicier et animateur tiennent un poste fixe).
- Jeu à plusieurs : même mécanique, code de salle propre (`flux-camping-<CODE>`, paramètre `game` de `arcade-net.js`).
- Test : `scripts/arcade-bots/camping.mjs` (dans `npm test`) : début de partie à la main, 10 jours en autonomie, sauvegarde, invités.
- Site public : `gh-pages` contient aussi `arcade.html` (copie de `index.html`), `camping.html`, `camping*.js`, `companies.js`.
- Pas encore fait : équilibrage fin (la partie à la main démarre lentement : environ 2 à 3 arrivées par jour), banque et actions (burgers seulement), version artifact claude.ai du camping.

## 5. Lancer et vérifier

Node.js 22.13 ou plus.

> **Consigne de Tommy (11 novembre) :** on ne lance pas le jeu en local. Chaque changement validé est déployé directement sur GitHub (voir §6) et vérifié sur le site public. Les vérifications Node sans navigateur restent d'usage.

```bash
npm install
npm run dev        # http://localhost:3000/arcade.html
npm run check      # syntaxe des modules (attention : la liste n'inclut pas les fichiers arcade*.js)
npm test           # 22 fichiers de tests (jeux précédents surtout)
npm run build      # recopie Three.js et PeerJS dans dist/vendor
```

**Depuis le 11 novembre**, `scripts/arcade-bots/` est suivi par Git et contient `robots.mjs` (contrôle des robots sodas et glaces, lancé par `npm test`) et `diag.mjs` (diagnostic de fin de partie, `npm run arcade:diag`). `npm run check` vérifie aussi les fichiers `arcade*.js`. Les anciens scripts ci-dessous n'ont pas été récupérés (seul `diag.mjs` a été réécrit) :

| Script | Rôle |
|---|---|
| `roadmap.mjs` | Parcourt toutes les fonctionnalités et finit par « save/load ok » |
| `mp.mjs` | Jeu à plusieurs côté moteur (invités, réplique, limites) |
| `diag.mjs` | Simule une fin de partie : étagères vides, clients perdus, $/min |
| `bench.mjs` | Mesure de vitesse de la simulation |

Dans le navigateur, `window.__arcade` expose `{ state, net, scene, step }` pour inspecter ou piloter le jeu depuis la console. Pour tester sans écraser la sauvegarde : `Storage.prototype.setItem = () => {}`.

## 6. Mettre en ligne

Habitude prise avec Tommy : après chaque changement validé, commit, puis les trois destinations.

1. **Code** — commit sur `main` (auteur Tommy Bourdin, message en français préfixé « Flux Arcade : », dernière ligne `Co-Authored-By: Claude <noreply@anthropic.com>`), puis `git push github main:flux-arcade`.
2. **Site public** — la branche `gh-pages` contient une copie à plat : `index.html` (= `dist/arcade.html`), les quatre `arcade*.js`, `icon-180.png`, `vendor/` (Three.js, PeerJS et leurs licences). Copier les fichiers modifiés, commiter, pousser vers `gh-pages`. Le site se met à jour en une à deux minutes.
3. **Artifact** — republier sur l'URL de l'artifact du jeu. La page y est dérivée de `dist/arcade.html` : on garde `<title>`, la balise `theme-color`, puis tout de `<style>` jusqu'avant `</body>`, en remplaçant `./vendor/three.module.js` par `https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js`. Les fichiers `arcade.js`, `arcade-engine.js`, `arcade-scene.js`, `arcade-net.js` et `vendor/peerjs.min.js` sont publiés à côté.

Points d'attention :

- La copie de travail `gh-pages` était un worktree Git dans un dossier temporaire de l'ancienne session ; il a sans doute disparu. Le recréer : `git worktree prune`, `git fetch github`, puis `git worktree add <dossier> github/gh-pages`.
- Identifiants : la poussée vers `gh-pages` passait par le magasin d'identifiants Git présent sur l'ancienne machine. Il n'est pas sur ce Mac : il faudra que Tommy configure l'accès en écriture lui-même. Ne jamais afficher, copier ni commiter d'identifiants.
- Tommy a autorisé explicitement la publication sur `gh-pages` dans l'ancienne session ; une nouvelle session doit redemander avant de pousser.
- `.openai/hosting.json` désigne l'hébergement du jeu précédent (Flux Burger, Worker + D1). `AGENTS.md` demande de préserver son identifiant ; Flux Arcade ne s'en sert pas.

## 7. Idées et roadmap

La page d'idées est la référence : Tommy y marque chaque idée (go / plus tard / non). Une idée implémentée est supprimée de la page. État au 11 novembre :

**Sans décision**

- Produit en rupture retiré du menu (S)
- Menus et formules (S)
- Nouveaux produits : nuggets, salade, café (M)
- Former les employés (M)
- Réglage de qualité graphique (S)
- Fusionner le décor fixe (M) — reste environ 560 dessins par image
- Premiers pas guidés (S)

**Plus tard**

- Ouvrir un deuxième commerce, boulangerie (L) — l'envie de départ de Tommy
- Approvisionnement sans fin (S)
- Revendre et recommencer, prestige (M)
- Sons et musique (S)
- Décoration et personnalisation (M)
- Écran de statistiques (S)
- Partie partagée entre téléphone et ordinateur, sauvegarde en ligne (M)

**Refusées par Tommy** : gains pendant l'absence, objectifs et missions, clients VIP pressés.

## 8. Règles de travail

Tirées de `AGENTS.md` et des habitudes prises :

- Répondre à Tommy en français.
- Garder la séparation simulation / interface / scène 3D.
- Les animations montrent l'état réel de la simulation ; pas d'indicateur fictif.
- L'interface doit rester utilisable sur téléphone comme sur ordinateur.
- `npm run check` et `npm test` après toute modification de la simulation ; `npm run build` si les modules 3D ou les dépendances changent.
- Jamais de jeton, de mot de passe ni de fichier `.env` dans Git.

## 9. Limites connues

- Jeu à plusieurs testé seulement à deux onglets sur un même ordinateur (y compris sur le site public). Jamais essayé entre deux appareils ou deux réseaux ; certains réseaux mobiles ou d'entreprise bloquent les connexions directes, et il n'y a pas de relais de secours (TURN).
- La mise en relation dépend du service public gratuit de PeerJS. Elle est probablement bloquée à l'intérieur de l'artifact claude.ai : le jeu à plusieurs est prévu pour le site public.
- L'hôte envoie l'état complet à chaque fois (environ 5 Ko en début de partie, 16 Ko mesurés avec 18 employés). Pas de compression ni d'envoi différentiel.
- L'hôte fait confiance à la position annoncée par chaque invité (bornée, mais sans contrôle de vitesse) : suffisant entre amis, pas contre la triche.
- Quand l'hôte arrête la partie, l'invité voit « Connexion perdue. » plutôt qu'un message dédié.
- La sauvegarde est locale au navigateur : pas de partie partagée entre appareils.

## 10. Pour démarrer la nouvelle session

Message à donner à Claude :

> Lis REPRISE.md et AGENTS.md à la racine du projet, puis lance npm install et npm run dev. On travaille sur Flux Arcade (dist/arcade*.js, dist/arcade.html).

### CampingFront : boulangerie, épicerie et nuit (14 novembre)

- **Pain** : le boulanger livre des **pâtons** à 6 h 30 (`SOURCES.bread`, item `dough`) ; on les porte au **four** (`OVEN`, achat « Boulangerie : four + stand », 180 $), qui cuit 6 pâtons en 4 s ; le pain cuit se prend sur le carré vert du four et se pose sur le **stand** (`SHELVES.bread`). Tout est jeté à 22 h. Sans la boulangerie, les campeurs ne demandent pas de pain.
- **Épicerie** : un rayon commun (`RACK_KINDS` : boissons, crème solaire, gaz — pour caravanes et mobil-homes —, souvenirs, ce dernier après l'achat « Rayon souvenirs »), une livraison par produit (caisses au sud du comptoir), et un employé « Épicerie » qui gère four, stand, glaces et rayon (`shopJob`).
- **Papier toilette** : le stock restait bloqué à 9/10 (consommation de 0,34 par visite, mais réappro seulement si stock ≤ capacité − 1). Le réappro complète maintenant jusqu'au plein.
- **Nuit** : après l'extinction des feux, les campeurs qui ne font pas la fête vont dormir (`c.sleep`) : ils disparaissent dans la tente, la fenêtre s'allume et un 💤 apparaît ; ils se lèvent à 7 h.
- Employé de l'épicerie : un employé seul tient le pain à 15–19 % de rayon vide ; un deuxième est utile en haute fréquentation.

### Roadmap du 14 novembre : compte commun et publication

- **Compte commun (holding)** : `dist/holding.js`. BurgerFront et CampingFront jouent avec le même argent : toutes les 500 ms et à la fermeture, le jeu ajoute au compte du groupe (`localStorage` `marketfront-holding`) ce qu'il a gagné ou dépensé depuis la dernière synchro, puis reprend le solde. Les espèces restent dans leur caisse jusqu'à être encaissées. Premier compte = somme des deux anciens comptes. Test : `scripts/arcade-bots/holding.mjs`.
- **Publier** : `scripts/publish.sh "message" fichier1.js …` pousse `main` sur `flux-arcade`, copie les fichiers de `dist/` sur `gh-pages` (autorisation permanente de Tommy de pousser sans redemander) et versionne tous les modules (import map + `?v=<commit>`), car GitHub Pages garde les fichiers 10 minutes : sans ça, un joueur reçoit un mélange d'anciens et de nouveaux fichiers.
- Les idées marquées « Go » sur la page d'idées sont la roadmap en cours ; une idée réalisée est supprimée de la page.

## 11. Revue du code du 14 novembre

Mesuré ce jour-là (voir aussi les 30 idées ajoutées à la page d'idées, catégories « Camping · … », « Groupe BusinessFront », « Technique ») :

- Code actif : 267 Ko pour les deux jeux, hors Three.js. Moteurs purs et rapides (8 jours de camping complet simulés en 0,2 s).
- Lignes très longues (jusqu'à 1 160 caractères dans `arcade.js`) : diffs Git illisibles.
- Doublons : `camping.js` est une copie adaptée de `arcade.js`, les deux scènes partagent leurs briques 3D par copie.
- Tests : moteurs seulement (`robots.mjs`, `camping.mjs`). Rien pour l'affichage, l'interface ni le réseau.
- Publication à la main sur `gh-pages` ; cache de 10 min sans numéro de version (versions mélangées possibles juste après une mise en ligne).
- `dist/` contient 45 fichiers des anciens jeux sur 59 ; `README.md`, `AGENTS.md` et `package.json` décrivent encore l'ancien jeu.
- Réseau : état complet envoyé 10 fois par seconde (14,7 Ko pour un camping complet).
- Défaut corrigé le 14 novembre : des sorties commencées tard le soir (file des glaces, baignade) se prolongeaient après 23 h. La piscine ferme maintenant à 20 h et l'épicerie à 21 h (`POOL_CLOSE`, `SHOP_CLOSE`) ; le test vérifie que personne n'y est après l'extinction des feux.
- Plafond du camping : 22 emplacements sur 32 × 30 m, tout s'achète pour environ 9 700 $ (574 $/min en fin de partie).

## Feuille de route « go » terminée (14/11/2026)
- Décor fixe fusionné (`dist/static-bake.js`, `bakeGroup`) dans camping-scene et arcade-scene.
- Groupe BusinessFront : compte partagé (`holding.js`) + échanges lus dans l'autre sauvegarde (`groupReport`, `s.syn`) :
  camping ≥3★ → affluence BurgerFront (+5 %/étoile au-dessus de 2), BurgerFront jour ≥3 → repas du resto camping (+3 %/jour, max +25 %).
- Non testé : 2 appareils réels en réseau ; la boucle de jeu ne tourne pas dans le panneau navigateur masqué (rAF).
- Restent les idées marquées « plus tard » sur la page des idées.

## Équipe BurgerFront (15/11/2026)
- Le personnel (employés, robots, caissiers) ne s'achète plus en case : panneau « 👷 Équipe » (`hirebar`), API `manage(s,'hire'|'fire',…)` dans `arcade-engine.js` (réutilise le message réseau `manage`).
- Prix croissants (`HIRE`), remboursement 40 %, plus de limite d'effectif (12/14 avant le 12/12/2026) ; indicateur de charge de travail par robot (`h.load`, `workload(h)`, moyenne lissée sur 60 s, barres dans team-ui), drapeaux `unlocked.helper/helper2…/cashier/robotPotato` posés à l'embauche pour garder les enchaînements de cases.
- `STAFF_IDS` : anciens ids de cases de personnel, rejoués uniquement par les vieilles sauvegardes schéma 1 et les tests.
- Pas encore fait : même principe pour le personnel du camping (cases réceptionniste, agent d'entretien, etc.).
- Camping aussi (15/11/2026) : `hire`/`fire` dans `manage()` de `camping-engine.js` ; postes fixes (réception 70 $, épicerie 160 $, scène 350 $) + « Employé » généraliste (110 $ × 1,3 par employé déjà là, max 14) à qui on donne n'importe quelle mission ; les cases réceptionniste/agent/épicier/jardinier/homme à tout faire/maître-nageur/animateur du club/animateur et les niveaux Maître-nageur/Saisonnier sont supprimés. Drapeaux `receptionist`, `cleaner`, `shopkeeper`, `animateur` posés à l'embauche pour garder les enchaînements.

## Banque et virements au QG (12/12/2026)
- Le QG a sa propre trésorerie (`holding.js`, clé `marketfront-holding` v2) ; chaque entreprise garde sa caisse (`s.money`). Plus de compte commun.
- Virements décidés au QG (bâtiment 🏦 Banque, bouton du dock, `hq-bank.js`) : `transfer(id, ±montant)` (entreprise fermée → écrit dans sa sauvegarde ; ouverte → file `pend`, appliquée à la synchro suivante), règle de versement quotidien (`setSweep`, % des recettes de la veille), journal des mouvements.
- La banque (épargne, crédit, actions, niveaux) est dans `dist/bank.js` (pur) et vit au QG ; l'horloge rattrape l'absence (≤ 12 nuits, 2 h de cours). Retirée de BurgerFront (la case `bank` devient « Fourgon blindé ») et du camping (prêt supprimé).
- `syncMoney(s, id)` : migration à la première synchro (ancien compte commun réparti à parts égales QG + entreprises, banques et prêt des anciens jeux versés à la banque du groupe, drapeau `s.bankMoved`), `leave(id)` à la fermeture de page.
- Testé en Node (`holding.mjs`, `hq.mjs`, `camping.mjs`) ; interface vérifiée seulement sur le site public.

## SaaSFront et TubeFront (13/12/2026)
- Deux nouvelles entreprises « de bureau » : `saas.html` (logiciel SaaS : coder, corriger, support, serveurs, ventes) et `tube.html` (chaîne YouTube : idées → tournage → montage → miniature/publication, communauté). Fondation au QG : 900 $ et 700 $ ; le QG a maintenant 4 pièces pleines (plus de terrain libre : agrandir `SLOTS`/`ROOM_X` dans `hq-engine.js` pour la suite).
- Socle commun : `biz-core.js` (jour de 90 s, directeur qui travaille en se tenant sur un poste, équipe de robots : vitesse 0-8, automatisation 1 Programmé / 2 Polyvalent / 3 Autonome, jauge de charge, remboursement 40 %, aucune limite), `biz-scene.js` (pièce 3D générique + robots + textes flottants), `biz-app.js` (page entière : HUD, panneaux Équipe et Entreprise, rapport du jour, sauvegarde, robots cliquables). Chaque jeu = un moteur pur (`saas-engine.js`, `tube-engine.js`, objet `GAME`) + un décor (`saas-scene.js`, `tube-scene.js`) + 3 lignes (`saas.js`, `tube.js`).
- Clés de sauvegarde `flux-saas-v1`, `flux-tube-v1` (dans `holding.js` `SAVES`). Test : `scripts/arcade-bots/desk.mjs`.
- Pas encore fait : jeu à plusieurs pour ces deux entreprises (room.js), échanges avec les autres entreprises du groupe.

## Cinq nouvelles entreprises et charges réalistes (14/12/2026)
- **Un moteur par métier** (refonte du 23/12/2026 ; l'ancien moteur générique `biz-line.js` est supprimé, ne pas y revenir) : 🏨 HotelFront (chambres sur 4 étages, tarifs, calendrier), 🚚 LogiFront (carte de 11 villes, fourgon conduit par le joueur, tournées, contrats), 🥐 CaféFront (plan de fournées par moment, fours qui brûlent, fraîcheur), 🏋️ GymFront (20 emplacements de machines, 4 profils, planning de cours, départs), 🏗️ BuildFront (appels d'offres, météo, cours des matériaux, bâtiments qui montent).
- Briques partagées, sans règle de métier : `biz-jobs.js` (travail des robots, objectifs, reprise des anciennes sauvegardes), `biz-kit.js` (niveaux, options, avis, événements, bilan), `biz-cards.js` (panneaux), `biz-people.js` (clients, décor à clé, pictogrammes). Un moteur exporte `GAME` avec `panels`, `act`, `tap`, `card`, `hint`, `diagnostics`.
- Améliorations au sol comme dans BurgerFront : `biz-tiles.js` dessine les cases et achète quand on s’y arrête (1,5 s), trois niveaux au plus par arrêt et jamais à l’endroit où la partie s’ouvre. Chaque moteur donne `tiles` (niveau → position, dans l’ordre d’apparition : 3 au départ, une de plus par objectif) et, s’il y a lieu, `gear(objet touché)` : les niveaux proposés dans la fiche de l’objet. Prix et effets restent ceux de `upgrades` / `buy`.
- 🚚 LogiFront (`logi`), 🥐 CaféFront (`bakery`), 🏨 HotelFront (`hotel`), 🏋️ GymFront (`gym`, abonnements), 🏗️ BuildFront (`btp`) : `<id>-engine.js`, `<id>-scene.js`, `<id>.js` et `<id>.html`. Enregistrées dans `instances.js`, `companies.js`, `background.js`, `ma.js`, `holding.js` (FLOOR), `procure.js` (prestataires), `hq-scene.js` (pièce au QG), `finance.js` (structure de coûts), `scripts/publish.sh` (pages). Test : `scripts/arcade-bots/trades.mjs [métier]`, avec les joueurs simulés de `players.mjs`.
- Charges (`finance.js` `FIXED`) : par métier, achats/énergie/marketing en % du CA (ce que le jeu facture déjà compte dedans), loyer et charges fixes selon le CA moyen des derniers mois, robots loués comme du personnel (`robot` $/mois + 3 % de leur coût), entretien des machines qui croît avec l'automatisation. Levier « Achats groupés » au QG. Cible : marges d'exploitation de 10 à 30 %.
- Comptes du QG : année glissante (`fin.year`, 12 derniers mois), montants par an et % du CA. Billets volants seulement pour les vrais transferts (journal `h.log`).

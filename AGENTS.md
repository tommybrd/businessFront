# BusinessFront

Neuf jeux de gestion en 3D, en français, réunis dans un groupe dirigé depuis le QG (`dist/hq.html`). Voir `README.md` pour la liste des fichiers.

- Préserver la séparation entre simulation (`dist/*-engine.js`), interface (`dist/arcade.js`, `dist/biz-app.js`…) et scène 3D (`dist/*-scene.js`).
- Les animations représentent l’état réel de la simulation ; éviter des indicateurs fictifs.
- Garder l’interface utilisable sur ordinateur et téléphone.
- Exécuter `npm run check` et `npm test` après une modification de la simulation. Exécuter `npm run build` si les modules 3D ou les dépendances changent.
- Sauvegardes : un nouveau champ reçoit une valeur de départ au chargement (`??=`) ; ne pas empiler de conversions d’anciens formats.
- La destination de déploiement de l’ancien prototype est celle de `.openai/hosting.json`. Préserver son identifiant et le dépôt Git existant.
- Ne jamais enregistrer de jetons, de mots de passe ou de fichiers `.env` dans Git.

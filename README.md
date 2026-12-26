# Hub Casse-tête

Hub de jeux de casse-tête et de réflexe, jouable dans le navigateur, sur ordinateur comme sur téléphone, y compris hors ligne (PWA).

## Jeux

- Rubik’s Cube 3x3 (glisser sur une rangée pour la tourner, glisser dans le vide pour tourner la vue)
- Taquin de 3x3 à 7x7
- 2048 (glisser ou flèches du clavier)
- Anagrammes
- Pong contre l’ordinateur
- Clicker
- Vitesse de clic
- Cyber-Ferme d’IA (chaleur, événements, réentraînement, succès)

Les pages Concours et Pass sont aussi présentes. Les paiements restent désactivés tant que le prestataire et le serveur ne sont pas configurés.

## Commandes

- `npm run dev` : serveur de développement
- `npm run build` : vérification des types et build de production dans `dist/`
- `npm run preview` : sert le build localement
- `npm test` : tests unitaires (logique des jeux, équilibrage simulé)
- `npm run lint` : linter (oxlint)
- `npm run e2e` : tests de bout en bout dans un vrai navigateur, sur ordinateur et sur téléphone

## Tests de bout en bout

La première fois, installe le navigateur de Playwright :

    npx playwright install chromium

Sur une machine où un Chromium est déjà installé, indique son chemin avec `CHROME_PATH` :

    CHROME_PATH=/chemin/vers/chrome npm run e2e

Les captures d’écran sont écrites dans `e2e/screenshots/`, et le rapport HTML dans `e2e/report/`.

## Équilibrage du Cyber-Ferme

Le test `tests/economy.test.ts` simule six heures de jeu avec un joueur type. Pour écrire le rapport utilisé par les graphiques :

    ECONOMY_REPORT=1 npx vitest run tests/economy.test.ts

Le rapport est écrit dans `reports/`.

## Déploiement

Cloudflare Pages reconstruit et publie le site à chaque push sur `main`.
Commande de build : `npm run build`. Dossier de sortie : `dist`.

Publicité : définir `VITE_ADSENSE_CLIENT` et `VITE_ADSENSE_SLOT` dans les variables de build Cloudflare.

## Sécurité

Aucun token, mot de passe ni clé ne doit être commité. Pour publier depuis un terminal, utilise `GITHUB_TOKEN=... ./scripts/publish.sh`.

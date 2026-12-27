# Banque d’épreuves — mathématiques, Seconde

Site d’entraînement : épreuves chronométrées, notées automatiquement, avec comptes élèves.

## Architecture

| Élément | Rôle | Technologie |
|---|---|---|
| Site statique | Pages, styles, scripts du navigateur | Cloudflare Pages (`pixam-site`), dossier `epreuves/site` |
| Relais `/api` | Transmet les appels du site vers l’API (cookies sur le même site) | Pages Functions, `epreuves/functions/api` |
| API | Comptes, épreuves, réponses, notation | Worker `epreuves-maths-seconde`, `epreuves/worker.js` |
| Tentative d’élève | Heure de début, réponses, soumission, anti-triche côté serveur | Durable Object `ExamSession`, `epreuves/session.js` |
| Données | Comptes, sessions, épreuves, questions, résultats | D1 `epreuves`, `epreuves/migrations` |

## Fonctionnement

1. Un élève crée un compte ou se connecte (cookie `sid`, HttpOnly, valable 14 jours).
2. Il démarre une épreuve : le serveur enregistre l’heure de début dans le Durable Object.
3. Il répond question par question ; chaque réponse est refusée après la fin du temps (+5 s de marge).
4. À la soumission, le serveur note les réponses avec les solutions stockées en base (jamais envoyées au navigateur) et enregistre le score.
5. Si l’élève recharge la page, la tentative reprend : réponses et chronomètre restaurés.

## Lancer en local

    cd epreuves
    npm install
    npm run db:migrate      # crée la base locale
    npm run dev             # http://127.0.0.1:8788
    npm test                # tests unitaires

## Déployer

- Worker et base : configurés dans `wrangler.jsonc` (base D1 `epreuves`, Durable Object `ExamSession`).
- Site : projet Pages `pixam-site`, connecté à la branche `pixam`, dossier `epreuves/site`, fonctions dans `epreuves/functions`. Un push sur `pixam` déclenche le déploiement.

## Points à améliorer (priorité haute)

- **Mots de passe** : hachage SHA-256 salé, trop rapide pour résister à une attaque par force brute. Passer à PBKDF2 ou Argon2 dès que le temps de calcul le permet (limite de 10 ms de CPU sur le plan gratuit).
- **Limitation des tentatives** : aucune protection contre les essais répétés de connexion ou de création de comptes en masse (ajouter un Turnstile ou une limitation de débit).
- **Vérification de l’adresse e-mail** : un compte peut être créé avec une adresse qui n’appartient pas à la personne.
- **Adresses de test** : supprimer les comptes créés pendant les tests dans la base de production.
- **Sécurité des jetons** : les jetons GitHub et Cloudflare partagés pendant le développement doivent être révoqués et remplacés par des accès limités.

## Points à améliorer (fonctionnel)

- **Corrections** : afficher, après soumission, la bonne réponse et une explication pour chaque question.
- **Résultats personnels** : page « Mes résultats » avec l’historique des épreuves et l’évolution du score.
- **Plus d’épreuves** : aujourd’hui 2 épreuves d’entraînement (10 questions) ; ajouter des chapitres et des niveaux de difficulté.
- **Ordre et tirage** : mélanger les questions et les choix pour limiter le partage des réponses.
- **Réponses courtes** : accepter davantage de formes équivalentes (ex. `5/6` ou `0,83…` selon le cas) ; aujourd’hui la comparaison est stricte après normalisation.
- **Reprise** : une tentative soumise ne peut pas être reprise (c’est voulu) ; à documenter pour les élèves.
- **Accessibilité** : vérifier le contraste, la navigation au clavier et les lecteurs d’écran sur toutes les pages.
- **Hors ligne** : aucune prise en charge pour l’instant.

## Feuille de route

1. **Cours en PDF** (prochaine étape) : stockage sur R2, table `cours` dans D1, lecture intégrée au site. Seul l’administrateur peut ajouter ou modifier un cours (rôle identifié par une adresse e-mail dans la configuration).
2. **Épreuves communautaires en PDF** : dépôt par les élèves, modération par l’administrateur avant publication, signalement des contenus.
3. **Quiz et tests** : formats variés (QCM, réponses courtes, questions ouvertes corrigées à la main).
4. **Tableau de bord administrateur** : publier, masquer, corriger et suivre l’activité.
5. **Plusieurs matières et classes** : la base et les routes sont déjà prévues pour `niveau` et `matiere`.

## Limites connues

- Le Durable Object garde la tentative tant que la base existe ; les anciennes tentatives ne sont jamais purgées.
- Pas de sauvegarde automatique de la base D1 configurée.
- Les tests de bout en bout (Playwright) ne sont pas encore dans le dépôt de ce projet.

## Mise à jour : sécurité, banque communautaire, administration

- **Pixam Academy** (cours en PDF, entraînements) et **Banque d’épreuves** (dépôts communautaires) sont séparées : routes, tables et pages distinctes.
- **Sécurité** : mots de passe en PBKDF2-SHA256 (`PBKDF2_ITERATIONS`, 100 000 par défaut), limitation à 5 échecs par compte pendant 15 minutes, contrôle d'origine des écritures (`PUBLIC_ORIGIN`), en-têtes et politique de contenu (`site/_headers`).
- **Modération** : les dépôts communautaires ne sont visibles qu'après validation ; un refus demande un motif ; l'administrateur peut supprimer un dépôt et bloquer un compte.
- **Tableau de bord** (`/admin.html`, réservé à `ADMIN_EMAIL`) : cours, épreuves, dépôts, comptes, statistiques.

### Limites et prérequis de déploiement

- PBKDF2 à 100 000 itérations dépasse la limite de 10 ms de CPU du plan gratuit : il faut le plan Workers Paid, ou réduire `PBKDF2_ITERATIONS`.
- Migrations à appliquer dans l’ordre : `0003_cours_admin.sql`, puis `0004_securite_banque.sql`.
- Bucket R2 `epreuves-fichiers` à créer avant le déploiement.
- Non traité : vérification de l’adresse e-mail, protection anti-robot (Turnstile), limitation par adresse IP (les écoles partagent souvent une même adresse).

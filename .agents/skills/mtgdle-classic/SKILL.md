---
name: mtgdle-classic
description: Modifier et vérifier le mode Classique de MTGDLE, notamment le défi quotidien, le catalogue Scryfall, les essais, les indices et la progression.
---

# Mode Classique de MTGDLE

Lis `docs/PREMIER_JET.md` pour les règles du jeu et `test/README.md` pour choisir la suite de tests. Les chemins ci-dessous sont relatifs à la racine du dépôt.

- Pour les règles, les routes `/classic` et la persistance, pars de `packages/api/src/api/game/classic.rules.ts`, `classic.controller.ts` et `classic.store.ts`. Vérifie les types échangés dans `packages/shared-types/src/classic.interface.ts` et leurs usages dans `packages/front/src/feature/game/`.
- Pour une modification du défi quotidien, vérifie la bascule à minuit Europe/Paris et la stabilité de la réponse, du catalogue et des règles d'un défi déjà ouvert. Le catalogue est construit à partir d'un instantané Scryfall local.
- Pour les essais et la progression, préserve l'isolation des sessions, l'idempotence de `requestId` et le rejet des propositions pour une journée expirée. Si les indices changent, vérifie leurs paliers indépendants à 10, 15 et 20 erreurs et le maintien de la réponse parmi les choix au premier palier. Vérifie que le client reçoit l'illustration et le texte de la réponse uniquement aux étapes prévues.
- Lance `npm run test:unit` pour les règles et le catalogue, `npm run test:integration` pour les routes et la persistance, et `npm run test:browser` pour les parcours React sur ordinateur et mobile. Les scénarios Playwright interceptent l'API.
- Pour les tests de persistance, prépare la base dédiée avec `node tools/testing/init-classic-test.cjs` après avoir renseigné `CLASSIC_TEST_DATABASE`. Le nom doit se terminer par `_classic_test` et différer de `DATABASE_NAME`. Signale l'absence de couverture SQL si la variable manque et que la suite est ignorée.

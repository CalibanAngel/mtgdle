---
name: mtgdle-test
description: Choisir, écrire ou exécuter les tests Jest et Playwright de MTGDLE, puis rendre compte de la couverture et des échecs.
---

# Tests MTGDLE

Lis `test/README.md` pour les emplacements et les conventions. Les intitulés décrivent un résultat observable et la condition qui le déclenche avec la forme `should ... when ...`.

| Changement                                    | Vérification               |
| --------------------------------------------- | -------------------------- |
| Règle de jeu ou transformation de catalogue   | `npm run test:unit`        |
| Route Nest, validation ou persistance         | `npm run test:integration` |
| Interaction du front ou rendu sur petit écran | `npm run test:browser`     |
| Modification qui touche plusieurs couches     | `npm run test:all`         |

- Cible d’abord le scénario concerné avec `--runTestsByPath` pour Jest ou `--grep` pour Playwright. Lance les scripts depuis la racine. Playwright démarre son front de test, simule l’API et couvre Chromium sur ordinateur et mobile.
- Pour les suites PostgreSQL, utilise une base dédiée avec `CLASSIC_TEST_DATABASE`, dont le nom finit par `_classic_test` et diffère de `DATABASE_NAME`. `node tools/testing/init-classic-test.cjs` prépare la base dédiée si nécessaire. Les suites SQL sont ignorées quand `CLASSIC_TEST_DATABASE` manque.
- Donne les commandes lancées et distingue les suites réussies, en échec et ignorées. `test:all` s’arrête au premier échec. Indique les suites qui n’ont donc pas démarré.

---
name: playwright-cli
description: Vérifier les parcours navigateur de MTGDLE avec la suite Playwright existante ou le CLI Playwright sur le front local.
---

# Playwright pour MTGDLE

- Lance `npm run test:browser` depuis la racine pour vérifier les profils Chromium ordinateur et mobile. Les scénarios dans `test/browser/` démarrent leur propre front et simulent les réponses de l’API. Pour isoler un scénario, utilise `npm run test:browser -- --grep "nom du scénario"`.
- Pour un contrôle interactif sur le front de développement déjà lancé, utilise `node node_modules/playwright/cli.js cli open http://localhost:5176`, puis les sous-commandes `snapshot`, `console` et `screenshot` du même CLI selon le symptôme. Ferme la session avec `close` après le contrôle.
- Après un échec, consulte `playwright-report/` et les captures ou traces dans `test-results/`. Lis `test/README.md` pour les conventions de la suite. Installe Chromium avec `node node_modules/playwright/cli.js install chromium` s’il manque.

---
name: graphify
description: Cartographier les dépendances TypeScript de MTGDLE entre le front, l’API et les types partagés avec le CLI Graphify local.
---

# Graphify pour MTGDLE

Utilise le CLI installé depuis `scripts/requirements-agent-tools.txt`. Définis `GRAPHIFY_NO_AUTO_REFRESH=1` dans la session où tu l’exécutes pour préserver les skills locaux.

- Depuis la racine, crée ou actualise le graphe avec `graphify extract . --code-only`. Pour produire le rapport local avec le graphe, exécute ensuite `graphify cluster-only . --no-label --no-viz`.
- Interroge `graphify-out/graph.json` avec `graphify query "question ciblée"`, `graphify explain "NomDuSymbole"` ou `graphify path "SymboleA" "SymboleB"`. Vérifie les relations utiles dans les fichiers source avant de modifier le code.
- Garde l’extraction locale du code et les exclusions de `.graphifyignore`. Consulte les documents du dépôt directement pour les règles du jeu.

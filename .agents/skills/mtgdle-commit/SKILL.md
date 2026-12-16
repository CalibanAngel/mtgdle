---
name: mtgdle-commit
description: Préparer le contenu et le message d’un commit Git pour MTGDLE, puis créer le commit local lorsque la demande le prévoit.
---

# Commit MTGDLE

- Consulte la branche active, `git status --short`, les diffs indexé et non indexé et les derniers commits. Détermine le périmètre d’après la demande et préserve les changements et l’index de l’utilisateur.
- Ajoute explicitement les chemins ou les morceaux du diff concernés. Vérifie le contenu avec `git diff --cached` et `git diff --cached --check`. Laisse hors du commit les fichiers `.env`, les exports Scryfall de travail, les rapports de tests et les sorties locales de Graphify.
- Écris un titre court, en anglais par défaut, qui indique l’effet du changement. Ajoute un corps lorsque la raison du changement est difficile à déduire du diff.
- Laisse le hook Husky de pré-commit exécuter `lint-staged` lorsqu’il est installé. Après le commit, vérifie le hash, les fichiers inclus et l’état de l’index. Un commit local et la publication de sa branche sont deux opérations distinctes.

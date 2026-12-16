---
name: mtgdle-commit
description: Préparer le contenu et le message d’un commit Git pour MTGDLE, puis créer le commit local lorsque la demande le prévoit.
---

# Commit MTGDLE

## Format du titre

Utilise `type(scope): description` pour chaque commit. Le type et le scope sont obligatoires et s’écrivent en minuscules. Rédige une description courte en anglais qui commence par un verbe à l’impératif et se termine sans point.

- Choisis `feat` pour une fonctionnalité, `fix` pour un correctif, `refactor` pour une réorganisation qui préserve le comportement, `test` pour les tests, `docs` pour la documentation, `ci` pour les workflows CI et `chore` pour la maintenance, y compris les mises à jour de versions.
- Choisis un scope qui identifie la partie principalement concernée, par exemple `scryfall`, `classic`, `version` ou `skills`.

```text
feat(scryfall): add file for manual import
chore(version): update nodejs version
```

Ajoute un corps lorsque la raison du changement est difficile à déduire du diff.

## Préparer le commit

- Consulte la branche active, `git status --short`, les diffs indexé et non indexé et les derniers commits. Détermine le périmètre d’après la demande et préserve les changements et l’index de l’utilisateur.
- Ajoute explicitement les chemins ou les morceaux du diff concernés. Vérifie le contenu avec `git diff --cached` et `git diff --cached --check`. Laisse hors du commit les fichiers `.env`, les exports Scryfall de travail, les rapports de tests et les sorties locales de Graphify.
- Laisse le hook Husky de pré-commit exécuter `lint-staged` lorsqu’il est installé. Après le commit, vérifie le hash, les fichiers inclus et l’état de l’index. Un commit local et la publication de sa branche sont deux opérations distinctes.

---
name: mtgdle-pr
description: Préparer ou ouvrir une pull request GitHub pour MTGDLE et vérifier que son contenu correspond à la branche proposée.
---

# Pull request MTGDLE

- Identifie la branche source et la branche cible. La cible habituelle est `master`. Vérifie les commits et le diff depuis l’ancêtre commun avec la cible, puis cherche une PR existante pour la même branche avant d’en ouvrir une.
- Rédige un titre qui indique l’effet du changement et un corps qui résume la motivation, les changements observables et les vérifications réellement exécutées. Indique les contrôles ignorés ou encore en attente. Pour une modification de CI ou de déploiement, précise le job concerné et les effets sur la livraison.
- Une demande de rédaction produit un brouillon. Une demande d’ouverture autorise l’action sur GitHub pour la branche et la cible convenues. Après l’ouverture, vérifie la branche source, la cible et l’état de la PR, puis donne son lien.

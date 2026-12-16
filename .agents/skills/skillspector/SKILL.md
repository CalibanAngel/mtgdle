---
name: skillspector
description: Analyser les fichiers d’un skill local avec NVIDIA SkillSpector avant son activation dans MTGDLE, puis examiner les alertes dans leur contexte.
---

# SkillSpector pour MTGDLE

Pour examiner un skill candidat local, lance `skillspector scan chemin/du/skill --no-llm` avec la version de `scripts/requirements-agent-tools.txt`. Pour vérifier l’ensemble du dépôt, lance `skillspector scan .agents/skills --recursive --no-llm`.

Lis les lignes signalées dans les fichiers et relève la règle détectée, sa gravité et les limites de l’inspection. Distingue les capacités réellement demandées par le skill et les exemples du manuel. Présente les points à résoudre avant l’activation du skill.

# Batchs Nest et administration

## Organisation

Le métier appartient à l'API Nest, en TypeScript. Le CLI n'ouvre aucun serveur HTTP : `NestFactory.createApplicationContext(BatchModule)` charge la configuration, le DataSource et les services injectés, exécute le traitement puis ferme les connexions. Les tâches planifiées de l'API web ne sont pas chargées.

| Commande            | Service utilisé                                         | Effet                                                                                                                                              |
| ------------------- | ------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `database:sync`     | DataSource configuré par l'API                          | Crée ou actualise le schéma de développement à partir de tous les modèles TypeORM enregistrés.                                                     |
| `scryfall:download` | `ScryfallBulkDataService` et son DAO                    | Télécharge le snapshot vers le chemin configuré. Conversion JSONL/gzip en streaming ; remplace le fichier seulement après succès.                  |
| `scryfall:import`   | `BulkApiService.importAll`                              | Exécute le même import que la route HTTP existante, depuis le snapshot local.                                                                      |
| `classic:prepare`   | `ClassicCatalogueService.prepare`                       | Remplace le catalogue des prochains défis et enrichit les médias des défis existants sans changer leurs choix, leurs réponses ni leur progression. |
| `admin:password`    | Dérivation scrypt partagée avec l’authentification Nest | Lit un mot de passe sur l’entrée standard et affiche uniquement sa configuration hashée.                                                           |

`classic:prepare --check` parcourt les données sans écrire. La préparation du catalogue ne modifie jamais le schéma.

Le catalogue Classique combine les cartes de rang EDHREC ≤ 200 dans le snapshot Scryfall, les ajouts manuels enregistrés en base et les noms du [fichier de sélection](../packages/api/src/models/classic-catalogue/classic-catalogue-selection.ts). Pour ajouter une carte au fichier, utiliser le nom anglais exact de Scryfall, compiler l’API, lancer `classic:prepare --check`, puis `classic:prepare`. Le batch signale les ajouts manuels sans impression admissible. Il privilégie les impressions standard anglaises papier. Une carte ajoutée manuellement peut utiliser une autre impression papier anglaise si aucune impression standard n’est disponible. Pour une carte à retourner sur la même face, comme Erayo, la comparaison et le texte de règles utilisent la moitié principale.

Les modèles Classic suivent la même architecture que les autres modèles : classes TypeScript, `EntitySchema`, repositories et services Nest. `ClassicCatalogueRepository` porte les lectures et écritures du catalogue ; `ClassicRepository` porte les transactions, les accès aux défis et les verrous sur les progressions. Aucun SQL n'est écrit dans les services Classic.

## Sur le poste de développement

Depuis la racine, avec les fichiers `.env` habituels et PostgreSQL démarré :

```bash
npm run build:shared-types
npm run build:api
npm run batch -- database:sync
npm run batch -- scryfall:download
npm run batch -- scryfall:import
npm run batch -- classic:prepare --check
npm run prepare:classic
```

Pendant cette phase de développement, `database:sync` remplace la gestion des migrations. Le schéma est défini par les modèles, et les données peuvent être repeuplées avec les batchs d'import et de préparation. La commande peut changer le schéma et les données concernées par une modification de modèle : elle est volontairement explicite. La synchronisation automatique au démarrage reste désactivée. Après modification du code TypeScript des batchs, recompiler l'API. Le raccourci historique `prepare:classic` appelle le batch Nest.

Dans Docker, le JavaScript compilé se trouve dans `packages/api/dist/batches`, comme celui du serveur API. Aucune dépendance à ts-node n'est nécessaire dans les images runtime. Voir [le déploiement VPS](DEPLOIEMENT_VPS.md) pour les commandes Docker.

## Santé du service

Le contrôle de santé réutilise `HealthApiService` et les indicateurs Terminus existants. `GET /health` conserve le diagnostic complet PostgreSQL et Scryfall ; `GET /health/database` réutilise seulement l'indicateur PostgreSQL pour Docker. Une panne de Scryfall ne doit pas empêcher le jeu de servir le catalogue déjà importé. Aucun service de readiness ni requête SQL de santé séparée n'est nécessaire.

## Routes d'administration

Le portail dispose d’un compte administrateur configuré par mot de passe et d’une session serveur ; voir [le guide du portail](PORTAIL_ADMIN.md). Il n’y a pas de comptes joueurs ni de système de rôles. Pour l’outillage existant, l’identité technique Bearer reste disponible via `ADMIN_API_TOKEN` (au moins 32 caractères). Ce token ne doit jamais être conservé dans le frontend ni dans Git.

- Token absent : administration HTTP désactivée, réponse 403.
- Token manquant ou incorrect côté requête : réponse 401, sans lancer le traitement.
- Token correct : accès aux opérations protégées par `@AdminOnly()` et `AdminGuard`.

Les opérations protégées sont l'import global Scryfall, les imports/créations de cartes et d'éditions, l'ajout de cartes jouables et `POST /admin/catalogue/prepare?check=true|false`. Cette dernière route et le batch utilisent le même `ClassicCatalogueService`.

Cette identité technique ne constitue pas un système de comptes et de rôles utilisateurs. Un futur système d'authentification pourra remplacer le guard en conservant les services métier.

Le proxy public autorise les routes de jeu et le namespace `/api/admin` du portail. Les autres routes historiques de mutation restent filtrées ; elles sont accessibles via un tunnel SSH avec le token technique. Les batchs, exécutés directement sur le serveur, n’utilisent pas le token HTTP. Les endpoints de données du portail sont protégés par `AdminGuard`, qui accepte soit la session serveur, soit le Bearer technique.

## Infrastructure et outillage

- `deploy/` : commandes Linux pour Docker, sauvegardes et déploiement. Elles ne portent aucune règle du jeu.
- `tools/dev/` : démarrage local, aperçu et tunnel temporaire.
- `tools/testing/` : création d'une base dédiée aux tests SQL.

Les fichiers `.cjs` de `tools/` sont des utilitaires Node pour les développeurs et les agents ; ils ne sont ni chargés par Nest ni embarqués dans l'image runtime de l'API.

Les types de santé partagés sont définis dans `packages/shared-types/src/health.interface.ts`, exportés par le point d'entrée `@mtgdle/shared-types`. Le frontend importe les contrats via ce package, sans accéder à ses fichiers `dist` ni redéfinir les types dans un service frontend.

## Documentation Swagger des objets Classic

Les modèles de l'API sont des classes compatibles avec les interfaces de `@mtgdle/shared-types` ; le package partagé reste indépendant de Nest et de Swagger. Les champs publics portent `@ApiProperty` ou `@ApiPropertyOptional`, avec leurs descriptions, formats et types imbriqués.

Les sources privées des indices (`artCrop`, `oracleText`), la réponse stockée du défi et les identifiants internes de progression portent `@ApiHideProperty` et `@Exclude({ toPlainOnly: true })`. Ils restent disponibles aux services et à la persistance, mais sont masqués lors de la sérialisation HTTP. `@Type` applique aussi cette règle aux objets imbriqués.

Les routes de jeu déclarent explicitement leurs réponses via `ClassicStateDto`, car les interfaces TypeScript ne produisent pas de schéma Swagger à l'exécution. L'image d'indice est documentée comme un contenu binaire JPEG/PNG. Les tests génèrent le document OpenAPI et vérifient aussi les réponses HTTP sérialisées.

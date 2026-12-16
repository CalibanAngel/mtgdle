> MTGdle : voir le [démarrage local et le partage à un ami](docs/DEMARRAGE_ET_PARTAGE.md), les [batchs Nest et droits d'administration](docs/BATCHS_ET_ADMINISTRATION.md), le [déploiement Docker](docs/DEPLOIEMENT_VPS.md), le [guide du premier jet jouable](docs/PREMIER_JET.md), le [cahier des charges](docs/CAHIER_DES_CHARGES.md) et les [conventions de tests](test/README.md). Le contenu ci-dessous est le README historique du starter Nest.

```sh
npm run start:local    # Jouer/développer sur son PC
npm run start:distant  # Compiler et afficher un lien HTTPS temporaire à partager
```

## Skills de développement et CI

Les skills `$mtgdle-classic`, `$playwright-cli`, `$graphify` et `$skillspector` sont fournis dans `.agents/skills/`. Après `bun install`, installer les outils depuis la racine du dépôt sous PowerShell avec Python 3.13.

```powershell
node node_modules/playwright/cli.js install chromium
py -3.13 -m venv .tools/agent-tools
& .\.tools\agent-tools\Scripts\Activate.ps1
python -m pip install --only-binary=:all: -r scripts/requirements-agent-tools.txt
$env:GRAPHIFY_NO_AUTO_REFRESH = '1'
skillspector scan .agents/skills --recursive --no-llm
graphify extract . --code-only
graphify cluster-only . --no-label --no-viz
```

Ouvrir une nouvelle session Codex dans le dépôt pour charger les skills. Le graphe local est généré dans `graphify-out/`.

Les skills `$mtgdle-commit`, `$mtgdle-pr` et `$mtgdle-test` guident la préparation des commits, des pull requests et des vérifications du projet.

Sur les pull requests, les pushes sur `master` et les lancements manuels, les tests, ESLint et SkillSpector font partie de la même matrice de jobs et tournent en parallèle. ESLint vérifie les fichiers TypeScript modifiés dans l’API et le front et applique la même règle d’espacement aux tests Jest et Playwright modifiés. Au premier échec, GitHub Actions annule les contrôles encore en cours ou en attente. Graphify et le build Docker attendent la réussite de la matrice, et la publication attend le build Docker.

Sur les autres pushes, seul le contrôle SkillSpector est planifié. Le scan statique s’exécute si `.agents/skills/`, le workflow CI ou les dépendances des outils ont changé. Il s’exécute aussi lors d’un lancement manuel ou quand la comparaison Git est indisponible. [Workflow CI](.github/workflows/ci.yml)

<p align="center">
  <a href="http://nestjs.com/" target="blank"><img src="https://nestjs.com/img/logo-small.svg" width="120" alt="Nest Logo" /></a>
</p>

[circleci-image]: https://img.shields.io/circleci/build/github/nestjs/nest/master?token=abc123def456
[circleci-url]: https://circleci.com/gh/nestjs/nest

  <p align="center">A progressive <a href="http://nodejs.org" target="_blank">Node.js</a> framework for building efficient and scalable server-side applications.</p>
    <p align="center">
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/v/@nestjs/core.svg" alt="NPM Version" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/l/@nestjs/core.svg" alt="Package License" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/dm/@nestjs/common.svg" alt="NPM Downloads" /></a>
<a href="https://circleci.com/gh/nestjs/nest" target="_blank"><img src="https://img.shields.io/circleci/build/github/nestjs/nest/master" alt="CircleCI" /></a>
<a href="https://discord.gg/G7Qnnhy" target="_blank"><img src="https://img.shields.io/badge/discord-online-brightgreen.svg" alt="Discord"/></a>
<a href="https://opencollective.com/nest#backer" target="_blank"><img src="https://opencollective.com/nest/backers/badge.svg" alt="Backers on Open Collective" /></a>
<a href="https://opencollective.com/nest#sponsor" target="_blank"><img src="https://opencollective.com/nest/sponsors/badge.svg" alt="Sponsors on Open Collective" /></a>
  <a href="https://paypal.me/kamilmysliwiec" target="_blank"><img src="https://img.shields.io/badge/Donate-PayPal-ff3f59.svg" alt="Donate us"/></a>
    <a href="https://opencollective.com/nest#sponsor"  target="_blank"><img src="https://img.shields.io/badge/Support%20us-Open%20Collective-41B883.svg" alt="Support us"></a>
  <a href="https://twitter.com/nestframework" target="_blank"><img src="https://img.shields.io/twitter/follow/nestframework.svg?style=social&label=Follow" alt="Follow us on Twitter"></a>
</p>
  <!--[![Backers on Open Collective](https://opencollective.com/nest/backers/badge.svg)](https://opencollective.com/nest#backer)
  [![Sponsors on Open Collective](https://opencollective.com/nest/sponsors/badge.svg)](https://opencollective.com/nest#sponsor)-->

## Description

[Nest](https://github.com/nestjs/nest) framework TypeScript starter repository.

## Project setup

```bash
$ npm install
```

## Compile and run the project

```bash
# development
$ npm run start

# watch mode
$ npm run start:dev

# production mode
$ npm run start:prod
```

## Run tests

```bash
# unit tests
$ npm run test

# e2e tests
$ npm run test:e2e

# test coverage
$ npm run test:cov
```

## Deployment

When you're ready to deploy your NestJS application to production, there are some key steps you can take to ensure it runs as efficiently as possible. Check out the [deployment documentation](https://docs.nestjs.com/deployment) for more information.

If you are looking for a cloud-based platform to deploy your NestJS application, check out [Mau](https://mau.nestjs.com), our official platform for deploying NestJS applications on AWS. Mau makes deployment straightforward and fast, requiring just a few simple steps:

```bash
$ npm install -g mau
$ mau deploy
```

With Mau, you can deploy your application in just a few clicks, allowing you to focus on building features rather than managing infrastructure.

## Resources

Check out a few resources that may come in handy when working with NestJS:

- Visit the [NestJS Documentation](https://docs.nestjs.com) to learn more about the framework.
- For questions and support, please visit our [Discord channel](https://discord.gg/G7Qnnhy).
- To dive deeper and get more hands-on experience, check out our official video [courses](https://courses.nestjs.com/).
- Deploy your application to AWS with the help of [NestJS Mau](https://mau.nestjs.com) in just a few clicks.
- Visualize your application graph and interact with the NestJS application in real-time using [NestJS Devtools](https://devtools.nestjs.com).
- Need help with your project (part-time to full-time)? Check out our official [enterprise support](https://enterprise.nestjs.com).
- To stay in the loop and get updates, follow us on [X](https://x.com/nestframework) and [LinkedIn](https://linkedin.com/company/nestjs).
- Looking for a job, or have a job to offer? Check out our official [Jobs board](https://jobs.nestjs.com).

## Support

Nest is an MIT-licensed open source project. It can grow thanks to the sponsors and support by the amazing backers. If you'd like to join them, please [read more here](https://docs.nestjs.com/support).

## Stay in touch

- Author - [Kamil Myśliwiec](https://twitter.com/kammysliwiec)
- Website - [https://nestjs.com](https://nestjs.com/)
- Twitter - [@nestframework](https://twitter.com/nestframework)

## License

Nest is [MIT licensed](https://github.com/nestjs/nest/blob/master/LICENSE).

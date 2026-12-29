<p align="center"><img src="icons/icon.svg" width="116" alt="Avengers League HQ logo"></p>
<h1 align="center">Avengers Pregame FFL</h1>
<p align="center"><strong>League HQ</strong><br>Scores, playoff brackets, franchise history and The Pregame Bugle</p>

<p align="center"><a href="https://avengerspregameffl.github.io/avengers-pregame-league-hq/"><strong>Open League HQ</strong></a> · <a href="https://avengerspregameffl.github.io/avengers-pregame-league-hq/stories/"><strong>Read The Pregame Bugle</strong></a></p>

## Commissioner’s desk

| Task | Open |
|---|---|
| Edit the homepage | [Main page](index.html) · [Issue data](data/hq-issue.json) |
| Publish league news | [Stories](stories/) · [Story index](stories/index.html) |
| Update headlines and share artwork | [Headline sync](scripts/sync_bugle_home.py) · [Share preview](scripts/build_bugle_share_preview.py) |
| Manage the installed web app | [Manifest](manifest.webmanifest) · [Offline cache](service-worker.js) · [League logo](icons/icon.svg) |
| Check publication | [Deployment history](https://github.com/AvengersPregameFFL/avengers-pregame-league-hq/actions/workflows/deploy-pages.yml) · [Workflow](.github/workflows/deploy-pages.yml) |
| Review work | [Issues](https://github.com/AvengersPregameFFL/avengers-pregame-league-hq/issues) · [Pull requests](https://github.com/AvengersPregameFFL/avengers-pregame-league-hq/pulls) · [Branches](https://github.com/AvengersPregameFFL/avengers-pregame-league-hq/branches) · [Changes](https://github.com/AvengersPregameFFL/avengers-pregame-league-hq/commits/main) |

## Publishing

1. Edit the source story or league data. Check dates, scores, team names and image links before merging.
2. A push to `main` starts the Pages workflow. It also runs hourly at 20 minutes past the hour and supports manual runs.
3. The workflow prepares the headlines and share cover before publishing. Check the latest deployment, then open the homepage and story on a phone.

When changing cached app assets, review the cache version in [service-worker.js](service-worker.js). For a stale page, compare the installed app with a fresh browser tab.

## Branch guide

Use `editorial/` for stories, `design/` for visual changes, `feature/` for new tools and `fix/` for corrections. Review existing `preview/` and `backup/` branches before removing anything.

**Public repository.** Website files and committed history can be read by anyone. Keep credentials, private league conversations and unpublished personal details out of this repository.

# Building Shards of Vael: Vault Runners

The game in the repository root is the no-ads build. GitHub Pages can serve that root directly. Players only download the files the page requests. `node scripts/build.mjs` also writes a slim copy and the two zip packages.

## What you need

Node.js 18 or newer, and the `zip` command. No install step. The three.js build and the Kenney models are already in the repo.

## Play locally

From the repository root:

```bash
python3 -m http.server 8765
```

Open `http://127.0.0.1:8765/`. Do not open `index.html` as a file. The game uses ES modules.

## Make the three packages

```bash
node scripts/build.mjs
```

That writes:

| Output | Ads | Use |
| --- | --- | --- |
| `dist/pages/` | none | GitHub Pages. `index.html` is at the root of this folder. |
| `dist/shards-of-vael-itch.zip` | none | itch.io. `index.html` is at the root of the zip. |
| `dist/shards-of-vael-y8.zip` | local stubs only | Y8. `index.html` is at the root of the zip. |

The Y8 zip is the only package that mentions ads. `js/y8.js` is a stub: `gameplayStart`, `gameplayStop`, `commercialBreak`, and `rewardedBreak` call straight back and do not load a script, pixel, or ad network. The Pages folder and the itch zip do not include that file.

## GitHub Pages

The repository root is already a Pages site (`.nojekyll` is present). Publishing `main` serves the no-ads game.

To publish only the slim set, set the Pages directory to `dist/pages` after the build, or copy `dist/pages` onto the branch Pages serves.

## Checks before you upload

```bash
node tools/shop-check.mjs
node tools/board-check.mjs
```

`shop-check` checks Gleam earning, the London featured row, legendary placement, season tiers and the month roll, old-save migration, and the Fourfold flag. `board-check` checks the notice board: Today reads the London date, This week and All time stay on their old URLs, and a daily win posts both the unchanged week body and a day body. Fetch is stubbed. It does not post to the live ledger.

- Unzip each zip and confirm `index.html` is at the top, not inside a folder.
- The itch zip must not contain `js/y8.js`.
- The Y8 zip must contain `js/y8.js`, and `index.html` must load it.
- Search the Pages and itch files for `http` calls. The only network call in the game is the Deadspan Arcade leaderboard (`https://deadspan-arcade.curtis-robert-rc.workers.dev`). There is no analytics, chat, or ad host.

## Leaderboard

Scores post to `POST /api/scores` with game id `vael`. Nicknames are two words from `GET /api/nickname-words`.

A daily vault win posts twice. The first body is the week and all-time post: `nickname`, `score`, `platform`, `runMs`, and no `period` or `date`. The second body is the same score with `period: "day"`, `date` set to the Europe/London day, and the guardian mark. Today is `GET /api/scores?game=vael&period=day&date=YYYY-MM-DD&limit=20`. This week and All time stay `period=week` and `period=all` with no date.

If the ledger refuses the game id, the game keeps the score on this device and says so. The arcade only sends CORS headers for approved origins (GitHub Pages is one). A laptop origin such as `http://127.0.0.1` is refused before the game id is checked.

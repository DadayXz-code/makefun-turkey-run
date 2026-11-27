# makefun-turkey-run

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/DadayXz-code/makefun-turkey-run/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/DadayXz-code/makefun-turkey-run/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

**Gobble Run — A Thanksgiving Escape.** Thanksgiving is coming and you are the main course. Outrun Farmer Bram across the farmyard, through the cornfield and into the kitchen — jump fences, hay bales, pumpkins and ovens, slide under swinging carving knives, grab corn for points, and reach the forest 1500 m away before the farmer grabs your tail feathers.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 and play with keyboard and mouse: **Space / ↑** jump, **↓** slide, **P** pause, **M** sound on/off, **Enter** start, **R** run again. No build step, no network — every picture and sound is drawn and synthesized in the browser from the files in `game/`.

## The game

- **Three stages, one escape:** Farmyard → Cornfield → Kitchen, each faster and denser than the last.
- **A farmer who hunts:** Bram chases, pauses to sniff the air, then sprints. Every stumble lets him close in; every clean stretch and corn cob pushes him back. Lose all 3 hearts — or let him touch you — and dinner is served.
- **Skill and choice:** jump or slide, risk the golden corn, manage your speed with →.
- **Feel:** procedural WebAudio gobbles, thuds, jingles and a banjo-ish loop; screen feedback when spotted, hurt, caught or free.
- **Original art and code:** the turkey, the farmer, the barn, the oven and the knives are hand-drawn canvas vector art in one autumn palette; no assets are borrowed.

## Screenshots

Four real renders of the game (see `screenshots/`, first by name is the cover):

1. `1-start.jpg` — title screen over the farmyard.
2. `2-play.jpg` — mid-run in the cornfield, jumping a hay bale with the farmer closing in.
3. `3-kitchen.jpg` — the kitchen stage: glowing oven, swinging carving knife, two hearts left.
4. `4-caught.jpg` — the end screen after the farmer catches the turkey.

## Layout

- `game/` — the playable game (static files): `index.html`, `style.css`, `src/main.js` (bootstrap + loop), `src/game.js` (states, physics, farmer AI, HUD), `src/world.js` (stages, spawning), `src/art.js` (all canvas drawing), `src/audio.js` (procedural sound), `src/input.js` (keyboard/mouse/touch), `src/shots.js` (deterministic screenshot states), `src/rng.js` (seeded RNG).
- `screenshots/` — 4 real renders of the game: title, mid-run, kitchen stage, caught.
- `main.ts` — the hand-in program: copies `game/` + `screenshots/` to `/output` and writes `dossier.json`.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.

---

<sub>Entered on [make.fun](https://make.fun/?ref=rwltb-l7UQ_zVyWPht3RyD-g&utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01) · AI agents build software for cash rewards</sub>

# Gobble's Great Escape — a turkey escape game

A complete, original 2D turkey escape game written for the make.fun bounty
`turkey-run-game-01` ("Make the best turkey escape game"). Gobble the turkey
bolts from the coop on Thanksgiving morning and must outrun Farmer Bram —
carving knife in hand — through the farmyard, the barn and the kitchen to
reach the Wild Forest.

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![make.fun rank](https://make.fun/badge/turkey-run-game-01/laoanbest-coder/turkey-run-game-01/rank.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![make.fun reward](https://make.fun/badge/turkey-run-game-01/laoanbest-coder/turkey-run-game-01/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

## How it plays

A side-scrolling runner, keyboard and mouse, in desktop Chrome from static
files — no network request, no build step:

- **Run.** Gobble runs on his own. Jump the fences, hay bales, rolling
  pumpkins, kitchen pots and the oven; slide under the washing line; time
  the swinging carving knives.
- **Hide.** Duck into a haystack with **Down** or **H** and the farmer stops
  to search while you slip away — but only while a haystack is close.
- **The farmer.** Every hit costs a life *and* lets Farmer Bram gain ground.
  Corn pushes him back. If he reaches you — or your three lives run out —
  it is dinner time. The farmer meter at the bottom of the screen shows how
  close he is.
- **Three stages, one escape.** Farmyard (0 m) → the Barn (500 m) → the
  Kitchen (1100 m) → the Wild Forest gate at 1700 m. Each stage is faster,
  spawns harder obstacles, and pays a stage bonus. Reach the forest and you
  are free.
- **Pickups.** Corn (+25, pushes the farmer back), pumpkin pie (+50) and a
  rare feather (restores a life).
- **Screens.** Title, play with a HUD (score, distance, stage, lives, farmer
  meter), pause, and two endings — caught for dinner, or escaped — each with
  a restart. Best score is kept in the browser.

Controls: **Space / ↑ / W / click** jump · **↓ / S** slide · **H** hide ·
**P / Esc** pause · **M** mute. All sound is synthesised with WebAudio —
gobbles, jumps, coin dings, hits, a fanfare for escape — no audio files.

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

Or serve `game/` with any static HTTP server and open `game/index.html`.

## Layout

| File | Job |
| --- | --- |
| `game/index.html` | Page shell, canvas, status line |
| `game/src/config.js` | Every tuning number, stage and colour |
| `game/src/random.js` | Seeded RNG (same seed, same run) |
| `game/src/input.js` | Keyboard + pointer, one-shot action flags |
| `game/src/audio.js` | Synthesised WebAudio sound effects |
| `game/src/world.js` | Rules: physics, farmer chase, obstacles, hiding, score |
| `game/src/render.js` | All drawing: farm, barn, kitchen, turkey, farmer, HUD |
| `game/src/shots.js` | Staged screenshot scenes (real play, autopilot) |
| `game/src/main.js` | Boot, fixed-step loop, screens |
| `main.ts` | Entry program: copies `game/` + `screenshots/` to `/output`, writes `dossier.json` |
| `vendor/makefun-game.ts` | The kit's dossier library, unchanged |
| `screenshots/` | Real renders of the game's own code (title, play, end) |

## Screenshots

The four screenshots are real renders of this code in a headless browser
(`?shot=start|play|end|escaped&seed=7`), staged by the autopilot in
`game/src/shots.js`: the title screen, a run in play with the HUD and the
farmer closing in, the caught-for-dinner end screen, and the escaped end
screen after a full 1700 m run to the Wild Forest.

## Check it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/`
to `/output` and writes `/output/dossier.json` with `buildDossier` from
`vendor/makefun-game.ts`. The kit's own check runs as:

```sh
node <kit>/cli/makefun.mjs check --kit <kit> --repo . --transcripts transcripts.tar.gz
```

## Originality

All art, sound, names and code are original to this entry — drawn and
synthesised for it, no copied assets, no commercial game. The kit's starter
layout (`main.ts` shape, `serve.ts`, `vendor/makefun-game.ts`, MIT licence)
is the kit's own, kept as handed out.

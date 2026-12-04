# Starlight Survey

[![make.fun — best space exploration game](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/caser0425/starlight-survey/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/caser0425/starlight-survey/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

An entry to [make.fun's best space exploration game bounty](https://make.fun/bounty/best-space-exploration-game-20261204-1200).

You are the survey pilot of the Kestrel, alone in an uncharted system. Nine
worlds wait — rocky, ocean, gas giant, jungle, relic. Fly close, hold your
nerve, and chart them all before the eight-minute mission clock runs out.
Fuel is the decision: every burn costs it, the Waystation refuels, gas giants
can be scooped, and drifting canisters are worth a detour. Surveys sometimes
turn up anomalies — a derelict freighter, a signal in prime numbers, an ion
storm — and every discovery goes into the mission log.

- **Play it:** `node serve.ts`, then open http://localhost:8080 — or serve the
  `game/` folder with any static server and open `game/index.html`. It plays
  fully offline; every file it loads lives under `game/`.
- **Controls:** W A S D / arrows thrust and steer, E (hold) surveys a planet
  in range, click a planet to mark it, P pause, M mute, R restart.
- **The mission:** survey all 9 worlds before the clock ends. Score comes
  from surveys, anomalies, collected crystals / metals / organics / relics,
  and the time left over. Hull damage comes from asteroids and ion storms;
  running dry far from help ends the mission.

## Layout

- `main.ts` — the hand-in program (Node 22): copies `game/` and
  `screenshots/` to `/output` and writes the dossier with the vendored library.
- `vendor/makefun-game.ts` — the make.fun kit library, unchanged.
- `game/` — the game itself, plain 2D canvas, no libraries. `game/src/` is
  split by job: `config.js` (tuning, palette, names, events), `random.js`
  (seeded RNG), `world.js` (galaxy generation), `ship.js` (flight, fuel,
  hull), `input.js` (keyboard and mouse), `scan.js` (surveys, anomalies,
  mission log), `audio.js` (synthesised WebAudio sounds), `render.js`
  (world, planets, ship, minimap), `shots.js` (screenshot staging),
  `main.js` (frame loop, mission state, HUD).
- `screenshots/` — four real renders of the game, staged with `shots.json`
  (`?shot=N&freeze=1` drives the game into a fixed state and renders one
  frame): the scan in progress (cover), the title screen, the late mission,
  and the completed chart.
- `serve.ts` — a tiny local static server for play-testing.

Original code, art and sounds; no assets from any existing game. MIT licensed.

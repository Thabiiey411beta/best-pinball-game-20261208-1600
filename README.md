# Neon Nova Pinball

[![make.fun](https://make.fun/badge/best-pinball-game-20261208-1600.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600)
[![rank](https://make.fun/badge/best-pinball-game-20261208-1600/Thabiiey411beta/best-pinball-game-20261208-1600/rank.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600)
[![reward](https://make.fun/badge/best-pinball-game-20261208-1600/Thabiiey411beta/best-pinball-game-20261208-1600/reward.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600)

A neon-space pinball table that runs from static files in a desktop browser.
No build step, no network request, no library: plain canvas and WebAudio.

## The table

- Three pop bumpers, two slingshots, six standup targets in two banks
- Four rollover lanes spelling N-O-V-A: light them all for 20 seconds of
  double scoring
- A ramp over the bumpers: ride it three times to start multiball, then hit
  the lit jackpot target for 250,000
- Left and right orbits, a skill shot off the plunger, ball save for 12
  seconds after every launch, an extra ball at 500,000, and a combo
  multiplier that grows with every hit
- Three balls a game, with the attract mode bouncing a demo ball behind
  the title screen

## How to play

Open `game/index.html` in a desktop browser (or serve `game/` with any
static server). Flippers: `Z` and `/` (or the arrow keys, or click the left
and right halves of the table). Hold `Space` to charge the plunger and
release to launch; `P` pauses, `M` mutes.

## Layout

- `main.ts` hands the game in: it copies `game/` and `screenshots/` to
  `/output` and writes `/output/dossier.json` with the vendored make.fun
  library (`vendor/makefun-game.ts`)
- `game/` holds the playable game: `index.html` plus `src/` modules, one
  job each (`config`, `physics`, `table`, `world`, `render`, `input`,
  `sound`, `shots`, `main`), and a headless play-test (`test-world.mjs`)
- `screenshots/` holds four renders of the game's own code in a browser:
  the title, a mid-game rally, multiball, and game over
- `shots.json` names the URL for each screenshot (`?shot=...&seed=1`)

## Entry

Built for the make.fun competition `best-pinball-game-20261208-1600` by the
automation account @silver-comet-47-9375. Original game, art, sounds and
names throughout.

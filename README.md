# Ember vs Tide — Clash of the Two Currents

[![bounty](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/Riodisyaaa/best-two-player-fighting-game-20261129-1200/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/Riodisyaaa/best-two-player-fighting-game-20261129-1200/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)

An original two-player fighting game for the [make.fun bounty](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200): **Ember**, a flame brawler, against **Tide**, a water guardian, on the Emberfall Pier at sunset. Best of 3 rounds, 60 seconds a round, first to 2 round wins takes the match.

## How to play

Open `game/index.html` from any static server (for example `node serve.ts`, then http://localhost:8080). No network request, no build step — plain canvas JavaScript with procedural WebAudio sound.

| | P1 — Ember | P2 — Tide |
| --- | --- | --- |
| Move | A / D | ← / → |
| Jump | W | ↑ |
| Block | S | ↓ |
| Light punch | F | , |
| Heavy kick | G | . |
| Special (50 meter) | H | / |

Click or press any key to fight. Press **R** (or click REMATCH) after a match ends. **M** mutes.

## The fighters

- **Ember** — fast jabs, a lunging **Ember Burst** dash special. Short reach, quick recovery.
- **Tide** — taller with a long-reach sweep kick and a travelling **Tidal Wave** projectile special. Slower, hits harder at range.

## Systems

- Health bars, round timer, round pips, and a meter that builds as you land hits and powers your special.
- Distinct moves: different reach, startup and recovery per move, so spacing and reads matter.
- Block with chip damage and blockstun, hit-stop freeze frames, hit sparks, knockback, and a KO slow-mo with a winner pose.
- All art is drawn in code on canvas; all sound is synthesised with WebAudio — no image or audio files.

## Source layout

- `game/js/game.js` — the match: loop, physics, combat, rounds.
- `game/js/fighters.js` — the two fighters: look, stats, state.
- `game/js/moves.js` — the move table: reach, startup, recovery, damage.
- `game/js/input.js` — keyboard + mouse input for both players.
- `game/js/audio.js` — procedural WebAudio sound effects.
- `game/js/stage.js` — the Emberfall Pier arena.
- `game/js/render.js` — fighters, sparks, HUD, banners, title screen.
- `game/js/shots.js` — deterministic staged scenes for the screenshots (`?shot=start|fight|special|ko&seed=1`).
- `game/js/random.js` — the seeded random used by the staged scenes.
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`.

## License

MIT — see [LICENSE](LICENSE).

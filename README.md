[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/denyafr14/makefun-best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/denyafr14/makefun-best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

# LUMEN SWARM — a neon arena survival shooter

An original 2D canvas arcade game for make.fun's
`best-arcade-game-20261201-2000`: pilot a shard-ship against
geometric swarms. WASD or arrows to fly, mouse to aim, hold click or
Space to fire, X or right-click for bombs. 5 enemy kinds with distinct
behaviors (Drifter, Darter, Weaver, Bulwark, Spitter), escalating waves,
combo multiplier up to ×8 with a close-range RISK bonus, 3 lives,
power-ups (Spread, Rapid, Shield, +Bomb, +500 Star), particles, screen
shake, hit-stop, and synthesized WebAudio sounds.

## How to play

- **Move:** WASD / arrow keys. **Aim:** mouse. **Fire:** hold click
  or Space. **Bomb:** X or right-click. **Pause:** P. **Restart:** R.
  **Mute:** M.
- **Score:** top center. **Lives:** ship icons, top right. **Wave:**
  top left. **Game over:** shows the final score.
- Survive the waves, chain kills for combos, grab power-ups.

## Play it

Serve `game/` with any static server — `node serve.ts` opens it at
http://localhost:8080 — and open `game/index.html` in a desktop
browser. No network requests, no external assets. `?seed=N` picks a
seeded run (default 7).

## Layout

- `main.ts` — the hand-in program (Node 22, standard library only).
- `game/` — the playable game as static files.
- `screenshots/` — 4 real renders of the game.
- `vendor/makefun-game.ts` — byte-identical copy of the kit's library.
- `LICENSE` — MIT.

[Competition page](https://make.fun/bounty/best-arcade-game-20261201-2000)

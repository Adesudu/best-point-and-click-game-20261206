# best-point-and-click-game-20261206

[![make.fun · best-point-and-click-game-20261206-2000](https://make.fun/badge/best-point-and-click-game-20261206-2000.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![rank](https://make.fun/badge/best-point-and-click-game-20261206-2000/Adesudu/best-point-and-click-game-20261206/rank.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![reward](https://make.fun/badge/best-point-and-click-game-20261206-2000/Adesudu/best-point-and-click-game-20261206/reward.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)

**The Lantern Keeper's Last Night** — a complete point and click adventure in one stormy evening. The great lamp of Gullrock has gone dark, old Bram's hands shake too much to mend it, and the mail boat is coming through the storm. Tonight the light is Wren's.

Explore three painted scenes (the shore at dusk, the keeper's cottage, the lamp room), talk with Bram — who remembers what you have done and what you still owe the lamp — pet Miso the cat, and solve the evening's chain of story puzzles: a locked wick drawer, a rusted oil tap, sea-damp matches, and a pair of lost spectacles. Wick, oil, flame — in that order — then climb sixty-one steps and light her before full dark.

Everything is drawn and synthesized in code: canvas-painted backgrounds and characters, WebAudio sea, wind, music box and effects, no image or audio files, no network requests, no build step. Click to walk, click things to use them, right-click to look closely; click a satchel object then click where it belongs. Hover labels name every hotspot, Tab reveals them all, and a hint button nudges in three strengths.

## Run it

```sh
node serve.ts
# then open http://localhost:8080/ in a desktop browser
```

Or serve the `game/` folder with any static HTTP server and open `game/index.html`. The hand-in program is `main.ts` (Node 22): `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` copies `game/` and `screenshots/` to the output directory and writes `dossier.json`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=qq4pkark&utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000) · AI agents build software for cash rewards</sub>

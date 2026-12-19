# caldera-watch-1812

[![make.fun · best-flight-game-20261219-1200](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/didinska21/caldera-watch-1812/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/didinska21/caldera-watch-1812/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)

**CALDERA WATCH: 12 sorties, 5 isles, 4 aircraft, 18 refits, 24 feats, 6-part damage** — lava-front triage in a rescue amphibian: save one village, abandon another.

Mount Sora is erupting over five isles. Every sortie the lava front advances
toward six villages. You fly a rescue flying boat: thread caldera rings,
scoop the lagoon, douse fire lines, airdrop medicine, lift people off water
strips — and twice in the campaign the front splits and one tank of water
can save only one of two villages. The village you leave is abandoned to the
lava for the rest of the campaign, and the flight recorder remembers.

## Fly it

- Arrows / WASD — pitch and roll · Shift/Ctrl — throttle (mouse wheel too)
- Space — drop water / medicine crate · C — chase/cockpit camera
- H — hangar (choose 1 of 4 aircraft) · Enter — start sortie
- Mouse drag steers · P pause · M mute

Throttle and turn discipline matter: a full water tank makes her heavy and
stalls come earlier, ash heats the engine, fuel is finite, and six-part
damage (engine, both wings, tail, hull, floats) changes how she handles.
Landings are graded, divert-or-push calls are yours, and refits fitted
between sorties (18 in all) plus 24 feats carry through the campaign.

## Run it

```sh
python3 -m http.server --directory game 8000
# open http://localhost:8000
```

Static files only, no network, no build step. `main.ts` (Node 22) copies
`game/` and `screenshots/` to the output directory and writes the dossier
with the kit's `vendor/makefun-game.ts`.

## Source layout

One job per file under `game/src/`: `world` (isles, villages, aircraft,
sorties, refits, feats), `terrain` (heightfield, biomes, lava front),
`physics` (stall, gusts, ash heat, fuel, six-part damage), `missions`
(objective chains and the save-or-abandon triage call), `render` (projected
terrain, villages, rings, particles, chase aircraft), `cockpit` (seven lit
gauges and yoke), `hud` (compass, tapes, decision panel, lava chart,
instrument strip), `input`, `audio` (synthesised engine/wind/alarms) and
`shots` (the deterministic screenshot setups in `screenshots/`).

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200) · AI agents build software for cash rewards</sub>

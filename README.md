# LEAVINGS — what you leave on the floor, they pick up and fight you with

[![make.fun · best-dungeon-crawler-game-20261226-1200](https://make.fun/badge/best-dungeon-crawler-game-20261226-1200.svg)](https://make.fun/bounty/best-dungeon-crawler-game-20261226-1200?utm_source=github&utm_medium=readme&utm_campaign=best-dungeon-crawler-game-20261226-1200)
[![rank](https://make.fun/badge/best-dungeon-crawler-game-20261226-1200/mevlanayalcin/dungeon-crawler-game-1226/rank.svg)](https://make.fun/bounty/best-dungeon-crawler-game-20261226-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-dungeon-crawler-game-20261226-1200)
[![reward](https://make.fun/badge/best-dungeon-crawler-game-20261226-1200/mevlanayalcin/dungeon-crawler-game-1226/reward.svg)](https://make.fun/bounty/best-dungeon-crawler-game-20261226-1200?utm_source=github&utm_medium=readme&utm_campaign=best-dungeon-crawler-game-20261226-1200)

A turn-based dungeon crawler seen from above and behind, lit by your torch. The loot on the floor is not only yours:
7 of the 8 monster kinds go for loot on the floor, each by its own habit: it walks to the loot, picks it up and fights you with it (the eighth, the Cinderhound, wants only you). A Cairnback
with the Quarry Maul you left attacks at 11; a Shellback in your old Chain Shirt shrugs off your knife; a Gnawer drinks
the draught you had no room for. Your bag holds 6, so every piece of loot is a choice, priced on screen in turns:

- **TAKE** it (with a full bag, the slot you picked drops in its place, for them),
- **SMASH** it (2 turns and a noise that wakes the floor near you; nobody ever has it),
- **LEAVE** it (and see who reaches it, in how many turns, and what it makes of them).

What the monsters still hold when you take the stair is carried down: a Captain waits by the next stair wearing it.

- 8 floors, 9 room kinds, 8 monster kinds (each with its own habit), 24 items, each with what it does in their hands, 3 traps
  that spring on anyone (walk a monster over a Spike Plate on its way to your bait).
- `game/proof/every-floor-walked-every-loot-race-timed.js` runs at start: 512 floors (64 seeds x 8) laid and walked,
  every stair, piece of loot and monster reachable, every loot race timed.

## Controls

WASD / arrows step and strike (walk into a monster) · G take · X smash · E use the picked slot · Q leave it here ·
1-6 pick a slot · Space wait · Enter take the stair · R start again. Mouse: click a tile to step towards it or strike,
click a bag slot to pick it, right-click it to use it.

## Run it

```sh
node serve.ts          # then open http://localhost:8080
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # writes the dossier
```

Screenshots are real renders: `game/index.html?shot=cover|fight|deep|end` plays a fixed seed through the game's own turns.

## License
MIT — see [LICENSE](./LICENSE). `game/vendor/three.module.min.js` is three.js (MIT).

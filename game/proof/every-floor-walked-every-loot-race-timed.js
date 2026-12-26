// Runs in the game at start: lays all 8 floors for 64 seeds (512 floors) with the game's own
// layFloor and walks each one. It proves the stair is reachable from where you come down, and that
// every piece of loot and every monster stands on walkable floor; and it times every loot race: how
// many turns you need to reach each piece from the stair you came down, against the nearest monster
// awake that wants it (a sleeper waits until woken). The victory screen and the title line show the counts it found.
import { layFloor, walkDistances, FLOOR_COUNT } from '../floors/8-floors-of-9-room-kinds.js';

export const PROOF_SEEDS = 64;

export function proveFloors(seeds = PROOF_SEEDS) {
  const out = { floors: 0, stairReached: 0, lootReachable: 0, loot: 0, monstersReachable: 0, monsters: 0, races: 0, youFirst: 0, theyFirst: 0 };
  for (let seed = 1; seed <= seeds; seed++) {
    for (let depth = 1; depth <= FLOOR_COUNT; depth++) {
      const f = layFloor(depth, seed);
      const fromStart = walkDistances(f.tiles, f.start.x, f.start.y);
      out.floors++;
      if (fromStart[f.stair.y][f.stair.x] !== Infinity) out.stairReached++;
      for (const fi of f.items) {
        out.loot++;
        if (fromStart[fi.y][fi.x] !== Infinity) out.lootReachable++;
        const fromItem = walkDistances(f.tiles, fi.x, fi.y);
        let nearest = Infinity;
        for (const m of f.monsters) if (!m.asleep && m.kind.wants(fi.item, m) && fromItem[m.y][m.x] <= m.kind.sense) nearest = Math.min(nearest, fromItem[m.y][m.x]);
        if (nearest === Infinity) continue;
        out.races++;
        if (fromStart[fi.y][fi.x] < nearest) out.youFirst++; else out.theyFirst++;
      }
      for (const m of f.monsters) {
        out.monsters++;
        if (fromStart[m.y][m.x] !== Infinity) out.monstersReachable++;
      }
    }
  }
  out.proven = out.stairReached === out.floors && out.lootReachable === out.loot && out.monstersReachable === out.monsters;
  return out;
}

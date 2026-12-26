// A plain player for the screenshots: it plays the real game turn by turn through game.act, the same
// call the keys make. It strikes what stands next to it, takes loot it stands on, walks to loot it
// sees, explores the nearest unseen edge, and takes the stair once the floor is walked.
import { W, H } from '../floors/8-floors-of-9-room-kinds.js';

const STEPS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

export function autopilotAction(game, { takeLoot = true, descend = true } = {}) {
  const p = game.player, f = game.floor;
  const ready = p.bag.findIndex((it) => it.kind === 'draught' && !it.heal);
  if (ready >= 0) { p.selected = ready; return { type: 'use' }; }
  const foe = STEPS.find(([dx, dy]) => game.monsterAt(p.x + dx, p.y + dy));
  if (foe) {
    const sc = p.bag.findIndex((it) => it.kind === 'scroll' && it.spell !== 'stepping' || it.thrown);
    if (sc >= 0 && p.hp < 14) { p.selected = sc; return { type: 'use' }; }
    return { type: 'move', dx: foe[0], dy: foe[1] };
  }
  if (p.hp < 9) {
    const i = p.bag.findIndex((it) => it.heal);
    if (i >= 0) { p.selected = i; return { type: 'use' }; }
  }
  const under = f.items.find((fi) => fi.x === p.x && fi.y === p.y);
  if (under && takeLoot && p.bag.length < 6) return { type: 'take' };
  // Wear and wield the best of the bag.
  const bi = p.bag.findIndex((it) => (it.kind === 'weapon' && it.atk > (p.weapon ? p.weapon.atk : 0)) || (it.kind === 'armour' && it.def > (p.armour ? p.armour.def : 0)));
  if (bi >= 0) { p.selected = bi; return { type: 'use' }; }
  const goals = [];
  if (takeLoot && p.bag.length < 6) for (const fi of f.items) if (game.canSee(fi.x, fi.y) && !(fi.x === p.x && fi.y === p.y)) goals.push([fi.x, fi.y]);
  if (!goals.length) {
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
      if (!game.explored(x, y) || !game.isOpen(x, y)) continue;
      if (STEPS.some(([dx, dy]) => !game.explored(x + dx, y + dy) && f.tiles[y + dy][x + dx] !== ' ')) goals.push([x, y]);
    }
  }
  if (!goals.length && descend) {
    if (p.x === f.stair.x && p.y === f.stair.y) return { type: 'descend' };
    goals.push([f.stair.x, f.stair.y]);
  }
  const dist = game.distancesFrom(p.x, p.y);
  let best = null;
  for (const [x, y] of goals) if (dist[y][x] < Infinity && (!best || dist[y][x] < best.d)) best = { x, y, d: dist[y][x] };
  if (!best) return { type: 'wait' };
  const back = game.distancesFrom(best.x, best.y);
  for (const [dx, dy] of STEPS) {
    const nx = p.x + dx, ny = p.y + dy;
    if (back[ny]?.[nx] < back[p.y][p.x] && !game.monsterAt(nx, ny)) return { type: 'move', dx, dy };
  }
  return { type: 'wait' };
}

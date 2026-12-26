// The deep remembers what you left. When you take the stair, everything the living monsters of the
// floor still hold goes down with them, and on the next floor a Captain of their kind waits by the
// stair, carrying all of it. Kill what holds your loot before you leave, or meet it again below.
import { spawnMonster } from '../floors/8-floors-of-9-room-kinds.js';
import { KIND_BY_ID } from '../monsters/8-kinds-each-wants-its-own-loot.js';

export function carryDown(game) {
  const carried = [];
  const counts = {};
  for (const m of game.floor.monsters) {
    const held = [m.weapon, m.armour, m.light, ...m.holds].filter(Boolean);
    if (!held.length) continue;
    carried.push(...held);
    counts[m.kind.id] = (counts[m.kind.id] || 0) + held.length;
  }
  const kind = Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0] || null;
  return { items: carried, kind };
}

// Puts the Captain beside the stair of the new floor, wearing the best of what came down.
export function placeCaptain(floor, carried, uid) {
  if (!carried.items.length) return null;
  const kind = KIND_BY_ID[carried.kind === 'rattlebag' || carried.kind === 'magpie' ? 'cairnback' : carried.kind];
  const st = floor.stair;
  let spot = null;
  for (const [dx, dy] of [[0, 1], [1, 0], [0, -1], [-1, 0], [1, 1], [-1, -1]]) {
    const x = st.x + dx, y = st.y + dy;
    if (floor.tiles[y][x] === '.' && !floor.monsters.some((m) => m.x === x && m.y === y)) { spot = { x, y }; break; }
  }
  if (!spot) return null;
  const cap = spawnMonster(kind, spot.x, spot.y, floor.rules.power, uid, false, true);
  const weapons = carried.items.filter((it) => it.kind === 'weapon').sort((a, b) => b.atk - a.atk);
  const armours = carried.items.filter((it) => it.kind === 'armour').sort((a, b) => b.def - a.def);
  cap.weapon = weapons[0] || null;
  cap.armour = armours[0] || null;
  if (cap.armour) { cap.maxHp += cap.armour.hp || 0; cap.hp = cap.maxHp; }
  cap.holds = carried.items.filter((it) => it !== cap.weapon && it !== cap.armour);
  cap.carriedDown = carried.items.map((it) => it.name);
  floor.monsters.push(cap);
  return cap;
}

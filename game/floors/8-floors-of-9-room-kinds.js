// Lays one of the 8 floors from a seed: rooms of 9 kinds joined by corridors and doors, loot laid in
// the rooms each kind keeps, monsters that want it, traps, and the stair down in the farthest room.
// Deeper floors hold more rooms, more monsters, more kinds of them, and they hit harder.
import { ITEMS } from '../loot/24-items-and-what-they-do-in-their-hands.js';
import { kindsOnFloor, KIND_BY_ID } from '../monsters/8-kinds-each-wants-its-own-loot.js';
import { TRAPS } from '../traps/3-traps-that-spring-on-anyone.js';
import { makeRandom, mixSeed } from '../core/seeded-random.js';

export const FLOOR_COUNT = 8;
export const W = 40;
export const H = 30;

export const ROOM_KINDS = [
  { id: 'antechamber', name: 'Antechamber', tint: 0x5a5448, loot: [], decor: 'braziers' },
  { id: 'armoury', name: 'Armoury', tint: 0x55524e, loot: ['weapon', 'weapon', 'armour'], prefers: ['cairnback'], decor: 'racks' },
  { id: 'ossuary', name: 'Ossuary', tint: 0x6a6253, loot: ['trinket', 'weapon'], prefers: ['cinderhound', 'rattlebag'], decor: 'bones' },
  { id: 'larder', name: 'Larder', tint: 0x5e4a3a, loot: ['draught', 'draught'], prefers: ['gnawer'], decor: 'barrels' },
  { id: 'scriptorium', name: 'Scriptorium', tint: 0x4a4658, loot: ['scroll', 'scroll'], prefers: ['ashmonk'], decor: 'lecterns' },
  { id: 'lamp-hall', name: 'Lamp Hall', tint: 0x605436, loot: ['light', 'light'], prefers: ['wickwight'], decor: 'lamps' },
  { id: 'vault', name: 'Vault', tint: 0x4c5458, loot: ['trinket', 'armour', 'armour'], prefers: ['magpie', 'shellback'], decor: 'chests' },
  { id: 'collapsed-hall', name: 'Collapsed Hall', tint: 0x4a4a44, loot: ['weapon'], prefers: [], decor: 'rubble' },
  { id: 'stair-well', name: 'Stair Well', tint: 0x3e4a4a, loot: [], decor: 'stair' },
];
const KIND_BY_ROOM = Object.fromEntries(ROOM_KINDS.map((r) => [r.id, r]));

export function floorRules(depth) {
  return {
    rooms: Math.min(6 + depth, 12),
    monsters: Math.min(3 + depth, 11),
    traps: 2 + Math.floor(depth / 2),
    power: 1 + 0.12 * (depth - 1),
  };
}

export function layFloor(depth, runSeed) {
  const rng = makeRandom(mixSeed(runSeed, depth, 0x51ab));
  const rules = floorRules(depth);
  const tiles = Array.from({ length: H }, () => Array(W).fill(' '));
  const roomAt = Array.from({ length: H }, () => Array(W).fill(-1));
  const rooms = [];
  for (let tries = 0; tries < 400 && rooms.length < rules.rooms; tries++) {
    const w = rng.int(5, 9), h = rng.int(4, 7);
    const x = rng.int(2, W - w - 3), y = rng.int(2, H - h - 3);
    if (rooms.some((r) => x < r.x + r.w + 2 && x + w + 2 > r.x && y < r.y + r.h + 2 && y + h + 2 > r.y)) continue;
    rooms.push({ x, y, w, h, cx: x + (w >> 1), cy: y + (h >> 1) });
  }
  rooms.forEach((r, i) => {
    for (let yy = r.y; yy < r.y + r.h; yy++) for (let xx = r.x; xx < r.x + r.w; xx++) { tiles[yy][xx] = '.'; roomAt[yy][xx] = i; }
  });
  // Join every room to the nearest already joined one (a spanning tree), plus one loop deeper down.
  const joined = [0];
  const links = [];
  while (joined.length < rooms.length) {
    let best = null;
    for (let i = 0; i < rooms.length; i++) {
      if (joined.includes(i)) continue;
      for (const j of joined) {
        const d = Math.abs(rooms[i].cx - rooms[j].cx) + Math.abs(rooms[i].cy - rooms[j].cy);
        if (!best || d < best.d) best = { i, j, d };
      }
    }
    joined.push(best.i);
    links.push([best.j, best.i]);
  }
  if (depth >= 3 && rooms.length > 4) links.push([rng.int(1, rooms.length - 1), rng.int(1, rooms.length - 1)]);
  for (const [a, b] of links) carveCorridor(tiles, rooms[a], rooms[b], rng.chance(0.5));
  // Walls round every floor tile; doors where a corridor crosses a room's edge.
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (tiles[y][x] !== ' ') continue;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const t = tiles[y + dy]?.[x + dx];
      if (t === '.' || t === 'c') tiles[y][x] = '#';
    }
  }
  for (const r of rooms) {
    for (let x = r.x - 1; x <= r.x + r.w; x++) for (const y of [r.y - 1, r.y + r.h]) markDoor(tiles, x, y, true);
    for (let y = r.y; y < r.y + r.h; y++) for (const x of [r.x - 1, r.x + r.w]) markDoor(tiles, x, y, false);
  }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (tiles[y][x] === 'c') tiles[y][x] = '.';

  // Room kinds: the first is where you come down, the farthest holds the stair.
  const dist = walkDistances(tiles, rooms[0].cx, rooms[0].cy);
  let far = 1;
  rooms.forEach((r, i) => { if (dist[r.cy][r.cx] > dist[rooms[far].cy][rooms[far].cx]) far = i; });
  const middle = ROOM_KINDS.slice(1, 8);
  const order = rng.shuffle(middle);
  rooms.forEach((r, i) => {
    r.kind = i === 0 ? KIND_BY_ROOM.antechamber : i === far ? KIND_BY_ROOM['stair-well'] : order[(i - 1) % order.length];
  });
  const stair = { x: rooms[far].cx, y: rooms[far].cy };
  tiles[stair.y][stair.x] = '>';
  // Rubble and pillars that block, by room kind.
  for (const r of rooms) {
    if (r.kind.decor === 'rubble' || (r.w >= 7 && r.h >= 6 && rng.chance(0.5))) {
      for (const [px, py] of [[r.x + 1, r.y + 1], [r.x + r.w - 2, r.y + 1], [r.x + 1, r.y + r.h - 2], [r.x + r.w - 2, r.y + r.h - 2]]) {
        if (tiles[py][px] === '.' && !(px === stair.x && py === stair.y)) tiles[py][px] = 'o';
      }
    }
  }
  const floor = { depth, tiles, roomAt, rooms, stair, start: { x: rooms[0].cx, y: rooms[0].cy }, items: [], monsters: [], traps: [], rules };
  const free = (x, y) => tiles[y][x] === '.' && !floor.items.some((it) => it.x === x && it.y === y)
    && !floor.monsters.some((m) => m.x === x && m.y === y) && !(x === floor.start.x && y === floor.start.y);
  const spotIn = (r) => {
    for (let t = 0; t < 40; t++) {
      const x = rng.int(r.x, r.x + r.w - 1), y = rng.int(r.y, r.y + r.h - 1);
      if (free(x, y)) return { x, y };
    }
    return null;
  };
  // Loot by room kind, drawn deeper towards the better items as the floors go down.
  let uid = 1;
  for (const r of rooms) {
    for (const want of r.kind.loot) {
      const pool = ITEMS.filter((it) => it.kind === want && it.value <= 6 + depth * 2.5);
      const s = spotIn(r);
      if (s && pool.length) floor.items.push({ uid: uid++, item: rng.pick(pool), x: s.x, y: s.y, left: false });
    }
  }
  // Monsters: the kinds this depth allows, the room's own kind first.
  const kinds = kindsOnFloor(depth);
  for (let n = 0; n < rules.monsters; n++) {
    const r = rooms[1 + (n % (rooms.length - 1))];
    const pref = (r.kind.prefers || []).filter((k) => kinds.some((kk) => kk.id === k));
    const kind = pref.length && rng.chance(0.6) ? KIND_BY_ID[rng.pick(pref)] : rng.pick(kinds);
    const s = spotIn(r);
    if (s) floor.monsters.push(spawnMonster(kind, s.x, s.y, rules.power, uid++, rng.chance(0.55)));
  }
  for (let n = 0; n < rules.traps; n++) {
    const r = rooms[1 + rng.int(0, rooms.length - 2)];
    const s = spotIn(r);
    if (s && !floor.traps.some((t) => t.x === s.x && t.y === s.y)) floor.traps.push({ ...rng.pick(TRAPS), x: s.x, y: s.y });
  }
  floor.uid = uid;
  return floor;
}

export function spawnMonster(kind, x, y, power, uid, asleep, captain = false) {
  const hp = Math.round(kind.hp * power * (captain ? 1.6 : 1));
  return {
    uid, kind, x, y, hp, maxHp: hp, atk: Math.round(kind.atk * power) + (captain ? 1 : 0), def: kind.def,
    asleep, captain, weapon: null, armour: null, light: null, holds: [], swallowed: [], stunned: 0, wait: 0, target: null, tick: 0,
  };
}

function carveCorridor(tiles, a, b, horizontalFirst) {
  const set = (x, y) => { if (tiles[y][x] === ' ') tiles[y][x] = 'c'; };
  let x = a.cx, y = a.cy;
  const stepX = () => { while (x !== b.cx) { x += Math.sign(b.cx - x); set(x, y); } };
  const stepY = () => { while (y !== b.cy) { y += Math.sign(b.cy - y); set(x, y); } };
  if (horizontalFirst) { stepX(); stepY(); } else { stepY(); stepX(); }
}

function markDoor(tiles, x, y, horizontalEdge) {
  if (tiles[y]?.[x] !== 'c') return;
  // A door stands between two walls, so it reads as a doorway.
  const sides = horizontalEdge ? [tiles[y][x - 1], tiles[y][x + 1]] : [tiles[y - 1]?.[x], tiles[y + 1]?.[x]];
  if (sides.every((t) => t === '#')) tiles[y][x] = '+';
}

export function passable(t) {
  return t === '.' || t === '+' || t === '>' || t === 'c';
}

export function walkDistances(tiles, sx, sy) {
  const d = Array.from({ length: H }, () => Array(W).fill(Infinity));
  d[sy][sx] = 0;
  const q = [[sx, sy]];
  for (let i = 0; i < q.length; i++) {
    const [x, y] = q[i];
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= W || ny >= H || d[ny][nx] !== Infinity || !passable(tiles[ny][nx])) continue;
      d[ny][nx] = d[y][x] + 1;
      q.push([nx, ny]);
    }
  }
  return d;
}

export { KIND_BY_ROOM };

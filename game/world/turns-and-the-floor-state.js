// The run's state and its turn: you act once, then every monster acts once. Nothing moves between
// turns, so a race to a piece of loot can be counted in turns and the count is exact.
import { layFloor, passable, walkDistances, FLOOR_COUNT, W } from '../floors/8-floors-of-9-room-kinds.js';
import { ITEM_BY_ID } from '../loot/24-items-and-what-they-do-in-their-hands.js';
import { dropWhatItTook } from '../loot/what-you-leave-they-wield.js';
import { monsterTurn } from '../monsters/walk-to-the-loot-then-to-you.js';
import { playerSwing } from '../fight/bump-to-strike-hits-land-where-aimed.js';
import { take, smash, useSelected, dropSelected } from '../bag/6-slots-take-smash-or-leave.js';
import { carryDown, placeCaptain } from '../deep/what-they-hold-is-carried-down.js';
import { springTrap } from '../traps/3-traps-that-spring-on-anyone.js';
import { visibleTiles } from '../core/line-of-sight-and-torch-reach.js';

export const BASE_HP = 26;
export const CATCH_BREATH_TURNS = 5;
export const TORCH_REACH = 5;

export class Game {
  constructor(seed) {
    this.seed = seed;
    this.turn = 0;
    this.log = [];
    this.events = [];
    this.over = null;
    this.player = {
      x: 0, y: 0, hp: BASE_HP, weapon: ITEM_BY_ID['bone-knife'], armour: null, light: null,
      bag: [ITEM_BY_ID['mending-draught']], selected: 0, bonusAtk: 0, bonusDef: 0, bonusHp: 0, stunned: 0, ringTick: 0,
    };
    this.stats = { taken: 0, smashed: 0, left: 0, kills: 0, takenByThem: [], usedOnYou: [], carriedDown: [], captains: 0, deepest: 1, kindsSeen: [], floors: [] };
    this.enterFloor(1, { items: [], kind: null });
    this.say('WASD or arrows: step and strike · G take · X smash · 1-6 pick, E use, Q leave it · Enter: the stair', 'warn');
  }

  enterFloor(depth, carried) {
    this.floor = layFloor(depth, this.seed);
    // One row per floor for the end card: how long it took and what happened to its loot.
    this.stats.floors.push({ depth, from: this.turn, taken: 0, smashed: 0, kills: 0, captain: false });
    this.explore = new Set();
    const cap = placeCaptain(this.floor, carried, this.floor.uid++);
    if (cap) { this.stats.captains++; this.floorRow().captain = true; this.say(`A ${cap.kind.name} Captain waits by the stair with what came down: ${cap.carriedDown.join(', ')}`, 'bad'); }
    this.player.x = this.floor.start.x;
    this.player.y = this.floor.start.y;
    this.stats.deepest = Math.max(this.stats.deepest, depth);
    this.refreshSight();
  }

  // ---- what you can do ----
  act(action) {
    if (this.over) return false;
    this.events = [];
    const p = this.player;
    if (p.stunned > 0 && action.type !== 'select') { p.stunned--; this.say('You cannot move'); this.endTurn(1); return true; }
    let turns = 0;
    switch (action.type) {
      case 'move': turns = this.moveOrStrike(action.dx, action.dy); break;
      case 'wait': turns = 1; break;
      case 'take': turns = take(this) ? 1 : 0; break;
      case 'smash': turns = smash(this); break;
      case 'use': turns = useSelected(this) ? 1 : 0; break;
      case 'drop': turns = dropSelected(this) ? 1 : 0; break;
      case 'select': p.selected = Math.max(0, Math.min(action.slot, Math.max(0, p.bag.length - 1))); return false;
      case 'descend': return this.descend();
      default: return false;
    }
    if (turns) this.endTurn(turns);
    return turns > 0;
  }

  moveOrStrike(dx, dy) {
    const p = this.player;
    if (playerSwing(this, dx, dy)) return 1;
    const nx = p.x + dx, ny = p.y + dy;
    if (!this.isOpen(nx, ny) || this.monsterAt(nx, ny)) return 0;
    p.x = nx; p.y = ny;
    const trap = this.floor.traps.find((t) => t.x === nx && t.y === ny && !t.spent);
    if (trap) springTrap(this, trap, p);
    const fi = this.floor.items.find((it) => it.x === nx && it.y === ny);
    if (fi) this.say(`Here lies the ${fi.item.name}: G take · X smash · walk on to leave it`);
    return 1;
  }

  descend() {
    const p = this.player;
    if (p.x !== this.floor.stair.x || p.y !== this.floor.stair.y) { this.say('The stair is elsewhere'); return false; }
    const carried = carryDown(this);
    if (carried.items.length) this.stats.carriedDown.push(...carried.items.map((it) => it.name));
    if (this.floor.depth >= FLOOR_COUNT) { this.over = { won: true, turn: this.turn }; this.say('You climb out of the eighth floor', 'good'); return true; }
    this.enterFloor(this.floor.depth + 1, carried);
    // Each stair down hardens you a little, as each floor hardens them.
    p.bonusHp += 3;
    p.hp = Math.min(this.playerMaxHp(), p.hp + 8);
    this.say(`Floor ${this.floor.depth} of ${FLOOR_COUNT}`, 'warn');
    return true;
  }

  endTurn(n) {
    for (let i = 0; i < n && !this.over; i++) {
      this.turn++;
      this.distCache = new Map();
      this.refreshSight();
      for (const m of this.floor.monsters.slice()) {
        if (m.hp > 0) monsterTurn(this, m);
        if (this.player.hp <= 0) break;
      }
      const p = this.player;
      if (p.bag.some((it) => it.regen) && ++p.ringTick % 6 === 0) p.hp = Math.min(this.playerMaxHp(), p.hp + 1);
      // With nothing in sight you catch your breath: 1 health every few turns.
      if (this.turn % CATCH_BREATH_TURNS === 0 && !this.floor.monsters.some((m) => this.canSee(m.x, m.y))) p.hp = Math.min(this.playerMaxHp(), p.hp + 1);
      if (p.hp <= 0) { p.hp = 0; this.over = { won: false, turn: this.turn }; this.say('You fall', 'bad'); }
    }
    this.distCache = new Map();
    this.refreshSight();
  }

  // ---- numbers ----
  playerAtk() { return 1 + this.player.bonusAtk + (this.player.weapon ? this.player.weapon.atk : 0); }
  playerDef() { return this.player.bonusDef + (this.player.armour ? this.player.armour.def : 0); }
  playerMaxHp() { return BASE_HP + this.player.bonusHp + (this.player.armour ? this.player.armour.hp || 0 : 0); }
  torchReach() { return TORCH_REACH + (this.player.light ? this.player.light.light : 0); }

  // ---- the floor ----
  isOpen(x, y) { return passable(this.floor.tiles[y]?.[x]); }
  monsterAt(x, y) { return this.floor.monsters.find((m) => m.x === x && m.y === y && m.hp > 0) || null; }
  canSee(x, y) { return this.visible.has(y * W + x); }
  explored(x, y) { return this.explore.has(y * W + x); }

  refreshSight() {
    this.visible = visibleTiles(this.floor.tiles, this.player.x, this.player.y, this.torchReach());
    for (const k of this.visible) this.explore.add(k);
    for (const fi of this.floor.items) if (this.visible.has(fi.y * W + fi.x)) fi.seen = true;
    // Each kind you meet shows you its habit, kept in the order you met them.
    for (const m of this.floor.monsters) if (this.visible.has(m.y * W + m.x) && !this.stats.kindsSeen.includes(m.kind.id)) this.stats.kindsSeen.push(m.kind.id);
  }

  distancesFrom(x, y) {
    if (!this.distCache) this.distCache = new Map();
    const key = y * W + x;
    if (!this.distCache.has(key)) this.distCache.set(key, walkDistances(this.floor.tiles, x, y));
    return this.distCache.get(key);
  }

  moveMonster(m, x, y, leap = false) {
    m.x = x; m.y = y;
    if (!leap) {
      const trap = this.floor.traps.find((t) => t.x === x && t.y === y && !t.spent);
      if (trap) springTrap(this, trap, m);
    }
  }

  dropOnFloor(item, x, y, yours) {
    const seen = new Set();
    const q = [[x, y]];
    while (q.length) {
      const [cx, cy] = q.shift();
      const k = cy * W + cx;
      if (seen.has(k)) continue;
      seen.add(k);
      if (this.floor.tiles[cy][cx] === '.' && !this.floor.items.some((it) => it.x === cx && it.y === cy)) {
        this.floor.items.push({ uid: this.floor.uid++, item, x: cx, y: cy, yours });
        if (yours) this.stats.left++;
        return;
      }
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (this.isOpen(cx + dx, cy + dy)) q.push([cx + dx, cy + dy]);
    }
  }

  makeNoise(x, y, r) {
    for (const m of this.floor.monsters) {
      if (Math.abs(m.x - x) + Math.abs(m.y - y) <= r) { m.asleep = false; m.hunting = true; }
    }
  }

  killMonster(m, by) {
    if (!this.floor.monsters.includes(m)) return;
    this.floor.monsters = this.floor.monsters.filter((o) => o !== m);
    dropWhatItTook(this, m);
    this.stats.kills++;
    this.floorRow().kills++;
    this.events.push({ type: 'death', uid: m.uid, x: m.x, y: m.y });
    this.say(`The ${m.kind.name}${m.captain ? ' Captain' : ''} falls${m.swallowed.length ? `; what it swallowed is gone (${m.swallowed.length})` : ''}`, 'good');
  }

  freeBeside(x, y) {
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (this.isOpen(nx, ny) && !this.monsterAt(nx, ny) && !(nx === this.player.x && ny === this.player.y)) return { x: nx, y: ny };
    }
    return null;
  }

  nearestSeenMonster() {
    let best = null;
    for (const m of this.floor.monsters) {
      if (!this.canSee(m.x, m.y)) continue;
      const d = Math.abs(m.x - this.player.x) + Math.abs(m.y - this.player.y);
      if (!best || d < best.d) best = { m, d };
    }
    return best ? best.m : null;
  }

  floorRow() { return this.stats.floors[this.stats.floors.length - 1]; }

  say(text, tone = '') {
    this.log.push({ text, tone, turn: this.turn });
    if (this.log.length > 60) this.log.shift();
  }
}

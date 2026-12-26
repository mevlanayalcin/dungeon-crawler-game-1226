// Prices the choice at a piece of loot in the game's own numbers: what TAKE drops from a full bag and
// who reaches that, what SMASH costs in turns and wakes, and who reaches it if you LEAVE it, in how many
// turns, and what it makes of them.
import { whoWantsIt, monsterAtk, monsterDef } from '../loot/what-you-leave-they-wield.js';
import { BAG_SLOTS, SMASH_TURNS, SMASH_NOISE } from '../bag/6-slots-take-smash-or-leave.js';

export function priceLoot(game, fi) {
  const p = game.player;
  const wanted = whoWantsIt(game, fi);
  const first = wanted[0] || null;
  const full = p.bag.length >= BAG_SLOTS;
  const drops = full ? p.bag[p.selected] : null;
  let dropTo = null;
  if (drops) {
    const fake = { item: drops, x: fi.x, y: fi.y };
    dropTo = whoWantsIt(game, fake)[0] || null;
  }
  const wakes = game.floor.monsters.filter((m) => m.asleep && Math.abs(m.x - p.x) + Math.abs(m.y - p.y) <= SMASH_NOISE).length;
  return {
    item: fi.item,
    take: { full, drops, dropTo: dropTo && { name: dropTo.monster.kind.name, turns: dropTo.turns } },
    smash: { turns: SMASH_TURNS, wakes },
    leave: first && { name: first.monster.kind.name, turns: first.turns, gain: gainFor(first.monster, fi.item) },
    wanters: wanted.length,
  };
}

// What the item would make of that monster, as before → after.
export function gainFor(m, it) {
  const atk = monsterAtk(m), def = monsterDef(m);
  if (m.kind.id === 'rattlebag') return `health ${m.hp} → ${m.hp + 3}`;
  if (it.kind === 'weapon') return `atk ${atk} → ${atk - (m.weapon ? m.weapon.atk : 0) + it.atk}`;
  if (it.kind === 'armour') return `def ${def} → ${def - (m.armour ? m.armour.def : 0) + it.def}`;
  if (it.kind === 'draught') return it.heal ? `heals ${it.heal}` : it.atk ? `atk ${atk} → ${atk + it.atk}` : it.def ? `def ${def} → ${def + it.def}` : `health +${it.hp}`;
  if (it.kind === 'scroll') return `reads it at you: ${it.them.replace('read at you: ', '')}`;
  if (it.light) return `atk ${atk} → ${atk + 2}`;
  if (it.thrown) return `throws it: -${it.thrown} to you`;
  return it.them;
}

// The loot the panel prices: what you stand on, else the nearest piece in sight that a monster is
// walking to (what is at stake), else the nearest piece in sight.
export function lootToPrice(game) {
  const p = game.player;
  const under = game.floor.items.find((fi) => fi.x === p.x && fi.y === p.y);
  if (under) return under;
  const sought = new Set(game.floor.monsters.filter((m) => m.target && !m.asleep).map((m) => m.target));
  let best = null;
  for (const fi of game.floor.items) {
    if (!game.canSee(fi.x, fi.y)) continue;
    const d = Math.abs(fi.x - p.x) + Math.abs(fi.y - p.y) - (sought.has(fi.uid) ? 100 : 0);
    if (!best || d < best.d) best = { fi, d };
  }
  return best ? best.fi : null;
}

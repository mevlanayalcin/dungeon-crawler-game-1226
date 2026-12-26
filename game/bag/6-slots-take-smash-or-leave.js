// Your bag holds 6 things besides what you wear and wield. At each piece of loot you choose:
//   TAKE   it goes in the bag; with the bag full, the slot you picked drops in its place, for them
//   SMASH  2 turns and a noise that wakes the floor near you, and nobody ever has it
//   LEAVE  walk on, and the monster that wants it comes for it
import { springTrap } from '../traps/3-traps-that-spring-on-anyone.js';

export const BAG_SLOTS = 6;
export const SMASH_TURNS = 2;
export const SMASH_NOISE = 6;

export function itemUnderYou(game) {
  const p = game.player;
  return game.floor.items.find((fi) => fi.x === p.x && fi.y === p.y) || null;
}

export function take(game) {
  const fi = itemUnderYou(game);
  if (!fi) { game.say('Nothing here to take'); return false; }
  const p = game.player;
  game.floor.items = game.floor.items.filter((x) => x !== fi);
  if (p.bag.length < BAG_SLOTS) {
    p.bag.push(fi.item);
    p.selected = p.bag.length - 1;
    game.say(`You take the ${fi.item.name}`, 'good');
  } else {
    const out = p.bag[p.selected];
    p.bag[p.selected] = fi.item;
    game.dropOnFloor(out, p.x, p.y, true);
    game.say(`Bag full: you take the ${fi.item.name} and leave the ${out.name} for them`, 'bad');
  }
  game.stats.taken++;
  return true;
}

export function smash(game) {
  const fi = itemUnderYou(game);
  if (!fi) { game.say('Nothing here to smash'); return 0; }
  game.floor.items = game.floor.items.filter((x) => x !== fi);
  game.makeNoise(game.player.x, game.player.y, SMASH_NOISE);
  game.stats.smashed++;
  game.events.push({ type: 'smash', x: fi.x, y: fi.y });
  game.say(`You smash the ${fi.item.name}: nobody will have it (${SMASH_TURNS} turns, loud)`, 'warn');
  return SMASH_TURNS;
}

export function dropSelected(game) {
  const p = game.player;
  const it = p.bag[p.selected];
  if (!it) return false;
  p.bag.splice(p.selected, 1);
  p.selected = Math.max(0, Math.min(p.selected, p.bag.length - 1));
  game.dropOnFloor(it, p.x, p.y, true);
  game.say(`You leave the ${it.name} on the floor`, 'warn');
  return true;
}

// Use the selected slot: wield, wear, drink, read, light or throw it.
export function useSelected(game) {
  const p = game.player;
  const it = p.bag[p.selected];
  if (!it) return false;
  const swapIn = (field) => {
    p.bag.splice(p.selected, 1);
    if (p[field]) p.bag.splice(p.selected, 0, p[field]);
    p[field] = it;
  };
  if (it.kind === 'weapon') { swapIn('weapon'); game.say(`You wield the ${it.name}`, 'good'); }
  else if (it.kind === 'armour') { swapIn('armour'); p.hp = Math.min(game.playerMaxHp(), p.hp + (it.hp || 0)); game.say(`You put on the ${it.name}`, 'good'); }
  else if (it.kind === 'light' && it.light) { swapIn('light'); game.say(`You light the ${it.name}: your torch reaches further`, 'good'); }
  else if (it.kind === 'draught') {
    p.bag.splice(p.selected, 1);
    if (it.heal) p.hp = Math.min(game.playerMaxHp(), p.hp + it.heal);
    if (it.def) p.bonusDef += it.def;
    if (it.atk) p.bonusAtk += it.atk;
    if (it.hp) { p.bonusHp += it.hp; p.hp += it.hp; }
    game.say(`You drink the ${it.name}: ${it.you}`, 'good');
  } else if (it.kind === 'scroll') {
    p.bag.splice(p.selected, 1);
    readScroll(game, it);
  } else if (it.thrown) {
    const foe = game.nearestSeenMonster();
    if (!foe) { game.say('No one in sight to throw it at'); return false; }
    p.bag.splice(p.selected, 1);
    foe.hp -= it.thrown;
    game.events.push({ type: 'blast', x: foe.x, y: foe.y });
    game.say(`You throw the ${it.name} at the ${foe.kind.name}: -${it.thrown}`, 'good');
    if (foe.hp <= 0) game.killMonster(foe, 'You');
  } else {
    game.say(`The ${it.name}: ${it.you}`);
    return false;
  }
  p.selected = Math.max(0, Math.min(p.selected, p.bag.length - 1));
  return true;
}

function readScroll(game, sc) {
  const p = game.player;
  if (sc.spell === 'embers') {
    for (const m of game.floor.monsters.slice()) {
      if (Math.max(Math.abs(m.x - p.x), Math.abs(m.y - p.y)) <= 2) { m.hp -= sc.dmg; if (m.hp <= 0) game.killMonster(m, 'You'); }
    }
    game.events.push({ type: 'blast', x: p.x, y: p.y });
  } else if (sc.spell === 'stillness') {
    for (const m of game.floor.monsters) if (game.canSee(m.x, m.y)) m.stunned = Math.max(m.stunned, sc.turns);
  } else {
    const st = game.floor.stair;
    if (game.explored(st.x, st.y)) { const s = game.freeBeside(st.x, st.y) || st; p.x = s.x; p.y = s.y; }
    else { game.say('You have not seen the stair yet: the scroll fizzles'); return; }
  }
  game.say(`You read the ${sc.name}: ${sc.you}`, 'good');
}

export function stepOnto(game, x, y) {
  const trap = game.floor.traps.find((t) => t.x === x && t.y === y && !t.spent);
  if (trap) springTrap(game, trap, game.player);
}

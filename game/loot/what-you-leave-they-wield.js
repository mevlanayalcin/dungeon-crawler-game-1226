// THE RULE: loot on the floor is not only yours. Seven of the eight monster kinds want loot, each by its own habit (see
// monsters/8-kinds-and-what-each-wants.js); each walks to it and picks it up, and from then on it fights
// you with it: a Cairnback with the Quarry Maul you left attacks at 11, a Shellback in your old Chain
// Shirt shrugs off your knife, a Gnawer drinks the draught you had no room for. Kill it and it drops
// what it took (all but what a Rattlebag swallowed).

export function monsterAtk(m) {
  return m.atk + (m.weapon ? m.weapon.atk : 0) + (m.light && m.light.light ? 2 : 0);
}

export function monsterDef(m) {
  return m.def + (m.armour ? m.armour.def : 0);
}

export function describeHold(m) {
  const held = [m.weapon, m.armour, m.light, ...m.holds].filter(Boolean);
  return held.map((it) => it.name);
}

// Who wants this floor item, and in how many of their turns they would walk to it from where they stand
// (a heavy weapon doubles the turns). Sleepers are listed too; `smells` says it is within the monster's sense:
// the labels show only the awake ones that smell it, the priced choice the nearest of all.
export function whoWantsIt(game, floorItem) {
  const dist = game.distancesFrom(floorItem.x, floorItem.y);
  const out = [];
  for (const m of game.floor.monsters) {
    if (!m.kind.wants(floorItem.item, m)) continue;
    const d = dist[m.y][m.x];
    if (d === Infinity) continue;
    const pace = m.weapon && m.weapon.trait === 'heavy' ? 2 : 1;
    out.push({ monster: m, turns: d * pace, smells: d <= m.kind.sense });
  }
  return out.sort((a, b) => a.turns - b.turns);
}

// The loot a monster walks to: the nearest it wants within its sense that no nearer monster is
// already walking to.
export function chooseLoot(game, m) {
  if (!m.kind.sense) return null;
  let best = null;
  for (const fi of game.floor.items) {
    if (!m.kind.wants(fi.item, m)) continue;
    const d = game.distancesFrom(fi.x, fi.y)[m.y][m.x];
    if (d > m.kind.sense || d === Infinity) continue;
    const rival = game.floor.monsters.find((o) => o !== m && o.target === fi.uid && game.distancesFrom(fi.x, fi.y)[o.y][o.x] < d);
    if (rival) continue;
    if (!best || d < best.d) best = { fi, d };
  }
  return best ? best.fi : null;
}

// The monster stands on the item: it takes it up, and what it is changes.
export function takeUp(game, m, fi) {
  const it = fi.item;
  game.floor.items = game.floor.items.filter((x) => x !== fi);
  m.target = null;
  const before = `atk ${monsterAtk(m)} · def ${monsterDef(m)} · hp ${m.hp}`;
  if (m.kind.id === 'rattlebag') {
    m.swallowed.push(it);
    m.maxHp += 3;
    m.hp += 3;
  } else if (it.kind === 'weapon') {
    if (m.weapon) game.dropOnFloor(m.weapon, m.x, m.y, false);
    m.weapon = it;
  } else if (it.kind === 'armour') {
    if (m.armour) game.dropOnFloor(m.armour, m.x, m.y, false);
    m.armour = it;
    m.maxHp += it.hp || 0;
    m.hp += it.hp || 0;
  } else if (it.kind === 'draught') {
    if (it.heal) m.hp = Math.min(m.maxHp, m.hp + it.heal);
    if (it.def) m.def += it.def;
    if (it.atk) m.atk += it.atk;
    if (it.hp) { m.maxHp += it.hp; m.hp += it.hp; }
  } else if (it.kind === 'light' && it.light) {
    if (m.light) game.dropOnFloor(m.light, m.x, m.y, false);
    m.light = it;
  } else {
    m.holds.push(it);
  }
  const after = `atk ${monsterAtk(m)} · def ${monsterDef(m)} · hp ${m.hp}`;
  const verb = m.kind.id === 'rattlebag' ? 'swallows' : it.kind === 'draught' ? 'drinks' : 'picks up';
  game.stats.takenByThem.push({ item: it.name, by: m.kind.name, yours: fi.yours, seen: !!fi.seen, depth: game.floor.depth });
  game.say(`${m.kind.name} ${verb} the ${it.name}${fi.yours ? ' you left' : ''}: ${before} → ${after}`, 'bad');
  game.events.push({ type: 'pickup', uid: m.uid, item: it.id });
}

// When it dies it drops what it carried, spread on the tiles around it.
export function dropWhatItTook(game, m) {
  for (const it of [m.weapon, m.armour, m.light, ...m.holds].filter(Boolean)) game.dropOnFloor(it, m.x, m.y, false);
  m.weapon = m.armour = m.light = null;
  m.holds = [];
}

export function lootRaceSummary(game) {
  const left = game.stats.takenByThem.filter((t) => t.yours).length;
  return { takenByThem: game.stats.takenByThem.length, ofYours: left };
}


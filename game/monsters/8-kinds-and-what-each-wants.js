// The 8 monster kinds and what each wants (its habit). Seven go for loot: each walks to what it wants when it smells it on
// the floor, and then fights you with it. One kind wants nothing and only hunts, so the rest stand out.

// What the monster already carries in the place this item would take (its hand, its back, its lamp).
export function heldInSlot(m, it) {
  if (it.kind === 'weapon') return m.weapon;
  if (it.kind === 'armour') return m.armour;
  if (it.kind === 'light' && it.light) return m.light;
  return null;
}

export const KINDS = [
  {
    id: 'gnawer', name: 'Gnawer', hp: 6, atk: 2, def: 0, speed: 1, sense: 10, from: 1,
    habit: 'drinks every draught it finds',
    wants: (it) => it.kind === 'draught',
    colour: 0x9a7a52,
  },
  {
    id: 'magpie', name: 'Magpie', hp: 5, atk: 1, def: 0, speed: 1, sense: 14, from: 1,
    habit: 'takes the shiniest thing, then runs',
    wants: (it, m) => it.kind === 'trinket' || (it.value >= 12 && !(heldInSlot(m, it) && heldInSlot(m, it).value >= it.value)),
    colour: 0x3c4a66,
  },
  {
    id: 'cinderhound', name: 'Cinderhound', hp: 7, atk: 3, def: 0, speed: 1, sense: 0, from: 1,
    habit: 'wants nothing but you',
    wants: () => false,
    colour: 0xb2462c,
  },
  {
    id: 'cairnback', name: 'Cairnback', hp: 13, atk: 3, def: 0, speed: 1, sense: 12, from: 2,
    habit: 'wields the heaviest weapon it finds',
    wants: (it, m) => it.kind === 'weapon' && it.atk > (m.weapon ? m.weapon.atk : 0),
    colour: 0x7d8a6a,
  },
  {
    id: 'shellback', name: 'Shellback', hp: 10, atk: 2, def: 1, speed: 1, sense: 10, from: 3,
    habit: 'puts on any armour it finds',
    wants: (it, m) => it.kind === 'armour' && it.def > (m.armour ? m.armour.def : 0),
    colour: 0x4f7f7a,
  },
  {
    id: 'wickwight', name: 'Wickwight', hp: 8, atk: 2, def: 0, speed: 1, sense: 12, from: 4,
    habit: 'carries lamps and throws oil',
    wants: (it, m) => it.kind === 'light' && !(it.light && m.light),
    colour: 0xd8c690,
  },
  {
    id: 'ashmonk', name: 'Ashmonk', hp: 8, atk: 2, def: 1, speed: 1, sense: 12, from: 5,
    habit: 'reads every scroll at you',
    wants: (it) => it.kind === 'scroll',
    colour: 0x6c5a7c,
  },
  {
    id: 'rattlebag', name: 'Rattlebag', hp: 9, atk: 2, def: 0, speed: 1, sense: 9, from: 6,
    habit: 'swallows anything, +3 health each',
    wants: () => true,
    colour: 0x8e6a8a,
  },
];

export const KIND_BY_ID = Object.fromEntries(KINDS.map((k) => [k.id, k]));

export function kindsOnFloor(depth) {
  return KINDS.filter((k) => k.from <= depth);
}

// A monster as it stands on a floor: its kind's numbers scaled by depth, and empty hands.
export function spawnMonster(kind, x, y, power, uid, asleep, captain = false) {
  const hp = Math.round(kind.hp * power * (captain ? 1.6 : 1));
  return {
    uid, kind, x, y, hp, maxHp: hp, atk: Math.round(kind.atk * power) + (captain ? 1 : 0), def: kind.def,
    asleep, captain, weapon: null, armour: null, light: null, holds: [], swallowed: [], stunned: 0, wait: 0, target: null, tick: 0,
  };
}

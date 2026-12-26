// The 24 things that lie on the floor. Each says what it does for you and what it does in a monster's
// hands: every item works for whoever picks it up. Traits are played out in fight/ and loot/.
//   reach  strikes two tiles away in a straight line      cleave  strikes every foe next to the wielder
//   stun   the one struck loses its next turn             pierce  ignores armour
//   drain  the wielder heals 1 on every hit               heavy   the wielder acts every other turn

export const ITEMS = [
  // 8 weapons
  { id: 'bone-knife', name: 'Bone Knife', kind: 'weapon', atk: 2, value: 2, you: 'quick and light', them: 'a Gnawer bites harder' },
  { id: 'hook-sickle', name: 'Hook Sickle', kind: 'weapon', atk: 3, trait: 'drain', value: 6, you: 'heals you 1 a hit', them: 'it heals on you' },
  { id: 'pilgrim-spear', name: 'Pilgrim Spear', kind: 'weapon', atk: 3, trait: 'reach', value: 6, you: 'hits 2 tiles away', them: 'it hits you from 2 tiles' },
  { id: 'rust-cleaver', name: 'Rust Cleaver', kind: 'weapon', atk: 4, trait: 'cleave', value: 7, you: 'hits all beside you', them: 'it hits all beside it' },
  { id: 'bell-flail', name: 'Bell Flail', kind: 'weapon', atk: 4, trait: 'stun', value: 8, you: 'struck foe loses a turn', them: 'you lose a turn when hit' },
  { id: 'needle-tuck', name: 'Needle Tuck', kind: 'weapon', atk: 3, trait: 'pierce', value: 8, you: 'ignores armour', them: 'your armour does nothing' },
  { id: 'ember-glaive', name: 'Ember Glaive', kind: 'weapon', atk: 6, trait: 'reach', value: 14, you: 'atk 6, hits 2 away', them: 'atk 6 from 2 tiles' },
  { id: 'quarry-maul', name: 'Quarry Maul', kind: 'weapon', atk: 8, trait: 'heavy', value: 12, you: 'atk 8, every other turn', them: 'atk 8, every other turn' },
  // 5 armours
  { id: 'hide-vest', name: 'Hide Vest', kind: 'armour', def: 1, value: 3, you: 'def +1', them: 'def +1' },
  { id: 'pot-helm', name: 'Pot Helm', kind: 'armour', def: 1, hp: 4, value: 5, you: 'def +1, health +4', them: 'def +1, health +4' },
  { id: 'chain-shirt', name: 'Chain Shirt', kind: 'armour', def: 2, value: 8, you: 'def +2', them: 'def +2' },
  { id: 'tower-lid', name: 'Tower Lid', kind: 'armour', def: 3, value: 9, you: 'def +3', them: 'def +3' },
  { id: 'ember-mantle', name: 'Ember Mantle', kind: 'armour', def: 2, hp: 6, value: 15, you: 'def +2, health +6', them: 'def +2, health +6' },
  // 4 draughts
  { id: 'mending-draught', name: 'Mending Draught', kind: 'draught', heal: 10, value: 5, you: 'heals 10', them: 'a Gnawer heals 10' },
  { id: 'ironskin-tonic', name: 'Ironskin Tonic', kind: 'draught', def: 1, value: 6, you: 'def +1 for good', them: 'its def +1 for good' },
  { id: 'fury-draught', name: 'Fury Draught', kind: 'draught', atk: 2, value: 6, you: 'atk +2 for good', them: 'its atk +2 for good' },
  { id: 'bloat-draught', name: 'Bloat Draught', kind: 'draught', hp: 8, value: 6, you: 'health +8 for good', them: 'its health +8' },
  // 3 scrolls
  { id: 'scroll-of-embers', name: 'Scroll of Embers', kind: 'scroll', spell: 'embers', dmg: 6, value: 9, you: '6 to all within 2', them: 'read at you: 6 to you' },
  { id: 'scroll-of-stillness', name: 'Scroll of Stillness', kind: 'scroll', spell: 'stillness', turns: 3, value: 8, you: 'foes in sight lose 3 turns', them: 'read at you: you lose 3 turns' },
  { id: 'scroll-of-stepping', name: 'Scroll of Stepping', kind: 'scroll', spell: 'stepping', value: 7, you: 'step to the stairs you have seen', them: 'it steps right beside you' },
  // 2 lights
  { id: 'pitch-lamp', name: 'Pitch Lamp', kind: 'light', light: 3, value: 7, you: 'torch reaches 3 tiles further', them: 'a Wickwight atk +2' },
  { id: 'oil-flask', name: 'Oil Flask', kind: 'light', thrown: 7, value: 6, you: 'throw: 7 to one foe in sight', them: 'thrown at you: 7' },
  // 2 trinkets
  { id: 'gilt-idol', name: 'Gilt Idol', kind: 'trinket', value: 25, you: 'worth 25 at the last stair', them: 'a Magpie runs off with it' },
  { id: 'bone-ring', name: 'Bone Ring', kind: 'trinket', regen: 6, value: 10, you: 'heals 1 every 6 turns', them: 'it heals 1 every 6 turns' },
];

export const ITEM_BY_ID = Object.fromEntries(ITEMS.map((it) => [it.id, it]));
export const ITEM_KINDS = [...new Set(ITEMS.map((it) => it.kind))];

export function describeItem(it) {
  const bits = [];
  if (it.atk && it.kind === 'weapon') bits.push(`atk ${it.atk}`);
  if (it.def && it.kind === 'armour') bits.push(`def ${it.def}`);
  if (it.trait) bits.push(it.trait);
  return bits.length ? `${it.name} (${bits.join(', ')})` : it.name;
}

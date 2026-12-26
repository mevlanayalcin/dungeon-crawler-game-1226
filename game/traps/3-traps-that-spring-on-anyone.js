// 3 trap kinds. A trap springs on whoever steps on it, you or a monster, so a monster walking to the
// loot you left can be walked over a spike plate on purpose. A sprung trap is spent.

export const TRAPS = [
  { id: 'spike-plate', name: 'Spike Plate', dmg: 5, text: '5 to whoever steps on it' },
  { id: 'snare', name: 'Snare', hold: 3, text: 'holds whoever steps on it 3 turns' },
  { id: 'rattle-stone', name: 'Rattle Stone', noise: 9, text: 'wakes everything within 9' },
];

export function springTrap(game, trap, who) {
  if (trap.spent) return;
  trap.spent = true;
  trap.seen = true;
  const name = who === game.player ? 'You' : who.kind.name;
  if (trap.dmg) {
    who.hp -= trap.dmg;
    game.say(`${name} step${who === game.player ? '' : 's'} on a Spike Plate: -${trap.dmg}`, who === game.player ? 'bad' : 'good');
    if (who !== game.player && who.hp <= 0) game.killMonster(who, 'the Spike Plate');
  }
  if (trap.hold) {
    who.stunned = Math.max(who.stunned, trap.hold);
    game.say(`${name} ${who === game.player ? 'are' : 'is'} caught in a Snare for ${trap.hold} turns`, who === game.player ? 'bad' : 'good');
  }
  if (trap.noise) {
    game.makeNoise(trap.x, trap.y, trap.noise);
    game.say('A Rattle Stone clatters: everything near wakes', 'bad');
  }
}

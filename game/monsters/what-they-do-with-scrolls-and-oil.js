// The two kinds that use what they pick up from afar: an Ashmonk reads a scroll at you, a Wickwight
// throws an Oil Flask. Each is spent once used, so smashing or taking the scroll first spares you it.

export function readScrollAtYou(game, m) {
  const i = m.holds.findIndex((it) => it.kind === 'scroll');
  const sc = m.holds.splice(i, 1)[0];
  const p = game.player;
  if (sc.spell === 'embers') {
    p.hp -= sc.dmg;
    game.say(`The Ashmonk reads the ${sc.name} at you: -${sc.dmg}`, 'bad');
    game.events.push({ type: 'blast', x: p.x, y: p.y });
  } else if (sc.spell === 'stillness') {
    p.stunned = Math.max(p.stunned, sc.turns);
    game.say(`The Ashmonk reads the ${sc.name}: you lose ${sc.turns} turns`, 'bad');
  } else {
    const spot = game.freeBeside(p.x, p.y);
    if (spot) game.moveMonster(m, spot.x, spot.y, true);
    game.say(`The Ashmonk reads the ${sc.name} and steps right beside you`, 'bad');
  }
  game.stats.usedOnYou.push(sc.name);
}

export function throwOilAtYou(game, m) {
  const i = m.holds.findIndex((it) => it.thrown);
  const fl = m.holds.splice(i, 1)[0];
  game.player.hp -= fl.thrown;
  game.say(`The Wickwight throws the ${fl.name} at you: -${fl.thrown}`, 'bad');
  game.events.push({ type: 'blast', x: game.player.x, y: game.player.y });
  game.stats.usedOnYou.push(fl.name);
}

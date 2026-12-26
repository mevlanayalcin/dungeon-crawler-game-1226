// A strike lands on the tile it is aimed at: walk into a monster to hit it, or aim two tiles straight
// ahead with a reach weapon. Damage is attack minus armour, at least 1, with no dice, so the numbers on
// screen are the numbers that land. The weapon's trait plays out on the same hit, for you or for them.
import { monsterAtk, monsterDef } from '../loot/what-you-leave-they-wield.js';

export function attackOf(game, who) {
  return who === game.player ? game.playerAtk() : monsterAtk(who);
}

export function defenceOf(game, who) {
  return who === game.player ? game.playerDef() : monsterDef(who);
}

export function weaponOf(game, who) {
  return who === game.player ? game.player.weapon : who.weapon;
}

export function damageOf(game, attacker, defender) {
  const w = weaponOf(game, attacker);
  const def = w && w.trait === 'pierce' ? 0 : defenceOf(game, defender);
  return Math.max(1, attackOf(game, attacker) - def);
}

export function strike(game, attacker, defender) {
  const w = weaponOf(game, attacker);
  const dmg = damageOf(game, attacker, defender);
  defender.hp -= dmg;
  game.events.push({ type: 'hit', from: idOf(game, attacker), to: idOf(game, defender), dmg, x: defender.x, y: defender.y });
  const a = nameOf(game, attacker), d = defender === game.player ? 'you' : nameOf(game, defender).replace('The ', 'the ');
  game.say(`${a} hit${attacker === game.player ? '' : 's'} ${d}${w ? ` with the ${w.name}` : ''}: -${dmg}`, attacker === game.player ? 'good' : 'bad');
  if (w && w.trait === 'drain') attacker.hp = Math.min(maxHpOf(game, attacker), attacker.hp + 1);
  if (w && w.trait === 'stun' && defender.hp > 0) defender.stunned = Math.max(defender.stunned, 1);
  if (defender !== game.player && defender.hp <= 0) game.killMonster(defender, a);
}

// The player's swing: the bumped tile, plus every neighbour with a cleaver, or the tile two ahead
// with a reach weapon when nothing stands in between.
export function playerSwing(game, dx, dy) {
  const p = game.player;
  const w = p.weapon;
  const near = game.monsterAt(p.x + dx, p.y + dy);
  if (near) {
    strike(game, p, near);
    if (w && w.trait === 'cleave') {
      for (const m of game.floor.monsters.slice()) {
        if (m !== near && m.hp > 0 && Math.abs(m.x - p.x) + Math.abs(m.y - p.y) === 1) strike(game, p, m);
      }
    }
    return true;
  }
  if (w && w.trait === 'reach' && game.isOpen(p.x + dx, p.y + dy)) {
    const far = game.monsterAt(p.x + 2 * dx, p.y + 2 * dy);
    if (far) { strike(game, p, far); return true; }
  }
  return false;
}

// A monster strikes you when you stand next to it, or two tiles straight away if it holds a reach weapon.
export function monsterCanStrike(game, m) {
  const p = game.player;
  const dx = p.x - m.x, dy = p.y - m.y;
  const d = Math.abs(dx) + Math.abs(dy);
  if (d === 1) return true;
  if (m.weapon && m.weapon.trait === 'reach' && d === 2 && (dx === 0 || dy === 0)) {
    return game.isOpen(m.x + Math.sign(dx), m.y + Math.sign(dy)) && !game.monsterAt(m.x + Math.sign(dx), m.y + Math.sign(dy));
  }
  return false;
}

function nameOf(game, who) {
  return who === game.player ? 'You' : (who.captain ? `The ${who.kind.name} Captain` : `The ${who.kind.name}`);
}

function idOf(game, who) {
  return who === game.player ? 'player' : who.uid;
}

function maxHpOf(game, who) {
  return who === game.player ? game.playerMaxHp() : who.maxHp;
}

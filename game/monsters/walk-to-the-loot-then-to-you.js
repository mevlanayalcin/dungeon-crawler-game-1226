// One monster's turn. A monster that smells loot it wants walks to it first and picks it up; then it
// comes for you with it. A Magpie with something shiny runs; an Ashmonk reads its scrolls at you; a
// Wickwight throws its oil. Sleepers wake when you come close, or at a noise.
import { chooseLoot, takeUp } from '../loot/what-you-leave-they-wield.js';
import { strike, monsterCanStrike } from '../fight/bump-to-strike-hits-land-where-aimed.js';
import { readScrollAtYou, throwOilAtYou } from './what-they-do-with-scrolls-and-oil.js';

const STEPS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

export function monsterTurn(game, m) {
  const p = game.player;
  m.tick++;
  if (m.stunned > 0) { m.stunned--; return; }
  if (m.weapon && m.weapon.trait === 'heavy' && m.tick % 2 === 0) return;
  if (m.holds.some((it) => it.regen) && m.tick % 6 === 0) m.hp = Math.min(m.maxHp, m.hp + 1);
  const seesYou = game.canSee(m.x, m.y) && Math.abs(m.x - p.x) + Math.abs(m.y - p.y) <= 7;
  if (m.asleep) {
    if (seesYou && Math.abs(m.x - p.x) + Math.abs(m.y - p.y) <= 3) { m.asleep = false; game.say(`The ${m.kind.name} wakes`, 'bad'); }
    return;
  }
  if (seesYou) m.hunting = true;

  if (m.kind.id === 'ashmonk' && seesYou && m.holds.some((it) => it.kind === 'scroll')) { readScrollAtYou(game, m); return; }
  if (m.kind.id === 'wickwight' && seesYou && m.holds.some((it) => it.thrown)) { throwOilAtYou(game, m); return; }
  if (m.kind.id === 'magpie' && m.holds.length && seesYou) { stepAway(game, m); return; }

  if (monsterCanStrike(game, m) && (m.hunting || m.kind.id === 'cinderhound')) { strike(game, m, p); return; }

  const fi = chooseLoot(game, m);
  if (fi) {
    m.target = fi.uid;
    if (fi.x === m.x && fi.y === m.y) { takeUp(game, m, fi); return; }
    stepDown(game, m, game.distancesFrom(fi.x, fi.y));
    return;
  }
  m.target = null;
  if (m.hunting) stepDown(game, m, game.distancesFrom(p.x, p.y));
}

// One tile along the distance map, never onto another monster or onto you.
function stepDown(game, m, dist) {
  let best = null;
  for (const [dx, dy] of STEPS) {
    const nx = m.x + dx, ny = m.y + dy;
    if (!game.isOpen(nx, ny) || game.monsterAt(nx, ny) || (nx === game.player.x && ny === game.player.y)) continue;
    if (dist[ny][nx] < dist[m.y][m.x] && (!best || dist[ny][nx] < best.d)) best = { nx, ny, d: dist[ny][nx] };
  }
  if (best) game.moveMonster(m, best.nx, best.ny);
}

function stepAway(game, m) {
  const dist = game.distancesFrom(game.player.x, game.player.y);
  let best = null;
  for (const [dx, dy] of STEPS) {
    const nx = m.x + dx, ny = m.y + dy;
    if (!game.isOpen(nx, ny) || game.monsterAt(nx, ny) || (nx === game.player.x && ny === game.player.y)) continue;
    if (dist[ny][nx] > dist[m.y][m.x] && (!best || dist[ny][nx] > best.d)) best = { nx, ny, d: dist[ny][nx] };
  }
  if (best) game.moveMonster(m, best.nx, best.ny);
}

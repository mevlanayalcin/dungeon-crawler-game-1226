// Labels drawn over what your torch shows: each monster's name, attack and what it holds (marked when
// it was yours), each piece of loot with who is coming for it and in how many turns, and the numbers
// of every hit where it landed.
import { monsterAtk, monsterDef, whoWantsIt } from '../loot/what-you-leave-they-wield.js';

export class Labels {
  constructor(layer) {
    this.layer = layer;
    this.floaters = [];
  }

  draw(game, view, w, h) {
    const parts = [];
    const p = game.player;
    for (const m of game.floor.monsters) {
      if (!game.canSee(m.x, m.y)) continue;
      const s = view.project(m.x, m.y, m.captain ? 2.3 : 1.85, w, h);
      if (s.behind) continue;
      const held = [m.weapon, m.armour, m.light, ...m.holds].filter(Boolean);
      const yours = new Set(game.stats.takenByThem.filter((t) => t.yours).map((t) => t.item));
      const holds = held.map((it) => `<b class="${yours.has(it.name) ? 'yours' : ''}">${it.name}${yours.has(it.name) ? ' (yours)' : ''}</b>`).join(' ');
      const goal = m.target ? game.floor.items.find((fi) => fi.uid === m.target) : null;
      const steps = goal ? game.distancesFrom(goal.x, goal.y)[m.y][m.x] : 0;
      const state = m.asleep ? 'asleep' : goal ? (steps ? `→ walking to the ${goal.item.name}: ${steps}` : `takes up the ${goal.item.name}`) : m.hunting ? 'hunting you' : '';
      parts.push(`<div class="tag mon${m.captain ? ' cap' : ''}" style="left:${s.x}px;top:${s.y}px">
        <i>${m.kind.name.toUpperCase()}${m.captain ? ' CAPTAIN' : ''}</i> <span>atk ${monsterAtk(m)} · def ${monsterDef(m)} · ${m.hp}/${m.maxHp}</span>
        ${holds ? `<div class="holds">holds ${holds}</div>` : ''}${state ? `<div class="state">${state}</div>` : ''}</div>`);
    }
    for (const fi of game.floor.items) {
      if (!game.canSee(fi.x, fi.y)) continue;
      const s = view.project(fi.x, fi.y, 0.55, w, h);
      if (s.behind) continue;
      const first = whoWantsIt(game, fi).find((x) => x.smells && !x.monster.asleep);
      const near = Math.abs(fi.x - p.x) + Math.abs(fi.y - p.y);
      parts.push(`<div class="tag loot${first ? ' wanted' : ''}${near === 0 ? ' under' : ''}" style="left:${s.x}px;top:${s.y}px">
        ${fi.item.name}${first ? `<em>${first.turns ? `${first.monster.kind.name} in ${first.turns}` : `${first.monster.kind.name} takes it next`}</em>` : ''}</div>`);
    }
    const now = performance.now();
    for (const ev of game.events) {
      if (ev.type === 'hit') this.floaters.push({ x: ev.x, y: ev.y, text: `-${ev.dmg}`, bad: ev.to === 'player', t: now });
    }
    game.events = game.events.filter((e) => e.type !== 'hit');
    this.floaters = this.floaters.filter((f) => now - f.t < 1100);
    for (const f of this.floaters) {
      const s = view.project(f.x, f.y, 1.4 + (now - f.t) / 900, w, h);
      parts.push(`<div class="hitnum${f.bad ? ' bad' : ''}" style="left:${s.x}px;top:${s.y}px">${f.text}</div>`);
    }
    this.layer.innerHTML = parts.join('');
  }

  // Screenshot frames hold the last hits still, so they read on a still image.
  holdHits() {
    const now = performance.now();
    for (const f of this.floaters) f.t = now - 250;
  }
}

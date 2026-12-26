// The panels round the room: the rule, the floor and the turn; the priced choice at the nearest loot
// (TAKE / SMASH / LEAVE, each with its cost in turns and who gains); WHAT THEY HOLD, the monsters of
// this floor carrying loot and what came down from above; your health, attack, defence and the bag.
import { FLOOR_COUNT, ROOM_KINDS } from '../floors/8-floors-of-9-room-kinds.js';
import { KINDS, KIND_BY_ID } from '../monsters/8-kinds-each-wants-its-own-loot.js';
import { ITEMS, describeItem } from '../loot/24-items-and-what-they-do-in-their-hands.js';
import { TRAPS } from '../traps/3-traps-that-spring-on-anyone.js';
import { BAG_SLOTS } from '../bag/6-slots-take-smash-or-leave.js';
import { priceLoot, lootToPrice } from '../choices/every-loot-tile-priced-in-turns.js';
import { monsterAtk, describeHold } from '../loot/what-you-leave-they-wield.js';

export const RULE = 'WHAT YOU LEAVE, THEY WIELD.';
export const RULE_LINE = 'Every monster wants its own kind of loot. It walks to it, picks it up and fights you with it.';

const el = (tag, cls, parent) => { const e = document.createElement(tag); if (cls) e.className = cls; parent.appendChild(e); return e; };

export class Hud {
  constructor(root) {
    this.root = root;
    this.top = el('div', 'rule', root);
    this.top.innerHTML = `<h1>${RULE}</h1><p>${RULE_LINE}</p>`;
    this.title = el('div', 'panel titlebox', root);
    this.mapBox = el('div', 'panel mapbox', root);
    this.mapLabel = el('div', 'maplabel', this.mapBox);
    this.map = el('canvas', 'minimap', this.mapBox);
    this.map.width = 240; this.map.height = 180;
    this.choice = el('div', 'panel choice', root);
    this.held = el('div', 'panel held', root);
    this.habits = el('div', 'panel habits', root);
    this.vitals = el('div', 'panel vitals', root);
    this.bag = el('div', 'panel bag', root);
    this.log = el('div', 'log', root);
    this.strip = el('div', 'strip', root);
    this.end = el('div', 'endcard', root);
    this.end.style.display = 'none';
  }

  setCounts(proof) {
    const n = (v) => v.toLocaleString('en-US');
    this.strip.innerHTML = [
      `<b>${FLOOR_COUNT}</b> FLOORS`, `<b>${ROOM_KINDS.length}</b> ROOM KINDS`, `<b>${KINDS.length}</b> MONSTERS, EACH WANTS ITS OWN LOOT`,
      `<b>${ITEMS.length}</b> ITEMS, WHAT EACH DOES IN THEIR HANDS`, `<b>${TRAPS.length}</b> TRAPS`,
      `<b>${n(proof.stairReached)}/${n(proof.floors)}</b> FLOORS PROVEN`, `<b>${n(proof.races)}</b> LOOT RACES TIMED`,
    ].join(' · ');
  }

  draw(game, minimap, wanted) {
    const p = game.player, f = game.floor;
    const room = f.roomAt[p.y][p.x] >= 0 ? f.rooms[f.roomAt[p.y][p.x]].kind.name : 'Corridor';
    this.title.innerHTML = `<h2>LEAVINGS</h2><div class="big">FLOOR ${f.depth} OF ${FLOOR_COUNT}</div>
      <div class="dim">${room.toUpperCase()} · TURN ${game.turn}</div>
      <div class="dim">${f.monsters.length} MONSTERS · ${f.items.length} LOOT · THEY HIT ×${f.rules.power.toFixed(2)}</div>`;
    const pct = minimap(this.map, game, wanted);
    const roomsSeen = f.rooms.filter((r) => game.explored(r.cx, r.cy)).length;
    this.mapLabel.innerHTML = `<span>EXPLORED ${pct}% · ROOMS ${roomsSeen}/${f.rooms.length} · ${game.explored(f.stair.x, f.stair.y) ? 'STAIR FOUND' : 'STAIR UNSEEN'}</span>`;
    this.drawChoice(game);
    this.drawHeld(game);
    const seen = game.stats.kindsSeen;
    this.habits.innerHTML = `<h3>HABITS YOU HAVE SEEN <span>${seen.length}/${KINDS.length}</span></h3>`
      + seen.slice(-4).reverse().map((id) => `<div class="hrow"><b>${KIND_BY_ID[id].name}</b> ${KIND_BY_ID[id].habit}</div>`).join('');
    const max = game.playerMaxHp();
    this.vitals.innerHTML = `<div class="row"><span class="lab">HEALTH</span><span class="bar"><i style="width:${(100 * p.hp) / max}%"></i></span><b>${p.hp}/${max}</b></div>
      <div class="row"><span class="lab">ATK</span><b>${game.playerAtk()}</b><span class="lab">DEF</span><b>${game.playerDef()}</b><span class="lab">TORCH</span><b>${game.torchReach()}</b></div>
      <div class="row small">WIELD <b>${p.weapon ? describeItem(p.weapon) : 'fists'}</b></div>
      <div class="row small">WEAR <b>${p.armour ? describeItem(p.armour) : 'nothing'}</b>${p.light ? ` · <b>${p.light.name}</b>` : ''}</div>`;
    const slots = [];
    for (let i = 0; i < BAG_SLOTS; i++) {
      const it = p.bag[i];
      slots.push(`<div class="slot${i === p.selected && it ? ' sel' : ''}${it ? ' ' + it.kind : ''}" data-slot="${i}"><span class="k">${i + 1}</span>${it ? `<b>${it.name}</b><small>${it.you}</small>` : '<small>empty</small>'}</div>`);
    }
    this.bag.innerHTML = `<div class="baghead">BAG ${p.bag.length}/${BAG_SLOTS}<span>1-6 pick · E use · Q leave it here</span></div><div class="slots">${slots.join('')}</div>`;
    this.log.innerHTML = game.log.slice(-4).map((l) => `<div class="${l.tone}">${l.text}</div>`).join('');
  }

  drawChoice(game) {
    const fi = lootToPrice(game);
    if (!fi) { this.choice.innerHTML = '<h3>NO LOOT IN SIGHT</h3><div class="dim">Find the next room: every room keeps its own kind of loot.</div>'; return; }
    const c = priceLoot(game, fi);
    const here = fi.x === game.player.x && fi.y === game.player.y;
    const dist = Math.abs(fi.x - game.player.x) + Math.abs(fi.y - game.player.y);
    const take = c.take.full
      ? `bag full → leaves your <b>${c.take.drops.name}</b> ${here ? 'here' : 'there'}${c.take.dropTo ? ` · ${c.take.dropTo.name} ${c.take.dropTo.turns ? `reaches it in ${c.take.dropTo.turns}` : 'takes it next'}` : ''}`
      : `1 turn · bag ${game.player.bag.length + 1}/${BAG_SLOTS}`;
    const smash = `${c.smash.turns} turns · loud: wakes ${c.smash.wakes} asleep near you · nobody has it`;
    const leave = c.leave ? `<b>${c.leave.name}</b> ${c.leave.turns ? `reaches it in ${c.leave.turns} turns` : 'takes it up next turn'} · ${c.leave.gain}` : 'nothing near wants it yet';
    this.choice.innerHTML = `<h3>${here ? 'AT YOUR FEET' : `IN SIGHT · ${dist} STEPS`}</h3><div class="loot">${describeItem(fi.item)}</div>
      <div class="dim">${fi.item.you} · in their hands: ${fi.item.them}</div>
      <div class="opt"><span class="key">G</span><div><b>TAKE</b><small>${take}</small></div></div>
      <div class="opt"><span class="key">X</span><div><b>SMASH</b><small>${smash}</small></div></div>
      <div class="opt${c.leave ? ' risk' : ''}"><span class="key">→</span><div><b>LEAVE IT</b><small>${leave}</small></div></div>`;
  }

  drawHeld(game) {
    const f = game.floor;
    const holders = f.monsters.filter((m) => describeHold(m).length);
    const total = game.stats.takenByThem.filter((t) => t.depth === f.depth).length;
    const yours = game.stats.takenByThem.filter((t) => t.yours).length;
    const rows = holders.slice(0, 5).map((m) => `<div class="hrow"><b>${m.kind.name}${m.captain ? ' Captain' : ''}</b> atk ${monsterAtk(m)}<small>${describeHold(m).join(', ')}</small></div>`);
    const wanting = f.monsters.filter((m) => m.target).length;
    this.held.innerHTML = `<h3>WHAT THEY HOLD <span>${holders.length}/${f.monsters.length}</span></h3>
      ${rows.join('') || '<div class="dim">nobody holds anything yet</div>'}
      <div class="sep"></div>
      <div class="hrow">Walking to loot now <b>${wanting}</b></div>
      <div class="hrow">Picked up on this floor <b>${total}</b> · of yours, all floors <b>${yours}</b></div>
      <div class="hrow">Carried down to you <b>${game.stats.carriedDown.length}</b>${game.stats.captains ? ` · Captains met <b>${game.stats.captains}</b>` : ''}</div>`;
  }

  showEnd(game, proof) {
    const s = game.stats;
    const won = game.over.won;
    const theirs = s.takenByThem.slice(-3).map((t) => `<li>${t.by} took the ${t.item}${t.yours ? ' you left' : ''} · floor ${t.depth}</li>`).join('');
    const rows = s.floors.map((r, i) => {
      const end = i + 1 < s.floors.length ? s.floors[i + 1].from : game.turn;
      const took = s.takenByThem.filter((t) => t.depth === r.depth).length;
      return `<tr><td>${r.depth}</td><td>${end - r.from}</td><td>${r.taken}</td><td>${r.smashed}</td><td>${took}</td><td>${r.kills}</td><td>${r.captain ? 'yes' : ''}</td></tr>`;
    }).join('');
    this.end.style.display = 'block';
    this.end.innerHTML = `<h1>${won ? 'OUT OF THE EIGHTH FLOOR' : `FALLEN ON FLOOR ${game.floor.depth}`}</h1>
      <p>${won ? 'You climbed out with what you kept.' : 'What you left fought you to the end.'} ${game.turn} turns.${won ? ` Worth carried out: <b>${game.player.bag.filter((it) => it.kind === 'trinket').reduce((n, it) => n + it.value, 0)}</b>.` : ''}</p>
      <div class="cols"><div><h3>WHAT YOU DID WITH THE LOOT</h3><ul><li>Taken <b>${s.taken}</b></li><li>Smashed <b>${s.smashed}</b></li><li>Left for them <b>${s.left}</b></li><li>Monsters felled <b>${s.kills}</b></li></ul></div>
      <div><h3>WHAT THEY DID WITH IT</h3><ul><li>Picked up by monsters <b>${s.takenByThem.length}</b>, of it loot you had seen and left <b>${s.takenByThem.filter((t) => t.seen).length}</b></li><li>Used on you <b>${s.usedOnYou.length}</b></li><li>Carried down a floor <b>${s.carriedDown.length}</b></li>${theirs}</ul></div></div>
      <table class="floors"><tr><th>FLOOR</th><th>TURNS</th><th>YOU TOOK</th><th>SMASHED</th><th>THEY TOOK</th><th>FELLED</th><th>CAPTAIN</th></tr>${rows}</table>
      <p class="dim">Proven at start: ${proof.stairReached}/${proof.floors} floors walkable to the stair · ${proof.lootReachable}/${proof.loot} loot reachable · ${proof.races} loot races timed. Press R to go down again.</p>`;
  }
}

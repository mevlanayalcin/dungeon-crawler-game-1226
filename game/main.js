// Wires the game together: proof at start, a run from a seed, the 3D view, the panels, keys and
// mouse, sounds. Each action is one turn of world/turns-and-the-floor-state.js; the frame loop only
// eases the view towards the new turn.
import { Game } from './world/turns-and-the-floor-state.js';
import { DungeonView } from './view/torchlit-room-seen-from-behind.js';
import { Hud } from './hud/health-bag-and-the-priced-choice.js';
import { drawMinimap } from './hud/minimap-of-the-explored-floor.js';
import { Labels } from './hud/labels-over-loot-and-monsters.js';
import { bindInput } from './input/keys-and-mouse.js';
import { soundFor, wakeSound, stairSound } from './sound/struck-stone-and-taken-loot.js';
import { proveFloors } from './proof/every-floor-walked-every-loot-race-timed.js';
import { playPose } from './shots/4-screenshot-poses.js';

const params = new URLSearchParams(location.search);
const canvas = document.getElementById('room');
const hudRoot = document.getElementById('hud');
const proof = proveFloors();
const view = new DungeonView(canvas);
const hud = new Hud(hudRoot);
const labels = new Labels(document.getElementById('labels'));
hud.setCounts(proof);

const shot = params.get('shot');
let game = (shot && playPose(shot)) || new Game(Number(params.get('seed')) || (Date.now() % 100000));

function wantedUids() {
  return new Set(game.floor.monsters.filter((m) => m.target && !m.asleep).map((m) => m.target));
}

function refresh() {
  const wanted = wantedUids();
  view.sync(game, wanted);
  hud.draw(game, drawMinimap, wanted);
  if (game.over) hud.showEnd(game, proof); else hud.end.style.display = 'none';
}

function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  view.resize(w, h);
}
window.addEventListener('resize', resize);
resize();

bindInput(canvas, hudRoot, view, () => game, (a) => {
  wakeSound();
  if (a.type === 'restart') { game = new Game(Date.now() % 100000); view.snap(); refresh(); return; }
  const depth = game.floor.depth;
  game.act(a);
  soundFor(game.events);
  if (game.floor.depth !== depth) { stairSound(); view.snap(); }
  refresh();
});

refresh();
view.snap();
let last = performance.now();
function loop(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  view.frame(dt, now / 1000);
  labels.draw(game, view, window.innerWidth, window.innerHeight);
  requestAnimationFrame(loop);
}
if (shot) {
  // A still frame: render once with everything at rest, then say it is ready.
  view.snap();
  view.frame(0.016, 1.0);
  labels.holdHits();
  labels.draw(game, view, window.innerWidth, window.innerHeight);
  window.__shotReady = true;
} else {
  requestAnimationFrame(loop);
}

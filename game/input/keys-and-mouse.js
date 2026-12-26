// Keyboard and mouse. WASD or arrows step and strike, G takes, X smashes, E uses the picked slot,
// Q leaves it on the floor, 1-6 pick a slot, Space waits, Enter or > takes the stair, R starts again.
// Click a tile next to you to step or strike there; click further to walk one step towards it;
// click a bag slot to pick it, right-click to use it.

const KEYS = {
  ArrowUp: { type: 'move', dx: 0, dy: -1 }, KeyW: { type: 'move', dx: 0, dy: -1 },
  ArrowDown: { type: 'move', dx: 0, dy: 1 }, KeyS: { type: 'move', dx: 0, dy: 1 },
  ArrowLeft: { type: 'move', dx: -1, dy: 0 }, KeyA: { type: 'move', dx: -1, dy: 0 },
  ArrowRight: { type: 'move', dx: 1, dy: 0 }, KeyD: { type: 'move', dx: 1, dy: 0 },
  KeyG: { type: 'take' }, KeyX: { type: 'smash' }, KeyE: { type: 'use' }, KeyQ: { type: 'drop' },
  Space: { type: 'wait' }, Enter: { type: 'descend' }, Period: { type: 'descend' }, KeyR: { type: 'restart' },
};

export function bindInput(target, hudRoot, view, getGame, onAction) {
  window.addEventListener('keydown', (e) => {
    if (/^Digit[1-6]$/.test(e.code)) { onAction({ type: 'select', slot: Number(e.code.slice(5)) - 1 }); return; }
    const a = KEYS[e.code];
    if (!a) return;
    e.preventDefault();
    onAction(a);
  });
  target.addEventListener('mousedown', (e) => {
    const game = getGame();
    const t = view.tileAt(e.clientX, e.clientY, target);
    if (!t || !game) return;
    const p = game.player;
    const dx = t.x - p.x, dy = t.y - p.y;
    if (dx === 0 && dy === 0) { onAction({ type: game.floor.stair.x === p.x && game.floor.stair.y === p.y ? 'descend' : 'take' }); return; }
    if (Math.abs(dx) + Math.abs(dy) === 1) { onAction({ type: 'move', dx, dy }); return; }
    // One step along the shortest walk to the clicked tile.
    const dist = game.distancesFrom(t.x, t.y);
    let best = null;
    for (const [sx, sy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const d = dist[p.y + sy]?.[p.x + sx];
      if (d !== undefined && d < dist[p.y][p.x] && (!best || d < best.d)) best = { sx, sy, d };
    }
    if (best) onAction({ type: 'move', dx: best.sx, dy: best.sy });
  });
  hudRoot.addEventListener('mousedown', (e) => {
    const slot = e.target.closest('[data-slot]');
    if (!slot) return;
    onAction({ type: 'select', slot: Number(slot.dataset.slot) });
    if (e.button === 2) onAction({ type: 'use' });
  });
  hudRoot.addEventListener('contextmenu', (e) => e.preventDefault());
  target.addEventListener('contextmenu', (e) => e.preventDefault());
}

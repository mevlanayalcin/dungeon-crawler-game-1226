// The explored floor, drawn as you have seen it: rooms tinted by kind, doors, the stair once found,
// loot you saw (red when a monster is walking to it), monsters in sight and you.
import { W, H } from '../floors/8-floors-of-9-room-kinds.js';

const hex = (n) => `#${n.toString(16).padStart(6, '0')}`;

export function drawMinimap(canvas, game, wantedUids) {
  const g = canvas.getContext('2d');
  const s = Math.floor(Math.min(canvas.width / W, canvas.height / H));
  const ox = Math.floor((canvas.width - s * W) / 2), oy = Math.floor((canvas.height - s * H) / 2);
  g.fillStyle = '#0b0d0d';
  g.fillRect(0, 0, canvas.width, canvas.height);
  const f = game.floor;
  let known = 0, open = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const t = f.tiles[y][x];
    if (t !== '#' && t !== ' ') open++;
    if (!game.explored(x, y)) continue;
    if (t !== '#' && t !== ' ') known++;
    const r = f.roomAt[y][x];
    if (t === '#') g.fillStyle = '#5c5a52';
    else if (t === '+') g.fillStyle = '#b07a3a';
    else if (t === '>') g.fillStyle = '#40d0c0';
    else if (t === 'o') g.fillStyle = '#4a4840';
    else g.fillStyle = r >= 0 ? hex(f.rooms[r].kind.tint + 0x202020) : '#3a3a34';
    g.globalAlpha = game.canSee(x, y) || t === '#' ? 1 : 0.6;
    g.fillRect(ox + x * s, oy + y * s, s, s);
  }
  g.globalAlpha = 1;
  for (const fi of f.items) {
    if (!game.explored(fi.x, fi.y)) continue;
    g.fillStyle = wantedUids.has(fi.uid) ? '#ff4a2a' : '#ffc850';
    g.fillRect(ox + fi.x * s + 1, oy + fi.y * s + 1, s - 2, s - 2);
  }
  for (const m of f.monsters) {
    if (!game.canSee(m.x, m.y)) continue;
    g.fillStyle = m.captain ? '#ffb43c' : '#e0503a';
    g.beginPath();
    g.arc(ox + (m.x + 0.5) * s, oy + (m.y + 0.5) * s, s * 0.45, 0, Math.PI * 2);
    g.fill();
  }
  g.fillStyle = '#9af0d8';
  g.beginPath();
  g.arc(ox + (game.player.x + 0.5) * s, oy + (game.player.y + 0.5) * s, s * 0.6, 0, Math.PI * 2);
  g.fill();
  return Math.round((100 * known) / Math.max(1, open));
}

// What your torch shows: every tile within its reach that a straight line from you meets before any
// wall or pillar. Seen tiles stay explored on the minimap.

const BLOCKS = new Set(['#', 'o', ' ']);

export function visibleTiles(tiles, px, py, reach) {
  const seen = new Set();
  const H = tiles.length, W = tiles[0].length;
  for (let y = Math.max(0, py - reach); y <= Math.min(H - 1, py + reach); y++) {
    for (let x = Math.max(0, px - reach); x <= Math.min(W - 1, px + reach); x++) {
      if ((x - px) ** 2 + (y - py) ** 2 > reach * reach + reach) continue;
      if (lineIsClear(tiles, px, py, x, y)) seen.add(y * W + x);
    }
  }
  return seen;
}

function lineIsClear(tiles, x0, y0, x1, y1) {
  let dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let err = dx + dy, x = x0, y = y0;
  while (!(x === x1 && y === y1)) {
    if (!(x === x0 && y === y0) && BLOCKS.has(tiles[y][x])) return false;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x += sx; }
    if (e2 <= dx) { err += dx; y += sy; }
  }
  return true;
}

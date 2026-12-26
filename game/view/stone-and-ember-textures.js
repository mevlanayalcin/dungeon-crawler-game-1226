// The dungeon's own surfaces, painted at start on canvases from a fixed seed: verdigris-stained block
// walls, worn flagstones and a soft glow sprite for embers and loot. No image files are loaded.
import * as THREE from '../vendor/three.module.min.js';
import { makeRandom } from '../core/seeded-random.js';

function canvas(size) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  return [c, c.getContext('2d')];
}

function speckle(g, rng, size, n, alpha) {
  for (let i = 0; i < n; i++) {
    const v = rng.int(0, 255);
    g.fillStyle = `rgba(${v},${v},${v},${alpha * rng.next()})`;
    g.fillRect(rng.int(0, size), rng.int(0, size), rng.int(1, 3), rng.int(1, 3));
  }
}

export function wallTexture() {
  const size = 256, rng = makeRandom(11);
  const [c, g] = canvas(size);
  g.fillStyle = '#2b2a26';
  g.fillRect(0, 0, size, size);
  const rows = 6, rh = size / rows;
  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * 40;
    for (let x = -off; x < size; x += rng.int(60, 90)) {
      const w = rng.int(56, 92);
      const l = rng.int(62, 86);
      g.fillStyle = `hsl(${rng.int(30, 48)}, ${rng.int(8, 16)}%, ${l * 0.42}%)`;
      g.fillRect(x + 2, r * rh + 2, w - 4, rh - 4);
      // verdigris run-off down the block faces
      if (rng.chance(0.35)) {
        g.fillStyle = `rgba(70,120,100,${0.15 + rng.next() * 0.2})`;
        g.fillRect(x + rng.int(4, w - 10), r * rh + 2, rng.int(3, 8), rh - 4);
      }
    }
  }
  speckle(g, rng, size, 2600, 0.25);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

export function floorTexture() {
  const size = 256, rng = makeRandom(23);
  const [c, g] = canvas(size);
  g.fillStyle = '#1c1b18';
  g.fillRect(0, 0, size, size);
  const cells = 2, cs = size / cells;
  for (let y = 0; y < cells; y++) for (let x = 0; x < cells; x++) {
    const l = rng.int(56, 78);
    g.fillStyle = `hsl(${rng.int(28, 42)}, 10%, ${l}%)`;
    g.fillRect(x * cs + 3, y * cs + 3, cs - 6, cs - 6);
    g.strokeStyle = 'rgba(0,0,0,0.25)';
    g.beginPath();
    g.moveTo(x * cs + rng.int(10, 60), y * cs + rng.int(10, 60));
    g.lineTo(x * cs + rng.int(60, 120), y * cs + rng.int(60, 120));
    g.stroke();
  }
  speckle(g, rng, size, 3000, 0.3);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function glowTexture() {
  const [c, g] = canvas(64);
  const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(0.35, 'rgba(255,255,255,0.45)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

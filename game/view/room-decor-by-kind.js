// Each room kind furnishes itself so it reads at a glance: racks in the Armoury, bone heaps in the
// Ossuary, barrels in the Larder, lecterns in the Scriptorium, hanging lamps in the Lamp Hall, chests in
// the Vault, rubble in the Collapsed Hall, braziers where you come down and a stair into the dark.
import * as THREE from '../vendor/three.module.min.js';
import { makeRandom } from '../core/seeded-random.js';

const M = (c, e = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, ...e });
const WOOD = M(0x5a3c24), IRON = M(0x55585a, { metalness: 0.6, roughness: 0.4 }), BONE = M(0xd8cdb4), STONE = M(0x6a665c);
const FLAME = new THREE.MeshStandardMaterial({ color: 0xff9030, emissive: 0xff7a20, emissiveIntensity: 2.5 });

function piece(geo, mat, x, y, z, sx = 1, sy = 1, sz = 1) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.scale.set(sx, sy, sz);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

const BOX = new THREE.BoxGeometry(1, 1, 1);
const CYL = new THREE.CylinderGeometry(0.5, 0.5, 1, 12);
const SPH = new THREE.SphereGeometry(0.5, 10, 8);

const FURNISH = {
  braziers: (g, x, z, lights) => {
    g.add(piece(CYL, IRON, x, 0.35, z, 0.36, 0.6, 0.36), piece(SPH, FLAME, x, 0.72, z, 0.3, 0.22, 0.3));
    lights.push([x, z, 0xff8a3a]);
  },
  racks: (g, x, z) => {
    g.add(piece(BOX, WOOD, x, 0.5, z, 0.8, 0.08, 0.2), piece(BOX, WOOD, x, 0.25, z, 0.8, 0.08, 0.2));
    for (let i = -1; i <= 1; i++) g.add(piece(BOX, IRON, x + i * 0.25, 0.55, z, 0.05, 0.8, 0.03));
  },
  bones: (g, x, z, _l, rng) => {
    for (let i = 0; i < 5; i++) g.add(piece(CYL, BONE, x + rng.next() * 0.6 - 0.3, 0.07, z + rng.next() * 0.6 - 0.3, 0.06, 0.4, 0.06));
    g.add(piece(SPH, BONE, x, 0.14, z, 0.24, 0.22, 0.26));
  },
  barrels: (g, x, z) => g.add(piece(CYL, WOOD, x, 0.36, z, 0.52, 0.7, 0.52), piece(CYL, IRON, x, 0.36, z, 0.55, 0.06, 0.55)),
  lecterns: (g, x, z) => g.add(piece(BOX, WOOD, x, 0.45, z, 0.18, 0.9, 0.18), piece(BOX, M(0xe8d8b0), x, 0.92, z, 0.5, 0.06, 0.38)),
  lamps: (g, x, z, lights) => {
    g.add(piece(CYL, IRON, x, 0.6, z, 0.05, 1.2, 0.05), piece(SPH, FLAME, x, 1.25, z, 0.22, 0.26, 0.22));
    lights.push([x, z, 0xffc060]);
  },
  chests: (g, x, z) => g.add(piece(BOX, WOOD, x, 0.25, z, 0.7, 0.45, 0.45), piece(BOX, M(0xc89a3a, { metalness: 0.7 }), x, 0.3, z, 0.74, 0.08, 0.48)),
  rubble: (g, x, z, _l, rng) => { for (let i = 0; i < 4; i++) g.add(piece(BOX, STONE, x + rng.next() * 0.5 - 0.25, 0.1, z + rng.next() * 0.5 - 0.25, 0.3, 0.2, 0.25)); },
  stair: () => {},
};

export function decorFor(floor) {
  const group = new THREE.Group();
  const rng = makeRandom(floor.depth * 977 + 5);
  const items = [];
  const lights = [];
  const track = (obj, x, y) => { obj.userData.tile = [x, y]; group.add(obj); items.push(obj); };
  for (const r of floor.rooms) {
    const fn = FURNISH[r.kind.decor];
    // Furniture stands against the far wall's edge tiles, never in the walking line of a door.
    const spots = [[r.x, r.y], [r.x + r.w - 1, r.y], [r.x + (r.w >> 1) - 2, r.y], [r.x + (r.w >> 1) + 2, r.y]];
    for (const [x, y] of spots) {
      if (floor.tiles[y]?.[x] !== '.' || floor.tiles[y - 1]?.[x] !== '#') continue;
      const g = new THREE.Group();
      const before = lights.length;
      fn(g, x, y - 0.32, lights, rng);
      track(g, x, y);
      for (let i = before; i < lights.length; i++) lights[i].push(x, y);
    }
  }
  // Two sconces on the far wall of every room: a flame that glows without lighting the room, for mood.
  for (const r of floor.rooms) {
    for (const x of [r.x + 1, r.x + r.w - 2]) {
      if (floor.tiles[r.y - 1]?.[x] !== '#') continue;
      const g = new THREE.Group();
      g.add(piece(BOX, IRON, x, 0.95, r.y - 0.46, 0.08, 0.3, 0.12));
      g.add(piece(SPH, FLAME, x, 1.16, r.y - 0.4, 0.14, 0.22, 0.14));
      track(g, x, r.y);
    }
  }
  for (let y = 0; y < floor.tiles.length; y++) for (let x = 0; x < floor.tiles[0].length; x++) {
    const t = floor.tiles[y][x];
    if (t === 'o') track(piece(CYL, STONE, x, 0.7, y, 0.62, 1.4, 0.62), x, y);
    if (t === '+') {
      const g = new THREE.Group();
      const ns = floor.tiles[y - 1]?.[x] === '#';
      g.add(piece(BOX, WOOD, x + (ns ? 0 : 0.42), 0.6, y + (ns ? 0.42 : 0), ns ? 0.12 : 0.9, 1.2, ns ? 0.9 : 0.12));
      g.add(piece(BOX, IRON, x, 1.28, y, ns ? 0.2 : 1, 0.14, ns ? 1 : 0.2));
      track(g, x, y);
    }
    if (t === '>') {
      const g = new THREE.Group();
      for (let i = 0; i < 4; i++) g.add(piece(BOX, STONE, x, 0.02 - i * 0.12, y - 0.3 + i * 0.2, 0.9, 0.1, 0.24));
      g.add(piece(BOX, new THREE.MeshStandardMaterial({ color: 0x0a2a2a, emissive: 0x1a8a7a, emissiveIntensity: 0.8 }), x, -0.5, y + 0.3, 0.9, 0.05, 0.4));
      track(g, x, y);
      lights.push([x, y, 0x40d0c0, x, y]);
    }
  }
  const lamps = lights.slice(0, 6).map(([lx, lz, c, tx, ty]) => {
    const l = new THREE.PointLight(c, 5, 6, 1.6);
    l.position.set(lx, 1.2, lz);
    l.userData.tile = [tx, ty];
    group.add(l);
    return l;
  });
  return {
    group,
    show(known, seen, p) {
      for (const o of items) {
        const [x, y] = o.userData.tile;
        o.visible = known(x, y);
        const near = y > p.y && y - p.y <= 7 && Math.abs(x - p.x) <= 9 && floor.tiles[y][x] === 'o';
        if (floor.tiles[y][x] === 'o') { o.scale.y = near ? 0.25 : 1.4; o.position.y = o.scale.y / 2; }
        // A door frame between you and the camera is cut away like the wall it stands in.
        if (floor.tiles[y][x] === '+' && y > p.y && y - p.y <= 7 && Math.abs(x - p.x) <= 9) o.visible = false;
      }
      for (const l of lamps) l.visible = known(...l.userData.tile);
    },
    flicker(time) {
      lamps.forEach((l, i) => { l.intensity = 5 + Math.sin(time * 9 + i * 2.1) * 0.6; });
    },
  };
}

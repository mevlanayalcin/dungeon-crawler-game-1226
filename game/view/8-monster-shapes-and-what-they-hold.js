// A shape for each of the 8 monster kinds, the player and the 24 items, built from primitives, so a
// monster reads at a glance by its silhouette, and the item it picked up shows in its hand.
import * as THREE from '../vendor/three.module.min.js';

const mat = (c, extra = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, metalness: 0.05, ...extra });
const glowMat = (c) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 2.2 });
const EYE = glowMat(0xffd27a);
const EYE_RED = glowMat(0xff4a2a);

function add(group, geo, material, x, y, z, sx = 1, sy = 1, sz = 1) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z);
  m.scale.set(sx, sy, sz);
  m.castShadow = true;
  group.add(m);
  return m;
}

const SPHERE = new THREE.SphereGeometry(0.5, 16, 12);
const BOX = new THREE.BoxGeometry(1, 1, 1);
const CONE = new THREE.ConeGeometry(0.5, 1, 12);
const CYL = new THREE.CylinderGeometry(0.5, 0.5, 1, 12);

function eyes(g, y, z, spread, m = EYE, s = 0.07) {
  add(g, SPHERE, m, -spread, y, z, s, s, s);
  add(g, SPHERE, m, spread, y, z, s, s, s);
}

const BUILD = {
  gnawer(g, c) {
    add(g, SPHERE, mat(c), 0, 0.25, 0, 0.55, 0.38, 0.75);
    add(g, SPHERE, mat(c), 0, 0.32, 0.38, 0.32, 0.28, 0.34);
    add(g, CONE, mat(0xd9b8a0), -0.12, 0.5, 0.35, 0.1, 0.2, 0.1);
    add(g, CONE, mat(0xd9b8a0), 0.12, 0.5, 0.35, 0.1, 0.2, 0.1);
    add(g, CYL, mat(0xc9a490), 0, 0.15, -0.6, 0.05, 0.6, 0.05).rotation.x = 1.2;
    eyes(g, 0.38, 0.54, 0.09, EYE_RED, 0.06);
  },
  magpie(g, c) {
    add(g, SPHERE, mat(c), 0, 0.55, 0, 0.36, 0.55, 0.36);
    add(g, SPHERE, mat(0xe8e4dc), 0, 0.5, 0.12, 0.24, 0.36, 0.2);
    add(g, SPHERE, mat(c), 0, 0.98, 0.04, 0.26, 0.26, 0.26);
    add(g, CONE, mat(0x1a1a1a), 0, 0.98, 0.26, 0.07, 0.24, 0.07).rotation.x = 1.57;
    add(g, BOX, mat(0x22283a), -0.3, 0.6, -0.05, 0.08, 0.5, 0.4).rotation.z = 0.3;
    add(g, BOX, mat(0x22283a), 0.3, 0.6, -0.05, 0.08, 0.5, 0.4).rotation.z = -0.3;
    eyes(g, 1.02, 0.16, 0.08, EYE, 0.05);
  },
  cinderhound(g, c) {
    add(g, BOX, mat(c, { emissive: 0x501000, emissiveIntensity: 0.6 }), 0, 0.42, 0, 0.36, 0.32, 0.8);
    add(g, BOX, mat(c), 0, 0.6, 0.46, 0.28, 0.26, 0.3);
    for (const [x, z] of [[-0.14, 0.3], [0.14, 0.3], [-0.14, -0.3], [0.14, -0.3]]) add(g, CYL, mat(0x3a1a12), x, 0.15, z, 0.08, 0.3, 0.08);
    add(g, CONE, glowMat(0xff6a1a), 0, 0.68, -0.2, 0.18, 0.4, 0.4);
    eyes(g, 0.66, 0.62, 0.08, EYE_RED, 0.05);
  },
  cairnback(g, c) {
    add(g, SPHERE, mat(c), 0, 0.75, 0, 0.85, 0.95, 0.7);
    add(g, SPHERE, mat(c), 0, 1.18, 0.3, 0.36, 0.32, 0.34);
    for (let i = 0; i < 4; i++) add(g, BOX, mat(0x5a5a50), (i % 2 ? 0.18 : -0.18), 1.05 + i * 0.08, -0.25, 0.3, 0.22, 0.3).rotation.y = i;
    add(g, CYL, mat(c), -0.48, 0.55, 0.1, 0.18, 0.7, 0.18);
    add(g, CYL, mat(c), 0.48, 0.55, 0.1, 0.18, 0.7, 0.18);
    eyes(g, 1.22, 0.6, 0.12, EYE, 0.06);
  },
  shellback(g, c) {
    add(g, SPHERE, mat(c, { metalness: 0.3, roughness: 0.5 }), 0, 0.3, 0, 0.95, 0.5, 0.85);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      add(g, CYL, mat(0x2e4a46), Math.cos(a) * 0.42, 0.1, Math.sin(a) * 0.38, 0.06, 0.3, 0.06).rotation.z = Math.cos(a) * 0.8;
    }
    add(g, SPHERE, mat(0x2e4a46), 0, 0.3, 0.42, 0.3, 0.22, 0.2);
    eyes(g, 0.4, 0.52, 0.1, EYE, 0.06);
  },
  wickwight(g, c) {
    add(g, CONE, mat(c), 0, 0.6, 0, 0.6, 1.2, 0.6);
    add(g, SPHERE, mat(0xb8a878), 0, 1.25, 0, 0.26, 0.3, 0.26);
    add(g, CONE, glowMat(0xffc860), 0, 1.5, 0, 0.1, 0.25, 0.1);
    eyes(g, 1.27, 0.12, 0.07, EYE_RED, 0.04);
  },
  ashmonk(g, c) {
    add(g, CONE, mat(c), 0, 0.65, 0, 0.7, 1.3, 0.7);
    add(g, SPHERE, mat(c), 0, 1.25, 0, 0.36, 0.38, 0.36);
    add(g, SPHERE, mat(0x0c0a10), 0, 1.22, 0.1, 0.24, 0.26, 0.2);
    eyes(g, 1.25, 0.2, 0.06, glowMat(0xb48cff), 0.045);
  },
  rattlebag(g, c) {
    add(g, SPHERE, mat(c), 0, 0.5, 0, 0.9, 0.85, 0.85);
    add(g, BOX, mat(0x241820), 0, 0.5, 0.42, 0.45, 0.08, 0.04);
    add(g, CONE, mat(0x6e4e6a), 0, 1.0, 0, 0.3, 0.3, 0.3);
    eyes(g, 0.7, 0.4, 0.16, EYE, 0.06);
  },
};

export function monsterMesh(m) {
  const g = new THREE.Group();
  BUILD[m.kind.id](g, m.kind.colour);
  g.scale.setScalar(1.15);
  if (m.captain) {
    g.scale.setScalar(1.45);
    const crown = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.035, 8, 16), glowMat(0xffb43c));
    crown.rotation.x = Math.PI / 2;
    crown.position.y = 1.6;
    g.add(crown);
  }
  const hand = new THREE.Group();
  hand.position.set(0.42, 0.55, 0.15);
  hand.name = 'hand';
  g.add(hand);
  return g;
}

// What the monster holds, shown in its hand (weapon) or on it (armour, lamp, the rest strapped on).
export function dressMonster(group, m) {
  const hand = group.getObjectByName('hand');
  hand.clear();
  const held = [m.weapon, m.armour, m.light, ...m.holds].filter(Boolean);
  held.forEach((it, i) => {
    const mesh = itemMesh(it);
    if (it.kind === 'weapon') { mesh.rotation.z = -0.5; mesh.position.set(0, 0.1, 0); }
    else mesh.position.set(-0.84 + 0.0 * i, 0.15 + i * 0.12, 0);
    mesh.scale.multiplyScalar(0.9);
    hand.add(mesh);
  });
}

export function playerMesh() {
  const g = new THREE.Group();
  add(g, CONE, mat(0x2f5a52), 0, 0.55, 0, 0.62, 1.1, 0.62);
  add(g, SPHERE, mat(0xd6b394), 0, 1.18, 0.02, 0.28, 0.3, 0.28);
  add(g, CONE, mat(0x244640), 0, 1.36, -0.02, 0.36, 0.34, 0.36);
  eyes(g, 1.2, 0.14, 0.07, glowMat(0xfff0c0), 0.04);
  const torch = new THREE.Group();
  torch.position.set(-0.36, 0.95, 0.18);
  add(torch, CYL, mat(0x4a3020), 0, 0, 0, 0.05, 0.5, 0.05);
  add(torch, CONE, glowMat(0xff9a3a), 0, 0.33, 0, 0.12, 0.26, 0.12);
  torch.name = 'torch';
  g.add(torch);
  const hand = new THREE.Group();
  hand.position.set(0.4, 0.55, 0.2);
  hand.name = 'hand';
  g.add(hand);
  return g;
}

export function dressPlayer(group, p) {
  const hand = group.getObjectByName('hand');
  hand.clear();
  if (p.weapon) { const w = itemMesh(p.weapon); w.rotation.z = -0.5; hand.add(w); }
}

// Each item kind has a silhouette; value tints it towards gold.
export function itemMesh(it) {
  const g = new THREE.Group();
  const metal = mat(it.value >= 12 ? 0xe0a640 : 0xb8bcc0, { metalness: 0.7, roughness: 0.35 });
  if (it.kind === 'weapon') {
    const len = 0.35 + it.atk * 0.07;
    add(g, BOX, metal, 0, len / 2 + 0.12, 0, 0.07, len, 0.025);
    add(g, BOX, mat(0x4a3020), 0, 0.06, 0, 0.05, 0.18, 0.05);
    add(g, BOX, metal, 0, 0.15, 0, 0.2, 0.04, 0.05);
    if (it.trait === 'heavy') add(g, BOX, metal, 0, len + 0.1, 0, 0.3, 0.2, 0.2);
    if (it.id === 'ember-glaive') add(g, CONE, glowMat(0xff7a2a), 0, len + 0.2, 0, 0.08, 0.2, 0.04);
  } else if (it.kind === 'armour') {
    add(g, CYL, metal, 0, 0.18, 0, 0.36, 0.34, 0.24);
    add(g, SPHERE, metal, 0, 0.38, 0, 0.3, 0.12, 0.2);
  } else if (it.kind === 'draught') {
    const c = { heal: 0xd23a3a, def: 0x6aa0c0, atk: 0xe07a20, hp: 0x8ad060 };
    const key = it.heal ? 'heal' : it.def ? 'def' : it.atk ? 'atk' : 'hp';
    add(g, SPHERE, new THREE.MeshStandardMaterial({ color: c[key], emissive: c[key], emissiveIntensity: 0.7, roughness: 0.2 }), 0, 0.13, 0, 0.24, 0.24, 0.24);
    add(g, CYL, mat(0xd8d0c0), 0, 0.3, 0, 0.07, 0.12, 0.07);
  } else if (it.kind === 'scroll') {
    add(g, CYL, mat(0xe8d8b0), 0, 0.08, 0, 0.14, 0.42, 0.14).rotation.z = Math.PI / 2;
    add(g, CYL, mat(0x8a2a2a), 0, 0.08, 0, 0.16, 0.06, 0.16).rotation.z = Math.PI / 2;
  } else if (it.kind === 'light') {
    add(g, CYL, mat(0x3a3028, { metalness: 0.5 }), 0, 0.15, 0, 0.18, 0.3, 0.18);
    add(g, SPHERE, glowMat(it.light ? 0xffc060 : 0xff8040), 0, 0.2, 0, 0.12, 0.14, 0.12);
  } else {
    add(g, it.id === 'gilt-idol' ? new THREE.OctahedronGeometry(0.5) : new THREE.TorusGeometry(0.4, 0.14, 8, 16),
      mat(0xf0b840, { metalness: 0.9, roughness: 0.25, emissive: 0x402800, emissiveIntensity: 0.6 }), 0, 0.2, 0, 0.32, 0.32, 0.32);
  }
  return g;
}

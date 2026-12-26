// Draws the floor in 3D from above and behind you: your torch is the light that casts the shadows,
// tiles you have seen but no longer see sink into dark, walls between you and the camera are cut low,
// loot glows red when a monster is walking to it, and that monster's route is drawn dashed.
import * as THREE from '../vendor/three.module.min.js';
import { W, H } from '../floors/8-floors-of-9-room-kinds.js';
import { wallTexture, floorTexture, glowTexture } from './stone-and-ember-textures.js';
import { monsterMesh, dressMonster, playerMesh, dressPlayer, itemMesh } from './8-monster-shapes-and-what-they-hold.js';
import { decorFor } from './room-decor-by-kind.js';

const WALL_H = 1.35;

export class DungeonView {
  constructor(canvas) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
    this.renderer.setPixelRatio(1);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.95;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x07090a);
    this.scene.fog = new THREE.Fog(0x07090a, 11, 24);
    this.camera = new THREE.PerspectiveCamera(40, 16 / 10, 0.1, 80);
    this.scene.add(new THREE.HemisphereLight(0x5a7a80, 0x2a1a10, 0.9));
    this.torch = new THREE.PointLight(0xff9a48, 20, 12, 1.3);
    this.torch.castShadow = true;
    this.torch.shadow.mapSize.set(1024, 1024);
    this.torch.shadow.bias = -0.004;
    this.torch.shadow.radius = 3;
    this.scene.add(this.torch);
    // A faint cold fill from the camera's side, so a monster between you and the camera is not a black cut-out.
    this.fill = new THREE.DirectionalLight(0x7a8aa0, 0.7);
    this.scene.add(this.fill, this.fill.target);
    this.tex = { wall: wallTexture(), floor: floorTexture(), glow: glowTexture() };
    this.level = null;
    this.monsters = new Map();
    this.items = new Map();
    this.camPos = null;
  }

  resize(w, h) {
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  buildFloor(floor) {
    if (this.level) { this.scene.remove(this.level); this.level.traverse((o) => o.geometry && o.geometry !== undefined && o.geometry.dispose && o.geometry.dispose()); }
    this.level = new THREE.Group();
    this.scene.add(this.level);
    this.monsters.clear();
    this.items.clear();
    this.floor = floor;
    const floorTiles = [], wallTiles = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const t = floor.tiles[y][x];
      if (t === '#') wallTiles.push([x, y]);
      else if (t !== ' ') floorTiles.push([x, y]);
    }
    const fMat = new THREE.MeshStandardMaterial({ map: this.tex.floor, roughness: 0.92 });
    this.floorMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.1, 1), fMat, floorTiles.length);
    this.floorMesh.receiveShadow = true;
    this.floorTiles = floorTiles;
    const wMat = new THREE.MeshStandardMaterial({ map: this.tex.wall, roughness: 0.88 });
    this.wallMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, WALL_H, 1), wMat, wallTiles.length);
    this.wallMesh.castShadow = true;
    this.wallMesh.receiveShadow = true;
    this.wallTiles = wallTiles;
    this.level.add(this.floorMesh, this.wallMesh);
    const tint = new THREE.Color();
    this.baseColour = floorTiles.map(([x, y]) => {
      const r = floor.roomAt[y][x];
      tint.set(r >= 0 ? floor.rooms[r].kind.tint : 0x3a3a36);
      return tint.clone().lerp(new THREE.Color(0xffffff), 0.12);
    });
    // Pillars, doors, the stair and each room's own furniture.
    this.decor = decorFor(floor);
    this.level.add(this.decor.group);
    this.trapMeshes = floor.traps.map((t) => {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.03, 16),
        new THREE.MeshStandardMaterial({ color: t.id === 'spike-plate' ? 0x6a3a30 : t.id === 'snare' ? 0x6a5a30 : 0x50505a, metalness: 0.5, roughness: 0.6 }));
      m.position.set(t.x, 0.07, t.y);
      m.receiveShadow = true;
      this.level.add(m);
      return { t, m };
    });
    this.routes = new THREE.Group();
    this.level.add(this.routes);
    this.player = playerMesh();
    // The torch is in your hand: you cast no shadow of your own, or the light would sit inside you.
    this.player.traverse((o) => { o.castShadow = false; });
    this.level.add(this.player);
  }

  // Everything that changes in a turn: what you see, what lies where, who holds what.
  sync(game, wantedUids) {
    if (game.floor !== this.floor) this.buildFloor(game.floor);
    const p = game.player;
    const m4 = new THREE.Matrix4(), col = new THREE.Color();
    this.floorTiles.forEach(([x, y], i) => {
      const seen = game.canSee(x, y), known = game.explored(x, y);
      m4.makeTranslation(x, 0, y);
      if (!known) m4.makeScale(0, 0, 0);
      this.floorMesh.setMatrixAt(i, m4);
      col.copy(this.baseColour[i]).multiplyScalar(seen ? 1 : 0.22);
      this.floorMesh.setColorAt(i, col);
    });
    this.wallTiles.forEach(([x, y], i) => {
      const known = game.explored(x, y) || this.nearKnown(game, x, y);
      const cut = y > p.y && y - p.y <= 7 && Math.abs(x - p.x) <= 9;
      const h = cut ? 0.1 : 1;
      m4.makeScale(1, h, 1).setPosition(x, (WALL_H * h) / 2, y);
      if (!known) m4.makeScale(0, 0, 0);
      this.wallMesh.setMatrixAt(i, m4);
      col.set(cut ? 0x1a1816 : game.canSee(x, y) || this.nearSeen(game, x, y) ? 0xffffff : 0x3a3a3a);
      this.wallMesh.setColorAt(i, col);
    });
    for (const im of [this.floorMesh, this.wallMesh]) { im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true; }
    this.decor.show((x, y) => game.explored(x, y), (x, y) => game.canSee(x, y), p);
    for (const { t, m } of this.trapMeshes) m.visible = !t.spent && (game.canSee(t.x, t.y) && Math.abs(t.x - p.x) + Math.abs(t.y - p.y) <= 3 || t.seen);
    for (const { t } of this.trapMeshes) if (!t.spent && game.canSee(t.x, t.y) && Math.abs(t.x - p.x) + Math.abs(t.y - p.y) <= 3) t.seen = true;

    // Loot: a glow under each piece, red when someone wants it and is on the way.
    const live = new Set();
    for (const fi of game.floor.items) {
      live.add(fi.uid);
      let e = this.items.get(fi.uid);
      if (!e) {
        const mesh = itemMesh(fi.item);
        const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.tex.glow, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
        glow.scale.set(1.3, 1.3, 1);
        glow.position.y = 0.12;
        mesh.add(glow);
        mesh.userData.glow = glow;
        this.level.add(mesh);
        e = { mesh };
        this.items.set(fi.uid, e);
      }
      e.mesh.position.set(fi.x, 0.06, fi.y);
      e.mesh.visible = game.canSee(fi.x, fi.y);
      e.mesh.userData.glow.material.color.set(wantedUids.has(fi.uid) ? 0xff3a20 : 0xffc050);
    }
    for (const [uid, e] of this.items) if (!live.has(uid)) { this.level.remove(e.mesh); this.items.delete(uid); }

    // Monsters, dressed in what they took.
    const alive = new Set();
    for (const m of game.floor.monsters) {
      alive.add(m.uid);
      let e = this.monsters.get(m.uid);
      if (!e) {
        e = { mesh: monsterMesh(m), held: '' };
        e.mesh.position.set(m.x, 0.05, m.y);
        this.level.add(e.mesh);
        this.monsters.set(m.uid, e);
      }
      const held = [m.weapon, m.armour, m.light, ...m.holds].filter(Boolean).map((it) => it.id).join();
      if (held !== e.held) { dressMonster(e.mesh, m); e.held = held; }
      e.to = new THREE.Vector3(m.x, 0.05, m.y);
      e.mesh.visible = game.canSee(m.x, m.y);
      e.mesh.rotation.y = Math.atan2(p.x - m.x, p.y - m.y);
      e.asleep = m.asleep;
    }
    for (const [uid, e] of this.monsters) if (!alive.has(uid)) { this.level.remove(e.mesh); this.monsters.delete(uid); }
    // A strike lunges the striker a third of a tile towards where it landed.
    for (const ev of game.events) {
      if (ev.type !== 'hit') continue;
      const who = ev.from === 'player' ? { x: p.x, y: p.y, obj: this.player } : (() => {
        const m = game.floor.monsters.find((o) => o.uid === ev.from);
        const e = this.monsters.get(ev.from);
        return m && e ? { x: m.x, y: m.y, obj: e.mesh } : null;
      })();
      if (who) who.obj.userData.lunge = { dx: Math.sign(ev.x - who.x), dz: Math.sign(ev.y - who.y), t: performance.now() };
    }
    dressPlayer(this.player, p);
    this.player.traverse((o) => { o.castShadow = false; });
    this.playerTo = new THREE.Vector3(p.x, 0.05, p.y);
    this.torch.distance = game.torchReach() + 6;
    this.drawRoutes(game);
  }

  nearKnown(game, x, y) {
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (game.explored(x + dx, y + dy) && game.isOpen(x + dx, y + dy)) return true;
    return false;
  }

  nearSeen(game, x, y) {
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (game.canSee(x + dx, y + dy) && game.isOpen(x + dx, y + dy)) return true;
    return false;
  }

  // The dashed road from each monster you can see to the loot it is walking to.
  drawRoutes(game) {
    this.routes.clear();
    for (const m of game.floor.monsters) {
      if (!m.target) continue;
      const fi = game.floor.items.find((it) => it.uid === m.target);
      if (!fi || !(game.canSee(m.x, m.y) || game.canSee(fi.x, fi.y))) continue;
      const dist = game.distancesFrom(fi.x, fi.y);
      const pts = [new THREE.Vector3(m.x, 0.16, m.y)];
      let x = m.x, y = m.y;
      for (let n = 0; n < 60 && dist[y][x] > 0; n++) {
        let nx = x, ny = y;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if ((dist[y + dy]?.[x + dx] ?? Infinity) < dist[ny][nx]) { nx = x + dx; ny = y + dy; }
        if (nx === x && ny === y) break;
        x = nx; y = ny;
        pts.push(new THREE.Vector3(x, 0.16, y));
      }
      const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineDashedMaterial({ color: 0xff5a3a, dashSize: 0.22, gapSize: 0.16 }));
      line.computeLineDistances();
      this.routes.add(line);
    }
  }

  // Each frame: ease everyone to their tile, flicker the torch, follow you with the camera.
  frame(dt, time) {
    const k = 1 - Math.exp(-dt * 14);
    if (this.playerTo) this.player.position.lerp(this.playerTo, k);
    for (const e of this.monsters.values()) {
      if (e.to) e.mesh.position.lerp(e.to, k);
      e.mesh.position.y = e.asleep ? 0.0 : 0.05 + Math.abs(Math.sin(time * 3 + e.mesh.id)) * 0.04;
    }
    for (const e of this.items.values()) e.mesh.rotation.y = time * 0.8;
    const now = performance.now();
    for (const obj of [this.player, ...[...this.monsters.values()].map((e) => e.mesh)]) {
      const l = obj.userData.lunge;
      if (!l) continue;
      const k2 = (now - l.t) / 220;
      if (k2 >= 1) { obj.userData.lunge = null; continue; }
      const push = Math.sin(Math.PI * k2) * 0.33;
      obj.position.x += l.dx * push * 0.25;
      obj.position.z += l.dz * push * 0.25;
    }
    const pp = this.player.position;
    this.torch.position.set(pp.x - 0.3, 2.3, pp.z + 0.25);
    this.torch.intensity = 20 + Math.sin(time * 13) * 1.2 + Math.sin(time * 7.3) * 1.5;
    const want = new THREE.Vector3(pp.x, 10.5, pp.z + 5.4);
    if (!this.camPos) this.camPos = want.clone();
    this.camPos.lerp(want, 1 - Math.exp(-dt * 5));
    this.camera.position.copy(this.camPos);
    this.fill.position.set(this.camPos.x + 2, this.camPos.y, this.camPos.z + 3);
    this.fill.target.position.set(pp.x, 0, pp.z);
    this.camera.lookAt(this.camPos.x, 0, this.camPos.z - 6.9);
    this.decor.flicker(time);
    this.renderer.render(this.scene, this.camera);
  }

  snap() {
    if (this.playerTo) this.player.position.copy(this.playerTo);
    for (const e of this.monsters.values()) if (e.to) e.mesh.position.copy(e.to);
    this.camPos = null;
  }

  // The floor tile under the mouse: a ray from the camera to the floor plane.
  tileAt(cx, cy, el) {
    const r = el.getBoundingClientRect();
    const ndc = new THREE.Vector2(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
    const ray = new THREE.Raycaster();
    ray.setFromCamera(ndc, this.camera);
    const hit = new THREE.Vector3();
    if (!ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.05), hit)) return null;
    return { x: Math.round(hit.x), y: Math.round(hit.z) };
  }

  // Screen position of a tile at a height, for the labels over it.
  project(x, y, h, w, hgt) {
    const v = new THREE.Vector3(x, h, y).project(this.camera);
    return { x: (v.x * 0.5 + 0.5) * w, y: (-v.y * 0.5 + 0.5) * hgt, behind: v.z > 1 };
  }
}

import * as THREE from 'three';
import { addLandDetail } from './groundDetail';
import { Rng } from '../core/rng';
import { mergeStatic } from './mergeStatic';
import { butterflies } from './ambient';
import { wildflowers, streetLamps } from './flora';
import { addCollider, addCrown, clearColliders, removeColliders } from '../world/colliders';
import { ARENA, CAVE_MOUND, FOREST, MEADOW, VILLAGE, VOLCANO, heightAt, smooth, volcanoHeight } from '../world/terrain';
import { CAMPFIRE, PLACES, SAFE_RADIUS } from '../world/zones';
import { GATE } from '../world/zones';
import { GATE_A_WEST } from '../world/lands';
import { chunkInstanced } from './chunkInstanced';
import { HAMLETS } from '../world/hamlets';

const matCache = new Map<number, THREE.MeshToonMaterial>();
/** Shared materials: same colour, same material. Lets mergeStatic join many meshes into one. */
const mat = (c: number) => { let m = matCache.get(c); if (!m) { m = new THREE.MeshToonMaterial({ color: c }); matCache.set(c, m); } return m; };
const dist = (x: number, z: number, p: { x: number; z: number }) => Math.hypot(x - p.x, z - p.z);
const mix = (a: number[], b: number[], t: number) => a.map((v, i) => v + (b[i] - v) * t);
/** Colours for vertex data must be in linear space, like Three.js does for normal materials. */
const rgb = (c: number) => new THREE.Color(c).toArray().slice(0, 3);

/** Ground colour at a point: grass, forest floor, village dirt, arena sand, volcano rock, lava glow. */
function groundColor(x: number, z: number, h: number): number[] {
  let c = rgb(0x6fcf8a);
  c = mix(c, rgb(0x3fa56a), 1 - smooth(FOREST.r - 25, FOREST.r + 5, dist(x, z, FOREST)));
  c = mix(c, rgb(0xd8b98a), 1 - smooth(SAFE_RADIUS - 14, SAFE_RADIUS - 2, dist(x, z, VILLAGE)));
  c = mix(c, rgb(0xe2c98f), 1 - smooth(ARENA.r - 6, ARENA.r + 4, dist(x, z, ARENA)));
  c = mix(c, rgb(0xb8b0a0), 1 - smooth(8, CAVE_MOUND.r, dist(x, z, CAVE_MOUND)));
  const dv = dist(x, z, VOLCANO);
  c = mix(c, rgb(0x8a7a70), 1 - smooth(VOLCANO.r - 45, VOLCANO.r, dv));
  c = mix(c, rgb(0x5a4a48), smooth(14, 36, h) * (1 - smooth(VOLCANO.r - 20, VOLCANO.r, dv)));
  if (dv < VOLCANO.craterR) c = mix(c, rgb(0xff6a1f), 1 - smooth(2, VOLCANO.craterR - 2, dv));
  const e = Math.hypot(x, z);
  c = mix(c, rgb(0x9a8f86), smooth(383, 418, e));
  return c;
}

function buildTerrain(): THREE.Mesh {
  const size = 920, seg = 153;
  const g = new THREE.PlaneGeometry(size, size, seg, seg).rotateX(-Math.PI / 2);
  const pos = g.getAttribute('position');
  const cols = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const h = heightAt(x, z);
    pos.setY(i, h);
    const c = groundColor(x, z, h);
    cols[i * 3] = c[0]; cols[i * 3 + 1] = c[1]; cols[i * 3 + 2] = c[2];
  }
  g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  g.computeVertexNormals();
  return new THREE.Mesh(g, new THREE.MeshToonMaterial({ vertexColors: true }));
}

function buildSky(): THREE.Mesh {
  const g = new THREE.SphereGeometry(620, 24, 16);
  const pos = g.getAttribute('position');
  const cols = new Float32Array(pos.count * 3);
  const top = rgb(0x6fb4ff), horizon = rgb(0xdff1ff);
  for (let i = 0; i < pos.count; i++) {
    const t = Math.min(1, Math.max(0, pos.getY(i) / 400));
    const c = mix(horizon, top, Math.sqrt(t));
    cols[i * 3] = c[0]; cols[i * 3 + 1] = c[1]; cols[i * 3 + 2] = c[2];
  }
  g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  return new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false }));
}

function hut(x: number, z: number, scale: number, wall: number, roof: number, doorAngle: number): THREE.Group {
  const g = new THREE.Group();
  const w = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.4, 1.8, 12), mat(wall));
  w.position.y = 0.9;
  const r = new THREE.Mesh(new THREE.ConeGeometry(3.1, 2.6, 12), mat(roof));
  r.position.y = 3.0;
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.4, 0.4), mat(0x2b1d14));
  door.position.set(0, 0.8, 2.3);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.7, 6), mat(0xfff3d6));
  tip.position.y = 4.5;
  g.add(w, r, door, tip);
  g.scale.setScalar(scale);
  g.position.set(x, heightAt(x, z), z);
  g.rotation.y = doorAngle;
  addCollider(x, z, 2.8 * scale);
  return g;
}

function campfire(): { group: THREE.Group; update: (t: number) => void; setLit: (v: boolean) => void } {
  const g = new THREE.Group();
  const base = new THREE.Group();
  const stone = mat(0x9aa3b5);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const s = new THREE.Mesh(new THREE.DodecahedronGeometry(0.34), stone);
    s.position.set(Math.cos(a) * 1.3, 0.2, Math.sin(a) * 1.3);
    base.add(s);
  }
  const wood = mat(0x7a4a22);
  for (let i = 0; i < 3; i++) {
    const l = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 1.7, 8), wood);
    l.rotation.z = Math.PI / 2; l.rotation.y = (i / 3) * Math.PI; l.position.y = 0.2;
    base.add(l);
  }
  g.add(mergeStatic(base));
  const flames: THREE.Mesh[] = [];
  [[0xff7a1f, 0.7, 1.6], [0xffc02e, 0.5, 1.2], [0xffe27a, 0.3, 0.8]].forEach(([c, r, h], i) => {
    const f = new THREE.Mesh(new THREE.ConeGeometry(r, h, 8), new THREE.MeshBasicMaterial({ color: c }));
    f.position.y = h / 2 + 0.2; f.userData.base = h; f.userData.i = i;
    flames.push(f); g.add(f);
  });
  g.position.set(CAMPFIRE.x, heightAt(CAMPFIRE.x, CAMPFIRE.z), CAMPFIRE.z);
  addCollider(CAMPFIRE.x, CAMPFIRE.z, 1.5);
  // the fire starts out cold: ashes only, until the story lights it
  const ash = new THREE.Mesh(new THREE.CircleGeometry(1.0, 14).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x3a3330 }));
  ash.position.y = 0.06; g.add(ash);
  const setLit = (v: boolean) => { flames.forEach((f) => { f.visible = v; }); ash.visible = !v; };
  setLit(false);
  return { group: g, setLit, update: (t) => flames.forEach((f) => { const k = 1 + Math.sin(t * 9 + f.userData.i * 2) * 0.12; f.scale.set(1, k, 1); f.position.y = (f.userData.base * k) / 2 + 0.2; }) };
}

function totem(x: number, z: number, h: number): THREE.Group {
  const g = new THREE.Group();
  const cols = [0xe8452c, 0xf5b81b, 0x2f6fed, 0x18a374];
  for (let i = 0; i < 4; i++) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.9), mat(cols[(i + h) % 4]));
    b.position.y = 0.45 + i * 0.92;
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), mat(0xffffff));
    e.position.set(-0.2, b.position.y + 0.1, 0.46);
    const e2 = e.clone(); e2.position.x = 0.2;
    g.add(b, e, e2);
  }
  g.position.set(x, heightAt(x, z), z);
  g.rotation.y = Math.atan2(-x, -z);
  addCollider(x, z, 0.7);
  return g;
}

function bonesRibcage(x: number, z: number, rot: number, s = 1): THREE.Group {
  const g = new THREE.Group();
  const bone = mat(0xf4ecd8);
  const spine = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 9, 8).rotateZ(Math.PI / 2), bone);
  spine.position.y = 2.4;
  g.add(spine);
  for (let i = 0; i < 6; i++) {
    const rib = new THREE.Mesh(new THREE.TorusGeometry(2.2 - Math.abs(i - 2.5) * 0.2, 0.18, 6, 14, Math.PI), bone);
    rib.position.set(-3.5 + i * 1.4, 2.4, 0);
    rib.rotation.y = Math.PI / 2;
    g.add(rib);
  }
  g.scale.setScalar(s); g.rotation.y = rot;
  g.position.set(x, heightAt(x, z), z);
  addCollider(x, z, 1.4 * s);
  return g;
}

export interface LandA { group: THREE.Group; update: (time: number) => void; setFireLit: (v: boolean) => void; setGateOpen: (open: boolean) => void; sky: THREE.Mesh; counts: { trees: number; rocks: number; huts: number } }

/** Builds the whole Land of A and registers the obstacles. */
export function buildLandA(scene: THREE.Scene): LandA {
  clearColliders();
  const group = new THREE.Group();
  const rng = new Rng(777);
  scene.background = new THREE.Color(0xdff1ff);
  scene.fog = new THREE.Fog(0xdff1ff, 90, 420);
  const sky = buildSky();
  group.add(sky, buildTerrain());

  // ----- village -----
  const village = new THREE.Group();
  const wallCols = [0xd9b98a, 0xcfa878, 0xe0c59a], roofCols = [0x8a5a3b, 0x6e4a2e, 0x9a6a45];
  let huts = 0;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.3;
    const x = Math.cos(a) * 21, z = Math.sin(a) * 21;
    // leave room for the shop and chief huts placed below
    if (Math.hypot(x - PLACES.anka.x, z - PLACES.anka.z) < 9 || Math.hypot(x - PLACES.chief.x, z - PLACES.chief.z) < 9) continue;
    village.add(hut(x, z, 1, wallCols[i % 3], roofCols[i % 3], Math.atan2(-x, -z)));
    huts++;
  }
  village.add(hut(-19, -14, 1.5, 0xe0c59a, 0x7a4a22, Math.atan2(19, 14)));   // chief's big hut
  village.add(hut(19, -13, 1.2, 0xd9b98a, 0xb0502f, Math.atan2(-19, 13)));   // Anka's shop hut
  huts += 2;
  const fire = campfire();
  [[-6, 14], [8, -16], [-24, 4], [26, 8]].forEach(([x, z], i) => village.add(totem(x, z, i)));
  group.add(mergeStatic(village), fire.group);

  // ----- trees and rocks (instanced: few draw calls) -----
  const trunkG = new THREE.CylinderGeometry(0.28, 0.4, 2.6, 6).translate(0, 1.3, 0);
  const coneG = new THREE.ConeGeometry(1.7, 4.2, 7).translate(0, 4.2, 0);
  const ballG = new THREE.SphereGeometry(1.9, 8, 6).translate(0, 3.8, 0);
  const rockG = new THREE.DodecahedronGeometry(1, 0);
  const tmp = new THREE.Object3D();
  const spots: { x: number; z: number; s: number; kind: number }[] = [];
  const rocks: { x: number; z: number; s: number }[] = [];
  const place = (x: number, z: number) => {
    if (dist(x, z, VILLAGE) < SAFE_RADIUS - 4) return false;
    if (dist(x, z, ARENA) < ARENA.r + 6) return false;
    if (dist(x, z, MEADOW) < MEADOW.r + 4) return false;
    if (dist(x, z, GATE_A_WEST) < 36) return false;   // keep the way through the west gate clear
    for (const hm of HAMLETS) if (hm.land === 'A' && dist(x, z, hm) < hm.r + 6) return false;   // the second villages
    if (dist(x, z, CAVE_MOUND) < 18) return false;
    if (Math.hypot(x, z) > 405) return false;
    if (heightAt(x, z) > 24) return false;
    return true;
  };
  let guard = 0;
  while (spots.length < 1000 && guard++ < 40000) { // forest
    const a = rng.range(0, Math.PI * 2), r = Math.sqrt(rng.next()) * FOREST.r;
    const x = FOREST.x + Math.cos(a) * r, z = FOREST.z + Math.sin(a) * r;
    if (place(x, z)) spots.push({ x, z, s: rng.range(0.8, 1.5), kind: rng.next() < 0.7 ? 0 : 1 });
  }
  guard = 0;
  const scattered = spots.length + 1100;
  while (spots.length < scattered && guard++ < 20000) { // everywhere else
    const x = rng.range(-410, 410), z = rng.range(-410, 410);
    if (place(x, z)) spots.push({ x, z, s: rng.range(0.7, 1.3), kind: rng.next() < 0.5 ? 0 : 1 });
  }
  guard = 0;
  while (rocks.length < 380 && guard++ < 40000) {
    const x = rng.range(-410, 410), z = rng.range(-410, 410);
    if (place(x, z)) rocks.push({ x, z, s: rng.range(0.6, 2.2) });
  }
  // boulders around the cave mouth
  for (let i = 0; i < 9; i++) { const a = Math.PI + (i - 4) * 0.28; rocks.push({ x: CAVE_MOUND.x + Math.cos(a) * -11 + (i % 2) * 2, z: CAVE_MOUND.z - 22 + Math.sin(a) * -4, s: 1.4 + (i % 3) * 0.5 }); }

  const trunks = new THREE.InstancedMesh(trunkG, mat(0x8a5a2b), spots.length);
  const cones = new THREE.InstancedMesh(coneG, mat(0x2f9e5b), spots.length);
  const balls = new THREE.InstancedMesh(ballG, mat(0x4fb870), spots.length);
  let nc = 0, nb = 0;
  spots.forEach((p, i) => {
    tmp.position.set(p.x, heightAt(p.x, p.z), p.z); tmp.rotation.set(0, i, 0); tmp.scale.setScalar(p.s); tmp.updateMatrix();
    trunks.setMatrixAt(i, tmp.matrix);
    if (p.kind === 0) cones.setMatrixAt(nc++, tmp.matrix); else balls.setMatrixAt(nb++, tmp.matrix);
    addCollider(p.x, p.z, 0.55 * p.s);
    addCrown(p.x, p.z, 1.9 * p.s, 1.6 * p.s, 5.8 * p.s);
  });
  cones.count = nc; balls.count = nb;
  const rockMesh = new THREE.InstancedMesh(rockG, mat(0x9aa3b5), rocks.length);
  rocks.forEach((p, i) => {
    tmp.position.set(p.x, heightAt(p.x, p.z) + p.s * 0.4, p.z); tmp.rotation.set(i, i * 2, 0); tmp.scale.set(p.s, p.s * 0.75, p.s); tmp.updateMatrix();
    rockMesh.setMatrixAt(i, tmp.matrix);
    if (p.s > 1.1) addCollider(p.x, p.z, p.s * 0.85);
  });
  cones.userData.sway = 1; balls.userData.sway = 1;
  butterflies(group, 40, 40, 110, 14); butterflies(group, -100, -40, 90, 10);
  wildflowers(group, 0, 0, 30, 330, 1400, (x, z) => heightAt(x, z) > 0.6 && Math.hypot(x - 0, z - 0) > 40, undefined, 1);
  for (const im of [trunks, cones, balls, rockMesh]) group.add(chunkInstanced(im));

  // ----- cave: rock dome with a dark mouth, facing north -----
  const cave = new THREE.Group();
  const dome = new THREE.Mesh(new THREE.SphereGeometry(14, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat(0x8a8478));
  const mouth = new THREE.Mesh(new THREE.CircleGeometry(5, 18), new THREE.MeshBasicMaterial({ color: 0x120d0a }));
  mouth.scale.y = 1.1; mouth.position.set(0, 5.2, -13.2); mouth.rotation.y = Math.PI;
  const lintel = new THREE.Mesh(new THREE.TorusGeometry(5.3, 0.9, 8, 18, Math.PI), mat(0x6f6a60));
  lintel.position.set(0, 0.2, -13.0); lintel.rotation.y = Math.PI;
  cave.add(dome, mouth, lintel);
  cave.position.set(CAVE_MOUND.x, heightAt(CAVE_MOUND.x, CAVE_MOUND.z - 4) - 4.5, CAVE_MOUND.z - 4);
  addCollider(CAVE_MOUND.x, CAVE_MOUND.z - 4, 11);
  group.add(cave);

  // ----- volcano: lava, smoke, path markers -----
  const lava = new THREE.Mesh(new THREE.CircleGeometry(7, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xff6a1f }));
  lava.position.set(VOLCANO.x, volcanoHeight(0) + 0.15, VOLCANO.z);
  const smoke: THREE.Mesh[] = [];
  for (let i = 0; i < 7; i++) {
    const s = new THREE.Mesh(new THREE.SphereGeometry(3, 8, 6), new THREE.MeshBasicMaterial({ color: 0x6a6460, transparent: true, opacity: 0.55, depthWrite: false }));
    s.userData.i = i; smoke.push(s); group.add(s);
  }
  group.add(lava);
  // a spiral of stone posts marks the climbing path
  const posts = new THREE.Group();
  const postM = mat(0xf5b81b);
  for (let i = 0; i < 26; i++) {
    const t = i / 25, a = Math.PI / 2 + t * Math.PI * 3.2, r = VOLCANO.r - 8 - t * (VOLCANO.r - 8 - VOLCANO.craterR - 3);
    const x = VOLCANO.x + Math.cos(a) * r, z = VOLCANO.z + Math.sin(a) * r;
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.3, 1.8, 6), postM);
    p.position.set(x, heightAt(x, z) + 0.9, z);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 6), mat(0xe8452c)); cap.position.y = 1.0; p.add(cap);
    posts.add(p);
  }
  group.add(mergeStatic(posts));

  // ----- T-Rex arena: ring of rock spikes, bones, a skull -----
  const arenaG = new THREE.Group();
  const spikeM = mat(0x8b8176);
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI * 2;
    if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a)) - 0) < 0.22) continue; // gap = entrance on the east side
    const x = ARENA.x + Math.cos(a) * (ARENA.r + 2), z = ARENA.z + Math.sin(a) * (ARENA.r + 2);
    const s = new THREE.Mesh(new THREE.ConeGeometry(2.2 + (i % 3) * 0.5, 9 + (i % 4) * 2.5, 6), spikeM);
    s.position.set(x, heightAt(x, z) + 4.5, z); s.rotation.y = i;
    arenaG.add(s);
    addCollider(x, z, 1.9);
  }
  arenaG.add(bonesRibcage(ARENA.x - 16, ARENA.z + 14, 0.4, 1), bonesRibcage(ARENA.x + 10, ARENA.z - 20, -0.8, 0.8));
  const skull = new THREE.Group();
  const bone = mat(0xf4ecd8);
  const cranium = new THREE.Mesh(new THREE.SphereGeometry(1.6, 12, 8), bone); cranium.scale.set(1, 0.8, 1.5); cranium.position.y = 1.4;
  const jaw = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.5, 2.4), bone); jaw.position.set(0, 0.6, 1.6);
  [-0.6, 0.6].forEach((k) => { const eye = new THREE.Mesh(new THREE.SphereGeometry(0.4, 8, 6), mat(0x1f2433)); eye.position.set(k, 1.8, 1.3); skull.add(eye); });
  skull.add(cranium, jaw);
  skull.position.set(ARENA.x - 4, heightAt(ARENA.x - 4, ARENA.z + 30), ARENA.z + 30); skull.rotation.y = 2.4;
  addCollider(ARENA.x - 4, ARENA.z + 30, 1.8);
  arenaG.add(skull);
  group.add(mergeStatic(arenaG));

  // ----- the sealed stone gate at the east edge: "More lands soon!" -----
  const gate = new THREE.Group();
  const stone = mat(0x8b8176), stoneDk = mat(0x6f6a60), wood = mat(0x8a5a2b);
  [-4.2, 4.2].forEach((x) => { const pil = new THREE.Mesh(new THREE.BoxGeometry(2.4, 9, 2.4), stone); pil.position.set(x, 4.5, 0); gate.add(pil); const cap = new THREE.Mesh(new THREE.BoxGeometry(3, 0.8, 3), stoneDk); cap.position.set(x, 9.3, 0); gate.add(cap); });
  const gateTop = new THREE.Mesh(new THREE.BoxGeometry(11.5, 1.6, 2.2), stone); gateTop.position.set(0, 8.6, 0); gate.add(gateTop);
  for (let i = 0; i < 5; i++) { const slab = new THREE.Mesh(new THREE.BoxGeometry(1.7, 7.6 - (i % 2) * 0.4, 1.2), i % 2 ? stoneDk : stone); slab.position.set(-3.4 + i * 1.7, 3.8, 0); slab.userData.keep = true; gate.add(slab); }
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.2, 2.6, 6), wood); post.position.set(0, 1.3, 4.5); gate.add(post);
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256;
  const g2 = cv.getContext('2d')!;
  g2.fillStyle = '#c9985a'; g2.fillRect(0, 0, 512, 256);
  g2.strokeStyle = '#5e3b25'; g2.lineWidth = 14; g2.strokeRect(7, 7, 498, 242);
  g2.fillStyle = '#2b1d14'; g2.textAlign = 'center'; g2.textBaseline = 'middle';
  g2.font = '900 62px "Lilita One", system-ui, sans-serif'; g2.fillText('Sealed gate', 256, 78); g2.fillText('Win the letter A', 256, 150);
  g2.font = '900 34px "Lilita One", system-ui, sans-serif'; g2.fillStyle = '#c23a2b'; g2.fillText('More lands soon!', 256, 218);
  const board = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.1, 0.2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv) }));
  board.position.set(0, 3.3, 4.6); board.userData.keep = true; gate.add(board);
  gate.position.set(GATE.x, heightAt(GATE.x, GATE.z), GATE.z);
  gate.rotation.y = Math.atan2(-GATE.x, -GATE.z); // the front faces the valley
  const gateMerged = mergeStatic(gate); // merged in the gate's own space, so it keeps the gate's place and turn
  gateMerged.position.copy(gate.position); gateMerged.rotation.copy(gate.rotation);
  group.add(gateMerged);
  // the sign changes when the gate opens: "To the Land of C"
  const cv2 = document.createElement('canvas'); cv2.width = 512; cv2.height = 256;
  const g3 = cv2.getContext('2d')!;
  g3.fillStyle = '#f0e2c0'; g3.fillRect(0, 0, 512, 256);
  g3.strokeStyle = '#a2362b'; g3.lineWidth = 14; g3.strokeRect(7, 7, 498, 242);
  g3.fillStyle = '#2b1d14'; g3.textAlign = 'center'; g3.textBaseline = 'middle';
  g3.font = '900 70px "Lilita One", system-ui, sans-serif'; g3.fillText('Land of C', 256, 88); g3.fillText('this way!', 256, 164);
  g3.font = '900 34px "Lilita One", system-ui, sans-serif'; g3.fillStyle = '#a2362b'; g3.fillText('walk through the gate', 256, 224);
  const openTex = new THREE.CanvasTexture(cv2);
  const kept: THREE.Mesh[] = [];
  gateMerged.children.forEach((c) => { if (c.userData.keep) kept.push(c as THREE.Mesh); });
  const slabMeshes = kept.filter((m) => !(m.material as THREE.Material & { map?: unknown }).map);
  const boardMesh = kept.find((m) => (m.material as THREE.MeshBasicMaterial).map)!;
  const portal = new THREE.Mesh(new THREE.PlaneGeometry(7.4, 8), new THREE.MeshBasicMaterial({ color: 0xffd23a, transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false }));
  portal.position.set(0, 4.2, 0); portal.visible = false;
  gateMerged.add(portal);
  const closedTex = (boardMesh.material as THREE.MeshBasicMaterial).map;
  let gateOpen = false;
  const setGateOpen = (open: boolean) => {
    if (open === gateOpen) return;
    gateOpen = open;
    slabMeshes.forEach((m) => { m.visible = !open; });
    portal.visible = open;
    (boardMesh.material as THREE.MeshBasicMaterial).map = open ? openTex : closedTex;
    (boardMesh.material as THREE.MeshBasicMaterial).needsUpdate = true;
    if (open) removeColliders('gateWall');
  };
  // obstacles: a wall across the gap, and the sign post
  const fx = Math.cos(gate.rotation.y), fz = -Math.sin(gate.rotation.y);
  [-5, -3, -1, 1, 3, 5].forEach((o) => addCollider(GATE.x + fx * o, GATE.z + fz * o, 1.4, 'gateWall'));
  addCollider(GATE.x + Math.sin(gate.rotation.y) * 4.5, GATE.z + Math.cos(gate.rotation.y) * 4.5, 0.5);

  // ----- distant mountains and clouds -----
  const mountains = new THREE.Group();
  const rockMtn = mat(0x8f8a9c), snow = mat(0xffffff);
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2, r = 473 + (i % 3) * 25, h = 60 + (i * 37 % 50);
    const m = new THREE.Mesh(new THREE.ConeGeometry(55, h, 6), rockMtn);
    m.position.set(Math.cos(a) * r, h / 2 - 5, Math.sin(a) * r);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(18, h * 0.3, 6), snow); cap.position.y = h * 0.37; m.add(cap);
    mountains.add(m);
  }
  group.add(mergeStatic(mountains));
  const cloudM = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false });
  const clouds: THREE.Mesh[] = [];
  for (let i = 0; i < 12; i++) {
    const c = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), cloudM);
    c.scale.set(rng.range(25, 45), rng.range(7, 11), rng.range(12, 20));
    c.position.set(rng.range(-380, 380), rng.range(110, 170), rng.range(-380, 380));
    clouds.push(c); group.add(c);
  }

  addLandDetail(group, 'A');
  scene.add(group);
  return {
    group,
    setFireLit: fire.setLit,
    setGateOpen,
    sky,
    counts: { trees: spots.length, rocks: rocks.length, huts },
    update: (t: number) => {
      fire.update(t);
      smoke.forEach((s) => {
        const k = ((t * 0.12 + s.userData.i / 7) % 1);
        s.position.set(VOLCANO.x + Math.sin(s.userData.i * 2 + t * 0.2) * 3, volcanoHeight(0) + 4 + k * 40, VOLCANO.z);
        s.scale.setScalar(0.6 + k * 1.8);
        (s.material as THREE.MeshBasicMaterial).opacity = 0.55 * (1 - k);
      });
      clouds.forEach((c, i) => { c.position.x += 0.01 * (1 + (i % 3)); if (c.position.x > 400) c.position.x = -400; });
    },
  };
}

import * as THREE from 'three';
import { addLandDetail } from './groundDetail';
import { mergeStatic } from './mergeStatic';
import { buildLetter, type Font } from './letterMesh';
import { Rng } from '../core/rng';
import { butterflies } from './ambient';
import { wildflowers, streetLamps } from './flora';
import { addCollider, addCrown, removeColliders } from '../world/colliders';
import { chunkInstanced } from './chunkInstanced';
import { HAMLETS } from '../world/hamlets';
import { SIDE } from '../world/sidePlaces';
import { BANDIT_CAMP, COLOSSEUM, FORUM, WOLF_HILLS, heightAt, smooth } from '../world/terrain';
import { GATE_C, GATE_C_EAST, LAND_C_CENTER } from '../world/lands';

const matCache = new Map<number, THREE.MeshToonMaterial>();
/** Shared materials: same colour, same material. Lets mergeStatic join many meshes into one. */
const mat = (c: number) => { let m = matCache.get(c); if (!m) { m = new THREE.MeshToonMaterial({ color: c }); matCache.set(c, m); } return m; };
const dist = (x: number, z: number, p: { x: number; z: number }) => Math.hypot(x - p.x, z - p.z);
const mix = (a: number[], b: number[], t: number) => a.map((v, i) => v + (b[i] - v) * t);
const rgb = (c: number) => new THREE.Color(c).toArray().slice(0, 3);

// ----- roads -----
type Pt = [number, number];
const PAVED_ROADS: Pt[][] = [
  [[FORUM.x - 45, FORUM.z], [GATE_C.x + 6, GATE_C.z]],                      // forum to the gate in the west
  [[FORUM.x, FORUM.z - 50], [COLOSSEUM.x, COLOSSEUM.z + 44]],               // forum to the Colosseum entrance in the north
  [[FORUM.x + 50, FORUM.z], [GATE_C_EAST.x - 6, GATE_C_EAST.z]],            // forum to the gate in the east (to the Land of Z)
];
const DIRT_ROADS: Pt[][] = [
  [[FORUM.x + 55, FORUM.z], [FORUM.x + 100, FORUM.z + 60], [BANDIT_CAMP.x - 20, BANDIT_CAMP.z - 8]],   // east to the bandit camp
  [[FORUM.x - 45, FORUM.z + 22], [FORUM.x - 110, FORUM.z + 70], [WOLF_HILLS.x + 20, WOLF_HILLS.z - 10]], // south-west into the wolf hills
];
function segDist(px: number, pz: number, a: Pt, b: Pt) {
  const dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz;
  const t = l2 ? Math.max(0, Math.min(1, ((px - a[0]) * dx + (pz - a[1]) * dz) / l2)) : 0;
  return Math.hypot(px - (a[0] + t * dx), pz - (a[1] + t * dz));
}
function nearestRoad(x: number, z: number, roads: Pt[][]) {
  let best = Infinity;
  for (const r of roads) for (let i = 0; i < r.length - 1; i++) best = Math.min(best, segDist(x, z, r[i], r[i + 1]));
  return best;
}
/** Distance to the nearest road of any kind (for keeping trees off the roads). */
export function roadDistance(x: number, z: number) { return Math.min(nearestRoad(x, z, PAVED_ROADS), nearestRoad(x, z, DIRT_ROADS)); }

/** Ground colours of the Roman land: dry grass, hills, paved forum, roads, arena sand, camp dirt, rocky edge. */
function groundColor(x: number, z: number): number[] {
  let c = rgb(0x9ccb6a);
  c = mix(c, rgb(0x7aa85a), 1 - smooth(WOLF_HILLS.r - 40, WOLF_HILLS.r, dist(x, z, WOLF_HILLS)));
  c = mix(c, rgb(0xc8a878), 1 - smooth(2.5, 4, nearestRoad(x, z, DIRT_ROADS)));
  c = mix(c, rgb(0xc9bd9f), 1 - smooth(4, 5.5, nearestRoad(x, z, PAVED_ROADS)));
  c = mix(c, rgb(0xd8cdb4), 1 - smooth(FORUM.r - 8, FORUM.r + 4, dist(x, z, FORUM)));
  c = mix(c, rgb(0xe8d09a), 1 - smooth(COLOSSEUM.r - 14, COLOSSEUM.r - 6, dist(x, z, COLOSSEUM)));
  c = mix(c, rgb(0xc8a878), 1 - smooth(BANDIT_CAMP.r - 6, BANDIT_CAMP.r + 4, dist(x, z, BANDIT_CAMP)));
  c = mix(c, rgb(0xd8cdb4), 1 - smooth(8, 18, dist(x, z, GATE_C)));
  c = mix(c, rgb(0xd8cdb4), 1 - smooth(8, 18, dist(x, z, GATE_C_EAST)));
  const e = Math.hypot(x - LAND_C_CENTER.x, z - LAND_C_CENTER.z);
  c = mix(c, rgb(0xa89a8a), smooth(354, 384, e));
  return c;
}

function buildTerrain(): THREE.Mesh {
  const size = 800, seg = 134;
  const g = new THREE.PlaneGeometry(size, size, seg, seg).rotateX(-Math.PI / 2).translate(LAND_C_CENTER.x, 0, LAND_C_CENTER.z);
  const pos = g.getAttribute('position');
  const cols = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    pos.setY(i, heightAt(x, z));
    const c = groundColor(x, z);
    cols[i * 3] = c[0]; cols[i * 3 + 1] = c[1]; cols[i * 3 + 2] = c[2];
  }
  g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  g.computeVertexNormals();
  return new THREE.Mesh(g, new THREE.MeshToonMaterial({ vertexColors: true }));
}

const marble = () => mat(0xf0e8d8), marbleDk = () => mat(0xcfc4ac), gold = () => mat(0xe2b23a), redTile = () => mat(0xc0452f);

function column(x: number, z: number, h = 6, r = 0.55): THREE.Group {
  const g = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.85, r, h, 8), marble()); shaft.position.y = h / 2 + 0.3;
  const base = new THREE.Mesh(new THREE.BoxGeometry(r * 2.8, 0.3, r * 2.8), marbleDk()); base.position.y = 0.15;
  const cap = new THREE.Mesh(new THREE.BoxGeometry(r * 2.8, 0.35, r * 2.8), marbleDk()); cap.position.y = h + 0.5;
  g.add(shaft, base, cap);
  g.position.set(x, heightAt(x, z), z);
  return g;
}

/** Triangle roof (pediment) of a temple or hall: width along x, apex up, depth along z. */
function pediment(width: number, height: number, depth: number, material: THREE.Material): THREE.Mesh {
  const s = new THREE.Shape(); s.moveTo(-width / 2, 0); s.lineTo(width / 2, 0); s.lineTo(0, height); s.closePath();
  const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false }), material);
  m.geometry.translate(0, 0, -depth / 2);
  return m;
}

function house(x: number, z: number, faceX: number, faceZ: number, wall: number, porch: boolean): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(5.4, 3.4, 5.4), mat(wall)); body.position.y = 1.7;
  const roof = new THREE.Mesh(new THREE.ConeGeometry(4.6, 2.2, 4), redTile()); roof.position.y = 4.5; roof.rotation.y = Math.PI / 4;
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.2, 2, 0.25), mat(0x4a3322)); door.position.set(0, 1, 2.72);
  const win = (wx: number) => { const w = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.25), mat(0x3a4a6a)); w.position.set(wx, 2.2, 2.72); return w; };
  g.add(body, roof, door, win(-1.7), win(1.7));
  if (porch) [-1.6, 1.6].forEach((cx) => { const c = column(cx, 3.6, 3.2, 0.3); g.add(c); const lintel = new THREE.Mesh(new THREE.BoxGeometry(4, 0.4, 1.2), marbleDk()); lintel.position.set(0, 3.6, 3.6); g.add(lintel); });
  g.position.set(x, heightAt(x, z), z);
  g.rotation.y = Math.atan2(faceX - x, faceZ - z);
  addCollider(x, z, 3.6);
  return g;
}

function barrel(x: number, z: number): THREE.Mesh {
  const b = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 1.1, 8), mat(0x8a5a2b));
  b.position.set(x, heightAt(x, z) + 0.55, z); addCollider(x, z, 0.8); return b;
}
function crate(x: number, z: number, s = 1): THREE.Mesh {
  const b = new THREE.Mesh(new THREE.BoxGeometry(1.2 * s, 1.2 * s, 1.2 * s), mat(0xa07a45));
  b.position.set(x, heightAt(x, z) + 0.6 * s, z); b.rotation.y = x; addCollider(x, z, 0.95 * s); return b;
}

export interface LandC {
  group: THREE.Group;
  /** The east gate (to the Land of Z) opens when the letter C is won. */
  setEastGateOpen: (open: boolean) => void;
  update: (time: number) => void;
  counts: { buildings: number; trees: number; bays: number; crowd: number };
  /** Places that the quest and the people use. */
  anchors: { colosseumEntrance: { x: number; z: number }; campCenter: { x: number; z: number }; statue: { x: number; z: number } };
}

/** The Land of C: Roman town, Colosseum, aqueduct, bandit camp, roads, olive and cypress trees. */
export function buildLandC(scene: THREE.Scene, font?: Font): LandC {
  const group = new THREE.Group();
  const rng = new Rng(4242);
  group.add(buildTerrain());
  const fixed = new THREE.Group();   // everything here is merged into a few big meshes
  let buildings = 0;

  // ----- the gate back to the Land of A: always open, with a golden glow between the pillars -----
  const gate = new THREE.Group();
  [-4.2, 4.2].forEach((x) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.3, 9, 12), marble()); col.position.set(x, 4.5, 0); gate.add(col);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(3, 0.8, 3), marbleDk()); cap.position.set(x, 9.4, 0); gate.add(cap);
    const base = new THREE.Mesh(new THREE.BoxGeometry(3, 0.6, 3), marbleDk()); base.position.set(x, 0.3, 0); gate.add(base);
  });
  const top = new THREE.Mesh(new THREE.BoxGeometry(11.5, 1.6, 2.2), marble()); top.position.set(0, 10.2, 0); gate.add(top);
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.2, 2.6, 6), mat(0x8a5a2b)); post.position.set(0, 1.3, 4.5); gate.add(post);
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256;
  const g2 = cv.getContext('2d')!;
  g2.fillStyle = '#f0e2c0'; g2.fillRect(0, 0, 512, 256);
  g2.strokeStyle = '#a2362b'; g2.lineWidth = 14; g2.strokeRect(7, 7, 498, 242);
  g2.fillStyle = '#2b1d14'; g2.textAlign = 'center'; g2.textBaseline = 'middle';
  g2.font = '900 64px "Lilita One", system-ui, sans-serif'; g2.fillText('Back to the', 256, 88); g2.fillText('Land of A', 256, 160);
  g2.font = '900 34px "Lilita One", system-ui, sans-serif'; g2.fillStyle = '#a2362b'; g2.fillText('walk through the gate', 256, 222);
  const board = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.1, 0.2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv) }));
  board.position.set(0, 3.3, 4.6); board.userData.keep = true; gate.add(board);
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(7.4, 9), new THREE.MeshBasicMaterial({ color: 0xffd23a, transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false }));
  glow.position.set(0, 4.8, 0); glow.userData.keep = true; gate.add(glow);
  gate.position.set(GATE_C.x, heightAt(GATE_C.x, GATE_C.z), GATE_C.z);
  gate.rotation.y = Math.PI / 2; // the front faces east, into the land
  const gateMerged = mergeStatic(gate);
  gateMerged.position.copy(gate.position); gateMerged.rotation.copy(gate.rotation);
  group.add(gateMerged);
  [-4.2, 4.2].forEach((o) => addCollider(GATE_C.x, GATE_C.z + o, 1.4));
  addCollider(GATE_C.x + 4.5, GATE_C.z, 0.5);

  // ----- the east gate (to the Land of Z): sealed with marble slabs until the letter C is won -----
  const east = new THREE.Group();
  [-4.2, 4.2].forEach((x) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.3, 9, 12), marble()); col.position.set(x, 4.5, 0); east.add(col);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(3, 0.8, 3), marbleDk()); cap.position.set(x, 9.4, 0); east.add(cap);
    const base = new THREE.Mesh(new THREE.BoxGeometry(3, 0.6, 3), marbleDk()); base.position.set(x, 0.3, 0); east.add(base);
  });
  const eastTop = new THREE.Mesh(new THREE.BoxGeometry(11.5, 1.6, 2.2), marble()); eastTop.position.set(0, 10.2, 0); east.add(eastTop);
  for (let i = 0; i < 5; i++) { const slab = new THREE.Mesh(new THREE.BoxGeometry(1.7, 7.8 - (i % 2) * 0.4, 1.2), i % 2 ? marbleDk() : marble()); slab.position.set(-3.4 + i * 1.7, 3.9, 0); slab.userData.keep = true; east.add(slab); }
  const eastPost = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.2, 2.6, 6), mat(0x8a5a2b)); eastPost.position.set(0, 1.3, 4.5); east.add(eastPost);
  const signCanvas = (l1: string, l2: string, l3: string) => {
    const c = document.createElement('canvas'); c.width = 512; c.height = 256;
    const g = c.getContext('2d')!;
    g.fillStyle = '#f0e2c0'; g.fillRect(0, 0, 512, 256);
    g.strokeStyle = '#a2362b'; g.lineWidth = 14; g.strokeRect(7, 7, 498, 242);
    g.fillStyle = '#2b1d14'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '900 62px "Lilita One", system-ui, sans-serif'; g.fillText(l1, 256, 78); g.fillText(l2, 256, 150);
    g.font = '900 34px "Lilita One", system-ui, sans-serif'; g.fillStyle = '#a2362b'; g.fillText(l3, 256, 218);
    return new THREE.CanvasTexture(c);
  };
  const closedTex = signCanvas('Sealed gate', 'Win the letter C', 'More lands soon!');
  const openTex = signCanvas('Land of Z', 'this way!', 'walk through the gate');
  const eastBoard = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.1, 0.2), new THREE.MeshBasicMaterial({ map: closedTex }));
  eastBoard.position.set(0, 3.3, 4.6); eastBoard.userData.keep = true; east.add(eastBoard);
  east.position.set(GATE_C_EAST.x, heightAt(GATE_C_EAST.x, GATE_C_EAST.z), GATE_C_EAST.z);
  east.rotation.y = -Math.PI / 2;   // the front faces west, into the Land of C
  const eastMerged = mergeStatic(east);
  eastMerged.position.copy(east.position); eastMerged.rotation.copy(east.rotation);
  group.add(eastMerged);
  const eastKept: THREE.Mesh[] = [];
  eastMerged.children.forEach((c) => { if (c.userData.keep) eastKept.push(c as THREE.Mesh); });
  const eastBoardMesh = eastKept.find((m) => (m.material as THREE.MeshBasicMaterial).map)!;
  const eastSlabs = eastKept.filter((m) => !(m.material as THREE.Material & { map?: unknown }).map);
  const eastPortal = new THREE.Mesh(new THREE.PlaneGeometry(7.4, 8), new THREE.MeshBasicMaterial({ color: 0xffd23a, transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false }));
  eastPortal.position.set(0, 4.2, 0); eastPortal.visible = false;
  eastMerged.add(eastPortal);
  let eastOpen = false;
  const setEastGateOpen = (open: boolean) => {
    if (open === eastOpen) return;
    eastOpen = open;
    eastSlabs.forEach((m) => { m.visible = !open; });
    eastPortal.visible = open;
    (eastBoardMesh.material as THREE.MeshBasicMaterial).map = open ? openTex : closedTex;
    (eastBoardMesh.material as THREE.MeshBasicMaterial).needsUpdate = true;
    if (open) removeColliders('gateWallCE');
  };
  [-5, -3, -1, 1, 3, 5].forEach((o) => addCollider(GATE_C_EAST.x, GATE_C_EAST.z + o, 1.4, 'gateWallCE'));
  addCollider(GATE_C_EAST.x - 4.5, GATE_C_EAST.z, 0.5);

  // ----- the forum: a giant marble letter C on a pedestal, columns around the edge -----
  const statue = { x: FORUM.x, z: FORUM.z };
  const ped = new THREE.Mesh(new THREE.BoxGeometry(5, 1.2, 5), marbleDk()); ped.position.set(statue.x, 0.6, statue.z); fixed.add(ped);
  const ped2 = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.2, 3.6), marble()); ped2.position.set(statue.x, 1.8, statue.z); fixed.add(ped2);
  addCollider(statue.x, statue.z, 2.8);
  if (font) {
    const c = buildLetter(font, 'C', { color: 0xf0e8d8, size: 6, depth: 0.5, outline: false });
    c.position.set(statue.x, 2.4 + 3.1, statue.z); c.rotation.y = 0; // the letter faces south: toward the town hall and where the hero wakes up
    group.add(c);
  }
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    if ([0, 4, 8, 12].includes(i)) continue; // the four roads
    fixed.add(column(FORUM.x + Math.cos(a) * 50, FORUM.z + Math.sin(a) * 50, 5.5, 0.5));
    addCollider(FORUM.x + Math.cos(a) * 50, FORUM.z + Math.sin(a) * 50, 0.9);
  }

  // ----- houses around the forum (red tile roofs, doors toward the forum) -----
  const walls = [0xf0e0c0, 0xe8c8a0, 0xf2d6c8, 0xe9dca8];
  const spots: Pt[] = [];
  for (let k = 0; k < 12; k++) spots.push([FORUM.x + Math.cos(((k * 30 + 15) * Math.PI) / 180) * 41, FORUM.z + Math.sin(((k * 30 + 15) * Math.PI) / 180) * 41]);
  for (let k = 0; k < 14; k++) spots.push([FORUM.x + Math.cos(((k * 25.7 + 6) * Math.PI) / 180) * 60, FORUM.z + Math.sin(((k * 25.7 + 6) * Math.PI) / 180) * 60]);
  spots.forEach(([x, z], i) => {
    if (roadDistance(x, z) < 8) return;                                   // keep the roads free
    if (z > FORUM.z + 28 && Math.abs(x - FORUM.x) < 30) return;          // room for the town hall
    fixed.add(house(x, z, FORUM.x, FORUM.z, walls[i % walls.length], i % 3 === 0));
    buildings++;
  });
  // the town hall of Caesar Cato, south of the forum: columns in front, a pediment on top
  const hall = new THREE.Group();
  const hb = new THREE.Mesh(new THREE.BoxGeometry(24, 8, 12), mat(0xf4ecd8)); hb.position.y = 4; hall.add(hb);
  const hr = pediment(26, 5, 15, redTile()); hr.position.set(0, 8, 0); hall.add(hr);
  const step = new THREE.Mesh(new THREE.BoxGeometry(22, 0.6, 4), marbleDk()); step.position.set(0, 0.3, 8); hall.add(step);
  for (let i = 0; i < 6; i++) hall.add(column(-9 + i * 3.6, 8, 7.4, 0.6));
  const frieze = new THREE.Mesh(new THREE.BoxGeometry(22, 0.9, 3.4), gold()); frieze.position.set(0, 8.6, 8); hall.add(frieze);
  const door = new THREE.Mesh(new THREE.BoxGeometry(3, 4.6, 0.3), mat(0x4a3322)); door.position.set(0, 2.3, 6.1); hall.add(door);
  hall.position.set(FORUM.x, heightAt(FORUM.x, FORUM.z + 50), FORUM.z + 50);
  hall.rotation.y = Math.PI;                // front faces north, toward the forum
  fixed.add(hall); buildings++;
  [-9, -3, 3, 9].forEach((o) => addCollider(FORUM.x + o, FORUM.z + 52, 4.2));

  // ----- Colosseum: three tiers of arches, stepped seats, a crowd, and an entrance in the south -----
  const S = -Math.PI / 2;                       // south, in shape angles (see the comment below)
  const colo = new THREE.Group();
  const GAP = 0.13;                              // half width of the entrance, in radians
  const wallR = 42;
  let bays = 0;
  for (let tier = 0; tier < 3; tier++) {
    const n = 28, y0 = tier * 4.2;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + (tier % 2 ? Math.PI / n : 0);
      const ax = Math.cos(a), az = Math.sin(a);
      // world angle of south is +z, so skip bays near (0, +1)
      if (tier === 0 && Math.abs(Math.atan2(ax, az)) < GAP + 0.1) continue;
      const px = COLOSSEUM.x + ax * wallR, pz = COLOSSEUM.z + az * wallR;
      const next = a + (Math.PI * 2) / n;
      const mx = COLOSSEUM.x + Math.cos((a + next) / 2) * wallR, mz = COLOSSEUM.z + Math.sin((a + next) / 2) * wallR;
      const pier = new THREE.Mesh(new THREE.BoxGeometry(1.6, 4.2, 1.4), mat(tier === 1 ? 0xe9dec6 : 0xf0e8d8));
      pier.position.set(px, y0 + 2.1, pz); pier.rotation.y = -a + Math.PI / 2; colo.add(pier);
      const span = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.1, 1.2), mat(tier === 1 ? 0xe9dec6 : 0xf0e8d8));
      span.position.set(mx, y0 + 3.65, mz); span.rotation.y = -(a + next) / 2 + Math.PI / 2; colo.add(span);
      const dark = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.6, 0.8), mat(0x6a5a48));
      dark.position.set(mx, y0 + 1.5, mz); dark.rotation.y = -(a + next) / 2 + Math.PI / 2; colo.add(dark);
      bays++;
      if (tier === 0) addCollider(px, pz, 1.7);
    }
  }
  // top rim and the entrance arch
  const rim = new THREE.Mesh(new THREE.TorusGeometry(wallR, 0.8, 6, 56).rotateX(Math.PI / 2), mat(0xe9dec6)); rim.position.set(COLOSSEUM.x, 12.8, COLOSSEUM.z); colo.add(rim);
  const gateX = COLOSSEUM.x, gateZ = COLOSSEUM.z + wallR;
  [-5.2, 5.2].forEach((o) => { const c = column(gateX + o, gateZ, 6.5, 0.8); colo.add(c); addCollider(gateX + o, gateZ, 1.3); });
  const arch = new THREE.Mesh(new THREE.BoxGeometry(13, 1.8, 2.2), marble()); arch.position.set(gateX, 8.4, gateZ); colo.add(arch);
  const sign = new THREE.Mesh(new THREE.BoxGeometry(5, 1.1, 0.3), gold()); sign.position.set(gateX, 9.9, gateZ + 0.9); colo.add(sign);
  // flags beside the entrance
  [-9, 9].forEach((o) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 8, 6), mat(0x7a5a3a)); pole.position.set(gateX + o, heightAt(gateX + o, gateZ + 3) + 4, gateZ + 3); colo.add(pole);
    const flag = new THREE.Mesh(new THREE.BoxGeometry(2.4, 3.4, 0.1), mat(0xb02a2a)); flag.position.set(gateX + o + (o > 0 ? -1.3 : 1.3), heightAt(gateX + o, gateZ + 3) + 6, gateZ + 3); colo.add(flag);
    addCollider(gateX + o, gateZ + 3, 0.4);
  });
  // stepped seats: shape angles go the other way round, so the entrance gap is centred on S
  const addSeats = (rIn: number, rOut: number, h: number, color: number) => {
    const sh = new THREE.Shape(); sh.absarc(0, 0, rOut, S + GAP + 0.04, S + Math.PI * 2 - GAP - 0.04, false);
    const hole = new THREE.Path(); hole.absarc(0, 0, rIn, S + Math.PI * 2 - GAP - 0.04, S + GAP + 0.04, true); sh.holes.push(hole);
    const m = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: false, curveSegments: 48 }).rotateX(-Math.PI / 2), mat(color));
    m.position.set(COLOSSEUM.x, 0, COLOSSEUM.z);
    colo.add(m);
  };
  addSeats(30, 34, 2.4, 0xe0d4b8); addSeats(34, 38, 4.8, 0xe9dec6); addSeats(38, wallR - 0.8, 7.2, 0xf0e8d8);
  // the seats are obstacles (the hero fights on the sand inside)
  for (let a = 0; a < Math.PI * 2; a += 0.17) {
    if (Math.abs(Math.atan2(Math.cos(a), Math.sin(a))) < GAP + 0.2) continue;
    addCollider(COLOSSEUM.x + Math.cos(a) * 35.5, COLOSSEUM.z + Math.sin(a) * 35.5, 6.2);
  }
  fixed.add(colo); buildings += 3;
  // the crowd: coloured round heads on the seats (one instanced mesh)
  const crowdSpots: { x: number; y: number; z: number; c: number }[] = [];
  const crowdCols = [0xe8452c, 0xf5b81b, 0x2f6fed, 0x18a374, 0xe86fa6, 0xffffff, 0x8a4fe0];
  [[32, 2.4], [36, 4.8], [40, 7.2]].forEach(([r, h], tier) => {
    const step = 2.0 / r;
    for (let a = 0; a < Math.PI * 2; a += step) {
      if (Math.abs(Math.atan2(Math.cos(a), Math.sin(a))) < GAP + 0.25) continue;
      crowdSpots.push({ x: COLOSSEUM.x + Math.cos(a) * r, y: h + 0.9, z: COLOSSEUM.z + Math.sin(a) * r, c: crowdCols[(Math.floor(a * 7) + tier * 3) % crowdCols.length] });
    }
  });
  const crowd = new THREE.InstancedMesh(new THREE.SphereGeometry(0.55, 6, 4), new THREE.MeshToonMaterial({ color: 0xffffff }), crowdSpots.length);
  const tmp = new THREE.Object3D(), col = new THREE.Color();
  crowdSpots.forEach((p, i) => { tmp.position.set(p.x, p.y, p.z); tmp.scale.set(1, 1.3, 1); tmp.updateMatrix(); crowd.setMatrixAt(i, tmp.matrix); crowd.setColorAt(i, col.setHex(p.c)); });
  group.add(crowd);

  // ----- Cassia's market stall in the forum: a counter facing the square, a striped awning, shields and swords on show -----
  const sx = FORUM.x + 25, sz = FORUM.z + 12;
  const stall = new THREE.Group();
  const counter = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.1, 5.6), mat(0xa07a45)); counter.position.set(sx, heightAt(sx, sz) + 0.55, sz); stall.add(counter);
  const counterTop = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.14, 6), mat(0xc9985a)); counterTop.position.set(sx, heightAt(sx, sz) + 1.15, sz); stall.add(counterTop);
  [[-1.5, -3.2], [-1.5, 3.2], [2.6, -3.2], [2.6, 3.2]].forEach(([dx, dz]) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 3.6, 6), mat(0x7a5a3a)); pole.position.set(sx + dx, heightAt(sx, sz) + 1.8, sz + dz); stall.add(pole);
    addCollider(sx + dx, sz + dz, 0.3);
  });
  for (let i = 0; i < 6; i++) {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.14, 1.14), mat(i % 2 ? 0xf4ecd8 : 0xb02a2a));
    stripe.position.set(sx + 0.55, heightAt(sx, sz) + 3.6 - 0.1, sz - 2.85 + i * 1.14); stripe.rotation.z = 0.1; stall.add(stripe);
  }
  [-1.8, 0.2, 2.0].forEach((dz, i) => {
    const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.1, 14).rotateZ(Math.PI / 2), mat(i % 2 ? 0xb02a2a : 0x2f6fed));
    sh.position.set(sx - 0.1, heightAt(sx, sz) + 1.75, sz + dz); stall.add(sh);
    const bossS = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), gold()); bossS.position.set(sx - 0.18, heightAt(sx, sz) + 1.75, sz + dz); stall.add(bossS);
  });
  [-0.8, 1.1, 2.6].forEach((dz) => {
    const bl = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.1, 0.14), mat(0xcfd5e2)); bl.position.set(sx + 0.5, heightAt(sx, sz) + 1.8, sz + dz); bl.rotation.x = 0.1; bl.rotation.z = -0.15; stall.add(bl);
  });
  [sz - 1.8, sz, sz + 1.8].forEach((z) => addCollider(sx, z, 0.9));
  fixed.add(stall); buildings++;

  // ----- aqueduct: arches on a long row, north-west of the forum -----
  const aq = new THREE.Group();
  const z0 = FORUM.z - 85;
  for (let i = 0; i < 16; i++) {
    const x = FORUM.x - 205 + i * 9;
    const p = new THREE.Mesh(new THREE.BoxGeometry(2.2, 14, 2.2), mat(0xe2d6bc)); p.position.set(x, heightAt(x, z0) + 7, z0); aq.add(p);
    addCollider(x, z0, 1.7);
    if (i < 15) { const arch = new THREE.Mesh(new THREE.TorusGeometry(3.1, 0.55, 6, 10, Math.PI), mat(0xe2d6bc)); arch.position.set(x + 4.5, heightAt(x, z0) + 8.4, z0); aq.add(arch); }
  }
  const channel = new THREE.Mesh(new THREE.BoxGeometry(15 * 9 + 4, 2.2, 3.4), mat(0xd9cbb0)); channel.position.set(FORUM.x - 205 + 67.5, heightAt(FORUM.x - 140, z0) + 15, z0); aq.add(channel);
  const water = new THREE.Mesh(new THREE.BoxGeometry(15 * 9 + 4, 0.3, 2.2), new THREE.MeshBasicMaterial({ color: 0x5cc0ee })); water.position.set(FORUM.x - 205 + 67.5, heightAt(FORUM.x - 140, z0) + 16.2, z0); aq.add(water);
  fixed.add(aq); buildings++;

  // ----- bandit camp: palisade, tents, barrels, crates, a fire pit and a watchtower -----
  const cx = BANDIT_CAMP.x, cz = BANDIT_CAMP.z;
  for (let i = 0; i < 64; i++) {
    const a = (i / 64) * Math.PI * 2;
    const x = cx + Math.cos(a) * 24, z = cz + Math.sin(a) * 24;
    if (Math.abs(Math.atan2(Math.sin(a), -Math.cos(a))) < 0.32) continue;        // the way in faces the road (north-west)
    if (Math.abs(a - (Math.PI * 1.25)) < 0.3) continue;
    const stake = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.25, 3.4, 6), mat(0x7a5a3a)); stake.position.set(x, heightAt(x, z) + 1.7, z); fixed.add(stake);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.6, 6), mat(0x7a5a3a)); tip.position.set(x, heightAt(x, z) + 3.7, z); fixed.add(tip);
    if (i % 2 === 0) addCollider(x, z, 1.5);
  }
  [[-9, -6, 0x7a5a3a], [8, -9, 0x8a3a2a], [10, 6, 0x6a5a4a], [-8, 9, 0x8a3a2a], [0, 14, 0x7a5a3a]].forEach(([dx, dz, c]) => {
    const t = new THREE.Mesh(new THREE.ConeGeometry(3.3, 3.6, 4), mat(c)); t.position.set(cx + dx, heightAt(cx + dx, cz + dz) + 1.8, cz + dz); t.rotation.y = Math.PI / 4 + dx; fixed.add(t); addCollider(cx + dx, cz + dz, 2.6);
  });
  [[-3, 8], [-4.5, 9], [5, -3], [14, -10], [-14, -2], [-12, 6]].forEach(([dx, dz]) => fixed.add(barrel(cx + dx, cz + dz)));
  [[3, 9], [4.4, 9.4, 1.3], [-14, -8], [12, 11]].forEach(([dx, dz, s]) => fixed.add(crate(cx + dx, cz + dz, s ?? 1)));
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; const s = new THREE.Mesh(new THREE.DodecahedronGeometry(0.4), mat(0x9a9488)); s.position.set(cx + Math.cos(a) * 1.4, heightAt(cx, cz) + 0.3, cz + Math.sin(a) * 1.4); fixed.add(s); }
  const logs = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 1.8, 6).rotateZ(Math.PI / 2), mat(0x5a3a22)); logs.position.set(cx, heightAt(cx, cz) + 0.25, cz); fixed.add(logs);
  addCollider(cx, cz, 1.8);
  const flames = new THREE.Mesh(new THREE.ConeGeometry(0.6, 1.5, 7), new THREE.MeshBasicMaterial({ color: 0xff8a1f })); flames.position.set(cx, heightAt(cx, cz) + 1, cz); flames.userData.keep = true; fixed.add(flames);
  // watchtower
  const tx = cx + 15, tz = cz - 14;
  [[-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6], [1.6, 1.6]].forEach(([dx, dz]) => { const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.3, 8, 6), mat(0x7a5a3a)); leg.position.set(tx + dx, heightAt(tx, tz) + 4, tz + dz); fixed.add(leg); });
  const deck = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.4, 4.4), mat(0x8a6a44)); deck.position.set(tx, heightAt(tx, tz) + 8, tz); fixed.add(deck);
  const roofT = new THREE.Mesh(new THREE.ConeGeometry(3.6, 1.8, 4), mat(0x8a3a2a)); roofT.position.set(tx, heightAt(tx, tz) + 10.2, tz); roofT.rotation.y = Math.PI / 4; fixed.add(roofT);
  addCollider(tx, tz, 2.6);
  const flagPole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 6, 6), mat(0x4a3a2a)); flagPole.position.set(cx - 2, heightAt(cx, cz) + 3, cz - 12); fixed.add(flagPole);
  const flag = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.4, 0.1), mat(0x2a2a2a)); flag.position.set(cx - 0.8, heightAt(cx, cz) + 5.4, cz - 12); fixed.add(flag);
  buildings += 8;

  // ----- trees (instanced): olives with silvery crowns, tall dark cypresses -----
  const free = (x: number, z: number, margin = 0) => {
    if (dist(x, z, FORUM) < 78 + margin) return false;
    if (dist(x, z, COLOSSEUM) < 64 + margin) return false;
    if (dist(x, z, BANDIT_CAMP) < 34 + margin) return false;
    if (dist(x, z, GATE_C) < 32) return false;
    if (dist(x, z, GATE_C_EAST) < 32) return false;
    for (const hm of HAMLETS) if (hm.land === 'C' && dist(x, z, hm) < hm.r + 6) return false;   // the second villages
    if (dist(x, z, SIDE.race) < SIDE.race.r + 16) return false;      // the chariot track
    if (roadDistance(x, z) < 6 + margin) return false;
    if (Math.abs(z - (FORUM.z - 85)) < 6 && x > FORUM.x - 215 && x < FORUM.x - 55) return false;   // under the aqueduct
    if (Math.hypot(x - LAND_C_CENTER.x, z - LAND_C_CENTER.z) > 357) return false;
    return true;
  };
  const olives: { x: number; z: number; s: number }[] = [];
  const cypress: { x: number; z: number; s: number }[] = [];
  let guard = 0;
  while (olives.length < 1100 && guard++ < 120000) {
    const x = LAND_C_CENTER.x + rng.range(-350, 350), z = LAND_C_CENTER.z + rng.range(-350, 350);
    if (free(x, z)) olives.push({ x, z, s: rng.range(0.8, 1.4) });
  }
  // cypresses line the roads every few metres
  const lineRoad = (a: Pt, b: Pt, every: number, off: number) => {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / len, nz = (b[0] - a[0]) / len;
    for (let d = 20; d < len - 6; d += every) for (const side of [-1, 1]) {
      const x = a[0] + ((b[0] - a[0]) * d) / len + nx * off * side, z = a[1] + ((b[1] - a[1]) * d) / len + nz * off * side;
      if (dist(x, z, FORUM) > 74 && dist(x, z, COLOSSEUM) > 52 && dist(x, z, GATE_C) > 22 && dist(x, z, BANDIT_CAMP) > 30) cypress.push({ x, z, s: rng.range(0.9, 1.3) });
    }
  };
  lineRoad(PAVED_ROADS[0][0], PAVED_ROADS[0][1], 14, 7.5);
  lineRoad(PAVED_ROADS[1][0], PAVED_ROADS[1][1], 14, 7.5);
  lineRoad(PAVED_ROADS[2][0], PAVED_ROADS[2][1], 14, 7.5);
  guard = 0;
  while (cypress.length < 480 && guard++ < 80000) {
    const x = LAND_C_CENTER.x + rng.range(-350, 350), z = LAND_C_CENTER.z + rng.range(-350, 350);
    if (free(x, z)) cypress.push({ x, z, s: rng.range(0.9, 1.3) });
  }
  const oTrunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.3, 0.45, 2.4, 6).translate(0, 1.2, 0), mat(0x7a6a4a), olives.length);
  const oCrown = new THREE.InstancedMesh(new THREE.SphereGeometry(2.1, 8, 6).scale(1.2, 0.8, 1.2).translate(0, 3.2, 0), mat(0x9bb07a), olives.length);
  olives.forEach((p, i) => { tmp.position.set(p.x, heightAt(p.x, p.z), p.z); tmp.rotation.set(0, i, 0); tmp.scale.setScalar(p.s); tmp.updateMatrix(); oTrunk.setMatrixAt(i, tmp.matrix); oCrown.setMatrixAt(i, tmp.matrix); addCollider(p.x, p.z, 0.5 * p.s); addCrown(p.x, p.z, 2.5 * p.s, 2.4 * p.s, 4.2 * p.s); });
  const cTrunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.2, 0.3, 1.4, 5).translate(0, 0.7, 0), mat(0x6a5a3a), cypress.length);
  const cCone = new THREE.InstancedMesh(new THREE.ConeGeometry(1.1, 8, 6).translate(0, 5, 0), mat(0x2f6b3a), cypress.length);
  cypress.forEach((p, i) => { tmp.position.set(p.x, heightAt(p.x, p.z), p.z); tmp.rotation.set(0, i, 0); tmp.scale.setScalar(p.s); tmp.updateMatrix(); cTrunk.setMatrixAt(i, tmp.matrix); cCone.setMatrixAt(i, tmp.matrix); addCollider(p.x, p.z, 0.45 * p.s); });
  oCrown.userData.sway = 1; cCone.userData.sway = 1.2;
  butterflies(group, FORUM.x + 40, FORUM.z + 100, 100, 14);
  wildflowers(group, LAND_C_CENTER.x, LAND_C_CENTER.z, 30, 330, 4200, (x, z) => heightAt(x, z) > 0.6 && Math.hypot(x - FORUM.x, z - FORUM.z) > 45, [0xff5a4a, 0xffd23a, 0xffffff, 0xff8ac8], 3);
  for (const im of [oTrunk, oCrown, cTrunk, cCone]) group.add(chunkInstanced(im));
  // rocks, mostly in the hills and around the camp
  const rocks: { x: number; z: number; s: number }[] = [];
  guard = 0;
  while (rocks.length < 200 && guard++ < 40000) {
    const x = LAND_C_CENTER.x + rng.range(-350, 350), z = LAND_C_CENTER.z + rng.range(-350, 350);
    if (free(x, z, -2) && (dist(x, z, WOLF_HILLS) < 110 || rng.next() < 0.3)) rocks.push({ x, z, s: rng.range(0.7, 2.4) });
  }
  const rockMesh = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), mat(0xb0a590), rocks.length);
  rocks.forEach((p, i) => { tmp.position.set(p.x, heightAt(p.x, p.z) + p.s * 0.4, p.z); tmp.rotation.set(i, i * 2, 0); tmp.scale.set(p.s, p.s * 0.75, p.s); tmp.updateMatrix(); rockMesh.setMatrixAt(i, tmp.matrix); if (p.s > 1.2) addCollider(p.x, p.z, p.s * 0.85); });
  group.add(chunkInstanced(rockMesh));

  // ----- distant hills and clouds -----
  const mountains = new THREE.Group();
  for (let i = 0; i < 34; i++) {
    const a = (i / 34) * Math.PI * 2, r = 449 + (i % 3) * 25, h = 50 + ((i * 41) % 45);
    const m = new THREE.Mesh(new THREE.ConeGeometry(58, h, 6), mat(i % 2 ? 0xb8a898 : 0xa8a0a8));
    m.position.set(LAND_C_CENTER.x + Math.cos(a) * r, h / 2 - 5, LAND_C_CENTER.z + Math.sin(a) * r);
    mountains.add(m);
  }
  fixed.add(mountains);
  const cloudM = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false });
  const clouds: THREE.Mesh[] = [];
  for (let i = 0; i < 10; i++) {
    const c = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), cloudM);
    c.scale.set(rng.range(25, 45), rng.range(7, 11), rng.range(12, 20));
    c.position.set(LAND_C_CENTER.x + rng.range(-560, 560), rng.range(110, 170), LAND_C_CENTER.z + rng.range(-560, 560));
    clouds.push(c); group.add(c);
  }

  const merged = mergeStatic(fixed);   // all the buildings and camp pieces: a few draw calls
  group.add(merged);
  const flameMesh = merged.children.find((c) => c.userData.keep);
  addLandDetail(group, 'C');
  scene.add(group);
  return {
    group, setEastGateOpen, counts: { buildings, trees: olives.length + cypress.length, bays, crowd: crowdSpots.length },
    anchors: { colosseumEntrance: { x: gateX, z: gateZ }, campCenter: { x: cx, z: cz }, statue },
    update: (t: number) => {
      if (flameMesh) flameMesh.scale.y = 1 + Math.sin(t * 9) * 0.15;
      clouds.forEach((c, i) => { c.position.x += 0.01 * (1 + (i % 3)); if (c.position.x > LAND_C_CENTER.x + 580) c.position.x = LAND_C_CENTER.x - 580; });
    },
  };
}

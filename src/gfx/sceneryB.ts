import * as THREE from 'three';
import { addCollider, addCrown } from '../world/colliders';
import { gableRoof } from './roofs';
import { butterflies } from './ambient';
import { BEAR_WOODS, FARMS, FORGE, HILLFORT, MOOT, heightAt } from '../world/terrain';
import { GATE_B, GATE_B_WEST, LAND_B_CENTER as BC } from '../world/lands';
import { CHIEF_HALL, HILLFORT_GAP, MARKET, STONE_RING, hutSites, roadDistanceB } from '../world/placesB';
import { Rng } from '../core/rng';
import { matB } from './landB';
import { chunkInstanced } from './chunkInstanced';
import { HAMLETS } from '../world/hamlets';

const dist = (x: number, z: number, p: { x: number; z: number }) => Math.hypot(x - p.x, z - p.z);
const at = <T extends THREE.Object3D>(o: T, parent: THREE.Object3D, x: number, y: number, z: number, ry = 0): T => { o.position.set(x, y, z); o.rotation.y = ry; parent.add(o); return o; };
const box = (w: number, h: number, d: number, mat: THREE.Material, parent: THREE.Object3D, x: number, y: number, z: number, ry = 0) => at(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat), parent, x, y, z, ry);
const cyl = (rt: number, rb: number, h: number, mat: THREE.Material, parent: THREE.Object3D, x: number, y: number, z: number, seg = 10) => at(new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat), parent, x, y, z);
const cone = (r: number, h: number, mat: THREE.Material, parent: THREE.Object3D, x: number, y: number, z: number, seg = 10) => at(new THREE.Mesh(new THREE.ConeGeometry(r, h, seg), mat), parent, x, y, z);
const facing = (from: { x: number; z: number }, to: { x: number; z: number }) => Math.atan2(to.x - from.x, to.z - from.z);

/** A board with words, kept as its own mesh. `front` faces +z. */
function sign(parent: THREE.Object3D, text: string, w: number, h: number, x: number, y: number, z: number, bg = '#f0e2c0', ink = '#2b1d14', border = '#7a5230') {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = Math.round(512 * h / w);
  const g = cv.getContext('2d')!;
  g.fillStyle = bg; g.fillRect(0, 0, cv.width, cv.height);
  g.strokeStyle = border; g.lineWidth = 12; g.strokeRect(6, 6, cv.width - 12, cv.height - 12);
  g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `900 ${Math.min(110, cv.height * 0.62)}px "Lilita One", system-ui, sans-serif`;
  g.fillText(text, cv.width / 2, cv.height / 2);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv) }));
  m.userData.keep = true;
  return at(m, parent, x, y, z);
}

/** Round obstacles along the edge of a (turned) rectangle. */
function rectBody(cx: number, cz: number, w: number, d: number, rot = 0, r = 1.6) {
  const hx = w / 2 - r * 0.6, hz = d / 2 - r * 0.6, step = r * 1.5;
  const nx = Math.max(1, Math.ceil(2 * hx / step)), nz = Math.max(1, Math.ceil(2 * hz / step));
  const cs = Math.cos(rot), sn = Math.sin(rot);
  const put = (lx: number, lz: number) => addCollider(cx + lx * cs + lz * sn, cz - lx * sn + lz * cs, r);
  for (let i = 0; i <= nx; i++) { const lx = -hx + 2 * hx * i / nx; put(lx, -hz); put(lx, hz); }
  for (let j = 1; j < nz; j++) { const lz = -hz + 2 * hz * j / nz; put(-hx, lz); put(hx, lz); }
}

export interface SceneryB {
  update: (t: number) => void;
  /** The bronze chest in the hillfort and the bronze bars on the farms are shown by the quest (stage B5). */
  counts: { buildings: number; trees: number; fields: number; stones: number; huts: number };
}

/** Everything that stands in the Land of B. Static parts go into `fixed` (merged later); instanced and moving parts into `group`. */
export function buildSceneryB(group: THREE.Group, fixed: THREE.Group): SceneryB {
  const rng = new Rng(1500);
  const stone = matB(0x9a948a), stoneDk = matB(0x77726a), clay = matB(0xc79a64), clayDk = matB(0xa87e4c), straw = matB(0xd9b85a), strawDk = matB(0xb8963e);
  const timber = matB(0x7a5230), timberDk = matB(0x5e3b25), bronze = matB(0xc98a2e), dark = matB(0x2e2118), white = matB(0xf4ead0);
  let buildings = 0, stones = 0;

  // ---------- the Moot Circle: standing stones round a flat altar stone, a fire pit in the middle ----------
  for (let i = 0; i < STONE_RING.count; i++) {
    const a = (i / STONE_RING.count) * Math.PI * 2;
    const x = MOOT.x + Math.cos(a) * STONE_RING.r, z = MOOT.z + Math.sin(a) * STONE_RING.r;
    const h = 4.6 + (i % 3) * 0.9;
    const s = box(1.8, h, 1.2, i % 2 ? stone : stoneDk, fixed, x, h / 2, z, a + Math.PI / 2);
    s.rotation.z = (i % 2 ? 0.04 : -0.04);
    box(1.4, 0.35, 0.9, bronze, fixed, x, h * 0.62, z, a + Math.PI / 2);                  // a bronze band round each stone
    addCollider(x, z, 1.3); stones++;
  }
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + 0.3; box(2.6, 0.9, 1.2, stone, fixed, MOOT.x + Math.cos(a) * 4.5, 0.45, MOOT.z + Math.sin(a) * 4.5, a); }   // seats round the fire
  cyl(1.6, 1.8, 0.5, stoneDk, fixed, MOOT.x, 0.25, MOOT.z, 12);
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.8, 1.8, 8), new THREE.MeshBasicMaterial({ color: 0xff8a2e }));
  flame.userData.keep = true; at(flame, fixed, MOOT.x, 1.3, MOOT.z);
  for (let i = 0; i < 5; i++) { const a = i * 1.26; box(0.3, 0.3, 1.8, timberDk, fixed, MOOT.x + Math.cos(a) * 0.7, 0.55, MOOT.z + Math.sin(a) * 0.7, a); }
  addCollider(MOOT.x, MOOT.z, 2.2);
  for (const sx of [-5.5, 5.5]) { cyl(0.15, 0.2, 6, timber, fixed, MOOT.x + sx, 3, MOOT.z + 14, 6); box(0.1, 1.8, 2.6, sx < 0 ? bronze : white, fixed, MOOT.x + sx, 5.2, MOOT.z + 15.2); }   // two banners

  // ---------- the chief's long hall ----------
  {
    const g = new THREE.Group(); g.position.set(CHIEF_HALL.x, 0, CHIEF_HALL.z); g.rotation.y = facing(CHIEF_HALL, MOOT); fixed.add(g);
    box(18, 3.4, 8, clay, g, 0, 1.7, 0);
    { const r = gableRoof(18, 8, 3, 0.7, straw); r.position.set(0, 3.4, 0); g.add(r); }     // a roof of straw: two slopes
    box(19.4, 0.5, 0.6, strawDk, g, 0, 6.45, 0);
    box(3, 3.2, 0.3, dark, g, 0, 1.6, 4.1);                                                  // door
    for (const x of [-7, -3.5, 3.5, 7]) { cyl(0.3, 0.35, 3.8, timber, g, x, 1.9, 4.3, 8); }  // porch posts
    box(18.4, 0.4, 1.4, timber, g, 0, 3.8, 4.7);
    for (const s of [-1, 1]) { const horn = cone(0.35, 2.2, white, g, s * 9.2, 6.6, 0, 6); horn.rotation.z = -s * 0.9; }   // horns on the gables
    sign(g, 'Chief Bran', 7, 1.6, 0, 4.9, 5.1, '#f0e2c0', '#2b1d14', '#c98a2e');
    rectBody(CHIEF_HALL.x, CHIEF_HALL.z, 18.4, 8.4, g.rotation.y, 1.7);
    buildings++;
  }

  // ---------- Brea's market stall ----------
  {
    const g = new THREE.Group(); g.position.set(MARKET.x, 0, MARKET.z); g.rotation.y = facing(MARKET, MOOT); fixed.add(g);
    box(9, 1.2, 3, timber, g, 0, 0.6, 0);                                                    // the counter
    for (const x of [-4.4, 4.4]) cyl(0.2, 0.25, 4, timber, g, x, 2, -1.2, 6);
    for (let i = 0; i < 8; i++) box(1.15, 0.2, 4.2, i % 2 ? white : matB(0xb02a2a), g, -4 + i * 1.15 + 0.3, 4.15, 0.4);   // striped awning
    box(0.7, 0.9, 0.7, matB(0xb98a55), g, -3, 1.65, 0); box(0.7, 0.9, 0.7, matB(0xb98a55), g, 3, 1.65, 0);
    const sword = box(0.18, 1.6, 0.05, bronze, g, -1, 2.0, -0.2); sword.rotation.z = 0.5;     // wares: a bronze sword, a spear, a shield
    const spear = cyl(0.05, 0.05, 2.6, timber, g, 0.4, 2.2, -0.2, 5); spear.rotation.z = -0.35;
    const sh = cyl(0.7, 0.7, 0.12, bronze, g, 2, 1.9, -0.3, 14); sh.rotation.x = Math.PI / 2;
    sign(g, "Brea's market", 6, 1.3, 0, 5.3, 2.5, '#f0e2c0', '#2b1d14', '#b02a2a');
    rectBody(MARKET.x, MARKET.z, 9.4, 3.6, g.rotation.y, 1.4);
    buildings++;
  }

  // ---------- the forge ----------
  const forgeGlow = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.1, 0.2), new THREE.MeshBasicMaterial({ color: 0xff7a1f }));
  {
    const g = new THREE.Group(); g.position.set(FORGE.x, 0, FORGE.z); g.rotation.y = facing(FORGE, MOOT); fixed.add(g);
    box(4.5, 4, 4, stoneDk, g, 0, 2, -3);                                                   // the furnace
    cyl(0.9, 1.2, 4.2, stone, g, 0, 6, -3, 8);                                              // chimney
    forgeGlow.userData.keep = true; at(forgeGlow, g, 0, 1.6, -0.95);
    box(2.6, 0.9, 1.2, matB(0x3a3f4a), g, 3.8, 0.75, 0.6);                                   // the anvil: block and top
    box(2.2, 0.5, 0.8, matB(0x4a505c), g, 3.8, 1.4, 0.6);
    cyl(0.6, 0.6, 1.1, timber, g, 3.8, 0.55, 0.6, 8);
    box(1.5, 1.3, 1.1, timberDk, g, -3.6, 0.65, -2.4);                                       // bellows
    cyl(0.9, 0.9, 1.4, matB(0x6b4a2a), g, -4.2, 0.7, 1.4, 10);                               // water barrel
    for (const [x, z] of [[-5, -5], [5, -5], [-5, 3], [5, 3]]) cyl(0.2, 0.25, 4.4, timber, g, x, 2.2, z, 6);   // roof posts
    for (const s of [-1, 1]) { const r = box(11.6, 0.4, 5.4, strawDk, g, 0, 5.0, -1 + s * 2.4); r.rotation.x = s * -0.35; }
    for (let i = 0; i < 4; i++) { const b = box(0.14, 1.5, 0.05, bronze, g, -2.4 + i * 0.5, 3.3, 3.0); b.rotation.z = 0.15 * (i - 1.5); }   // swords on a rack
    box(2.6, 0.2, 0.25, timber, g, -1.7, 4.15, 3.0);
    sign(g, 'Forge', 4, 1.1, 0, 4.2, 4.0, '#3a3f4a', '#ffd23a', '#c98a2e');
    rectBody(FORGE.x, FORGE.z, 11, 9, g.rotation.y, 1.6);
    buildings++;
  }

  // ---------- round huts ----------
  const huts = hutSites();
  for (const h of huts) {
    const g = new THREE.Group(); g.position.set(h.x, 0, h.z); g.rotation.y = h.yaw; fixed.add(g);
    cyl(3.1, 3.3, 2.6, buildings % 2 ? clay : clayDk, g, 0, 1.3, 0, 14);
    cone(4.4, 3.4, buildings % 3 ? straw : strawDk, g, 0, 4.3, 0, 14);
    box(1.5, 2, 0.3, dark, g, 0, 1, 3.15);
    box(2.1, 0.25, 0.4, timber, g, 0, 2.15, 3.2);
    cyl(0.12, 0.12, 1.4, timber, g, 0, 6.3, 0, 5);
    addCollider(h.x, h.z, h.r + 0.4);
    buildings++;
  }
  // a few fences and haystacks beside the huts, and a cart on the road
  for (let i = 0; i < 6; i++) {
    const h = huts[(i * 2) % huts.length];
    const x = h.x + Math.cos(h.yaw + 2.2) * 6, z = h.z + Math.sin(h.yaw + 2.2) * 6;
    if (roadDistanceB(x, z) < 6) continue;
    cone(1.6, 2.4, straw, fixed, x, 1.2, z, 10); cyl(1.6, 1.6, 0.6, strawDk, fixed, x, 0.3, z, 10);
    addCollider(x, z, 1.7);
  }

  // ---------- the farms: fences, haystacks, a barn, carts, and the wheat ----------
  {
    for (let i = 0; i < 26; i++) {                               // a fence round the field
      const a = (i / 26) * Math.PI * 2;
      if (Math.abs(Math.atan2(Math.sin(a - 3.9), Math.cos(a - 3.9))) < 0.22) continue;   // a gap toward the village
      const x = FARMS.x + Math.cos(a) * 48, z = FARMS.z + Math.sin(a) * 48;
      cyl(0.14, 0.18, 1.6, timber, fixed, x, 0.8, z, 6);
      const r = box(7, 0.14, 0.14, timberDk, fixed, x + Math.cos(a + Math.PI / 2) * 3.5, 1.15, z + Math.sin(a + Math.PI / 2) * 3.5, -(a + Math.PI / 2) + Math.PI / 2 * 0);
      r.rotation.y = -a;
      addCollider(x, z, 0.5);
    }
    for (let i = 0; i < 12; i++) {
      const a = i * 2.4, r = 12 + (i % 4) * 7;
      const x = FARMS.x + Math.cos(a) * r, z = FARMS.z + Math.sin(a) * r;
      cone(1.7, 2.6, straw, fixed, x, 1.3, z, 10); cyl(1.7, 1.7, 0.7, strawDk, fixed, x, 0.35, z, 10);
      addCollider(x, z, 1.8);
    }
    const bx = FARMS.x + 28, bz = FARMS.z - 22;                  // the big round barn
    cyl(5.8, 6.2, 4, clayDk, fixed, bx, 2, bz, 18); cone(7.6, 5, strawDk, fixed, bx, 6.5, bz, 18); box(2.6, 3.2, 0.3, dark, fixed, bx - 2.5, 1.6, bz + 5.9, -0.4);
    addCollider(bx, bz, 6.6); buildings++;
    for (const [cx, cz, ry] of [[FARMS.x - 20, FARMS.z + 30, 0.6], [FARMS.x + 40, FARMS.z + 20, -0.5], [MOOT.x + 80, MOOT.z + 14, 1.6]] as number[][]) {   // ox carts
      const g = new THREE.Group(); g.position.set(cx, 0, cz); g.rotation.y = ry; fixed.add(g);
      box(3.4, 0.4, 2, timber, g, 0, 1.0, 0);
      for (const s of [-1, 1]) { box(3.4, 0.7, 0.15, timberDk, g, 0, 1.5, s * 1); const w = cyl(0.85, 0.85, 0.2, timberDk, g, 0, 0.85, s * 1.15, 12); w.rotation.x = Math.PI / 2; }
      box(0.15, 0.15, 2.6, timber, g, -2.8, 0.9, 0).rotation.y = Math.PI / 2;
      for (let i = 0; i < 4; i++) box(0.7, 0.55, 0.7, straw, g, -1 + (i % 2) * 1.1, 1.6, -0.5 + Math.floor(i / 2) * 1.0);
      addCollider(cx, cz, 1.9); buildings++;
    }
  }

  // ---------- the hillfort: a wooden palisade with a gate gap, a watchtower, tents and a camp fire ----------
  {
    const R = 24, top = heightAt(HILLFORT.x, HILLFORT.z);
    const gy = (x: number, z: number) => heightAt(x, z);
    const n = 52;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const d = Math.atan2(Math.sin(a - HILLFORT_GAP), Math.cos(a - HILLFORT_GAP));
      if (Math.abs(d) < 0.16) continue;                            // the entrance
      const x = HILLFORT.x + Math.cos(a) * R, z = HILLFORT.z + Math.sin(a) * R, y = gy(x, z);
      const h = 4.2 + (i % 3) * 0.5;
      const logMat = i % 2 ? timber : timberDk;
      const log = cyl(0.42, 0.5, h, logMat, fixed, x, y + h / 2 - 0.2, z, 7);
      cone(0.45, 1.1, logMat, fixed, x, y + h + 0.3, z, 7);
      void log;
      if (i % 2 === 0) addCollider(x, z, 1.6);
    }
    for (const s of [-1, 1]) {                                     // gate posts with bronze tops
      const a = HILLFORT_GAP + s * 0.2;
      const x = HILLFORT.x + Math.cos(a) * R, z = HILLFORT.z + Math.sin(a) * R, y = gy(x, z);
      cyl(0.6, 0.7, 6.4, timber, fixed, x, y + 3.2, z, 8); cone(0.7, 1.3, bronze, fixed, x, y + 7, z, 8);
      addCollider(x, z, 1);
    }
    const tx = HILLFORT.x + Math.cos(HILLFORT_GAP + 2.2) * 15, tz = HILLFORT.z + Math.sin(HILLFORT_GAP + 2.2) * 15;   // the watchtower
    for (const [dx, dz] of [[-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6], [1.6, 1.6]]) cyl(0.25, 0.3, 9, timber, fixed, tx + dx, top + 4.5, tz + dz, 6);
    box(4.8, 0.4, 4.8, timberDk, fixed, tx, top + 9, tz); cone(3.6, 2.2, strawDk, fixed, tx, top + 11, tz, 4).rotation.y = Math.PI / 4;
    box(0.1, 2.2, 1.6, matB(0x1f1a14), fixed, tx + 2.5, top + 10.6, tz).rotation.y = 0;   // a dark flag
    addCollider(tx, tz, 2.6);
    for (let i = 0; i < 3; i++) {                                  // the thieves' tents
      const a = HILLFORT_GAP + Math.PI + (i - 1) * 0.9, x = HILLFORT.x + Math.cos(a) * 12, z = HILLFORT.z + Math.sin(a) * 12;
      const tent = cone(3.3, 4, i % 2 ? matB(0x5a4a3a) : matB(0x4a3a2c), fixed, x, top + 2, z, 6); tent.rotation.y = a;
      box(0.9, 1.9, 0.12, dark, fixed, x + Math.cos(a + Math.PI) * 2.4, top + 0.95, z + Math.sin(a + Math.PI) * 2.4).rotation.y = -a + Math.PI / 2;
      addCollider(x, z, 3);
    }
    cyl(1.2, 1.4, 0.4, stoneDk, fixed, HILLFORT.x + 2, top + 0.2, HILLFORT.z + 2, 10);       // the camp fire
    const fl = new THREE.Mesh(new THREE.ConeGeometry(0.7, 1.6, 8), new THREE.MeshBasicMaterial({ color: 0xff8a2e }));
    fl.userData.keep = true; at(fl, fixed, HILLFORT.x + 2, top + 1.2, HILLFORT.z + 2);
    addCollider(HILLFORT.x + 2, HILLFORT.z + 2, 1.5);
    buildings += 5;
  }

  // ---------- trees, bushes and rocks (instanced), wheat (instanced) ----------
  const trunkG = new THREE.CylinderGeometry(0.4, 0.55, 3, 6).translate(0, 1.5, 0);
  const crownG = new THREE.IcosahedronGeometry(2.4, 1).translate(0, 4.6, 0);
  const crownG2 = new THREE.IcosahedronGeometry(1.7, 0).translate(0.4, 6.4, 0);
  const rockG = new THREE.DodecahedronGeometry(1, 0);
  const spots: { x: number; z: number; s: number; dark: boolean }[] = [];
  const rocks: { x: number; z: number; s: number }[] = [];
  const free = (x: number, z: number, margin = 0) => {
    if (dist(x, z, MOOT) < 118 + margin) return false;
    if (dist(x, z, FARMS) < 52 + margin) return false;
    if (dist(x, z, HILLFORT) < 40 + margin) return false;
    if (dist(x, z, GATE_B) < 34 || dist(x, z, GATE_B_WEST) < 34) return false;
    for (const hm of HAMLETS) if (hm.land === 'B' && dist(x, z, hm) < hm.r + 6) return false;   // the second villages
    if (roadDistanceB(x, z) < 7 + margin) return false;
    if (Math.hypot(x - BC.x, z - BC.z) > 357) return false;
    return true;
  };
  let guard = 0;
  while (spots.length < 560 && guard++ < 40000) {                   // the dark Bear Woods
    const a = rng.range(0, Math.PI * 2), r = Math.sqrt(rng.next()) * BEAR_WOODS.r;
    const x = BEAR_WOODS.x + Math.cos(a) * r, z = BEAR_WOODS.z + Math.sin(a) * r;
    if (free(x, z, -2) || (dist(x, z, MOOT) >= 118 && roadDistanceB(x, z) >= 5 && Math.hypot(x - BC.x, z - BC.z) <= 357 && dist(x, z, GATE_B) >= 34)) spots.push({ x, z, s: rng.range(0.9, 1.7), dark: true });
  }
  guard = 0;
  const scattered = spots.length + 620;
  while (spots.length < scattered && guard++ < 40000) {
    const x = BC.x + rng.range(-355, 355), z = BC.z + rng.range(-355, 355);
    if (free(x, z)) spots.push({ x, z, s: rng.range(0.8, 1.4), dark: false });
  }
  guard = 0;
  while (rocks.length < 160 && guard++ < 40000) {
    const x = BC.x + rng.range(-355, 355), z = BC.z + rng.range(-355, 355);
    if (free(x, z, -2) && (dist(x, z, BEAR_WOODS) < 120 || rng.next() < 0.3)) rocks.push({ x, z, s: rng.range(0.7, 2.4) });
  }
  const trunks = new THREE.InstancedMesh(trunkG, matB(0x7a5230), spots.length);
  const crowns = new THREE.InstancedMesh(crownG, matB(0xffffff), spots.length);
  const crowns2 = new THREE.InstancedMesh(crownG2, matB(0x78a848), spots.length);
  const tmp = new THREE.Object3D();
  spots.forEach((p, i) => {
    tmp.position.set(p.x, heightAt(p.x, p.z), p.z); tmp.rotation.set(0, i, 0); tmp.scale.setScalar(p.s); tmp.updateMatrix();
    trunks.setMatrixAt(i, tmp.matrix); crowns.setMatrixAt(i, tmp.matrix); crowns2.setMatrixAt(i, tmp.matrix);
    crowns.setColorAt(i, new THREE.Color(p.dark ? 0x3d6b2f : 0x6a9a3a));
    addCollider(p.x, p.z, 0.6 * p.s);
    addCrown(p.x, p.z, 2.4 * p.s, 2.2 * p.s, 7.6 * p.s);
  });
  const rockMesh = new THREE.InstancedMesh(rockG, matB(0x9a948a), rocks.length);
  rocks.forEach((p, i) => {
    tmp.position.set(p.x, heightAt(p.x, p.z) + p.s * 0.3, p.z); tmp.rotation.set(0, i * 1.7, 0); tmp.scale.set(p.s, p.s * 0.7, p.s); tmp.updateMatrix();
    rockMesh.setMatrixAt(i, tmp.matrix);
    if (p.s > 1.1) addCollider(p.x, p.z, p.s * 0.85);
  });
  const wheatSpots: { x: number; z: number }[] = [];
  guard = 0;
  while (wheatSpots.length < 1600 && guard++ < 20000) {
    const a = rng.range(0, Math.PI * 2), r = Math.sqrt(rng.next()) * 46;
    const x = FARMS.x + Math.cos(a) * r, z = FARMS.z + Math.sin(a) * r;
    if (dist(x, z, { x: FARMS.x + 28, z: FARMS.z - 22 }) < 9 || roadDistanceB(x, z) < 3) continue;
    if (Math.abs(Math.sin((x - FARMS.x) * 0.5)) < 0.18) continue;   // rows with paths between them
    wheatSpots.push({ x, z });
  }
  const wheat = new THREE.InstancedMesh(new THREE.ConeGeometry(0.35, 1.4, 4).translate(0, 0.7, 0), matB(0xe0b43c), wheatSpots.length);
  wheatSpots.forEach((p, i) => { tmp.position.set(p.x, heightAt(p.x, p.z), p.z); tmp.rotation.set(0, i, 0); tmp.scale.setScalar(0.55 + (i % 5) * 0.07); tmp.updateMatrix(); wheat.setMatrixAt(i, tmp.matrix); });
  crowns.userData.sway = 1; crowns2.userData.sway = 1; wheat.userData.sway = 4;
  for (const im of [trunks, crowns, crowns2, rockMesh, wheat]) group.add(chunkInstanced(im));

  // far hills and clouds
  butterflies(group, FARMS.x - 10, FARMS.z, 90, 16);
  butterflies(group, BC.x + 60, BC.z - 60, 100, 10);
  const hills = new THREE.Group();
  for (let i = 0; i < 34; i++) {
    const a = (i / 34) * Math.PI * 2, r = 449 + (i % 3) * 25, h = 45 + ((i * 41) % 40);
    const m = new THREE.Mesh(new THREE.ConeGeometry(60, h, 7), matB(i % 2 ? 0x8f9a6a : 0x9aa078));
    m.position.set(BC.x + Math.cos(a) * r, h / 2 - 5, BC.z + Math.sin(a) * r);
    hills.add(m);
  }
  fixed.add(hills);
  const clouds = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }), 10);
  clouds.frustumCulled = false; group.add(clouds);
  const cloudPos = Array.from({ length: 10 }, () => ({ x: BC.x + rng.range(-560, 560), y: rng.range(120, 180), z: BC.z + rng.range(-560, 560), s: [rng.range(25, 45), rng.range(7, 11), rng.range(12, 20)] }));
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), p3 = new THREE.Vector3(), sc = new THREE.Vector3();
  let last = 0;
  const update = (t: number) => {
    const dt = Math.min(0.1, Math.max(0, t - last)); last = t;
    cloudPos.forEach((c, i) => {
      c.x += dt * (0.5 + (i % 3) * 0.4); if (c.x > BC.x + 580) c.x = BC.x - 580;
      clouds.setMatrixAt(i, m4.compose(p3.set(c.x, c.y, c.z), q.identity(), sc.set(c.s[0], c.s[1], c.s[2])));
    });
    clouds.instanceMatrix.needsUpdate = true;
  };
  update(0);
  return { update, counts: { buildings, trees: spots.length, fields: wheatSpots.length, stones, huts: huts.length } };
}

import { addLandDetail } from './groundDetail';
import * as THREE from 'three';
import { LAND_R_CENTER as C } from '../world/lands';
import { FORT_R, RUINS_R, GATE_R, FERN_R, RIVER_R, LAND_R_RADIUS, PORTAL_R, ROAD_R, TOWN_R, FALLS_R, heightR } from '../world/landR';
import { SIDE } from '../world/sidePlaces';
import { addCollider, addRectCollider } from '../world/colliders';
import { Rng } from '../core/rng';
import { at, box, cone, cyl, matP, sign } from './sceneryP';
import { flicker, registerAnimation, waveFlag } from './anim';
import { mergeStatic } from './mergeStatic';
import { paintVertexColors } from './cityZ';

const mix = (a: number[], b: number[], t: number) => a.map((v, i) => v + (b[i] - v) * Math.min(1, Math.max(0, t)));
const rgb = (c: number) => new THREE.Color(c).toArray().slice(0, 3);
const smooth = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const dist = (x: number, z: number, p: { x: number; z: number }) => Math.hypot(x - p.x, z - p.z);

/** Ground colours: deep green forest floor with darker patches, brown mud in the village, a blue-green river, mossy stone round the ruins, pale pools under the falls. */
function groundColor(x: number, z: number): number[] {
  const d = dist(x, z, C);
  let c = rgb(0x3f8a3a);
  c = mix(c, rgb(0x2f7a34), 0.5 + 0.5 * Math.sin(x * 0.09 + Math.sin(z * 0.07) * 2.2));
  c = mix(c, rgb(0x8a6a3a), (1 - smooth(TOWN_R.r * 0.6, TOWN_R.r * 1.1, dist(x, z, TOWN_R))) * 0.65);
  c = mix(c, rgb(0x5aa84a), (1 - smooth(FERN_R.r * 0.5, FERN_R.r * 1.1, dist(x, z, FERN_R))) * 0.5);
  c = mix(c, rgb(0x2a90b0), (1 - smooth(10, 30, dist(x, z, { x: RIVER_R.x + 14, z: RIVER_R.z + 4 }))) * 0.9);
  c = mix(c, rgb(0x6a8a5a), (1 - smooth(FALLS_R.r * 0.3, FALLS_R.r * 1.0, dist(x, z, FALLS_R))) * 0.5);
  c = mix(c, rgb(0x6a7a58), (1 - smooth(RUINS_R.r * 0.5, RUINS_R.r * 1.1, dist(x, z, RUINS_R))) * 0.7);
  c = mix(c, rgb(0x7a6a42), (1 - smooth(GATE_R.r * 0.4, GATE_R.r * 0.8, dist(x, z, GATE_R))) * 0.6);
  c = mix(c, rgb(0x4a5a3a), (1 - smooth(FORT_R.r * 0.4, FORT_R.r * 1.2, dist(x, z, FORT_R))) * 0.8);
  if (Math.abs(x - C.x) < 5 && z < C.z + 60 && z > C.z - 235) c = mix(c, rgb(0x8a6a3a), 0.6 * (1 - smooth(2.5, 5, Math.abs(x - C.x))));        // the muddy Jungle Path
  if (d > LAND_R_RADIUS - 20) c = mix(c, rgb(0x1f5a2a), smooth(LAND_R_RADIUS - 20, LAND_R_RADIUS + 40, d));
  return c;
}

function buildTerrain(): THREE.Mesh {
  const size = 820, seg = 164;
  const g = new THREE.PlaneGeometry(size, size, seg, seg).rotateX(-Math.PI / 2).translate(C.x, 0, C.z);
  const pos = g.getAttribute('position'), cols = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    pos.setY(i, heightR(x, z));
    const c = groundColor(x, z);
    cols[i * 3] = c[0]; cols[i * 3 + 1] = c[1]; cols[i * 3 + 2] = c[2];
  }
  g.setAttribute('color', new THREE.BufferAttribute(cols, 3)); g.computeVertexNormals();
  return new THREE.Mesh(g, new THREE.MeshToonMaterial({ vertexColors: true }));
}

export interface LandR { group: THREE.Group; update: (t: number) => void; counts: { buildings: number; trees: number; towers: number } }

const gy = (x: number, z: number) => heightR(x, z);
const glowRing = (parent: THREE.Object3D, x: number, z: number, color = 0xffd23a, r = 0.9) => {
  const m = new THREE.Mesh(new THREE.TorusGeometry(r, 0.07, 5, 18), new THREE.MeshBasicMaterial({ color })); m.rotation.x = Math.PI / 2; m.position.set(x, gy(x, z) + 0.25, z); m.userData.keep = true; parent.add(m); return m;
};

export function buildLandR(scene: THREE.Scene): LandR {
  const group = new THREE.Group();
  group.add(buildTerrain());
  const fixed = new THREE.Group();
  const rng = new Rng(11100);
  const bark = matP(0x6a4a2a), barkDk = matP(0x4a3220), leafA = matP(0x2f8a34), leafB = matP(0x4aa844), leafC = matP(0x1f6a2c), fern = matP(0x5ac04a), vine = matP(0x3a7a2a), woodC = matP(0xa87a3a), woodDk = matP(0x5a3a20),
    thatch = matP(0xc8a850), moss = matP(0x6a8a5a), stone = matP(0x8a9484), stoneDk = matP(0x5a6454), red = matP(0xd83a3a), yellow = matP(0xf0c830), blue = matP(0x2a8ad0), pink = matP(0xf070a8), orange = matP(0xf08a2a), purple = matP(0x9a4ad0),
    black = matP(0x1a1a20), white = matP(0xffffff), water = matP(0x2a98c0), cream = matP(0xf4ecd0), gold = matP(0xf0c030), goldDk = matP(0xb88a20);
  let buildings = 0, trees = 0, towers = 0;
  const animated: ((t: number) => void)[] = [];

  // ---------- light jungle rain: one Points object ----------
  {
    const n = 300, pos = new Float32Array(n * 3), seed = new Float32Array(n);
    for (let i = 0; i < n; i++) { seed[i] = rng.range(0, 1); pos[i * 3] = C.x + rng.range(-150, 150); pos[i * 3 + 1] = rng.range(0, 40); pos[i * 3 + 2] = C.z + rng.range(-100, 200); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const rain = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xc8e8ff, size: 2, sizeAttenuation: false, transparent: true, opacity: 0.7 })); rain.userData.keep = true; rain.frustumCulled = false; group.add(rain);
    animated.push((t) => { const a = g.getAttribute('position') as THREE.BufferAttribute; for (let i = 0; i < 300; i++) a.setY(i, ((pos[i * 3 + 1] - t * (14 + seed[i] * 8)) % 40 + 40) % 40); a.needsUpdate = true; });
  }

  // ---------- helpers ----------
  const jungleMats = [leafA, leafB, leafC];
  const bigTree = (x: number, z: number, s = 1, k = 0) => {                                         // a tall rainforest tree: thick trunk with root flares, a wide flat crown
    const y = gy(x, z);
    cyl(0.9 * s, 1.5 * s, 11 * s, bark, fixed, x, y + 5.5 * s, z, 7);
    for (let q = 0; q < 4; q++) { const a = q * 1.57 + k; box(0.5 * s, 2.6 * s, 2.6 * s, barkDk, fixed, x + Math.cos(a) * 1.1 * s, y + 1.2 * s, z + Math.sin(a) * 1.1 * s, -a); }
    at(new THREE.Mesh(new THREE.SphereGeometry(5.2 * s, 9, 6), jungleMats[k % 3]), fixed, x, y + 12.5 * s, z).scale.set(1.2, 0.55, 1.2);
    at(new THREE.Mesh(new THREE.SphereGeometry(3.4 * s, 8, 5), jungleMats[(k + 1) % 3]), fixed, x + 3 * s, y + 10.8 * s, z + 1.5 * s).scale.set(1.2, 0.6, 1.1);
    for (let q = 0; q < 2; q++) cyl(0.07 * s, 0.07 * s, 6 * s, vine, fixed, x + (q ? 3 : -2.4) * s, y + 8 * s, z + (q ? 1 : -1.5) * s, 3);
    addCollider(x, z, 1.5 * s); trees++;
  };
  const palm = (x: number, z: number, s = 1) => {                                                   // a small palm tree
    const y = gy(x, z); cyl(0.2 * s, 0.3 * s, 4.4 * s, woodC, fixed, x, y + 2.2 * s, z, 5);
    for (let k = 0; k < 6; k++) { const a = k / 6 * 6.28, m = cone(0.5 * s, 3 * s, k % 2 ? leafA : fern, fixed, x + Math.cos(a) * 1.2 * s, y + 4.5 * s, z + Math.sin(a) * 1.2 * s, 4); m.rotation.set(Math.sin(a) * 1.1, 0, -Math.cos(a) * 1.1); }
    addCollider(x, z, 0.5 * s); trees++;
  };
  const ferns = (x: number, z: number, s = 1) => { for (let k = 0; k < 5; k++) { const a = k / 5 * 6.28, m = cone(0.35 * s, 2.2 * s, k % 2 ? fern : leafB, fixed, x + Math.cos(a) * 0.6 * s, gy(x, z) + 1 * s, z + Math.sin(a) * 0.6 * s, 4); m.rotation.set(Math.sin(a) * 0.7, 0, -Math.cos(a) * 0.7); } };
  const mushroom = (x: number, z: number, s = 1, c: THREE.Material = red) => { const y = gy(x, z); cyl(0.2 * s, 0.25 * s, 0.9 * s, cream, fixed, x, y + 0.45 * s, z, 6); at(new THREE.Mesh(new THREE.SphereGeometry(0.7 * s, 8, 5, 0, 6.28, 0, 1.4), c), fixed, x, y + 0.9 * s, z); };
  const treehouse = (x: number, z: number, ry = 0, s = 1) => {                                      // a hut on stilts with a ladder and a thatched roof
    const y = gy(x, z), fx = Math.sin(ry), fz = Math.cos(ry);
    for (const [dx, dz] of [[-2.2, -2], [2.2, -2], [-2.2, 2], [2.2, 2]]) cyl(0.25 * s, 0.3 * s, 3.4 * s, woodDk, fixed, x + dx * s, y + 1.7 * s, z + dz * s, 5);
    box(6 * s, 0.4 * s, 5.4 * s, woodC, fixed, x, y + 3.5 * s, z, ry); box(5.2 * s, 2.4 * s, 4.6 * s, woodC, fixed, x, y + 5 * s, z, ry);
    box(1.2 * s, 1.8 * s, 0.15, woodDk, fixed, x + fx * 2.35 * s, y + 4.6 * s, z + fz * 2.35 * s, ry);
    cone(4.6 * s, 2.6 * s, thatch, fixed, x, y + 7.5 * s, z, 4).rotation.y = Math.PI / 4 + ry;
    box(0.2, 3.4 * s, 0.6, woodDk, fixed, x + fx * 3.3 * s, y + 1.7 * s, z + fz * 3.3 * s, ry).rotation.x = -0.25;
    box(1.1 * s, 0.9 * s, 0.12, blue, fixed, x + fx * 2.35 * s + Math.cos(ry) * 1.8 * s, y + 5.3 * s, z + fz * 2.35 * s - Math.sin(ry) * 1.8 * s, ry);
    addRectCollider(x, z, 6.4 * s, 5.8 * s, ry, 1.2); buildings++;
  };
  const ruinPillar = (x: number, z: number, h = 5, s = 1) => { const y = gy(x, z); cyl(0.9 * s, 1.1 * s, h, stone, fixed, x, y + h / 2, z, 6); box(2.4 * s, 0.5, 2.4 * s, stoneDk, fixed, x, y + h + 0.25, z); at(new THREE.Mesh(new THREE.SphereGeometry(0.9 * s, 5, 4), moss), fixed, x, y + h, z).scale.set(1.2, 0.5, 1.2); addCollider(x, z, 1.1 * s); };
  const torch = (x: number, z: number, s = 1) => {
    const y = gy(x, z); cyl(0.1 * s, 0.14 * s, 3 * s, woodDk, fixed, x, y + 1.5 * s, z, 5);
    const o = new THREE.Mesh(new THREE.ConeGeometry(0.35 * s, 0.9 * s, 6), new THREE.MeshBasicMaterial({ color: 0xff9a2a })); o.position.set(x, y + 3.3 * s, z); o.userData.keep = true; group.add(o); flicker(o, x);
  };
  const log = (x: number, z: number, ry = 0) => { cyl(0.5, 0.5, 4, bark, fixed, x, gy(x, z) + 0.5, z, 6).rotation.set(0, ry, Math.PI / 2); addCollider(x, z, 1.1); };
  const clear = (x: number, z: number, pad = 10) => [TOWN_R, FERN_R, RIVER_R, FALLS_R, GATE_R, FORT_R].every((p) => dist(x, z, p) > p.r + pad - 12) && Math.abs(x - C.x) > 7;
  const isQuestSpot = (x: number, z: number, r = 5) => ([] as { x: number; z: number }[]).concat(SIDE.ridols, SIDE.rbaskets, SIDE.rorchids, SIDE.rpaddles, SIDE.rcrystals, SIDE.rfrogs, SIDE.rmonkeys).some((p) => dist(x, z, p) < r);

  // ---------- Rootwick Village: treehouses round a square, a market, a big fig tree, a flag ----------
  {
    const P = TOWN_R;
    for (let i = 0; i < 10; i++) {
      const a = i / 10 * Math.PI * 2 + 0.3, x = P.x + Math.cos(a) * 38, z = P.z + Math.sin(a) * 30;
      if (dist(x, z, SIDE.raya) < 14 || dist(x, z, SIDE.rafi) < 10 || dist(x, z, SIDE.rory) < 8 || dist(x, z, SIDE.remy) < 8 || dist(x, z, SIDE.rosie) < 8) continue;
      treehouse(x, z, -a + Math.PI / 2 + Math.PI, 0.9 + (i % 3) * 0.08);
    }
    sign(fixed, 'Rootwick', 6.4, 1.1, P.x, gy(P.x, P.z - 40) + 7.4, P.z - 40, '#1a3a10', '#e8ffc0', '#6ac040');
    cyl(0.25, 0.3, 7, woodDk, fixed, P.x - 3.5, gy(P.x - 3.5, P.z - 40) + 3.5, P.z - 40, 6); cyl(0.25, 0.3, 7, woodDk, fixed, P.x + 3.5, gy(P.x + 3.5, P.z - 40) + 3.5, P.z - 40, 6);
    for (const [dx, dz, c] of [[-22, 10, red], [-8, 14, blue], [8, 14, yellow]] as [number, number, THREE.Material][]) {          // the market: three stalls with awnings
      const x = P.x + dx, z = P.z + dz, y = gy(x, z);
      box(4.2, 1, 2, woodC, fixed, x, y + 0.5, z); for (const s of [-1, 1]) cyl(0.12, 0.12, 2.8, woodDk, fixed, x + s * 1.9, y + 1.4, z - 0.8, 5);
      box(4.8, 0.15, 3, c, fixed, x, y + 2.9, z - 0.3).rotation.x = 0.2;
      for (let k = 0; k < 4; k++) at(new THREE.Mesh(new THREE.SphereGeometry(0.3, 5, 4), [orange, yellow, red, purple][k]), fixed, x - 1.2 + k * 0.8, y + 1.2, z);
      addRectCollider(x, z, 4.4, 2.2, 0, 1.2);
    }
    sign(fixed, "Rita's shop", 4.4, 1, P.x - 22, gy(P.x - 22, P.z + 10) + 4.1, P.z + 10, '#1a3a10', '#e8ffc0', '#6ac040');
    bigTree(P.x + 6, P.z - 4, 1.0, 1);
    waveFlag(group, 1.6, 3.4, 0x2fa84a, P.x + 16, gy(P.x + 16, P.z - 20) + 9.6, P.z - 20); cyl(0.12, 0.14, 9, woodDk, fixed, P.x + 15.2, gy(P.x + 15.2, P.z - 20) + 4.5, P.z - 20, 5);
    palm(P.x - 24, P.z + 26, 1.1); palm(P.x + 24, P.z + 24, 1); ferns(P.x + 22, P.z - 2, 1.2); mushroom(P.x - 26, P.z + 8, 1.4); mushroom(P.x + 27, P.z + 14, 1.1, orange);
    for (const s of [-1, 1]) torch(P.x + s * 7, P.z - 36, 1.2);
    buildings++;
  }

  // ---------- Fern Gully: waist-high ferns, fruit trees, mushrooms, big flowers ----------
  {
    const P = FERN_R;
    for (let i = 0; i < 26; i++) { const a = rng.range(0, 6.28), r = rng.range(6, P.r + 16), x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r; if (isQuestSpot(x, z, 6) || dist(x, z, SIDE.rafi) < 7 || dist(x, z, SIDE.fruitGuard) < 7) continue; ferns(x, z, rng.range(0.9, 1.5)); }
    for (let i = 0; i < 8; i++) { const a = rng.range(0, 6.28), r = rng.range(14, P.r + 18), x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r; if (isQuestSpot(x, z, 6) || dist(x, z, SIDE.fruitGuard) < 8) continue; palm(x, z, rng.range(0.9, 1.3)); }
    for (let i = 0; i < 8; i++) { const a = rng.range(0, 6.28), r = rng.range(8, P.r + 10), x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r; if (isQuestSpot(x, z, 6)) continue; mushroom(x, z, rng.range(1, 2), i % 2 ? red : purple); }
    for (let i = 0; i < 5; i++) { const x = P.x - 30 + i * 14, z = P.z - 38 + (i % 2) * 5; if (isQuestSpot(x, z, 8)) continue; bigTree(x, z, 1.0, i); }
    sign(fixed, 'Fern Gully', 5, 0.9, P.x, gy(P.x, P.z + 34) + 4.5, P.z + 34, '#1a3a10', '#e8ffc0', '#6ac040');
  }

  // ---------- Rapids River: a blue-green river pool, stepping stones, a rope bridge, canoes ----------
  {
    const P = RIVER_R, px = P.x + 14, pz = P.z + 4, py = gy(px, pz);
    cyl(17, 17, 0.2, water, fixed, px, py + 2.45, pz, 28);
    for (let k = 0; k < 6; k++) { const a = k * 1.05 + 0.3; cyl(1.2, 1.4, 0.4, stone, fixed, px + Math.cos(a) * 6, py + 2.6, pz + Math.sin(a) * 6, 6); }
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28, x = px + Math.cos(a) * 18.5, z = pz + Math.sin(a) * 18.5; at(new THREE.Mesh(new THREE.DodecahedronGeometry(1.3, 0), i % 2 ? stone : moss), fixed, x, gy(x, z) + 0.6, z); ferns(x + 1.5, z, 1); }
    for (let k = 0; k < 2; k++) { const cx = px - 3 + k * 9, cz = pz + 20 + k * 2; cyl(0.5, 0.7, 4.6, woodC, fixed, cx, py + 2.7, cz, 6).rotation.set(0, 0, Math.PI / 2); }
    treehouse(P.x - 30, P.z + 26, 0.4, 0.8);
    for (let i = 0; i < 8; i++) { const a = rng.range(0, 6.28), r = rng.range(24, P.r + 20), x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r; if (dist(x, z, { x: px, z: pz }) < 24 || isQuestSpot(x, z, 6) || dist(x, z, SIDE.rio) < 6 || dist(x, z, SIDE.paddleGuard) < 6 || dist(x, z, { x: P.x - 30, z: P.z + 26 }) < 8) continue; bigTree(x, z, rng.range(0.8, 1.1), i); }
    sign(fixed, 'Rapids River', 5, 0.9, P.x, gy(P.x, P.z + 34) + 4.5, P.z + 34, '#1a3a10', '#e8ffc0', '#6ac040');
  }

  // ---------- Rainbow Falls: a tall cliff with a waterfall, a pool, a rainbow arch ----------
  {
    const P = FALLS_R, y = gy(P.x, P.z);
    box(30, 22, 10, stone, fixed, P.x, y + 11, P.z - 14); box(32, 1.2, 12, moss, fixed, P.x, y + 22.6, P.z - 14); box(22, 14, 2, matP(0x8ad8f0), fixed, P.x, y + 14, P.z - 8.6);
    cyl(11, 11, 0.4, water, fixed, P.x, y + 0.6, P.z + 2, 20); addRectCollider(P.x, P.z - 14, 31, 11, 0, 1.4);
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28, x = P.x + Math.cos(a) * 11.5, z = P.z + 2 + Math.sin(a) * 11.5; if (z < P.z - 6 || dist(x, z, SIDE.rue) < 6) continue; at(new THREE.Mesh(new THREE.DodecahedronGeometry(1.3, 0), moss), fixed, x, gy(x, z) + 0.6, z); }
    const cols = [0xff4a4a, 0xff9a2a, 0xf0e030, 0x4ac84a, 0x3a8ad0, 0x8a4ad0];
    cols.forEach((c, i) => { const arc = new THREE.Mesh(new THREE.TorusGeometry(14 - i * 0.9, 0.45, 4, 24, Math.PI), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.55, depthWrite: false })); arc.position.set(P.x, y + 4, P.z + 6); arc.userData.keep = true; group.add(arc); });
    for (let i = 0; i < 10; i++) { const x = P.x - 6 + i * 0.5, z = P.z + 34 - i * 2.4; box(5, 0.4, 1.2, stoneDk, fixed, x, gy(x, z) + 0.2, z, 0.1); }
    for (const s of [-1, 1]) torch(P.x + s * 6, P.z + 30, 1.2);
    sign(fixed, 'Rainbow Falls', 5.4, 0.9, P.x, y + 3.5, P.z + 28, '#1a3a10', '#e8ffc0', '#6ac040');
    for (let k = 0; k < 4; k++) { const a = k / 4 * 6.28 + 0.8, x = P.x + Math.cos(a) * 28, z = P.z + 6 + Math.sin(a) * 26; if (dist(x, z, SIDE.rue) < 6 || dist(x, z, SIDE.fallsGuard) < 8 || z < P.z - 6) continue; bigTree(x, z, 0.9, k); }
    buildings++;
  }

  // ---------- the Mossy Ruins: a ring of broken pillars, steps and a mossy altar ----------
  {
    const P = RUINS_R;
    for (let i = 0; i < 70; i++) {
      const a = rng.range(0, 6.28), r = Math.sqrt(rng.range(0.02, 1)) * (P.r + 25), x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r;
      if (isQuestSpot(x, z, 5) || dist(x, z, SIDE.orchidGuard) < 9 || dist(x, z, SIDE.ronan) < 10) continue;
      if (i % 5) bigTree(x, z, rng.range(0.8, 1.2), i); else ruinPillar(x, z, rng.range(2.5, 5.5), 0.9);
    }
    const ax = P.x + 6, az = P.z - 6, ay = gy(ax, az);
    box(9, 1, 7, stoneDk, fixed, ax, ay + 0.5, az); box(7, 1, 5, stone, fixed, ax, ay + 1.5, az); box(5, 1.4, 3, moss, fixed, ax, ay + 2.7, az); addRectCollider(ax, az, 9.4, 7.4, 0, 1.2); buildings++;
    for (let k = 0; k < 4; k++) ruinPillar(ax - 8 + k * 5.4, az + 8, 6, 1);
    sign(fixed, "Ronan's ruins", 4.8, 0.9, SIDE.ronan.x, gy(SIDE.ronan.x, SIDE.ronan.z) + 4.6, SIDE.ronan.z + 3.6, '#1a2a10', '#e8ffc0', '#6ac040');
  }

  // ---------- the Jungle Path: torches, ferns, mushrooms, fallen logs, palms ----------
  for (let k = 0; k < 16; k++) {
    const z = C.z + 28 - k * 15;
    for (const side of [-1, 1]) {
      const x = C.x + side * (9 + (k % 3) * 1.6);
      if (z < GATE_R.z + 8 && z > GATE_R.z - 8) continue;
      if (isQuestSpot(x, z, 4)) continue;
      if (k % 4 === 0) torch(C.x + side * 7, z, 1.2); else if (k % 4 === 2) bigTree(x + side * 4, z, 0.9, k); else if (k % 2) palm(x, z, 0.9); else ferns(x, z, 1.1);
    }
  }
  for (let i = 0; i < 90; i++) {
    const a = rng.range(0, 6.28), r = rng.range(60, 300), x = C.x + Math.cos(a) * r, z = C.z + Math.sin(a) * r;
    if (!clear(x, z, 12) || dist(x, z, RUINS_R) < RUINS_R.r + 10 || dist(x, z, ROAD_R) < 20 || isQuestSpot(x, z, 5) || dist(x, z, RIVER_R) < RIVER_R.r + 14 || dist(x, z, FERN_R) < FERN_R.r + 10) continue;
    if (i % 4 < 2) bigTree(x, z, rng.range(0.8, 1.3), i); else if (i % 4 === 2) palm(x, z, rng.range(0.9, 1.3)); else if (i % 8 === 3) mushroom(x, z, rng.range(1, 2), i % 3 ? red : orange); else log(x, z, rng.range(0, 3));
  }

  // ---------- the Vine Gate: two huge hollow tree trunks joined by a thick vine arch ----------
  {
    const P = GATE_R, gz = P.z - 4, y = gy(P.x, gz);
    for (const s of [-1, 1]) {
      const x = P.x + s * 11; cyl(3, 3.8, 18, bark, fixed, x, gy(x, gz) + 9, gz, 8); at(new THREE.Mesh(new THREE.SphereGeometry(6, 8, 5), leafA), fixed, x, gy(x, gz) + 19, gz).scale.set(1, 0.6, 1); addCollider(x, gz, 3.8); torch(P.x + s * 7, gz + 5, 1.4);
      for (let i = 0; i < 6; i++) { const wx = P.x + s * (18 + i * 8), wz = gz + Math.sin(i) * 1.5; at(new THREE.Mesh(new THREE.SphereGeometry(4.6, 7, 5), i % 2 ? leafC : leafA), fixed, wx, gy(wx, wz) + 2.2, wz).scale.set(1.2, 0.9, 1); addCollider(wx, wz, 4.2); }
    }
    box(24, 2.2, 3.2, bark, fixed, P.x, y + 17, gz);
    const arch = new THREE.Mesh(new THREE.TorusGeometry(8.5, 0.7, 6, 24, Math.PI), new THREE.MeshBasicMaterial({ color: 0x5ad84a })); arch.position.set(P.x, y + 8, gz); arch.userData.keep = true; group.add(arch);
    sign(fixed, 'Vine Gate', 6, 1.2, P.x, y + 17, gz + 1.9, '#0a2a08', '#e8ffc0', '#6ac040');
    waveFlag(group, 2.6, 1.6, 0x2fa84a, SIDE.rGate.x + 1.4, gy(SIDE.rGate.x, SIDE.rGate.z) + 7.2, SIDE.rGate.z);
    cyl(0.12, 0.14, 7.6, woodDk, fixed, SIDE.rGate.x, gy(SIDE.rGate.x, SIDE.rGate.z) + 3.8, SIDE.rGate.z, 5);
    glowRing(group, SIDE.rGate.x, SIDE.rGate.z, 0xffd23a, 1.6);
    buildings++;
  }

  // ---------- Rokko's Treetop Fortress: a giant tree with a wooden fortress in its crown, rope ladders and totems ----------
  {
    const P = FORT_R, y = gy(P.x, P.z), vz = P.z - 40;
    cyl(7, 10, 30, bark, fixed, P.x, y + 15, vz, 10); for (let q = 0; q < 6; q++) { const a = q * 1.05; box(1.4, 8, 8, barkDk, fixed, P.x + Math.cos(a) * 8, y + 3.6, vz + Math.sin(a) * 8, -a); }
    at(new THREE.Mesh(new THREE.SphereGeometry(20, 10, 7), leafA), fixed, P.x, y + 40, vz).scale.set(1.3, 0.5, 1.3); at(new THREE.Mesh(new THREE.SphereGeometry(11, 8, 6), leafB), fixed, P.x + 10, y + 36, vz + 5).scale.set(1.2, 0.6, 1.1);
    box(26, 1, 18, woodC, fixed, P.x, y + 28, vz); box(14, 6, 10, woodC, fixed, P.x, y + 31.5, vz); cone(10, 5, thatch, fixed, P.x, y + 37, vz, 4).rotation.y = Math.PI / 4;
    for (const [dx, dz, h] of [[-22, 6, 10], [22, 6, 10], [-20, -14, 9], [20, -14, 9]]) { cyl(1.1, 1.4, h, woodDk, fixed, P.x + dx, y + h / 2, vz + dz, 6); at(new THREE.Mesh(new THREE.SphereGeometry(1.5, 6, 5), red), fixed, P.x + dx, y + h + 1, vz + dz); addCollider(P.x + dx, vz + dz, 1.8); }
    box(8, 10, 0.8, woodDk, fixed, P.x, y + 5, vz + 10.4); box(9, 0.8, 1, gold, fixed, P.x, y + 10.4, vz + 10.4);
    sign(fixed, "Rokko's Treetop Fortress", 12, 1.6, P.x, y + 13, vz + 11.4, '#0a1a04', '#e8ffc0', '#6ac040');
    addCollider(P.x, vz, 10); towers++; buildings++;
    for (const [dx, dz] of [[-14, 14], [14, 14], [0, 22]]) torch(P.x + dx, P.z + dz, 1.4);
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28, x = P.x + Math.cos(a) * 28, z = P.z + Math.sin(a) * 18 + 4; if (z < vz + 16) continue; mushroom(x, z, 2.4, i % 2 ? red : purple); }
    waveFlag(group, 3, 2, 0x2fa84a, P.x, y + 48, vz); cyl(0.2, 0.25, 8, woodDk, fixed, P.x, y + 44, vz, 5);
  }

  // ---------- glowing quest things (gold rings mark the places to walk into) ----------
  SIDE.ridols.forEach((p) => { const y = gy(p.x, p.z); cyl(0.5, 0.7, 1.2, stoneDk, fixed, p.x, y + 0.6, p.z, 6); const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.8, 0), new THREE.MeshBasicMaterial({ color: 0xffd23a })); s.position.set(p.x, y + 2.1, p.z); s.scale.y = 1.4; s.userData.keep = true; group.add(s); animated.push((t) => { s.rotation.y = t; }); glowRing(group, p.x, p.z, 0xffd23a, 1.5); });
  SIDE.rbaskets.forEach((p) => { const y = gy(p.x, p.z); cyl(0.9, 0.7, 0.9, woodC, fixed, p.x, y + 0.5, p.z, 8); for (let k = 0; k < 4; k++) at(new THREE.Mesh(new THREE.SphereGeometry(0.3, 5, 4), [orange, yellow, red, purple][k]), fixed, p.x + (k % 2 - 0.5) * 0.7, y + 1.05, p.z + (k > 1 ? 0.4 : -0.4)); glowRing(group, p.x, p.z, 0xffd23a, 1.4); });
  SIDE.rorchids.forEach((p) => { const y = gy(p.x, p.z); cyl(0.06, 0.08, 1.4, vine, fixed, p.x, y + 0.7, p.z, 4); for (let k = 0; k < 5; k++) { const a = k * 1.26; cone(0.3, 0.7, pink, fixed, p.x + Math.cos(a) * 0.4, y + 1.5, p.z + Math.sin(a) * 0.4, 5).rotation.x = 0.4; } glowRing(group, p.x, p.z, 0xffd23a, 1.3); });
  SIDE.rpaddles.forEach((p, i) => { const y = gy(p.x, p.z); cyl(0.12, 0.12, 3, woodC, fixed, p.x, y + 1.5, p.z, 5).rotation.z = 0.3; box(0.2, 1.2, 0.9, orange, fixed, p.x - 0.5, y + 3, p.z, i); glowRing(group, p.x, p.z, 0x7ad0ff, 1.5); });
  SIDE.rcrystals.forEach((p, i) => { const y = gy(p.x, p.z); for (let k = 0; k < 3; k++) cone(0.5, 1.8 - k * 0.3, [pink, blue, yellow][(i + k) % 3], fixed, p.x + (k - 1) * 0.6, y + 0.9, p.z + (k % 2) * 0.4, 5); glowRing(group, p.x, p.z, 0xffd23a, 1.4); });
  SIDE.rfrogs.forEach((p) => { const y = gy(p.x, p.z); at(new THREE.Mesh(new THREE.SphereGeometry(0.6, 7, 5), matP(0x3ae04a)), fixed, p.x, y + 0.6, p.z).scale.set(1.2, 0.8, 1); for (const dz of [-0.25, 0.25]) at(new THREE.Mesh(new THREE.SphereGeometry(0.2, 5, 4), yellow), fixed, p.x + 0.3, y + 1.1, p.z + dz); glowRing(group, p.x, p.z, 0xffd23a, 1.2); });
  SIDE.rmonkeys.forEach((p) => { const y = gy(p.x, p.z); at(new THREE.Mesh(new THREE.SphereGeometry(0.7, 8, 6), matP(0x8a5a30)), fixed, p.x, y + 0.8, p.z); at(new THREE.Mesh(new THREE.SphereGeometry(0.45, 6, 5), matP(0xd8a870)), fixed, p.x + 0.3, y + 1.6, p.z); for (const dz of [-0.4, 0.4]) at(new THREE.Mesh(new THREE.SphereGeometry(0.2, 5, 4), matP(0x8a5a30)), fixed, p.x + 0.3, y + 1.8, p.z + dz); cyl(0.08, 0.08, 1.4, matP(0x8a5a30), fixed, p.x - 0.8, y + 0.9, p.z, 4).rotation.z = 0.8; glowRing(group, p.x, p.z, 0x7aff8a, 1.3); });

  // ---------- signposts ----------
  const post = (x: number, z: number, text: string) => { cyl(0.15, 0.18, 3.2, woodDk, fixed, x, gy(x, z) + 1.6, z, 5); sign(fixed, text, 4.8, 0.9, x, gy(x, z) + 3.4, z, '#1a3a10', '#e8ffc0', '#6ac040'); };
  post(TOWN_R.x + 6, TOWN_R.z - 46, 'Treetop Fort  >'); post(C.x - 62, C.z + 20, 'Fern Gully  <'); post(C.x + 62, C.z + 28, 'River  >'); post(PORTAL_R.x + 5, PORTAL_R.z - 4, 'Home  <');

  // ---------- the glowing ring that leads home ----------
  const portal = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(3, 0.35, 10, 36), new THREE.MeshBasicMaterial({ color: 0xffd23a }));
  const film = new THREE.Mesh(new THREE.CircleGeometry(2.8, 32), new THREE.MeshBasicMaterial({ color: 0xfff3b0, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false }));
  portal.add(ring, film); portal.position.set(PORTAL_R.x, gy(PORTAL_R.x, PORTAL_R.z) + 3.4, PORTAL_R.z); group.add(portal);
  sign(fixed, 'Way home', 5, 1, PORTAL_R.x, gy(PORTAL_R.x, PORTAL_R.z) + 7.4, PORTAL_R.z, '#2a2a22', '#ffe27a', '#e0b030');
  animated.push((t) => { portal.rotation.y = t * 0.8; ring.rotation.z = t; film.scale.setScalar(1 + Math.sin(t * 3) * 0.05); });

  paintVertexColors(fixed);
  group.add(mergeStatic(fixed));
  registerAnimation((t) => { if (group.visible) animated.forEach((f) => f(t)); });
  scene.add(group);
  addLandDetail(group, 'R');
  return { group, update: () => {}, counts: { buildings, trees, towers } };
}

import { addLandDetail } from './groundDetail';
import * as THREE from 'three';
import { LAND_Y_CENTER as C } from '../world/lands';
import { DEN_Y, VALLEY_Y, GATE_Y, PASTURE_Y, LAKE_Y, LAND_Y_RADIUS, PORTAL_Y, ROAD_Y, TOWN_Y, PEAK_Y, heightY } from '../world/landY';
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

/** Ground colours: pale mountain grass with grey rock and snow patches, warm tan in the village, green pasture, a frozen blue lake, white snow on the peak, grey valley stone, an icy blue floor round the Den. */
function groundColor(x: number, z: number): number[] {
  const d = dist(x, z, C);
  let c = rgb(0x8aa070);
  c = mix(c, rgb(0x9a9a8a), 0.5 + 0.5 * Math.sin(x * 0.08 + Math.sin(z * 0.06) * 2.4));
  c = mix(c, rgb(0xe8eef4), 0.35 * (0.5 + 0.5 * Math.sin(x * 0.045 - z * 0.05)));
  c = mix(c, rgb(0xb89a70), (1 - smooth(TOWN_Y.r * 0.6, TOWN_Y.r * 1.1, dist(x, z, TOWN_Y))) * 0.7);
  c = mix(c, rgb(0x7ab860), (1 - smooth(PASTURE_Y.r * 0.5, PASTURE_Y.r * 1.1, dist(x, z, PASTURE_Y))) * 0.6);
  c = mix(c, rgb(0xa8d8f0), (1 - smooth(10, 30, dist(x, z, { x: LAKE_Y.x + 14, z: LAKE_Y.z + 4 }))) * 0.9);
  c = mix(c, rgb(0xf4f8fc), (1 - smooth(PEAK_Y.r * 0.3, PEAK_Y.r * 1.0, dist(x, z, PEAK_Y))) * 0.8);
  c = mix(c, rgb(0x8a8e94), (1 - smooth(VALLEY_Y.r * 0.5, VALLEY_Y.r * 1.1, dist(x, z, VALLEY_Y))) * 0.6);
  c = mix(c, rgb(0x9aa0a8), (1 - smooth(GATE_Y.r * 0.4, GATE_Y.r * 0.8, dist(x, z, GATE_Y))) * 0.6);
  c = mix(c, rgb(0xb8d8f0), (1 - smooth(DEN_Y.r * 0.4, DEN_Y.r * 1.2, dist(x, z, DEN_Y))) * 0.8);
  if (Math.abs(x - C.x) < 5 && z < C.z + 60 && z > C.z - 235) c = mix(c, rgb(0x8a7a64), 0.6 * (1 - smooth(2.5, 5, Math.abs(x - C.x))));        // Yonder Pass
  if (d > LAND_Y_RADIUS - 20) c = mix(c, rgb(0xf0f4f8), smooth(LAND_Y_RADIUS - 20, LAND_Y_RADIUS + 40, d));
  return c;
}

function buildTerrain(): THREE.Mesh {
  const size = 820, seg = 164;
  const g = new THREE.PlaneGeometry(size, size, seg, seg).rotateX(-Math.PI / 2).translate(C.x, 0, C.z);
  const pos = g.getAttribute('position'), cols = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    pos.setY(i, heightY(x, z));
    const c = groundColor(x, z);
    cols[i * 3] = c[0]; cols[i * 3 + 1] = c[1]; cols[i * 3 + 2] = c[2];
  }
  g.setAttribute('color', new THREE.BufferAttribute(cols, 3)); g.computeVertexNormals();
  return new THREE.Mesh(g, new THREE.MeshToonMaterial({ vertexColors: true }));
}

export interface LandY { group: THREE.Group; update: (t: number) => void; counts: { buildings: number; trees: number; towers: number } }

const gy = (x: number, z: number) => heightY(x, z);
const glowRing = (parent: THREE.Object3D, x: number, z: number, color = 0xffd23a, r = 0.9) => {
  const m = new THREE.Mesh(new THREE.TorusGeometry(r, 0.07, 5, 18), new THREE.MeshBasicMaterial({ color })); m.rotation.x = Math.PI / 2; m.position.set(x, gy(x, z) + 0.25, z); m.userData.keep = true; parent.add(m); return m;
};

export function buildLandY(scene: THREE.Scene): LandY {
  const group = new THREE.Group();
  group.add(buildTerrain());
  const fixed = new THREE.Group();
  const rng = new Rng(24700);
  const rock = matP(0x8a8e98), rockDk = matP(0x5a5e68), snow = matP(0xf4f8fc), ice = matP(0xa8d8f0), iceDk = matP(0x6ab0e0), stone = matP(0xb8b0a4), wood = matP(0x8a6a3a), woodDk = matP(0x5a3a20), plaster = matP(0xf0e8d8), red = matP(0xc83a3a), gold = matP(0xf0c030), blue = matP(0x3a6ac8), green = matP(0x3a8a5a), pine = matP(0x2a5a3a), yakBr = matP(0x4a3224), yakLt = matP(0x6a4a34), cream = matP(0xe8dcc0), black = matP(0x2a2a34), iron = matP(0x6a6a78), pink = matP(0xe83aa0);
  const flagCols = [blue, snow, red, green, gold];
  let buildings = 0, trees = 0, towers = 0;
  const animated: ((t: number) => void)[] = [];
  const spots: { x: number; z: number }[] = [];
  for (const k of ['ybells', 'yyaks', 'yscarves', 'ysleds', 'yropes', 'ykettles', 'ydumplings']) spots.push(...((SIDE as any)[k] as { x: number; z: number }[]));
  for (const k of ['yGate', 'yTownGuard', 'peakGuard', 'yDen', 'yakGuard', 'scarfGuard', 'slideGuard', 'kettleGuard', 'dumplingGuard', 'yusuf', 'yvonne', 'yago', 'yorick', 'yelena', 'yan']) spots.push((SIDE as any)[k]);
  const free = (x: number, z: number, r = 6) => !spots.some((p) => dist(x, z, p) < r) && Math.abs(x - C.x) > 6;
  const gh = (x: number, z: number) => heightY(x, z);

  // ---------- drifting snowflakes: one Points object ----------
  {
    const n = 240, pos = new Float32Array(n * 3), seed = new Float32Array(n);
    for (let i = 0; i < n; i++) { seed[i] = rng.range(0, 1); pos[i * 3] = C.x + rng.range(-160, 160); pos[i * 3 + 1] = rng.range(0, 30); pos[i * 3 + 2] = C.z + rng.range(-100, 200); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const sp = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 3.5, sizeAttenuation: false, transparent: true, opacity: 0.9 })); sp.userData.keep = true; sp.frustumCulled = false; group.add(sp);
    animated.push((t) => { const a = g.getAttribute('position') as THREE.BufferAttribute; for (let i = 0; i < 240; i++) { a.setY(i, ((pos[i * 3 + 1] - t * (0.8 + seed[i]) * 1.4) % 30 + 30) % 30); a.setX(i, pos[i * 3] + Math.sin(t * 0.5 + i) * 3); } a.needsUpdate = true; });
  }

  // ---------- helpers ----------
  const lantern = (x: number, z: number, s = 1) => {
    const y = gh(x, z); cyl(0.1 * s, 0.14 * s, 3 * s, woodDk, fixed, x, y + 1.5 * s, z, 5);
    const o = new THREE.Mesh(new THREE.SphereGeometry(0.4 * s, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffd080 })); o.position.set(x, y + 3.3 * s, z); o.userData.keep = true; group.add(o); flicker(o, x);
  };
  const flagpole = (x: number, z: number, c: number) => { cyl(0.12, 0.14, 9, woodDk, fixed, x, gh(x, z) + 4.5, z, 5); waveFlag(group, 1.6, 3.4, c, x + 0.8, gh(x, z) + 9.6, z); };
  const prayerFlags = (x1: number, z1: number, x2: number, z2: number, h = 7) => {                       // a string of coloured prayer flags between two poles
    for (const [x, z] of [[x1, z1], [x2, z2]]) cyl(0.12, 0.16, h, woodDk, fixed, x, gh(x, z) + h / 2, z, 5);
    const n = 8; for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, x = x1 + (x2 - x1) * t, z = z1 + (z2 - z1) * t, y = gh(x, z) + h - 0.4 - Math.sin(t * Math.PI) * -0.6 - 0.9; box(0.9, 0.9, 0.06, flagCols[i % 5], fixed, x, y, z, Math.atan2(x2 - x1, z2 - z1)); }
  };
  const pineTree = (x: number, z: number, s = 1) => { const y = gh(x, z); cyl(0.4 * s, 0.55 * s, 3 * s, woodDk, fixed, x, y + 1.5 * s, z, 5); for (let k = 0; k < 3; k++) { cone((3 - k * 0.8) * s, 3.6 * s, pine, fixed, x, y + (4 + k * 2.2) * s, z, 7); cone((1.8 - k * 0.5) * s, 1.4 * s, snow, fixed, x, y + (5.1 + k * 2.2) * s, z, 7); } addCollider(x, z, 0.7 * s); trees++; };
  const boulder = (x: number, z: number, s = 1) => { const y = gh(x, z); at(new THREE.Mesh(new THREE.DodecahedronGeometry(1.4 * s, 0), rock), fixed, x, y + 0.9 * s, z).scale.set(1.2, 0.9, 1); at(new THREE.Mesh(new THREE.DodecahedronGeometry(0.9 * s, 0), snow), fixed, x, y + 1.7 * s, z).scale.set(1.1, 0.5, 0.9); addCollider(x, z, 1.5 * s); };
  const iceSpike = (x: number, z: number, s = 1, solid = true) => { const y = gh(x, z); for (let i = 0; i < 3; i++) { const a = i * 2.1, h = (i === 0 ? 5 : 3) * s; cone(0.9 * s, h, i % 2 ? iceDk : ice, fixed, x + Math.cos(a) * (i ? 0.9 * s : 0), y + h / 2, z + Math.sin(a) * (i ? 0.9 * s : 0), 5); } if (solid) addCollider(x, z, 1.2 * s); };
  const yak = (x: number, z: number, ry = 0, s = 1, solid = true) => {                                  // a shaggy yak with curved horns
    const y = gh(x, z), cs = Math.cos(ry), sn = Math.sin(ry);
    at(new THREE.Mesh(new THREE.SphereGeometry(1.3 * s, 8, 6), yakBr), fixed, x, y + 1.7 * s, z).scale.set(1.5, 1, 1); box(2.6 * s, 0.7 * s, 1.6 * s, yakLt, fixed, x, y + 0.9 * s, z, ry);
    at(new THREE.Mesh(new THREE.SphereGeometry(0.6 * s, 7, 5), yakBr), fixed, x + cs * 1.9 * s, y + 1.6 * s, z - sn * 1.9 * s);
    for (const sd of [-1, 1]) cone(0.15 * s, 0.9 * s, cream, fixed, x + cs * 1.9 * s - sn * sd * 0.5 * s, y + 2.2 * s, z - sn * 1.9 * s + cs * sd * 0.5 * s, 4).rotation.z = sd * 0.7;
    for (const dx of [-0.9, 0.9]) for (const dz of [-0.5, 0.5]) cyl(0.2 * s, 0.25 * s, 1 * s, yakLt, fixed, x + cs * dx * s - sn * dz * s, y + 0.5 * s, z - sn * dx * s + cs * dz * s, 5);
    if (solid) addCollider(x, z, 1.9 * s);
  };
  const house = (x: number, z: number, ry = 0, k = 0, w = 6.4, d = 5.4) => {                             // a stone-and-timber house with a flat snowy roof and a coloured door
    const y = gh(x, z), fx = Math.sin(ry), fz = Math.cos(ry);
    box(w, 3.2, d, k % 2 ? stone : plaster, fixed, x, y + 1.6, z, ry); box(w + 0.8, 0.7, d + 0.8, snow, fixed, x, y + 3.5, z, ry); box(w + 0.4, 0.3, d + 0.4, wood, fixed, x, y + 3.1, z, ry);
    box(1.3, 2.1, 0.2, flagCols[(k + 2) % 5], fixed, x + fx * (d / 2 + 0.05), y + 1.05, z + fz * (d / 2 + 0.05), ry);
    box(0.9, 0.9, 0.2, gold, fixed, x + fx * (d / 2 + 0.05) + Math.cos(ry) * 2, y + 2, z + fz * (d / 2 + 0.05) - Math.sin(ry) * 2, ry);
    addRectCollider(x, z, w + 0.4, d + 0.4, ry, 1.2); buildings++;
  };
  const sled = (x: number, z: number, ry = 0, k = 0, solid = true) => { const y = gh(x, z); box(3.2, 0.4, 1.3, flagCols[k % 5], fixed, x, y + 0.6, z, ry); for (const s of [-1, 1]) box(3.8, 0.15, 0.2, iron, fixed, x - Math.sin(ry) * s * 0.7, y + 0.2, z + Math.cos(ry) * s * 0.7 * 0 + 0, ry); box(0.2, 0.7, 1.3, woodDk, fixed, x + Math.cos(ry) * 1.4, y + 1, z - Math.sin(ry) * 1.4, ry); if (solid) addRectCollider(x, z, 3.4, 1.6, ry, 0.8); };

  // ---------- Yakton Village: stone houses with prayer flags, a prayer wheel, a market, yaks ----------
  {
    const P = TOWN_Y;
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28 + 0.2, r = 30 + (i % 3) * 5, x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r; if (!free(x, z, 9) || dist(x, z, PORTAL_Y) < 12) continue; house(x, z, a + Math.PI, i); }
    for (const [dx, dz, c] of [[-22, 10, red], [-8, 14, blue], [8, 14, gold]] as [number, number, THREE.Material][]) {
      const x = P.x + dx, z = P.z + dz, y = gh(x, z);
      box(4.2, 1, 2, cream, fixed, x, y + 0.5, z); for (const s of [-1, 1]) cyl(0.12, 0.12, 2.8, woodDk, fixed, x + s * 1.9, y + 1.4, z - 0.8, 5);
      box(4.8, 0.15, 3, c, fixed, x, y + 2.9, z - 0.3).rotation.x = 0.2;
      for (let k = 0; k < 4; k++) at(new THREE.Mesh(new THREE.SphereGeometry(0.28, 6, 5), flagCols[(k + Math.abs(dx)) % 5]), fixed, x - 1.2 + k * 0.8, y + 1.2, z);
      addRectCollider(x, z, 4.4, 2.2, 0, 1.2);
    }
    sign(fixed, "Yuki's shop", 4.4, 1, P.x - 22, gh(P.x - 22, P.z + 10) + 4.1, P.z + 10, '#3a1a1a', '#ffe8b0', '#d8a030');
    { const wx = P.x + 4, wz = P.z - 6, y = gh(wx, wz); cyl(1.4, 1.6, 3, red, fixed, wx, y + 1.5, wz, 10); cyl(1.5, 1.5, 0.3, gold, fixed, wx, y + 3.1, wz, 10); cone(1.4, 1.2, gold, fixed, wx, y + 3.9, wz, 10); addCollider(wx, wz, 1.8); }
    prayerFlags(P.x - 30, P.z + 22, P.x + 30, P.z + 22, 8);
    for (const [dx, dz] of [[-12, 30], [12, 30], [-30, -8], [30, 8]]) lantern(P.x + dx, P.z + dz, 1.2);
    for (let i = 0; i < 4; i++) { const a = rng.range(0, 6.28), r = rng.range(22, 44), x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r; if (free(x, z, 8) && dist(x, z, PORTAL_Y) > 10) yak(x, z, a, 0.9); }
  }

  // ---------- Yak Pasture: grassy slopes with yaks, stone walls, hay ----------
  {
    const P = PASTURE_Y;
    for (let i = 0; i < 7; i++) { const a = rng.range(0, 6.28), r = rng.range(10, P.r + 10), x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r; if (free(x, z, 7)) yak(x, z, a, rng.range(0.8, 1.2)); }
    for (let k = 0; k < 12; k++) { const x = P.x - 26 + k * 4.4, z = P.z + 26, y = gh(x, z); if (free(x, z, 5)) { box(4.2, 1.1, 1, stone, fixed, x, y + 0.55, z); addRectCollider(x, z, 4.2, 1, 0, 0.8); } }
    for (let i = 0; i < 6; i++) { const a = rng.range(0, 6.28), r = rng.range(14, P.r + 10), x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r; if (free(x, z, 7)) boulder(x, z, rng.range(0.7, 1.1)); }
    sign(fixed, 'Yak Pasture', 5.4, 0.9, P.x, gh(P.x, P.z + 34) + 4.5, P.z + 34, '#2a1a10', '#ffe8b0', '#d8a030');
  }

  // ---------- Yonder Lake: a frozen mountain lake with ice spikes, a rope bridge and sleds ----------
  {
    const P = LAKE_Y, px = P.x + 14, pz = P.z + 4, py = gh(px, pz);
    const w = new THREE.Mesh(new THREE.CylinderGeometry(22, 22, 0.3, 28), new THREE.MeshBasicMaterial({ color: 0xa8e0ff })); w.position.set(px, py + 2.2, pz); w.userData.keep = true; group.add(w);
    for (let k = 0; k < 9; k++) box(2, 0.3, 1.8, wood, fixed, px - 28 + k * 2, gh(px - 28 + k * 2, pz) + 2.5, pz + 6);
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28 + 0.4, x = px + Math.cos(a) * 26, z = pz + Math.sin(a) * 26; if (free(x, z, 7)) iceSpike(x, z, rng.range(0.9, 1.5)); }
    for (let i = 0; i < 5; i++) { const a = rng.range(0, 6.28), x = px + Math.cos(a) * rng.range(30, 44), z = pz + Math.sin(a) * rng.range(30, 44); if (free(x, z, 8)) pineTree(x, z, rng.range(0.9, 1.3)); }
    sign(fixed, 'Yonder Lake', 5.4, 0.9, P.x, gh(P.x, P.z + 30) + 4.5, P.z + 30, '#10203a', '#d0f0ff', '#3a8ad8');
  }

  // ---------- Yodel Peak: a hilltop monastery with tiered red roofs and golden finials, prayer flags ----------
  {
    const P = PEAK_Y, y = gh(P.x, P.z), mx = P.x + 2, mz = P.z - 22, my = gh(mx, mz);
    box(16, 7, 12, plaster, fixed, mx, my + 3.5, mz); for (let k = 0; k < 3; k++) { box(18 - k * 4, 1, 14 - k * 3, k % 2 ? red : gold, fixed, mx, my + 7.5 + k * 2.4, mz); box(12 - k * 4, 2, 9 - k * 3, plaster, fixed, mx, my + 8.9 + k * 2.4, mz); }
    cone(1, 3, gold, fixed, mx, my + 16.8, mz, 6); box(2.2, 3.4, 0.3, red, fixed, mx, my + 1.7, mz + 6.2); addRectCollider(mx, mz, 16, 12, 0, 1.5); towers++; buildings++;
    prayerFlags(P.x - 22, P.z + 4, P.x + 18, P.z + 4, 8); prayerFlags(P.x - 14, P.z - 6, P.x + 20, P.z - 8, 7);
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28 + 0.8, x = P.x + Math.cos(a) * 30, z = P.z + 8 + Math.sin(a) * 26; if (free(x, z, 8) && z > P.z - 2) boulder(x, z, rng.range(0.8, 1.3)); }
    for (const s of [-1, 1]) lantern(P.x + s * 6, P.z + 30, 1.2);
    sign(fixed, 'Yodel Peak', 5.4, 0.9, P.x, y + 3.5, P.z + 28, '#2a1a10', '#ffe8b0', '#d8a030');
    buildings++;
  }

  // ---------- Yarrow Valley: grey rock walls, pines, a cave mouth, cairns ----------
  {
    const P = VALLEY_Y;
    for (let i = 0; i < 20; i++) { const a = rng.range(0, 6.28), r = rng.range(8, P.r + 18), x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r; if (free(x, z, 7)) pineTree(x, z, rng.range(0.9, 1.4)); }
    { const cx = P.x + 8, cz = P.z - 12, y = gh(cx, cz); if (free(cx, cz, 10)) { box(16, 10, 6, rockDk, fixed, cx, y + 5, cz); box(6, 7, 6.4, black, fixed, cx, y + 3.5, cz + 0.2); box(18, 1.5, 7, snow, fixed, cx, y + 10.6, cz); addRectCollider(cx, cz, 16, 6, 0, 1.2); buildings++; } }
    for (let i = 0; i < 5; i++) { const a = rng.range(0, 6.28), r = rng.range(10, P.r + 10), x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r; if (!free(x, z, 6)) continue; const y = gh(x, z); for (let k = 0; k < 3; k++) at(new THREE.Mesh(new THREE.DodecahedronGeometry(0.9 - k * 0.2, 0), k % 2 ? rockDk : rock), fixed, x, y + 0.6 + k * 0.9, z); addCollider(x, z, 0.9); }
    sign(fixed, 'Yarrow Valley', 5.4, 0.9, P.x, gh(P.x, P.z + 34) + 4.5, P.z + 34, '#1a1a1a', '#e8e8f0', '#8a8a98');
  }

  // ---------- Yonder Pass: a stony mountain path with cairns, prayer flags, pines ----------
  {
    const P = ROAD_Y;
    for (let i = 0; i < 6; i++) { const z = C.z + 30 - i * 32; prayerFlags(C.x - 11, z, C.x + 11, z, 7); }
    for (let i = 0; i < 14; i++) { const side = i % 2 ? 1 : -1, z = C.z + 40 - i * 15, x = C.x + side * rng.range(16, 34); if (free(x, z, 7) && dist(x, z, TOWN_Y) > TOWN_Y.r - 8) { if (i % 3) pineTree(x, z, rng.range(0.9, 1.3)); else boulder(x, z, rng.range(0.8, 1.2)); } }
    for (let i = 0; i < 5; i++) lantern(C.x + 8, C.z + 10 - i * 38, 1.1);
    sign(fixed, 'Yonder Pass', 5.4, 0.9, P.x + 10, gh(P.x + 10, P.z + 30) + 4.5, P.z + 30, '#2a1a10', '#ffe8b0', '#d8a030');
  }

  // ---------- the Yew Gate: a stone archway with prayer flags and a golden bell ----------
  {
    const P = GATE_Y;
    for (const s of [-1, 1]) { const x = C.x + s * 11, y = gh(x, P.z); box(5, 16, 5, stone, fixed, x, y + 8, P.z); box(6, 1.2, 6, snow, fixed, x, y + 16.6, P.z); addRectCollider(x, P.z, 5.4, 5.4, 0, 1.4); lantern(C.x + s * 6.5, P.z + 5, 1.3); }
    box(22, 2.6, 2.6, red, fixed, C.x, gh(C.x, P.z) + 14, P.z); box(24, 0.8, 3, gold, fixed, C.x, gh(C.x, P.z) + 15.6, P.z); cone(1.2, 2, gold, fixed, C.x, gh(C.x, P.z) + 11.6, P.z, 8).rotation.x = Math.PI;
    sign(fixed, 'Yew Gate', 9, 1.5, C.x, gh(C.x, P.z) + 9, P.z + 2.6, '#2a1a10', '#ffe8b0', '#d8a030');
    for (let i = 0; i < 6; i++) { const s = i % 2 ? 1 : -1, x = C.x + s * rng.range(22, 40), z = P.z + rng.range(-24, 24); if (free(x, z, 8)) pineTree(x, z, rng.range(1, 1.4)); }
    flagpole(SIDE.yGate.x + 6, SIDE.yGate.z + 6, 0xc83a3a);
    glowRing(group, SIDE.yGate.x, SIDE.yGate.z, 0xffd23a, 1.6);
    buildings++;
  }

  // ---------- Yarok's Ice Den: a huge cave of blue ice with spikes, a giant yeti footprint trail ----------
  {
    const P = DEN_Y, y = gh(P.x, P.z), vz = P.z - 40;
    box(44, 10, 20, iceDk, fixed, P.x, y + 5, vz); for (let k = 0; k < 12; k++) { const x = P.x - 20 + k * 3.6, h = 12 + (k % 4) * 5; cone(2.6, h, k % 2 ? ice : iceDk, fixed, x, y + 10 + h / 2 - 2, vz - 4 + (k % 3) * 2, 5); }
    for (const s of [-1, 1]) { cone(6, 30, ice, fixed, P.x + s * 26, y + 15, vz + 4, 6); addCollider(P.x + s * 26, vz + 4, 5); }
    box(11, 9, 6, black, fixed, P.x, y + 4.5, vz + 9.4); box(13, 1.2, 7, snow, fixed, P.x, y + 9.6, vz + 9.4);
    for (let k = 0; k < 6; k++) { const fx = P.x + (k % 2 ? 2.2 : -2.2), fz = P.z + 6 - k * 5; if (fz > vz + 14) cyl(1.2, 1.2, 0.2, iceDk, fixed, fx, gh(fx, fz) + 0.2, fz, 9); }
    sign(fixed, "Yarok's Ice Den", 10, 1.6, P.x, y + 13, vz + 13, '#0a1a3a', '#e8f4ff', '#4a9aff');
    addRectCollider(P.x, vz + 2, 44, 20, 0, 1.5); towers++; buildings++;
    for (const [dx, dz] of [[-14, 14], [14, 14], [0, 22]]) lantern(P.x + dx, P.z + dz, 1.4);
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28, x = P.x + Math.cos(a) * 28, z = P.z + Math.sin(a) * 18 + 4; if (z < vz + 22 || !free(x, z, 8)) continue; iceSpike(x, z, 1.5); }
    flagpole(P.x, P.z - 40 + 22, 0x3a6ac8);
  }

  // ---------- glowing quest things (gold rings mark the places to walk into) ----------
  SIDE.ybells.forEach((p) => { const y = gh(p.x, p.z); cyl(0.12, 0.12, 3.2, woodDk, fixed, p.x, y + 1.6, p.z, 5); cone(0.9, 1.2, gold, fixed, p.x, y + 2.6, p.z, 10); at(new THREE.Mesh(new THREE.SphereGeometry(0.25, 5, 4), gold), fixed, p.x, y + 1.9, p.z); glowRing(group, p.x, p.z, 0xffd23a, 1.8); });
  SIDE.yyaks.forEach((p, i) => { yak(p.x, p.z, i, 0.55, false); glowRing(group, p.x, p.z, 0xffd23a, 1.6); });
  SIDE.yscarves.forEach((p, i) => { const y = gh(p.x, p.z); box(1.6, 0.15, 0.5, flagCols[(i + 2) % 5], fixed, p.x, y + 0.4, p.z, i); box(0.5, 0.15, 1.2, pink, fixed, p.x + 0.4, y + 0.4, p.z, i); cyl(0.08, 0.08, 1.6, woodDk, fixed, p.x - 1, y + 0.8, p.z, 4); glowRing(group, p.x, p.z, 0xffd23a, 1.4); });
  SIDE.ysleds.forEach((p, i) => { sled(p.x, p.z, i, i, false); glowRing(group, p.x, p.z, 0xffd23a, 2); });
  SIDE.yropes.forEach((p) => { const y = gh(p.x, p.z); for (let k = 0; k < 3; k++) at(new THREE.Mesh(new THREE.TorusGeometry(0.7 - k * 0.12, 0.1, 5, 10), matP(0xc8a050)), fixed, p.x, y + 0.5 + k * 0.2, p.z).rotation.x = Math.PI / 2; glowRing(group, p.x, p.z, 0xffd23a, 1.4); });
  SIDE.ykettles.forEach((p) => { const y = gh(p.x, p.z); at(new THREE.Mesh(new THREE.SphereGeometry(0.8, 8, 6), iron), fixed, p.x, y + 0.9, p.z); cyl(0.2, 0.3, 0.7, iron, fixed, p.x + 0.9, y + 1.1, p.z, 5).rotation.z = -1; glowRing(group, p.x, p.z, 0xffd23a, 1.4); });
  SIDE.ydumplings.forEach((p) => { const y = gh(p.x, p.z); cyl(0.9, 0.7, 0.9, wood, fixed, p.x, y + 0.45, p.z, 8); for (let k = 0; k < 3; k++) at(new THREE.Mesh(new THREE.SphereGeometry(0.35, 6, 5), cream), fixed, p.x + Math.cos(k * 2.1) * 0.4, y + 1, p.z + Math.sin(k * 2.1) * 0.4); glowRing(group, p.x, p.z, 0xffd23a, 1.4); });

  // ---------- signposts ----------
  const post = (x: number, z: number, text: string) => { cyl(0.15, 0.18, 3.2, woodDk, fixed, x, gh(x, z) + 1.6, z, 5); sign(fixed, text, 4.8, 0.9, x, gh(x, z) + 3.4, z, '#2a1a10', '#ffe8b0', '#d8a030'); };
  post(TOWN_Y.x + 6, TOWN_Y.z - 46, 'Ice Den  >'); post(C.x - 62, C.z + 20, 'Pasture  <'); post(C.x + 62, C.z + 28, 'Yonder Lake  >'); post(PORTAL_Y.x + 5, PORTAL_Y.z - 4, 'Home  <');

  // ---------- the tall snowy mountains round the land ----------
  for (let i = 0; i < 70; i++) { const a = i / 70 * 6.28 + rng.range(-0.04, 0.04), r = LAND_Y_RADIUS - 8 + rng.range(-6, 8), x = C.x + Math.cos(a) * r, z = C.z + Math.sin(a) * r; const y = gh(x, z), h = rng.range(22, 44); cone(rng.range(7, 12), h, rock, fixed, x, y + h / 2 - 2, z, 6); cone(rng.range(4, 7), h * 0.35, snow, fixed, x, y + h * 0.84 - 2, z, 6); }

  // ---------- the glowing ring that leads home ----------
  const portal = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(3, 0.35, 10, 36), new THREE.MeshBasicMaterial({ color: 0xffd23a }));
  const film = new THREE.Mesh(new THREE.CircleGeometry(2.8, 32), new THREE.MeshBasicMaterial({ color: 0xfff3b0, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false }));
  portal.add(ring, film); portal.position.set(PORTAL_Y.x, gy(PORTAL_Y.x, PORTAL_Y.z) + 3.4, PORTAL_Y.z); group.add(portal);
  sign(fixed, 'Way home', 5, 1, PORTAL_Y.x, gy(PORTAL_Y.x, PORTAL_Y.z) + 7.4, PORTAL_Y.z, '#2a2a22', '#ffe27a', '#e0b030');
  animated.push((t) => { portal.rotation.y = t * 0.8; ring.rotation.z = t; film.scale.setScalar(1 + Math.sin(t * 3) * 0.05); });

  paintVertexColors(fixed);
  group.add(mergeStatic(fixed));
  registerAnimation((t) => { if (group.visible) animated.forEach((f) => f(t)); });
  scene.add(group);
  addLandDetail(group, 'Y');
  return { group, update: () => {}, counts: { buildings, trees, towers } };
}

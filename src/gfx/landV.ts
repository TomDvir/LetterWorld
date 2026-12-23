import { addLandDetail } from './groundDetail';
import * as THREE from 'three';
import { LAND_V_CENTER as C } from '../world/lands';
import { HALL_V, FOREST_V, GATE_V, FARM_V, FJORD_V, LAND_V_RADIUS, PORTAL_V, ROAD_V, TOWN_V, HILL_V, heightV } from '../world/landV';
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

/** Ground colours: cool green grass with grey rock patches, brown earth in the village, a green farm, a dark blue fjord, a grey hill, pine-needle brown forest, a dark floor round the Hall. */
function groundColor(x: number, z: number): number[] {
  const d = dist(x, z, C);
  let c = rgb(0x5a8a4a);
  c = mix(c, rgb(0x6a9a56), 0.5 + 0.5 * Math.sin(x * 0.08 + Math.sin(z * 0.06) * 2.4));
  c = mix(c, rgb(0x9a7a56), (1 - smooth(TOWN_V.r * 0.6, TOWN_V.r * 1.1, dist(x, z, TOWN_V))) * 0.7);
  c = mix(c, rgb(0x8ab858), (1 - smooth(FARM_V.r * 0.5, FARM_V.r * 1.1, dist(x, z, FARM_V))) * 0.5);
  c = mix(c, rgb(0x2a5a8a), (1 - smooth(10, 30, dist(x, z, { x: FJORD_V.x + 14, z: FJORD_V.z + 4 }))) * 0.9);
  c = mix(c, rgb(0x8a8e94), (1 - smooth(HILL_V.r * 0.3, HILL_V.r * 1.0, dist(x, z, HILL_V))) * 0.6);
  c = mix(c, rgb(0x5a4a34), (1 - smooth(FOREST_V.r * 0.5, FOREST_V.r * 1.1, dist(x, z, FOREST_V))) * 0.6);
  c = mix(c, rgb(0x8a8a8a), (1 - smooth(GATE_V.r * 0.4, GATE_V.r * 0.8, dist(x, z, GATE_V))) * 0.6);
  c = mix(c, rgb(0x4a4a56), (1 - smooth(HALL_V.r * 0.4, HALL_V.r * 1.2, dist(x, z, HALL_V))) * 0.8);
  if (Math.abs(x - C.x) < 5 && z < C.z + 60 && z > C.z - 235) c = mix(c, rgb(0x8a7458), 0.6 * (1 - smooth(2.5, 5, Math.abs(x - C.x))));        // the Vorn Road
  if (d > LAND_V_RADIUS - 20) c = mix(c, rgb(0x6a6e76), smooth(LAND_V_RADIUS - 20, LAND_V_RADIUS + 40, d));
  return c;
}

function buildTerrain(): THREE.Mesh {
  const size = 820, seg = 164;
  const g = new THREE.PlaneGeometry(size, size, seg, seg).rotateX(-Math.PI / 2).translate(C.x, 0, C.z);
  const pos = g.getAttribute('position'), cols = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    pos.setY(i, heightV(x, z));
    const c = groundColor(x, z);
    cols[i * 3] = c[0]; cols[i * 3 + 1] = c[1]; cols[i * 3 + 2] = c[2];
  }
  g.setAttribute('color', new THREE.BufferAttribute(cols, 3)); g.computeVertexNormals();
  return new THREE.Mesh(g, new THREE.MeshToonMaterial({ vertexColors: true }));
}

export interface LandV { group: THREE.Group; update: (t: number) => void; counts: { buildings: number; trees: number; towers: number } }

const gy = (x: number, z: number) => heightV(x, z);
const glowRing = (parent: THREE.Object3D, x: number, z: number, color = 0xffd23a, r = 0.9) => {
  const m = new THREE.Mesh(new THREE.TorusGeometry(r, 0.07, 5, 18), new THREE.MeshBasicMaterial({ color })); m.rotation.x = Math.PI / 2; m.position.set(x, gy(x, z) + 0.25, z); m.userData.keep = true; parent.add(m); return m;
};

export function buildLandV(scene: THREE.Scene): LandV {
  const group = new THREE.Group();
  group.add(buildTerrain());
  const fixed = new THREE.Group();
  const rng = new Rng(19600);
  const rock = matP(0x7a7e86), rockLt = matP(0xa0a4ac), thatch = matP(0xb89a58), wood = matP(0x8a6a3a), woodDk = matP(0x5a3a20), plank = matP(0xa8844e), iron = matP(0x6a6a78), steel = matP(0xc0c8d0), cream = matP(0xe8dcc0), black = matP(0x2a2a34), red = matP(0xb83a3a), blue = matP(0x2a4a8a), gold = matP(0xf0c030), white = matP(0xf4f4f8), green = matP(0x3a7a3a), pine = matP(0x2a5a34), pineLt = matP(0x3a7a44), sail = matP(0xe8dcc0), hay = matP(0xd8b848), sheepW = matP(0xf0f0f0), ravenB = matP(0x1a1a24);
  const glow = (c: number) => new THREE.MeshBasicMaterial({ color: c });
  const grune = glow(0x8ad8ff), gam = glow(0xffa020);
  let buildings = 0, trees = 0, towers = 0;
  const animated: ((t: number) => void)[] = [];
  const spots: { x: number; z: number }[] = [];
  for (const k of ['vrunes', 'vsheep', 'vhorns', 'vboats', 'vshields', 'vamber', 'vravens']) spots.push(...((SIDE as any)[k] as { x: number; z: number }[]));
  for (const k of ['vGate', 'vTownGuard', 'vigilGuard', 'vHall', 'vsheepGuard', 'hornGuard', 'boatGuard', 'amberGuard', 'ravenGuard', 'vidar', 'vigdis', 'viggo', 'vali', 'vilma', 'voss']) spots.push((SIDE as any)[k]);
  const free = (x: number, z: number, r = 6) => !spots.some((p) => dist(x, z, p) < r) && Math.abs(x - C.x) > 6;

  // ---------- drifting snow-flecks and sparks: one Points object ----------
  {
    const n = 200, pos = new Float32Array(n * 3), seed = new Float32Array(n);
    for (let i = 0; i < n; i++) { seed[i] = rng.range(0, 1); pos[i * 3] = C.x + rng.range(-160, 160); pos[i * 3 + 1] = rng.range(0, 30); pos[i * 3 + 2] = C.z + rng.range(-100, 200); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const fl = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 3, sizeAttenuation: false, transparent: true, opacity: 0.8 })); fl.userData.keep = true; fl.frustumCulled = false; group.add(fl);
    animated.push((t) => { const a = g.getAttribute('position') as THREE.BufferAttribute; for (let i = 0; i < 200; i++) { a.setY(i, ((pos[i * 3 + 1] - t * (0.8 + seed[i]) * 1.5) % 30 + 30) % 30); a.setX(i, pos[i * 3] + Math.sin(t * 0.5 + i) * 3); } a.needsUpdate = true; });
  }

  // ---------- helpers ----------
  const torch = (x: number, z: number, s = 1) => {
    const y = gy(x, z); cyl(0.1 * s, 0.14 * s, 3 * s, woodDk, fixed, x, y + 1.5 * s, z, 5);
    const o = new THREE.Mesh(new THREE.SphereGeometry(0.4 * s, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffc860 })); o.position.set(x, y + 3.3 * s, z); o.userData.keep = true; group.add(o); flicker(o, x);
  };
  const flagpole = (x: number, z: number, c: number) => { cyl(0.12, 0.14, 9, woodDk, fixed, x, gy(x, z) + 4.5, z, 5); waveFlag(group, 1.6, 3.4, c, x + 0.8, gy(x, z) + 9.6, z); };
  const pineTree = (x: number, z: number, s = 1) => { const y = gy(x, z); cyl(0.4 * s, 0.55 * s, 3 * s, woodDk, fixed, x, y + 1.5 * s, z, 5); for (let k = 0; k < 3; k++) cone((3.2 - k * 0.8) * s, 3.6 * s, k % 2 ? pineLt : pine, fixed, x, y + (4 + k * 2.2) * s, z, 7); addCollider(x, z, 0.7 * s); trees++; };
  const boulder = (x: number, z: number, s = 1) => { const y = gy(x, z); at(new THREE.Mesh(new THREE.DodecahedronGeometry(1.4 * s, 0), rock), fixed, x, y + 0.9 * s, z).scale.set(1.2, 0.9, 1); addCollider(x, z, 1.5 * s); };
  const runeStone = (x: number, z: number, s = 1, solid = true, lit = false) => { const y = gy(x, z); box(1.6 * s, 4 * s, 0.8 * s, rock, fixed, x, y + 2 * s, z, 0.3); cone(1.1 * s, 1 * s, rock, fixed, x, y + 4.4 * s, z, 4).rotation.y = Math.PI / 4; for (let k = 0; k < 3; k++) box(0.9 * s, 0.14 * s, 0.1 * s, lit ? grune : rockLt, fixed, x, y + (1.2 + k * 0.9) * s, z + 0.5 * s, 0.3); if (solid) addCollider(x, z, 0.9 * s); };
  const longhouse = (x: number, z: number, ry = 0, k = 0, w = 12, d = 6) => {                          // a longhouse: log walls, a long turf roof, dragon heads on the ends
    const y = gy(x, z), fx = Math.sin(ry), fz = Math.cos(ry);
    box(w, 3, d, k % 2 ? plank : wood, fixed, x, y + 1.5, z, ry);
    const r = cone(d * 0.85, 3, k % 3 ? thatch : green, fixed, x, y + 4.4, z, 4); r.rotation.y = Math.PI / 4 + ry; r.scale.set(w / d * 0.7, 1, 1.0);
    box(1.4, 2.2, 0.2, woodDk, fixed, x + fx * (d / 2 + 0.05), y + 1.1, z + fz * (d / 2 + 0.05), ry);
    for (const s of [-1, 1]) { const ex = x + Math.cos(ry) * s * w * 0.46, ez = z - Math.sin(ry) * s * w * 0.46; box(0.3, 2, 0.3, woodDk, fixed, ex, y + 5.6, ez, ry).rotation.z = s * 0.4; box(0.5, 0.5, 0.5, gold, fixed, ex + s * 0.3, y + 6.5, ez, ry); }
    for (let i = 0; i < 3; i++) at(new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.1, 10), i % 2 ? red : blue), fixed, x + fx * (d / 2 + 0.1) + Math.cos(ry) * (i - 1) * 2.6, y + 2.2, z + fz * (d / 2 + 0.1) - Math.sin(ry) * (i - 1) * 2.6, ry).rotation.x = Math.PI / 2;
    addRectCollider(x, z, w + 0.4, d + 0.4, ry, 1.2); buildings++;
  };
  const longship = (x: number, z: number, ry = 0, s = 1, solid = true) => {                            // a longship with a dragon head, a striped sail and shields along the side
    const y = gy(x, z) + 2.4;
    const cs = Math.cos(ry), sn = Math.sin(ry);
    box(10 * s, 1.4 * s, 2.6 * s, wood, fixed, x, y + 0.8 * s, z, ry); for (const e of [-1, 1]) { const b = box(1.6 * s, 2.2 * s, 2 * s, wood, fixed, x + cs * e * 5.4 * s, y + 1.5 * s, z - sn * e * 5.4 * s, ry); b.rotation.z = e * 0.4; }
    box(0.7 * s, 2.2 * s, 0.7 * s, gold, fixed, x + cs * 6.4 * s, y + 3 * s, z - sn * 6.4 * s, ry);
    cyl(0.18 * s, 0.22 * s, 9 * s, woodDk, fixed, x, y + 5 * s, z, 5); box(0.2 * s, 5 * s, 6 * s, sail, fixed, x, y + 6.6 * s, z, ry + Math.PI / 2); box(0.22 * s, 5 * s, 1.4 * s, red, fixed, x, y + 6.6 * s, z, ry + Math.PI / 2);
    for (let i = 0; i < 6; i++) at(new THREE.Mesh(new THREE.CylinderGeometry(0.5 * s, 0.5 * s, 0.1 * s, 8), i % 2 ? red : blue), fixed, x + cs * (i - 2.5) * 1.6 * s - sn * 1.35 * s, y + 1.2 * s, z - sn * (i - 2.5) * 1.6 * s - cs * 1.35 * s, ry).rotation.x = Math.PI / 2;
    if (solid) addRectCollider(x, z, 10 * s, 2.8 * s, ry, 1);
  };
  const dock = (x: number, z: number, len = 14) => { for (let k = 0; k < len / 2; k++) box(2, 0.3, 3, plank, fixed, x + k * 2, gy(x + k * 2, z) + 2.5, z); };

  // ---------- Vallen Village: longhouses, a market, a great fire pit, a smithy ----------
  {
    const P = TOWN_V;
    for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28 + 0.3, r = 30 + (i % 2) * 6, x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r; if (!free(x, z, 10) || dist(x, z, PORTAL_V) < 14) continue; longhouse(x, z, a + Math.PI / 2, i); }
    for (const [dx, dz, c] of [[-22, 10, red], [-8, 14, blue], [8, 14, gold]] as [number, number, THREE.Material][]) {
      const x = P.x + dx, z = P.z + dz, y = gy(x, z);
      box(4.2, 1, 2, plank, fixed, x, y + 0.5, z); for (const s of [-1, 1]) cyl(0.12, 0.12, 2.8, woodDk, fixed, x + s * 1.9, y + 1.4, z - 0.8, 5);
      box(4.8, 0.15, 3, c, fixed, x, y + 2.9, z - 0.3).rotation.x = 0.2;
      for (let k = 0; k < 4; k++) at(new THREE.Mesh(new THREE.SphereGeometry(0.28, 6, 5), [red, cream, gold, blue][(k + Math.abs(dx)) % 4]), fixed, x - 1.2 + k * 0.8, y + 1.2, z);
      addRectCollider(x, z, 4.4, 2.2, 0, 1.2);
    }
    sign(fixed, "Vida's shop", 4.4, 1, P.x - 22, gy(P.x - 22, P.z + 10) + 4.1, P.z + 10, '#2a1a10', '#ffe27a', '#d8a030');
    { const fx = P.x + 4, fz = P.z - 6, y = gy(fx, fz); for (let k = 0; k < 8; k++) { const a = k / 8 * 6.28; box(1.2, 0.8, 1, rock, fixed, fx + Math.cos(a) * 2.2, y + 0.4, fz + Math.sin(a) * 2.2, a); } const f = new THREE.Mesh(new THREE.ConeGeometry(1.2, 2.6, 7), new THREE.MeshBasicMaterial({ color: 0xff9a30 })); f.position.set(fx, y + 1.6, fz); f.userData.keep = true; group.add(f); flicker(f, 3); addCollider(fx, fz, 2.6); }
    { const sx = P.x - 36, sz = P.z - 12, y = gy(sx, sz); box(7, 3.4, 5, rock, fixed, sx, y + 1.7, sz); box(8, 0.6, 6, wood, fixed, sx, y + 3.7, sz); cyl(0.6, 0.8, 5, rockLt, fixed, sx + 2, y + 5, sz, 6); box(1.6, 0.8, 1, iron, fixed, sx - 5, y + 1.2, sz + 1); addRectCollider(sx, sz, 7.4, 5.4, 0, 1.2); buildings++; }
    for (const [dx, dz] of [[-12, 30], [12, 30], [-30, -8], [30, 8]]) torch(P.x + dx, P.z + dz, 1.2);
    for (let i = 0; i < 6; i++) { const a = rng.range(0, 6.28), r = rng.range(20, 46), x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r; if (free(x, z, 8) && dist(x, z, PORTAL_V) > 10) { const y = gy(x, z); box(1.6, 1.4, 1.6, hay, fixed, x, y + 0.7, z); addCollider(x, z, 1.1); } }
  }

  // ---------- Valley Farm: fences, hay bales, a barn, sheep ----------
  {
    const P = FARM_V;
    { const bx = P.x - 14, bz = P.z - 18; longhouse(bx, bz, 0, 1, 12, 7); }
    for (let k = 0; k < 14; k++) { const x = P.x - 30 + k * 4.2, z = P.z + 24; const y = gy(x, z); if (free(x, z, 5)) { box(0.3, 1.8, 0.3, woodDk, fixed, x, y + 0.9, z); box(4.2, 0.2, 0.2, wood, fixed, x + 2.1, y + 1.4, z); } }
    for (let i = 0; i < 10; i++) { const a = rng.range(0, 6.28), r = rng.range(10, P.r + 10), x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r; if (!free(x, z, 7)) continue; const y = gy(x, z); box(1.8, 1.5, 1.4, hay, fixed, x, y + 0.75, z, a); addCollider(x, z, 1.2); }
    for (let i = 0; i < 7; i++) { const a = rng.range(0, 6.28), r = rng.range(10, P.r + 8), x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r; if (!free(x, z, 6)) continue; const y = gy(x, z); at(new THREE.Mesh(new THREE.SphereGeometry(0.9, 7, 5), sheepW), fixed, x, y + 1, z).scale.set(1.2, 1, 1); at(new THREE.Mesh(new THREE.SphereGeometry(0.4, 6, 5), black), fixed, x + 1, y + 1.1, z); addCollider(x, z, 1); }
    sign(fixed, 'Valley Farm', 5.4, 0.9, P.x, gy(P.x, P.z + 34) + 4.5, P.z + 34, '#2a1a10', '#ffe27a', '#d8a030');
  }

  // ---------- Viking Fjord: a bay of dark water with longships and a jetty ----------
  {
    const P = FJORD_V, px = P.x + 14, pz = P.z + 4, py = gy(px, pz);
    const w = new THREE.Mesh(new THREE.CylinderGeometry(22, 22, 0.3, 28), new THREE.MeshBasicMaterial({ color: 0x2a6aa8, transparent: true, opacity: 0.88 })); w.position.set(px, py + 2.2, pz); w.userData.keep = true; group.add(w);
    animated.push((t) => { w.position.y = py + 2.2 + Math.sin(t * 0.9) * 0.06; });
    dock(px - 32, pz + 6, 14); longship(px + 2, pz - 8, 0.4, 1, false); longship(px - 6, pz + 12, -0.3, 0.8, false);
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28 + 0.4, x = px + Math.cos(a) * 27, z = pz + Math.sin(a) * 27; if (free(x, z, 7)) boulder(x, z, rng.range(0.7, 1.3)); }
    for (let i = 0; i < 5; i++) { const a = rng.range(0, 6.28), x = px + Math.cos(a) * rng.range(30, 44), z = pz + Math.sin(a) * rng.range(30, 44); if (free(x, z, 8)) pineTree(x, z, rng.range(0.8, 1.2)); }
    sign(fixed, 'Viking Fjord', 5.4, 0.9, P.x, gy(P.x, P.z + 30) + 4.5, P.z + 30, '#10203a', '#d0f0ff', '#3a8ad8');
  }

  // ---------- Vigil Hill: a ring of rune stones and a watch tower ----------
  {
    const P = HILL_V, y = gy(P.x, P.z);
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28, x = P.x + Math.cos(a) * 14, z = P.z - 8 + Math.sin(a) * 14; if (free(x, z, 6)) runeStone(x, z, 1.2, true, i % 2 === 0); }
    { const tx = P.x + 4, tz = P.z - 24, ty = gy(tx, tz); for (const [dx, dz] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) cyl(0.35, 0.45, 12, woodDk, fixed, tx + dx, ty + 6, tz + dz, 5); box(6.4, 0.6, 6.4, plank, fixed, tx, ty + 12.2, tz); box(5.2, 2.2, 5.2, wood, fixed, tx, ty + 13.6, tz); cone(4.4, 3, thatch, fixed, tx, ty + 16.2, tz, 4).rotation.y = Math.PI / 4; addRectCollider(tx, tz, 5, 5, 0, 1); towers++; }
    for (const s of [-1, 1]) torch(P.x + s * 6, P.z + 30, 1.2);
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28 + 0.8, x = P.x + Math.cos(a) * 30, z = P.z + 8 + Math.sin(a) * 26; if (free(x, z, 8) && z > P.z - 2) boulder(x, z, rng.range(0.8, 1.3)); }
    sign(fixed, 'Vigil Hill', 5.4, 0.9, P.x, y + 3.5, P.z + 28, '#2a1a10', '#ffe27a', '#d8a030');
    buildings++;
  }

  // ---------- Valkyrie Forest: dark pines, a camp, a big carved wolf statue ----------
  {
    const P = FOREST_V;
    for (let i = 0; i < 30; i++) { const a = rng.range(0, 6.28), r = rng.range(8, P.r + 18), x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r; if (free(x, z, 7)) pineTree(x, z, rng.range(0.9, 1.5)); }
    { const wx = P.x + 4, wz = P.z - 6, y = gy(wx, wz); if (free(wx, wz, 9)) { box(2.6, 3, 5, rock, fixed, wx, y + 1.5, wz); box(2, 2.4, 2, rockLt, fixed, wx, y + 4, wz + 2.2); cone(0.5, 1.2, rockLt, fixed, wx - 0.6, y + 5.6, wz + 2.2, 4); cone(0.5, 1.2, rockLt, fixed, wx + 0.6, y + 5.6, wz + 2.2, 4); addRectCollider(wx, wz, 2.8, 5.2, 0, 1); } }
    sign(fixed, 'Valkyrie Forest', 5.4, 0.9, P.x, gy(P.x, P.z + 34) + 4.5, P.z + 34, '#1a2a1a', '#d8f0c0', '#5a9a4a');
  }

  // ---------- the Vorn Road: rune stones, torches, pines ----------
  {
    const P = ROAD_V;
    for (let i = 0; i < 12; i++) { const side = i % 2 ? 1 : -1, z = C.z + 40 - i * 17, x = C.x + side * 9; if (free(x, z, 6)) runeStone(x, z, 1, true, i % 3 === 0); }
    for (let i = 0; i < 16; i++) { const side = i % 2 ? 1 : -1, z = C.z + 40 - i * 13, x = C.x + side * rng.range(16, 34); if (free(x, z, 7) && dist(x, z, TOWN_V) > TOWN_V.r - 8) pineTree(x, z, rng.range(0.9, 1.3)); }
    for (let i = 0; i < 6; i++) torch(C.x + 7, C.z + 10 - i * 36, 1.1);
    sign(fixed, 'Vorn Road', 5.4, 0.9, P.x + 10, gy(P.x + 10, P.z + 30) + 4.5, P.z + 30, '#2a1a10', '#ffe27a', '#d8a030');
  }

  // ---------- the Valknut Gate: two carved posts, a wooden beam, banner ----------
  {
    const P = GATE_V;
    for (const s of [-1, 1]) { const x = C.x + s * 11, y = gy(x, P.z); box(3, 16, 3, woodDk, fixed, x, y + 8, P.z); cone(2.4, 3, red, fixed, x, y + 17, P.z, 4).rotation.y = Math.PI / 4; box(5, 1, 5, rock, fixed, x, y + 0.5, P.z); addRectCollider(x, P.z, 4, 4, 0, 1.4); torch(C.x + s * 6.5, P.z + 5, 1.3); }
    box(22, 1.6, 1.8, wood, fixed, C.x, gy(C.x, P.z) + 14, P.z); for (let i = 0; i < 5; i++) at(new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.12, 12), i % 2 ? red : blue), fixed, C.x - 8 + i * 4, gy(C.x, P.z) + 12.4, P.z + 1).rotation.x = Math.PI / 2;
    sign(fixed, 'Valknut Gate', 9, 1.5, C.x, gy(C.x, P.z) + 16, P.z + 1.2, '#2a1a10', '#ffe27a', '#d8a030');
    for (let i = 0; i < 6; i++) { const s = i % 2 ? 1 : -1, x = C.x + s * rng.range(22, 40), z = P.z + rng.range(-24, 24); if (free(x, z, 8)) pineTree(x, z, rng.range(1, 1.4)); }
    flagpole(SIDE.vGate.x + 6, SIDE.vGate.z + 6, 0xb83a3a);
    glowRing(group, SIDE.vGate.x, SIDE.vGate.z, 0xffd23a, 1.6);
    buildings++;
  }

  // ---------- Valdor's Great Hall: a huge longhall with a carved roof, dragon heads, towers and shields ----------
  {
    const P = HALL_V, y = gy(P.x, P.z), vz = P.z - 40;
    box(46, 11, 24, wood, fixed, P.x, y + 5.5, vz); const r = cone(24, 11, thatch, fixed, P.x, y + 16.5, vz, 4); r.rotation.y = Math.PI / 4; r.scale.set(1.35, 1, 0.74);
    for (let k = 0; k < 11; k++) at(new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 0.2, 12), [red, blue, gold, white][k % 4]), fixed, P.x - 20 + k * 4, y + 7, vz + 12.2).rotation.x = Math.PI / 2;
    for (const s of [-1, 1]) { box(0.8, 6, 0.8, woodDk, fixed, P.x + s * 23, y + 15, vz, 0).rotation.z = s * 0.35; box(1.2, 1.2, 1.2, gold, fixed, P.x + s * 25, y + 18, vz); }
    for (const [dx, dz, h] of [[-26, 10, 24], [26, 10, 24]]) { cyl(3.6, 4.2, h, rock, fixed, P.x + dx, y + h / 2, vz + dz, 8); cone(4.6, 6, red, fixed, P.x + dx, y + h + 3, vz + dz, 8); addCollider(P.x + dx, vz + dz, 4.4); }
    box(9, 9, 0.8, woodDk, fixed, P.x, y + 4.5, vz + 12.4); box(10, 1, 1, gold, fixed, P.x, y + 9.5, vz + 12.4);
    sign(fixed, "Valdor's Great Hall", 10, 1.6, P.x, y + 13, vz + 13.4, '#1a0a0a', '#ffe0a0', '#d83a3a');
    addRectCollider(P.x, vz, 46, 24, 0, 1.5); towers++; buildings++;
    for (const [dx, dz] of [[-14, 14], [14, 14], [0, 22]]) torch(P.x + dx, P.z + dz, 1.4);
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28, x = P.x + Math.cos(a) * 28, z = P.z + Math.sin(a) * 18 + 4; if (z < vz + 22 || !free(x, z, 8)) continue; runeStone(x, z, 1.4, true, true); }
    flagpole(P.x, P.z - 40, 0x2a4a8a);
  }

  // ---------- glowing quest things (gold rings mark the places to walk into) ----------
  SIDE.vrunes.forEach((p) => { runeStone(p.x, p.z, 1.3, false, true); glowRing(group, p.x, p.z, 0xffd23a, 1.8); });
  SIDE.vsheep.forEach((p) => { const y = gy(p.x, p.z); at(new THREE.Mesh(new THREE.SphereGeometry(0.9, 7, 5), sheepW), fixed, p.x, y + 1, p.z).scale.set(1.2, 1, 1); at(new THREE.Mesh(new THREE.SphereGeometry(0.4, 6, 5), black), fixed, p.x + 1, y + 1.1, p.z); glowRing(group, p.x, p.z, 0xffd23a, 1.4); });
  SIDE.vhorns.forEach((p) => { const y = gy(p.x, p.z); const h = cone(0.5, 2.6, cream, fixed, p.x, y + 1.3, p.z, 6); h.rotation.z = 1.2; box(0.6, 0.3, 0.3, gold, fixed, p.x - 1, y + 0.8, p.z); glowRing(group, p.x, p.z, 0xffd23a, 1.4); });
  SIDE.vboats.forEach((p, i) => { longship(p.x, p.z, i, 0.35, false); glowRing(group, p.x, p.z, 0xffd23a, 2); });
  SIDE.vshields.forEach((p, i) => { const y = gy(p.x, p.z); at(new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.2, 14), i % 2 ? red : blue), fixed, p.x, y + 1.3, p.z).rotation.x = Math.PI / 2.4; cyl(0.25, 0.25, 0.3, gold, fixed, p.x, y + 1.4, p.z, 6).rotation.x = Math.PI / 2.4; glowRing(group, p.x, p.z, 0xffd23a, 1.4); });
  SIDE.vamber.forEach((p) => { const y = gy(p.x, p.z); at(new THREE.Mesh(new THREE.DodecahedronGeometry(0.8, 0), gam), fixed, p.x, y + 0.9, p.z); glowRing(group, p.x, p.z, 0xffd23a, 1.4); });
  SIDE.vravens.forEach((p) => { const y = gy(p.x, p.z); at(new THREE.Mesh(new THREE.SphereGeometry(0.6, 6, 5), ravenB), fixed, p.x, y + 1.2, p.z).scale.set(1.3, 1, 1); at(new THREE.Mesh(new THREE.SphereGeometry(0.32, 6, 5), ravenB), fixed, p.x + 0.8, y + 1.7, p.z); cone(0.15, 0.5, gold, fixed, p.x + 1.2, y + 1.7, p.z, 4).rotation.z = -Math.PI / 2; glowRing(group, p.x, p.z, 0xffd23a, 1.4); });

  // ---------- signposts ----------
  const post = (x: number, z: number, text: string) => { cyl(0.15, 0.18, 3.2, woodDk, fixed, x, gy(x, z) + 1.6, z, 5); sign(fixed, text, 4.8, 0.9, x, gy(x, z) + 3.4, z, '#2a1a10', '#ffe27a', '#d8a030'); };
  post(TOWN_V.x + 6, TOWN_V.z - 46, 'Great Hall  >'); post(C.x - 62, C.z + 20, 'Farm  <'); post(C.x + 62, C.z + 28, 'Fjord  >'); post(PORTAL_V.x + 5, PORTAL_V.z - 4, 'Home  <');

  // ---------- the cliffs round the land ----------
  for (let i = 0; i < 70; i++) { const a = i / 70 * 6.28 + rng.range(-0.04, 0.04), r = LAND_V_RADIUS - 8 + rng.range(-6, 8), x = C.x + Math.cos(a) * r, z = C.z + Math.sin(a) * r; const y = gy(x, z); cone(rng.range(5, 9), rng.range(14, 30), i % 3 ? rock : rockLt, fixed, x, y + 7, z, 6); }

  // ---------- the glowing ring that leads home ----------
  const portal = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(3, 0.35, 10, 36), new THREE.MeshBasicMaterial({ color: 0xffd23a }));
  const film = new THREE.Mesh(new THREE.CircleGeometry(2.8, 32), new THREE.MeshBasicMaterial({ color: 0xfff3b0, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false }));
  portal.add(ring, film); portal.position.set(PORTAL_V.x, gy(PORTAL_V.x, PORTAL_V.z) + 3.4, PORTAL_V.z); group.add(portal);
  sign(fixed, 'Way home', 5, 1, PORTAL_V.x, gy(PORTAL_V.x, PORTAL_V.z) + 7.4, PORTAL_V.z, '#2a2a22', '#ffe27a', '#e0b030');
  animated.push((t) => { portal.rotation.y = t * 0.8; ring.rotation.z = t; film.scale.setScalar(1 + Math.sin(t * 3) * 0.05); });

  paintVertexColors(fixed);
  group.add(mergeStatic(fixed));
  registerAnimation((t) => { if (group.visible) animated.forEach((f) => f(t)); });
  scene.add(group);
  addLandDetail(group, 'V');
  return { group, update: () => {}, counts: { buildings, trees, towers } };
}

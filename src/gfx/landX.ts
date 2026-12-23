import { addLandDetail } from './groundDetail';
import * as THREE from 'three';
import { LAND_X_CENTER as C } from '../world/lands';
import { SHIP_X, CRASH_X, GATE_X, FIELD_X, LAKE_X, LAND_X_RADIUS, PORTAL_X, ROAD_X, TOWN_X, HILL_X, heightX } from '../world/landX';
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

/** Ground colours: dark teal rock with glowing patches, pale metal in the base, magenta crystal fields, bright green goo lake, a grey hill, scorched crash site, a dark floor under the Mothership. */
function groundColor(x: number, z: number): number[] {
  const d = dist(x, z, C);
  let c = rgb(0x3a5a5a);
  c = mix(c, rgb(0x4a6a64), 0.5 + 0.5 * Math.sin(x * 0.08 + Math.sin(z * 0.06) * 2.4));
  c = mix(c, rgb(0x9ab0b8), (1 - smooth(TOWN_X.r * 0.6, TOWN_X.r * 1.1, dist(x, z, TOWN_X))) * 0.7);
  c = mix(c, rgb(0x8a4a8a), (1 - smooth(FIELD_X.r * 0.5, FIELD_X.r * 1.1, dist(x, z, FIELD_X))) * 0.5);
  c = mix(c, rgb(0x3ad86a), (1 - smooth(10, 30, dist(x, z, { x: LAKE_X.x + 14, z: LAKE_X.z + 4 }))) * 0.9);
  c = mix(c, rgb(0x8a9aa4), (1 - smooth(HILL_X.r * 0.3, HILL_X.r * 1.0, dist(x, z, HILL_X))) * 0.6);
  c = mix(c, rgb(0x2a2a2a), (1 - smooth(CRASH_X.r * 0.5, CRASH_X.r * 1.1, dist(x, z, CRASH_X))) * 0.6);
  c = mix(c, rgb(0x6a7a82), (1 - smooth(GATE_X.r * 0.4, GATE_X.r * 0.8, dist(x, z, GATE_X))) * 0.6);
  c = mix(c, rgb(0x1a2a3a), (1 - smooth(SHIP_X.r * 0.4, SHIP_X.r * 1.2, dist(x, z, SHIP_X))) * 0.8);
  if (Math.abs(x - C.x) < 5 && z < C.z + 60 && z > C.z - 235) c = mix(c, rgb(0x7a8a92), 0.6 * (1 - smooth(2.5, 5, Math.abs(x - C.x))));        // the X-Trail
  if (d > LAND_X_RADIUS - 20) c = mix(c, rgb(0x1a2a2a), smooth(LAND_X_RADIUS - 20, LAND_X_RADIUS + 40, d));
  return c;
}

function buildTerrain(): THREE.Mesh {
  const size = 820, seg = 164;
  const g = new THREE.PlaneGeometry(size, size, seg, seg).rotateX(-Math.PI / 2).translate(C.x, 0, C.z);
  const pos = g.getAttribute('position'), cols = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    pos.setY(i, heightX(x, z));
    const c = groundColor(x, z);
    cols[i * 3] = c[0]; cols[i * 3 + 1] = c[1]; cols[i * 3 + 2] = c[2];
  }
  g.setAttribute('color', new THREE.BufferAttribute(cols, 3)); g.computeVertexNormals();
  return new THREE.Mesh(g, new THREE.MeshToonMaterial({ vertexColors: true }));
}

export interface LandX { group: THREE.Group; update: (t: number) => void; counts: { buildings: number; trees: number; towers: number } }

const gy = (x: number, z: number) => heightX(x, z);
const glowRing = (parent: THREE.Object3D, x: number, z: number, color = 0xffd23a, r = 0.9) => {
  const m = new THREE.Mesh(new THREE.TorusGeometry(r, 0.07, 5, 18), new THREE.MeshBasicMaterial({ color })); m.rotation.x = Math.PI / 2; m.position.set(x, gy(x, z) + 0.25, z); m.userData.keep = true; parent.add(m); return m;
};

export function buildLandX(scene: THREE.Scene): LandX {
  const group = new THREE.Group();
  group.add(buildTerrain());
  const fixed = new THREE.Group();
  const rng = new Rng(22700);
  const metal = matP(0xc8d4dc), metalDk = matP(0x6a7a86), steel = matP(0x9aa8b4), white = matP(0xf0f4f8), black = matP(0x22262e), teal = matP(0x2ab8a0), purple = matP(0x7a4ac8), red = matP(0xd83a4a), gold = matP(0xf0c030), rock = matP(0x4a5a5e), rockLt = matP(0x6a7a7e), blue = matP(0x3a7ae8);
  const glow = (c: number) => new THREE.MeshBasicMaterial({ color: c });
  const gg = glow(0x4af8c0), gp = glow(0xf86ad8), gb = glow(0x6ac8ff), gyl = glow(0xffe880), gl = glow(0x5aff6a);
  const gls = [gg, gp, gb, gyl, gl];
  const cols = [teal, purple, blue, red];
  let buildings = 0, trees = 0, towers = 0;
  const animated: ((t: number) => void)[] = [];
  const spots: { x: number; z: number }[] = [];
  for (const k of ['xcores', 'xcrystals', 'xpods', 'xprobes', 'xgadgets', 'xslimes', 'xsamples']) spots.push(...((SIDE as any)[k] as { x: number; z: number }[]));
  for (const k of ['xGate', 'xTownGuard', 'xrayGuard', 'xShip', 'crystalGuard', 'podGuard', 'probeGuard', 'slimeGuard', 'sampleGuard', 'xander', 'xia', 'xan', 'xiu', 'xyla', 'xerxes']) spots.push((SIDE as any)[k]);
  const free = (x: number, z: number, r = 6) => !spots.some((p) => dist(x, z, p) < r) && Math.abs(x - C.x) > 6;
  const gh = (x: number, z: number) => heightX(x, z);

  // ---------- drifting glow-spores: one Points object ----------
  {
    const n = 220, pos = new Float32Array(n * 3), seed = new Float32Array(n);
    for (let i = 0; i < n; i++) { seed[i] = rng.range(0, 1); pos[i * 3] = C.x + rng.range(-160, 160); pos[i * 3 + 1] = rng.range(0, 30); pos[i * 3 + 2] = C.z + rng.range(-100, 200); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const sp = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xa0ffe0, size: 4, sizeAttenuation: false, transparent: true, opacity: 0.9 })); sp.userData.keep = true; sp.frustumCulled = false; group.add(sp);
    animated.push((t) => { const a = g.getAttribute('position') as THREE.BufferAttribute; for (let i = 0; i < 220; i++) { a.setY(i, ((pos[i * 3 + 1] + t * (0.5 + seed[i])) % 30 + 30) % 30); a.setX(i, pos[i * 3] + Math.sin(t * 0.7 + i) * 3); } a.needsUpdate = true; });
  }

  // ---------- helpers ----------
  const lamp = (x: number, z: number, s = 1) => {
    const y = gh(x, z); cyl(0.1 * s, 0.14 * s, 3 * s, steel, fixed, x, y + 1.5 * s, z, 5);
    const o = new THREE.Mesh(new THREE.SphereGeometry(0.4 * s, 8, 6), new THREE.MeshBasicMaterial({ color: 0x80ffe0 })); o.position.set(x, y + 3.3 * s, z); o.userData.keep = true; group.add(o); flicker(o, x);
  };
  const flagpole = (x: number, z: number, c: number) => { cyl(0.12, 0.14, 9, steel, fixed, x, gh(x, z) + 4.5, z, 5); waveFlag(group, 1.6, 3.4, c, x + 0.8, gh(x, z) + 9.6, z); };
  const crystal = (x: number, z: number, s = 1, k = 0, solid = true) => {
    const y = gh(x, z), m = gls[k % 5];
    for (let i = 0; i < 4; i++) { const a = i * 1.7 + k, r = i === 0 ? 0 : 0.8 * s, h = (i === 0 ? 4.4 : 2.4 + (i % 2)) * s; const c = cone(0.55 * s, h, m, fixed, x + Math.cos(a) * r, y + h / 2, z + Math.sin(a) * r, 5); c.rotation.z = i === 0 ? 0 : Math.cos(a) * 0.3; c.rotation.x = i === 0 ? 0 : Math.sin(a) * 0.3; }
    if (solid) addCollider(x, z, 1.1 * s);
  };
  const boulder = (x: number, z: number, s = 1) => { const y = gh(x, z); at(new THREE.Mesh(new THREE.DodecahedronGeometry(1.4 * s, 0), rock), fixed, x, y + 0.9 * s, z).scale.set(1.2, 0.9, 1); addCollider(x, z, 1.5 * s); };
  const dome = (x: number, z: number, r = 5, k = 0) => {                                                // a white dome habitat with glowing windows and a tube door
    const y = gh(x, z); at(new THREE.Mesh(new THREE.SphereGeometry(r, 12, 8, 0, 6.28, 0, 1.57), k % 2 ? white : metal), fixed, x, y, z);
    cyl(r * 1.02, r * 1.02, 0.5, metalDk, fixed, x, y + 0.25, z, 14);
    for (let i = 0; i < 4; i++) { const a = i * 1.6 + k; box(1.1, 0.7, 0.2, gls[(i + k) % 5], fixed, x + Math.cos(a) * r * 0.86, y + r * 0.45, z + Math.sin(a) * r * 0.86, -a + Math.PI / 2); }
    cyl(0.9, 0.9, 2.2, metalDk, fixed, x, y + r + 0.5, z, 8);
    addCollider(x, z, r + 0.4); buildings++;
  };
  const saucer = (x: number, z: number, s = 1, hover = 0, solid = true, ry = 0) => {                   // a flying saucer, parked or hovering
    const y = gh(x, z) + hover;
    cyl(5 * s, 5 * s, 0.7 * s, metal, fixed, x, y + 2.2 * s, z, 16); cyl(2 * s, 5 * s, 0.8 * s, steel, fixed, x, y + 1.6 * s, z, 16); cyl(5 * s, 2 * s, 0.8 * s, steel, fixed, x, y + 2.8 * s, z, 16);
    at(new THREE.Mesh(new THREE.SphereGeometry(2.4 * s, 10, 6, 0, 6.28, 0, 1.57), new THREE.MeshBasicMaterial({ color: 0x80ffe0, transparent: true, opacity: 0.75 })), fixed, x, y + 3.2 * s, z);
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28; at(new THREE.Mesh(new THREE.SphereGeometry(0.3 * s, 5, 4), gls[i % 5]), fixed, x + Math.cos(a) * 4.6 * s, y + 2.2 * s, z + Math.sin(a) * 4.6 * s); }
    if (!hover) for (let i = 0; i < 3; i++) { const a = i / 3 * 6.28 + ry; cyl(0.2 * s, 0.3 * s, 1.8 * s, steel, fixed, x + Math.cos(a) * 3 * s, y + 0.9 * s, z + Math.sin(a) * 3 * s, 5); }
    if (solid) addCollider(x, z, 4.6 * s);
  };
  const dish = (x: number, z: number, s = 1) => { const y = gh(x, z); cyl(0.3 * s, 0.4 * s, 4 * s, steel, fixed, x, y + 2 * s, z, 6); const d = at(new THREE.Mesh(new THREE.SphereGeometry(2.4 * s, 10, 6, 0, 6.28, 0, 1.2), metal), fixed, x, y + 4.4 * s, z); d.rotation.x = 2.5; cyl(0.06 * s, 0.06 * s, 2.4 * s, gold, fixed, x, y + 5.6 * s, z + 0.6 * s, 4); addCollider(x, z, 0.7 * s); towers++; };
  const pod = (x: number, z: number, s = 1, k = 0, solid = true) => { const y = gh(x, z); at(new THREE.Mesh(new THREE.SphereGeometry(1.1 * s, 8, 6), gls[k % 5]), fixed, x, y + 1.2 * s, z).scale.set(1, 1.4, 1); cyl(0.9 * s, 1.1 * s, 0.3 * s, metalDk, fixed, x, y + 0.15 * s, z, 8); if (solid) addCollider(x, z, 1.1 * s); };
  const fence = (x: number, z: number, len: number, ry = 0) => { const y = gh(x, z); for (let i = 0; i < 4; i++) { const px = x + Math.cos(ry) * (i - 1.5) * len / 3, pz = z - Math.sin(ry) * (i - 1.5) * len / 3; cyl(0.15, 0.2, 2.6, steel, fixed, px, gh(px, pz) + 1.3, pz, 5); } box(len, 0.15, 0.15, gg, fixed, x, y + 2, z, ry); };

  // ---------- Xeno Base: white domes joined by tubes, a control tower, a market, lamps ----------
  {
    const P = TOWN_X;
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28 + 0.2, r = 30 + (i % 3) * 5, x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r; if (!free(x, z, 9) || dist(x, z, PORTAL_X) < 12) continue; dome(x, z, 4.4 + (i % 3) * 0.6, i); }
    { const tx = P.x - 8, tz = P.z - 18, y = gh(tx, tz); cyl(1.6, 2.2, 16, metal, fixed, tx, y + 8, tz, 10); cyl(4.4, 1.6, 3, white, fixed, tx, y + 17.5, tz, 12); cyl(4.4, 4.4, 1.6, gb, fixed, tx, y + 19.4, tz, 12); cone(3, 2.4, metalDk, fixed, tx, y + 21.4, tz, 12); addCollider(tx, tz, 2.6); towers++; buildings++; }
    for (const [dx, dz, c] of [[-22, 10, teal], [-8, 14, purple], [8, 14, blue]] as [number, number, THREE.Material][]) {
      const x = P.x + dx, z = P.z + dz, y = gh(x, z);
      box(4.2, 1, 2, white, fixed, x, y + 0.5, z); for (const s of [-1, 1]) cyl(0.12, 0.12, 2.8, steel, fixed, x + s * 1.9, y + 1.4, z - 0.8, 5);
      box(4.8, 0.15, 3, c, fixed, x, y + 2.9, z - 0.3).rotation.x = 0.2;
      for (let k = 0; k < 4; k++) at(new THREE.Mesh(new THREE.OctahedronGeometry(0.3, 0), gls[(k + Math.abs(dx)) % 5]), fixed, x - 1.2 + k * 0.8, y + 1.2, z);
      addRectCollider(x, z, 4.4, 2.2, 0, 1.2);
    }
    sign(fixed, "Xavi's shop", 4.4, 1, P.x - 22, gh(P.x - 22, P.z + 10) + 4.1, P.z + 10, '#0a2a2a', '#c0fff0', '#4af8c0');
    saucer(P.x + 26, P.z - 10, 0.9, 0, true);
    for (const [dx, dz] of [[-12, 30], [12, 30], [-30, -8], [30, 8], [0, 8]]) lamp(P.x + dx, P.z + dz, 1.2);
    for (let i = 0; i < 6; i++) { const a = rng.range(0, 6.28), r = rng.range(20, 46), x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r; if (free(x, z, 8) && dist(x, z, PORTAL_X) > 10) crystal(x, z, rng.range(0.6, 1), i); }
  }

  // ---------- Xylo Fields: crystal forests in pink, cyan and gold ----------
  {
    const P = FIELD_X;
    for (let i = 0; i < 24; i++) { const a = rng.range(0, 6.28), r = rng.range(8, P.r + 14), x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r; if (free(x, z, 6)) crystal(x, z, rng.range(0.8, 2.0), i); }
    for (let i = 0; i < 6; i++) { const a = rng.range(0, 6.28), r = rng.range(14, P.r + 10), x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r; if (free(x, z, 7)) boulder(x, z, rng.range(0.8, 1.3)); }
    sign(fixed, 'Xylo Fields', 5.4, 0.9, P.x, gh(P.x, P.z + 34) + 4.5, P.z + 34, '#2a0a2a', '#ffd0f0', '#f86ad8');
  }

  // ---------- Xenon Lake: glowing green goo with bubbling pods and a jetty ----------
  {
    const P = LAKE_X, px = P.x + 14, pz = P.z + 4, py = gh(px, pz);
    const w = new THREE.Mesh(new THREE.CylinderGeometry(22, 22, 0.3, 28), new THREE.MeshBasicMaterial({ color: 0x3aff7a, transparent: true, opacity: 0.85 })); w.position.set(px, py + 2.2, pz); w.userData.keep = true; group.add(w);
    animated.push((t) => { w.position.y = py + 2.2 + Math.sin(t * 0.9) * 0.08; });
    for (let k = 0; k < 9; k++) box(2, 0.3, 3, metalDk, fixed, px - 28 + k * 2, gh(px - 28 + k * 2, pz) + 2.5, pz + 6);
    for (let i = 0; i < 9; i++) { const a = rng.range(0, 6.28), r = rng.range(3, 18); at(new THREE.Mesh(new THREE.SphereGeometry(0.6, 6, 5), gls[i % 5]), fixed, px + Math.cos(a) * r, py + 2.8, pz + Math.sin(a) * r); }
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28 + 0.4, x = px + Math.cos(a) * 27, z = pz + Math.sin(a) * 27; if (free(x, z, 7)) pod(x, z, rng.range(0.8, 1.4), i); }
    for (let i = 0; i < 4; i++) { const a = rng.range(0, 6.28), x = px + Math.cos(a) * rng.range(30, 44), z = pz + Math.sin(a) * rng.range(30, 44); if (free(x, z, 8)) boulder(x, z, rng.range(0.8, 1.2)); }
    sign(fixed, 'Xenon Lake', 5.4, 0.9, P.x, gh(P.x, P.z + 30) + 4.5, P.z + 30, '#0a2a1a', '#c0ffd0', '#3aff7a');
  }

  // ---------- X-Ray Hill: big radar dishes pointing at the sky, an antenna mast ----------
  {
    const P = HILL_X, y = gh(P.x, P.z);
    dish(P.x - 14, P.z - 10, 2); dish(P.x + 12, P.z - 16, 2.4); dish(P.x + 22, P.z + 4, 1.6);
    { const mx = P.x - 2, mz = P.z - 26, my = gh(mx, mz); cyl(0.4, 0.8, 22, steel, fixed, mx, my + 11, mz, 6); for (let k = 0; k < 4; k++) box(4 - k * 0.7, 0.2, 0.2, steel, fixed, mx, my + 6 + k * 4, mz); at(new THREE.Mesh(new THREE.SphereGeometry(0.7, 8, 6), gp), fixed, mx, my + 22.5, mz); addCollider(mx, mz, 1); towers++; }
    for (const s of [-1, 1]) lamp(P.x + s * 6, P.z + 30, 1.2);
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28 + 0.8, x = P.x + Math.cos(a) * 30, z = P.z + 8 + Math.sin(a) * 26; if (free(x, z, 8) && z > P.z - 2) crystal(x, z, 1, i + 1); }
    sign(fixed, 'X-Ray Hill', 5.4, 0.9, P.x, y + 3.5, P.z + 28, '#0a1a2a', '#c0e8ff', '#4a9aff');
    buildings++;
  }

  // ---------- Crash Site: broken saucers, scorched ground, scattered pods ----------
  {
    const P = CRASH_X;
    saucer(P.x - 8, P.z - 6, 1.3, 0, true);
    { const bx = P.x + 14, bz = P.z + 6, y = gh(bx, bz); const s2 = cyl(5, 5, 0.7, metalDk, fixed, bx, y + 1.2, bz, 14); s2.rotation.z = 0.35; at(new THREE.Mesh(new THREE.SphereGeometry(2.2, 8, 5, 0, 6.28, 0, 1.57), metal), fixed, bx - 0.6, y + 2.6, bz).rotation.z = 0.35; addCollider(bx, bz, 4.6); }
    for (let i = 0; i < 12; i++) { const a = rng.range(0, 6.28), r = rng.range(6, P.r + 14), x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r; if (!free(x, z, 6)) continue; const y = gh(x, z); box(rng.range(1, 2.4), rng.range(0.5, 1.4), rng.range(1, 2.4), i % 2 ? metalDk : steel, fixed, x, y + 0.5, z, a); addCollider(x, z, 1.1); }
    for (let i = 0; i < 6; i++) { const a = rng.range(0, 6.28), r = rng.range(10, P.r + 8), x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r; if (free(x, z, 7)) pod(x, z, rng.range(0.7, 1.2), i); }
    sign(fixed, 'Crash Site', 5.4, 0.9, P.x, gh(P.x, P.z + 34) + 4.5, P.z + 34, '#1a1a1a', '#ffe0a0', '#d8a030');
  }

  // ---------- the X-Trail: glowing floor lights, laser fences, lamps, crystals ----------
  {
    const P = ROAD_X;
    for (let k = 0; k < 40; k++) { const z = C.z + 50 - k * 7; at(new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.12, 2.4), gg), fixed, C.x + (k % 2 ? 3.6 : -3.6), gh(C.x, z) + 0.2, z); }
    for (let i = 0; i < 6; i++) { const z = C.z + 20 - i * 34; if (free(C.x - 12, z, 6)) fence(C.x - 12, z, 10, Math.PI / 2); if (free(C.x + 12, z, 6)) fence(C.x + 12, z, 10, Math.PI / 2); }
    for (let i = 0; i < 14; i++) { const side = i % 2 ? 1 : -1, z = C.z + 40 - i * 15, x = C.x + side * rng.range(16, 34); if (free(x, z, 7) && dist(x, z, TOWN_X) > TOWN_X.r - 8) { if (i % 3) crystal(x, z, rng.range(0.7, 1.3), i); else boulder(x, z, rng.range(0.8, 1.2)); } }
    for (let i = 0; i < 6; i++) lamp(C.x + 8, C.z + 10 - i * 36, 1.1);
    sign(fixed, 'X-Trail', 5.4, 0.9, P.x + 10, gh(P.x + 10, P.z + 30) + 4.5, P.z + 30, '#0a2a2a', '#c0fff0', '#4af8c0');
  }

  // ---------- the X-Gate: two tall tech pylons with a glowing X in the middle ----------
  {
    const P = GATE_X;
    for (const s of [-1, 1]) { const x = C.x + s * 11, y = gh(x, P.z); box(4, 16, 4, metalDk, fixed, x, y + 8, P.z); box(5, 1, 5, steel, fixed, x, y + 16.4, P.z); for (let k = 0; k < 4; k++) box(0.3, 1.2, 4.1, gls[k % 5], fixed, x, y + 3 + k * 3.4, P.z); addRectCollider(x, P.z, 4.4, 4.4, 0, 1.4); lamp(C.x + s * 6.5, P.z + 5, 1.3); }
    const b1 = box(0.6, 18, 0.6, gg, fixed, C.x, gh(C.x, P.z) + 12, P.z + 2); b1.rotation.z = 0.7; const b2 = box(0.6, 18, 0.6, gp, fixed, C.x, gh(C.x, P.z) + 12, P.z + 2); b2.rotation.z = -0.7;
    sign(fixed, 'X-Gate', 9, 1.5, C.x, gh(C.x, P.z) + 6, P.z + 2.6, '#0a2a2a', '#c0fff0', '#4af8c0');
    for (let i = 0; i < 6; i++) { const s = i % 2 ? 1 : -1, x = C.x + s * rng.range(22, 40), z = P.z + rng.range(-24, 24); if (free(x, z, 8)) crystal(x, z, rng.range(1, 1.5), i); }
    flagpole(SIDE.xGate.x + 6, SIDE.xGate.z + 6, 0x2ac8a0);
    glowRing(group, SIDE.xGate.x, SIDE.xGate.z, 0xffd23a, 1.6);
    buildings++;
  }

  // ---------- Xarg's Mothership: a huge saucer hovering over a landing platform, with a beam of light ----------
  {
    const P = SHIP_X, y = gh(P.x, P.z), vz = P.z - 40, hy = 26;
    cyl(26, 28, 1.6, metalDk, fixed, P.x, y + 0.8, vz, 20);
    cyl(26, 26, 2.2, metal, fixed, P.x, y + hy + 2, vz, 24); cyl(8, 26, 3, steel, fixed, P.x, y + hy, vz, 24); cyl(26, 8, 3, steel, fixed, P.x, y + hy + 4.5, vz, 24);
    at(new THREE.Mesh(new THREE.SphereGeometry(9, 14, 8, 0, 6.28, 0, 1.57), new THREE.MeshBasicMaterial({ color: 0x80ffe0, transparent: true, opacity: 0.7 })), fixed, P.x, y + hy + 6, vz);
    for (let i = 0; i < 14; i++) { const a = i / 14 * 6.28; at(new THREE.Mesh(new THREE.SphereGeometry(0.8, 6, 5), gls[i % 5]), fixed, P.x + Math.cos(a) * 24.5, y + hy + 2, vz + Math.sin(a) * 24.5); }
    for (let i = 0; i < 4; i++) { const a = i / 4 * 6.28 + 0.8, x = P.x + Math.cos(a) * 20, z = vz + Math.sin(a) * 20; cyl(1.4, 1.8, hy, metalDk, fixed, x, y + hy / 2, z, 8); addCollider(x, z, 1.9); }
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(6, 9, hy, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0x80ffe0, transparent: true, opacity: 0.25, side: THREE.DoubleSide, depthWrite: false })); beam.position.set(P.x, y + hy / 2, vz); beam.userData.keep = true; group.add(beam);
    animated.push((t) => { (beam.material as THREE.MeshBasicMaterial).opacity = 0.2 + Math.sin(t * 2) * 0.08; beam.rotation.y = t * 0.4; });
    sign(fixed, "Xarg's Mothership", 10, 1.6, P.x, y + 13, vz + 26, '#0a0a1a', '#c0fff0', '#f86ad8');
    towers++; buildings++;
    for (const [dx, dz] of [[-14, 14], [14, 14], [0, 22]]) lamp(P.x + dx, P.z + dz, 1.4);
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28, x = P.x + Math.cos(a) * 28, z = P.z + Math.sin(a) * 18 + 4; if (z < vz + 30 || !free(x, z, 8)) continue; crystal(x, z, 1.5, i); }
    flagpole(P.x, P.z - 40 + 28, 0xf86ad8);
  }

  // ---------- glowing quest things (gold rings mark the places to walk into) ----------
  SIDE.xcores.forEach((p) => { const y = gh(p.x, p.z); cyl(0.6, 0.8, 0.5, metalDk, fixed, p.x, y + 0.25, p.z, 8); at(new THREE.Mesh(new THREE.OctahedronGeometry(1, 0), gl), fixed, p.x, y + 1.8, p.z); glowRing(group, p.x, p.z, 0xffd23a, 1.8); });
  SIDE.xcrystals.forEach((p, i) => { crystal(p.x, p.z, 0.7, i, false); glowRing(group, p.x, p.z, 0xffd23a, 1.4); });
  SIDE.xpods.forEach((p, i) => { pod(p.x, p.z, 0.8, i, false); glowRing(group, p.x, p.z, 0xffd23a, 1.4); });
  SIDE.xprobes.forEach((p) => { const y = gh(p.x, p.z); at(new THREE.Mesh(new THREE.SphereGeometry(0.8, 8, 6), metal), fixed, p.x, y + 1.4, p.z); at(new THREE.Mesh(new THREE.SphereGeometry(0.3, 6, 5), gg), fixed, p.x + 0.7, y + 1.5, p.z); cyl(0.05, 0.05, 1.4, steel, fixed, p.x, y + 2.6, p.z, 4); glowRing(group, p.x, p.z, 0xffd23a, 2); });
  SIDE.xgadgets.forEach((p) => { const y = gh(p.x, p.z); box(1.1, 0.8, 0.8, purple, fixed, p.x, y + 0.6, p.z); cyl(0.08, 0.08, 1.4, steel, fixed, p.x, y + 1.6, p.z, 4); at(new THREE.Mesh(new THREE.SphereGeometry(0.2, 5, 4), gp), fixed, p.x, y + 2.4, p.z); glowRing(group, p.x, p.z, 0xffd23a, 1.4); });
  SIDE.xslimes.forEach((p) => { const y = gh(p.x, p.z); at(new THREE.Mesh(new THREE.SphereGeometry(0.9, 8, 6, 0, 6.28, 0, 1.57), gl), fixed, p.x, y + 0.2, p.z); cyl(0.5, 0.6, 0.3, metalDk, fixed, p.x, y + 0.15, p.z, 8); glowRing(group, p.x, p.z, 0xffd23a, 1.4); });
  SIDE.xsamples.forEach((p) => { const y = gh(p.x, p.z); cyl(0.5, 0.5, 1.4, gb, fixed, p.x, y + 0.7, p.z, 8); cyl(0.55, 0.55, 0.2, steel, fixed, p.x, y + 1.5, p.z, 8); glowRing(group, p.x, p.z, 0xffd23a, 1.4); });

  // ---------- signposts ----------
  const post = (x: number, z: number, text: string) => { cyl(0.15, 0.18, 3.2, steel, fixed, x, gh(x, z) + 1.6, z, 5); sign(fixed, text, 4.8, 0.9, x, gh(x, z) + 3.4, z, '#0a2a2a', '#c0fff0', '#4af8c0'); };
  post(TOWN_X.x + 6, TOWN_X.z - 46, 'Mothership  >'); post(C.x - 62, C.z + 20, 'Crystals  <'); post(C.x + 62, C.z + 28, 'Xenon Lake  >'); post(PORTAL_X.x + 5, PORTAL_X.z - 4, 'Home  <');

  // ---------- the rocky wall round the land ----------
  for (let i = 0; i < 70; i++) { const a = i / 70 * 6.28 + rng.range(-0.04, 0.04), r = LAND_X_RADIUS - 8 + rng.range(-6, 8), x = C.x + Math.cos(a) * r, z = C.z + Math.sin(a) * r; const y = gh(x, z); cone(rng.range(5, 9), rng.range(14, 30), i % 3 ? rock : rockLt, fixed, x, y + 7, z, 6); }

  // ---------- the glowing ring that leads home ----------
  const portal = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(3, 0.35, 10, 36), new THREE.MeshBasicMaterial({ color: 0xffd23a }));
  const film = new THREE.Mesh(new THREE.CircleGeometry(2.8, 32), new THREE.MeshBasicMaterial({ color: 0xfff3b0, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false }));
  portal.add(ring, film); portal.position.set(PORTAL_X.x, gy(PORTAL_X.x, PORTAL_X.z) + 3.4, PORTAL_X.z); group.add(portal);
  sign(fixed, 'Way home', 5, 1, PORTAL_X.x, gy(PORTAL_X.x, PORTAL_X.z) + 7.4, PORTAL_X.z, '#2a2a22', '#ffe27a', '#e0b030');
  animated.push((t) => { portal.rotation.y = t * 0.8; ring.rotation.z = t; film.scale.setScalar(1 + Math.sin(t * 3) * 0.05); });

  paintVertexColors(fixed);
  group.add(mergeStatic(fixed));
  registerAnimation((t) => { if (group.visible) animated.forEach((f) => f(t)); });
  scene.add(group);
  addLandDetail(group, 'X');
  return { group, update: () => {}, counts: { buildings, trees, towers } };
}

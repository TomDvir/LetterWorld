import { addLandDetail } from './groundDetail';
import * as THREE from 'three';
import { LAND_U_CENTER as C } from '../world/lands';
import { HOLD_U, QUARRY_U, GATE_U, CAVERN_U, LAKE_U, LAND_U_RADIUS, PORTAL_U, ROAD_U, TOWN_U, RIDGE_U, heightU } from '../world/landU';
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

/** Ground colours: grey-brown cave rock with dark patches, warm tan in the village, a red floor in Ruby Cavern, a dark blue lake, a sandy quarry, a purple-black floor round the Hold. */
function groundColor(x: number, z: number): number[] {
  const d = dist(x, z, C);
  let c = rgb(0x6a6258);
  c = mix(c, rgb(0x7a7064), 0.5 + 0.5 * Math.sin(x * 0.09 + Math.sin(z * 0.07) * 2.4));
  c = mix(c, rgb(0xa88c64), (1 - smooth(TOWN_U.r * 0.6, TOWN_U.r * 1.1, dist(x, z, TOWN_U))) * 0.7);
  c = mix(c, rgb(0x8a4a4a), (1 - smooth(CAVERN_U.r * 0.5, CAVERN_U.r * 1.1, dist(x, z, CAVERN_U))) * 0.6);
  c = mix(c, rgb(0x2a4a7a), (1 - smooth(10, 30, dist(x, z, { x: LAKE_U.x + 14, z: LAKE_U.z + 4 }))) * 0.9);
  c = mix(c, rgb(0x8a8a92), (1 - smooth(RIDGE_U.r * 0.3, RIDGE_U.r * 1.0, dist(x, z, RIDGE_U))) * 0.6);
  c = mix(c, rgb(0xc8a070), (1 - smooth(QUARRY_U.r * 0.5, QUARRY_U.r * 1.1, dist(x, z, QUARRY_U))) * 0.7);
  c = mix(c, rgb(0x8a8078), (1 - smooth(GATE_U.r * 0.4, GATE_U.r * 0.8, dist(x, z, GATE_U))) * 0.6);
  c = mix(c, rgb(0x4a3a5a), (1 - smooth(HOLD_U.r * 0.4, HOLD_U.r * 1.2, dist(x, z, HOLD_U))) * 0.8);
  if (Math.abs(x - C.x) < 5 && z < C.z + 60 && z > C.z - 235) c = mix(c, rgb(0x4a4038), 0.6 * (1 - smooth(2.5, 5, Math.abs(x - C.x))));        // the Minecart Road
  if (d > LAND_U_RADIUS - 20) c = mix(c, rgb(0x2a2630), smooth(LAND_U_RADIUS - 20, LAND_U_RADIUS + 40, d));
  return c;
}

function buildTerrain(): THREE.Mesh {
  const size = 820, seg = 164;
  const g = new THREE.PlaneGeometry(size, size, seg, seg).rotateX(-Math.PI / 2).translate(C.x, 0, C.z);
  const pos = g.getAttribute('position'), cols = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    pos.setY(i, heightU(x, z));
    const c = groundColor(x, z);
    cols[i * 3] = c[0]; cols[i * 3 + 1] = c[1]; cols[i * 3 + 2] = c[2];
  }
  g.setAttribute('color', new THREE.BufferAttribute(cols, 3)); g.computeVertexNormals();
  return new THREE.Mesh(g, new THREE.MeshToonMaterial({ vertexColors: true }));
}

export interface LandU { group: THREE.Group; update: (t: number) => void; counts: { buildings: number; trees: number; towers: number } }

const gy = (x: number, z: number) => heightU(x, z);
const glowRing = (parent: THREE.Object3D, x: number, z: number, color = 0xffd23a, r = 0.9) => {
  const m = new THREE.Mesh(new THREE.TorusGeometry(r, 0.07, 5, 18), new THREE.MeshBasicMaterial({ color })); m.rotation.x = Math.PI / 2; m.position.set(x, gy(x, z) + 0.25, z); m.userData.keep = true; parent.add(m); return m;
};

export function buildLandU(scene: THREE.Scene): LandU {
  const group = new THREE.Group();
  group.add(buildTerrain());
  const fixed = new THREE.Group();
  const rng = new Rng(18500);
  const rock = matP(0x7a7a84), rockDk = matP(0x4a4a54), rockLt = matP(0xa0a0aa), brick = matP(0xb08a5a), brickDk = matP(0x8a6a44), wood = matP(0x8a6a3a), woodDk = matP(0x5a3a20), iron = matP(0x6a6a78), steel = matP(0xb8c0cc), cream = matP(0xe8dcc0), black = matP(0x2a2a34), red = matP(0xc83a3a), gold = matP(0xf0c030), orange = matP(0xe88a2a), blue = matP(0x3a6ac8), water = matP(0x2a6ab8);
  const glow = (c: number) => new THREE.MeshBasicMaterial({ color: c });
  const gcy = glow(0x6ae8f8), gpk = glow(0xf870d8), grd = glow(0xff4a5a), gam = glow(0xffc040), ggr = glow(0x5af8a0), gvi = glow(0xa070ff);
  const crystalMats = [gcy, gpk, grd, gam, ggr, gvi];
  let buildings = 0, trees = 0, towers = 0;
  const animated: ((t: number) => void)[] = [];
  const spots: { x: number; z: number }[] = [];
  for (const k of ['ucrystals', 'urubies', 'ulanterns', 'ucarts', 'upicks', 'umushrooms', 'unuggets']) spots.push(...((SIDE as any)[k] as { x: number; z: number }[]));
  for (const k of ['uGate', 'uTownGuard', 'ridgeGuard', 'uHold', 'rubyGuard', 'lanternGuard', 'cartGuard', 'mushGuard', 'nuggetGuard', 'ugo', 'una', 'uri', 'udo', 'ursa', 'ulf']) spots.push((SIDE as any)[k]);
  const free = (x: number, z: number, r = 6) => !spots.some((p) => dist(x, z, p) < r) && Math.abs(x - C.x) > 6;

  // ---------- falling dust and glints: one Points object ----------
  {
    const n = 200, pos = new Float32Array(n * 3), seed = new Float32Array(n);
    for (let i = 0; i < n; i++) { seed[i] = rng.range(0, 1); pos[i * 3] = C.x + rng.range(-160, 160); pos[i * 3 + 1] = rng.range(0, 30); pos[i * 3 + 2] = C.z + rng.range(-100, 200); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const dust = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffe8b0, size: 3, sizeAttenuation: false, transparent: true, opacity: 0.8 })); dust.userData.keep = true; dust.frustumCulled = false; group.add(dust);
    animated.push((t) => { const a = g.getAttribute('position') as THREE.BufferAttribute; for (let i = 0; i < 200; i++) { a.setY(i, ((pos[i * 3 + 1] - t * (0.6 + seed[i]) * 1.2) % 30 + 30) % 30); a.setX(i, pos[i * 3] + Math.sin(t * 0.4 + i) * 2); } a.needsUpdate = true; });
  }

  // ---------- helpers ----------
  const torch = (x: number, z: number, s = 1) => {
    const y = gy(x, z); cyl(0.1 * s, 0.14 * s, 3 * s, woodDk, fixed, x, y + 1.5 * s, z, 5);
    const o = new THREE.Mesh(new THREE.SphereGeometry(0.4 * s, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffc860 })); o.position.set(x, y + 3.3 * s, z); o.userData.keep = true; group.add(o); flicker(o, x);
  };
  const flagpole = (x: number, z: number, c: number) => { cyl(0.12, 0.14, 9, woodDk, fixed, x, gy(x, z) + 4.5, z, 5); waveFlag(group, 1.6, 3.4, c, x + 0.8, gy(x, z) + 9.6, z); };
  const crystal = (x: number, z: number, s = 1, k = 0, solid = true) => {                              // a cluster of glowing crystals
    const y = gy(x, z), m = crystalMats[k % 6];
    for (let i = 0; i < 4; i++) { const a = i * 1.7 + k, r = i === 0 ? 0 : 0.8 * s, h = (i === 0 ? 4.4 : 2.4 + (i % 2)) * s; const c = cone(0.55 * s, h, m, fixed, x + Math.cos(a) * r, y + h / 2, z + Math.sin(a) * r, 5); c.rotation.z = i === 0 ? 0 : Math.cos(a) * 0.3; c.rotation.x = i === 0 ? 0 : Math.sin(a) * 0.3; }
    cone(1.5 * s, 0.7 * s, rockDk, fixed, x, y + 0.3 * s, z, 7);
    if (solid) addCollider(x, z, 1.1 * s);
  };
  const stalagmite = (x: number, z: number, s = 1) => { const y = gy(x, z); cone(1.3 * s, 5 * s, rock, fixed, x, y + 2.5 * s, z, 6); cone(0.7 * s, 3.2 * s, rockLt, fixed, x + 0.9 * s, y + 1.6 * s, z + 0.4 * s, 5); addCollider(x, z, 1.2 * s); trees++; };
  const boulder = (x: number, z: number, s = 1) => { const y = gy(x, z); at(new THREE.Mesh(new THREE.DodecahedronGeometry(1.4 * s, 0), rock), fixed, x, y + 0.9 * s, z).scale.set(1.2, 0.9, 1); addCollider(x, z, 1.5 * s); };
  const hut = (x: number, z: number, ry = 0, k = 0, w = 5.4) => {                                       // a mud-brick hut with a timber door and a lamp window
    const y = gy(x, z), fx = Math.sin(ry), fz = Math.cos(ry);
    cyl(w / 2, w / 2 + 0.2, 3.2, k % 2 ? brick : brickDk, fixed, x, y + 1.6, z, 10);
    cone(w / 2 + 0.9, 2.6, k % 3 ? wood : woodDk, fixed, x, y + 4.5, z, 10);
    box(1.3, 2.1, 0.2, woodDk, fixed, x + fx * (w / 2 - 0.05), y + 1.05, z + fz * (w / 2 - 0.05), ry);
    box(0.9, 0.9, 0.2, gam, fixed, x + fx * (w / 2 - 0.05) + Math.cos(ry) * 1.6, y + 2, z + fz * (w / 2 - 0.05) - Math.sin(ry) * 1.6, ry);
    addCollider(x, z, w / 2 + 0.4); buildings++;
  };
  const mineCart = (x: number, z: number, ry = 0, ore = 0, solid = true) => {                           // a mine cart full of ore
    const y = gy(x, z);
    box(3.2, 1.4, 2.1, iron, fixed, x, y + 1.3, z, ry); box(2.8, 0.3, 1.7, ore ? gam : rockDk, fixed, x, y + 2.05, z, ry);
    for (const dx of [-1, 1]) for (const dz of [-1.0, 1.0]) cyl(0.45, 0.45, 0.2, black, fixed, x + Math.cos(ry) * dx - Math.sin(ry) * dz, y + 0.45, z - Math.sin(ry) * dx + Math.cos(ry) * dz, 8).rotation.x = Math.PI / 2;
    if (solid) addRectCollider(x, z, 3.4, 2.3, ry, 1);
  };
  const arch = (x: number, z: number, w = 12) => {                                                       // a timber support over the road
    const y = gy(x, z); for (const s of [-1, 1]) { cyl(0.4, 0.5, 6.4, woodDk, fixed, x + s * w / 2, y + 3.2, z, 6); addCollider(x + s * w / 2, z, 0.6); }
    box(w + 2, 0.7, 0.8, wood, fixed, x, y + 6.6, z);
  };

  // ---------- Underhill Village: round huts, a hoist tower, a market, lamps, the big mine mouth ----------
  {
    const P = TOWN_U;
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28 + 0.2, r = 28 + (i % 3) * 5, x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r; if (!free(x, z, 8) || dist(x, z, PORTAL_U) < 12) continue; hut(x, z, a + Math.PI, i); }
    { const hx = P.x - 8, hz = P.z - 16, y = gy(hx, hz);
      for (const s of [-1, 1]) { box(0.6, 12, 0.6, woodDk, fixed, hx + s * 2.2, y + 6, hz, 0); box(0.6, 12, 0.6, woodDk, fixed, hx + s * 2.2, y + 6, hz + 2.2); }
      cyl(2.4, 2.4, 0.6, iron, fixed, hx, y + 12.2, hz + 1.1, 12).rotation.z = Math.PI / 2; box(5.4, 0.5, 3, wood, fixed, hx, y + 12.8, hz + 1.1); addRectCollider(hx, hz + 1, 5.4, 3, 0, 1); towers++; }
    for (const [dx, dz, c] of [[-22, 10, red], [-8, 14, blue], [8, 14, orange]] as [number, number, THREE.Material][]) {
      const x = P.x + dx, z = P.z + dz, y = gy(x, z);
      box(4.2, 1, 2, cream, fixed, x, y + 0.5, z); for (const s of [-1, 1]) cyl(0.12, 0.12, 2.8, woodDk, fixed, x + s * 1.9, y + 1.4, z - 0.8, 5);
      box(4.8, 0.15, 3, c, fixed, x, y + 2.9, z - 0.3).rotation.x = 0.2;
      for (let k = 0; k < 4; k++) at(new THREE.Mesh(new THREE.OctahedronGeometry(0.3, 0), crystalMats[(k + Math.abs(dx)) % 6]), fixed, x - 1.2 + k * 0.8, y + 1.2, z);
      addRectCollider(x, z, 4.4, 2.2, 0, 1.2);
    }
    sign(fixed, "Uma's shop", 4.4, 1, P.x - 22, gy(P.x - 22, P.z + 10) + 4.1, P.z + 10, '#3a2616', '#ffe27a', '#e8b020');
    { const mx = P.x + 34, mz = P.z - 30, y = gy(mx, mz);                                              // the big mine mouth
      box(14, 12, 6, rockDk, fixed, mx, y + 6, mz); box(6, 8, 6.4, black, fixed, mx, y + 4, mz + 0.2); box(8, 0.8, 1, wood, fixed, mx, y + 8.2, mz + 3.2); for (const s of [-1, 1]) cyl(0.35, 0.4, 8, woodDk, fixed, mx + s * 3.4, y + 4, mz + 3.2, 6);
      addRectCollider(mx, mz, 14, 6, 0, 1.2); buildings++; sign(fixed, 'Old mine', 4, 0.9, mx, y + 10, mz + 3.4, '#2a1a10', '#ffe27a', '#e8b020'); }
    for (const [dx, dz] of [[-12, 30], [12, 30], [0, 8], [-30, -8], [30, 8]]) torch(P.x + dx, P.z + dz, 1.2);
    for (let i = 0; i < 6; i++) { const a = rng.range(0, 6.28), r = rng.range(20, 46), x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r; if (free(x, z, 8) && dist(x, z, PORTAL_U) > 10) boulder(x, z, rng.range(0.6, 1)); }
  }

  // ---------- Ruby Cavern: tall glowing crystals everywhere, red rock ----------
  {
    const P = CAVERN_U;
    for (let i = 0; i < 18; i++) { const a = rng.range(0, 6.28), r = rng.range(8, P.r + 14), x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r; if (!free(x, z, 7)) continue; crystal(x, z, rng.range(0.8, 1.7), i); }
    for (let i = 0; i < 8; i++) { const a = rng.range(0, 6.28), r = rng.range(14, P.r + 10), x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r; if (free(x, z, 7)) stalagmite(x, z, rng.range(0.8, 1.6)); }
    sign(fixed, 'Ruby Cavern', 5.4, 0.9, P.x, gy(P.x, P.z + 34) + 4.5, P.z + 34, '#4a1a1a', '#ffd0d0', '#e83a3a');
  }

  // ---------- Umber Lake: dark water with glowing mushrooms, a wooden jetty, a cart track ----------
  {
    const P = LAKE_U, px = P.x + 14, pz = P.z + 4, py = gy(px, pz);
    const w = new THREE.Mesh(new THREE.CylinderGeometry(21, 21, 0.3, 28), new THREE.MeshBasicMaterial({ color: 0x2a6ab8, transparent: true, opacity: 0.85 })); w.position.set(px, py + 2.2, pz); w.userData.keep = true; group.add(w);
    animated.push((t) => { w.position.y = py + 2.2 + Math.sin(t * 0.9) * 0.05; });
    for (let k = 0; k < 8; k++) box(2, 0.3, 1.4, woodDk, fixed, px - 24 + k * 2, gy(px - 24 + k * 2, pz) + 2.5, pz + 0.1);
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28 + 0.3, x = px + Math.cos(a) * 26, z = pz + Math.sin(a) * 26; if (!free(x, z, 7)) continue; const y = gy(x, z); cyl(0.2, 0.3, 1.6, cream, fixed, x, y + 0.8, z, 5); cone(1.2, 0.9, ggr, fixed, x, y + 1.9, z, 8); }
    for (let i = 0; i < 6; i++) { const a = rng.range(0, 6.28), x = px + Math.cos(a) * rng.range(30, 44), z = pz + Math.sin(a) * rng.range(30, 44); if (free(x, z, 8)) stalagmite(x, z, rng.range(0.7, 1.3)); }
    sign(fixed, 'Umber Lake', 5.4, 0.9, P.x, gy(P.x, P.z + 30) + 4.5, P.z + 30, '#10203a', '#d0f0ff', '#3a8ad8');
  }

  // ---------- Upper Ridge: terraced rock, a lift tower, banners ----------
  {
    const P = RIDGE_U, y = gy(P.x, P.z);
    for (let k = 0; k < 5; k++) box(18 - k * 3, 3, 14 - k * 2.4, k % 2 ? rock : rockLt, fixed, P.x + 4, y + 1.5 + k * 3, P.z - 14, k * 0.15);
    addCollider(P.x + 4, P.z - 14, 8);
    for (const s of [-1, 1]) { box(0.7, 10, 0.7, woodDk, fixed, P.x - 22 + s * 2, y + 5, P.z - 6); } box(5.4, 0.6, 1.2, wood, fixed, P.x - 22, y + 10, P.z - 6); addRectCollider(P.x - 22, P.z - 6, 5, 1.4, 0, 1); towers++;
    for (let k = 0; k < 6; k++) { const x = P.x - 20 + k * 7, z = P.z + 2 + (k % 2) * 6; if (free(x, z, 6)) boulder(x, z, 0.8 + (k % 3) * 0.2); }
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28 + 0.8, x = P.x + Math.cos(a) * 30, z = P.z + 8 + Math.sin(a) * 26; if (free(x, z, 8) && z > P.z - 2) crystal(x, z, 1.1, i + 2); }
    for (const s of [-1, 1]) torch(P.x + s * 6, P.z + 30, 1.2);
    sign(fixed, 'Upper Ridge', 5.4, 0.9, P.x, y + 3.5, P.z + 28, '#2a2a34', '#e0e0f0', '#8a8a98');
    buildings++;
  }

  // ---------- Ore Quarry: stepped terraces, a crane, ore carts, barrels ----------
  {
    const P = QUARRY_U;
    for (let k = 0; k < 4; k++) { const x = P.x - 14 + k * 4, y = gy(x, P.z - 14); box(14 - k * 2.4, 3, 8, k % 2 ? brick : matP(0xc8a070), fixed, x, y + 1.5 + k * 3, P.z - 16 - k * 3); }
    addRectCollider(P.x - 8, P.z - 22, 16, 9, 0, 1.2);
    { const cx = P.x + 20, cz = P.z - 6, y = gy(cx, cz); cyl(0.5, 0.6, 12, woodDk, fixed, cx, y + 6, cz, 6); box(14, 0.6, 0.6, wood, fixed, cx - 5, y + 12, cz); box(0.2, 5, 0.2, iron, fixed, cx - 11, y + 9.5, cz); box(2, 1.4, 2, iron, fixed, cx - 11, y + 6.6, cz); addCollider(cx, cz, 1.4); towers++; }
    for (let i = 0; i < 5; i++) { const a = rng.range(0, 6.28), r = rng.range(10, P.r + 10), x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r; if (free(x, z, 7)) mineCart(x, z, a, i % 2); }
    for (let i = 0; i < 8; i++) { const a = rng.range(0, 6.28), r = rng.range(8, P.r + 14), x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r; if (!free(x, z, 6)) continue; const y = gy(x, z); cyl(0.8, 0.8, 1.6, woodDk, fixed, x, y + 0.8, z, 8); addCollider(x, z, 0.9); }
    sign(fixed, 'Ore Quarry', 5.4, 0.9, P.x, gy(P.x, P.z + 34) + 4.5, P.z + 34, '#4a3216', '#ffe8b0', '#d89a3a');
    buildings++;
  }

  // ---------- the Minecart Road: rails, timber supports, lamps, crystals ----------
  {
    const P = ROAD_U;
    for (let k = 0; k < 80; k++) { const z = C.z + 55 - k * 3.6, x = C.x; box(3.4, 0.2, 0.5, woodDk, fixed, x, gy(x, z) + 0.15, z); }
    for (const dx of [-0.8, 0.8]) for (let k = 0; k < 20; k++) { const z = C.z + 55 - k * 14.4 - 7.2; box(0.25, 0.25, 14.6, iron, fixed, C.x + dx, gy(C.x + dx, z) + 0.4, z); }
    for (let k = 0; k < 7; k++) arch(C.x, C.z + 20 - k * 32, 12);
    for (let i = 0; i < 14; i++) { const side = i % 2 ? 1 : -1, z = C.z + 40 - i * 15, x = C.x + side * rng.range(14, 30); if (free(x, z, 7) && dist(x, z, TOWN_U) > TOWN_U.r - 8) crystal(x, z, rng.range(0.8, 1.4), i); }
    for (let i = 0; i < 6; i++) { const z = C.z + 10 - i * 36; torch(C.x + 8, z, 1.1); }
    sign(fixed, 'Minecart Road', 5.4, 0.9, P.x + 10, gy(P.x + 10, P.z + 30) + 4.5, P.z + 30, '#2a2a34', '#ffe27a', '#e8b020');
  }

  // ---------- the Under Gate: two stone pillars, an iron beam, banner ----------
  {
    const P = GATE_U;
    for (const s of [-1, 1]) { const x = C.x + s * 11, y = gy(x, P.z); box(7, 16, 7, rock, fixed, x, y + 8, P.z); box(8, 1.2, 8, rockLt, fixed, x, y + 16.4, P.z); addRectCollider(x, P.z, 7.4, 7.4, 0, 1.4); torch(C.x + s * 6.5, P.z + 5, 1.3); }
    box(22, 2, 2.4, iron, fixed, C.x, gy(C.x, P.z) + 14, P.z);
    sign(fixed, 'Under Gate', 9, 1.5, C.x, gy(C.x, P.z) + 11.5, P.z + 1.6, '#2a2a34', '#ffe27a', '#e8b020');
    for (let i = 0; i < 6; i++) { const s = i % 2 ? 1 : -1, x = C.x + s * rng.range(22, 40), z = P.z + rng.range(-24, 24); if (free(x, z, 8)) boulder(x, z, rng.range(0.9, 1.5)); }
    flagpole(SIDE.uGate.x + 6, SIDE.uGate.z + 6, 0xc83a3a);
    glowRing(group, SIDE.uGate.x, SIDE.uGate.z, 0xffd23a, 1.6);
    buildings++;
  }

  // ---------- Ulgor's Deep Hold: a huge dark rock fortress with a molehole door and a crown of crystals ----------
  {
    const P = HOLD_U, y = gy(P.x, P.z), vz = P.z - 40;
    for (let k = 0; k < 4; k++) box(44 - k * 2, 5, 26 - k, k % 2 ? rockDk : rock, fixed, P.x, y + 2.5 + k * 5, vz, 0);
    for (let k = 0; k < 11; k++) box(2.8, 2, 2.8, rockDk, fixed, P.x - 20 + k * 4, y + 21, vz + 12);
    for (const [dx, dz, h] of [[-24, 8, 30], [24, 8, 30], [-24, -12, 24], [24, -12, 24]]) { cyl(3.6, 4.4, h, rock, fixed, P.x + dx, y + h / 2, vz + dz, 8); cone(4.2, 7, rockDk, fixed, P.x + dx, y + h + 3.5, vz + dz, 8); addCollider(P.x + dx, vz + dz, 4.4); }
    for (let k = 0; k < 5; k++) cone(1.6, 9 + (k % 3) * 2, crystalMats[k % 6], fixed, P.x - 12 + k * 6, y + 25 + (k % 3), vz, 5);
    box(10, 12, 0.8, black, fixed, P.x, y + 6, vz + 13.4); cone(6, 3.2, rockDk, fixed, P.x, y + 13.6, vz + 13.4, 3).rotation.x = Math.PI / 2;
    sign(fixed, "Ulgor's Deep Hold", 10, 1.6, P.x, y + 16, vz + 14.4, '#1a0a2a', '#ffe0a0', '#a070ff');
    addRectCollider(P.x, vz, 44, 26, 0, 1.5); towers++; buildings++;
    for (const [dx, dz] of [[-14, 14], [14, 14], [0, 22]]) torch(P.x + dx, P.z + dz, 1.4);
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28, x = P.x + Math.cos(a) * 28, z = P.z + Math.sin(a) * 18 + 4; if (z < vz + 22 || !free(x, z, 8)) continue; stalagmite(x, z, 1.5); }
    flagpole(P.x, P.z - 40, 0x6a40c8);
  }

  // ---------- glowing quest things (gold rings mark the places to walk into) ----------
  SIDE.ucrystals.forEach((p, i) => { crystal(p.x, p.z, 1.4, i, false); glowRing(group, p.x, p.z, 0xffd23a, 1.8); });
  SIDE.urubies.forEach((p) => { const y = gy(p.x, p.z); at(new THREE.Mesh(new THREE.OctahedronGeometry(0.9, 0), grd), fixed, p.x, y + 1.3, p.z); glowRing(group, p.x, p.z, 0xffd23a, 1.4); });
  SIDE.ulanterns.forEach((p) => { const y = gy(p.x, p.z); cyl(0.1, 0.1, 2.4, iron, fixed, p.x, y + 1.2, p.z, 5); box(0.9, 1.1, 0.9, gam, fixed, p.x, y + 2.9, p.z); box(1.1, 0.2, 1.1, iron, fixed, p.x, y + 3.6, p.z); glowRing(group, p.x, p.z, 0xffd23a, 1.4); });
  SIDE.ucarts.forEach((p, i) => { mineCart(p.x, p.z, i, 1, false); glowRing(group, p.x, p.z, 0xffd23a, 2); });
  SIDE.upicks.forEach((p) => { const y = gy(p.x, p.z); cyl(0.12, 0.12, 3, woodDk, fixed, p.x, y + 1.5, p.z, 5); box(2.4, 0.3, 0.3, steel, fixed, p.x, y + 3, p.z); glowRing(group, p.x, p.z, 0xffd23a, 1.4); });
  SIDE.umushrooms.forEach((p) => { const y = gy(p.x, p.z); cyl(0.25, 0.35, 1.4, cream, fixed, p.x, y + 0.7, p.z, 6); cone(1.3, 1, ggr, fixed, p.x, y + 1.8, p.z, 8); glowRing(group, p.x, p.z, 0xffd23a, 1.4); });
  SIDE.unuggets.forEach((p) => { const y = gy(p.x, p.z); at(new THREE.Mesh(new THREE.DodecahedronGeometry(0.8, 0), gam), fixed, p.x, y + 0.9, p.z); glowRing(group, p.x, p.z, 0xffd23a, 1.4); });

  // ---------- signposts ----------
  const post = (x: number, z: number, text: string) => { cyl(0.15, 0.18, 3.2, woodDk, fixed, x, gy(x, z) + 1.6, z, 5); sign(fixed, text, 4.8, 0.9, x, gy(x, z) + 3.4, z, '#2a2a34', '#ffe27a', '#e8b020'); };
  post(TOWN_U.x + 6, TOWN_U.z - 46, 'Deep Hold  >'); post(C.x - 62, C.z + 20, 'Cavern  <'); post(C.x + 62, C.z + 28, 'Umber Lake  >'); post(PORTAL_U.x + 5, PORTAL_U.z - 4, 'Home  <');

  // ---------- the rocky wall round the land ----------
  for (let i = 0; i < 70; i++) { const a = i / 70 * 6.28 + rng.range(-0.04, 0.04), r = LAND_U_RADIUS - 8 + rng.range(-6, 8), x = C.x + Math.cos(a) * r, z = C.z + Math.sin(a) * r; const y = gy(x, z); cone(rng.range(5, 9), rng.range(16, 34), i % 3 ? rockDk : rock, fixed, x, y + 8, z, 6); }

  // ---------- the glowing ring that leads home ----------
  const portal = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(3, 0.35, 10, 36), new THREE.MeshBasicMaterial({ color: 0xffd23a }));
  const film = new THREE.Mesh(new THREE.CircleGeometry(2.8, 32), new THREE.MeshBasicMaterial({ color: 0xfff3b0, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false }));
  portal.add(ring, film); portal.position.set(PORTAL_U.x, gy(PORTAL_U.x, PORTAL_U.z) + 3.4, PORTAL_U.z); group.add(portal);
  sign(fixed, 'Way home', 5, 1, PORTAL_U.x, gy(PORTAL_U.x, PORTAL_U.z) + 7.4, PORTAL_U.z, '#2a2a22', '#ffe27a', '#e0b030');
  animated.push((t) => { portal.rotation.y = t * 0.8; ring.rotation.z = t; film.scale.setScalar(1 + Math.sin(t * 3) * 0.05); });

  paintVertexColors(fixed);
  group.add(mergeStatic(fixed));
  registerAnimation((t) => { if (group.visible) animated.forEach((f) => f(t)); });
  scene.add(group);
  addLandDetail(group, 'U');
  return { group, update: () => {}, counts: { buildings, trees, towers } };
}

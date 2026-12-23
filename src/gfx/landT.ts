import { addLandDetail } from './groundDetail';
import * as THREE from 'three';
import { LAND_T_CENTER as C } from '../world/lands';
import { CASTLE_T, YARD_T, GATE_T, MEADOW_T, LAKE_T, LAND_T_RADIUS, PORTAL_T, ROAD_T, TOWN_T, HILL_T, heightT } from '../world/landT';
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

/** Ground colours: bright green felt with soft patches, a pink play-mat in the village, a light blue bath-tub lake, a yellow hill, a grey-brown train yard, a purple floor round the castle. */
function groundColor(x: number, z: number): number[] {
  const d = dist(x, z, C);
  let c = rgb(0x6ac85a);
  c = mix(c, rgb(0x82d868), 0.5 + 0.5 * Math.sin(x * 0.08 + Math.sin(z * 0.06) * 2.4));
  c = mix(c, rgb(0xf4b8c8), (1 - smooth(TOWN_T.r * 0.6, TOWN_T.r * 1.1, dist(x, z, TOWN_T))) * 0.7);
  c = mix(c, rgb(0xa8e898), (1 - smooth(MEADOW_T.r * 0.5, MEADOW_T.r * 1.1, dist(x, z, MEADOW_T))) * 0.5);
  c = mix(c, rgb(0x7ac8f0), (1 - smooth(10, 30, dist(x, z, { x: LAKE_T.x + 14, z: LAKE_T.z + 4 }))) * 0.9);
  c = mix(c, rgb(0xf8e078), (1 - smooth(HILL_T.r * 0.3, HILL_T.r * 1.0, dist(x, z, HILL_T))) * 0.6);
  c = mix(c, rgb(0xb0a090), (1 - smooth(YARD_T.r * 0.5, YARD_T.r * 1.1, dist(x, z, YARD_T))) * 0.7);
  c = mix(c, rgb(0xf8d070), (1 - smooth(GATE_T.r * 0.4, GATE_T.r * 0.8, dist(x, z, GATE_T))) * 0.6);
  c = mix(c, rgb(0xb89ae0), (1 - smooth(CASTLE_T.r * 0.4, CASTLE_T.r * 1.2, dist(x, z, CASTLE_T))) * 0.8);
  if (Math.abs(x - C.x) < 5 && z < C.z + 60 && z > C.z - 235) c = mix(c, rgb(0x8a6a50), 0.6 * (1 - smooth(2.5, 5, Math.abs(x - C.x))));        // the Track Road
  if (d > LAND_T_RADIUS - 20) c = mix(c, rgb(0x3a9a4a), smooth(LAND_T_RADIUS - 20, LAND_T_RADIUS + 40, d));
  return c;
}

function buildTerrain(): THREE.Mesh {
  const size = 820, seg = 164;
  const g = new THREE.PlaneGeometry(size, size, seg, seg).rotateX(-Math.PI / 2).translate(C.x, 0, C.z);
  const pos = g.getAttribute('position'), cols = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    pos.setY(i, heightT(x, z));
    const c = groundColor(x, z);
    cols[i * 3] = c[0]; cols[i * 3 + 1] = c[1]; cols[i * 3 + 2] = c[2];
  }
  g.setAttribute('color', new THREE.BufferAttribute(cols, 3)); g.computeVertexNormals();
  return new THREE.Mesh(g, new THREE.MeshToonMaterial({ vertexColors: true }));
}

export interface LandT { group: THREE.Group; update: (t: number) => void; counts: { buildings: number; trees: number; towers: number } }

const gy = (x: number, z: number) => heightT(x, z);
const glowRing = (parent: THREE.Object3D, x: number, z: number, color = 0xffd23a, r = 0.9) => {
  const m = new THREE.Mesh(new THREE.TorusGeometry(r, 0.07, 5, 18), new THREE.MeshBasicMaterial({ color })); m.rotation.x = Math.PI / 2; m.position.set(x, gy(x, z) + 0.25, z); m.userData.keep = true; parent.add(m); return m;
};

export function buildLandT(scene: THREE.Scene): LandT {
  const group = new THREE.Group();
  group.add(buildTerrain());
  const fixed = new THREE.Group();
  const rng = new Rng(15500);
  const red = matP(0xe84a4a), blue = matP(0x3a7ae8), yellow = matP(0xf8d030), green = matP(0x3ac84a), orange = matP(0xf88a2a), purple = matP(0x9a5ae0), pink = matP(0xf870b0), teal = matP(0x2ac8c0),
    white = matP(0xffffff), cream = matP(0xfff4d8), black = matP(0x2a2a34), grey = matP(0x9aa0aa), brown = matP(0x9a6a3a), woodDk = matP(0x5a3a20), gold = matP(0xf0c030), water = matP(0x5ab8f0), steel = matP(0xb8c0cc), rail = matP(0x6a6a78), sleeper = matP(0x7a5a3a);
  const bright = [red, blue, yellow, green, orange, purple, pink, teal];
  let buildings = 0, trees = 0, towers = 0;
  const animated: ((t: number) => void)[] = [];

  // ---------- floating soap bubbles and confetti: one Points object ----------
  {
    const n = 220, pos = new Float32Array(n * 3), seed = new Float32Array(n);
    for (let i = 0; i < n; i++) { seed[i] = rng.range(0, 1); pos[i * 3] = C.x + rng.range(-160, 160); pos[i * 3 + 1] = rng.range(0, 30); pos[i * 3 + 2] = C.z + rng.range(-100, 200); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const bub = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffd8f0, size: 4, sizeAttenuation: false, transparent: true, opacity: 0.85 })); bub.userData.keep = true; bub.frustumCulled = false; group.add(bub);
    animated.push((t) => { const a = g.getAttribute('position') as THREE.BufferAttribute; for (let i = 0; i < 220; i++) { a.setY(i, ((pos[i * 3 + 1] + t * (1 + seed[i] * 1.5)) % 30 + 30) % 30); a.setX(i, pos[i * 3] + Math.sin(t * 0.6 + i) * 3); } a.needsUpdate = true; });
  }

  // ---------- helpers ----------
  const block = (x: number, z: number, s = 1, k = 0, ry = 0, solid = true) => {                       // a big coloured building block
    const y = gy(x, z); box(2.4 * s, 2.4 * s, 2.4 * s, bright[k % 8], fixed, x, y + 1.2 * s, z, ry); box(2.5 * s, 0.25 * s, 2.5 * s, white, fixed, x, y + 2.45 * s, z, ry);
    for (const [dx, dz] of [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]]) cyl(0.3 * s, 0.3 * s, 0.25 * s, bright[k % 8], fixed, x + dx * s, y + 2.6 * s, z + dz * s, 8);
    if (solid) addCollider(x, z, 1.8 * s);
  };
  const toyHouse = (x: number, z: number, ry = 0, k = 0, w = 6, d = 5) => {                          // a toy house: bright box walls, a striped roof, a round window
    const y = gy(x, z), fx = Math.sin(ry), fz = Math.cos(ry);
    box(w, 3.4, d, cream, fixed, x, y + 1.7, z, ry); box(w + 0.4, 0.5, d + 0.4, bright[k % 8], fixed, x, y + 0.25, z, ry);
    const r = cone(Math.max(w, d) * 0.85, 3.2, bright[(k + 3) % 8], fixed, x, y + 5, z, 4); r.rotation.y = Math.PI / 4 + ry; r.scale.set(w / Math.max(w, d) * 1.25, 1, d / Math.max(w, d) * 1.25);
    box(1.3, 2.1, 0.15, bright[(k + 1) % 8], fixed, x + fx * (d / 2 + 0.03), y + 1.05, z + fz * (d / 2 + 0.03), ry);
    cyl(0.7, 0.7, 0.12, water, fixed, x + fx * (d / 2 + 0.05) + Math.cos(ry) * 2, y + 2.2, z + fz * (d / 2 + 0.05) - Math.sin(ry) * 2, 10).rotation.x = Math.PI / 2 - 0 * ry;
    box(0.7, 1.3, 0.7, bright[(k + 5) % 8], fixed, x + Math.cos(ry) * w * 0.25, y + 5.8, z - Math.sin(ry) * w * 0.25, ry);
    addRectCollider(x, z, w + 0.4, d + 0.4, ry, 1.2); buildings++;
  };
  const lollipop = (x: number, z: number, s = 1, k = 0) => {                                          // a candy tree: a thin stick with a big swirly ball
    const y = gy(x, z); cyl(0.2 * s, 0.25 * s, 4.4 * s, white, fixed, x, y + 2.2 * s, z, 6);
    at(new THREE.Mesh(new THREE.SphereGeometry(2.2 * s, 9, 7), bright[k % 8]), fixed, x, y + 5.8 * s, z); at(new THREE.Mesh(new THREE.TorusGeometry(1.6 * s, 0.3 * s, 5, 12), white), fixed, x, y + 5.8 * s, z + 1.2 * s);
    addCollider(x, z, 0.6 * s); trees++;
  };
  const balloon = (x: number, z: number, k = 0, h = 6) => {                                           // a balloon on a string tied to a stick
    const y = gy(x, z); cyl(0.05, 0.05, h, white, fixed, x, y + h / 2, z, 3);
    at(new THREE.Mesh(new THREE.SphereGeometry(1.1, 8, 6), bright[k % 8]), fixed, x, y + h + 1, z).scale.set(1, 1.2, 1);
  };
  const teddy = (x: number, z: number, s = 1, k = 0, solid = true) => {                                             // a big teddy bear (a statue you can walk around)
    const y = gy(x, z), c = k % 2 ? brown : matP(0xc8884a);
    at(new THREE.Mesh(new THREE.SphereGeometry(1.4 * s, 8, 6), c), fixed, x, y + 1.4 * s, z).scale.set(1, 1.1, 0.9); at(new THREE.Mesh(new THREE.SphereGeometry(0.9 * s, 8, 6), c), fixed, x, y + 3 * s, z);
    for (const sd of [-1, 1]) { at(new THREE.Mesh(new THREE.SphereGeometry(0.35 * s, 5, 4), c), fixed, x + sd * 0.7 * s, y + 3.7 * s, z); at(new THREE.Mesh(new THREE.SphereGeometry(0.5 * s, 6, 5), c), fixed, x + sd * 1.6 * s, y + 1.6 * s, z); at(new THREE.Mesh(new THREE.SphereGeometry(0.15 * s, 4, 3), black), fixed, x + sd * 0.3 * s, y + 3.1 * s, z + 0.8 * s); }
    at(new THREE.Mesh(new THREE.SphereGeometry(0.3 * s, 5, 4), cream), fixed, x, y + 2.8 * s, z + 0.8 * s); box(0.9 * s, 0.3 * s, 0.2 * s, red, fixed, x, y + 2.3 * s, z + 0.7 * s);
    if (solid) addCollider(x, z, 1.6 * s);
  };
  const soldier = (x: number, z: number, s = 1, ry = 0) => {                                          // a tall toy soldier on a green base
    const y = gy(x, z); box(1.6 * s, 0.3 * s, 1.6 * s, green, fixed, x, y + 0.15 * s, z, ry); cyl(0.5 * s, 0.6 * s, 2.6 * s, red, fixed, x, y + 1.6 * s, z, 8);
    at(new THREE.Mesh(new THREE.SphereGeometry(0.45 * s, 7, 5), matP(0xf4c8a0)), fixed, x, y + 3.2 * s, z); cyl(0.4 * s, 0.4 * s, 0.9 * s, black, fixed, x, y + 3.8 * s, z, 8); box(0.15 * s, 3.6 * s, 0.15 * s, brown, fixed, x + 0.7 * s, y + 2.1 * s, z);
    addCollider(x, z, 0.9 * s);
  };
  const rockingHorse = (x: number, z: number, ry = 0, s = 1) => {
    const y = gy(x, z), fx = Math.sin(ry), fz = Math.cos(ry);
    box(2.4 * s, 1 * s, 0.9 * s, brown, fixed, x, y + 1.7 * s, z, ry); box(0.7 * s, 1.5 * s, 0.7 * s, brown, fixed, x + fx * 1.2 * s, y + 2.7 * s, z + fz * 1.2 * s, ry); box(0.8 * s, 0.6 * s, 0.7 * s, brown, fixed, x + fx * 1.6 * s, y + 3.3 * s, z + fz * 1.6 * s, ry);
    for (const sd of [-1, 1]) box(3.6 * s, 0.2 * s, 0.2 * s, woodDk, fixed, x - Math.cos(ry) * 0 + (-fz) * sd * 0.5 * s, y + 0.2 * s, z + fx * sd * 0.5 * s, ry);
    box(0.2 * s, 0.9 * s, 0.2 * s, red, fixed, x, y + 2.5 * s, z); addCollider(x, z, 1.5 * s);
  };
  const flagpole = (x: number, z: number, c: number) => { cyl(0.12, 0.14, 9, woodDk, fixed, x, gy(x, z) + 4.5, z, 5); waveFlag(group, 1.6, 3.4, c, x + 0.8, gy(x, z) + 9.6, z); };
  const crayon = (x: number, z: number, s = 1, k = 0) => { const y = gy(x, z); cyl(0.5 * s, 0.5 * s, 4 * s, bright[k % 8], fixed, x, y + 2 * s, z, 6); cone(0.5 * s, 1.2 * s, bright[k % 8], fixed, x, y + 4.6 * s, z, 6); addCollider(x, z, 0.6 * s); };
  const torch = (x: number, z: number, s = 1) => {
    const y = gy(x, z); cyl(0.1 * s, 0.14 * s, 3 * s, woodDk, fixed, x, y + 1.5 * s, z, 5);
    const o = new THREE.Mesh(new THREE.SphereGeometry(0.4 * s, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffe070 })); o.position.set(x, y + 3.3 * s, z); o.userData.keep = true; group.add(o); flicker(o, x);
  };
  const clear = (x: number, z: number, pad = 10) => [TOWN_T, MEADOW_T, LAKE_T, HILL_T, GATE_T, CASTLE_T].every((p) => dist(x, z, p) > p.r + pad - 12) && Math.abs(x - C.x) > 7;
  const isQuestSpot = (x: number, z: number, r = 5) => ([] as { x: number; z: number }[]).concat(SIDE.tcogs, SIDE.tteddies, SIDE.tcarriages, SIDE.tducks, SIDE.tkeys, SIDE.tpuzzles, SIDE.tcars).some((p) => dist(x, z, p) < r);

  // ---------- Tinkerton Village: toy houses round a square, a market, a clock tower of blocks, a flag ----------
  {
    const P = TOWN_T;
    for (let i = 0; i < 10; i++) {
      const a = i / 10 * Math.PI * 2 + 0.3, x = P.x + Math.cos(a) * 38, z = P.z + Math.sin(a) * 30;
      if (dist(x, z, SIDE.tilly) < 14 || dist(x, z, SIDE.toby) < 10 || dist(x, z, SIDE.tia) < 8 || dist(x, z, SIDE.tim) < 8 || dist(x, z, SIDE.trudy) < 8) continue;
      toyHouse(x, z, -a + Math.PI / 2 + Math.PI, i, 5.8 + (i % 3) * 0.6, 5);
    }
    sign(fixed, 'Tinkerton', 6.4, 1.1, P.x, gy(P.x, P.z - 40) + 7.4, P.z - 40, '#6a1a4a', '#fff0b0', '#f8a0d0');
    cyl(0.25, 0.3, 7, woodDk, fixed, P.x - 3.5, gy(P.x - 3.5, P.z - 40) + 3.5, P.z - 40, 6); cyl(0.25, 0.3, 7, woodDk, fixed, P.x + 3.5, gy(P.x + 3.5, P.z - 40) + 3.5, P.z - 40, 6);
    for (const [dx, dz, c] of [[-22, 10, red], [-8, 14, blue], [8, 14, yellow]] as [number, number, THREE.Material][]) {          // the market: three stalls with awnings
      const x = P.x + dx, z = P.z + dz, y = gy(x, z);
      box(4.2, 1, 2, cream, fixed, x, y + 0.5, z); for (const s of [-1, 1]) cyl(0.12, 0.12, 2.8, woodDk, fixed, x + s * 1.9, y + 1.4, z - 0.8, 5);
      box(4.8, 0.15, 3, c, fixed, x, y + 2.9, z - 0.3).rotation.x = 0.2;
      for (let k = 0; k < 4; k++) at(new THREE.Mesh(new THREE.SphereGeometry(0.3, 6, 5), bright[(k + Math.abs(dx)) % 8]), fixed, x - 1.2 + k * 0.8, y + 1.2, z);
      addRectCollider(x, z, 4.4, 2.2, 0, 1.2);
    }
    sign(fixed, "Tara's shop", 4.4, 1, P.x - 22, gy(P.x - 22, P.z + 10) + 4.1, P.z + 10, '#6a1a4a', '#fff0b0', '#f8a0d0');
    { const y = gy(P.x + 6, P.z - 4); for (let k = 0; k < 4; k++) box(4.2 - k * 0.7, 2.4, 4.2 - k * 0.7, bright[k * 2 % 8], fixed, P.x + 6, y + 1.2 + k * 2.4, P.z - 4, k * 0.2); cyl(1.3, 1.3, 0.3, white, fixed, P.x + 6, y + 8, P.z - 1.6, 14).rotation.x = Math.PI / 2; cone(2.6, 3, red, fixed, P.x + 6, y + 11.4, P.z - 4, 4); addCollider(P.x + 6, P.z - 4, 3); }
    flagpole(P.x + 16, P.z - 20, 0xe84a4a);
    teddy(P.x - 26, P.z + 26, 1.2, 0); rockingHorse(P.x + 24, P.z + 22, -0.6, 1); lollipop(P.x - 2, P.z + 30, 1, 2); balloon(P.x + 28, P.z + 4, 0); balloon(P.x + 30, P.z + 6, 3); balloon(P.x + 26, P.z + 7, 5);
    for (const s of [-1, 1]) torch(P.x + s * 7, P.z - 36, 1.2);
    buildings++;
  }

  // ---------- Teddy Meadow: big teddy bears, candy trees, balloons, toy flowers ----------
  {
    const P = MEADOW_T;
    for (let i = 0; i < 12; i++) { const a = rng.range(0, 6.28), r = rng.range(12, P.r + 16), x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r; if (isQuestSpot(x, z, 7) || dist(x, z, SIDE.toby) < 8 || dist(x, z, SIDE.teddyGuard) < 8) continue; lollipop(x, z, rng.range(0.9, 1.4), i); }
    for (let i = 0; i < 5; i++) { const a = i * 1.3 + 0.4, r = rng.range(18, 44), x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r; if (isQuestSpot(x, z, 7) || dist(x, z, SIDE.teddyGuard) < 9) continue; teddy(x, z, rng.range(1, 1.5), i); }
    for (let i = 0; i < 8; i++) { const a = rng.range(0, 6.28), r = rng.range(8, 40), x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r; if (isQuestSpot(x, z, 6)) continue; balloon(x, z, i, rng.range(4, 8)); }
    sign(fixed, 'Teddy Meadow', 5.4, 0.9, P.x, gy(P.x, P.z + 34) + 4.5, P.z + 34, '#6a1a4a', '#fff0b0', '#f8a0d0');
  }

  // ---------- Tub Lake: a big blue bath tub of water with rubber ducks, boats and a slide ----------
  {
    const P = LAKE_T, px = P.x + 14, pz = P.z + 4, py = gy(px, pz);
    cyl(17, 17, 0.2, water, fixed, px, py + 2.45, pz, 28); cyl(19, 19, 1, white, fixed, px, py + 2, pz, 28);
    for (let k = 0; k < 5; k++) { const a = k * 1.25 + 0.3, x = px + Math.cos(a) * 8, z = pz + Math.sin(a) * 8; at(new THREE.Mesh(new THREE.SphereGeometry(0.8, 7, 5), yellow), fixed, x, py + 3.1, z).scale.set(1.2, 0.9, 1); at(new THREE.Mesh(new THREE.SphereGeometry(0.5, 6, 5), yellow), fixed, x + 0.6, py + 3.8, z); cone(0.2, 0.5, orange, fixed, x + 1.1, py + 3.75, z, 4).rotation.z = -Math.PI / 2; }
    for (let k = 0; k < 2; k++) { const x = px - 4 + k * 10, z = pz - 8 + k * 6; box(3.2, 0.6, 1.4, k ? red : blue, fixed, x, py + 2.8, z); box(0.1, 2.2, 1.2, white, fixed, x, py + 4.2, z); }
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28, x = px + Math.cos(a) * 20.5, z = pz + Math.sin(a) * 20.5; block(x, z, 0.8, i); }
    toyHouse(P.x - 30, P.z + 26, 0.4, 2, 5, 4);
    for (let i = 0; i < 8; i++) { const a = rng.range(0, 6.28), r = rng.range(26, P.r + 20), x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r; if (dist(x, z, { x: px, z: pz }) < 26 || isQuestSpot(x, z, 6) || dist(x, z, SIDE.tess) < 6 || dist(x, z, SIDE.rubberGuard) < 6 || dist(x, z, { x: P.x - 30, z: P.z + 26 }) < 8) continue; lollipop(x, z, rng.range(0.9, 1.2), i); }
    sign(fixed, 'Tub Lake', 4.6, 0.9, P.x, gy(P.x, P.z + 34) + 4.5, P.z + 34, '#6a1a4a', '#fff0b0', '#f8a0d0');
  }

  // ---------- Tumble Hill: a leaning tower of building blocks, a spinning top, stairs ----------
  {
    const P = HILL_T, y = gy(P.x, P.z);
    for (let k = 0; k < 7; k++) box(9 - k * 0.8, 3, 9 - k * 0.8, bright[k % 8], fixed, P.x + Math.sin(k * 0.8) * 1.2, y + 1.5 + k * 3, P.z - 14 + Math.cos(k * 0.8), k * 0.25);
    cone(4.4, 4, red, fixed, P.x + Math.sin(5.6) * 1.2, y + 23, P.z - 14 + Math.cos(5.6), 4).rotation.y = Math.PI / 4; addCollider(P.x, P.z - 14, 6.4);
    for (let k = 0; k < 6; k++) block(P.x - 20 + k * 8, P.z + 2 + (k % 2) * 5, 0.9 + (k % 3) * 0.2, k + 2, k * 0.4);
    const topY = gy(P.x + 22, P.z - 6); cone(2.2, 3.4, blue, fixed, P.x + 22, topY + 1.7, P.z - 6, 12).rotation.x = Math.PI; cyl(2.6, 2.6, 0.5, yellow, fixed, P.x + 22, topY + 3.6, P.z - 6, 12); cyl(0.2, 0.2, 2, red, fixed, P.x + 22, topY + 5, P.z - 6, 5); addCollider(P.x + 22, P.z - 6, 2.4);
    for (let i = 0; i < 10; i++) { const x = P.x - 6 + i * 0.5, z = P.z + 34 - i * 2.4; box(5, 0.4, 1.2, bright[i % 8], fixed, x, gy(x, z) + 0.2, z, 0.1); }
    for (const s of [-1, 1]) torch(P.x + s * 6, P.z + 30, 1.2);
    sign(fixed, 'Tumble Hill', 5.4, 0.9, P.x, y + 3.5, P.z + 28, '#6a1a4a', '#fff0b0', '#f8a0d0');
    for (let k = 0; k < 4; k++) { const a = k / 4 * 6.28 + 0.8, x = P.x + Math.cos(a) * 30, z = P.z + 8 + Math.sin(a) * 26; if (dist(x, z, SIDE.theo) < 7 || dist(x, z, SIDE.tumbleGuard) < 8 || z < P.z - 2) continue; lollipop(x, z, 1.1, k); }
    buildings++;
  }

  // ---------- the Train Yard: toy tracks in a loop, a toy train, a station, signal lights ----------
  {
    const P = YARD_T;
    for (let k = 0; k < 24; k++) { const x = P.x - 36 + k * 3, z = P.z + 14; box(0.5, 0.2, 3, sleeper, fixed, x, gy(x, z) + 0.15, z); }
    for (const dz of [-1, 1]) box(72, 0.25, 0.25, rail, fixed, P.x, gy(P.x, P.z + 14) + 0.45, P.z + 14 + dz * 0.8);
    const eng = (x: number, z: number, c: THREE.Material) => { const y = gy(x, z); box(4, 2.2, 2.4, c, fixed, x, y + 1.7, z); cyl(1, 1, 2.6, black, fixed, x + 1, y + 3.5, z, 8).rotation.x = Math.PI / 2; cyl(0.45, 0.6, 1.2, steel, fixed, x + 1.6, y + 4.6, z, 6); box(1.8, 2.4, 2.5, yellow, fixed, x - 1.6, y + 3.4, z); for (const dx of [-1.4, 0, 1.4]) for (const dz of [-1.3, 1.3]) cyl(0.5, 0.5, 0.2, black, fixed, x + dx, y + 0.5, z + dz, 8).rotation.x = Math.PI / 2; };
    eng(P.x - 14, P.z + 14, red); for (let k = 1; k < 4; k++) { const x = P.x - 14 - k * 5, y = gy(x, P.z + 14); box(4, 1.8, 2.4, bright[(k + 2) % 8], fixed, x, y + 1.5, P.z + 14); for (const dx of [-1.2, 1.2]) for (const dz of [-1.3, 1.3]) cyl(0.5, 0.5, 0.2, black, fixed, x + dx, y + 0.5, P.z + 14 + dz, 8).rotation.x = Math.PI / 2; }
    addRectCollider(P.x - 20, P.z + 14, 20, 3, 0, 1);
    const sx = P.x + 18, sz = P.z - 12, sy = gy(sx, sz); box(14, 4, 8, cream, fixed, sx, sy + 2, sz); box(15, 0.6, 9, red, fixed, sx, sy + 4.3, sz); box(2, 3, 0.2, brown, fixed, sx, sy + 1.5, sz + 4.05); cyl(1.4, 1.4, 0.3, white, fixed, sx, sy + 6, sz + 4.2, 14).rotation.x = Math.PI / 2; addRectCollider(sx, sz, 14.4, 8.4, 0, 1.2); buildings++;
    for (let i = 0; i < 14; i++) { const a = rng.range(0, 6.28), r = rng.range(8, P.r + 14), x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r; if (isQuestSpot(x, z, 6) || dist(x, z, SIDE.tamsin) < 8 || dist(x, z, SIDE.carriageGuard) < 8 || Math.abs(z - (P.z + 14)) < 4 || dist(x, z, { x: sx, z: sz }) < 10) continue; if (i % 2) block(x, z, rng.range(0.8, 1.3), i, rng.range(0, 3)); else crayon(x, z, rng.range(0.9, 1.4), i); }
    for (let k = 0; k < 3; k++) { const x = P.x + 28 + k * 2.2, y = gy(x, P.z - 2); cyl(0.1, 0.1, 3, grey, fixed, x, y + 1.5, P.z - 2, 4); at(new THREE.Mesh(new THREE.SphereGeometry(0.4, 6, 5), [red, yellow, green][k]), fixed, x, y + 3.2, P.z - 2); }
    sign(fixed, "Tamsin's yard", 4.8, 0.9, SIDE.tamsin.x, gy(SIDE.tamsin.x, SIDE.tamsin.z) + 4.6, SIDE.tamsin.z + 3.6, '#4a1a3a', '#fff0b0', '#f8a0d0');
  }

  // ---------- the Track Road: lanterns, toy soldiers, building blocks, candy trees ----------
  for (let k = 0; k < 16; k++) {
    const z = C.z + 28 - k * 15;
    for (const side of [-1, 1]) {
      const x = C.x + side * (9 + (k % 3) * 1.6);
      if (z < GATE_T.z + 8 && z > GATE_T.z - 8) continue;
      if (isQuestSpot(x, z, 4)) continue;
      if (k % 4 === 0) torch(C.x + side * 7, z, 1.2); else if (k % 4 === 2) soldier(x, z, 1, side * 1.57); else if (k % 2) lollipop(x, z, 0.9, k); else block(x, z, 0.8, k);
    }
  }
  for (let i = 0; i < 90; i++) {
    const a = rng.range(0, 6.28), r = rng.range(60, 300), x = C.x + Math.cos(a) * r, z = C.z + Math.sin(a) * r;
    if (!clear(x, z, 12) || dist(x, z, YARD_T) < YARD_T.r + 10 || dist(x, z, ROAD_T) < 20 || isQuestSpot(x, z, 5) || dist(x, z, LAKE_T) < LAKE_T.r + 14 || dist(x, z, MEADOW_T) < MEADOW_T.r + 10) continue;
    const m = i % 8; if (m < 3) lollipop(x, z, rng.range(0.9, 1.4), i); else if (m === 3) teddy(x, z, rng.range(1, 1.4), i); else if (m === 4) block(x, z, rng.range(0.8, 1.4), i, rng.range(0, 3)); else if (m === 5) crayon(x, z, rng.range(1, 1.6), i); else if (m === 6) soldier(x, z, 1, rng.range(0, 6)); else rockingHorse(x, z, rng.range(0, 6), 1);
  }

  // ---------- the Tin Gate: two tall stacks of blocks joined by a rainbow arch ----------
  {
    const P = GATE_T, gz = P.z - 4, y = gy(P.x, gz);
    for (const s of [-1, 1]) {
      const x = P.x + s * 11; for (let k = 0; k < 6; k++) box(5 - (k % 2) * 0.4, 3, 5 - (k % 2) * 0.4, bright[(k + (s > 0 ? 3 : 0)) % 8], fixed, x, gy(x, gz) + 1.5 + k * 3, gz, k * 0.12); cone(3.4, 4, red, fixed, x, gy(x, gz) + 20, gz, 4).rotation.y = Math.PI / 4; addCollider(x, gz, 3.6); torch(P.x + s * 7, gz + 5, 1.4);
      for (let i = 0; i < 6; i++) { const wx = P.x + s * (18 + i * 8), wz = gz + Math.sin(i) * 1.5; box(6, 4 + (i % 2) * 1.6, 3, bright[(i + 2) % 8], fixed, wx, gy(wx, wz) + 2.4, wz); addCollider(wx, wz, 3.6); }
    }
    box(24, 2.4, 3.4, yellow, fixed, P.x, y + 18, gz);
    [0xe84a4a, 0xf88a2a, 0xf8d030, 0x3ac84a, 0x3a7ae8, 0x9a5ae0].forEach((c, i) => { const arc = new THREE.Mesh(new THREE.TorusGeometry(9 - i * 0.7, 0.4, 4, 24, Math.PI), new THREE.MeshBasicMaterial({ color: c })); arc.position.set(P.x, y + 8, gz); arc.userData.keep = true; group.add(arc); });
    sign(fixed, 'Tin Gate', 6, 1.2, P.x, y + 18, gz + 1.9, '#4a0a3a', '#fff0b0', '#f8a0d0');
    waveFlag(group, 2.6, 1.6, 0xe84a4a, SIDE.tGate.x + 1.4, gy(SIDE.tGate.x, SIDE.tGate.z) + 7.2, SIDE.tGate.z);
    cyl(0.12, 0.14, 7.6, woodDk, fixed, SIDE.tGate.x, gy(SIDE.tGate.x, SIDE.tGate.z) + 3.8, SIDE.tGate.z, 5);
    glowRing(group, SIDE.tGate.x, SIDE.tGate.z, 0xffd23a, 1.6);
    buildings++;
  }

  // ---------- Tobor's Toy Castle: a big castle of blocks with towers, a drawbridge, a giant wind-up key turning on top ----------
  {
    const P = CASTLE_T, y = gy(P.x, P.z), vz = P.z - 40;
    for (let k = 0; k < 4; k++) box(44, 5, 26, bright[(k * 3) % 8], fixed, P.x, y + 2.5 + k * 5, vz, 0);
    for (let k = 0; k < 11; k++) box(2.8, 2, 2.8, bright[k % 8], fixed, P.x - 20 + k * 4, y + 21, vz + 12);
    for (const [dx, dz, h] of [[-24, 8, 30], [24, 8, 30], [-24, -12, 24], [24, -12, 24]]) { for (let k = 0; k < Math.floor(h / 3); k++) cyl(3.6, 3.8, 3, bright[(k + (dx > 0 ? 2 : 0)) % 8], fixed, P.x + dx, y + 1.5 + k * 3, vz + dz, 10); cone(4.4, 6, red, fixed, P.x + dx, y + h + 2.5, vz + dz, 10); addCollider(P.x + dx, vz + dz, 4.2); }
    const key = (kx: number, ky: number, kz: number) => { cyl(0.5, 0.5, 6, gold, fixed, kx, ky + 3, kz, 6); const ring = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.5, 6, 14), new THREE.MeshBasicMaterial({ color: 0xffd23a })); ring.position.set(kx, ky + 7, kz); ring.userData.keep = true; group.add(ring); animated.push((t) => { ring.rotation.y = t * 1.5; }); };
    key(P.x, y + 22, vz);
    box(9, 11, 0.8, woodDk, fixed, P.x, y + 5.5, vz + 13.4); box(10, 1, 1, gold, fixed, P.x, y + 11.5, vz + 13.4);
    sign(fixed, "Tobor's Toy Castle", 10, 1.6, P.x, y + 14.5, vz + 14.4, '#2a0a2a', '#fff0b0', '#f8a0d0');
    addRectCollider(P.x, vz, 44, 26, 0, 1.5); towers++; buildings++;
    for (const [dx, dz] of [[-14, 14], [14, 14], [0, 22]]) torch(P.x + dx, P.z + dz, 1.4);
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28, x = P.x + Math.cos(a) * 28, z = P.z + Math.sin(a) * 18 + 4; if (z < vz + 22) continue; soldier(x, z, 1.3, a); }
    flagpole(P.x, P.z - 40, 0xe84a4a);
  }

  // ---------- glowing quest things (gold rings mark the places to walk into) ----------
  SIDE.tcogs.forEach((p) => { const y = gy(p.x, p.z); cyl(0.5, 0.7, 1.2, grey, fixed, p.x, y + 0.6, p.z, 6); const s = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.3, 8), new THREE.MeshBasicMaterial({ color: 0xffd23a })); s.position.set(p.x, y + 2.1, p.z); s.rotation.x = Math.PI / 2; s.userData.keep = true; group.add(s); animated.push((t) => { s.rotation.z = t; }); glowRing(group, p.x, p.z, 0xffd23a, 1.5); });
  SIDE.tteddies.forEach((p, i) => { teddy(p.x, p.z, 0.5, i, false); glowRing(group, p.x, p.z, 0xffd23a, 1.4); });
  SIDE.tcarriages.forEach((p, i) => { const y = gy(p.x, p.z); box(3.6, 1.6, 2.2, bright[(i + 3) % 8], fixed, p.x, y + 1.3, p.z, i); for (const dx of [-1, 1]) for (const dz of [-1.1, 1.1]) cyl(0.45, 0.45, 0.2, black, fixed, p.x + dx, y + 0.45, p.z + dz, 8).rotation.x = Math.PI / 2; glowRing(group, p.x, p.z, 0xffd23a, 2.2); });
  SIDE.tducks.forEach((p) => { const y = gy(p.x, p.z); at(new THREE.Mesh(new THREE.SphereGeometry(0.8, 7, 5), yellow), fixed, p.x, y + 0.8, p.z).scale.set(1.2, 0.9, 1); at(new THREE.Mesh(new THREE.SphereGeometry(0.5, 6, 5), yellow), fixed, p.x + 0.6, y + 1.5, p.z); cone(0.2, 0.5, orange, fixed, p.x + 1.1, y + 1.45, p.z, 4).rotation.z = -Math.PI / 2; glowRing(group, p.x, p.z, 0x7ad0ff, 1.5); });
  SIDE.tkeys.forEach((p) => { const y = gy(p.x, p.z); cyl(0.2, 0.2, 2.6, gold, fixed, p.x, y + 1.3, p.z, 5); at(new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.22, 5, 10), gold), fixed, p.x, y + 3, p.z); glowRing(group, p.x, p.z, 0xffd23a, 1.4); });
  SIDE.tpuzzles.forEach((p, i) => { const y = gy(p.x, p.z); box(1.4, 0.2, 1.4, bright[(i + 4) % 8], fixed, p.x, y + 0.2, p.z, i); at(new THREE.Mesh(new THREE.SphereGeometry(0.3, 5, 4), bright[(i + 4) % 8]), fixed, p.x + 0.8, y + 0.2, p.z); glowRing(group, p.x, p.z, 0xffd23a, 1.2); });
  SIDE.tcars.forEach((p, i) => { const y = gy(p.x, p.z); box(2.2, 0.8, 1.1, bright[i % 8], fixed, p.x, y + 0.7, p.z, i); box(1.1, 0.7, 1, white, fixed, p.x - 0.1, y + 1.4, p.z, i); for (const dx of [-0.7, 0.7]) for (const dz of [-0.6, 0.6]) cyl(0.3, 0.3, 0.15, black, fixed, p.x + dx, y + 0.3, p.z + dz, 8).rotation.x = Math.PI / 2; glowRing(group, p.x, p.z, 0x7aff8a, 1.3); });

  // ---------- signposts ----------
  const post = (x: number, z: number, text: string) => { cyl(0.15, 0.18, 3.2, woodDk, fixed, x, gy(x, z) + 1.6, z, 5); sign(fixed, text, 4.8, 0.9, x, gy(x, z) + 3.4, z, '#6a1a4a', '#fff0b0', '#f8a0d0'); };
  post(TOWN_T.x + 6, TOWN_T.z - 46, 'Toy Castle  >'); post(C.x - 62, C.z + 20, 'Meadow  <'); post(C.x + 62, C.z + 28, 'Tub Lake  >'); post(PORTAL_T.x + 5, PORTAL_T.z - 4, 'Home  <');

  // ---------- the glowing ring that leads home ----------
  const portal = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(3, 0.35, 10, 36), new THREE.MeshBasicMaterial({ color: 0xffd23a }));
  const film = new THREE.Mesh(new THREE.CircleGeometry(2.8, 32), new THREE.MeshBasicMaterial({ color: 0xfff3b0, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false }));
  portal.add(ring, film); portal.position.set(PORTAL_T.x, gy(PORTAL_T.x, PORTAL_T.z) + 3.4, PORTAL_T.z); group.add(portal);
  sign(fixed, 'Way home', 5, 1, PORTAL_T.x, gy(PORTAL_T.x, PORTAL_T.z) + 7.4, PORTAL_T.z, '#2a2a22', '#ffe27a', '#e0b030');
  animated.push((t) => { portal.rotation.y = t * 0.8; ring.rotation.z = t; film.scale.setScalar(1 + Math.sin(t * 3) * 0.05); });

  paintVertexColors(fixed);
  group.add(mergeStatic(fixed));
  registerAnimation((t) => { if (group.visible) animated.forEach((f) => f(t)); });
  scene.add(group);
  addLandDetail(group, 'T');
  return { group, update: () => {}, counts: { buildings, trees, towers } };
}

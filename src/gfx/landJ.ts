import * as THREE from 'three';
import { addLandDetail } from './groundDetail';
import { LAND_J_CENTER as C } from '../world/lands';
import { BAMBOO_J, CASTLE_J, CHERRY_J, DOJO_J, GATE_J, LAND_J_RADIUS, PADDY_J, PORTAL_J, TEMPLE_J, VILLAGE_J, heightJ } from '../world/landJ';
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

/** Ground colours: fresh green grass, packed earth in the village, raked sand at the dojo, flooded rice paddies, a dark green temple hill, stone at the castle and grey mountains at the edge. */
function groundColor(x: number, z: number): number[] {
  const d = dist(x, z, C);
  let c = rgb(0x6fa24a);
  c = mix(c, rgb(0x5c9040), 0.5 + 0.5 * Math.sin(x * 0.05 + z * 0.037));
  c = mix(c, rgb(0x8a8f86), smooth(LAND_J_RADIUS * 0.92, LAND_J_RADIUS * 1.1, d));                         // rocky edge
  c = mix(c, rgb(0xc8b48a), (1 - smooth(VILLAGE_J.r * 0.8, VILLAGE_J.r * 1.15, dist(x, z, VILLAGE_J))));
  c = mix(c, rgb(0xdccfa8), (1 - smooth(DOJO_J.r * 0.5, DOJO_J.r * 0.9, dist(x, z, DOJO_J))));
  c = mix(c, rgb(0x6aa890), (1 - smooth(PADDY_J.r * 0.6, PADDY_J.r * 1.1, dist(x, z, PADDY_J))) * 0.9);
  c = mix(c, rgb(0x4e8a3e), (1 - smooth(TEMPLE_J.r * 0.3, TEMPLE_J.r * 1.0, dist(x, z, TEMPLE_J))) * 0.8);
  c = mix(c, rgb(0x6a9a40), (1 - smooth(BAMBOO_J.r * 0.5, BAMBOO_J.r * 1.1, dist(x, z, BAMBOO_J))) * 0.8);
  c = mix(c, rgb(0xb8a888), (1 - smooth(CHERRY_J.r * 0.1, CHERRY_J.r * 0.3, Math.abs(x - CHERRY_J.x))) * smooth(-200, -150, z - C.z) * 0.0);
  c = mix(c, rgb(0x9a9a92), (1 - smooth(CASTLE_J.r * 0.4, CASTLE_J.r * 0.9, dist(x, z, CASTLE_J))) * 0.8);
  c = mix(c, rgb(0xb0a58a), (1 - smooth(GATE_J.r * 0.4, GATE_J.r * 0.8, dist(x, z, GATE_J))) * 0.5);
  if (Math.abs(x - C.x) < 5 && z < C.z + 60 && z > C.z - 235) c = mix(c, rgb(0xd8c9a0), 0.85 * (1 - smooth(2.5, 5, Math.abs(x - C.x))));        // the sandy road from the village to the castle
  return c;
}

function buildTerrain(): THREE.Mesh {
  const size = 820, seg = 164;
  const g = new THREE.PlaneGeometry(size, size, seg, seg).rotateX(-Math.PI / 2).translate(C.x, 0, C.z);
  const pos = g.getAttribute('position'), cols = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    pos.setY(i, heightJ(x, z));
    const c = groundColor(x, z);
    cols[i * 3] = c[0]; cols[i * 3 + 1] = c[1]; cols[i * 3 + 2] = c[2];
  }
  g.setAttribute('color', new THREE.BufferAttribute(cols, 3)); g.computeVertexNormals();
  return new THREE.Mesh(g, new THREE.MeshToonMaterial({ vertexColors: true }));
}

export interface LandJ { group: THREE.Group; update: (t: number) => void; counts: { buildings: number; trees: number; pagodas: number } }

const gy = (x: number, z: number) => heightJ(x, z);
const glowRing = (parent: THREE.Object3D, x: number, z: number, color = 0xffd23a, r = 0.9) => {
  const m = new THREE.Mesh(new THREE.TorusGeometry(r, 0.07, 5, 18), new THREE.MeshBasicMaterial({ color })); m.rotation.x = Math.PI / 2; m.position.set(x, gy(x, z) + 0.25, z); m.userData.keep = true; parent.add(m); return m;
};

/** The Land of J: Japan long ago. A village with a red gate, a dojo, rice paddies, bamboo, cherry trees, a temple with a pagoda and the Shogun's castle. */
export function buildLandJ(scene: THREE.Scene): LandJ {
  const group = new THREE.Group();
  group.add(buildTerrain());
  const fixed = new THREE.Group();
  const rng = new Rng(9400);
  const red = matP(0xc02a2a), redDk = matP(0x8a1f1f), black = matP(0x1c1c22), white = matP(0xf4f0e4), wood = matP(0x8a5a30), woodDk = matP(0x4e3320), tile = matP(0x3a4252), tileDk = matP(0x262c38),
    stone = matP(0x9a9a94), stoneDk = matP(0x77776f), gold = matP(0xe0b030), pink = matP(0xf6a8c4), pinkDk = matP(0xe888ae), green = matP(0x4a9a3a), bamboo = matP(0x6ab04a), bambooDk = matP(0x4a8a30),
    water = matP(0x5ab4d0), paddy = matP(0x7ac060), paddyDk = matP(0x4e9a48), sand = matP(0xe0d2a8), paper = matP(0xf8f0d8), stripeA = matP(0xd23a3a), stripeB = matP(0xf4f0e4);
  let buildings = 0, trees = 0, pagodas = 0;
  const animated: ((t: number) => void)[] = [];

  // ---------- helpers: a house, a torii gate, a pagoda, trees ----------
  const roof = (w: number, d: number, y: number, x: number, z: number, ry: number, mat: THREE.Material, h = 2.4) => {
    const r = cone(Math.max(w, d) * 0.78, h, mat, fixed, x, y + h / 2, z, 4); r.rotation.y = Math.PI / 4 + ry; r.scale.set(w / Math.max(w, d), 1, d / Math.max(w, d));
    return r;
  };
  const house = (x: number, z: number, ry = 0, w = 7, d = 6, hgt = 3.2) => {
    const y = gy(x, z);
    box(w, hgt, d, white, fixed, x, y + hgt / 2, z, ry); box(w + 0.3, 0.3, d + 0.3, woodDk, fixed, x, y + 0.15, z, ry);
    box(0.25, hgt, d + 0.05, woodDk, fixed, x, y + hgt / 2, z, ry); box(w + 0.05, 0.25, d + 0.05, woodDk, fixed, x, y + hgt - 0.1, z, ry);
    const fx = Math.sin(ry), fz = Math.cos(ry);
    box(1.6, 2.2, 0.15, paper, fixed, x + fx * (d / 2 + 0.02), y + 1.2, z + fz * (d / 2 + 0.02), ry);
    roof(w * 1.55, d * 1.55, y + hgt - 0.1, x, z, ry, tile, 2.6);
    addRectCollider(x, z, w + 0.4, d + 0.4, ry, 1.2); buildings++;
  };
  const torii = (x: number, z: number, ry = 0, s = 1) => {
    const y = gy(x, z), cx = Math.cos(ry), cz = -Math.sin(ry);
    for (const side of [-1, 1]) { cyl(0.38 * s, 0.45 * s, 6.4 * s, red, fixed, x + cx * side * 2.6 * s, y + 3.2 * s, z + cz * side * 2.6 * s, 8); cyl(0.5 * s, 0.5 * s, 0.4 * s, black, fixed, x + cx * side * 2.6 * s, y + 0.2 * s, z + cz * side * 2.6 * s, 8); }
    box(8.4 * s, 0.5 * s, 0.7 * s, black, fixed, x, y + 6.5 * s, z, ry + Math.PI / 2 * 0); box(7 * s, 0.4 * s, 0.5 * s, red, fixed, x, y + 5.2 * s, z, ry);
    const top = box(9.6 * s, 0.4 * s, 0.9 * s, black, fixed, x, y + 7 * s, z, ry); top.rotation.z = 0;
    for (const side of [-1, 1]) addCollider(x + cx * side * 2.6 * s, z + cz * side * 2.6 * s, 0.7 * s);
  };
  const pagoda = (x: number, z: number, tiers = 5, s = 1) => {
    const y = gy(x, z);
    box(8 * s, 1, 8 * s, stone, fixed, x, y + 0.5, z);
    for (let i = 0; i < tiers; i++) {
      const w = (6 - i * 0.8) * s, yy = y + 1 + i * 3.2 * s;
      box(w, 2.2 * s, w, i % 2 ? white : red, fixed, x, yy + 1.1 * s, z); roof(w * 1.9, w * 1.9, yy + 2 * s, x, z, 0, tile, 1.6 * s);
    }
    cyl(0.12 * s, 0.12 * s, 5 * s, gold, fixed, x, y + 1 + tiers * 3.2 * s + 2 * s, z, 5);
    addRectCollider(x, z, 8.6 * s, 8.6 * s, 0, 1.2); buildings++; pagodas++;
  };
  const cherry = (x: number, z: number, s = 1) => {
    const y = gy(x, z); cyl(0.28 * s, 0.4 * s, 3.2 * s, woodDk, fixed, x, y + 1.6 * s, z, 6);
    for (const [dx, dy, dz, r] of [[0, 4.2, 0, 2.6], [1.7, 3.5, 0.6, 1.9], [-1.6, 3.7, -0.5, 2.0], [0.2, 5.2, 0.9, 1.6]]) { const m = new THREE.Mesh(new THREE.SphereGeometry(r * s, 7, 5), (dx + dz) > 0 ? pink : pinkDk); at(m, fixed, x + dx * s, y + dy * s, z + dz * s); }
    addCollider(x, z, 0.5 * s); trees++;
  };
  const pine = (x: number, z: number, s = 1) => {
    const y = gy(x, z); cyl(0.3 * s, 0.4 * s, 2.4 * s, woodDk, fixed, x, y + 1.2 * s, z, 5);
    for (let i = 0; i < 3; i++) cone((2.4 - i * 0.55) * s, 2.2 * s, green, fixed, x, y + (3 + i * 1.4) * s, z, 7);
    addCollider(x, z, 0.5 * s); trees++;
  };
  const lantern = (x: number, z: number, s = 1) => {
    const y = gy(x, z); cyl(0.3 * s, 0.4 * s, 0.6 * s, stoneDk, fixed, x, y + 0.3 * s, z, 6); cyl(0.2 * s, 0.2 * s, 1.2 * s, stone, fixed, x, y + 1.2 * s, z, 6);
    box(0.9 * s, 0.8 * s, 0.9 * s, stone, fixed, x, y + 2.2 * s, z); box(0.5 * s, 0.5 * s, 0.5 * s, matP(0xffe8a0), fixed, x, y + 2.2 * s, z); cone(0.9 * s, 0.6 * s, stoneDk, fixed, x, y + 2.9 * s, z, 4).rotation.y = Math.PI / 4;
    addCollider(x, z, 0.5);
  };
  const clear = (x: number, z: number, pad = 10) => [VILLAGE_J, DOJO_J, PADDY_J, TEMPLE_J, GATE_J, CASTLE_J].every((p) => dist(x, z, p) > p.r + pad - 12) && Math.abs(x - C.x) > 7;

  // ---------- Jiro Village: houses around a square, the red gate, the market, the well ----------
  {
    const P = VILLAGE_J;
    torii(P.x, P.z - 40, 0, 1.2);                                                                   // the red gate on the road
    sign(fixed, 'Jiro Village', 6.4, 1.1, P.x, gy(P.x, P.z - 40) + 9.6, P.z - 40, '#8a1f1f', '#f8f0d8', '#e0b030');
    for (let i = 0; i < 9; i++) {
      const a = i / 9 * Math.PI * 2 + 0.3, x = P.x + Math.cos(a) * 38, z = P.z + Math.sin(a) * 30;
      if (dist(x, z, SIDE.jiro) < 14 || dist(x, z, SIDE.junko) < 10 || dist(x, z, SIDE.jade) < 8) continue;
      house(x, z, -a + Math.PI / 2 + Math.PI, 7 + (i % 3), 6 + (i % 2));
    }
    // the market: three stalls with striped awnings (Jun's shop is the middle one)
    for (const [dx, dz] of [[-22, 10], [-8, 14], [8, 14]]) {
      const x = P.x + dx, z = P.z + dz, y = gy(x, z);
      box(4.2, 0.9, 2, wood, fixed, x, y + 0.45, z); for (const s of [-1, 1]) cyl(0.12, 0.12, 2.8, woodDk, fixed, x + s * 1.9, y + 1.4, z - 0.8, 5);
      for (let k = 0; k < 6; k++) box(0.7, 0.12, 2.6, k % 2 ? stripeA : stripeB, fixed, x - 1.75 + k * 0.7, y + 2.85 - Math.abs(k - 2.5) * 0.05, z - 0.4);
      box(1.2, 0.5, 0.8, matP(0xe8a030), fixed, x - 1, y + 1.15, z); box(1, 0.4, 0.8, matP(0x6aa84a), fixed, x + 0.9, y + 1.1, z);
      addRectCollider(x, z, 4.4, 2.2, 0, 1.2);
    }
    sign(fixed, "Jun's shop", 4.4, 1, P.x - 22, gy(P.x - 22, P.z + 10) + 4.1, P.z + 10, '#3a2616', '#f8f0d8', '#e0b030');
    // the well and a cherry tree in the square
    const wy = gy(P.x + 6, P.z - 2); cyl(1.2, 1.3, 1, stone, fixed, P.x + 6, wy + 0.5, P.z - 2, 10); cyl(1, 1, 0.1, water, fixed, P.x + 6, wy + 0.95, P.z - 2, 10); addCollider(P.x + 6, P.z - 2, 1.6);
    cherry(P.x - 12, P.z - 2, 1.4); lantern(P.x + 14, P.z + 6); lantern(P.x - 2, P.z + 24); buildings++;
    waveFlag(group, 1.4, 3.4, 0xc02a2a, P.x + 16, gy(P.x + 16, P.z - 20) + 8, P.z - 20);                // a long red banner on a pole
    cyl(0.12, 0.14, 9, woodDk, fixed, P.x + 15.2, gy(P.x + 15.2, P.z - 20) + 4.5, P.z - 20, 5);
  }

  // ---------- the dojo: a big wooden hall, a raked sand yard, training posts ----------
  {
    const P = DOJO_J, y = gy(P.x, P.z);
    box(18, 4, 11, wood, fixed, P.x, y + 2, P.z - 12); box(18.4, 0.4, 11.4, woodDk, fixed, P.x, y + 0.2, P.z - 12); box(5, 3, 0.2, paper, fixed, P.x, y + 1.8, P.z - 6.4);
    roof(28, 18, y + 4, P.x, P.z - 12, 0, tile, 3.6); addRectCollider(P.x, P.z - 12, 18.4, 11.4, 0, 1.2); buildings++;
    sign(fixed, 'Dojo', 4, 1, P.x, y + 4.6, P.z - 5.8, '#1c1c22', '#f8f0d8', '#c02a2a');
    for (let i = 0; i < 4; i++) { const x = P.x - 12 + i * 8, z = P.z + 6; cyl(0.35, 0.4, 2.2, woodDk, fixed, x, gy(x, z) + 1.1, z, 6); box(1.4, 0.3, 0.3, wood, fixed, x, gy(x, z) + 1.5, z); addCollider(x, z, 0.6); }    // wooden practice dummies
    for (const sx of [-1, 1]) { box(0.3, 0.3, 14, woodDk, fixed, P.x + sx * 14, y + 0.3, P.z + 2); }
    waveFlag(group, 2, 1.4, 0xf4f0e4, P.x + 11, y + 8, P.z - 8);
    cyl(0.1, 0.12, 8, woodDk, fixed, P.x + 10.2, y + 4, P.z - 8, 5);
  }

  // ---------- the rice valley: paddies, a pond, a red arched bridge, a little farmhouse ----------
  {
    const P = PADDY_J;
    for (let ix = -1; ix <= 1; ix++) for (let iz = -1; iz <= 1; iz++) {
      const x = P.x + ix * 22, z = P.z + iz * 17 + 8;
      if (Math.hypot(ix, iz) > 1.5 || dist(x, z, SIDE.jin) < 8 || (ix === 1 && iz === 0)) continue;
      const y = gy(x, z);
      box(18, 0.25, 14, woodDk, fixed, x, y + 0.1, z); box(17, 0.2, 13, water, fixed, x, y + 0.2, z);
      for (let k = 0; k < 6; k++) for (let m = 0; m < 5; m++) box(0.18, 0.7, 0.18, (k + m) % 2 ? paddy : paddyDk, fixed, x - 7 + k * 2.8, y + 0.55, z - 5 + m * 2.5);
    }
    const px = P.x + 22, pz = P.z + 8, py = gy(px, pz);                                              // the pond and its bridge
    cyl(8, 8, 0.2, water, fixed, px, py + 0.12, pz, 20); cyl(8.6, 8.6, 0.15, stoneDk, fixed, px, py + 0.04, pz, 20);
    for (let k = 0; k < 7; k++) { const t = k / 6, hh = Math.sin(t * Math.PI) * 1.6; box(1.4, 0.3, 3.4, red, fixed, px - 5 + t * 10, py + 0.5 + hh, pz, 0); }
    for (const sz of [-1.6, 1.6]) for (let k = 0; k < 7; k++) { const t = k / 6; box(0.12, 0.8, 0.12, redDk, fixed, px - 5 + t * 10, py + 1.1 + Math.sin(t * Math.PI) * 1.6, pz + sz, 0); }
    for (const [dx, dz, r] of [[-2, 3.5, 1.5], [3, -3.5, 1.2], [0, -4.5, 1]]) cyl(r, r, 0.08, matP(0x4ea44a), fixed, px + dx, py + 0.25, pz + dz, 10);   // lily pads
    house(P.x - 28, P.z - 26, 0.4, 8, 6);
  }

  // ---------- the temple hill: stone steps, a torii, a hall, a pagoda and a great bell ----------
  {
    const P = TEMPLE_J, y = gy(P.x, P.z);
    pagoda(P.x + 2, P.z - 8, 5, 1.15);
    box(14, 4, 9, red, fixed, P.x - 14, gy(P.x - 14, P.z + 6) + 2, P.z + 6); roof(24, 15, gy(P.x - 14, P.z + 6) + 4, P.x - 14, P.z + 6, 0, tile, 3.4);
    addRectCollider(P.x - 14, P.z + 6, 14.4, 9.4, 0, 1.2); buildings++;
    sign(fixed, 'Temple', 4, 1, P.x - 14, gy(P.x - 14, P.z + 6) + 4.4, P.z + 10.6, '#1c1c22', '#e0b030', '#c02a2a');
    torii(P.x - 4, P.z + 32, 0.5, 1);
    for (let i = 0; i < 12; i++) { const x = P.x - 12 + i * 0.6, z = P.z + 40 - i * 2.3; box(5, 0.4, 1.2, stoneDk, fixed, x, gy(x, z) + 0.2, z, 0.5); }     // steps
    const bx = P.x + 12, bz = P.z + 8, by = gy(bx, bz);                                                // the bell
    for (const s of [-1, 1]) cyl(0.3, 0.3, 4.4, woodDk, fixed, bx + s * 1.5, by + 2.2, bz, 6);
    box(4, 0.4, 0.5, woodDk, fixed, bx, by + 4.4, bz); cyl(0.9, 1.3, 2, matP(0x6a5a3a), fixed, bx, by + 3, bz, 10); addCollider(bx, bz, 2);
    lantern(P.x - 8, P.z + 24); lantern(P.x + 2, P.z + 24); cherry(P.x + 20, P.z + 20, 1.3); cherry(P.x - 30, P.z - 10, 1.2); buildings++;
  }

  // ---------- the bamboo forest: hundreds of tall green stalks ----------
  {
    const P = BAMBOO_J;
    for (let i = 0; i < 150; i++) {
      const a = rng.range(0, 6.28), r = Math.sqrt(rng.range(0.02, 1)) * (P.r + 25), x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r;
      if (SIDE.pots.some((p) => dist(x, z, p) < 5) || SIDE.kites.some((p) => dist(x, z, p) < 5) || SIDE.shrineLamps.some((p) => dist(x, z, p) < 5) || dist(x, z, SIDE.kiteGuard) < 6) continue;
      const h = rng.range(9, 15), y = gy(x, z);
      cyl(0.16, 0.2, h, i % 3 ? bamboo : bambooDk, fixed, x, y + h / 2, z, 5);
      for (let k = 1; k < 4; k++) cyl(0.2, 0.2, 0.12, bambooDk, fixed, x, y + (h / 4) * k, z, 5);
      cone(0.9, 2.6, i % 2 ? green : bamboo, fixed, x, y + h + 0.6, z, 5);
      if (i % 2 === 0) addCollider(x, z, 0.28);
    }
    trees += 40;
  }

  // ---------- the cherry road: blossom trees and stone lanterns on both sides of the sandy road to the castle ----------
  for (let k = 0; k < 20; k++) {
    const z = C.z + 28 - k * 13;
    for (const side of [-1, 1]) {
      const x = C.x + side * (9 + (k % 3) * 1.4);
      if (z < GATE_J.z + 8 && z > GATE_J.z - 8) continue;
      if (SIDE.scrolls.some((p) => dist(x, z, p) < 4)) continue;
      cherry(x, z, 1 + (k % 3) * 0.12);
      if (k % 3 === 0) lantern(C.x + side * 6, z + 4);
    }
  }
  for (let i = 0; i < 70; i++) {                                                                     // more trees across the meadows
    const a = rng.range(0, 6.28), r = rng.range(60, 360), x = C.x + Math.cos(a) * r, z = C.z + Math.sin(a) * r;
    if (!clear(x, z, 12) || dist(x, z, BAMBOO_J) < BAMBOO_J.r + 10 || dist(x, z, CHERRY_J) < 20) continue;
    if (SIDE.scrolls.concat(SIDE.leaves, SIDE.kites, SIDE.dojoLanterns, SIDE.pots, SIDE.shrineLamps).some((p) => dist(x, z, p) < 5)) continue;
    if (i % 3) pine(x, z, rng.range(0.9, 1.4)); else cherry(x, z, rng.range(0.9, 1.3));
  }

  // ---------- the Castle Gate: a long stone wall with an opening and a wooden gate house ----------
  {
    const P = GATE_J;
    for (const sx of [-1, 1]) for (let i = 0; i < 7; i++) {
      const x = P.x + sx * (14 + i * 9), z = P.z - 4 + Math.sin(i) * 1.5, y = gy(x, z);
      box(9, 5.5, 3, i % 2 ? stone : stoneDk, fixed, x, y + 2.75, z); box(9.4, 0.8, 3.4, white, fixed, x, y + 5.5, z); roof(10, 4.2, y + 5.8, x, z, 0, tileDk, 1.1);
      addRectCollider(x, z, 9.2, 3.2, 0, 1.2);
    }
    for (const sx of [-1, 1]) {
      const x = P.x + sx * 9, y = gy(x, P.z - 4);
      box(7, 8, 6, stone, fixed, x, y + 4, P.z - 4); box(7.4, 0.9, 6.4, white, fixed, x, y + 8.2, P.z - 4); roof(11, 9.5, y + 8.6, x, P.z - 4, 0, tile, 2.8);
      addRectCollider(x, P.z - 4, 7.2, 6.2, 0, 1.2); buildings++;
    }
    box(11, 1.2, 6, woodDk, fixed, P.x, gy(P.x, P.z - 4) + 8.4, P.z - 4); roof(15, 8, gy(P.x, P.z - 4) + 9, P.x, P.z - 4, 0, tile, 2.4);
    sign(fixed, 'Castle Gate', 6, 1.2, P.x, gy(P.x, P.z - 4) + 7.2, P.z - 0.9, '#1c1c22', '#e0b030', '#c02a2a');
    for (const sx of [-1, 1]) { waveFlag(group, 2.2, 4, 0xc02a2a, P.x + sx * 5.4, gy(P.x + sx * 5.4, P.z + 10) + 7, P.z + 10); cyl(0.12, 0.14, 8.6, woodDk, fixed, P.x + sx * 4.6, gy(P.x + sx * 4.6, P.z + 10) + 4.3, P.z + 10, 5); }
    waveFlag(group, 2.6, 1.6, 0xc02a2a, SIDE.gateFlag.x + 1.4, gy(SIDE.gateFlag.x, SIDE.gateFlag.z) + 7.2, SIDE.gateFlag.z);
    cyl(0.12, 0.14, 7.6, woodDk, fixed, SIDE.gateFlag.x, gy(SIDE.gateFlag.x, SIDE.gateFlag.z) + 3.8, SIDE.gateFlag.z, 5);
    glowRing(group, SIDE.gateFlag.x, SIDE.gateFlag.z, 0xff6a5a, 1.6);
  }

  // ---------- the Shogun's castle: a stone mound, white walls and five curved golden roofs ----------
  {
    const P = CASTLE_J, y = gy(P.x, P.z);
    box(34, 3, 26, stoneDk, fixed, P.x, y + 1.5, P.z); box(28, 3, 21, stone, fixed, P.x, y + 4.5, P.z);
    const tiers = [[20, 14, 5], [16, 11, 4.6], [12, 8.5, 4.2], [8, 6, 3.8]];
    let yy = y + 6;
    tiers.forEach(([w, d, h], i) => { box(w, h, d, white, fixed, P.x, yy + h / 2, P.z); box(w + 0.6, 0.5, d + 0.6, woodDk, fixed, P.x, yy + 0.25, P.z); roof(w * 1.7, d * 1.7, yy + h - 0.2, P.x, P.z, 0, i % 2 ? tile : tileDk, 2.2); yy += h + 1.6; });
    cyl(0.2, 0.2, 3, gold, fixed, P.x, yy + 1.5, P.z, 5); box(2.6, 0.5, 0.5, gold, fixed, P.x, yy + 2.8, P.z);
    for (let i = 0; i < 4; i++) { const sx = i % 2 ? -1 : 1, sz = i < 2 ? -1 : 1; box(3.4, 3.4, 3.4, white, fixed, P.x + sx * 15, y + 3.2, P.z + sz * 11); roof(5, 5, y + 4.8, P.x + sx * 15, P.z + sz * 11, 0, tileDk, 1.8); }
    box(8, 6, 0.6, black, fixed, P.x, y + 3.8, P.z + 13.2); sign(fixed, "Shogun's Castle", 8, 1.4, P.x, y + 8, P.z + 13.6, '#1c1c22', '#e0b030', '#c02a2a');
    addRectCollider(P.x, P.z, 34.6, 26.6, 0, 1.2); buildings++;
    for (const sx of [-1, 1]) { waveFlag(group, 3, 4.4, 0x8a1f1f, P.x + sx * 17, y + 12, P.z + 15); cyl(0.14, 0.16, 11, woodDk, fixed, P.x + sx * 15.8, y + 6, P.z + 15, 5); }
    for (const [dx, dz] of [[-10, 18], [10, 18], [0, 24]]) { const f = cone(0.8, 2, new THREE.MeshBasicMaterial({ color: 0xff8a2a }), group, P.x + dx, gy(P.x + dx, P.z + dz) + 2.4, P.z + dz, 7); f.userData.keep = true; flicker(f, dx); cyl(0.25, 0.3, 1.4, stoneDk, fixed, P.x + dx, gy(P.x + dx, P.z + dz) + 0.7, P.z + dz, 6); }
  }

  // ---------- Mount Fuji-like mountains far behind the castle ----------
  for (const [dx, dz, r, h] of [[-80, -470, 130, 190], [160, -490, 90, 120], [-260, -430, 80, 100]]) {
    const x = C.x + dx, z = C.z + dz;
    cone(r, h, matP(0x7a86a0), fixed, x, h / 2 - 12, z, 9); cone(r * 0.4, h * 0.38, white, fixed, x, h * 0.81 - 12, z, 9);
  }

  // ---------- glowing quest things (gold rings mark the places to walk into) ----------
  SIDE.scrolls.forEach((p) => { const y = gy(p.x, p.z); cyl(0.2, 0.2, 1.4, paper, fixed, p.x, y + 0.9, p.z, 8).rotation.z = Math.PI / 2; box(0.14, 0.1, 1.5, redDk, fixed, p.x, y + 0.9, p.z); glowRing(group, p.x, p.z); });
  SIDE.leaves.forEach((p) => { const y = gy(p.x, p.z); cyl(0.6, 0.45, 0.7, matP(0xc89a50), fixed, p.x, y + 0.35, p.z, 8); cone(0.55, 0.35, green, fixed, p.x, y + 0.85, p.z, 8); glowRing(group, p.x, p.z, 0x7aff8a, 1.1); });
  SIDE.dojoLanterns.forEach((p) => { const y = gy(p.x, p.z); cyl(0.12, 0.14, 2.8, woodDk, fixed, p.x, y + 1.4, p.z, 5); const l = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff6a3a })); l.scale.y = 1.3; at(l, group, p.x, y + 3, p.z); l.userData.keep = true; glowRing(group, p.x, p.z, 0xff9a5a, 1.3); });
  SIDE.pots.forEach((p) => { const y = gy(p.x, p.z); cyl(0.5, 0.7, 1.1, matP(0xb86a3a), fixed, p.x, y + 0.55, p.z, 8); cyl(0.35, 0.5, 0.3, matP(0x8a4a2a), fixed, p.x, y + 1.2, p.z, 8); glowRing(group, p.x, p.z); });
  SIDE.shrineLamps.forEach((p) => { const y = gy(p.x, p.z); cyl(0.3, 0.4, 0.6, stoneDk, fixed, p.x, y + 0.3, p.z, 6); cyl(0.2, 0.2, 1.3, stone, fixed, p.x, y + 1.2, p.z, 6); box(0.9, 0.8, 0.9, stone, fixed, p.x, y + 2.2, p.z); const l = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffd23a })); at(l, group, p.x, y + 2.2, p.z); l.userData.keep = true; glowRing(group, p.x, p.z, 0xffd23a, 1.3); });
  SIDE.kites.forEach((p, i) => { const y = gy(p.x, p.z); const k = box(1.4, 0.1, 1.4, matP(0xe03a3a), fixed, p.x, y + 0.6, p.z, 0.8 + i); k.rotation.x = 0.3; box(0.14, 0.1, 2, white, fixed, p.x + 1, y + 0.4, p.z, i); glowRing(group, p.x, p.z, 0xff6a6a, 1.2); });

  // ---------- signposts ----------
  const post = (x: number, z: number, text: string, ry = 0) => { cyl(0.15, 0.18, 3.2, woodDk, fixed, x, gy(x, z) + 1.6, z, 5); sign(fixed, text, 4.6, 0.9, x, gy(x, z) + 3.4, z, '#3a2616', '#f8f0d8', '#e0b030'); void ry; };
  post(VILLAGE_J.x + 6, VILLAGE_J.z - 46, 'Castle  >'); post(C.x - 60, C.z + 20, 'Dojo  <'); post(C.x + 62, C.z + 28, 'Rice valley  >'); post(PORTAL_J.x + 5, PORTAL_J.z - 4, 'Home  <');

  // ---------- the glowing ring that leads home ----------
  const portal = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(3, 0.35, 10, 36), new THREE.MeshBasicMaterial({ color: 0xffd23a }));
  const film = new THREE.Mesh(new THREE.CircleGeometry(2.8, 32), new THREE.MeshBasicMaterial({ color: 0xfff3b0, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false }));
  portal.add(ring, film); portal.position.set(PORTAL_J.x, gy(PORTAL_J.x, PORTAL_J.z) + 3.4, PORTAL_J.z); group.add(portal);
  sign(fixed, 'Way home', 5, 1, PORTAL_J.x, gy(PORTAL_J.x, PORTAL_J.z) + 7.4, PORTAL_J.z, '#2a2a22', '#ffe27a', '#e0b030');
  animated.push((t) => { portal.rotation.y = t * 0.8; ring.rotation.z = t; film.scale.setScalar(1 + Math.sin(t * 3) * 0.05); });

  // ---------- falling cherry petals (a few little pink flakes drifting down over the village and the road) ----------
  const petals: THREE.Mesh[] = [];
  const petalGeo = new THREE.PlaneGeometry(0.28, 0.2), petalMat = new THREE.MeshBasicMaterial({ color: 0xffc0d8, side: THREE.DoubleSide });
  for (let i = 0; i < 40; i++) { const m = new THREE.Mesh(petalGeo, petalMat); m.userData.keep = true; m.userData.seed = i; group.add(m); petals.push(m); }
  animated.push((t) => {
    petals.forEach((m, i) => {
      const k = (t * 0.12 + i * 0.173) % 1, a = i * 2.4, r = 20 + (i * 13) % 60;
      const x = VILLAGE_J.x + Math.cos(a) * r + Math.sin(t * 0.7 + i) * 2, z = VILLAGE_J.z - 20 + Math.sin(a) * r * 0.8 - (i % 4) * 25;
      m.position.set(x, gy(x, z) + 9 * (1 - k) + 0.3, z); m.rotation.set(t * 2 + i, t * 1.3, 0);
    });
  });

  paintVertexColors(fixed);
  group.add(mergeStatic(fixed));
  registerAnimation((t) => { if (group.visible) animated.forEach((f) => f(t)); });
  addLandDetail(group, 'J');
  scene.add(group);
  return { group, update: () => {}, counts: { buildings, trees, pagodas } };
}

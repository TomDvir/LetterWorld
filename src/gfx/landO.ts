import { addLandDetail } from './groundDetail';
import * as THREE from 'three';
import { LAND_O_CENTER as C } from '../world/lands';
import { TOWER_O, WOODS_O, GATE_O, ORCHARD_O, POND_O, LAND_O_RADIUS, PORTAL_O, ROAD_O, TOWN_O, HILL_O, heightO } from '../world/landO';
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

/** Ground colours: golden-green grass, brown earth in the village and orchard, a blue pond, fallen red and orange leaves in the woods, stone round the tower. */
function groundColor(x: number, z: number): number[] {
  const d = dist(x, z, C);
  let c = rgb(0x9ab84a);
  c = mix(c, rgb(0xc2a64a), 0.5 + 0.5 * Math.sin(x * 0.06 + Math.sin(z * 0.05) * 2));
  c = mix(c, rgb(0xb89a62), (1 - smooth(TOWN_O.r * 0.6, TOWN_O.r * 1.1, dist(x, z, TOWN_O))) * 0.6);
  c = mix(c, rgb(0xa0802e), (1 - smooth(ORCHARD_O.r * 0.5, ORCHARD_O.r * 1.1, dist(x, z, ORCHARD_O))) * 0.4);
  c = mix(c, rgb(0x4aa0d0), (1 - smooth(10, 30, dist(x, z, { x: POND_O.x + 14, z: POND_O.z + 4 }))) * 0.9);
  c = mix(c, rgb(0x8a9a3a), (1 - smooth(HILL_O.r * 0.3, HILL_O.r * 1.0, dist(x, z, HILL_O))) * 0.5);
  c = mix(c, rgb(0xb8602a), (1 - smooth(WOODS_O.r * 0.5, WOODS_O.r * 1.1, dist(x, z, WOODS_O))) * 0.6);
  c = mix(c, rgb(0x9a8a6a), (1 - smooth(GATE_O.r * 0.4, GATE_O.r * 0.8, dist(x, z, GATE_O))) * 0.6);
  c = mix(c, rgb(0x7a7466), (1 - smooth(TOWER_O.r * 0.4, TOWER_O.r * 1.2, dist(x, z, TOWER_O))) * 0.8);
  if (Math.abs(x - C.x) < 5 && z < C.z + 60 && z > C.z - 235) c = mix(c, rgb(0xcaa468), 0.6 * (1 - smooth(2.5, 5, Math.abs(x - C.x))));        // the dirt Harvest Road
  if (d > LAND_O_RADIUS - 20) c = mix(c, rgb(0x6a7a3a), smooth(LAND_O_RADIUS - 20, LAND_O_RADIUS + 40, d));
  return c;
}

function buildTerrain(): THREE.Mesh {
  const size = 820, seg = 164;
  const g = new THREE.PlaneGeometry(size, size, seg, seg).rotateX(-Math.PI / 2).translate(C.x, 0, C.z);
  const pos = g.getAttribute('position'), cols = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    pos.setY(i, heightO(x, z));
    const c = groundColor(x, z);
    cols[i * 3] = c[0]; cols[i * 3 + 1] = c[1]; cols[i * 3 + 2] = c[2];
  }
  g.setAttribute('color', new THREE.BufferAttribute(cols, 3)); g.computeVertexNormals();
  return new THREE.Mesh(g, new THREE.MeshToonMaterial({ vertexColors: true }));
}

export interface LandO { group: THREE.Group; update: (t: number) => void; counts: { buildings: number; trees: number; towers: number } }

const gy = (x: number, z: number) => heightO(x, z);
const glowRing = (parent: THREE.Object3D, x: number, z: number, color = 0xffd23a, r = 0.9) => {
  const m = new THREE.Mesh(new THREE.TorusGeometry(r, 0.07, 5, 18), new THREE.MeshBasicMaterial({ color })); m.rotation.x = Math.PI / 2; m.position.set(x, gy(x, z) + 0.25, z); m.userData.keep = true; parent.add(m); return m;
};

/** The Land of O: an autumn orchard land. Oakhaven Village with cottages and a market, the Apple Orchard, Otter Pond, Owl Hill, Oak Woods, the Harvest Road, the Orchard Gate and Orrin's Owl Tower. */
export function buildLandO(scene: THREE.Scene): LandO {
  const group = new THREE.Group();
  group.add(buildTerrain());
  const fixed = new THREE.Group();
  const rng = new Rng(8800);
  const bark = matP(0x6a4a2a), barkDk = matP(0x4a3220), leafR = matP(0xd04a2a), leafO = matP(0xe8862a), leafY = matP(0xe8c030), leafG = matP(0x6a9a3a), apple = matP(0xd82a2a), wood = matP(0x9a6a38), woodDk = matP(0x5a3a20),
    thatch = matP(0xd8b058), plaster = matP(0xf0e4c8), brick = matP(0xb8603a), stone = matP(0x9a9488), stoneDk = matP(0x6a665c), pumpkin = matP(0xf08a1a), hay = matP(0xe8c458), red = matP(0xc83a3a), blue = matP(0x2f6fd0),
    black = matP(0x1a1a20), white = matP(0xffffff), water = matP(0x4aa8d8), cream = matP(0xf4ecd0), feather = matP(0x8a6a48), gold = matP(0xf0c030);
  let buildings = 0, trees = 0, towers = 0;
  const animated: ((t: number) => void)[] = [];

  // ---------- falling autumn leaves: one Points object ----------
  {
    const n = 220, pos = new Float32Array(n * 3), seed = new Float32Array(n);
    for (let i = 0; i < n; i++) { seed[i] = rng.range(0, 1); pos[i * 3] = C.x + rng.range(-160, 160); pos[i * 3 + 1] = rng.range(0, 30); pos[i * 3 + 2] = C.z + rng.range(-100, 200); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const leaves = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xe8862a, size: 4, sizeAttenuation: false })); leaves.userData.keep = true; leaves.frustumCulled = false; group.add(leaves);
    animated.push((t) => { const a = g.getAttribute('position') as THREE.BufferAttribute; for (let i = 0; i < n; i++) { a.setY(i, ((pos[i * 3 + 1] - t * (1.5 + seed[i] * 1.5)) % 30 + 30) % 30); a.setX(i, pos[i * 3] + Math.sin(t * 0.7 + i) * 3); } a.needsUpdate = true; });
  }

  // ---------- helpers ----------
  const leafMats = [leafR, leafO, leafY, leafG];
  const oak = (x: number, z: number, s = 1, k = 0) => {                                             // a fat autumn tree: brown trunk, round red, orange or yellow crown
    const y = gy(x, z);
    cyl(0.5 * s, 0.75 * s, 3.4 * s, bark, fixed, x, y + 1.7 * s, z, 6);
    at(new THREE.Mesh(new THREE.SphereGeometry(2.7 * s, 8, 6), leafMats[k % 4]), fixed, x, y + 4.6 * s, z);
    at(new THREE.Mesh(new THREE.SphereGeometry(1.9 * s, 7, 5), leafMats[(k + 1) % 4]), fixed, x + 1.4 * s, y + 3.8 * s, z + 0.6 * s);
    addCollider(x, z, 0.8 * s); trees++;
  };
  const appleTree = (x: number, z: number, s = 1) => {                                              // a short tree with red apples
    const y = gy(x, z);
    cyl(0.35 * s, 0.5 * s, 2.2 * s, bark, fixed, x, y + 1.1 * s, z, 6);
    at(new THREE.Mesh(new THREE.SphereGeometry(2.2 * s, 8, 6), leafG), fixed, x, y + 3.4 * s, z).scale.set(1.2, 0.85, 1.2);
    for (let k = 0; k < 6; k++) { const a = k * 1.05; at(new THREE.Mesh(new THREE.SphereGeometry(0.28 * s, 4, 3), apple), fixed, x + Math.cos(a) * 2.1 * s, y + (3.0 + (k % 3) * 0.5) * s, z + Math.sin(a) * 2.1 * s); }
    addCollider(x, z, 0.6 * s); trees++;
  };
  const cottage = (x: number, z: number, ry = 0, w = 6.5, d = 5) => {                               // a cosy cottage: cream walls, brown beams, thatched roof
    const y = gy(x, z);
    box(w, 2.8, d, plaster, fixed, x, y + 1.4, z, ry); box(w + 0.2, 0.3, d + 0.2, woodDk, fixed, x, y + 0.15, z, ry);
    const fx = Math.sin(ry), fz = Math.cos(ry);
    box(1.2, 1.9, 0.15, woodDk, fixed, x + fx * (d / 2 + 0.03), y + 1, z + fz * (d / 2 + 0.03), ry);
    box(1, 1, 0.12, water, fixed, x + fx * (d / 2 + 0.03) + Math.cos(ry) * 2, y + 1.8, z + fz * (d / 2 + 0.03) - Math.sin(ry) * 2, ry);
    const r = cone(Math.max(w, d) * 0.85, 3.2, thatch, fixed, x, y + 2.8 + 1.6, z, 4); r.rotation.y = Math.PI / 4 + ry; r.scale.set(w / Math.max(w, d) * 1.25, 1, d / Math.max(w, d) * 1.25);
    box(0.7, 1.4, 0.7, brick, fixed, x + Math.cos(ry) * w * 0.25, y + 4.8, z - Math.sin(ry) * w * 0.25, ry);
    addRectCollider(x, z, w + 0.4, d + 0.4, ry, 1.2); buildings++;
  };
  const hayBale = (x: number, z: number, s = 1) => { const m = cyl(0.9 * s, 0.9 * s, 1.2 * s, hay, fixed, x, gy(x, z) + 0.9 * s, z, 8); m.rotation.z = Math.PI / 2; addCollider(x, z, 1 * s); };
  const pumpkinAt = (x: number, z: number, s = 1) => { at(new THREE.Mesh(new THREE.SphereGeometry(0.8 * s, 8, 6), pumpkin), fixed, x, gy(x, z) + 0.6 * s, z).scale.set(1.2, 0.85, 1.2); cyl(0.1 * s, 0.12 * s, 0.4 * s, leafG, fixed, x, gy(x, z) + 1.3 * s, z, 4); };
  const scarecrow = (x: number, z: number, s = 1) => {
    const y = gy(x, z);
    cyl(0.12 * s, 0.14 * s, 3.4 * s, wood, fixed, x, y + 1.7 * s, z, 5); box(2.6 * s, 0.16 * s, 0.16 * s, wood, fixed, x, y + 2.7 * s, z);
    at(new THREE.Mesh(new THREE.SphereGeometry(0.4 * s, 7, 5), hay), fixed, x, y + 3.6 * s, z); cone(0.5 * s, 0.6 * s, woodDk, fixed, x, y + 4.1 * s, z, 6);
    box(1.1 * s, 1.1 * s, 0.4 * s, red, fixed, x, y + 2.2 * s, z); addCollider(x, z, 0.8 * s);
  };
  const lantern = (x: number, z: number, s = 1) => {
    const y = gy(x, z); cyl(0.1 * s, 0.14 * s, 3 * s, woodDk, fixed, x, y + 1.5 * s, z, 5);
    const o = new THREE.Mesh(new THREE.SphereGeometry(0.4 * s, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffc860 })); o.position.set(x, y + 3.3 * s, z); o.userData.keep = true; group.add(o); flicker(o, x);
  };
  const fence = (x: number, z: number, len: number, ry = 0) => { box(len, 0.2, 0.2, wood, fixed, x, gy(x, z) + 0.9, z, ry); box(len, 0.2, 0.2, wood, fixed, x, gy(x, z) + 0.45, z, ry); };
  const clear = (x: number, z: number, pad = 10) => [TOWN_O, ORCHARD_O, POND_O, HILL_O, GATE_O, TOWER_O].every((p) => dist(x, z, p) > p.r + pad - 12) && Math.abs(x - C.x) > 7;
  const isQuestSpot = (x: number, z: number, r = 5) => ([] as { x: number; z: number }[]).concat(SIDE.oacorns, SIDE.obaskets, SIDE.opumpkins, SIDE.oducks, SIDE.ocandles, SIDE.ohoney, SIDE.oowlets).some((p) => dist(x, z, p) < r);

  // ---------- Oakhaven Village: cottages round a square, a market, the big oak, a flag ----------
  {
    const P = TOWN_O;
    for (let i = 0; i < 10; i++) {
      const a = i / 10 * Math.PI * 2 + 0.3, x = P.x + Math.cos(a) * 38, z = P.z + Math.sin(a) * 30;
      if (dist(x, z, SIDE.olive) < 14 || dist(x, z, SIDE.otto) < 10 || dist(x, z, SIDE.odie) < 8 || dist(x, z, SIDE.owen) < 8 || dist(x, z, SIDE.orla) < 8) continue;
      cottage(x, z, -a + Math.PI / 2 + Math.PI, 6 + (i % 3) * 0.6, 5);
    }
    sign(fixed, 'Oakhaven', 6.4, 1.1, P.x, gy(P.x, P.z - 40) + 7.4, P.z - 40, '#4a2a10', '#ffe8b0', '#e8a030');
    cyl(0.25, 0.3, 7, woodDk, fixed, P.x - 3.5, gy(P.x - 3.5, P.z - 40) + 3.5, P.z - 40, 6); cyl(0.25, 0.3, 7, woodDk, fixed, P.x + 3.5, gy(P.x + 3.5, P.z - 40) + 3.5, P.z - 40, 6);
    for (const [dx, dz, c] of [[-22, 10, red], [-8, 14, blue], [8, 14, gold]] as [number, number, THREE.Material][]) {            // the market: three stalls with awnings
      const x = P.x + dx, z = P.z + dz, y = gy(x, z);
      box(4.2, 1, 2, wood, fixed, x, y + 0.5, z); for (const s of [-1, 1]) cyl(0.12, 0.12, 2.8, woodDk, fixed, x + s * 1.9, y + 1.4, z - 0.8, 5);
      box(4.8, 0.15, 3, c, fixed, x, y + 2.9, z - 0.3).rotation.x = 0.2;
      for (let k = 0; k < 4; k++) at(new THREE.Mesh(new THREE.SphereGeometry(0.28, 5, 4), k % 2 ? apple : leafO), fixed, x - 1.2 + k * 0.8, y + 1.2, z);
      addRectCollider(x, z, 4.4, 2.2, 0, 1.2);
    }
    sign(fixed, "Olga's shop", 4.4, 1, P.x - 22, gy(P.x - 22, P.z + 10) + 4.1, P.z + 10, '#4a2a10', '#ffe8b0', '#e8a030');
    oak(P.x + 6, P.z - 4, 1.8, 1);                                                                     // the big oak in the square
    for (let k = 0; k < 3; k++) pumpkinAt(P.x + 1 + k * 3, P.z + 24, 1);
    waveFlag(group, 1.6, 3.4, 0xe8862a, P.x + 16, gy(P.x + 16, P.z - 20) + 9.6, P.z - 20); cyl(0.12, 0.14, 9, woodDk, fixed, P.x + 15.2, gy(P.x + 15.2, P.z - 20) + 4.5, P.z - 20, 5);
    hayBale(P.x + 22, P.z + 24, 1.1); scarecrow(P.x - 24, P.z + 26, 1);
    for (const s of [-1, 1]) lantern(P.x + s * 7, P.z - 36, 1.2);
    buildings++;
  }

  // ---------- the Apple Orchard: neat rows of apple trees, a barn and hay bales ----------
  {
    const P = ORCHARD_O;
    for (let i = -3; i <= 3; i++) for (let j = -2; j <= 2; j++) {
      const x = P.x + i * 14, z = P.z + j * 14 - 10; if (isQuestSpot(x, z, 6) || dist(x, z, SIDE.otto) < 7 || dist(x, z, SIDE.basketGuard) < 7 || (i + j) % 3 === 0) continue;
      appleTree(x, z, 1);
    }
    const bx = P.x + 40, bz = P.z + 30, by = gy(bx, bz);                                               // the red barn
    box(9, 5, 7, brick, fixed, bx, by + 2.5, bz); const r = cone(6.4, 3.4, thatch, fixed, bx, by + 6.6, bz, 4); r.rotation.y = Math.PI / 4; r.scale.set(1.2, 1, 0.95);
    box(2.6, 3.6, 0.2, woodDk, fixed, bx, by + 1.9, bz + 3.55); addRectCollider(bx, bz, 9.4, 7.4, 0, 1.4); buildings++;
    for (let k = 0; k < 4; k++) hayBale(P.x - 40 + k * 2.2, P.z + 36 + (k % 2) * 1.4, 1);
    scarecrow(P.x + 6, P.z + 30, 1.1);
    fence(P.x, P.z + 44, 40, 0);
    sign(fixed, 'Apple Orchard', 5.4, 0.9, P.x, gy(P.x, P.z + 34) + 4.5, P.z + 34, '#4a2a10', '#ffe8b0', '#e8a030');
  }

  // ---------- Otter Pond: a round blue pond, reeds, a wooden jetty and a little boat ----------
  {
    const P = POND_O, px = P.x + 14, pz = P.z + 4, py = gy(px, pz);
    cyl(17, 17, 0.2, water, fixed, px, py + 2.45, pz, 28);
    for (let k = 0; k < 5; k++) { const a = k * 1.25 + 0.3; cyl(1.1, 1.1, 0.05, matP(0x8ad8f0), fixed, px + Math.cos(a) * 7, py + 2.58, pz + Math.sin(a) * 7, 8); }
    for (let i = 0; i < 14; i++) { const a = i / 14 * 6.28, x = px + Math.cos(a) * 18.5, z = pz + Math.sin(a) * 18.5; cyl(0.1, 0.1, 2.2, leafG, fixed, x, gy(x, z) + 1.1, z, 4); cyl(0.2, 0.2, 0.6, bark, fixed, x, gy(x, z) + 2.2, z, 5); }
    box(2.4, 0.25, 9, wood, fixed, px - 24, py + 2.1, pz - 6, 0.3); box(4, 0.5, 1.6, wood, fixed, px + 4, py + 2.7, pz + 10, 0.4);
    cottage(P.x - 30, P.z + 26, 0.4, 5, 4);
    for (let i = 0; i < 8; i++) { const a = rng.range(0, 6.28), r = rng.range(24, P.r + 20), x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r; if (dist(x, z, { x: px, z: pz }) < 24 || isQuestSpot(x, z, 6) || dist(x, z, SIDE.oscar) < 6 || dist(x, z, SIDE.duckGuard) < 6) continue; oak(x, z, rng.range(0.9, 1.2), i); }
    sign(fixed, 'Otter Pond', 4.6, 0.9, P.x, gy(P.x, P.z + 34) + 4.5, P.z + 34, '#4a2a10', '#ffe8b0', '#e8a030');
  }

  // ---------- Owl Hill: a round stone terrace with a ring of owl pillars, a great stone owl in the middle ----------
  {
    const P = HILL_O, y = gy(P.x, P.z);
    cyl(14, 15, 1.2, stoneDk, fixed, P.x, y + 0.4, P.z, 16); cyl(12, 12, 0.6, stone, fixed, P.x, y + 1.2, P.z, 16);
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28, x = P.x + Math.cos(a) * 10, z = P.z + Math.sin(a) * 10; if (dist(x, z, SIDE.opal) < 6) continue; box(1.4, 4 + (i % 3), 1.4, i % 2 ? stone : stoneDk, fixed, x, y + 3.2, z, -a); at(new THREE.Mesh(new THREE.SphereGeometry(0.8, 6, 5), stone), fixed, x, y + 5.7 + (i % 3), z); addCollider(x, z, 1.2); }
    at(new THREE.Mesh(new THREE.SphereGeometry(2.6, 10, 8), feather), fixed, P.x, y + 4.4, P.z).scale.set(1, 1.3, 0.9); at(new THREE.Mesh(new THREE.SphereGeometry(1.7, 8, 6), feather), fixed, P.x, y + 8, P.z);
    for (const dx of [-0.7, 0.7]) at(new THREE.Mesh(new THREE.SphereGeometry(0.5, 6, 5), gold), fixed, P.x + dx, y + 8.3, P.z + 1.2); cone(0.4, 0.8, gold, fixed, P.x, y + 7.8, P.z + 1.6, 4).rotation.x = Math.PI / 2; addCollider(P.x, P.z, 2.8);
    for (let i = 0; i < 10; i++) { const x = P.x - 6 + i * 0.5, z = P.z + 34 - i * 2.4; box(5, 0.4, 1.2, stoneDk, fixed, x, gy(x, z) + 0.2, z, 0.1); }
    for (const s of [-1, 1]) lantern(P.x + s * 6, P.z + 30, 1.2);
    sign(fixed, 'Owl Hill', 4.4, 0.9, P.x, y + 3.5, P.z + 28, '#4a2a10', '#ffe8b0', '#e8a030');
    for (let k = 0; k < 4; k++) { const a = k / 4 * 6.28 + 0.8, x = P.x + Math.cos(a) * 24, z = P.z + Math.sin(a) * 24; if (dist(x, z, SIDE.opal) < 6 || dist(x, z, SIDE.owlGuard) < 8) continue; oak(x, z, 1.1, k); }
    buildings++;
  }

  // ---------- Oak Woods: thick red and gold trees, a woodcutter's cottage, pumpkins ----------
  {
    const P = WOODS_O;
    for (let i = 0; i < 70; i++) {
      const a = rng.range(0, 6.28), r = Math.sqrt(rng.range(0.02, 1)) * (P.r + 25), x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r;
      if (isQuestSpot(x, z, 5) || dist(x, z, SIDE.pumpGuard) < 9 || dist(x, z, SIDE.olwen) < 10) continue;
      if (i % 6) oak(x, z, rng.range(0.9, 1.5), i); else { at(new THREE.Mesh(new THREE.DodecahedronGeometry(1.4, 0), stone), fixed, x, gy(x, z) + 0.7, z); addCollider(x, z, 1.4); }
    }
    const hx = SIDE.olwen.x - 8, hz = SIDE.olwen.z - 6; cottage(hx, hz, 0.3, 6, 4.5);
    for (let k = 0; k < 4; k++) pumpkinAt(hx + 6 + (k % 2) * 1.8, hz + (k > 1 ? 1.6 : -0.6), 0.9);
    sign(fixed, "Olwen's cottage", 4.8, 0.9, hx, gy(hx, hz) + 5.4, hz + 3.2, '#3a2a10', '#ffe8b0', '#e8a030');
  }

  // ---------- the Harvest Road: lanterns, trees, hay bales, scarecrows ----------
  for (let k = 0; k < 16; k++) {
    const z = C.z + 28 - k * 15;
    for (const side of [-1, 1]) {
      const x = C.x + side * (9 + (k % 3) * 1.6);
      if (z < GATE_O.z + 8 && z > GATE_O.z - 8) continue;
      if (isQuestSpot(x, z, 4)) continue;
      if (k % 3 === 0) lantern(C.x + side * 7, z, 1.2); else if (k % 2) oak(x, z, 0.9, k); else hayBale(x, z, 1);
    }
  }
  for (let i = 0; i < 70; i++) {
    const a = rng.range(0, 6.28), r = rng.range(60, 300), x = C.x + Math.cos(a) * r, z = C.z + Math.sin(a) * r;
    if (!clear(x, z, 12) || dist(x, z, WOODS_O) < WOODS_O.r + 10 || dist(x, z, ROAD_O) < 20 || isQuestSpot(x, z, 5) || dist(x, z, POND_O) < POND_O.r + 14 || dist(x, z, ORCHARD_O) < ORCHARD_O.r + 10) continue;
    if (i % 3) oak(x, z, rng.range(0.9, 1.5), i); else if (i % 2) hayBale(x, z, 1); else scarecrow(x, z, 1);
  }

  // ---------- the Orchard Gate: two tall stone pillars, a wooden arch, hedges and walls ----------
  {
    const P = GATE_O, gz = P.z - 4, y = gy(P.x, gz);
    for (const s of [-1, 1]) {
      const x = P.x + s * 11; box(5, 17, 5, stone, fixed, x, gy(x, gz) + 8.5, gz); cone(3.8, 5, thatch, fixed, x, gy(x, gz) + 19.5, gz, 4).rotation.y = Math.PI / 4; addCollider(x, gz, 3.4); lantern(P.x + s * 7, gz + 5, 1.4);
      for (let i = 0; i < 6; i++) { const wx = P.x + s * (18 + i * 8), wz = gz + Math.sin(i) * 1.5; at(new THREE.Mesh(new THREE.SphereGeometry(4.4, 7, 5), i % 2 ? leafG : leafO), fixed, wx, gy(wx, wz) + 2.2, wz).scale.set(1.2, 0.9, 1); addCollider(wx, wz, 4.2); }
    }
    box(24, 2.4, 3.4, stoneDk, fixed, P.x, y + 17, gz); box(22, 0.5, 3.6, thatch, fixed, P.x, y + 18.4, gz);
    const arch = new THREE.Mesh(new THREE.TorusGeometry(8.5, 0.6, 6, 24, Math.PI), new THREE.MeshBasicMaterial({ color: 0xffc860 })); arch.position.set(P.x, y + 8, gz); arch.userData.keep = true; group.add(arch);
    sign(fixed, 'Orchard Gate', 6.6, 1.2, P.x, y + 17, gz + 1.9, '#3a1a08', '#ffe8b0', '#e8a030');
    waveFlag(group, 2.6, 1.6, 0xe8862a, SIDE.oGate.x + 1.4, gy(SIDE.oGate.x, SIDE.oGate.z) + 7.2, SIDE.oGate.z);
    cyl(0.12, 0.14, 7.6, woodDk, fixed, SIDE.oGate.x, gy(SIDE.oGate.x, SIDE.oGate.z) + 3.8, SIDE.oGate.z, 5);
    glowRing(group, SIDE.oGate.x, SIDE.oGate.z, 0xffd23a, 1.6);
    buildings++;
  }

  // ---------- Orrin's Owl Tower: a tall round stone tower with a crown of feathers and glowing owl eyes ----------
  {
    const P = TOWER_O, y = gy(P.x, P.z), vz = P.z - 40;
    cyl(11, 12.5, 34, stone, fixed, P.x, y + 17, vz, 14); cyl(12.5, 12.5, 1.4, stoneDk, fixed, P.x, y + 34.5, vz, 14); cone(13.5, 12, thatch, fixed, P.x, y + 41, vz, 14);
    for (const s of [-1, 1]) { at(new THREE.Mesh(new THREE.SphereGeometry(1.6, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffd23a })), fixed, P.x + s * 3.2, y + 28, vz + 10.6); cone(1.4, 3, feather, fixed, P.x + s * 7, y + 47, vz, 4); }
    for (const [dx, dz, h] of [[-22, 6, 14], [22, 6, 14], [-20, -14, 12], [20, -14, 12]]) { cyl(3, 3.4, h, stoneDk, fixed, P.x + dx, y + h / 2, vz + dz, 8); cone(3.8, 4, thatch, fixed, P.x + dx, y + h + 2, vz + dz, 8); addCollider(P.x + dx, vz + dz, 3.6); }
    box(7, 9, 0.8, woodDk, fixed, P.x, y + 4.5, vz + 12.4); box(8, 0.8, 1, gold, fixed, P.x, y + 9.4, vz + 12.4);
    sign(fixed, "Orrin's Owl Tower", 10, 1.6, P.x, y + 13, vz + 13.4, '#2a1408', '#ffe8b0', '#e8a030');
    addCollider(P.x, vz, 12.8); towers++; buildings++;
    for (const [dx, dz] of [[-14, 14], [14, 14], [0, 22]]) lantern(P.x + dx, P.z + dz, 1.4);
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28, x = P.x + Math.cos(a) * 28, z = P.z + Math.sin(a) * 18 + 4; if (z < vz + 16) continue; hayBale(x, z, 1.3); }
    waveFlag(group, 3, 2, 0xe8862a, P.x, y + 56, vz); cyl(0.2, 0.25, 8, stoneDk, fixed, P.x, y + 52, vz, 5);
  }

  // ---------- glowing quest things (gold rings mark the places to walk into) ----------
  SIDE.oacorns.forEach((p) => { const y = gy(p.x, p.z); cyl(0.4, 0.5, 1.2, stoneDk, fixed, p.x, y + 0.6, p.z, 6); const s = new THREE.Mesh(new THREE.SphereGeometry(0.7, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffd23a })); s.position.set(p.x, y + 2.1, p.z); s.scale.y = 1.3; s.userData.keep = true; group.add(s); animated.push((t) => { s.rotation.y = t; }); glowRing(group, p.x, p.z, 0xffd23a, 1.5); });
  SIDE.obaskets.forEach((p, i) => { const y = gy(p.x, p.z); cyl(0.9, 0.7, 0.9, wood, fixed, p.x, y + 0.5, p.z, 8); for (let k = 0; k < 4; k++) at(new THREE.Mesh(new THREE.SphereGeometry(0.3, 5, 4), apple), fixed, p.x + (k % 2 - 0.5) * 0.7, y + 1.05, p.z + (k > 1 ? 0.4 : -0.4)); glowRing(group, p.x, p.z, 0xffd23a, 1.4); });
  SIDE.opumpkins.forEach((p) => { pumpkinAt(p.x, p.z, 1.3); glowRing(group, p.x, p.z, 0xffd23a, 1.4); });
  SIDE.oducks.forEach((p) => { const y = gy(p.x, p.z); at(new THREE.Mesh(new THREE.SphereGeometry(0.6, 7, 5), gold), fixed, p.x, y + 0.6, p.z).scale.set(1.3, 0.9, 1); at(new THREE.Mesh(new THREE.SphereGeometry(0.34, 6, 5), gold), fixed, p.x + 0.7, y + 1.0, p.z); cone(0.14, 0.4, pumpkin, fixed, p.x + 1.05, y + 0.95, p.z, 4).rotation.z = -Math.PI / 2; glowRing(group, p.x, p.z, 0x7ad0ff, 1.5); });
  SIDE.ocandles.forEach((p) => { lantern(p.x, p.z, 1.3); glowRing(group, p.x, p.z, 0xffd23a, 1.4); });
  SIDE.ohoney.forEach((p) => { const y = gy(p.x, p.z); cyl(0.5, 0.55, 0.9, gold, fixed, p.x, y + 0.5, p.z, 8); cyl(0.55, 0.55, 0.2, wood, fixed, p.x, y + 1.05, p.z, 8); glowRing(group, p.x, p.z, 0xffd23a, 1.2); });
  SIDE.oowlets.forEach((p) => { const y = gy(p.x, p.z); at(new THREE.Mesh(new THREE.SphereGeometry(0.8, 8, 6), feather), fixed, p.x, y + 0.8, p.z).scale.set(1, 1.2, 1); for (const dx of [-0.25, 0.25]) at(new THREE.Mesh(new THREE.SphereGeometry(0.2, 5, 4), gold), fixed, p.x + dx, y + 1.2, p.z + 0.6); glowRing(group, p.x, p.z, 0x7aff8a, 1.3); });

  // ---------- signposts ----------
  const post = (x: number, z: number, text: string) => { cyl(0.15, 0.18, 3.2, woodDk, fixed, x, gy(x, z) + 1.6, z, 5); sign(fixed, text, 4.8, 0.9, x, gy(x, z) + 3.4, z, '#4a2a10', '#ffe8b0', '#e8a030'); };
  post(TOWN_O.x + 6, TOWN_O.z - 46, 'Owl Tower  >'); post(C.x - 62, C.z + 20, 'Orchard  <'); post(C.x + 62, C.z + 28, 'Pond  >'); post(PORTAL_O.x + 5, PORTAL_O.z - 4, 'Home  <');

  // ---------- the glowing ring that leads home ----------
  const portal = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(3, 0.35, 10, 36), new THREE.MeshBasicMaterial({ color: 0xffd23a }));
  const film = new THREE.Mesh(new THREE.CircleGeometry(2.8, 32), new THREE.MeshBasicMaterial({ color: 0xfff3b0, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false }));
  portal.add(ring, film); portal.position.set(PORTAL_O.x, gy(PORTAL_O.x, PORTAL_O.z) + 3.4, PORTAL_O.z); group.add(portal);
  sign(fixed, 'Way home', 5, 1, PORTAL_O.x, gy(PORTAL_O.x, PORTAL_O.z) + 7.4, PORTAL_O.z, '#2a2a22', '#ffe27a', '#e0b030');
  animated.push((t) => { portal.rotation.y = t * 0.8; ring.rotation.z = t; film.scale.setScalar(1 + Math.sin(t * 3) * 0.05); });

  paintVertexColors(fixed);
  group.add(mergeStatic(fixed));
  registerAnimation((t) => { if (group.visible) animated.forEach((f) => f(t)); });
  scene.add(group);
  addLandDetail(group, 'O');
  return { group, update: () => {}, counts: { buildings, trees, towers } };
}

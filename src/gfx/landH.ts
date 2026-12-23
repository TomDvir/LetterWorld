import { addLandDetail } from './groundDetail';
import * as THREE from 'three';
import { LAND_H_CENTER as C } from '../world/lands';
import { BEACH_H, GATE_H, JUNGLE_H, LAGOON_H, LAND_H_RADIUS, PORTAL_H, SEA_H, TIKI_H, TRAIL_H, VILLAGE_H, VOLCANO_H, heightH } from '../world/landH';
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

/** Ground colours: green grass, sand on the beaches and the village, dark jungle, black lava rock on the trail and around the volcano, grey stone on Tiki Hill. */
function groundColor(x: number, z: number): number[] {
  const d = dist(x, z, C);
  let c = rgb(0x6fb04a);
  c = mix(c, rgb(0x5aa23c), 0.5 + 0.5 * Math.sin(x * 0.05 + z * 0.037));
  c = mix(c, rgb(0xeed9a0), smooth(LAND_H_RADIUS - 60, LAND_H_RADIUS - 20, d));                              // the sandy shore
  c = mix(c, rgb(0xe6d3a0), (1 - smooth(VILLAGE_H.r * 0.8, VILLAGE_H.r * 1.15, dist(x, z, VILLAGE_H))));
  c = mix(c, rgb(0xf0dca8), (1 - smooth(BEACH_H.r * 0.5, BEACH_H.r * 1.1, dist(x, z, BEACH_H))));
  c = mix(c, rgb(0x8ad0b8), (1 - smooth(LAGOON_H.r * 0.4, LAGOON_H.r * 1.0, dist(x, z, LAGOON_H))) * 0.6);
  c = mix(c, rgb(0x8a8f86), (1 - smooth(TIKI_H.r * 0.3, TIKI_H.r * 1.0, dist(x, z, TIKI_H))) * 0.7);
  c = mix(c, rgb(0x2f7a34), (1 - smooth(JUNGLE_H.r * 0.5, JUNGLE_H.r * 1.1, dist(x, z, JUNGLE_H))) * 0.85);
  c = mix(c, rgb(0x3a3438), (1 - smooth(TRAIL_H.r * 0.15, TRAIL_H.r * 0.4, Math.abs(x - C.x))) * smooth(C.z - 215, C.z - 120, z) * (1 - smooth(C.z - 30, C.z + 10, z)) * 0.9);
  c = mix(c, rgb(0x2e2a30), (1 - smooth(VOLCANO_H.r * 0.4, VOLCANO_H.r * 1.2, dist(x, z, VOLCANO_H))) * 0.95);
  c = mix(c, rgb(0x3e383c), (1 - smooth(GATE_H.r * 0.4, GATE_H.r * 0.8, dist(x, z, GATE_H))) * 0.6);
  if (Math.abs(x - C.x) < 5 && z < C.z + 60 && z > C.z - 235) c = mix(c, rgb(0x4a4246), 0.8 * (1 - smooth(2.5, 5, Math.abs(x - C.x))));        // the black rock path to the volcano
  if (d > LAND_H_RADIUS + 30) c = mix(c, rgb(0x6a6660), smooth(LAND_H_RADIUS + 30, LAND_H_RADIUS + 70, d));
  return c;
}

function buildTerrain(): THREE.Mesh {
  const size = 820, seg = 164;
  const g = new THREE.PlaneGeometry(size, size, seg, seg).rotateX(-Math.PI / 2).translate(C.x, 0, C.z);
  const pos = g.getAttribute('position'), cols = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    pos.setY(i, heightH(x, z));
    const c = groundColor(x, z);
    cols[i * 3] = c[0]; cols[i * 3 + 1] = c[1]; cols[i * 3 + 2] = c[2];
  }
  g.setAttribute('color', new THREE.BufferAttribute(cols, 3)); g.computeVertexNormals();
  return new THREE.Mesh(g, new THREE.MeshToonMaterial({ vertexColors: true }));
}

export interface LandH { group: THREE.Group; update: (t: number) => void; counts: { buildings: number; trees: number; tikis: number } }

const gy = (x: number, z: number) => heightH(x, z);
const glowRing = (parent: THREE.Object3D, x: number, z: number, color = 0xffd23a, r = 0.9) => {
  const m = new THREE.Mesh(new THREE.TorusGeometry(r, 0.07, 5, 18), new THREE.MeshBasicMaterial({ color })); m.rotation.x = Math.PI / 2; m.position.set(x, gy(x, z) + 0.25, z); m.userData.keep = true; parent.add(m); return m;
};

/** The Land of H: a Hawaiian-style island. A village of grass huts, a surf beach, a lagoon with a waterfall, a palm jungle, Tiki Hill, a black lava trail, the Lava Gate and the Volcano. */
export function buildLandH(scene: THREE.Scene): LandH {
  const group = new THREE.Group();
  group.add(buildTerrain());
  const fixed = new THREE.Group();
  const rng = new Rng(7300);
  const sea = new THREE.Mesh(new THREE.CircleGeometry(520, 48).rotateX(-Math.PI / 2), new THREE.MeshToonMaterial({ color: 0x2aa8d8, transparent: true, opacity: 0.88 }));
  sea.position.set(C.x, SEA_H, C.z); sea.userData.keep = true; group.add(sea);
  const wood = matP(0x8a5a30), woodDk = matP(0x4e3320), thatch = matP(0xd8b860), thatchDk = matP(0xb8903a), bark = matP(0x8a6a3a), leafA = matP(0x2f8a3a), leafB = matP(0x3aa046), stone = matP(0x8a8a84), stoneDk = matP(0x66665e),
    black = matP(0x2a262c), blackLt = matP(0x403a40), red = matP(0xd23a2a), gold = matP(0xe0b030), white = matP(0xf4f0e4), sand = matP(0xf0dca8), water = matP(0x4ab8e0), flower = matP(0xe8325a), flowerY = matP(0xffd23a),
    cream = matP(0xf8f0d8), orange = matP(0xff7a1a), tapa = matP(0xb8884a);
  let buildings = 0, trees = 0, tikis = 0;
  const animated: ((t: number) => void)[] = [];

  // ---------- helpers ----------
  const palm = (x: number, z: number, s = 1, lean = 0.15) => {
    const y = gy(x, z), h = 7 * s;
    const t = cyl(0.2 * s, 0.34 * s, h, bark, fixed, x + Math.sin(lean) * h * 0.15, y + h / 2, z, 6); t.rotation.z = lean * 0.5;
    const tx = x + Math.sin(lean) * h * 0.3, ty = y + h;
    for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2; const leaf = cone(0.55 * s, 3.8 * s, k % 2 ? leafA : leafB, fixed, tx + Math.cos(a) * 1.5 * s, ty - 0.1, z + Math.sin(a) * 1.5 * s, 4); leaf.rotation.set(Math.sin(a) * 1.15, 0, -Math.cos(a) * 1.15); }
    for (let k = 0; k < 3; k++) at(new THREE.Mesh(new THREE.SphereGeometry(0.3 * s, 6, 4), matP(0x5a3a1c)), fixed, tx + (k - 1) * 0.35 * s, ty - 0.6, z + (k % 2) * 0.3 * s);
    addCollider(x, z, 0.5 * s); trees++;
  };
  const bush = (x: number, z: number, s = 1, f = false) => { const y = gy(x, z); at(new THREE.Mesh(new THREE.SphereGeometry(1.1 * s, 7, 5), f ? flower : leafA), fixed, x, y + 0.7 * s, z); if (f) at(new THREE.Mesh(new THREE.SphereGeometry(0.4 * s, 6, 4), flowerY), fixed, x + 0.5 * s, y + 1.4 * s, z); };
  const hut = (x: number, z: number, ry = 0, w = 6, d = 5) => {                                  // a grass hut: wooden posts, a deep thatched roof
    const y = gy(x, z);
    box(w, 2.4, d, wood, fixed, x, y + 1.2, z, ry); box(w + 0.3, 0.3, d + 0.3, woodDk, fixed, x, y + 0.15, z, ry);
    const fx = Math.sin(ry), fz = Math.cos(ry);
    box(1.4, 1.8, 0.15, woodDk, fixed, x + fx * (d / 2 + 0.02), y + 1, z + fz * (d / 2 + 0.02), ry);
    const r = cone(Math.max(w, d) * 0.95, 3.4, thatch, fixed, x, y + 2.4 + 1.7, z, 4); r.rotation.y = Math.PI / 4 + ry; r.scale.set(w / Math.max(w, d) * 1.2, 1, d / Math.max(w, d) * 1.2);
    cone(Math.max(w, d) * 0.55, 1.4, thatchDk, fixed, x, y + 2.4 + 3.4, z, 4).rotation.y = Math.PI / 4 + ry;
    addRectCollider(x, z, w + 0.4, d + 0.4, ry, 1.2); buildings++;
  };
  const tiki = (x: number, z: number, s = 1, ry = 0) => {                                          // a carved stone tiki: a stack of faces with big eyes
    const y = gy(x, z);
    box(2.2 * s, 1 * s, 2.2 * s, stoneDk, fixed, x, y + 0.5 * s, z, ry);
    for (let i = 0; i < 3; i++) {
      const yy = y + (1.4 + i * 1.7) * s, w = (2 - i * 0.2) * s;
      box(w, 1.6 * s, w, i % 2 ? stone : stoneDk, fixed, x, yy, z, ry);
      const fx = Math.sin(ry), fz = Math.cos(ry);
      for (const sx of [-0.4, 0.4]) { const ex = x + Math.cos(ry) * sx * s + fx * (w / 2 + 0.02), ez = z - Math.sin(ry) * sx * s + fz * (w / 2 + 0.02); at(new THREE.Mesh(new THREE.SphereGeometry(0.28 * s, 7, 5), cream), fixed, ex, yy + 0.3 * s, ez); at(new THREE.Mesh(new THREE.SphereGeometry(0.13 * s, 6, 4), black), fixed, ex + fx * 0.15, yy + 0.3 * s, ez + fz * 0.15); }
      box(0.9 * s, 0.35 * s, 0.2 * s, black, fixed, x + fx * (w / 2 + 0.05), yy - 0.35 * s, z + fz * (w / 2 + 0.05), ry);
    }
    box(2.6 * s, 0.4 * s, 2.6 * s, stoneDk, fixed, x, y + 6.7 * s, z, ry);
    addCollider(x, z, 1.4 * s); tikis++;
  };
  const torch = (x: number, z: number, s = 1) => {                                                  // a tiki torch: a tall bamboo with a flame
    const y = gy(x, z); cyl(0.1 * s, 0.14 * s, 3.2 * s, wood, fixed, x, y + 1.6 * s, z, 5);
    const f = cone(0.38 * s, 1 * s, new THREE.MeshBasicMaterial({ color: 0xff8a2a }), group, x, y + 3.6 * s, z, 7); f.userData.keep = true; flicker(f, x * 0.1);
  };
  const clear = (x: number, z: number, pad = 10) => [VILLAGE_H, BEACH_H, LAGOON_H, TIKI_H, GATE_H, VOLCANO_H].every((p) => dist(x, z, p) > p.r + pad - 12) && Math.abs(x - C.x) > 7;
  const isQuestSpot = (x: number, z: number, r = 5) => ([] as { x: number; z: number }[]).concat(SIDE.conchs, SIDE.flowers, SIDE.boards, SIDE.paddles, SIDE.torches, SIDE.nets, SIDE.turtles).some((p) => dist(x, z, p) < r);

  // ---------- Hula Village: grass huts around a square, the market, the fire pit and the big tiki ----------
  {
    const P = VILLAGE_H;
    for (let i = 0; i < 9; i++) {
      const a = i / 9 * Math.PI * 2 + 0.3, x = P.x + Math.cos(a) * 38, z = P.z + Math.sin(a) * 30;
      if (dist(x, z, SIDE.hoku) < 14 || dist(x, z, SIDE.halia) < 10 || dist(x, z, SIDE.hulu) < 8 || dist(x, z, SIDE.hale) < 8) continue;
      hut(x, z, -a + Math.PI / 2 + Math.PI, 6 + (i % 3), 5 + (i % 2));
    }
    sign(fixed, 'Hula Village', 6.4, 1.1, P.x, gy(P.x, P.z - 40) + 7.4, P.z - 40, '#2a6a3a', '#fff4d0', '#e8a02a');
    cyl(0.25, 0.3, 7, woodDk, fixed, P.x - 3.5, gy(P.x - 3.5, P.z - 40) + 3.5, P.z - 40, 6); cyl(0.25, 0.3, 7, woodDk, fixed, P.x + 3.5, gy(P.x + 3.5, P.z - 40) + 3.5, P.z - 40, 6);
    for (const [dx, dz] of [[-22, 10], [-8, 14], [8, 14]]) {                                        // the market: three stalls with palm-leaf roofs
      const x = P.x + dx, z = P.z + dz, y = gy(x, z);
      box(4.2, 0.9, 2, wood, fixed, x, y + 0.45, z); for (const s of [-1, 1]) cyl(0.12, 0.12, 2.8, woodDk, fixed, x + s * 1.9, y + 1.4, z - 0.8, 5);
      const r = box(4.8, 0.15, 3, leafA, fixed, x, y + 2.9, z - 0.3); r.rotation.x = 0.2;
      box(1.2, 0.5, 0.8, matP(0xe8a030), fixed, x - 1, y + 1.15, z); box(1, 0.4, 0.8, matP(0xe8325a), fixed, x + 0.9, y + 1.1, z);
      addRectCollider(x, z, 4.4, 2.2, 0, 1.2);
    }
    sign(fixed, "Hana's shop", 4.4, 1, P.x - 22, gy(P.x - 22, P.z + 10) + 4.1, P.z + 10, '#3a2616', '#fff4d0', '#e8a02a');
    const fy = gy(P.x + 6, P.z - 2);                                                                // the fire pit
    cyl(1.7, 1.9, 0.5, stoneDk, fixed, P.x + 6, fy + 0.25, P.z - 2, 10); cyl(1.2, 1.2, 0.2, black, fixed, P.x + 6, fy + 0.55, P.z - 2, 8);
    const f = cone(0.8, 1.8, new THREE.MeshBasicMaterial({ color: 0xff8a2a }), group, P.x + 6, fy + 1.4, P.z - 2, 7); f.userData.keep = true; flicker(f, 3); addCollider(P.x + 6, P.z - 2, 1.9);
    tiki(P.x - 14, P.z - 4, 1.2, 0.4); palm(P.x + 14, P.z + 6, 1.1); palm(P.x - 2, P.z + 24, 1); buildings++;
    waveFlag(group, 1.4, 3.4, 0xe8452c, P.x + 16, gy(P.x + 16, P.z - 20) + 8, P.z - 20);
    cyl(0.12, 0.14, 9, woodDk, fixed, P.x + 15.2, gy(P.x + 15.2, P.z - 20) + 4.5, P.z - 20, 5);
    for (const s of [-1, 1]) torch(P.x + s * 7, P.z - 36);
  }

  // ---------- Surf Beach: sand, palms, surfboards stuck in the sand, a beach hut and a lifeguard tower ----------
  {
    const P = BEACH_H;
    for (let i = 0; i < 14; i++) { const a = rng.range(0, 6.28), r = rng.range(8, P.r + 16), x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r; if (isQuestSpot(x, z, 6) || dist(x, z, SIDE.haku) < 6) continue; palm(x, z, rng.range(0.9, 1.3), rng.range(-0.3, 0.3)); }
    for (let i = 0; i < 6; i++) { const x = P.x - 30 + i * 12, z = P.z + 22 + (i % 2) * 6, y = gy(x, z); const b = box(0.7, 3.6, 0.18, i % 2 ? red : matP(0x2ab0d0), fixed, x, y + 1.6, z, i); b.rotation.z = 0.12; box(0.3, 0.1, 0.12, white, fixed, x, y + 2.2, z, i); }
    hut(P.x + 26, P.z - 8, 0.6, 7, 5); sign(fixed, 'Surf Shack', 4, 0.9, P.x + 26, gy(P.x + 26, P.z - 8) + 3.5, P.z - 5, '#2ab0d0', '#ffffff', '#ffffff');
    const tx = P.x - 22, tz = P.z - 6, ty = gy(tx, tz);                                             // the lifeguard tower
    for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) cyl(0.14, 0.14, 4, woodDk, fixed, tx + dx, ty + 2, tz + dz, 5);
    box(3, 0.2, 3, wood, fixed, tx, ty + 4, tz); box(3, 1.2, 0.2, white, fixed, tx, ty + 4.7, tz - 1.4); const rf = box(3.6, 0.15, 3.6, red, fixed, tx, ty + 5.9, tz); rf.rotation.x = 0.1; addRectCollider(tx, tz, 3.2, 3.2, 0, 1.2); buildings++;
  }

  // ---------- the Lagoon: a blue pool, a canoe on the sand, a waterfall and rocks ----------
  {
    const P = LAGOON_H, px = P.x + 14, pz = P.z + 4, py = gy(px, pz);
    cyl(17, 17, 0.2, water, fixed, px, SEA_H + 1.2, pz, 28); cyl(18.5, 18.5, 0.15, matP(0xf0dca8), fixed, px, py + 0.04 - 1.0, pz, 28);
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28, x = px + Math.cos(a) * 19, z = pz + Math.sin(a) * 19; cone(1.8 + (i % 3) * 0.5, 2.4, i % 2 ? stone : stoneDk, fixed, x, gy(x, z) + 1, z, 6); addCollider(x, z, 1.5); }
    const wx = P.x + 22, wz = P.z - 30;                                                              // the waterfall: a rock wall with a white stream
    box(16, 11, 5, stoneDk, fixed, wx, gy(wx, wz) + 5.5, wz); box(3, 11.2, 0.4, matP(0xcdeefc), fixed, wx, gy(wx, wz) + 5.5, wz + 2.65); addRectCollider(wx, wz, 16.4, 5.4, 0, 1.2); buildings++;
    const cx = P.x - 26, cz = P.z + 14, cy = gy(cx, cz);                                             // a canoe on the sand
    const c = box(8, 0.7, 1.6, woodDk, fixed, cx, cy + 0.5, cz, 0.3); const c2 = box(7, 0.5, 1.2, wood, fixed, cx, cy + 0.85, cz, 0.3); void c; void c2; box(0.2, 0.5, 2.6, red, fixed, cx, cy + 1.2, cz, 0.3); addRectCollider(cx, cz, 8.2, 1.8, 0.3, 1.2);
    for (let i = 0; i < 8; i++) { const a = rng.range(0, 6.28), r = rng.range(20, P.r + 20), x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r; if (dist(x, z, { x: px, z: pz }) < 22 || isQuestSpot(x, z, 6) || dist(x, z, SIDE.hau) < 6) continue; palm(x, z, rng.range(0.9, 1.2)); }
    animated.push((t) => { sea.position.y = SEA_H + Math.sin(t * 0.8) * 0.12; });
  }

  // ---------- Tiki Hill: a stone platform with a ring of tikis, steps and torches ----------
  {
    const P = TIKI_H, y = gy(P.x, P.z);
    box(26, 1.2, 20, stoneDk, fixed, P.x, y + 0.2, P.z); box(22, 0.8, 16, stone, fixed, P.x, y + 1, P.z);
    for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2, x = P.x + Math.cos(a) * 9, z = P.z + Math.sin(a) * 7; if (dist(x, z, SIDE.hiko) < 6) continue; tiki(x, z, 0.9 + (i % 3) * 0.15, -a + Math.PI / 2); }
    tiki(P.x, P.z, 1.7, 0);
    for (let i = 0; i < 10; i++) { const x = P.x - 6 + i * 0.5, z = P.z + 30 - i * 2.2; box(5, 0.4, 1.2, stoneDk, fixed, x, gy(x, z) + 0.2, z, 0.1); }
    for (const s of [-1, 1]) torch(P.x + s * 6, P.z + 28);
    sign(fixed, 'Tiki Hill', 4, 0.9, P.x, y + 3.5, P.z + 26, '#3a2616', '#fff4d0', '#e8a02a');
    palm(P.x + 24, P.z + 18, 1.3); palm(P.x - 30, P.z - 10, 1.2); buildings++;
  }

  // ---------- the palm jungle: dense palms, big ferns and red flowers ----------
  {
    const P = JUNGLE_H;
    for (let i = 0; i < 90; i++) {
      const a = rng.range(0, 6.28), r = Math.sqrt(rng.range(0.02, 1)) * (P.r + 25), x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r;
      if (isQuestSpot(x, z, 5) || dist(x, z, SIDE.flowerGuard) < 6) continue;
      if (i % 3) palm(x, z, rng.range(0.9, 1.5), rng.range(-0.35, 0.35)); else bush(x, z, rng.range(0.8, 1.4), i % 2 === 0);
    }
  }

  // ---------- the lava trail: black rock, glowing cracks, little fire pits, and trees in the meadows ----------
  for (let k = 0; k < 16; k++) {
    const z = C.z + 28 - k * 15;
    for (const side of [-1, 1]) {
      const x = C.x + side * (8 + (k % 3) * 1.6);
      if (z < GATE_H.z + 8 && z > GATE_H.z - 8) continue;
      if (isQuestSpot(x, z, 4)) continue;
      if (k % 2) cone(1.6 + (k % 3) * 0.4, 2.2, black, fixed, x, gy(x, z) + 1, z, 6); else bush(x, z, 1, k % 4 === 0);
      if (k % 4 === 0) torch(C.x + side * 5.5, z + 4);
    }
    if (k % 2 === 0) { const x = C.x + (k % 4 ? 2 : -2.4), g = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 3.2), new THREE.MeshBasicMaterial({ color: 0xff5a1a })); g.rotation.x = -Math.PI / 2; g.position.set(x, gy(x, z) + 0.06, z); g.userData.keep = true; group.add(g); animated.push((t) => { (g.material as THREE.MeshBasicMaterial).color.setHex(Math.sin(t * 3 + k) > 0 ? 0xff5a1a : 0xff8a2a); }); }
  }
  for (let i = 0; i < 70; i++) {
    const a = rng.range(0, 6.28), r = rng.range(60, 300), x = C.x + Math.cos(a) * r, z = C.z + Math.sin(a) * r;
    if (!clear(x, z, 12) || dist(x, z, JUNGLE_H) < JUNGLE_H.r + 10 || dist(x, z, TRAIL_H) < 20 || isQuestSpot(x, z, 5) || dist(x, z, LAGOON_H) < LAGOON_H.r + 14) continue;
    if (i % 4) palm(x, z, rng.range(0.9, 1.4), rng.range(-0.3, 0.3)); else bush(x, z, rng.range(0.8, 1.3), i % 8 === 0);
  }

  // ---------- the Lava Gate: a black stone arch, rock walls with torches ----------
  {
    const P = GATE_H;
    for (const sx of [-1, 1]) for (let i = 0; i < 6; i++) {
      const x = P.x + sx * (14 + i * 8), z = P.z - 4 + Math.sin(i) * 1.5, y = gy(x, z);
      cone(5.5 - i * 0.2, 6 + (i % 2) * 1.5, i % 2 ? black : blackLt, fixed, x, y + 3, z, 6); addCollider(x, z, 4.2);
    }
    for (const sx of [-1, 1]) { const x = P.x + sx * 8, y = gy(x, P.z - 4); box(6, 12, 5, black, fixed, x, y + 6, P.z - 4); addRectCollider(x, P.z - 4, 6.2, 5.2, 0, 1.2); torch(x, P.z + 0.5, 1.4); buildings++; }
    box(22, 3.2, 5, blackLt, fixed, P.x, gy(P.x, P.z - 4) + 11, P.z - 4);
    box(16, 0.5, 5.1, orange, fixed, P.x, gy(P.x, P.z - 4) + 9.2, P.z - 4);
    sign(fixed, 'Lava Gate', 6, 1.2, P.x, gy(P.x, P.z - 4) + 7.2, P.z - 1.4, '#1c1418', '#ff9a2a', '#ff5a1a');
    waveFlag(group, 2.6, 1.6, 0xd23a2a, SIDE.hGate.x + 1.4, gy(SIDE.hGate.x, SIDE.hGate.z) + 7.2, SIDE.hGate.z);
    cyl(0.12, 0.14, 7.6, woodDk, fixed, SIDE.hGate.x, gy(SIDE.hGate.x, SIDE.hGate.z) + 3.8, SIDE.hGate.z, 5);
    glowRing(group, SIDE.hGate.x, SIDE.hGate.z, 0xff6a5a, 1.6);
  }

  // ---------- the Volcano: a huge cone with a glowing crater and lava streams, and the lava cave of Hakoa ----------
  {
    const P = VOLCANO_H, y = gy(P.x, P.z);
    const vz = P.z - 52;                                                                              // the mountain sits behind the arena
    cone(95, 120, matP(0x3a3236), fixed, P.x, y + 52, vz, 14);
    cone(34, 10, matP(0x2a2428), fixed, P.x, y + 112, vz, 14);
    const lava = new THREE.Mesh(new THREE.CylinderGeometry(24, 24, 1, 14), new THREE.MeshBasicMaterial({ color: 0xff6a1a })); lava.position.set(P.x, y + 112, vz); lava.userData.keep = true; group.add(lava);
    for (let i = 0; i < 5; i++) { const a = -0.8 + i * 0.4, s = new THREE.Mesh(new THREE.PlaneGeometry(5, 74), new THREE.MeshBasicMaterial({ color: i % 2 ? 0xff8a2a : 0xff5a1a, side: THREE.DoubleSide })); s.position.set(P.x + Math.sin(a) * 52, y + 56, vz + Math.cos(a) * 52 + 4); s.rotation.set(-0.7, a, 0); s.userData.keep = true; group.add(s); animated.push((t) => { (s.material as THREE.MeshBasicMaterial).color.setHex(Math.sin(t * 2 + i * 1.7) > 0 ? 0xff5a1a : 0xff8a2a); }); }
    animated.push((t) => { lava.scale.set(1 + Math.sin(t * 2) * 0.03, 1, 1 + Math.sin(t * 2) * 0.03); (lava.material as THREE.MeshBasicMaterial).color.setHex(Math.sin(t * 3) > 0 ? 0xff6a1a : 0xffa02a); });
    const smoke: THREE.Mesh[] = [];
    for (let i = 0; i < 8; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(8 + i, 8, 6), new THREE.MeshBasicMaterial({ color: 0x4a4448, transparent: true, opacity: 0.5, depthWrite: false })); s.userData.keep = true; group.add(s); smoke.push(s); }
    animated.push((t) => smoke.forEach((s, i) => { const k = (t * 0.05 + i * 0.125) % 1; s.position.set(P.x + Math.sin(i * 2) * 10 + k * 20, y + 118 + k * 90, vz); s.scale.setScalar(0.6 + k * 1.2); (s.material as THREE.MeshBasicMaterial).opacity = 0.5 * (1 - k); }));
    for (const [dx, dz] of [[-14, 14], [14, 14], [0, 22]]) torch(P.x + dx, P.z + dz, 1.4);
    box(10, 7, 0.6, black, fixed, P.x, y + 3.8, P.z - 16); sign(fixed, "Hakoa's Cave", 8, 1.4, P.x, y + 8, P.z - 15.4, '#1c1418', '#ff9a2a', '#ff5a1a');
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28, x = P.x + Math.cos(a) * 24, z = P.z + Math.sin(a) * 18 + 4; cone(2.2, 3 + (i % 2) * 2, i % 2 ? black : blackLt, fixed, x, gy(x, z) + 1.5, z, 5); addCollider(x, z, 1.8); }
    buildings++;
  }

  // ---------- glowing quest things (gold rings mark the places to walk into) ----------
  SIDE.conchs.forEach((p) => { const y = gy(p.x, p.z); cone(0.5, 1.3, matP(0xf4c4a0), fixed, p.x, y + 0.7, p.z, 8).rotation.z = Math.PI / 2; at(new THREE.Mesh(new THREE.SphereGeometry(0.5, 8, 6), matP(0xf0b8a0)), fixed, p.x - 0.4, y + 0.6, p.z); glowRing(group, p.x, p.z); });
  SIDE.flowers.forEach((p) => { const y = gy(p.x, p.z); cyl(0.08, 0.1, 1.4, leafA, fixed, p.x, y + 0.7, p.z, 5); for (let k = 0; k < 6; k++) { const a = k / 6 * 6.28; at(new THREE.Mesh(new THREE.SphereGeometry(0.42, 6, 4), flower), fixed, p.x + Math.cos(a) * 0.55, y + 1.5, p.z + Math.sin(a) * 0.55); } at(new THREE.Mesh(new THREE.SphereGeometry(0.28, 6, 4), flowerY), fixed, p.x, y + 1.55, p.z); glowRing(group, p.x, p.z, 0xff7aa0, 1.1); });
  SIDE.boards.forEach((p, i) => { const y = gy(p.x, p.z); const b = box(0.8, 3.4, 0.2, i % 2 ? matP(0x2ab0d0) : red, fixed, p.x, y + 1.4, p.z, i); b.rotation.z = 0.2; box(0.3, 0.1, 0.14, white, fixed, p.x, y + 2, p.z, i); glowRing(group, p.x, p.z, 0x7ae8ff, 1.3); });
  SIDE.paddles.forEach((p, i) => { const y = gy(p.x, p.z); const s = cyl(0.1, 0.1, 3, wood, fixed, p.x, y + 0.9, p.z, 5); s.rotation.z = 0.5 + i; box(0.9, 0.12, 1.3, tapa, fixed, p.x + 0.9, y + 1.9, p.z, i); glowRing(group, p.x, p.z, 0xffd23a, 1.4); });
  SIDE.torches.forEach((p) => { const y = gy(p.x, p.z); cyl(0.12, 0.16, 2.6, wood, fixed, p.x, y + 1.3, p.z, 5); const c = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.7, 6), new THREE.MeshBasicMaterial({ color: 0xff8a2a })); c.position.set(p.x, y + 3, p.z); c.userData.keep = true; group.add(c); flicker(c as THREE.Mesh, p.x); glowRing(group, p.x, p.z, 0xffd23a, 1.2); });
  SIDE.nets.forEach((p, i) => { const y = gy(p.x, p.z); box(2.2, 0.12, 1.6, tapa, fixed, p.x, y + 0.15, p.z, i); for (let k = 0; k < 4; k++) at(new THREE.Mesh(new THREE.SphereGeometry(0.18, 5, 4), orange), fixed, p.x - 0.8 + k * 0.55, y + 0.3, p.z + (k % 2) * 0.4); glowRing(group, p.x, p.z, 0x7ae8ff, 1.3); });
  SIDE.turtles.forEach((p) => { const y = gy(p.x, p.z); const sh = new THREE.Mesh(new THREE.SphereGeometry(0.6, 8, 6, 0, 6.28, 0, 1.6), matP(0x3a8a4a)); at(sh, fixed, p.x, y + 0.25, p.z); at(new THREE.Mesh(new THREE.SphereGeometry(0.22, 6, 5), matP(0x7ab04a)), fixed, p.x + 0.65, y + 0.3, p.z); glowRing(group, p.x, p.z, 0x7aff8a, 1.1); });

  // ---------- signposts ----------
  const post = (x: number, z: number, text: string) => { cyl(0.15, 0.18, 3.2, woodDk, fixed, x, gy(x, z) + 1.6, z, 5); sign(fixed, text, 4.6, 0.9, x, gy(x, z) + 3.4, z, '#3a2616', '#fff4d0', '#e8a02a'); };
  post(VILLAGE_H.x + 6, VILLAGE_H.z - 46, 'Volcano  >'); post(C.x - 62, C.z + 20, 'Surf Beach  <'); post(C.x + 62, C.z + 28, 'Lagoon  >'); post(PORTAL_H.x + 5, PORTAL_H.z - 4, 'Home  <');

  // ---------- the glowing ring that leads home ----------
  const portal = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(3, 0.35, 10, 36), new THREE.MeshBasicMaterial({ color: 0xffd23a }));
  const film = new THREE.Mesh(new THREE.CircleGeometry(2.8, 32), new THREE.MeshBasicMaterial({ color: 0xfff3b0, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false }));
  portal.add(ring, film); portal.position.set(PORTAL_H.x, gy(PORTAL_H.x, PORTAL_H.z) + 3.4, PORTAL_H.z); group.add(portal);
  sign(fixed, 'Way home', 5, 1, PORTAL_H.x, gy(PORTAL_H.x, PORTAL_H.z) + 7.4, PORTAL_H.z, '#2a2a22', '#ffe27a', '#e0b030');
  animated.push((t) => { portal.rotation.y = t * 0.8; ring.rotation.z = t; film.scale.setScalar(1 + Math.sin(t * 3) * 0.05); });

  // ---------- a few drifting white clouds of sea mist and flower petals over the village ----------
  const petals: THREE.Mesh[] = [];
  const petalGeo = new THREE.PlaneGeometry(0.3, 0.22), petalMat = new THREE.MeshBasicMaterial({ color: 0xff7aa8, side: THREE.DoubleSide });
  for (let i = 0; i < 36; i++) { const m = new THREE.Mesh(petalGeo, petalMat); m.userData.keep = true; group.add(m); petals.push(m); }
  animated.push((t) => {
    petals.forEach((m, i) => {
      const k = (t * 0.12 + i * 0.173) % 1, a = i * 2.4, r = 20 + (i * 13) % 60;
      const x = VILLAGE_H.x + Math.cos(a) * r + Math.sin(t * 0.7 + i) * 2, z = VILLAGE_H.z - 20 + Math.sin(a) * r * 0.8 - (i % 4) * 25;
      m.position.set(x, gy(x, z) + 9 * (1 - k) + 0.3, z); m.rotation.set(t * 2 + i, t * 1.3, 0);
    });
  });

  paintVertexColors(fixed);
  group.add(mergeStatic(fixed));
  registerAnimation((t) => { if (group.visible) animated.forEach((f) => f(t)); });
  scene.add(group);
  addLandDetail(group, 'H');
  return { group, update: () => {}, counts: { buildings, trees, tikis } };
}

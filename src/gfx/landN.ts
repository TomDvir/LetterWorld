import { addLandDetail } from './groundDetail';
import * as THREE from 'three';
import { LAND_N_CENTER as C } from '../world/lands';
import { ICEPAL_N, PINES_N, ICEGATE_N, SNOW_N, LAKE_N, LAND_N_RADIUS, PORTAL_N, SLED_N, TOWN_N, AURORA_N, heightN } from '../world/landN';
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

/** Ground colours: white snow with soft blue shadows, packed snow in the village, pale blue ice on the lake, dark pine-needle patches, blue-white ice round the palace. */
function groundColor(x: number, z: number): number[] {
  const d = dist(x, z, C);
  let c = rgb(0xf2f6fc);
  c = mix(c, rgb(0xdce8f6), 0.5 + 0.5 * Math.sin(x * 0.07 + Math.sin(z * 0.05) * 2));
  c = mix(c, rgb(0xe8e4dc), (1 - smooth(TOWN_N.r * 0.6, TOWN_N.r * 1.1, dist(x, z, TOWN_N))) * 0.6);
  c = mix(c, rgb(0xc8dcf0), (1 - smooth(SNOW_N.r * 0.5, SNOW_N.r * 1.1, dist(x, z, SNOW_N))) * 0.5);
  c = mix(c, rgb(0x9ad0f0), (1 - smooth(10, 30, dist(x, z, { x: LAKE_N.x + 14, z: LAKE_N.z + 4 }))) * 0.9);
  c = mix(c, rgb(0xd8e0ec), (1 - smooth(AURORA_N.r * 0.3, AURORA_N.r * 1.0, dist(x, z, AURORA_N))) * 0.6);
  c = mix(c, rgb(0xb8c8c0), (1 - smooth(PINES_N.r * 0.5, PINES_N.r * 1.1, dist(x, z, PINES_N))) * 0.7);
  c = mix(c, rgb(0xa8d4f0), (1 - smooth(ICEGATE_N.r * 0.4, ICEGATE_N.r * 0.8, dist(x, z, ICEGATE_N))) * 0.6);
  c = mix(c, rgb(0x8ac0e8), (1 - smooth(ICEPAL_N.r * 0.4, ICEPAL_N.r * 1.2, dist(x, z, ICEPAL_N))) * 0.9);
  if (Math.abs(x - C.x) < 5 && z < C.z + 60 && z > C.z - 235) c = mix(c, rgb(0xcab890), 0.55 * (1 - smooth(2.5, 5, Math.abs(x - C.x))));        // the trampled Sled Road
  if (d > LAND_N_RADIUS - 20) c = mix(c, rgb(0xb8cce0), smooth(LAND_N_RADIUS - 20, LAND_N_RADIUS + 40, d));
  return c;
}

function buildTerrain(): THREE.Mesh {
  const size = 820, seg = 164;
  const g = new THREE.PlaneGeometry(size, size, seg, seg).rotateX(-Math.PI / 2).translate(C.x, 0, C.z);
  const pos = g.getAttribute('position'), cols = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    pos.setY(i, heightN(x, z));
    const c = groundColor(x, z);
    cols[i * 3] = c[0]; cols[i * 3 + 1] = c[1]; cols[i * 3 + 2] = c[2];
  }
  g.setAttribute('color', new THREE.BufferAttribute(cols, 3)); g.computeVertexNormals();
  return new THREE.Mesh(g, new THREE.MeshToonMaterial({ vertexColors: true }));
}

export interface LandN { group: THREE.Group; update: (t: number) => void; counts: { buildings: number; trees: number; towers: number } }

const gy = (x: number, z: number) => heightN(x, z);
const glowRing = (parent: THREE.Object3D, x: number, z: number, color = 0xffd23a, r = 0.9) => {
  const m = new THREE.Mesh(new THREE.TorusGeometry(r, 0.07, 5, 18), new THREE.MeshBasicMaterial({ color })); m.rotation.x = Math.PI / 2; m.position.set(x, gy(x, z) + 0.25, z); m.userData.keep = true; parent.add(m); return m;
};

/** The Land of N: the far North. Nordvik Village with igloos and a long hall, the Snow Fields, the Frozen Lake, Aurora Hill under the northern lights, the Pine Forest, the Sled Road, the Ice Gate and Norgul's Ice Palace. */
export function buildLandN(scene: THREE.Scene): LandN {
  const group = new THREE.Group();
  group.add(buildTerrain());
  const fixed = new THREE.Group();
  const rng = new Rng(7700);
  const snow = matP(0xfafcff), snowDk = matP(0xdbe6f4), ice = matP(0xa8dcf8), iceDk = matP(0x6ab4e0), iceDeep = matP(0x3a8ad0), pine = matP(0x1f5a3a), pineLt = matP(0x2f7a4a), wood = matP(0x8a5a30), woodDk = matP(0x4e3320),
    red = matP(0xd03a3a), blue = matP(0x2f6fd0), yellow = matP(0xf0c030), fur = matP(0x8a6a50), stone = matP(0x8a94a4), stoneDk = matP(0x5a6474), black = matP(0x1a2030), white = matP(0xffffff), orange = matP(0xff8a2a), cream = matP(0xf0e8d0);
  let buildings = 0, trees = 0, towers = 0;
  const animated: ((t: number) => void)[] = [];

  // ---------- the northern lights: three slow green and purple ribbons high in the sky ----------
  {
    for (let i = 0; i < 3; i++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(420, 70, 12, 1), new THREE.MeshBasicMaterial({ color: [0x5affb0, 0x9a7aff, 0x5ae8ff][i], transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false, fog: false }));
      m.position.set(C.x - 200 + i * 200, 190 + i * 15, C.z - 330); m.rotation.y = 0.15 * (i - 1); m.userData.keep = true; group.add(m);
      const p = m.geometry.getAttribute('position'), base = Float32Array.from(p.array as Float32Array);
      animated.push((t) => { for (let k = 0; k < p.count; k++) { p.setY(k, base[k * 3 + 1] + Math.sin(base[k * 3] * 0.02 + t * 0.6 + i) * 12); p.setZ(k, Math.cos(base[k * 3] * 0.03 + t * 0.4 + i) * 10); } p.needsUpdate = true; });
    }
    const n = 260, pos = new Float32Array(n * 3), seed = new Float32Array(n);
    for (let i = 0; i < n; i++) { seed[i] = rng.range(0, 1); pos[i * 3] = C.x + rng.range(-150, 150); pos[i * 3 + 1] = rng.range(0, 40); pos[i * 3 + 2] = C.z + rng.range(-100, 200); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const flakes = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 3, sizeAttenuation: false })); flakes.userData.keep = true; flakes.frustumCulled = false; group.add(flakes);
    animated.push((t) => { const a = g.getAttribute('position') as THREE.BufferAttribute; for (let i = 0; i < n; i++) { a.setY(i, ((pos[i * 3 + 1] - t * (3 + seed[i] * 2)) % 40 + 40) % 40); a.setX(i, pos[i * 3] + Math.sin(t * 0.5 + i) * 1.5); } a.needsUpdate = true; });
  }

  // ---------- helpers ----------
  const spruce = (x: number, z: number, s = 1) => {                                                 // a snowy spruce: dark needles with white caps
    const y = gy(x, z);
    cyl(0.25 * s, 0.35 * s, 1.6 * s, woodDk, fixed, x, y + 0.8 * s, z, 5);
    for (let k = 0; k < 3; k++) { cone((2.5 - k * 0.6) * s, 2.6 * s, k % 2 ? pineLt : pine, fixed, x, y + (2.4 + k * 1.6) * s, z, 7); cone((1.7 - k * 0.45) * s, 1.1 * s, snow, fixed, x, y + (3.4 + k * 1.6) * s, z, 7); }
    addCollider(x, z, 0.5 * s); trees++;
  };
  const snowman = (x: number, z: number, s = 1) => {
    const y = gy(x, z);
    for (const [r, h] of [[1.1, 1.0], [0.8, 2.4], [0.55, 3.4]]) at(new THREE.Mesh(new THREE.SphereGeometry(r * s, 8, 6), snow), fixed, x, y + h * s, z);
    cone(0.12 * s, 0.7 * s, orange, fixed, x, y + 3.4 * s, z + 0.6 * s, 5).rotation.x = Math.PI / 2;
    for (const dx of [-0.2, 0.2]) at(new THREE.Mesh(new THREE.SphereGeometry(0.07 * s, 4, 3), black), fixed, x + dx * s, y + 3.55 * s, z + 0.5 * s);
    box(1.1 * s, 0.18 * s, 0.4 * s, red, fixed, x, y + 2.8 * s, z + 0.3 * s);
    addCollider(x, z, 1 * s); trees++;
  };
  const igloo = (x: number, z: number, ry = 0, s = 1) => {                                          // a snow dome with a short tunnel door
    const y = gy(x, z);
    at(new THREE.Mesh(new THREE.SphereGeometry(3.4 * s, 12, 8, 0, 6.28, 0, 1.57), snow), fixed, x, y, z);
    const fx = Math.sin(ry), fz = Math.cos(ry), tx = x + fx * 3.6 * s, tz = z + fz * 3.6 * s;
    cyl(1.3 * s, 1.3 * s, 2.6 * s, snowDk, fixed, tx, y + 0.65 * s, tz, 8).rotation.set(Math.PI / 2, 0, -ry); 
    at(new THREE.Mesh(new THREE.CircleGeometry(0.9 * s, 8), black), fixed, tx + fx * 1.35 * s, y + 0.6 * s, tz + fz * 1.35 * s).rotation.y = ry;
    for (let k = 0; k < 6; k++) { const a = k / 6 * 6.28; box(0.9 * s, 0.1, 0.6 * s, snowDk, fixed, x + Math.cos(a) * 3.1 * s, y + 0.9 * s + (k % 2) * 0.5, z + Math.sin(a) * 3.1 * s, -a); }
    addCollider(x, z, 3.6 * s); buildings++;
  };
  const hut = (x: number, z: number, ry = 0, w = 7, d = 5) => {                                     // a timber hall with a deep snowy roof
    const y = gy(x, z);
    box(w, 2.6, d, wood, fixed, x, y + 1.3, z, ry); box(w + 0.3, 0.3, d + 0.3, woodDk, fixed, x, y + 0.15, z, ry);
    const fx = Math.sin(ry), fz = Math.cos(ry);
    box(1.3, 1.9, 0.15, woodDk, fixed, x + fx * (d / 2 + 0.03), y + 1, z + fz * (d / 2 + 0.03), ry);
    const r = cone(Math.max(w, d) * 0.85, 3, snow, fixed, x, y + 2.6 + 1.5, z, 4); r.rotation.y = Math.PI / 4 + ry; r.scale.set(w / Math.max(w, d) * 1.25, 1, d / Math.max(w, d) * 1.25);
    box(0.7, 1.4, 0.7, stoneDk, fixed, x + Math.cos(ry) * w * 0.25, y + 4.6, z - Math.sin(ry) * w * 0.25, ry);
    addRectCollider(x, z, w + 0.4, d + 0.4, ry, 1.2); buildings++;
  };
  const iceSpike = (x: number, z: number, s = 1) => {                                               // a pointed ice crystal
    const y = gy(x, z);
    for (let k = 0; k < 3; k++) { const m = cone(0.7 * s, (3.4 - k * 0.8) * s, k % 2 ? ice : iceDk, fixed, x + (k - 1) * 0.8 * s, y + (1.7 - k * 0.4) * s, z + (k % 2) * 0.6 * s, 5); m.rotation.z = (k - 1) * 0.2; }
    addCollider(x, z, 1 * s);
  };
  const lantern = (x: number, z: number, s = 1) => {
    const y = gy(x, z); cyl(0.1 * s, 0.14 * s, 3 * s, woodDk, fixed, x, y + 1.5 * s, z, 5);
    const o = new THREE.Mesh(new THREE.SphereGeometry(0.4 * s, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffc860 })); o.position.set(x, y + 3.3 * s, z); o.userData.keep = true; group.add(o); flicker(o, x);
  };
  const sled = (x: number, z: number, ry = 0, c: THREE.Material = red) => {
    const y = gy(x, z);
    box(3.2, 0.5, 1.4, c, fixed, x, y + 0.7, z, ry); for (const s of [-1, 1]) box(3.6, 0.15, 0.2, woodDk, fixed, x + Math.sin(ry) * s * 0.7, y + 0.2, z + Math.cos(ry) * s * 0.7, ry);
    box(1.2, 0.7, 1.2, cream, fixed, x, y + 1.2, z, ry);
    if (!isQuestSpot(x, z, 1)) addRectCollider(x, z, 3.6, 1.8, ry, 1);
  };
  const clear = (x: number, z: number, pad = 10) => [TOWN_N, SNOW_N, LAKE_N, AURORA_N, ICEGATE_N, ICEPAL_N].every((p) => dist(x, z, p) > p.r + pad - 12) && Math.abs(x - C.x) > 7;
  const isQuestSpot = (x: number, z: number, r = 5) => ([] as { x: number; z: number }[]).concat(SIDE.nstars, SIDE.sleds, SIDE.nlogs, SIDE.holes, SIDE.nlanterns, SIDE.mittens, SIDE.pups).some((p) => dist(x, z, p) < r);

  // ---------- Nordvik Village: igloos and timber halls round a square, the market, a fire, the big flag ----------
  {
    const P = TOWN_N;
    for (let i = 0; i < 10; i++) {
      const a = i / 10 * Math.PI * 2 + 0.3, x = P.x + Math.cos(a) * 38, z = P.z + Math.sin(a) * 30;
      if (dist(x, z, SIDE.nora) < 14 || dist(x, z, SIDE.nico) < 10 || dist(x, z, SIDE.nini) < 8 || dist(x, z, SIDE.norm) < 8 || dist(x, z, SIDE.nancy) < 8) continue;
      if (i % 3 === 0) hut(x, z, -a + Math.PI / 2 + Math.PI, 7, 5); else igloo(x, z, -a + Math.PI / 2 + Math.PI, 1 + (i % 2) * 0.15);
    }
    sign(fixed, 'Nordvik', 6.4, 1.1, P.x, gy(P.x, P.z - 40) + 7.4, P.z - 40, '#1a3a6a', '#f4faff', '#7ad0ff');
    cyl(0.25, 0.3, 7, woodDk, fixed, P.x - 3.5, gy(P.x - 3.5, P.z - 40) + 3.5, P.z - 40, 6); cyl(0.25, 0.3, 7, woodDk, fixed, P.x + 3.5, gy(P.x + 3.5, P.z - 40) + 3.5, P.z - 40, 6);
    for (const [dx, dz, c] of [[-22, 10, red], [-8, 14, blue], [8, 14, yellow]] as [number, number, THREE.Material][]) {          // the market: three stalls with striped awnings
      const x = P.x + dx, z = P.z + dz, y = gy(x, z);
      box(4.2, 1, 2, wood, fixed, x, y + 0.5, z); for (const s of [-1, 1]) cyl(0.12, 0.12, 2.8, woodDk, fixed, x + s * 1.9, y + 1.4, z - 0.8, 5);
      const r = box(4.8, 0.15, 3, c, fixed, x, y + 2.9, z - 0.3); r.rotation.x = 0.2; box(5, 0.12, 3.2, snow, fixed, x, y + 3.05, z - 0.3).rotation.x = 0.2;
      box(1.2, 0.5, 0.8, fur, fixed, x - 1, y + 1.25, z); box(1, 0.4, 0.8, cream, fixed, x + 0.9, y + 1.2, z);
      addRectCollider(x, z, 4.4, 2.2, 0, 1.2);
    }
    sign(fixed, "Nina's shop", 4.4, 1, P.x - 22, gy(P.x - 22, P.z + 10) + 4.1, P.z + 10, '#1a3a6a', '#f4faff', '#7ad0ff');
    const fy = gy(P.x + 6, P.z - 2);                                                                // the village fire in a ring of stones
    for (let k = 0; k < 8; k++) { const a = k / 8 * 6.28; at(new THREE.Mesh(new THREE.DodecahedronGeometry(0.5, 0), stone), fixed, P.x + 6 + Math.cos(a) * 1.5, fy + 0.3, P.z - 2 + Math.sin(a) * 1.5); }
    const f = cone(0.9, 1.9, new THREE.MeshBasicMaterial({ color: 0xff8a2a }), group, P.x + 6, fy + 1.1, P.z - 2, 7); f.userData.keep = true; flicker(f, 3); addCollider(P.x + 6, P.z - 2, 1.9);
    waveFlag(group, 1.6, 3.4, 0x2f6fd0, P.x + 16, gy(P.x + 16, P.z - 20) + 9.6, P.z - 20); cyl(0.12, 0.14, 9, woodDk, fixed, P.x + 15.2, gy(P.x + 15.2, P.z - 20) + 4.5, P.z - 20, 5);
    snowman(P.x + 14, P.z + 8, 1.1); snowman(P.x - 2, P.z + 26, 0.9); spruce(P.x + 22, P.z + 24, 1.1);
    for (const s of [-1, 1]) lantern(P.x + s * 7, P.z - 36, 1.2);
    buildings++;
  }

  // ---------- the Snow Fields: snowdrifts, snowmen, a sled-dog yard with kennels ----------
  {
    const P = SNOW_N;
    for (let i = 0; i < 12; i++) { const a = rng.range(0, 6.28), r = rng.range(10, P.r + 16), x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r; if (isQuestSpot(x, z, 6) || dist(x, z, SIDE.nico) < 7 || dist(x, z, SIDE.sledGuard) < 7) continue; if (i % 3 === 0) snowman(x, z, rng.range(0.8, 1.3)); else at(new THREE.Mesh(new THREE.SphereGeometry(rng.range(1.8, 3), 8, 5, 0, 6.28, 0, 1.4), snow), fixed, x, gy(x, z) - 0.2, z).scale.set(1.6, 0.6, 1); }
    for (let k = 0; k < 4; k++) { const x = P.x - 24 + k * 14, z = P.z - 40; igloo(x, z, 0.2, 0.55); }
    sled(P.x + 24, P.z + 14, 0.5, blue); sled(P.x - 30, P.z + 24, -0.3, red);
    sign(fixed, 'Snow Fields', 5, 0.9, P.x, gy(P.x, P.z + 30) + 4.5, P.z + 30, '#1a3a6a', '#f4faff', '#7ad0ff');
  }

  // ---------- the Frozen Lake: a big pale-blue ice sheet with dark fishing holes and an ice-fishing hut ----------
  {
    const P = LAKE_N, px = P.x + 14, pz = P.z + 4, py = gy(px, pz);
    cyl(17, 17, 0.2, ice, fixed, px, py + 2.45, pz, 28);
    for (let k = 0; k < 4; k++) { const a = k * 1.57 + 0.4; cyl(1, 1, 0.05, iceDeep, fixed, px + Math.cos(a) * 6, py + 2.58, pz + Math.sin(a) * 6, 8); }
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28, x = px + Math.cos(a) * 19, z = pz + Math.sin(a) * 19; at(new THREE.Mesh(new THREE.SphereGeometry(1.6 + (i % 3) * 0.4, 7, 5), snow), fixed, x, gy(x, z) + 0.6, z); addCollider(x, z, 1.5); }
    hut(P.x - 30, P.z + 26, 0.4, 5, 4);
    for (let i = 0; i < 8; i++) { const a = rng.range(0, 6.28), r = rng.range(24, P.r + 20), x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r; if (dist(x, z, { x: px, z: pz }) < 24 || isQuestSpot(x, z, 6) || dist(x, z, SIDE.ned) < 6 || dist(x, z, SIDE.holeGuard) < 6) continue; spruce(x, z, rng.range(0.9, 1.2)); }
  }

  // ---------- Aurora Hill: a ring of tall standing stones under the northern lights, an ice crystal in the middle ----------
  {
    const P = AURORA_N, y = gy(P.x, P.z);
    cyl(14, 15, 1.2, stoneDk, fixed, P.x, y + 0.4, P.z, 16); cyl(12, 12, 0.6, stone, fixed, P.x, y + 1.2, P.z, 16);
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28, x = P.x + Math.cos(a) * 10, z = P.z + Math.sin(a) * 10; if (dist(x, z, SIDE.nova) < 6) continue; box(1.6, 6 + (i % 3), 1.2, i % 2 ? stone : stoneDk, fixed, x, y + 4.2, z, -a); addCollider(x, z, 1.2); }
    iceSpike(P.x, P.z, 1.8);
    for (let i = 0; i < 10; i++) { const x = P.x - 6 + i * 0.5, z = P.z + 34 - i * 2.4; box(5, 0.4, 1.2, stoneDk, fixed, x, gy(x, z) + 0.2, z, 0.1); }
    for (const s of [-1, 1]) lantern(P.x + s * 6, P.z + 30, 1.2);
    sign(fixed, 'Aurora Hill', 4.4, 0.9, P.x, y + 3.5, P.z + 28, '#1a3a6a', '#f4faff', '#7ad0ff');
    for (let k = 0; k < 4; k++) { const a = k / 4 * 6.28 + 0.8, x = P.x + Math.cos(a) * 24, z = P.z + Math.sin(a) * 24; if (dist(x, z, SIDE.nova) < 6 || dist(x, z, SIDE.auroraGuard) < 8) continue; spruce(x, z, 1.1); }
    buildings++;
  }

  // ---------- the Pine Forest: thick snowy spruces and a woodcutter's cabin with a stack of logs ----------
  {
    const P = PINES_N;
    for (let i = 0; i < 80; i++) {
      const a = rng.range(0, 6.28), r = Math.sqrt(rng.range(0.02, 1)) * (P.r + 25), x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r;
      if (isQuestSpot(x, z, 5) || dist(x, z, SIDE.logGuard) < 9 || dist(x, z, SIDE.nell) < 10) continue;
      if (i % 5) spruce(x, z, rng.range(0.9, 1.6)); else { at(new THREE.Mesh(new THREE.DodecahedronGeometry(1.4, 0), stone), fixed, x, gy(x, z) + 0.7, z); addCollider(x, z, 1.4); }
    }
    const hx = SIDE.nell.x - 8, hz = SIDE.nell.z - 6; hut(hx, hz, 0.3, 6, 4.5);
    for (let k = 0; k < 6; k++) { const l = cyl(0.35, 0.35, 3, wood, fixed, hx + 6, gy(hx, hz) + 0.4 + (k > 2 ? 0.65 : 0), hz + (k % 3 - 1) * 0.75, 6); l.rotation.x = Math.PI / 2; l.rotation.z = Math.PI / 2; }
    sign(fixed, "Nell's cabin", 4.4, 0.9, hx, gy(hx, hz) + 5.2, hz + 3.2, '#1a3a2a', '#e8ffe8', '#6ac06a');
  }

  // ---------- the Sled Road: lanterns, snowmen, drifting sleds, snowy spruces ----------
  for (let k = 0; k < 16; k++) {
    const z = C.z + 28 - k * 15;
    for (const side of [-1, 1]) {
      const x = C.x + side * (9 + (k % 3) * 1.6);
      if (z < ICEGATE_N.z + 8 && z > ICEGATE_N.z - 8) continue;
      if (isQuestSpot(x, z, 4)) continue;
      if (k % 3 === 0) lantern(C.x + side * 7, z, 1.2); else if (k % 2) spruce(x, z, 0.9); else iceSpike(x, z, 0.9);
    }
  }
  for (let i = 0; i < 70; i++) {
    const a = rng.range(0, 6.28), r = rng.range(60, 300), x = C.x + Math.cos(a) * r, z = C.z + Math.sin(a) * r;
    if (!clear(x, z, 12) || dist(x, z, PINES_N) < PINES_N.r + 10 || dist(x, z, SLED_N) < 20 || isQuestSpot(x, z, 5) || dist(x, z, LAKE_N) < LAKE_N.r + 14 || dist(x, z, SNOW_N) < SNOW_N.r + 10) continue;
    if (i % 3) spruce(x, z, rng.range(0.9, 1.5)); else if (i % 2) iceSpike(x, z, rng.range(0.9, 1.4)); else snowman(x, z, rng.range(0.8, 1.2));
  }
  sled(C.x + 20, C.z - 80, -0.3, yellow); sled(C.x - 24, C.z - 120, 0.4);

  // ---------- the Ice Gate: two tall ice pillars joined by an arch of ice, walls of ice rock ----------
  {
    const P = ICEGATE_N, gz = P.z - 4, y = gy(P.x, gz);
    for (const s of [-1, 1]) {
      const x = P.x + s * 11; cyl(2.6, 3.2, 17, ice, fixed, x, gy(x, gz) + 8.5, gz, 7); cone(2.8, 5, iceDk, fixed, x, gy(x, gz) + 19.5, gz, 7); addCollider(x, gz, 3.2); lantern(P.x + s * 7, gz + 5, 1.4);
      for (let i = 0; i < 6; i++) { const wx = P.x + s * (18 + i * 8), wz = gz + Math.sin(i) * 1.5; cone(5.5 - i * 0.2, 6 + (i % 2) * 1.5, i % 2 ? iceDk : ice, fixed, wx, gy(wx, wz) + 3, wz, 6); addCollider(wx, wz, 4.2); }
    }
    box(24, 2.4, 3.4, ice, fixed, P.x, y + 17, gz); box(22, 0.5, 3.6, snow, fixed, P.x, y + 18.4, gz);
    const arch = new THREE.Mesh(new THREE.TorusGeometry(8.5, 0.6, 6, 24, Math.PI), new THREE.MeshBasicMaterial({ color: 0xaaf0ff })); arch.position.set(P.x, y + 8, gz); arch.userData.keep = true; group.add(arch);
    sign(fixed, 'Ice Gate', 6, 1.2, P.x, y + 17, gz + 1.9, '#0a2a5a', '#aaf0ff', '#3a8ad0');
    waveFlag(group, 2.6, 1.6, 0x3a8ad0, SIDE.nGate.x + 1.4, gy(SIDE.nGate.x, SIDE.nGate.z) + 7.2, SIDE.nGate.z);
    cyl(0.12, 0.14, 7.6, woodDk, fixed, SIDE.nGate.x, gy(SIDE.nGate.x, SIDE.nGate.z) + 3.8, SIDE.nGate.z, 5);
    glowRing(group, SIDE.nGate.x, SIDE.nGate.z, 0x7aeaff, 1.6);
    buildings++;
  }

  // ---------- Norgul's Ice Palace: a great palace of blue ice with spires, glowing windows, a frozen throne door ----------
  {
    const P = ICEPAL_N, y = gy(P.x, P.z), vz = P.z - 40;
    box(44, 20, 22, ice, fixed, P.x, y + 10, vz); box(46, 1, 24, iceDk, fixed, P.x, y + 20.5, vz);
    for (const [dx, dz, h] of [[-24, 8, 28], [24, 8, 28], [-24, -12, 22], [24, -12, 22]]) { cyl(3.6, 4, h, ice, fixed, P.x + dx, y + h / 2, vz + dz, 8); cone(4.2, 10, iceDeep, fixed, P.x + dx, y + h + 5, vz + dz, 8); addCollider(P.x + dx, vz + dz, 4.4); }
    cone(9, 20, iceDk, fixed, P.x, y + 31, vz - 2, 6); cone(4, 12, ice, fixed, P.x, y + 46, vz - 2, 6);
    for (let k = 0; k < 6; k++) { const wx = P.x - 15 + k * 6; box(2, 4, 0.3, matP(0xe8ffff), fixed, wx, y + 11, vz + 11.2); }
    box(10, 12, 0.8, iceDeep, fixed, P.x, y + 6, vz + 11.2); box(10.4, 0.8, 1, snow, fixed, P.x, y + 12.2, vz + 11.2);
    sign(fixed, "Norgul's Ice Palace", 10, 1.6, P.x, y + 14.5, vz + 12.2, '#0a1a3a', '#aaf0ff', '#3a8ad0');
    addRectCollider(P.x, vz, 46, 24, 0, 1.5); buildings++;
    for (const [dx, dz] of [[-14, 14], [14, 14], [0, 22]]) lantern(P.x + dx, P.z + dz, 1.4);
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28, x = P.x + Math.cos(a) * 26, z = P.z + Math.sin(a) * 18 + 4; if (z < vz + 16) continue; iceSpike(x, z, 1.4); }
    waveFlag(group, 3, 2, 0x3a8ad0, P.x, y + 56, vz - 2); cyl(0.2, 0.25, 8, stoneDk, fixed, P.x, y + 52, vz - 2, 5);
  }

  // ---------- glowing quest things (gold rings mark the places to walk into) ----------
  SIDE.nstars.forEach((p) => { const y = gy(p.x, p.z); cyl(0.4, 0.5, 1.2, stoneDk, fixed, p.x, y + 0.6, p.z, 6); const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.9, 0), new THREE.MeshBasicMaterial({ color: 0xaaf0ff })); s.position.set(p.x, y + 2.2, p.z); s.userData.keep = true; group.add(s); animated.push((t) => { s.rotation.y = t; }); glowRing(group, p.x, p.z, 0xffd23a, 1.5); });
  SIDE.sleds.forEach((p, i) => { sled(p.x, p.z, i, i % 2 ? blue : red); glowRing(group, p.x, p.z, 0xffd23a, 2.2); });
  SIDE.nlogs.forEach((p, i) => { const y = gy(p.x, p.z); for (let k = 0; k < 3; k++) { const l = cyl(0.3, 0.3, 2.4, wood, fixed, p.x, y + 0.3 + (k === 2 ? 0.55 : 0), p.z + (k % 2 ? 0.6 : -0.6) * (k === 2 ? 0 : 1), 6); l.rotation.z = Math.PI / 2; l.rotation.y = i; } glowRing(group, p.x, p.z, 0xffd23a, 1.4); });
  SIDE.holes.forEach((p) => { const y = gy(p.x, p.z); cyl(1.2, 1.2, 0.08, iceDeep, fixed, p.x, y + 0.08, p.z, 10); glowRing(group, p.x, p.z, 0x7ad0ff, 1.7); });
  SIDE.nlanterns.forEach((p) => { lantern(p.x, p.z, 1.3); glowRing(group, p.x, p.z, 0xffd23a, 1.4); });
  SIDE.mittens.forEach((p, i) => { const y = gy(p.x, p.z); box(0.9, 0.3, 1.2, i % 2 ? red : blue, fixed, p.x, y + 0.25, p.z, i); at(new THREE.Mesh(new THREE.SphereGeometry(0.35, 6, 5), i % 2 ? red : blue), fixed, p.x + 0.6, y + 0.35, p.z); glowRing(group, p.x, p.z, 0xffd23a, 1.2); });
  SIDE.pups.forEach((p) => { const y = gy(p.x, p.z); at(new THREE.Mesh(new THREE.SphereGeometry(0.8, 8, 6), white), fixed, p.x, y + 0.7, p.z).scale.set(1.5, 0.9, 1); at(new THREE.Mesh(new THREE.SphereGeometry(0.45, 6, 5), white), fixed, p.x + 1, y + 0.9, p.z); for (const dz of [-0.2, 0.2]) at(new THREE.Mesh(new THREE.SphereGeometry(0.07, 4, 3), black), fixed, p.x + 1.4, y + 1.05, p.z + dz); glowRing(group, p.x, p.z, 0x7aff8a, 1.3); });

  // ---------- signposts ----------
  const post = (x: number, z: number, text: string) => { cyl(0.15, 0.18, 3.2, woodDk, fixed, x, gy(x, z) + 1.6, z, 5); sign(fixed, text, 4.8, 0.9, x, gy(x, z) + 3.4, z, '#1a3a6a', '#f4faff', '#7ad0ff'); };
  post(TOWN_N.x + 6, TOWN_N.z - 46, 'Ice Palace  >'); post(C.x - 62, C.z + 20, 'Snow Fields  <'); post(C.x + 62, C.z + 28, 'Lake  >'); post(PORTAL_N.x + 5, PORTAL_N.z - 4, 'Home  <');

  // ---------- the glowing ring that leads home ----------
  const portal = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(3, 0.35, 10, 36), new THREE.MeshBasicMaterial({ color: 0xffd23a }));
  const film = new THREE.Mesh(new THREE.CircleGeometry(2.8, 32), new THREE.MeshBasicMaterial({ color: 0xfff3b0, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false }));
  portal.add(ring, film); portal.position.set(PORTAL_N.x, gy(PORTAL_N.x, PORTAL_N.z) + 3.4, PORTAL_N.z); group.add(portal);
  sign(fixed, 'Way home', 5, 1, PORTAL_N.x, gy(PORTAL_N.x, PORTAL_N.z) + 7.4, PORTAL_N.z, '#2a2a22', '#ffe27a', '#e0b030');
  animated.push((t) => { portal.rotation.y = t * 0.8; ring.rotation.z = t; film.scale.setScalar(1 + Math.sin(t * 3) * 0.05); });

  paintVertexColors(fixed);
  group.add(mergeStatic(fixed));
  registerAnimation((t) => { if (group.visible) animated.forEach((f) => f(t)); });
  scene.add(group);
  addLandDetail(group, 'N');
  return { group, update: () => {}, counts: { buildings, trees, towers } };
}

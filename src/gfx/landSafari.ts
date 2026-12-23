import { addLandDetail } from './groundDetail';
import * as THREE from 'three';
import { LAND_S_CENTER as C } from '../world/lands';
import { KRAAL_S, BAOBAB_S, GATE_S, PLAINS_S, LAKE_S, LAND_S_RADIUS, PORTAL_S, ROAD_S, TOWN_S, ROCK_S, heightS } from '../world/landSafari';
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

/** Ground colours: golden-yellow grass with paler and greener patches, red-brown earth in the village, a pink-white salt lake, orange rock, dusty tracks. */
function groundColor(x: number, z: number): number[] {
  const d = dist(x, z, C);
  let c = rgb(0xc8b058);
  c = mix(c, rgb(0xa8a848), 0.5 + 0.5 * Math.sin(x * 0.07 + Math.sin(z * 0.06) * 2.4));
  c = mix(c, rgb(0xb07a48), (1 - smooth(TOWN_S.r * 0.6, TOWN_S.r * 1.1, dist(x, z, TOWN_S))) * 0.6);
  c = mix(c, rgb(0xd4c070), (1 - smooth(PLAINS_S.r * 0.5, PLAINS_S.r * 1.1, dist(x, z, PLAINS_S))) * 0.5);
  c = mix(c, rgb(0xe8d8d0), (1 - smooth(10, 30, dist(x, z, { x: LAKE_S.x + 14, z: LAKE_S.z + 4 }))) * 0.85);
  c = mix(c, rgb(0xb8703a), (1 - smooth(ROCK_S.r * 0.3, ROCK_S.r * 1.0, dist(x, z, ROCK_S))) * 0.6);
  c = mix(c, rgb(0x8a9a48), (1 - smooth(BAOBAB_S.r * 0.5, BAOBAB_S.r * 1.1, dist(x, z, BAOBAB_S))) * 0.6);
  c = mix(c, rgb(0xa88848), (1 - smooth(GATE_S.r * 0.4, GATE_S.r * 0.8, dist(x, z, GATE_S))) * 0.6);
  c = mix(c, rgb(0x9a6a40), (1 - smooth(KRAAL_S.r * 0.4, KRAAL_S.r * 1.2, dist(x, z, KRAAL_S))) * 0.8);
  if (Math.abs(x - C.x) < 5 && z < C.z + 60 && z > C.z - 235) c = mix(c, rgb(0xb08a50), 0.6 * (1 - smooth(2.5, 5, Math.abs(x - C.x))));        // the dusty Safari Trail
  if (d > LAND_S_RADIUS - 20) c = mix(c, rgb(0xa89048), smooth(LAND_S_RADIUS - 20, LAND_S_RADIUS + 40, d));
  return c;
}

function buildTerrain(): THREE.Mesh {
  const size = 820, seg = 164;
  const g = new THREE.PlaneGeometry(size, size, seg, seg).rotateX(-Math.PI / 2).translate(C.x, 0, C.z);
  const pos = g.getAttribute('position'), cols = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    pos.setY(i, heightS(x, z));
    const c = groundColor(x, z);
    cols[i * 3] = c[0]; cols[i * 3 + 1] = c[1]; cols[i * 3 + 2] = c[2];
  }
  g.setAttribute('color', new THREE.BufferAttribute(cols, 3)); g.computeVertexNormals();
  return new THREE.Mesh(g, new THREE.MeshToonMaterial({ vertexColors: true }));
}

export interface LandS { group: THREE.Group; update: (t: number) => void; counts: { buildings: number; trees: number; towers: number } }

const gy = (x: number, z: number) => heightS(x, z);
const glowRing = (parent: THREE.Object3D, x: number, z: number, color = 0xffd23a, r = 0.9) => {
  const m = new THREE.Mesh(new THREE.TorusGeometry(r, 0.07, 5, 18), new THREE.MeshBasicMaterial({ color })); m.rotation.x = Math.PI / 2; m.position.set(x, gy(x, z) + 0.25, z); m.userData.keep = true; parent.add(m); return m;
};

export function buildLandS(scene: THREE.Scene): LandS {
  const group = new THREE.Group();
  group.add(buildTerrain());
  const fixed = new THREE.Group();
  const rng = new Rng(13300);
  const bark = matP(0x7a5a38), barkDk = matP(0x4a3220), acaciaG = matP(0x5a9a3a), acaciaDk = matP(0x3f7a2c), baobabB = matP(0x9a7a5a), thatch = matP(0xd8b858), thatchDk = matP(0xa88838), mudW = matP(0xc88a5a), woodDk = matP(0x5a3a20), woodC = matP(0xa87a3a),
    rock = matP(0xb8703a), rockDk = matP(0x8a4a22), rockLt = matP(0xd8924a), stone = matP(0x9a9488), red = matP(0xc83a2a), yellow = matP(0xf0c030), blue = matP(0x2a6ad0), orange = matP(0xe8862a), green = matP(0x3a9a3a), white = matP(0xffffff), black = matP(0x1a1a20),
    cream = matP(0xf4ecd0), gold = matP(0xf0c030), giraffeY = matP(0xe8b848), giraffeBr = matP(0x8a5a22), zebraW = matP(0xf4f4f4), elephantG = matP(0x8a8a94), flamingo = matP(0xf070a8), water = matP(0x8ad0d8), pinkWhite = matP(0xe8d0d0);
  let buildings = 0, trees = 0, towers = 0;
  const animated: ((t: number) => void)[] = [];

  // ---------- drifting golden dust: one Points object ----------
  {
    const n = 200, pos = new Float32Array(n * 3), seed = new Float32Array(n);
    for (let i = 0; i < n; i++) { seed[i] = rng.range(0, 1); pos[i * 3] = C.x + rng.range(-160, 160); pos[i * 3 + 1] = rng.range(1, 16); pos[i * 3 + 2] = C.z + rng.range(-100, 200); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const dust = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xf8e0a0, size: 3, sizeAttenuation: false })); dust.userData.keep = true; dust.frustumCulled = false; group.add(dust);
    animated.push((t) => { const a = g.getAttribute('position') as THREE.BufferAttribute; for (let i = 0; i < 200; i++) { a.setX(i, C.x - 160 + (((pos[i * 3] - C.x + 160) + t * (3 + seed[i] * 3)) % 320 + 320) % 320); a.setY(i, pos[i * 3 + 1] + Math.sin(t * 0.8 + i) * 0.8); } a.needsUpdate = true; });
  }

  // ---------- helpers ----------
  const acacia = (x: number, z: number, s = 1) => {                                                 // the flat umbrella tree of the savanna
    const y = gy(x, z), lean = ((x * 5 + z * 3) % 10) / 10 - 0.5;
    cyl(0.35 * s, 0.5 * s, 4 * s, bark, fixed, x, y + 2 * s, z, 6); cyl(0.2 * s, 0.3 * s, 2.4 * s, bark, fixed, x + lean * s, y + 4.9 * s, z, 5).rotation.z = lean;
    at(new THREE.Mesh(new THREE.SphereGeometry(3.4 * s, 9, 5), acaciaG), fixed, x + lean * 2 * s, y + 6.2 * s, z).scale.set(1.5, 0.32, 1.3);
    at(new THREE.Mesh(new THREE.SphereGeometry(2.2 * s, 8, 4), acaciaDk), fixed, x + lean * 2 * s + 1.6 * s, y + 5.7 * s, z + 0.8 * s).scale.set(1.4, 0.3, 1.2);
    addCollider(x, z, 0.6 * s); trees++;
  };
  const baobab = (x: number, z: number, s = 1) => {                                                 // a huge fat tree with a small tangled crown
    const y = gy(x, z);
    cyl(2.2 * s, 3 * s, 9 * s, baobabB, fixed, x, y + 4.5 * s, z, 9);
    for (let k = 0; k < 5; k++) { const a = k * 1.26; cyl(0.3 * s, 0.5 * s, 4 * s, bark, fixed, x + Math.cos(a) * 1.4 * s, y + 10.5 * s, z + Math.sin(a) * 1.4 * s, 5).rotation.set(Math.sin(a) * 0.8, 0, -Math.cos(a) * 0.8); }
    at(new THREE.Mesh(new THREE.SphereGeometry(3.4 * s, 8, 5), acaciaG), fixed, x, y + 12.8 * s, z).scale.set(1.3, 0.5, 1.3);
    addCollider(x, z, 2.8 * s); trees++;
  };
  const hut = (x: number, z: number, s = 1) => {                                                    // a round mud hut with a pointed grass roof
    const y = gy(x, z);
    cyl(2.4 * s, 2.5 * s, 2.4 * s, mudW, fixed, x, y + 1.2 * s, z, 10); cone(3.4 * s, 2.8 * s, thatch, fixed, x, y + 3.8 * s, z, 10); box(1 * s, 1.7 * s, 0.12, woodDk, fixed, x, y + 0.9 * s, z + 2.45 * s);
    for (let k = 0; k < 8; k++) { const a = k / 8 * 6.28; box(0.3 * s, 0.9 * s, 0.1, k % 2 ? red : yellow, fixed, x + Math.cos(a) * 2.5 * s, y + 1.8 * s, z + Math.sin(a) * 2.5 * s, -a); }
    addCollider(x, z, 3.1 * s); buildings++;
  };
  const giraffe = (x: number, z: number, ry = 0, s = 1) => {
    const y = gy(x, z), fx = Math.sin(ry), fz = Math.cos(ry);
    box(2.4 * s, 1.5 * s, 1.1 * s, giraffeY, fixed, x, y + 3.2 * s, z, ry); for (const [dx, dz] of [[-0.8, -0.35], [0.8, -0.35], [-0.8, 0.35], [0.8, 0.35]]) cyl(0.16 * s, 0.16 * s, 3 * s, giraffeY, fixed, x + (Math.cos(ry) * dx + Math.sin(ry) * dz) * s, y + 1.5 * s, z + (-Math.sin(ry) * dx + Math.cos(ry) * dz) * s, 4);
    cyl(0.28 * s, 0.38 * s, 3.2 * s, giraffeY, fixed, x + fx * 1.1 * s, y + 5.4 * s, z + fz * 1.1 * s, 5); box(0.8 * s, 0.5 * s, 1.1 * s, giraffeY, fixed, x + fx * 1.5 * s, y + 7.2 * s, z + fz * 1.5 * s, ry);
    for (let k = 0; k < 4; k++) box(0.5 * s, 0.5 * s, 0.1, giraffeBr, fixed, x + (k - 1.5) * 0.45 * s * Math.cos(ry), y + 3.5 * s, z + (k - 1.5) * 0.45 * s * -Math.sin(ry) + 0.6 * s, ry);
    addCollider(x, z, 1.3 * s);
  };
  const zebra = (x: number, z: number, ry = 0, s = 1) => {
    const y = gy(x, z), fx = Math.sin(ry), fz = Math.cos(ry);
    box(2 * s, 1.1 * s, 0.9 * s, zebraW, fixed, x, y + 1.6 * s, z, ry); for (let k = 0; k < 5; k++) box(0.18 * s, 1.15 * s, 0.95 * s, black, fixed, x + (k - 2) * 0.38 * s * Math.cos(ry), y + 1.6 * s, z + (k - 2) * 0.38 * s * -Math.sin(ry), ry);
    for (const [dx, dz] of [[-0.7, -0.3], [0.7, -0.3], [-0.7, 0.3], [0.7, 0.3]]) cyl(0.12 * s, 0.12 * s, 1.2 * s, black, fixed, x + (Math.cos(ry) * dx + Math.sin(ry) * dz) * s, y + 0.6 * s, z + (-Math.sin(ry) * dx + Math.cos(ry) * dz) * s, 4);
    box(0.6 * s, 0.6 * s, 0.6 * s, zebraW, fixed, x + fx * 1.3 * s, y + 2.4 * s, z + fz * 1.3 * s, ry); addCollider(x, z, 1.1 * s);
  };
  const elephant = (x: number, z: number, ry = 0, s = 1) => {
    const y = gy(x, z), fx = Math.sin(ry), fz = Math.cos(ry);
    at(new THREE.Mesh(new THREE.SphereGeometry(1.8 * s, 8, 6), elephantG), fixed, x, y + 2.6 * s, z).scale.set(1.3, 1, 1); for (const [dx, dz] of [[-1, -0.8], [1, -0.8], [-1, 0.8], [1, 0.8]]) cyl(0.5 * s, 0.55 * s, 1.8 * s, elephantG, fixed, x + (Math.cos(ry) * dx + Math.sin(ry) * dz) * s, y + 0.9 * s, z + (-Math.sin(ry) * dx + Math.cos(ry) * dz) * s, 6);
    at(new THREE.Mesh(new THREE.SphereGeometry(1.1 * s, 7, 5), elephantG), fixed, x + fx * 2.4 * s, y + 3 * s, z + fz * 2.4 * s); cyl(0.25 * s, 0.2 * s, 2 * s, elephantG, fixed, x + fx * 3.2 * s, y + 2 * s, z + fz * 3.2 * s, 5);
    for (const sd of [-1, 1]) box(0.15 * s, 0.9 * s, 1.5 * s, elephantG, fixed, x + fx * 2.1 * s + Math.cos(ry) * sd * 1.2 * s, y + 3.1 * s, z + fz * 2.1 * s - Math.sin(ry) * sd * 1.2 * s, ry);
    addCollider(x, z, 2.2 * s);
  };
  const termite = (x: number, z: number, s = 1) => { cyl(0.6 * s, 1.3 * s, 2.6 * s, rockDk, fixed, x, gy(x, z) + 1.3 * s, z, 7); addCollider(x, z, 1.1 * s); };
  const boulder = (x: number, z: number, s = 1) => { at(new THREE.Mesh(new THREE.DodecahedronGeometry(1.6 * s, 0), rock), fixed, x, gy(x, z) + 0.9 * s, z); addCollider(x, z, 1.5 * s); };
  const fire = (x: number, z: number, s = 1) => {
    const y = gy(x, z); for (let k = 0; k < 6; k++) { const a = k / 6 * 6.28; at(new THREE.Mesh(new THREE.DodecahedronGeometry(0.35 * s, 0), stone), fixed, x + Math.cos(a) * 0.9 * s, y + 0.2, z + Math.sin(a) * 0.9 * s); }
    const f = cone(0.7 * s, 1.6 * s, new THREE.MeshBasicMaterial({ color: 0xff8a2a }), group, x, y + 0.9 * s, z, 7); f.userData.keep = true; flicker(f, x);
  };
  const torch = (x: number, z: number, s = 1) => {
    const y = gy(x, z); cyl(0.1 * s, 0.14 * s, 3 * s, woodDk, fixed, x, y + 1.5 * s, z, 5);
    const o = new THREE.Mesh(new THREE.ConeGeometry(0.35 * s, 0.9 * s, 6), new THREE.MeshBasicMaterial({ color: 0xff9a2a })); o.position.set(x, y + 3.3 * s, z); o.userData.keep = true; group.add(o); flicker(o, x);
  };
  const totem = (x: number, z: number, s = 1) => { const y = gy(x, z); cyl(0.4 * s, 0.5 * s, 5 * s, woodDk, fixed, x, y + 2.5 * s, z, 6); for (let k = 0; k < 3; k++) box(1.2 * s, 0.9 * s, 1.2 * s, [red, yellow, green][k], fixed, x, y + (1 + k * 1.4) * s, z); cone(0.8 * s, 1.2 * s, gold, fixed, x, y + 5.6 * s, z, 4); addCollider(x, z, 0.8 * s); };
  const clear = (x: number, z: number, pad = 10) => [TOWN_S, PLAINS_S, LAKE_S, ROCK_S, GATE_S, KRAAL_S].every((p) => dist(x, z, p) > p.r + pad - 12) && Math.abs(x - C.x) > 7;
  const isQuestSpot = (x: number, z: number, r = 5) => ([] as { x: number; z: number }[]).concat(SIDE.shorns, SIDE.sgourds, SIDE.sfruits, SIDE.sfeathers, SIDE.sfires, SIDE.sbeads, SIDE.sbabies).some((p) => dist(x, z, p) < r);

  // ---------- Serengo Village: round mud huts round a square, a market, a big fire, a totem pole ----------
  {
    const P = TOWN_S;
    for (let i = 0; i < 10; i++) {
      const a = i / 10 * Math.PI * 2 + 0.3, x = P.x + Math.cos(a) * 38, z = P.z + Math.sin(a) * 30;
      if (dist(x, z, SIDE.sana) < 14 || dist(x, z, SIDE.sefu) < 10 || dist(x, z, SIDE.siri) < 8 || dist(x, z, SIDE.sol) < 8 || dist(x, z, SIDE.sade) < 8) continue;
      hut(x, z, 0.95 + (i % 3) * 0.1);
    }
    sign(fixed, 'Serengo', 6.4, 1.1, P.x, gy(P.x, P.z - 40) + 7.4, P.z - 40, '#4a2a08', '#ffe8a0', '#e8a030');
    cyl(0.25, 0.3, 7, woodDk, fixed, P.x - 3.5, gy(P.x - 3.5, P.z - 40) + 3.5, P.z - 40, 6); cyl(0.25, 0.3, 7, woodDk, fixed, P.x + 3.5, gy(P.x + 3.5, P.z - 40) + 3.5, P.z - 40, 6);
    for (const [dx, dz, c] of [[-22, 10, red], [-8, 14, blue], [8, 14, yellow]] as [number, number, THREE.Material][]) {          // the market: three stalls with awnings
      const x = P.x + dx, z = P.z + dz, y = gy(x, z);
      box(4.2, 1, 2, woodC, fixed, x, y + 0.5, z); for (const s of [-1, 1]) cyl(0.12, 0.12, 2.8, woodDk, fixed, x + s * 1.9, y + 1.4, z - 0.8, 5);
      box(4.8, 0.15, 3, c, fixed, x, y + 2.9, z - 0.3).rotation.x = 0.2;
      for (let k = 0; k < 4; k++) at(new THREE.Mesh(new THREE.SphereGeometry(0.3, 5, 4), [orange, yellow, red, green][k]), fixed, x - 1.2 + k * 0.8, y + 1.2, z);
      addRectCollider(x, z, 4.4, 2.2, 0, 1.2);
    }
    sign(fixed, "Saba's shop", 4.4, 1, P.x - 22, gy(P.x - 22, P.z + 10) + 4.1, P.z + 10, '#4a2a08', '#ffe8a0', '#e8a030');
    fire(P.x + 6, P.z - 2, 1.4); addCollider(P.x + 6, P.z - 2, 1.5); totem(P.x + 18, P.z - 14, 1.3);
    acacia(P.x - 24, P.z + 26, 1.1); acacia(P.x + 24, P.z + 24, 1); termite(P.x + 28, P.z + 6, 1); zebra(P.x - 2, P.z + 30, 0.6, 0.9);
    waveFlag(group, 1.6, 3.4, 0xe8862a, P.x + 16, gy(P.x + 16, P.z - 20) + 9.6, P.z - 20); cyl(0.12, 0.14, 9, woodDk, fixed, P.x + 15.2, gy(P.x + 15.2, P.z - 20) + 4.5, P.z - 20, 5);
    for (const s of [-1, 1]) torch(P.x + s * 7, P.z - 36, 1.2);
    buildings++;
  }

  // ---------- Sunset Plains: open grass, acacia trees, grazing zebras and giraffes, termite mounds ----------
  {
    const P = PLAINS_S;
    for (let i = 0; i < 12; i++) { const a = rng.range(0, 6.28), r = rng.range(12, P.r + 16), x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r; if (isQuestSpot(x, z, 7) || dist(x, z, SIDE.sefu) < 8 || dist(x, z, SIDE.gourdGuard) < 8) continue; acacia(x, z, rng.range(0.9, 1.5)); }
    for (let i = 0; i < 5; i++) { const a = i * 1.3 + 0.4, r = rng.range(18, 44), x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r; if (isQuestSpot(x, z, 7) || dist(x, z, SIDE.gourdGuard) < 9) continue; if (i % 2) zebra(x, z, a, 1); else giraffe(x, z, a + 1, 1); }
    for (let i = 0; i < 4; i++) { const a = rng.range(0, 6.28), r = rng.range(8, 40), x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r; if (isQuestSpot(x, z, 6)) continue; termite(x, z, rng.range(0.9, 1.4)); }
    sign(fixed, 'Sunset Plains', 5.4, 0.9, P.x, gy(P.x, P.z + 34) + 4.5, P.z + 34, '#4a2a08', '#ffe8a0', '#e8a030');
  }

  // ---------- Salt Lake: a round pink-white lake with flamingos, reeds and a lookout hut ----------
  {
    const P = LAKE_S, px = P.x + 14, pz = P.z + 4, py = gy(px, pz);
    cyl(17, 17, 0.2, water, fixed, px, py + 2.45, pz, 28); cyl(19, 19, 0.15, pinkWhite, fixed, px, py + 2.38, pz, 28);
    for (let k = 0; k < 7; k++) { const a = k * 0.9 + 0.2, x = px + Math.cos(a) * 9, z = pz + Math.sin(a) * 9; cyl(0.06, 0.06, 1.6, flamingo, fixed, x, py + 3.3, z, 3); at(new THREE.Mesh(new THREE.SphereGeometry(0.5, 6, 5), flamingo), fixed, x, py + 4.3, z).scale.set(1, 0.9, 1.5); cyl(0.07, 0.07, 1.1, flamingo, fixed, x + 0.3, py + 4.9, z, 3); }
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28, x = px + Math.cos(a) * 18.5, z = pz + Math.sin(a) * 18.5; cyl(0.1, 0.1, 2.2, matP(0x7a9a3a), fixed, x, gy(x, z) + 1.1, z, 4); }
    hut(P.x - 30, P.z + 26, 0.9);
    for (let i = 0; i < 8; i++) { const a = rng.range(0, 6.28), r = rng.range(24, P.r + 20), x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r; if (dist(x, z, { x: px, z: pz }) < 24 || isQuestSpot(x, z, 6) || dist(x, z, SIDE.sidi) < 6 || dist(x, z, SIDE.featherGuard) < 6 || dist(x, z, { x: P.x - 30, z: P.z + 26 }) < 8) continue; acacia(x, z, rng.range(0.9, 1.2)); }
    sign(fixed, 'Salt Lake', 4.6, 0.9, P.x, gy(P.x, P.z + 34) + 4.5, P.z + 34, '#4a2a08', '#ffe8a0', '#e8a030');
  }

  // ---------- Sunrise Rock: a tall orange rock with a flat top and a stair path, fire bowls ----------
  {
    const P = ROCK_S, y = gy(P.x, P.z);
    for (let k = 0; k < 4; k++) box(34 - k * 6, 5, 20 - k * 3, k % 2 ? rockLt : rock, fixed, P.x, y + 2.5 + k * 5, P.z - 14 - k * 0.5);
    box(10, 1, 8, rockDk, fixed, P.x, y + 20.6, P.z - 16); addRectCollider(P.x, P.z - 14, 35, 21, 0, 1.4);
    for (let i = 0; i < 8; i++) boulder(P.x - 26 + i * 7.5, P.z + 2 + (i % 2) * 4, 0.9 + (i % 3) * 0.2);
    for (let i = 0; i < 10; i++) { const x = P.x - 6 + i * 0.5, z = P.z + 34 - i * 2.4; box(5, 0.4, 1.2, rockDk, fixed, x, gy(x, z) + 0.2, z, 0.1); }
    for (const s of [-1, 1]) torch(P.x + s * 6, P.z + 30, 1.2);
    sign(fixed, 'Sunrise Rock', 5.4, 0.9, P.x, y + 3.5, P.z + 28, '#4a2a08', '#ffe8a0', '#e8a030');
    for (let k = 0; k < 4; k++) { const a = k / 4 * 6.28 + 0.8, x = P.x + Math.cos(a) * 30, z = P.z + 8 + Math.sin(a) * 26; if (dist(x, z, SIDE.suri) < 7 || dist(x, z, SIDE.sunRockGuard) < 8 || z < P.z - 2) continue; acacia(x, z, 1.1); }
    elephant(P.x + 34, P.z + 14, -1.9, 1); buildings++;
  }

  // ---------- Baobab Grove: giant baobab trees, a picnic camp with a tent and logs ----------
  {
    const P = BAOBAB_S;
    for (let i = 0; i < 26; i++) {
      const a = rng.range(0, 6.28), r = Math.sqrt(rng.range(0.02, 1)) * (P.r + 25), x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r;
      if (isQuestSpot(x, z, 6) || dist(x, z, SIDE.sfruitGuard) < 10 || dist(x, z, SIDE.samir) < 10) continue;
      if (i % 3) baobab(x, z, rng.range(0.8, 1.2)); else acacia(x, z, rng.range(0.9, 1.3));
    }
    const hx = SIDE.samir.x - 8, hz = SIDE.samir.z - 6; cone(4.4, 4.4, matP(0xe8d8a8), fixed, hx, gy(hx, hz) + 2.2, hz, 4).rotation.y = Math.PI / 4; addCollider(hx, hz, 3.6); buildings++; fire(hx + 7, hz + 1, 1);
    sign(fixed, "Samir's camp", 4.6, 0.9, hx, gy(hx, hz) + 5.2, hz + 3.2, '#3a2a08', '#ffe8a0', '#e8a030');
  }

  // ---------- the Safari Trail: torches, acacias, giraffes, termite mounds ----------
  for (let k = 0; k < 16; k++) {
    const z = C.z + 28 - k * 15;
    for (const side of [-1, 1]) {
      const x = C.x + side * (9 + (k % 3) * 1.6);
      if (z < GATE_S.z + 8 && z > GATE_S.z - 8) continue;
      if (isQuestSpot(x, z, 4)) continue;
      if (k % 4 === 0) torch(C.x + side * 7, z, 1.2); else if (k % 4 === 2) acacia(x + side * 3, z, 1); else if (k % 2) termite(x, z, 1); else boulder(x, z, 0.8);
    }
  }
  for (let i = 0; i < 90; i++) {
    const a = rng.range(0, 6.28), r = rng.range(60, 300), x = C.x + Math.cos(a) * r, z = C.z + Math.sin(a) * r;
    if (!clear(x, z, 12) || dist(x, z, BAOBAB_S) < BAOBAB_S.r + 10 || dist(x, z, ROAD_S) < 20 || isQuestSpot(x, z, 5) || dist(x, z, LAKE_S) < LAKE_S.r + 14 || dist(x, z, PLAINS_S) < PLAINS_S.r + 10) continue;
    const m = i % 9; if (m < 3) acacia(x, z, rng.range(0.9, 1.4)); else if (m === 3) baobab(x, z, rng.range(0.8, 1.1)); else if (m === 4) giraffe(x, z, rng.range(0, 6), 1); else if (m === 5) zebra(x, z, rng.range(0, 6), 1); else if (m === 6) elephant(x, z, rng.range(0, 6), 0.9); else if (m === 7) termite(x, z, 1.1); else boulder(x, z, rng.range(0.8, 1.3));
  }

  // ---------- the Spear Gate: two carved posts topped with spearheads joined by a thatched lintel ----------
  {
    const P = GATE_S, gz = P.z - 4, y = gy(P.x, gz);
    for (const s of [-1, 1]) {
      const x = P.x + s * 11; cyl(2, 2.6, 18, woodDk, fixed, x, gy(x, gz) + 9, gz, 7); for (let k = 0; k < 4; k++) box(3.4, 1.4, 3.4, [red, yellow, green, blue][k], fixed, x, gy(x, gz) + 3 + k * 4, gz); cone(1.8, 3.6, gold, fixed, x, gy(x, gz) + 19.8, gz, 4); addCollider(x, gz, 2.9); torch(P.x + s * 7, gz + 5, 1.4);
      for (let i = 0; i < 6; i++) { const wx = P.x + s * (18 + i * 8), wz = gz + Math.sin(i) * 1.5; for (let q = 0; q < 6; q++) { cyl(0.3, 0.4, 5 + (q % 2), woodC, fixed, wx - 3 + q * 1.2, gy(wx, wz) + 2.7, wz, 5); } addRectCollider(wx, wz, 8, 1.2, 0, 1); }
    }
    box(24, 1.6, 3, thatch, fixed, P.x, y + 17, gz); box(22, 0.8, 3.4, thatchDk, fixed, P.x, y + 18.4, gz);
    sign(fixed, 'Spear Gate', 6, 1.2, P.x, y + 16, gz + 1.9, '#3a1a04', '#ffe8a0', '#e8a030');
    waveFlag(group, 2.6, 1.6, 0xe8862a, SIDE.sGate.x + 1.4, gy(SIDE.sGate.x, SIDE.sGate.z) + 7.2, SIDE.sGate.z);
    cyl(0.12, 0.14, 7.6, woodDk, fixed, SIDE.sGate.x, gy(SIDE.sGate.x, SIDE.sGate.z) + 3.8, SIDE.sGate.z, 5);
    glowRing(group, SIDE.sGate.x, SIDE.sGate.z, 0xffd23a, 1.6);
    buildings++;
  }

  // ---------- Sabu's Kraal: a big round fort of sharp wooden stakes with a great hut, totems and fires ----------
  {
    const P = KRAAL_S, y = gy(P.x, P.z), vz = P.z - 40;
    for (let i = 0; i < 26; i++) { const a = i / 26 * 6.28, x = P.x + Math.cos(a) * 22, z = vz + Math.sin(a) * 17; if (z > vz + 12 && Math.abs(x - P.x) < 6) continue; cyl(0.5, 0.6, 7 + (i % 3), woodC, fixed, x, gy(x, z) + 3.8, z, 5); cone(0.55, 1.4, woodDk, fixed, x, gy(x, z) + 8.5 + (i % 3), z, 5); addCollider(x, z, 1.1); }
    cyl(8, 8.5, 6, mudW, fixed, P.x, y + 3, vz, 14); cone(11, 9, thatch, fixed, P.x, y + 10.5, vz, 14);
    for (let k = 0; k < 10; k++) { const a = k / 10 * 6.28; box(0.8, 3, 0.2, k % 2 ? red : yellow, fixed, P.x + Math.cos(a) * 8.6, y + 3, vz + Math.sin(a) * 8.6, -a); }
    box(4, 5.5, 0.6, woodDk, fixed, P.x, y + 2.8, vz + 8.4); addCollider(P.x, vz, 9.4);
    for (const s of [-1, 1]) totem(P.x + s * 14, vz + 14, 1.6);
    sign(fixed, "Sabu's Kraal", 8.4, 1.6, P.x, y + 10.5, vz + 16.5, '#2a1204', '#ffe8a0', '#e8a030');
    towers++; buildings++;
    for (const [dx, dz] of [[-14, 14], [14, 14], [0, 22]]) fire(P.x + dx, P.z + dz, 1.1);
    for (let i = 0; i < 4; i++) { const a = i / 4 * 6.28 + 0.4, x = P.x + Math.cos(a) * 32, z = P.z + Math.sin(a) * 16 + 6; if (z < vz + 24) continue; boulder(x, z, 1.4); }
    waveFlag(group, 3, 2, 0xe8862a, P.x, y + 22, vz); cyl(0.2, 0.25, 8, woodDk, fixed, P.x, y + 18, vz, 5);
  }

  // ---------- glowing quest things (gold rings mark the places to walk into) ----------
  SIDE.shorns.forEach((p) => { const y = gy(p.x, p.z); cyl(0.5, 0.7, 1.2, rockDk, fixed, p.x, y + 0.6, p.z, 6); const s = new THREE.Mesh(new THREE.ConeGeometry(0.6, 2, 6), new THREE.MeshBasicMaterial({ color: 0xffd23a })); s.position.set(p.x, y + 2.2, p.z); s.rotation.z = 0.5; s.userData.keep = true; group.add(s); animated.push((t) => { s.rotation.y = t; }); glowRing(group, p.x, p.z, 0xffd23a, 1.5); });
  SIDE.sgourds.forEach((p) => { const y = gy(p.x, p.z); at(new THREE.Mesh(new THREE.SphereGeometry(0.8, 8, 6), matP(0x9a6a2a)), fixed, p.x, y + 0.8, p.z); at(new THREE.Mesh(new THREE.SphereGeometry(0.45, 7, 5), matP(0x9a6a2a)), fixed, p.x, y + 1.8, p.z); cyl(0.12, 0.12, 0.5, woodDk, fixed, p.x, y + 2.3, p.z, 4); glowRing(group, p.x, p.z, 0xffd23a, 1.4); });
  SIDE.sfruits.forEach((p) => { const y = gy(p.x, p.z); at(new THREE.Mesh(new THREE.SphereGeometry(0.6, 7, 5), matP(0xb89a5a)), fixed, p.x, y + 0.6, p.z).scale.set(1, 1.3, 1); cyl(0.08, 0.08, 0.5, woodDk, fixed, p.x, y + 1.6, p.z, 4); glowRing(group, p.x, p.z, 0xffd23a, 1.3); });
  SIDE.sfeathers.forEach((p) => { const y = gy(p.x, p.z); cyl(0.05, 0.05, 2, cream, fixed, p.x, y + 1, p.z, 3); at(new THREE.Mesh(new THREE.SphereGeometry(0.6, 6, 5), flamingo), fixed, p.x, y + 2.2, p.z).scale.set(0.5, 1.4, 0.2); glowRing(group, p.x, p.z, 0x7ad0ff, 1.5); });
  SIDE.sfires.forEach((p) => { cyl(0.6, 0.8, 0.8, stone, fixed, p.x, gy(p.x, p.z) + 0.4, p.z, 8); torch(p.x, p.z, 1.3); glowRing(group, p.x, p.z, 0xffd23a, 1.4); });
  SIDE.sbeads.forEach((p) => { const y = gy(p.x, p.z); for (let k = 0; k < 8; k++) { const a = k / 8 * 6.28; at(new THREE.Mesh(new THREE.SphereGeometry(0.16, 4, 3), [red, yellow, blue, green][k % 4]), fixed, p.x + Math.cos(a) * 0.6, y + 0.2, p.z + Math.sin(a) * 0.6); } glowRing(group, p.x, p.z, 0xffd23a, 1.2); });
  SIDE.sbabies.forEach((p) => { const y = gy(p.x, p.z); box(1.2, 0.8, 0.6, giraffeY, fixed, p.x, y + 1.1, p.z); for (const [dx, dz] of [[-0.4, -0.2], [0.4, -0.2], [-0.4, 0.2], [0.4, 0.2]]) cyl(0.08, 0.08, 0.9, giraffeY, fixed, p.x + dx, y + 0.45, p.z + dz, 4); cyl(0.14, 0.2, 1.3, giraffeY, fixed, p.x + 0.7, y + 1.8, p.z, 5); box(0.4, 0.3, 0.5, giraffeY, fixed, p.x + 0.8, y + 2.5, p.z); glowRing(group, p.x, p.z, 0x7aff8a, 1.3); });

  // ---------- signposts ----------
  const post = (x: number, z: number, text: string) => { cyl(0.15, 0.18, 3.2, woodDk, fixed, x, gy(x, z) + 1.6, z, 5); sign(fixed, text, 4.8, 0.9, x, gy(x, z) + 3.4, z, '#4a2a08', '#ffe8a0', '#e8a030'); };
  post(TOWN_S.x + 6, TOWN_S.z - 46, "Sabu's Kraal  >"); post(C.x - 62, C.z + 20, 'Plains  <'); post(C.x + 62, C.z + 28, 'Salt Lake  >'); post(PORTAL_S.x + 5, PORTAL_S.z - 4, 'Home  <');

  // ---------- the glowing ring that leads home ----------
  const portal = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(3, 0.35, 10, 36), new THREE.MeshBasicMaterial({ color: 0xffd23a }));
  const film = new THREE.Mesh(new THREE.CircleGeometry(2.8, 32), new THREE.MeshBasicMaterial({ color: 0xfff3b0, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false }));
  portal.add(ring, film); portal.position.set(PORTAL_S.x, gy(PORTAL_S.x, PORTAL_S.z) + 3.4, PORTAL_S.z); group.add(portal);
  sign(fixed, 'Way home', 5, 1, PORTAL_S.x, gy(PORTAL_S.x, PORTAL_S.z) + 7.4, PORTAL_S.z, '#2a2a22', '#ffe27a', '#e0b030');
  animated.push((t) => { portal.rotation.y = t * 0.8; ring.rotation.z = t; film.scale.setScalar(1 + Math.sin(t * 3) * 0.05); });

  paintVertexColors(fixed);
  group.add(mergeStatic(fixed));
  registerAnimation((t) => { if (group.visible) animated.forEach((f) => f(t)); });
  scene.add(group);
  addLandDetail(group, 'S');
  return { group, update: () => {}, counts: { buildings, trees, towers } };
}

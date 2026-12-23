import { addLandDetail } from './groundDetail';
import * as THREE from 'three';
import { LAND_W_CENTER as C } from '../world/lands';
import { TOWER_W, WOOD_W, GATE_W, GARDEN_W, LAKE_W, LAND_W_RADIUS, PORTAL_W, ROAD_W, TOWN_W, HILL_W, heightW } from '../world/landW';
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

/** Ground colours: soft purple-green grass with starry patches, lavender in the village, a pink garden, a deep blue lake, a pale violet hill, dark willow floor, a black-violet floor round the Tower. */
function groundColor(x: number, z: number): number[] {
  const d = dist(x, z, C);
  let c = rgb(0x5a7a5a);
  c = mix(c, rgb(0x6a6a9a), 0.5 + 0.5 * Math.sin(x * 0.08 + Math.sin(z * 0.06) * 2.4));
  c = mix(c, rgb(0x9a86c8), (1 - smooth(TOWN_W.r * 0.6, TOWN_W.r * 1.1, dist(x, z, TOWN_W))) * 0.7);
  c = mix(c, rgb(0xc88ac0), (1 - smooth(GARDEN_W.r * 0.5, GARDEN_W.r * 1.1, dist(x, z, GARDEN_W))) * 0.5);
  c = mix(c, rgb(0x2a3a8a), (1 - smooth(10, 30, dist(x, z, { x: LAKE_W.x + 14, z: LAKE_W.z + 4 }))) * 0.9);
  c = mix(c, rgb(0xb0a0e0), (1 - smooth(HILL_W.r * 0.3, HILL_W.r * 1.0, dist(x, z, HILL_W))) * 0.6);
  c = mix(c, rgb(0x3a4a4a), (1 - smooth(WOOD_W.r * 0.5, WOOD_W.r * 1.1, dist(x, z, WOOD_W))) * 0.6);
  c = mix(c, rgb(0x8a86a0), (1 - smooth(GATE_W.r * 0.4, GATE_W.r * 0.8, dist(x, z, GATE_W))) * 0.6);
  c = mix(c, rgb(0x2a1a4a), (1 - smooth(TOWER_W.r * 0.4, TOWER_W.r * 1.2, dist(x, z, TOWER_W))) * 0.8);
  if (Math.abs(x - C.x) < 5 && z < C.z + 60 && z > C.z - 235) c = mix(c, rgb(0x8a7aa8), 0.6 * (1 - smooth(2.5, 5, Math.abs(x - C.x))));        // the Wand Road
  if (d > LAND_W_RADIUS - 20) c = mix(c, rgb(0x2a2a4a), smooth(LAND_W_RADIUS - 20, LAND_W_RADIUS + 40, d));
  return c;
}

function buildTerrain(): THREE.Mesh {
  const size = 820, seg = 164;
  const g = new THREE.PlaneGeometry(size, size, seg, seg).rotateX(-Math.PI / 2).translate(C.x, 0, C.z);
  const pos = g.getAttribute('position'), cols = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    pos.setY(i, heightW(x, z));
    const c = groundColor(x, z);
    cols[i * 3] = c[0]; cols[i * 3 + 1] = c[1]; cols[i * 3 + 2] = c[2];
  }
  g.setAttribute('color', new THREE.BufferAttribute(cols, 3)); g.computeVertexNormals();
  return new THREE.Mesh(g, new THREE.MeshToonMaterial({ vertexColors: true }));
}

export interface LandW { group: THREE.Group; update: (t: number) => void; counts: { buildings: number; trees: number; towers: number } }

const gy = (x: number, z: number) => heightW(x, z);
const glowRing = (parent: THREE.Object3D, x: number, z: number, color = 0xffd23a, r = 0.9) => {
  const m = new THREE.Mesh(new THREE.TorusGeometry(r, 0.07, 5, 18), new THREE.MeshBasicMaterial({ color })); m.rotation.x = Math.PI / 2; m.position.set(x, gy(x, z) + 0.25, z); m.userData.keep = true; parent.add(m); return m;
};

export function buildLandW(scene: THREE.Scene): LandW {
  const group = new THREE.Group();
  group.add(buildTerrain());
  const fixed = new THREE.Group();
  const rng = new Rng(21700);
  const stone = matP(0xa0a0b8), stoneDk = matP(0x6a6a88), wall = matP(0xd8d0f0), purple = matP(0x7a4ac8), purpleDk = matP(0x4a2a8a), blue = matP(0x3a5ac8), teal = matP(0x2a9a9a), pinkM = matP(0xd860b0), gold = matP(0xf0c030), woodDk = matP(0x5a3a20), wood = matP(0x8a6a3a), black = matP(0x2a2a34), cream = matP(0xf0e8ff), willow = matP(0x4a8a6a), willowLt = matP(0x6aaa7a), red = matP(0xd83a4a), iron = matP(0x5a5a68);
  const glow = (c: number) => new THREE.MeshBasicMaterial({ color: c });
  const gpurple = glow(0xc080ff), gpink = glow(0xff80e0), gcy = glow(0x80e0ff), gyel = glow(0xffe880), ggr = glow(0x80ffa0);
  const gl = [gpurple, gpink, gcy, gyel, ggr];
  const robes = [purple, blue, teal, pinkM, purpleDk];
  let buildings = 0, trees = 0, towers = 0;
  const animated: ((t: number) => void)[] = [];
  const spots: { x: number; z: number }[] = [];
  for (const k of ['wstars', 'wtoads', 'wbooks', 'wbrooms', 'wwands', 'wcats', 'wballs']) spots.push(...((SIDE as any)[k] as { x: number; z: number }[]));
  for (const k of ['wGate', 'wTownGuard', 'wonderGuard', 'wTower', 'toadGuard', 'bookGuard', 'broomGuard', 'blackcatGuard', 'ballGuard', 'wilbur', 'winnie', 'wesley', 'wallace', 'wilma', 'wyatt']) spots.push((SIDE as any)[k]);
  const free = (x: number, z: number, r = 6) => !spots.some((p) => dist(x, z, p) < r) && Math.abs(x - C.x) > 6;

  // ---------- floating sparkles: one Points object ----------
  {
    const n = 220, pos = new Float32Array(n * 3), seed = new Float32Array(n);
    for (let i = 0; i < n; i++) { seed[i] = rng.range(0, 1); pos[i * 3] = C.x + rng.range(-160, 160); pos[i * 3 + 1] = rng.range(0, 30); pos[i * 3 + 2] = C.z + rng.range(-100, 200); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const sp = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xe8d0ff, size: 4, sizeAttenuation: false, transparent: true, opacity: 0.9 })); sp.userData.keep = true; sp.frustumCulled = false; group.add(sp);
    animated.push((t) => { const a = g.getAttribute('position') as THREE.BufferAttribute; for (let i = 0; i < 220; i++) { a.setY(i, ((pos[i * 3 + 1] + t * (0.5 + seed[i])) % 30 + 30) % 30); a.setX(i, pos[i * 3] + Math.sin(t * 0.7 + i) * 3); } a.needsUpdate = true; });
  }

  // ---------- helpers ----------
  const torch = (x: number, z: number, s = 1) => {
    const y = gy(x, z); cyl(0.1 * s, 0.14 * s, 3 * s, woodDk, fixed, x, y + 1.5 * s, z, 5);
    const o = new THREE.Mesh(new THREE.SphereGeometry(0.4 * s, 8, 6), new THREE.MeshBasicMaterial({ color: 0xc8a0ff })); o.position.set(x, y + 3.3 * s, z); o.userData.keep = true; group.add(o); flicker(o, x);
  };
  const flagpole = (x: number, z: number, c: number) => { cyl(0.12, 0.14, 9, woodDk, fixed, x, gy(x, z) + 4.5, z, 5); waveFlag(group, 1.6, 3.4, c, x + 0.8, gy(x, z) + 9.6, z); };
  const crystal = (x: number, z: number, s = 1, k = 0, solid = true) => {
    const y = gy(x, z), m = gl[k % 5];
    for (let i = 0; i < 3; i++) { const a = i * 2.1 + k, r = i === 0 ? 0 : 0.7 * s, h = (i === 0 ? 3.6 : 2.2) * s; const c = cone(0.5 * s, h, m, fixed, x + Math.cos(a) * r, y + h / 2, z + Math.sin(a) * r, 5); c.rotation.z = i === 0 ? 0 : Math.cos(a) * 0.3; c.rotation.x = i === 0 ? 0 : Math.sin(a) * 0.3; }
    if (solid) addCollider(x, z, 1 * s);
  };
  const boulder = (x: number, z: number, s = 1) => { const y = gy(x, z); at(new THREE.Mesh(new THREE.DodecahedronGeometry(1.4 * s, 0), stone), fixed, x, y + 0.9 * s, z).scale.set(1.2, 0.9, 1); addCollider(x, z, 1.5 * s); };
  const willowTree = (x: number, z: number, s = 1) => { const y = gy(x, z); cyl(0.5 * s, 0.7 * s, 4 * s, woodDk, fixed, x, y + 2 * s, z, 6); at(new THREE.Mesh(new THREE.SphereGeometry(3 * s, 8, 6), willow), fixed, x, y + 5.4 * s, z).scale.set(1, 0.8, 1); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28; cone(0.9 * s, 4 * s, willowLt, fixed, x + Math.cos(a) * 2.4 * s, y + 3.2 * s, z + Math.sin(a) * 2.4 * s, 5).rotation.x = Math.PI; } addCollider(x, z, 0.8 * s); trees++; };
  const wizTower = (x: number, z: number, h = 12, k = 0, r = 2.6) => {                                  // a crooked round tower with a floppy pointy hat roof and glowing windows
    const y = gy(x, z); cyl(r * 0.85, r, h, k % 2 ? wall : stone, fixed, x, y + h / 2, z, 9);
    const hat = cone(r * 1.3, 5, robes[k % 5], fixed, x, y + h + 2.4, z, 9); hat.rotation.z = 0.12; box(r * 2.6, 0.3, r * 2.6, robes[(k + 1) % 5], fixed, x, y + h, z);
    for (let i = 0; i < 3; i++) box(0.9, 1.3, 0.2, gl[(i + k) % 5], fixed, x + Math.cos(i * 2 + k) * r * 0.9, y + h * (0.35 + i * 0.22), z + Math.sin(i * 2 + k) * r * 0.9, -(i * 2 + k) + Math.PI / 2);
    box(1.2, 2, 0.2, woodDk, fixed, x, y + 1, z + r * 0.95);
    addCollider(x, z, r + 0.5); buildings++;
  };
  const mushHouse = (x: number, z: number, k = 0, s = 1) => { const y = gy(x, z); cyl(1.4 * s, 1.7 * s, 3 * s, cream, fixed, x, y + 1.5 * s, z, 8); at(new THREE.Mesh(new THREE.SphereGeometry(3.2 * s, 9, 6, 0, 6.28, 0, 1.5), robes[k % 5]), fixed, x, y + 3 * s, z); for (let i = 0; i < 5; i++) at(new THREE.Mesh(new THREE.SphereGeometry(0.3 * s, 5, 4), cream), fixed, x + Math.cos(i * 1.3) * 2 * s, y + (4.6 - (i % 2) * 0.6) * s, z + Math.sin(i * 1.3) * 2 * s); box(0.9 * s, 1.6 * s, 0.2, woodDk, fixed, x, y + 0.8 * s, z + 1.6 * s); addCollider(x, z, 2.6 * s); buildings++; };
  const cauldron = (x: number, z: number, s = 1) => { const y = gy(x, z); at(new THREE.Mesh(new THREE.SphereGeometry(1.4 * s, 9, 6, 0, 6.28, 1.2, 1.9), iron), fixed, x, y + 1.2 * s, z); cyl(1.2 * s, 1.2 * s, 0.1, ggr, fixed, x, y + 1.9 * s, z, 10); for (let i = 0; i < 3; i++) cyl(0.12, 0.12, 0.8 * s, woodDk, fixed, x + Math.cos(i * 2.1) * s, y + 0.4 * s, z + Math.sin(i * 2.1) * s, 4); addCollider(x, z, 1.4 * s); };
  const standingStone = (x: number, z: number, s = 1, lit = false) => { const y = gy(x, z); box(1.4 * s, 3.6 * s, 0.9 * s, stone, fixed, x, y + 1.8 * s, z, 0.4); for (let k = 0; k < 3; k++) box(0.7 * s, 0.14 * s, 0.1 * s, lit ? gpurple : stoneDk, fixed, x, y + (1 + k * 0.8) * s, z + 0.5 * s, 0.4); addCollider(x, z, 0.8 * s); };

  // ---------- Wandmere Village: crooked towers, mushroom houses, a market, a great cauldron ----------
  {
    const P = TOWN_W;
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28 + 0.2, r = 30 + (i % 3) * 5, x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r; if (!free(x, z, 9) || dist(x, z, PORTAL_W) < 12) continue; if (i % 2) wizTower(x, z, 9 + (i % 3) * 3, i); else mushHouse(x, z, i, 1.1); }
    for (const [dx, dz, c] of [[-22, 10, red], [-8, 14, blue], [8, 14, gold]] as [number, number, THREE.Material][]) {
      const x = P.x + dx, z = P.z + dz, y = gy(x, z);
      box(4.2, 1, 2, cream, fixed, x, y + 0.5, z); for (const s of [-1, 1]) cyl(0.12, 0.12, 2.8, woodDk, fixed, x + s * 1.9, y + 1.4, z - 0.8, 5);
      box(4.8, 0.15, 3, c, fixed, x, y + 2.9, z - 0.3).rotation.x = 0.2;
      for (let k = 0; k < 4; k++) at(new THREE.Mesh(new THREE.SphereGeometry(0.3, 6, 5), gl[(k + Math.abs(dx)) % 5]), fixed, x - 1.2 + k * 0.8, y + 1.2, z);
      addRectCollider(x, z, 4.4, 2.2, 0, 1.2);
    }
    sign(fixed, "Wren's shop", 4.4, 1, P.x - 22, gy(P.x - 22, P.z + 10) + 4.1, P.z + 10, '#2a1a4a', '#f0e0ff', '#a070e0');
    cauldron(P.x + 4, P.z - 4, 2);
    for (const [dx, dz] of [[-12, 30], [12, 30], [-30, -8], [30, 8]]) torch(P.x + dx, P.z + dz, 1.2);
    for (let i = 0; i < 6; i++) { const a = rng.range(0, 6.28), r = rng.range(20, 46), x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r; if (free(x, z, 8) && dist(x, z, PORTAL_W) > 10) crystal(x, z, rng.range(0.6, 1), i); }
  }

  // ---------- Whisper Garden: huge glowing flowers, toadstools, a hedge maze wall ----------
  {
    const P = GARDEN_W;
    for (let i = 0; i < 20; i++) { const a = rng.range(0, 6.28), r = rng.range(8, P.r + 14), x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r; if (!free(x, z, 6)) continue; const y = gy(x, z), s = rng.range(0.8, 1.6); cyl(0.12 * s, 0.16 * s, 3 * s, willow, fixed, x, y + 1.5 * s, z, 5); for (let k = 0; k < 5; k++) { const a2 = k / 5 * 6.28; cone(0.7 * s, 1.6 * s, gl[(i + k) % 5], fixed, x + Math.cos(a2) * 0.9 * s, y + 3.3 * s, z + Math.sin(a2) * 0.9 * s, 4).rotation.z = Math.cos(a2) * 0.9; } at(new THREE.Mesh(new THREE.SphereGeometry(0.5 * s, 6, 5), gyel), fixed, x, y + 3.2 * s, z); addCollider(x, z, 0.5 * s); }
    for (let i = 0; i < 8; i++) { const a = rng.range(0, 6.28), r = rng.range(14, P.r + 8), x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r; if (free(x, z, 7)) mushHouse(x, z, i, 0.5); }
    sign(fixed, 'Whisper Garden', 5.4, 0.9, P.x, gy(P.x, P.z + 34) + 4.5, P.z + 34, '#3a1a4a', '#ffd0f0', '#d860b0');
  }

  // ---------- Wishing Lake: dark water with floating lanterns, a stone bridge, a wishing well ----------
  {
    const P = LAKE_W, px = P.x + 14, pz = P.z + 4, py = gy(px, pz);
    const w = new THREE.Mesh(new THREE.CylinderGeometry(22, 22, 0.3, 28), new THREE.MeshBasicMaterial({ color: 0x3a4ad8, transparent: true, opacity: 0.88 })); w.position.set(px, py + 2.2, pz); w.userData.keep = true; group.add(w);
    animated.push((t) => { w.position.y = py + 2.2 + Math.sin(t * 0.9) * 0.06; });
    for (let k = 0; k < 9; k++) box(2, 0.3, 3, stone, fixed, px - 28 + k * 2, gy(px - 28 + k * 2, pz) + 2.5, pz + 6);
    for (let i = 0; i < 9; i++) { const a = rng.range(0, 6.28), r = rng.range(3, 18); at(new THREE.Mesh(new THREE.SphereGeometry(0.5, 6, 5), gl[i % 5]), fixed, px + Math.cos(a) * r, py + 2.8 + (i % 3) * 0.5, pz + Math.sin(a) * r); }
    { const wx = P.x - 12, wz = P.z + 20; if (free(wx, wz, 8)) { const y = gy(wx, wz); cyl(1.8, 1.8, 1.4, stone, fixed, wx, y + 0.7, wz, 10); cyl(1.2, 1.2, 0.1, gcy, fixed, wx, y + 1.4, wz, 10); for (const s of [-1, 1]) cyl(0.15, 0.15, 3, woodDk, fixed, wx + s * 1.6, y + 2.5, wz, 5); box(4, 0.3, 1.4, purple, fixed, wx, y + 4.1, wz); addCollider(wx, wz, 2); } }
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28 + 0.4, x = px + Math.cos(a) * 27, z = pz + Math.sin(a) * 27; if (free(x, z, 7)) willowTree(x, z, rng.range(0.8, 1.2)); }
    sign(fixed, 'Wishing Lake', 5.4, 0.9, P.x, gy(P.x, P.z + 30) + 4.5, P.z + 30, '#10103a', '#d0e0ff', '#6a8aff');
  }

  // ---------- Wonder Hill: the star observatory with a dome and a long telescope ----------
  {
    const P = HILL_W, y = gy(P.x, P.z), ox = P.x + 4, oz = P.z - 22, oy = gy(ox, oz);
    cyl(6, 7, 8, wall, fixed, ox, oy + 4, oz, 12); at(new THREE.Mesh(new THREE.SphereGeometry(6.4, 12, 8, 0, 6.28, 0, 1.57), purpleDk), fixed, ox, oy + 8, oz);
    const tel = cyl(0.6, 0.9, 7, gold, fixed, ox + 2, oy + 11, oz, 8); tel.rotation.z = -0.8; box(1.6, 2.6, 0.2, woodDk, fixed, ox, oy + 1.3, oz + 6.8); addCollider(ox, oz, 7); towers++;
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28, x = P.x + Math.cos(a) * 16, z = P.z + 4 + Math.sin(a) * 12; if (free(x, z, 6) && z > P.z - 8) standingStone(x, z, 1.1, i % 2 === 0); }
    for (const s of [-1, 1]) torch(P.x + s * 6, P.z + 30, 1.2);
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28 + 0.8, x = P.x + Math.cos(a) * 30, z = P.z + 8 + Math.sin(a) * 26; if (free(x, z, 8) && z > P.z - 2) crystal(x, z, 1, i + 1); }
    sign(fixed, 'Wonder Hill', 5.4, 0.9, P.x, y + 3.5, P.z + 28, '#2a1a4a', '#f0e0ff', '#a070e0');
    buildings++;
  }

  // ---------- Willow Wood: drooping willows, glow-mushrooms, a witch\'s hut ----------
  {
    const P = WOOD_W;
    for (let i = 0; i < 24; i++) { const a = rng.range(0, 6.28), r = rng.range(8, P.r + 18), x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r; if (free(x, z, 7)) willowTree(x, z, rng.range(0.9, 1.4)); }
    { const hx = P.x - 6, hz = P.z - 8; if (free(hx, hz, 10)) mushHouse(hx, hz, 2, 1.4); }
    sign(fixed, 'Willow Wood', 5.4, 0.9, P.x, gy(P.x, P.z + 34) + 4.5, P.z + 34, '#1a2a2a', '#d8f0e0', '#5a9a7a');
  }

  // ---------- the Wand Road: standing stones, lamps, crystals ----------
  {
    const P = ROAD_W;
    for (let i = 0; i < 12; i++) { const side = i % 2 ? 1 : -1, z = C.z + 40 - i * 17, x = C.x + side * 9; if (free(x, z, 6)) standingStone(x, z, 1, i % 3 === 0); }
    for (let i = 0; i < 14; i++) { const side = i % 2 ? 1 : -1, z = C.z + 40 - i * 14, x = C.x + side * rng.range(16, 34); if (free(x, z, 7) && dist(x, z, TOWN_W) > TOWN_W.r - 8) { if (i % 3) willowTree(x, z, rng.range(0.8, 1.2)); else crystal(x, z, rng.range(0.7, 1.2), i); } }
    for (let i = 0; i < 6; i++) torch(C.x + 7, C.z + 10 - i * 36, 1.1);
    sign(fixed, 'Wand Road', 5.4, 0.9, P.x + 10, gy(P.x + 10, P.z + 30) + 4.5, P.z + 30, '#2a1a4a', '#f0e0ff', '#a070e0');
  }

  // ---------- the Warding Gate: two glowing pillars with a floating rune arch ----------
  {
    const P = GATE_W;
    for (const s of [-1, 1]) { const x = C.x + s * 11, y = gy(x, P.z); cyl(2, 2.4, 16, stone, fixed, x, y + 8, P.z, 8); cone(2.6, 3, purple, fixed, x, y + 17.5, P.z, 8); addRectCollider(x, P.z, 4.4, 4.4, 0, 1.4); torch(C.x + s * 6.5, P.z + 5, 1.3); }
    const arch = new THREE.Mesh(new THREE.TorusGeometry(11, 0.5, 6, 24, Math.PI), new THREE.MeshBasicMaterial({ color: 0xc080ff })); arch.position.set(C.x, gy(C.x, P.z) + 15, P.z); arch.userData.keep = true; group.add(arch);
    animated.push((t) => { arch.position.y = gy(C.x, P.z) + 15 + Math.sin(t * 1.2) * 0.3; });
    sign(fixed, 'Warding Gate', 9, 1.5, C.x, gy(C.x, P.z) + 9, P.z + 2.6, '#2a1a4a', '#f0e0ff', '#a070e0');
    for (let i = 0; i < 6; i++) { const s = i % 2 ? 1 : -1, x = C.x + s * rng.range(22, 40), z = P.z + rng.range(-24, 24); if (free(x, z, 8)) crystal(x, z, rng.range(1, 1.5), i); }
    flagpole(SIDE.wGate.x + 6, SIDE.wGate.z + 6, 0x7a4ac8);
    glowRing(group, SIDE.wGate.x, SIDE.wGate.z, 0xffd23a, 1.6);
    buildings++;
  }

  // ---------- Wyndrel's Tower: a huge black-violet spire with a crown of crystals and a swirling ring ----------
  {
    const P = TOWER_W, y = gy(P.x, P.z), vz = P.z - 40;
    for (let k = 0; k < 4; k++) cyl(11 - k * 2.2, 12 - k * 2.2, 9, k % 2 ? stoneDk : stone, fixed, P.x, y + 4.5 + k * 9, vz, 12);
    cone(7, 16, purpleDk, fixed, P.x, y + 44, vz, 12).rotation.z = 0.06;
    for (let k = 0; k < 4; k++) at(new THREE.Mesh(new THREE.OctahedronGeometry(1.4, 0), gl[k % 5]), fixed, P.x + Math.cos(k * 1.6) * 9, y + 38 + (k % 2) * 2, vz + Math.sin(k * 1.6) * 9);
    for (const s of [-1, 1]) { cyl(3, 3.6, 20, stone, fixed, P.x + s * 18, y + 10, vz + 6, 9); cone(4, 7, purple, fixed, P.x + s * 18, y + 23.5, vz + 6, 9); addCollider(P.x + s * 18, vz + 6, 4); }
    box(8, 11, 0.8, black, fixed, P.x, y + 5.5, vz + 11.6); cone(4.4, 2.6, stoneDk, fixed, P.x, y + 12, vz + 11.6, 3).rotation.x = Math.PI / 2;
    sign(fixed, "Wyndrel's Tower", 10, 1.6, P.x, y + 15, vz + 12.6, '#10002a', '#e8d0ff', '#8a5ae0');
    addCollider(P.x, vz, 12); towers++; buildings++;
    const ringM = new THREE.Mesh(new THREE.TorusGeometry(14, 0.5, 6, 30), new THREE.MeshBasicMaterial({ color: 0xc080ff })); ringM.position.set(P.x, y + 30, vz); ringM.rotation.x = Math.PI / 2.3; ringM.userData.keep = true; group.add(ringM);
    animated.push((t) => { ringM.rotation.z = t * 0.6; });
    for (const [dx, dz] of [[-14, 14], [14, 14], [0, 22]]) torch(P.x + dx, P.z + dz, 1.4);
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28, x = P.x + Math.cos(a) * 28, z = P.z + Math.sin(a) * 18 + 4; if (z < vz + 22 || !free(x, z, 8)) continue; crystal(x, z, 1.5, i); }
    flagpole(P.x, P.z - 40 + 14, 0x4a2a8a);
  }

  // ---------- glowing quest things (gold rings mark the places to walk into) ----------
  SIDE.wstars.forEach((p, i) => { const y = gy(p.x, p.z); at(new THREE.Mesh(new THREE.OctahedronGeometry(1, 0), gyel), fixed, p.x, y + 1.6, p.z); crystal(p.x, p.z, 0.5, i, false); glowRing(group, p.x, p.z, 0xffd23a, 1.8); });
  SIDE.wtoads.forEach((p) => { const y = gy(p.x, p.z); cyl(0.25, 0.35, 1.4, cream, fixed, p.x, y + 0.7, p.z, 6); cone(1.3, 1, gpink, fixed, p.x, y + 1.8, p.z, 8); glowRing(group, p.x, p.z, 0xffd23a, 1.4); });
  SIDE.wbooks.forEach((p, i) => { const y = gy(p.x, p.z); box(1.8, 0.4, 1.3, robes[i % 5], fixed, p.x, y + 0.9, p.z, i); box(1.6, 0.3, 1.1, cream, fixed, p.x, y + 1.2, p.z, i); glowRing(group, p.x, p.z, 0xffd23a, 1.4); });
  SIDE.wbrooms.forEach((p, i) => { const y = gy(p.x, p.z); cyl(0.12, 0.12, 4, wood, fixed, p.x, y + 1.6, p.z, 5).rotation.z = 1.3 + i * 0.1; cone(0.7, 1.4, gold, fixed, p.x - 2, y + 1.2, p.z, 6).rotation.z = Math.PI / 2; glowRing(group, p.x, p.z, 0xffd23a, 2); });
  SIDE.wwands.forEach((p) => { const y = gy(p.x, p.z); cyl(0.1, 0.14, 3, wood, fixed, p.x, y + 1.5, p.z, 5); at(new THREE.Mesh(new THREE.OctahedronGeometry(0.3, 0), gyel), fixed, p.x, y + 3.2, p.z); glowRing(group, p.x, p.z, 0xffd23a, 1.4); });
  SIDE.wcats.forEach((p) => { const y = gy(p.x, p.z); at(new THREE.Mesh(new THREE.SphereGeometry(0.8, 7, 5), black), fixed, p.x, y + 0.9, p.z).scale.set(1.2, 1, 1); at(new THREE.Mesh(new THREE.SphereGeometry(0.45, 6, 5), black), fixed, p.x + 0.9, y + 1.3, p.z); for (const s of [-1, 1]) cone(0.15, 0.4, black, fixed, p.x + 0.9, y + 1.8, p.z + s * 0.25, 4); glowRing(group, p.x, p.z, 0xffd23a, 1.4); });
  SIDE.wballs.forEach((p) => { const y = gy(p.x, p.z); cyl(0.6, 0.8, 0.5, gold, fixed, p.x, y + 0.25, p.z, 8); at(new THREE.Mesh(new THREE.SphereGeometry(0.8, 8, 6), gcy), fixed, p.x, y + 1.2, p.z); glowRing(group, p.x, p.z, 0xffd23a, 1.4); });

  // ---------- signposts ----------
  const post = (x: number, z: number, text: string) => { cyl(0.15, 0.18, 3.2, woodDk, fixed, x, gy(x, z) + 1.6, z, 5); sign(fixed, text, 4.8, 0.9, x, gy(x, z) + 3.4, z, '#2a1a4a', '#f0e0ff', '#a070e0'); };
  post(TOWN_W.x + 6, TOWN_W.z - 46, 'Tower  >'); post(C.x - 62, C.z + 20, 'Garden  <'); post(C.x + 62, C.z + 28, 'Wishing Lake  >'); post(PORTAL_W.x + 5, PORTAL_W.z - 4, 'Home  <');

  // ---------- the starry hills round the land ----------
  for (let i = 0; i < 70; i++) { const a = i / 70 * 6.28 + rng.range(-0.04, 0.04), r = LAND_W_RADIUS - 8 + rng.range(-6, 8), x = C.x + Math.cos(a) * r, z = C.z + Math.sin(a) * r; const y = gy(x, z); cone(rng.range(5, 9), rng.range(14, 30), i % 3 ? stoneDk : stone, fixed, x, y + 7, z, 6); }

  // ---------- the glowing ring that leads home ----------
  const portal = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(3, 0.35, 10, 36), new THREE.MeshBasicMaterial({ color: 0xffd23a }));
  const film = new THREE.Mesh(new THREE.CircleGeometry(2.8, 32), new THREE.MeshBasicMaterial({ color: 0xfff3b0, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false }));
  portal.add(ring, film); portal.position.set(PORTAL_W.x, gy(PORTAL_W.x, PORTAL_W.z) + 3.4, PORTAL_W.z); group.add(portal);
  sign(fixed, 'Way home', 5, 1, PORTAL_W.x, gy(PORTAL_W.x, PORTAL_W.z) + 7.4, PORTAL_W.z, '#2a2a22', '#ffe27a', '#e0b030');
  animated.push((t) => { portal.rotation.y = t * 0.8; ring.rotation.z = t; film.scale.setScalar(1 + Math.sin(t * 3) * 0.05); });

  paintVertexColors(fixed);
  group.add(mergeStatic(fixed));
  registerAnimation((t) => { if (group.visible) animated.forEach((f) => f(t)); });
  scene.add(group);
  addLandDetail(group, 'W');
  return { group, update: () => {}, counts: { buildings, trees, towers } };
}

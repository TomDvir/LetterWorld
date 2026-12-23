import { addLandDetail } from './groundDetail';
import * as THREE from 'three';
import { LAND_K_CENTER as C } from '../world/lands';
import { CASTLE_K, FOREST_K, GATE_K, JOUST_K, LAKE_K, LAND_K_RADIUS, PORTAL_K, ROAD_K, TOWN_K, WATCH_K, heightK } from '../world/landK';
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

/** Ground colours: green meadows, a dirt King's Road, cobbles in the town, dark forest floor, grey stone round the castle, a sandy lake shore. */
function groundColor(x: number, z: number): number[] {
  const d = dist(x, z, C);
  let c = rgb(0x6cb04a);
  c = mix(c, rgb(0x5aa23c), 0.5 + 0.5 * Math.sin(x * 0.05 + z * 0.037));
  c = mix(c, rgb(0xb8b0a0), 1 - smooth(TOWN_K.r * 0.7, TOWN_K.r * 1.15, dist(x, z, TOWN_K)));
  c = mix(c, rgb(0x9ac45a), (1 - smooth(JOUST_K.r * 0.5, JOUST_K.r * 1.1, dist(x, z, JOUST_K))) * 0.7);
  c = mix(c, rgb(0xe2d6a8), (1 - smooth(10, 30, dist(x, z, { x: LAKE_K.x + 14, z: LAKE_K.z + 4 }))) * 0.8);
  c = mix(c, rgb(0x8a8e88), (1 - smooth(WATCH_K.r * 0.3, WATCH_K.r * 1.0, dist(x, z, WATCH_K))) * 0.7);
  c = mix(c, rgb(0x2f7a34), (1 - smooth(FOREST_K.r * 0.5, FOREST_K.r * 1.1, dist(x, z, FOREST_K))) * 0.85);
  c = mix(c, rgb(0x7a7a78), (1 - smooth(GATE_K.r * 0.4, GATE_K.r * 0.8, dist(x, z, GATE_K))) * 0.6);
  c = mix(c, rgb(0x6a6a70), (1 - smooth(CASTLE_K.r * 0.4, CASTLE_K.r * 1.2, dist(x, z, CASTLE_K))) * 0.9);
  if (Math.abs(x - C.x) < 5 && z < C.z + 60 && z > C.z - 235) c = mix(c, rgb(0xb89a68), 0.85 * (1 - smooth(2.5, 5, Math.abs(x - C.x))));        // the dirt King's Road
  if (d > LAND_K_RADIUS - 20) c = mix(c, rgb(0x4e8a3a), smooth(LAND_K_RADIUS - 20, LAND_K_RADIUS + 40, d));
  return c;
}

function buildTerrain(): THREE.Mesh {
  const size = 820, seg = 164;
  const g = new THREE.PlaneGeometry(size, size, seg, seg).rotateX(-Math.PI / 2).translate(C.x, 0, C.z);
  const pos = g.getAttribute('position'), cols = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    pos.setY(i, heightK(x, z));
    const c = groundColor(x, z);
    cols[i * 3] = c[0]; cols[i * 3 + 1] = c[1]; cols[i * 3 + 2] = c[2];
  }
  g.setAttribute('color', new THREE.BufferAttribute(cols, 3)); g.computeVertexNormals();
  return new THREE.Mesh(g, new THREE.MeshToonMaterial({ vertexColors: true }));
}

export interface LandK { group: THREE.Group; update: (t: number) => void; counts: { buildings: number; trees: number; towers: number } }

const gy = (x: number, z: number) => heightK(x, z);
const glowRing = (parent: THREE.Object3D, x: number, z: number, color = 0xffd23a, r = 0.9) => {
  const m = new THREE.Mesh(new THREE.TorusGeometry(r, 0.07, 5, 18), new THREE.MeshBasicMaterial({ color })); m.rotation.x = Math.PI / 2; m.position.set(x, gy(x, z) + 0.25, z); m.userData.keep = true; parent.add(m); return m;
};

/** The Land of K: a kingdom of knights. Kingsbridge Town, the Jousting Field, the King's Lake with a bridge and a mill, Watchtower Hill, the Knight's Forest with a forge, the King's Road, the Castle Gate and Kragor's Castle. */
export function buildLandK(scene: THREE.Scene): LandK {
  const group = new THREE.Group();
  group.add(buildTerrain());
  const fixed = new THREE.Group();
  const rng = new Rng(7400);
  const wood = matP(0x8a5a30), woodDk = matP(0x4e3320), plaster = matP(0xe8dcc0), thatch = matP(0xc8a850), roofRed = matP(0xa83a2a), roofBlue = matP(0x3a5aa0), bark = matP(0x6a4a2a),
    leafA = matP(0x2f7a3a), leafB = matP(0x3a9046), pine = matP(0x1f5a32), stone = matP(0x9a9a98), stoneDk = matP(0x707072), stoneLt = matP(0xb4b4b0), red = matP(0xc83030), blue = matP(0x2f5fd0),
    gold = matP(0xe0b030), white = matP(0xf4f0e4), water = matP(0x4ab0d8), purple = matP(0x6a3fb0), black = matP(0x2a2a34), hay = matP(0xe0c050), cream = matP(0xf8f0d8);
  let buildings = 0, trees = 0, towers = 0;
  const animated: ((t: number) => void)[] = [];

  // ---------- helpers ----------
  const oak = (x: number, z: number, s = 1) => {
    const y = gy(x, z);
    cyl(0.35 * s, 0.5 * s, 3.6 * s, bark, fixed, x, y + 1.8 * s, z, 6);
    for (const [dx, dy, dz, r] of [[0, 5, 0, 2.6], [1.4, 4.2, 0.6, 1.9], [-1.3, 4.4, -0.5, 2]]) at(new THREE.Mesh(new THREE.SphereGeometry(r * s, 7, 5), (dx + dz) > 0 ? leafA : leafB), fixed, x + dx * s, y + dy * s, z + dz * s);
    addCollider(x, z, 0.6 * s); trees++;
  };
  const fir = (x: number, z: number, s = 1) => {
    const y = gy(x, z);
    cyl(0.25 * s, 0.35 * s, 2 * s, bark, fixed, x, y + 1 * s, z, 5);
    for (let k = 0; k < 3; k++) cone((2.4 - k * 0.55) * s, 2.8 * s, pine, fixed, x, y + (3 + k * 1.7) * s, z, 7);
    addCollider(x, z, 0.5 * s); trees++;
  };
  const bush = (x: number, z: number, s = 1) => { const y = gy(x, z); at(new THREE.Mesh(new THREE.SphereGeometry(1.0 * s, 7, 5), leafA), fixed, x, y + 0.6 * s, z); };
  const house = (x: number, z: number, ry = 0, w = 6, d = 5, roof = roofRed) => {                  // a half-timbered house: plaster walls, dark beams, a steep roof
    const y = gy(x, z);
    box(w, 3, d, plaster, fixed, x, y + 1.5, z, ry); box(w + 0.2, 0.3, d + 0.2, stoneDk, fixed, x, y + 0.15, z, ry);
    for (const s of [-1, 0, 1]) box(0.22, 3, d + 0.06, woodDk, fixed, x + Math.cos(ry) * s * (w / 2 - 0.1), y + 1.5, z - Math.sin(ry) * s * (w / 2 - 0.1), ry);
    box(w + 0.1, 0.22, d + 0.1, woodDk, fixed, x, y + 2.2, z, ry);
    const fx = Math.sin(ry), fz = Math.cos(ry);
    box(1.2, 2, 0.15, woodDk, fixed, x + fx * (d / 2 + 0.03), y + 1.1, z + fz * (d / 2 + 0.03), ry);
    const r = cone(Math.max(w, d) * 0.8, 3.2, roof, fixed, x, y + 3 + 1.6, z, 4); r.rotation.y = Math.PI / 4 + ry; r.scale.set(w / Math.max(w, d) * 1.28, 1, d / Math.max(w, d) * 1.28);
    box(0.7, 1.6, 0.7, stoneDk, fixed, x + Math.cos(ry) * w * 0.25, y + 5, z - Math.sin(ry) * w * 0.25, ry);
    addRectCollider(x, z, w + 0.4, d + 0.4, ry, 1.2); buildings++;
  };
  const tower = (x: number, z: number, r = 3.2, h = 12, roof: THREE.Material = roofBlue) => {       // a round stone tower with battlements and a cone roof
    const y = gy(x, z);
    cyl(r, r + 0.4, h, stone, fixed, x, y + h / 2, z, 12);
    cyl(r + 0.5, r + 0.5, 0.6, stoneDk, fixed, x, y + h, z, 12);
    for (let k = 0; k < 8; k++) { const a = k / 8 * 6.28; box(1, 1.1, 1, stoneLt, fixed, x + Math.cos(a) * (r + 0.4), y + h + 0.9, z + Math.sin(a) * (r + 0.4), a); }
    cone(r + 0.7, 4.5, roof, fixed, x, y + h + 3.2, z, 12);
    for (const dz of [-1, 1]) box(0.5, 1.4, 0.2, black, fixed, x, y + h * 0.6, z + dz * (r + 0.02));
    addCollider(x, z, r + 0.8); towers++;
  };
  const wall = (x1: number, z1: number, x2: number, z2: number, h = 7) => {                             // a stone wall with battlements
    const len = Math.hypot(x2 - x1, z2 - z1), ang = Math.atan2(x2 - x1, z2 - z1), cx = (x1 + x2) / 2, cz = (z1 + z2) / 2, y = gy(cx, cz);
    box(2.4, h, len, stone, fixed, cx, y + h / 2, cz, ang); box(3, 0.5, len, stoneDk, fixed, cx, y + h, cz, ang);
    for (let k = 0; k < Math.floor(len / 3); k++) { const t = (k + 0.5) / Math.floor(len / 3), x = x1 + (x2 - x1) * t, z = z1 + (z2 - z1) * t; box(1.2, 1, 1.2, stoneLt, fixed, x, y + h + 0.75, z, ang); }
    addRectCollider(cx, cz, 2.6, len, ang, 1.5);
  };
  const banner = (x: number, z: number, color: THREE.Material = red, h = 7) => {
    const y = gy(x, z); cyl(0.12, 0.14, h, woodDk, fixed, x, y + h / 2, z, 5); box(1.6, 2.4, 0.1, color, fixed, x + 0.9, y + h - 1.4, z); box(1.6, 0.4, 0.12, gold, fixed, x + 0.9, y + h - 0.4, z);
  };
  const torch = (x: number, z: number, s = 1) => {
    const y = gy(x, z); cyl(0.1 * s, 0.14 * s, 3 * s, wood, fixed, x, y + 1.5 * s, z, 5);
    const f = cone(0.35 * s, 0.9 * s, new THREE.MeshBasicMaterial({ color: 0xff8a2a }), group, x, y + 3.4 * s, z, 7); f.userData.keep = true; flicker(f, x * 0.1);
  };
  const clear = (x: number, z: number, pad = 10) => [TOWN_K, JOUST_K, LAKE_K, WATCH_K, GATE_K, CASTLE_K].every((p) => dist(x, z, p) > p.r + pad - 12) && Math.abs(x - C.x) > 7;
  const isQuestSpot = (x: number, z: number, r = 5) => ([] as { x: number; z: number }[]).concat(SIDE.kbanners, SIDE.lances, SIDE.ingots, SIDE.rods, SIDE.kbeacons, SIDE.flour, SIDE.sheep).some((p) => dist(x, z, p) < r);

  // ---------- Kingsbridge Town: houses round a square, the market, the well, the royal banner ----------
  {
    const P = TOWN_K;
    for (let i = 0; i < 10; i++) {
      const a = i / 10 * Math.PI * 2 + 0.3, x = P.x + Math.cos(a) * 38, z = P.z + Math.sin(a) * 30;
      if (dist(x, z, SIDE.kaspar) < 14 || dist(x, z, SIDE.kate) < 10 || dist(x, z, SIDE.kip) < 8 || dist(x, z, SIDE.kelda) < 8 || dist(x, z, SIDE.kitty) < 8) continue;
      house(x, z, -a + Math.PI / 2 + Math.PI, 6 + (i % 3), 5 + (i % 2), i % 2 ? roofRed : roofBlue);
    }
    sign(fixed, 'Kingsbridge', 6.4, 1.1, P.x, gy(P.x, P.z - 40) + 7.4, P.z - 40, '#2a3a6a', '#fff4d0', '#e0b030');
    cyl(0.25, 0.3, 7, woodDk, fixed, P.x - 3.5, gy(P.x - 3.5, P.z - 40) + 3.5, P.z - 40, 6); cyl(0.25, 0.3, 7, woodDk, fixed, P.x + 3.5, gy(P.x + 3.5, P.z - 40) + 3.5, P.z - 40, 6);
    for (const [dx, dz, c] of [[-22, 10, red], [-8, 14, blue], [8, 14, gold]] as [number, number, THREE.Material][]) {          // the market: three stalls with striped awnings
      const x = P.x + dx, z = P.z + dz, y = gy(x, z);
      box(4.2, 1, 2, wood, fixed, x, y + 0.5, z); for (const s of [-1, 1]) cyl(0.12, 0.12, 2.8, woodDk, fixed, x + s * 1.9, y + 1.4, z - 0.8, 5);
      const r = box(4.8, 0.15, 3, c, fixed, x, y + 2.9, z - 0.3); r.rotation.x = 0.2;
      box(1.2, 0.5, 0.8, hay, fixed, x - 1, y + 1.25, z); box(1, 0.4, 0.8, red, fixed, x + 0.9, y + 1.2, z);
      addRectCollider(x, z, 4.4, 2.2, 0, 1.2);
    }
    sign(fixed, "Kira's shop", 4.4, 1, P.x - 22, gy(P.x - 22, P.z + 10) + 4.1, P.z + 10, '#3a2616', '#fff4d0', '#e0b030');
    const wy = gy(P.x + 6, P.z - 2);                                                                // the well
    cyl(1.6, 1.8, 1, stone, fixed, P.x + 6, wy + 0.5, P.z - 2, 10); cyl(1.2, 1.2, 0.1, water, fixed, P.x + 6, wy + 0.95, P.z - 2, 10);
    for (const s of [-1, 1]) cyl(0.12, 0.12, 3, woodDk, fixed, P.x + 6 + s * 1.5, wy + 2.4, P.z - 2, 5);
    const rf = box(4, 0.2, 2, roofRed, fixed, P.x + 6, wy + 4, P.z - 2); rf.rotation.z = 0; addCollider(P.x + 6, P.z - 2, 1.9);
    banner(P.x + 16, P.z - 20, purple, 9); waveFlag(group, 1.6, 3.4, 0x6a3fb0, P.x + 16, gy(P.x + 16, P.z - 20) + 9.6, P.z - 20);
    oak(P.x + 14, P.z + 8, 1.1); oak(P.x - 2, P.z + 26, 1);
    for (const s of [-1, 1]) torch(P.x + s * 7, P.z - 36);
    for (let i = 0; i < 6; i++) { const x = P.x - 28 + i * 3.4, z = P.z + 40; box(1.4, 1.4, 1.4, wood, fixed, x, gy(x, z) + 0.7, z, i); }          // crates by the walls
    buildings++;
  }

  // ---------- the Jousting Field: a long lane with a fence, striped tents, wooden stands, flags ----------
  {
    const P = JOUST_K;
    for (const s of [-1, 1]) for (let i = 0; i < 12; i++) { const x = P.x - 33 + i * 6, z = P.z + s * 7, y = gy(x, z); box(0.25, 1.4, 0.25, wood, fixed, x, y + 0.7, z); if (i < 11) box(6, 0.2, 0.2, wood, fixed, x + 3, y + 1.1, z); }
    for (const [dx, c] of [[-26, red], [-4, blue], [22, gold]] as [number, THREE.Material][]) {          // striped tents
      const x = P.x + dx, z = P.z - 24, y = gy(x, z);
      cone(5, 5.5, c, fixed, x, y + 2.75, z, 8); box(1.6, 2.2, 0.15, woodDk, fixed, x, y + 1.1, z + 4.2); cyl(0.1, 0.1, 3, woodDk, fixed, x, y + 7, z, 5); addCollider(x, z, 4.6);
    }
    const sx = P.x + 2, sz = P.z + 28, sy = gy(sx, sz);                                               // the wooden stands
    for (let k = 0; k < 4; k++) box(22, 0.8, 2, wood, fixed, sx, sy + 0.4 + k * 0.8, sz + 2.2 * k);
    box(22, 0.3, 11, roofRed, fixed, sx, sy + 5.6, sz + 5); for (const s of [-1, 1]) cyl(0.2, 0.2, 5.6, woodDk, fixed, sx + s * 10.5, sy + 2.8, sz + 8, 5);
    addRectCollider(sx, sz + 3, 22, 8, 0, 1.2); buildings++;
    for (let k = 0; k < 4; k++) { const x = P.x - 30 + k * 20, z = P.z + 14; banner(x, z, k % 2 ? blue : red, 6); }
    for (let i = 0; i < 6; i++) { const a = rng.range(0, 6.28), r = rng.range(30, P.r + 22), x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r; if (isQuestSpot(x, z, 6) || dist(x, z, SIDE.lanceGuard) < 6) continue; oak(x, z, rng.range(0.9, 1.2)); }
  }

  // ---------- the King's Lake: a pond, a stone bridge, a mill with a wheel, a fishing pier ----------
  {
    const P = LAKE_K, px = P.x + 14, pz = P.z + 4, py = gy(px, pz);
    cyl(17, 17, 0.2, water, fixed, px, py + 2.45, pz, 28);
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28, x = px + Math.cos(a) * 19, z = pz + Math.sin(a) * 19; if (Math.abs(Math.sin(a)) < 0.2) continue; cone(1.8 + (i % 3) * 0.5, 2.4, i % 2 ? stone : stoneDk, fixed, x, gy(x, z) + 1, z, 6); addCollider(x, z, 1.5); }
    const bx = px, bz = pz;                                                                           // the little stone bridge across the pond
    box(4, 0.6, 40, stone, fixed, bx, py + 2.9, bz, 0); for (const s of [-1, 1]) box(0.5, 1, 40, stoneDk, fixed, bx + s * 1.9, py + 3.5, bz, 0);
    const mx = P.x + 28, mz = P.z - 28, my = gy(mx, mz);                                              // the mill
    cyl(4.2, 5, 9, plaster, fixed, mx, my + 4.5, mz, 10); cone(5, 4.5, roofRed, fixed, mx, my + 11, mz, 10); addCollider(mx, mz, 5.2);
    const wheel = new THREE.Group();
    for (let k = 0; k < 8; k++) { const a = k / 8 * 6.28; const b = box(0.4, 4.6, 0.4, wood, wheel, Math.cos(a) * 2.3, Math.sin(a) * 2.3, 0); b.rotation.z = a; }
    wheel.position.set(mx + 5.6, my + 3.2, mz); wheel.rotation.y = Math.PI / 2; group.add(wheel); wheel.userData.keep = true; animated.push((t) => { wheel.rotation.x = t * 0.7; });
    const dx = P.x - 30, dz = P.z + 28;                                                               // a fishing pier with a hut
    for (let i = 0; i < 5; i++) box(2.4, 0.2, 2.4, wood, fixed, dx + i * 2.4, gy(dx, dz) + 0.5, dz); house(dx - 6, dz - 4, 0.4, 5, 4, thatch);
    for (let i = 0; i < 8; i++) { const a = rng.range(0, 6.28), r = rng.range(24, P.r + 20), x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r; if (dist(x, z, { x: px, z: pz }) < 24 || isQuestSpot(x, z, 6) || dist(x, z, SIDE.kevin) < 6) continue; oak(x, z, rng.range(0.9, 1.2)); }
    animated.push((t) => { void t; });
  }

  // ---------- Watchtower Hill: a tall stone tower with a beacon, steps up the hill ----------
  {
    const P = WATCH_K, y = gy(P.x, P.z);
    cyl(5.5, 6.4, 20, stone, fixed, P.x, y + 10, P.z, 14); cyl(7, 7, 0.8, stoneDk, fixed, P.x, y + 20, P.z, 14);
    for (let k = 0; k < 10; k++) { const a = k / 10 * 6.28; box(1.3, 1.4, 1.3, stoneLt, fixed, P.x + Math.cos(a) * 6.6, y + 21.1, P.z + Math.sin(a) * 6.6, a); }
    cyl(2.2, 2.2, 0.8, black, fixed, P.x, y + 21, P.z, 8);
    const fire = cone(1.5, 3.2, new THREE.MeshBasicMaterial({ color: 0xff8a2a }), group, P.x, y + 23, P.z, 7); fire.userData.keep = true; flicker(fire, 5);
    box(1.4, 2.4, 0.3, woodDk, fixed, P.x, y + 1.2, P.z + 6.3); addCollider(P.x, P.z, 6.8); towers++;
    for (let i = 0; i < 10; i++) { const x = P.x - 6 + i * 0.5, z = P.z + 34 - i * 2.4; box(5, 0.4, 1.2, stoneDk, fixed, x, gy(x, z) + 0.2, z, 0.1); }
    for (const s of [-1, 1]) torch(P.x + s * 6, P.z + 30);
    sign(fixed, 'Watchtower Hill', 5.4, 0.9, P.x, y + 3.5, P.z + 28, '#3a2616', '#fff4d0', '#e0b030');
    for (let k = 0; k < 4; k++) { const a = k / 4 * 6.28 + 0.8, x = P.x + Math.cos(a) * 16, z = P.z + Math.sin(a) * 16; if (dist(x, z, SIDE.kyle) < 6 || dist(x, z, SIDE.towerGuard) < 6) continue; fir(x, z, 1.1); }
    buildings++;
  }

  // ---------- the Knight's Forest: oaks and firs, a clearing with a forge ----------
  {
    const P = FOREST_K;
    for (let i = 0; i < 90; i++) {
      const a = rng.range(0, 6.28), r = Math.sqrt(rng.range(0.02, 1)) * (P.r + 25), x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r;
      if (isQuestSpot(x, z, 5) || dist(x, z, SIDE.forgeGuard) < 9 || dist(x, z, SIDE.karl) < 10) continue;
      if (i % 3) fir(x, z, rng.range(0.9, 1.5)); else if (i % 2) oak(x, z, rng.range(0.9, 1.4)); else bush(x, z, rng.range(0.8, 1.4));
    }
    const fx = SIDE.karl.x - 8, fz = SIDE.karl.z - 6, fy = gy(fx, fz);                                // the forge
    box(7, 3.2, 5, stoneDk, fixed, fx, fy + 1.6, fz); const r = box(8, 0.3, 6, roofRed, fixed, fx, fy + 3.5, fz); r.rotation.x = 0.1;
    box(1.4, 4.4, 1.4, stone, fixed, fx + 2.4, fy + 3, fz - 1.2); box(2, 0.7, 1.2, black, fixed, fx + 5, fy + 0.8, fz + 1); box(1.2, 0.4, 0.6, matP(0xc0c8d0), fixed, fx + 5, fy + 1.3, fz + 1);
    const ember = cone(0.8, 1.4, new THREE.MeshBasicMaterial({ color: 0xff5a1a }), group, fx, fy + 1.2, fz + 2.6, 6); ember.userData.keep = true; flicker(ember, 9);
    addRectCollider(fx, fz, 7.4, 5.4, 0, 1.2); buildings++;
    sign(fixed, "Karl's forge", 4.4, 0.9, fx, fy + 4.6, fz + 3.2, '#2a2a34', '#ffb04a', '#e08a2a');
  }

  // ---------- the King's Road: banners, fields of hay, fences, stone milestones ----------
  for (let k = 0; k < 16; k++) {
    const z = C.z + 28 - k * 15;
    for (const side of [-1, 1]) {
      const x = C.x + side * (9 + (k % 3) * 1.6);
      if (z < GATE_K.z + 8 && z > GATE_K.z - 8) continue;
      if (isQuestSpot(x, z, 4)) continue;
      if (k % 3 === 0) banner(C.x + side * 6, z, side > 0 ? red : blue, 6);
      else if (k % 2) bush(x, z, 1); else { box(2.4, 1.4, 2.4, hay, fixed, x, gy(x, z) + 0.7, z, k); addCollider(x, z, 1.4); }
    }
  }
  for (let i = 0; i < 70; i++) {
    const a = rng.range(0, 6.28), r = rng.range(60, 300), x = C.x + Math.cos(a) * r, z = C.z + Math.sin(a) * r;
    if (!clear(x, z, 12) || dist(x, z, FOREST_K) < FOREST_K.r + 10 || dist(x, z, ROAD_K) < 20 || isQuestSpot(x, z, 5) || dist(x, z, LAKE_K) < LAKE_K.r + 14 || dist(x, z, JOUST_K) < JOUST_K.r + 10) continue;
    if (i % 3) oak(x, z, rng.range(0.9, 1.4)); else bush(x, z, rng.range(0.8, 1.3));
  }
  for (let i = 0; i < 6; i++) { const x = C.x - 80 + (i % 3) * 14, z = C.z - 60 + Math.floor(i / 3) * 14; if (isQuestSpot(x, z, 6)) continue; box(10, 0.5, 10, hay, fixed, x, gy(x, z) + 0.25, z); }       // hay fields

  // ---------- the Castle Gate: two round towers, the drawbridge, high walls ----------
  {
    const P = GATE_K, gz = P.z - 4;
    for (const s of [-1, 1]) {
      tower(P.x + s * 11, gz, 4.2, 16, s > 0 ? roofRed : roofBlue);
      wall(P.x + s * 14, gz, P.x + s * 58, gz + 2, 8);
      tower(P.x + s * 58, gz + 2, 3.8, 14, s > 0 ? roofRed : roofBlue);
      torch(P.x + s * 7.2, gz + 4.6, 1.3);
    }
    const y = gy(P.x, gz);
    box(18, 3.4, 5, stone, fixed, P.x, y + 14, gz); box(18, 0.4, 5.2, stoneDk, fixed, P.x, y + 15.9, gz);
    for (let k = 0; k < 7; k++) box(1.4, 1.2, 1.4, stoneLt, fixed, P.x - 7.8 + k * 2.6, y + 16.7, gz);
    for (let k = -2; k <= 2; k++) box(0.25, 9.6, 0.25, black, fixed, P.x + k * 1.4, y + 5.6, gz - 2.2);                                  // the raised portcullis bars
    const dbr = box(9, 0.5, 14, wood, fixed, P.x, y + 0.6, gz + 10); dbr.rotation.x = 0.04;
    sign(fixed, 'Castle Gate', 6, 1.2, P.x, y + 12, gz + 2.6, '#2a2a34', '#f0c030', '#c83030');
    waveFlag(group, 2.6, 1.6, 0xc83030, SIDE.kGate.x + 1.4, gy(SIDE.kGate.x, SIDE.kGate.z) + 7.2, SIDE.kGate.z);
    cyl(0.12, 0.14, 7.6, woodDk, fixed, SIDE.kGate.x, gy(SIDE.kGate.x, SIDE.kGate.z) + 3.8, SIDE.kGate.z, 5);
    glowRing(group, SIDE.kGate.x, SIDE.kGate.z, 0xff6a5a, 1.6);
    buildings++;
  }

  // ---------- Kragor's Castle: a mound with a keep, four towers, banners and the dark gate ----------
  {
    const P = CASTLE_K, y = gy(P.x, P.z), vz = P.z - 40;
    box(46, 22, 24, stoneDk, fixed, P.x, y + 11, vz); box(48, 1, 26, stone, fixed, P.x, y + 22.5, vz);
    for (let k = 0; k < 14; k++) box(2, 1.6, 2, stoneLt, fixed, P.x - 22 + k * 3.4, y + 23.8, vz + 12);
    for (const [dx, dz] of [[-26, 10], [26, 10], [-26, -14], [26, -14]]) tower(P.x + dx, vz + dz, 5, 26, black);
    tower(P.x, vz - 6, 7, 38, purple);
    for (const dx of [-14, 14]) { const b = box(2.6, 7, 0.2, purple, fixed, P.x + dx, y + 16, vz + 12.2); void b; box(2.6, 0.8, 0.25, gold, fixed, P.x + dx, y + 19.5, vz + 12.25); }
    box(10, 12, 0.8, black, fixed, P.x, y + 6, vz + 12.2); box(10.4, 0.8, 1, stoneLt, fixed, P.x, y + 12.2, vz + 12.2);
    sign(fixed, "Kragor's Castle", 9, 1.6, P.x, y + 14.5, vz + 12.9, '#1c1418', '#e8a0ff', '#b02ad0');
    addRectCollider(P.x, vz, 48, 26, 0, 1.5); buildings++;
    for (const [dx, dz] of [[-14, 14], [14, 14], [0, 22]]) torch(P.x + dx, P.z + dz, 1.4);
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28, x = P.x + Math.cos(a) * 26, z = P.z + Math.sin(a) * 18 + 4; if (z < vz + 16) continue; cone(2.2, 3 + (i % 2) * 2, i % 2 ? stoneDk : stone, fixed, x, gy(x, z) + 1.5, z, 5); addCollider(x, z, 1.8); }
    const flag = waveFlag(group, 3, 2, 0xb02ad0, P.x, y + 40, vz - 6); void flag;
  }

  // ---------- glowing quest things (gold rings mark the places to walk into) ----------
  SIDE.kbanners.forEach((p, i) => { banner(p.x, p.z, i % 2 ? blue : red, 4.4); glowRing(group, p.x, p.z, 0xffd23a, 1.4); });
  SIDE.lances.forEach((p, i) => { const y = gy(p.x, p.z); const l = cyl(0.12, 0.12, 5, red, fixed, p.x, y + 0.5, p.z, 6); l.rotation.z = Math.PI / 2; l.rotation.y = i; cone(0.2, 0.7, matP(0xc8c8d8), fixed, p.x + 2.6, y + 0.5, p.z, 6).rotation.z = -Math.PI / 2; glowRing(group, p.x, p.z, 0xff7a7a, 1.4); });
  SIDE.ingots.forEach((p, i) => { const y = gy(p.x, p.z); for (let k = 0; k < 3; k++) box(1.2, 0.4, 0.6, matP(0xa8b0c0), fixed, p.x + (k - 1) * 0.5, y + 0.25 + (k === 1 ? 0.4 : 0), p.z + (k % 2) * 0.3, i); glowRing(group, p.x, p.z, 0xffd23a, 1.2); });
  SIDE.rods.forEach((p, i) => { const y = gy(p.x, p.z); const r = cyl(0.07, 0.1, 3.6, wood, fixed, p.x, y + 1, p.z, 5); r.rotation.z = 0.7 + i * 0.2; box(0.3, 0.3, 0.3, red, fixed, p.x + 1.4, y + 0.3, p.z); glowRing(group, p.x, p.z, 0x7ae8ff, 1.3); });
  SIDE.kbeacons.forEach((p) => { const y = gy(p.x, p.z); cyl(0.9, 1.1, 1.2, stoneDk, fixed, p.x, y + 0.6, p.z, 8); const c = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.2, 6), new THREE.MeshBasicMaterial({ color: 0xff8a2a })); c.position.set(p.x, y + 1.8, p.z); c.userData.keep = true; group.add(c); flicker(c as THREE.Mesh, p.x); glowRing(group, p.x, p.z, 0xffd23a, 1.4); });
  SIDE.flour.forEach((p, i) => { const y = gy(p.x, p.z); at(new THREE.Mesh(new THREE.SphereGeometry(0.8, 8, 6), cream), fixed, p.x, y + 0.7, p.z).scale.set(1, 1.2, 1); box(0.9, 0.2, 0.9, woodDk, fixed, p.x, y + 1.6, p.z, i); glowRing(group, p.x, p.z, 0xffffff, 1.2); });
  SIDE.sheep.forEach((p) => { const y = gy(p.x, p.z); at(new THREE.Mesh(new THREE.SphereGeometry(0.8, 8, 6), white), fixed, p.x, y + 0.9, p.z).scale.set(1.3, 1, 1); at(new THREE.Mesh(new THREE.SphereGeometry(0.35, 6, 5), black), fixed, p.x + 1, y + 1, p.z); for (const [dx, dz] of [[-0.5, -0.3], [0.5, -0.3], [-0.5, 0.3], [0.5, 0.3]]) cyl(0.08, 0.08, 0.6, black, fixed, p.x + dx, y + 0.3, p.z + dz, 4); glowRing(group, p.x, p.z, 0x7aff8a, 1.3); });

  // ---------- signposts ----------
  const post = (x: number, z: number, text: string) => { cyl(0.15, 0.18, 3.2, woodDk, fixed, x, gy(x, z) + 1.6, z, 5); sign(fixed, text, 4.8, 0.9, x, gy(x, z) + 3.4, z, '#3a2616', '#fff4d0', '#e0b030'); };
  post(TOWN_K.x + 6, TOWN_K.z - 46, 'Castle  >'); post(C.x - 62, C.z + 20, 'Jousting  <'); post(C.x + 62, C.z + 28, 'Lake  >'); post(PORTAL_K.x + 5, PORTAL_K.z - 4, 'Home  <');

  // ---------- the glowing ring that leads home ----------
  const portal = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(3, 0.35, 10, 36), new THREE.MeshBasicMaterial({ color: 0xffd23a }));
  const film = new THREE.Mesh(new THREE.CircleGeometry(2.8, 32), new THREE.MeshBasicMaterial({ color: 0xfff3b0, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false }));
  portal.add(ring, film); portal.position.set(PORTAL_K.x, gy(PORTAL_K.x, PORTAL_K.z) + 3.4, PORTAL_K.z); group.add(portal);
  sign(fixed, 'Way home', 5, 1, PORTAL_K.x, gy(PORTAL_K.x, PORTAL_K.z) + 7.4, PORTAL_K.z, '#2a2a22', '#ffe27a', '#e0b030');
  animated.push((t) => { portal.rotation.y = t * 0.8; ring.rotation.z = t; film.scale.setScalar(1 + Math.sin(t * 3) * 0.05); });

  // ---------- drifting leaves and a few small flags over the town ----------
  const leaves: THREE.Mesh[] = [];
  const leafGeo = new THREE.PlaneGeometry(0.3, 0.22), leafMat = new THREE.MeshBasicMaterial({ color: 0xe8b030, side: THREE.DoubleSide });
  for (let i = 0; i < 30; i++) { const m = new THREE.Mesh(leafGeo, leafMat); m.userData.keep = true; group.add(m); leaves.push(m); }
  animated.push((t) => {
    leaves.forEach((m, i) => {
      const k = (t * 0.1 + i * 0.173) % 1, a = i * 2.4, r = 20 + (i * 13) % 60;
      const x = TOWN_K.x + Math.cos(a) * r + Math.sin(t * 0.7 + i) * 2, z = TOWN_K.z - 20 + Math.sin(a) * r * 0.8 - (i % 4) * 25;
      m.position.set(x, gy(x, z) + 9 * (1 - k) + 0.3, z); m.rotation.set(t * 2 + i, t * 1.3, 0);
    });
  });

  paintVertexColors(fixed);
  group.add(mergeStatic(fixed));
  registerAnimation((t) => { if (group.visible) animated.forEach((f) => f(t)); });
  scene.add(group);
  addLandDetail(group, 'K');
  return { group, update: () => {}, counts: { buildings, trees, towers } };
}

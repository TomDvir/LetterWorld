import { addLandDetail } from './groundDetail';
import * as THREE from 'three';
import { LAND_Q_CENTER as C } from '../world/lands';
import { TOMB_Q, QUARRY_Q, GATE_Q, DUNES_Q, OASIS_Q, LAND_Q_RADIUS, PORTAL_Q, ROAD_Q, TOWN_Q, PYR_Q, heightQ } from '../world/landQ';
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

/** Ground colours: golden sand with paler ripples, dark mud round the oasis, green reeds, a mud-brick yard in the village, limestone round the pyramid, dark stone round the tomb. */
function groundColor(x: number, z: number): number[] {
  const d = dist(x, z, C);
  let c = rgb(0xe8c880);
  c = mix(c, rgb(0xf2dca0), 0.5 + 0.5 * Math.sin(x * 0.08 + Math.sin(z * 0.06) * 2.2));
  c = mix(c, rgb(0xc8a468), (1 - smooth(TOWN_Q.r * 0.6, TOWN_Q.r * 1.1, dist(x, z, TOWN_Q))) * 0.6);
  c = mix(c, rgb(0xf0d48c), (1 - smooth(DUNES_Q.r * 0.5, DUNES_Q.r * 1.1, dist(x, z, DUNES_Q))) * 0.5);
  c = mix(c, rgb(0x5a9a50), (1 - smooth(8, 26, dist(x, z, { x: OASIS_Q.x + 14, z: OASIS_Q.z + 4 }))) * 0.8);
  c = mix(c, rgb(0xd8c8a0), (1 - smooth(PYR_Q.r * 0.3, PYR_Q.r * 1.0, dist(x, z, PYR_Q))) * 0.6);
  c = mix(c, rgb(0xb89868), (1 - smooth(QUARRY_Q.r * 0.5, QUARRY_Q.r * 1.1, dist(x, z, QUARRY_Q))) * 0.7);
  c = mix(c, rgb(0xcab07a), (1 - smooth(GATE_Q.r * 0.4, GATE_Q.r * 0.8, dist(x, z, GATE_Q))) * 0.6);
  c = mix(c, rgb(0x8a7a60), (1 - smooth(TOMB_Q.r * 0.4, TOMB_Q.r * 1.2, dist(x, z, TOMB_Q))) * 0.8);
  if (Math.abs(x - C.x) < 5 && z < C.z + 60 && z > C.z - 235) c = mix(c, rgb(0xb89458), 0.6 * (1 - smooth(2.5, 5, Math.abs(x - C.x))));        // the packed Sand Road
  if (d > LAND_Q_RADIUS - 20) c = mix(c, rgb(0xd0a860), smooth(LAND_Q_RADIUS - 20, LAND_Q_RADIUS + 40, d));
  return c;
}

function buildTerrain(): THREE.Mesh {
  const size = 820, seg = 164;
  const g = new THREE.PlaneGeometry(size, size, seg, seg).rotateX(-Math.PI / 2).translate(C.x, 0, C.z);
  const pos = g.getAttribute('position'), cols = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    pos.setY(i, heightQ(x, z));
    const c = groundColor(x, z);
    cols[i * 3] = c[0]; cols[i * 3 + 1] = c[1]; cols[i * 3 + 2] = c[2];
  }
  g.setAttribute('color', new THREE.BufferAttribute(cols, 3)); g.computeVertexNormals();
  return new THREE.Mesh(g, new THREE.MeshToonMaterial({ vertexColors: true }));
}

export interface LandQ { group: THREE.Group; update: (t: number) => void; counts: { buildings: number; trees: number; towers: number } }

const gy = (x: number, z: number) => heightQ(x, z);
const glowRing = (parent: THREE.Object3D, x: number, z: number, color = 0xffd23a, r = 0.9) => {
  const m = new THREE.Mesh(new THREE.TorusGeometry(r, 0.07, 5, 18), new THREE.MeshBasicMaterial({ color })); m.rotation.x = Math.PI / 2; m.position.set(x, gy(x, z) + 0.25, z); m.userData.keep = true; parent.add(m); return m;
};

export function buildLandQ(scene: THREE.Scene): LandQ {
  const group = new THREE.Group();
  group.add(buildTerrain());
  const fixed = new THREE.Group();
  const rng = new Rng(9900);
  const mud = matP(0xd8b078), mudDk = matP(0xa88050), limestone = matP(0xf0e0b8), limeDk = matP(0xc8b488), sandstone = matP(0xd0a458), gold = matP(0xf0c030), goldDk = matP(0xb88a20), woodC = matP(0x8a5a30), woodDk = matP(0x4e3320),
    palmG = matP(0x3f9a3a), palmLt = matP(0x5aba4a), blue = matP(0x2a6ad0), turq = matP(0x20b0b0), red = matP(0xc83a2a), cream = matP(0xf4ecd0), black = matP(0x1a1a20), water = matP(0x3aa8d8), stone = matP(0x8a8478), stoneDk = matP(0x5a564c), clay = matP(0xc8683a), pink = matP(0xf08ac0), white = matP(0xffffff);
  let buildings = 0, trees = 0, towers = 0;
  const animated: ((t: number) => void)[] = [];

  // ---------- blowing sand: one Points object ----------
  {
    const n = 200, pos = new Float32Array(n * 3), seed = new Float32Array(n);
    for (let i = 0; i < n; i++) { seed[i] = rng.range(0, 1); pos[i * 3] = C.x + rng.range(-160, 160); pos[i * 3 + 1] = rng.range(0, 14); pos[i * 3 + 2] = C.z + rng.range(-100, 200); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const dust = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xf0d090, size: 3, sizeAttenuation: false })); dust.userData.keep = true; dust.frustumCulled = false; group.add(dust);
    animated.push((t) => { const a = g.getAttribute('position') as THREE.BufferAttribute; for (let i = 0; i < n; i++) { a.setX(i, C.x - 160 + (((pos[i * 3] - C.x + 160) + t * (4 + seed[i] * 4)) % 320 + 320) % 320); a.setY(i, pos[i * 3 + 1] + Math.sin(t + i) * 0.6); } a.needsUpdate = true; });
  }

  // ---------- helpers ----------
  const palm = (x: number, z: number, s = 1) => {                                                   // a date palm: bent trunk and a star of leaves
    const y = gy(x, z), lean = ((x * 7 + z * 3) % 10) / 10 - 0.5;
    for (let k = 0; k < 4; k++) cyl(0.3 * s, 0.38 * s, 1.8 * s, woodC, fixed, x + lean * 0.5 * k * s, y + (0.9 + k * 1.6) * s, z, 6);
    for (let k = 0; k < 6; k++) { const a = k / 6 * 6.28, m = cone(0.55 * s, 3.8 * s, k % 2 ? palmG : palmLt, fixed, x + lean * 2 * s + Math.cos(a) * 1.5 * s, y + 6.7 * s, z + Math.sin(a) * 1.5 * s, 4); m.rotation.set(Math.sin(a) * 1.15, 0, -Math.cos(a) * 1.15); }
    for (let k = 0; k < 3; k++) at(new THREE.Mesh(new THREE.SphereGeometry(0.22 * s, 4, 3), clay), fixed, x + lean * 2 * s + (k - 1) * 0.35 * s, y + 6.2 * s, z + 0.3 * s);
    addCollider(x, z, 0.6 * s); trees++;
  };
  const house = (x: number, z: number, ry = 0, w = 6.5, d = 5) => {                                 // a flat-roofed mud-brick house with a striped awning
    const y = gy(x, z);
    box(w, 3, d, mud, fixed, x, y + 1.5, z, ry); box(w + 0.5, 0.4, d + 0.5, mudDk, fixed, x, y + 3.2, z, ry); box(w * 0.4, 1.2, d * 0.4, mud, fixed, x + Math.cos(ry) * w * 0.15, y + 4, z - Math.sin(ry) * w * 0.15, ry);
    const fx = Math.sin(ry), fz = Math.cos(ry);
    box(1.3, 2, 0.15, woodDk, fixed, x + fx * (d / 2 + 0.03), y + 1, z + fz * (d / 2 + 0.03), ry);
    box(1.1, 0.9, 0.12, turq, fixed, x + fx * (d / 2 + 0.03) + Math.cos(ry) * 2.1, y + 2, z + fz * (d / 2 + 0.03) - Math.sin(ry) * 2.1, ry);
    box(w * 0.8, 0.12, 1.6, i2c(x), fixed, x + fx * (d / 2 + 0.9), y + 2.6, z + fz * (d / 2 + 0.9), ry).rotation.x = 0.15;
    addRectCollider(x, z, w + 0.4, d + 0.4, ry, 1.2); buildings++;
  };
  const i2c = (v: number) => ((Math.floor(Math.abs(v)) % 3) === 0 ? red : (Math.floor(Math.abs(v)) % 3) === 1 ? blue : cream);
  const obelisk = (x: number, z: number, s = 1) => {                                                // a tall four-sided obelisk with a golden tip
    const y = gy(x, z);
    cyl(0.9 * s, 1.3 * s, 11 * s, limestone, fixed, x, y + 5.5 * s, z, 4).rotation.y = Math.PI / 4; cone(0.9 * s, 1.8 * s, gold, fixed, x, y + 11.9 * s, z, 4).rotation.y = Math.PI / 4;
    box(3.2 * s, 0.7 * s, 3.2 * s, limeDk, fixed, x, y + 0.35 * s, z); addCollider(x, z, 1.6 * s);
  };
  const sphinxish = (x: number, z: number, ry = 0, s = 1) => {                                      // a lion with a pharaoh head (a statue)
    const y = gy(x, z), fx = Math.sin(ry), fz = Math.cos(ry);
    box(4 * s, 2 * s, 9 * s, sandstone, fixed, x, y + 1 * s, z, ry); box(3 * s, 2.4 * s, 3 * s, sandstone, fixed, x + fx * 4 * s, y + 3 * s, z + fz * 4 * s, ry);
    at(new THREE.Mesh(new THREE.SphereGeometry(1.2 * s, 8, 6), sandstone), fixed, x + fx * 4.2 * s, y + 5.2 * s, z + fz * 4.2 * s); box(2.6 * s, 0.5 * s, 2.6 * s, blue, fixed, x + fx * 4.2 * s, y + 5.9 * s, z + fz * 4.2 * s, ry);
    addRectCollider(x, z, 4.4 * s, 9.4 * s, ry, 1.2);
  };
  const jackal = (x: number, z: number, ry = 0) => {                                                // a black jackal statue on a pedestal
    const y = gy(x, z); box(1.6, 0.8, 1.6, limeDk, fixed, x, y + 0.4, z, ry); box(0.8, 1.6, 1.2, black, fixed, x, y + 1.6, z, ry);
    cone(0.35, 1, black, fixed, x + Math.sin(ry) * 0.3, y + 2.9, z + Math.cos(ry) * 0.3, 4); addCollider(x, z, 1);
  };
  const brazier = (x: number, z: number, s = 1) => {
    const y = gy(x, z); cyl(0.2 * s, 0.3 * s, 1.8 * s, goldDk, fixed, x, y + 0.9 * s, z, 6); cyl(0.7 * s, 0.4 * s, 0.5 * s, gold, fixed, x, y + 2 * s, z, 8);
    const f = cone(0.55 * s, 1.4 * s, new THREE.MeshBasicMaterial({ color: 0xff8a2a }), group, x, y + 2.9 * s, z, 7); f.userData.keep = true; flicker(f, x);
  };
  const crate = (x: number, z: number, s = 1) => { box(1.4 * s, 1.1 * s, 1.4 * s, woodC, fixed, x, gy(x, z) + 0.55 * s, z, x); addCollider(x, z, 1 * s); };
  const mound = (x: number, z: number, s = 1) => { at(new THREE.Mesh(new THREE.SphereGeometry(5 * s, 10, 6, 0, 6.28, 0, 1.2), matP(0xf0d48c)), fixed, x, gy(x, z) - 0.8, z).scale.set(1.8, 0.45, 1.2); };
  const clear = (x: number, z: number, pad = 10) => [TOWN_Q, DUNES_Q, OASIS_Q, PYR_Q, GATE_Q, TOMB_Q].every((p) => dist(x, z, p) > p.r + pad - 12) && Math.abs(x - C.x) > 7;
  const isQuestSpot = (x: number, z: number, r = 5) => ([] as { x: number; z: number }[]).concat(SIDE.qscarabs, SIDE.qjars, SIDE.qtablets, SIDE.qlotus, SIDE.qtorches, SIDE.qpapyrus, SIDE.qcats).some((p) => dist(x, z, p) < r);

  // ---------- Qadira Village: mud-brick houses round a square, a market, a well, an obelisk, palms ----------
  {
    const P = TOWN_Q;
    for (let i = 0; i < 10; i++) {
      const a = i / 10 * Math.PI * 2 + 0.3, x = P.x + Math.cos(a) * 38, z = P.z + Math.sin(a) * 30;
      if (dist(x, z, SIDE.qira) < 14 || dist(x, z, SIDE.qadir) < 10 || dist(x, z, SIDE.quico) < 8 || dist(x, z, SIDE.quentin) < 8 || dist(x, z, SIDE.qiana) < 8) continue;
      house(x, z, -a + Math.PI / 2 + Math.PI, 6 + (i % 3) * 0.7, 5);
    }
    sign(fixed, 'Qadira', 6.4, 1.1, P.x, gy(P.x, P.z - 40) + 7.4, P.z - 40, '#4a2a08', '#ffe8a0', '#e8a030');
    cyl(0.25, 0.3, 7, woodDk, fixed, P.x - 3.5, gy(P.x - 3.5, P.z - 40) + 3.5, P.z - 40, 6); cyl(0.25, 0.3, 7, woodDk, fixed, P.x + 3.5, gy(P.x + 3.5, P.z - 40) + 3.5, P.z - 40, 6);
    for (const [dx, dz, c] of [[-22, 10, red], [-8, 14, blue], [8, 14, turq]] as [number, number, THREE.Material][]) {          // the market: three stalls with striped awnings
      const x = P.x + dx, z = P.z + dz, y = gy(x, z);
      box(4.2, 1, 2, woodC, fixed, x, y + 0.5, z); for (const s of [-1, 1]) cyl(0.12, 0.12, 2.8, woodDk, fixed, x + s * 1.9, y + 1.4, z - 0.8, 5);
      box(4.8, 0.15, 3, c, fixed, x, y + 2.9, z - 0.3).rotation.x = 0.2;
      for (let k = 0; k < 4; k++) cyl(0.35, 0.3, 0.6, k % 2 ? clay : gold, fixed, x - 1.2 + k * 0.8, y + 1.3, z, 7);
      addRectCollider(x, z, 4.4, 2.2, 0, 1.2);
    }
    sign(fixed, "Qalima's shop", 4.6, 1, P.x - 22, gy(P.x - 22, P.z + 10) + 4.1, P.z + 10, '#4a2a08', '#ffe8a0', '#e8a030');
    obelisk(P.x + 6, P.z - 4, 1.1);
    const wy = gy(P.x + 18, P.z + 22); cyl(1.6, 1.8, 1.2, limeDk, fixed, P.x + 18, wy + 0.6, P.z + 22, 10); addCollider(P.x + 18, P.z + 22, 1.9);
    palm(P.x - 24, P.z + 26, 1.1); palm(P.x + 24, P.z + 8, 1); palm(P.x - 2, P.z + 28, 0.9);
    for (let k = 0; k < 4; k++) crate(P.x + 28 + (k % 2) * 1.6, P.z - 8 + (k > 1 ? 1.6 : 0), 0.9);
    waveFlag(group, 1.6, 3.4, 0xe8a030, P.x + 16, gy(P.x + 16, P.z - 20) + 9.6, P.z - 20); cyl(0.12, 0.14, 9, woodDk, fixed, P.x + 15.2, gy(P.x + 15.2, P.z - 20) + 4.5, P.z - 20, 5);
    for (const s of [-1, 1]) brazier(P.x + s * 7, P.z - 36, 1);
    buildings++;
  }

  // ---------- the Golden Dunes: big soft dunes, a caravan tent, dry shrubs ----------
  {
    const P = DUNES_Q;
    for (let i = 0; i < 10; i++) { const a = rng.range(0, 6.28), r = rng.range(8, P.r + 16), x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r; if (isQuestSpot(x, z, 8) || dist(x, z, SIDE.qadir) < 8 || dist(x, z, SIDE.jarGuard) < 8) continue; mound(x, z, rng.range(0.8, 1.4)); }
    const tx = P.x - 28, tz = P.z - 22, ty = gy(tx, tz); cone(5, 4.6, red, fixed, tx, ty + 2.3, tz, 4).rotation.y = Math.PI / 4; box(1.4, 2.4, 0.1, black, fixed, tx, ty + 1.2, tz + 3.4); addCollider(tx, tz, 3.8); buildings++;
    for (let k = 0; k < 3; k++) crate(tx + 7 + k * 1.8, tz + 2, 0.9);
    for (let i = 0; i < 10; i++) { const a = rng.range(0, 6.28), r = rng.range(12, P.r + 18), x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r; if (isQuestSpot(x, z, 6) || dist(x, z, SIDE.jarGuard) < 7) continue; at(new THREE.Mesh(new THREE.SphereGeometry(rng.range(0.7, 1.2), 5, 4), matP(0x9a9a4a)), fixed, x, gy(x, z) + 0.5, z); }
    for (let k = 0; k < 3; k++) { const a = k * 2.1 + 0.5, x = P.x + Math.cos(a) * 34, z = P.z + Math.sin(a) * 28; if (isQuestSpot(x, z, 6)) continue; palm(x, z, 1); }
    sign(fixed, 'Golden Dunes', 5.4, 0.9, P.x, gy(P.x, P.z + 32) + 4.5, P.z + 32, '#4a2a08', '#ffe8a0', '#e8a030');
  }

  // ---------- Qasr Oasis: a round blue pool, a ring of palms and reeds, a little shrine ----------
  {
    const P = OASIS_Q, px = P.x + 14, pz = P.z + 4, py = gy(px, pz);
    cyl(17, 17, 0.2, water, fixed, px, py + 2.45, pz, 28);
    for (let k = 0; k < 5; k++) { const a = k * 1.25 + 0.3; cyl(1.3, 1.3, 0.05, pink, fixed, px + Math.cos(a) * 7, py + 2.58, pz + Math.sin(a) * 7, 8); }
    for (let i = 0; i < 16; i++) { const a = i / 16 * 6.28, x = px + Math.cos(a) * 18.5, z = pz + Math.sin(a) * 18.5; if (i % 4 === 0) palm(x, z, 1.1); else { cyl(0.1, 0.1, 2.4, palmG, fixed, x, gy(x, z) + 1.2, z, 4); cyl(0.2, 0.2, 0.6, woodC, fixed, x, gy(x, z) + 2.4, z, 5); } }
    const sx = P.x - 30, sz = P.z + 26, sy = gy(sx, sz);                                             // a small shrine with four pillars
    box(7, 0.5, 6, limeDk, fixed, sx, sy + 0.25, sz); for (const [dx, dz] of [[-2.6, -2], [2.6, -2], [-2.6, 2], [2.6, 2]]) { cyl(0.4, 0.45, 4, limestone, fixed, sx + dx, sy + 2.5, sz + dz, 8); addCollider(sx + dx, sz + dz, 0.6); } box(7.6, 0.6, 6.6, limestone, fixed, sx, sy + 4.8, sz); buildings++;
    for (let i = 0; i < 8; i++) { const a = rng.range(0, 6.28), r = rng.range(26, P.r + 20), x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r; if (dist(x, z, { x: px, z: pz }) < 24 || isQuestSpot(x, z, 6) || dist(x, z, SIDE.qamar) < 6 || dist(x, z, SIDE.lotusGuard) < 6 || dist(x, z, { x: sx, z: sz }) < 8) continue; palm(x, z, rng.range(0.9, 1.2)); }
    sign(fixed, 'Qasr Oasis', 4.6, 0.9, P.x, gy(P.x, P.z + 34) + 4.5, P.z + 34, '#4a2a08', '#ffe8a0', '#e8a030');
  }

  // ---------- Pyramid Hill: a great pyramid, a sphinx, torch posts ----------
  {
    const P = PYR_Q, y = gy(P.x, P.z);
    cone(24, 26, limestone, fixed, P.x, y + 13.5, P.z - 6, 4).rotation.y = Math.PI / 4; cone(3.2, 4, gold, fixed, P.x, y + 28, P.z - 6, 4).rotation.y = Math.PI / 4; box(28, 1.4, 28, limeDk, fixed, P.x, y + 0.7, P.z - 6);
    addCollider(P.x, P.z - 6, 17); addCollider(P.x - 12, P.z, 5); addCollider(P.x + 12, P.z, 5); addCollider(P.x, P.z + 2, 6); addCollider(P.x, P.z - 14, 9);
    box(6, 7, 0.5, black, fixed, P.x, y + 3.5, P.z + 8.1);
    sphinxish(P.x - 6, P.z + 34, 0, 0.9);
    for (let i = 0; i < 10; i++) { const x = P.x - 6 + i * 0.5, z = P.z + 40 - i * 1.5; if (i > 3) box(5, 0.4, 1.2, limeDk, fixed, x, gy(x, z) + 0.2, z, 0.1); }
    for (const s of [-1, 1]) brazier(P.x + s * 14, P.z + 24, 1.1);
    sign(fixed, 'Pyramid Hill', 5, 0.9, P.x + 14, y + 3.5, P.z + 38, '#4a2a08', '#ffe8a0', '#e8a030');
    for (let k = 0; k < 4; k++) { const a = k / 4 * 6.28 + 0.8, x = P.x + Math.cos(a) * 40, z = P.z + Math.sin(a) * 36; if (dist(x, z, SIDE.qetu) < 7 || dist(x, z, SIDE.pyrGuard) < 8 || isQuestSpot(x, z, 6)) continue; palm(x, z, 1.1); }
    buildings++; towers++;
  }

  // ---------- the Quarry: stacked blocks, a lying obelisk, ramps, crates and a crane ----------
  {
    const P = QUARRY_Q;
    for (let i = 0; i < 26; i++) {
      const a = rng.range(0, 6.28), r = rng.range(6, P.r + 14), x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r;
      if (isQuestSpot(x, z, 5) || dist(x, z, SIDE.qasim) < 8 || dist(x, z, SIDE.tabletGuard) < 8) continue;
      const s = rng.range(1.6, 3.4); box(s * 1.3, s, s, i % 2 ? limestone : sandstone, fixed, x, gy(x, z) + s / 2, z, rng.range(0, 3)); addCollider(x, z, s * 0.9);
    }
    const ox = P.x + 22, oz = P.z - 22; cyl(1, 1.5, 14, limestone, fixed, ox, gy(ox, oz) + 1.2, oz, 4).rotation.set(0, 0.6, Math.PI / 2); addCollider(ox, oz, 2.6);
    const cx = P.x - 26, cz = P.z - 20, cy = gy(cx, cz); cyl(0.3, 0.4, 9, woodDk, fixed, cx, cy + 4.5, cz, 5); box(10, 0.4, 0.4, woodDk, fixed, cx + 3, cy + 9, cz); cyl(0.05, 0.05, 5, black, fixed, cx + 7, cy + 6.5, cz, 3); box(1.8, 1.4, 1.8, limestone, fixed, cx + 7, cy + 3.4, cz); addCollider(cx, cz, 1);
    for (let k = 0; k < 4; k++) crate(P.x + 30 + (k % 2) * 1.6, P.z + 14 + (k > 1 ? 1.6 : 0), 1);
    sign(fixed, 'Quarry', 4, 0.9, P.x, gy(P.x, P.z + 30) + 4.5, P.z + 30, '#4a2a08', '#ffe8a0', '#e8a030');
    buildings++;
  }

  // ---------- the Sand Road: obelisks, braziers, palms, jackal statues ----------
  for (let k = 0; k < 16; k++) {
    const z = C.z + 28 - k * 15;
    for (const side of [-1, 1]) {
      const x = C.x + side * (9 + (k % 3) * 1.6);
      if (z < GATE_Q.z + 8 && z > GATE_Q.z - 8) continue;
      if (isQuestSpot(x, z, 4)) continue;
      if (k % 4 === 0) brazier(C.x + side * 7, z, 1); else if (k % 4 === 2) jackal(C.x + side * 8, z, side * 1.57); else if (k % 2) palm(x, z, 0.9); else crate(x, z, 0.9);
    }
  }
  for (let i = 0; i < 70; i++) {
    const a = rng.range(0, 6.28), r = rng.range(60, 300), x = C.x + Math.cos(a) * r, z = C.z + Math.sin(a) * r;
    if (!clear(x, z, 12) || dist(x, z, QUARRY_Q) < QUARRY_Q.r + 10 || dist(x, z, ROAD_Q) < 20 || isQuestSpot(x, z, 5) || dist(x, z, OASIS_Q) < OASIS_Q.r + 14 || dist(x, z, DUNES_Q) < DUNES_Q.r + 10) continue;
    if (i % 3 === 0) palm(x, z, rng.range(0.9, 1.3)); else if (i % 3 === 1) mound(x, z, rng.range(0.8, 1.5)); else if (i % 7 === 2) obelisk(x, z, 0.9); else at(new THREE.Mesh(new THREE.DodecahedronGeometry(1.5, 0), sandstone), fixed, x, gy(x, z) + 0.7, z);
  }

  // ---------- the Sun Gate: two tapering pylons joined by a lintel with a golden sun disc ----------
  {
    const P = GATE_Q, gz = P.z - 4, y = gy(P.x, gz);
    for (const s of [-1, 1]) {
      const x = P.x + s * 11; cyl(3.2, 4.2, 18, limestone, fixed, x, gy(x, gz) + 9, gz, 4).rotation.y = Math.PI / 4; box(6.4, 1, 3.6, gold, fixed, x, gy(x, gz) + 18.4, gz); addCollider(x, gz, 3.6); brazier(P.x + s * 7, gz + 5, 1.3);
      for (let i = 0; i < 6; i++) { const wx = P.x + s * (18 + i * 8), wz = gz + Math.sin(i) * 1.5; box(7, 5 + (i % 2) * 1.5, 3, i % 2 ? limestone : sandstone, fixed, wx, gy(wx, wz) + 2.7, wz); addCollider(wx, wz, 3.8); }
    }
    box(24, 2.6, 3.4, sandstone, fixed, P.x, y + 17, gz); box(22, 0.6, 3.6, gold, fixed, P.x, y + 18.6, gz);
    const sun = new THREE.Mesh(new THREE.TorusGeometry(2.4, 0.4, 6, 20), new THREE.MeshBasicMaterial({ color: 0xffc830 })); sun.position.set(P.x, y + 21, gz + 1.8); sun.userData.keep = true; group.add(sun);
    sign(fixed, 'Sun Gate', 6, 1.2, P.x, y + 17, gz + 1.9, '#3a1a04', '#ffe8a0', '#e8a030');
    waveFlag(group, 2.6, 1.6, 0xe8a030, SIDE.qGate.x + 1.4, gy(SIDE.qGate.x, SIDE.qGate.z) + 7.2, SIDE.qGate.z);
    cyl(0.12, 0.14, 7.6, woodDk, fixed, SIDE.qGate.x, gy(SIDE.qGate.x, SIDE.qGate.z) + 3.8, SIDE.qGate.z, 5);
    glowRing(group, SIDE.qGate.x, SIDE.qGate.z, 0xffd23a, 1.6);
    buildings++;
  }

  // ---------- Qazar's Tomb: a stepped pyramid with a temple front, colossal statues and braziers ----------
  {
    const P = TOMB_Q, y = gy(P.x, P.z), vz = P.z - 40;
    for (let k = 0; k < 5; k++) box(46 - k * 8, 7, 28 - k * 4.5, k % 2 ? limestone : sandstone, fixed, P.x, y + 3.5 + k * 7, vz - k * 0.5);
    cone(5, 6, gold, fixed, P.x, y + 38, vz - 2, 4).rotation.y = Math.PI / 4;
    addRectCollider(P.x, vz, 46, 28, 0, 1.5);
    for (const s of [-1, 1]) { const x = P.x + s * 16; box(5, 16, 5, limeDk, fixed, x, y + 8, vz + 16); at(new THREE.Mesh(new THREE.SphereGeometry(2.4, 8, 6), limestone), fixed, x, y + 18.5, vz + 16); box(5.2, 0.8, 5.2, blue, fixed, x, y + 20.6, vz + 16); addCollider(x, vz + 16, 3.2); brazier(P.x + s * 7, vz + 18, 1.3); }
    box(9, 11, 0.8, black, fixed, P.x, y + 5.5, vz + 14.4); box(10, 1, 1, gold, fixed, P.x, y + 11.5, vz + 14.4);
    sign(fixed, "Qazar's Tomb", 9, 1.6, P.x, y + 14.5, vz + 15.4, '#2a1204', '#ffe8a0', '#e8a030');
    towers++; buildings++;
    for (const [dx, dz] of [[-14, 14], [14, 14], [0, 22]]) brazier(P.x + dx, P.z + dz, 1.2);
    for (let i = 0; i < 4; i++) { const a = i / 4 * 6.28 + 0.4, x = P.x + Math.cos(a) * 30, z = P.z + Math.sin(a) * 16 + 6; if (z < vz + 22) continue; jackal(x, z, a); }
    waveFlag(group, 3, 2, 0xe8a030, P.x, y + 50, vz - 2); cyl(0.2, 0.25, 8, stoneDk, fixed, P.x, y + 46, vz - 2, 5);
  }

  // ---------- glowing quest things (gold rings mark the places to walk into) ----------
  SIDE.qscarabs.forEach((p) => { const y = gy(p.x, p.z); cyl(0.5, 0.6, 1.2, limeDk, fixed, p.x, y + 0.6, p.z, 4); const s = new THREE.Mesh(new THREE.SphereGeometry(0.7, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffd23a })); s.scale.set(1, 0.7, 1.3); s.position.set(p.x, y + 2, p.z); s.userData.keep = true; group.add(s); animated.push((t) => { s.rotation.y = t; }); glowRing(group, p.x, p.z, 0xffd23a, 1.5); });
  SIDE.qjars.forEach((p) => { const y = gy(p.x, p.z); at(new THREE.Mesh(new THREE.SphereGeometry(0.8, 8, 6), clay), fixed, p.x, y + 0.8, p.z).scale.set(1, 1.2, 1); cyl(0.4, 0.5, 0.5, clay, fixed, p.x, y + 1.9, p.z, 8); glowRing(group, p.x, p.z, 0xffd23a, 1.4); });
  SIDE.qtablets.forEach((p, i) => { const y = gy(p.x, p.z); box(1.4, 1.8, 0.4, limestone, fixed, p.x, y + 0.9, p.z, i); for (let k = 0; k < 3; k++) box(0.9, 0.12, 0.45, goldDk, fixed, p.x, y + 0.5 + k * 0.4, p.z, i); glowRing(group, p.x, p.z, 0xffd23a, 1.4); });
  SIDE.qlotus.forEach((p) => { const y = gy(p.x, p.z); cyl(1, 1, 0.1, palmG, fixed, p.x, y + 0.1, p.z, 8); for (let k = 0; k < 5; k++) { const a = k * 1.26; cone(0.3, 0.8, pink, fixed, p.x + Math.cos(a) * 0.45, y + 0.5, p.z + Math.sin(a) * 0.45, 5); } glowRing(group, p.x, p.z, 0x7ad0ff, 1.5); });
  SIDE.qtorches.forEach((p) => { brazier(p.x, p.z, 1.1); glowRing(group, p.x, p.z, 0xffd23a, 1.4); });
  SIDE.qpapyrus.forEach((p, i) => { const y = gy(p.x, p.z); cyl(0.3, 0.3, 1.6, cream, fixed, p.x, y + 0.4, p.z, 8).rotation.z = Math.PI / 2; cyl(0.32, 0.32, 0.2, red, fixed, p.x + 0.4, y + 0.4, p.z, 8).rotation.z = Math.PI / 2; glowRing(group, p.x, p.z, 0xffd23a, 1.2); });
  SIDE.qcats.forEach((p) => { const y = gy(p.x, p.z); at(new THREE.Mesh(new THREE.SphereGeometry(0.7, 8, 6), black), fixed, p.x, y + 0.7, p.z).scale.set(1.5, 0.9, 1); at(new THREE.Mesh(new THREE.SphereGeometry(0.42, 6, 5), black), fixed, p.x + 1, y + 1.0, p.z); for (const dz of [-0.2, 0.2]) { cone(0.14, 0.4, black, fixed, p.x + 1, y + 1.5, p.z + dz, 4); at(new THREE.Mesh(new THREE.SphereGeometry(0.07, 4, 3), gold), fixed, p.x + 1.38, y + 1.1, p.z + dz); } glowRing(group, p.x, p.z, 0x7aff8a, 1.3); });

  // ---------- signposts ----------
  const post = (x: number, z: number, text: string) => { cyl(0.15, 0.18, 3.2, woodDk, fixed, x, gy(x, z) + 1.6, z, 5); sign(fixed, text, 4.8, 0.9, x, gy(x, z) + 3.4, z, '#4a2a08', '#ffe8a0', '#e8a030'); };
  post(TOWN_Q.x + 6, TOWN_Q.z - 46, 'Qazar\'s Tomb  >'); post(C.x - 62, C.z + 20, 'Dunes  <'); post(C.x + 62, C.z + 28, 'Oasis  >'); post(PORTAL_Q.x + 5, PORTAL_Q.z - 4, 'Home  <');

  // ---------- the glowing ring that leads home ----------
  const portal = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(3, 0.35, 10, 36), new THREE.MeshBasicMaterial({ color: 0xffd23a }));
  const film = new THREE.Mesh(new THREE.CircleGeometry(2.8, 32), new THREE.MeshBasicMaterial({ color: 0xfff3b0, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false }));
  portal.add(ring, film); portal.position.set(PORTAL_Q.x, gy(PORTAL_Q.x, PORTAL_Q.z) + 3.4, PORTAL_Q.z); group.add(portal);
  sign(fixed, 'Way home', 5, 1, PORTAL_Q.x, gy(PORTAL_Q.x, PORTAL_Q.z) + 7.4, PORTAL_Q.z, '#2a2a22', '#ffe27a', '#e0b030');
  animated.push((t) => { portal.rotation.y = t * 0.8; ring.rotation.z = t; film.scale.setScalar(1 + Math.sin(t * 3) * 0.05); });

  paintVertexColors(fixed);
  group.add(mergeStatic(fixed));
  registerAnimation((t) => { if (group.visible) animated.forEach((f) => f(t)); });
  scene.add(group);
  addLandDetail(group, 'Q');
  return { group, update: () => {}, counts: { buildings, trees, towers } };
}

import { addLandDetail } from './groundDetail';
import * as THREE from 'three';
import { LAND_M_CENTER as C } from '../world/lands';
import { FORTRESS_M, QUARRY_M, GATE_M, CRATERS_M, SOLAR_M, LAND_M_RADIUS, PORTAL_M, ROAD_M, TOWN_M, RADAR_M, heightM } from '../world/landM';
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

/** Ground colours: grey moon dust with darker patches, light metal plates in the base, dark rock in the quarry, rust-red near the fortress, and glowing blue panels' shade at the solar farm. */
function groundColor(x: number, z: number): number[] {
  const d = dist(x, z, C);
  let c = rgb(0xb4b4b8);
  c = mix(c, rgb(0x9a9aa0), 0.5 + 0.5 * Math.sin(x * 0.06 + Math.sin(z * 0.04) * 2));
  c = mix(c, rgb(0xd8dce4), 1 - smooth(TOWN_M.r * 0.7, TOWN_M.r * 1.15, dist(x, z, TOWN_M)));
  c = mix(c, rgb(0x8a8a92), (1 - smooth(CRATERS_M.r * 0.5, CRATERS_M.r * 1.1, dist(x, z, CRATERS_M))) * 0.7);
  c = mix(c, rgb(0x707888), (1 - smooth(10, 30, dist(x, z, { x: SOLAR_M.x + 14, z: SOLAR_M.z + 4 }))) * 0.8);
  c = mix(c, rgb(0xa0a4b0), (1 - smooth(RADAR_M.r * 0.3, RADAR_M.r * 1.0, dist(x, z, RADAR_M))) * 0.7);
  c = mix(c, rgb(0x55525a), (1 - smooth(QUARRY_M.r * 0.5, QUARRY_M.r * 1.1, dist(x, z, QUARRY_M))) * 0.85);
  c = mix(c, rgb(0xc0c4cc), (1 - smooth(GATE_M.r * 0.4, GATE_M.r * 0.8, dist(x, z, GATE_M))) * 0.6);
  c = mix(c, rgb(0x6a4a4a), (1 - smooth(FORTRESS_M.r * 0.4, FORTRESS_M.r * 1.2, dist(x, z, FORTRESS_M))) * 0.9);
  if (Math.abs(x - C.x) < 5 && z < C.z + 60 && z > C.z - 235) c = mix(c, rgb(0x6c6c74), 0.8 * (1 - smooth(2.5, 5, Math.abs(x - C.x))));        // the dark Rover Road tracks
  if (d > LAND_M_RADIUS - 20) c = mix(c, rgb(0x7a7a82), smooth(LAND_M_RADIUS - 20, LAND_M_RADIUS + 40, d));
  return c;
}

function buildTerrain(): THREE.Mesh {
  const size = 820, seg = 164;
  const g = new THREE.PlaneGeometry(size, size, seg, seg).rotateX(-Math.PI / 2).translate(C.x, 0, C.z);
  const pos = g.getAttribute('position'), cols = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    pos.setY(i, heightM(x, z));
    const c = groundColor(x, z);
    cols[i * 3] = c[0]; cols[i * 3 + 1] = c[1]; cols[i * 3 + 2] = c[2];
  }
  g.setAttribute('color', new THREE.BufferAttribute(cols, 3)); g.computeVertexNormals();
  return new THREE.Mesh(g, new THREE.MeshToonMaterial({ vertexColors: true }));
}

export interface LandM { group: THREE.Group; update: (t: number) => void; counts: { buildings: number; trees: number; towers: number } }

const gy = (x: number, z: number) => heightM(x, z);
const glowRing = (parent: THREE.Object3D, x: number, z: number, color = 0xffd23a, r = 0.9) => {
  const m = new THREE.Mesh(new THREE.TorusGeometry(r, 0.07, 5, 18), new THREE.MeshBasicMaterial({ color })); m.rotation.x = Math.PI / 2; m.position.set(x, gy(x, z) + 0.25, z); m.userData.keep = true; parent.add(m); return m;
};

/** The Land of M: a moon base. Meridian Base with glass domes and a rocket pad, the Crater Fields, the Solar Farm, Radar Hill, the Mining Quarry, Rover Road, the Airlock Gate and Mauler's Fortress. */
export function buildLandM(scene: THREE.Scene): LandM {
  const group = new THREE.Group();
  group.add(buildTerrain());
  const fixed = new THREE.Group();
  const rng = new Rng(7600);
  const hull = matP(0xe8ecf4), hullDk = matP(0x9aa0b0), glassM = matP(0x9ad8f0), panel = matP(0x2a4a9a), panelLt = matP(0x4a7ad0), rock = matP(0x6a6a72), rockDk = matP(0x4a4a52), orange = matP(0xff8a2a), red = matP(0xd03030),
    yellow = matP(0xf0c030), green = matP(0x3ac060), black = matP(0x1a1a22), rust = matP(0x7a4a3a), rustDk = matP(0x4a2a2a), metal = matP(0xc0c4cc), white = matP(0xf8f8f8), tyre = matP(0x2a2a30);
  let buildings = 0, trees = 0, towers = 0;
  const animated: ((t: number) => void)[] = [];

  // ---------- the sky: stars and a big blue Earth ----------
  {
    const n = 420, pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const a = rng.range(0, 6.28), e = rng.range(0.1, 1.4), r = 1400; pos[i * 3] = C.x + Math.cos(a) * Math.cos(e) * r; pos[i * 3 + 1] = Math.sin(e) * r * 0.6 + 40; pos[i * 3 + 2] = C.z + Math.sin(a) * Math.cos(e) * r; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const stars = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 5, sizeAttenuation: false, fog: false })); stars.userData.keep = true; stars.frustumCulled = false; group.add(stars);
    const earth = new THREE.Mesh(new THREE.SphereGeometry(70, 20, 14), new THREE.MeshBasicMaterial({ color: 0x3a7ad0, fog: false })); earth.position.set(C.x - 500, 330, C.z - 900); earth.userData.keep = true; group.add(earth);
    for (const [dx, dy, dz, r, c] of [[-20, 25, 55, 22, 0x4ac070], [30, -10, 58, 18, 0x4ac070], [10, 40, 52, 14, 0xf4f8ff]] as number[][]) { const l = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), new THREE.MeshBasicMaterial({ color: c, fog: false })); l.position.set(earth.position.x + dx, earth.position.y + dy, earth.position.z + dz * 0.5); l.userData.keep = true; group.add(l); }
  }

  // ---------- helpers ----------
  const boulder = (x: number, z: number, s = 1) => { const y = gy(x, z); at(new THREE.Mesh(new THREE.DodecahedronGeometry(1.6 * s, 0), rock), fixed, x, y + 0.8 * s, z); addCollider(x, z, 1.5 * s); trees++; };
  const crater = (x: number, z: number, r = 7) => {                                                 // a crater: a low rim of rocks round a dark dip (no collision in the middle)
    const y = gy(x, z);
    cyl(r, r + 0.5, 0.18, rockDk, fixed, x, y + 0.1, z, 16);
    for (let k = 0; k < 10; k++) { const a = k / 10 * 6.28, bx = x + Math.cos(a) * (r + 0.8), bz = z + Math.sin(a) * (r + 0.8); at(new THREE.Mesh(new THREE.DodecahedronGeometry(0.9 + (k % 3) * 0.3, 0), rock), fixed, bx, gy(bx, bz) + 0.5, bz); }
  };
  const dome = (x: number, z: number, r = 5, mat: THREE.Material = glassM) => {                      // a habitat dome: a metal ring, a glass dome, an airlock door
    const y = gy(x, z);
    cyl(r + 0.3, r + 0.5, 1, hull, fixed, x, y + 0.5, z, 16);
    at(new THREE.Mesh(new THREE.SphereGeometry(r, 16, 8, 0, 6.28, 0, 1.57), mat), fixed, x, y + 1, z);
    box(1.6, 2.4, 0.3, hullDk, fixed, x, y + 1.2, z + r + 0.3);
    addCollider(x, z, r + 0.8); buildings++;
  };
  const module = (x: number, z: number, ry = 0, w = 8, d = 4) => {                                  // a long habitat module with round windows
    const y = gy(x, z);
    const m = cyl(d / 2, d / 2, w, hull, fixed, x, y + d / 2 + 0.3, z, 12); m.rotation.z = Math.PI / 2; m.rotation.y = ry;
    for (let k = 0; k < 3; k++) { const wx = x + Math.cos(ry) * (k - 1) * w * 0.28, wz = z - Math.sin(ry) * (k - 1) * w * 0.28; box(0.8, 0.8, d + 0.2, glassM, fixed, wx, y + d / 2 + 0.6, wz, ry + 1.57); }
    box(w + 0.3, 0.6, d, hullDk, fixed, x, y + 0.3, z, ry);
    addRectCollider(x, z, w + 0.4, d + 0.4, ry, 1.2); buildings++;
  };
  const panelArray = (x: number, z: number, ry = 0, s = 1) => {                                      // a solar panel on a post, tilted at the sun
    const y = gy(x, z);
    cyl(0.15 * s, 0.2 * s, 2 * s, metal, fixed, x, y + 1 * s, z, 5);
    const p = box(5 * s, 0.15, 3 * s, panel, fixed, x, y + 2.3 * s, z, ry); p.rotation.x = -0.5;
    for (let k = -2; k <= 2; k++) { const l = box(0.1, 0.17, 3 * s, panelLt, fixed, x + Math.cos(ry) * k, y + 2.3 * s, z - Math.sin(ry) * k, ry); l.rotation.x = -0.5; }
    addCollider(x, z, 1.2 * s);
  };
  const antenna = (x: number, z: number, h = 12) => {
    const y = gy(x, z); cyl(0.2, 0.4, h, metal, fixed, x, y + h / 2, z, 6);
    for (let k = 0; k < 3; k++) box(2.4 - k * 0.5, 0.15, 0.15, metal, fixed, x, y + h * 0.5 + k * 2, z);
    const l = new THREE.Mesh(new THREE.SphereGeometry(0.4, 6, 5), new THREE.MeshBasicMaterial({ color: 0xff3030 })); l.position.set(x, y + h + 0.3, z); l.userData.keep = true; group.add(l);
    animated.push((t) => { l.visible = Math.sin(t * 3 + x) > 0; }); addCollider(x, z, 0.8);
  };
  const rover = (x: number, z: number, ry = 0, c: THREE.Material = yellow) => {
    const y = gy(x, z);
    box(4, 1.2, 2.4, c, fixed, x, y + 1.3, z, ry); box(2, 1, 2.2, glassM, fixed, x + Math.cos(ry) * 0.5, y + 2.2, z - Math.sin(ry) * 0.5, ry);
    for (const [dx, dz] of [[-1.4, -1.3], [1.4, -1.3], [-1.4, 1.3], [1.4, 1.3]]) { const wx = x + Math.cos(ry) * dx + Math.sin(ry) * dz, wz = z - Math.sin(ry) * dx + Math.cos(ry) * dz; const w = cyl(0.7, 0.7, 0.5, tyre, fixed, wx, y + 0.7, wz, 10); w.rotation.x = Math.PI / 2; w.rotation.z = ry; }
    addRectCollider(x, z, 4.4, 2.8, ry, 1.2); buildings++;
  };
  const lampM = (x: number, z: number, s = 1) => {
    const y = gy(x, z); cyl(0.1 * s, 0.14 * s, 3 * s, metal, fixed, x, y + 1.5 * s, z, 5);
    const o = new THREE.Mesh(new THREE.SphereGeometry(0.4 * s, 8, 6), new THREE.MeshBasicMaterial({ color: 0xfff4c0 })); o.position.set(x, y + 3.3 * s, z); o.userData.keep = true; group.add(o);
  };
  const clear = (x: number, z: number, pad = 10) => [TOWN_M, CRATERS_M, SOLAR_M, RADAR_M, GATE_M, FORTRESS_M].every((p) => dist(x, z, p) > p.r + pad - 12) && Math.abs(x - C.x) > 7;
  const isQuestSpot = (x: number, z: number, r = 5) => ([] as { x: number; z: number }[]).concat(SIDE.mcores, SIDE.rocks, SIDE.mcrates, SIDE.panels, SIDE.mbeacons, SIDE.cells, SIDE.bunnies).some((p) => dist(x, z, p) < r);

  // ---------- Meridian Base: domes round a plaza, the market, the rocket pad, the flag ----------
  {
    const P = TOWN_M;
    for (let i = 0; i < 10; i++) {
      const a = i / 10 * Math.PI * 2 + 0.3, x = P.x + Math.cos(a) * 38, z = P.z + Math.sin(a) * 30;
      if (dist(x, z, SIDE.mira) < 14 || dist(x, z, SIDE.marco) < 10 || dist(x, z, SIDE.mimi) < 8 || dist(x, z, SIDE.mack) < 8 || dist(x, z, SIDE.molly) < 8) continue;
      if (i % 3 === 0) module(x, z, -a + Math.PI / 2, 8 + (i % 2) * 2, 4); else dome(x, z, 4 + (i % 3) * 0.6, i % 2 ? glassM : matP(0xd0b8f0));
    }
    sign(fixed, 'Meridian Base', 6.4, 1.1, P.x, gy(P.x, P.z - 40) + 8.4, P.z - 40, '#10204a', '#e8f4ff', '#4ac0ff');
    cyl(0.25, 0.3, 8, metal, fixed, P.x - 3.5, gy(P.x - 3.5, P.z - 40) + 4, P.z - 40, 6); cyl(0.25, 0.3, 8, metal, fixed, P.x + 3.5, gy(P.x + 3.5, P.z - 40) + 4, P.z - 40, 6);
    for (const [dx, dz, c] of [[-22, 10, orange], [-8, 14, green], [8, 14, yellow]] as [number, number, THREE.Material][]) {          // the market: three stalls with bright awnings
      const x = P.x + dx, z = P.z + dz, y = gy(x, z);
      box(4.2, 1, 2, hullDk, fixed, x, y + 0.5, z); for (const s of [-1, 1]) cyl(0.12, 0.12, 2.8, metal, fixed, x + s * 1.9, y + 1.4, z - 0.8, 5);
      const r = box(4.8, 0.15, 3, c, fixed, x, y + 2.9, z - 0.3); r.rotation.x = 0.2;
      box(1.2, 0.5, 0.8, white, fixed, x - 1, y + 1.25, z); box(1, 0.4, 0.8, red, fixed, x + 0.9, y + 1.2, z);
      addRectCollider(x, z, 4.4, 2.2, 0, 1.2);
    }
    sign(fixed, "Mia's shop", 4.4, 1, P.x - 22, gy(P.x - 22, P.z + 10) + 4.1, P.z + 10, '#10204a', '#e8f4ff', '#4ac0ff');
    const rx = P.x + 24, rz = P.z - 6, ry = gy(rx, rz);                                               // the rocket on its pad
    cyl(5, 5.4, 0.6, hullDk, fixed, rx, ry + 0.3, rz, 14);
    cyl(1.8, 2.2, 11, white, fixed, rx, ry + 6, rz, 12); cone(1.8, 4, red, fixed, rx, ry + 13.5, rz, 12);
    for (let k = 0; k < 4; k++) { const a = k * 1.57, f = box(0.3, 3.4, 2.2, red, fixed, rx + Math.cos(a) * 2.3, ry + 2.5, rz + Math.sin(a) * 2.3, -a); f.rotation.z = 0; }
    box(1, 1, 0.2, glassM, fixed, rx, ry + 9, rz + 1.85); addCollider(rx, rz, 3);
    waveFlag(group, 1.6, 3.4, 0x4ac0ff, P.x + 16, gy(P.x + 16, P.z - 20) + 9.6, P.z - 20); cyl(0.12, 0.14, 9, metal, fixed, P.x + 15.2, gy(P.x + 15.2, P.z - 20) + 4.5, P.z - 20, 5);
    for (const s of [-1, 1]) lampM(P.x + s * 7, P.z - 36, 1.2);
    for (let i = 0; i < 5; i++) { const x = P.x - 28 + i * 3.6, z = P.z + 40; box(1.5, 1.5, 1.5, i % 2 ? orange : hull, fixed, x, gy(x, z) + 0.75, z, i); }
    buildings++;
  }

  // ---------- the Crater Fields: craters, boulders, a parked rover ----------
  {
    const P = CRATERS_M;
    for (let i = 0; i < 7; i++) { const a = rng.range(0, 6.28), r = rng.range(10, P.r + 10), x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r; if (isQuestSpot(x, z, 9) || dist(x, z, SIDE.marco) < 10 || dist(x, z, SIDE.rockGuard) < 9) continue; crater(x, z, rng.range(4, 8)); }
    for (let i = 0; i < 14; i++) { const a = rng.range(0, 6.28), r = rng.range(8, P.r + 16), x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r; if (isQuestSpot(x, z, 6) || dist(x, z, SIDE.marco) < 6 || dist(x, z, SIDE.rockGuard) < 6) continue; boulder(x, z, rng.range(0.8, 1.5)); }
    rover(P.x + 24, P.z - 20, 0.6);
    sign(fixed, 'Crater Fields', 5, 0.9, P.x, gy(P.x, P.z + 30) + 4.5, P.z + 30, '#10204a', '#e8f4ff', '#4ac0ff');
  }

  // ---------- the Solar Farm: rows of solar panels round a big crater ----------
  {
    const P = SOLAR_M, px = P.x + 14, pz = P.z + 4, py = gy(px, pz);
    cyl(17, 17, 0.2, rockDk, fixed, px, py + 2.5, pz, 24);
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28, x = px + Math.cos(a) * 19, z = pz + Math.sin(a) * 19; at(new THREE.Mesh(new THREE.DodecahedronGeometry(1.6 + (i % 3) * 0.4, 0), rock), fixed, x, gy(x, z) + 1, z); addCollider(x, z, 1.6); }
    for (let r = 0; r < 3; r++) for (let c = 0; c < 6; c++) { const x = P.x - 44 + c * 12, z = P.z - 34 + r * 12; if (isQuestSpot(x, z, 7) || dist(x, z, { x: px, z: pz }) < 24 || dist(x, z, SIDE.milo) < 7 || dist(x, z, SIDE.panelGuard) < 8) continue; panelArray(x, z, 0, 1); }
    module(SIDE.milo.x - 8, SIDE.milo.z - 8, 0.2, 7, 4);
    antenna(P.x - 32, P.z + 26, 11);
  }

  // ---------- Radar Hill: a huge radar dish, steps and a control cabin ----------
  {
    const P = RADAR_M, y = gy(P.x, P.z);
    cyl(1.4, 2, 8, metal, fixed, P.x, y + 4, P.z, 8);
    const dish = at(new THREE.Mesh(new THREE.SphereGeometry(8, 16, 8, 0, 6.28, 0, 1.2), hull), fixed, P.x, y + 11, P.z); dish.rotation.x = 2.2;
    cyl(0.12, 0.12, 5, metal, fixed, P.x, y + 14, P.z - 3, 5); at(new THREE.Mesh(new THREE.SphereGeometry(0.5, 6, 5), orange), fixed, P.x, y + 16.6, P.z - 5);
    box(7, 3, 5, hull, fixed, P.x - 10, y + 1.5, P.z + 4); box(1.6, 2.2, 0.2, hullDk, fixed, P.x - 10, y + 1.1, P.z + 6.6); addRectCollider(P.x - 10, P.z + 4, 7.4, 5.4, 0, 1.2); addCollider(P.x, P.z, 2.4);
    for (let i = 0; i < 10; i++) { const x = P.x - 6 + i * 0.5, z = P.z + 34 - i * 2.4; box(5, 0.4, 1.2, hullDk, fixed, x, gy(x, z) + 0.2, z, 0.1); }
    for (const s of [-1, 1]) lampM(P.x + s * 6, P.z + 30, 1.2);
    sign(fixed, 'Radar Hill', 4.4, 0.9, P.x, y + 3.5, P.z + 28, '#10204a', '#e8f4ff', '#4ac0ff');
    buildings++; towers++;
  }

  // ---------- the Mining Quarry: dark rock, a drill rig, ore crates, glowing crystals ----------
  {
    const P = QUARRY_M;
    for (let i = 0; i < 40; i++) {
      const a = rng.range(0, 6.28), r = Math.sqrt(rng.range(0.02, 1)) * (P.r + 25), x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r;
      if (isQuestSpot(x, z, 5) || dist(x, z, SIDE.crateGuard) < 9 || dist(x, z, SIDE.mona) < 8) continue;
      if (i % 4) { at(new THREE.Mesh(new THREE.ConeGeometry(2.2 * rng.range(0.9, 1.5), 4 * rng.range(0.8, 1.6), 6), i % 2 ? rock : rockDk), fixed, x, gy(x, z) + 1.8, z); addCollider(x, z, 1.9); trees++; }
      else { const c = cone(0.6, 2.4, new THREE.MeshBasicMaterial({ color: 0x9a6aff }), group, x, gy(x, z) + 1.2, z, 5); c.userData.keep = true; addCollider(x, z, 0.8); }
    }
    const dx = SIDE.mona.x + 10, dz = SIDE.mona.z - 8, dy = gy(dx, dz);                              // the drill rig
    box(1.6, 12, 1.6, orange, fixed, dx, dy + 6, dz); box(7, 0.8, 0.8, orange, fixed, dx, dy + 11.5, dz); cone(0.8, 3, metal, fixed, dx, dy - 1, dz, 6).rotation.x = Math.PI; box(3, 2, 3, hullDk, fixed, dx, dy + 1, dz + 3);
    addRectCollider(dx, dz + 1, 3.4, 6, 0, 1.2); buildings++;
    sign(fixed, 'Mining Quarry', 5, 0.9, P.x, gy(P.x, P.z + 34) + 4.5, P.z + 34, '#2a1a10', '#ffd08a', '#ff8a2a');
  }

  // ---------- Rover Road: signal posts, supply crates, a few rovers ----------
  for (let k = 0; k < 16; k++) {
    const z = C.z + 28 - k * 15;
    for (const side of [-1, 1]) {
      const x = C.x + side * (9 + (k % 3) * 1.6);
      if (z < GATE_M.z + 8 && z > GATE_M.z - 8) continue;
      if (isQuestSpot(x, z, 4)) continue;
      if (k % 3 === 0) lampM(C.x + side * 7, z, 1.2); else if (k % 2) boulder(x, z, 0.9); else { box(2, 2, 2, k % 4 ? orange : hull, fixed, x, gy(x, z) + 1, z, k); addCollider(x, z, 1.4); }
    }
  }
  for (let i = 0; i < 70; i++) {
    const a = rng.range(0, 6.28), r = rng.range(60, 300), x = C.x + Math.cos(a) * r, z = C.z + Math.sin(a) * r;
    if (!clear(x, z, 12) || dist(x, z, QUARRY_M) < QUARRY_M.r + 10 || dist(x, z, ROAD_M) < 20 || isQuestSpot(x, z, 5) || dist(x, z, SOLAR_M) < SOLAR_M.r + 14 || dist(x, z, CRATERS_M) < CRATERS_M.r + 10) continue;
    if (i % 4 === 0) crater(x, z, rng.range(4, 9)); else boulder(x, z, rng.range(0.8, 1.6));
  }
  rover(C.x + 20, C.z - 80, -0.3, orange); rover(C.x - 24, C.z - 120, 0.4);

  // ---------- the Airlock Gate: two big metal towers, a round airlock door, walls of rock ----------
  {
    const P = GATE_M, gz = P.z - 4, y = gy(P.x, gz);
    for (const s of [-1, 1]) {
      const x = P.x + s * 11; cyl(3, 3.4, 18, hull, fixed, x, gy(x, gz) + 9, gz, 12); addCollider(x, gz, 3.4);
      cyl(3.4, 3.4, 0.8, orange, fixed, x, gy(x, gz) + 6, gz, 12); cone(3, 3, hullDk, fixed, x, gy(x, gz) + 19.5, gz, 12); lampM(P.x + s * 7, gz + 5, 1.4);
      for (let i = 0; i < 6; i++) { const wx = P.x + s * (18 + i * 8), wz = gz + Math.sin(i) * 1.5; at(new THREE.Mesh(new THREE.ConeGeometry(5.5 - i * 0.2, 6 + (i % 2) * 1.5, 6), i % 2 ? rockDk : rock), fixed, wx, gy(wx, wz) + 3, wz); addCollider(wx, wz, 4.2); }
    }
    box(24, 2.6, 4, hull, fixed, P.x, y + 17, gz); box(24, 0.6, 4.2, orange, fixed, P.x, y + 15.4, gz);
    const door = new THREE.Mesh(new THREE.TorusGeometry(6, 0.7, 8, 24), new THREE.MeshBasicMaterial({ color: 0xff8a2a })); door.position.set(P.x, y + 7, gz - 1); door.userData.keep = true; group.add(door);
    sign(fixed, 'Airlock Gate', 6, 1.2, P.x, y + 17, gz + 2.2, '#10204a', '#e8f4ff', '#ff8a2a');
    waveFlag(group, 2.6, 1.6, 0xff8a2a, SIDE.mGate.x + 1.4, gy(SIDE.mGate.x, SIDE.mGate.z) + 7.2, SIDE.mGate.z);
    cyl(0.12, 0.14, 7.6, metal, fixed, SIDE.mGate.x, gy(SIDE.mGate.x, SIDE.mGate.z) + 3.8, SIDE.mGate.z, 5);
    glowRing(group, SIDE.mGate.x, SIDE.mGate.z, 0xff6a5a, 1.6);
    buildings++;
  }

  // ---------- Mauler's Fortress: a dark rust-red fortress, spiked towers, glowing red eyes ----------
  {
    const P = FORTRESS_M, y = gy(P.x, P.z), vz = P.z - 40;
    box(46, 20, 22, rustDk, fixed, P.x, y + 10, vz); box(48, 1, 24, rust, fixed, P.x, y + 20.5, vz);
    for (const [dx, dz, h] of [[-25, 8, 26], [25, 8, 26], [-25, -12, 22], [25, -12, 22]]) { cyl(3.6, 4, h, rustDk, fixed, P.x + dx, y + h / 2, vz + dz, 8); cone(3.8, 9, black, fixed, P.x + dx, y + h + 4.5, vz + dz, 8); addCollider(P.x + dx, vz + dz, 4.4); }
    box(14, 12, 12, rust, fixed, P.x, y + 26, vz - 2); cone(8, 8, black, fixed, P.x, y + 36, vz - 2, 4).rotation.y = Math.PI / 4;
    for (const dx of [-5, 5]) { const e = box(2.6, 1.6, 0.4, new THREE.MeshBasicMaterial({ color: 0xff2020 }), group, P.x + dx, y + 27, vz + 4.2); e.userData.keep = true; animated.push((t) => { (e.material as THREE.MeshBasicMaterial).color.setHex(Math.sin(t * 4) > -0.3 ? 0xff2020 : 0x801010); }); }
    box(10, 12, 0.8, black, fixed, P.x, y + 6, vz + 11.2); box(10.4, 0.8, 1, rust, fixed, P.x, y + 12.2, vz + 11.2);
    sign(fixed, "Mauler's Fortress", 9, 1.6, P.x, y + 14.5, vz + 12.2, '#1a0a0a', '#ff6a5a', '#d03030');
    addRectCollider(P.x, vz, 48, 24, 0, 1.5); buildings++;
    for (const [dx, dz] of [[-14, 14], [14, 14], [0, 22]]) lampM(P.x + dx, P.z + dz, 1.4);
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28, x = P.x + Math.cos(a) * 26, z = P.z + Math.sin(a) * 18 + 4; if (z < vz + 16) continue; at(new THREE.Mesh(new THREE.ConeGeometry(2.2, 3 + (i % 2) * 2, 5), i % 2 ? rockDk : rock), fixed, x, gy(x, z) + 1.5, z); addCollider(x, z, 1.8); }
    waveFlag(group, 3, 2, 0xd03030, P.x, y + 44, vz - 2); cyl(0.2, 0.25, 8, black, fixed, P.x, y + 40, vz - 2, 5);
  }

  // ---------- glowing quest things (gold rings mark the places to walk into) ----------
  SIDE.mcores.forEach((p) => { const y = gy(p.x, p.z); cyl(0.7, 0.7, 1.6, metal, fixed, p.x, y + 0.8, p.z, 8); at(new THREE.Mesh(new THREE.SphereGeometry(0.6, 8, 6), new THREE.MeshBasicMaterial({ color: 0x4af0ff })), group, p.x, y + 2, p.z).userData.keep = true; glowRing(group, p.x, p.z, 0xffd23a, 1.5); });
  SIDE.rocks.forEach((p, i) => { const y = gy(p.x, p.z); at(new THREE.Mesh(new THREE.DodecahedronGeometry(0.7, 0), matP(0xc8a0ff)), fixed, p.x, y + 0.6, p.z); at(new THREE.Mesh(new THREE.DodecahedronGeometry(0.45, 0), matP(0xa070e0)), fixed, p.x + 0.8, y + 0.4, p.z + 0.3 * i); glowRing(group, p.x, p.z, 0xffd23a, 1.3); });
  SIDE.mcrates.forEach((p, i) => { const y = gy(p.x, p.z); box(1.8, 1.4, 1.8, orange, fixed, p.x, y + 0.7, p.z, i); box(1.9, 0.2, 1.9, hullDk, fixed, p.x, y + 1.45, p.z, i); glowRing(group, p.x, p.z, 0xffd23a, 1.4); });
  SIDE.panels.forEach((p) => { const y = gy(p.x, p.z); cyl(0.15, 0.2, 2, metal, fixed, p.x, y + 1, p.z, 5); const pl = box(4, 0.15, 2.4, panel, fixed, p.x, y + 2.2, p.z); pl.rotation.x = -0.5; glowRing(group, p.x, p.z, 0x7ad0ff, 1.7); });
  SIDE.mbeacons.forEach((p) => { const y = gy(p.x, p.z); cyl(0.5, 0.7, 1.2, hullDk, fixed, p.x, y + 0.6, p.z, 8); const c = new THREE.Mesh(new THREE.SphereGeometry(0.7, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff8a2a })); c.position.set(p.x, y + 1.9, p.z); c.userData.keep = true; group.add(c); animated.push((t) => { c.scale.setScalar(1 + Math.sin(t * 3 + p.x) * 0.2); }); glowRing(group, p.x, p.z, 0xffd23a, 1.4); });
  SIDE.cells.forEach((p) => { const y = gy(p.x, p.z); cyl(0.5, 0.5, 1.8, green, fixed, p.x, y + 0.9, p.z, 8); cyl(0.3, 0.3, 0.3, black, fixed, p.x, y + 1.9, p.z, 6); glowRing(group, p.x, p.z, 0x7aff8a, 1.2); });
  SIDE.bunnies.forEach((p) => {
    const y = gy(p.x, p.z);
    at(new THREE.Mesh(new THREE.SphereGeometry(0.7, 8, 6), white), fixed, p.x, y + 0.7, p.z); at(new THREE.Mesh(new THREE.SphereGeometry(0.4, 6, 5), white), fixed, p.x + 0.7, y + 1.1, p.z);
    for (const dz of [-0.15, 0.15]) cyl(0.08, 0.1, 0.8, white, fixed, p.x + 0.7, y + 1.8, p.z + dz, 4);
    glowRing(group, p.x, p.z, 0xffa0c8, 1.2);
  });

  // ---------- signposts ----------
  const post = (x: number, z: number, text: string) => { cyl(0.15, 0.18, 3.2, metal, fixed, x, gy(x, z) + 1.6, z, 5); sign(fixed, text, 4.8, 0.9, x, gy(x, z) + 3.4, z, '#10204a', '#e8f4ff', '#4ac0ff'); };
  post(TOWN_M.x + 6, TOWN_M.z - 46, 'Fortress  >'); post(C.x - 62, C.z + 20, 'Craters  <'); post(C.x + 62, C.z + 28, 'Solar Farm  >'); post(PORTAL_M.x + 5, PORTAL_M.z - 4, 'Home  <');

  // ---------- the glowing ring that leads home ----------
  const portal = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(3, 0.35, 10, 36), new THREE.MeshBasicMaterial({ color: 0xffd23a }));
  const film = new THREE.Mesh(new THREE.CircleGeometry(2.8, 32), new THREE.MeshBasicMaterial({ color: 0xfff3b0, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false }));
  portal.add(ring, film); portal.position.set(PORTAL_M.x, gy(PORTAL_M.x, PORTAL_M.z) + 3.4, PORTAL_M.z); group.add(portal);
  sign(fixed, 'Way home', 5, 1, PORTAL_M.x, gy(PORTAL_M.x, PORTAL_M.z) + 7.4, PORTAL_M.z, '#2a2a22', '#ffe27a', '#e0b030');
  animated.push((t) => { portal.rotation.y = t * 0.8; ring.rotation.z = t; film.scale.setScalar(1 + Math.sin(t * 3) * 0.05); });

  // ---------- slow drifting moon dust ----------
  const dust: THREE.Mesh[] = [];
  const dg = new THREE.SphereGeometry(0.18, 5, 4), dm = new THREE.MeshBasicMaterial({ color: 0xd8d8e0, transparent: true, opacity: 0.6, depthWrite: false });
  for (let i = 0; i < 30; i++) { const m = new THREE.Mesh(dg, dm); m.userData.keep = true; group.add(m); dust.push(m); }
  animated.push((t) => {
    dust.forEach((m, i) => { const k = (t * 0.06 + i * 0.173) % 1, a = i * 2.4, r = 20 + (i * 13) % 60; const x = TOWN_M.x + Math.cos(a) * r + Math.sin(t * 0.5 + i) * 2, z = TOWN_M.z - 20 + Math.sin(a) * r * 0.8 - (i % 4) * 25; m.position.set(x, gy(x, z) + 0.5 + Math.sin(k * Math.PI) * 5, z); });
  });

  paintVertexColors(fixed);
  group.add(mergeStatic(fixed));
  registerAnimation((t) => { if (group.visible) animated.forEach((f) => f(t)); });
  scene.add(group);
  addLandDetail(group, 'M');
  return { group, update: () => {}, counts: { buildings, trees, towers } };
}

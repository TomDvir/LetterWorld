import * as THREE from 'three';
import { addCollider, addCrown, addRectCollider, removeColliders } from '../world/colliders';
import { CANYON, DRY_GULCH, HIDEOUT, MINE_F, RANCH, STATION_F, TOWN_F, heightAt } from '../world/terrain';
import { GATE_E_WEST, GATE_F, LAND_F_CENTER as FC } from '../world/lands';
import { CHURCH, LOTS, ROADS_F, SIGN_POST, WATER_TOWER, WELL_F, roadDistanceF, shackSitesF } from '../world/placesF';
import { Rng } from '../core/rng';
import { chunkInstanced } from './chunkInstanced';
import { gableRoof } from './roofs';
import { buildHorse } from './horse';
import { railSignals } from './railSignals';
import { chimneySmoke, flicker, movable, registerAnimation, waveFlag } from './anim';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const cache = new Map<number, THREE.MeshToonMaterial>();
/** Shared materials: same colour, same material (so they can be merged). */
export const matF = (c: number) => { let m = cache.get(c); if (!m) { m = new THREE.MeshToonMaterial({ color: c }); cache.set(c, m); } return m; };
const dist = (x: number, z: number, p: { x: number; z: number }) => Math.hypot(x - p.x, z - p.z);
const at = <T extends THREE.Object3D>(o: T, p: THREE.Object3D, x: number, y: number, z: number, ry = 0): T => { o.position.set(x, y, z); o.rotation.y = ry; p.add(o); return o; };
const box = (w: number, h: number, d: number, mat: THREE.Material, p: THREE.Object3D, x: number, y: number, z: number, ry = 0) => at(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat), p, x, y, z, ry);
const cyl = (rt: number, rb: number, h: number, mat: THREE.Material, p: THREE.Object3D, x: number, y: number, z: number, seg = 10) => at(new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat), p, x, y, z);
const cone = (r: number, h: number, mat: THREE.Material, p: THREE.Object3D, x: number, y: number, z: number, seg = 10) => at(new THREE.Mesh(new THREE.ConeGeometry(r, h, seg), mat), p, x, y, z);

function sign(parent: THREE.Object3D, text: string, w: number, h: number, x: number, y: number, z: number, bg = '#efe0b8', ink = '#3a2412', border = '#6e4524') {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = Math.round(512 * h / w);
  const g = cv.getContext('2d')!;
  g.fillStyle = bg; g.fillRect(0, 0, cv.width, cv.height);
  g.strokeStyle = border; g.lineWidth = 12; g.strokeRect(6, 6, cv.width - 12, cv.height - 12);
  g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `900 ${Math.min(110, cv.height * 0.6)}px "Lilita One", system-ui, sans-serif`;
  g.fillText(text, cv.width / 2, cv.height / 2);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv) }));
  m.userData.keep = true;
  return at(m, parent, x, y, z);
}

/** A horse: body, neck, head, mane, tail and four legs. Faces +z. */
export interface SceneryF { update: (t: number) => void; counts: { buildings: number; trees: number; train: number } }

/** Everything that stands in the Land of F. Static parts go into `fixed` (merged later); instanced and moving parts into `group`. */
export function buildSceneryF(group: THREE.Group, fixed: THREE.Group): SceneryF {
  const rng = new Rng(6000);
  const wood = matF(0xa0703c), woodDk = matF(0x6e4524), woodLt = matF(0xc99a5a), plank = matF(0x8a5a30), dark = matF(0x2b2118), steel = matF(0x59616d), iron = matF(0x2e3238);
  const red = matF(0xb02a2a), white = matF(0xf4ead0), glass = matF(0xffe9a0), stone = matF(0xa9a090), rockCol = [0xb5563a, 0xc4673f, 0xa84a30, 0xcf7a4a];
  let buildings = 0;

  // ---------- the main street: false-front buildings with porches ----------
  for (const L of LOTS) {
    const g = new THREE.Group(); g.position.set(L.x, heightAt(L.x, L.z), L.z); g.rotation.y = L.yaw; fixed.add(g);
    const { w, d, h } = L;
    box(w, h, d, matF(L.wall), g, 0, h / 2, 0);
    box(w + 0.2, 0.3, d + 0.2, woodDk, g, 0, 0.15, 0);
    { const r = gableRoof(w, d, 1.4, 0.5, matF(L.roof)); r.position.set(0, h, 0); g.add(r); }
    box(w + 0.4, h * 0.34 + 1.4, 0.45, matF(L.wall), g, 0, h + 0.7 + h * 0.17, d / 2 + 0.1);                  // the tall false front
    box(w + 0.6, 0.35, 0.6, woodDk, g, 0, h + 1.4 + h * 0.34, d / 2 + 0.1);
    box(w - 1.5, 0.3, 3.2, wood, g, 0, h * 0.62, d / 2 + 1.7);                                                // the porch roof
    for (const x of [-w / 2 + 0.8, w / 2 - 0.8]) cyl(0.18, 0.2, h * 0.62, woodDk, g, x, h * 0.31, d / 2 + 3.1, 6);
    box(w - 1.2, 0.12, 3.2, plank, g, 0, 0.1, d / 2 + 1.8);
    box(1.7, 3.0, 0.2, dark, g, 0, 1.6, d / 2 + 0.06);
    for (const s of [-1, 1]) { box(1.5, 1.4, 0.15, glass, g, s * (w * 0.3), h * 0.45, d / 2 + 0.06); box(1.7, 0.12, 0.2, woodDk, g, s * (w * 0.3), h * 0.45 + 0.8, d / 2 + 0.1); }
    sign(g, L.name, Math.min(w - 1, 8), 1.5, 0, h + 0.7 + h * 0.17, d / 2 + 0.4, '#f1e2bc', '#3a2412', '#7a1f1f');
    addRectCollider(L.x, L.z, w + 0.4, d + 0.4, L.yaw, 1.7); buildings++;
    for (const s of [-1, 1]) {                                                                                 // hitching posts with a rail in front
      const px = L.x + Math.cos(L.yaw) * s * (w * 0.35) + Math.sin(L.yaw) * (d / 2 + 6.2), pz = L.z - Math.sin(L.yaw) * s * (w * 0.35) + Math.cos(L.yaw) * (d / 2 + 6.2);
      box(0.25, 1.4, 0.25, woodDk, fixed, px, heightAt(px, pz) + 0.7, pz); box(2.4, 0.18, 0.18, woodDk, fixed, px, heightAt(px, pz) + 1.15, pz, L.yaw + Math.PI / 2 * 0); addCollider(px, pz, 0.7);
    }
    if (L.id === 'saloon') {                                                                                   // swinging doors that move a little in the draft
      const doors = new THREE.Group(); at(doors, group, L.x, heightAt(L.x, L.z) + 1.5, L.z);
      doors.rotation.y = L.yaw;
      const dl = box(0.9, 1.3, 0.1, woodLt, doors, -0.45, 0, d / 2 + 0.25), dr = box(0.9, 1.3, 0.1, woodLt, doors, 0.45, 0, d / 2 + 0.25);
      dl.userData.keep = true; dr.userData.keep = true;
      registerAnimation((t) => { dl.rotation.y = Math.sin(t * 1.8) * 0.18; dr.rotation.y = -Math.sin(t * 1.8 + 0.6) * 0.18; });
    }
    if (L.id === 'bank') waveFlag(group, 2.6, 1.6, 0x2f4fb0, L.x + 1.3, heightAt(L.x, L.z) + h + 4.6 + h * 0.34, L.z + d / 2 + 0.1);
    if (L.id === 'sheriff') waveFlag(group, 2.6, 1.6, 0xb02a2a, L.x + 1.3, heightAt(L.x, L.z) + h + 4.2 + h * 0.34, L.z + d / 2 + 0.1);
  }

  // ---------- the well, the water tower, the church, a sign post, barrels and wagons ----------
  {
    const w = WELL_F, gy = heightAt(w.x, w.z);
    cyl(1.7, 1.8, 1.1, stone, fixed, w.x, gy + 0.55, w.z, 14); cyl(1.3, 1.3, 0.1, matF(0x4a6a7a), fixed, w.x, gy + 1.05, w.z, 14);
    box(0.25, 2.6, 0.25, woodDk, fixed, w.x - 1.5, gy + 2.3, w.z); box(0.25, 2.6, 0.25, woodDk, fixed, w.x + 1.5, gy + 2.3, w.z); box(3.4, 0.25, 0.5, woodDk, fixed, w.x, gy + 3.6, w.z);
    addCollider(w.x, w.z, 2.2);
    const T = WATER_TOWER, ty = heightAt(T.x, T.z);
    for (const [dx, dz] of [[-2.4, -2.4], [2.4, -2.4], [-2.4, 2.4], [2.4, 2.4]]) { cyl(0.28, 0.35, 11, woodDk, fixed, T.x + dx, ty + 5.5, T.z + dz, 6); addCollider(T.x + dx, T.z + dz, 0.8); }
    box(5.6, 0.3, 0.2, woodDk, fixed, T.x, ty + 4, T.z - 2.4); box(5.6, 0.3, 0.2, woodDk, fixed, T.x, ty + 4, T.z + 2.4);
    cyl(3.2, 3.2, 4.4, wood, fixed, T.x, ty + 13.2, T.z, 14); cone(3.5, 2.2, woodDk, fixed, T.x, ty + 16.5, T.z, 14);
    for (const k of [0.3, 0.6, 0.9]) cyl(3.25, 3.25, 0.14, iron, fixed, T.x, ty + 11 + k * 4.4, T.z, 14);
    const C = CHURCH, cy = heightAt(C.x, C.z);
    box(8, 6, 11, white, fixed, C.x, cy + 3, C.z); { const r = gableRoof(11, 8, 2.8, 0.5, matF(0x7a5a3a), 'z'); r.position.set(C.x, cy + 6, C.z); fixed.add(r); }
    box(3, 10, 3, white, fixed, C.x, cy + 5, C.z + 7); cone(2.4, 3, matF(0x7a5a3a), fixed, C.x, cy + 11.5, C.z + 7, 4).rotation.y = Math.PI / 4;
    box(0.3, 1.8, 0.3, woodDk, fixed, C.x, cy + 14, C.z + 7); box(1.1, 0.3, 0.3, woodDk, fixed, C.x, cy + 14.3, C.z + 7);
    box(2, 3.2, 0.3, dark, fixed, C.x, cy + 1.6, C.z - 5.55);
    addRectCollider(C.x, C.z, 8.4, 11.4, 0, 1.8); addRectCollider(C.x, C.z + 7, 3.4, 3.4, 0, 1.8); buildings += 3;
    const S = SIGN_POST, sy = heightAt(S.x, S.z);
    cyl(0.15, 0.18, 3.2, woodDk, fixed, S.x, sy + 1.6, S.z, 6); sign(fixed, 'Station  →', 2.8, 0.8, S.x, sy + 2.7, S.z + 0.2); addCollider(S.x, S.z, 0.5);
    for (let i = 0; i < 6; i++) { const x = TOWN_F.x - 62 + i * 25 + (i % 2) * 6, z = TOWN_F.z + (i % 2 ? 9 : -9); cyl(0.7, 0.7, 1.2, woodDk, fixed, x, heightAt(x, z) + 0.7, z, 10); addCollider(x, z, 0.9); }
    for (const [x, z, yw] of [[TOWN_F.x - 30, TOWN_F.z + 8, 0.4], [TOWN_F.x + 22, TOWN_F.z - 8, -0.3]] as number[][]) {   // two wagons
      const wg = new THREE.Group(); wg.position.set(x, heightAt(x, z), z); wg.rotation.y = yw; fixed.add(wg);
      box(4.4, 0.4, 2.2, woodLt, wg, 0, 1.0, 0); box(4.4, 1.0, 0.2, wood, wg, 0, 1.6, 1.0); box(4.4, 1.0, 0.2, wood, wg, 0, 1.6, -1.0); box(0.2, 1.0, 2.2, wood, wg, 2.1, 1.6, 0);
      for (const [wx, wz2] of [[-1.4, 1.2], [1.4, 1.2], [-1.4, -1.2], [1.4, -1.2]]) { const wh = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.1, 5, 12), woodDk); wh.position.set(wx, 0.65, wz2); wg.add(wh); }
      for (let k = 0; k < 4; k++) box(0.9, 0.9, 0.9, matF(k % 2 ? 0x9a6a3a : 0xc9a46a), wg, -1.4 + k * 0.9, 1.7, 0);
      addRectCollider(x, z, 4.6, 2.4, yw, 1.3);
    }
  }

  // ---------- the railway station with the parked train ----------
  {
    const S = STATION_F, y = heightAt(S.x, S.z), trainZ = S.z + 8;
    box(34, 0.22, 9, plank, fixed, S.x, y + 0.08, S.z - 3);                                                    // the platform (flat: you walk across it)
    const sb = new THREE.Group(); sb.position.set(S.x, y, S.z - 22); fixed.add(sb);
    box(15, 6.5, 8, matF(0xa05a38), sb, 0, 3.25, 0); { const r = gableRoof(15, 8, 1.6, 0.6, matF(0x4a3a2c)); r.position.set(0, 6.5, 0); sb.add(r); }
    box(16, 0.3, 3.4, wood, sb, 0, 4.3, 5.6); for (const x of [-7, 7]) cyl(0.2, 0.22, 4.2, woodDk, sb, x, 2.1, 6.9, 6);
    box(1.8, 3, 0.2, dark, sb, 0, 1.5, 4.05); for (const x of [-4, 4]) box(1.6, 1.5, 0.15, glass, sb, x, 3.2, 4.05);
    sign(sb, 'Dusty Gulch', 7, 1.4, 0, 7.4, 4.3, '#2b3a6a', '#ffffff', '#ffd23a');
    addRectCollider(S.x, S.z - 22, 15.4, 8.4, 0, 1.8); buildings++;
    // the railway: a long track that follows the ground, far out of the town in both directions
    const RAIL_HALF = 175;
    for (let x0 = S.x - RAIL_HALF; x0 < S.x + RAIL_HALF; x0 += 6) {
      const ya = heightAt(x0, trainZ), yb = heightAt(x0 + 6, trainZ), slope = Math.atan2(yb - ya, 6), len = Math.hypot(6, yb - ya) + 0.05;
      for (const dz of [-0.75, 0.75]) box(len, 0.16, 0.18, steel, fixed, x0 + 3, (ya + yb) / 2 + 0.24, trainZ + dz).rotation.z = slope;
    }
    for (let x = S.x - RAIL_HALF; x <= S.x + RAIL_HALF; x += 1.95) box(0.4, 0.12, 2.4, woodDk, fixed, x, heightAt(x, trainZ) + 0.1, trainZ);
    for (const sx of [-1, 1]) { const x = S.x + sx * (RAIL_HALF + 1); box(0.6, 1.4, 2.4, matF(0x7a1f1f), fixed, x, heightAt(x, trainZ) + 0.7, trainZ); box(0.9, 0.3, 2.8, steel, fixed, x, heightAt(x, trainZ) + 1.5, trainZ); }   // the buffers at the ends
    // the train: a black locomotive with a funnel, a cab and a cow-catcher, a coal tender, and three wagons
    const tr = new THREE.Group(); tr.position.set(S.x, y, trainZ);
    const smokeSpots: { x: number; y: number; z: number }[] = [];
    const eng = (x0: number) => {
      cyl(1.3, 1.3, 7, iron, tr, x0, 2.1, 0, 12).rotation.z = Math.PI / 2;
      box(3, 3.4, 2.8, matF(0x7a1f1f), tr, x0 - 4, 2.7, 0); box(3.4, 0.3, 3.2, iron, tr, x0 - 4, 4.5, 0);
      cyl(0.5, 0.8, 1.8, iron, tr, x0 + 2.4, 3.9, 0, 10); cone(1.1, 1, iron, tr, x0 + 2.4, 5.0, 0, 10).rotation.x = Math.PI;
      cone(1.0, 2, iron, tr, x0 + 4.4, 0.8, 0, 4).rotation.z = -Math.PI / 2; box(0.2, 1.4, 2.6, steel, tr, x0 + 3.9, 0.9, 0);
      for (const dx of [-3, -1.2, 0.6, 2.4]) for (const dz of [-1.5, 1.5]) cyl(0.75, 0.75, 0.3, dx === 0.6 || dx === 2.4 ? steel : iron, tr, x0 + dx, 0.8, dz, 12).rotation.x = Math.PI / 2;
      smokeSpots.push({ x: S.x + x0 + 2.4, y: y + 6.0, z: trainZ });
    };
    eng(-30);
    box(4.4, 2.6, 2.8, iron, tr, -20.2, 2.0, 0); box(4.2, 0.9, 2.5, matF(0x1a1a1a), tr, -20.2, 3.5, 0);
    for (const dz of [-1.5, 1.5]) for (const dx of [-21.2, -19.2]) cyl(0.7, 0.7, 0.3, iron, tr, dx, 0.75, dz, 12).rotation.x = Math.PI / 2;
    for (let c = 0; c < 3; c++) {
      const x0 = -11 + c * 11;
      box(9.4, 3.4, 3, c === 1 ? matF(0x2f4fb0) : matF(0x9a3a2a), tr, x0, 2.5, 0); box(9.8, 0.3, 3.3, iron, tr, x0, 4.3, 0);
      box(2, 2.2, 0.15, dark, tr, x0, 2.2, 1.55); box(2, 2.2, 0.15, dark, tr, x0, 2.2, -1.55);
      for (const dx of [-3.4, 3.4]) for (const dz of [-1.5, 1.5]) cyl(0.7, 0.7, 0.3, iron, tr, x0 + dx, 0.75, dz, 12).rotation.x = Math.PI / 2;
    }
    const trainSolid = (on: boolean) => { removeColliders('ftrain'); if (on) { addRectCollider(S.x - 7, trainZ, 60, 4.2, 0, 1.8, 'ftrain'); addRectCollider(S.x - 32, trainZ, 8, 4.2, 0, 1.8, 'ftrain'); } };
    trainSolid(true);
    const trainMesh = movable(tr); group.add(trainMesh);
    const smoke0 = smokeSpots.map((p) => p.x);
    chimneySmoke(group, smokeSpots, 0x70747c);
    railSignals(group, S.x - 160, S.x + 160, trainZ, 40, () => trainMesh.position.x - 8);
    // now and then the train chugs out along the long track, and comes back
    let wasMoving = false;
    registerAnimation((t) => {
      const c = (t + 20) % 100, k = c < 50 ? 0 : c < 75 ? (c - 50) / 25 : c < 100 ? 1 - (c - 75) / 25 : 0, e = k * k * (3 - 2 * k), moving = k > 0;
      if (moving !== wasMoving) { wasMoving = moving; trainSolid(!moving); }
      trainMesh.position.x = S.x + 130 * e; smokeSpots.forEach((p, i) => { p.x = smoke0[i] + 130 * e; });
    });
    for (const [dx, dz] of [[-24, 8], [-18, 10], [12, 12]]) { const x = S.x + dx, z = S.z + dz + 6; box(2.2, 2.2, 2.2, wood, fixed, x, heightAt(x, z) + 1.1, z, dx); addCollider(x, z, 1.6); }
    buildings += 2;
  }

  // ---------- the ranch: a round corral with horses, a windpump ----------
  {
    const R = RANCH;
    for (let i = 0; i < 26; i++) {
      const a = i / 26 * Math.PI * 2; if (Math.abs(Math.atan2(Math.sin(a - 0.2), Math.cos(a - 0.2))) < 0.2) continue;       // a gap: the gate
      const x = R.x + Math.cos(a) * 22, z = R.z + Math.sin(a) * 22, y = heightAt(x, z);
      cyl(0.14, 0.18, 1.7, woodDk, fixed, x, y + 0.85, z, 6); box(5.4, 0.14, 0.14, woodDk, fixed, x - Math.sin(a) * 2.6, y + 1.3, z + Math.cos(a) * 2.6, -a); box(5.4, 0.14, 0.14, woodDk, fixed, x - Math.sin(a) * 2.6, y + 0.7, z + Math.cos(a) * 2.6, -a);
      addCollider(x, z, 0.9);
    }
    [[0xb07a3a, 0x2a1a10], [0x3a2a1c, 0x14100c], [0xe8e0d0, 0x9a8a70], [0x8a5a30, 0xe8e0d0]].forEach(([c, mane], i) => {
      const hs = buildHorse(c, mane), a = i * 1.7 + 0.5, x = R.x + Math.cos(a) * 9, z = R.z + Math.sin(a) * 9;
      hs.position.set(x, heightAt(x, z), z); hs.rotation.y = a + 1.2; group.add(hs); addCollider(x, z, 1.1);
      registerAnimation((t) => hs.gallop(t * 0.3 + i, 0));                                                    // they swish their tails and nod
    });
    {                                                                                                          // the gate sign, a water trough and a feed rack
      const gx = R.x + Math.cos(0.2) * 26, gz = R.z + Math.sin(0.2) * 26;
      sign(fixed, 'Horses for sale', 5.4, 1.4, gx, heightAt(gx, gz) + 3.2, gz); cyl(0.14, 0.16, 3.2, woodDk, fixed, gx, heightAt(gx, gz) + 1.6, gz + 0.1, 6); addCollider(gx, gz, 0.5);
      const tx = R.x - 12, tz = R.z - 4, ty = heightAt(tx, tz);
      box(4, 0.7, 1.2, wood, fixed, tx, ty + 0.35, tz); box(3.6, 0.1, 0.9, matF(0x4a8aba), fixed, tx, ty + 0.68, tz); addCollider(tx, tz, 1.6);
      box(3.4, 0.9, 1.0, plank, fixed, tx + 7, ty + 0.45, tz + 5); box(3.0, 0.2, 0.8, matF(0xd9b85a), fixed, tx + 7, ty + 1.0, tz + 5); addCollider(tx + 7, tz + 5, 1.6);
    }
    const px = R.x + 32, pz = R.z - 14, py = heightAt(px, pz);                                                   // a windpump
    for (const [dx, dz] of [[-1.2, -1.2], [1.2, -1.2], [-1.2, 1.2], [1.2, 1.2]]) cyl(0.12, 0.2, 10, woodDk, fixed, px + dx * 0.6, py + 5, pz + dz * 0.6, 5).rotation.z = dx * 0.04;
    cyl(1.6, 1.6, 1.2, wood, fixed, px, py + 0.6, pz + 2.4, 10);
    const rotor = new THREE.Group();
    for (let k = 0; k < 8; k++) { const b = box(0.5, 3.2, 0.08, k % 2 ? steel : matF(0xcfd5e2), rotor, 0, 1.7, 0); b.rotation.z = 0; b.position.set(Math.sin(k * Math.PI / 4) * 1.7, Math.cos(k * Math.PI / 4) * 1.7, 0); b.rotation.z = -k * Math.PI / 4; }
    const mv = movable(rotor); mv.position.set(px, py + 10.4, pz + 0.7); group.add(mv);
    registerAnimation((t) => { mv.rotation.z = t * 1.2; });
    addCollider(px, pz, 1.5); addCollider(px, pz + 2.4, 1.8);
    for (let i = 0; i < 6; i++) { const x = R.x - 8 + (i % 3) * 3.2 + 40, z = R.z + 32 + Math.floor(i / 3) * 3, y = heightAt(x, z); cyl(1.0, 1.0, 1.0, matF(0xd9b85a), fixed, x, y + 0.5, z, 9); addCollider(x, z, 1.2); }   // hay bales
    buildings += 2;
  }

  // ---------- the old mine: timber door in a rock wall, rails and carts ----------
  {
    const M = MINE_F, y = heightAt(M.x, M.z);
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(18, 22, 20, 12), matF(0xb5563a)); wall.position.set(M.x, y + 9, M.z - 16); fixed.add(wall);
    const wall2 = new THREE.Mesh(new THREE.CylinderGeometry(11, 14, 28, 10), matF(0xa84a30)); wall2.position.set(M.x - 12, y + 12, M.z - 22); fixed.add(wall2);
    box(0.7, 6.5, 0.7, woodDk, fixed, M.x - 3.2, y + 3.25, M.z + 1.2); box(0.7, 6.5, 0.7, woodDk, fixed, M.x + 3.2, y + 3.25, M.z + 1.2); box(7.6, 0.8, 0.9, woodDk, fixed, M.x, y + 6.6, M.z + 1.2);
    box(5.4, 5.8, 0.3, dark, fixed, M.x, y + 2.9, M.z + 0.9);
    sign(fixed, 'Old Mine', 4.6, 1.2, M.x, y + 8.2, M.z + 1.6);
    for (const dz of [-0.6, 0.6]) box(0.14, 0.14, 16, steel, fixed, M.x + dz, y + 0.18, M.z + 9);
    for (let i = 0; i < 8; i++) box(2.0, 0.1, 0.3, woodDk, fixed, M.x, y + 0.1, M.z + 2 + i * 2);
    for (const [dx, dz] of [[0, 8], [0.4, 14]]) { const cx = M.x + dx, cz = M.z + dz; box(2.0, 1.1, 1.6, matF(0x59616d), fixed, cx, heightAt(cx, cz) + 0.9, cz); box(1.8, 0.4, 1.4, matF(0xd9b020), fixed, cx, heightAt(cx, cz) + 1.5, cz); addRectCollider(cx, cz, 2.2, 1.8, 0, 1.1); }
    addCollider(M.x - 12, M.z - 22, 12); addCollider(M.x, M.z - 16, 18); addCollider(M.x - 3.2, M.z + 1.2, 0.9); addCollider(M.x + 3.2, M.z + 1.2, 0.9);
    for (let i = 0; i < 7; i++) { const x = M.x + 12 + (i % 4) * 2, z = M.z + 4 + Math.floor(i / 4) * 2.4; const rk = new THREE.Mesh(new THREE.DodecahedronGeometry(0.9, 0), matF(0xcfd5e2)); at(rk, fixed, x, heightAt(x, z) + 0.5, z, i); addCollider(x, z, 1.0); }
    buildings++;
  }

  // ---------- Dry Gulch (where the train stops) ----------
  {
    const G = DRY_GULCH, y = heightAt(G.x, G.z);
    box(14, 0.22, 6, plank, fixed, G.x, y + 0.08, G.z + 4);
    sign(fixed, 'Dry Gulch', 5, 1.3, G.x - 8, y + 3.4, G.z + 2); cyl(0.14, 0.16, 3.4, woodDk, fixed, G.x - 8, y + 1.7, G.z + 2.1, 6); addCollider(G.x - 8, G.z + 2.1, 0.5);
    for (const [dx, dz] of [[6, 7], [8, 9], [-6, 8]]) { const x = G.x + dx, z = G.z + dz; box(2.0, 2.0, 2.0, wood, fixed, x, heightAt(x, z) + 1, z, dx); addCollider(x, z, 1.5); }
    buildings++;
  }

  // ---------- the canyon: red rock walls, the outlaws' hideout, a camp fire, dynamite ----------
  const rockMats = rockCol.map((c) => matF(c));
  const pillar = (x: number, z: number, r: number, h: number, i: number) => {
    const y = heightAt(x, z), parts = 3 + (i % 2);
    for (let k = 0; k < parts; k++) cyl(r * (1 - k * 0.07), r * (1.1 - k * 0.07), h / parts, rockMats[(i + k) % 4], fixed, x, y + (k + 0.5) * h / parts, z, 9);
    cyl(r * 0.9, r * 0.9, 0.6, matF(0xd9a070), fixed, x, y + h + 0.1, z, 9);
    addCollider(x, z, r * 0.92);
  };
  {
    const cx = CANYON.x, z0 = DRY_GULCH.z - 24, z1 = HIDEOUT.z - 36;
    let i = 0;
    for (let z = z0; z > z1; z -= 11) for (const s of [-1, 1]) { const x = cx + s * (36 + rng.range(0, 4)); pillar(x, z + rng.range(-2, 2), rng.range(7, 10), rng.range(20, 34), i++); if (z % 2 === 0) pillar(x + s * 10, z - 4, rng.range(8, 12), rng.range(26, 42), i++); }
    for (let k = -4; k <= 4; k++) pillar(cx + k * 9, z1 - 4 + Math.abs(k) * 0.8, 9, 28 + (k % 2 ? 6 : 0), i++);          // the end of the canyon
  }
  {
    const H = HIDEOUT, y = heightAt(H.x, H.z);
    for (const [dx, dz, w, d, yw] of [[-18, -6, 8, 6, 0.5], [18, -8, 9, 6, -0.4], [-14, 16, 7, 5, 2.4]] as number[][]) {
      const g = new THREE.Group(); g.position.set(H.x + dx, heightAt(H.x + dx, H.z + dz), H.z + dz); g.rotation.y = yw; fixed.add(g);
      box(w, 4.2, d, matF(0x6e5a44), g, 0, 2.1, 0); { const r = gableRoof(w, d, 1.2, 0.4, matF(0x4a3a2c)); r.position.set(0, 4.2, 0); g.add(r); }
      box(1.4, 2.6, 0.2, dark, g, 0, 1.3, d / 2 + 0.06); box(1.2, 1.0, 0.15, glass, g, w * 0.3, 2.6, d / 2 + 0.06);
      addRectCollider(H.x + dx, H.z + dz, w + 0.4, d + 0.4, yw, 1.5); buildings++;
    }
    cyl(1.3, 1.5, 0.4, matF(0x4a4a4a), fixed, H.x + 2, y + 0.2, H.z + 6, 10);
    const fl = new THREE.Mesh(new THREE.ConeGeometry(0.7, 1.6, 8), new THREE.MeshBasicMaterial({ color: 0xff8a2e })); fl.userData.keep = true; at(fl, fixed, H.x + 2, y + 1.2, H.z + 6); flicker(fl, 11);
    addCollider(H.x + 2, H.z + 6, 1.5);
    for (let k = 0; k < 6; k++) { const x = H.x + 8 + (k % 3) * 1.4, z = H.z + 12 + Math.floor(k / 3) * 1.4; box(1.1, 1.1, 1.1, red, fixed, x, heightAt(x, z) + 0.55, z, k); addCollider(x, z, 0.9); }       // dynamite crates
    sign(fixed, 'WANTED', 3, 1.3, H.x - 5, y + 2.6, H.z + 14, '#e8d8a8', '#7a1f1f', '#5e3b25'); cyl(0.12, 0.14, 2.8, woodDk, fixed, H.x - 5, y + 1.4, H.z + 14.1, 6); addCollider(H.x - 5, H.z + 14.1, 0.5);
    cyl(0.2, 0.25, 9, woodDk, fixed, H.x, y + 4.5, H.z - 14, 6); waveFlag(group, 3.2, 2, 0x1a1a22, H.x + 1.7, y + 8.2, H.z - 14); addCollider(H.x, H.z - 14, 0.6);
  }

  // ---------- shacks round the town, cacti, rocks, tumbleweeds, far mesas ----------
  const smokeSpots: { x: number; y: number; z: number }[] = [];
  for (const [i, s] of shackSitesF().entries()) {
    const g = new THREE.Group(); g.position.set(s.x, heightAt(s.x, s.z) - 0.3, s.z); g.rotation.y = s.yaw; fixed.add(g);
    box(s.w, 3.6, s.d, i % 2 ? matF(0xa0703c) : matF(0xc99a5a), g, 0, 1.8, 0);
    { const r = gableRoof(s.w, s.d, 1.3, 0.4, i % 3 ? matF(0x6e4524) : matF(0x4a4a4a)); r.position.set(0, 3.6, 0); g.add(r); }
    box(1.3, 2.4, 0.2, dark, g, 0, 1.2, s.d / 2 + 0.05); box(1.1, 1.0, 0.15, glass, g, s.w * 0.28, 2.3, s.d / 2 + 0.05);
    cyl(0.4, 0.45, 2.4, stone, g, s.w * 0.3, 4.6, -s.d * 0.2, 6);
    if (i % 2 === 0) { const lx = s.w * 0.3, lz = -s.d * 0.2; smokeSpots.push({ x: s.x + lx * Math.cos(s.yaw) + lz * Math.sin(s.yaw), y: heightAt(s.x, s.z) + 5.4, z: s.z - lx * Math.sin(s.yaw) + lz * Math.cos(s.yaw) }); }
    addRectCollider(s.x, s.z, s.w + 0.4, s.d + 0.4, s.yaw, 1.5); buildings++;
  }
  chimneySmoke(group, smokeSpots, 0xcfc8bc);

  const cactusGeo = (() => {
    const parts: THREE.BufferGeometry[] = [new THREE.CylinderGeometry(0.4, 0.5, 4.6, 8).translate(0, 2.3, 0)];
    parts.push(new THREE.CylinderGeometry(0.3, 0.3, 1.4, 7).rotateZ(Math.PI / 2).translate(0.9, 2.2, 0), new THREE.CylinderGeometry(0.28, 0.3, 1.8, 7).translate(1.5, 3.0, 0));
    parts.push(new THREE.CylinderGeometry(0.3, 0.3, 1.2, 7).rotateZ(Math.PI / 2).translate(-0.8, 3.0, 0), new THREE.CylinderGeometry(0.26, 0.28, 1.5, 7).translate(-1.35, 3.7, 0));
    return mergeGeometries(parts.map((p) => p.toNonIndexed()))!;
  })();
  const bushG = new THREE.IcosahedronGeometry(0.9, 0).scale(1.3, 0.6, 1.3).translate(0, 0.4, 0);
  const rockG = new THREE.DodecahedronGeometry(1, 0);
  const cacti: { x: number; z: number; s: number }[] = [], bushes: { x: number; z: number; s: number }[] = [], rocks: { x: number; z: number; s: number }[] = [];
  const free = (x: number, z: number, margin = 0) => {
    if (dist(x, z, TOWN_F) < 130 + margin) return false;
    if (dist(x, z, STATION_F) < STATION_F.r + 28 || dist(x, z, RANCH) < RANCH.r + 20 || dist(x, z, MINE_F) < MINE_F.r + 30) return false;
    if (dist(x, z, DRY_GULCH) < DRY_GULCH.r + 18 || dist(x, z, CANYON) < CANYON.r + 36 || dist(x, z, HIDEOUT) < HIDEOUT.r + 30) return false;
    if (Math.abs(z - (STATION_F.z + 8)) < 7 && Math.abs(x - STATION_F.x) < 190) return false;       // the railway
    if (dist(x, z, GATE_F) < 34 || dist(x, z, GATE_E_WEST) < 34 || roadDistanceF(x, z) < 8 + margin) return false;
    return Math.hypot(x - FC.x, z - FC.z) <= 357;
  };
  let guard = 0;
  while (cacti.length < 420 && guard++ < 60000) { const x = FC.x + rng.range(-355, 355), z = FC.z + rng.range(-355, 355); if (free(x, z)) cacti.push({ x, z, s: rng.range(0.7, 1.5) }); }
  guard = 0;
  while (bushes.length < 320 && guard++ < 60000) { const x = FC.x + rng.range(-355, 355), z = FC.z + rng.range(-355, 355); if (free(x, z, -3)) bushes.push({ x, z, s: rng.range(0.7, 1.4) }); }
  guard = 0;
  while (rocks.length < 200 && guard++ < 40000) { const x = FC.x + rng.range(-355, 355), z = FC.z + rng.range(-355, 355); if (free(x, z, -2)) rocks.push({ x, z, s: rng.range(0.8, 3.0) }); }
  const cactusM = new THREE.InstancedMesh(cactusGeo, matF(0x4f8a4a), cacti.length);
  const bushM = new THREE.InstancedMesh(bushG, matF(0x9a8a4a), bushes.length);
  const rockM = new THREE.InstancedMesh(rockG, matF(0xb86a4a), rocks.length);
  const tmp = new THREE.Object3D();
  cacti.forEach((p, i) => { tmp.position.set(p.x, heightAt(p.x, p.z), p.z); tmp.rotation.set(0, i * 1.3, 0); tmp.scale.setScalar(p.s); tmp.updateMatrix(); cactusM.setMatrixAt(i, tmp.matrix); cactusM.setColorAt(i, new THREE.Color(i % 3 ? 0x4f8a4a : 0x3f7a40)); addCollider(p.x, p.z, 0.6 * p.s); });
  bushes.forEach((p, i) => { tmp.position.set(p.x, heightAt(p.x, p.z), p.z); tmp.rotation.set(0, i * 2.1, 0); tmp.scale.setScalar(p.s); tmp.updateMatrix(); bushM.setMatrixAt(i, tmp.matrix); });
  rocks.forEach((p, i) => { tmp.position.set(p.x, heightAt(p.x, p.z) + p.s * 0.3, p.z); tmp.rotation.set(0, i * 1.7, 0); tmp.scale.set(p.s, p.s * 0.75, p.s); tmp.updateMatrix(); rockM.setMatrixAt(i, tmp.matrix); if (p.s > 1.2) addCollider(p.x, p.z, p.s * 0.85); });
  cactusM.userData.sway = 0.5; bushM.userData.sway = 1.5;
  for (const im of [cactusM, bushM, rockM]) group.add(chunkInstanced(im));
  void addCrown;

  // tumbleweeds roll across the desert in the wind (they pass through everything: they are light)
  const weedN = 14, weeds = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.7, 0), new THREE.MeshToonMaterial({ color: 0xb79a5a, wireframe: true }), weedN);
  weeds.frustumCulled = false; group.add(weeds);
  const wseed = Array.from({ length: weedN }, () => ({ z: FC.z + rng.range(-330, 330), x0: rng.range(0, 700), sp: rng.range(3.5, 6.5), r: rng.range(0.7, 1.3) }));
  registerAnimation((t) => {
    wseed.forEach((w, i) => {
      const x = FC.x - 350 + ((w.x0 + t * w.sp) % 700), z = w.z + Math.sin(t * 0.4 + i) * 6, y = heightAt(x, z) + w.r * 0.8 + Math.abs(Math.sin(t * 2.3 + i)) * 0.5;
      tmp.position.set(x, y, z); tmp.rotation.set(t * 3 + i, 0, t * 4); tmp.scale.setScalar(w.r); tmp.updateMatrix(); weeds.setMatrixAt(i, tmp.matrix);
    });
    weeds.instanceMatrix.needsUpdate = true;
  });

  const far = new THREE.Group();                                                                                 // far mesas round the horizon
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2, r = 455 + (i % 3) * 25, h = 45 + ((i * 37) % 50), rad = 38 + (i % 4) * 8;
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rad * 0.8, rad, h, 8), rockMats[i % 4]); m.position.set(FC.x + Math.cos(a) * r, h / 2 - 4, FC.z + Math.sin(a) * r); far.add(m);
  }
  fixed.add(far);
  void ROADS_F;
  return { update: () => {}, counts: { buildings, trees: cacti.length, train: 5 } };
}

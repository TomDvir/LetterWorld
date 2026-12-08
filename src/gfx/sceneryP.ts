import * as THREE from 'three';
import { addCollider, addRectCollider } from '../world/colliders';
import { BAY_P, CAMP_P, FORT_P, ISLAND_P, JUNGLE_P, PIER_DECK, PIER_P, TOWN_P, heightAt } from '../world/terrain';
import { LAND_P_CENTER as PC } from '../world/lands';
import { SIDE } from '../world/sidePlaces';
import { PLACES_P } from '../world/zones';
import { Rng } from '../core/rng';
import { gableRoof } from './roofs';
import { flicker, waveFlag } from './anim';
import { buildShip } from './sceneryE';

const cache = new Map<number, THREE.MeshToonMaterial>();
export const matP = (c: number) => { let m = cache.get(c); if (!m) { m = new THREE.MeshToonMaterial({ color: c }); cache.set(c, m); } return m; };
export const at = <T extends THREE.Object3D>(o: T, p: THREE.Object3D, x: number, y: number, z: number, ry = 0): T => { o.position.set(x, y, z); o.rotation.y = ry; p.add(o); return o; };
export const box = (w: number, h: number, d: number, mat: THREE.Material, p: THREE.Object3D, x: number, y: number, z: number, ry = 0) => at(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat), p, x, y, z, ry);
export const cyl = (rt: number, rb: number, h: number, mat: THREE.Material, p: THREE.Object3D, x: number, y: number, z: number, seg = 10) => at(new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat), p, x, y, z);
export const cone = (r: number, h: number, mat: THREE.Material, p: THREE.Object3D, x: number, y: number, z: number, seg = 10) => at(new THREE.Mesh(new THREE.ConeGeometry(r, h, seg), mat), p, x, y, z);

export function sign(parent: THREE.Object3D, text: string, w: number, h: number, x: number, y: number, z: number, bg = '#3a2616', ink = '#ffd23a', border = '#e8b020') {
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

/** A pirate flag: a black flag with a white skull, waving on a pole. */
function skullFlag(group: THREE.Group, fixed: THREE.Group, x: number, z: number, height: number, w = 2.2) {
  const y = heightAt(x, z);
  cyl(0.12, 0.16, height, matP(0x3a2a1c), fixed, x, y + height / 2, z, 6);
  waveFlag(group, w, 1.4, 0x14141a, x + w / 2, y + height - 0.8, z);
  const sk = new THREE.Mesh(new THREE.CircleGeometry(0.36, 10), new THREE.MeshBasicMaterial({ color: 0xf4f6fa, side: THREE.DoubleSide })); sk.userData.keep = true; sk.position.set(x + w * 0.5, y + height - 0.7, z + 0.04); group.add(sk);
}
function palm(fixed: THREE.Group, x: number, z: number, h: number, lean: number) {
  const y = heightAt(x, z);
  const t = cyl(0.18, 0.3, h, matP(0x8a6a3a), fixed, x + Math.sin(lean) * h * 0.2, y + h / 2, z, 6); t.rotation.z = lean * 0.4;
  const tx = x + Math.sin(lean) * h * 0.4, ty = y + h;
  for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; const leaf = cone(0.7, 3.2, matP(k % 2 ? 0x2f8a3a : 0x3aa046), fixed, tx + Math.cos(a) * 1.4, ty - 0.2, z + Math.sin(a) * 1.4, 4); leaf.rotation.z = Math.cos(a) * 1.25; leaf.rotation.x = Math.sin(a) * 1.25; }
  at(new THREE.Mesh(new THREE.SphereGeometry(0.28, 6, 5), matP(0x5a3a1c)), fixed, tx, ty - 0.5, z);
}
function cannon(p: THREE.Object3D, x: number, y: number, z: number, ry: number) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; p.add(g);
  const barrel = cyl(0.5, 0.7, 3.6, matP(0x2e3238), g, 0, 1.3, 0.3, 10); barrel.rotation.x = Math.PI / 2 - 0.1;
  box(1.5, 0.5, 2.6, matP(0x6e4524), g, 0, 0.8, -0.2);
  for (const sx of [-1, 1]) { const w = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.13, 5, 12), matP(0x5a3a1c)); w.rotation.y = Math.PI / 2; w.position.set(sx * 0.9, 0.75, -0.1); g.add(w); }
}
function barrel(p: THREE.Object3D, x: number, z: number) { const y = heightAt(x, z); const b = cyl(0.55, 0.55, 1.1, matP(0x7a5230), p, x, y + 0.55, z, 8); cyl(0.57, 0.57, 0.1, matP(0x2e3238), p, x, y + 0.3, z, 8); cyl(0.57, 0.57, 0.1, matP(0x2e3238), p, x, y + 0.85, z, 8); void b; }
function chest(p: THREE.Object3D, x: number, z: number, ry: number) {
  const y = heightAt(x, z), g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; p.add(g);
  box(1.4, 0.7, 0.9, matP(0x7a4a22), g, 0, 0.35, 0); box(1.45, 0.25, 0.95, matP(0x5a3a1c), g, 0, 0.8, 0); box(1.5, 0.12, 0.2, matP(0xe8b020), g, 0, 0.55, 0.46); box(0.2, 0.3, 0.1, matP(0xe8b020), g, 0, 0.65, 0.5);
  for (let k = 0; k < 5; k++) at(new THREE.Mesh(new THREE.SphereGeometry(0.15, 6, 4), matP(0xffd23a)), g, -0.45 + k * 0.22, 0.95 + (k % 2) * 0.05, -0.1 + (k % 3) * 0.1);
}

export interface SceneryP { update: (t: number) => void; counts: { buildings: number; palms: number; ships: number } }

/** Everything that stands on the pirate island: Port Skull, the pier with moored ships, Skull Fortress, Treasure Bay, the pirate camp and a palm jungle. */
export function buildSceneryP(group: THREE.Group, fixed: THREE.Group): SceneryP {
  const rng = new Rng(9100);
  const wood = matP(0x8a5a30), woodDk = matP(0x5e3b25), plank = matP(0xb08a5a), dark = matP(0x2b2118), stone = matP(0x8a8e98), stoneDk = matP(0x666a74), tarp = matP(0xe8dcc0), black = matP(0x14141a), red = matP(0xb02a2a);
  let buildings = 0, palms = 0, ships = 0;

  // ---------- Port Skull: wooden houses with plank walls and dark roofs ----------
  const houses: [string, number, number, number, number, number][] = [
    ['The Rusty Anchor', -42, -50, 17, 11, 0x9a6a3a], ['Shipyard', 0, -52, 15, 10, 0x7a5a3a], ['Port Office', 40, -50, 13, 9, 0xa87a4a],
    ['General Store', -42, 52, 13, 9, 0x8a6a4a], ["Pip's House", 0, 54, 14, 9, 0x6a8a9a], ['Sail Loft', 40, 52, 13, 9, 0xa08a5a],
  ];
  for (const [name, dx, dz, w, d, col] of houses) {
    const x = TOWN_P.x + dx, z = TOWN_P.z + dz, y = heightAt(x, z), g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = dz < 0 ? 0 : Math.PI; fixed.add(g);
    const h = 5.2;
    box(w, h, d, matP(col), g, 0, h / 2, 0); box(w + 0.4, 0.4, d + 0.4, woodDk, g, 0, 0.2, 0);
    for (let k = -2; k <= 2; k++) box(0.25, h, d + 0.1, woodDk, g, k * w / 5, h / 2, 0);                       // plank seams
    { const r = gableRoof(w, d, 2.6, 0.7, black); r.position.set(0, h, 0); g.add(r); }
    box(1.7, 3.2, 0.25, dark, g, 0, 1.6, d / 2 + 0.08);
    for (const sx of [-1, 1]) { box(1.5, 1.4, 0.15, matP(0xffe9a0), g, sx * w * 0.3, 2.9, d / 2 + 0.06); box(1.7, 0.2, 0.3, woodDk, g, sx * w * 0.3, 2.1, d / 2 + 0.15); }
    sign(g, name, Math.min(w - 1, 9), 1.4, 0, h + 0.1 + 0.5, d / 2 + 0.3);
    addRectCollider(x, z, w + 0.5, d + 0.5, dz < 0 ? 0 : Math.PI, 1.6); buildings++;
  }
  skullFlag(group, fixed, TOWN_P.x + 1, TOWN_P.z - 14, 9, 2.6); addCollider(TOWN_P.x + 1, TOWN_P.z - 14, 0.6);
  { const wx = TOWN_P.x + 20, wz = TOWN_P.z + 14, wy = heightAt(wx, wz); cyl(1.6, 1.8, 1.0, stone, fixed, wx, wy + 0.5, wz, 12); cyl(1.2, 1.2, 0.1, matP(0x3a7aa0), fixed, wx, wy + 1.0, wz, 12); addCollider(wx, wz, 1.9); }   // a well
  for (let i = 0; i < 10; i++) { const a = i * 0.9 + 0.3, r = 26 + (i % 3) * 8, x = TOWN_P.x + Math.cos(a) * r, z = TOWN_P.z + Math.sin(a) * r; if (Math.hypot(x - PLACES_P.pip.x, z - PLACES_P.pip.z) < 5) continue; barrel(fixed, x, z); addCollider(x, z, 0.7); }

  // ---------- the pier, with moored pirate ships and a quay with cannons ----------
  {
    const P = PIER_P, z0 = P.z - P.len / 2;
    for (let k = 0; k < P.len / 3; k++) { box(P.w, 0.25, 2.9, plank, fixed, P.x, PIER_DECK - 0.15, z0 + 1.5 + k * 3); }
    for (let k = 0; k <= P.len / 6; k++) for (const sx of [-1, 1]) cyl(0.25, 0.3, 4, woodDk, fixed, P.x + sx * (P.w / 2 - 0.2), -1.4, z0 + k * 6, 6);
    for (const sx of [-1, 1]) box(0.2, 0.9, P.len, woodDk, fixed, P.x + sx * (P.w / 2), 0.8, P.z);
    for (const [sx, zz, sc] of [[-1, P.z - 10, 0.85], [1, P.z + 4, 0.7]] as [number, number, number][]) {
      const sh = buildShip(1, 0x2a2a30, true); sh.scale.setScalar(sc); sh.position.set(P.x + sx * (11 * sc + P.w / 2 + 2), -0.3, zz); sh.rotation.y = Math.PI / 2; fixed.add(sh); ships++;
    }
    sign(fixed, 'Port Skull', 6, 1.4, P.x, 3.2, P.z + P.len / 2 - 4); cyl(0.1, 0.1, 3, woodDk, fixed, P.x, 1.6, P.z + P.len / 2 - 4.3, 5);
    for (let i = 0; i < 4; i++) { const cx = P.x + (i % 2 ? 12 : -12), cz = P.z + P.len / 2 + 10 + i * 5; cannon(fixed, cx, heightAt(cx, cz), cz, Math.PI); addCollider(cx, cz, 1.6); }
  }

  // ---------- Skull Fortress: stone walls round the hill, towers, a gate facing north, a big skull ----------
  {
    const F = FORT_P, y0 = heightAt(F.x, F.z), R = 20;
    for (let k = 0; k < 16; k++) {
      const a = k / 16 * Math.PI * 2, nx = Math.cos(a), nz = Math.sin(a), x = F.x + nx * R, z = F.z + nz * R;
      if (nz < -0.85 && Math.abs(nx) < 0.5) continue;                                                           // the gate gap to the north
      const y = heightAt(x, z);
      const w = box(8.6, 6, 2, stone, fixed, x, y + 3, z, -a + Math.PI / 2);
      for (const s of [-3, -1, 1, 3]) box(1.4, 1, 2.1, stoneDk, fixed, x + Math.cos(-a) * s * 0 + (-nz) * s, y + 6.5, z + nx * s, -a + Math.PI / 2);
      void w; addRectCollider(x, z, 8.8, 2.2, -a + Math.PI / 2, 1);
    }
    for (const [dx, dz] of [[-R, 0], [R, 0], [0, R], [-14, -15], [14, -15]]) {
      const x = F.x + dx, z = F.z + dz, y = heightAt(x, z);
      cyl(3.2, 3.6, 11, stone, fixed, x, y + 5.5, z, 10); cone(4, 3.5, black, fixed, x, y + 12.7, z, 10); addCollider(x, z, 3.9);
      skullFlag(group, fixed, x, z, 16, 1.6);
    }
    for (let i = 0; i < 6; i++) { const a = Math.PI * (0.15 + i * 0.14), cx = F.x + Math.cos(a) * 17, cz = F.z + Math.sin(a) * 17; cannon(fixed, cx, heightAt(cx, cz), cz, a + Math.PI / 2 * 0); }
    // a great skull over the gate (white box skull with dark eyes)
    const gx = F.x, gz = F.z - R - 0.5, gy = heightAt(gx, gz) + 11;
    box(7, 5.5, 2, matP(0xf4f6fa), fixed, gx, gy, gz); box(4, 2, 2, matP(0xf4f6fa), fixed, gx, gy - 3.6, gz);
    for (const s of [-1, 1]) { box(1.7, 1.7, 0.4, black, fixed, gx + s * 1.6, gy + 0.4, gz - 1.1); }
    box(1, 1.1, 0.4, black, fixed, gx, gy - 1.4, gz - 1.1);
    for (const s of [-1, 1]) { box(2.2, 11, 2.4, stone, fixed, gx + s * 6.5, y0 + 4, gz); addRectCollider(gx + s * 6.5, gz, 2.4, 2.6, 0, 1); }
    sign(fixed, 'Skull Fortress', 9, 1.6, gx, gy - 6.6, gz - 1.2, '#14141a', '#f4f6fa', '#b02a2a');
    buildings += 2;
  }

  // ---------- Treasure Bay: a cave in the rocks, chests, a big X ----------
  {
    const B = BAY_P, y = heightAt(B.x, B.z);
    for (let i = 0; i < 14; i++) { const a = -0.2 + i / 13 * (Math.PI + 0.4) + Math.PI, r = 22 + (i % 3) * 3, x = B.x + Math.cos(a) * r, z = B.z + Math.sin(a) * r, h = rng.range(5, 9); cone(rng.range(3.4, 5.5), h, matP([0x8a8e98, 0x7a7e88, 0x9a9ea8][i % 3]), fixed, x, heightAt(x, z) + h * 0.4, z, 6); addCollider(x, z, 3.2); }
    box(8, 5, 5, black, fixed, B.x, y + 2.5, B.z - 22.5); box(10, 1.2, 6.5, stoneDk, fixed, B.x, y + 5.4, B.z - 22.5);
    for (let i = 0; i < 5; i++) chest(fixed, B.x - 8 + i * 4, B.z + 5 + (i % 2) * 3, i * 0.4 - 0.5);
    box(9, 0.12, 1.1, red, fixed, B.x, y + 0.08, B.z - 3, 0.7); box(9, 0.12, 1.1, red, fixed, B.x, y + 0.08, B.z - 3, -0.7);
    skullFlag(group, fixed, B.x + 18, B.z + 12, 7);
  }

  // ---------- the pirate camp: tents, a fire, barrels, a flag ----------
  {
    const C = CAMP_P, y = heightAt(C.x, C.z);
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + 0.3, px = C.x + Math.cos(a) * 20, pz = C.z + Math.sin(a) * 20; cone(4, 4.4, i % 2 ? tarp : matP(0xb04a3a), fixed, px, heightAt(px, pz) + 2.2, pz, 6); box(1, 2, 0.1, dark, fixed, px - Math.cos(a) * 3, heightAt(px, pz) + 1, pz - Math.sin(a) * 3, -a); addCollider(px, pz, 3.6); buildings++; }
    cyl(1.6, 1.8, 0.4, matP(0x4a4a52), fixed, C.x, y + 0.2, C.z, 8);
    const fire = cone(1, 2.4, new THREE.MeshBasicMaterial({ color: 0xff8a2a }), group, C.x, y + 1.6, C.z, 7); fire.userData.keep = true; flicker(fire, 5);
    for (let k = 0; k < 4; k++) { const a = k * 1.6, lx = C.x + Math.cos(a) * 3.4, lz = C.z + Math.sin(a) * 3.4; cyl(0.35, 0.35, 2.4, woodDk, fixed, lx, heightAt(lx, lz) + 0.5, lz, 5).rotation.z = 1.4; }
    for (let i = 0; i < 6; i++) { const a = i * 1.05 + 0.5, x = C.x + Math.cos(a) * 9, z = C.z + Math.sin(a) * 9; barrel(fixed, x, z); addCollider(x, z, 0.7); }
    skullFlag(group, fixed, C.x + 2, C.z - 8, 9, 2.4);
  }

  // ---------- palms, rocks, beach boats and treasure-map scrolls ----------
  const keepClear: { x: number; z: number; r: number }[] = [
    { x: TOWN_P.x, z: TOWN_P.z, r: 74 }, { x: FORT_P.x, z: FORT_P.z, r: 44 }, { x: BAY_P.x, z: BAY_P.z, r: 40 }, { x: CAMP_P.x, z: CAMP_P.z, r: 44 },
    { x: PIER_P.x, z: PIER_P.z + PIER_P.len / 2 + 8, r: 24 }, ...SIDE.maps.map((p) => ({ x: p.x, z: p.z, r: 8 })),
    ...[SIDE.pip, SIDE.pierPost].map((p) => ({ x: p.x, z: p.z, r: 14 })),
  ];
  const place = (minR: number, maxR: number) => { for (let k = 0; k < 24; k++) { const a = rng.range(0, Math.PI * 2), r = rng.range(minR, maxR), x = PC.x + Math.cos(a) * r, z = PC.z + Math.sin(a) * r; if (keepClear.some((c) => Math.hypot(x - c.x, z - c.z) < c.r)) continue; if (heightAt(x, z) < 0.2) continue; return { x, z }; } return null; };
  for (let i = 0; i < 70; i++) { const p = place(20, ISLAND_P.r - 12); if (!p) continue; palm(fixed, p.x, p.z, rng.range(6, 10), rng.range(-1, 1)); addCollider(p.x, p.z, 0.5); palms++; }
  for (let i = 0; i < 26; i++) { const p = place(JUNGLE_P.r * 0.2 + 30, ISLAND_P.r - 4); if (!p) continue; const s = rng.range(0.8, 2.2); const m = at(new THREE.Mesh(new THREE.DodecahedronGeometry(s, 0), matP([0x8a8e98, 0x9a9eaa, 0x70747e][i % 3])), fixed, p.x, heightAt(p.x, p.z) + s * 0.4, p.z, rng.range(0, 6)); m.scale.y = 0.7; if (s > 1.5) addCollider(p.x, p.z, s * 0.9); }
  for (let i = 0; i < 4; i++) { const a = -0.2 + i * 0.9, x = PC.x + Math.cos(a) * (ISLAND_P.r - 14), z = PC.z + Math.sin(a) * (ISLAND_P.r - 14) + 60; if (Math.hypot(x - CAMP_P.x, z - CAMP_P.z) < 40 || heightAt(x, z) < 0.1) continue; const b = box(5, 1, 1.8, wood, fixed, x, heightAt(x, z) + 0.5, z, a); b.rotation.z = 0.15; }
  for (const m of SIDE.maps) {                                                                        // a rolled-up treasure map piece with a gold glow
    const y = heightAt(m.x, m.z); box(0.9, 0.12, 1.2, matP(0xe8d9a8), fixed, m.x, y + 0.1, m.z, 0.4); cyl(0.18, 0.18, 1.3, matP(0xe8d9a8), fixed, m.x, y + 0.3, m.z, 8).rotation.z = Math.PI / 2;
    const glow = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.06, 5, 16), new THREE.MeshBasicMaterial({ color: 0xffd23a })); glow.rotation.x = Math.PI / 2; glow.position.set(m.x, y + 0.2, m.z); glow.userData.keep = true; group.add(glow);
  }
  return { update: (t: number) => { void t; }, counts: { buildings, palms, ships } };
}

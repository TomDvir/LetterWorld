import * as THREE from 'three';
import { addCollider, addRectCollider } from '../world/colliders';
import { CRATER_G, GARDEN_G, LANDING_G, MOON_CRATERS, NEST_G, OBSERVATORY_G, PAD_G, heightAt } from '../world/terrain';
import { GATE_G, LAND_G_CENTER as GC } from '../world/lands';
import { DISH_G, DOMES, EARTH_G, FLAG_G, podSitesG } from '../world/placesG';
import { SIDE } from '../world/sidePlaces';
import { Rng } from '../core/rng';
import { registerAnimation, waveFlag } from './anim';

const cache = new Map<number, THREE.MeshToonMaterial>();
/** Shared materials: same colour, same material (so they can be merged). */
export const matG = (c: number) => { let m = cache.get(c); if (!m) { m = new THREE.MeshToonMaterial({ color: c }); cache.set(c, m); } return m; };
const neonCache = new Map<number, THREE.MeshBasicMaterial>();
const neon = (c: number) => { let m = neonCache.get(c); if (!m) { m = new THREE.MeshBasicMaterial({ color: c }); neonCache.set(c, m); } return m; };
const at = <T extends THREE.Object3D>(o: T, p: THREE.Object3D, x: number, y: number, z: number, ry = 0): T => { o.position.set(x, y, z); o.rotation.y = ry; p.add(o); return o; };
const box = (w: number, h: number, d: number, mat: THREE.Material, p: THREE.Object3D, x: number, y: number, z: number, ry = 0) => at(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat), p, x, y, z, ry);
const cyl = (rt: number, rb: number, h: number, mat: THREE.Material, p: THREE.Object3D, x: number, y: number, z: number, seg = 12) => at(new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat), p, x, y, z);
const cone = (r: number, h: number, mat: THREE.Material, p: THREE.Object3D, x: number, y: number, z: number, seg = 12) => at(new THREE.Mesh(new THREE.ConeGeometry(r, h, seg), mat), p, x, y, z);
const dome = (r: number, mat: THREE.Material, p: THREE.Object3D, x: number, y: number, z: number, sy = 1) => { const m = at(new THREE.Mesh(new THREE.SphereGeometry(r, 18, 9, 0, Math.PI * 2, 0, Math.PI / 2), mat), p, x, y, z); m.scale.y = sy; return m; };

function sign(parent: THREE.Object3D, text: string, w: number, h: number, x: number, y: number, z: number, bg = '#0f1840', ink = '#bfeaff', border = '#4aa3ff') {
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

/** A rocket standing on its fins: body, nose, window, fins and a red band. Its base is at y = 0. */
function rocket(p: THREE.Object3D, x: number, y: number, z: number, scale: number, body = 0xf4f6fa, accent = 0xe0405a) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(scale); p.add(g);
  cyl(1.7, 2.0, 11, matG(body), g, 0, 6.5, 0, 16);
  cone(1.7, 4.4, matG(accent), g, 0, 14.2, 0, 16);
  cyl(1.72, 1.72, 0.8, matG(accent), g, 0, 3.4, 0, 16);
  const win = at(new THREE.Mesh(new THREE.CircleGeometry(0.75, 14), neon(0x6ad8ff)), g, 0, 9.6, 1.72); win.userData.keep = true;
  const rim = at(new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.1, 6, 14), matG(0x59616d)), g, 0, 9.6, 1.72);
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; const f = box(0.3, 3.6, 2.6, matG(accent), g, Math.cos(a) * 2.2, 2.4, Math.sin(a) * 2.2); f.rotation.y = -a; }
  cyl(1.0, 1.3, 0.8, matG(0x2e3238), g, 0, 0.4, 0, 12);
  void rim;
  return g;
}

export interface SceneryG { update: (t: number) => void; counts: { buildings: number; rocks: number; crystals: number } }

/** Everything that stands in the Land of G (the Moon Base). Static parts go into `fixed` (merged later); moving parts into `group`. */
export function buildSceneryG(group: THREE.Group, fixed: THREE.Group): SceneryG {
  const rng = new Rng(7000);
  const white = matG(0xf4f6fa), steel = matG(0x59616d), iron = matG(0x2e3238), glassDome = new THREE.MeshToonMaterial({ color: 0xbfeaff, transparent: true, opacity: 0.35, depthWrite: false });
  const rockCol = [0x8a8e9a, 0x9a9eaa, 0x7a7e8a, 0xaaaeba];
  let buildings = 0, rocks = 0, crystals = 0;

  // ---------- the main street: round domes with a door, a ring of windows and an antenna ----------
  for (const D of DOMES) {
    const g = new THREE.Group(); g.position.set(D.x, heightAt(D.x, D.z), D.z); g.rotation.y = D.yaw; fixed.add(g);
    const r = D.r;
    cyl(r + 0.4, r + 0.6, 0.6, steel, g, 0, 0.3, 0, 24);
    dome(r, matG(D.wall), g, 0, 0.6, 0, 0.9);
    cyl(r + 0.05, r + 0.05, 0.5, matG(D.trim), g, 0, 2.6, 0, 24).scale.set(1, 1, 1);
    for (let i = 0; i < 9; i++) { const a = -1.2 + i * 0.3; const w = box(0.9, 0.9, 0.2, neon(0xffe9a0), g, Math.sin(a) * (r - 0.35), 4.0, Math.cos(a) * (r - 0.35), a); w.userData.keep = false; }
    box(2.2, 3.4, 0.4, matG(0x2e3238), g, 0, 2.3, r - 0.2);                                                 // the door
    box(2.6, 0.3, 0.6, matG(D.trim), g, 0, 4.2, r - 0.1);
    cyl(0.06, 0.06, 3, steel, g, 0, r * 0.9 + 2.2, 0, 5); at(new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), neon(D.trim)), g, 0, r * 0.9 + 3.8, 0);
    sign(g, D.name, Math.min(2 * r - 2, 8), 1.4, 0, 5.4, r + 0.15);
    addCollider(D.x, D.z, r + 0.6); buildings++;
  }
  { const f = FLAG_G, fy = heightAt(f.x, f.z);
    cyl(0.12, 0.15, 7, steel, fixed, f.x, fy + 3.5, f.z, 6); addCollider(f.x, f.z, 0.6);
    waveFlag(group, 2.8, 1.8, 0x4aa3ff, f.x + 1.4, fy + 6.2, f.z);
    cyl(1.6, 1.8, 0.5, steel, fixed, f.x, fy + 0.25, f.z, 14); }

  // ---------- the radio dish, tubes between the domes, solar panels ----------
  {
    const d = DISH_G, y = heightAt(d.x, d.z);
    cyl(0.5, 0.8, 6, steel, fixed, d.x, y + 3, d.z, 8); addCollider(d.x, d.z, 1.4);
    const dish = new THREE.Group(); dish.position.set(d.x, y + 6.4, d.z); group.add(dish);
    const bowl = new THREE.Mesh(new THREE.SphereGeometry(5, 18, 8, 0, Math.PI * 2, 0, 1.0), matG(0xdfe5f0)); bowl.rotation.x = Math.PI / 2 + 0.5; bowl.scale.set(1, 1, 0.5); bowl.userData.keep = true; dish.add(bowl);
    const feed = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 4, 5), steel); feed.position.set(0, 2.2, 0); feed.rotation.x = 0.5; dish.add(feed);
    registerAnimation((t) => { dish.rotation.y = Math.sin(t * 0.25) * 1.1; });
    for (let i = 0; i < 6; i++) {                                                                           // solar panels in a row
      const x = GC.x + 60 + i * 9, z = GC.z + 40; const sy = heightAt(x, z);
      box(7, 0.2, 3.6, matG(0x1a2a6a), fixed, x, sy + 1.6, z).rotation.x = -0.45; box(7.2, 0.1, 0.2, steel, fixed, x, sy + 1.9, z - 1.5);
      cyl(0.12, 0.12, 1.7, steel, fixed, x, sy + 0.85, z + 1, 5);
    }
    for (const x of [-37, -8, 20]) { const tx = GC.x + x, tz = GC.z; box(14, 1.8, 2.2, white, fixed, tx, heightAt(tx, tz) + 0.9, tz + 0.1 * x / 40); }   // low tubes along the street
  }

  // ---------- the little pods round the town ----------
  for (const p of podSitesG()) {
    const y = heightAt(p.x, p.z); dome(p.r, matG(0xdfe5f0), fixed, p.x, y, p.z, 0.85); box(1.2, 1.6, 0.3, iron, fixed, p.x, y + 0.8, p.z + p.r - 0.1);
    at(new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), neon(0xff5ae0)), fixed, p.x, y + p.r * 0.9 + 0.2, p.z);
    addCollider(p.x, p.z, p.r + 0.4); buildings++;
  }

  // ---------- the launch pad: a round pad, the big rocket, a gantry tower and the landing beacons ----------
  {
    const P = PAD_G, y = heightAt(P.x, P.z);
    cyl(24, 25, 0.5, matG(0x6a6e7a), fixed, P.x, y + 0.2, P.z - 8, 28);
    cyl(18, 18, 0.1, matG(0x8a8e9a), fixed, P.x, y + 0.5, P.z - 8, 28);
    rocket(fixed, P.x, y + 0.5, P.z - 8, 1.7); addCollider(P.x, P.z - 8, 4.2);
    const gx = P.x + 9, gz = P.z - 8;                                                                       // a gantry tower next to the rocket
    for (const [dx, dz] of [[-1.2, -1.2], [1.2, -1.2], [-1.2, 1.2], [1.2, 1.2]]) cyl(0.18, 0.18, 26, steel, fixed, gx + dx, y + 13, gz + dz, 5);
    for (let k = 0; k < 6; k++) box(2.8, 0.18, 2.8, steel, fixed, gx, y + 3 + k * 4.2, gz);
    box(9, 0.5, 0.6, matG(0xe8802a), fixed, gx - 4.5, y + 20, gz);
    addRectCollider(gx, gz, 3.2, 3.2, 0, 1.2);
    const sbx = P.x - 20, sbz = P.z + 6;                                                                    // the little pilot hut
    dome(5, white, fixed, sbx, y, sbz, 0.9); box(1.4, 2.2, 0.3, iron, fixed, sbx, y + 1.1, sbz + 4.8); sign(fixed, 'Launch Pad', 5.5, 1.2, sbx, y + 5.6, sbz + 4.2); addCollider(sbx, sbz, 5.4); buildings++;
    for (const b of SIDE.beacons) {                                                                          // landing beacons: a pole with a pulsing light
      const by = heightAt(b.x, b.z); cyl(0.14, 0.2, 3.4, steel, fixed, b.x, by + 1.7, b.z, 6); addCollider(b.x, b.z, 0.5);
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff5a5a })); lamp.position.set(b.x, by + 3.6, b.z); lamp.userData.keep = true; group.add(lamp);
      registerAnimation((t) => { lamp.scale.setScalar(0.8 + 0.35 * Math.max(0, Math.sin(t * 3 + b.x))); });
    }
  }

  // ---------- the observatory: a big dome with a telescope that turns ----------
  {
    const O = OBSERVATORY_G, y = heightAt(O.x, O.z);
    cyl(11, 12, 1.2, steel, fixed, O.x, y + 0.6, O.z, 24); dome(10, white, fixed, O.x, y + 1.2, O.z, 0.95); cyl(10.1, 10.1, 0.5, matG(0x8a5ad9), fixed, O.x, y + 4.2, O.z, 24);
    box(3.2, 10, 1.6, matG(0x0f1840), fixed, O.x, y + 8, O.z + 8.6).rotation.x = -0.45;                       // the slit in the dome
    box(2.4, 3.6, 0.4, iron, fixed, O.x, y + 2.6, O.z + 10.6); sign(fixed, 'Star Observatory', 8, 1.4, O.x, y + 6.2, O.z + 10.9);
    addCollider(O.x, O.z, 11.4); buildings++;
    const tel = new THREE.Group(); tel.position.set(O.x + 22, y + 1.5, O.z - 6); group.add(tel);                     // an outdoor telescope on a stand
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.7, 5, 10), matG(0xdfe5f0)); tube.rotation.z = -0.9; tube.position.y = 3; tube.userData.keep = true; tel.add(tube);
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.5, 3, 6), steel); stand.position.y = 1.5; stand.userData.keep = true; tel.add(stand);
    registerAnimation((t) => { tel.rotation.y = Math.sin(t * 0.2) * 0.9; }); addCollider(O.x + 22, O.z - 6, 1.2);
    for (const l of SIDE.lenses) { const ly = heightAt(l.x, l.z); at(new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.1, 6, 14).rotateX(Math.PI / 2), matG(0xf2c230)), fixed, l.x, ly + 0.2, l.z); }
  }

  // ---------- the moon garden: a big glass dome with plants and tomatoes ----------
  {
    const G = GARDEN_G, y = heightAt(G.x, G.z);
    cyl(16, 17, 0.8, steel, fixed, G.x, y + 0.4, G.z, 28);
    const gl = dome(15, glassDome, group, G.x, y + 0.8, G.z, 0.7); gl.userData.keep = true;
    for (let i = 0; i < 40; i++) {
      const a = rng.range(0, Math.PI * 2), r = Math.sqrt(rng.next()) * 12.5, px = G.x + Math.cos(a) * r, pz = G.z + Math.sin(a) * r;
      const h = rng.range(0.6, 1.6); cyl(0.08, 0.1, h, matG(0x3a8a3a), fixed, px, y + 0.8 + h / 2, pz, 5);
      at(new THREE.Mesh(new THREE.SphereGeometry(rng.range(0.4, 0.8), 8, 6), matG(i % 3 === 0 ? 0xe0302a : 0x4aa83a)), fixed, px, y + 0.8 + h, pz);
    }
    for (const v of SIDE.vents) { const vy = heightAt(v.x, v.z); cyl(0.9, 1.0, 0.8, steel, fixed, v.x, vy + 0.4, v.z, 10); cyl(0.7, 0.7, 0.1, neon(0x4fe0ff), fixed, v.x, vy + 0.85, v.z, 10); addCollider(v.x, v.z, 1.2); }
    addCollider(G.x, G.z, 15.5); buildings++;
  }

  // ---------- Comet Landing: a small landing pad and a rocket; the big crater with its rim and the alien nest ----------
  {
    const L = LANDING_G, y = heightAt(L.x, L.z);
    cyl(12, 13, 0.4, matG(0x6a6e7a), fixed, L.x, y + 0.2, L.z, 24); rocket(fixed, L.x + 2, y + 0.4, L.z - 2, 1.1, 0xe8e8f0, 0x4aa3ff); addCollider(L.x + 2, L.z - 2, 2.6);
    sign(fixed, 'Comet Landing', 5.5, 1.2, L.x - 8, y + 2.8, L.z + 8); cyl(0.12, 0.12, 2.6, steel, fixed, L.x - 8, y + 1.3, L.z + 8, 5);
    const C = CRATER_G;
    for (let i = 0; i < 46; i++) {                                                                          // rocks round the crater rim
      const a = i / 46 * Math.PI * 2 + rng.range(-0.05, 0.05), r = C.r + rng.range(-2, 10); if (Math.hypot(C.x + Math.cos(a) * r - LANDING_G.x, C.z + Math.sin(a) * r - LANDING_G.z) < 30) continue;
      const rx = C.x + Math.cos(a) * r, rz = C.z + Math.sin(a) * r, h = rng.range(5, 14);
      const rock = cone(rng.range(2.5, 6), h, matG(rockCol[i % 4]), fixed, rx, heightAt(rx, rz) + h * 0.4, rz, 6); rock.rotation.y = a; addCollider(rx, rz, 3); rocks++;
    }
    const N = NEST_G, ny = heightAt(N.x, N.z);                                                               // the alien nest: spiky purple pods and glowing eggs
    cyl(14, 15, 0.6, matG(0x2a1a4a), fixed, N.x, ny + 0.3, N.z, 20);
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2, px = N.x + Math.cos(a) * 12, pz = N.z + Math.sin(a) * 12; const sp = cone(1.4, rng.range(6, 10), matG(0x6a3ab0), fixed, px, ny + 4, pz, 5); sp.rotation.z = Math.cos(a) * 0.25; sp.rotation.x = -Math.sin(a) * 0.25; addCollider(px, pz, 1.4); }
    for (let i = 0; i < 7; i++) { const a = i * 2.1, r = 4 + (i % 3) * 2.2; at(new THREE.Mesh(new THREE.SphereGeometry(0.9, 10, 8), neon(i % 2 ? 0x5aff8a : 0xff5ae0)), fixed, N.x + Math.cos(a) * r, ny + 0.9, N.z + Math.sin(a) * r); }
  }

  // ---------- moon rocks, blue crystals, flags and a rover ----------
  const place = () => { for (let k = 0; k < 20; k++) { const a = rng.range(0, Math.PI * 2), r = Math.sqrt(rng.next()) * 345, x = GC.x + Math.cos(a) * r, z = GC.z + Math.sin(a) * r; if (Math.hypot(x - GATE_G.x, z - GATE_G.z) < 30) continue; if (Math.abs(z - GC.z) < 24 && Math.abs(x - GC.x) < 110) continue; if (Math.hypot(x - NEST_G.x, z - NEST_G.z) < 36 || Math.hypot(x - PAD_G.x, z - PAD_G.z) < 50 || Math.hypot(x - GARDEN_G.x, z - GARDEN_G.z) < 20 || Math.hypot(x - OBSERVATORY_G.x, z - OBSERVATORY_G.z) < 28 || Math.hypot(x - LANDING_G.x, z - LANDING_G.z) < 20) continue; return { x, z }; } return null; };
  for (let i = 0; i < 90; i++) { const p = place(); if (!p) continue; const s = rng.range(0.8, 2.6); const m = at(new THREE.Mesh(new THREE.DodecahedronGeometry(s, 0), matG(rockCol[i % 4])), fixed, p.x, heightAt(p.x, p.z) + s * 0.4, p.z, rng.range(0, 6)); m.scale.y = 0.7; if (s > 1.6) addCollider(p.x, p.z, s * 0.9); rocks++; }
  for (let i = 0; i < 34; i++) {
    const p = place(); if (!p) continue; const y = heightAt(p.x, p.z), col = [0x6ad8ff, 0x9a6aff, 0x5aff8a][i % 3];
    for (let k = 0; k < 4; k++) { const h = rng.range(1.2, 3.4); const c = at(new THREE.Mesh(new THREE.OctahedronGeometry(0.5, 0), neon(col)), fixed, p.x + rng.range(-0.9, 0.9), y + h * 0.6, p.z + rng.range(-0.9, 0.9)); c.scale.set(0.7, h, 0.7); }
    crystals++;
  }
  for (const c of MOON_CRATERS) {                                                                           // a flag at the edge of some craters
    const x = GC.x + c[0] + c[2] * 1.15, z = GC.z + c[1]; if (Math.hypot(x - GC.x, z - GC.z) > 340) continue;
    cyl(0.07, 0.07, 3.6, steel, fixed, x, heightAt(x, z) + 1.8, z, 5); waveFlag(group, 1.4, 0.9, 0xe0405a, x + 0.7, heightAt(x, z) + 3.1, z);
  }
  { const rx = GC.x + 120, rz = GC.z + 55, ry = heightAt(rx, rz);                                           // a parked rover
    box(5, 1.2, 2.8, matG(0xe8802a), fixed, rx, ry + 1.4, rz, 0.5); box(2.2, 1.1, 2.4, white, fixed, rx - 0.3, ry + 2.4, rz, 0.5);
    for (const [dx, dz] of [[-1.7, 1.3], [1.7, 1.3], [-1.7, -1.3], [1.7, -1.3]]) { const w = cyl(0.7, 0.7, 0.5, iron, fixed, rx + Math.cos(0.5) * dx + Math.sin(0.5) * dz, ry + 0.7, rz - Math.sin(0.5) * dx + Math.cos(0.5) * dz, 10); w.rotation.x = Math.PI / 2; w.rotation.z = 0.5; }
    addCollider(rx, rz, 2.8); }

  // ---------- the stars and the blue Earth far away in the sky ----------
  {
    const n = 900, pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const a = rng.range(0, Math.PI * 2), e = Math.acos(rng.range(0.05, 1)) * 0.95, R = 780;
      pos[i * 3] = GC.x + Math.cos(a) * Math.sin(e) * R; pos[i * 3 + 1] = Math.cos(e) * R * 0.9 + 20; pos[i * 3 + 2] = GC.z + Math.sin(a) * Math.sin(e) * R;
      const c = new THREE.Color().setHSL(rng.range(0.5, 0.75), 0.4, rng.range(0.7, 1)); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const stars = new THREE.Points(geo, new THREE.PointsMaterial({ size: 3.2, vertexColors: true, fog: false, sizeAttenuation: false })); stars.userData.keep = true; stars.frustumCulled = false; group.add(stars);
    const earth = new THREE.Mesh(new THREE.SphereGeometry(EARTH_G.r, 24, 16), new THREE.MeshBasicMaterial({ color: 0x3a8ae0, fog: false }));
    earth.position.set(EARTH_G.x, EARTH_G.y, EARTH_G.z); earth.userData.keep = true; group.add(earth);
    for (let i = 0; i < 7; i++) { const a = i * 0.9, b = (i % 3) * 0.5 - 0.5; const land = new THREE.Mesh(new THREE.SphereGeometry(EARTH_G.r * 0.3, 10, 6), new THREE.MeshBasicMaterial({ color: i % 2 ? 0x4aa83a : 0x2f8a3a, fog: false })); land.scale.set(1, 0.18, 0.9); land.position.set(Math.cos(a) * Math.cos(b) * EARTH_G.r * 0.93, Math.sin(b) * EARTH_G.r * 0.93, Math.sin(a) * Math.cos(b) * EARTH_G.r * 0.93).add(earth.position); land.lookAt(earth.position); land.userData.keep = true; group.add(land); }
  }
  const update = (t: number) => { void t; };
  return { update, counts: { buildings, rocks, crystals } };
}

import * as THREE from 'three';
import { addCollider, addRectCollider } from '../world/colliders';
import { CRATER_G, GARDEN_G, HILLS_G, LANDING_G, NEST_G, OBSERVATORY_G, PAD_G, heightAt } from '../world/terrain';
import { GATE_G, LAND_G_CENTER as GC } from '../world/lands';
import { CHURCH_G, DOMES, FLAG_G, podSitesG } from '../world/placesG';
import { SIDE } from '../world/sidePlaces';
import { Rng } from '../core/rng';
import { gableRoof } from './roofs';
import { flicker, registerAnimation, waveFlag } from './anim';

const cache = new Map<number, THREE.MeshToonMaterial>();
/** Shared materials: same colour, same material (so they can be merged). */
export const matG = (c: number) => { let m = cache.get(c); if (!m) { m = new THREE.MeshToonMaterial({ color: c }); cache.set(c, m); } return m; };
const neonCache = new Map<number, THREE.MeshBasicMaterial>();
const neon = (c: number) => { let m = neonCache.get(c); if (!m) { m = new THREE.MeshBasicMaterial({ color: c }); neonCache.set(c, m); } return m; };
const at = <T extends THREE.Object3D>(o: T, p: THREE.Object3D, x: number, y: number, z: number, ry = 0): T => { o.position.set(x, y, z); o.rotation.y = ry; p.add(o); return o; };
const box = (w: number, h: number, d: number, mat: THREE.Material, p: THREE.Object3D, x: number, y: number, z: number, ry = 0) => at(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat), p, x, y, z, ry);
const cyl = (rt: number, rb: number, h: number, mat: THREE.Material, p: THREE.Object3D, x: number, y: number, z: number, seg = 12) => at(new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat), p, x, y, z);
const cone = (r: number, h: number, mat: THREE.Material, p: THREE.Object3D, x: number, y: number, z: number, seg = 12) => at(new THREE.Mesh(new THREE.ConeGeometry(r, h, seg), mat), p, x, y, z);

function sign(parent: THREE.Object3D, text: string, w: number, h: number, x: number, y: number, z: number, bg = '#f1e6c8', ink = '#1a2a6a', border = '#b02a2a') {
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

/** A tricolour flag (blue, white, red) on a pole that waves. */
function tricolour(group: THREE.Group, fixed: THREE.Group, x: number, z: number, height: number, w = 0.9) {
  const y = heightAt(x, z);
  cyl(0.1, 0.13, height, matG(0x59616d), fixed, x, y + height / 2, z, 6);
  [0x2f4fb0, 0xf4f6fa, 0xd02a2a].forEach((c, i) => waveFlag(group, w, 1.5, c, x + w * (i + 0.5), y + height - 0.9, z));
}

/** A cannon on two wooden wheels. Faces +z. */
function cannon(p: THREE.Object3D, x: number, y: number, z: number, ry: number) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; p.add(g);
  const barrel = cyl(0.55, 0.75, 4, matG(0x2e3238), g, 0, 1.5, 0.3, 10); barrel.rotation.x = Math.PI / 2 - 0.12;
  box(1.6, 0.5, 3, matG(0x8a5a30), g, 0, 0.9, -0.2);
  for (const sx of [-1, 1]) { const w = new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.14, 5, 12), matG(0x6e4524)); w.rotation.y = Math.PI / 2; w.position.set(sx * 0.95, 0.85, -0.1); g.add(w); }
  at(new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 6), matG(0x2e3238)), g, 1.8, 0.28, 1.2);
  at(new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 6), matG(0x2e3238)), g, 2.3, 0.28, 0.9);
  return g;
}

/** A hot air balloon with red, white and blue stripes, a basket and four ropes. Its base is at y = 0. */
function balloon(p: THREE.Object3D, x: number, y: number, z: number, scale: number) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(scale); p.add(g);
  const cols = [0x2f4fb0, 0xf4f6fa, 0xd02a2a, 0xf4f6fa, 0x2f4fb0, 0xf4f6fa, 0xd02a2a, 0xf4f6fa];
  cols.forEach((c, i) => { const s = new THREE.Mesh(new THREE.SphereGeometry(5, 10, 12, i * Math.PI / 4, Math.PI / 4), new THREE.MeshToonMaterial({ color: c, side: THREE.DoubleSide })); s.position.y = 10; s.scale.y = 1.2; s.userData.keep = false; g.add(s); });
  box(2.4, 1.4, 2.4, matG(0x8a5a30), g, 0, 1.0, 0); box(2.6, 0.2, 2.6, matG(0x6e4524), g, 0, 1.75, 0);
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) cyl(0.04, 0.04, 6, matG(0x4a3a2a), g, dx * 1.5, 4.4, dz * 1.5, 4).rotation.z = dx * 0.1;
  return g;
}

export interface SceneryG { update: (t: number) => void; counts: { buildings: number; rocks: number; cannons: number } }

/** Everything that stands in the Land of G (the age of Napoleon). Static parts go into `fixed` (merged later); moving parts into `group`. */
export function buildSceneryG(group: THREE.Group, fixed: THREE.Group): SceneryG {
  const rng = new Rng(7000);
  const white = matG(0xf4f6fa), steel = matG(0x59616d), iron = matG(0x2e3238), wood = matG(0x8a5a30), woodDk = matG(0x6e4524), slate = matG(0x59627a), glass = neon(0xffe9a0);
  const treeCol = [0x3a7a3a, 0x4a8a3a, 0x2f6a3a];
  let buildings = 0, rocks = 0, flowers = 0;

  // ---------- the main street: town houses with a slate roof, shutters, a balcony and chimneys ----------
  for (const D of DOMES) {
    const g = new THREE.Group(); g.position.set(D.x, heightAt(D.x, D.z), D.z); g.rotation.y = D.yaw; fixed.add(g);
    const w = D.r * 2, d = D.r * 1.4, h = D.r * 1.1 + 2;
    box(w, h, d, matG(D.wall), g, 0, h / 2, 0);
    box(w + 0.3, 0.5, d + 0.3, matG(0x9a9aa4), g, 0, 0.25, 0);
    { const r = gableRoof(w, d, 2.6, 0.6, slate); r.position.set(0, h, 0); g.add(r); }
    for (const sx of [-1, 1]) box(1, 3, 1, matG(0x8a4a3a), g, sx * w * 0.3, h + 2, -d * 0.1);
    box(1.8, 3.2, 0.25, matG(D.trim), g, 0, 1.7, d / 2 + 0.08);
    for (const sx of [-1, 1]) for (const row of [0, 1]) {
      const wx = sx * w * 0.3, wy = 2.2 + row * (h - 2) * 0.5;
      box(1.4, 1.5, 0.15, glass, g, wx, wy, d / 2 + 0.06);
      box(0.5, 1.6, 0.18, matG(D.trim), g, wx - 1, wy, d / 2 + 0.08); box(0.5, 1.6, 0.18, matG(D.trim), g, wx + 1, wy, d / 2 + 0.08);
    }
    box(w * 0.5, 0.2, 1.4, iron, g, 0, h * 0.55, d / 2 + 0.7);                                               // a little iron balcony
    sign(g, D.name, Math.min(w - 1, 8), 1.3, 0, h * 0.55 + 1.5, d / 2 + 0.2);
    addRectCollider(D.x, D.z, w + 0.4, d + 0.4, D.yaw, 1.6); buildings++;
  }
  tricolour(group, fixed, FLAG_G.x, FLAG_G.z, 8, 1.1); addCollider(FLAG_G.x, FLAG_G.z, 0.7);
  cyl(1.6, 1.8, 0.5, matG(0x9a9aa4), fixed, FLAG_G.x, heightAt(FLAG_G.x, FLAG_G.z) + 0.25, FLAG_G.z, 14);
  { const wx = GC.x + 20, wz = GC.z + 3, wy = heightAt(wx, wz);                                               // a fountain in the street
    cyl(2.6, 2.8, 0.9, matG(0xa9a9b4), fixed, wx, wy + 0.45, wz, 14); cyl(2.2, 2.2, 0.1, matG(0x4a8ac0), fixed, wx, wy + 0.9, wz, 14); cyl(0.3, 0.4, 2.2, matG(0xa9a9b4), fixed, wx, wy + 1.6, wz, 8); addCollider(wx, wz, 3); }

  // ---------- the church, haystacks and market stalls ----------
  {
    const C = CHURCH_G, y = heightAt(C.x, C.z);
    box(9, 7, 13, matG(0xe8dcc0), fixed, C.x, y + 3.5, C.z); { const r = gableRoof(13, 9, 3.2, 0.5, slate, 'z'); r.position.set(C.x, y + 7, C.z); fixed.add(r); }
    box(4, 12, 4, matG(0xe8dcc0), fixed, C.x, y + 6, C.z + 8); cone(3, 5, slate, fixed, C.x, y + 14.5, C.z + 8, 4).rotation.y = Math.PI / 4;
    box(0.3, 2, 0.3, matG(0xc9a040), fixed, C.x, y + 18.4, C.z + 8); box(1.2, 0.3, 0.3, matG(0xc9a040), fixed, C.x, y + 18.8, C.z + 8);
    box(2.2, 3.6, 0.3, matG(0x4a2e18), fixed, C.x, y + 1.8, C.z + 10.1);
    addRectCollider(C.x, C.z, 9.4, 13.4, 0, 1.8); addRectCollider(C.x, C.z + 8, 4.4, 4.4, 0, 1.8); buildings += 2;
    for (let i = 0; i < 6; i++) { const x = GC.x + 40 + i * 9, z = GC.z + 60 + (i % 2) * 6, sy = heightAt(x, z); cone(2.4, 3.6, matG(0xd9b85a), fixed, x, sy + 1.8, z, 10); addCollider(x, z, 2.2); }
    for (let i = 0; i < 4; i++) {                                                                              // market stalls with striped awnings
      const x = GC.x + 50 + i * 8, z = GC.z - 12, sy = heightAt(x, z), c = [0xd02a2a, 0x2f4fb0][i % 2];
      for (const sx of [-1.4, 1.4]) cyl(0.1, 0.1, 2.8, woodDk, fixed, x + sx, sy + 1.4, z + 1, 5);
      box(3.4, 0.15, 2.6, matG(c), fixed, x, sy + 2.9, z + 0.2).rotation.x = 0.2; box(3, 0.9, 1.2, wood, fixed, x, sy + 0.45, z - 0.4);
      for (let k = 0; k < 4; k++) at(new THREE.Mesh(new THREE.SphereGeometry(0.22, 7, 5), matG([0xd02a2a, 0xe8a02a, 0x4aa83a, 0xd9b85a][k])), fixed, x - 1.1 + k * 0.7, sy + 1.1, z - 0.3);
      addCollider(x, z, 1.8);
    }
  }

  // ---------- cottages round the town ----------
  for (const p of podSitesG()) {
    const y = heightAt(p.x, p.z), w = p.r * 2.2, d = p.r * 1.8;
    box(w, 3.4, d, matG([0xe8dcc0, 0xd9c9a0, 0xe0d0b8][Math.floor(p.x) % 3 + (Math.floor(p.x) % 3 < 0 ? 3 : 0) % 3] ?? 0xe8dcc0), fixed, p.x, y + 1.7, p.z);
    { const r = gableRoof(w, d, 1.8, 0.4, matG(0x8a4a3a)); r.position.set(p.x, y + 3.4, p.z); fixed.add(r); }
    box(1.1, 2.0, 0.2, wood, fixed, p.x, y + 1.0, p.z + d / 2 + 0.05);
    addCollider(p.x, p.z, p.r + 0.8); buildings++;
  }

  // ---------- the battery: cannons on the wall, the big balloon, a tent ----------
  {
    const P = PAD_G, y = heightAt(P.x, P.z);
    cyl(24, 25, 0.5, matG(0xa9a090), fixed, P.x, y + 0.2, P.z - 8, 28);
    balloon(fixed, P.x, y + 0.5, P.z - 8, 1.4); addCollider(P.x, P.z - 8, 2.4);
    for (let i = 0; i < 5; i++) { const a = -0.9 + i * 0.45, cx = P.x + 36 * Math.sin(a) * 0.5 - 4, cz = P.z + 12 + 5 * Math.cos(a); cannon(fixed, cx, heightAt(cx, cz), cz, 0.4 + a * 0.2); addCollider(cx, cz, 1.8); }
    const tx = P.x - 20, tz = P.z + 6;
    cone(5.5, 5, matG(0xf4ead8), fixed, tx, y + 2.5, tz, 8); box(1.4, 2.4, 0.2, matG(0x4a2e18), fixed, tx, y + 1.2, tz + 4.4).rotation.x = -0.1; sign(fixed, 'The Battery', 5.5, 1.2, tx, y + 6, tz + 3.4); addCollider(tx, tz, 5.4); buildings++;
    for (const b of SIDE.beacons) {                                                                          // signal fires on stone rings
      const by = heightAt(b.x, b.z); cyl(1.2, 1.4, 0.7, matG(0x8a8e98), fixed, b.x, by + 0.35, b.z, 10);
      const fl = cone(0.7, 2, new THREE.MeshBasicMaterial({ color: 0xff8a2a }), group, b.x, by + 1.6, b.z, 7); fl.userData.keep = true; flicker(fl, b.x);
    }
  }

  // ---------- Windmill Hill: a windmill with turning sails and Gerard's easels ----------
  {
    const O = OBSERVATORY_G, y = heightAt(O.x, O.z);
    cyl(5, 8, 15, matG(0xe8dcc0), fixed, O.x, y + 7.5, O.z, 10); cone(6.4, 5, matG(0x8a4a3a), fixed, O.x, y + 17.5, O.z, 10);
    box(2.4, 3.6, 0.3, matG(0x4a2e18), fixed, O.x, y + 1.8, O.z + 7.3); sign(fixed, 'Windmill Hill', 7, 1.3, O.x, y + 6, O.z + 7.8);
    addCollider(O.x, O.z, 8.4); buildings++;
    const sails = new THREE.Group(); sails.position.set(O.x, y + 13, O.z + 6.2); group.add(sails);
    for (let i = 0; i < 4; i++) { const arm = new THREE.Group(); arm.rotation.z = i * Math.PI / 2; const bl = new THREE.Mesh(new THREE.BoxGeometry(2.2, 10, 0.15), matG(0xf4ead8)); bl.position.set(1.4, 5.5, 0); bl.userData.keep = true; arm.add(bl); const sp = new THREE.Mesh(new THREE.BoxGeometry(0.3, 11, 0.3), woodDk); sp.position.set(0, 5.5, 0); sp.userData.keep = true; arm.add(sp); sails.add(arm); }
    registerAnimation((t) => { sails.rotation.z = t * 0.5; });
    for (const l of SIDE.lenses) {                                                                            // easels with a canvas
      const ly = heightAt(l.x, l.z);
      for (const sx of [-0.6, 0.6]) box(0.1, 2.4, 0.1, woodDk, fixed, l.x + sx, ly + 1.2, l.z, 0).rotation.z = sx * 0.2;
      box(1.5, 1.1, 0.1, matG(0xf4f6fa), fixed, l.x, ly + 1.6, l.z + 0.1); box(0.8, 0.5, 0.12, matG(0x4a8ac0), fixed, l.x - 0.2, ly + 1.7, l.z + 0.16);
    }
  }

  // ---------- the vineyard: rows of vines with purple grapes, posts and gates ----------
  {
    const G = GARDEN_G, y = heightAt(G.x, G.z);
    for (let row = -3; row <= 3; row++) {
      const z = G.z + row * 6;
      for (let k = -4; k <= 4; k++) {
        const x = G.x + k * 4, vy = heightAt(x, z);
        cyl(0.08, 0.1, 2.2, woodDk, fixed, x, vy + 1.1, z, 5); box(2.6, 1.3, 0.8, matG(0x3a8a3a), fixed, x + 1.5, vy + 1.0, z);
        at(new THREE.Mesh(new THREE.SphereGeometry(0.3, 7, 5), matG(0x6a2a8a)), fixed, x + 1.1, vy + 0.6, z + 0.5); at(new THREE.Mesh(new THREE.SphereGeometry(0.3, 7, 5), matG(0x6a2a8a)), fixed, x + 2.0, vy + 0.7, z - 0.5);
      }
    }
    box(40, 0.2, 0.2, woodDk, fixed, G.x, y + 1.2, G.z - 22); box(40, 0.2, 0.2, woodDk, fixed, G.x, y + 1.2, G.z + 22); addRectCollider(G.x, G.z - 22, 40, 0.8, 0, 0.5); addRectCollider(G.x, G.z + 22, 40, 0.8, 0, 0.5);
    for (const v of SIDE.vents) { const vy = heightAt(v.x, v.z); for (const sx of [-1.2, 1.2]) cyl(0.18, 0.2, 2.4, woodDk, fixed, v.x + sx, vy + 1.2, v.z, 6); box(2.6, 0.2, 0.2, wood, fixed, v.x, vy + 2.2, v.z); box(2.4, 1.4, 0.1, wood, fixed, v.x, vy + 1.2, v.z); }
    buildings++;
  }

  // ---------- the Hill of Glory: a monument with an eagle; the Great Battlefield; Napoleon's camp ----------
  {
    const L = LANDING_G, y = heightAt(L.x, L.z);
    cyl(10, 11, 0.5, matG(0xa9a090), fixed, L.x, y + 0.2, L.z, 20);
    box(2.2, 8, 2.2, matG(0xd0ccc0), fixed, L.x + 2, y + 4.2, L.z - 2); box(3, 0.8, 3, matG(0xa9a090), fixed, L.x + 2, y + 0.9, L.z - 2); cone(0.9, 1.6, matG(0xc9a040), fixed, L.x + 2, y + 9, L.z - 2, 6); addCollider(L.x + 2, L.z - 2, 2.2);
    sign(fixed, 'Hill of Glory', 5.5, 1.2, L.x - 8, y + 2.8, L.z + 8); cyl(0.12, 0.12, 2.6, steel, fixed, L.x - 8, y + 1.3, L.z + 8, 5);
    tricolour(group, fixed, L.x - 4, L.z - 6, 7);
    const C = CRATER_G;
    for (let i = 0; i < 40; i++) {                                                                          // rocky ridges and broken wagons on the battlefield
      const a = i / 40 * Math.PI * 2 + rng.range(-0.05, 0.05), r = C.r + rng.range(-2, 10); if (Math.hypot(C.x + Math.cos(a) * r - LANDING_G.x, C.z + Math.sin(a) * r - LANDING_G.z) < 30) continue;
      const rx = C.x + Math.cos(a) * r, rz = C.z + Math.sin(a) * r, h = rng.range(3, 8);
      const rock = cone(rng.range(2.5, 5), h, matG([0x8a8e9a, 0x9a9eaa, 0x7a7e8a][i % 3]), fixed, rx, heightAt(rx, rz) + h * 0.4, rz, 6); rock.rotation.y = a; addCollider(rx, rz, 3); rocks++;
    }
    for (let i = 0; i < 5; i++) { const a = i * 1.3, cx = C.x + Math.cos(a) * 30, cz = C.z + 10 + Math.sin(a) * 25; cannon(fixed, cx, heightAt(cx, cz), cz, a); addCollider(cx, cz, 1.8); }
    const N = NEST_G, ny = heightAt(N.x, N.z);                                                               // Napoleon's camp: tents, a campfire, flags
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * Math.PI * 2, px = N.x + Math.cos(a) * 13, pz = N.z + Math.sin(a) * 13;
      cone(3.4, 4.6, matG(i % 2 ? 0xf4ead8 : 0xe8dcc0), fixed, px, ny + 2.3, pz, 8); box(0.8, 1.8, 0.1, woodDk, fixed, px - Math.cos(a) * 3, ny + 0.9, pz - Math.sin(a) * 3).rotation.y = -a; addCollider(px, pz, 3.2);
      tricolour(group, fixed, px + Math.cos(a) * 3.6, pz + Math.sin(a) * 3.6, 6, 0.5);
    }
    cone(5, 7, matG(0xb02a2a), fixed, N.x, ny + 3.5, N.z - 6, 10); cone(0.6, 1.6, matG(0xc9a040), fixed, N.x, ny + 7.9, N.z - 6, 6); addCollider(N.x, N.z - 6, 5);
    cyl(1.4, 1.6, 0.4, matG(0x4a4a52), fixed, N.x + 3, ny + 0.2, N.z + 3, 8); const fire = cone(0.9, 2.2, new THREE.MeshBasicMaterial({ color: 0xff8a2a }), group, N.x + 3, ny + 1.5, N.z + 3, 7); fire.userData.keep = true; flicker(fire, 3);
  }

  // ---------- poplar trees, bushes, rocks, flower patches ----------
  const place = () => { for (let k = 0; k < 20; k++) { const a = rng.range(0, Math.PI * 2), r = Math.sqrt(rng.next()) * 345, x = GC.x + Math.cos(a) * r, z = GC.z + Math.sin(a) * r; if (Math.hypot(x - GATE_G.x, z - GATE_G.z) < 30) continue; if (Math.abs(z - GC.z) < 24 && Math.abs(x - GC.x) < 110) continue; if (Math.hypot(x - NEST_G.x, z - NEST_G.z) < 36 || Math.hypot(x - PAD_G.x, z - PAD_G.z) < 50 || Math.hypot(x - GARDEN_G.x, z - GARDEN_G.z) < 34 || Math.hypot(x - OBSERVATORY_G.x, z - OBSERVATORY_G.z) < 20 || Math.hypot(x - LANDING_G.x, z - LANDING_G.z) < 20 || Math.hypot(x - CHURCH_G.x, z - CHURCH_G.z) < 20) continue; return { x, z }; } return null; };
  for (let i = 0; i < 120; i++) { const p = place(); if (!p) continue; const h = rng.range(7, 14), y = heightAt(p.x, p.z); cyl(0.2, 0.3, h * 0.3, woodDk, fixed, p.x, y + h * 0.15, p.z, 5); cone(rng.range(1.1, 1.7), h, matG(treeCol[i % 3]), fixed, p.x, y + h * 0.6, p.z, 7); addCollider(p.x, p.z, 0.6); rocks++; }
  for (let i = 0; i < 70; i++) { const p = place(); if (!p) continue; const s = rng.range(0.8, 2.2); const m = at(new THREE.Mesh(new THREE.DodecahedronGeometry(s, 0), matG([0x8a8e9a, 0x9a9eaa, 0x6a8a5a][i % 3])), fixed, p.x, heightAt(p.x, p.z) + s * 0.4, p.z, rng.range(0, 6)); m.scale.y = 0.7; if (s > 1.6) addCollider(p.x, p.z, s * 0.9); rocks++; }
  for (let i = 0; i < 50; i++) {
    const p = place(); if (!p) continue; const y = heightAt(p.x, p.z), col = [0xf2c230, 0xd02a2a, 0xffffff, 0xb07aff][i % 4];
    for (let k = 0; k < 6; k++) at(new THREE.Mesh(new THREE.SphereGeometry(0.2, 6, 4), neon(col)), fixed, p.x + rng.range(-1.4, 1.4), y + 0.35, p.z + rng.range(-1.4, 1.4));
    flowers++;
  }
  for (const h of HILLS_G) {                                                                                 // a windbreak flag on some hills
    const x = GC.x + h[0] + h[2] * 0.3, z = GC.z + h[1]; if (Math.hypot(x - GC.x, z - GC.z) > 340) continue;
    tricolour(group, fixed, x, z, 5, 0.5);
  }
  void iron; void white;
  return { update: (t: number) => { void t; }, counts: { buildings, rocks, cannons: flowers } };
}

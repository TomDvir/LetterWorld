import * as THREE from 'three';
import { mergeStatic } from './mergeStatic';
import { paintVertexColors } from './cityZ';
import { addCollider } from '../world/colliders';
import { HAMLETS, hamletHouses, suburbHouses, type Hamlet } from '../world/hamlets';
import { cityBlocks, SIDEWALK } from '../world/cityZ';
import { heightAt } from '../world/terrain';
import { SIDE } from '../world/sidePlaces';
import { Rng } from '../core/rng';
import { chunkInstanced } from './chunkInstanced';

const cache = new Map<number, THREE.MeshToonMaterial>();
const m = (c: number) => { let x = cache.get(c); if (!x) { x = new THREE.MeshToonMaterial({ color: c }); cache.set(c, x); } return x; };
const at = <T extends THREE.Object3D>(o: T, p: THREE.Object3D, x: number, y: number, z: number, ry = 0): T => { o.position.set(x, y, z); o.rotation.y = ry; p.add(o); return o; };
const box = (w: number, h: number, d: number, mat: THREE.Material, p: THREE.Object3D, x: number, y: number, z: number, ry = 0) => at(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat), p, x, y, z, ry);
const cyl = (rt: number, rb: number, h: number, mat: THREE.Material, p: THREE.Object3D, x: number, y: number, z: number, seg = 10) => at(new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat), p, x, y, z);
const cone = (r: number, h: number, mat: THREE.Material, p: THREE.Object3D, x: number, y: number, z: number, seg = 10) => at(new THREE.Mesh(new THREE.ConeGeometry(r, h, seg), mat), p, x, y, z);

/** One house of a hamlet, in the style of its land. `g` is placed at the house, door toward +z. Returns the collider radius. */
function house(style: Hamlet['style'], g: THREE.Group, i: number): number {
  if (style === 'cave') {                                  // stone-age hut: round, brown fur walls, a cone of hide for the roof, bones at the door
    cyl(2.3, 2.5, 2.2, m(i % 2 ? 0x8a5a3b : 0x7a4d30), g, 0, 1.1, 0, 12); cone(3.2, 2.6, m(i % 3 ? 0x5e3b25 : 0x6e4a30), g, 0, 3.4, 0, 12);
    box(1.1, 1.6, 0.2, m(0x2b1d14), g, 0, 0.8, 2.4); cyl(0.07, 0.07, 1.2, m(0xfff3d6), g, 1.4, 0.7, 2.6, 5).rotation.z = 0.4;
    return 3;
  }
  if (style === 'bronze') {                                // Bronze Age hut: clay walls, thatch
    cyl(2.9, 3.1, 2.4, m(i % 2 ? 0xc79a64 : 0xa87e4c), g, 0, 1.2, 0, 14); cone(4.1, 3.2, m(i % 3 ? 0xd9b85a : 0xb8963e), g, 0, 4, 0, 14);
    box(1.4, 1.9, 0.3, m(0x2e2118), g, 0, 0.95, 2.95); cyl(0.12, 0.12, 1.3, m(0x7a5230), g, 0, 5.9, 0, 5);
    return 3.5;
  }
  if (style === 'roman') {                                 // Roman house: white walls, red tile roof, a column porch
    box(7, 4, 6, m(0xf1e8d6), g, 0, 2, 0); cone(5.9, 2.2, m(i % 2 ? 0xb5523b : 0xa4452f), g, 0, 5.1, 0, 4).rotation.y = Math.PI / 4;
    box(1.6, 2.6, 0.2, m(0x5a3a22), g, 0, 1.3, 3.05);
    for (const x of [-2.4, 2.4]) cyl(0.3, 0.34, 3.6, m(0xfffaf0), g, x, 1.8, 3.6, 10);
    box(7.2, 0.3, 1.6, m(0xe8dcc4), g, 0, 3.7, 3.5);
    return 4.2;
  }
  return 3;
}

/** A fire pit (A, B) or a well (C) in the middle of a hamlet. */
function middle(style: Hamlet['style'], g: THREE.Group) {
  if (style === 'roman') { cyl(1.4, 1.5, 1.0, m(0xcfc4ac), g, 0, 0.5, 0, 14); cyl(1.1, 1.1, 0.1, m(0x4fb3e8), g, 0, 0.95, 0, 14); box(0.2, 1.8, 0.2, m(0x7a5230), g, -1.2, 1.5, 0); box(0.2, 1.8, 0.2, m(0x7a5230), g, 1.2, 1.5, 0); box(2.8, 0.2, 0.3, m(0x7a5230), g, 0, 2.5, 0); return 1.6; }
  cyl(1.2, 1.4, 0.4, m(0x77726a), g, 0, 0.2, 0, 10);
  const fl = new THREE.Mesh(new THREE.ConeGeometry(0.6, 1.4, 8), new THREE.MeshBasicMaterial({ color: 0xff8a2e })); fl.userData.keep = true; at(fl, g, 0, 1.0, 0);
  for (let k = 0; k < 4; k++) box(0.25, 0.25, 1.5, m(0x5e3b25), g, Math.cos(k * 1.57) * 0.6, 0.45, Math.sin(k * 1.57) * 0.6, k * 1.57);
  return 1.5;
}

/** A little chariot with a horse. `color` is the cloth colour. Front is +z. Not merged (it moves). */
export function buildChariot(color: number): THREE.Group {
  const g = new THREE.Group();
  const wood = new THREE.MeshToonMaterial({ color: 0x8a5a2b }), cloth = new THREE.MeshToonMaterial({ color }), dk = new THREE.MeshToonMaterial({ color: 0x4a3220 }), horse = new THREE.MeshToonMaterial({ color: 0x9a6a3a });
  const plat = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.2, 1.5), wood); plat.position.set(0, 0.55, -0.4); g.add(plat);
  const rail = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.6, 0.12), cloth); rail.position.set(0, 0.95, 0.3); g.add(rail);
  for (const s of [-1, 1]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.16, 14), dk); w.rotation.z = Math.PI / 2; w.position.set(s * 0.9, 0.55, -0.4); g.add(w);
    const side = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.5, 1.5), cloth); side.position.set(s * 0.75, 0.85, -0.4); g.add(side);
  }
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.8, 1.7), horse); body.position.set(0, 1.0, 1.9); g.add(body);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.6, 0.9), horse); head.position.set(0, 1.55, 2.9); head.rotation.x = 0.5; g.add(head);
  for (const [x, z] of [[-0.25, 1.4], [0.25, 1.4], [-0.25, 2.4], [0.25, 2.4]]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.8, 0.16), dk); l.position.set(x, 0.4, z); g.add(l); }
  const pole = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 1.4), wood); pole.position.set(0, 0.7, 1.0); g.add(pole);
  return g;
}

export interface Extras { counts: { hamlets: number; houses: number; suburb: number; streetTrees: number } }

/** The second villages of the lands and the suburb of the city of Z. All static: merged into a few draw calls per land group. */
export function buildExtras(scene: THREE.Scene): Extras {
  const rng = new Rng(909);
  let houses = 0;
  const fixed = new THREE.Group();
  for (const h of HAMLETS) {
    const g0 = new THREE.Group(); g0.position.set(h.x, heightAt(h.x, h.z), h.z); fixed.add(g0);
    const rc = middle(h.style, g0); addCollider(h.x, h.z, rc);
    // a low fence ring with gaps, so the hamlet looks like a place
    for (let k = 0; k < 22; k++) {
      const a = (k / 22) * Math.PI * 2; if (k % 5 === 0) continue;
      const x = Math.cos(a) * (h.r - 6), z = Math.sin(a) * (h.r - 6);
      cyl(0.12, 0.15, 1.3, m(0x7a5230), g0, x, 0.65, z, 5);
      const r = box(4.2, 0.12, 0.12, m(0x5e3b25), g0, x - Math.sin(a) * 2.1, 1.0, z + Math.cos(a) * 2.1); r.rotation.y = -a;
      addCollider(h.x + x, h.z + z, 0.4);
    }
    for (const [i, s] of hamletHouses(h).entries()) {
      const g = new THREE.Group(); g.position.set(s.x, heightAt(s.x, s.z), s.z); g.rotation.y = s.yaw; fixed.add(g);
      const r = house(h.style, g, i);
      addCollider(s.x, s.z, r); houses++;
      if (h.style !== 'roman' && i % 2 === 0) { const hx = s.x + Math.cos(s.yaw + 2.3) * 5.5, hz = s.z + Math.sin(s.yaw + 2.3) * 5.5; cone(1.4, 2.2, m(0xd9b85a), fixed, hx, heightAt(hx, hz) + 1.1, hz, 8); addCollider(hx, hz, 1.5); }   // a haystack or a drying rack
    }
  }
  // the suburb of the city of Z
  const sub = suburbHouses();
  for (const s of sub) {
    const y = heightAt(s.x, s.z), g = new THREE.Group(); g.position.set(s.x, y - 1, s.z); g.rotation.y = s.yaw; fixed.add(g);
    box(9, 5.5, 8, m(s.color), g, 0, 2.75, 0); box(9.6, 0.5, 8.6, m(0xffffff), g, 0, 5.7, 0);
    for (const sd of [-1, 1]) { const r = box(9.8, 0.4, 5.2, m(s.roof), g, 0, 7.0, sd * 2.0); r.rotation.x = sd * -0.5; }
    box(2.4, 3.0, 0.2, m(0x5a3a22), g, 2.2, 1.7, 4.05); box(2.6, 1.6, 0.2, m(0x2e4a6b), g, -2.6, 3.2, 4.05); box(3.2, 2.6, 0.2, m(0xcfd3d8), g, -2.6, 1.4, 4.05);
    cyl(0.9, 0.9, 0.12, m(0x78b86a), g, 0, 1.05, 8.5, 14);
    addCollider(s.x, s.z, 4.6); addCollider(s.x + Math.sin(s.yaw) * 2.5, s.z + Math.cos(s.yaw) * 2.5, 3.2);
  }
  // street trees in the city: one at the corner of most blocks (instanced, thin collider)
  const blocks = cityBlocks(), trees: { x: number; z: number; s: number }[] = [];
  for (const b of blocks) if (rng.next() < 0.75) trees.push({ x: b.x - SIDEWALK / 2 + 1.5, z: b.z - SIDEWALK / 2 + 1.5, s: rng.range(0.8, 1.2) });
  const trunkG = new THREE.CylinderGeometry(0.25, 0.35, 2.4, 6).translate(0, 1.2, 0), crownG = new THREE.IcosahedronGeometry(1.8, 0).translate(0, 3.6, 0);
  const trunks = new THREE.InstancedMesh(trunkG, m(0x7a5230), trees.length), crowns = new THREE.InstancedMesh(crownG, m(0x4fae5f), trees.length);
  const tmp = new THREE.Object3D();
  trees.forEach((t, i) => { tmp.position.set(t.x, 0, t.z); tmp.scale.setScalar(t.s); tmp.rotation.set(0, i, 0); tmp.updateMatrix(); trunks.setMatrixAt(i, tmp.matrix); crowns.setMatrixAt(i, tmp.matrix); addCollider(t.x, t.z, 0.4); });
  // the chariot track east of the forum: a dirt ring, a chequered start line, banners and flags at the checkpoints
  {
    const t = SIDE.race, g = new THREE.Group(); g.position.set(t.x, 0, t.z); fixed.add(g);
    const ring = (r1: number, r2: number, color: number, y: number) => { const ring = new THREE.Mesh(new THREE.RingGeometry(r1, r2, 72).rotateX(-Math.PI / 2), m(color)); ring.position.y = y; g.add(ring); };
    ring(t.r - 6.5, t.r + 6.5, 0xcfb287, 0.1); ring(t.r - 6.5, t.r - 6.0, 0xf4ead0, 0.12); ring(t.r + 6.0, t.r + 6.5, 0xf4ead0, 0.12);
    for (let k = 0; k < 8; k++) for (let j = 0; j < 2; j++) box(1.6, 0.04, 1.6, m((k + j) % 2 ? 0x222222 : 0xffffff), g, t.r - 5.2 + k * 1.5, 0.15, -0.8 + j * 1.6);   // the chequered line at angle 0
    for (const s of [-1, 1]) { cyl(0.2, 0.25, 7, m(0x7a5230), g, t.r + s * 7.5 - 0.0, 3.5, s * 0.0 + 0, 6).position.set(t.r + (s > 0 ? 7.3 : -7.3), 3.5, 0); }
    box(1.2, 2.6, 0.12, m(0xb02a2a), g, t.r + 7.3, 5.4, 0.9); box(1.2, 2.6, 0.12, m(0xe2b23a), g, t.r - 7.3, 5.4, 0.9);
    for (let k = 1; k < 8; k++) { const a = (k / 8) * Math.PI * 2, x = Math.cos(a) * (t.r + 9), z = Math.sin(a) * (t.r + 9); cyl(0.12, 0.15, 3, m(0x7a5230), g, x, 1.5, z, 5); box(0.12, 0.8, 1.0, m(k % 2 ? 0xb02a2a : 0xf4ead0), g, x, 2.6, z + 0.5); }
  }
  const group = new THREE.Group();
  paintVertexColors(fixed);
  group.add(mergeStatic(fixed), chunkInstanced(trunks, 150), chunkInstanced(crowns, 150));
  scene.add(group);
  return { counts: { hamlets: HAMLETS.length, houses, suburb: sub.length, streetTrees: trees.length } };
}

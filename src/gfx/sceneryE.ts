import * as THREE from 'three';
import { addCollider, addCrown, addRectCollider } from '../world/colliders';
import { COVE, HARBOUR, HILL_E, JUNGLE, LIGHTHOUSE, NEW_SHORE, PALACE, PIER, PIER_DECK, SEA_LEVEL_E, TOWN_E, coastE, heightAt } from '../world/terrain';
import { GATE_D_WEST, GATE_E, GATE_E_WEST, LAND_E_CENTER as EC } from '../world/lands';
import { CHAPEL, FOUNTAIN, ISLAND_VILLAGE, MARKET_E, SHIPS, WRECK, houseSitesE, roadDistanceE } from '../world/placesE';
import { Rng } from '../core/rng';
import { chunkInstanced } from './chunkInstanced';
import { butterflies, jumpingFish } from './ambient';
import { gableRoof } from './roofs';
import { chimneySmoke, flicker, movable, registerAnimation, waveFlag } from './anim';

const cache = new Map<number, THREE.MeshToonMaterial>();
/** Shared materials: same colour, same material (so they can be merged). */
export const matE = (c: number) => { let m = cache.get(c); if (!m) { m = new THREE.MeshToonMaterial({ color: c }); cache.set(c, m); } return m; };
const dist = (x: number, z: number, p: { x: number; z: number }) => Math.hypot(x - p.x, z - p.z);
const at = <T extends THREE.Object3D>(o: T, p: THREE.Object3D, x: number, y: number, z: number, ry = 0): T => { o.position.set(x, y, z); o.rotation.y = ry; p.add(o); return o; };
const box = (w: number, h: number, d: number, mat: THREE.Material, p: THREE.Object3D, x: number, y: number, z: number, ry = 0) => at(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat), p, x, y, z, ry);
const cyl = (rt: number, rb: number, h: number, mat: THREE.Material, p: THREE.Object3D, x: number, y: number, z: number, seg = 10) => at(new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat), p, x, y, z);
const cone = (r: number, h: number, mat: THREE.Material, p: THREE.Object3D, x: number, y: number, z: number, seg = 10) => at(new THREE.Mesh(new THREE.ConeGeometry(r, h, seg), mat), p, x, y, z);
const facing = (from: { x: number; z: number }, to: { x: number; z: number }) => Math.atan2(to.x - from.x, to.z - from.z);

function sign(parent: THREE.Object3D, text: string, w: number, h: number, x: number, y: number, z: number, bg = '#f4ead0', ink = '#2b1d14', border = '#b02a2a') {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = Math.round(512 * h / w);
  const g = cv.getContext('2d')!;
  g.fillStyle = bg; g.fillRect(0, 0, cv.width, cv.height);
  g.strokeStyle = border; g.lineWidth = 12; g.strokeRect(6, 6, cv.width - 12, cv.height - 12);
  g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `900 ${Math.min(110, cv.height * 0.62)}px "Lilita One", system-ui, sans-serif`;
  g.fillText(text, cv.width / 2, cv.height / 2);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv) }));
  m.userData.keep = true;
  return at(m, parent, x, y, z);
}

/** A caravel: a curved hull, two or three masts with square sails and a red cross, a flag. Bow points to +x. */
function ship(size: number, hullCol: number, pirate = false, sailCol?: number, flagCol?: number): THREE.Group {
  const g = new THREE.Group();
  const L = 20, H = 3;
  const shape = new THREE.Shape();
  shape.moveTo(-L / 2, 1.2); shape.lineTo(-L / 2 + 1.5, -0.2); shape.lineTo(L / 2 - 3, -0.2); shape.lineTo(L / 2 + 1.5, 1.8); shape.lineTo(L / 2 - 0.2, 1.8);
  shape.lineTo(L / 2 - 1, H); shape.lineTo(L / 2 - 6, H - 0.2); shape.lineTo(-L / 2 + 3, H + 0.8); shape.lineTo(-L / 2, H + 1.6); shape.lineTo(-L / 2, 1.2);
  const hullGeo = new THREE.ExtrudeGeometry(shape, { depth: 6, bevelEnabled: false }); hullGeo.translate(0, 0, -3);
  at(new THREE.Mesh(hullGeo, matE(hullCol)), g, 0, 0, 0);
  box(L - 4, 0.25, 5.4, matE(0xb08a5a), g, -0.5, H - 0.1, 0);                                     // the deck
  box(5.5, 2.6, 5.2, matE(0x8a5a30), g, -L / 2 + 3.2, H + 1.4, 0);                                // the stern cabin
  box(5.7, 0.4, 5.4, matE(0x6e4524), g, -L / 2 + 3.2, H + 2.8, 0);
  const sailW = matE(sailCol ?? (pirate ? 0x1c1c22 : 0xf4ecd6)), red = matE(pirate ? 0xf4f6fa : 0xb02a2a), wood = matE(0x6e4524);   // pirates: black sails with a white skull cross
  for (const [mx, mh, sw] of [[1.5, 15, 8.2], [-4.8, 12, 6.8], [7.2, 9.5, 5.4]] as number[][]) {
    cyl(0.22, 0.28, mh, wood, g, mx, H + mh / 2, 0, 7);
    box(0.2, mh * 0.5, sw, sailW, g, mx + 0.35, H + mh * 0.62, 0);
    box(0.24, mh * 0.5 * 0.55, 0.9, red, g, mx + 0.5, H + mh * 0.62, 0);                       // the red cross: an upright and a crossbar
    box(0.24, 0.9, sw * 0.5, red, g, mx + 0.5, H + mh * 0.66, 0);
    box(0.12, 0.18, sw + 0.6, wood, g, mx + 0.2, H + mh * 0.9, 0);
  }
  box(0.1, 1.1, 2.2, matE(flagCol ?? (pirate ? 0x1c1c22 : 0xe8b020)), g, 1.5, H + 15.6, 1.1);                                       // a flag on top of the main mast
  cyl(0.1, 0.1, 5, wood, g, L / 2 + 2, H + 1.2, 0, 6).rotation.z = -1.1;                           // the bowsprit
  g.scale.setScalar(size);
  return g;
}
export { ship as buildShip };

export interface SceneryE { update: (t: number) => void; counts: { buildings: number; trees: number; ships: number } }

/** Everything that stands in the Land of E. Static parts go into `fixed` (merged later); instanced parts into `group`. */
export function buildSceneryE(group: THREE.Group, fixed: THREE.Group): SceneryE {
  const rng = new Rng(4500);
  const white = matE(0xf6efdf), plaster = matE(0xf3e7cf), tile = matE(0xd9692f), tile2 = matE(0xc4552a), wood = matE(0x7a5230), woodDk = matE(0x5e3b25), dark = matE(0x2b2118);
  const stone = matE(0xc9c2b2), stoneDk = matE(0xa59d8c), red = matE(0xb02a2a), gold = matE(0xe8b020), thatch = matE(0xd6b25a), thatchDk = matE(0xb8933e), blue = matE(0x2f6fb0);
  let buildings = 0;
  const waterMats: THREE.Object3D[] = [];

  // ---------- Queen Elena's palace: white walls, round towers with orange cones, an arched entrance, red and gold flags ----------
  {
    const P = PALACE, y = heightAt(P.x, P.z), g = new THREE.Group(); g.position.set(P.x, y, P.z); fixed.add(g);
    box(34, 9, 16, plaster, g, 0, 4.5, 0); box(35, 0.8, 17, white, g, 0, 9.2, 0);
    for (let i = -8; i <= 8; i++) box(1.3, 1.2, 1.3, white, g, i * 2, 10.2, 8);
    gablePart(g, 0, 9.6, -2);
    for (const s of [-1, 1]) {
      cyl(3.6, 3.9, 14, plaster, g, s * 18, 7, 2, 14); cone(4.5, 5, tile, g, s * 18, 16.5, 2, 14);
      waveFlag(group, 2.6, 1.6, s < 0 ? 0xb02a2a : 0xe8b020, P.x + s * 18 + 1.3, y + 21.8, P.z + 2);
      addCollider(P.x + s * 18, P.z + 2, 4.3);
    }
    box(6, 7.5, 1, matE(0xe9dcc0), g, 0, 3.75, 8.4); box(4.4, 5.6, 1.1, dark, g, 0, 2.8, 8.45);       // doorway
    const arch = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 1.1, 14, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI / 2 * 0 + Math.PI), dark); at(arch, g, 0, 5.6, 8.45);
    for (let k = 0; k < 4; k++) box(11 - k * 0.8, 0.35, 2.2 - k * 0.2, white, g, 0, 0.18 + k * 0.35, 9.2 + 1.8 - k * 0.5);   // steps
    for (const s of [-1, 1]) for (const w of [-8.5, 8.5]) box(2, 2.4, 0.2, matE(0xffe9a0), g, w + s * 3.2, 5.4, 8.4);
    sign(g, 'Palace', 6, 1.5, 0, 9.5, 8.6, '#7a1f1f', '#ffd23a', '#e8b020');
    addRectCollider(P.x, P.z, 34.6, 16.6, 0, 2.1); buildings += 3;
  }
  function gablePart(g: THREE.Object3D, x: number, y: number, z: number) { const r = gableRoof(30, 12, 3.4, 0.8, tile); r.position.set(x, y, z); g.add(r); }

  // ---------- the town square: a fountain, Eva's ship-supply stall, the chapel ----------
  {
    const f = FOUNTAIN, g = new THREE.Group(); g.position.set(f.x, heightAt(f.x, f.z), f.z); fixed.add(g);
    cyl(3.2, 3.4, 1.0, stone, g, 0, 0.5, 0, 16); cyl(2.8, 2.8, 0.15, matE(0x4fb3e8), g, 0, 1.0, 0, 16);
    cyl(0.5, 0.7, 2.6, stone, g, 0, 1.6, 0, 10); cyl(1.4, 0.4, 0.4, stone, g, 0, 3.0, 0, 12);
    const jet = new THREE.Mesh(new THREE.ConeGeometry(0.5, 2.4, 8), new THREE.MeshBasicMaterial({ color: 0x9fe0ff, transparent: true, opacity: 0.75 })); jet.userData.keep = true;
    at(jet, group, f.x, heightAt(f.x, f.z) + 4.2, f.z);                                                  // the fountain sprays: it rises and falls
    registerAnimation((tm) => { const k = 1 + Math.sin(tm * 6) * 0.25; jet.scale.set(1 - (k - 1) * 0.6, k, 1 - (k - 1) * 0.6); jet.position.y = heightAt(f.x, f.z) + 3.6 + k * 0.6; });
    addCollider(f.x, f.z, 3.8);
    for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.4; box(3, 0.5, 0.9, wood, fixed, f.x + Math.cos(a) * 9, heightAt(f.x, f.z) + 0.5, f.z + Math.sin(a) * 9, -a); addCollider(f.x + Math.cos(a) * 9, f.z + Math.sin(a) * 9, 1.4); }
    const mk = new THREE.Group(); mk.position.set(MARKET_E.x, heightAt(MARKET_E.x, MARKET_E.z), MARKET_E.z); mk.rotation.y = facing(MARKET_E, TOWN_E); fixed.add(mk);
    box(9, 1.2, 3, wood, mk, 0, 0.6, 0);
    for (const x of [-4.4, 4.4]) cyl(0.2, 0.25, 4, wood, mk, x, 2, -1.2, 6);
    for (let i = 0; i < 8; i++) box(1.15, 0.2, 4.2, i % 2 ? white : red, mk, -4 + i * 1.15 + 0.3, 4.15, 0.4);
    for (let i = 0; i < 3; i++) { const b = cyl(0.6, 0.6, 0.9, wood, mk, -3 + i * 1.2, 1.6, 0.2, 10); void b; }
    cyl(0.07, 0.07, 2.4, woodDk, mk, 2.8, 2.4, 0.2, 5);
    box(0.9, 0.6, 0.9, matE(0x9a6a3a), mk, 3.4, 1.5, 0.4);
    sign(mk, "Eva's supplies", 6.4, 1.3, 0, 5.3, 2.5, '#f4ead0', '#2b1d14', '#2f6fb0');
    addRectCollider(MARKET_E.x, MARKET_E.z, 9.4, 3.6, mk.rotation.y, 1.4); buildings++;
    const c = CHAPEL, ch = new THREE.Group(); ch.position.set(c.x, heightAt(c.x, c.z), c.z); ch.rotation.y = facing(c, TOWN_E); fixed.add(ch);
    box(9, 6, 12, white, ch, 0, 3, 0); { const r = gableRoof(12, 9, 3, 0.5, tile2, 'z'); r.position.set(0, 6, 0); ch.add(r); }
    box(3.4, 11, 3.4, white, ch, 0, 5.5, -7); cone(2.6, 3.2, tile2, ch, 0, 12.6, -7, 4).rotation.y = Math.PI / 4;
    box(0.4, 1.8, 0.4, gold, ch, 0, 15.2, -7); box(1.2, 0.4, 0.4, gold, ch, 0, 15.5, -7);
    box(2.2, 3.4, 0.3, dark, ch, 0, 1.7, 6.05); box(1.3, 2.2, 0.3, matE(0x3a5a9a), ch, -2.8, 3.6, 6.05); box(1.3, 2.2, 0.3, matE(0x3a5a9a), ch, 2.8, 3.6, 6.05);
    addRectCollider(c.x, c.z, 9.4, 12.4, ch.rotation.y, 1.8); addRectCollider(c.x, c.z, 3.8, 3.8, ch.rotation.y, 1.8); buildings++;
  }

  // ---------- whitewashed houses with orange tile roofs, balconies and shutters ----------
  const smokeSpots: { x: number; y: number; z: number }[] = [];
  for (const [i, h] of houseSitesE().entries()) {
    const g = new THREE.Group(); g.position.set(h.x, heightAt(h.x, h.z) - 0.6, h.z); g.rotation.y = h.yaw; fixed.add(g);
    const w = h.w, d = h.d, hh = 5.4;
    box(w, hh, d, i % 3 === 0 ? matE(0xf2dcb0) : i % 3 === 1 ? plaster : white, g, 0, hh / 2, 0);
    at(gableRoof(w, d, 2.7, 0.6, i % 2 ? tile : tile2), g, 0, hh, 0);
    box(1.8, 3.2, 0.25, woodDk, g, 0, 1.6, d / 2 + 0.05);
    for (const s of [-1, 1]) { box(1.1, 1.7, 0.2, matE(0x2f6fb0), g, s * (w * 0.32), hh * 0.62, d / 2 + 0.08); box(0.2, 1.7, 0.3, matE(0x2f6fb0), g, s * (w * 0.32) + s * 0.75, hh * 0.62, d / 2 + 0.08); }
    box(w * 0.5, 0.18, 1.1, woodDk, g, 0, hh * 0.5, d / 2 + 0.6); box(w * 0.5, 0.5, 0.08, woodDk, g, 0, hh * 0.5 + 0.35, d / 2 + 1.1);   // a little balcony
    cyl(0.6, 0.7, 3.2, plaster, g, w * 0.32, hh + 2.3, -d * 0.2, 6);
    if (i % 2 === 0) { const lx = w * 0.32, lz = -d * 0.2; smokeSpots.push({ x: h.x + lx * Math.cos(h.yaw) + lz * Math.sin(h.yaw), y: heightAt(h.x, h.z) - 0.6 + hh + 4.1, z: h.z - lx * Math.sin(h.yaw) + lz * Math.cos(h.yaw) }); }
    addRectCollider(h.x, h.z, w + 0.4, d + 0.4, h.yaw, 1.7); buildings++;
  }

  chimneySmoke(group, smokeSpots);
  // ---------- the harbour: a stone quay, crates and barrels, the pier, a crane ----------
  {
    const H = HARBOUR;
    box(78, 0.5, 20, stone, fixed, H.x, heightAt(H.x, H.z) + 0.1, H.z + 4);
    for (let i = 0; i < 9; i++) { const x = H.x - 34 + i * 8 + (i % 3), z = H.z - 3 + (i % 2) * 8; box(2.2, 2.2, 2.2, wood, fixed, x, heightAt(x, z) + 1.35, z, i); box(2.3, 0.2, 0.3, woodDk, fixed, x, heightAt(x, z) + 1.6, z + 1.1, i); addCollider(x, z, 1.6); }
    for (let i = 0; i < 7; i++) { const x = H.x - 28 + i * 9, z = H.z + 11; cyl(0.7, 0.7, 1.2, woodDk, fixed, x, heightAt(x, z) + 0.8, z, 10); addCollider(x, z, 0.9); }
    const cx = H.x + 30, cz = H.z + 12;                                                              // a harbour crane
    box(1, 12, 1, woodDk, fixed, cx, 6.5, cz); box(9, 0.8, 0.8, woodDk, fixed, cx + 3.6, 12.4, cz); cyl(0.05, 0.05, 6, matE(0xc9b48a), fixed, cx + 7, 9.4, cz, 4); box(1.3, 1.3, 1.3, wood, fixed, cx + 7, 6.3, cz);
    addCollider(cx, cz, 1.2);
    // the pier: planks over posts
    const px = PIER.x, pz0 = PIER.z - PIER.len / 2, pz1 = PIER.z + PIER.len / 2;
    box(PIER.w, 0.35, PIER.len, matE(0x9c7448), fixed, px, PIER_DECK - 0.2, PIER.z);
    for (let i = 0; i < PIER.len / 3; i++) box(PIER.w + 0.1, 0.06, 0.12, woodDk, fixed, px, PIER_DECK - 0.01, pz0 + i * 3);
    for (let z = pz0 + 2; z < pz1; z += 6) for (const s of [-1, 1]) { cyl(0.28, 0.3, 4.6, woodDk, fixed, px + s * (PIER.w / 2 - 0.1), PIER_DECK - 2.2, z, 7); if (z % 12 < 6) cyl(0.2, 0.22, 0.8, woodDk, fixed, px + s * (PIER.w / 2 - 0.2), PIER_DECK + 0.4, z, 7); }
    sign(fixed, 'Harbour', 5, 1.2, H.x - 20, 4.5, H.z - 8, '#2f4fb0', '#ffffff', '#ffd23a').rotation.y = 0;
    cyl(0.12, 0.14, 4.2, woodDk, fixed, H.x - 20, 2.1, H.z - 8.1, 6);
    buildings += 3;
  }

  // ---------- the lighthouse ----------
  {
    const L = LIGHTHOUSE, y = heightAt(L.x, L.z);
    for (let i = 0; i < 6; i++) cyl(4 - i * 0.28, 4.3 - i * 0.28, 4.2, i % 2 ? red : white, fixed, L.x, y + 2.1 + i * 4.2, L.z, 14);
    cyl(4.4, 4.4, 0.6, stoneDk, fixed, L.x, y + 25.5, L.z, 14);
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 2.4, 10), new THREE.MeshBasicMaterial({ color: 0xffe27a })); lamp.userData.keep = true; at(lamp, fixed, L.x, y + 27, L.z);
    const beams = new THREE.Group(); beams.position.set(L.x, y + 27, L.z); group.add(beams);              // the lighthouse beam turns round
    for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(70, 1.6, 4), new THREE.MeshBasicMaterial({ color: 0xffe9a0, transparent: true, opacity: 0.22, depthWrite: false })); b.position.x = s * 36; b.userData.keep = true; beams.add(b); }
    registerAnimation((tm) => { beams.rotation.y = tm * 0.9; });
    cone(2.4, 2.4, red, fixed, L.x, y + 29.4, L.z, 10);
    addCollider(L.x, L.z, 4.6); buildings++;
  }

  // ---------- the New Shore: the island village (round houses with thatch, canoes, a fire, drying racks) ----------
  {
    const V = ISLAND_VILLAGE;
    for (let i = 0; i < 7; i++) {
      const a = i / 7 * Math.PI * 2 + 0.3, r = 24 + (i % 2) * 6, x = V.x + Math.cos(a) * r, z = V.z + Math.sin(a) * r, y = heightAt(x, z);
      cyl(2.7, 2.9, 2.4, matE(0xc79a64), fixed, x, y + 1.2, z, 12); cone(4.0, 3.4, i % 2 ? thatch : thatchDk, fixed, x, y + 4.1, z, 12);
      box(1.2, 1.7, 0.2, dark, fixed, x + Math.sin(facing({ x, z }, V)) * 2.8, y + 0.9, z + Math.cos(facing({ x, z }, V)) * 2.8, facing({ x, z }, V));
      addCollider(x, z, 3.3); buildings++;
    }
    cyl(1.2, 1.4, 0.4, stoneDk, fixed, V.x, heightAt(V.x, V.z) + 0.2, V.z, 10);
    const fl = new THREE.Mesh(new THREE.ConeGeometry(0.7, 1.5, 8), new THREE.MeshBasicMaterial({ color: 0xff8a2e })); fl.userData.keep = true; at(fl, fixed, V.x, heightAt(V.x, V.z) + 1.1, V.z); flicker(fl, 7);
    addCollider(V.x, V.z, 1.5);
    for (let i = 0; i < 3; i++) { const x = V.x - 10 + i * 9, z = V.z + 42 + (i % 2) * 4, y = heightAt(x, z);       // canoes on the beach
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.5, 6, 8).rotateZ(Math.PI / 2).rotateY(0.3 * i), matE(0x8a5a30)); c.scale.set(1, 0.6, 1); at(c, fixed, x, y + 0.5, z, 0.4 * i); addCollider(x, z, 1.6); addCollider(x + 2, z, 1.2); addCollider(x - 2, z, 1.2); }
    for (let i = 0; i < 3; i++) { const x = V.x + 38 + i * 4, z = V.z - 12 + i * 11, y = heightAt(x, z); box(0.2, 3, 0.2, woodDk, fixed, x - 1.2, y + 1.5, z); box(0.2, 3, 0.2, woodDk, fixed, x + 1.2, y + 1.5, z); box(2.8, 0.15, 0.15, woodDk, fixed, x, y + 2.8, z); for (let k = 0; k < 4; k++) box(0.25, 1.1, 0.12, matE(0xc9b48a), fixed, x - 1 + k * 0.7, y + 2.2, z); addCollider(x, z, 1.6); }
  }

  // ---------- the pirates' cove: black tents, a flag with a skull, barrels, a treasure chest, a wrecked ship ----------
  {
    const C = COVE, top = heightAt(C.x, C.z);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + 0.3, x = C.x + Math.cos(a) * 15, z = C.z + Math.sin(a) * 15;
      cone(3.6, 4.4, i % 2 ? matE(0x2e2e3a) : matE(0x5a2a2a), fixed, x, heightAt(x, z) + 2.2, z, 6).rotation.y = a; addCollider(x, z, 3.2);
    }
    cyl(0.2, 0.25, 11, woodDk, fixed, C.x, top + 5.5, C.z - 3, 6);
    const cv = document.createElement('canvas'); cv.width = 128; cv.height = 128; const g = cv.getContext('2d')!;
    g.fillStyle = '#16161c'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#fff'; g.beginPath(); g.arc(64, 54, 26, 0, 7); g.fill(); g.fillRect(48, 72, 32, 16);
    g.fillStyle = '#16161c'; g.beginPath(); g.arc(54, 52, 6, 0, 7); g.arc(74, 52, 6, 0, 7); g.fill();
    g.strokeStyle = '#fff'; g.lineWidth = 8; g.beginPath(); g.moveTo(26, 96); g.lineTo(102, 120); g.moveTo(102, 96); g.lineTo(26, 120); g.stroke();
    waveFlag(group, 4.2, 4.2, 0xffffff, C.x + 2.2, top + 9.2, C.z - 3, 0, new THREE.CanvasTexture(cv));
    addCollider(C.x, C.z - 3, 0.6);
    for (let i = 0; i < 5; i++) { const x = C.x + 6 + i * 2.2, z = C.z + 6 + (i % 2) * 2; cyl(0.7, 0.7, 1.2, woodDk, fixed, x, heightAt(x, z) + 0.7, z, 10); addCollider(x, z, 0.9); }
    box(1.6, 0.9, 1, wood, fixed, C.x - 5, top + 0.5, C.z + 4); box(1.7, 0.4, 1.1, gold, fixed, C.x - 5, top + 1.05, C.z + 4); addCollider(C.x - 5, C.z + 4, 1.2);
    const W = WRECK, wg = ship(1.0, 0x4a3a2a); wg.position.set(W.x, heightAt(W.x, W.z) + 0.2, W.z); wg.rotation.set(0.12, W.yaw, 0.22); fixed.add(wg);
    for (const [dx, dz] of [[-6, 0], [-2, 0], [2, 0], [6, 0]]) { const px = W.x + Math.cos(-W.yaw) * dx, pz = W.z + Math.sin(-W.yaw) * dx; addCollider(px, pz, 3.6); void dz; }
    buildings += 7;
  }

  // ---------- the ships next to the pier (they rock on the waves) ----------
  let shipIndex = 0;
  const rock = (sg: THREE.Group, i: number) => {
    const mv = movable(sg); mv.rotation.order = 'YXZ'; group.add(mv);
    const y0 = mv.position.y;
    registerAnimation((tm) => { mv.rotation.z = Math.sin(tm * 0.9 + i) * 0.035; mv.rotation.x = Math.sin(tm * 0.7 + i * 2) * 0.025; mv.position.y = y0 + Math.sin(tm * 1.1 + i) * 0.14; });
  };
  for (const s of SHIPS) {
    const sg = ship(s.size, s.id === 'santa_maria' ? 0x7a4a2a : 0x6a4426); sg.position.set(s.x, SEA_LEVEL_E - 0.3, s.z); sg.rotation.y = s.yaw; rock(sg, shipIndex++);
  }
  // the far ships: tiny silhouettes on the horizon
  for (let i = 0; i < 3; i++) { const sg = ship(0.7, 0x4a3524); sg.position.set(EC.x - 160 + i * 150, SEA_LEVEL_E - 0.3, EC.z + 330 + (i % 2) * 20); sg.rotation.y = 0.3 + i; rock(sg, shipIndex++); }

  // ---------- trees: palms in the jungle and all over, rocks and bushes; hills and far islands ----------
  const trunkG = new THREE.CylinderGeometry(0.28, 0.45, 7, 6).translate(0, 3.5, 0);
  const leafParts: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 7; i++) {
    const leaf = new THREE.BoxGeometry(0.9, 0.08, 4.2).translate(0, 0, 2.1).rotateX(0.5).translate(0, 0, 0);
    leaf.rotateY((i / 7) * Math.PI * 2).translate(0, 7, 0); leafParts.push(leaf);
  }
  const leavesG = mergeGeoms(leafParts);
  const rockG = new THREE.DodecahedronGeometry(1, 0);
  const spots: { x: number; z: number; s: number }[] = [], rocks: { x: number; z: number; s: number }[] = [];
  const free = (x: number, z: number, margin = 0) => {
    if (dist(x, z, TOWN_E) < 118 + margin) return false;
    if (dist(x, z, PALACE) < PALACE.r + 24 || dist(x, z, HARBOUR) < 62 + margin || dist(x, z, LIGHTHOUSE) < 20) return false;
    if (dist(x, z, NEW_SHORE) < 52 + margin || dist(x, z, COVE) < 50 + margin) return false;
    if (dist(x, z, GATE_E) < 34 || dist(x, z, GATE_D_WEST) < 34 || dist(x, z, GATE_E_WEST) < 34 || roadDistanceE(x, z) < 7 + margin) return false;
    if (Math.hypot(x - EC.x, z - EC.z) > 357 || z > coastE(x) - 20) return false;
    return heightAt(x, z) < 18;
  };
  let guard = 0;
  while (spots.length < 460 && guard++ < 60000) {
    const a = rng.range(0, Math.PI * 2), r = Math.sqrt(rng.next()) * JUNGLE.r, x = JUNGLE.x + Math.cos(a) * r, z = JUNGLE.z + Math.sin(a) * r;
    if (free(x, z, -2)) spots.push({ x, z, s: rng.range(0.9, 1.5) });
  }
  guard = 0; const target = spots.length + 480;
  while (spots.length < target && guard++ < 60000) { const x = EC.x + rng.range(-355, 355), z = EC.z + rng.range(-355, 215); if (free(x, z)) spots.push({ x, z, s: rng.range(0.7, 1.3) }); }
  guard = 0;
  while (rocks.length < 160 && guard++ < 40000) { const x = EC.x + rng.range(-355, 355), z = EC.z + rng.range(-355, 215); if (free(x, z, -2) && (dist(x, z, HILL_E) < 140 || z > coastE(x) - 40 || rng.next() < 0.25) && z < coastE(x) - 18) rocks.push({ x, z, s: rng.range(0.7, 2.4) }); }
  const trunks = new THREE.InstancedMesh(trunkG, matE(0x8a6a44), spots.length);
  const leaves = new THREE.InstancedMesh(leavesG, matE(0x3f9a4a), spots.length);
  const tmp = new THREE.Object3D();
  spots.forEach((p, i) => {
    tmp.position.set(p.x, heightAt(p.x, p.z), p.z); tmp.rotation.set(0, i * 1.3, (i % 5 - 2) * 0.04); tmp.scale.setScalar(p.s); tmp.updateMatrix();
    trunks.setMatrixAt(i, tmp.matrix); leaves.setMatrixAt(i, tmp.matrix); leaves.setColorAt(i, new THREE.Color(i % 3 ? 0x3f9a4a : 0x58aa3a));
    addCollider(p.x, p.z, 0.5 * p.s); addCrown(p.x, p.z, 2.6 * p.s, 6.2 * p.s, 8 * p.s);
  });
  const rockMesh = new THREE.InstancedMesh(rockG, matE(0xb9b19c), rocks.length);
  rocks.forEach((p, i) => { tmp.position.set(p.x, heightAt(p.x, p.z) + p.s * 0.3, p.z); tmp.rotation.set(0, i * 1.7, 0); tmp.scale.set(p.s, p.s * 0.7, p.s); tmp.updateMatrix(); rockMesh.setMatrixAt(i, tmp.matrix); if (p.s > 1.1) addCollider(p.x, p.z, p.s * 0.85); });
  leaves.userData.sway = 1.8;
  for (const im of [trunks, leaves, rockMesh]) group.add(chunkInstanced(im));

  butterflies(group, JUNGLE.x + 60, JUNGLE.z + 30, 90, 16);
  butterflies(group, EC.x + 60, EC.z - 60, 120, 10);
  jumpingFish(group, EC.x, EC.z + 250, 500, 90, 10);
  const far = new THREE.Group();                                                                       // far hills in the north and little islands in the sea
  for (let i = 0; i < 30; i++) {
    const a = -Math.PI + 0.25 + (i / 29) * (Math.PI - 0.5), r = 450 + (i % 3) * 25, h = 50 + ((i * 37) % 40);
    const m = new THREE.Mesh(new THREE.ConeGeometry(62, h, 6), matE(i % 2 ? 0x6f9a6a : 0x7fa874)); m.position.set(EC.x + Math.cos(a) * r, h / 2 - 5, EC.z + Math.sin(a) * r); far.add(m);
  }
  for (const [dx, dz, s] of [[-250, 340, 1], [60, 380, 0.7], [250, 330, 1.2], [-120, 390, 0.6]] as number[][]) { const m = new THREE.Mesh(new THREE.ConeGeometry(34 * s, 20 * s, 7), matE(0x6f9a52)); m.position.set(EC.x + dx, SEA_LEVEL_E + 6 * s, EC.z + dz); far.add(m); }
  fixed.add(far);
  void waterMats;
  return {
    update: () => {},
    counts: { buildings, trees: spots.length, ships: SHIPS.length },
  };
}

import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
function mergeGeoms(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  for (const p of parts) { if (p.index) { /* box geometry is indexed: keep as is */ } }
  return mergeGeometries(parts)!;
}

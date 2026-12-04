import * as THREE from 'three';
import { addCollider, addCrown, addRectCollider } from '../world/colliders';
import { CASTLE, DARK_FOREST, FARMLAND, KNIGHT_CAMP, LAIR, PEAK, TOWN_D, heightAt } from '../world/terrain';
import { GATE_D, GATE_D_WEST, LAND_D_CENTER as DC } from '../world/lands';
import { CAVE, KEEP, MARKET_D, SMITHY, TOWERS, WELL, houseSitesD, roadDistanceD } from '../world/placesD';
import { Rng } from '../core/rng';
import { chunkInstanced } from './chunkInstanced';
import { detailedRoof, gableEnd, shingleMaterial, type RoofStyle } from './roofs';
import { butterflies } from './ambient';
import { chimneySmoke, flicker, movable, registerAnimation, waveFlag } from './anim';

const cache = new Map<number, THREE.MeshToonMaterial>();
/** Shared materials: same colour, same material (so they can be merged). */
export const matD = (c: number) => { let m = cache.get(c); if (!m) { m = new THREE.MeshToonMaterial({ color: c }); cache.set(c, m); } return m; };
const dist = (x: number, z: number, p: { x: number; z: number }) => Math.hypot(x - p.x, z - p.z);
const at = <T extends THREE.Object3D>(o: T, p: THREE.Object3D, x: number, y: number, z: number, ry = 0): T => { o.position.set(x, y, z); o.rotation.y = ry; p.add(o); return o; };
const box = (w: number, h: number, d: number, mat: THREE.Material, p: THREE.Object3D, x: number, y: number, z: number, ry = 0) => at(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat), p, x, y, z, ry);
const cyl = (rt: number, rb: number, h: number, mat: THREE.Material, p: THREE.Object3D, x: number, y: number, z: number, seg = 10) => at(new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat), p, x, y, z);
const cone = (r: number, h: number, mat: THREE.Material, p: THREE.Object3D, x: number, y: number, z: number, seg = 10) => at(new THREE.Mesh(new THREE.ConeGeometry(r, h, seg), mat), p, x, y, z);
const facing = (from: { x: number; z: number }, to: { x: number; z: number }) => Math.atan2(to.x - from.x, to.z - from.z);

function sign(parent: THREE.Object3D, text: string, w: number, h: number, x: number, y: number, z: number, bg = '#efe3c4', ink = '#2b1d14', border = '#6b4a2a') {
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

function rectBody(cx: number, cz: number, w: number, d: number, rot = 0, r = 1.8) {
  const hx = w / 2 - r * 0.6, hz = d / 2 - r * 0.6, step = r * 1.5;
  const nx = Math.max(1, Math.ceil(2 * hx / step)), nz = Math.max(1, Math.ceil(2 * hz / step));
  const cs = Math.cos(rot), sn = Math.sin(rot);
  const put = (lx: number, lz: number) => addCollider(cx + lx * cs + lz * sn, cz - lx * sn + lz * cs, r);
  for (let i = 0; i <= nx; i++) { const lx = -hx + 2 * hx * i / nx; put(lx, -hz); put(lx, hz); }
  for (let j = 1; j < nz; j++) { const lz = -hz + 2 * hz * j / nz; put(-hx, lz); put(hx, lz); }
}

/** A cone-shaped roof covered in shingles (tower caps, the keep, the well, windmills). */
function shingleCone(r: number, h: number, seg: number, style: RoofStyle, base: number, uMul: number, vMul: number): THREE.Mesh {
  const geo = new THREE.ConeGeometry(r, h, seg, 3, true), uv = geo.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * uMul, uv.getY(i) * vMul);
  return new THREE.Mesh(geo, shingleMaterial(style, base));
}

export interface SceneryD { update: (t: number) => void; counts: { buildings: number; trees: number; towers: number } }

/** Everything that stands in the Land of D. Static parts go into `fixed` (merged later); instanced parts into `group`. */
export function buildSceneryD(group: THREE.Group, fixed: THREE.Group): SceneryD {
  const rng = new Rng(3000);
  const stone = matD(0x9a9a98), stoneDk = matD(0x77777a), stoneLt = matD(0xb9b9b6), wood = matD(0x7a5230), woodDk = matD(0x5e3b25), plaster = matD(0xe9dcc0), thatch = matD(0xc9a45a);
  const slate = matD(0x4a5a78), red = matD(0xb02a2a), blue = matD(0x2f4fb0), gold = matD(0xd9a82f), dark = matD(0x2b2118), white = matD(0xf4ead0);
  let buildings = 0;

  // ---------- the castle: a curtain wall with four round towers, a gatehouse and a keep ----------
  {
    const C = CASTLE, top = heightAt(C.x, C.z);
    const wallH = 7, hw = 26, hd = 22;
    const wall = (x1: number, z1: number, x2: number, z2: number, gap = false) => {
      const len = Math.hypot(x2 - x1, z2 - z1), n = Math.ceil(len / 4), ang = Math.atan2(x2 - x1, z2 - z1);
      for (let i = 0; i <= n; i++) {
        const t = i / n, x = x1 + (x2 - x1) * t, z = z1 + (z2 - z1) * t;
        if (gap && Math.abs(t - 0.5) < 0.12) continue;
        box(4.2, wallH, 2.2, stone, fixed, x, top + wallH / 2 - 0.5, z, ang);
        if (i % 2 === 0) box(1.6, 1.1, 2.4, stoneDk, fixed, x, top + wallH + 0.1, z, ang);              // battlements
        if (i % 2 === 0) addCollider(x, z, 2.1);
      }
    };
    wall(C.x - hw, C.z - hd, C.x + hw, C.z - hd); wall(C.x - hw, C.z - hd, C.x - hw, C.z + hd); wall(C.x + hw, C.z - hd, C.x + hw, C.z + hd);
    wall(C.x - hw, C.z + hd, C.x + hw, C.z + hd, true);                                                  // the front wall has a gap: the castle gate
    for (const t of TOWERS) {
      const y = heightAt(t.x, t.z);
      cyl(4.2, 4.6, 13, stone, fixed, t.x, y + 5.5, t.z, 14);
      cyl(4.9, 4.9, 1.2, stoneDk, fixed, t.x, y + 12.5, t.z, 14);
      { const cap = shingleCone(5.4, 6.4, 14, 'slate', 0x4e5f86, 9, 3.2); at(cap, fixed, t.x, y + 16.1, t.z);
        const eave = new THREE.Mesh(new THREE.TorusGeometry(5.35, 0.22, 6, 18).rotateX(Math.PI / 2), matD(0x3a2418)); at(eave, fixed, t.x, y + 12.95, t.z);
        const fin = new THREE.Mesh(new THREE.SphereGeometry(0.4, 8, 6), matD(0xe8b020)); at(fin, fixed, t.x, y + 19.5, t.z); }
      waveFlag(group, 2.4, 1.4, t.x < C.x ? 0xb02a2a : 0x2f4fb0, t.x + 1.2, y + 20.6, t.z);
      for (let k = 0; k < 3; k++) box(0.9, 1.4, 0.3, dark, fixed, t.x + Math.cos(k * 2.1) * 4.3, y + 8, t.z + Math.sin(k * 2.1) * 4.3).rotation.y = -k * 2.1;   // arrow slits
      addCollider(t.x, t.z, 4.7); buildings++;
    }
    const gx = C.x, gz = C.z + hd;                                                                         // the gatehouse
    for (const s of [-1, 1]) { box(4, 11, 4, stoneDk, fixed, gx + s * 6.5, top + 5, gz); box(4.6, 1, 4.6, stone, fixed, gx + s * 6.5, top + 10.8, gz); addCollider(gx + s * 6.5, gz, 3); }
    box(9, 2.5, 4, stone, fixed, gx, top + 10, gz);
    box(8, 0.6, 7, wood, fixed, gx, top + 0.3, gz + 5.5);                                                 // the drawbridge
    for (const s of [-1, 1]) cyl(0.12, 0.12, 8, matD(0x59616d), fixed, gx + s * 3.6, top + 6, gz + 3.5, 5);
    sign(fixed, 'Dragonhold', 7, 1.7, gx, top + 8.8, gz + 2.1, '#2b3a6a', '#ffd23a', '#d9a82f');
    const kp = KEEP, ky = heightAt(kp.x, kp.z);                                                            // the keep
    box(15, 17, 13, stoneLt, fixed, kp.x, ky + 7.5, kp.z); box(16, 1.4, 14, stone, fixed, kp.x, ky + 16.5, kp.z);
    for (let i = 0; i < 8; i++) { box(1.8, 1.4, 1.8, stoneDk, fixed, kp.x - 6.5 + i * 1.85, ky + 17.7, kp.z - 6.5); box(1.8, 1.4, 1.8, stoneDk, fixed, kp.x - 6.5 + i * 1.85, ky + 17.7, kp.z + 6.5); }
    { const kr = shingleCone(6.6, 6.4, 4, 'slate', 0x55648a, 6, 3); kr.rotation.y = Math.PI / 4; at(kr, fixed, kp.x, ky + 21.6, kp.z);
      const ed = new THREE.Mesh(new THREE.BoxGeometry(14.6, 0.3, 14.6), matD(0x3a2418)); at(ed, fixed, kp.x, ky + 18.5, kp.z); }
    for (const [dx, dz] of [[-4, 6.6], [4, 6.6]]) box(1.6, 2.6, 0.2, matD(0xffe9a0), fixed, kp.x + dx, ky + 11, kp.z + dz);   // lit windows
    box(2.4, 3.6, 0.3, dark, fixed, kp.x, ky + 2.6, kp.z + 6.6);
    waveFlag(group, 3.4, 2, 0xb02a2a, kp.x + 5.7, ky + 25.6, kp.z);
    rectBody(kp.x, kp.z, 15.6, 13.6, 0, 2.2); buildings += 3;
  }

  // ---------- the market square: a well, Dara's stall, Dunstan's smithy ----------
  {
    const w = WELL, g = new THREE.Group(); g.position.set(w.x, 0, w.z); fixed.add(g);
    cyl(1.9, 2.0, 1.2, stoneLt, g, 0, 0.6, 0, 14); cyl(1.5, 1.5, 0.1, matD(0x4fb3e8), g, 0, 1.15, 0, 14);
    box(0.25, 2.4, 0.25, wood, g, -1.7, 2.2, 0); box(0.25, 2.4, 0.25, wood, g, 1.7, 2.2, 0); box(4, 0.3, 0.5, wood, g, 0, 3.4, 0);
    { const wr = shingleCone(2.8, 1.5, 4, 'thatch', 0xc9a45a, 4, 2); wr.rotation.y = Math.PI / 4; at(wr, g, 0, 4.2, 0); }
    addCollider(w.x, w.z, 2.4);
    for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.4; box(3, 0.5, 0.9, wood, fixed, w.x + Math.cos(a) * 10, 0.5, w.z + Math.sin(a) * 10, -a); addCollider(w.x + Math.cos(a) * 10, w.z + Math.sin(a) * 10, 1.4); }
    const mk = new THREE.Group(); mk.position.set(MARKET_D.x, 0, MARKET_D.z); mk.rotation.y = facing(MARKET_D, TOWN_D); fixed.add(mk);
    box(9, 1.2, 3, wood, mk, 0, 0.6, 0);
    for (const x of [-4.4, 4.4]) cyl(0.2, 0.25, 4, wood, mk, x, 2, -1.2, 6);
    for (let i = 0; i < 8; i++) box(1.15, 0.2, 4.2, i % 2 ? white : blue, mk, -4 + i * 1.15 + 0.3, 4.15, 0.4);
    const sw = box(0.18, 1.7, 0.06, matD(0xcfd5e2), mk, -1.2, 2.0, -0.2); sw.rotation.z = 0.4;
    const bw = cyl(0.05, 0.05, 2.0, wood, mk, 0.4, 2.1, -0.2, 5); bw.rotation.z = -0.3;
    const sh = cyl(0.7, 0.7, 0.12, red, mk, 2, 1.9, -0.3, 14); sh.rotation.x = Math.PI / 2;
    sign(mk, "Dara's market", 6, 1.3, 0, 5.3, 2.5, '#efe3c4', '#2b1d14', '#2f4fb0');
    rectBody(MARKET_D.x, MARKET_D.z, 9.4, 3.6, mk.rotation.y, 1.4); buildings++;
    const sm = new THREE.Group(); sm.position.set(SMITHY.x, 0, SMITHY.z); sm.rotation.y = facing(SMITHY, TOWN_D); fixed.add(sm);
    box(11, 5, 8, stoneDk, sm, 0, 2.5, -1); { at(detailedRoof(11, 8, 2.4, 0.6, 'slate', 0x4a5a78, { trim: 0x2a1c12 }), sm, 0, 5, -1); for (const sx of [-1, 1]) at(gableEnd(8, 2.4, stoneDk, 0x2a1c12, sx as 1 | -1), sm, sx * 5.52, 5, -1); }
    cyl(0.9, 1.2, 4, stone, sm, 3.5, 7, -3, 8);
    const glow = new THREE.Mesh(new THREE.BoxGeometry(2, 1.2, 0.2), new THREE.MeshBasicMaterial({ color: 0xff7a1f })); glow.userData.keep = true; at(glow, sm, 0, 1.7, 3.05); flicker(glow, 3);
    box(2.6, 0.9, 1.2, matD(0x3a3f4a), sm, -3.8, 0.75, 4.6); box(2.2, 0.5, 0.8, matD(0x4a505c), sm, -3.8, 1.4, 4.6);
    for (let i = 0; i < 4; i++) { const b = box(0.14, 1.5, 0.05, matD(0xcfd5e2), sm, 2.4 + i * 0.5, 3.0, 3.1); b.rotation.z = 0.12 * (i - 1.5); }
    sign(sm, 'Smithy', 4, 1.1, 0, 4.4, 3.2, '#3a3f4a', '#ffd23a', '#d9a82f');
    rectBody(SMITHY.x, SMITHY.z, 11.4, 8.4, sm.rotation.y, 1.7); buildings++;
  }

  // ---------- timber-frame houses round the square ----------
  const smokeSpots: { x: number; y: number; z: number }[] = [];
  for (const [i, h] of houseSitesD().entries()) {
    const g = new THREE.Group(); g.position.set(h.x, heightAt(h.x, h.z) - 1, h.z); g.rotation.y = h.yaw; fixed.add(g);
    const w = h.w, d = h.d, hh = 5.2;
    box(w, hh, d, plaster, g, 0, hh / 2, 0);
    for (let k = 1; k <= 2; k++) box(0.35, hh, d + 0.1, woodDk, g, -w / 2 + (w * k) / 3, hh / 2, 0);                              // dark timber posts on the long walls
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(0.4, hh, 0.4, woodDk, g, sx * w / 2, hh / 2, sz * d / 2);              // corner posts
    for (const sx of [-1, 1]) { box(0.14, hh, 0.35, woodDk, g, sx * (w / 2 + 0.02), hh / 2, 0); box(0.14, 0.28, d, woodDk, g, sx * (w / 2 + 0.02), hh * 0.55, 0); }   // the end walls: a post and a rail
    for (const e of [0, hh * 0.55, hh]) box(w + 0.1, 0.3, d + 0.1, woodDk, g, 0, e, 0);
    const styles: [RoofStyle, number][] = [['tile', 0xb8502f], ['slate', 0x5b6b8c], ['shake', 0x7d5d3d], ['tile', 0xa8452a], ['thatch', 0xc9a45a], ['slate', 0x6a7a94]];
    const [rs, rc] = styles[(i * 5 + 60) % 6];
    at(detailedRoof(w, d, rs === 'thatch' ? 3.3 : 2.9, rs === 'thatch' ? 0.8 : 0.6, rs, rc, { dormer: w >= 10 && i % 2 === 0 }), g, 0, hh, 0);
    for (const sx of [-1, 1]) at(gableEnd(d, rs === 'thatch' ? 3.3 : 2.9, plaster, 0x3a2418, sx as 1 | -1), g, sx * (w / 2 + 0.02), hh, 0);
    box(1.7, 3, 0.25, dark, g, 0, 1.5 + 1, d / 2 + 0.05); box(1.5, 1.2, 0.2, matD(0xffe9a0), g, w * 0.3, hh * 0.62, d / 2 + 0.05);
    box(1.0, 3.6, 1.0, stone, g, w * 0.32, hh + 2.6, -d * 0.2); box(1.3, 0.2, 1.3, stoneDk, g, w * 0.32, hh + 4.45, -d * 0.2); box(0.7, 0.35, 0.7, dark, g, w * 0.32, hh + 4.65, -d * 0.2);
    if (i % 2 === 0) { const lx = w * 0.32, lz = -d * 0.2; smokeSpots.push({ x: h.x + lx * Math.cos(h.yaw) + lz * Math.sin(h.yaw), y: heightAt(h.x, h.z) - 1 + hh + 4.5, z: h.z - lx * Math.sin(h.yaw) + lz * Math.cos(h.yaw) }); }
    addRectCollider(h.x, h.z, w + 0.4, d + 0.4, h.yaw, 1.7); buildings++;
  }

  { const yw = facing(SMITHY, TOWN_D), lx = 3.5, lz = -3; smokeSpots.push({ x: SMITHY.x + lx * Math.cos(yw) + lz * Math.sin(yw), y: heightAt(SMITHY.x, SMITHY.z) + 9.2, z: SMITHY.z - lx * Math.sin(yw) + lz * Math.cos(yw) }); }   // the forge chimney
  chimneySmoke(group, smokeSpots, 0x9a9ea6);
  // ---------- the farmland: windmills, haystacks, fences ----------
  {
    const F = FARMLAND;
    for (const [dx, dz, s] of [[-20, -12, 1], [24, 20, 0.85]] as number[][]) {
      const x = F.x + dx, z = F.z + dz, y = heightAt(x, z), g = new THREE.Group(); g.position.set(x, y, z); fixed.add(g);
      cyl(3.4 * s, 5 * s, 12 * s, plaster, g, 0, 6 * s, 0, 10); at(shingleCone(4.6 * s, 4.4 * s, 10, 'thatch', 0xc9a45a, 5, 2), g, 0, 14.2 * s, 0); box(1.4 * s, 2.4 * s, 0.3, dark, g, 0, 1.2 * s, 4.5 * s);
      const hub = new THREE.Group();
      for (let k = 0; k < 4; k++) { const arm = box(0.4 * s, 9 * s, 0.15, woodDk, hub, 0, 0, 0); arm.rotation.z = k * Math.PI / 2 + 0.4; const sail = box(2.2 * s, 6 * s, 0.1, white, hub, 0, 0, 0.1); sail.rotation.z = k * Math.PI / 2 + 0.4; sail.position.set(Math.cos(k * Math.PI / 2 + 0.4 + Math.PI / 2) * 3.4 * s * -1, Math.sin(k * Math.PI / 2 + 0.4 + Math.PI / 2) * 3.4 * s * -1, 0.1); }
      const mill = movable(hub); mill.position.set(x, y + 11 * s, z + 4.5 * s); group.add(mill);          // the sails turn
      registerAnimation((tm) => { mill.rotation.z = tm * (0.5 + 0.15 * s); });
      addCollider(x, z, 5 * s + 0.5); buildings++;
    }
    for (let i = 0; i < 10; i++) { const a = i * 2.4, r = 14 + (i % 4) * 8, x = F.x + Math.cos(a) * r, z = F.z + Math.sin(a) * r; cone(1.6, 2.6, thatch, fixed, x, heightAt(x, z) + 1.3, z, 10); addCollider(x, z, 1.7); }
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2; if (Math.abs(Math.atan2(Math.sin(a - 3.9), Math.cos(a - 3.9))) < 0.25) continue;
      const x = F.x + Math.cos(a) * 52, z = F.z + Math.sin(a) * 52;
      cyl(0.14, 0.18, 1.6, wood, fixed, x, heightAt(x, z) + 0.8, z, 6); box(7, 0.14, 0.14, woodDk, fixed, x + Math.cos(a + Math.PI / 2) * 3.5, heightAt(x, z) + 1.15, z + Math.sin(a + Math.PI / 2) * 3.5, -a);
      addCollider(x, z, 0.5);
    }
  }

  // ---------- the dark knights' camp: black tents, a banner, a fire, a palisade of spikes ----------
  {
    const K = KNIGHT_CAMP, top = heightAt(K.x, K.z);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + 0.3, x = K.x + Math.cos(a) * 14, z = K.z + Math.sin(a) * 14;
      cone(3.6, 4.6, i % 2 ? matD(0x2e2e3a) : matD(0x3a2a2a), fixed, x, top + 2.3, z, 6).rotation.y = a;
      box(0.9, 1.9, 0.12, dark, fixed, x - Math.cos(a) * 2.5, top + 0.95, z - Math.sin(a) * 2.5).rotation.y = -a + Math.PI / 2;
      addCollider(x, z, 3.2);
    }
    cyl(0.2, 0.25, 9, woodDk, fixed, K.x, top + 4.5, K.z - 3, 6); box(0.12, 3, 2.4, matD(0x1a1a22), fixed, K.x, top + 7.4, K.z - 2).rotation.y = 0; addCollider(K.x, K.z - 3, 0.6);
    cyl(1.2, 1.4, 0.4, stoneDk, fixed, K.x + 2, top + 0.2, K.z + 4, 10);
    const fl = new THREE.Mesh(new THREE.ConeGeometry(0.7, 1.6, 8), new THREE.MeshBasicMaterial({ color: 0xff8a2e })); fl.userData.keep = true; at(fl, fixed, K.x + 2, top + 1.2, K.z + 4); flicker(fl, 5);
    addCollider(K.x + 2, K.z + 4, 1.5);
    for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2; if (Math.abs(Math.atan2(Math.sin(a - 0.4), Math.cos(a - 0.4))) < 0.2) continue; const x = K.x + Math.cos(a) * 24, z = K.z + Math.sin(a) * 24; cone(0.35, 3.2, woodDk, fixed, x, heightAt(x, z) + 1.4, z, 5); if (i % 2 === 0) addCollider(x, z, 1.1); }
    buildings += 5;
  }

  // ---------- Dragon's Peak: the cave, bones and scorched rocks at the foot of the mountain ----------
  {
    const c = CAVE, cy = heightAt(c.x, c.z);
    const g = new THREE.Group(); g.position.set(c.x, cy, c.z); g.rotation.y = Math.PI; fixed.add(g);
    for (const s of [-1, 1]) cone(5, 12, stoneDk, g, s * 7, 5, 0, 7).rotation.z = -s * 0.15;
    box(11, 3, 5, stoneDk, g, 0, 8, 0);
    const mouth = new THREE.Mesh(new THREE.CircleGeometry(4.2, 18, 0, Math.PI), new THREE.MeshBasicMaterial({ color: 0x120c0c, side: THREE.DoubleSide })); mouth.position.set(0, 0.1, 3); g.add(mouth);
    for (let i = 0; i < 6; i++) { const rib = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.12, 5, 10, Math.PI), new THREE.MeshToonMaterial({ color: 0xf0e8d8 })); rib.position.set(-7 + i * 1.0 + (i > 2 ? 9 : 0), 0.3, 6 + (i % 2)); rib.rotation.y = i * 0.4; g.add(rib); }
    for (const [dx, dz] of [[-9, 5], [10, 7]]) { const sk = new THREE.Mesh(new THREE.SphereGeometry(0.9, 8, 6), new THREE.MeshToonMaterial({ color: 0xf0e8d8 })); sk.position.set(dx, 0.7, dz); g.add(sk); }
    for (let i = 0; i < 10; i++) { const a = rng.range(0, 6.28), r = rng.range(8, 24), x = c.x + Math.cos(a) * r, z = c.z + Math.sin(a) * r; if (dist(x, z, LAIR) > LAIR.r) continue; const rk = box(rng.range(1, 2.4), rng.range(1, 2.4), rng.range(1, 2.4), matD(0x3a3636), fixed, x, heightAt(x, z) + 0.6, z, rng.range(0, 3)); void rk; addCollider(x, z, 1.4); }
    addCollider(c.x - 7, c.z + 0, 4.4); addCollider(c.x + 7, c.z + 0, 4.4); addCollider(c.x, c.z - 1, 3); buildings += 2;
  }

  // ---------- trees: the dark forest of pines, other trees, rocks; far mountains; clouds ----------
  const trunkG = new THREE.CylinderGeometry(0.35, 0.5, 3.2, 6).translate(0, 1.6, 0);
  const coneG = new THREE.ConeGeometry(2.3, 6.5, 7).translate(0, 5.8, 0);
  const cone2G = new THREE.ConeGeometry(1.7, 4.5, 7).translate(0, 8.6, 0);
  const rockG = new THREE.DodecahedronGeometry(1, 0);
  const spots: { x: number; z: number; s: number; dark: boolean }[] = [];
  const rocks: { x: number; z: number; s: number }[] = [];
  const free = (x: number, z: number, margin = 0) => {
    if (dist(x, z, TOWN_D) < 118 + margin) return false;
    if (dist(x, z, CASTLE) < CASTLE.r + 22) return false;
    if (dist(x, z, FARMLAND) < 62 + margin || dist(x, z, KNIGHT_CAMP) < 40 + margin || dist(x, z, LAIR) < 48 + margin) return false;
    if (dist(x, z, GATE_D) < 34 || dist(x, z, GATE_D_WEST) < 34 || roadDistanceD(x, z) < 7 + margin) return false;
    if (Math.hypot(x - DC.x, z - DC.z) > 357) return false;
    return heightAt(x, z) < 20;
  };
  let guard = 0;
  while (spots.length < 520 && guard++ < 60000) {
    const a = rng.range(0, Math.PI * 2), r = Math.sqrt(rng.next()) * DARK_FOREST.r;
    const x = DARK_FOREST.x + Math.cos(a) * r, z = DARK_FOREST.z + Math.sin(a) * r;
    if (dist(x, z, TOWN_D) >= 118 && roadDistanceD(x, z) >= 5 && Math.hypot(x - DC.x, z - DC.z) <= 357 && dist(x, z, GATE_D) >= 34) spots.push({ x, z, s: rng.range(0.9, 1.6), dark: true });
  }
  guard = 0;
  const scattered = spots.length + 560;
  while (spots.length < scattered && guard++ < 60000) {
    const x = DC.x + rng.range(-355, 355), z = DC.z + rng.range(-355, 355);
    if (free(x, z)) spots.push({ x, z, s: rng.range(0.8, 1.4), dark: false });
  }
  guard = 0;
  while (rocks.length < 180 && guard++ < 40000) {
    const x = DC.x + rng.range(-355, 355), z = DC.z + rng.range(-355, 355);
    if (free(x, z, -2) && (dist(x, z, PEAK) < 150 || rng.next() < 0.3)) rocks.push({ x, z, s: rng.range(0.7, 2.6) });
  }
  const trunks = new THREE.InstancedMesh(trunkG, matD(0x5e3b25), spots.length);
  const cones = new THREE.InstancedMesh(coneG, matD(0xffffff), spots.length);
  const cones2 = new THREE.InstancedMesh(cone2G, matD(0x2f6a3a), spots.length);
  const tmp = new THREE.Object3D();
  spots.forEach((p, i) => {
    tmp.position.set(p.x, heightAt(p.x, p.z), p.z); tmp.rotation.set(0, i, 0); tmp.scale.setScalar(p.s); tmp.updateMatrix();
    trunks.setMatrixAt(i, tmp.matrix); cones.setMatrixAt(i, tmp.matrix); cones2.setMatrixAt(i, tmp.matrix);
    cones.setColorAt(i, new THREE.Color(p.dark ? 0x254f2e : 0x3f7d46));
    addCollider(p.x, p.z, 0.6 * p.s);
    addCrown(p.x, p.z, 2.0 * p.s, 2.4 * p.s, 8.5 * p.s);
  });
  const rockMesh = new THREE.InstancedMesh(rockG, matD(0x8f8f94), rocks.length);
  rocks.forEach((p, i) => {
    tmp.position.set(p.x, heightAt(p.x, p.z) + p.s * 0.3, p.z); tmp.rotation.set(0, i * 1.7, 0); tmp.scale.set(p.s, p.s * 0.7, p.s); tmp.updateMatrix();
    rockMesh.setMatrixAt(i, tmp.matrix);
    if (p.s > 1.1) addCollider(p.x, p.z, p.s * 0.85);
  });
  cones.userData.sway = 1.3; cones2.userData.sway = 1.3;
  for (const im of [trunks, cones, cones2, rockMesh]) group.add(chunkInstanced(im));

  butterflies(group, FARMLAND.x - 10, FARMLAND.z + 10, 80, 16);
  butterflies(group, DC.x - 120, DC.z + 40, 100, 10);
  const hills = new THREE.Group();
  for (let i = 0; i < 34; i++) {
    const a = (i / 34) * Math.PI * 2, r = 449 + (i % 3) * 25, h = 55 + ((i * 41) % 45);
    const m = new THREE.Mesh(new THREE.ConeGeometry(62, h, 6), matD(i % 2 ? 0x7d8794 : 0x8a919c));
    m.position.set(DC.x + Math.cos(a) * r, h / 2 - 5, DC.z + Math.sin(a) * r);
    hills.add(m);
  }
  fixed.add(hills);
  return { update: () => {}, counts: { buildings, trees: spots.length, towers: TOWERS.length } };
}

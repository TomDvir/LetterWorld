import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Rng } from '../core/rng';
import { overlaps } from '../world/colliders';
import { heightAt, heightEGround, heightPGround, SEA_LEVEL_E } from '../world/terrain';
import { heightJ } from '../world/landJ';
import { LAND_B_CENTER, LAND_C_CENTER, LAND_D_CENTER, LAND_E_CENTER, LAND_F_CENTER, LAND_G_CENTER, LAND_J_CENTER, LAND_P_CENTER } from '../world/lands';

/** A little ground detail for the older lands: flowers, grass tufts and bushes, each one instanced mesh (4 draw calls in a whole land, no colliders). */
interface Palette { cell?: number; flowers: number[]; bush: number[]; tuft: number[]; nFlowers: number; nTufts: number; nBushes: number }
type DetailLand = 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G' | 'J' | 'P';

const SPEC: Record<DetailLand, { c: { x: number; z: number }; r: number; h: (x: number, z: number) => number; minH: number; p: Palette }> = {
  A: { c: { x: 0, z: 0 }, r: 380, h: heightAt, minH: -1.2, p: { flowers: [0xff6a8a, 0xffd23a, 0xffffff, 0xb06aff], bush: [0x3f8a3a, 0x2f7a30], tuft: [0x3a8a3a, 0x5aa84a], nFlowers: 3300, nTufts: 4200, nBushes: 300 } },
  B: { c: LAND_B_CENTER, r: 380, h: heightAt, minH: -1.2, p: { cell: 200, flowers: [0xb06ad0, 0xe08ad0, 0xffffff, 0xffd23a], bush: [0x4a7a3a, 0x3a6a30], tuft: [0x6a9a4a, 0x5a8a3a], nFlowers: 100, nTufts: 120, nBushes: 0 } },
  C: { c: LAND_C_CENTER, r: 380, h: heightAt, minH: -1.2, p: { flowers: [0xe03a2a, 0xffd23a, 0xffffff], bush: [0x6a8a4a, 0x5a7a3a], tuft: [0x9aaa5a, 0x8a9a4a], nFlowers: 2700, nTufts: 3900, nBushes: 300 } },
  D: { c: LAND_D_CENTER, r: 380, h: heightAt, minH: -1.2, p: { flowers: [0xe8e8f8, 0xc8a0ff, 0xffd23a], bush: [0x3a5a3a, 0x2a4a30], tuft: [0x5a7a4a, 0x4a6a3a], nFlowers: 1500, nTufts: 3300, nBushes: 240 } },
  E: { c: LAND_E_CENTER, r: 380, h: heightEGround, minH: SEA_LEVEL_E + 0.5, p: { flowers: [0xff5a8a, 0xff9a2a, 0xffe03a, 0xffffff], bush: [0x2f9a4a, 0x1f8a3a], tuft: [0x4aba5a, 0x3aaa4a], nFlowers: 3300, nTufts: 4200, nBushes: 330 } },
  F: { c: LAND_F_CENTER, r: 380, h: heightAt, minH: -1.2, p: { flowers: [0xe8a02a, 0xe86a3a, 0xffe08a], bush: [0x8a8a4a, 0xa89a5a], tuft: [0xc8b060, 0xb8a050], nFlowers: 1200, nTufts: 3300, nBushes: 390 } },
  G: { c: LAND_G_CENTER, r: 380, h: heightAt, minH: -1.2, p: { flowers: [0x7affd0, 0xc88aff, 0xff8ae0], bush: [0x3a9a8a, 0x2a7a9a], tuft: [0x5ac8a0, 0x4ab890], nFlowers: 2400, nTufts: 3300, nBushes: 270 } },
  J: { c: LAND_J_CENTER, r: 360, h: heightJ, minH: -1.2, p: { flowers: [0xffb0c8, 0xffffff, 0xff8ab0], bush: [0x4a8a4a, 0x3a7a3a], tuft: [0x7ab05a, 0x6aa04a], nFlowers: 3000, nTufts: 3900, nBushes: 300 } },
  P: { c: LAND_P_CENTER, r: 380, h: heightPGround, minH: SEA_LEVEL_E + 0.6, p: { flowers: [0xff6a8a, 0xffd23a, 0xff8a2a], bush: [0x2f8a3a, 0x1f7a30], tuft: [0x6aba4a, 0x5aaa3a], nFlowers: 2400, nTufts: 3600, nBushes: 270 } },
};

/** A flat-shaded template (positions, normals) of one small thing, to be copied many times into big merged meshes. */
function template(g: THREE.BufferGeometry) {
  const n = g.index ? g.toNonIndexed() : g;
  return { pos: n.getAttribute('position').array as Float32Array, nor: n.getAttribute('normal').array as Float32Array };
}

export function addLandDetail(group: THREE.Group, land: DetailLand) {
  const { c, r, h, minH, p } = SPEC[land];
  const rng = new Rng(4242 + land.charCodeAt(0));
  const CELL = p.cell ?? 100;
  const stem = template(new THREE.CylinderGeometry(0.04, 0.05, 0.7, 4).translate(0, 0.35, 0));
  const bloom = template(new THREE.IcosahedronGeometry(0.24, 0).translate(0, 0.72, 0));
  const tuft = template(mergeGeometries([0, 1, 2].map((k) => new THREE.ConeGeometry(0.13, 0.9, 4).rotateZ((k - 1) * 0.35).translate((k - 1) * 0.14, 0.45, 0)))!);
  const bush = template(new THREE.IcosahedronGeometry(0.9, 1).scale(1.2, 0.75, 1.2).translate(0, 0.5, 0));
  const cells = new Map<string, { pos: number[]; nor: number[]; col: number[] }>();
  const col = new THREE.Color();
  const put = (t: { pos: Float32Array; nor: Float32Array }, x: number, y: number, z: number, s: number, rot: number, colour: number) => {
    const key = Math.floor((x - c.x) / CELL) + ',' + Math.floor((z - c.z) / CELL);
    let cell = cells.get(key); if (!cell) { cell = { pos: [], nor: [], col: [] }; cells.set(key, cell); }
    const cs = Math.cos(rot), sn = Math.sin(rot); col.setHex(colour);
    for (let i = 0; i < t.pos.length; i += 3) {
      const px = t.pos[i] * s, py = t.pos[i + 1] * s, pz = t.pos[i + 2] * s;
      cell.pos.push(x + px * cs + pz * sn, y + py, z - px * sn + pz * cs);
      cell.nor.push(t.nor[i] * cs + t.nor[i + 2] * sn, t.nor[i + 1], -t.nor[i] * sn + t.nor[i + 2] * cs);
      cell.col.push(col.r, col.g, col.b);
    }
  };
  const scatter = (n: number, body: number, each: (x: number, y: number, z: number, hs: number) => void) => {
    let done = 0, guard = 0;
    while (done < n && guard++ < n * 30) {
      const a = rng.range(0, Math.PI * 2), d = Math.sqrt(rng.next()) * r, x = c.x + Math.cos(a) * d, z = c.z + Math.sin(a) * d, y = h(x, z);
      if (y < minH || y > 22 || overlaps(x, z, body)) continue;
      each(x, y, z, rng.next()); done++;
    }
  };
  const pick = (list: number[]) => list[Math.floor(rng.next() * list.length)];
  scatter(p.nFlowers, 0.8, (x, y, z, k) => { const s = 0.9 + k * 0.4; put(stem, x, y, z, s, k * 6.28, 0x3a8a3a); put(bloom, x, y, z, s, k * 6.28, pick(p.flowers)); });
  scatter(p.nTufts, 0.6, (x, y, z, k) => put(tuft, x, y, z, 1.1 + k * 0.9, k * 6.28, pick(p.tuft)));
  scatter(p.nBushes, 1.4, (x, y, z, k) => put(bush, x, y, z, 0.8 + k * 0.7, k * 6.28, pick(p.bush)));
  const mat = new THREE.MeshToonMaterial({ vertexColors: true });
  cells.forEach((cell) => {                                                                       // one mesh per 100 m square, so the far ones are skipped
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(cell.pos), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(cell.nor), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(cell.col), 3));
    g.computeBoundingSphere();
    const m = new THREE.Mesh(g, mat); m.userData.keep = true; group.add(m);
  });
}

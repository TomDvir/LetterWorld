import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Rng } from '../core/rng';
import { overlaps } from '../world/colliders';
import { heightAt, heightEGround, heightPGround, SEA_LEVEL_E } from '../world/terrain';
import { heightJ } from '../world/landJ';
import { LAND_B_CENTER, LAND_C_CENTER, LAND_D_CENTER, LAND_E_CENTER, LAND_F_CENTER, LAND_G_CENTER, LAND_J_CENTER, LAND_P_CENTER, LAND_H_CENTER, LAND_I_CENTER, LAND_K_CENTER, LAND_L_CENTER, LAND_M_CENTER, LAND_N_CENTER, LAND_O_CENTER, LAND_Q_CENTER, LAND_R_CENTER, LAND_S_CENTER, LAND_T_CENTER, LAND_U_CENTER, LAND_V_CENTER, LAND_W_CENTER, LAND_X_CENTER, LAND_Y_CENTER } from '../world/lands';
import * as WH from '../world/landH';
import * as WI from '../world/landI';
import * as WK from '../world/landK';
import * as WL from '../world/landL';
import * as WM from '../world/landM';
import * as WN from '../world/landN';
import * as WO from '../world/landO';
import * as WQ from '../world/landQ';
import * as WR from '../world/landR';
import * as WS from '../world/landSafari';
import * as WT from '../world/landT';
import * as WU from '../world/landU';
import * as WV from '../world/landV';
import * as WW from '../world/landW';
import * as WX from '../world/landX';
import * as WY from '../world/landY';

/** A little ground detail for the older lands: flowers, grass tufts and bushes, each one instanced mesh (4 draw calls in a whole land, no colliders). */
interface Palette { cell?: number; flowers: number[]; bush: number[]; tuft: number[]; nFlowers: number; nTufts: number; nBushes: number }
type DetailLand = 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G' | 'J' | 'P' | 'H' | 'I' | 'K' | 'L' | 'M' | 'N' | 'O' | 'Q' | 'R' | 'S' | 'T' | 'U' | 'V' | 'W' | 'X' | 'Y';

const SPEC: Record<DetailLand, { c: { x: number; z: number }; r: number; h: (x: number, z: number) => number; minH: number; p: Palette; zones?: object }> = {
  A: { c: { x: 0, z: 0 }, r: 380, h: heightAt, minH: -1.2, p: { flowers: [0xff6a8a, 0xffd23a, 0xffffff, 0xb06aff], bush: [0x3f8a3a, 0x2f7a30], tuft: [0x3a8a3a, 0x5aa84a], nFlowers: 2400, nTufts: 3000, nBushes: 250 } },
  B: { c: LAND_B_CENTER, r: 380, h: heightAt, minH: -1.2, p: { cell: 200, flowers: [0xb06ad0, 0xe08ad0, 0xffffff, 0xffd23a], bush: [0x4a7a3a, 0x3a6a30], tuft: [0x6a9a4a, 0x5a8a3a], nFlowers: 100, nTufts: 120, nBushes: 0 } },
  C: { c: LAND_C_CENTER, r: 380, h: heightAt, minH: -1.2, p: { flowers: [0xe03a2a, 0xffd23a, 0xffffff], bush: [0x6a8a4a, 0x5a7a3a], tuft: [0x9aaa5a, 0x8a9a4a], nFlowers: 1500, nTufts: 2200, nBushes: 200 } },
  D: { c: LAND_D_CENTER, r: 380, h: heightAt, minH: -1.2, p: { flowers: [0xe8e8f8, 0xc8a0ff, 0xffd23a], bush: [0x3a5a3a, 0x2a4a30], tuft: [0x5a7a4a, 0x4a6a3a], nFlowers: 1500, nTufts: 3300, nBushes: 240 } },
  E: { c: LAND_E_CENTER, r: 380, h: heightEGround, minH: SEA_LEVEL_E + 0.5, p: { flowers: [0xff5a8a, 0xff9a2a, 0xffe03a, 0xffffff], bush: [0x2f9a4a, 0x1f8a3a], tuft: [0x4aba5a, 0x3aaa4a], nFlowers: 3300, nTufts: 4200, nBushes: 330 } },
  F: { c: LAND_F_CENTER, r: 380, h: heightAt, minH: -1.2, p: { flowers: [0xe8a02a, 0xe86a3a, 0xffe08a], bush: [0x8a8a4a, 0xa89a5a], tuft: [0xc8b060, 0xb8a050], nFlowers: 1200, nTufts: 3300, nBushes: 390 } },
  G: { c: LAND_G_CENTER, r: 380, h: heightAt, minH: -1.2, p: { flowers: [0x7affd0, 0xc88aff, 0xff8ae0], bush: [0x3a9a8a, 0x2a7a9a], tuft: [0x5ac8a0, 0x4ab890], nFlowers: 2400, nTufts: 3300, nBushes: 270 } },
  J: { c: LAND_J_CENTER, r: 360, h: heightJ, minH: -1.2, p: { flowers: [0xffb0c8, 0xffffff, 0xff8ab0], bush: [0x4a8a4a, 0x3a7a3a], tuft: [0x7ab05a, 0x6aa04a], nFlowers: 3000, nTufts: 3900, nBushes: 300 } },
  P: { c: LAND_P_CENTER, r: 380, h: heightPGround, minH: SEA_LEVEL_E + 0.6, p: { flowers: [0xff6a8a, 0xffd23a, 0xff8a2a], bush: [0x2f8a3a, 0x1f7a30], tuft: [0x6aba4a, 0x5aaa3a], nFlowers: 2400, nTufts: 3600, nBushes: 270 } },
  H: { c: LAND_H_CENTER, r: 320, h: WH.heightH, minH: -1.2, zones: WH, p: { flowers: [0xff4a8a, 0xffd23a, 0xff8a2a, 0xffffff], bush: [0x2f9a4a, 0x1f8a3a], tuft: [0x5aba4a, 0x4aaa3a], nFlowers: 1500, nTufts: 2200, nBushes: 180 } },
  I: { c: LAND_I_CENTER, r: 320, h: WI.heightI, minH: -1.2, zones: WI, p: { flowers: [0xd8d84a, 0xffffff], bush: [0x5a6a3a, 0x4a5a30], tuft: [0x8a8a4a, 0x7a7a3a], nFlowers: 300, nTufts: 1800, nBushes: 100 } },
  K: { c: LAND_K_CENTER, r: 320, h: WK.heightK, minH: -1.2, zones: WK, p: { flowers: [0xffffff, 0xffd23a, 0xe03a5a, 0xb06aff], bush: [0x3f8a3a, 0x2f7a30], tuft: [0x3a8a3a, 0x5aa84a], nFlowers: 1800, nTufts: 2400, nBushes: 180 } },
  L: { c: LAND_L_CENTER, r: 320, h: WL.heightL, minH: -1.2, zones: WL, p: { flowers: [0xff7a9a, 0xff9a5a, 0xc87aff, 0xffe08a], bush: [0xe06a8a, 0x9a6ac8], tuft: [0x2faa8a, 0x3aca9a], nFlowers: 1300, nTufts: 2200, nBushes: 150 } },
  M: { c: LAND_M_CENTER, r: 320, h: WM.heightM, minH: -1.2, zones: WM, p: { flowers: [0x9a9aa8], bush: [0x8a8a98], tuft: [0x9a9aa8], nFlowers: 0, nTufts: 0, nBushes: 0 } },
  N: { c: LAND_N_CENTER, r: 320, h: WN.heightN, minH: -1.2, zones: WN, p: { flowers: [0xcfe8ff, 0xffffff], bush: [0x2a5a4a, 0x3a6a5a], tuft: [0xe8f4ff, 0xd0e4f4], nFlowers: 300, nTufts: 1400, nBushes: 80 } },
  O: { c: LAND_O_CENTER, r: 320, h: WO.heightO, minH: -1.2, zones: WO, p: { flowers: [0xff8a2a, 0xe03a2a, 0xffd23a], bush: [0x8a5a2a, 0xc86a2a], tuft: [0xb8a040, 0x9a8a38], nFlowers: 1200, nTufts: 2400, nBushes: 160 } },
  Q: { c: LAND_Q_CENTER, r: 320, h: WQ.heightQ, minH: -1.2, zones: WQ, p: { flowers: [0xff7a3a, 0xffd23a], bush: [0x8a9a4a, 0x7a8a3a], tuft: [0xd8b860, 0xc8a850], nFlowers: 200, nTufts: 1100, nBushes: 80 } },
  R: { c: LAND_R_CENTER, r: 320, h: WR.heightR, minH: -1.2, zones: WR, p: { flowers: [0xff5ac8, 0xffe03a, 0xff7a2a], bush: [0x1f7a2f, 0x2f8a3f], tuft: [0x2faa3a, 0x1f8a30], nFlowers: 1500, nTufts: 3000, nBushes: 300 } },
  S: { c: LAND_S_CENTER, r: 320, h: WS.heightS, minH: -1.2, zones: WS, p: { flowers: [0xffd23a, 0xff9a3a], bush: [0x7a8a3a, 0x8a9a4a], tuft: [0xd8b858, 0xc8a848], nFlowers: 500, nTufts: 3000, nBushes: 120 } },
  T: { c: LAND_T_CENTER, r: 320, h: WT.heightT, minH: -1.2, zones: WT, p: { flowers: [0xff5a5a, 0x5a8aff, 0xffd23a, 0x5aca6a], bush: [0xff9ac8, 0x9ac8ff], tuft: [0xa8e8a8, 0x98d898], nFlowers: 1500, nTufts: 1800, nBushes: 100 } },
  U: { c: LAND_U_CENTER, r: 320, h: WU.heightU, minH: -1.2, zones: WU, p: { flowers: [0xff4a8a, 0x4acaff, 0xc86aff], bush: [0x6a5a4a], tuft: [0x7a6a5a], nFlowers: 600, nTufts: 0, nBushes: 0 } },
  V: { c: LAND_V_CENTER, r: 320, h: WV.heightV, minH: -1.2, zones: WV, p: { flowers: [0xffffff, 0xb08aff, 0xffd23a], bush: [0x3a6a3a, 0x2a5a30], tuft: [0x5a8a4a, 0x4a7a40], nFlowers: 800, nTufts: 2400, nBushes: 140 } },
  W: { c: LAND_W_CENTER, r: 320, h: WW.heightW, minH: -1.2, zones: WW, p: { flowers: [0xc88aff, 0x8af0ff, 0xff8ae0], bush: [0x4a2a7a, 0x5a3a8a], tuft: [0x6a4aaa, 0x5a3a9a], nFlowers: 1500, nTufts: 2000, nBushes: 150 } },
  X: { c: LAND_X_CENTER, r: 320, h: WX.heightX, minH: -1.2, zones: WX, p: { flowers: [0x7affb0, 0x7ae0ff, 0xff7af0], bush: [0x1a8a6a, 0x2a9a7a], tuft: [0x2aca8a, 0x1aaa7a], nFlowers: 900, nTufts: 1600, nBushes: 100 } },
  Y: { c: LAND_Y_CENTER, r: 320, h: WY.heightY, minH: -1.2, zones: WY, p: { flowers: [0xffffff, 0xaad8ff], bush: [0x3a5a4a, 0x4a6a5a], tuft: [0xe0ecf4, 0xc8d8e4], nFlowers: 300, nTufts: 1400, nBushes: 80 } },
};


/** Small themed things lying around (stones, stumps, logs, mushrooms): counts and colours per land. About 20 triangles each. */
const PROPS: Record<DetailLand, { rock: [number, number[]]; stump: [number, number]; log: [number, number]; mush: [number, number[]] }> = {
  A: { rock: [500, [0x8a8e98, 0x9a9ea8, 0x7a7e88]], stump: [120, 0x8a6a42], log: [100, 0x7a5a38], mush: [160, [0xe03a3a, 0xf0b040]] },
  B: { rock: [40, [0x9a8a6a, 0xaa9a7a]], stump: [0, 0x7a5a3a], log: [0, 0x6a4a2a], mush: [0, [0xc8a060]] },   // Land B is near the triangle limit
  C: { rock: [450, [0xc8b89a, 0xb8a888, 0xd8c8aa]], stump: [60, 0x8a6a42], log: [60, 0x7a5a38], mush: [60, [0xe8d8b0]] },
  D: { rock: [550, [0x6a7a6a, 0x5a6a5a, 0x7a8a7a]], stump: [150, 0x5a4a32], log: [140, 0x4a3a28], mush: [200, [0xa070d0, 0xe0e0f0]] },
  E: { rock: [350, [0xd8c8a0, 0xc8b890]], stump: [60, 0x8a6a42], log: [80, 0x9a8a62], mush: [60, [0xff7aa0, 0xffd06a]] },
  F: { rock: [500, [0xb89a6a, 0xa8895a, 0xc8aa7a]], stump: [80, 0x7a5a38], log: [90, 0x6a4a2a], mush: [60, [0xd8a040]] },
  G: { rock: [550, [0x6a8a9a, 0x5a7a8a, 0x7a9aaa]], stump: [100, 0x4a5a6a], log: [100, 0x3a4a5a], mush: [200, [0x7affd0, 0xc88aff]] },
  J: { rock: [450, [0x8a8a90, 0x7a7a82]], stump: [120, 0x6a4a32], log: [90, 0x5a3a28], mush: [140, [0xff8ab0, 0xffffff]] },
  P: { rock: [400, [0xb8a88a, 0xa89878]], stump: [60, 0x7a5a38], log: [120, 0x8a7a5a], mush: [60, [0xff8a2a, 0xffd23a]] },
  H: { rock: [300, [0x4a4a52, 0x5a5a62]], stump: [60, 0x8a6a42], log: [80, 0x7a5a38], mush: [60, [0xff7aa0, 0xffd06a]] },
  I: { rock: [450, [0x7a756a, 0x8a857a]], stump: [160, 0x4a3a2a], log: [140, 0x3a2a1a], mush: [30, [0xc8b090]] },
  K: { rock: [300, [0x8a8e98, 0x9a9ea8]], stump: [90, 0x8a6a42], log: [70, 0x7a5a38], mush: [120, [0xe03a3a, 0xf0b040]] },
  L: { rock: [400, [0xd8c8a0, 0xb8a890]], stump: [0, 0x000000], log: [0, 0x000000], mush: [120, [0xff9ac0, 0x9ae0ff]] },
  M: { rock: [1100, [0x9a9aa8, 0xb0b0bc, 0x8a8a98]], stump: [150, 0x7a7a88], log: [0, 0x000000], mush: [0, [0x000000]] },
  N: { rock: [350, [0xb8c4d0, 0xa0acb8]], stump: [60, 0x6a5040], log: [50, 0x5a4030], mush: [0, [0x000000]] },
  O: { rock: [250, [0x8a8078, 0x9a9088]], stump: [120, 0x7a5030], log: [100, 0x6a4028], mush: [180, [0xc87a3a, 0xe8c090]] },
  Q: { rock: [700, [0xc8a878, 0xd8b888, 0xb89868]], stump: [30, 0x8a6a42], log: [40, 0x9a7a52], mush: [0, [0x000000]] },
  R: { rock: [200, [0x5a6a5a, 0x6a7a6a]], stump: [90, 0x5a4a32], log: [130, 0x4a3a28], mush: [220, [0xff4a4a, 0xffe0a0, 0xff9a3a]] },
  S: { rock: [350, [0xb8a080, 0xa89070]], stump: [60, 0x8a6a42], log: [60, 0x9a7a52], mush: [0, [0x000000]] },
  T: { rock: [300, [0xe8d0f0, 0xd0e8f8, 0xf8e8b0]], stump: [60, 0xe8c890], log: [40, 0xd8a860], mush: [100, [0xff5a5a, 0x5a8aff]] },
  U: { rock: [900, [0x6a5a4a, 0x7a6a5a, 0x5a4a3a]], stump: [60, 0x5a4030], log: [50, 0x4a3020], mush: [300, [0x7affd0, 0xff8aff, 0x8ac8ff]] },
  V: { rock: [450, [0x7a808a, 0x8a909a]], stump: [110, 0x6a5038], log: [100, 0x5a4028], mush: [60, [0xc87a3a]] },
  W: { rock: [250, [0x6a5a8a, 0x7a6a9a]], stump: [70, 0x4a3a5a], log: [60, 0x3a2a4a], mush: [350, [0xff6aff, 0x6affff, 0xffd06a]] },
  X: { rock: [350, [0x4a6a6a, 0x5a7a7a]], stump: [40, 0x3a5a5a], log: [0, 0x000000], mush: [250, [0xa0ff7a, 0x7affff]] },
  Y: { rock: [650, [0xb0b8c4, 0x9098a4, 0xc0c8d0]], stump: [60, 0x6a5040], log: [50, 0x5a4030], mush: [0, [0x000000]] },
};

/** A flat-shaded template (positions, normals) of one small thing, to be copied many times into big merged meshes. */
function template(g: THREE.BufferGeometry) {
  const n = g.index ? g.toNonIndexed() : g;
  return { pos: n.getAttribute('position').array as Float32Array, nor: n.getAttribute('normal').array as Float32Array };
}

export function addLandDetail(group: THREE.Group, land: DetailLand) {
  const { c, r, h, minH, p, zones } = SPEC[land];
  // keep the little things out of lakes, squares and other special spots (every {x, z, r} the land exports)
  const keep = Object.values(zones ?? {}).filter((v): v is { x: number; z: number; r: number } => !!v && typeof v.x === 'number' && typeof v.r === 'number');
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
      if (y < minH || y > 22 || overlaps(x, z, body) || keep.some((k) => Math.hypot(x - k.x, z - k.z) < k.r + 2)) continue;
      each(x, y, z, rng.next()); done++;
    }
  };
  const pick = (list: number[]) => list[Math.floor(rng.next() * list.length)];
  scatter(p.nFlowers, 0.8, (x, y, z, k) => { const s = 0.9 + k * 0.4; put(stem, x, y, z, s, k * 6.28, 0x3a8a3a); put(bloom, x, y, z, s, k * 6.28, pick(p.flowers)); });
  scatter(p.nTufts, 0.6, (x, y, z, k) => put(tuft, x, y, z, 1.1 + k * 0.9, k * 6.28, pick(p.tuft)));
  scatter(p.nBushes, 1.4, (x, y, z, k) => put(bush, x, y, z, 0.8 + k * 0.7, k * 6.28, pick(p.bush)));
  const rockT = template(new THREE.IcosahedronGeometry(0.5, 0).scale(1.2, 0.7, 1).translate(0, 0.2, 0));
  const stumpT = template(new THREE.CylinderGeometry(0.4, 0.5, 0.6, 6).translate(0, 0.3, 0));
  const logT = template(new THREE.CylinderGeometry(0.22, 0.22, 2.2, 6).rotateZ(Math.PI / 2).translate(0, 0.22, 0));
  const mushT = template(mergeGeometries([new THREE.CylinderGeometry(0.06, 0.08, 0.4, 4).translate(0, 0.2, 0), new THREE.ConeGeometry(0.3, 0.28, 6).translate(0, 0.52, 0)])!);
  const pr = PROPS[land];
  scatter(pr.rock[0], 1.0, (x, y, z, k) => put(rockT, x, y - 0.05, z, 0.6 + k * k * 2.2, k * 6.28, pick(pr.rock[1])));
  scatter(pr.stump[0], 1.2, (x, y, z, k) => put(stumpT, x, y, z, 0.8 + k * 0.8, k * 6.28, pr.stump[1]));
  scatter(pr.log[0], 1.6, (x, y, z, k) => put(logT, x, y, z, 0.8 + k * 0.7, k * 6.28, pr.log[1]));
  scatter(pr.mush[0], 0.6, (x, y, z, k) => put(mushT, x, y, z, 0.9 + k * 0.9, k * 6.28, pick(pr.mush[1])));
  const mat = new THREE.MeshToonMaterial({ vertexColors: true });
  cells.forEach((cell) => {                                                                       // one mesh per 100 m square, so the far ones are skipped
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(cell.pos), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(cell.nor), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(cell.col), 3));
    g.computeBoundingSphere();
    const m = new THREE.Mesh(g, mat); m.userData.keep = true; group.add(m);
  });
}

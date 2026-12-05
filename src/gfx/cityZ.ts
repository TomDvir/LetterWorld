import * as THREE from 'three';
import { addCollider, removeColliders } from '../world/colliders';
import { CITY_HALL, CONTROL_ROOM, FACTORIES, PARK, STATION, TOWER, TOWER_PLAZA, heightAt } from '../world/terrain';
import { GATE_Z, LAND_Z_CENTER as C } from '../world/lands';
import { Rng } from '../core/rng';
import { railSignals } from './railSignals';
import { mergeStatic } from './mergeStatic';
import { SIDE } from '../world/sidePlaces';
import {
  CAR_LANES, FOUNTAIN, GANTRY_X, HALL_BUILDING, PITCH, ROBOT_LAB, SIDEWALK, WINDOW_TINTS, Z_MART,
  cityBlocks, factoryButton, factoryFront,
} from '../world/cityZ';
import { matZ } from './landZ';

const TILE = 4;   // one window floor is 4 m
const neonCache = new Map<number, THREE.MeshBasicMaterial>();
const neon = (c: number) => { let m = neonCache.get(c); if (!m) { m = new THREE.MeshBasicMaterial({ color: c }); neonCache.set(c, m); } return m; };

let winTex: THREE.CanvasTexture | null = null;
function windowTexture(): THREE.CanvasTexture {
  if (winTex) return winTex;
  const cv = document.createElement('canvas'); cv.width = cv.height = 128;
  const g = cv.getContext('2d')!;
  g.fillStyle = '#d3dae3'; g.fillRect(0, 0, 128, 128);
  g.fillStyle = '#2d4a6b'; g.fillRect(14, 20, 100, 88);
  g.fillStyle = '#5f8fbd'; g.beginPath(); g.moveTo(14, 20); g.lineTo(64, 20); g.lineTo(14, 80); g.fill();
  g.fillStyle = '#d3dae3'; g.fillRect(62, 20, 4, 88);
  winTex = new THREE.CanvasTexture(cv);
  winTex.wrapS = winTex.wrapT = THREE.RepeatWrapping; winTex.colorSpace = THREE.SRGBColorSpace; winTex.anisotropy = 4;
  return winTex;
}
const winMats = new Map<number, THREE.MeshToonMaterial>();
const winMat = (tint: number) => { let m = winMats.get(tint); if (!m) { m = new THREE.MeshToonMaterial({ map: windowTexture(), color: tint }); winMats.set(tint, m); } return m; };

/** A box with windows: the picture repeats once per 4 m so tall towers get many floors. */
function windowBox(w: number, h: number, d: number, tint: number): THREE.Mesh {
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.getAttribute('uv');
  const fw = [d, d, w, w, w, w], fh = [h, h, d, d, h, h];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * fw[f] / TILE, uv.getY(i) * fh[f] / TILE); }
  return new THREE.Mesh(g, winMat(tint));
}
function windowCylinder(r: number, h: number, tint: number): THREE.Mesh {
  const g = new THREE.CylinderGeometry(r, r, h, 20, 1, false);
  const uv = g.getAttribute('uv'), torso = 21 * 2;
  for (let i = 0; i < torso; i++) uv.setXY(i, uv.getX(i) * (2 * Math.PI * r) / TILE, uv.getY(i) * h / TILE);
  return new THREE.Mesh(g, winMat(tint));
}

const at = <T extends THREE.Object3D>(o: T, parent: THREE.Object3D, x: number, y: number, z: number, ry = 0): T => { o.position.set(x, y, z); o.rotation.y = ry; parent.add(o); return o; };
const box = (w: number, h: number, d: number, mat: THREE.Material, parent: THREE.Object3D, x: number, y: number, z: number, ry = 0) => at(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat), parent, x, y, z, ry);
const cyl = (rt: number, rb: number, h: number, mat: THREE.Material, parent: THREE.Object3D, x: number, y: number, z: number, seg = 10) => at(new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat), parent, x, y, z);
const flat = (w: number, d: number, mat: THREE.Material, parent: THREE.Object3D, x: number, z: number, y = 0.05, ry = 0) => at(new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), mat), parent, x, y, z, ry);

/** A flat picture with words (kept as its own mesh so it is not merged away). `front` faces +z. */
function sign(parent: THREE.Object3D, lines: string[], w: number, h: number, x: number, y: number, z: number, bg = '#f4f7fb', fg = '#1f2a3a', accent = '#2f9bdc', ry = 0) {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = Math.round(512 * h / w);
  const g = cv.getContext('2d')!;
  g.fillStyle = bg; g.fillRect(0, 0, cv.width, cv.height);
  g.strokeStyle = accent; g.lineWidth = 12; g.strokeRect(6, 6, cv.width - 12, cv.height - 12);
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
  const fs = Math.min(110, (cv.height - 30) / lines.length * 0.85);
  g.font = `900 ${fs}px "Lilita One", system-ui, sans-serif`;
  lines.forEach((t, i) => g.fillText(t, cv.width / 2, cv.height * (i + 0.5) / lines.length));
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv) }));
  m.userData.keep = true;
  return at(m, parent, x, y, z, ry);
}

/** Round obstacles around the edge of a (turned) rectangle, so the hero walks around buildings. */
function rectBody(cx: number, cz: number, w: number, d: number, rot = 0, r = 2.4) {
  const hx = w / 2 - r * 0.6, hz = d / 2 - r * 0.6, step = r * 1.5;
  const nx = Math.max(1, Math.ceil(2 * hx / step)), nz = Math.max(1, Math.ceil(2 * hz / step));
  const pts: [number, number][] = [];
  for (let i = 0; i <= nx; i++) { const lx = -hx + 2 * hx * i / nx; pts.push([lx, -hz], [lx, hz]); }
  for (let j = 1; j < nz; j++) { const lz = -hz + 2 * hz * j / nz; pts.push([-hx, lz], [hx, lz]); }
  const cs = Math.cos(rot), sn = Math.sin(rot);
  for (const [lx, lz] of pts) addCollider(cx + lx * cs + lz * sn, cz - lx * sn + lz * cs, r);
}
const facing = (from: { x: number; z: number }, to: { x: number; z: number }) => Math.atan2(to.x - from.x, to.z - from.z);

const vcMat = new THREE.MeshToonMaterial({ vertexColors: true }), vcNeon = new THREE.MeshBasicMaterial({ vertexColors: true });
/**
 * Gives every plain-coloured mesh under `root` its colour as a vertex colour and one of two shared materials
 * (lit, or glowing). Then everything plain merges into two draw calls however many colours it had.
 * Meshes with a picture (windows, signs) and meshes marked `keep` are left alone.
 */
export function paintVertexColors(root: THREE.Object3D) {
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || m.userData.keep || (m.material as THREE.MeshToonMaterial).map) return;
    const src = m.material as THREE.MeshToonMaterial, c = src.color;
    if (!c || (src as THREE.Material).transparent) return;
    const n = m.geometry.getAttribute('position').count, arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; }
    m.geometry.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    m.material = src instanceof THREE.MeshBasicMaterial ? vcNeon : vcMat;
  });
}

export interface CityZ {
  /** The skyscraper blocks, one group per 200 m square (merged separately so drawing can skip the far ones). */
  chunks: THREE.Group[];
  /** The train in the station: it can be moved along the track (x offset in metres), made solid or not, and the three emergency buttons turned green. */
  train: { getX: () => number; setX: (dx: number) => void; setSolid: (on: boolean) => void; idle: number; crashAt: number; setButton: (i: number, on: boolean) => void };
  /** Where the driving cars are right now (two circles each), so the hero cannot walk through them. */
  carCircles: () => { x: number; z: number; r: number }[];
  update: (t: number) => void;
  setFactoryRebooted: (i: number, done: boolean) => void;
  setControlRoomOpen: (open: boolean) => void;
  counts: { buildings: number; cars: number; trees: number; lamps: number };
}

/** The whole modern city. Static parts go into `fixed` (merged later); moving parts are added to `group`. */
export function buildCity(group: THREE.Group, fixed: THREE.Group): CityZ {
  const rng = new Rng(777);
  const steel = matZ(0x59616d), dark = matZ(0x2e3744), glass = matZ(0x2e4a6b), white = matZ(0xf2f4f7), concrete = matZ(0xcfd3d8);
  const walk = matZ(0xc9ced4);
  const blocks = cityBlocks();
  let buildings = 0, trees = 0, lamps = 0;
  const chunkMap = new Map<string, THREE.Group>();
  const ck = (x: number, z: number) => { const k = Math.floor(x / 200) + ',' + Math.floor(z / 200); let g = chunkMap.get(k); if (!g) { g = new THREE.Group(); chunkMap.set(k, g); } return g; };

  // ---------- streets: dashed lines, sidewalks, lamps, skyscrapers ----------
  const lineMat = matZ(0xf2c230);
  const inPlaza = (x: number, z: number) => [CITY_HALL, TOWER_PLAZA, ...FACTORIES, PARK, STATION].some((f) => Math.hypot(x - f.x, z - f.z) < f.r + 3);
  for (let k = -8; k <= 8; k++) for (let a = -300; a <= 300; a += 8) {
    for (const [x, z, ry] of [[C.x + k * PITCH, C.z + a, 0], [C.x + a, C.z + k * PITCH, Math.PI / 2]] as [number, number, number][]) {
      if (Math.hypot(x - C.x, z - C.z) > 308 || inPlaza(x, z)) continue;
      flat(0.35, 3.4, lineMat, ck(x, z), x, z, 0.12, ry);
    }
  }
  const lampM = matZ(0x59616d), lampL = neon(0xfff2b0);
  for (const b of blocks) {
    const fixed = ck(b.x, b.z);   // the blocks are built in chunks, so far chunks are not drawn
    flat(SIDEWALK, SIDEWALK, walk, fixed, b.x, b.z, 0.08);
    let top = b.h;
    if (b.kind === 'round') {
      const r = b.w / 2;
      at(windowCylinder(r, b.h, b.tint), fixed, b.x, b.h / 2, b.z);
      cyl(r + 0.5, r + 0.5, 0.8, steel, fixed, b.x, b.h + 0.4, b.z, 20);
      if (b.neon) cyl(r + 0.4, r + 0.4, 0.5, neon(b.neon), fixed, b.x, b.h - 2.4, b.z, 20);
      addCollider(b.x, b.z, r + 0.6); addCollider(b.x + r * 0.7, b.z, r * 0.45); addCollider(b.x - r * 0.7, b.z, r * 0.45); addCollider(b.x, b.z + r * 0.7, r * 0.45); addCollider(b.x, b.z - r * 0.7, r * 0.45);
    } else {
      const h1 = b.kind === 'tier' ? b.h * 0.6 : b.h;
      at(windowBox(b.w, h1, b.d, b.tint), fixed, b.x, h1 / 2, b.z);
      box(b.w + 0.7, 0.8, b.d + 0.7, steel, fixed, b.x, h1 + 0.4, b.z);
      if (b.neon) box(b.w + 0.5, 0.5, b.d + 0.5, neon(b.neon), fixed, b.x, h1 - 2.4, b.z);
      rectBody(b.x, b.z, b.w + 0.8, b.d + 0.8, 0, 2.6);
      top = h1 + 0.8;
      if (b.kind === 'tier') {
        const w2 = b.w * 0.62, d2 = b.d * 0.62, h2 = b.h - h1;
        at(windowBox(w2, h2, d2, b.tint), fixed, b.x, top + h2 / 2, b.z);
        box(w2 + 0.6, 0.7, d2 + 0.6, steel, fixed, b.x, top + h2 + 0.35, b.z);
        if (b.neon) box(w2 + 0.4, 0.45, d2 + 0.4, neon(b.neon), fixed, b.x, top + h2 - 2, b.z);
        top += h2 + 0.7;
      }
    }
    if (b.kind === 'round') top = b.h + 0.8;
    box(3, 1.4, 3, dark, fixed, b.x + 3, top + 0.7, b.z - 3);          // a roof machine
    if (b.antenna) { cyl(0.18, 0.28, 12, steel, fixed, b.x - 2, top + 6, b.z + 2, 6); box(0.5, 0.5, 0.5, neon(0xff3b3b), fixed, b.x - 2, top + 12.2, b.z + 2); }
    // a street lamp on the corner of the sidewalk
    const lx = b.x + SIDEWALK / 2 - 1, lz = b.z + SIDEWALK / 2 - 1;
    cyl(0.14, 0.18, 6.5, lampM, fixed, lx, 3.25, lz, 6); box(1.4, 0.3, 0.5, lampL, fixed, lx - 0.6, 6.5, lz);
    addCollider(lx, lz, 0.35);
    lamps++; buildings++;
  }

  for (const g of chunkMap.values()) paintVertexColors(g);   // the plain parts of the blocks share two colour-by-vertex materials

  // ---------- City Hall plaza ----------
  {
    const H = HALL_BUILDING, hg = new THREE.Group(); hg.position.set(H.x, 0, H.z); fixed.add(hg);
    at(windowBox(H.w, H.h, H.d, 0xe8f1fb), hg, 0, H.h / 2, 0);
    box(H.w + 1, 1, H.d + 1, white, hg, 0, H.h + 0.5, 0);
    box(H.w + 0.2, 1.2, H.d + 0.2, matZ(0x2f9bdc), hg, 0, 4, 0);                      // blue band
    box(26, 1, 8, white, hg, 0, 9, H.d / 2 + 3.5);                                     // portico roof
    for (const x of [-10, -3.3, 3.3, 10]) cyl(0.8, 0.9, 9, white, hg, x, 4.5, H.d / 2 + 6.5, 12);
    box(28, 0.6, 5, concrete, hg, 0, 0.3, H.d / 2 + 8.5); box(24, 0.6, 3, white, hg, 0, 0.9, H.d / 2 + 8.2);
    box(9, 16, 9, matZ(0xe8f1fb), hg, 0, H.h + 8, -2);                                // clock tower
    box(9.6, 1, 9.6, steel, hg, 0, H.h + 16.5, -2);
    const roof = cyl(0, 6.8, 7, matZ(0x2f9bdc), hg, 0, H.h + 20.5, -2, 4); roof.rotation.y = Math.PI / 4;
    const clock = new THREE.Mesh(new THREE.CircleGeometry(3.2, 24), new THREE.MeshBasicMaterial({ map: (() => {
      const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d')!;
      g.fillStyle = '#fff'; g.beginPath(); g.arc(64, 64, 62, 0, 7); g.fill(); g.strokeStyle = '#1f2a3a'; g.lineWidth = 6; g.stroke();
      g.lineWidth = 7; g.beginPath(); g.moveTo(64, 64); g.lineTo(64, 24); g.moveTo(64, 64); g.lineTo(92, 74); g.stroke();
      return new THREE.CanvasTexture(cv);
    })() }));
    clock.userData.keep = true; at(clock, hg, 0, H.h + 9, 2.6);
    sign(hg, ['CITY HALL'], 16, 2.8, 0, 11.6, H.d / 2 + 0.3);
    for (const sx of [-1, 1]) {                                                       // flag poles
      cyl(0.15, 0.2, 15, steel, hg, sx * 25, 7.5, 24, 6);
      box(0.1, 2.4, 3.6, sx < 0 ? matZ(0x2f9bdc) : matZ(0xe8453c), hg, sx * 25, 13.6, 25.9);
    }
    rectBody(H.x, H.z, H.w + 1, H.d + 1, 0, 2.8);
    // fountain
    const f = new THREE.Group(); f.position.set(FOUNTAIN.x, 0, FOUNTAIN.z); fixed.add(f);
    cyl(4.6, 4.8, 0.9, concrete, f, 0, 0.45, 0, 24); cyl(4, 4, 0.2, matZ(0x4fb3e8), f, 0, 0.85, 0, 24);
    cyl(0.5, 0.7, 2.2, concrete, f, 0, 1.6, 0, 10); cyl(1.6, 0.4, 0.5, concrete, f, 0, 2.5, 0, 12);
    at(new THREE.Mesh(new THREE.ConeGeometry(0.35, 2.2, 8), matZ(0x9fdcf7)), f, 0, 3.6, 0);
    addCollider(FOUNTAIN.x, FOUNTAIN.z, 4.8);
    // benches and lamps on the plaza
    for (const [bx, bz, ry] of [[-22, 14, 0], [22, 14, 0], [-14, 52, Math.PI], [14, 52, Math.PI]] as number[][]) {
      const bg = new THREE.Group(); bg.position.set(C.x + bx, 0, C.z + bz); bg.rotation.y = ry; fixed.add(bg);
      box(3.2, 0.25, 0.9, matZ(0x9a6b3f), bg, 0, 0.7, 0); box(3.2, 0.7, 0.2, matZ(0x9a6b3f), bg, 0, 1.2, -0.45);
      box(0.2, 0.7, 0.8, steel, bg, -1.3, 0.35, 0); box(0.2, 0.7, 0.8, steel, bg, 1.3, 0.35, 0);
      addCollider(C.x + bx, C.z + bz, 1.3);
    }
    // two shops on the plaza
    const shop = (pos: { x: number; z: number }, body: number, trim: number, lines: string[], dome: boolean) => {
      const g = new THREE.Group(); g.position.set(pos.x, 0, pos.z); g.rotation.y = facing(pos, { x: C.x, z: C.z + 9 }); fixed.add(g);
      box(18, 7, 11, matZ(body), g, 0, 3.5, 0); box(18.6, 0.6, 11.6, matZ(trim), g, 0, 7.2, 0);
      box(13, 3.2, 0.3, glass, g, 0, 3.4, 5.55); box(3, 4.6, 0.3, matZ(0xfff2b0), g, 5.6, 2.3, 5.6);
      for (let i = 0; i < 6; i++) box(3, 0.4, 3.4, i % 2 ? white : matZ(trim), g, -7.5 + i * 3, 5.2, 7.2);   // striped awning
      sign(g, lines, 11, 2.2, 0, 8.6, 5.8, '#ffffff', '#1f2a3a', '#' + trim.toString(16).padStart(6, '0'));
      if (dome) { at(new THREE.Mesh(new THREE.SphereGeometry(3.6, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), matZ(0x9fe3f0)), g, 0, 7.5, -1); cyl(0.1, 0.12, 4, steel, g, 4, 9.6, -3, 6); }
      else { box(1.6, 3, 1.6, matZ(0x33b36b), g, -6, 9, -2); }
      rectBody(pos.x, pos.z, 18, 11, g.rotation.y, 2.4);
    };
    shop(Z_MART, 0x33b36b, 0x1e8a4c, ['Z-Mart'], false);
    shop(ROBOT_LAB, 0xeaf6fa, 0x1fa6c4, ['Robot Lab'], true);
    // the welcome arch over the main street, just inside the gate
    const ga = new THREE.Group(); ga.position.set(GANTRY_X, 0, GATE_Z.z); ga.rotation.y = Math.PI / 2; fixed.add(ga);
    for (const sx of [-6.8, 6.8]) { cyl(0.45, 0.55, 9, steel, ga, sx, 4.5, 0, 8); addCollider(GANTRY_X, GATE_Z.z + sx, 0.6); }
    box(15, 1.6, 0.8, steel, ga, 0, 9.4, 0);
    sign(ga, ['Welcome to the', 'Land of Z!'], 11, 3.6, 0, 9.4, -0.5, '#e8f1fa', '#1f2a3a', '#2f9bdc', Math.PI);   // faces west, toward the gate
    for (const [cx, cz] of [[-5, -6], [-5, 6], [10, -4], [10, 4]]) { const c = at(new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.1, 8), matZ(0xff7a1a)), fixed, GATE_Z.x + 30 + cx, 0.55, GATE_Z.z + cz); c.name = 'cone'; addCollider(GATE_Z.x + 30 + cx, GATE_Z.z + cz, 0.5); }
  }

  // ---------- Central Tower and its plaza ----------
  {
    const T = TOWER, g = new THREE.Group(); g.position.set(T.x, 0, T.z); fixed.add(g);
    const profile = [[15, 0], [12, 4], [8.5, 20], [6.2, 55], [5, 100], [4.4, 128]].map(([r, y]) => new THREE.Vector2(r, y));
    at(new THREE.Mesh(new THREE.LatheGeometry(profile, 24), matZ(0xdfe6ee)), g, 0, 0, 0);
    for (const y of [30, 60, 90, 118]) at(new THREE.Mesh(new THREE.TorusGeometry(7.4 - y * 0.02, 0.45, 6, 28).rotateX(Math.PI / 2), neon(0x2fb4ff)), g, 0, y, 0);
    cyl(12, 5, 5, steel, g, 0, 131, 0, 24);                                               // observation deck
    cyl(12.4, 12.4, 3.5, glass, g, 0, 135, 0, 24);
    cyl(13, 13, 0.8, steel, g, 0, 137.5, 0, 24);
    cyl(0, 6.5, 6, matZ(0x2f9bdc), g, 0, 141, 0, 24);
    cyl(0.25, 0.5, 38, steel, g, 0, 160, 0, 6); box(0.8, 0.8, 0.8, neon(0xff3b3b), g, 0, 179.5, 0);
    const z = sign(g, ['Z'], 16, 16, 0, 133.5, 13.2, 'rgba(0,0,0,0)', '#ffffff', '#2f9bdc'); z.rotation.y = 0;
    addCollider(T.x, T.z, 12.5);
    for (let a = 0; a < 12; a++) {                                                        // bollards round the plaza
      const an = a / 12 * Math.PI * 2;
      cyl(0.3, 0.3, 1.1, matZ(0xf2c230), fixed, T.x + Math.cos(an) * 40, 0.55, T.z + Math.sin(an) * 40, 8);
    }
    for (const [r1, r2, c] of [[19, 21, 0x7d8794], [31, 32.4, 0xe8edf2]] as number[][]) at(new THREE.Mesh(new THREE.RingGeometry(r1, r2, 56).rotateX(-Math.PI / 2), matZ(c)), fixed, TOWER_PLAZA.x, 0.07, TOWER_PLAZA.z);
  }

  // ---------- Control Room (locked until three factories are rebooted) ----------
  const doorMat = new THREE.MeshBasicMaterial({ color: 0xff3b3b });
  {
    const g = new THREE.Group(); g.position.set(CONTROL_ROOM.x, 0, CONTROL_ROOM.z); fixed.add(g);
    box(16, 9, 12, matZ(0x39475c), g, 0, 4.5, 0); box(16.6, 0.7, 12.6, steel, g, 0, 9.3, 0);
    box(12, 2.6, 0.3, glass, g, 0, 6, 6.1);
    const door = new THREE.Mesh(new THREE.BoxGeometry(3.2, 4.2, 0.3), doorMat); door.userData.keep = true; at(door, g, 0, 2.1, 6.2);
    sign(g, ['Control Room'], 11, 2.2, 0, 10.8, 6.4, '#1f2a3a', '#ffffff', '#ff3b3b');
    cyl(0.3, 0.3, 4, steel, g, 4, 11.5, -2, 6);
    at(new THREE.Mesh(new THREE.SphereGeometry(3, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), white), g, 4, 13.5, -2).rotation.x = -0.9;
    box(0.4, 7, 0.4, steel, g, -5, 12.5, -3);
    rectBody(CONTROL_ROOM.x, CONTROL_ROOM.z, 16.6, 12.6, 0, 2.4);
  }

  // ---------- three factories ----------
  const accents = [0xe8453c, 0x2fb36a, 0xff9a1f];
  const chimneys: { x: number; y: number; z: number; f: number }[] = [];
  const buttonMats: THREE.MeshToonMaterial[] = [];
  FACTORIES.forEach((fp, i) => {
    const n = factoryFront(i), rot = Math.atan2(n.x, n.z);
    const cx = fp.x - n.x * 8, cz = fp.z - n.z * 8;
    const g = new THREE.Group(); g.position.set(cx, heightAt(cx, cz), cz); g.rotation.y = rot; fixed.add(g);
    const acc = matZ(accents[i]);
    box(26, 15, 18, matZ(0xaeb6c0), g, 0, 5.5, 0); box(26.4, 2, 18.4, acc, g, 0, 1.2, 0);
    box(22, 2.2, 0.3, glass, g, 0, 8.5, 9.1); box(8, 6.4, 0.3, matZ(0x3d4650), g, 3, 3.2, 9.1);
    for (let k = 0; k < 4; k++) { const s = box(6, 0.4, 18.6, matZ(0x8a929d), g, -9 + k * 6, 14.2, 0); s.rotation.z = -0.4; }
    sign(g, ['FACTORY ' + (i + 1)], 11, 2.4, -5, 11.6, 9.25, '#ffffff', '#1f2a3a', '#' + accents[i].toString(16).padStart(6, '0'));
    const cs = Math.cos(rot), sn = Math.sin(rot);
    const w2 = (lx: number, lz: number) => ({ x: cx + lx * cs + lz * sn, z: cz - lx * sn + lz * cs });
    for (const [lx, lz] of [[-10, -4], [-5, -4]]) {
      for (let s = 0; s < 5; s++) cyl(1.5 - s * 0.05, 1.6 - s * 0.05, 5, s % 2 ? white : matZ(0xd9433b), g, lx, 15 + s * 5 + 2.5, lz, 12);
      const w = w2(lx, lz); addCollider(w.x, w.z, 1.8);
      chimneys.push({ x: w.x, y: heightAt(cx, cz) + 41, z: w.z, f: i });
    }
    for (const lz of [-3, 4]) { cyl(3, 3, 7, matZ(0xb9c3cf), g, 17, 3.5, lz, 14); const w = w2(17, lz); addCollider(w.x, w.z, 3.2); }
    for (const [lx, lz] of [[-16, 6], [-16, 9], [-14, 7.5]]) { box(2.2, 2.2, 2.2, matZ(0xb88a52), g, lx, 1.1, lz + 4); const w = w2(lx, lz + 4); addCollider(w.x, w.z, 1.3); }
    cyl(0.9, 1.1, 1.4, steel, g, 17, 0.7, 14, 10);                                       // robot arm
    box(0.7, 6, 0.7, matZ(0xe8b923), g, 17, 4.4, 14).rotation.z = 0.35; box(0.6, 4.5, 0.6, matZ(0xe8b923), g, 18.8, 8.2, 14).rotation.z = -1.0;
    { const w = w2(17, 14); addCollider(w.x, w.z, 1.3); }
    rectBody(cx, cz, 26.6, 18.4, rot, 2.6);
    for (const [lx, lz, len] of [[-13, 18, 7]]) { box(len, 0.7, 1.8, dark, g, lx, 0.35, lz); for (let k = 0; k < 3; k++) box(1, 0.8, 1, matZ(0xb88a52), g, lx - 2 + k * 2, 1.1, lz); }
    // the big reset button in the front yard
    const b = factoryButton(i), bl = new THREE.Group(); bl.position.set(b.x, heightAt(b.x, b.z), b.z); fixed.add(bl);
    cyl(1.4, 1.6, 1.2, steel, bl, 0, 0.6, 0, 14);
    const bm = new THREE.MeshToonMaterial({ color: 0xe53935, emissive: 0x551111 }); buttonMats.push(bm);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.0, 0.45, 16), bm); top.userData.keep = true; at(top, bl, 0, 1.4, 0);
    at(new THREE.Mesh(new THREE.RingGeometry(2.1, 2.7, 24).rotateX(-Math.PI / 2), matZ(0xf2c230)), bl, 0, 0.08, 0);
    addCollider(b.x, b.z, 1.5);
  });
  const smokeCount = chimneys.length * 4, smoke = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0xe4e7eb, fog: true }), smokeCount);
  smoke.frustumCulled = false; group.add(smoke);
  const factoryOn = [true, true, true];

  // ---------- the park ----------
  {
    const P = PARK, pg = new THREE.Group(); fixed.add(pg);
    const pond = { x: P.x + 16, z: P.z + 12, r: 9 };
    const path = matZ(0xe3d6b8);
    flat(100, 6, path, pg, P.x, P.z, 0.07); flat(6, 100, path, pg, P.x, P.z, 0.07);
    at(new THREE.Mesh(new THREE.CircleGeometry(pond.r + 1.2, 28).rotateX(-Math.PI / 2), matZ(0xb8b2a2)), pg, pond.x, 0.08, pond.z);
    at(new THREE.Mesh(new THREE.CircleGeometry(pond.r, 28).rotateX(-Math.PI / 2), matZ(0x4fb3e8)), pg, pond.x, 0.1, pond.z);
    addCollider(pond.x, pond.z, 3);
    const trunk = matZ(0x7a5230), leaves = [matZ(0x3f9b52), matZ(0x4fae5f), matZ(0x2f8a4a)];
    for (let n = 0, tries = 0; n < 30 && tries < 400; tries++) {
      const lx = rng.range(-44, 44), lz = rng.range(-44, 44), x = P.x + lx, z = P.z + lz;
      if (Math.hypot(lx, lz) > 44 || Math.abs(lx) < 5 || Math.abs(lz) < 5 || Math.hypot(x - pond.x, z - pond.z) < pond.r + 3 || Math.hypot(lx + 22, lz - 24) < 12) continue;
      const s = rng.range(0.9, 1.5), lm = leaves[n % 3];
      cyl(0.35 * s, 0.5 * s, 3 * s, trunk, pg, x, 1.5 * s, z, 6);
      at(new THREE.Mesh(new THREE.IcosahedronGeometry(2.4 * s, 1), lm), pg, x, 4.4 * s, z);
      at(new THREE.Mesh(new THREE.IcosahedronGeometry(1.7 * s, 1), lm), pg, x + 0.5 * s, 6.3 * s, z);
      addCollider(x, z, 0.7 * s); n++; trees++;
    }
    for (let k = 0; k < 40; k++) {                                                        // flowers
      const lx = rng.range(-42, 42), lz = rng.range(-42, 42);
      if (Math.hypot(lx, lz) > 42 || Math.abs(lx) < 4 || Math.abs(lz) < 4 || Math.hypot(P.x + lx - pond.x, P.z + lz - pond.z) < pond.r + 2) continue;
      at(new THREE.Mesh(new THREE.SphereGeometry(0.35, 6, 4), matZ([0xff5c8a, 0xffd23a, 0xffffff, 0xb36cff][k % 4])), pg, P.x + lx, 0.35, P.z + lz);
    }
    for (const [bx, bz, ry] of [[6, 10, Math.PI / 2], [-6, -10, -Math.PI / 2], [12, -5, 0], [-14, 5, Math.PI]] as number[][]) {
      const bg = new THREE.Group(); bg.position.set(P.x + bx, 0, P.z + bz); bg.rotation.y = ry; pg.add(bg);
      box(3.2, 0.25, 0.9, matZ(0x9a6b3f), bg, 0, 0.7, 0); box(3.2, 0.7, 0.2, matZ(0x9a6b3f), bg, 0, 1.2, -0.45);
      box(0.2, 0.7, 0.8, steel, bg, -1.3, 0.35, 0); box(0.2, 0.7, 0.8, steel, bg, 1.3, 0.35, 0);
      addCollider(P.x + bx, P.z + bz, 1.3);
    }
    // a playground: slide and swings
    const px = P.x - 22, pz = P.z + 24;
    flat(16, 14, matZ(0xe6c27a), pg, px, pz, 0.08);
    const sl = new THREE.Group(); sl.position.set(px - 4, 0, pz); pg.add(sl);
    box(0.5, 4.2, 0.5, matZ(0xe8453c), sl, -1.2, 2.1, -1); box(0.5, 4.2, 0.5, matZ(0xe8453c), sl, -1.2, 2.1, 1); box(2.2, 0.3, 2.4, matZ(0xffd23a), sl, -0.6, 4.2, 0);
    const ramp = box(5.4, 0.3, 1.6, matZ(0x2f9bdc), sl, 2.2, 2.2, 0); ramp.rotation.z = -0.6;
    addCollider(px - 5, pz, 1.8);
    const sw = new THREE.Group(); sw.position.set(px + 4, 0, pz); pg.add(sw);
    for (const sx of [-3, 3]) { box(0.3, 4, 0.3, steel, sw, sx, 2, -1.2).rotation.x = 0.25; box(0.3, 4, 0.3, steel, sw, sx, 2, 1.2).rotation.x = -0.25; }
    box(6.6, 0.3, 0.3, steel, sw, 0, 3.9, 0);
    for (const sx of [-1.2, 1.2]) { box(0.08, 3, 0.08, dark, sw, sx, 2.4, 0); box(0.9, 0.12, 0.5, matZ(0xff9a1f), sw, sx, 0.9, 0); }
    addCollider(px + 4, pz, 2);
  }

  // ---------- the station and a train ----------
  let trainGroup: THREE.Group | null = null;
  const trainButtonMats = [0, 1, 2].map(() => new THREE.MeshToonMaterial({ color: 0xe53935, emissive: 0x551111 }));
  {
    const S = STATION, sg = new THREE.Group(); sg.position.set(S.x, 0, S.z); fixed.add(sg);
    box(26, 8, 10, matZ(0xdfe6ee), sg, 0, 4, -23); box(27, 0.8, 11, matZ(0x2f9bdc), sg, 0, 8.4, -23); box(10, 3.2, 0.3, glass, sg, 0, 3.6, -17.9);
    sign(sg, ['Zeta Station'], 12, 2.6, 0, 6.6, -17.8);
    rectBody(S.x, S.z - 23, 26, 10, 0, 2.4);
    flat(70, 8, matZ(0xd7dbe0), sg, 0, -3, 0.06);                                          // platform
    box(60, 0.4, 7, white, sg, 0, 5.4, -3);                                                // canopy
    for (const x of [-27, -9, 9, 27]) cyl(0.25, 0.25, 5.2, steel, sg, x, 2.6, -6.2, 6);
    flat(260, 1.2, matZ(0x4a4f57), sg, 0, 4.6, 0.09, 0);                                    // rails and sleepers
    box(260, 0.18, 0.18, steel, sg, 0, 0.2, 3.9); box(260, 0.18, 0.18, steel, sg, 0, 0.2, 5.3);
    for (let x = -128; x <= 128; x += 1.6) box(0.5, 0.12, 3, matZ(0x6b5a46), sg, x, 0.1, 4.6);
    // the train is its own group (it can roll away); the cars are 20 m long
    const tg = new THREE.Group(); tg.position.set(S.x, 0, S.z); trainGroup = tg;
    const cars = [-22, 0, 22];
    cars.forEach((x, k) => {
      box(20.4, 4.4, 4, matZ(0xf2f4f7), tg, x, 2.8, 4.6); box(20.6, 0.8, 4.1, matZ(0x2f9bdc), tg, x, 1.5, 4.6);
      box(18, 1.4, 4.2, glass, tg, x, 3.7, 4.6);
      for (const wx of [-7, 7]) for (const wz of [3, 6.2]) { const w = cyl(0.55, 0.55, 0.3, matZ(0x22272e), tg, x + wx, 0.6, wz, 10); w.rotation.x = Math.PI / 2; }
      if (k === 2) { const nose = box(3.4, 4.2, 3.9, matZ(0xf2f4f7), tg, x + 11.4, 2.8, 4.6); nose.scale.set(1, 0.9, 0.9); box(1.6, 1.2, 4.1, glass, tg, x + 12.6, 3.6, 4.6); }
    });
    box(0.5, 1.6, 4, matZ(0x59616d), sg, 130, 0.9, 4.6); box(0.8, 0.5, 4.4, matZ(0xe8453c), sg, 130, 1.9, 4.6); box(0.5, 1.6, 4, matZ(0x59616d), sg, -130, 0.9, 4.6); box(0.8, 0.5, 4.4, matZ(0xe8453c), sg, -130, 1.9, 4.6);   // the buffers at the end of the track
    for (let i = 0; i < 3; i++) {                                                          // the emergency buttons on the platform
      const b = SIDE.buttons[i], bx = b.x - S.x, bz = b.z - S.z;
      cyl(0.35, 0.45, 1.1, steel, sg, bx, 0.55, bz, 10);
      const top = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.22, 14), trainButtonMats[i]); top.userData.keep = true; at(top, sg, bx, 1.2, bz);
      addCollider(b.x, b.z, 0.7);
    }
    for (let x = -30; x <= 30; x += 20) { cyl(0.25, 0.25, 8, steel, sg, x, 4, 7.4, 6); box(0.3, 0.3, 4, steel, sg, x, 8, 5.4); }
  }

  // ---------- cars (little, cartoon, driving on a few streets; others parked) ----------
  const carBody = new THREE.InstancedMesh(new THREE.BoxGeometry(4.2, 1.1, 1.9), new THREE.MeshToonMaterial({ color: 0xffffff }), 220);
  const carCabin = new THREE.InstancedMesh(new THREE.BoxGeometry(2.2, 0.9, 1.7), new THREE.MeshToonMaterial({ color: 0x2e4a6b }), 220);
  const carWheel = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.45, 0.45, 0.35, 10).rotateX(Math.PI / 2), new THREE.MeshToonMaterial({ color: 0x22272e }), 880);
  for (const m of [carBody, carCabin, carWheel]) { m.frustumCulled = false; group.add(m); }
  const colors = [0xe8453c, 0xffd23a, 0x2f9bdc, 0x3fbf6a, 0xf2f4f7, 0xff8a2a, 0x8a5cf0, 0x2a2f38];
  interface Car { lane: number; dir: number; u: number; speed: number; x: number; z: number; ry: number }
  const cars: Car[] = [];
  const dummy = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), tmp = new THREE.Matrix4();
  const wheelAt: [number, number][] = [[1.4, 0.95], [1.4, -0.95], [-1.4, 0.95], [-1.4, -0.95]];
  const place = (idx: number, x: number, z: number, ry: number) => {
    q.setFromEuler(e.set(0, ry, 0));
    const base = new THREE.Matrix4().compose(p.set(x, 0, z), q, one);
    carBody.setMatrixAt(idx, tmp.multiplyMatrices(base, dummy.makeTranslation(0, 0.8, 0)));
    carCabin.setMatrixAt(idx, tmp.multiplyMatrices(base, dummy.makeTranslation(-0.2, 1.7, 0)));
    wheelAt.forEach(([wx, wz], k) => carWheel.setMatrixAt(idx * 4 + k, tmp.multiplyMatrices(base, dummy.makeTranslation(wx, 0.45, wz))));
  };
  CAR_LANES.forEach((lane, li) => {
    for (let k = 0; k < 4; k++) {
      const dir = k % 2 ? -1 : 1, len = lane.to - lane.from;
      cars.push({ lane: li, dir, u: (k * 0.27 + li * 0.11) % 1 * len, speed: rng.range(6, 10), x: 0, z: 0, ry: 0 });
    }
  });
  const movingCircles: { x: number; z: number; r: number }[] = [];
  const moveCars = (t: number) => {
    movingCircles.length = 0;
    cars.forEach((c, idx) => {
      const lane = CAR_LANES[c.lane], len = lane.to - lane.from;
      let u = (c.u + t * c.speed) % len; if (c.dir < 0) u = len - u;
      const a = lane.from + u, off = c.dir * 1.1;
      // axis 'z' = driving along z; heading: model front is +x
      if (lane.axis === 'z') { place(idx, lane.fixed + off, a, c.dir > 0 ? Math.PI / 2 : -Math.PI / 2); movingCircles.push({ x: lane.fixed + off, z: a - 1.2, r: 1.3 }, { x: lane.fixed + off, z: a + 1.2, r: 1.3 }); }
      else { place(idx, a, lane.fixed - off, c.dir > 0 ? 0 : Math.PI); movingCircles.push({ x: a - 1.2, z: lane.fixed - off, r: 1.3 }, { x: a + 1.2, z: lane.fixed - off, r: 1.3 }); }
    });
    carBody.instanceMatrix.needsUpdate = carCabin.instanceMatrix.needsUpdate = carWheel.instanceMatrix.needsUpdate = true;
  };
  // parked cars along block edges (not on the streets cars drive on)
  const onLane = (x: number, z: number) => CAR_LANES.some((l) => (l.axis === 'z' ? Math.abs(x - l.fixed) < 7 && z > l.from - 8 && z < l.to + 8 : Math.abs(z - l.fixed) < 7 && x > l.from - 8 && x < l.to + 8));
  let parked = 0;
  for (const b of [...blocks, ...blocks]) {
    if (parked >= 140 || rng.next() > 0.8) continue;
    const side = rng.int(0, 3), t = rng.range(-9, 9), d = SIDEWALK / 2 + 1.3;
    const x = b.x + (side === 0 ? d : side === 1 ? -d : t), z = b.z + (side === 2 ? d : side === 3 ? -d : t);
    if (onLane(x, z)) continue;
    const ry = side < 2 ? Math.PI / 2 : 0, idx = cars.length + parked;
    place(idx, x, z, ry);
    carBody.setColorAt(idx, new THREE.Color(colors[parked % colors.length]));
    addCollider(x + (side < 2 ? 0 : 1.1), z + (side < 2 ? 1.1 : 0), 1.3); addCollider(x - (side < 2 ? 0 : 1.1), z - (side < 2 ? 1.1 : 0), 1.3);
    parked++;
  }
  const carTotal = cars.length + parked;
  cars.forEach((_, idx) => carBody.setColorAt(idx, new THREE.Color(colors[(idx * 3) % colors.length])));
  carBody.count = carCabin.count = carTotal; carWheel.count = carTotal * 4;
  if (carBody.instanceColor) carBody.instanceColor.needsUpdate = true;
  moveCars(0);

  // ---------- smoke, clouds ----------
  const clouds = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }), 10);
  clouds.frustumCulled = false; group.add(clouds);
  const cloudPos = Array.from({ length: 10 }, () => ({ x: C.x + rng.range(-560, 560), y: rng.range(190, 260), z: C.z + rng.range(-560, 560), s: [rng.range(25, 45), rng.range(7, 11), rng.range(12, 20)] }));
  const mat4 = new THREE.Matrix4(), sc = new THREE.Vector3();
  let last = 0;
  const update = (t: number) => {
    const dt = Math.min(0.1, Math.max(0, t - last)); last = t;
    moveCars(t);
    chimneys.forEach((c, ci) => {
      for (let k = 0; k < 4; k++) {
        const ph = ((t * 0.25 + k / 4 + ci * 0.13) % 1);
        const s = factoryOn[c.f] ? 0.7 + ph * 1.8 : 0;
        mat4.compose(p.set(c.x + ph * 3, c.y + ph * 14, c.z), q.identity(), sc.set(s, s, s));
        smoke.setMatrixAt(ci * 4 + k, mat4);
      }
    });
    smoke.instanceMatrix.needsUpdate = true;
    cloudPos.forEach((c, i) => {
      c.x += dt * (0.5 + (i % 3) * 0.4); if (c.x > C.x + 580) c.x = C.x - 580;
      clouds.setMatrixAt(i, mat4.compose(p.set(c.x, c.y, c.z), q.identity(), sc.set(c.s[0], c.s[1], c.s[2])));
    });
    clouds.instanceMatrix.needsUpdate = true;
  };
  update(0);

  // the train: merged into a few draw calls, then moved as a whole
  const train = mergeStatic(trainGroup!); train.position.copy(trainGroup!.position); group.add(train);
  const S0 = STATION;
  const TRAIN_IDLE = -16;
  let trainX = TRAIN_IDLE, solid = false;
  const setTrainSolid = (on: boolean) => {
    removeColliders('train'); solid = on;
    if (on) for (const o of [-22, 0, 22]) for (const d of [-7, 0, 7]) addCollider(S0.x + trainX + o + d, S0.z + 4.6, 3, 'train');
    if (on) addCollider(S0.x + trainX + 33, S0.z + 4.6, 3, 'train');
  };
  const setTrainX = (dx: number) => { trainX = dx; train.position.x = S0.x + dx; if (solid) setTrainSolid(true); };
  setTrainX(TRAIN_IDLE); setTrainSolid(true);
  railSignals(group, S0.x - 120, S0.x + 120, S0.z + 4.6, 30, () => train.position.x);

  return {
    train: { getX: () => trainX, setX: setTrainX, setSolid: setTrainSolid, idle: TRAIN_IDLE, crashAt: 16, setButton: (i: number, on: boolean) => { trainButtonMats[i].color.set(on ? 0x2fb36a : 0xe53935); trainButtonMats[i].emissive.set(on ? 0x114422 : 0x551111); } },
    chunks: [...chunkMap.values()],
    carCircles: () => movingCircles,
    update,
    setFactoryRebooted: (i, done) => {
      factoryOn[i] = !done;
      buttonMats[i]?.color.set(done ? 0x2fb36a : 0xe53935); buttonMats[i]?.emissive.set(done ? 0x114422 : 0x551111);
    },
    setControlRoomOpen: (open) => doorMat.color.set(open ? 0x3dd16f : 0xff3b3b),
    counts: { buildings: buildings + 8, cars: carTotal, trees, lamps },
  };
}

export { WINDOW_TINTS };

import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { glyphShapes, type Font } from './letterMesh';

/**
 * The wardrobe: clothes that really fit the letter people.
 *  - A garment is a copy of the letter's own shape, a little fatter, cut to a height range: a shirt, trousers, a coat, boots...
 *    So it follows the letter (the two legs of an A become two trouser legs).
 *  - Cloth has patterns (stripes, checks, weave, fur, denim...) drawn on small canvases.
 *  - Belts, collars, arms with sleeves and hands, capes, hats and shoes are placed from measurements of the letter.
 * Heights are "letter-local": 0 is the middle of the letter, the feet are at -0.85 and the top at +0.85 (size 1.7).
 */
export interface Fit { geo: THREE.BufferGeometry; bb: THREE.Box3; mesh: THREE.Mesh }

/** The real letter is about 1.33 tall (size 1.7, but a letter is not as tall as its size). The clothes are designed for a letter 1.7 tall and then
 *  scaled down by DESIGN_K, so all heights in outfits.ts (feet at -0.85, top at +0.85) mean the same on every letter. */
export const DESIGN_K = 0.78;
export const FEET = -0.85, TOP = 0.85;

/** The letter's shape blown up to design size (see DESIGN_K): the clothes are built on this and then scaled down with the letter. */
export function designFit(real: Fit, k = DESIGN_K): Fit {
  const geo = real.geo.clone(); geo.scale(1 / k, 1 / k, 1 / k); geo.computeBoundingBox();
  return { geo, bb: geo.boundingBox!.clone(), mesh: real.mesh };
}

const FITS = new Map<string, { real: Fit; design: Fit }>();
/** The measured shape of a letter (made once per letter and size: all people with the same letter share it, which keeps the start of the game fast). */
export function fitsFor(font: Font, ch: string, size = 1.7, k = DESIGN_K): { real: Fit; design: Fit } {
  const key = `${ch}|${size}|${k}`;
  let f = FITS.get(key);
  if (!f) {
    // a light copy of the letter (few segments): the clothes cut from it have far fewer triangles, which matters for slow computers
    const shapes = glyphShapes(font, ch, size);
    const geo = new THREE.ExtrudeGeometry(shapes, { depth: 0.35 * size, bevelEnabled: true, bevelThickness: 0.05 * size, bevelSize: 0.04 * size, bevelSegments: 1, curveSegments: 3 });
    geo.computeBoundingBox(); const bb = geo.boundingBox!, c = bb.getCenter(new THREE.Vector3()); geo.translate(-c.x, -c.y, -c.z); geo.computeVertexNormals(); geo.computeBoundingBox();
    const real: Fit = { geo, bb: geo.boundingBox!.clone(), mesh: new THREE.Mesh(geo) };
    f = { real, design: designFit(real, k) }; FITS.set(key, f);
  }
  return f;
}

/** Take the shape of the letter from a letter group made by buildLetter. */
export function fitOf(letter: THREE.Object3D): Fit {
  let mesh: THREE.Mesh | null = null;
  letter.traverse((o) => { if (!mesh && (o as THREE.Mesh).isMesh && (o as THREE.Mesh).material instanceof THREE.MeshToonMaterial) mesh = o as THREE.Mesh; });
  const geo = mesh!.geometry; geo.computeBoundingBox();
  return { geo, bb: geo.boundingBox!.clone(), mesh: mesh! };
}

// ---------------------------------------------------------------- measuring
const SLABS = new WeakMap<THREE.BufferGeometry, Map<number, ReturnType<typeof slabCalc>>>();
function slabCalc(fit: Fit, y: number) {
  const p = fit.geo.getAttribute('position'), idx = fit.geo.index;
  let minX = 9, maxX = -9, minZ = 9, maxZ = -9, n = 0;
  const tris = idx ? idx.count : p.count;
  const vy = (i: number) => p.getY(idx ? idx.getX(i) : i), vx = (i: number) => p.getX(idx ? idx.getX(i) : i), vz = (i: number) => p.getZ(idx ? idx.getX(i) : i);
  const take = (x: number, z: number) => { n++; if (x < minX) minX = x; if (x > maxX) maxX = x; if (z < minZ) minZ = z; if (z > maxZ) maxZ = z; };
  for (let i = 0; i < tris; i += 3) for (let k = 0; k < 3; k++) {
    const a = i + k, b = i + (k + 1) % 3, ya = vy(a), yb = vy(b);
    if ((ya - y) * (yb - y) < 0) { const f = (y - ya) / (yb - ya); take(vx(a) + (vx(b) - vx(a)) * f, vz(a) + (vz(b) - vz(a)) * f); }
    else if (Math.abs(ya - y) < 1e-4) take(vx(a), vz(a));
  }
  if (!n) return { minX: fit.bb.min.x, maxX: fit.bb.max.x, minZ: fit.bb.min.z, maxZ: fit.bb.max.z, cx: 0, rx: (fit.bb.max.x - fit.bb.min.x) / 2, rz: (fit.bb.max.z - fit.bb.min.z) / 2, n: 0 };
  return { minX, maxX, minZ, maxZ, cx: (minX + maxX) / 2, rx: (maxX - minX) / 2, rz: (maxZ - minZ) / 2, n };
}
/** How wide and deep the letter is at a height: the real cross-section of its shape (the outer reach of the shape at that height). */
export function slab(fit: Fit, y: number, _band = 0.07) {
  let m = SLABS.get(fit.geo); if (!m) { m = new Map(); SLABS.set(fit.geo, m); }
  const key = Math.round(y * 200) / 200;
  let r = m.get(key); if (!r) { r = slabCalc(fit, key); m.set(key, r); }
  return r;
}

// ---------------------------------------------------------------- cutting a shape to a height range
function clipY(src: THREE.BufferGeometry, y0: number, y1: number): THREE.BufferGeometry {
  const pos = src.getAttribute('position'), nor = src.getAttribute('normal');
  const out: number[] = [], outN: number[] = [];
  type V = [number, number, number, number, number, number];
  const poly: V[] = [];
  const clipPoly = (inp: V[], axisY: number, keepAbove: boolean): V[] => {
    const res: V[] = [];
    for (let i = 0; i < inp.length; i++) {
      const a = inp[i], b = inp[(i + 1) % inp.length];
      const da = keepAbove ? a[1] - axisY : axisY - a[1], db = keepAbove ? b[1] - axisY : axisY - b[1];
      if (da >= 0) res.push(a);
      if ((da >= 0) !== (db >= 0)) { const t = da / (da - db); res.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, a[3] + (b[3] - a[3]) * t, a[4] + (b[4] - a[4]) * t, a[5] + (b[5] - a[5]) * t]); }
    }
    return res;
  };
  for (let i = 0; i < pos.count; i += 3) {
    poly.length = 0;
    for (let k = 0; k < 3; k++) poly.push([pos.getX(i + k), pos.getY(i + k), pos.getZ(i + k), nor.getX(i + k), nor.getY(i + k), nor.getZ(i + k)]);
    let p = clipPoly(poly, y0, true); if (p.length < 3) continue;
    p = clipPoly(p, y1, false); if (p.length < 3) continue;
    for (let k = 1; k < p.length - 1; k++) for (const v of [p[0], p[k], p[k + 1]]) { out.push(v[0], v[1], v[2]); outN.push(v[3], v[4], v[5]); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(out, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(outN, 3));
  return g;
}

const SMOOTH = new WeakMap<THREE.BufferGeometry, THREE.BufferGeometry>();
/** The letter with smooth normals (welded), so it can be pushed out evenly. */
function smoothLetter(geo: THREE.BufferGeometry): THREE.BufferGeometry {
  let s = SMOOTH.get(geo);
  if (!s) {
    const g = geo.clone(); g.deleteAttribute('uv'); g.deleteAttribute('normal');
    s = mergeVertices(g, 1e-3); s.computeVertexNormals(); SMOOTH.set(geo, s);
  }
  return s;
}

export interface LayerOptions {
  /** letter-local heights */
  y0: number; y1: number;
  /** how far the cloth stands off the letter (m) */
  thick?: number;
  color?: number;
  map?: THREE.Texture | null;
  /** how many times the pattern repeats across the width / the height */
  repeat?: [number, number];
  /** a bit larger toward the bottom (a flared coat or robe): extra thickness at y0 */
  flare?: number;
  /** let it be seen from inside too */
  double?: boolean;
  metal?: boolean;
}

const layerMats = new Map<string, THREE.MeshToonMaterial>();
function layerMat(o: LayerOptions): THREE.MeshToonMaterial {
  const key = `${o.color ?? 0xffffff}|${o.map ? o.map.uuid : '-'}|${o.double ? 2 : 1}`;
  let m = layerMats.get(key);
  if (!m) { m = new THREE.MeshToonMaterial({ color: o.color ?? 0xffffff, map: o.map ?? null, side: o.double ? THREE.DoubleSide : THREE.FrontSide }); layerMats.set(key, m); }
  return m;
}

/** One garment: the letter's shape, fatter, cut between two heights, with a pattern. */
export function layer(fit: Fit, o: LayerOptions): THREE.Mesh {
  const base = smoothLetter(fit.geo);
  const p = base.getAttribute('position'), n = base.getAttribute('normal');
  const g = base.clone();
  const gp = g.getAttribute('position') as THREE.BufferAttribute;
  const t = o.thick ?? 0.035, flare = o.flare ?? 0;
  for (let i = 0; i < gp.count; i++) {
    const y = p.getY(i), k = t + flare * Math.max(0, (o.y1 - y) / Math.max(0.01, o.y1 - o.y0));
    gp.setXYZ(i, p.getX(i) + n.getX(i) * k, y + n.getY(i) * k * 0.2, p.getZ(i) + n.getZ(i) * k * 1.3);
  }
  const ng = clipY(g.toNonIndexed(), o.y0, o.y1);
  // planar picture mapping: across the width and up the height
  const pos = ng.getAttribute('position'), uv = new Float32Array(pos.count * 2);
  const w = fit.bb.max.x - fit.bb.min.x, rep = o.repeat ?? [1, 1];
  for (let i = 0; i < pos.count; i++) { uv[i * 2] = ((pos.getX(i) - fit.bb.min.x) / w) * rep[0] + (pos.getZ(i) > 0 ? 0 : 0.37); uv[i * 2 + 1] = ((pos.getY(i) - o.y0) / (o.y1 - o.y0)) * rep[1]; }
  ng.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  const mesh = new THREE.Mesh(ng, layerMat(o));
  return mesh;
}

// ---------------------------------------------------------------- patterns on canvases
const texCache = new Map<string, THREE.CanvasTexture>();
const css = (c: number) => '#' + c.toString(16).padStart(6, '0');
export type Pattern = 'plain' | 'stripes' | 'hoops' | 'check' | 'plaid' | 'weave' | 'diamond' | 'fur' | 'denim' | 'pin' | 'toga' | 'tabard' | 'poncho' | 'brocade' | 'leather' | 'plate' | 'mail' | 'camo' | 'dots' | 'vest' | 'lab' | 'zigzag';
/** A repeating cloth picture. c1 is the main colour, c2 the second one. */
export function pattern(kind: Pattern, c1: number, c2: number): THREE.CanvasTexture {
  const key = `${kind}|${c1}|${c2}`;
  let t = texCache.get(key); if (t) return t;
  const S = 128, cv = document.createElement('canvas'); cv.width = S; cv.height = S;
  const g = cv.getContext('2d')!;
  const a = css(c1), b = css(c2);
  g.fillStyle = a; g.fillRect(0, 0, S, S);
  const rnd = (() => { let s = 7 + c1 % 97; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; })();
  switch (kind) {
    case 'stripes': g.fillStyle = b; for (let x = 0; x < S; x += 32) g.fillRect(x, 0, 14, S); break;
    case 'hoops': g.fillStyle = b; for (let y = 0; y < S; y += 32) g.fillRect(0, y, S, 14); break;
    case 'check': g.fillStyle = b; for (let y = 0; y < S; y += 32) for (let x = 0; x < S; x += 32) if (((x + y) / 32) % 2 === 0) g.fillRect(x, y, 32, 32); break;
    case 'plaid': g.fillStyle = b + 'aa'; for (let x = 8; x < S; x += 64) g.fillRect(x, 0, 18, S); for (let y = 8; y < S; y += 64) g.fillRect(0, y, S, 18); g.fillStyle = '#ffffff44'; for (let x = 40; x < S; x += 64) g.fillRect(x, 0, 4, S); for (let y = 40; y < S; y += 64) g.fillRect(0, y, S, 4); break;
    case 'weave': g.fillStyle = b; for (let y = 0; y < S; y += 16) for (let x = 0; x < S; x += 16) if (((x + y) / 16) % 2 === 0) g.fillRect(x + 2, y + 2, 12, 12); g.fillStyle = '#00000022'; for (let y = 0; y < S; y += 4) g.fillRect(0, y, S, 1); break;
    case 'zigzag': g.strokeStyle = b; g.lineWidth = 7; for (let y = 8; y < S; y += 32) { g.beginPath(); for (let x = 0; x <= S; x += 16) g.lineTo(x, y + (x / 16 % 2 ? 12 : 0)); g.stroke(); } break;
    case 'diamond': g.strokeStyle = b; g.lineWidth = 5; for (let y = -S; y < S * 2; y += 40) { g.beginPath(); g.moveTo(0, y); g.lineTo(S, y + S); g.moveTo(0, y + S); g.lineTo(S, y); g.stroke(); } break;
    case 'fur': g.fillStyle = b; for (let i = 0; i < 70; i++) { g.beginPath(); g.ellipse(rnd() * S, rnd() * S, 5 + rnd() * 6, 3 + rnd() * 4, rnd() * 3, 0, 7); g.fill(); } g.fillStyle = '#00000022'; for (let i = 0; i < 60; i++) { const x = rnd() * S, y = rnd() * S; g.fillRect(x, y, 2, 9); } break;
    case 'leather': g.fillStyle = '#00000020'; for (let i = 0; i < 90; i++) g.fillRect(rnd() * S, rnd() * S, 2 + rnd() * 5, 2); g.strokeStyle = b; g.lineWidth = 2; g.setLineDash([6, 5]); g.strokeRect(6, 6, S - 12, S - 12); break;
    case 'denim': g.fillStyle = '#ffffff1a'; for (let y = 0; y < S; y += 3) g.fillRect(0, y, S, 1); g.fillStyle = '#00000014'; for (let x = 0; x < S; x += 3) g.fillRect(x, 0, 1, S); g.strokeStyle = b; g.lineWidth = 2; g.setLineDash([5, 4]); g.beginPath(); g.moveTo(8, 0); g.lineTo(8, S); g.moveTo(S - 8, 0); g.lineTo(S - 8, S); g.stroke(); break;
    case 'pin': g.fillStyle = b; for (let x = 6; x < S; x += 20) g.fillRect(x, 0, 2, S); break;
    case 'toga': g.fillStyle = b; g.fillRect(S - 26, 0, 14, S); g.fillStyle = '#00000012'; for (let x = 0; x < S; x += 24) { g.beginPath(); g.moveTo(x, 0); g.quadraticCurveTo(x + 14, S / 2, x, S); g.lineTo(x + 5, S); g.quadraticCurveTo(x + 19, S / 2, x + 5, 0); g.fill(); } break;
    case 'tabard': g.fillStyle = b; g.fillRect(S / 2 - 12, 0, 24, S); g.fillRect(0, S / 2 - 12, S, 24); g.fillStyle = '#ffd23a'; g.beginPath(); g.arc(S / 2, S / 2, 9, 0, 7); g.fill(); break;
    case 'poncho': for (let x = 0; x < S; x += 32) { g.fillStyle = x % 64 ? b : '#f2c230'; g.fillRect(x, 0, 16, S); } g.fillStyle = '#00000018'; g.fillRect(0, S - 22, S, 5); break;
    case 'brocade': g.fillStyle = b; for (let y = 0; y < S; y += 32) for (let x = 0; x < S; x += 32) { g.beginPath(); g.moveTo(x + 16, y + 4); g.lineTo(x + 28, y + 16); g.lineTo(x + 16, y + 28); g.lineTo(x + 4, y + 16); g.closePath(); g.fill(); } break;
    case 'plate': { const gr = g.createLinearGradient(0, 0, S, 0); gr.addColorStop(0, a); gr.addColorStop(0.35, b); gr.addColorStop(0.6, a); gr.addColorStop(1, '#00000033'); g.fillStyle = gr; g.fillRect(0, 0, S, S); g.strokeStyle = '#00000044'; g.lineWidth = 3; for (let y = 22; y < S; y += 36) { g.beginPath(); g.moveTo(0, y); g.lineTo(S, y); g.stroke(); } break; }
    case 'mail': g.strokeStyle = b; g.lineWidth = 2; for (let y = 0; y < S; y += 8) for (let x = (y / 8) % 2 ? 4 : 0; x < S; x += 8) { g.beginPath(); g.arc(x + 4, y + 4, 3.2, 0, 7); g.stroke(); } break;
    case 'camo': g.fillStyle = b; for (let i = 0; i < 14; i++) { g.beginPath(); g.ellipse(rnd() * S, rnd() * S, 12 + rnd() * 12, 7 + rnd() * 8, rnd() * 3, 0, 7); g.fill(); } break;
    case 'dots': g.fillStyle = b; for (let y = 10; y < S; y += 26) for (let x = ((y / 26) % 2 ? 10 : 23); x < S; x += 26) { g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); } break;
    case 'vest': g.fillStyle = b; g.fillRect(S / 2 - 3, 0, 6, S); g.fillStyle = '#ffd23a'; for (let y = 16; y < S; y += 36) { g.beginPath(); g.arc(S / 2 + 12, y, 4, 0, 7); g.fill(); } break;
    case 'lab': g.fillStyle = b; g.fillRect(S / 2 - 2, 0, 4, S); g.fillRect(S - 44, 70, 30, 34); break;
    default: break;
  }
  // a soft light cloth grain so flat colours do not look like plastic
  g.fillStyle = '#ffffff10'; for (let i = 0; i < 120; i++) g.fillRect(rnd() * S, rnd() * S, 1, 1 + rnd() * 3);
  t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  texCache.set(key, t); return t;
}

/** Colour helpers. */
export const shade = (c: number, k: number) => { const col = new THREE.Color(c); col.multiplyScalar(k); return col.getHex(); };
export const mixC = (a: number, b: number, t: number) => new THREE.Color(a).lerp(new THREE.Color(b), t).getHex();

// ================================================================ materials and small helpers
const matCache = new Map<number, THREE.MeshToonMaterial>();
export const cm = (c: number) => { let m = matCache.get(c); if (!m) { m = new THREE.MeshToonMaterial({ color: c }); matCache.set(c, m); } return m; };
const SKIN = 0xfff6ea;                       // the white gloves and hands, like the hero's
type Add = THREE.Object3D;
const put = <T extends THREE.Object3D>(o: T, p: Add, x: number, y: number, z: number): T => { o.position.set(x, y, z); p.add(o); return o; };

/** A tapered tube from point a to point b (a sleeve, a trouser leg, a strap...). */
export function limb(a: THREE.Vector3, b: THREE.Vector3, r1: number, r2: number, m: THREE.Material, seg = 9): THREE.Mesh {
  const d = new THREE.Vector3().subVectors(b, a), len = d.length();
  const g = new THREE.CylinderGeometry(r2, r1, len, seg);                       // top radius r2 (at b), bottom r1 (at a)
  const mesh = new THREE.Mesh(g, m);
  mesh.position.copy(a).addScaledVector(d, 0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  return mesh;
}

/** Where the face goes: the eyes must sit on a solid part of the letter, so they are found by looking at the letter from the front. */
const FACES = new WeakMap<THREE.BufferGeometry, ReturnType<typeof faceSpotCalc>>();
export function faceSpot(fit: Fit) { let f = FACES.get(fit.geo); if (!f) { f = faceSpotCalc(fit); FACES.set(fit.geo, f); } return f; }
function faceSpotCalc(fit: Fit): { y: number; x: number; z: (x: number, y: number) => number; sep: number } {
  const ray = new THREE.Raycaster(); const mesh = new THREE.Mesh(fit.geo, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })); mesh.updateMatrixWorld(true);
  const hit = (x: number, y: number) => { ray.set(new THREE.Vector3(x, y, 3), new THREE.Vector3(0, 0, -1)); const h = ray.intersectObject(mesh, false)[0]; return h ? h.point.z : null; };
  let best = { score: -1, y: 0.4, x: 0, sep: 0.16 };
  for (let y = 0.52; y >= 0.14; y -= 0.04) for (let x = -0.3; x <= 0.3; x += 0.04) for (const sep of [0.2, 0.16, 0.12]) {
    const zl = hit(x - sep, y), zr = hit(x + sep, y), zm = hit(x, y - 0.1);
    if (zl === null || zr === null || zm === null) continue;
    if (hit(x - sep - 0.07, y) === null || hit(x + sep + 0.07, y) === null) continue;       // room round the eyes
    const score = sep * 10 + y * 2 - Math.abs(x) * 1.5 + (Math.abs(zl - zr) < 0.05 ? 1 : 0);
    if (score > best.score) best = { score, y, x, sep };
  }
  return { y: best.y, x: best.x, sep: best.sep, z: (x, y) => hit(x, y) ?? 0.36 };
}

/** Eyes, brows and a smile on the letter. Returns the group (letter-local). */
export function face(fit: Fit, o: { mood?: 'happy' | 'stern' | 'grumpy' | 'sleepy'; brow?: number; lashes?: boolean; eyeColor?: number; glasses?: boolean; moustache?: number } = {}): THREE.Group {
  const f = faceSpot(fit), g = new THREE.Group();
  const white = cm(0xffffff), black = new THREE.MeshBasicMaterial({ color: 0x1f2433 });
  for (const s of [-1, 1]) {
    const x = f.x + s * f.sep, z = f.z(x, f.y);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.105, 12, 9), white); eye.scale.set(1, 1.15, 0.55); put(eye, g, x, f.y, z + 0.015);
    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.058, 10, 8), o.eyeColor ? new THREE.MeshBasicMaterial({ color: o.eyeColor }) : black); iris.scale.set(1, 1.1, 0.5); put(iris, g, x + s * 0.005, f.y - 0.005, z + 0.05);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), black); pupil.scale.z = 0.5; put(pupil, g, x + s * 0.005, f.y - 0.005, z + 0.07);
    const shine = new THREE.Mesh(new THREE.SphereGeometry(0.014, 6, 5), white); put(shine, g, x + 0.02, f.y + 0.02, z + 0.085);
    if (o.mood !== 'sleepy') {
      const brow = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.028, 0.03), black); put(brow, g, x, f.y + 0.14, z + 0.02);
      brow.rotation.z = s * (o.mood === 'stern' ? 0.28 : o.mood === 'grumpy' ? 0.5 : -0.08) * (o.brow ?? 1);
    } else { const lid = new THREE.Mesh(new THREE.SphereGeometry(0.108, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), cm(0xf0d0a8)); lid.scale.set(1, 1.1, 0.58); put(lid, g, x, f.y + 0.01, z + 0.02); }
    if (o.lashes) for (let k = -1; k <= 1; k++) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.07, 0.015), black); put(l, g, x + k * 0.05, f.y + 0.1, z + 0.045); l.rotation.z = k * 0.45; }
  }
  const mz = f.z(f.x, f.y - 0.14) + 0.03;                                              // the mouth
  const happy = o.mood !== 'grumpy' && o.mood !== 'stern';
  const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.016, 5, 12, Math.PI), black);
  put(mouth, g, f.x, f.y - 0.17 + (happy ? 0.04 : -0.02), mz); mouth.rotation.z = happy ? Math.PI : 0; mouth.scale.y = 0.8;
  if (o.moustache) { const mo = new THREE.Mesh(new THREE.CapsuleGeometry(0.03, 0.2 * o.moustache, 4, 8), cm(0x3a2418)); mo.rotation.z = Math.PI / 2; put(mo, g, f.x, f.y - 0.1, f.z(f.x, f.y - 0.1) + 0.06); }
  if (o.glasses) { for (const s of [-1, 1]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.014, 6, 16), cm(0x2b2f3a)); put(r, g, f.x + s * f.sep, f.y, f.z(f.x + s * f.sep, f.y) + 0.07); } const br = new THREE.Mesh(new THREE.BoxGeometry(f.sep * 2 - 0.2, 0.014, 0.014), cm(0x2b2f3a)); put(br, g, f.x, f.y + 0.01, f.z(f.x, f.y) + 0.07); }
  return g;
}

// ================================================================ pieces of clothing
export interface Pieces { wear: THREE.Group; handR: THREE.Vector3; handL: THREE.Vector3; head: { y: number; rx: number; rz: number; cx: number } }

/** A fitted garment from the letter's shape, with a pattern. */
export function garment(fit: Fit, y0: number, y1: number, c1: number, kind: Pattern = 'plain', c2 = 0xffffff, thick = 0.035, rep: [number, number] = [2, 1.5], flare = 0): THREE.Mesh {
  return layer(fit, { y0, y1, thick, flare, color: kind === 'plain' ? c1 : 0xffffff, map: kind === 'plain' ? null : pattern(kind, c1, c2), repeat: rep });
}

/** A band round the body (a belt, a sash, a hem trim, a cuff). */
export function band(fit: Fit, y: number, h: number, color: number, thick = 0.06): THREE.Mesh {
  return layer(fit, { y0: y - h / 2, y1: y + h / 2, thick, color });
}

/** A buckle, badge, brooch or button on the front of the body at a height. */
export function frontPlate(fit: Fit, y: number, dx: number, w: number, h: number, color: number, round = false): THREE.Mesh {
  const s = slab(fit, y, 0.1), g = round ? new THREE.CylinderGeometry(w / 2, w / 2, 0.05, 14).rotateX(Math.PI / 2) : new THREE.BoxGeometry(w, h, 0.05);
  const m = new THREE.Mesh(g, cm(color)); m.position.set(s.cx + dx, y, s.maxZ + 0.1); return m;
}

/**
 * A skirt, kilt, dress or robe skirt: a flared shape with folds, from the waist down to the hem, centred on the letter.
 * `waist` and `hem` are letter-local heights; `flare` is how much wider the hem is than the body.
 */
export function skirt(fit: Fit, waist: number, hem: number, c1: number, kind: Pattern = 'plain', c2 = 0xffffff, flare = 0.3, folds = 12, trim?: number): THREE.Group {
  const g = new THREE.Group(), s = slab(fit, waist, 0.12), s2 = slab(fit, Math.min(waist, -0.3), 0.15);
  const rx0 = Math.max(s.rx, s2.rx * 0.9) + 0.07, rz0 = Math.max(s.rz, 0.3) + 0.08;
  const pts: THREE.Vector2[] = [];
  const n = 8;
  for (let i = 0; i <= n; i++) { const t = i / n; pts.push(new THREE.Vector2(1 + flare * Math.pow(t, 1.4), waist + (hem - waist) * t)); }
  const geo = new THREE.LatheGeometry(pts, 40);
  const p = geo.getAttribute('position');
  for (let i = 0; i < p.count; i++) {                                           // folds: the radius waves round the skirt, more toward the hem
    const x = p.getX(i), z = p.getZ(i), y = p.getY(i), th = Math.atan2(z, x), t = (waist - y) / Math.max(0.01, waist - hem);
    const k = 1 + 0.045 * t * Math.cos(th * folds);
    p.setXYZ(i, x * k * rx0, y, z * k * rz0);
  }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, kind === 'plain' ? new THREE.MeshToonMaterial({ color: c1, side: THREE.DoubleSide }) : new THREE.MeshToonMaterial({ map: pattern(kind, c1, c2), side: THREE.DoubleSide }));
  if (kind !== 'plain') { const uv = geo.getAttribute('uv'); for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 4, uv.getY(i) * 1.5); }
  g.add(m);
  if (trim !== undefined) {                                                     // a trim band at the hem
    const tp = [new THREE.Vector2(1 + flare * 0.98, hem + 0.12), new THREE.Vector2(1 + flare * 1.02 + 0.015, hem + 0.12), new THREE.Vector2(1 + flare * 1.02 + 0.015, hem), new THREE.Vector2(1 + flare * 0.98, hem)];
    const tg = new THREE.LatheGeometry(tp, 40), tpos = tg.getAttribute('position');
    for (let i = 0; i < tpos.count; i++) { const x = tpos.getX(i), z = tpos.getZ(i), th = Math.atan2(z, x), k = 1 + 0.045 * Math.cos(th * folds); tpos.setXYZ(i, x * k * rx0, tpos.getY(i), z * k * rz0); }
    tg.computeVertexNormals(); g.add(new THREE.Mesh(tg, new THREE.MeshToonMaterial({ color: trim, side: THREE.DoubleSide })));
  }
  return g;
}

export interface ArmOptions { sleeve?: 'none' | 'short' | 'long' | 'puff' | 'bell'; color?: number; kind?: Pattern; c2?: number; cuff?: number | null; cuffH?: number; glove?: number; hand?: 'down' | 'hold' | 'both'; skin?: number; bracer?: number | null; fur?: boolean }

/** Two arms with sleeves, cuffs and hands, fitted to the letter. Returns the group and where the hands are. */
export function arms(fit: Fit, o: ArmOptions = {}): { group: THREE.Group; handR: THREE.Vector3; handL: THREE.Vector3 } {
  const g = new THREE.Group(), sh = slab(fit, 0.0, 0.12), shy = 0.0;
  const sleeve = o.sleeve ?? 'long';
  const sx = sh.maxX + 0.08, ex = Math.max(sx + 0.04, slab(fit, -0.3, 0.12).maxX + 0.13), hx = Math.max(ex, slab(fit, -0.5, 0.12).maxX + 0.12);   // the arms hang outside the body, wherever it is wider
  const skin = cm(o.skin ?? SKIN), cloth = o.color !== undefined ? (o.kind && o.kind !== 'plain' ? new THREE.MeshToonMaterial({ map: pattern(o.kind, o.color, o.c2 ?? 0xffffff) }) : cm(o.color)) : null;
  const hands: THREE.Vector3[] = [];
  for (const s of [1, -1]) {
    const hold = (s === 1 && o.hand !== 'down') || o.hand === 'both';
    const S = new THREE.Vector3(s * sx, shy, 0.02), E = new THREE.Vector3(s * ex, shy - 0.3, 0.1), H = new THREE.Vector3(s * hx, shy - 0.55, hold ? 0.22 : 0.14);
    if (hold) { E.set(s * (ex + 0.02), shy - 0.28, 0.14); H.set(s * (hx - 0.04), shy - 0.46, 0.32); }
    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(sleeve === 'puff' ? 0.17 : 0.115, 10, 8), sleeve === 'none' || !cloth ? skin : cloth); put(shoulder, g, S.x, S.y, S.z);
    const upper = limb(S, E, sleeve === 'puff' ? 0.15 : 0.105, sleeve === 'puff' ? 0.09 : 0.1, sleeve === 'none' || !cloth ? skin : cloth);
    const fore = limb(E, H, sleeve === 'long' || sleeve === 'puff' || sleeve === 'bell' ? (sleeve === 'bell' ? 0.12 : 0.095) : 0.085, sleeve === 'bell' ? 0.17 : sleeve === 'long' || sleeve === 'puff' ? 0.088 : 0.082, (sleeve === 'long' || sleeve === 'puff' || sleeve === 'bell') && cloth ? cloth : skin);
    const elbow = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), (sleeve === 'long' || sleeve === 'puff' || sleeve === 'bell') && cloth ? cloth : skin); put(elbow, g, E.x, E.y, E.z);
    g.add(upper, fore);
    if (sleeve === 'puff' && cloth) { const puff2 = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), cloth); puff2.scale.set(1, 1.2, 1); put(puff2, g, (S.x + E.x) / 2, (S.y + E.y) / 2, (S.z + E.z) / 2); }
    if (o.cuff !== null && o.cuff !== undefined && sleeve !== 'none') { const c = limb(H.clone().lerp(E, 0.08), H.clone().lerp(E, 0.32), 0.098, 0.098, cm(o.cuff), 10); g.add(c); }
    if (o.bracer) { const c = limb(H.clone().lerp(E, 0.1), H.clone().lerp(E, 0.45), 0.092, 0.092, cm(o.bracer), 10); g.add(c); }
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.115, 10, 8), o.glove !== undefined ? cm(o.glove) : skin); hand.scale.set(1, 1.1, 0.95); put(hand, g, H.x, H.y - 0.04, H.z);
    const thumb = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 5), o.glove !== undefined ? cm(o.glove) : skin); put(thumb, g, H.x - s * 0.07, H.y - 0.02, H.z + 0.07);
    hands.push(new THREE.Vector3(H.x, H.y - 0.04, H.z));
  }
  return { group: g, handR: hands[0], handL: hands[1] };
}

/** Boots / shoes / sandals on the bottom of the legs. */
export function shoes(fit: Fit, kind: 'boots' | 'shoes' | 'sandals' | 'sneakers' | 'wraps' | 'bare' | 'cowboy' | 'sabaton' | 'moccasins', c1: number, c2 = 0x3a2a1c): THREE.Group {
  const g = new THREE.Group();
  if (kind === 'bare') { g.add(layer(fit, { y0: FEET - 0.01, y1: FEET + 0.1, thick: 0.045, color: 0xf0d8c0 })); return g; }
  const h = kind === 'boots' || kind === 'cowboy' ? 0.3 : kind === 'wraps' || kind === 'sabaton' ? 0.26 : kind === 'sandals' ? 0.2 : 0.14;
  g.add(layer(fit, { y0: FEET - 0.01, y1: FEET + h, thick: kind === 'sandals' ? 0.04 : 0.06, color: kind === 'sandals' ? 0xf0d8c0 : c1 }));
  g.add(layer(fit, { y0: FEET - 0.02, y1: FEET + 0.05, thick: 0.085, color: kind === 'sneakers' ? 0xffffff : c2 }));                       // the sole sticks out a bit
  if (kind === 'sandals') for (const y of [FEET + 0.08, FEET + 0.15]) g.add(band(fit, y, 0.025, c1, 0.06));                                     // straps
  if (kind === 'wraps') for (let y = FEET + 0.05; y < FEET + 0.24; y += 0.06) g.add(band(fit, y, 0.02, c2, 0.075));
  if (kind === 'boots' || kind === 'cowboy') g.add(band(fit, FEET + h - 0.02, 0.04, c2, 0.075));
  if (kind === 'sneakers') g.add(band(fit, FEET + 0.1, 0.025, 0xe84a3a, 0.065));
  if (kind === 'cowboy') { const s = slab(fit, FEET + 0.1, 0.1); for (const sg of [-1, 1]) { const sp = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.008, 5, 8), cm(0xcfd5e2)); put(sp, g, s.cx + sg * s.rx * 0.6, FEET + 0.1, s.minZ - 0.07); sp.rotation.y = Math.PI / 2; } }
  return g;
}

/** The ground is this far below the middle of the letter (design units): legs and feet fill the gap under the letter. */
export const GROUND = -1.47;
export type ShoeKind = 'boots' | 'shoes' | 'sandals' | 'sneakers' | 'wraps' | 'bare' | 'cowboy' | 'sabaton' | 'moccasins';
export interface LegOptions { kind: ShoeKind; shoe: number; sole?: number; leg?: { c: number; kind?: Pattern; c2?: number } | null; short?: boolean }

/** Two legs and two feet under the letter: trousers or bare skin, with boots, shoes, sandals or sneakers. */
export function legsAndFeet(fit: Fit, o: LegOptions): THREE.Group {
  const g = new THREE.Group(), s = slab(fit, -0.7, 0.12), lx = Math.min(0.3, Math.max(0.15, s.rx * 0.5)), top = -0.78;
  const skin = cm(0xfff0de);
  const legMat = o.leg ? (o.leg.kind && o.leg.kind !== 'plain' ? new THREE.MeshToonMaterial({ map: pattern(o.leg.kind, o.leg.c, o.leg.c2 ?? 0xffffff) }) : cm(o.leg.c)) : skin;
  const sole = cm(o.sole ?? shade(o.shoe, 0.45)), shoeM = cm(o.shoe);
  const tall = o.kind === 'boots' || o.kind === 'cowboy' || o.kind === 'sabaton' ? 0.38 : o.kind === 'wraps' ? 0.3 : o.kind === 'moccasins' ? 0.2 : 0.1;
  for (const sg of [-1, 1]) {
    const x = s.cx + sg * lx, footTop = GROUND + 0.17, legBottom = GROUND + 0.1;
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.1, top - footTop + 0.04, 9), legMat); leg.position.set(x, (top + footTop) / 2, 0); g.add(leg);
    // the foot
    const foot = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 9), o.kind === 'sandals' || o.kind === 'bare' ? skin : shoeM); foot.scale.set(o.kind === 'sneakers' ? 0.27 : 0.25, 0.17, o.kind === 'cowboy' ? 0.5 : 0.46); foot.position.set(x, GROUND + 0.1, 0.1); g.add(foot);
    const sl = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.05, o.kind === 'cowboy' ? 0.5 : 0.46), sole); sl.position.set(x, GROUND + 0.03, 0.1); g.add(sl);
    if (o.kind === 'cowboy' || o.kind === 'boots') { const heel = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.06, 0.12), sole); heel.position.set(x, GROUND + 0.03 - 0.0, -0.1); heel.scale.y = 1.4; g.add(heel); }
    if (tall > 0.12) { const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.13, tall, 10), o.kind === 'wraps' ? cm(shade(o.shoe, 1.0)) : shoeM); shaft.position.set(x, GROUND + 0.1 + tall / 2, 0); g.add(shaft);
      const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.14, 0.07, 10), cm(shade(o.shoe, o.kind === 'sabaton' ? 1.25 : 0.8))); cuff.position.set(x, GROUND + 0.1 + tall, 0); g.add(cuff);
      if (o.kind === 'wraps') for (let k = 0; k < 4; k++) { const w = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.017, 4, 12).rotateX(Math.PI / 2), cm(o.sole ?? 0x6a4a2a)); w.position.set(x, GROUND + 0.18 + k * 0.07, 0); g.add(w); } }
    if (o.kind === 'sandals') for (let k = 0; k < 3; k++) { const st = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.016, 4, 10).rotateX(Math.PI / 2), shoeM); st.position.set(x, GROUND + 0.18 + k * 0.1, 0); g.add(st); const sp = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.3), shoeM); sp.position.set(x, GROUND + 0.1, 0.12); g.add(sp); }
    if (o.kind === 'sneakers') { const st = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.03, 0.2), cm(0xe84a3a)); st.position.set(x, GROUND + 0.2, 0.12); g.add(st); const tc = new THREE.Mesh(new THREE.SphereGeometry(0.5, 10, 8), cm(0xffffff)); tc.scale.set(0.24, 0.13, 0.17); tc.position.set(x, GROUND + 0.11, 0.3); g.add(tc); }
    if (o.kind === 'cowboy') { const sp = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.01, 4, 8), cm(0xcfd5e2)); sp.position.set(x, GROUND + 0.1, -0.2); sp.rotation.y = Math.PI / 2; g.add(sp); const spk = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.07, 4), cm(0xcfd5e2)); spk.position.set(x, GROUND + 0.1, -0.25); spk.rotation.x = -Math.PI / 2; g.add(spk); }
    void legBottom;
  }
  return g;
}

/** A ring of cloth round the neck: a collar, a ruff, a scarf, a necklace (letter-local, at the shoulders). */
export function collar(fit: Fit, y: number, kind: 'ruff' | 'collar' | 'scarf' | 'necklace' | 'fur' | 'cowl', color: number, color2 = 0xffffff): THREE.Group {
  const g = new THREE.Group(), s = slab(fit, y, 0.1);
  const rx = s.rx + 0.07, rz = Math.max(s.rz, 0.28) + 0.06;
  const ring = (r: number, tube: number, yy: number, col: number, sx = 1, sz = 1) => { const t = new THREE.Mesh(new THREE.TorusGeometry(1, tube / r, 6, 24).rotateX(Math.PI / 2), cm(col)); t.scale.set(rx * r * sx, rx * r, rz * r * sz); put(t, g, s.cx, yy, 0); return t; };
  if (kind === 'ruff') { for (let i = 0; i < 4; i++) { const t = ring(1 + i * 0.045, 0.06, y + 0.06 - i * 0.045, i % 2 ? color2 : color); t.scale.y = rx * 0.5; } }
  else if (kind === 'collar') { ring(1.05, 0.05, y, color); const f1 = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.15, 0.03), cm(color)); put(f1, g, s.cx - 0.12, y - 0.05, s.maxZ + 0.08); f1.rotation.z = 0.5; const f2 = f1.clone(); f2.position.x = s.cx + 0.12; f2.rotation.z = -0.5; g.add(f2); }
  else if (kind === 'scarf') { ring(1.06, 0.08, y, color); const tail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.45, 0.04), cm(color)); put(tail, g, s.cx + 0.18, y - 0.25, s.maxZ + 0.09); const st = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, 0.045), cm(color2)); put(st, g, s.cx + 0.18, y - 0.35, s.maxZ + 0.09); }
  else if (kind === 'fur') { for (let i = 0; i < 3; i++) { const t = ring(1.1 + i * 0.03, 0.1, y - i * 0.03, i % 2 ? color2 : color); t.scale.y = rx * 0.7; } }
  else if (kind === 'cowl') { const t = ring(1.12, 0.12, y, color); t.scale.y = rx * 0.9; ring(1.0, 0.1, y - 0.1, color); }
  else { const n = 14; for (let i = 0; i < n; i++) { const a = Math.PI + (i / (n - 1)) * Math.PI; const b = new THREE.Mesh(new THREE.SphereGeometry(0.034, 6, 5), cm(i % 3 === 1 ? color2 : color)); put(b, g, s.cx + Math.cos(a) * (rx + 0.04), y - 0.02 - Math.sin(a) * 0 - (0.12 - Math.abs(Math.cos(a)) * 0.1) * 0.6, Math.sin(a) < 0 ? s.maxZ + 0.07 + Math.sin(a) * 0.0 : 0); b.position.z = s.maxZ + 0.04 - Math.abs(Math.cos(a)) * (s.maxZ - 0.1); } }
  return g;
}

/** A cape or cloak hanging from the shoulders behind, curved, with a clasp. */
export function cape(fit: Fit, color: number, o: { length?: number; kind?: Pattern; c2?: number; lining?: number; clasp?: number; fur?: number; shoulders?: boolean } = {}): THREE.Group {
  const g = new THREE.Group(), top = 0.24, len = o.length ?? 1.0, s = slab(fit, 0.1, 0.12), w = (s.rx + 0.18) * 2, bottomW = w + 0.55;
  const geo = new THREE.PlaneGeometry(1, 1, 10, 8), p = geo.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) + 0.5, v = 0.5 - p.getY(i), width = w + (bottomW - w) * v;                  // v: 0 at the neck, 1 at the hem
    const x = (u - 0.5) * width, y = top - v * len, edge = Math.pow(Math.abs(u - 0.5) * 2, 2);
    const z = s.minZ - 0.09 - 0.16 * v + 0.16 * edge * (1 - 0.3 * v) + Math.sin(u * 16 + v * 2) * 0.014 * v;   // hangs behind, its edges wrap round the shoulders, ripples at the hem
    p.setXYZ(i, x + s.cx, y, z);
  }
  geo.computeVertexNormals();
  const mat = o.kind && o.kind !== 'plain' ? new THREE.MeshToonMaterial({ map: pattern(o.kind, color, o.c2 ?? 0xffffff), side: THREE.DoubleSide }) : new THREE.MeshToonMaterial({ color, side: THREE.DoubleSide });
  g.add(new THREE.Mesh(geo, mat));
  if (o.lining !== undefined) { const lg = geo.clone(); const lp = lg.getAttribute('position'); for (let i = 0; i < lp.count; i++) lp.setZ(i, lp.getZ(i) + 0.012); const lm = new THREE.Mesh(lg, new THREE.MeshToonMaterial({ color: o.lining, side: THREE.DoubleSide })); g.add(lm); }
  if (o.fur !== undefined) { const fr = new THREE.Mesh(new THREE.BoxGeometry(w + 0.1, 0.14, 0.09), cm(o.fur)); put(fr, g, s.cx, top, s.minZ - 0.1); }
  if (o.clasp !== undefined) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.03, 12).rotateX(Math.PI / 2), cm(o.clasp)); put(c, g, s.cx + s.rx * 0.65, top - 0.04, s.maxZ + 0.08); const c2 = c.clone(); c2.position.x = s.cx - s.rx * 0.65; g.add(c2); const chain = new THREE.Mesh(new THREE.BoxGeometry(s.rx * 1.3, 0.02, 0.02), cm(o.clasp)); put(chain, g, s.cx, top - 0.05, s.maxZ + 0.08); }
  return g;
}

// ================================================================ hats, hair and head things
export type HatKind = 'cowboy' | 'tricorn' | 'crown' | 'laurel' | 'romanHelm' | 'kettle' | 'greatHelm' | 'morion' | 'hardhat' | 'bandana' | 'feathers' | 'straw' | 'bonnet' | 'coif' | 'hood' | 'flatcap' | 'tophat' | 'chef' | 'conductor' | 'sailor' | 'beanie' | 'turban' | 'circlet' | 'fur' | 'headband' | 'bicorne' | 'cap' | 'hair' | 'pigtails' | 'horned' | 'gladiator' | 'plume' | 'spacehelmet' | 'antennae';

function lathe(profile: [number, number][], m: THREE.Material, seg = 24): THREE.Mesh {
  return new THREE.Mesh(new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), seg), m);
}
const dm = (c: number) => new THREE.MeshToonMaterial({ color: c, side: THREE.DoubleSide });

/** The head frame (where hats go) of a letter. */
export function headFrame(fit: Fit) {
  const s = slab(fit, 0.6, 0.18), top = fit.bb.max.y - 0.01;
  return { y: top, cx: s.cx, rx: Math.max(0.3, s.rx), rz: Math.max(0.28, s.rz) };
}

export function hat(fit: Fit, kind: HatKind, c1: number, c2 = 0x2b2118, c3 = 0xffffff): THREE.Group {
  const g = new THREE.Group(), h = headFrame(fit), R = Math.max(0.34, h.rx + 0.06), y = h.y - 0.06;
  const wrap = new THREE.Group(); wrap.position.set(h.cx, y, 0); g.add(wrap);
  const main = dm(c1), alt = dm(c2), third = dm(c3);
  switch (kind) {
    case 'cowboy': {
      const crown = lathe([[0.01, 0.36], [R * 0.52, 0.34], [R * 0.64, 0.3], [R * 0.7, 0.12], [R * 0.72, 0]], main); wrap.add(crown);
      const dent = lathe([[0.01, 0.31], [R * 0.2, 0.29], [R * 0.3, 0.32], [R * 0.3, 0.36], [0.01, 0.36]], alt); wrap.add(dent);          // the dent in the crown
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(R * 1.55, R * 1.55, 0.04, 28, 1), main);
      const bp = brim.geometry.getAttribute('position');
      for (let i = 0; i < bp.count; i++) { const x = bp.getX(i), z = bp.getZ(i); bp.setY(i, bp.getY(i) + 0.17 * (x / (R * 1.55)) ** 2 - 0.05 * (z / (R * 1.55)) ** 2); }
      brim.geometry.computeVertexNormals(); wrap.add(brim);
      const bandR = lathe([[R * 0.705, 0.06], [R * 0.72, 0.06], [R * 0.72, 0.13], [R * 0.705, 0.13]], alt); wrap.add(bandR); break;
    }
    case 'tricorn': {
      const crown = lathe([[0.01, 0.3], [R * 0.6, 0.26], [R * 0.7, 0.05], [R * 0.7, 0]], main); wrap.add(crown);
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(R * 1.55, R * 1.55, 0.05, 3), main); brim.rotation.y = Math.PI / 2; brim.position.y = 0.04; wrap.add(brim);
      for (let k = 0; k < 3; k++) { const a = k * Math.PI * 2 / 3 + Math.PI / 2; const e = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.12, R * 1.0), alt); e.position.set(Math.cos(a) * R * 0.95 * 0.8, 0.1, Math.sin(a) * R * 0.95 * 0.8); e.rotation.y = -a + Math.PI / 2; wrap.add(e); }
      const cock = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 5), third); cock.position.set(R * 0.55, 0.28, 0); wrap.add(cock);
      const feather = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.55, 5), third); feather.position.set(R * 0.5, 0.45, 0.1); feather.rotation.z = -0.9; wrap.add(feather); break;
    }
    case 'bicorne': { const crown = lathe([[0.01, 0.26], [R * 0.6, 0.22], [R * 0.7, 0]], main); wrap.add(crown); const wing = new THREE.Mesh(new THREE.CylinderGeometry(R * 1.25, R * 1.25, 0.12, 4, 1).scale(0.45, 1, 1.2), main); wing.position.y = 0.18; wrap.add(wing); const cock = new THREE.Mesh(new THREE.CircleGeometry(0.08, 8), third); cock.position.set(0, 0.18, R * 1.0); wrap.add(cock); break; }
    case 'crown': {
      const band = lathe([[R * 0.7, 0], [R * 0.76, 0], [R * 0.76, 0.18], [R * 0.7, 0.18]], main); wrap.add(band);
      const velvet = lathe([[0.01, 0.34], [R * 0.55, 0.3], [R * 0.7, 0.18]], alt); wrap.add(velvet);
      for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; const sp = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.24 + (i % 2) * 0.08, 5), main); sp.position.set(Math.cos(a) * R * 0.74, 0.28, Math.sin(a) * R * 0.74); wrap.add(sp); const jw = new THREE.Mesh(new THREE.SphereGeometry(0.038, 6, 5), third); jw.position.set(Math.cos(a) * R * 0.77, 0.09, Math.sin(a) * R * 0.77); wrap.add(jw); }
      const top = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), main); top.position.y = 0.36; wrap.add(top); break;
    }
    case 'circlet': { const band = lathe([[R * 0.7, 0.04], [R * 0.74, 0.04], [R * 0.74, 0.11], [R * 0.7, 0.11]], main); wrap.add(band); const jw = new THREE.Mesh(new THREE.OctahedronGeometry(0.05), third); jw.position.set(0, 0.1, R * 0.76); wrap.add(jw); break; }
    case 'laurel': { for (let i = 0; i < 20; i++) { const a = Math.PI * 0.12 + i / 19 * Math.PI * 1.76; const lf = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.2, 4), main); lf.position.set(-Math.cos(a) * R * 0.78, 0.07 + (i % 2) * 0.03, -Math.sin(a) * R * 0.78 * -1); lf.rotation.z = (i % 2 ? 1 : -1) * 0.5; lf.rotation.y = a; wrap.add(lf); } const ring = new THREE.Mesh(new THREE.TorusGeometry(R * 0.77, 0.012, 4, 24).rotateX(Math.PI / 2), alt); ring.position.y = 0.06; wrap.add(ring); break; }
    case 'romanHelm': {
      const dome = lathe([[0.01, 0.38], [R * 0.6, 0.34], [R * 0.78, 0.2], [R * 0.8, 0]], main); wrap.add(dome);
      const peak = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.85, R * 0.85, 0.04, 20, 1, false, -0.9, 1.8), main); peak.position.set(0, 0.0, 0); wrap.add(peak);
      const nape = new THREE.Mesh(new THREE.BoxGeometry(R * 1.5, 0.16, 0.06), main); nape.position.set(0, -0.04, -R * 0.85); nape.rotation.x = 0.4; wrap.add(nape);
      for (const s of [-1, 1]) { const ch = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.28, R * 0.7), main); ch.position.set(s * R * 0.8, -0.1, R * 0.15); wrap.add(ch); }
      const crest = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.34, R * 1.4), alt); crest.position.set(0, 0.46, 0); wrap.add(crest);
      for (let i = 0; i < 9; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.12, 0.06), alt); b.position.set(0, 0.68, -R * 0.62 + i * (R * 1.24 / 8)); wrap.add(b); } break;
    }
    case 'gladiator': {
      const dome = lathe([[0.01, 0.3], [R * 0.7, 0.28], [R * 0.82, 0.1], [R * 0.82, -0.05]], main); wrap.add(dome);
      const grille = new THREE.Mesh(new THREE.BoxGeometry(R * 1.3, 0.34, 0.04), alt); grille.position.set(0, -0.12, R * 0.75); wrap.add(grille);
      for (let i = -3; i <= 3; i++) { const bar = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.34, 0.05), main); bar.position.set(i * R * 0.17, -0.12, R * 0.78); wrap.add(bar); }
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.24, R * 1.2), third); fin.position.set(0, 0.4, 0); wrap.add(fin); break;
    }
    case 'kettle': { const dome = lathe([[0.01, 0.3], [R * 0.6, 0.27], [R * 0.74, 0.1], [R * 0.76, 0.02]], main); wrap.add(dome); const brim = new THREE.Mesh(new THREE.CylinderGeometry(R * 1.3, R * 1.45, 0.04, 24), main); brim.position.y = 0.02; wrap.add(brim); const rib = new THREE.Mesh(new THREE.TorusGeometry(R * 0.75, 0.025, 5, 20).rotateX(Math.PI / 2), alt); rib.position.y = 0.06; wrap.add(rib); break; }
    case 'greatHelm': { const body = lathe([[R * 0.9, -0.28], [R * 0.9, 0.3], [R * 0.7, 0.42], [0.01, 0.46]], main); wrap.add(body); const slit = new THREE.Mesh(new THREE.BoxGeometry(R * 1.3, 0.04, 0.05), new THREE.MeshBasicMaterial({ color: 0x0a0a0e })); slit.position.set(0, 0.04, R * 0.9); wrap.add(slit); const vs = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.4, 0.05), new THREE.MeshBasicMaterial({ color: 0x0a0a0e })); vs.position.set(0, -0.1, R * 0.9); wrap.add(vs); const plume = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.5, 6), third); plume.position.set(0, 0.7, -0.1); plume.rotation.x = -0.4; wrap.add(plume); break; }
    case 'morion': {
      const dome = lathe([[0.01, 0.34], [R * 0.58, 0.3], [R * 0.74, 0.12], [R * 0.76, 0.02]], main); wrap.add(dome);
      const comb = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.14, R * 1.5), main); comb.position.set(0, 0.34, 0); wrap.add(comb);
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(R * 1.2, R * 1.3, 0.035, 24), main); brim.position.y = 0.01;
      const bp = brim.geometry.getAttribute('position'); for (let i = 0; i < bp.count; i++) { const z = bp.getZ(i); bp.setY(i, bp.getY(i) + 0.2 * (z / (R * 1.3)) ** 2); } brim.geometry.computeVertexNormals(); wrap.add(brim);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(R * 0.76, 0.02, 5, 20).rotateX(Math.PI / 2), alt); rim.position.y = 0.05; wrap.add(rim); break;
    }
    case 'spacehelmet': {                                                                                 // a glass bubble round the head, a ring at the neck and a little antenna
      const glass = new THREE.Mesh(new THREE.SphereGeometry(R * 1.28, 16, 12), new THREE.MeshToonMaterial({ color: 0xbfeaff, transparent: true, opacity: 0.32, depthWrite: false })); glass.position.y = -0.2; wrap.add(glass);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(R * 1.0, 0.05, 6, 20).rotateX(Math.PI / 2), main); ring.position.y = -0.52; wrap.add(ring);
      const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.32, 5), alt); ant.position.set(R * 0.5, 0.44, 0); wrap.add(ant);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), new THREE.MeshBasicMaterial({ color: c3 })); bulb.position.set(R * 0.5, 0.62, 0); wrap.add(bulb); break;
    }
    case 'antennae': {                                                                                   // two bendy stalks with glowing balls
      for (const sd of [-1, 1]) { const st = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 0.55, 5), main); st.position.set(sd * R * 0.42, 0.28, 0); st.rotation.z = -sd * 0.35; wrap.add(st); const b = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), new THREE.MeshBasicMaterial({ color: c2 })); b.position.set(sd * R * 0.42 + sd * 0.1, 0.58, 0); wrap.add(b); } break;
    }
    case 'hardhat': { const dome = lathe([[0.01, 0.3], [R * 0.7, 0.26], [R * 0.78, 0.06], [R * 0.8, 0]], main); wrap.add(dome); const brim = new THREE.Mesh(new THREE.CylinderGeometry(R * 1.0, R * 1.0, 0.03, 20), main); brim.position.set(0, 0, R * 0.12); wrap.add(brim); const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.05, R * 1.4), main); ridge.position.y = 0.3; wrap.add(ridge); const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.1, 10).rotateX(Math.PI / 2), third); lamp.position.set(0, 0.2, R * 0.78); wrap.add(lamp); const glass = new THREE.Mesh(new THREE.CircleGeometry(0.07, 10), new THREE.MeshBasicMaterial({ color: 0xffeeaa })); glass.position.set(0, 0.2, R * 0.78 + 0.055); wrap.add(glass); break; }
    case 'bandana': { const cl = lathe([[R * 0.7, 0.0], [R * 0.76, 0.0], [R * 0.76, 0.2], [R * 0.7, 0.24], [0.01, 0.24]], main); wrap.add(cl); const knot = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), main); knot.position.set(-R * 0.1, 0.05, -R * 0.8); wrap.add(knot); for (const s of [-1, 1]) { const tl = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.26, 0.03), main); tl.position.set(s * 0.06 - R * 0.1, -0.12, -R * 0.82); tl.rotation.z = s * 0.2; wrap.add(tl); } break; }
    case 'headband': { const band = lathe([[R * 0.7, 0.02], [R * 0.75, 0.02], [R * 0.75, 0.12], [R * 0.7, 0.12]], main); wrap.add(band); const b2 = lathe([[R * 0.755, 0.05], [R * 0.76, 0.05], [R * 0.76, 0.09], [R * 0.755, 0.09]], alt); wrap.add(b2); break; }
    case 'feathers': { const band = lathe([[R * 0.7, 0.02], [R * 0.75, 0.02], [R * 0.75, 0.12], [R * 0.7, 0.12]], alt); wrap.add(band); const cols = [c1, c3, c1, c3, c1]; for (let i = 0; i < 9; i++) { const a = -0.9 + i * 0.225; const f = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.62 - Math.abs(i - 4) * 0.05, 5), dm(cols[i % 5])); f.scale.z = 0.3; f.position.set(Math.sin(a) * R * 0.85, 0.42, -0.12 + Math.cos(a) * -0.1); f.rotation.z = -a * 0.9; wrap.add(f); } break; }
    case 'straw': { const crown = lathe([[0.01, 0.3], [R * 0.55, 0.28], [R * 0.64, 0.1], [R * 0.66, 0]], main); wrap.add(crown); const brim = new THREE.Mesh(new THREE.CylinderGeometry(R * 1.5, R * 1.5, 0.03, 28), main); const bp = brim.geometry.getAttribute('position'); for (let i = 0; i < bp.count; i++) { const rr = Math.hypot(bp.getX(i), bp.getZ(i)); bp.setY(i, bp.getY(i) - 0.06 * (rr / (R * 1.5)) ** 2); } brim.geometry.computeVertexNormals(); wrap.add(brim); const rib = lathe([[R * 0.66, 0.05], [R * 0.69, 0.05], [R * 0.69, 0.11], [R * 0.66, 0.11]], alt); wrap.add(rib); break; }
    case 'bonnet': { const dome = lathe([[0.01, 0.3], [R * 0.7, 0.24], [R * 0.82, 0.02]], main); wrap.add(dome); const brimf = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.9, R * 1.0, 0.18, 16, 1, true, -1.3, 2.6), main); brimf.position.set(0, 0.04, R * 0.3); wrap.add(brimf); const bow = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.03, 5, 8), alt); bow.position.set(R * 0.3, 0.05, R * 0.78); wrap.add(bow); break; }
    case 'coif': { const dome = lathe([[0.01, 0.32], [R * 0.74, 0.26], [R * 0.84, 0.04], [R * 0.84, -0.12]], main); wrap.add(dome); const tie = new THREE.Mesh(new THREE.BoxGeometry(R * 1.2, 0.03, 0.03), alt); tie.position.set(0, -0.1, R * 0.82); wrap.add(tie); break; }
    case 'hood': { const hd = lathe([[R * 0.95, -0.1], [R * 0.95, 0.12], [R * 0.7, 0.34], [0.01, 0.42]], main); wrap.add(hd); const tail = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.7, 6), main); tail.position.set(0, 0.0, -R * 0.9); tail.rotation.x = -2.4; wrap.add(tail); break; }
    case 'flatcap': { const cap = lathe([[0.01, 0.2], [R * 0.7, 0.18], [R * 0.82, 0.02]], main); cap.scale.set(1.05, 1, 1.1); wrap.add(cap); const peak = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.5, R * 0.55, 0.025, 12, 1, false, -1.2, 2.4), alt); peak.position.set(0, 0.02, R * 0.78); peak.scale.set(1, 1, 1.0); wrap.add(peak); break; }
    case 'cap': { const cap = lathe([[0.01, 0.3], [R * 0.7, 0.24], [R * 0.78, 0.0]], main); wrap.add(cap); const peak = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.55, R * 0.6, 0.03, 12, 1, false, -1.0, 2.0), alt); peak.position.set(0, 0.02, R * 0.8); wrap.add(peak); const btn = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 5), alt); btn.position.y = 0.31; wrap.add(btn); break; }
    case 'tophat': { const crown = lathe([[0.01, 0.62], [R * 0.62, 0.62], [R * 0.62, 0.0]], main); wrap.add(crown); const brim = new THREE.Mesh(new THREE.CylinderGeometry(R * 1.05, R * 1.05, 0.04, 22), main); brim.position.y = 0.0; wrap.add(brim); const rb = lathe([[R * 0.62, 0.04], [R * 0.645, 0.04], [R * 0.645, 0.16], [R * 0.62, 0.16]], alt); wrap.add(rb); break; }
    case 'chef': { const base = lathe([[R * 0.6, 0], [R * 0.64, 0], [R * 0.64, 0.18], [R * 0.6, 0.18]], main); wrap.add(base); for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; const pf = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), main); pf.position.set(Math.cos(a) * R * 0.38, 0.4, Math.sin(a) * R * 0.38); wrap.add(pf); } const top = new THREE.Mesh(new THREE.SphereGeometry(0.26, 8, 6), main); top.position.y = 0.5; wrap.add(top); break; }
    case 'conductor': { const cap = lathe([[0.01, 0.26], [R * 0.76, 0.2], [R * 0.8, 0.0]], main); wrap.add(cap); const peak = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.55, R * 0.6, 0.03, 12, 1, false, -1.0, 2.0), alt); peak.position.set(0, 0.0, R * 0.8); wrap.add(peak); const bd = lathe([[R * 0.8, 0.0], [R * 0.82, 0.0], [R * 0.82, 0.09], [R * 0.8, 0.09]], third); wrap.add(bd); const badge = new THREE.Mesh(new THREE.CircleGeometry(0.06, 8), third); badge.position.set(0, 0.1, R * 0.83); wrap.add(badge); break; }
    case 'sailor': { const cap = lathe([[0.01, 0.2], [R * 0.74, 0.16], [R * 0.74, 0.0]], main); wrap.add(cap); const rim = lathe([[R * 0.72, 0.0], [R * 0.82, 0.0], [R * 0.82, 0.07], [R * 0.72, 0.07]], alt); wrap.add(rim); const pom = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 5), alt); pom.position.y = 0.22; wrap.add(pom); break; }
    case 'beanie': { const cap = lathe([[0.01, 0.34], [R * 0.7, 0.28], [R * 0.8, 0.02]], main); wrap.add(cap); const cuff = lathe([[R * 0.8, 0], [R * 0.86, 0], [R * 0.86, 0.12], [R * 0.8, 0.12]], alt); wrap.add(cuff); const pom = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), alt); pom.position.y = 0.38; wrap.add(pom); break; }
    case 'turban': { for (let i = 0; i < 4; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(R * (0.72 - i * 0.04), 0.1, 6, 20).rotateX(Math.PI / 2), i % 2 ? alt : main); t.position.y = 0.04 + i * 0.1; wrap.add(t); } const top = new THREE.Mesh(new THREE.SphereGeometry(R * 0.5, 10, 8), main); top.position.y = 0.36; top.scale.y = 0.8; wrap.add(top); break; }
    case 'fur': { for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; const p = new THREE.Mesh(new THREE.SphereGeometry(0.1, 6, 5), i % 3 ? main : alt); p.position.set(Math.cos(a) * R * 0.72, 0.1, Math.sin(a) * R * 0.72); wrap.add(p); } const top = new THREE.Mesh(new THREE.SphereGeometry(R * 0.7, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2), main); top.position.y = 0.1; wrap.add(top); break; }
    case 'horned': { const dome = lathe([[0.01, 0.32], [R * 0.64, 0.28], [R * 0.8, 0.1], [R * 0.82, 0]], main); wrap.add(dome); for (const s of [-1, 1]) { const hn = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.6, 7), alt); hn.position.set(s * R * 0.85, 0.35, 0); hn.rotation.z = -s * 0.85; wrap.add(hn); } const nose = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.3, 0.04), main); nose.position.set(0, -0.12, R * 0.8); wrap.add(nose); break; }
    case 'plume': { const feather = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.7, 5), main); feather.scale.z = 0.35; feather.position.set(R * 0.6, 0.35, 0); feather.rotation.z = -0.7; wrap.add(feather); break; }
    case 'pigtails': { for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.4, 4, 8), main); b.position.set(s * (R * 0.8), -0.1, -0.02); b.rotation.z = s * 0.1; wrap.add(b); const rb = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), alt); rb.position.set(s * (R * 0.8), 0.14, -0.02); wrap.add(rb); } const cap = lathe([[0.01, 0.26], [R * 0.72, 0.2], [R * 0.78, 0.0]], main); wrap.add(cap); break; }
    case 'hair': { const cap = lathe([[0.01, 0.3], [R * 0.74, 0.24], [R * 0.82, 0.02], [R * 0.8, -0.12]], main); wrap.add(cap); const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.3, 6), main); tuft.position.set(-R * 0.1, 0.38, 0.05); tuft.rotation.z = 0.4; wrap.add(tuft); break; }
  }
  return g;
}

// ================================================================ things held in the hand
export type PropKind = 'staff' | 'orbstaff' | 'eaglestaff' | 'sceptre' | 'spear' | 'hammer' | 'ladle' | 'lantern' | 'basket' | 'scroll' | 'bag' | 'rope' | 'spyglass' | 'bonestaff' | 'sword' | 'shovel' | 'pick' | 'broom' | 'clipboard' | 'tablet' | 'wrench' | 'lasso' | 'flag' | 'cup' | 'fish' | 'club' | 'loaf' | 'rake' | 'feathered' | 'comb' | 'scissors' | 'crate' | 'tray' | 'pistol' | 'dynamite' | 'dagger' | 'shield' | 'axe';
/** Something to hold. (0,0,0) is the hand; the thing stands up from it. */
export function prop(kind: PropKind, c1 = 0x7a5230, c2 = 0xe2b23a): THREE.Group {
  const g = new THREE.Group(), wood = cm(c1), metal = cm(0x8a909c), gold = cm(c2), dark = cm(0x3a2a1c);
  const shaft = (len: number, r = 0.035, below = 0.6, m: THREE.Material = wood) => { const s = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.15, len + below, 8), m); s.position.y = (len - below) / 2; g.add(s); return s; };
  switch (kind) {
    case 'staff': shaft(1.5); break;
    case 'orbstaff': shaft(1.45); { const o = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), gold); o.position.y = 1.55; g.add(o); const cl = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.02, 5, 12).rotateX(Math.PI / 2), gold); cl.position.y = 1.43; g.add(cl); } break;
    case 'sceptre': shaft(0.9, 0.03, 0.35, gold); { const o = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 10), cm(0x2f9bdc)); o.position.y = 0.98; g.add(o); const cr = new THREE.Mesh(new THREE.OctahedronGeometry(0.06), gold); cr.position.y = 1.12; g.add(cr); } break;
    case 'eaglestaff': shaft(1.4); { const b = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.1, 0.1), gold); b.position.y = 1.45; g.add(b); const e = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), gold); e.position.y = 1.58; g.add(e); const bk = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.12, 5), gold); bk.position.set(0, 1.58, 0.1); bk.rotation.x = Math.PI / 2; g.add(bk); for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.04, 0.12), gold); w.position.set(s * 0.2, 1.6, 0); w.rotation.z = s * 0.4; g.add(w); } } break;
    case 'bonestaff': shaft(1.4); { const sk = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), cm(0xfff3d6)); sk.position.y = 1.5; sk.scale.set(1, 0.9, 1.1); g.add(sk); for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 5), dark); e.position.set(s * 0.045, 1.52, 0.11); g.add(e); } for (let i = 0; i < 3; i++) { const f = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.2, 4), cm(i % 2 ? 0xe8452c : 0xfff3d6)); f.position.set(-0.1 + i * 0.1, 1.28, 0); f.rotation.z = 3.0 + i * 0.1; g.add(f); } } break;
    case 'feathered': shaft(1.4); for (let i = 0; i < 4; i++) { const f = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.3, 4), cm([0xe8452c, 0xffd23a, 0x2f9bdc, 0x18a374][i])); f.position.set(Math.sin(i * 1.6) * 0.07, 1.5, Math.cos(i * 1.6) * 0.07); f.rotation.z = Math.sin(i) * 0.4; g.add(f); } break;
    case 'spear': shaft(1.9, 0.03, 0.7); { const t = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.34, 6), metal); t.position.y = 2.05; g.add(t); const w = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.1, 6), dark); w.position.y = 1.85; g.add(w); } break;
    case 'hammer': shaft(0.7, 0.03, 0.25); { const h = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.2, 0.2), metal); h.position.y = 0.8; g.add(h); } break;
    case 'ladle': shaft(0.7, 0.022, 0.2, metal); { const b = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2), metal); b.position.y = 0.7; b.rotation.x = Math.PI; g.add(b); } break;
    case 'lantern': { const ch = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.25, 4), dark); ch.position.y = 0.1; g.add(ch); const box = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.28, 0.2), new THREE.MeshBasicMaterial({ color: 0xffd23a })); box.position.y = -0.1; g.add(box); const fr = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.04, 0.22), dark); fr.position.y = 0.06; g.add(fr); const fr2 = fr.clone(); fr2.position.y = -0.27; g.add(fr2); } break;
    case 'basket': { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.16, 0.2, 12), cm(0xc9a46a)); b.position.y = -0.1; g.add(b); const h = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.015, 5, 14, Math.PI), cm(0xa8844a)); h.position.y = 0.0; g.add(h); for (let i = 0; i < 3; i++) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.07, 7, 6), cm([0xe8452c, 0xffd23a, 0x6aa84a][i])); f.position.set(-0.07 + i * 0.07, 0.03, (i % 2) * 0.05); g.add(f); } } break;
    case 'scroll': { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.38, 8).rotateZ(Math.PI / 2 * 0), cm(0xf4ead0)); r.position.y = 0.05; g.add(r); for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.03, 8), wood); e.position.y = 0.05 + s * 0.2; g.add(e); } const rb = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.04, 8), cm(0xb02a2a)); rb.position.y = 0.05; g.add(rb); } break;
    case 'bag': { const b = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), cm(c1)); b.scale.set(1, 1.1, 0.8); b.position.y = -0.2; g.add(b); const t = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.02, 5, 10), dark); t.position.y = 0.0; t.rotation.x = Math.PI / 2; g.add(t); } break;
    case 'rope': { for (let i = 0; i < 3; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.14 + i * 0.01, 0.028, 5, 12), cm(0xc9a46a)); t.position.y = -0.05 - i * 0.045; t.rotation.x = Math.PI / 2; g.add(t); } } break;
    case 'spyglass': { const t1 = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.4, 8), cm(0x7a4a22)); t1.position.y = 0.05; t1.rotation.x = 1.0; g.add(t1); const t2 = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.12, 8), gold); t2.position.set(0, 0.2, 0.17); t2.rotation.x = 1.0; g.add(t2); } break;
    case 'sword': { const b = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.0, 0.03), cm(0xdfe5f0)); b.position.y = 0.62; g.add(b); const tip = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.18, 4), cm(0xdfe5f0)); tip.position.y = 1.2; g.add(tip); const gd = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.06, 0.07), gold); gd.position.y = 0.1; g.add(gd); const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.2, 6), dark); hl.position.y = -0.02; g.add(hl); } break;
    case 'shovel': shaft(1.1, 0.03, 0.4); { const b = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.3, 0.03), metal); b.position.y = -0.55; g.add(b); } break;
    case 'pick': shaft(1.0, 0.03, 0.4); { const h = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.07, 0.07), metal); h.position.y = 1.0; g.add(h); for (const s of [-1, 1]) { const t = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.2, 5), metal); t.position.set(s * 0.43, 1.0, 0); t.rotation.z = -s * Math.PI / 2; g.add(t); } } break;
    case 'broom': shaft(1.3, 0.03, 0.4); { const b = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.5, 8), cm(0xc9a46a)); b.position.y = -0.7; b.rotation.x = Math.PI; g.add(b); } break;
    case 'clipboard': { const b = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.4, 0.03), cm(0x8a5a30)); b.position.set(0.05, 0.08, 0.1); g.add(b); const p = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.34, 0.032), cm(0xffffff)); p.position.set(0.05, 0.08, 0.11); g.add(p); } break;
    case 'tablet': { const b = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.24, 0.025), cm(0x2b2f3a)); b.position.set(0.05, 0.08, 0.1); g.add(b); const s = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.2, 0.027), new THREE.MeshBasicMaterial({ color: 0x4fb3ff })); s.position.set(0.05, 0.08, 0.102); g.add(s); } break;
    case 'wrench': shaft(0.7, 0.03, 0.2, metal); { const h = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.03, 6, 10, Math.PI * 1.5), metal); h.position.y = 0.78; g.add(h); } break;
    case 'lasso': { for (let i = 0; i < 3; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.02, 5, 14), cm(0xc9a46a)); t.position.y = -0.1 - i * 0.035; t.rotation.x = Math.PI / 2; g.add(t); } } break;
    case 'flag': shaft(1.5); { const f = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.35), new THREE.MeshToonMaterial({ color: c2, side: THREE.DoubleSide })); f.position.set(0.25, 1.35, 0); g.add(f); } break;
    case 'cup': { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.05, 0.14, 10), gold); c.position.y = 0.05; g.add(c); } break;
    case 'fish': { const b = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 6), cm(0xcfe6f0)); b.scale.set(0.5, 0.5, 1.5); b.position.y = -0.15; g.add(b); const t = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.18, 4), cm(0xcfe6f0)); t.position.set(0, -0.15, -0.28); t.rotation.x = -Math.PI / 2; g.add(t); } break;
    case 'club': shaft(0.9, 0.04, 0.3); { const h = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), wood); h.position.y = 1.0; h.scale.y = 1.3; g.add(h); } break;
    case 'loaf': { const l = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 6), cm(0xc98a4a)); l.scale.set(1.4, 0.7, 0.8); l.position.y = 0.0; g.add(l); } break;
    case 'rake': shaft(1.3, 0.03, 0.4); { const h = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.05, 0.05), wood); h.position.y = 1.3; g.add(h); for (let i = -2; i <= 2; i++) { const t = new THREE.Mesh(new THREE.ConeGeometry(0.015, 0.14, 4), metal); t.position.set(i * 0.09, 1.2, 0); t.rotation.x = Math.PI; g.add(t); } } break;
    case 'comb': { const c = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.05, 0.02), cm(0x2b2f3a)); c.position.y = 0.05; g.add(c); } break;
    case 'scissors': { for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.24, 0.015), metal); b.position.set(s * 0.025, 0.14, 0); b.rotation.z = s * 0.15; g.add(b); } } break;
    case 'crate': { const b = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.26, 0.26), wood); b.position.set(0, -0.05, 0.1); g.add(b); const lid = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.03, 0.28), dark); lid.position.set(0, 0.08, 0.1); g.add(lid); } break;
    case 'pistol': { const gr = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.2, 0.09), wood); gr.position.set(0, -0.02, 0); gr.rotation.x = 0.2; g.add(gr); const br = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.07, 0.38), metal); br.position.set(0, 0.1, 0.18); g.add(br); const dr = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.1, 8).rotateZ(Math.PI / 2), metal); dr.position.set(0, 0.1, 0.03); g.add(dr); } break;
    case 'dynamite': { for (let i = 0; i < 3; i++) { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.3, 8), cm(0xc02a2a)); s.position.set((i - 1) * 0.07, 0.05, 0); g.add(s); } const fz = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.18, 4), dark); fz.position.set(0, 0.28, 0); g.add(fz); const sp = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 5), new THREE.MeshBasicMaterial({ color: 0xffb030 })); sp.position.set(0, 0.38, 0); g.add(sp); } break;
    case 'dagger': { const b = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.4, 0.025), cm(0xc9ced8)); b.position.y = 0.3; g.add(b); const tp = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.12, 4), cm(0xc9ced8)); tp.position.y = 0.56; g.add(tp); const gd = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.04, 0.05), gold); gd.position.y = 0.08; g.add(gd); } break;
    case 'shield': { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.06, 18).rotateX(Math.PI / 2), cm(c1)); s.position.set(0, 0.0, 0.1); g.add(s); const bs = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), gold); bs.position.set(0, 0, 0.15); g.add(bs); const rm = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.025, 5, 20), gold); rm.position.set(0, 0, 0.1); g.add(rm); } break;
    case 'axe': shaft(1.0, 0.035, 0.3); { const h = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.26, 0.05), metal); h.position.set(0.15, 0.95, 0); g.add(h); } break;
    case 'tray': { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.2, 0.03, 14), metal); t.position.set(0, 0.04, 0.12); g.add(t); const c = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), cm(0xd9482a)); c.position.set(0, 0.12, 0.12); g.add(c); } break;
  }
  return g;
}


// ================================================================ fewer draw calls
const vcToon = new THREE.MeshToonMaterial({ vertexColors: true }), vcToon2 = new THREE.MeshToonMaterial({ vertexColors: true, side: THREE.DoubleSide });
const vcBasic = new THREE.MeshBasicMaterial({ vertexColors: true }), vcBasic2 = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }), vcBasicBack = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide });
/** Paint the plain colours of a person into the vertices, so all plain parts can be merged into one mesh (only patterned cloth stays separate). */
export function bakeColors(root: THREE.Object3D) {
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || m.userData.keep) return;
    const src = m.material as THREE.MeshToonMaterial;
    if (!src.color || src.map || src.transparent) return;
    const g = m.geometry, n = g.getAttribute('position').count, arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { arr[i * 3] = src.color.r; arr[i * 3 + 1] = src.color.g; arr[i * 3 + 2] = src.color.b; }
    g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    const two = src.side === THREE.DoubleSide;
    m.material = src instanceof THREE.MeshBasicMaterial ? (two ? vcBasic2 : src.side === THREE.BackSide ? vcBasicBack : vcBasic) : (two ? vcToon2 : vcToon);
  });
}

import * as THREE from 'three';

/**
 * A proper gable roof: one solid triangular prism (no loose slabs, so no gaps at the ridge, no see-through gable ends).
 * Its bottom sits at y = 0 and it is centred on x = 0, z = 0. `len` runs along `ridge`, `span` is the width across the slope.
 */
export function gableRoof(len: number, span: number, rise: number, overhang: number, material: THREE.Material, ridge: 'x' | 'z' = 'x'): THREE.Mesh {
  const hs = span / 2 + overhang;
  const shape = new THREE.Shape();
  const drop = rise / (span / 2) * overhang;                         // the eaves hang a little below the wall top, on the same slope
  shape.moveTo(-hs, -drop); shape.lineTo(hs, -drop); shape.lineTo(0, rise); shape.lineTo(-hs, -drop);
  const L = len + overhang * 2;
  const geo = new THREE.ExtrudeGeometry(shape, { depth: L, bevelEnabled: false });
  geo.translate(0, 0, -L / 2);
  if (ridge === 'x') geo.rotateY(Math.PI / 2);
  const m = new THREE.Mesh(geo, material);
  return m;
}

// ================================================================ roofs with real detail (the Land of D)
export type RoofStyle = 'slate' | 'tile' | 'shake' | 'thatch';
const roofTex = new Map<string, THREE.CanvasTexture>();
const hexCss = (c: number) => '#' + c.toString(16).padStart(6, '0');
const shadeCss = (c: number, k: number) => { const col = new THREE.Color(c).multiplyScalar(k); return '#' + col.getHexString(); };

/** A picture of a roof covering: slate shingles, clay tiles, wooden shakes or thatch. One tile of the picture is one repeat. */
export function roofTexture(style: RoofStyle, base: number): THREE.CanvasTexture {
  const key = style + base;
  let t = roofTex.get(key); if (t) return t;
  const S = 128, cv = document.createElement('canvas'); cv.width = S; cv.height = S;
  const g = cv.getContext('2d')!;
  let s = 11 + (base % 89); const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  g.fillStyle = shadeCss(base, 0.62); g.fillRect(0, 0, S, S);
  if (style === 'slate' || style === 'shake') {
    const rows = 6, rh = S / rows;
    for (let r = 0; r < rows; r++) {
      let x = style === 'shake' ? -rnd() * 20 : (r % 2 ? -16 : 0);
      while (x < S) {
        const w = style === 'shake' ? 14 + rnd() * 18 : 32, k = 0.82 + rnd() * 0.3;
        g.fillStyle = shadeCss(base, k); g.beginPath();
        const y0 = r * rh, rad = style === 'slate' ? 7 : 2;
        g.moveTo(x + 1, y0); g.lineTo(x + w - 1, y0); g.lineTo(x + w - 1, y0 + rh - rad); g.quadraticCurveTo(x + w - 1, y0 + rh - 1, x + w - 1 - rad, y0 + rh - 1); g.lineTo(x + 1 + rad, y0 + rh - 1); g.quadraticCurveTo(x + 1, y0 + rh - 1, x + 1, y0 + rh - rad); g.closePath(); g.fill();
        g.fillStyle = '#ffffff1a'; g.fillRect(x + 3, y0 + 2, w - 6, 2);                         // a light edge on top
        g.fillStyle = '#0000002a'; g.fillRect(x + 2, y0 + rh - 4, w - 4, 3);                    // the shadow under every row
        if (style === 'shake') { g.strokeStyle = '#00000022'; g.lineWidth = 1; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(x + 4 + i * (w / 3), y0 + 3); g.lineTo(x + 5 + i * (w / 3), y0 + rh - 3); g.stroke(); } }
        x += w;
      }
    }
  } else if (style === 'tile') {
    const rows = 4, rh = S / rows, cols = 6, cw = S / cols;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const x = c * cw + (r % 2 ? cw / 2 : 0) - (r % 2 ? 0 : 0), y0 = r * rh;
      for (const xx of [x, x - S]) {
        const grd = g.createLinearGradient(xx, 0, xx + cw, 0); grd.addColorStop(0, shadeCss(base, 0.78)); grd.addColorStop(0.5, shadeCss(base, 1.12)); grd.addColorStop(1, shadeCss(base, 0.78));
        g.fillStyle = grd; g.beginPath(); g.moveTo(xx + 1, y0); g.lineTo(xx + cw - 1, y0); g.lineTo(xx + cw - 1, y0 + rh - cw * 0.45); g.quadraticCurveTo(xx + cw / 2, y0 + rh + 2, xx + 1, y0 + rh - cw * 0.45); g.closePath(); g.fill();
      }
      g.fillStyle = '#0000002e'; g.fillRect(x + 2, y0 + rh - 3, cw - 4, 3);
    }
  } else {
    for (let i = 0; i < 700; i++) { const x = rnd() * S, y = rnd() * S, k = 0.7 + rnd() * 0.6; g.strokeStyle = shadeCss(base, k); g.lineWidth = 1 + rnd() * 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd() - 0.5) * 4, y + 8 + rnd() * 10); g.stroke(); }
    for (let y = 0; y < S; y += 32) { g.fillStyle = '#00000030'; g.fillRect(0, y + 26, S, 4); g.fillStyle = shadeCss(base, 1.2) + '66'; g.fillRect(0, y, S, 2); }
  }
  t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  roofTex.set(key, t); return t;
}
const roofMats = new Map<string, THREE.MeshToonMaterial>();
const roofMat = (style: RoofStyle, base: number) => { const k = style + base; let m = roofMats.get(k); if (!m) { m = new THREE.MeshToonMaterial({ map: roofTexture(style, base), side: THREE.DoubleSide }); roofMats.set(k, m); } return m; };
const woodMats = new Map<number, THREE.MeshToonMaterial>();
const wood = (c: number) => { let m = woodMats.get(c); if (!m) { m = new THREE.MeshToonMaterial({ color: c, side: THREE.DoubleSide }); woodMats.set(c, m); } return m; };

export interface RoofOptions { ridge?: 'x' | 'z'; dormer?: boolean; trim?: number; flare?: number; finial?: boolean }
/**
 * A detailed gable roof, bottom at y = 0 over the wall top: two curved slopes covered in tiles (a flare at the eaves), a ridge cap, barge boards on the gable ends
 * with a finial, rafter ends under the eaves, a fascia and, if asked, a dormer window. Gable ends are left open: the house fills them (see `gableEnd`).
 */
export function detailedRoof(len: number, span: number, rise: number, overhang: number, style: RoofStyle, base: number, o: RoofOptions = {}): THREE.Group {
  const g = new THREE.Group(), half = span / 2, ov = overhang, trim = o.trim ?? 0x4a2e1c, flare = o.flare ?? 0.22;
  const L = len / 2 + ov * 0.8, N = 6, M = 4;
  const slopeLen = Math.hypot(half + ov, rise + rise / half * ov);
  const tile = style === 'tile' ? [1.5, 1.0] : style === 'thatch' ? [2.4, 2.0] : [1.7, 1.0];
  for (const s of [-1, 1]) {
    const pos: number[] = [], uv: number[] = [], idx: number[] = [];
    for (let i = 0; i <= N; i++) {
      const t = i / N, across = t * (half + ov), curl = flare * Math.pow(Math.max(0, (t - 0.72) / 0.28), 2);
      const y = rise - (rise / half) * across + curl;
      for (let j = 0; j <= M; j++) { const x = -L + (2 * L * j) / M; pos.push(x, y, s * across); uv.push(((x + L) / tile[0]), (t * slopeLen) / tile[1]); }
    }
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, b = a + 1, c = a + M + 1, d = c + 1; if (s > 0) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
    g.add(new THREE.Mesh(geo, roofMat(style, base)));
    // fascia: a board along the eave edge, and the rafter ends under it
    const eaveY = rise - (rise / half) * (half + ov) + flare;
    const fas = new THREE.Mesh(new THREE.BoxGeometry(L * 2, 0.16, 0.07), wood(trim)); fas.position.set(0, eaveY - 0.06, s * (half + ov)); g.add(fas);
    const n = Math.max(4, Math.round(len / 1.1));
    for (let k = 0; k < n; k++) { const x = -len / 2 + 0.3 + (k * (len - 0.6)) / (n - 1); const r = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, ov + 0.1), wood(trim)); r.position.set(x, eaveY - 0.16 - 0.02, s * (half + ov * 0.5)); r.rotation.x = s * (rise / half) * 0.55; g.add(r); }
  }
  // ridge cap
  const ridge = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, L * 2 + 0.1, 8).rotateZ(Math.PI / 2), wood(trim)); ridge.position.y = rise + 0.04; g.add(ridge);
  for (const sx of [-1, 1]) {
    // barge boards along the gable edges (the slope's outline) at both ends, with a finial on top
    for (const s of [-1, 1]) {
      const dz = s * (half + ov), dy = (rise - (rise / half) * (half + ov)) - rise, len2 = Math.hypot(dz, dy) + 0.1;
      const bb = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.22, len2), wood(trim));
      bb.position.set(sx * (L + 0.02), rise + dy / 2 + 0.06, dz / 2); bb.rotation.x = -Math.atan2(dy, dz); g.add(bb);
    }
    if (o.finial !== false) { const f = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.5, 6), wood(trim)); f.position.set(sx * (L + 0.02), rise + 0.3, 0); g.add(f); const ball = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), wood(0xd9a82f)); ball.position.set(sx * (L + 0.02), rise + 0.6, 0); g.add(ball); }
  }
  if (o.dormer) {                                                                   // a little dormer window on the front slope
    const t = 0.5, across = t * (half + ov), y = rise - (rise / half) * across;
    const d = new THREE.Group(); d.position.set(0, y, across);
    const box = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.1, 0.9), wood(0xe9dcc0)); box.position.set(0, 0.35, 0.0); d.add(box);
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.62, 0.06), new THREE.MeshToonMaterial({ color: 0xffe9a0 })); win.position.set(0, 0.4, 0.47); d.add(win);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.05, 0.08), wood(trim)); bar.position.set(0, 0.4, 0.48); d.add(bar);
    const roof = gableRoof(1.15, 0.9, 0.55, 0.18, wood(0)); void roof;
    const mini = detailedRoof(1.15, 0.9, 0.55, 0.16, style, base, { ridge: 'z', finial: false, flare: 0.05, trim });
    mini.rotation.y = Math.PI / 2; mini.position.set(0, 0.9, 0); d.add(mini);
    g.add(d);
  }
  if (o.ridge === 'z') g.rotation.y = Math.PI / 2;
  return g;
}

/** The triangle of wall under a gable end, with half timbers (beams): put one on each end of the house. `x` is the end, `w`: span across, `rise`: height of the triangle. */
export function gableEnd(span: number, rise: number, wall: THREE.Material, beam: number, side: 1 | -1): THREE.Group {
  const g = new THREE.Group(), hs = span / 2;
  const sh = new THREE.Shape(); sh.moveTo(-hs, 0); sh.lineTo(hs, 0); sh.lineTo(0, rise); sh.closePath();
  const tri = new THREE.Mesh(new THREE.ShapeGeometry(sh), wall); tri.rotation.y = side * Math.PI / 2; g.add(tri);
  const bm = wood(beam);
  const post = new THREE.Mesh(new THREE.BoxGeometry(0.1, rise, 0.1), bm); post.position.set(side * 0.05, rise / 2, 0); g.add(post);
  const ang = Math.atan2(rise, hs);
  for (const z of [-1, 1]) { const len = Math.hypot(hs * 0.62, rise * 0.62); const br = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, len), bm); br.position.set(side * 0.05, rise * 0.31, z * hs * 0.31); br.rotation.x = -z * ang * 1.0; g.add(br); }
  const sill = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, span), bm); sill.position.set(side * 0.05, 0.06, 0); g.add(sill);
  return g;
}
export { roofMat as shingleMaterial };

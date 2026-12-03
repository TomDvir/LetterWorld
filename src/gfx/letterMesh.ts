import * as THREE from 'three';
import * as opentype from 'opentype.js';

export type Font = opentype.Font;

export function parseFont(buf: ArrayBuffer): Font {
  return opentype.parse(buf);
}

export const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ!?'.split('');

/** Convert one glyph of the font to THREE shapes (outer contours with holes). */
export function glyphShapes(font: Font, ch: string, size = 1): THREE.Shape[] {
  const glyph = font.charToGlyph(ch);
  const path = glyph.getPath(0, 0, 100); // path in units of 100, scaled to `size` below
  const sp = new THREE.ShapePath();
  const k = size / 100;
  // opentype uses y down; flip so letters stand up.
  const X = (x: number) => x * k;
  const Y = (y: number) => -y * k;
  for (const c of path.commands) {
    if (c.type === 'M') sp.moveTo(X(c.x), Y(c.y));
    else if (c.type === 'L') sp.lineTo(X(c.x), Y(c.y));
    else if (c.type === 'Q') sp.quadraticCurveTo(X(c.x1), Y(c.y1), X(c.x), Y(c.y));
    else if (c.type === 'C') sp.bezierCurveTo(X(c.x1), Y(c.y1), X(c.x2), Y(c.y2), X(c.x), Y(c.y));
    else if (c.type === 'Z') sp.currentPath?.closePath();
  }
  return sp.toShapes();
}

export interface LetterOptions {
  color?: number;
  depth?: number;
  size?: number;
  outline?: boolean;
}

/** A chunky, outlined 3D letter, centred on its own origin. Height is about `size`. */
export function buildLetter(font: Font, ch: string, opts: LetterOptions = {}): THREE.Group {
  const { color = 0xe8452c, depth = 0.35, size = 1, outline = true } = opts;
  const shapes = glyphShapes(font, ch, size);
  const geo = new THREE.ExtrudeGeometry(shapes, {
    depth: depth * size,
    bevelEnabled: true,
    bevelThickness: 0.05 * size,
    bevelSize: 0.04 * size,
    bevelSegments: 3,
    curveSegments: 8,
  });
  geo.computeBoundingBox();
  const bb = geo.boundingBox!;
  const cx = (bb.min.x + bb.max.x) / 2;
  const cy = (bb.min.y + bb.max.y) / 2;
  const cz = (bb.min.z + bb.max.z) / 2;
  geo.translate(-cx, -cy, -cz);
  geo.computeVertexNormals();

  const group = new THREE.Group();
  group.name = `letter-${ch}`;
  const mesh = new THREE.Mesh(geo, new THREE.MeshToonMaterial({ color }));
  group.add(mesh);
  if (outline) {
    const o = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0x1f2433, side: THREE.BackSide }));
    o.scale.set(1.07, 1.05, 1.5);
    group.add(o);
  }
  return group;
}


/** A letter made from an already built (shared, light) geometry: the same look as buildLetter, without building the shape again. */
export function letterFromGeometry(geo: THREE.BufferGeometry, color: number, outline = true): THREE.Group {
  const group = new THREE.Group();
  const own = geo.clone();   // its own copy: colours are painted into the vertices later
  group.add(new THREE.Mesh(own, new THREE.MeshToonMaterial({ color })));
  if (outline) { const o = new THREE.Mesh(geo.clone(), new THREE.MeshBasicMaterial({ color: 0x1f2433, side: THREE.BackSide })); o.scale.set(1.07, 1.05, 1.5); group.add(o); }
  return group;
}

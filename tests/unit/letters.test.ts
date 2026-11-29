import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { LETTERS, buildLetter, glyphShapes, parseFont } from '../../src/gfx/letterMesh';
import * as THREE from 'three';

const buf = readFileSync('node_modules/@fontsource/lilita-one/files/lilita-one-latin-400-normal.woff');
const font = parseFont(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer);

describe('letter meshes', () => {
  it('builds a non-empty mesh for every letter and ! and ?', () => {
    for (const ch of LETTERS) {
      const g = buildLetter(font, ch);
      const mesh = g.children[0] as THREE.Mesh;
      const count = mesh.geometry.getAttribute('position').count;
      expect(count, ch).toBeGreaterThan(30);
      mesh.geometry.computeBoundingBox();
      const size = new THREE.Vector3();
      mesh.geometry.boundingBox!.getSize(size);
      expect(size.y, ch).toBeGreaterThan(0.2);
      expect(size.y, ch).toBeLessThan(2);
    }
  });

  it('keeps the holes in A and B', () => {
    expect(glyphShapes(font, 'A')[0].holes.length).toBe(1);
    expect(glyphShapes(font, 'B')[0].holes.length).toBe(2);
  });

  it('letters are centred on the origin', () => {
    const g = buildLetter(font, 'T');
    const mesh = g.children[0] as THREE.Mesh;
    mesh.geometry.computeBoundingBox();
    const c = new THREE.Vector3();
    mesh.geometry.boundingBox!.getCenter(c);
    expect(Math.abs(c.x)).toBeLessThan(0.01);
    expect(Math.abs(c.y)).toBeLessThan(0.01);
  });
});

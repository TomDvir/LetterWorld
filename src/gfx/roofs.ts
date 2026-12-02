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

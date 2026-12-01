import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/**
 * Turns many small meshes into a few big ones (one per material), so the game draws faster.
 * Only for things that never move on their own. Meshes marked `userData.keep` are left out of the merge.
 * The result is positioned in the same space as `root` was (world space if root sits at the origin).
 */
export function mergeStatic(root: THREE.Object3D): THREE.Group {
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const byMat = new Map<THREE.Material, THREE.BufferGeometry[]>();
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || m.userData.keep) return;
    let g = m.geometry.clone();
    if (g.index) g = g.toNonIndexed();
    g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld));
    for (const name of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(name)) g.deleteAttribute(name);
    if (!g.getAttribute('uv')) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.getAttribute('position').count * 2), 2));
    const list = byMat.get(m.material as THREE.Material) ?? [];
    list.push(g);
    byMat.set(m.material as THREE.Material, list);
  });
  const out = new THREE.Group();
  for (const [material, list] of byMat) {
    const merged = mergeGeometries(list, false);
    if (merged) out.add(new THREE.Mesh(merged, material));
  }
  // keep the meshes that must stay separate
  root.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && m.userData.keep) { const c = m.clone(); c.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld)); out.add(c); } });
  return out;
}

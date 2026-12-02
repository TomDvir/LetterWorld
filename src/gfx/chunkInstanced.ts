import * as THREE from 'three';

/**
 * Splits one big InstancedMesh (all the trees of a land) into several, one per square of `size` metres.
 * A drawn thing is skipped when it is out of view, so the far trees cost nothing. Same shapes, same materials, same colours.
 * Returns a group to add instead of the original.
 */
export function chunkInstanced(im: THREE.InstancedMesh, size = 120): THREE.Group {
  const out = new THREE.Group();
  const n = im.count, m = new THREE.Matrix4(), p = new THREE.Vector3();
  const buckets = new Map<string, number[]>();
  for (let i = 0; i < n; i++) {
    im.getMatrixAt(i, m); p.setFromMatrixPosition(m);
    const k = Math.floor(p.x / size) + ',' + Math.floor(p.z / size);
    (buckets.get(k) ?? buckets.set(k, []).get(k)!).push(i);
  }
  const col = new THREE.Color();
  for (const idx of buckets.values()) {
    const c = new THREE.InstancedMesh(im.geometry, im.material, idx.length);
    idx.forEach((src, j) => { im.getMatrixAt(src, m); c.setMatrixAt(j, m); if (im.instanceColor) { im.getColorAt(src, col); c.setColorAt(j, col); } });
    c.instanceMatrix.needsUpdate = true;
    if (c.instanceColor) c.instanceColor.needsUpdate = true;
    c.computeBoundingSphere();
    out.add(c);
  }
  return out;
}

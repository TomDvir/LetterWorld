import * as THREE from 'three';
import { heightAt } from '../world/terrain';
import { registerAnimation } from './anim';

/**
 * Railway signal lamps beside a long track. A lamp is red while the train is close (or rolling) and green when the line is clear.
 * `trainX()` gives the x of the middle of the train now. Poles and the two lamp colours are instanced (3 draw calls).
 */
export function railSignals(group: THREE.Object3D, x0: number, x1: number, z: number, every: number, trainX: () => number): void {
  const spots: { x: number; side: number }[] = [];
  let k = 0;
  for (let x = x0; x <= x1; x += every, k++) spots.push({ x, side: k % 2 ? 1 : -1 });
  const n = spots.length;
  const pole = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.1, 0.13, 4.2, 6).translate(0, 2.1, 0), new THREE.MeshToonMaterial({ color: 0x4a4f57 }), n);
  const head = new THREE.InstancedMesh(new THREE.BoxGeometry(0.7, 1.5, 0.45).translate(0, 4.3, 0.1), new THREE.MeshToonMaterial({ color: 0x23262d }), n);
  const lampGeo = new THREE.SphereGeometry(0.22, 8, 6);
  const red = new THREE.InstancedMesh(lampGeo, new THREE.MeshBasicMaterial({ color: 0xff3a2a }), n), green = new THREE.InstancedMesh(lampGeo, new THREE.MeshBasicMaterial({ color: 0x3aff6a }), n);
  const o = new THREE.Object3D(), hide = new THREE.Matrix4().makeScale(0, 0, 0);
  spots.forEach((s, i) => {
    const sz = z + s.side * 3.6;
    o.position.set(s.x, heightAt(s.x, sz), sz); o.rotation.set(0, s.side > 0 ? Math.PI : 0, 0); o.scale.setScalar(1); o.updateMatrix();
    pole.setMatrixAt(i, o.matrix); head.setMatrixAt(i, o.matrix);
  });
  for (const im of [pole, head, red, green]) { im.frustumCulled = false; group.add(im); }
  const lamp = new THREE.Matrix4();
  let last = '';
  registerAnimation((t) => {
    const tx = trainX();
    const key = spots.map((s) => Math.abs(s.x - tx) < 70 || Math.abs(s.x - tx) < 120 && Math.sin(t * 6) > 0 ? 'r' : 'g').join('');   // near the train the red lamp blinks a bit
    if (key === last) return;
    last = key;
    spots.forEach((s, i) => {
      const sz = z + s.side * 3.6, isRed = key[i] === 'r', fz = s.side > 0 ? -0.15 : 0.15;
      o.position.set(s.x, heightAt(s.x, sz), sz); o.rotation.set(0, s.side > 0 ? Math.PI : 0, 0); o.updateMatrix();
      lamp.makeTranslation(0, 4.75, 0.35 + fz * 0); lamp.premultiply(o.matrix);
      const low = new THREE.Matrix4().makeTranslation(0, 3.85, 0.35).premultiply(o.matrix);
      red.setMatrixAt(i, isRed ? lamp : hide); green.setMatrixAt(i, isRed ? hide : low);
      if (isRed) { /* red lit on top */ } else { /* green lit below */ }
    });
    red.instanceMatrix.needsUpdate = true; green.instanceMatrix.needsUpdate = true;
  });
}

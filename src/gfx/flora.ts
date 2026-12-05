import * as THREE from 'three';
import { heightAt } from '../world/terrain';
import { chunkInstanced } from './chunkInstanced';

/**
 * Wildflowers and grass tufts scattered over the grass of a land. Two instanced shapes (tufts sway in the wind, flowers have coloured heads).
 * `ok(x, z)` says where flowers may grow (not on roads, sand or in the water). Only for looking at: nothing collides.
 */
export function wildflowers(group: THREE.Object3D, cx: number, cz: number, rmin: number, rmax: number, count: number, ok: (x: number, z: number) => boolean, palette = [0xffd23a, 0xff8ac8, 0xffffff, 0xb78aff, 0xff6a5a], seed = 7): void {
  let s = seed * 9301 + 49297;
  const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  const tuft = new THREE.ConeGeometry(0.28, 0.7, 4).translate(0, 0.35, 0);
  const head = new THREE.OctahedronGeometry(0.22, 0).translate(0, 0.75, 0);
  const tufts = new THREE.InstancedMesh(tuft, new THREE.MeshToonMaterial({ color: 0xffffff }), count);
  const heads = new THREE.InstancedMesh(head, new THREE.MeshToonMaterial({ color: 0xffffff }), Math.floor(count / 2));
  tufts.userData.sway = 0.12;
  const o = new THREE.Object3D(), c = new THREE.Color();
  let ti = 0, hi = 0;
  // plants grow in patches (a meadow here, a flower bed there) so they are easy to see
  const patches = Math.max(1, Math.floor(count / 28));
  for (let p = 0; p < patches * 4 && ti < count; p++) {
    const pa = rnd() * Math.PI * 2, pr = rmin + Math.sqrt(rnd()) * (rmax - rmin);
    const px = cx + Math.cos(pa) * pr, pz = cz + Math.sin(pa) * pr;
    if (!ok(px, pz)) continue;
    const tint = palette[Math.floor(rnd() * palette.length)];
    for (let k = 0; k < 28 && ti < count; k++) {
      const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * 9;
      const x = px + Math.cos(a) * r, z = pz + Math.sin(a) * r;
      if (!ok(x, z)) continue;
      o.position.set(x, heightAt(x, z), z); o.rotation.set(0, rnd() * 6, 0); o.scale.setScalar(0.9 + rnd() * 1.1); o.updateMatrix();
      tufts.setMatrixAt(ti, o.matrix); tufts.setColorAt(ti, c.setHSL(0.27 + rnd() * 0.06, 0.55, 0.38 + rnd() * 0.12)); ti++;
      if (hi < heads.count && rnd() < 0.6) { heads.setMatrixAt(hi, o.matrix); heads.setColorAt(hi, c.setHex(rnd() < 0.7 ? tint : palette[Math.floor(rnd() * palette.length)])); hi++; }
    }
  }
  tufts.count = ti; heads.count = hi;
  for (const im of [tufts, heads]) { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; }
  group.add(chunkInstanced(tufts, 100), chunkInstanced(heads, 100));
}

/** Street lamps with a glowing head, in a row along a straight street (the modern Land of Z). */
export function streetLamps(group: THREE.Object3D, x0: number, x1: number, z: number, every: number): void {
  const n = Math.floor((x1 - x0) / every) * 2;
  const pole = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.1, 0.14, 6, 6).translate(0, 3, 0), new THREE.MeshToonMaterial({ color: 0x4a525e }), n);
  const lamp = new THREE.InstancedMesh(new THREE.BoxGeometry(0.9, 0.35, 0.5).translate(0.3, 6.1, 0), new THREE.MeshBasicMaterial({ color: 0xfff1b0 }), n);
  const o = new THREE.Object3D();
  let i = 0;
  for (let x = x0; x < x1 && i < n; x += every) for (const side of [-1, 1]) {
    o.position.set(x, heightAt(x, z + side * 7), z + side * 7); o.rotation.set(0, side > 0 ? Math.PI : 0, 0); o.scale.setScalar(1); o.updateMatrix();
    pole.setMatrixAt(i, o.matrix); lamp.setMatrixAt(i, o.matrix); i++;
  }
  pole.count = lamp.count = i;
  group.add(chunkInstanced(pole, 150), chunkInstanced(lamp, 150));
}

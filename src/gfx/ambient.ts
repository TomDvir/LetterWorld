import * as THREE from 'three';
import { heightAt, SEA_LEVEL_E } from '../world/terrain';
import { registerAnimation } from './anim';

/**
 * Little living things that make a land feel alive: butterflies flutter over the grass and fish jump out of the sea.
 * Each kind is one draw call (instanced). They are only for looking at: nothing collides with them.
 */
export function butterflies(group: THREE.Object3D, cx: number, cz: number, radius: number, count = 18, colors = [0xffd23a, 0xff8ac8, 0xffffff, 0x8ad8ff, 0xff9a3a]): void {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, 0, 0.5, 0, 0.35, 0.5, 0, -0.3, 0, 0, 0, -0.5, 0, 0.35, -0.5, 0, -0.3]), 3));
  geo.computeVertexNormals();
  const im = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), count);
  im.frustumCulled = false; group.add(im);
  const seeds = Array.from({ length: count }, (_, i) => ({ a: i * 2.399, r: radius * (0.25 + 0.75 * ((i * 0.618) % 1)), sp: 0.12 + (i % 5) * 0.03, ph: i * 1.7, h: 1.2 + (i % 4) * 0.5 }));
  seeds.forEach((s, i) => im.setColorAt(i, new THREE.Color(colors[i % colors.length])));
  const o = new THREE.Object3D();
  registerAnimation((t) => {
    seeds.forEach((s, i) => {
      const a = s.a + t * s.sp, x = cx + Math.cos(a) * s.r + Math.sin(t * 0.9 + s.ph) * 4, z = cz + Math.sin(a * 1.3) * s.r * 0.9 + Math.cos(t * 0.7 + s.ph) * 4;
      const y = heightAt(x, z) + s.h + Math.sin(t * 2.2 + s.ph) * 0.5;
      const flap = 0.25 + Math.abs(Math.sin(t * 14 + s.ph));                                  // the wings open and close
      o.position.set(x, y, z); o.rotation.set(0, -a * 1.0 + Math.PI / 2, Math.sin(t * 14 + s.ph) * 0.4); o.scale.set(flap, 1, 1); o.updateMatrix(); im.setMatrixAt(i, o.matrix);
    });
    im.instanceMatrix.needsUpdate = true;
  });
}

/** Fish that jump out of the sea in little arcs now and then (the Land of E). */
export function jumpingFish(group: THREE.Object3D, cx: number, cz: number, width: number, depth: number, count = 8): void {
  const geo = new THREE.ConeGeometry(0.28, 1.1, 6).rotateX(Math.PI / 2);
  const im = new THREE.InstancedMesh(geo, new THREE.MeshToonMaterial({ color: 0xcfe6f0 }), count);
  im.frustumCulled = false; group.add(im);
  const seeds = Array.from({ length: count }, (_, i) => ({ x: cx + (((i * 0.37) % 1) - 0.5) * width, z: cz + (((i * 0.73) % 1) * depth), per: 5 + (i % 4) * 1.5, off: i * 1.9, dir: i % 2 ? 1 : -1 }));
  const o = new THREE.Object3D();
  registerAnimation((t) => {
    seeds.forEach((s, i) => {
      const f = ((t + s.off) % s.per) / s.per;                                                  // 0..1 along the period; the jump takes the first 12 %
      const j = f < 0.12 ? f / 0.12 : -1;
      if (j < 0) { o.position.set(s.x, SEA_LEVEL_E - 3, s.z); o.scale.setScalar(0.001); }
      else { o.position.set(s.x + s.dir * j * 5, SEA_LEVEL_E + Math.sin(j * Math.PI) * 2.6, s.z); o.rotation.set(-Math.cos(j * Math.PI) * 0.9, s.dir > 0 ? Math.PI / 2 : -Math.PI / 2, 0); o.scale.setScalar(1); }
      o.updateMatrix(); im.setMatrixAt(i, o.matrix);
    });
    im.instanceMatrix.needsUpdate = true;
  });
}

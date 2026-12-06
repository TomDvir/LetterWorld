import * as THREE from 'three';
import { LAND_S_CENTER as C } from '../world/lands';
import { skyHeight, SKY_HILLS } from '../world/skyRealm';
import { registerAnimation } from './anim';

export const SKY_STARS: { x: number; z: number }[] = (() => {
  const out: { x: number; z: number }[] = [];
  for (let i = 0; i < 24; i++) { const a = i * 2.399, r = 40 + (i % 8) * 31; out.push({ x: C.x + Math.cos(a) * r, z: C.z + Math.sin(a) * r }); }
  for (const h of SKY_HILLS) out.push({ x: h.x, z: h.z });
  return out;
})();
export const SKY_PORTAL = { x: C.x, z: C.z + 34 };

export interface LandS { group: THREE.Group; update: (t: number) => void; setStarTaken: (i: number, taken: boolean) => void }

/** The Sky Realm: a floating land of soft clouds and hills, rainbows, spinning stars, star coins to collect and a glowing ring home. */
export function buildLandS(scene: THREE.Scene): LandS {
  const group = new THREE.Group();
  // the cloud ground: soft white that turns pink and gold toward the edge
  const g = new THREE.CircleGeometry(340, 72, 0, Math.PI * 2).rotateX(-Math.PI / 2);
  const pos = g.getAttribute('position'), cols = new Float32Array(pos.count * 3), col = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) + C.x, z = pos.getZ(i) + C.z;
    pos.setX(i, x); pos.setZ(i, z);
    pos.setY(i, skyHeight(x, z));
    const d = Math.hypot(x - C.x, z - C.z) / 340;
    col.setHex(0xffffff).lerp(new THREE.Color(0xffd9ec), Math.min(1, d * 1.2)).lerp(new THREE.Color(0xffe9a8), Math.max(0, d - 0.75) * 3);
    col.offsetHSL(0, 0, Math.sin(x * 0.07) * Math.cos(z * 0.06) * 0.03);
    cols.set([col.r, col.g, col.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(cols, 3)); g.computeVertexNormals();
  group.add(new THREE.Mesh(g, new THREE.MeshToonMaterial({ vertexColors: true })));

  // puffy clouds ring the edge and drift slowly
  const puff = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 9, 7), new THREE.MeshToonMaterial({ color: 0xffffff }), 160);
  const o = new THREE.Object3D(), seeds: { a: number; r: number; y: number; s: number; sp: number }[] = [];
  for (let i = 0; i < 160; i++) seeds.push({ a: i * 2.399, r: i < 80 ? 330 + (i % 5) * 9 : 120 + (i * 37) % 200, y: i < 80 ? -4 + (i % 4) * 3 : 38 + (i % 6) * 9, s: i < 80 ? 14 + (i % 4) * 6 : 7 + (i % 5) * 2.5, sp: 0.004 + (i % 7) * 0.001 });
  puff.frustumCulled = false; group.add(puff);
  // rainbows: seven coloured arches standing across the sky
  [0xe8452c, 0xff9a3a, 0xffd23a, 0x3ac26a, 0x3a9ae8, 0x4a4ad8, 0x9a4ad8].forEach((c, i) => {
    [[-120, -60, 0.4], [150, 90, -0.7]].forEach(([dx, dz, ry]) => {
      const arc = new THREE.Mesh(new THREE.TorusGeometry(60 - i * 2.6, 1.4, 6, 40, Math.PI), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.85 }));
      arc.position.set(C.x + dx, skyHeight(C.x + dx, C.z + dz) - 2, C.z + dz); arc.rotation.y = ry; group.add(arc);
    });
  });
  // a white temple of pillars around the middle
  const stone = new THREE.MeshToonMaterial({ color: 0xfdfaf2 }), gold = new THREE.MeshToonMaterial({ color: 0xf5c02a });
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2, x = C.x + Math.cos(a) * 16, z = C.z + Math.sin(a) * 16, y = skyHeight(x, z);
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.95, 9, 10), stone); p.position.set(x, y + 4.5, z); group.add(p);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.6, 2.2), gold); cap.position.set(x, y + 9.3, z); group.add(cap);
  }
  const roof = new THREE.Mesh(new THREE.TorusGeometry(16, 0.7, 6, 40).rotateX(Math.PI / 2), gold); roof.position.set(C.x, skyHeight(C.x, C.z) + 9.9, C.z); group.add(roof);
  // the glowing ring home
  const portal = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(3, 0.35, 10, 36), new THREE.MeshBasicMaterial({ color: 0xffd23a }));
  const film = new THREE.Mesh(new THREE.CircleGeometry(2.8, 32), new THREE.MeshBasicMaterial({ color: 0xfff3b0, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false }));
  portal.add(ring, film); portal.position.set(SKY_PORTAL.x, skyHeight(SKY_PORTAL.x, SKY_PORTAL.z) + 3.4, SKY_PORTAL.z); group.add(portal);
  // spinning stars high in the air (just to look at)
  const stars = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.9, 0), new THREE.MeshBasicMaterial({ color: 0xfff3b0 }), 140);
  for (let i = 0; i < 140; i++) { const a = i * 1.7, r = 30 + (i * 53) % 300; o.position.set(C.x + Math.cos(a) * r, 18 + (i % 9) * 6, C.z + Math.sin(a) * r); o.scale.setScalar(0.6 + (i % 4) * 0.25); o.rotation.set(0, i, 0); o.updateMatrix(); stars.setMatrixAt(i, o.matrix); }
  group.add(stars);
  // star coins to collect (gold, spinning)
  const coin = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.8, 0).scale(1, 1.4, 0.45), new THREE.MeshBasicMaterial({ color: 0xffc72a }), SKY_STARS.length);
  const taken = SKY_STARS.map(() => false);
  coin.frustumCulled = false; group.add(coin);
  const hide = new THREE.Matrix4().makeScale(0, 0, 0);
  registerAnimation((t) => {
    seeds.forEach((s, i) => { const a = s.a + t * s.sp; o.position.set(C.x + Math.cos(a) * s.r, s.y, C.z + Math.sin(a) * s.r); o.scale.set(s.s * 1.5, s.s * 0.8, s.s); o.rotation.set(0, 0, 0); o.updateMatrix(); puff.setMatrixAt(i, o.matrix); });
    puff.instanceMatrix.needsUpdate = true;
    SKY_STARS.forEach((p, i) => {
      if (taken[i]) { coin.setMatrixAt(i, hide); return; }
      o.position.set(p.x, skyHeight(p.x, p.z) + 2 + Math.sin(t * 2 + i) * 0.4, p.z); o.scale.setScalar(1); o.rotation.set(0, t * 2.4 + i, 0); o.updateMatrix(); coin.setMatrixAt(i, o.matrix);
    });
    coin.instanceMatrix.needsUpdate = true;
    portal.rotation.y = t * 0.8; ring.rotation.z = t; film.scale.setScalar(1 + Math.sin(t * 3) * 0.05);
  });
  scene.add(group);
  return { group, update: () => {}, setStarTaken: (i, v) => { taken[i] = v; } };
}

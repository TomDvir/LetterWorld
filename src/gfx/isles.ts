import * as THREE from 'three';
import { PIRATE_ISLETS, isletHeight } from '../world/isles';
import { mergeStatic } from './mergeStatic';

const mats = new Map<number, THREE.MeshToonMaterial>();
const mat = (c: number) => { let m = mats.get(c); if (!m) { m = new THREE.MeshToonMaterial({ color: c }); mats.set(c, m); } return m; };

/** The pirate islands on the long voyage: sand and grass domes with palms, a hut, a black flag and a camp fire. A few draw calls in all. */
export function buildIsles(scene: THREE.Scene): THREE.Group {
  const root = new THREE.Group();
  const ground = new THREE.MeshToonMaterial({ vertexColors: true });
  const groundMeshes = new THREE.Group();
  for (const i of PIRATE_ISLETS) {
    const size = i.r * 2 + 50, seg = 36;
    const g = new THREE.PlaneGeometry(size, size, seg, seg).rotateX(-Math.PI / 2).translate(i.x, 0, i.z);
    const pos = g.getAttribute('position'), cols = new Float32Array(pos.count * 3), sand = new THREE.Color(0xeadba8), grass = new THREE.Color(0x68a24a), bed = new THREE.Color(0x3f7fa0), c = new THREE.Color();
    for (let k = 0; k < pos.count; k++) {
      const h = isletHeight(pos.getX(k), pos.getZ(k)); pos.setY(k, h);
      if (h > 1.2) c.copy(grass); else if (h > -0.3) c.copy(sand); else c.copy(bed);
      cols[k * 3] = c.r; cols[k * 3 + 1] = c.g; cols[k * 3 + 2] = c.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(cols, 3)); g.computeVertexNormals();
    groundMeshes.add(new THREE.Mesh(g, ground));
  }
  const fixed = new THREE.Group();
  PIRATE_ISLETS.forEach((i, n) => {
    for (let k = 0; k < 7; k++) {                                                     // palms
      const a = k * 0.9 + n, r = 12 + (k % 3) * 8, x = i.x + Math.cos(a) * r, z = i.z + Math.sin(a) * r, y = isletHeight(x, z);
      const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.55, 7, 6), mat(0x8a5a2e)); tr.position.set(x, y + 3.5, z); fixed.add(tr);
      for (let l = 0; l < 5; l++) { const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.9, 5, 4), mat(0x2f8a3a)); leaf.position.set(x + Math.cos(l * 1.26) * 2, y + 7.2, z + Math.sin(l * 1.26) * 2); leaf.rotation.set(Math.sin(l * 1.26) * 1.2, 0, -Math.cos(l * 1.26) * 1.2); fixed.add(leaf); }
    }
    const hy = isletHeight(i.x, i.z);
    const hut = new THREE.Mesh(new THREE.BoxGeometry(7, 4, 6), mat(0x9a6a3a)); hut.position.set(i.x - 6, hy + 2, i.z - 4); fixed.add(hut);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(6, 3, 4), mat(0x5a3a1c)); roof.position.set(i.x - 6, hy + 5.5, i.z - 4); roof.rotation.y = Math.PI / 4; fixed.add(roof);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 12, 6), mat(0x5a3a1c)); pole.position.set(i.x + 8, hy + 6, i.z + 2); fixed.add(pole);
    const flag = new THREE.Mesh(new THREE.BoxGeometry(5, 3, 0.2), mat(0x101014)); flag.position.set(i.x + 10.5, hy + 10, i.z + 2); fixed.add(flag);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.8, 8, 6), mat(0xf4f0e0)); skull.position.set(i.x + 10.5, hy + 10, i.z + 2.2); fixed.add(skull);
    const chest = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.4, 1.4), mat(0xc9a040)); chest.position.set(i.x + 2, hy + 0.7, i.z + 7); fixed.add(chest);
    for (let k = 0; k < 5; k++) { const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(2 + (k % 3), 0), mat(0x7a7e80)); const a = k * 1.4 + n; rock.position.set(i.x + Math.cos(a) * (i.r - 6), isletHeight(i.x + Math.cos(a) * (i.r - 6), i.z + Math.sin(a) * (i.r - 6)) + 0.4, i.z + Math.sin(a) * (i.r - 6)); fixed.add(rock); }
  });
  root.add(groundMeshes, mergeStatic(fixed));
  root.visible = false;
  scene.add(root);
  return root;
}

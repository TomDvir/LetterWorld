import * as THREE from 'three';

/** Simple test ground with scattered rocks and trees so motion is easy to see. */
export function buildTestWorld(scene: THREE.Scene) {
  const ground = new THREE.Mesh(
    new THREE.CircleGeometry(120, 48).rotateX(-Math.PI / 2),
    new THREE.MeshToonMaterial({ color: 0x6fcf8a }),
  );
  scene.add(ground);
  const rockMat = new THREE.MeshToonMaterial({ color: 0x9aa3b5 });
  const trunkMat = new THREE.MeshToonMaterial({ color: 0x8a5a2b });
  const leafMat = new THREE.MeshToonMaterial({ color: 0x2f9e5b });
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let i = 0; i < 70; i++) {
    const a = rnd() * Math.PI * 2, r = 8 + rnd() * 90;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (i % 3 === 0) {
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.6 + rnd() * 1.2), rockMat);
      rock.position.set(x, 0.4, z);
      scene.add(rock);
    } else {
      const t = new THREE.Group();
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.35, 2, 8), trunkMat);
      trunk.position.y = 1;
      const leaves = new THREE.Mesh(new THREE.ConeGeometry(1.4, 3.4, 8), leafMat);
      leaves.position.y = 3.4;
      t.add(trunk, leaves);
      t.position.set(x, 0, z);
      scene.add(t);
    }
  }
  scene.fog = new THREE.Fog(0xbfe3ff, 40, 120);
}

export function blobShadow() {
  const m = new THREE.Mesh(
    new THREE.CircleGeometry(0.8, 20).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.25, depthWrite: false }),
  );
  m.position.y = 0.03;
  return m;
}

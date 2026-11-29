import * as THREE from 'three';
import type { Target } from '../combat/target';

/** Visual for a training dummy: wooden post, round head, red target ring. */
export class TargetView {
  root = new THREE.Group();
  private mats: THREE.MeshToonMaterial[] = [];
  private stars: THREE.Mesh;

  constructor(public target: Target) {
    const wood = new THREE.MeshToonMaterial({ color: 0xb98a55 });
    const red = new THREE.MeshToonMaterial({ color: 0xd9412c });
    const white = new THREE.MeshToonMaterial({ color: 0xffffff });
    this.mats.push(wood, red, white);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.45, 1.7, 10), wood);
    post.position.y = 0.85;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.5, 14, 10), wood);
    head.position.y = 2.05;
    const ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.07, 8, 20), red);
    ring1.position.set(0, 1.1, 0.4);
    const ring2 = new THREE.Mesh(new THREE.CircleGeometry(0.12, 12), white);
    ring2.position.set(0, 1.1, 0.46);
    this.stars = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.06, 6, 16).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffe27a }));
    this.stars.position.y = 2.75;
    this.stars.visible = false;
    this.root.add(post, head, ring1, ring2, this.stars);
    this.sync(0);
  }

  sync(time: number) {
    const t = this.target;
    this.root.visible = !t.dead;
    this.root.position.set(t.x, t.y, t.z);
    this.stars.visible = t.stunned;
    this.stars.rotation.y = time * 8;
    this.root.rotation.z = t.stunned ? Math.sin(time * 30) * 0.05 : 0;
    const flash = t.hitFlash > 0 ? 0.6 : 0;
    this.mats.forEach((m) => m.emissive.setScalar(flash));
  }
}

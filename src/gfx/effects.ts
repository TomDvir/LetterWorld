import * as THREE from 'three';
import type { FxEvent } from '../abilities/abilities';
import type { HeroBody } from '../hero/heroBody';

interface Fx { obj: THREE.Object3D; life: number; max: number; update: (f: Fx, k: number) => void; }

/** Short-lived visual effects (rings, dust, zaps) plus the looping shield and drone visuals. */
export class Effects {
  group = new THREE.Group();
  private list: Fx[] = [];
  private shield = new THREE.Group();
  private drone = new THREE.Group();
  shieldLeft = 0;
  droneLeft = 0;

  constructor(scene: THREE.Scene) {
    scene.add(this.group);
    // Roman shields: red with gold edge, standing in a ring around the hero.
    const red = new THREE.MeshToonMaterial({ color: 0xc23a2b });
    const gold = new THREE.MeshToonMaterial({ color: 0xf5b81b });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const s = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.0, 0.12), red);
      const edge = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.1, 0.08), gold);
      edge.position.z = -0.06;
      s.add(edge, body);
      s.position.set(Math.sin(a) * 1.7, 0.6, Math.cos(a) * 1.7);
      s.rotation.y = a;
      this.shield.add(s);
    }
    this.shield.visible = false;
    this.group.add(this.shield);
    // drone: small body with two spinning bars
    const bodyM = new THREE.MeshToonMaterial({ color: 0x9aa3b5 });
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 8), bodyM);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffe27a }));
    eye.position.z = 0.24;
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.04, 0.1), bodyM);
    bar.position.y = 0.3;
    bar.name = 'rotor';
    this.drone.add(body, eye, bar);
    this.drone.visible = false;
    this.group.add(this.drone);
  }

  private add(obj: THREE.Object3D, life: number, update: Fx['update']) {
    this.group.add(obj);
    this.list.push({ obj, life, max: life, update });
  }

  handle(e: FxEvent, hero: HeroBody) {
    if (e.type === 'smash') {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.85, 1, 40).rotateX(-Math.PI / 2),
        new THREE.MeshBasicMaterial({ color: 0xf5e6b8, transparent: true, side: THREE.DoubleSide, depthWrite: false }),
      );
      ring.position.set(e.x, 0.08, e.z);
      this.add(ring, 0.45, (f, k) => { f.obj.scale.setScalar(0.2 + k * e.radius); ((f.obj as THREE.Mesh).material as THREE.Material).opacity = 1 - k; });
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2;
        const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.22), new THREE.MeshToonMaterial({ color: 0x9aa3b5 }));
        rock.position.set(e.x, 0.3, e.z);
        const sp = 4 + (i % 3);
        this.add(rock, 0.6, (f, k) => {
          f.obj.position.set(e.x + Math.cos(a) * sp * k * 1.2, 0.3 + Math.sin(k * Math.PI) * 1.4, e.z + Math.sin(a) * sp * k * 1.2);
          f.obj.scale.setScalar(1 - k * 0.7);
        });
      }
    } else if (e.type === 'shield_start') {
      this.shieldLeft = e.duration;
      this.shield.visible = true;
    } else if (e.type === 'drone_start') {
      this.droneLeft = e.duration;
      this.drone.visible = true;
    } else if (e.type === 'zap') {
      const pts = [new THREE.Vector3(e.fromX, 3.2, e.fromZ), new THREE.Vector3(e.toX, 1.2, e.toZ)];
      const mid = pts[0].clone().lerp(pts[1], 0.5); mid.x += 0.3; mid.y += 0.3;
      const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([pts[0], mid, pts[1]]), new THREE.LineBasicMaterial({ color: 0xfff27a }));
      this.add(line, 0.18, (f, k) => { ((f.obj as THREE.Line).material as THREE.Material).opacity = 1 - k; });
    }
    void hero;
  }

  update(dt: number, hero: HeroBody, time: number) {
    for (const f of this.list) {
      f.life -= dt;
      f.update(f, Math.min(1, Math.max(0, 1 - f.life / f.max)));
    }
    this.list = this.list.filter((f) => {
      if (f.life > 0) return true;
      this.group.remove(f.obj);
      return false;
    });
    // looping shield
    if (this.shieldLeft > 0) {
      this.shieldLeft -= dt;
      this.shield.position.set(hero.x, hero.y, hero.z);
      this.shield.rotation.y = time * 1.2;
      this.shield.scale.setScalar(this.shieldLeft < 0.5 ? Math.max(0.01, this.shieldLeft / 0.5) : 1);
      if (this.shieldLeft <= 0) this.shield.visible = false;
    }
    // looping drone
    if (this.droneLeft > 0) {
      this.droneLeft -= dt;
      this.drone.position.set(hero.x + Math.cos(time * 1.5) * 1.6, hero.y + 3.2 + Math.sin(time * 3) * 0.15, hero.z + Math.sin(time * 1.5) * 1.6);
      this.drone.rotation.y = -time * 1.5;
      (this.drone.getObjectByName('rotor') as THREE.Object3D).rotation.y = time * 25;
      if (this.droneLeft <= 0) this.drone.visible = false;
    }
  }
}

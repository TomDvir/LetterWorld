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

  private numTex = new Map<string, THREE.CanvasTexture>();
  /** Floating damage number that rises and fades. */
  damageNumber(x: number, y: number, z: number, text: string, color = '#ffffff') {
    const key = text + color;
    let tex = this.numTex.get(key);
    if (!tex) {
      const c = document.createElement('canvas'); c.width = 128; c.height = 64;
      const g = c.getContext('2d')!;
      g.font = '900 44px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.lineWidth = 8; g.strokeStyle = '#1f2433'; g.strokeText(text, 64, 34);
      g.fillStyle = color; g.fillText(text, 64, 34);
      tex = new THREE.CanvasTexture(c); this.numTex.set(key, tex);
    }
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
    sp.scale.set(1.6, 0.8, 1); sp.position.set(x, y, z); sp.renderOrder = 10;
    this.add(sp, 0.9, (f, k) => { f.obj.position.y = y + k * 1.4; (((f.obj as THREE.Sprite).material) as THREE.Material).opacity = 1 - k * k; });
  }

  /** A red warning ring on the ground that fills up before a big attack lands. */
  telegraphRing(x: number, z: number, radius: number, seconds: number) {
    const ring = new THREE.Mesh(new THREE.CircleGeometry(radius, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xff4a2e, transparent: true, opacity: 0.18, depthWrite: false }));
    ring.position.set(x, 0.12, z);
    const edge = new THREE.Mesh(new THREE.RingGeometry(radius - 0.35, radius, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xff4a2e, transparent: true, opacity: 0.9, depthWrite: false }));
    edge.position.set(x, 0.14, z);
    const g = new THREE.Group(); g.add(ring, edge);
    const fill = new THREE.Mesh(new THREE.CircleGeometry(radius, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xff4a2e, transparent: true, opacity: 0.35, depthWrite: false }));
    fill.position.set(x, 0.13, z); g.add(fill);
    this.add(g, seconds, (f, k) => { fill.scale.setScalar(Math.max(0.02, k)); });
  }

  /** Colourful bits flying up when something wonderful happens. */
  confetti(x: number, y: number, z: number) {
    const cols = [0xe8452c, 0xf5b81b, 0x2f6fed, 0x18a374, 0xe86fa6, 0xffffff];
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * Math.PI * 2 * 3.1, sp = 2 + (i % 5) * 0.9;
      const c = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.05, 0.14), new THREE.MeshBasicMaterial({ color: cols[i % cols.length], transparent: true }));
      c.position.set(x, y, z);
      this.add(c, 1.8, (f, k) => {
        f.obj.position.set(x + Math.cos(a) * sp * k, y + Math.sin(k * Math.PI * 0.9) * 5 - k * k * 2, z + Math.sin(a) * sp * k);
        f.obj.rotation.set(k * 14 + i, k * 9, k * 5);
        ((f.obj as THREE.Mesh).material as THREE.Material).opacity = 1 - k * k;
      });
    }
  }

  /** Cartoon poof when something is defeated. */
  poof(x: number, y: number, z: number) {
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true }));
      puff.position.set(x, y + 0.8, z);
      this.add(puff, 0.55, (f, k) => {
        f.obj.position.set(x + Math.cos(a) * k * 1.6, y + 0.8 + k * 0.8, z + Math.sin(a) * k * 1.6);
        f.obj.scale.setScalar(0.6 + k * 1.3);
        (((f.obj as THREE.Mesh).material) as THREE.Material).opacity = 1 - k;
      });
    }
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
    } else if (e.type === 'fan') {
      for (let i = 0; i < 5; i++) {
        const ang = Math.atan2(e.dx, e.dz) + (i - 2) * 0.22;
        const streak = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 2.2), new THREE.MeshBasicMaterial({ color: 0xffe27a, transparent: true, depthWrite: false }));
        streak.rotation.y = ang;
        this.add(streak, 0.3, (f, k) => { const d = 1 + k * e.range; f.obj.position.set(e.x + Math.sin(ang) * d, 1.4, e.z + Math.cos(ang) * d); ((f.obj as THREE.Mesh).material as THREE.Material).opacity = 1 - k; });
      }
    } else if (e.type === 'echo') {
      for (let i = 0; i < 3; i++) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.14, 6, 40).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: i % 2 ? 0xffd23a : 0xfff3d6, transparent: true, depthWrite: false }));
        ring.position.set(e.x, 0.6 + i * 0.25, e.z);
        this.add(ring, 0.55 + i * 0.12, (f, k) => { f.obj.scale.setScalar(Math.max(0.1, e.radius * Math.min(1, k * 1.15 + i * 0.0))); ((f.obj as THREE.Mesh).material as THREE.Material).opacity = 0.9 * (1 - k); });
      }
    } else if (e.type === 'breath') {
      for (let i = 0; i < 22; i++) {
        const ang = Math.atan2(e.dx, e.dz) + (((i * 37) % 11) / 10 - 0.5) * 1.3, sp = e.range * (0.55 + ((i * 13) % 7) / 14);
        const puff = new THREE.Mesh(new THREE.SphereGeometry(0.5, 7, 5), new THREE.MeshBasicMaterial({ color: i % 3 ? 0xff7a1f : 0xffd23a, transparent: true, depthWrite: false }));
        puff.position.set(e.x, 1.5, e.z);
        this.add(puff, 0.55, (f, k) => { f.obj.position.set(e.x + Math.sin(ang) * sp * k, 1.5 + k * 0.6, e.z + Math.cos(ang) * sp * k); f.obj.scale.setScalar(0.6 + k * 2.2); ((f.obj as THREE.Mesh).material as THREE.Material).opacity = 0.9 * (1 - k); });
      }
    } else if (e.type === 'dash') {
      for (let i = 0; i <= 5; i++) { const k = i / 5; this.poof(e.fromX + (e.toX - e.fromX) * k, 0, e.fromZ + (e.toZ - e.fromZ) * k); }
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

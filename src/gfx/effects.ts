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

  /** A red strip on the ground that fills up: where a line power (beam, shot, charge, fire) is about to hit. */
  telegraphLine(x: number, z: number, dx: number, dz: number, length: number, width: number, seconds: number) {
    const g = new THREE.Group(), ang = Math.atan2(dx, dz);
    const base = new THREE.Mesh(new THREE.PlaneGeometry(width, length).rotateX(-Math.PI / 2).translate(0, 0, length / 2), new THREE.MeshBasicMaterial({ color: 0xff4a2e, transparent: true, opacity: 0.22, depthWrite: false }));
    const fill = new THREE.Mesh(new THREE.PlaneGeometry(width, length).rotateX(-Math.PI / 2).translate(0, 0, length / 2), new THREE.MeshBasicMaterial({ color: 0xff4a2e, transparent: true, opacity: 0.45, depthWrite: false }));
    fill.position.y = 0.01; g.add(base, fill); g.position.set(x, 0.14, z); g.rotation.y = ang;
    this.add(g, seconds, (f, k) => { fill.scale.set(1, 1, Math.max(0.02, k)); });
  }
  /** A little puff of dust kicked up by hooves or a ship's wake. */
  dust(x: number, z: number, color = 0xd9c7a3, y = 0.2) {
    for (let i = 0; i < 3; i++) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.3, 6, 5), new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false }));
      const dx = (i - 1) * 0.35;
      m.position.set(x + dx, y, z);
      this.add(m, 0.6, (f, k) => { f.obj.position.set(x + dx * (1 + k * 3), y + k * 0.9, z + Math.sin(i * 2) * k * 0.6); f.obj.scale.setScalar(0.6 + k * 1.6); ((f.obj as THREE.Mesh).material as THREE.Material).opacity = 0.55 * (1 - k); });
    }
  }
  /** A flash and sparks where a boss power happens. */
  powerBurst(x: number, y: number, z: number, color: number, radius = 4) { this.flash(x, 0.12, z, color, radius, 0.45); this.sparks(x, y, z, color, 16, radius * 0.5, 0.6, 3); }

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
    } else if (e.type === 'broadside') {
      for (const side of [-1, 1]) for (let i = 0; i < 4; i++) {
        const base = Math.atan2(-e.dz * side, e.dx * side) , ang = base + (i - 1.5) * 0.28;
        const ball = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 6), new THREE.MeshBasicMaterial({ color: 0x2a2a30, transparent: true, depthWrite: false }));
        this.add(ball, 0.5, (f, k) => { const d = 1.5 + k * e.range; f.obj.position.set(e.x + Math.sin(ang) * d, 1.5 + Math.sin(k * Math.PI) * 0.8, e.z + Math.cos(ang) * d); ((f.obj as THREE.Mesh).material as THREE.Material).opacity = 1 - k * 0.6; });
        this.flash(e.x + Math.sin(ang) * 2, 0.1, e.z + Math.cos(ang) * 2, 0xffa63a, 2.4, 0.3); this.sparks(e.x + Math.sin(ang) * 2.4, 1.5, e.z + Math.cos(ang) * 2.4, 0xcfd5e2, 6, 2, 0.5, 1);
      }
    } else if (e.type === 'avalanche') {
      for (let k = 0; k < 3; k++) {                                    // three golden shockwave rings, then flying sparks
        const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.3 - k * 0.07, 6, 36), new THREE.MeshBasicMaterial({ color: k === 1 ? 0xbfe4ff : 0x8ad8ff, transparent: true, depthWrite: false }));
        ring.rotation.x = Math.PI / 2;
        this.add(ring, 0.55 + k * 0.1, (f, t) => { const r = 1.2 + Math.max(0, t - k * 0.06) * e.radius; f.obj.position.set(e.x, 0.5 + k * 0.2, e.z); f.obj.scale.setScalar(r); ((f.obj as THREE.Mesh).material as THREE.Material).opacity = 1 - t * 0.85; });
      }
      for (let i = 0; i < 10; i++) {
        const ang = i / 10 * Math.PI * 2, spark = new THREE.Mesh(new THREE.SphereGeometry(0.24, 6, 4), new THREE.MeshBasicMaterial({ color: i % 2 ? 0xdcecff : 0xdcecff, transparent: true, depthWrite: false }));
        this.add(spark, 0.6, (f, t) => { const d = 1 + t * e.radius * 0.9; f.obj.position.set(e.x + Math.sin(ang) * d, 0.6 + Math.sin(t * Math.PI) * 1.2, e.z + Math.cos(ang) * d); ((f.obj as THREE.Mesh).material as THREE.Material).opacity = 1 - t * 0.7; });
      }
      this.flash(e.x, 0.1, e.z, 0xdcecff, e.radius * 1.6, 0.35);
    } else if (e.type === 'xraypulse') {
      for (let k = 0; k < 3; k++) {                                    // three golden shockwave rings, then flying sparks
        const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.3 - k * 0.07, 6, 36), new THREE.MeshBasicMaterial({ color: k === 1 ? 0xf86ad8 : 0x4af8c0, transparent: true, depthWrite: false }));
        ring.rotation.x = Math.PI / 2;
        this.add(ring, 0.55 + k * 0.1, (f, t) => { const r = 1.2 + Math.max(0, t - k * 0.06) * e.radius; f.obj.position.set(e.x, 0.5 + k * 0.2, e.z); f.obj.scale.setScalar(r); ((f.obj as THREE.Mesh).material as THREE.Material).opacity = 1 - t * 0.85; });
      }
      for (let i = 0; i < 10; i++) {
        const ang = i / 10 * Math.PI * 2, spark = new THREE.Mesh(new THREE.SphereGeometry(0.24, 6, 4), new THREE.MeshBasicMaterial({ color: i % 2 ? 0x6ac8ff : 0x6ac8ff, transparent: true, depthWrite: false }));
        this.add(spark, 0.6, (f, t) => { const d = 1 + t * e.radius * 0.9; f.obj.position.set(e.x + Math.sin(ang) * d, 0.6 + Math.sin(t * Math.PI) * 1.2, e.z + Math.cos(ang) * d); ((f.obj as THREE.Mesh).material as THREE.Material).opacity = 1 - t * 0.7; });
      }
      this.flash(e.x, 0.1, e.z, 0x6ac8ff, e.radius * 1.6, 0.35);
    } else if (e.type === 'arcaneburst') {
      for (let k = 0; k < 3; k++) {                                    // three golden shockwave rings, then flying sparks
        const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.3 - k * 0.07, 6, 36), new THREE.MeshBasicMaterial({ color: k === 1 ? 0xff80e0 : 0xc080ff, transparent: true, depthWrite: false }));
        ring.rotation.x = Math.PI / 2;
        this.add(ring, 0.55 + k * 0.1, (f, t) => { const r = 1.2 + Math.max(0, t - k * 0.06) * e.radius; f.obj.position.set(e.x, 0.5 + k * 0.2, e.z); f.obj.scale.setScalar(r); ((f.obj as THREE.Mesh).material as THREE.Material).opacity = 1 - t * 0.85; });
      }
      for (let i = 0; i < 10; i++) {
        const ang = i / 10 * Math.PI * 2, spark = new THREE.Mesh(new THREE.SphereGeometry(0.24, 6, 4), new THREE.MeshBasicMaterial({ color: i % 2 ? 0x80e0ff : 0xffffff, transparent: true, depthWrite: false }));
        this.add(spark, 0.6, (f, t) => { const d = 1 + t * e.radius * 0.9; f.obj.position.set(e.x + Math.sin(ang) * d, 0.6 + Math.sin(t * Math.PI) * 1.2, e.z + Math.cos(ang) * d); ((f.obj as THREE.Mesh).material as THREE.Material).opacity = 1 - t * 0.7; });
      }
      this.flash(e.x, 0.1, e.z, 0x80e0ff, e.radius * 1.6, 0.35);
    } else if (e.type === 'stormstrike') {
      for (let k = 0; k < 3; k++) {                                    // three golden shockwave rings, then flying sparks
        const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.3 - k * 0.07, 6, 36), new THREE.MeshBasicMaterial({ color: k === 1 ? 0xffffff : 0x8ad8ff, transparent: true, depthWrite: false }));
        ring.rotation.x = Math.PI / 2;
        this.add(ring, 0.55 + k * 0.1, (f, t) => { const r = 1.2 + Math.max(0, t - k * 0.06) * e.radius; f.obj.position.set(e.x, 0.5 + k * 0.2, e.z); f.obj.scale.setScalar(r); ((f.obj as THREE.Mesh).material as THREE.Material).opacity = 1 - t * 0.85; });
      }
      for (let i = 0; i < 10; i++) {
        const ang = i / 10 * Math.PI * 2, spark = new THREE.Mesh(new THREE.SphereGeometry(0.24, 6, 4), new THREE.MeshBasicMaterial({ color: i % 2 ? 0xf0e060 : 0x6a8aff, transparent: true, depthWrite: false }));
        this.add(spark, 0.6, (f, t) => { const d = 1 + t * e.radius * 0.9; f.obj.position.set(e.x + Math.sin(ang) * d, 0.6 + Math.sin(t * Math.PI) * 1.2, e.z + Math.cos(ang) * d); ((f.obj as THREE.Mesh).material as THREE.Material).opacity = 1 - t * 0.7; });
      }
      this.flash(e.x, 0.1, e.z, 0xf0e060, e.radius * 1.6, 0.35);
    } else if (e.type === 'rockslide') {
      for (let k = 0; k < 3; k++) {                                    // three golden shockwave rings, then flying sparks
        const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.3 - k * 0.07, 6, 36), new THREE.MeshBasicMaterial({ color: k === 1 ? 0xf0c030 : 0x8a8a92, transparent: true, depthWrite: false }));
        ring.rotation.x = Math.PI / 2;
        this.add(ring, 0.55 + k * 0.1, (f, t) => { const r = 1.2 + Math.max(0, t - k * 0.06) * e.radius; f.obj.position.set(e.x, 0.5 + k * 0.2, e.z); f.obj.scale.setScalar(r); ((f.obj as THREE.Mesh).material as THREE.Material).opacity = 1 - t * 0.85; });
      }
      for (let i = 0; i < 10; i++) {
        const ang = i / 10 * Math.PI * 2, spark = new THREE.Mesh(new THREE.SphereGeometry(0.24, 6, 4), new THREE.MeshBasicMaterial({ color: i % 2 ? 0x6ae8f8 : 0xe83a5a, transparent: true, depthWrite: false }));
        this.add(spark, 0.6, (f, t) => { const d = 1 + t * e.radius * 0.9; f.obj.position.set(e.x + Math.sin(ang) * d, 0.6 + Math.sin(t * Math.PI) * 1.2, e.z + Math.cos(ang) * d); ((f.obj as THREE.Mesh).material as THREE.Material).opacity = 1 - t * 0.7; });
      }
      this.flash(e.x, 0.1, e.z, 0x6ae8f8, e.radius * 1.6, 0.35);
    } else if (e.type === 'toytumble') {
      for (let k = 0; k < 3; k++) {                                    // three golden shockwave rings, then flying sparks
        const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.3 - k * 0.07, 6, 36), new THREE.MeshBasicMaterial({ color: k === 1 ? 0xffe03a : 0xff5a5a, transparent: true, depthWrite: false }));
        ring.rotation.x = Math.PI / 2;
        this.add(ring, 0.55 + k * 0.1, (f, t) => { const r = 1.2 + Math.max(0, t - k * 0.06) * e.radius; f.obj.position.set(e.x, 0.5 + k * 0.2, e.z); f.obj.scale.setScalar(r); ((f.obj as THREE.Mesh).material as THREE.Material).opacity = 1 - t * 0.85; });
      }
      for (let i = 0; i < 10; i++) {
        const ang = i / 10 * Math.PI * 2, spark = new THREE.Mesh(new THREE.SphereGeometry(0.24, 6, 4), new THREE.MeshBasicMaterial({ color: i % 2 ? 0x4a9aff : 0x5aff7a, transparent: true, depthWrite: false }));
        this.add(spark, 0.6, (f, t) => { const d = 1 + t * e.radius * 0.9; f.obj.position.set(e.x + Math.sin(ang) * d, 0.6 + Math.sin(t * Math.PI) * 1.2, e.z + Math.cos(ang) * d); ((f.obj as THREE.Mesh).material as THREE.Material).opacity = 1 - t * 0.7; });
      }
      this.flash(e.x, 0.1, e.z, 0x4a9aff, e.radius * 1.6, 0.35);
    } else if (e.type === 'stampede') {
      for (let k = 0; k < 3; k++) {                                    // three golden shockwave rings, then flying sparks
        const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.3 - k * 0.07, 6, 36), new THREE.MeshBasicMaterial({ color: k === 1 ? 0xffe0a0 : 0xe8a030, transparent: true, depthWrite: false }));
        ring.rotation.x = Math.PI / 2;
        this.add(ring, 0.55 + k * 0.1, (f, t) => { const r = 1.2 + Math.max(0, t - k * 0.06) * e.radius; f.obj.position.set(e.x, 0.5 + k * 0.2, e.z); f.obj.scale.setScalar(r); ((f.obj as THREE.Mesh).material as THREE.Material).opacity = 1 - t * 0.85; });
      }
      for (let i = 0; i < 10; i++) {
        const ang = i / 10 * Math.PI * 2, spark = new THREE.Mesh(new THREE.SphereGeometry(0.24, 6, 4), new THREE.MeshBasicMaterial({ color: i % 2 ? 0xb86a2a : 0xfff0d0, transparent: true, depthWrite: false }));
        this.add(spark, 0.6, (f, t) => { const d = 1 + t * e.radius * 0.9; f.obj.position.set(e.x + Math.sin(ang) * d, 0.6 + Math.sin(t * Math.PI) * 1.2, e.z + Math.cos(ang) * d); ((f.obj as THREE.Mesh).material as THREE.Material).opacity = 1 - t * 0.7; });
      }
      this.flash(e.x, 0.1, e.z, 0xb86a2a, e.radius * 1.6, 0.35);
    } else if (e.type === 'vinelash') {
      for (let k = 0; k < 3; k++) {                                    // three golden shockwave rings, then flying sparks
        const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.3 - k * 0.07, 6, 36), new THREE.MeshBasicMaterial({ color: k === 1 ? 0xc8ff8a : 0x4ac84a, transparent: true, depthWrite: false }));
        ring.rotation.x = Math.PI / 2;
        this.add(ring, 0.55 + k * 0.1, (f, t) => { const r = 1.2 + Math.max(0, t - k * 0.06) * e.radius; f.obj.position.set(e.x, 0.5 + k * 0.2, e.z); f.obj.scale.setScalar(r); ((f.obj as THREE.Mesh).material as THREE.Material).opacity = 1 - t * 0.85; });
      }
      for (let i = 0; i < 10; i++) {
        const ang = i / 10 * Math.PI * 2, spark = new THREE.Mesh(new THREE.SphereGeometry(0.24, 6, 4), new THREE.MeshBasicMaterial({ color: i % 2 ? 0x2a8a3a : 0xf0ffd0, transparent: true, depthWrite: false }));
        this.add(spark, 0.6, (f, t) => { const d = 1 + t * e.radius * 0.9; f.obj.position.set(e.x + Math.sin(ang) * d, 0.6 + Math.sin(t * Math.PI) * 1.2, e.z + Math.cos(ang) * d); ((f.obj as THREE.Mesh).material as THREE.Material).opacity = 1 - t * 0.7; });
      }
      this.flash(e.x, 0.1, e.z, 0x2a8a3a, e.radius * 1.6, 0.35);
    } else if (e.type === 'sandstorm') {
      for (let k = 0; k < 3; k++) {                                    // three golden shockwave rings, then flying sparks
        const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.3 - k * 0.07, 6, 36), new THREE.MeshBasicMaterial({ color: k === 1 ? 0xffe8a0 : 0xf0c060, transparent: true, depthWrite: false }));
        ring.rotation.x = Math.PI / 2;
        this.add(ring, 0.55 + k * 0.1, (f, t) => { const r = 1.2 + Math.max(0, t - k * 0.06) * e.radius; f.obj.position.set(e.x, 0.5 + k * 0.2, e.z); f.obj.scale.setScalar(r); ((f.obj as THREE.Mesh).material as THREE.Material).opacity = 1 - t * 0.85; });
      }
      for (let i = 0; i < 10; i++) {
        const ang = i / 10 * Math.PI * 2, spark = new THREE.Mesh(new THREE.SphereGeometry(0.24, 6, 4), new THREE.MeshBasicMaterial({ color: i % 2 ? 0xd89a40 : 0xfff0c8, transparent: true, depthWrite: false }));
        this.add(spark, 0.6, (f, t) => { const d = 1 + t * e.radius * 0.9; f.obj.position.set(e.x + Math.sin(ang) * d, 0.6 + Math.sin(t * Math.PI) * 1.2, e.z + Math.cos(ang) * d); ((f.obj as THREE.Mesh).material as THREE.Material).opacity = 1 - t * 0.7; });
      }
      this.flash(e.x, 0.1, e.z, 0xd89a40, e.radius * 1.6, 0.35);
    } else if (e.type === 'leafstorm') {
      for (let k = 0; k < 3; k++) {                                    // three golden shockwave rings, then flying sparks
        const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.3 - k * 0.07, 6, 36), new THREE.MeshBasicMaterial({ color: k === 1 ? 0xffd23a : 0xe8862a, transparent: true, depthWrite: false }));
        ring.rotation.x = Math.PI / 2;
        this.add(ring, 0.55 + k * 0.1, (f, t) => { const r = 1.2 + Math.max(0, t - k * 0.06) * e.radius; f.obj.position.set(e.x, 0.5 + k * 0.2, e.z); f.obj.scale.setScalar(r); ((f.obj as THREE.Mesh).material as THREE.Material).opacity = 1 - t * 0.85; });
      }
      for (let i = 0; i < 10; i++) {
        const ang = i / 10 * Math.PI * 2, spark = new THREE.Mesh(new THREE.SphereGeometry(0.24, 6, 4), new THREE.MeshBasicMaterial({ color: i % 2 ? 0xc8402a : 0xf0a040, transparent: true, depthWrite: false }));
        this.add(spark, 0.6, (f, t) => { const d = 1 + t * e.radius * 0.9; f.obj.position.set(e.x + Math.sin(ang) * d, 0.6 + Math.sin(t * Math.PI) * 1.2, e.z + Math.cos(ang) * d); ((f.obj as THREE.Mesh).material as THREE.Material).opacity = 1 - t * 0.7; });
      }
      this.flash(e.x, 0.1, e.z, 0xc8402a, e.radius * 1.6, 0.35);
    } else if (e.type === 'blizzard') {
      for (let k = 0; k < 3; k++) {                                    // three golden shockwave rings, then flying sparks
        const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.3 - k * 0.07, 6, 36), new THREE.MeshBasicMaterial({ color: k === 1 ? 0xffffff : 0xaaf0ff, transparent: true, depthWrite: false }));
        ring.rotation.x = Math.PI / 2;
        this.add(ring, 0.55 + k * 0.1, (f, t) => { const r = 1.2 + Math.max(0, t - k * 0.06) * e.radius; f.obj.position.set(e.x, 0.5 + k * 0.2, e.z); f.obj.scale.setScalar(r); ((f.obj as THREE.Mesh).material as THREE.Material).opacity = 1 - t * 0.85; });
      }
      for (let i = 0; i < 10; i++) {
        const ang = i / 10 * Math.PI * 2, spark = new THREE.Mesh(new THREE.SphereGeometry(0.24, 6, 4), new THREE.MeshBasicMaterial({ color: i % 2 ? 0xe8faff : 0xcaeaff, transparent: true, depthWrite: false }));
        this.add(spark, 0.6, (f, t) => { const d = 1 + t * e.radius * 0.9; f.obj.position.set(e.x + Math.sin(ang) * d, 0.6 + Math.sin(t * Math.PI) * 1.2, e.z + Math.cos(ang) * d); ((f.obj as THREE.Mesh).material as THREE.Material).opacity = 1 - t * 0.7; });
      }
      this.flash(e.x, 0.1, e.z, 0xe8faff, e.radius * 1.6, 0.35);
    } else if (e.type === 'meteor') {
      for (let k = 0; k < 3; k++) {                                    // three golden shockwave rings, then flying sparks
        const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.3 - k * 0.07, 6, 36), new THREE.MeshBasicMaterial({ color: k === 1 ? 0xffffff : 0xff8a2a, transparent: true, depthWrite: false }));
        ring.rotation.x = Math.PI / 2;
        this.add(ring, 0.55 + k * 0.1, (f, t) => { const r = 1.2 + Math.max(0, t - k * 0.06) * e.radius; f.obj.position.set(e.x, 0.5 + k * 0.2, e.z); f.obj.scale.setScalar(r); ((f.obj as THREE.Mesh).material as THREE.Material).opacity = 1 - t * 0.85; });
      }
      for (let i = 0; i < 10; i++) {
        const ang = i / 10 * Math.PI * 2, spark = new THREE.Mesh(new THREE.SphereGeometry(0.24, 6, 4), new THREE.MeshBasicMaterial({ color: i % 2 ? 0xffd27a : 0xc8c8d0, transparent: true, depthWrite: false }));
        this.add(spark, 0.6, (f, t) => { const d = 1 + t * e.radius * 0.9; f.obj.position.set(e.x + Math.sin(ang) * d, 0.6 + Math.sin(t * Math.PI) * 1.2, e.z + Math.cos(ang) * d); ((f.obj as THREE.Mesh).material as THREE.Material).opacity = 1 - t * 0.7; });
      }
      this.flash(e.x, 0.1, e.z, 0xffd27a, e.radius * 1.6, 0.35);
    } else if (e.type === 'surge') {
      for (let k = 0; k < 3; k++) {                                    // three golden shockwave rings, then flying sparks
        const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.3 - k * 0.07, 6, 36), new THREE.MeshBasicMaterial({ color: k === 1 ? 0xffffff : 0x2ab0d0, transparent: true, depthWrite: false }));
        ring.rotation.x = Math.PI / 2;
        this.add(ring, 0.55 + k * 0.1, (f, t) => { const r = 1.2 + Math.max(0, t - k * 0.06) * e.radius; f.obj.position.set(e.x, 0.5 + k * 0.2, e.z); f.obj.scale.setScalar(r); ((f.obj as THREE.Mesh).material as THREE.Material).opacity = 1 - t * 0.85; });
      }
      for (let i = 0; i < 10; i++) {
        const ang = i / 10 * Math.PI * 2, spark = new THREE.Mesh(new THREE.SphereGeometry(0.24, 6, 4), new THREE.MeshBasicMaterial({ color: i % 2 ? 0x7af0ff : 0xcaf8ff, transparent: true, depthWrite: false }));
        this.add(spark, 0.6, (f, t) => { const d = 1 + t * e.radius * 0.9; f.obj.position.set(e.x + Math.sin(ang) * d, 0.6 + Math.sin(t * Math.PI) * 1.2, e.z + Math.cos(ang) * d); ((f.obj as THREE.Mesh).material as THREE.Material).opacity = 1 - t * 0.7; });
      }
      this.flash(e.x, 0.1, e.z, 0x7af0ff, e.radius * 1.6, 0.35);
    } else if (e.type === 'bash') {
      for (let k = 0; k < 3; k++) {                                    // three golden shockwave rings, then flying sparks
        const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.3 - k * 0.07, 6, 36), new THREE.MeshBasicMaterial({ color: k === 1 ? 0xffffff : 0xf0c030, transparent: true, depthWrite: false }));
        ring.rotation.x = Math.PI / 2;
        this.add(ring, 0.55 + k * 0.1, (f, t) => { const r = 1.2 + Math.max(0, t - k * 0.06) * e.radius; f.obj.position.set(e.x, 0.5 + k * 0.2, e.z); f.obj.scale.setScalar(r); ((f.obj as THREE.Mesh).material as THREE.Material).opacity = 1 - t * 0.85; });
      }
      for (let i = 0; i < 10; i++) {
        const ang = i / 10 * Math.PI * 2, spark = new THREE.Mesh(new THREE.SphereGeometry(0.24, 6, 4), new THREE.MeshBasicMaterial({ color: i % 2 ? 0xffe27a : 0xc8d0e0, transparent: true, depthWrite: false }));
        this.add(spark, 0.6, (f, t) => { const d = 1 + t * e.radius * 0.9; f.obj.position.set(e.x + Math.sin(ang) * d, 0.6 + Math.sin(t * Math.PI) * 1.2, e.z + Math.cos(ang) * d); ((f.obj as THREE.Mesh).material as THREE.Material).opacity = 1 - t * 0.7; });
      }
      this.flash(e.x, 0.1, e.z, 0xffe27a, e.radius * 1.6, 0.35);
    } else if (e.type === 'hula') {
      for (let k = 0; k < 3; k++) {                                    // three rings of blue water, then little flowers
        const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.28 - k * 0.06, 6, 36), new THREE.MeshBasicMaterial({ color: k === 1 ? 0xe8f8ff : 0x3ab4e0, transparent: true, depthWrite: false }));
        ring.rotation.x = Math.PI / 2;
        this.add(ring, 0.7 + k * 0.1, (f, t) => { const r = 1.5 + Math.max(0, t - k * 0.08) * e.radius; f.obj.position.set(e.x, 0.5 + k * 0.25, e.z); f.obj.scale.setScalar(r); ((f.obj as THREE.Mesh).material as THREE.Material).opacity = 1 - t * 0.8; });
      }
      for (let i = 0; i < 10; i++) {
        const ang = i / 10 * Math.PI * 2, bloom = new THREE.Mesh(new THREE.SphereGeometry(0.28, 6, 4), new THREE.MeshBasicMaterial({ color: i % 2 ? 0xff5a8a : 0xffd23a, transparent: true, depthWrite: false }));
        this.add(bloom, 0.8, (f, t) => { const d = 1 + t * e.radius * 0.9; f.obj.position.set(e.x + Math.sin(ang) * d, 0.8 + Math.sin(t * Math.PI) * 1.6, e.z + Math.cos(ang) * d); ((f.obj as THREE.Mesh).material as THREE.Material).opacity = 1 - t * 0.7; });
      }
      this.flash(e.x, 0.1, e.z, 0x8adcff, e.radius * 1.6, 0.4);
    } else if (e.type === 'shuriken') {
      const base = Math.atan2(e.dx, e.dz);
      for (let i = 0; i < 9; i++) {
        const ang = base + (i - 4) * (e.halfAngle / 4);
        const star = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.12, 3, 4), new THREE.MeshBasicMaterial({ color: i % 2 ? 0xe8ecf4 : 0xb8c0d0, transparent: true, depthWrite: false }));
        this.add(star, 0.55, (f, k) => { const d = 1.2 + k * e.range; f.obj.position.set(e.x + Math.sin(ang) * d, 1.4 + Math.sin(k * 6) * 0.1, e.z + Math.cos(ang) * d); f.obj.rotation.set(Math.PI / 2, 0, k * 40); ((f.obj as THREE.Mesh).material as THREE.Material).opacity = 1 - k * 0.5; });
      }
      this.flash(e.x + e.dx * 2, 0.1, e.z + e.dz * 2, 0xdde6ff, 3, 0.3);
    } else if (e.type === 'barrage') {
      this.flash(e.x, 0.1, e.z, 0xff8a3a, e.radius * 2.2, 0.5);
      for (let i = 0; i < 9; i++) {
        const a = i * 2.4, r = i === 0 ? 0 : Math.sqrt(i / 8) * e.radius * 0.9, sx = e.x + Math.cos(a) * r, sz = e.z + Math.sin(a) * r;
        const shell = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 1.1, 8), new THREE.MeshBasicMaterial({ color: 0x3a3a40, transparent: true, depthWrite: false }));
        let boomed = false;
        this.add(shell, 0.35 + i * 0.09, (f, k) => {
          f.obj.position.set(sx, 36 * (1 - k * k) + 0.4, sz);
          if (k > 0.9 && !boomed) { boomed = true; f.obj.visible = false; this.flash(sx, 0.1, sz, 0xffb84a, 5, 0.35); this.sparks(sx, 1, sz, 0xffa63a, 10, 3, 0.5, 2); this.poof(sx, 0, sz); }
        });
      }
    } else if (e.type === 'gravity') {
      for (let i = 0; i < 3; i++) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.14, 6, 40).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: i % 2 ? 0xd02a2a : 0x2f5fd0, transparent: true, depthWrite: false }));
        ring.position.set(e.x, 0.6 + i * 0.25, e.z);
        this.add(ring, 0.7 + i * 0.12, (f, k) => { f.obj.scale.setScalar(Math.max(0.1, e.radius * (1 - Math.min(1, k * 1.05)))); ((f.obj as THREE.Mesh).material as THREE.Material).opacity = 0.35 + 0.6 * k; });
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
    this.extras(e, hero);
  }

  /** A flying burst of little glowing bits (sparks, embers, dust). */
  private sparks(x: number, y: number, z: number, color: number, n: number, speed: number, life = 0.7, up = 2.5, size = 0.12) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + i * 0.7, sp = speed * (0.5 + ((i * 37) % 10) / 10), vy = up * (0.4 + ((i * 53) % 10) / 10);
      const m = new THREE.Mesh(new THREE.OctahedronGeometry(size, 0), new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false }));
      m.position.set(x, y, z);
      this.add(m, life, (f, k) => { f.obj.position.set(x + Math.cos(a) * sp * k, y + vy * k - 4 * k * k * (up / 2.5), z + Math.sin(a) * sp * k); f.obj.scale.setScalar(1 - k * 0.8); f.obj.rotation.y = k * 6; ((f.obj as THREE.Mesh).material as THREE.Material).opacity = 1 - k * k; });
    }
  }
  /** A flat glowing disc that grows and fades (a flash on the ground). */
  private flash(x: number, y: number, z: number, color: number, radius: number, life = 0.35) {
    const d = new THREE.Mesh(new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.8, depthWrite: false }));
    d.position.set(x, y, z);
    this.add(d, life, (f, k) => { f.obj.scale.setScalar(0.3 + k * radius); ((f.obj as THREE.Mesh).material as THREE.Material).opacity = 0.8 * (1 - k); });
  }
  /** A glowing column of light that shoots up and fades. */
  private pillar(x: number, z: number, color: number, h = 6, life = 0.45) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.9, 1, 10, 1, true).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide }));
    p.position.set(x, 0, z);
    this.add(p, life, (f, k) => { f.obj.scale.set(1 + k * 2, h * Math.min(1, k * 4), 1 + k * 2); ((f.obj as THREE.Mesh).material as THREE.Material).opacity = 0.6 * (1 - k); });
  }
  /** Thick jagged lightning between two points. */
  private bolt(ax: number, ay: number, az: number, bx: number, by: number, bz: number, color = 0xfff27a) {
    const pts: THREE.Vector3[] = [new THREE.Vector3(ax, ay, az)], n = 6;
    for (let i = 1; i < n; i++) { const k = i / n; pts.push(new THREE.Vector3(ax + (bx - ax) * k + Math.sin(i * 7.3) * 0.5, ay + (by - ay) * k + Math.cos(i * 5.1) * 0.4, az + (bz - az) * k + Math.cos(i * 3.7) * 0.5)); }
    pts.push(new THREE.Vector3(bx, by, bz));
    const g = new THREE.Group();
    const white = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false }), glow = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.6, depthWrite: false });
    for (let i = 0; i < pts.length - 1; i++) {
      const d = new THREE.Vector3().subVectors(pts[i + 1], pts[i]), len = d.length();
      for (const [m, w] of [[glow, 0.34], [white, 0.12]] as [THREE.Material, number][]) {
        const seg = new THREE.Mesh(new THREE.BoxGeometry(w, w, len), m); seg.position.copy(pts[i]).addScaledVector(d, 0.5); seg.lookAt(pts[i + 1]); g.add(seg);
      }
    }
    this.add(g, 0.3, (f, k) => { f.obj.visible = k < 0.5 || Math.floor(k * 20) % 2 === 0; white.opacity = 1 - k; glow.opacity = 0.6 * (1 - k); });
    this.sparks(bx, by, bz, color, 8, 2, 0.4, 1.5, 0.1);
  }

  /** Extra sparkle on top of each power, so the powers feel big. */
  private extras(e: FxEvent, hero: HeroBody) {
    if (e.type === 'smash') {
      this.flash(e.x, 0.1, e.z, 0xffe9a8, e.radius * 1.1, 0.4);
      this.pillar(e.x, e.z, 0xf5e6b8, 4, 0.4);
      this.sparks(e.x, 0.4, e.z, 0xffd23a, 24, e.radius * 0.5, 0.6, 4);
      const ring2 = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, side: THREE.DoubleSide, depthWrite: false }));
      ring2.position.set(e.x, 0.1, e.z);
      this.add(ring2, 0.7, (f, k) => { f.obj.scale.setScalar(0.2 + Math.max(0, k - 0.15) * e.radius * 1.2); ((f.obj as THREE.Mesh).material as THREE.Material).opacity = 0.9 * (1 - k); });
    } else if (e.type === 'shield_start') {
      this.flash(hero.x, 0.1, hero.z, 0xf5b81b, 6, 0.5); this.sparks(hero.x, 1.2, hero.z, 0xf5b81b, 18, 3, 0.7, 2);
    } else if (e.type === 'drone_start') {
      this.flash(hero.x, 0.1, hero.z, 0x6ad8ff, 5, 0.5); this.sparks(hero.x, 3, hero.z, 0x6ad8ff, 14, 2, 0.6, 1.5);
    } else if (e.type === 'fan') {
      this.flash(e.x + e.dx * 1.5, 0.1, e.z + e.dz * 1.5, 0xffe27a, 3, 0.2);
      this.sparks(e.x + e.dx * 1.5, 1.4, e.z + e.dz * 1.5, 0xfff3b0, 12, 3, 0.35, 1);
    } else if (e.type === 'echo') {
      this.flash(e.x, 0.1, e.z, 0xfff3d6, e.radius * 0.9, 0.5); this.sparks(e.x, 1, e.z, 0xffd23a, 20, e.radius * 0.45, 0.8, 2);
    } else if (e.type === 'breath') {
      for (let i = 0; i < 16; i++) this.sparks(e.x + e.dx * (2 + i * e.range / 16), 1.5, e.z + e.dz * (2 + i * e.range / 16), i % 2 ? 0xff5a1f : 0xffc23a, 1, 1.2, 0.9, 3, 0.18);
      this.flash(e.x + e.dx * e.range * 0.5, 0.1, e.z + e.dz * e.range * 0.5, 0xff7a1f, e.range * 0.5, 0.5);
    } else if (e.type === 'dash') {
      for (let i = 0; i < 6; i++) { const k = i / 5; this.sparks(e.fromX + (e.toX - e.fromX) * k, 0.8 + (i % 2) * 0.6, e.fromZ + (e.toZ - e.fromZ) * k, 0xffffff, 3, 1.4, 0.4, 0.6); }
      this.flash(e.toX, 0.1, e.toZ, 0xf5e6b8, 4, 0.35);
    } else if (e.type === 'zap') {
      this.bolt(e.fromX, 3.2, e.fromZ, e.toX, 1.2, e.toZ);
    }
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

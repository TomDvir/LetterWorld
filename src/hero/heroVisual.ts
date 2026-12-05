import * as THREE from 'three';
import { buildLetter, type Font } from '../gfx/letterMesh';
import { letterColor, type Equipment, type Slot } from './equipment';
import { buildBody, buildBoot, buildFace, buildGlove, buildHat, freshLook, lookItem, type Look } from './look';

/** Where each slot sits on the body, as [x, y, z-rotation, size]. Feet are at y = 0. */
const LAYOUT: Record<Slot, { x: number; y: number; rz: number; size: number }> = {
  belly:    { x: 0,     y: 1.35, rz: 0,     size: 1.3 },
  head:     { x: 0,     y: 2.45, rz: 0,     size: 0.85 },
  leftArm:  { x: 0.95,  y: 1.4,  rz: -0.45, size: 0.8 },
  rightArm: { x: -0.95, y: 1.4,  rz: 0.45,  size: 0.8 },
  leftLeg:  { x: 0.3,   y: 0.36, rz: 0,     size: 0.72 },
  rightLeg: { x: -0.3,  y: 0.36, rz: 0,     size: 0.72 },
};

const stubMat = new THREE.MeshToonMaterial({ color: 0xb7bdce });

/** The hero's body: each equipped letter keeps its own shape and colour (owner decision 34). */
export class HeroVisual {
  root = new THREE.Group();
  private parts = new Map<Slot, THREE.Object3D>();

  look: Look = freshLook();
  constructor(private font: Font, private eq: Equipment) {
    this.rebuild();
  }

  rebuild() {
    for (const p of this.parts.values()) this.root.remove(p);
    this.parts.clear();
    (Object.keys(LAYOUT) as Slot[]).forEach((slot) => {
      const L = LAYOUT[slot];
      const letter = this.eq.slots[slot];
      let obj: THREE.Object3D;
      if (letter) {
        obj = buildLetter(this.font, letter, { color: this.look.color ? parseInt(this.look.color.slice(1), 16) : letterColor(letter), size: L.size });
        obj.userData.letter = letter;
        if (this.look.flip) obj.scale.x = -1;
        this.dress(obj, slot, L.size);
      } else {
        obj = new THREE.Mesh(new THREE.SphereGeometry(L.size * 0.14, 12, 8), stubMat);
        obj.userData.letter = null;
      }
      obj.position.set(L.x, L.y, 0);
      obj.rotation.z = L.rz;
      obj.userData.slot = slot;
      this.parts.set(slot, obj);
      this.root.add(obj);
    });
    this.addEyes();
    this.addLook();
  }

  /** Gloves on the arms and boots on the legs (they ride along with the limb). */
  private dress(obj: THREE.Object3D, slot: Slot, size: number) {
    if (slot === 'leftArm' || slot === 'rightArm') {
      const it = lookItem('gloves', this.look.gloves);
      if (it) { const g = buildGlove(it.color!); g.position.set(0, -size * 0.38, 0.03); obj.add(g); }
    }
    if (slot === 'leftLeg' || slot === 'rightLeg') {
      const it = lookItem('boots', this.look.boots);
      if (it) { const b = buildBoot(it.color!); b.position.set(0, -size * 0.4, 0.04); obj.add(b); }
    }
  }

  private looks?: THREE.Group;
  /** Hat, beard, body piece and the name above the head. */
  private addLook() {
    if (this.looks) this.root.remove(this.looks);
    const g = new THREE.Group();
    const slot: Slot = this.eq.slots.head ? 'head' : 'belly';
    const L = LAYOUT[slot];
    if (this.look.hat !== 'none') { const h = buildHat(this.look.hat); h.scale.setScalar(L.size * 1.1); h.position.set(0, L.y + L.size * 0.46, 0); g.add(h); }
    if (this.look.face !== 'none') { const f = buildFace(this.look.face, L.size); f.position.set(0, L.y - L.size * 0.12, L.size * 0.32); g.add(f); }
    if (this.look.body !== 'none') {
      const bl = LAYOUT.belly, b = buildBody(this.look.body, bl.size);
      if (this.look.body === 'cape') b.position.set(0, bl.y + bl.size * 0.3, -bl.size * 0.28);
      else if (this.look.body === 'scarf') b.position.set(0, bl.y + bl.size * 0.38, 0);
      else b.position.set(0, bl.y + bl.size * 0.25, bl.size * 0.3);
      g.add(b);
    }
    if (this.look.name) {
      const cv = document.createElement('canvas'); cv.width = 256; cv.height = 64;
      const c = cv.getContext('2d')!;
      c.font = '900 40px "Lilita One", system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.lineWidth = 8; c.strokeStyle = '#1f2433'; c.strokeText(this.look.name, 128, 34); c.fillStyle = '#ffffff'; c.fillText(this.look.name, 128, 34);
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), fog: false, transparent: true }));
      sp.scale.set(2.4, 0.6, 1); sp.position.set(0, (this.look.hat === 'none' ? L.y + L.size * 0.6 : L.y + L.size * 1.5) + 0.3, 0); g.add(sp);
    }
    this.looks = g; this.root.add(g);
  }

  private eyes?: THREE.Group;
  private addEyes() {
    if (this.eyes) this.root.remove(this.eyes);
    const g = new THREE.Group();
    const white = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const dark = new THREE.MeshBasicMaterial({ color: 0x1f2433 });
    // eyes sit on the head when there is one, otherwise on the belly
    const slot: Slot = this.eq.slots.head ? 'head' : 'belly';
    const L = LAYOUT[slot];
    [-1, 1].forEach((sx) => {
      const e = new THREE.Mesh(new THREE.SphereGeometry(L.size * 0.1, 12, 8), white);
      e.position.set(sx * L.size * 0.16, L.y + L.size * 0.12, L.size * 0.3);
      const p = new THREE.Mesh(new THREE.SphereGeometry(L.size * 0.05, 8, 6), dark);
      p.position.set(sx * L.size * 0.16, L.y + L.size * 0.12, L.size * 0.38);
      g.add(e, p);
    });
    this.eyes = g;
    this.root.add(g);
  }

  /** Names of the letter meshes currently on the body, by slot. For tests. */
  lettersBySlot(): Record<string, string | null> {
    const out: Record<string, string | null> = {};
    for (const [slot, o] of this.parts) out[slot] = (o.userData.letter as string | null) ?? null;
    return out;
  }
}

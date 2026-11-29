import * as THREE from 'three';
import { buildLetter, type Font } from '../gfx/letterMesh';
import { letterColor, type Equipment, type Slot } from './equipment';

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
        obj = buildLetter(this.font, letter, { color: letterColor(letter), size: L.size });
        obj.userData.letter = letter;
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

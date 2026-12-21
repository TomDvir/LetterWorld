import * as THREE from 'three';
import { letterFromGeometry, type Font } from './letterMesh';
import type { Npc } from '../npc/npc';
import { mergeStatic } from './mergeStatic';
import { bakeColors, fitsFor } from './wardrobe';
import { dress, lookFor } from './outfits';

const matCache = new Map<number, THREE.MeshToonMaterial>();
const mat = (c: number) => { let m = matCache.get(c); if (!m) { m = new THREE.MeshToonMaterial({ color: c }); matCache.set(c, m); } return m; };
const eyeBlack = new THREE.MeshBasicMaterial({ color: 0x1f2433 });
const labelCache = new Map<string, THREE.CanvasTexture>();

/** Floating name tag. */
export function nameLabel(text: string): THREE.Sprite {
  let tex = labelCache.get(text);
  if (!tex) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 64;
    const g = c.getContext('2d')!;
    g.font = '900 34px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = 7; g.strokeStyle = '#1f2433'; g.strokeText(text, 128, 34);
    g.fillStyle = '#ffffff'; g.fillText(text, 128, 34);
    tex = new THREE.CanvasTexture(c); labelCache.set(text, tex);
  }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
  s.scale.set(2.8, 0.7, 1); s.renderOrder = 9;
  return s;
}

/** A person of the A tribe: the letter A in animal skins, with a few things that show who they are. */
export class NpcView {
  root = new THREE.Group();
  private body: THREE.Group = new THREE.Group();
  private bobSeed: number;
  private S = 1;
  private markY = 3;
  private label!: THREE.Sprite;
  private mark: THREE.Sprite | null = null;
  private markOn = false;

  constructor(font: Font, public npc: Npc) {
    this.bobSeed = npc.x * 0.37 + npc.z * 0.11;
    // the person: the letter (a light shared shape), dressed in clothes that fit it (see wardrobe.ts and outfits.ts), with a face and things in the hands
    const { real, design: fit } = fitsFor(font, npc.letter);
    const letter = letterFromGeometry(real.geo, npc.color);
    letter.position.y = 1.15;
    const dressed = dress(fit, lookFor(npc), real);
    const wear = new THREE.Group(); wear.position.y = 1.15;
    wear.add(dressed.faceGroup, dressed.wear);
    this.body.add(letter, wear);
    const S = npc.scale * 1.2; // a little bigger so they read well from far away
    this.S = S;
    this.body.scale.setScalar(S);
    bakeColors(this.body);
    const merged = mergeStatic(this.body); // far fewer draw calls
    merged.scale.setScalar(S);
    this.body = merged;
    this.root.add(this.body);
    const label = nameLabel(npc.name);
    label.position.y = 2.9 * S + 0.3;
    this.label = label;
    this.root.add(label);
    this.markY = 2.9 * S + 1.1;
    const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.8 * S, 16).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.22, depthWrite: false }));
    shadow.position.y = 0.04;
    this.root.add(shadow);
  }

  /** A bouncing golden "!" over a person who has a story to tell (an extra quest you have not found yet). */
  setQuestMark(on: boolean) {
    this.markOn = on;
    if (on && !this.mark) {
      const c = document.createElement('canvas'); c.width = 64; c.height = 96;
      const g = c.getContext('2d')!; g.font = '900 84px "Lilita One", system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.lineWidth = 10; g.strokeStyle = '#7a4a00'; g.strokeText('!', 32, 50); g.fillStyle = '#ffd23a'; g.fillText('!', 32, 50);
      this.mark = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthTest: false }));
      this.mark.scale.set(0.9, 1.35, 1); this.mark.renderOrder = 10; this.root.add(this.mark);
    }
    if (this.mark) this.mark.visible = on;
  }
  setQuestMarkIfChanged(on: boolean) { if (on !== this.markOn) this.setQuestMark(on); }
  get hasQuestMark() { return this.markOn; }

  /** Gentle bobbing, and turn toward the hero when he is near. */
  /** Has this person been put at their spot at least once? (far-away people are not updated every frame) */
  placed = false;
  sync(time: number, heroX: number, heroZ: number, groundY: number) {
    this.placed = true;
    const d = Math.hypot(heroX - this.npc.x, heroZ - this.npc.z);
    this.root.position.set(this.npc.x, groundY, this.npc.z);
    if (d < 9) {
      const target = Math.atan2(heroX - this.npc.x, heroZ - this.npc.z);
      let diff = target - this.body.rotation.y;
      diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      this.body.rotation.y += diff * 0.12;
    }
    // alive: breathes and sways; when the hero is near they hop and wave (rock from side to side)
    const near = d < 7 ? 1 - d / 7 : 0;
    this.body.position.y = Math.abs(Math.sin(time * 2.2 + this.bobSeed)) * 0.06 + near * Math.abs(Math.sin(time * 5 + this.bobSeed)) * 0.16;
    this.body.rotation.z = Math.sin(time * 1.4 + this.bobSeed) * 0.02 + near * Math.sin(time * 6 + this.bobSeed) * 0.1;
    const br = 1 + Math.sin(time * 2.1 + this.bobSeed) * 0.015;
    this.body.scale.set(this.S / br, this.S * br, this.S / br);
    // name tags show only when you are near (they used to shine through buildings from far away and overlap in crowds)
    const fade = Math.min(1, Math.max(0, (26 - d) / 8));
    this.label.visible = fade > 0;
    (this.label.material as THREE.SpriteMaterial).opacity = fade;
    if (this.mark && this.markOn) { this.mark.position.y = this.markY + Math.abs(Math.sin(time * 3 + this.bobSeed)) * 0.35; this.mark.visible = d < 45; }
    this.root.visible = d < 130;   // far people are skipped (fewer draw calls)
  }
}

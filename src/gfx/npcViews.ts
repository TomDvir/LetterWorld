import * as THREE from 'three';
import { buildLetter, type Font } from './letterMesh';
import type { Npc } from '../npc/npc';
import { mergeStatic } from './mergeStatic';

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
    const letter = buildLetter(font, npc.letter, { color: npc.color, size: 1.7 });
    letter.position.y = 1.15;
    const fur = mat(0x8a5a3b), furDark = mat(0x5e3b25), bone = mat(0xfff3d6);
    const roman = npc.land === 'C', modern = npc.land === 'Z', bronzeAge = npc.land === 'B' || npc.land === 'D' || npc.land === 'E' || npc.land === 'F', medieval = npc.land === 'D' || npc.land === 'E', western = npc.land === 'F';
    if (modern) {
      // modern clothes: a hoodie in the person's colour, light trousers and white sneakers
      const hood = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.6, 0.8, 12), mat(npc.role === 'ruler' ? 0x2b2f4a : npc.color));
      hood.position.y = 0.85;
      const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.2, 0.06), mat(0x1f2433)); pocket.position.set(0, 0.7, 0.58);
      this.body.add(letter, hood, pocket);
      [-1, 1].forEach((k) => { const sh = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.16, 0.5), mat(0xffffff)); sh.position.set(k * 0.22, 0.08, 0.1); this.body.add(sh); });
    } else if (bronzeAge) {
      // Bronze Age clothes: a wool tunic in the person's colour, a leather belt with a bronze buckle, and a hem
      const tunic = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.7, 0.8, 12), mat(npc.color));
      tunic.position.y = 0.82;
      const hem = new THREE.Mesh(new THREE.CylinderGeometry(0.695, 0.71, 0.1, 12), mat(0xf4ead0)); hem.position.y = 0.46;
      const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.53, 0.53, 0.1, 12), mat(0x6b4a2a)); belt.position.y = 1.08;
      const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.06), mat(0xd9992f)); buckle.position.set(0, 1.08, 0.53);
      this.body.add(letter, tunic, hem, belt, buckle);
      [-1, 1].forEach((k) => { const sh = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.14, 0.5), mat(0x6b4a2a)); sh.position.set(k * 0.22, 0.07, 0.1); this.body.add(sh); });   // leather shoes
    } else if (!roman) {
      // fur tunic around the middle, with a ragged edge
      const tunic = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.72, 0.55, 10), fur);
      tunic.position.y = 0.78;
      this.body.add(letter, tunic);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const t = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.25, 5), fur);
        t.position.set(Math.cos(a) * 0.68, 0.42, Math.sin(a) * 0.68); t.rotation.x = Math.PI;
        this.body.add(t);
      }
    } else {
      // Roman tunic: cream cloth with a red hem, a gold belt and a sash
      const tunic = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.74, 0.75, 12), mat(0xf6f0e0));
      tunic.position.y = 0.8;
      const hem = new THREE.Mesh(new THREE.CylinderGeometry(0.745, 0.76, 0.12, 12), mat(0xb02a2a));
      hem.position.y = 0.46;
      const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.53, 0.53, 0.1, 12), mat(0xe2b23a));
      belt.position.y = 1.08;
      const sash = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.9, 0.06), mat(npc.role === 'ruler' ? 0x8a4fe0 : 0xb02a2a));
      sash.position.set(0.05, 1.2, 0.34); sash.rotation.z = 0.5;
      this.body.add(letter, tunic, hem, belt, sash);
    }
    // eyes
    [-1, 1].forEach((k) => {
      const e = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), mat(0xffffff)); e.position.set(k * 0.16 + (roman ? -0.08 : 0), 1.55, 0.33);
      const p = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), eyeBlack); p.position.set(k * 0.16 + (roman ? -0.08 : 0), 1.55, 0.42);
      this.body.add(e, p);
    });
    const top = 2.05;
    if (bronzeAge) {
      const bz = mat(0xd9992f), leather = mat(0x6b4a2a);
      if (western) {                                                                            // a cowboy hat with a band, a bandana, and for the sheriff a star
        const hatCol = npc.role === 'ruler' ? 0x4a3a2a : npc.role === 'shop' ? 0xe0c070 : npc.role === 'sailor' ? 0x2f3a4a : 0x8a6a44;
        const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.44, 0.42, 12), mat(hatCol)); crown.position.set(-0.05, top + 0.12, 0);
        const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.06, 16), mat(hatCol)); brim.position.set(-0.05, top - 0.07, 0);
        const band = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.1, 12), mat(0x7a1f1f)); band.position.set(-0.05, top, 0);
        const bandana = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.42, 0.16, 12), mat(npc.color)); bandana.position.set(-0.05, 1.32, 0.05);
        this.body.add(crown, brim, band, bandana);
        if (npc.role === 'ruler') { const star = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 5).rotateX(Math.PI / 2), mat(0xf2c230)); star.position.set(0.28, 1.15, 0.58); this.body.add(star); }
        if (npc.role === 'shop') { const apron = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.6, 0.06), mat(0xf4ead0)); apron.position.set(0, 1.0, 0.56); this.body.add(apron); }
        if (npc.role === 'sailor') { const lantern = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.3, 0.22), mat(0xffd23a)); lantern.position.set(0.75, 0.9, 0.35); this.body.add(lantern); }
      } else if (medieval && npc.role === 'ruler') {
        const gold = mat(0xf2c230);                                                                 // a golden crown, a long red cloak with white fur, a sceptre
        const band = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.5, 0.2, 12), gold); band.position.set(-0.05, top + 0.05, 0); this.body.add(band);
        for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; const sp = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.28, 5), gold); sp.position.set(-0.05 + Math.cos(a) * 0.42, top + 0.28, Math.sin(a) * 0.42); this.body.add(sp); }
        const cloak = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.7, 0.1), mat(0xb02a2a)); cloak.position.set(0, 1.2, -0.45);
        const fur = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.25, 0.14), mat(0xf4ead0)); fur.position.set(0, 2.0, -0.44);
        const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 2.2, 6), gold); staff.position.set(-0.85, 1.1, 0.3);
        const orb = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), mat(0x2f9bdc)); orb.position.set(-0.85, 2.3, 0.3);
        this.body.add(cloak, fur, staff, orb);
      } else if (medieval && npc.role === 'shop') {
        const cap = new THREE.Mesh(new THREE.SphereGeometry(0.52, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat(0x2f4fb0)); cap.position.set(-0.05, top - 0.12, 0);
        const feather = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.6, 5), mat(0xf4ead0)); feather.position.set(0.3, top + 0.3, 0); feather.rotation.z = -0.6;
        const apron = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.6, 0.06), mat(0xf4ead0)); apron.position.set(0, 1.0, 0.56);
        const pouch = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), leather); pouch.position.set(0.55, 0.85, 0.35);
        this.body.add(cap, feather, apron, pouch);
      } else if (npc.role === 'ruler') {
        const torc = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.06, 6, 14).rotateX(Math.PI / 2), bz); torc.position.set(-0.05, 1.5, 0);     // a heavy bronze neck ring
        const circlet = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.07, 6, 14).rotateX(Math.PI / 2), bz); circlet.position.set(-0.05, top + 0.05, 0);
        const cloak = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.6, 0.1), mat(0x8a5a3b)); cloak.position.set(0, 1.25, -0.45);
        const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 2.4, 6), leather); staff.position.set(-0.85, 1.2, 0.3);
        const orb = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), bz); orb.position.set(-0.85, 2.45, 0.3);
        this.body.add(torc, circlet, cloak, staff, orb);
      } else if (npc.role === 'shop') {
        const hat = new THREE.Mesh(new THREE.ConeGeometry(0.6, 0.5, 12), mat(0xe0c070)); hat.position.set(-0.05, top + 0.05, 0);   // a straw hat
        const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.05, 14), mat(0xe0c070)); brim.position.set(-0.05, top - 0.18, 0);
        const apron = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.6, 0.06), mat(0xf4ead0)); apron.position.set(0, 1.0, 0.56);
        const pouch = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), leather); pouch.position.set(0.55, 0.85, 0.35);
        this.body.add(hat, brim, apron, pouch);
      } else if (npc.role === 'sailor') {
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.56, 0.3, 12), mat(0xf4ead0)); cap.position.set(-0.05, top - 0.02, 0);          // a sailor's cap, a striped shirt and a coil of rope
        const band = new THREE.Mesh(new THREE.CylinderGeometry(0.57, 0.57, 0.08, 12), mat(0x2f4fb0)); band.position.set(-0.05, top - 0.12, 0);
        for (let k = 0; k < 3; k++) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.09, 0.06), mat(0x2f4fb0)); s.position.set(0, 0.85 + k * 0.2, 0.58); this.body.add(s); }
        const rope = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.05, 6, 12), mat(0xc9a46a)); rope.position.set(0.7, 0.9, 0.35);
        this.body.add(cap, band, rope);
      } else if (npc.role === 'smith') {
        const band = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.16, 12), mat(0x3a2a1c)); band.position.set(-0.05, top - 0.12, 0);   // a sooty headband
        const apron = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.9, 0.06), mat(0x4a3322)); apron.position.set(0, 1.0, 0.58);
        const hammer = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.0, 6), leather); hammer.position.set(0.85, 1.1, 0.3); hammer.rotation.z = -0.4;
        const head = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.28, 0.28), mat(0x59616d)); head.position.set(1.08, 1.6, 0.3);
        this.body.add(band, apron, hammer, head);
      } else if (npc.role === 'child') {
        [-1, 1].forEach((k) => { const braid = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.04, 0.6, 6), leather); braid.position.set(-0.05 + k * 0.5, top - 0.35, 0); this.body.add(braid); });
        const ribbon = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), mat(0xe8453c)); ribbon.position.set(0.2, top + 0.1, 0); this.body.add(ribbon);
      } else {
        // everyone else: a leather headband with a feather, or a hood
        const band = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.54, 0.1, 12), leather); band.position.set(-0.05, top - 0.1, 0);
        const feather = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.5, 5), mat(npc.color)); feather.position.set(0.2, top + 0.25, 0); feather.rotation.z = -0.4;
        this.body.add(band, feather);
      }
    } else if (modern) {
      const suit = mat(0x2b2f4a), glow = new THREE.MeshBasicMaterial({ color: 0x2fb4ff });
      if (npc.role === 'ruler') {
        const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.55, 12), suit); hat.position.set(-0.05, top + 0.3, 0);
        const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.06, 12), suit); brim.position.set(-0.05, top + 0.03, 0);
        const tie = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.55, 0.05), mat(0xe8453c)); tie.position.set(0, 1.15, 0.6);
        const sash = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.1, 0.5), mat(0x8a4fe0)); sash.position.set(0, 1.18, 0.0);
        this.body.add(hat, brim, tie, sash);
      } else if (npc.role === 'shop') {
        const cap = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat(0x1e8a4c)); cap.position.set(-0.05, top - 0.08, 0);
        const peak = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.06, 0.4), mat(0x1e8a4c)); peak.position.set(-0.05, top - 0.02, 0.5);
        const apron = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.6, 0.06), mat(0xffffff)); apron.position.set(0, 1.0, 0.6);
        this.body.add(cap, peak, apron);
      } else if (npc.role === 'engineer') {
        const hat = new THREE.Mesh(new THREE.SphereGeometry(0.52, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat(0xffd23a)); hat.position.set(-0.05, top - 0.05, 0);
        const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), glow); lamp.position.set(-0.05, top + 0.2, 0.45);
        const wrench = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.0, 0.06), mat(0x9aa3b5)); wrench.position.set(0.85, 1.0, 0.3); wrench.rotation.z = -0.4;
        const head = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.05, 6, 10), mat(0x9aa3b5)); head.position.set(1.05, 1.5, 0.3);
        this.body.add(hat, lamp, wrench, head);
      } else if (npc.role === 'child') {
        const pack = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.7, 0.3), mat(0xffd23a)); pack.position.set(0, 1.0, -0.6);
        const bow = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), mat(0xff5c8a)); bow.position.set(0.2, top + 0.1, 0);
        this.body.add(pack, bow);
      } else if (npc.id === 'zorba') {
        const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.4, 0.5, 12), mat(0xffffff)); hat.position.set(-0.05, top + 0.3, 0);
        const puff = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), mat(0xffffff)); puff.position.set(-0.05, top + 0.65, 0);
        const apron = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.7, 0.06), mat(0xffffff)); apron.position.set(0, 0.95, 0.6);
        this.body.add(hat, puff, apron);
      } else if (npc.id === 'zippy') {
        const cap = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat(0xe8453c)); cap.position.set(-0.05, top - 0.08, 0);
        const peak = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.06, 0.4), mat(0xe8453c)); peak.position.set(-0.05, top - 0.02, 0.5);
        const parcel = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.4, 0.4), mat(0xb98a55)); parcel.position.set(0.85, 0.9, 0.3);
        const tape = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.08, 0.42), mat(0xf5e6b8)); tape.position.set(0.85, 0.9, 0.3);
        this.body.add(cap, peak, parcel, tape);
      } else {
        // everyone else: headphones
        const band = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.05, 6, 14, Math.PI), mat(0x1f2433)); band.position.set(-0.05, top - 0.3, 0);
        [-1, 1].forEach((k) => { const cup = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), mat(0xe8453c)); cup.position.set(-0.05 + k * 0.47, top - 0.3, 0); this.body.add(cup); });
        this.body.add(band);
      }
    } else if (npc.role === 'chief') {
      ['0xe8452c', '0xf5b81b', '0x2f6fed', '0x18a374', '0xe8452c'].forEach((c, i) => {
        const f = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.8, 6), mat(Number(c)));
        f.position.set((i - 2) * 0.16, top + 0.35, 0); f.rotation.z = (i - 2) * -0.25;
        this.body.add(f);
      });
      const beard = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.7, 8), mat(0xffffff)); beard.position.set(0, 1.18, 0.4); beard.rotation.x = Math.PI;
      const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 2.4, 6), furDark); staff.position.set(-0.85, 1.2, 0.3);
      const skull = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), bone); skull.position.set(-0.85, 2.45, 0.3);
      this.body.add(beard, staff, skull);
    } else if (npc.role === 'ruler') {
      const wreath = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.07, 6, 14).rotateX(Math.PI / 2), mat(0xe2b23a)); wreath.position.set(-0.05, top + 0.08, 0);
      const cape = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.7, 0.08), mat(0x8a4fe0)); cape.position.set(0, 1.25, -0.45);
      const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 2.4, 6), furDark); staff.position.set(-0.85, 1.2, 0.3);
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), mat(0xe2b23a)); orb.position.set(-0.85, 2.45, 0.3);
      this.body.add(wreath, cape, staff, orb);
    } else if (npc.role === 'trainer') {
      const helm = new THREE.Mesh(new THREE.SphereGeometry(0.55, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat(0xaab2c2)); helm.position.set(-0.05, top - 0.12, 0);
      const crest = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.5, 0.8), mat(0xb02a2a)); crest.position.set(-0.05, top + 0.45, 0);
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.1, 0.03), mat(0xcfd5e2)); blade.position.set(0.9, 1.3, 0.3);
      const grip = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.1, 0.1), mat(0xe2b23a)); grip.position.set(0.9, 0.78, 0.3);
      const shield = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.1, 14).rotateX(Math.PI / 2), mat(0xb02a2a)); shield.position.set(-0.9, 1.2, 0.35);
      const boss = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), mat(0xe2b23a)); boss.position.set(-0.9, 1.2, 0.43);
      this.body.add(helm, crest, blade, grip, shield, boss);
    } else if (npc.role === 'shop') {
      const pouch = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), mat(0xb98a55)); pouch.position.set(0.55, 0.85, 0.35);
      const apron = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.6, 0.06), mat(0xf5e6b8)); apron.position.set(0, 1.2, 0.5);
      this.body.add(pouch, apron);
      for (let i = 0; i < 5; i++) { const n = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 5), bone); n.position.set((i - 2) * 0.13, 1.82 - Math.abs(i - 2) * 0.05, 0.38); this.body.add(n); }
    } else if (npc.role === 'hunter') {
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 2.7, 6), furDark); shaft.position.set(0.85, 1.35, 0.3);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.4, 6), mat(0x9aa3b5)); tip.position.set(0.85, 2.85, 0.3);
      const band = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.12, 0.5), mat(0xe8452c)); band.position.set(0, 1.9, 0.0);
      this.body.add(shaft, tip, band);
    } else {
      // everyone else: a bone in the hair
      if (roman) {
        const pin = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), mat(0xe2b23a)); pin.position.set(-0.1, top + 0.1, 0.05);
        this.body.add(pin);
      } else {
        const b = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.5, 6), bone); b.position.set(0.12, top + 0.18, 0); b.rotation.z = -0.6;
        this.body.add(b);
      }
    }
    const S = npc.scale * 1.2; // a little bigger so they read well from far away
    this.S = S;
    this.body.scale.setScalar(S);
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
  sync(time: number, heroX: number, heroZ: number, groundY: number) {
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
    this.root.visible = true;
  }
}

import * as THREE from 'three';
import type { Enemy } from '../combat/enemy';
import { buildLetter, letterFromGeometry, type Font } from './letterMesh';
import { heightAt } from '../world/terrain';
import { bakeColors, fitsFor } from './wardrobe';
import { dress, enemyLookFor } from './outfits';
import { mergeStatic } from './mergeStatic';

let letterFont: Font | null = null;
/** The font the fighters made of letters (bandits, gladiators, the champion) are built from. Set once at the start. */
export function setEnemyFont(f: Font) { letterFont = f; }

const mat = (c: number) => new THREE.MeshToonMaterial({ color: c });
const white = () => new THREE.MeshToonMaterial({ color: 0xffffff });
const dark = () => new THREE.MeshBasicMaterial({ color: 0x1f2433 });

function sphere(r: number, m: THREE.Material, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) {
  const o = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), m);
  o.position.set(x, y, z); o.scale.set(sx, sy, sz);
  return o;
}
function cone(r: number, h: number, m: THREE.Material, x: number, y: number, z: number, rx = 0, rz = 0) {
  const o = new THREE.Mesh(new THREE.ConeGeometry(r, h, 8), m);
  o.position.set(x, y, z); o.rotation.set(rx, 0, rz);
  return o;
}
function leg(x: number, z: number, h: number, m: THREE.Material, r = 0.12) {
  const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.1, h, 8), m);
  o.position.set(x, h / 2, z);
  return o;
}
function eyes(g: THREE.Group, x: number, y: number, z: number, s = 1) {
  [-1, 1].forEach((k) => {
    g.add(sphere(0.1 * s, white(), k * x, y, z), sphere(0.05 * s, dark(), k * x, y, z + 0.08 * s));
  });
}

/** A fighter made of a letter, in real clothes (see wardrobe.ts / outfits.ts). Returns false when this kind of enemy is not a dressed person. */
function dressedFighter(root: THREE.Group, type: string): boolean {
  const spec = enemyLookFor(type);
  if (!spec || !letterFont) return false;
  const { real, design: fit } = fitsFor(letterFont, spec.char), d = dress(fit, spec.look, real);
  const letter = letterFromGeometry(real.geo, spec.color);
  letter.position.y = 1.15; root.add(letter);
  const wear = new THREE.Group(); wear.position.y = 1.15; wear.add(d.faceGroup, d.wear);
  bakeColors(wear);
  const merged = mergeStatic(wear); merged.position.copy(wear.position); root.add(merged);
  if (spec.scale) root.scale.setScalar(spec.scale);
  return true;
}

/** Chunky cartoon animals built from simple shapes. Front is +z. */
function box(w: number, h: number, d: number, m: THREE.Material, x = 0, y = 0, z = 0) {
  const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  o.position.set(x, y, z);
  return o;
}

/** Robots of the Land of Z: boxes and glowing eyes, a little dented and a little silly. */
function buildRobot(type: string, root: THREE.Group, legs: THREE.Object3D[], spin: THREE.Object3D[]) {
  const body = mat(type === 'guardrobot' ? 0x4a5a78 : type === 'megarobot' ? 0x8a2f2f : 0x9aa6b8);
  const trim = mat(type === 'guardrobot' ? 0xffd23a : 0x2f3744), steel = mat(0x59616d);
  const glow = new THREE.MeshBasicMaterial({ color: type === 'drone' ? 0xff4d4d : type === 'smallrobot' ? 0x4fe0ff : 0xff9a1f });
  if (type === 'drone') {
    root.add(box(0.8, 0.3, 0.8, body, 0, 0.1, 0), sphere(0.22, glow, 0, -0.05, 0.35));
    for (const [x, z] of [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]]) {
      root.add(box(0.1, 0.1, 0.1, steel, x * 0.6, 0.1, z * 0.6));
      const arm = box(0.9, 0.05, 0.05, steel, x * 0.5, 0.15, z * 0.5); arm.rotation.y = Math.atan2(-z, x); root.add(arm);
      const rotor = new THREE.Group(); rotor.position.set(x, 0.3, z);
      rotor.add(box(0.9, 0.03, 0.12, trim), box(0.12, 0.03, 0.9, trim));
      spin.push(rotor); root.add(rotor);
    }
    return;
  }
  const big = type === 'guardrobot' || type === 'megarobot';
  const w = big ? 1.3 : 0.9;
  root.add(box(w, big ? 1.3 : 0.9, w * 0.8, body, 0, big ? 1.5 : 1.0, 0));                 // body
  root.add(box(w * 0.7, 0.25, w * 0.82, trim, 0, big ? 1.25 : 0.8, 0));                    // belt stripe
  root.add(box(w * 0.7, big ? 0.7 : 0.55, w * 0.7, steel, 0, big ? 2.5 : 1.75, 0));         // head
  root.add(box(w * 0.5, 0.14, 0.05, glow, 0, big ? 2.55 : 1.8, w * 0.36));                 // visor
  root.add(box(0.06, 0.4, 0.06, steel, 0, big ? 3.0 : 2.2, 0), sphere(0.1, glow, 0, big ? 3.25 : 2.45, 0));   // antenna
  [-1, 1].forEach((k) => {
    root.add(box(0.22, big ? 1.0 : 0.7, 0.22, steel, k * (w * 0.5 + 0.2), big ? 1.5 : 1.0, 0.1));                       // arms
    root.add(box(big ? 0.5 : 0.3, big ? 0.5 : 0.3, big ? 0.5 : 0.3, type === 'megarobot' ? trim : steel, k * (w * 0.5 + 0.2), big ? 0.85 : 0.6, 0.2));   // fists
    const l = box(0.28, big ? 0.9 : 0.5, 0.28, steel, k * w * 0.28, big ? 0.45 : 0.25, 0); legs.push(l); root.add(l);
    root.add(box(0.4, 0.14, 0.55, trim, k * w * 0.28, 0.07, 0.1));
  });
  if (type === 'guardrobot') root.add(box(1.0, 1.0, 0.1, mat(0xffd23a), 0, 1.5, w * 0.42), box(0.7, 0.14, 0.12, dark(), 0, 1.5, w * 0.44));   // a warning sign on the chest
  if (type === 'megarobot') { [-1, 1].forEach((k) => { const sp = box(0.2, 0.9, 0.2, steel, k * 0.5, 3.05, -0.1); sp.rotation.z = k * 0.2; root.add(sp); }); root.add(box(0.9, 0.5, 0.3, glow, 0, 1.6, w * 0.42)); }
}

function build(type: string): { root: THREE.Group; wings: THREE.Object3D[]; legs: THREE.Object3D[]; spin: THREE.Object3D[] } {
  const root = new THREE.Group();
  const wings: THREE.Object3D[] = [];
  const legs: THREE.Object3D[] = [];
  const spin: THREE.Object3D[] = [];
  if (type === 'smallrobot' || type === 'drone' || type === 'guardrobot' || type === 'megarobot') {
    buildRobot(type, root, legs, spin);
  } else if (dressedFighter(root, type)) {
    // a letter in real clothes: done
  } else if (type === 'boar') {
    const brown = mat(0x8a5a3b), dk = mat(0x5e3b25), tusk = mat(0xfff3d6);
    root.add(sphere(0.7, brown, 0, 0.85, 0, 1, 0.9, 1.3), sphere(0.42, dk, 0, 0.85, 1.0));
    eyes(root, 0.2, 1.0, 1.32, 0.9);
    root.add(sphere(0.16, mat(0xe8a0a0), 0, 0.8, 1.42));
    [-1, 1].forEach((k) => { root.add(cone(0.07, 0.35, tusk, k * 0.25, 0.7, 1.35, -0.9, k * 0.3)); root.add(cone(0.14, 0.28, dk, k * 0.25, 1.3, 0.85)); });
    [[-0.4, 0.55], [0.4, 0.55], [-0.4, -0.55], [0.4, -0.55]].forEach(([x, z]) => { const l = leg(x, z, 0.5, dk, 0.13); legs.push(l); root.add(l); });
  } else if (type === 'raptor') {
    const g = mat(0x3fa34d), lg = mat(0x2e7d3a), belly = mat(0xcfe8a0);
    root.add(sphere(0.55, g, 0, 1.0, 0, 0.9, 1, 1.3), sphere(0.34, g, 0, 1.55, 0.7, 1, 1, 1.1));
    eyes(root, 0.17, 1.65, 0.95, 0.9);
    root.add(sphere(0.3, belly, 0, 0.85, 0.15, 0.8, 0.8, 1.1));
    root.add(cone(0.22, 1.1, g, 0, 1.0, -0.95, -Math.PI / 2 - 0.2, 0));
    [-1, 1].forEach((k) => { const l = leg(k * 0.28, 0.1, 0.8, lg, 0.1); legs.push(l); root.add(l); root.add(cone(0.05, 0.16, mat(0xfff3d6), k * 0.28, 0.1, 0.25, Math.PI / 2, 0)); });
    [-1, 1].forEach((k) => root.add(cone(0.07, 0.2, mat(0xfff3d6), k * 0.12, 1.42, 1.08, Math.PI, 0)));
  } else if (type === 'cat') {
    const o = mat(0xe8963c), st = mat(0x8a4a1c), fang = mat(0xffffff);
    root.add(sphere(0.65, o, 0, 0.95, 0, 0.95, 0.95, 1.4), sphere(0.5, o, 0, 1.1, 0.95));
    eyes(root, 0.22, 1.25, 1.38, 1);
    root.add(sphere(0.12, dark(), 0, 1.08, 1.47));
    [-1, 1].forEach((k) => {
      root.add(cone(0.08, 0.55, fang, k * 0.22, 0.75, 1.38, Math.PI, 0)); // long sabre fangs
      root.add(cone(0.15, 0.3, o, k * 0.3, 1.6, 0.9));
    });
    [-0.4, 0.1, 0.55].forEach((z) => { const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.08, 0.12), st); stripe.position.set(0, 1.55, z); root.add(stripe); });
    root.add(cone(0.1, 1.0, o, 0, 1.3, -1.2, -Math.PI / 2 + 0.6, 0));
    [[-0.4, 0.6], [0.4, 0.6], [-0.4, -0.6], [0.4, -0.6]].forEach(([x, z]) => { const l = leg(x, z, 0.55, st, 0.15); legs.push(l); root.add(l); });
  } else if (type === 'wolf') {
    const gray = mat(0x8a8f9a), light = mat(0xd5d9e0), dk = mat(0x5a5f6a);
    root.add(sphere(0.6, gray, 0, 0.95, 0, 0.85, 0.9, 1.5), sphere(0.42, light, 0, 0.8, 0.25, 0.7, 0.7, 1.2), sphere(0.4, gray, 0, 1.15, 0.95));
    root.add(cone(0.2, 0.6, dk, 0, 1.05, 1.4, Math.PI / 2, 0));                       // snout
    root.add(sphere(0.08, dark(), 0, 1.08, 1.7));
    [-1, 1].forEach((k) => {
      root.add(cone(0.14, 0.4, dk, k * 0.22, 1.6, 0.85));                               // ears
      root.add(sphere(0.09, new THREE.MeshToonMaterial({ color: 0xffd23a }), k * 0.2, 1.25, 1.2), sphere(0.04, dark(), k * 0.2, 1.25, 1.28));
    });
    root.add(cone(0.28, 1.0, gray, 0, 1.15, -1.1, -Math.PI / 2 - 0.5, 0));              // bushy tail
    [[-0.3, 0.55], [0.3, 0.55], [-0.3, -0.55], [0.3, -0.55]].forEach(([x, z]) => { const l = leg(x, z, 0.65, dk, 0.1); legs.push(l); root.add(l); });
  } else if (type === 'bear') {
    const br = mat(0x7a4a2a), dk = mat(0x4e2e18), snout = mat(0xc9a070), claw = mat(0xfff3d6);
    root.add(sphere(0.85, br, 0, 1.05, 0, 1, 0.95, 1.35), sphere(0.55, br, 0, 1.45, 1.1), sphere(0.28, snout, 0, 1.32, 1.55, 1, 0.85, 1.1), sphere(0.1, dark(), 0, 1.4, 1.82));
    eyes(root, 0.22, 1.65, 1.5, 0.9);
    [-1, 1].forEach((k) => { root.add(sphere(0.2, dk, k * 0.38, 1.95, 1.0)); root.add(cone(0.05, 0.25, claw, k * 0.3, 0.12, 0.8, Math.PI / 2, 0)); });
    [[-0.5, 0.6], [0.5, 0.6], [-0.5, -0.6], [0.5, -0.6]].forEach(([x, z]) => { const l = leg(x, z, 0.7, dk, 0.25); legs.push(l); root.add(l); });
    root.add(sphere(0.2, br, 0, 1.0, -1.2));
    root.scale.setScalar(1.25);
  } else if (type === 'mammoth') {
    const fur = mat(0x6b4a30), dk = mat(0x4a3220), tusk = mat(0xfff3d6), skin = mat(0x8a6a4a);
    root.add(sphere(1.3, fur, 0, 2.0, 0, 1, 0.95, 1.5), sphere(0.9, fur, 0, 2.4, 1.7, 1, 1.1, 1));
    root.add(sphere(0.55, dk, 0, 2.9, 1.6, 1.2, 0.5, 1));                                             // a hairy tuft on the head
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, 2.2, 8), skin); trunk.position.set(0, 1.4, 2.5); trunk.rotation.x = -0.5; root.add(trunk);
    [-1, 1].forEach((k) => {
      root.add(sphere(0.1, white(), k * 0.45, 2.7, 2.35), sphere(0.05, dark(), k * 0.45, 2.7, 2.43));
      const t = new THREE.Mesh(new THREE.ConeGeometry(0.2, 2.2, 8), tusk); t.position.set(k * 0.7, 1.7, 2.7); t.rotation.x = -1.2; t.rotation.z = k * 0.3; root.add(t);
      root.add(sphere(0.7, dk, k * 1.0, 2.6, 1.4, 0.3, 1, 1));                                           // ears
      [[k * 0.8, 1.0], [k * 0.8, -1.0]].forEach(([x, z]) => { const l = leg(x, z, 1.3, fur, 0.38); legs.push(l); root.add(l); });
    });
    root.add(cone(0.25, 0.9, dk, 0, 1.7, -2.2, -Math.PI / 2 - 0.4, 0));
    root.scale.setScalar(1.8);
  } else if (type === 'goldbull') {
    const gold = mat(0xe2b23a), dk = mat(0xa87e1e), horn = mat(0xfff3d6);
    root.add(sphere(0.8, gold, 0, 1.1, 0, 0.95, 0.95, 1.4), sphere(0.5, gold, 0, 1.35, 1.2), sphere(0.22, dk, 0, 1.1, 1.65, 1, 0.8, 1), sphere(0.1, dark(), 0, 1.15, 1.85));
    eyes(root, 0.22, 1.55, 1.55, 0.9);
    [-1, 1].forEach((k) => { const h = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.9, 7), horn); h.position.set(k * 0.55, 1.95, 1.15); h.rotation.z = -k * 0.9; root.add(h); });
    [[-0.45, 0.65], [0.45, 0.65], [-0.45, -0.65], [0.45, -0.65]].forEach(([x, z]) => { const l = leg(x, z, 0.75, dk, 0.16); legs.push(l); root.add(l); });
    root.add(cone(0.08, 0.9, dk, 0, 1.2, -1.3, -Math.PI / 2 + 0.5, 0));
  } else if (type === 'thief' || type === 'banditking') {
    // a letter B in rough clothes, with a mask (the king: a horned bronze helmet, bronze armour and a big club)
    const king = type === 'banditking';
    if (letterFont) { const b = buildLetter(letterFont, 'B', { color: king ? 0xc98a2e : 0x6b5a45, size: 1.7 }); b.position.y = 1.15; root.add(b); }
    const cloth = mat(king ? 0x7a2a2a : 0x4a3a2c);
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.74, 0.7, 12), cloth); skirt.position.y = 0.8; root.add(skirt);
    [-1, 1].forEach((k) => { root.add(sphere(0.11, white(), k * 0.16 - 0.08, 1.55, 0.33), sphere(0.055, dark(), k * 0.16 - 0.08, 1.55, 0.42)); });
    const bz = mat(0xd9992f), wood = mat(0x7a5a3a);
    if (!king) {
      const mask = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.18, 0.1), dark()); mask.position.set(-0.08, 1.56, 0.36); root.add(mask);
      const hood = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat(0x3a2c20)); hood.position.set(-0.05, 1.95, 0); root.add(hood);
      const dagger = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.8, 0.04), bz); dagger.position.set(0.85, 1.2, 0.3); dagger.rotation.z = -0.3; root.add(dagger);
      const sack = sphere(0.28, mat(0xb98a55), -0.8, 0.9, -0.1); root.add(sack);
    } else {
      const helm = new THREE.Mesh(new THREE.SphereGeometry(0.58, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), bz); helm.position.set(-0.05, 1.93, 0); root.add(helm);
      [-1, 1].forEach((k) => { const horn = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.9, 6), mat(0xfff3d6)); horn.position.set(-0.05 + k * 0.62, 2.35, 0); horn.rotation.z = -k * 0.7; root.add(horn); });
      const plate = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.7, 0.14), bz); plate.position.set(0, 1.2, 0.42); root.add(plate);
      const shield = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.1, 14).rotateX(Math.PI / 2), bz); shield.position.set(-0.9, 1.2, 0.35); root.add(shield);
      const club = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.2, 1.8, 7), wood); club.position.set(0.9, 1.4, 0.3); club.rotation.z = -0.35; root.add(club);
      const spikes = sphere(0.3, wood, 1.2, 2.2, 0.3); root.add(spikes);
      const cape = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.8, 0.08), mat(0x7a2a2a)); cape.position.set(0, 1.25, -0.45); root.add(cape);
      root.scale.setScalar(1.7);
    }
  } else if (type === 'bandit' || type === 'gladiator' || type === 'crassus') {
    // a letter C in rough clothes, with the things that make each one different
    const color = type === 'bandit' ? 0x7a6a55 : type === 'gladiator' ? 0xaab2c2 : 0xe2b23a;
    if (letterFont) { const c = buildLetter(letterFont, 'C', { color, size: 1.7 }); c.position.y = 1.15; root.add(c); }
    const cloth = mat(type === 'bandit' ? 0x8a6a45 : type === 'gladiator' ? 0x7a3a2a : 0xb02a2a);
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.74, 0.7, 12), cloth); skirt.position.y = 0.8; root.add(skirt);
    [-1, 1].forEach((k) => {
      root.add(sphere(0.11, white(), k * 0.16 - 0.08, 1.55, 0.33), sphere(0.055, dark(), k * 0.16 - 0.08, 1.55, 0.42));
    });
    const steel = mat(0xcfd5e2), goldM = mat(0xe2b23a), wood = mat(0x7a5a3a);
    if (type === 'bandit') {
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.16, 12), mat(0xb02a2a)); band.position.set(-0.05, 1.98, 0); root.add(band);
      const mask = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.16, 0.1), dark()); mask.position.set(-0.08, 1.56, 0.36); root.add(mask);
      const club = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.12, 1.2, 6), wood); club.position.set(0.85, 1.4, 0.3); club.rotation.z = -0.4; root.add(club);
    } else {
      const helm = new THREE.Mesh(new THREE.SphereGeometry(0.55, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), type === 'crassus' ? goldM : mat(0xaab2c2)); helm.position.set(-0.05, 1.93, 0); root.add(helm);
      const crest = new THREE.Mesh(new THREE.BoxGeometry(0.12, type === 'crassus' ? 0.95 : 0.5, 0.9), mat(0xb02a2a)); crest.position.set(-0.05, type === 'crassus' ? 2.55 : 2.4, 0); root.add(crest);
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.12, type === 'crassus' ? 1.6 : 1.1, 0.04), steel); blade.position.set(0.9, 1.35, 0.3); root.add(blade);
      const hilt = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.1, 0.1), goldM); hilt.position.set(0.9, 0.8, 0.3); root.add(hilt);
      const shield = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.1, 14).rotateX(Math.PI / 2), type === 'crassus' ? mat(0xb02a2a) : mat(0xb0752a)); shield.position.set(-0.9, 1.2, 0.35); root.add(shield);
      const boss = new THREE.Mesh(new THREE.SphereGeometry(0.17, 8, 6), goldM); boss.position.set(-0.9, 1.2, 0.44); root.add(boss);
      if (type === 'crassus') { const cape = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.8, 0.08), mat(0xb02a2a)); cape.position.set(0, 1.25, -0.45); root.add(cape); root.scale.setScalar(1.7); }
    }
  } else if (type === 'goblin') {
    // a small green goblin with big pointed ears, a loincloth and a rusty knife
    const gr = mat(0x6aa84a), dk = mat(0x3d6a2a), cloth = mat(0x7a5a3a), rust = mat(0x9a7a5a);
    root.add(sphere(0.55, gr, 0, 0.85, 0, 0.9, 1, 0.8), sphere(0.45, gr, 0, 1.55, 0.05));
    root.add(cone(0.12, 0.2, dk, 0, 1.5, 0.45, Math.PI / 2, 0));
    [-1, 1].forEach((k) => { root.add(cone(0.14, 0.7, gr, k * 0.5, 1.7, 0, 0, -k * 1.1)); root.add(sphere(0.1, white(), k * 0.17, 1.62, 0.37), sphere(0.05, dark(), k * 0.17, 1.62, 0.45)); });
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.5, 0.35, 8), cloth); skirt.position.y = 0.62; root.add(skirt);
    const knife = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.7, 0.03), rust); knife.position.set(0.7, 1.0, 0.25); knife.rotation.z = -0.4; root.add(knife);
    [[-0.2, 0.1], [0.2, 0.1]].forEach(([x, z]) => { const l = leg(x, z, 0.5, dk, 0.1); legs.push(l); root.add(l); });
    root.scale.setScalar(0.95);
  } else if (type === 'darkknight') {
    // a letter D in black armour with a plumed helmet, a long sword and a dark shield
    if (letterFont) { const d = buildLetter(letterFont, 'D', { color: 0x2f3340, size: 1.7 }); d.position.y = 1.15; root.add(d); }
    const iron = mat(0x4a4f5c), steel = mat(0xcfd5e2), blackc = mat(0x1d1f27), red = mat(0xb02a2a);
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.74, 0.7, 12), blackc); skirt.position.y = 0.8; root.add(skirt);
    [-1, 1].forEach((k) => { root.add(sphere(0.11, new THREE.MeshBasicMaterial({ color: 0xff4a2a }) as any, k * 0.16 - 0.08, 1.55, 0.33)); });
    const helm = new THREE.Mesh(new THREE.SphereGeometry(0.58, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), iron); helm.position.set(-0.05, 1.93, 0); root.add(helm);
    const plume = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.6, 0.9), red); plume.position.set(-0.05, 2.5, 0); root.add(plume);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.4, 0.04), steel); blade.position.set(0.9, 1.35, 0.3); root.add(blade);
    const hilt = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.1, 0.1), iron); hilt.position.set(0.9, 0.7, 0.3); root.add(hilt);
    const shield = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.1, 14).rotateX(Math.PI / 2), blackc); shield.position.set(-0.9, 1.2, 0.35); root.add(shield);
    const cross = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.7, 0.04), red); cross.position.set(-0.9, 1.2, 0.42); root.add(cross);
  } else if (type === 'dragon') {
    // a big red dragon: long body, neck and snout, bat wings, horns, a spiked tail
    const rd = mat(0xb8322a), dk = mat(0x7a1f1f), belly = mat(0xe8c27a), horn = mat(0xfff3d6), wing = mat(0x8a2a3a);
    root.add(sphere(1.2, rd, 0, 2.0, 0, 1, 0.95, 1.7), sphere(0.95, belly, 0, 1.7, 0.5, 0.8, 0.8, 1.4));
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.62, 1.8, 10), rd); neck.position.set(0, 3.0, 1.7); neck.rotation.x = 0.45; root.add(neck);
    root.add(sphere(0.7, rd, 0, 3.8, 2.4, 1, 0.9, 1.25));
    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.4, 0.9), dk); snout.position.set(0, 3.65, 3.1); root.add(snout);
    [-1, 1].forEach((k) => {
      root.add(sphere(0.13, new THREE.MeshBasicMaterial({ color: 0xffd23a }) as any, k * 0.35, 4.05, 2.9), sphere(0.06, dark(), k * 0.35, 4.05, 3.02));
      root.add(cone(0.12, 0.7, horn, k * 0.35, 4.5, 2.1, -0.4, -k * 0.3));
      const w = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.08, 2.4), wing); w.position.set(k * 2.3, 3.2, -0.2); w.rotation.z = k * 0.45; root.add(w);
      const rib = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.5, 5), dk); rib.rotation.z = Math.PI / 2 - k * 0.45; rib.position.set(k * 2.3, 3.3, -1.2); root.add(rib);
    });
    for (let i = 0; i < 7; i++) root.add(cone(0.15, 0.45, horn, 0, 3.0 - i * 0.1 + (i < 3 ? 0.4 : 0), 1.2 - i * 0.55, 0, 0));
    root.add(cone(0.55, 3.2, dk, 0, 1.2, -3.2, -Math.PI / 2 - 0.15, 0));
    [[-0.8, 0.9], [0.8, 0.9], [-0.8, -0.9], [0.8, -0.9]].forEach(([x, z]) => { const l = leg(x, z, 1.1, dk, 0.3); legs.push(l); root.add(l); });
    root.scale.setScalar(1.5);
  } else if (type === 'pirate' || type === 'piratecaptain') {
    // a letter E in pirate clothes: a bandana (the captain: a big tricorn hat and a long red coat), an eye patch, a cutlass
    const cap = type === 'piratecaptain';
    if (letterFont) { const e = buildLetter(letterFont, 'E', { color: cap ? 0x2a2a34 : 0x6b5a45, size: 1.7 }); e.position.y = 1.15; root.add(e); }
    const cloth = mat(cap ? 0x8a1f1f : 0x3a4a6a);
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.74, 0.7, 12), cloth); skirt.position.y = 0.8; root.add(skirt);
    [-1, 1].forEach((k) => { root.add(sphere(0.11, white(), k * 0.16 - 0.08, 1.55, 0.33), sphere(0.055, dark(), k * 0.16 - 0.08, 1.55, 0.42)); });
    const patch = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.18, 0.06), dark()); patch.position.set(0.08, 1.56, 0.42); root.add(patch);
    const steel = mat(0xcfd5e2), goldM = mat(0xe2b23a);
    if (!cap) {
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.2, 12), mat(0xb02a2a)); band.position.set(-0.05, 1.95, 0); root.add(band);
      const knot = sphere(0.14, mat(0xb02a2a), -0.5, 1.9, -0.2); root.add(knot);
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.1, 0.04), steel); blade.position.set(0.9, 1.3, 0.3); blade.rotation.z = -0.3; root.add(blade);
      const hilt = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.1, 0.1), goldM); hilt.position.set(0.82, 0.78, 0.3); root.add(hilt);
    } else {
      const hat = new THREE.Mesh(new THREE.ConeGeometry(0.9, 0.55, 3), dark()); hat.position.set(-0.05, 2.1, 0); hat.rotation.y = Math.PI / 2; root.add(hat);
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.06, 3), dark()); brim.position.set(-0.05, 1.92, 0); brim.rotation.y = Math.PI / 2; root.add(brim);
      const plume = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.7, 5), mat(0xffffff)); plume.position.set(0.35, 2.4, 0); plume.rotation.z = -0.6; root.add(plume);
      const coat = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.5, 0.12), cloth); coat.position.set(0, 1.2, -0.45); root.add(coat);
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.6, 0.04), steel); blade.position.set(0.95, 1.4, 0.3); blade.rotation.z = -0.3; root.add(blade);
      const guard = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.05, 6, 12, Math.PI), goldM); guard.position.set(0.82, 0.78, 0.3); root.add(guard);
      const hook = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.05, 6, 10, Math.PI * 1.4), steel); hook.position.set(-0.85, 1.0, 0.3); root.add(hook);
      root.scale.setScalar(1.7);
    }
  } else if (type === 'crab') {
    // a big red crab: a flat shell, two raised claws, eyes on stalks and six legs
    const rd = mat(0xd9482a), dk = mat(0xa8301c);
    root.add(sphere(0.8, rd, 0, 0.7, 0, 1.2, 0.55, 0.95));
    [-1, 1].forEach((k) => {
      root.add(sphere(0.3, rd, k * 1.15, 1.0, 0.75, 1, 0.8, 1.2), sphere(0.22, dk, k * 1.3, 1.25, 1.05));
      const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.4, 5), dk); stalk.position.set(k * 0.3, 1.2, 0.7); root.add(stalk);
      root.add(sphere(0.12, white(), k * 0.3, 1.45, 0.72), sphere(0.06, dark(), k * 0.3, 1.45, 0.82));
      [0.35, -0.05, -0.45].forEach((z) => { const l = leg(k * 0.8, z, 0.5, dk, 0.07); legs.push(l); root.add(l); });
    });
  } else if (type === 'outlaw' || type === 'outlawboss') {
    // a letter F in a cowboy hat and a bandana over the nose; the boss: a big black hat, a long coat and two revolvers
    const boss = type === 'outlawboss';
    if (letterFont) { const f = buildLetter(letterFont, 'F', { color: boss ? 0x2a2a34 : 0x7a6a50, size: 1.7 }); f.position.y = 1.15; root.add(f); }
    const cloth = mat(boss ? 0x2a2a34 : 0x6a4a30), hatCol = mat(boss ? 0x1a1a22 : 0x8a6a44), steel = mat(0xcfd5e2);
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.74, 0.7, 12), cloth); skirt.position.y = 0.8; root.add(skirt);
    [-1, 1].forEach((k) => { root.add(sphere(0.11, white(), k * 0.16 - 0.08, 1.55, 0.33), sphere(0.055, dark(), k * 0.16 - 0.08, 1.55, 0.42)); });
    const mask = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.22, 0.1), mat(0xb02a2a)); mask.position.set(-0.08, 1.38, 0.38); root.add(mask);
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.44, 0.46, 12), hatCol); crown.position.set(-0.05, 2.15, 0); root.add(crown);
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.07, 16), hatCol); brim.position.set(-0.05, 1.93, 0); root.add(brim);
    const gun = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.5, 0.1), steel); gun.position.set(0.85, 1.2, 0.4); gun.rotation.z = -0.9; root.add(gun);
    if (boss) {
      const coat = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.6, 0.12), cloth); coat.position.set(0, 1.15, -0.45); root.add(coat);
      const gun2 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.5, 0.1), steel); gun2.position.set(-0.85, 1.2, 0.4); gun2.rotation.z = 0.9; root.add(gun2);
      const tnt = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.6, 6), mat(0xb02a2a)); tnt.position.set(0.7, 0.85, -0.35); root.add(tnt);
      root.scale.setScalar(1.7);
    }
  } else if (type === 'crow') {
    // a big black crow: round body, wings, a sharp beak, a red eye and two thin legs
    const bk = mat(0x1a1a26), sheen = mat(0x3a3a5a), beak = mat(0xe0a02a);
    root.add(sphere(0.55, bk, 0, 0.95, 0, 0.9, 0.85, 1.4), sphere(0.34, bk, 0, 1.35, 0.7), sphere(0.2, sheen, 0, 1.05, -0.3, 1, 0.5, 1.2));
    root.add(cone(0.1, 0.4, beak, 0, 1.33, 1.1, Math.PI / 2, 0), sphere(0.06, new THREE.MeshBasicMaterial({ color: 0xff3a3a }), 0.18, 1.45, 0.95), sphere(0.06, new THREE.MeshBasicMaterial({ color: 0xff3a3a }), -0.18, 1.45, 0.95));
    root.add(cone(0.3, 0.9, bk, 0, 0.95, -1.0, -Math.PI / 2 - 0.2, 0));
    [-1, 1].forEach((k) => {
      const w = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.06, 0.6), bk); w.position.set(k * 0.75, 1.15, 0.0); w.rotation.z = k * 0.35; w.userData.k = k; root.add(w); wings.push(w);
      const l = leg(k * 0.2, 0.0, 0.55, beak, 0.04); legs.push(l); root.add(l);
    });
  } else if (type === 'hound') {
    // a grey wolfhound: long body, long snout, pointy ears, a bushy tail
    const gr = mat(0x8a8e98), lt = mat(0xc8ccd6), dk = mat(0x4a4e58);
    root.add(sphere(0.55, gr, 0, 0.95, 0, 0.8, 0.85, 1.6), sphere(0.36, lt, 0, 0.8, 0.3, 0.7, 0.7, 1.2), sphere(0.34, gr, 0, 1.25, 1.0));
    root.add(cone(0.16, 0.7, dk, 0, 1.15, 1.5, Math.PI / 2, 0), sphere(0.07, dark(), 0, 1.18, 1.85));
    [-1, 1].forEach((k) => { root.add(cone(0.14, 0.45, gr, k * 0.2, 1.7, 0.9)); root.add(sphere(0.07, new THREE.MeshToonMaterial({ color: 0xffd23a }), k * 0.17, 1.35, 1.25), sphere(0.04, dark(), k * 0.17, 1.35, 1.32)); });
    root.add(cone(0.2, 1.0, gr, 0, 1.1, -1.2, -Math.PI / 2 - 0.5, 0));
    [[-0.3, 0.6], [0.3, 0.6], [-0.3, -0.6], [0.3, -0.6]].forEach(([x, z]) => { const l = leg(x, z, 0.8, dk, 0.09); legs.push(l); root.add(l); });
  } else if (type === 'snake') {
    // a coiled rattlesnake: stacked rings, a raised head with a tongue and a rattle tail
    const sk = mat(0xb8a05a), dk = mat(0x7a6a30);
    [0.7, 0.55, 0.4].forEach((r, i) => { const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.18, 6, 14).rotateX(Math.PI / 2), i % 2 ? dk : sk); ring.position.y = 0.2 + i * 0.28; root.add(ring); });
    root.add(sphere(0.3, sk, 0, 1.3, 0.35, 1, 0.8, 1.3), sphere(0.08, dark(), 0.12, 1.38, 0.6), sphere(0.08, dark(), -0.12, 1.38, 0.6));
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.2, 0.9, 7), sk); neck.position.set(0, 0.85, 0.3); root.add(neck);
    const tongue = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.02, 0.35), mat(0xd9302a)); tongue.position.set(0, 1.25, 0.8); root.add(tongue);
    root.add(cone(0.14, 0.4, mat(0xfff3d6), 0.5, 0.35, -0.5, Math.PI / 2, 0));
  } else if (type === 'coyote') {
    const tan = mat(0xc8a070), light = mat(0xefe0c0), dk = mat(0x7a5a3a);
    root.add(sphere(0.55, tan, 0, 0.95, 0, 0.8, 0.85, 1.5), sphere(0.38, light, 0, 0.8, 0.25, 0.7, 0.7, 1.2), sphere(0.36, tan, 0, 1.15, 0.95));
    root.add(cone(0.18, 0.6, dk, 0, 1.05, 1.4, Math.PI / 2, 0), sphere(0.07, dark(), 0, 1.08, 1.7));
    [-1, 1].forEach((k) => { root.add(cone(0.16, 0.5, tan, k * 0.2, 1.65, 0.85)); root.add(sphere(0.08, new THREE.MeshToonMaterial({ color: 0xffd23a }), k * 0.18, 1.25, 1.2), sphere(0.04, dark(), k * 0.18, 1.25, 1.28)); });
    root.add(cone(0.22, 1.0, tan, 0, 1.0, -1.1, -Math.PI / 2 - 0.4, 0));
    [[-0.3, 0.55], [0.3, 0.55], [-0.3, -0.55], [0.3, -0.55]].forEach(([x, z]) => { const l = leg(x, z, 0.7, dk, 0.09); legs.push(l); root.add(l); });
  } else if (type === 'trex') {
    const g = mat(0x5aa84a), dk = mat(0x3d7a35), belly = mat(0xd9e8a0), tooth = mat(0xffffff), orange = mat(0xe8963c);
    root.add(sphere(1.0, g, 0, 2.0, 0, 1, 1.05, 1.6), sphere(0.8, belly, 0, 1.7, 0.45, 0.8, 0.8, 1.3), sphere(0.6, g, 0, 2.9, 1.5, 1, 1.1, 1.2));
    root.add(sphere(0.9, g, 0, 3.3, 2.3, 1, 0.9, 1.35));
    const jaw = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.28, 1.6), dk); jaw.position.set(0, 2.75, 2.45); root.add(jaw);
    for (let i = 0; i < 6; i++) { [-1, 1].forEach((k) => root.add(cone(0.08, 0.3, tooth, k * 0.42, 2.95, 1.9 + i * 0.22, Math.PI, 0))); }
    [-1, 1].forEach((k) => {
      root.add(sphere(0.2, white(), k * 0.45, 3.75, 2.55), sphere(0.1, dark(), k * 0.45, 3.75, 2.72));
      const brow = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.1, 0.15), dk); brow.position.set(k * 0.45, 4.0, 2.6); brow.rotation.z = k * -0.4; root.add(brow);
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.7, 6), g); arm.position.set(k * 0.75, 2.0, 1.7); arm.rotation.x = 0.8; root.add(arm);
      const l = leg(k * 0.65, 0.2, 1.9, g, 0.38); legs.push(l); root.add(l);
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.2, 1.0), dk); foot.position.set(k * 0.65, 0.1, 0.5); root.add(foot);
    });
    root.add(cone(0.7, 4.0, g, 0, 1.9, -3.0, -Math.PI / 2 - 0.12, 0));
    for (let i = 0; i < 6; i++) root.add(cone(0.18, 0.6 - i * 0.05, orange, 0, 3.0 - i * 0.18, 1.0 - i * 0.7));
    root.scale.setScalar(2.1);
  } else {
    const teal = mat(0x2fb5a3), eye = mat(0xff7a59), wing = new THREE.MeshToonMaterial({ color: 0xdff6ff, transparent: true, opacity: 0.6, side: THREE.DoubleSide });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.1, 1.6, 10).rotateX(Math.PI / 2), teal);
    body.position.set(0, 0.9, -0.2);
    root.add(body, sphere(0.3, teal, 0, 0.95, 0.75));
    [-1, 1].forEach((k) => root.add(sphere(0.2, eye, k * 0.22, 1.05, 0.9)));
    eyes(root, 0.12, 1.05, 1.08, 0.5);
    [[0.2, 0.2], [0.2, -0.3]].forEach(([_, z], i) => [-1, 1].forEach((k) => {
      const w = new THREE.Group();
      const pane = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.03, 0.4), wing);
      pane.position.x = k * 0.55;
      w.add(pane);
      w.position.set(0, 1.0, z + (i ? 0 : 0.2));
      w.userData.k = k;
      wings.push(w); root.add(w);
    }));
  }
  return { root, wings, legs, spin };
}

export class EnemyView {
  root = new THREE.Group();
  private model: ReturnType<typeof build>;
  private mats: THREE.MeshToonMaterial[] = [];
  private deathT = 0;
  private stars: THREE.Mesh;
  private shadow: THREE.Mesh;

  constructor(public enemy: Enemy) {
    this.model = build(enemy.type);
    this.root.add(this.model.root);
    this.model.root.traverse((o) => { const me = o as THREE.Mesh; const m = me.material; if (m instanceof THREE.MeshToonMaterial) { const own = m.clone(); me.material = own; this.mats.push(own); } });   // every fighter has its own materials (they flash when hit)
    this.stars = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.06, 6, 16).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffe27a }));
    const big = enemy.type === 'trex' ? 3 : enemy.type === 'crassus' ? 1.8 : enemy.type === 'megarobot' ? 3 : enemy.type === 'banditking' ? 1.8 : enemy.type === 'dragon' ? 3 : enemy.type === 'outlawboss' || enemy.type === 'napoleon' ? 1.8 : enemy.type === 'piratecaptain' ? 1.8 : enemy.type === 'mammoth' ? 2.4 : enemy.type === 'guardrobot' ? 1.4 : 1;
    this.stars.position.y = enemy.type === 'trex' ? 9 : enemy.type === 'crassus' ? 5.4 : enemy.type === 'megarobot' ? 9 : enemy.type === 'banditking' ? 5.4 : enemy.type === 'dragon' ? 9 : enemy.type === 'outlawboss' || enemy.type === 'napoleon' ? 5.4 : enemy.type === 'piratecaptain' ? 5.4 : enemy.type === 'mammoth' ? 7 : enemy.type === 'guardrobot' ? 4 : enemy.type === 'drone' ? 0.8 : 2.4; this.stars.visible = false;
    if (big > 1) this.stars.scale.setScalar(big);
    this.shadow = new THREE.Mesh(new THREE.CircleGeometry(0.9, 18).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.22, depthWrite: false }));
    this.shadow.position.y = 0.03;
    if (enemy.type === 'trex') this.shadow.scale.setScalar(3.2);
    if (enemy.type === 'crassus') this.shadow.scale.setScalar(2);
    if (enemy.type === 'megarobot') this.shadow.scale.setScalar(3);
    if (enemy.type === 'banditking') this.shadow.scale.setScalar(2);
    if (enemy.type === 'dragon') this.shadow.scale.setScalar(4);
    if (enemy.type === 'outlawboss' || enemy.type === 'napoleon') this.shadow.scale.setScalar(2);
    if (enemy.type === 'piratecaptain') this.shadow.scale.setScalar(2);
    if (enemy.type === 'mammoth') this.shadow.scale.setScalar(3);
    if (enemy.type === 'bear') this.shadow.scale.setScalar(1.4);
    if (enemy.type === 'guardrobot') this.shadow.scale.setScalar(1.4);
    this.root.add(this.stars);
    if (enemy.elite) this.root.scale.setScalar(1.25);
  }

  /** The shadow is a separate object so it stays on the ground when the animal flies. */
  addTo(scene: THREE.Scene) { scene.add(this.root, this.shadow); }

  /** Take this animal out of the world for good. */
  removeFrom(scene: THREE.Scene) { scene.remove(this.root, this.shadow); }

  /** Hide animals that are far from the hero (saves drawing time). */
  cull(near: boolean) { this.root.visible = near; this.shadow.visible = near; }

  sync(time: number, dt: number) {
    const e = this.enemy;
    if (e.dead) {
      this.deathT += dt;
      const k = Math.min(1, this.deathT / 0.5);
      this.model.root.rotation.y += dt * 18;
      this.model.root.scale.setScalar(Math.max(0.001, 1 - k));
      this.root.visible = k < 1; this.shadow.visible = k < 1;
    } else {
      if (this.deathT > 0) { this.deathT = 0; this.model.root.scale.setScalar(1); this.model.root.rotation.set(0, 0, 0); this.root.visible = true; this.shadow.visible = true; }
      this.model.root.rotation.y = e.yaw;
    }
    const gy = heightAt(e.x, e.z);   // animals and robots stand on the ground, also on a hill
    this.root.position.set(e.x, gy + e.flyY, e.z);
    this.shadow.position.set(e.x, gy + 0.03, e.z);
    const moving = e.phase === 'chase' || e.phase === 'dash' || e.phase === 'leap' || e.phase === 'circle';
    const bob = moving ? Math.abs(Math.sin(time * 14 + e.id)) * 0.12 : Math.sin(time * 2 + e.id) * 0.03;
    this.model.root.position.y = bob;
    this.model.root.rotation.z = moving ? Math.sin(time * 14 + e.id) * 0.07 : Math.sin(time * 1.6 + e.id) * 0.015;       // waddles when it runs, sways when it waits
    this.model.legs.forEach((l, i) => { l.rotation.x = moving ? Math.sin(time * 14 + i * Math.PI * 0.5) * 0.5 : 0; });
    this.model.wings.forEach((w) => { w.rotation.z = (w.userData.k as number) * Math.sin(time * 50 + e.id) * 0.5; });
    // wind-up: lean back a little so the hit is readable
    this.model.root.rotation.x = e.phase === 'windup' ? -0.25 : e.phase === 'stomp' ? 0.22 : e.phase === 'roar' ? -0.3 : 0;
    this.model.spin.forEach((r) => { r.rotation.y = time * 40; });
    const base = e.type === 'trex' ? 2.1 : e.type === 'crassus' ? 1.7 : e.type === 'megarobot' ? 2.4 : e.type === 'banditking' ? 1.7 : e.type === 'dragon' ? 1.5 : e.type === 'outlawboss' || e.type === 'napoleon' ? 1.7 : e.type === 'piratecaptain' ? 1.7 : e.type === 'mammoth' ? 1.8 : e.type === 'bear' ? 1.25 : e.type === 'guardrobot' ? 1.4 : 0;
    if (base) { const k = e.phase === 'roar' ? 1 + Math.sin(time * 30) * 0.03 : 1; this.model.root.scale.setScalar((e.dead ? this.model.root.scale.x : base) * k); }
    this.stars.visible = e.stunned && !e.dead;
    this.stars.rotation.y = time * 8;
    const flash = e.hitFlash > 0 ? 0.6 : 0;
    if (flash) this.mats.forEach((m) => m.emissive.setScalar(flash)); else if (e.elite) this.mats.forEach((m) => m.emissive.setRGB(0.4, 0.04, 0.04)); else this.mats.forEach((m) => m.emissive.setScalar(0));
  }
}

import * as THREE from 'three';
import { buildShip } from './sceneryE';
import { mergeStatic } from './mergeStatic';
import { hullColour, shipScale, PAINTS, SAILS, FLAGS, FIGURES, freshLook, type MonsterKind, type ShipLook } from '../combat/pirateShips';

const mats = new Map<number, THREE.MeshToonMaterial>();
const mat = (c: number) => { let m = mats.get(c); if (!m) { m = new THREE.MeshToonMaterial({ color: c }); mats.set(c, m); } return m; };

/** Where the crewmates stand on the deck, in the ship's own units (the ship is 20 long, the bow points to +x). */
export function crewSpots(n: number): { x: number; z: number }[] {
  const out: { x: number; z: number }[] = [];
  for (let i = 0; i < n; i++) out.push({ x: 5.2 - Math.floor(i / 2) * 3.6, z: i % 2 ? 1.9 : -1.9 });
  return out;
}

/**
 * Your own ship: the hull colour and size grow with the hull level, the sides get cannons with the gun level,
 * and every crewmate stands on the deck. One merged mesh (a few draw calls). The ship floats at y = 0 (its keel is just under).
 */
export function buildHeroShip(hull: number, guns: number, crew: number, look: ShipLook = freshLook()): THREE.Group {
  const root = new THREE.Group();
  const ship = buildShip(1, PAINTS[look.paint]?.color || hullColour(hull), false, SAILS[look.sail]?.color, FLAGS[look.flag]?.color);
  root.add(ship);
  const deckY = 3.05;
  for (let k = 0; k < guns * 2; k++) {                                                                // cannons along both sides
    const side = k % 2 ? 1 : -1, x = 4.5 - Math.floor(k / 2) * 3.2;
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.45, 2.2, 8), mat(0x2e3238)); c.rotation.x = Math.PI / 2; c.position.set(x, deckY + 0.7, side * 2.8); root.add(c);
    const b = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.4, 0.9), mat(0x6e4524)); b.position.set(x, deckY + 0.3, side * 2.5); root.add(b);
  }
  if (hull >= 2) { const rail = new THREE.Mesh(new THREE.BoxGeometry(16, 0.25, 0.2), mat(hull === 3 ? 0xffd23a : 0x888e98)); rail.position.set(-0.5, deckY + 0.9, 3.0); root.add(rail); const rail2 = rail.clone(); rail2.position.z = -3.0; root.add(rail2); }
  crewSpots(crew).forEach((p, i) => {                                                                  // little people with bandanas
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.55, 1.3, 8), mat([0xb02a2a, 0x2f4fb0, 0xe8a02a, 0x18a374, 0x6a3fb0, 0xe86fa6][i % 6])); body.position.set(p.x, deckY + 0.65, p.z); root.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.4, 8, 6), mat(0xf2c9a0)); head.position.set(p.x, deckY + 1.6, p.z); root.add(head);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.18, 8), mat(0x14141a)); band.position.set(p.x, deckY + 1.85, p.z); root.add(band);
  });
  if (look.figure > 0) {                                                                                // the figurehead on the bow
    const c = FIGURES[look.figure].color, m = mat(c);
    const body = new THREE.Mesh(look.figure === 2 ? new THREE.ConeGeometry(0.9, 2.6, 8) : new THREE.SphereGeometry(look.figure === 1 ? 1.0 : 0.8, 10, 8), m); body.position.set(11.4, 2.9, 0); if (look.figure === 2) body.rotation.z = -1.2; root.add(body);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.2, 6, 4), mat(0x101014)); eye.position.set(12.0, 3.2, 0.5); root.add(eye); const eye2 = eye.clone(); eye2.position.z = -0.5; root.add(eye2);
    if (look.figure === 1) { const mane = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.35, 6, 12), mat(0x8a5a1a)); mane.position.set(11.3, 2.9, 0); mane.rotation.y = Math.PI / 2; root.add(mane); }
    if (look.figure === 3) { const tail = new THREE.Mesh(new THREE.ConeGeometry(0.7, 1.6, 6), mat(0x2fa8d0)); tail.position.set(10.3, 2.1, 0); tail.rotation.z = 2.2; root.add(tail); }
  }
  const merged = mergeStatic(root);
  merged.scale.setScalar(shipScale(hull));
  return merged;
}

export interface MonsterView { group: THREE.Group; animate: (t: number, windup: number, hit: number) => void }

/** A sea serpent: a row of green humps that ripple through the water, a head with a fin and yellow eyes. */
function serpent(c1 = 0x2f9a6a, c2 = 0x1f6a4a, finCol = 0xd9482a, size = 1): MonsterView {
  const g = new THREE.Group();
  const green = mat(c1), dk = mat(c2);
  const humps: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(3.2 - i * 0.28, 10, 8), i % 2 ? green : dk); g.add(m); humps.push(m); }
  const head = new THREE.Group(); g.add(head);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(3.2, 10, 8), green); skull.scale.set(1.4, 0.9, 1); head.add(skull);
  const jaw = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.6, 2.4), dk); jaw.position.set(1.6, -1.4, 0); head.add(jaw);
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.55, 8, 6), mat(0xffe03a)); e.position.set(1.8, 1.0, s * 1.5); head.add(e); const p = new THREE.Mesh(new THREE.SphereGeometry(0.25, 6, 5), mat(0x14141a)); p.position.set(2.2, 1.0, s * 1.6); head.add(p); }
  const fin = new THREE.Mesh(new THREE.ConeGeometry(1.1, 3.4, 4), mat(finCol)); fin.position.set(-0.5, 3.4, 0); head.add(fin);
  const tail = new THREE.Mesh(new THREE.ConeGeometry(1.4, 7, 6), dk); tail.rotation.z = Math.PI / 2; g.add(tail);
  const animate = (t: number, windup: number, hit: number) => {
    const rear = Math.min(1, windup / 0.7);
    humps.forEach((m, i) => { const ph = t * 2.2 - i * 0.9; m.position.set(-i * 4.6 - 2, Math.max(-1.6, Math.sin(ph) * 2.0 - 0.9 + (i === 0 ? rear * 3 : 0)), Math.sin(ph * 0.5) * 1.2); });
    head.position.set(4, 0.6 + Math.sin(t * 2.2) * 0.6 + rear * 6, 0); head.rotation.z = rear * 0.7 + Math.sin(t * 1.5) * 0.08;
    tail.position.set(-6 * 4.6 - 6, -0.8 + Math.sin(t * 2.2 - 6 * 0.9) * 1.5, 0);
    g.children.forEach((c) => { const m = c as THREE.Mesh; if (m.isMesh) m.visible = true; });
    g.scale.setScalar(size * (1 + hit * 0.08));
  };
  return { group: g, animate };
}

/** A kraken: a purple dome with two big eyes and eight waving tentacles with suckers. */
function kraken(): MonsterView {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(8, 14, 10), mat(0x7a2fa0)); body.scale.set(1, 0.95, 1.1); g.add(body);
  const spots = new THREE.Mesh(new THREE.SphereGeometry(8.1, 10, 6, 0, Math.PI * 2, 0, 0.9), mat(0x9a4fc0)); spots.scale.copy(body.scale); g.add(spots);
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(1.7, 10, 8), mat(0xfff0a0)); e.position.set(6.4, 2.5, s * 3.2); g.add(e); const p = new THREE.Mesh(new THREE.SphereGeometry(0.8, 8, 6), mat(0x14141a)); p.position.set(7.9, 2.5, s * 3.3); g.add(p); }
  const arms: THREE.Group[] = [];
  for (let i = 0; i < 8; i++) {
    const a = new THREE.Group(); const ang = i / 8 * Math.PI * 2;
    const seg1 = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 2.0, 12, 8), mat(0x6a2490)); seg1.position.y = 6; a.add(seg1);
    const seg2 = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 1.4, 12, 8), mat(0x7a2fa0)); seg2.position.y = 17; a.add(seg2);
    a.position.set(Math.cos(ang) * 6.5, -2, Math.sin(ang) * 6.5); a.userData.ang = ang; g.add(a); arms.push(a);
  }
  const animate = (t: number, windup: number, hit: number) => {
    const rear = Math.min(1, windup / 0.7);
    body.position.y = 1 + Math.sin(t * 0.9) * 0.6 + rear * 1.5;
    arms.forEach((a, i) => { const ang = a.userData.ang as number; const out = 0.8 + Math.sin(t * 1.4 + i) * 0.25 - rear * 0.9; a.rotation.set(Math.sin(ang) * out, 0, -Math.cos(ang) * out); a.position.y = -2 + rear * 3; });
    g.scale.setScalar(1 + hit * 0.06);
  };
  return { group: g, animate };
}

/** A giant shark: a grey torpedo with a tall fin, a white belly and a lot of teeth. It swims fast and thrashes when it bites. */
function shark(): MonsterView {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(1.5, 12, 8), mat(0x7a8a98)); body.scale.set(4.4, 1.3, 1.5); g.add(body);
  const belly = new THREE.Mesh(new THREE.SphereGeometry(1.5, 10, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), mat(0xe8eef2)); belly.scale.set(4.3, 1.2, 1.45); g.add(belly);
  const fin = new THREE.Mesh(new THREE.ConeGeometry(1.1, 3.2, 4), mat(0x5a6a78)); fin.position.set(-0.6, 2.4, 0); fin.rotation.z = 0.25; g.add(fin);
  const tail = new THREE.Mesh(new THREE.ConeGeometry(1.5, 4, 4), mat(0x5a6a78)); tail.rotation.z = Math.PI / 2; tail.position.set(-7.6, 0.4, 0); tail.scale.set(1, 1, 0.3); g.add(tail);
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 6), mat(0x14141a)); e.position.set(4.2, 0.7, s * 1.2); g.add(e); const f = new THREE.Mesh(new THREE.ConeGeometry(0.7, 2.2, 4), mat(0x5a6a78)); f.position.set(1, -0.4, s * 2.4); f.rotation.x = s * 1.1; g.add(f); }
  for (let i = 0; i < 6; i++) { const t = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.55, 4), mat(0xffffff)); t.position.set(5.2, -0.5, (i - 2.5) * 0.4); t.rotation.z = Math.PI; g.add(t); }
  const animate = (t: number, windup: number, hit: number) => {
    const rear = Math.min(1, windup / 0.7);
    g.rotation.z = rear * 0.35; body.rotation.y = Math.sin(t * 5) * 0.08 * (1 + rear * 3); tail.rotation.y = Math.sin(t * 6) * 0.5;
    g.scale.setScalar(1 + hit * 0.08);
  };
  return { group: g, animate };
}

/** A storm jellyfish: a pink glowing dome with long stinging tentacles; it pulses slowly and flashes when it zaps. */
function jellyfish(): MonsterView {
  const g = new THREE.Group();
  const glass = new THREE.MeshToonMaterial({ color: 0xff7ac8, transparent: true, opacity: 0.82 });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(5, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), glass); dome.position.y = 0.5; g.add(dome);
  const core = new THREE.Mesh(new THREE.SphereGeometry(1.8, 10, 8), mat(0xfff08a)); core.position.y = 2; g.add(core);
  const tents: THREE.Mesh[] = [];
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, tn = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.12, 9, 5), mat(i % 2 ? 0xff9ad8 : 0xc24aa0)); tn.position.set(Math.cos(a) * 3.4, -3.8, Math.sin(a) * 3.4); g.add(tn); tents.push(tn); }
  const animate = (t: number, windup: number, hit: number) => {
    const rear = Math.min(1, windup / 0.7), pulse = 1 + Math.sin(t * 2.4) * 0.09;
    dome.scale.set(pulse, 1 / pulse, pulse); const bob = 1 + Math.sin(t * 1.2) * 0.5 + rear * 1.5; dome.position.y = 0.5 + bob; core.position.y = 2 + bob; 
    core.scale.setScalar(1 + rear * 1.4);
    tents.forEach((tn, i) => { tn.position.y = -3.8 + bob; tn.rotation.z = Math.sin(t * 2 + i) * 0.18; tn.rotation.x = Math.cos(t * 1.7 + i) * 0.18; });
    g.scale.setScalar(1 + hit * 0.08);
  };
  return { group: g, animate };
}

/** A giant crab: a red shell the size of a house, two huge claws that snap, and stalk eyes. */
function crab(): MonsterView {
  const g = new THREE.Group();
  const red = mat(0xc8402a), dk = mat(0x8a2a1a);
  const shell = new THREE.Mesh(new THREE.SphereGeometry(7, 14, 8), red); shell.scale.set(1.3, 0.55, 1.5); shell.position.y = 0.8; g.add(shell);
  const spots = new THREE.Mesh(new THREE.SphereGeometry(7.1, 10, 5, 0, Math.PI * 2, 0, 0.7), mat(0xe86a4a)); spots.scale.copy(shell.scale); spots.position.y = 0.8; g.add(spots);
  for (const s of [-1, 1]) { const st = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 2.4, 6), dk); st.position.set(7.4, 4.2, s * 2.4); g.add(st); const e = new THREE.Mesh(new THREE.SphereGeometry(0.9, 8, 6), mat(0xfff8d0)); e.position.set(7.4, 5.7, s * 2.4); g.add(e); const p = new THREE.Mesh(new THREE.SphereGeometry(0.4, 6, 5), mat(0x14141a)); p.position.set(8.1, 5.7, s * 2.4); g.add(p); }
  const claws: THREE.Group[] = [];
  for (const s of [-1, 1]) {
    const c = new THREE.Group(); const arm = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.4, 8, 7), red); arm.rotation.z = Math.PI / 2; arm.position.x = 4; c.add(arm);
    const up = new THREE.Mesh(new THREE.BoxGeometry(6, 1.8, 2.4), red); up.position.set(10, 1.2, 0); c.add(up); const lo = new THREE.Mesh(new THREE.BoxGeometry(5, 1.3, 2.2), dk); lo.position.set(9.6, -1.0, 0); c.add(lo);
    c.position.set(5.5, 1.6, s * 8.5); c.userData.s = s; g.add(c); claws.push(c);
  }
  for (let i = 0; i < 6; i++) { const lg = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.3, 6, 5), dk); lg.rotation.x = (i % 2 ? 1 : -1) * 1.0; lg.position.set(-3 + (i >> 1) * 3, 0, (i % 2 ? 1 : -1) * 8.5); g.add(lg); }
  const animate = (t: number, windup: number, hit: number) => {
    const rear = Math.min(1, windup / 0.7);
    shell.position.y = 0.8 + Math.sin(t * 1.1) * 0.25;
    claws.forEach((c, i) => { c.rotation.y = -(c.userData.s as number) * (0.25 + Math.sin(t * 1.6 + i) * 0.1 + rear * 0.6); c.position.y = 1.6 + rear * 2.5; });
    g.scale.setScalar(1 + hit * 0.06);
  };
  return { group: g, animate };
}

export function buildMonster(kind: MonsterKind): MonsterView {
  switch (kind) {
    case 'serpent': return serpent();
    case 'shark': return shark();
    case 'jellyfish': return jellyfish();
    case 'crab': return crab();
    case 'leviathan': return serpent(0x2a4aa8, 0x1a2a78, 0x66e0ff, 2.4);     // the biggest of all: a huge blue serpent with a glowing fin
    default: return kraken();
  }
}

/** A pirate ship picture: black sails and hull, merged into a few meshes. Size 1 is a 20 m sloop. */
export function buildPirateShip(kind: string, hullCol: number, scale: number, guard = false): THREE.Group {
  const root = new THREE.Group();
  root.add(buildShip(1, hullCol, !guard));
  // the crew stands on the deck: pirates in black with red bandanas, guards in blue with white caps
  const n = ({ sloop: 3, brig: 5, galleon: 8, cutter: 3, frigate: 6 } as Record<string, number>)[kind] ?? 3, deckY = 3.05;
  for (let i = 0; i < n; i++) {
    const x = 6 - (i >> 1) * 2.6, z = i % 2 ? 1.9 : -1.9;
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.55, 1.3, 7), mat(guard ? 0x2f56b8 : [0x1c1c22, 0x4a2a2a, 0x2a2a3a][i % 3])); body.position.set(x, deckY + 0.65, z); root.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.4, 7, 5), mat(0xf2c9a0)); head.position.set(x, deckY + 1.6, z); root.add(head);
    const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.43, 0.43, 0.2, 7), mat(guard ? 0xf4f4f8 : 0xc22a2a)); hat.position.set(x, deckY + 1.88, z); root.add(hat);
  }
  const m = mergeStatic(root);
  m.scale.setScalar(scale);
  return m;
}

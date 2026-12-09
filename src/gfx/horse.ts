import * as THREE from 'three';

const cache = new Map<number, THREE.MeshToonMaterial>();
const mat = (c: number) => { let m = cache.get(c); if (!m) { m = new THREE.MeshToonMaterial({ color: c }); cache.set(c, m); } return m; };
const box = (w: number, h: number, d: number, c: number, x: number, y: number, z: number) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c)); m.position.set(x, y, z); return m; };

/**
 * A blocky horse in the style of the game: body, neck, head, mane, tail and four legs. Faces +z. Feet are at y = 0.
 * `gallop(t, speed)` swings the legs; `userData.legs` holds them.
 */
export interface HorseExtras { blanket?: number; saddle?: number; charm?: number }
export function buildHorse(coat = 0x8a5a2b, mane = 0x2a1a10, ex: HorseExtras = {}): THREE.Group & { gallop: (t: number, speed: number) => void } {
  const g = new THREE.Group() as THREE.Group & { gallop: (t: number, speed: number) => void };
  const body = box(0.9, 0.9, 2.0, coat, 0, 1.55, 0);
  const neck = box(0.5, 0.9, 0.5, coat, 0, 2.15, 1.0); neck.rotation.x = -0.45;
  const head = box(0.45, 0.5, 0.95, coat, 0, 2.5, 1.5); head.rotation.x = 0.25;
  const muzzle = box(0.38, 0.36, 0.3, 0xd9c2a3, 0, 2.33, 1.95);
  const earL = box(0.12, 0.28, 0.1, coat, 0.15, 2.88, 1.25), earR = box(0.12, 0.28, 0.1, coat, -0.15, 2.88, 1.25);
  const eyeL = box(0.08, 0.1, 0.06, 0x111111, 0.24, 2.62, 1.55), eyeR = box(0.08, 0.1, 0.06, 0x111111, -0.24, 2.62, 1.55);
  const maneM = box(0.14, 0.9, 0.35, mane, 0, 2.35, 0.82); maneM.rotation.x = -0.45;
  const tail = box(0.18, 0.9, 0.2, mane, 0, 1.55, -1.1); tail.rotation.x = 0.35; tail.geometry.translate(0, -0.35, 0);
  const saddle = box(0.95, 0.12, 0.7, ex.saddle ?? 0x7a2f22, 0, 2.05, 0.1);
  const blanket = box(1.0, 0.1, 0.95, ex.blanket ?? 0x2f5fb8, 0, 2.0, 0.1), blanketEdge = box(1.02, 0.11, 0.1, 0xf5c02a, 0, 2.0, -0.38);
  const bridle = box(0.5, 0.07, 0.07, 0x7a2f22, 0, 2.62, 1.62), noseband = box(0.42, 0.07, 0.07, 0x7a2f22, 0, 2.36, 1.8);
  const whiteL = box(0.1, 0.13, 0.05, 0xffffff, 0.245, 2.62, 1.55), whiteR = box(0.1, 0.13, 0.05, 0xffffff, -0.245, 2.62, 1.55);
  const forelock = box(0.2, 0.28, 0.12, mane, 0, 2.82, 1.45);
  const stirrups = [0.55, -0.55].map((x) => box(0.06, 0.45, 0.06, 0x7a2f22, x, 1.75, 0.15));
  g.add(body, neck, head, muzzle, earL, earR, whiteL, whiteR, eyeL, eyeR, maneM, forelock, tail, blanket, blanketEdge, saddle, bridle, noseband, ...stirrups);
  const legs: THREE.Mesh[] = [];
  for (const [x, z] of [[0.3, 0.75], [-0.3, 0.75], [0.3, -0.75], [-0.3, -0.75]]) {
    const leg = box(0.22, 1.1, 0.22, coat, x, 0, z); leg.geometry.translate(0, -0.55, 0); leg.position.y = 1.15;
    const hoof = box(0.26, 0.14, 0.26, 0x222222, 0, -1.06, 0); const sock = box(0.25, 0.28, 0.25, 0xf1ece0, 0, -0.84, 0); if (z > 0) leg.add(sock); leg.add(hoof);
    legs.push(leg); g.add(leg);
  }
  const ch = ex.charm ?? 0;                                   // 1 flower crown, 2 star, 3 unicorn horn, 4 angel wings
  if (ch === 1) for (let i = 0; i < 5; i++) g.add(box(0.13, 0.13, 0.13, [0xf06aa8, 0xffe45a, 0xffffff, 0xb07af0, 0xf06aa8][i], -0.2 + i * 0.1, 2.88 - Math.abs(i - 2) * 0.03, 1.38));
  if (ch === 2) g.add(box(0.14, 0.14, 0.06, 0xffe45a, 0, 2.72, 1.64), box(0.07, 0.3, 0.05, 0xffe45a, 0, 2.72, 1.64), box(0.3, 0.07, 0.05, 0xffe45a, 0, 2.72, 1.64));
  if (ch === 3) { const horn = box(0.1, 0.6, 0.1, 0xfff2a0, 0, 3.15, 1.5); horn.rotation.x = 0.25; g.add(horn); }
  if (ch === 4) for (const sx of [1, -1]) { const w = box(0.08, 0.9, 1.3, 0xffffff, 0.55 * sx, 2.3, -0.1); w.rotation.z = -0.5 * sx; const w2 = box(0.06, 0.6, 0.9, 0xe8f0ff, 0.8 * sx, 2.55, -0.1); w2.rotation.z = -0.6 * sx; g.add(w, w2); }
  g.userData.legs = legs;
  g.gallop = (t, speed) => {
    const a = Math.min(1, speed) * 0.9;
    legs.forEach((l, i) => { l.rotation.x = Math.sin(t * 10 + (i === 0 || i === 3 ? 0 : Math.PI)) * a; });
    tail.rotation.x = 0.35 + Math.sin(t * 3) * 0.12 + Math.min(1, speed) * 0.4;
    head.rotation.x = 0.25 + Math.sin(t * 2) * 0.05;
  };
  return g;
}

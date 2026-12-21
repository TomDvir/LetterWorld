import * as THREE from 'three';
import type { Npc } from '../npc/npc';
import type { Font } from './letterMesh';
import { fitsFor } from './wardrobe';
import { DESIGN_K, FEET, TOP, arms, band, cape, collar, cm, face, frontPlate, garment, hat, prop, shade, legsAndFeet, skirt, slab, mixC, type Fit, type ShoeKind, type HatKind, type Pattern, type PropKind } from './wardrobe';

/** Every person's clothes. The look depends on the land (the age), the job and a little on the person (so villagers differ). */
const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const pick = <T,>(a: T[], h: number, k = 0): T => a[Math.floor(h / (k + 1)) % a.length];

interface Look {
  /** the shirt or tunic */ top?: { c: number; kind?: Pattern; c2?: number; y0?: number; thick?: number; rep?: [number, number] };
  /** trousers (a shell) */ legs?: { c: number; kind?: Pattern; c2?: number; y1?: number; rep?: [number, number] };
  /** a skirt / dress / robe skirt */ skirt?: { c: number; kind?: Pattern; c2?: number; waist?: number; hem?: number; flare?: number; trim?: number; folds?: number };
  /** an outer coat or tabard over the top */ coat?: { c: number; kind?: Pattern; c2?: number; y0: number; y1?: number; thick?: number; flare?: number };
  shoes?: { kind: ShoeKind; c: number; c2?: number };
  belt?: { c: number; buckle?: number; y?: number; h?: number };
  collar?: { kind: Parameters<typeof collar>[2]; c: number; c2?: number; y?: number };
  cape?: { c: number; kind?: Pattern; c2?: number; length?: number; lining?: number; clasp?: number; fur?: number };
  arms?: Parameters<typeof arms>[1];
  hat?: { kind: HatKind; c: number; c2?: number; c3?: number };
  prop?: { kind: PropKind; c?: number; c2?: number };
  face?: Parameters<typeof face>[1];
  /** small extras */ extras?: ((fit: Fit, g: THREE.Group) => void)[];
}

// ------------------------------------------------------------------ small decorations used by several looks
const apron = (c: number, kind: Pattern = 'plain'): ((f: Fit, g: THREE.Group) => void) => (f, g) => {
  const a = garment(f, -0.62, 0.05, c, kind, 0xffffff, 0.075, [1, 1]); g.add(a);
  const s = slab(f, 0.05, 0.1), str = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, s.rz * 2 + 0.2), cm(shade(c, 0.8))); str.position.set(s.cx - 0.2, 0.1, 0); g.add(str);
  const s2 = str.clone(); s2.position.x = s.cx + 0.2; g.add(s2);
};
const holster = (f: Fit, g: THREE.Group) => { const s = slab(f, -0.2, 0.1); const hl = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.3, 0.1), cm(0x4a2e18)); hl.position.set(s.maxX + 0.08, -0.3, 0.04); g.add(hl); const gn = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.12, 0.06), cm(0x59616d)); gn.position.set(s.maxX + 0.1, -0.12, 0.04); g.add(gn); };
const badge = (c: number, kind: 'star' | 'pin' | 'brooch' = 'star', dx = 0.25, y = 0.1): ((f: Fit, g: THREE.Group) => void) => (f, g) => {
  const s = slab(f, y, 0.1);
  if (kind === 'star') { const st = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.03, 5).rotateX(Math.PI / 2), cm(c)); st.position.set(s.cx + dx, y, s.maxZ + 0.1); g.add(st); const ring = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.012, 4, 5).rotateZ(Math.PI / 10), cm(shade(c, 1.15))); ring.position.copy(st.position); ring.position.z += 0.02; g.add(ring); }
  else { const b = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), cm(c)); b.position.set(s.cx + dx, y, s.maxZ + 0.1); g.add(b); }
};
const buttons = (c: number, n = 4, y0 = 0.1, y1 = -0.4): ((f: Fit, g: THREE.Group) => void) => (f, g) => { for (let i = 0; i < n; i++) { const y = y0 + (y1 - y0) * (i / Math.max(1, n - 1)), s = slab(f, y, 0.08); const b = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 5), cm(c)); b.position.set(s.cx + 0.03, y, s.maxZ + 0.1); g.add(b); } };
const pocket = (c: number, y = -0.3, dx = 0.22): ((f: Fit, g: THREE.Group) => void) => (f, g) => { const s = slab(f, y, 0.1); const p = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.16, 0.035), cm(c)); p.position.set(s.cx + dx, y, s.maxZ + 0.095); g.add(p); const fl = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.04, 0.04), cm(shade(c, 0.8))); fl.position.set(s.cx + dx, y + 0.07, s.maxZ + 0.098); g.add(fl); };
const tie = (c: number) => (f: Fit, g: THREE.Group) => { const s = slab(f, 0.0, 0.1); const kn = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 0.04), cm(c)); kn.position.set(s.cx, 0.15, s.maxZ + 0.1); g.add(kn); const bl = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.4, 0.035), cm(c)); bl.position.set(s.cx, -0.07, s.maxZ + 0.1); g.add(bl); const tp = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.1, 3), cm(c)); tp.position.set(s.cx, -0.3, s.maxZ + 0.1); tp.rotation.x = Math.PI; tp.scale.z = 0.4; g.add(tp); };
const suspenders = (c: number) => (f: Fit, g: THREE.Group) => { const s = slab(f, -0.1, 0.1); for (const d of [-1, 1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.6, 0.035), cm(c)); b.position.set(s.cx + d * 0.18, -0.02, s.maxZ + 0.1); g.add(b); } };
const fringe = (c: number, y: number, n = 14, len = 0.14): ((f: Fit, g: THREE.Group) => void) => (f, g) => { const s = slab(f, y + 0.15, 0.18); const rx = s.rx + 0.18, rz = Math.max(s.rz, 0.3) + 0.12; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; const c1 = new THREE.Mesh(new THREE.ConeGeometry(0.02, len, 4), cm(c)); c1.rotation.x = Math.PI; c1.position.set(s.cx + Math.cos(a) * rx, y - len / 2, Math.sin(a) * rz); g.add(c1); } };
const boneNecklace = (f: Fit, g: THREE.Group) => { g.add(collar(f, 0.2, 'necklace', 0xfff3d6, 0xc9b48a)); };
const hornedFur = (c: number, y: number) => (f: Fit, g: THREE.Group) => { const s = slab(f, y, 0.15); for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; const t = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.2, 5), cm(c)); t.rotation.x = Math.PI; t.position.set(s.cx + Math.cos(a) * (s.rx + 0.12), y - 0.08, Math.sin(a) * (Math.max(s.rz, 0.3) + 0.1)); g.add(t); } };

// ------------------------------------------------------------------ the looks, land by land
function lookA(npc: Npc, h: number): Look {
  const fur = pick([[0xc9a070, 0x6a4a2a], [0xb88858, 0x5a3a20], [0xd8b888, 0x7a5a3a], [0x9a7a54, 0x4a3018]], h);
  const base: Look = {
    top: { c: fur[0], kind: 'fur', c2: fur[1], y0: -0.3, thick: 0.045 }, skirt: { c: 0x7a5030, kind: 'leather', c2: 0x4a2e18, waist: -0.22, hem: -0.62, flare: 0.12, trim: 0x3a2410 },
    shoes: { kind: 'wraps', c: 0xd8c8a8, c2: 0x6a4a2a }, belt: { c: 0x4a2e18, buckle: 0xd9c8a0, y: -0.24 }, arms: { sleeve: 'none', bracer: 0x5a3a20 }, face: { mood: 'happy' },
    extras: [fringe(0x4a2e18, -0.62)],
  };
  switch (npc.role) {
    case 'chief': return { ...base, top: { c: 0xe0d0b0, kind: 'fur', c2: 0x8a6a40, y0: -0.4, thick: 0.06 }, coat: { c: 0xe8d8b8, kind: 'fur', c2: 0x6a4a2a, y0: -0.78, y1: 0.18, thick: 0.1, flare: 0.1 },
      collar: { kind: 'fur', c: 0xf4ead8, c2: 0x6a4a2a, y: 0.2 }, cape: { c: 0x8a5a30, kind: 'fur', c2: 0x4a2e18, length: 1.1, fur: 0xf4ead8 }, hat: { kind: 'feathers', c: 0xe8452c, c2: 0x6a4a2a, c3: 0xfff3d6 },
      prop: { kind: 'bonestaff' }, face: { mood: 'stern' }, extras: [boneNecklace, hornedFur(0xf4ead8, -0.78)], skirt: undefined };
    case 'shop': return { ...base, top: { c: 0xe8d8b8, kind: 'fur', c2: 0x8a6a40, y0: -0.55, thick: 0.05 }, skirt: undefined, hat: { kind: 'headband', c: 0x7a5030, c2: 0xfff3d6 }, prop: { kind: 'basket' }, extras: [boneNecklace, fringe(0x6a4a2a, -0.62)], face: { mood: 'happy', lashes: true } };
    case 'hunter': return { ...base, top: { c: 0x8a6a40, kind: 'leather', c2: 0x4a2e18, y0: -0.2, thick: 0.05 }, hat: { kind: 'headband', c: 0xe8452c, c2: 0xfff3d6 }, prop: { kind: 'spear' }, face: { mood: 'stern' }, arms: { sleeve: 'none', bracer: 0x6a4a2a, hand: 'hold' }, extras: [fringe(0x4a2e18, -0.62), boneNecklace] };
    case 'child': return { ...base, top: { c: fur[0], kind: 'fur', c2: fur[1], y0: -0.5, thick: 0.045 }, skirt: undefined, hat: { kind: 'hair', c: 0x3a2418 }, extras: [], face: { mood: 'happy' } };
    default: {
      const hats: Look['hat'][] = [{ kind: 'headband', c: pick([0xe8452c, 0x2f6fed, 0x18a374], h, 3), c2: 0xfff3d6 }, { kind: 'hair', c: pick([0x3a2418, 0x6a4a2a, 0x2a1a10], h, 5) }, undefined, { kind: 'fur', c: 0x8a6a40, c2: 0xd8c8a8 }];
      const props: (Look['prop'] | undefined)[] = [undefined, { kind: 'fish' }, { kind: 'club' }, { kind: 'basket' }, undefined];
      return { ...base, hat: pick(hats, h, 7), prop: pick(props, h, 11), face: { mood: pick(['happy', 'sleepy', 'stern', 'happy'] as const, h, 13) }, extras: [fringe(0x4a2e18, -0.62), ...(h % 2 ? [boneNecklace] : [])] };
    }
  }
}

function lookB(npc: Npc, h: number): Look {
  const wool = pick([[0x3a6a8a, 0xd8c8a0], [0x8a4a30, 0xe0c890], [0x5a7a3a, 0xe8d8a8], [0x7a4a7a, 0xd8c8a0], [0xc08a3a, 0x6a3a1c]], h);
  const base: Look = {
    top: { c: npc.color, kind: 'weave', c2: mixC(npc.color, 0xffffff, 0.45), y0: -0.55, thick: 0.045 }, legs: { c: 0x8a6a44, kind: 'weave', c2: 0xb8946a }, shoes: { kind: 'wraps', c: 0xa88a5a, c2: 0x5a3a20 },
    belt: { c: 0x6a4a2a, buckle: 0xd9992f, y: -0.3 }, arms: { sleeve: 'short', color: npc.color, kind: 'weave', c2: mixC(npc.color, 0xffffff, 0.45), cuff: 0xd9992f }, face: { mood: 'happy' },
    extras: [badge(0xd9992f, 'brooch', -0.22, 0.12)],
  };
  switch (npc.role) {
    case 'ruler': return { ...base, top: { c: 0x8a3a2a, kind: 'weave', c2: 0xe0c070, y0: -0.8, thick: 0.06 }, coat: { c: 0xd8b878, kind: 'zigzag', c2: 0x8a3a2a, y0: -0.82, y1: -0.62, thick: 0.095, flare: 0.04 }, legs: undefined,
      cape: { c: 0x7a4a2a, kind: 'weave', c2: 0xe0c070, length: 1.15, fur: 0xf0e0c0, clasp: 0xd9992f }, collar: { kind: 'necklace', c: 0xd9992f, c2: 0xe8c060, y: 0.2 }, hat: { kind: 'circlet', c: 0xd9992f, c2: 0x2b2118, c3: 0xe8452c }, prop: { kind: 'orbstaff', c: 0x6a4a2a, c2: 0xd9992f }, face: { mood: 'stern', moustache: 1 },
      skirt: { c: 0x8a3a2a, kind: 'weave', c2: 0xe0c070, waist: -0.3, hem: -0.78, flare: 0.14, trim: 0xd9992f, folds: 10 }, arms: { sleeve: 'long', color: 0x8a3a2a, kind: 'weave', c2: 0xe0c070, cuff: 0xd9992f, hand: 'hold' } };
    case 'shop': return { ...base, top: { c: 0xe8d8b0, y0: -0.4, thick: 0.045 }, legs: undefined, skirt: { c: wool[0], kind: 'check', c2: wool[1], waist: -0.28, hem: -0.74, flare: 0.2, trim: 0x6a3a1c }, hat: { kind: 'straw', c: 0xe0c070, c2: 0xb08a3a }, prop: { kind: 'basket' }, extras: [apron(0xf4ead0), badge(0xd9992f, 'brooch', -0.2, 0.12)], face: { mood: 'happy', lashes: true }, arms: { sleeve: 'long', color: 0xe8d8b0, cuff: 0xd9992f } };
    case 'smith': return { ...base, top: { c: 0x6a5a48, y0: -0.4, thick: 0.045 }, legs: { c: 0x5a4a38 }, hat: { kind: 'headband', c: 0x3a2a1c, c2: 0x2b2118 }, prop: { kind: 'hammer' }, shoes: { kind: 'boots', c: 0x4a3a2a, c2: 0x2b2118 }, arms: { sleeve: 'none', bracer: 0x4a3a28, hand: 'hold', skin: 0xfff0e0 }, face: { mood: 'stern', moustache: 1.2 },
      extras: [(f, g) => { g.add(garment(f, -0.7, 0.12, 0x4a3322, 'leather', 0x2a1a0c, 0.085, [1, 1])); g.add(band(f, -0.04, 0.05, 0x2a1a0c, 0.1)); }] };
    case 'child': return { ...base, top: { c: npc.color, kind: 'stripes', c2: 0xf4ead0, y0: -0.6, thick: 0.045 }, legs: undefined, hat: { kind: 'pigtails', c: 0x6a4020, c2: 0xe8453c }, extras: [], face: { mood: 'happy', lashes: true } };
    default: {
      const hats: Look['hat'][] = [undefined, { kind: 'straw', c: 0xe0c070, c2: 0xb08a3a }, { kind: 'hair', c: pick([0x3a2418, 0x8a5a2a, 0x2a1a10], h, 5) }, { kind: 'headband', c: wool[0], c2: 0xd9992f }, { kind: 'hood', c: wool[0] }];
      return { ...base, top: { c: wool[0], kind: pick<Pattern>(['weave', 'stripes', 'check', 'zigzag'], h, 3), c2: wool[1], y0: -0.55, thick: 0.045 }, arms: { ...base.arms, color: wool[0], kind: 'plain', c2: undefined }, hat: pick(hats, h, 7), cape: h % 3 === 0 ? { c: shade(wool[0], 0.8), length: 0.85, clasp: 0xd9992f } : undefined, prop: pick<Look['prop'] | undefined>([undefined, { kind: 'rake' }, { kind: 'basket' }, { kind: 'staff' }, undefined], h, 11), face: { mood: pick(['happy', 'sleepy', 'stern', 'happy'] as const, h, 13), moustache: h % 4 === 0 ? 1 : 0 }, extras: [badge(0xd9992f, 'brooch', -0.22, 0.12)] };
    }
  }
}

function lookC(npc: Npc, h: number): Look {
  const tunics = [0xf0e8d0, 0xe0b868, 0xc8503a, 0x6a8ab0, 0x7a9a5a];
  const base: Look = {
    top: { c: pick(tunics, h), kind: 'plain', y0: -0.45, thick: 0.045 }, skirt: { c: pick(tunics, h), waist: -0.3, hem: -0.74, flare: 0.1, trim: 0xb02a2a, folds: 8 }, shoes: { kind: 'sandals', c: 0xb08a50, c2: 0x6a4a2a }, belt: { c: 0xe2b23a, buckle: 0xf2d060, y: -0.3, h: 0.07 },
    arms: { sleeve: 'short', color: pick(tunics, h), cuff: null }, face: { mood: 'happy' }, extras: [],
  };
  switch (npc.role) {
    case 'ruler': return { ...base, top: { c: 0xf6f0e0, y0: -0.8, thick: 0.05 }, skirt: { c: 0xf6f0e0, waist: -0.32, hem: -0.8, flare: 0.14, trim: 0x8a2fb0, folds: 9 }, coat: { c: 0xf8f2e4, kind: 'toga', c2: 0x8a2fb0, y0: -0.7, y1: 0.2, thick: 0.095, flare: 0.04 }, cape: { c: 0x8a2fb0, length: 1.2, lining: 0xf4ead0, clasp: 0xf2d060 }, hat: { kind: 'laurel', c: 0x6aa84a, c2: 0x4a8a3a }, prop: { kind: 'eaglestaff' }, face: { mood: 'stern' }, belt: { c: 0x8a2fb0, buckle: 0xf2d060, y: -0.3 }, arms: { sleeve: 'short', color: 0xf8f2e4, cuff: 0xf2d060, hand: 'hold' }, extras: [badge(0xf2d060, 'brooch', -0.28, 0.15)] };
    case 'shop': return { ...base, top: { c: 0xd86a8a, y0: -0.45, thick: 0.045 }, skirt: { c: 0xd86a8a, kind: 'brocade', c2: 0xf0b8c8, waist: -0.3, hem: -0.8, flare: 0.22, trim: 0xf2d060, folds: 10 }, cape: { c: 0x9a3a6a, length: 0.55, clasp: 0xf2d060 }, hat: { kind: 'hair', c: 0x3a2418 }, prop: { kind: 'basket' }, extras: [(f, g) => { g.add(collar(f, 0.2, 'necklace', 0xf2d060, 0xe8452c)); }], face: { mood: 'happy', lashes: true }, belt: { c: 0xf2d060, y: -0.28 } };
    case 'trainer': {
      const g1 = npc.id === 'cassian';
      return { ...base, top: { c: 0x8a5a30, kind: 'leather', c2: 0x4a2e18, y0: -0.4, thick: 0.065 }, skirt: { c: 0xf0e8d0, waist: -0.3, hem: -0.6, flare: 0.08, trim: 0xb02a2a, folds: 14 }, coat: undefined, hat: g1 ? { kind: 'gladiator', c: 0xa0a8b8, c2: 0x2b2118, c3: 0xb02a2a } : { kind: 'romanHelm', c: 0xb0b8c8, c2: 0xb02a2a }, arms: { sleeve: 'none', bracer: 0x6a4a2a, hand: 'hold' }, prop: { kind: 'sword' }, face: { mood: 'stern' }, shoes: { kind: 'sandals', c: 0x8a5a30, c2: 0x4a2e18 }, belt: { c: 0x4a2e18, buckle: 0xf2d060, y: -0.28, h: 0.1 },
        extras: [(f, g) => { for (let i = 0; i < 5; i++) { const s = slab(f, -0.1 + i * 0.08, 0.06); const pl = new THREE.Mesh(new THREE.BoxGeometry(s.rx * 2 + 0.2, 0.05, 0.02), cm(0xcfd5e2)); pl.position.set(s.cx, 0.0 - i * 0.08, s.maxZ + 0.11); g.add(pl); } }, badge(0xf2d060, 'brooch', 0, 0.2)] };
    }
    case 'child': return { ...base, top: { c: pick(tunics, h), y0: -0.6, thick: 0.045 }, skirt: undefined, hat: { kind: 'hair', c: 0x3a2418 }, extras: [], face: { mood: 'happy', lashes: true } };
    default: {
      const hats: Look['hat'][] = [undefined, { kind: 'straw', c: 0xe0c070, c2: 0xb08a3a }, { kind: 'hair', c: pick([0x3a2418, 0x6a4020, 0x2a1a10], h, 5) }, { kind: 'laurel', c: 0x6aa84a, c2: 0x4a8a3a }];
      const female = h % 2 === 0;
      return { ...base, top: { c: pick(tunics, h, 2), y0: -0.45, thick: 0.045 }, skirt: female ? { c: pick(tunics, h, 2), waist: -0.3, hem: -0.8, flare: 0.16, trim: pick([0xb02a2a, 0x2f6fb0, 0xe2b23a], h, 4), folds: 9 } : { c: pick(tunics, h, 2), waist: -0.3, hem: -0.58, flare: 0.08, trim: 0xb02a2a, folds: 8 }, hat: pick(hats, h, 7), cape: h % 4 === 1 ? { c: 0x8a6a44, length: 0.85, clasp: 0xf2d060 } : undefined, prop: pick<Look['prop'] | undefined>([undefined, { kind: 'scroll' }, { kind: 'loaf' }, { kind: 'cup' }, undefined], h, 11), face: { mood: pick(['happy', 'sleepy', 'stern', 'happy'] as const, h, 13), lashes: female }, arms: { sleeve: 'short', color: pick(tunics, h, 2), cuff: null }, extras: [] };
    }
  }
}

function lookD(npc: Npc, h: number): Look {
  const cloth = [0x2f4fb0, 0xb02a2a, 0x2f7a3a, 0x7a3a8a, 0xd8a02a, 0x8a5a30];
  const col = npc.color;
  const base: Look = {
    top: { c: col, kind: 'plain', y0: -0.45, thick: 0.045 }, legs: { c: pick(cloth, h, 3), kind: 'plain' }, coat: { c: pick(cloth, h, 5), kind: 'plain', y0: -0.5, y1: 0.12, thick: 0.075, flare: 0.04 },
    shoes: { kind: 'shoes', c: 0x4a3322, c2: 0x2a1a10 }, belt: { c: 0x5a3a22, buckle: 0xcfd5e2, y: -0.34, h: 0.07 }, arms: { sleeve: 'long', color: col, cuff: 0xf4ead0 }, face: { mood: 'happy' }, extras: [],
  };
  switch (npc.role) {
    case 'ruler': return { ...base, top: { c: 0x6a3fb0, kind: 'brocade', c2: 0xe2b23a, y0: -0.8, thick: 0.06 }, legs: undefined, coat: undefined, skirt: { c: 0x6a3fb0, kind: 'brocade', c2: 0xe2b23a, waist: -0.3, hem: -0.82, flare: 0.22, trim: 0xf4ead8, folds: 11 }, collar: { kind: 'fur', c: 0xf4ead8, c2: 0x2b2118, y: 0.2 }, cape: { c: 0xb02a2a, length: 1.25, lining: 0xf4ead8, fur: 0xf4ead8, clasp: 0xf2d060 }, hat: { kind: 'crown', c: 0xf2c230, c2: 0xb02a2a, c3: 0x2f9bdc }, prop: { kind: 'sceptre', c2: 0xf2c230 }, face: { mood: 'stern', moustache: 1.3 }, arms: { sleeve: 'long', color: 0x6a3fb0, kind: 'brocade', c2: 0xe2b23a, cuff: 0xf4ead8, hand: 'hold' }, belt: { c: 0xf2c230, buckle: 0xe8452c, y: -0.28, h: 0.08 }, extras: [badge(0xf2c230, 'brooch', 0, 0.18)] };
    case 'shop': return { ...base, top: { c: 0x2f4fb0, kind: 'diamond', c2: 0xd8c070, y0: -0.4, thick: 0.05 }, legs: undefined, coat: undefined, skirt: { c: 0x2f4fb0, kind: 'diamond', c2: 0xd8c070, waist: -0.3, hem: -0.78, flare: 0.18, trim: 0xf4ead0, folds: 10 }, hat: { kind: 'coif', c: 0xf4ead0, c2: 0x8a6a40 }, prop: { kind: 'basket' }, extras: [apron(0xf4ead0)], face: { mood: 'happy', lashes: true }, arms: { sleeve: 'long', color: 0xf4ead0, cuff: 0xd8c070 } };
    case 'smith': return { ...base, top: { c: 0x8a5a30, y0: -0.4, thick: 0.045 }, coat: undefined, legs: { c: 0x4a4a52 }, hat: { kind: 'flatcap', c: 0x4a3a2c, c2: 0x2b2118 }, prop: { kind: 'hammer' }, shoes: { kind: 'boots', c: 0x3a2a1c, c2: 0x2a1a10 }, arms: { sleeve: 'short', color: 0x8a5a30, bracer: 0x2a1a0c, hand: 'hold' }, face: { mood: 'stern', moustache: 1.3 }, extras: [(f, g) => { g.add(garment(f, -0.72, 0.12, 0x3a2a1c, 'leather', 0x1a1008, 0.085, [1, 1])); }] };
    case 'child': return { ...base, top: { c: col, kind: 'plain', y0: -0.6, thick: 0.045 }, legs: undefined, coat: undefined, hat: { kind: 'flatcap', c: 0x8a5a30, c2: 0x4a3322 }, extras: [], face: { mood: 'happy', lashes: true } };
    default: {
      if (npc.id === 'duncan') return { ...base, top: { c: 0xa0a8b0, kind: 'mail', c2: 0x70767e, y0: -0.5, thick: 0.05 }, coat: { c: 0xf4ead8, kind: 'tabard', c2: 0xb02a2a, y0: -0.62, y1: 0.12, thick: 0.085, flare: 0.05 }, legs: { c: 0x8a909c, kind: 'mail', c2: 0x5a606a }, shoes: { kind: 'sabaton', c: 0x8a909c, c2: 0x5a606a }, hat: { kind: 'kettle', c: 0x9aa3b0, c2: 0x6a727e }, arms: { sleeve: 'long', color: 0xa0a8b0, kind: 'mail', c2: 0x70767e, cuff: 0x8a909c, hand: 'hold' }, prop: { kind: 'sword' }, face: { mood: 'stern', moustache: 1.6 }, belt: { c: 0x4a3322, buckle: 0xf2c230, y: -0.34, h: 0.09 } };
      const hats: Look['hat'][] = [{ kind: 'coif', c: 0xf4ead0, c2: 0x8a6a40 }, { kind: 'hood', c: pick(cloth, h, 2) }, { kind: 'flatcap', c: pick(cloth, h, 2), c2: 0x4a3322 }, undefined, { kind: 'bonnet', c: 0xf4ead0, c2: pick(cloth, h, 2) }];
      const female = h % 2 === 1;
      return { ...base, top: { c: pick(cloth, h, 1), kind: pick<Pattern>(['plain', 'check', 'stripes', 'diamond'], h, 3), c2: 0xf4ead0, y0: -0.45, thick: 0.045 }, legs: female ? undefined : { c: pick(cloth, h, 6), kind: 'plain' }, skirt: female ? { c: pick(cloth, h, 1), kind: 'plain', waist: -0.3, hem: -0.8, flare: 0.16, trim: 0xf4ead0, folds: 9 } : undefined, coat: h % 3 === 0 ? base.coat : undefined, hat: pick(hats, h, 7), prop: pick<Look['prop'] | undefined>([undefined, { kind: 'broom' }, { kind: 'loaf' }, { kind: 'staff' }, undefined], h, 11), face: { mood: pick(['happy', 'sleepy', 'stern', 'happy'] as const, h, 13), lashes: female }, arms: { sleeve: 'long', color: pick(cloth, h, 1), cuff: 0xf4ead0 }, extras: female ? [apron(0xf4ead0)] : [] };
    }
  }
}

function lookE(npc: Npc, h: number): Look {
  const cloth = [0x7a1f2f, 0x1f4a7a, 0x2f6a4a, 0x6a2f7a, 0xb8801a, 0x3a3a46];
  const col = npc.color;
  const base: Look = {
    top: { c: col, kind: 'plain', y0: -0.4, thick: 0.05 }, legs: { c: pick([0xd8c8a0, 0x3a3a46, 0x7a1f2f], h, 3), kind: 'plain' }, shoes: { kind: 'boots', c: 0x4a3322, c2: 0x2a1a10 }, belt: { c: 0x4a3322, buckle: 0xe2b23a, y: -0.3, h: 0.07 },
    arms: { sleeve: 'puff', color: col, cuff: 0xf4ead8 }, face: { mood: 'happy' }, collar: { kind: 'ruff', c: 0xf4ead8, c2: 0xe8dcc0, y: 0.2 }, extras: [buttons(0xe2b23a, 4, 0.1, -0.3)],
  };
  switch (npc.role) {
    case 'ruler': return { ...base, top: { c: 0xb02a6a, kind: 'brocade', c2: 0xf2d060, y0: -0.8, thick: 0.06 }, legs: undefined, skirt: { c: 0xb02a6a, kind: 'brocade', c2: 0xf2d060, waist: -0.2, hem: -0.84, flare: 0.62, trim: 0xf2d060, folds: 14 }, collar: { kind: 'ruff', c: 0xfff8ec, c2: 0xf0e8d0, y: 0.2 }, cape: { c: 0x2a1a5a, length: 1.1, lining: 0xf2d060, clasp: 0xf2d060 }, hat: { kind: 'crown', c: 0xf2c230, c2: 0x7a1f4a, c3: 0x2f9bdc }, prop: { kind: 'sceptre', c2: 0xf2c230 }, face: { mood: 'stern', lashes: true }, arms: { sleeve: 'puff', color: 0xb02a6a, kind: 'brocade', c2: 0xf2d060, cuff: 0xfff8ec, hand: 'hold' }, belt: { c: 0xf2d060, buckle: 0x2f9bdc, y: -0.2, h: 0.07 }, shoes: { kind: 'shoes', c: 0x2a1a5a, c2: 0x1a1008 }, extras: [badge(0xf2d060, 'brooch', 0, 0.12)] };
    case 'shop': return { ...base, top: { c: 0x2f6a8a, y0: -0.4, thick: 0.05 }, legs: undefined, skirt: { c: 0x2f6a8a, kind: 'stripes', c2: 0x5a9ab8, waist: -0.28, hem: -0.8, flare: 0.28, trim: 0xf4ead8, folds: 10 }, collar: { kind: 'collar', c: 0xf4ead8, y: 0.2 }, hat: { kind: 'cap', c: 0xf4ead8, c2: 0x2f6a8a }, prop: { kind: 'tray' }, extras: [apron(0xf4ead8)], face: { mood: 'happy', lashes: true }, arms: { sleeve: 'long', color: 0xf4ead8, cuff: 0xf4ead8 } };
    case 'sailor': return { ...base, top: { c: 0xf4ead8, kind: 'hoops', c2: 0x2f4fb0, y0: -0.35, thick: 0.05 }, legs: { c: 0xd8c8a0, kind: 'plain' }, collar: { kind: 'scarf', c: 0xb02a2a, c2: 0xe2b23a, y: 0.2 }, hat: { kind: 'sailor', c: 0xf4ead8, c2: 0x2f4fb0 }, prop: { kind: 'spyglass' }, shoes: { kind: 'boots', c: 0x4a3322, c2: 0x2a1a10 }, arms: { sleeve: 'long', color: 0xf4ead8, kind: 'hoops', c2: 0x2f4fb0, cuff: 0xf4ead8, hand: 'hold' }, belt: { c: 0xb02a2a, y: -0.34, h: 0.14 }, face: { mood: 'happy', moustache: 1 }, extras: [] };
    case 'chief': return { ...base, top: { c: 0xd8b878, kind: 'zigzag', c2: 0x8a3a2a, y0: -0.2, thick: 0.045 }, legs: undefined, skirt: { c: 0xf4ead0, kind: 'zigzag', c2: 0xb02a2a, waist: -0.28, hem: -0.66, flare: 0.1, trim: 0x2f9b8a, folds: 12 }, collar: { kind: 'necklace', c: 0xfff3d6, c2: 0x2f9bdc, y: 0.2 }, hat: { kind: 'feathers', c: 0x18a374, c2: 0x8a5a30, c3: 0xe8452c }, shoes: { kind: 'bare', c: 0 }, arms: { sleeve: 'none', bracer: 0x18a374, hand: 'hold' }, prop: { kind: 'feathered' }, belt: { c: 0x8a3a2a, buckle: 0xe8c060, y: -0.28 }, face: { mood: 'happy' }, extras: [fringe(0x2f9b8a, -0.66, 16)] };
    case 'child': return { ...base, top: { c: col, y0: -0.55, thick: 0.045 }, legs: undefined, hat: { kind: 'cap', c: 0x2f4fb0, c2: 0xf4ead8 }, collar: undefined, arms: { sleeve: 'short', color: col, cuff: null }, extras: [], face: { mood: 'happy', lashes: true } };
    default: {
      const female = h % 2 === 1;
      const hats: Look['hat'][] = [{ kind: 'morion', c: 0xa0a8b8, c2: 0x6a727e }, { kind: 'cap', c: pick(cloth, h, 2), c2: 0xf4ead8 }, { kind: 'flatcap', c: pick(cloth, h, 2), c2: 0x2a1a10 }, undefined, { kind: 'plume', c: 0xe8452c }, { kind: 'beanie', c: pick(cloth, h, 2), c2: 0xf4ead8 }];
      return { ...base, top: { c: pick(cloth, h, 1), kind: pick<Pattern>(['plain', 'stripes', 'check', 'brocade'], h, 3), c2: 0xf2d060, y0: -0.4, thick: 0.05 }, legs: female ? undefined : { c: pick([0x2a1a10, 0xd8c8a0, 0x7a1f2f], h, 6), kind: 'plain' }, skirt: female ? { c: pick(cloth, h, 1), kind: 'plain', waist: -0.28, hem: -0.8, flare: 0.3, trim: 0xf2d060, folds: 10 } : undefined, collar: h % 3 === 0 ? undefined : base.collar, hat: female ? { kind: pick<HatKind>(['cap', 'hair', 'bonnet'], h, 7), c: pick([0xf4ead8, 0x3a2418, 0x7a1f2f], h, 9), c2: 0xf4ead8 } : pick(hats, h, 7), prop: pick<Look['prop'] | undefined>([undefined, { kind: 'scroll' }, { kind: 'rope' }, { kind: 'cup' }, undefined], h, 11), face: { mood: pick(['happy', 'sleepy', 'stern', 'happy'] as const, h, 13), lashes: female, moustache: !female && h % 3 === 0 ? 1 : 0 }, arms: { sleeve: 'puff', color: pick(cloth, h, 1), cuff: 0xf4ead8 } };
    }
  }
}

function lookF(npc: Npc, h: number): Look {
  const shirts = [0xb02a2a, 0x2f6a8a, 0xc8a030, 0x5a7a3a, 0x8a4a8a];
  const col = npc.color;
  const base: Look = {
    top: { c: pick(shirts, h), kind: pick<Pattern>(['plaid', 'check', 'plain'], h, 2), c2: 0xf4ead8, y0: -0.3, thick: 0.045 }, legs: { c: 0x3a5a8a, kind: 'denim', c2: 0xe0b868, rep: [2, 2] }, shoes: { kind: 'cowboy', c: 0x6a4020, c2: 0x2a1a10 },
    belt: { c: 0x4a2e18, buckle: 0xf2d060, y: -0.3, h: 0.07 }, arms: { sleeve: 'long', color: pick(shirts, h), kind: 'plain', cuff: 0xe0c898 }, face: { mood: 'happy' }, collar: { kind: 'scarf', c: pick([0xb02a2a, 0x2f6fb0, 0xf2c230], h, 5), c2: 0xffffff, y: 0.2 }, extras: [buttons(0xf4ead8, 4, 0.1, -0.2)],
  };
  switch (npc.role) {
    case 'ruler': return { ...base, top: { c: 0xe8dcc0, y0: -0.3, thick: 0.045 }, coat: { c: 0x7a5a38, kind: 'leather', c2: 0x4a3018, y0: -0.78, y1: 0.16, thick: 0.1, flare: 0.1 }, legs: { c: 0x2a2a30, kind: 'plain' }, shoes: { kind: 'cowboy', c: 0x2a1a10, c2: 0x0a0a0a }, hat: { kind: 'cowboy', c: 0x2a2018, c2: 0xb08a3a }, collar: { kind: 'scarf', c: 0xb02a2a, c2: 0xffffff, y: 0.2 }, face: { mood: 'stern', moustache: 1.6 }, belt: { c: 0x2a1a10, buckle: 0xf2d060, y: -0.34, h: 0.09 }, arms: { sleeve: 'long', color: 0x7a5a38, kind: 'leather', c2: 0x4a3018, cuff: 0x2a1a10, hand: 'down' }, extras: [badge(0xf2d060, 'star', 0.28, 0.08), holster, buttons(0xf2d060, 4, 0.12, -0.3)] };
    case 'shop': return { ...base, top: { c: 0xf4ead8, y0: -0.4, thick: 0.045 }, legs: undefined, skirt: { c: 0xc85a8a, kind: 'dots', c2: 0xf8e8f0, waist: -0.28, hem: -0.78, flare: 0.22, trim: 0xf8e8f0, folds: 10 }, hat: { kind: 'bonnet', c: 0xf4ead8, c2: 0xc85a8a }, collar: { kind: 'collar', c: 0xf4ead8, y: 0.2 }, prop: { kind: 'basket' }, extras: [apron(0xf4ead8, 'check')], face: { mood: 'happy', lashes: true }, shoes: { kind: 'boots', c: 0x4a2e18, c2: 0x2a1a10 }, arms: { sleeve: 'long', color: 0xf4ead8, cuff: 0xc85a8a } };
    case 'sailor': return { ...base, top: { c: 0xf4ead8, y0: -0.3, thick: 0.045 }, coat: { c: 0x2a3f6a, kind: 'plain', y0: -0.5, y1: 0.12, thick: 0.08, flare: 0.04 }, legs: { c: 0x2a3f6a, kind: 'pin', c2: 0x4a5f8a }, hat: { kind: 'conductor', c: 0x2a3f6a, c2: 0x1a1a22, c3: 0xf2d060 }, collar: { kind: 'collar', c: 0xf4ead8, y: 0.2 }, prop: { kind: 'lantern' }, face: { mood: 'happy', moustache: 1 }, shoes: { kind: 'shoes', c: 0x2a1a10, c2: 0x0a0a0a }, arms: { sleeve: 'long', color: 0x2a3f6a, cuff: 0xf2d060, hand: 'hold' }, belt: { c: 0x1a1a22, buckle: 0xf2d060, y: -0.32 }, extras: [buttons(0xf2d060, 5, 0.1, -0.4), (f, g) => { const s = slab(f, -0.2, 0.1); const ch = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.01, 4, 10, Math.PI), cm(0xf2d060)); ch.position.set(s.cx - 0.12, -0.18, s.maxZ + 0.105); ch.rotation.z = Math.PI; g.add(ch); }] };
    case 'child': return { ...base, top: { c: 0xf4ead8, kind: 'check', c2: 0xb02a2a, y0: -0.3, thick: 0.045 }, collar: undefined, hat: { kind: 'straw', c: 0xe0c070, c2: 0xb08a3a }, shoes: { kind: 'boots', c: 0x6a4020, c2: 0x2a1a10 }, belt: undefined, arms: { sleeve: 'short', color: 0xf4ead8, cuff: null }, extras: [suspenders(0x3a5a8a)], face: { mood: 'happy', lashes: true } };
    default: {
      const female = npc.id === 'flora' || h % 2 === 1;
      if (npc.id === 'floyd') return { ...base, top: { c: 0xa8a8b0, kind: 'plaid', c2: 0x6a6a74, y0: -0.3, thick: 0.045 }, hat: { kind: 'hardhat', c: 0xe8c030, c2: 0x2b2118, c3: 0xfff2b0 }, collar: undefined, prop: { kind: 'pick' }, extras: [suspenders(0x4a2e18)], face: { mood: 'sleepy', moustache: 2 }, arms: { sleeve: 'long', color: 0xa8a8b0, kind: 'plaid', c2: 0x6a6a74, cuff: null, hand: 'hold' } };
      if (npc.id === 'fay') return { ...base, top: { c: 0xc85a30, kind: 'check', c2: 0xf4ead8, y0: -0.3, thick: 0.045 }, hat: { kind: 'cowboy', c: 0xc8a060, c2: 0x6a3a1c }, legs: { c: 0x7a4a2a, kind: 'leather', c2: 0x4a2e18 }, prop: { kind: 'lasso' }, face: { mood: 'happy', lashes: true }, extras: [buttons(0xf4ead8, 4, 0.1, -0.2), (f, g) => { g.add(layer2(f)); }] };
      if (npc.id === 'fritz') return { ...base, top: { c: 0xf4ead8, kind: 'stripes', c2: 0x2f4fb0, y0: -0.3, thick: 0.045 }, hat: { kind: 'flatcap', c: 0x2a2a30, c2: 0x1a1a1a }, collar: { kind: 'collar', c: 0xf4ead8, y: 0.2 }, legs: { c: 0x2a2a30, kind: 'plain' }, prop: { kind: 'scissors' }, extras: [apron(0xf4ead8), suspenders(0x2a2a30)], face: { mood: 'happy', moustache: 1.8 } };
      return { ...base, top: { c: pick(shirts, h), kind: pick<Pattern>(['plaid', 'check', 'plain', 'stripes'], h, 2), c2: 0xf4ead8, y0: -0.3, thick: 0.045 }, legs: female ? undefined : base.legs, skirt: female ? { c: pick([0x6a3a8a, 0xc85a30, 0x2f6a8a], h, 4), kind: pick<Pattern>(['plain', 'dots', 'check'], h, 6), c2: 0xf8e8f0, waist: -0.28, hem: -0.78, flare: 0.22, trim: 0xf8e8f0, folds: 10 } : undefined, hat: female ? { kind: pick<HatKind>(['bonnet', 'straw', 'hair'], h, 7), c: pick([0xf4ead8, 0xe0c070, 0x3a2418], h, 9), c2: 0xc85a8a } : { kind: 'cowboy', c: pick([0x8a6a44, 0x4a3a2a, 0xc8a060, 0x2a2018], h, 7), c2: 0x4a2e18 }, prop: pick<Look['prop'] | undefined>([undefined, { kind: 'shovel' }, { kind: 'bag' }, { kind: 'cup' }, undefined], h, 11), face: { mood: pick(['happy', 'sleepy', 'stern', 'happy'] as const, h, 13), lashes: female, moustache: !female && h % 3 === 0 ? 1.4 : 0 }, extras: h % 3 === 0 ? [suspenders(0x4a2e18)] : [buttons(0xf4ead8, 4, 0.1, -0.2)] };
    }
  }
}
function lookG(npc: Npc, h: number): Look {
  const coats = [0x2f4fb0, 0x8a3a3a, 0x3a6a4a, 0x6a4a8a, 0x2a2a30];
  const col = npc.color;
  const base: Look = {
    top: { c: 0xf4ead8, kind: 'plain', y0: -0.3, thick: 0.045 }, coat: { c: pick(coats, h), kind: 'plain', y0: -0.5, y1: 0.14, thick: 0.07, flare: 0.05 }, legs: { c: 0xf4ead8, kind: 'plain' }, shoes: { kind: 'boots', c: 0x2a1a10, c2: 0x0a0a0a },
    belt: { c: 0x2a1a10, buckle: 0xc9a040, y: -0.3, h: 0.07 }, arms: { sleeve: 'long', color: pick(coats, h), kind: 'plain', cuff: 0xf4ead8 }, face: { mood: 'happy' }, collar: { kind: 'scarf', c: col, c2: 0xffffff, y: 0.2 },
    hat: { kind: 'flatcap', c: 0x2a2a30, c2: 0x1a1a1a }, extras: [buttons(0xc9a040, 4, 0.1, -0.2)],
  };
  switch (npc.role) {
    case 'ruler': return { ...base, coat: { c: 0x1a3a9a, kind: 'tabard', c2: 0xb02a2a, y0: -0.78, y1: 0.16, thick: 0.1, flare: 0.1 }, hat: { kind: 'bicorne', c: 0x1a1a22, c2: 0xc9a040, c3: 0xb02a2a }, shoes: { kind: 'boots', c: 0x1a1a1a, c2: 0x0a0a0a }, collar: { kind: 'scarf', c: 0xb02a2a, c2: 0xffffff, y: 0.2 }, prop: { kind: 'sword' }, face: { mood: 'happy', moustache: 2 } };
    case 'shop': return { ...base, top: { c: 0xf4ead8, y0: -0.4, thick: 0.05 }, coat: undefined, legs: undefined, skirt: { c: 0x2f4fb0, kind: 'stripes', c2: 0xf8e8f0, waist: -0.28, hem: -0.78, flare: 0.22, trim: 0xb02a2a, folds: 10 }, hat: { kind: 'bonnet', c: 0xf4ead8, c2: 0xb02a2a }, collar: { kind: 'collar', c: 0xf4ead8, y: 0.2 }, extras: [apron(0xf4ead8, 'check')], prop: { kind: 'basket' }, face: { mood: 'happy', lashes: true } };
    case 'sailor': return { ...base, coat: { c: 0xb02a2a, kind: 'plain', y0: -0.5, y1: 0.14, thick: 0.08, flare: 0.05 }, hat: { kind: 'bicorne', c: 0xd0902a, c2: 0xf4ead8, c3: 0x2f4fb0 }, prop: { kind: 'spyglass' }, face: { mood: 'happy', moustache: 1.8 } };
    case 'child': return { ...base, coat: undefined, top: { c: 0xf4ead8, kind: 'check', c2: 0x2f4fb0, y0: -0.3, thick: 0.045 }, collar: undefined, hat: { kind: 'straw', c: 0xe0c070, c2: 0xb08a3a }, belt: undefined, arms: { sleeve: 'short', color: 0xf4ead8, cuff: null }, extras: [suspenders(0x2f4fb0)], face: { mood: 'happy', lashes: true } };
    default: {
      const female = npc.id === 'gabrielle' || npc.id === 'gilda';
      return { ...base, legs: female ? undefined : base.legs, skirt: female ? { c: pick([0x2f4fb0, 0x8a3a3a, 0x3a6a4a], h), kind: 'plain', c2: 0xf8e8f0, waist: -0.28, hem: -0.78, flare: 0.22, trim: 0xf8e8f0, folds: 10 } : undefined, coat: female ? undefined : base.coat, hat: female ? { kind: 'bonnet', c: 0xf4ead8, c2: pick([0x2f4fb0, 0xb02a2a], h) } : base.hat, prop: npc.id === 'gerard' ? { kind: 'scroll' } : npc.id === 'gabin' ? { kind: 'loaf' } : npc.id === 'gabrielle' ? { kind: 'basket' } : undefined, face: { mood: 'happy', lashes: female, moustache: npc.id === 'gerard' || npc.id === 'gabin' ? 1.8 : undefined } };
    }
  }
}
function lookI(npc: Npc, h: number): Look {
  const khaki = [0x9a8c5a, 0x8a7e50, 0xa89a62];
  const col = npc.color;
  const base: Look = {
    top: { c: pick(khaki, h), kind: 'plain', y0: -0.3, thick: 0.045 }, coat: { c: pick(khaki, h, 2), kind: 'plain', y0: -0.55, y1: 0.14, thick: 0.075, flare: 0.04 }, legs: { c: 0x6a6040, kind: 'plain' }, shoes: { kind: 'boots', c: 0x3a2a18, c2: 0x1a1008 },
    belt: { c: 0x4a3418, buckle: 0xc9a040, y: -0.3, h: 0.08 }, arms: { sleeve: 'long', color: pick(khaki, h), kind: 'plain', cuff: 0x6a6040 }, face: { mood: 'happy', moustache: h % 2 ? 1.8 : undefined }, collar: { kind: 'scarf', c: col, c2: 0xffffff, y: 0.2 },
    hat: { kind: 'kettle', c: 0x7a8068, c2: 0x4a5040 }, extras: [buttons(0xc9a040, 4, 0.1, -0.2)],
  };
  switch (npc.role) {
    case 'ruler': return { ...base, coat: { c: 0x7a6e3e, kind: 'plain', y0: -0.8, y1: 0.16, thick: 0.1, flare: 0.08 }, hat: { kind: 'conductor', c: 0x6a5e34, c2: 0xc9a040 }, collar: { kind: 'collar', c: 0xf4ead8, y: 0.2 }, prop: { kind: 'scroll' }, face: { mood: 'stern', moustache: 2.2 } };
    case 'shop': return { ...base, coat: undefined, top: { c: 0xf4ead8, y0: -0.4, thick: 0.05 }, legs: undefined, skirt: { c: 0xf4f6fa, kind: 'plain', waist: -0.28, hem: -0.8, flare: 0.2, trim: 0xb02a2a, folds: 10 }, hat: { kind: 'coif', c: 0xf4f6fa, c2: 0xb02a2a }, collar: { kind: 'collar', c: 0xf4f6fa, y: 0.2 }, extras: [apron(0xf4f6fa, 'plain')], prop: { kind: 'basket' }, face: { mood: 'happy', lashes: true } };
    case 'child': return { ...base, coat: undefined, top: { c: 0xe8e0c8, kind: 'check', c2: 0x6a5e34, y0: -0.3, thick: 0.045 }, collar: undefined, hat: { kind: 'flatcap', c: 0x6a5e34, c2: 0x3a3418 }, belt: undefined, arms: { sleeve: 'short', color: 0xe8e0c8, cuff: null }, extras: [suspenders(0x6a5e34)], face: { mood: 'happy', lashes: true } };
    default: {
      if (npc.id === 'ingrid') return { ...base, coat: { c: 0x6a4a2a, kind: 'leather', c2: 0x3a2410, y0: -0.5, y1: 0.14, thick: 0.08, flare: 0.04 }, hat: { kind: 'hood', c: 0x5a3a20 }, collar: { kind: 'scarf', c: 0xf4f6fa, c2: 0xc9a040, y: 0.2 }, face: { mood: 'happy', lashes: true }, prop: undefined };
      if (npc.id === 'ida') return { ...base, coat: undefined, top: { c: 0xf4ead8, y0: -0.4, thick: 0.05 }, legs: undefined, skirt: { c: 0xf4f6fa, kind: 'plain', waist: -0.28, hem: -0.8, flare: 0.2, trim: 0xb02a2a, folds: 10 }, hat: { kind: 'coif', c: 0xf4f6fa, c2: 0xb02a2a }, collar: { kind: 'collar', c: 0xf4f6fa, y: 0.2 }, extras: [apron(0xf4f6fa, 'plain')], face: { mood: 'happy', lashes: true } };
      if (npc.id === 'ike') return { ...base, hat: { kind: 'chef', c: 0xf4f6fa }, extras: [apron(0xf4f6fa, 'plain')], face: { mood: 'happy', moustache: 2 } };
      return base;
    }
  }
}
function lookY(npc: Npc, h: number): Look {
  const coats = [0xc83a3a, 0x3a6ac8, 0xe8a030, 0x6a4a9a, 0x3a8a6a];
  const col = npc.color;
  const base: Look = {
    top: { c: pick(coats, h), kind: 'plain', y0: -0.4, thick: 0.1 }, legs: { c: 0x5a4a3a, kind: 'plain' }, shoes: { kind: 'boots', c: 0x4a3a2a, c2: 0x1a1410 },
    belt: { c: 0xe8a030, buckle: col, y: -0.3, h: 0.1 }, arms: { sleeve: 'long', color: pick(coats, h), cuff: 0xf4f0e8 }, face: { mood: 'happy' },
    hat: { kind: 'hood', c: 0xf4f0e8 }, extras: [],
  };
  switch (npc.role) {
    case 'ruler': return { ...base, top: { c: 0xa02a2a, kind: 'plain', y0: -0.5, thick: 0.1 }, hat: { kind: 'crown', c: 0xf0c030 }, cape: { c: 0x2a4a8a, length: 1.1, lining: 0xf4f0e8, clasp: 0xf0c030 }, prop: { kind: 'staff' }, face: { mood: 'happy', lashes: true } };
    case 'shop': return { ...base, extras: [apron(0xf4f0e8, 'plain')], hat: { kind: 'headband', c: 0x2a8ad0, c2: 0xf4f0e8 }, face: { mood: 'happy', lashes: true } };
    case 'child': return { ...base, belt: undefined, hat: { kind: 'pigtails', c: 0x3a2a1a }, face: { mood: 'happy', lashes: true } };
    default: {
      if (npc.id === 'yosef') return { ...base, top: { c: 0x6a6a72, kind: 'plate', c2: 0xb8b8c0, y0: -0.4, thick: 0.06 }, hat: { kind: 'romanHelm', c: 0x8a8a92, c2: 0xf0c030 }, prop: { kind: 'spear' }, face: { mood: 'grumpy' } };
      if (npc.id === 'yvonne') return { ...base, top: { c: 0xe83aa0, kind: 'stripes', c2: 0xf4f0e8, y0: -0.4, thick: 0.08 }, hat: { kind: 'headband', c: 0xf4f0e8, c2: 0xe83aa0 } };
      if (npc.id === 'yorick') return { ...base, top: { c: 0x6a4a9a, kind: 'plain', y0: -0.5, thick: 0.1 }, hat: { kind: 'hood', c: 0x4a3a7a } };
      if (npc.id === 'yelena') return { ...base, hat: { kind: 'bonnet', c: 0x5ac88a, c2: 0x3a9a6a } };
      return base;
    }
  }
}
function lookX(npc: Npc, h: number): Look {
  const coats = [0x2ac8a0, 0x4a8af8, 0xe83aa0, 0xf8d030, 0x9a5ae0];
  const col = npc.color;
  const base: Look = {
    top: { c: pick(coats, h), kind: 'plain', y0: -0.4, thick: 0.08 }, legs: { c: 0xe8eef4, kind: 'plain' }, shoes: { kind: 'boots', c: 0x8a96a4, c2: 0x2a3240 },
    belt: { c: 0x2a3240, buckle: col, y: -0.3, h: 0.1 }, arms: { sleeve: 'long', color: pick(coats, h), cuff: 0xe8eef4 }, face: { mood: 'happy' },
    hat: { kind: 'headband', c: 0x4af8c0, c2: 0x2a3240 }, extras: [],
  };
  switch (npc.role) {
    case 'ruler': return { ...base, top: { c: 0x1a8a7a, kind: 'plain', y0: -0.5, thick: 0.09 }, hat: { kind: 'crown', c: 0x4af8c0 }, cape: { c: 0x2a3a5a, length: 1.1, lining: 0x4af8c0, clasp: 0xf0c030 }, prop: { kind: 'staff' }, face: { mood: 'happy', lashes: true } };
    case 'shop': return { ...base, extras: [apron(0xe8eef4, 'plain')], hat: { kind: 'headband', c: 0xe83aa0, c2: 0xe8eef4 }, face: { mood: 'happy', lashes: true } };
    case 'child': return { ...base, belt: undefined, hat: { kind: 'pigtails', c: 0x3ac8a0 }, face: { mood: 'happy', lashes: true } };
    default: {
      if (npc.id === 'xolo') return { ...base, top: { c: 0x5a6a7a, kind: 'plate', c2: 0xb8c8d8, y0: -0.4, thick: 0.06 }, hat: { kind: 'romanHelm', c: 0x8a9aaa, c2: 0x4af8c0 }, prop: { kind: 'spear' }, face: { mood: 'grumpy' } };
      if (npc.id === 'xia') return { ...base, top: { c: 0xd8b020, kind: 'stripes', c2: 0xe8eef4, y0: -0.4, thick: 0.07 }, hat: { kind: 'headband', c: 0xe8eef4, c2: 0xd8b020 } };
      if (npc.id === 'xiu') return { ...base, top: { c: 0x6a4a9a, kind: 'plain', y0: -0.5, thick: 0.08 }, hat: { kind: 'hood', c: 0x4a3a7a } };
      if (npc.id === 'xyla') return { ...base, hat: { kind: 'bonnet', c: 0x5ac88a, c2: 0x3a9a6a } };
      return base;
    }
  }
}
function lookW(npc: Npc, h: number): Look {
  const coats = [0x7a4ac8, 0x3a6ac8, 0x5a3a9a, 0x2a8a9a, 0xa04a9a];
  const col = npc.color;
  const base: Look = {
    top: { c: pick(coats, h), kind: 'plain', y0: -0.5, thick: 0.09 }, legs: { c: 0x3a2a5a, kind: 'plain' }, shoes: { kind: 'boots', c: 0x4a3a6a, c2: 0x1a1030 },
    belt: { c: 0xf0c030, buckle: col, y: -0.3, h: 0.1 }, arms: { sleeve: 'long', color: pick(coats, h), cuff: 0xf0e8ff }, face: { mood: 'happy' },
    hat: { kind: 'hood', c: pick(coats, h + 1) }, cape: { c: pick(coats, h + 2), length: 0.9, clasp: 0xf0c030 }, extras: [],
  };
  switch (npc.role) {
    case 'ruler': return { ...base, top: { c: 0x5a2aa8, kind: 'plain', y0: -0.5, thick: 0.1 }, hat: { kind: 'tophat', c: 0x3a1a7a }, cape: { c: 0x2a1a6a, length: 1.2, lining: 0xf0c030, clasp: 0xf0c030 }, prop: { kind: 'staff' }, face: { mood: 'happy', lashes: true } };
    case 'shop': return { ...base, extras: [apron(0xf0e8ff, 'plain')], hat: { kind: 'headband', c: 0x2a8ad0, c2: 0xf0e8ff }, cape: undefined, face: { mood: 'happy', lashes: true } };
    case 'child': return { ...base, belt: undefined, cape: undefined, hat: { kind: 'pigtails', c: 0x6a3a8a }, face: { mood: 'happy', lashes: true } };
    default: {
      if (npc.id === 'walter') return { ...base, top: { c: 0x5a5a7a, kind: 'plate', c2: 0xb8b8d0, y0: -0.4, thick: 0.06 }, hat: { kind: 'romanHelm', c: 0x8a8aa8, c2: 0xf0c030 }, cape: undefined, prop: { kind: 'spear' }, face: { mood: 'grumpy' } };
      if (npc.id === 'winnie') return { ...base, hat: { kind: 'bonnet', c: 0xe8a030, c2: 0xc88020 }, cape: undefined };
      if (npc.id === 'wilma') return { ...base, top: { c: 0x2a2a3a, kind: 'plain', y0: -0.5, thick: 0.09 }, hat: { kind: 'tophat', c: 0x2a2a3a }, face: { mood: 'happy', lashes: true } };
      return base;
    }
  }
}
function lookV(npc: Npc, h: number): Look {
  const coats = [0xb83a3a, 0x4a6a9a, 0x6a8a4a, 0x8a6a4a, 0xc8a050];
  const col = npc.color;
  const base: Look = {
    top: { c: pick(coats, h), kind: 'plain', y0: -0.4, thick: 0.08 }, legs: { c: 0x5a4a3a, kind: 'plain' }, shoes: { kind: 'boots', c: 0x4a3a2a, c2: 0x1a1410 },
    belt: { c: 0x3a2410, buckle: col, y: -0.3, h: 0.1 }, arms: { sleeve: 'long', color: pick(coats, h), cuff: 0xe8dcc0 }, face: { mood: 'happy', moustache: 1.4 },
    hat: { kind: 'headband', c: 0xc8a050, c2: 0x8a6a3a }, extras: [],
  };
  switch (npc.role) {
    case 'ruler': return { ...base, top: { c: 0xa02a2a, kind: 'plain', y0: -0.5, thick: 0.09 }, hat: { kind: 'horned', c: 0xc8c8d0 }, cape: { c: 0x2a4a8a, length: 1.1, lining: 0xe8dcc0, clasp: 0xf0c030 }, prop: { kind: 'staff' }, face: { mood: 'happy', lashes: true } };
    case 'shop': return { ...base, extras: [apron(0xe8dcc0, 'plain')], hat: { kind: 'headband', c: 0x2a8ad0, c2: 0xe8dcc0 }, face: { mood: 'happy', lashes: true } };
    case 'child': return { ...base, belt: undefined, hat: { kind: 'pigtails', c: 0xd8b040 }, face: { mood: 'happy', lashes: true } };
    default: {
      if (npc.id === 'valen') return { ...base, top: { c: 0x6a6a72, kind: 'plate', c2: 0xb8b8c0, y0: -0.4, thick: 0.06 }, hat: { kind: 'horned', c: 0x8a8a92 }, prop: { kind: 'spear' }, face: { mood: 'grumpy', moustache: 1.8 } };
      if (npc.id === 'vigdis') return { ...base, top: { c: 0x8a8aa8, kind: 'stripes', c2: 0xe8dcc0, y0: -0.4, thick: 0.07 }, hat: { kind: 'headband', c: 0xe8dcc0, c2: 0x8a8aa8 } };
      if (npc.id === 'vali') return { ...base, top: { c: 0x6a4a9a, kind: 'plain', y0: -0.5, thick: 0.08 }, hat: { kind: 'hood', c: 0x4a3a7a } };
      if (npc.id === 'vilma') return { ...base, hat: { kind: 'bonnet', c: 0xe8a030, c2: 0xc88020 } };
      return base;
    }
  }
}
function lookU(npc: Npc, h: number): Look {
  const coats = [0xc87a2a, 0x4a8ac8, 0x8a6a4a, 0x5a9a6a, 0xa05a5a];
  const col = npc.color;
  const base: Look = {
    top: { c: pick(coats, h), kind: 'plain', y0: -0.4, thick: 0.08 }, legs: { c: 0x4a4038, kind: 'plain' }, shoes: { kind: 'boots', c: 0x4a3a2a, c2: 0x1a1410 },
    belt: { c: 0x3a2410, buckle: col, y: -0.3, h: 0.1 }, arms: { sleeve: 'long', color: pick(coats, h), cuff: 0xe8dcc0 }, face: { mood: 'happy' },
    hat: { kind: 'headband', c: 0xf0c030, c2: 0xc87a2a }, extras: [],
  };
  switch (npc.role) {
    case 'ruler': return { ...base, top: { c: 0xa86a2a, kind: 'plain', y0: -0.5, thick: 0.09 }, hat: { kind: 'romanHelm', c: 0xf0c030, c2: 0xe83a3a }, cape: { c: 0x4a3a2a, length: 1.1, lining: 0xf0c030, clasp: 0xf0c030 }, prop: { kind: 'staff' }, face: { mood: 'happy', lashes: true } };
    case 'shop': return { ...base, extras: [apron(0xe8dcc0, 'plain')], hat: { kind: 'headband', c: 0x2a8ad0, c2: 0xe8dcc0 }, face: { mood: 'happy', lashes: true } };
    case 'child': return { ...base, belt: undefined, hat: { kind: 'pigtails', c: 0x6a3a1a }, face: { mood: 'happy', lashes: true } };
    default: {
      if (npc.id === 'urban') return { ...base, top: { c: 0x6a6a72, kind: 'plate', c2: 0xb8b8c0, y0: -0.4, thick: 0.06 }, hat: { kind: 'romanHelm', c: 0x8a8a92, c2: 0xf0c030 }, prop: { kind: 'spear' }, face: { mood: 'grumpy' } };
      if (npc.id === 'una') return { ...base, top: { c: 0xd8a020, kind: 'stripes', c2: 0xe8dcc0, y0: -0.4, thick: 0.07 }, hat: { kind: 'headband', c: 0xe8dcc0, c2: 0xd8a020 } };
      if (npc.id === 'udo') return { ...base, top: { c: 0x6a4a9a, kind: 'plain', y0: -0.5, thick: 0.08 }, hat: { kind: 'hood', c: 0x4a3a7a } };
      if (npc.id === 'ursa') return { ...base, hat: { kind: 'bonnet', c: 0x5ac88a, c2: 0x3a9a6a } };
      return base;
    }
  }
}
function lookT(npc: Npc, h: number): Look {
  const coats = [0xe84a4a, 0xf8d030, 0x3a7ae8, 0x3ac84a, 0x9a5ae0];
  const col = npc.color;
  const base: Look = {
    top: { c: pick(coats, h), kind: 'plain', y0: -0.4, thick: 0.08 }, legs: { c: 0x5a4a3a, kind: 'plain' }, shoes: { kind: 'boots', c: 0x6a4a2a, c2: 0x2a1a10 },
    belt: { c: 0x3a2410, buckle: col, y: -0.3, h: 0.1 }, arms: { sleeve: 'long', color: pick(coats, h), cuff: 0xf4ecd0 }, face: { mood: 'happy' },
    hat: { kind: 'headband', c: 0xd83a3a, c2: 0xf0c030 }, extras: [],
  };
  switch (npc.role) {
    case 'ruler': return { ...base, top: { c: 0xb8402a, kind: 'plain', y0: -0.5, thick: 0.09 }, hat: { kind: 'tophat', c: 0x9a5ae0 }, cape: { c: 0xe84a4a, length: 1.1, lining: 0xf8d030, clasp: 0xf0c030 }, prop: { kind: 'staff' }, face: { mood: 'happy', lashes: true } };
    case 'shop': return { ...base, extras: [apron(0xf4ecd0, 'plain')], hat: { kind: 'headband', c: 0x2a8ad0, c2: 0xf4ecd0 }, face: { mood: 'happy', lashes: true } };
    case 'child': return { ...base, belt: undefined, hat: { kind: 'pigtails', c: 0x6a3a1a }, face: { mood: 'happy', lashes: true } };
    default: {
      if (npc.id === 'trent') return { ...base, top: { c: 0x7a6a4a, kind: 'plate', c2: 0xc8b890, y0: -0.4, thick: 0.06 }, hat: { kind: 'romanHelm', c: 0x6a8a4a, c2: 0xf0c030 }, prop: { kind: 'spear' }, face: { mood: 'grumpy' } };
      if (npc.id === 'tamsin') return { ...base, top: { c: 0xb03a2a, kind: 'stripes', c2: 0xf4ecd0, y0: -0.4, thick: 0.07 }, hat: { kind: 'headband', c: 0xf4ecd0, c2: 0xc8402a } };
      if (npc.id === 'theo') return { ...base, top: { c: 0x6a4a9a, kind: 'plain', y0: -0.5, thick: 0.08 }, hat: { kind: 'hood', c: 0x4a3a7a } };
      if (npc.id === 'trudy') return { ...base, hat: { kind: 'bonnet', c: 0xf0c030, c2: 0xe8a020 } };
      return base;
    }
  }
}
function lookS(npc: Npc, h: number): Look {
  const coats = [0xe8862a, 0xf0c030, 0xc83a2a, 0x2a6ad0, 0x3a9a3a];
  const col = npc.color;
  const base: Look = {
    top: { c: pick(coats, h), kind: 'plain', y0: -0.4, thick: 0.08 }, legs: { c: 0x5a4a3a, kind: 'plain' }, shoes: { kind: 'boots', c: 0x6a4a2a, c2: 0x2a1a10 },
    belt: { c: 0x3a2410, buckle: col, y: -0.3, h: 0.1 }, arms: { sleeve: 'long', color: pick(coats, h), cuff: 0xf4ecd0 }, face: { mood: 'happy' },
    hat: { kind: 'headband', c: 0xd83a3a, c2: 0xf0c030 }, extras: [],
  };
  switch (npc.role) {
    case 'ruler': return { ...base, top: { c: 0xb8402a, kind: 'plain', y0: -0.5, thick: 0.09 }, hat: { kind: 'feathers', c: 0xe8862a }, cape: { c: 0xc83a2a, length: 1.1, lining: 0xf0c030, clasp: 0xf0c030 }, prop: { kind: 'staff' }, face: { mood: 'happy', lashes: true } };
    case 'shop': return { ...base, extras: [apron(0xf4ecd0, 'plain')], hat: { kind: 'headband', c: 0x2a8ad0, c2: 0xf4ecd0 }, face: { mood: 'happy', lashes: true } };
    case 'child': return { ...base, belt: undefined, hat: { kind: 'pigtails', c: 0x6a3a1a }, face: { mood: 'happy', lashes: true } };
    default: {
      if (npc.id === 'sheku') return { ...base, top: { c: 0x7a6a4a, kind: 'plate', c2: 0xc8b890, y0: -0.4, thick: 0.06 }, hat: { kind: 'romanHelm', c: 0x6a8a4a, c2: 0xf0c030 }, prop: { kind: 'spear' }, face: { mood: 'grumpy' } };
      if (npc.id === 'samir') return { ...base, top: { c: 0xb03a2a, kind: 'stripes', c2: 0xf4ecd0, y0: -0.4, thick: 0.07 }, hat: { kind: 'headband', c: 0xf4ecd0, c2: 0xc8402a } };
      if (npc.id === 'suri') return { ...base, top: { c: 0x6a4a9a, kind: 'plain', y0: -0.5, thick: 0.08 }, hat: { kind: 'hood', c: 0x4a3a7a } };
      if (npc.id === 'sade') return { ...base, hat: { kind: 'bonnet', c: 0xf0c030, c2: 0xe8a020 } };
      return base;
    }
  }
}
function lookR(npc: Npc, h: number): Look {
  const coats = [0x2fa84a, 0xe8c040, 0xd83a3a, 0x2a8ad0, 0xf08a2a];
  const col = npc.color;
  const base: Look = {
    top: { c: pick(coats, h), kind: 'plain', y0: -0.4, thick: 0.08 }, legs: { c: 0x5a4a3a, kind: 'plain' }, shoes: { kind: 'boots', c: 0x6a4a2a, c2: 0x2a1a10 },
    belt: { c: 0x3a2410, buckle: col, y: -0.3, h: 0.1 }, arms: { sleeve: 'long', color: pick(coats, h), cuff: 0xf4ecd0 }, face: { mood: 'happy' },
    hat: { kind: 'headband', c: 0xd83a3a, c2: 0xf0c030 }, extras: [],
  };
  switch (npc.role) {
    case 'ruler': return { ...base, top: { c: 0xb8402a, kind: 'plain', y0: -0.5, thick: 0.09 }, hat: { kind: 'feathers', c: 0xf0c030 }, cape: { c: 0x2fa84a, length: 1.1, lining: 0xf0c030, clasp: 0xf0c030 }, prop: { kind: 'staff' }, face: { mood: 'happy', lashes: true } };
    case 'shop': return { ...base, extras: [apron(0xf4ecd0, 'plain')], hat: { kind: 'headband', c: 0x2a8ad0, c2: 0xf4ecd0 }, face: { mood: 'happy', lashes: true } };
    case 'child': return { ...base, belt: undefined, hat: { kind: 'pigtails', c: 0x6a3a1a }, face: { mood: 'happy', lashes: true } };
    default: {
      if (npc.id === 'rolf') return { ...base, top: { c: 0x7a6a4a, kind: 'plate', c2: 0xc8b890, y0: -0.4, thick: 0.06 }, hat: { kind: 'romanHelm', c: 0x6a8a4a, c2: 0xf0c030 }, prop: { kind: 'spear' }, face: { mood: 'grumpy' } };
      if (npc.id === 'ronan') return { ...base, top: { c: 0xb03a2a, kind: 'stripes', c2: 0xf4ecd0, y0: -0.4, thick: 0.07 }, hat: { kind: 'headband', c: 0xf4ecd0, c2: 0xc8402a } };
      if (npc.id === 'rue') return { ...base, top: { c: 0x6a4a9a, kind: 'plain', y0: -0.5, thick: 0.08 }, hat: { kind: 'hood', c: 0x4a3a7a } };
      if (npc.id === 'rosie') return { ...base, hat: { kind: 'bonnet', c: 0xf0c030, c2: 0xe8a020 } };
      return base;
    }
  }
}
function lookQ(npc: Npc, h: number): Look {
  const coats = [0xf4ecd0, 0x2a6ad0, 0xc8402a, 0xe8c040, 0x20a0a0];
  const col = npc.color;
  const base: Look = {
    top: { c: pick(coats, h), kind: 'plain', y0: -0.4, thick: 0.08 }, legs: { c: 0x5a4a3a, kind: 'plain' }, shoes: { kind: 'boots', c: 0x6a4a2a, c2: 0x2a1a10 },
    belt: { c: 0x3a2410, buckle: col, y: -0.3, h: 0.1 }, arms: { sleeve: 'long', color: pick(coats, h), cuff: 0xf4ecd0 }, face: { mood: 'happy' },
    hat: { kind: 'headband', c: 0xf4ecd0, c2: 0xf0c030 }, extras: [],
  };
  switch (npc.role) {
    case 'ruler': return { ...base, top: { c: 0xb8402a, kind: 'plain', y0: -0.5, thick: 0.09 }, hat: { kind: 'crown', c: 0xf0c030 }, cape: { c: 0x2a6ad0, length: 1.1, lining: 0xf0c030, clasp: 0xf0c030 }, prop: { kind: 'staff' }, face: { mood: 'happy', lashes: true } };
    case 'shop': return { ...base, extras: [apron(0xf4ecd0, 'plain')], hat: { kind: 'headband', c: 0xc8402a, c2: 0xf4ecd0 }, face: { mood: 'happy', lashes: true } };
    case 'child': return { ...base, belt: undefined, hat: { kind: 'pigtails', c: 0x6a3a1a }, face: { mood: 'happy', lashes: true } };
    default: {
      if (npc.id === 'qorin') return { ...base, top: { c: 0x7a6a4a, kind: 'plate', c2: 0xc8b890, y0: -0.4, thick: 0.06 }, hat: { kind: 'romanHelm', c: 0xd8a030, c2: 0x2a6ad0 }, prop: { kind: 'spear' }, face: { mood: 'grumpy' } };
      if (npc.id === 'qasim') return { ...base, top: { c: 0xb03a2a, kind: 'stripes', c2: 0xf4ecd0, y0: -0.4, thick: 0.07 }, hat: { kind: 'headband', c: 0xf4ecd0, c2: 0xc8402a } };
      if (npc.id === 'qetu') return { ...base, top: { c: 0x6a4a9a, kind: 'plain', y0: -0.5, thick: 0.08 }, hat: { kind: 'hood', c: 0x4a3a7a } };
      if (npc.id === 'qiana') return { ...base, hat: { kind: 'bonnet', c: 0xf0c030, c2: 0xe8a020 } };
      return base;
    }
  }
}
function lookO(npc: Npc, h: number): Look {
  const coats = [0xc8402a, 0xe8862a, 0x6a8a3a, 0xe8c040, 0x8a5a30];
  const col = npc.color;
  const base: Look = {
    top: { c: pick(coats, h), kind: 'plain', y0: -0.4, thick: 0.08 }, legs: { c: 0x5a4a3a, kind: 'plain' }, shoes: { kind: 'boots', c: 0x6a4a2a, c2: 0x2a1a10 },
    belt: { c: 0x3a2410, buckle: col, y: -0.3, h: 0.1 }, arms: { sleeve: 'long', color: pick(coats, h), cuff: 0xf4ecd0 }, face: { mood: 'happy' },
    hat: { kind: 'straw', c: 0xe8c458, c2: 0xc89a30 }, extras: [],
  };
  switch (npc.role) {
    case 'ruler': return { ...base, top: { c: 0xb8402a, kind: 'plain', y0: -0.5, thick: 0.09 }, hat: { kind: 'laurel', c: 0xe8862a }, cape: { c: 0xe8862a, length: 1.1, lining: 0xf4ecd0, clasp: 0xf0c030 }, prop: { kind: 'staff' }, face: { mood: 'happy', lashes: true } };
    case 'shop': return { ...base, extras: [apron(0xf4ecd0, 'plain')], hat: { kind: 'headband', c: 0xc8402a, c2: 0xf4ecd0 }, face: { mood: 'happy', lashes: true } };
    case 'child': return { ...base, belt: undefined, hat: { kind: 'pigtails', c: 0x6a3a1a }, face: { mood: 'happy', lashes: true } };
    default: {
      if (npc.id === 'oren') return { ...base, top: { c: 0x7a6a4a, kind: 'plate', c2: 0xc8b890, y0: -0.4, thick: 0.06 }, hat: { kind: 'romanHelm', c: 0x7a6a4a, c2: 0xe8862a }, prop: { kind: 'spear' }, face: { mood: 'grumpy' } };
      if (npc.id === 'olwen') return { ...base, top: { c: 0xb03a2a, kind: 'stripes', c2: 0xf4ecd0, y0: -0.4, thick: 0.07 }, hat: { kind: 'headband', c: 0xf4ecd0, c2: 0xc8402a } };
      if (npc.id === 'opal') return { ...base, top: { c: 0x6a4a9a, kind: 'plain', y0: -0.5, thick: 0.08 }, hat: { kind: 'hood', c: 0x4a3a7a } };
      if (npc.id === 'orla') return { ...base, hat: { kind: 'bonnet', c: 0xf0c030, c2: 0xe8a020 } };
      return base;
    }
  }
}
function lookN(npc: Npc, h: number): Look {
  const coats = [0xd03a3a, 0x2f6fd0, 0x2fa05a, 0xe8c040, 0x8a6ad0];
  const col = npc.color;
  const base: Look = {
    top: { c: pick(coats, h), kind: 'plain', y0: -0.4, thick: 0.08 }, legs: { c: 0x4a4a5a, kind: 'plain' }, shoes: { kind: 'boots', c: 0x6a4a2a, c2: 0x2a1a10 },
    belt: { c: 0x3a2410, buckle: col, y: -0.3, h: 0.1 }, arms: { sleeve: 'long', color: pick(coats, h), cuff: 0xf4f0e4 }, face: { mood: 'happy' }, collar: { kind: 'fur', c: 0xf4f0e4, c2: 0xc8c8d0, y: 0.2 },
    hat: { kind: 'hood', c: pick(coats, h) }, extras: [],
  };
  switch (npc.role) {
    case 'ruler': return { ...base, top: { c: 0x2a5aa0, kind: 'plain', y0: -0.5, thick: 0.09 }, hat: { kind: 'hood', c: 0x2a5aa0 }, cape: { c: 0xf4f0e4, length: 1.1, lining: 0x7ad0ff, clasp: 0xf0c030 }, prop: { kind: 'staff' }, face: { mood: 'happy', lashes: true } };
    case 'shop': return { ...base, extras: [apron(0xf4f6fa, 'plain')], hat: { kind: 'headband', c: 0xe8708a, c2: 0xf4f0e4 }, face: { mood: 'happy', lashes: true } };
    case 'child': return { ...base, belt: undefined, hat: { kind: 'pigtails', c: 0x2a2a30 }, face: { mood: 'happy', lashes: true } };
    default: {
      if (npc.id === 'nate') return { ...base, top: { c: 0x6a7a9a, kind: 'plate', c2: 0xc8d8e8, y0: -0.4, thick: 0.06 }, hat: { kind: 'romanHelm', c: 0x6a7a9a, c2: 0x7ad0ff }, prop: { kind: 'spear' }, face: { mood: 'grumpy' } };
      if (npc.id === 'nell') return { ...base, top: { c: 0xb03a2a, kind: 'stripes', c2: 0x2a2a30, y0: -0.4, thick: 0.07 }, hat: { kind: 'headband', c: 0x2a2a30, c2: 0xf4f0e4 }, prop: { kind: 'hammer' } };
      if (npc.id === 'nova') return { ...base, top: { c: 0x6a4a9a, kind: 'plain', y0: -0.5, thick: 0.08 }, hat: { kind: 'hood', c: 0x4a3a7a } };
      if (npc.id === 'nancy') return { ...base, hat: { kind: 'straw', c: 0xf4a0c0, c2: 0xe8708a } };
      return base;
    }
  }
}
function lookM(npc: Npc, h: number): Look {
  const suits = [0xe8ecf4, 0xf0c030, 0x4ac0ff, 0xff8a2a, 0xc8a0ff];
  const col = npc.color;
  const base: Look = {
    top: { c: pick(suits, h), kind: 'plain', y0: -0.4, thick: 0.06 }, legs: { c: 0xc8ccd8, kind: 'plain' }, shoes: { kind: 'boots', c: 0x8a8a96, c2: 0x3a3a46 },
    belt: { c: col, buckle: 0xf4f0e4, y: -0.3, h: 0.1 }, arms: { sleeve: 'long', color: pick(suits, h), cuff: 0x8a8a96 }, face: { mood: 'happy' }, collar: { kind: 'scarf', c: col, c2: 0xf4f0e4, y: 0.2 },
    hat: { kind: 'headband', c: col, c2: 0xf4f0e4 }, extras: [],
  };
  switch (npc.role) {
    case 'ruler': return { ...base, top: { c: 0x2a5aa0, kind: 'plate', c2: 0xe8ecf4, y0: -0.5, thick: 0.07 }, hat: { kind: 'romanHelm', c: 0xe8ecf4, c2: 0x4ac0ff }, cape: { c: 0x2a5aa0, length: 1.0, lining: 0xe8ecf4, clasp: 0xf0c030 }, prop: { kind: 'staff' }, face: { mood: 'happy', lashes: true } };
    case 'shop': return { ...base, extras: [apron(0xf4f6fa, 'plain')], hat: { kind: 'headband', c: 0xe8708a, c2: 0xf4f0e4 }, face: { mood: 'happy', lashes: true } };
    case 'child': return { ...base, belt: undefined, hat: { kind: 'pigtails', c: 0x2a2a30 }, face: { mood: 'happy', lashes: true } };
    default: {
      if (npc.id === 'max') return { ...base, top: { c: 0x6a7a9a, kind: 'plate', c2: 0xc8d8e8, y0: -0.4, thick: 0.06 }, hat: { kind: 'romanHelm', c: 0x6a7a9a, c2: 0xff8a2a }, prop: { kind: 'spear' }, face: { mood: 'grumpy' } };
      if (npc.id === 'mona') return { ...base, top: { c: 0xff8a2a, kind: 'plain', y0: -0.4, thick: 0.06 }, hat: { kind: 'headband', c: 0xf0c030, c2: 0x2a2a30 }, prop: { kind: 'hammer' } };
      if (npc.id === 'mabel') return { ...base, top: { c: 0x6a4a9a, kind: 'plain', y0: -0.5, thick: 0.06 }, hat: { kind: 'hood', c: 0x4a3a7a } };
      if (npc.id === 'molly') return { ...base, top: { c: 0x3a8a4a, kind: 'plain', y0: -0.4, thick: 0.06 }, extras: [apron(0x6a6a76, 'plain')], prop: { kind: 'club' } };
      return base;
    }
  }
}
function lookL(npc: Npc, h: number): Look {
  const tunics = [0x2ab0d0, 0xe8708a, 0x2fa05a, 0xe8c040, 0x8a6ad0];
  const col = npc.color;
  const base: Look = {
    top: { c: pick(tunics, h), kind: 'plain', y0: -0.4, thick: 0.045 }, skirt: { c: 0xe8f4f8, kind: 'plain', c2: 0x7ad0e0, waist: -0.3, hem: -0.74, flare: 0.16, trim: col, folds: 14 }, shoes: { kind: 'sandals', c: 0xd8c8a0, c2: 0x8a7a50 },
    belt: { c: col, buckle: 0xf4f0e4, y: -0.3, h: 0.1 }, arms: { sleeve: 'short', color: pick(tunics, h), cuff: null }, face: { mood: 'happy' }, collar: { kind: 'necklace', c: 0xf4f0e4, y: 0.2 },
    hat: { kind: 'laurel', c: 0x2fa05a, c2: 0xf4f0e4 }, extras: [],
  };
  switch (npc.role) {
    case 'ruler': return { ...base, top: { c: 0x2ab0d0, kind: 'plain', y0: -0.5, thick: 0.06 }, hat: { kind: 'crown', c: 0x7af0ff }, cape: { c: 0x1a6a9a, length: 1.1, lining: 0xe8f4f8, clasp: 0xf4f0e4 }, prop: { kind: 'staff' }, face: { mood: 'happy', lashes: true } };
    case 'shop': return { ...base, extras: [apron(0xf4f6fa, 'plain')], hat: { kind: 'headband', c: 0xe8708a, c2: 0xf4f0e4 }, face: { mood: 'happy', lashes: true } };
    case 'child': return { ...base, skirt: undefined, legs: { c: 0x2ab0d0, kind: 'plain' }, hat: { kind: 'pigtails', c: 0x2a2a30 }, belt: undefined, face: { mood: 'happy', lashes: true } };
    default: {
      if (npc.id === 'lex') return { ...base, top: { c: 0x8aa0b8, kind: 'plate', c2: 0xc8d8e8, y0: -0.4, thick: 0.06 }, hat: { kind: 'romanHelm', c: 0x8aa0b8, c2: 0x2ab0d0 }, prop: { kind: 'spear' }, face: { mood: 'grumpy' } };
      if (npc.id === 'luka') return { ...base, top: { c: 0x6a4a9a, kind: 'plain', y0: -0.5, thick: 0.06 }, hat: { kind: 'hood', c: 0x4a3a7a }, prop: { kind: 'staff' } };
      if (npc.id === 'lena') return { ...base, top: { c: 0x2fa05a, kind: 'stripes', c2: 0xe8f4f8, y0: -0.4, thick: 0.045 }, hat: { kind: 'straw', c: 0x6ac06a, c2: 0x2f8a3a } };
      if (npc.id === 'leo') return { ...base, top: { c: 0xe8c040, kind: 'plain', y0: -0.4, thick: 0.045 }, hat: { kind: 'headband', c: 0xe8452c, c2: 0xf4f0e4 } };
      return base;
    }
  }
}
function lookK(npc: Npc, h: number): Look {
  const tunics = [0xd03a3a, 0x2f5fd0, 0x2fa05a, 0xe8c040, 0x6a3fb0];
  const col = npc.color;
  const base: Look = {
    top: { c: pick(tunics, h), kind: 'plain', y0: -0.4, thick: 0.05 }, legs: { c: 0x5a4a38, kind: 'plain' }, shoes: { kind: 'boots', c: 0x4a2e18, c2: 0x2a1a10 },
    belt: { c: 0x3a2410, buckle: col, y: -0.3, h: 0.1 }, arms: { sleeve: 'long', color: pick(tunics, h), cuff: null }, face: { mood: 'happy' }, collar: { kind: 'scarf', c: 0xf4f0e4, c2: 0x8a6a3a, y: 0.2 },
    extras: [],
  };
  switch (npc.role) {
    case 'ruler': return { ...base, top: { c: 0x6a3fb0, kind: 'plain', y0: -0.5, thick: 0.06 }, hat: { kind: 'crown', c: 0xf0c030 }, cape: { c: 0xb02a2a, length: 1.1, lining: 0xf4f0e4, clasp: 0xf0c030 }, prop: { kind: 'staff' }, face: { mood: 'happy', moustache: 1.6 } };
    case 'shop': return { ...base, extras: [apron(0xf4f6fa, 'plain')], hat: { kind: 'headband', c: 0xe85a8a, c2: 0xf4f0e4 }, face: { mood: 'happy', lashes: true } };
    case 'child': return { ...base, belt: undefined, hat: { kind: 'pigtails', c: 0x2a2a30 }, face: { mood: 'happy', lashes: true } };
    default: {
      if (npc.id === 'kurt') return { ...base, top: { c: 0x8a8a96, kind: 'plate', c2: 0xc8c8d8, y0: -0.4, thick: 0.06 }, hat: { kind: 'romanHelm', c: 0x8a8a96, c2: 0xb02a2a }, prop: { kind: 'spear' }, face: { mood: 'grumpy' } };
      if (npc.id === 'karl') return { ...base, top: { c: 0x3a3a42, kind: 'plain', y0: -0.4, thick: 0.06 }, extras: [apron(0x6a4a2a, 'plain')], prop: { kind: 'hammer' }, face: { mood: 'happy', moustache: 1.4 } };
      if (npc.id === 'kate') return { ...base, top: { c: 0xd03a3a, kind: 'plate', c2: 0xc8c8d8, y0: -0.4, thick: 0.06 }, hat: { kind: 'romanHelm', c: 0xc8c8d8, c2: 0xd03a3a }, prop: { kind: 'sword' } };
      if (npc.id === 'kitty') return { ...base, extras: [apron(0xf4f6fa, 'plain')], hat: { kind: 'straw', c: 0xf4f0e4, c2: 0xe0c070 } };
      if (npc.id === 'kelda') return { ...base, top: { c: 0x5aa860, kind: 'plain', y0: -0.4, thick: 0.05 }, hat: { kind: 'straw', c: 0xe0c070, c2: 0xb08a3a }, prop: { kind: 'staff' } };
      return base;
    }
  }
}
function lookH(npc: Npc, h: number): Look {
  const shirts = [0xe8452c, 0x2ab0d0, 0xe8c040, 0x2fa05a, 0xe85a8a];
  const col = npc.color;
  const base: Look = {
    top: { c: pick(shirts, h), kind: 'plain', y0: -0.4, thick: 0.045 }, skirt: { c: 0x4a9a3a, kind: 'plain', c2: 0x8ac04a, waist: -0.3, hem: -0.74, flare: 0.16, trim: 0xe8452c, folds: 14 }, shoes: { kind: 'sandals', c: 0x8a6a3a, c2: 0x3a2410 },
    belt: { c: col, buckle: 0xf2c25a, y: -0.3, h: 0.1 }, arms: { sleeve: 'short', color: pick(shirts, h), cuff: null }, face: { mood: 'happy' }, collar: { kind: 'necklace', c: 0xf4f0e4, y: 0.2 },
    hat: { kind: 'laurel', c: 0xe8452c, c2: 0xf4f0e4 }, extras: [],
  };
  switch (npc.role) {
    case 'ruler': return { ...base, top: { c: 0xe8a02a, kind: 'plain', y0: -0.5, thick: 0.06 }, hat: { kind: 'feathers', c: 0xe8452c, c2: 0xe8c040 }, prop: { kind: 'staff' }, face: { mood: 'happy', moustache: 1.4 } };
    case 'shop': return { ...base, extras: [apron(0xf4f6fa, 'plain')], hat: { kind: 'laurel', c: 0xe85a8a, c2: 0xf4f0e4 }, face: { mood: 'happy', lashes: true } };
    case 'child': return { ...base, skirt: undefined, legs: { c: 0x2ab0d0, kind: 'plain' }, hat: { kind: 'pigtails', c: 0x2a2a30 }, belt: undefined, face: { mood: 'happy', lashes: true } };
    default: {
      if (npc.id === 'hemi') return { ...base, top: { c: 0x6a3a20, kind: 'plain', y0: -0.4, thick: 0.06 }, hat: { kind: 'feathers', c: 0x2a2a30, c2: 0xe8452c }, prop: { kind: 'club' }, face: { mood: 'grumpy' } };
      if (npc.id === 'haku') return { ...base, top: { c: 0x2ab0d0, kind: 'stripes', c2: 0xf4f0e4, y0: -0.4, thick: 0.045 }, hat: { kind: 'headband', c: 0xe8452c, c2: 0xf4f0e4 } };
      if (npc.id === 'hiko') return { ...base, top: { c: 0x8a5a30, kind: 'plain', y0: -0.5, thick: 0.06 }, hat: { kind: 'feathers', c: 0xf4f0e4, c2: 0x8a5a30 }, prop: { kind: 'staff' } };
      if (npc.id === 'hina') return { ...base, top: { c: 0x5aa860, kind: 'plain', y0: -0.4, thick: 0.045 }, hat: { kind: 'straw', c: 0xe0c070, c2: 0xb08a3a } };
      return base;
    }
  }
}
function lookJ(npc: Npc, h: number): Look {
  const kimono = [0x3a5a8a, 0x8a3a4a, 0x4a7a5a, 0x7a5a8a];
  const col = npc.color;
  const base: Look = {
    top: { c: pick(kimono, h), kind: 'plain', y0: -0.4, thick: 0.05 }, skirt: { c: 0x2a2f4a, kind: 'plain', c2: 0xf4ead8, waist: -0.3, hem: -0.78, flare: 0.14, trim: 0xf4ead8, folds: 12 }, shoes: { kind: 'sandals', c: 0x8a6a3a, c2: 0x3a2410 },
    belt: { c: col, buckle: 0xf2c25a, y: -0.3, h: 0.12 }, arms: { sleeve: 'long', color: pick(kimono, h), kind: 'plain', cuff: 0xf4ead8 }, face: { mood: 'happy' }, collar: { kind: 'collar', c: 0xf4ead8, y: 0.2 },
    hat: { kind: 'straw', c: 0xe0c070, c2: 0xb08a3a }, extras: [],
  };
  switch (npc.role) {
    case 'ruler': return { ...base, top: { c: 0x2a2f4a, kind: 'plain', y0: -0.5, thick: 0.06 }, skirt: { c: 0x8a1f1f, kind: 'plain', c2: 0xf2c25a, waist: -0.3, hem: -0.82, flare: 0.16, trim: 0xf2c25a, folds: 12 }, hat: { kind: 'hair', c: 0x2a2a30 }, prop: { kind: 'scroll' }, face: { mood: 'happy', moustache: 2.2 } };
    case 'shop': return { ...base, hat: { kind: 'headband', c: 0xf4ead8, c2: 0xb02a2a }, extras: [apron(0xf4f6fa, 'plain')], face: { mood: 'happy', moustache: 1.6 } };
    case 'child': return { ...base, skirt: undefined, legs: { c: 0x2a2f4a, kind: 'plain' }, hat: { kind: 'pigtails', c: 0x2a2a30 }, belt: undefined, arms: { sleeve: 'short', color: pick(kimono, h), cuff: null }, face: { mood: 'happy', lashes: true } };
    default: {
      if (npc.id === 'jubei') return { ...base, top: { c: 0xf4ead8, kind: 'plain', y0: -0.4, thick: 0.05 }, skirt: { c: 0x1f2a4a, kind: 'plain', waist: -0.3, hem: -0.8, flare: 0.16, folds: 12 }, hat: { kind: 'headband', c: 0xb02a2a, c2: 0xf4ead8 }, prop: { kind: 'sword' }, face: { mood: 'grumpy', moustache: 2 } };
      if (npc.id === 'jiko') return { ...base, top: { c: 0xd9892f, kind: 'plain', y0: -0.5, thick: 0.06 }, skirt: { c: 0xb86a1f, kind: 'plain', waist: -0.3, hem: -0.82, flare: 0.16, folds: 12 }, hat: undefined, face: { mood: 'happy' } };
      if (npc.id === 'junko') return { ...base, top: { c: 0xe88aa8, kind: 'plain', y0: -0.4, thick: 0.05 }, hat: { kind: 'hair', c: 0x2a2a30 }, face: { mood: 'happy', lashes: true } };
      if (npc.id === 'jomon') return { ...base, top: { c: 0x2a2f4a, kind: 'plate', c2: 0x8a8f9a, y0: -0.4, thick: 0.06 }, hat: { kind: 'horned', c: 0x2a2f4a, c2: 0xc9a040 }, prop: { kind: 'club' }, face: { mood: 'grumpy' } };
      return base;
    }
  }
}
function lookP(npc: Npc, h: number): Look {
  const shirts = [0xf4ead8, 0xb02a2a, 0x2f4fb0, 0xe0c070];
  const base: Look = {
    top: { c: pick(shirts, h), kind: pick<Pattern>(['stripes', 'plain', 'stripes'], h, 2), c2: 0x1a1a22, y0: -0.3, thick: 0.045 }, legs: { c: 0x2a2a30, kind: 'plain' }, shoes: { kind: 'boots', c: 0x4a2e18, c2: 0x2a1a10 },
    belt: { c: 0x2a1a10, buckle: 0xe8b020, y: -0.3, h: 0.08 }, arms: { sleeve: 'long', color: pick(shirts, h), kind: 'plain', cuff: 0xf4ead8 }, face: { mood: 'happy', moustache: h % 3 === 0 ? 1.6 : undefined },
    collar: { kind: 'scarf', c: pick([0xb02a2a, 0x2f4fb0, 0xf2c230], h, 3), c2: 0xffffff, y: 0.2 }, hat: { kind: 'flatcap', c: pick([0xb02a2a, 0x1a1a22, 0x2f4fb0], h, 4), c2: 0xe8b020 }, extras: [buttons(0xe8b020, 4, 0.1, -0.2)],
  };
  switch (npc.role) {
    case 'ruler': return { ...base, top: { c: 0xf4ead8, y0: -0.3, thick: 0.045 }, coat: { c: 0x8a1f24, kind: 'plain', y0: -0.8, y1: 0.16, thick: 0.1, flare: 0.1 }, hat: { kind: 'bicorne', c: 0x1a1a22, c2: 0xe8b020, c3: 0xf4f6fa }, collar: { kind: 'scarf', c: 0xf4f6fa, c2: 0xe8b020, y: 0.2 }, prop: { kind: 'sword' }, face: { mood: 'stern', moustache: 2.2 } };
    case 'child': return { ...base, top: { c: 0xf4ead8, kind: 'stripes', c2: 0x2f4fb0, y0: -0.3, thick: 0.045 }, collar: undefined, hat: { kind: 'straw', c: 0xe0c070, c2: 0xb08a3a }, belt: undefined, arms: { sleeve: 'short', color: 0xf4ead8, cuff: null }, face: { mood: 'happy', lashes: true } };
    default: {
      const female = npc.id === 'polly' || npc.id === 'pearl' || npc.id === 'penny';
      return { ...base, legs: female ? undefined : base.legs, skirt: female ? { c: pick([0x2f4fb0, 0x8a1f24, 0x3a6a4a], h), kind: 'stripes', c2: 0xf8e8f0, waist: -0.28, hem: -0.78, flare: 0.22, trim: 0xe8b020, folds: 10 } : undefined, hat: female ? { kind: 'bonnet', c: 0xf4ead8, c2: 0xb02a2a } : base.hat, prop: npc.id === 'percy' ? { kind: 'hammer' as never } : npc.id === 'patch' ? { kind: 'spyglass' } : undefined, face: { mood: 'happy', lashes: female, moustache: female ? undefined : 1.6 } };
    }
  }
}
const layer2 = (f: Fit) => garment(f, -0.7, -0.28, 0x7a4a2a, 'leather', 0x4a2e18, 0.07, [1, 1]);   // chaps: leather over the trousers

function lookZ(npc: Npc, h: number): Look {
  const tees = [0xe8452c, 0x2f9bdc, 0x18a374, 0xf2c230, 0x8a4fe0, 0xe86fa6];
  const jeans = [0x3a5a8a, 0x2a3a5a, 0x4a4a52, 0x6a7a9a];
  const base: Look = {
    top: { c: pick(tees, h), kind: pick<Pattern>(['plain', 'stripes', 'dots', 'plain'], h, 2), c2: 0xffffff, y0: -0.3, thick: 0.045 }, legs: { c: pick(jeans, h, 3), kind: 'denim', c2: 0xe0b868, rep: [2, 2] }, shoes: { kind: 'sneakers', c: pick([0xffffff, 0xf4ead8, 0xe8452c], h, 5), c2: 0xffffff },
    belt: { c: 0x2a2a30, buckle: 0xcfd5e2, y: -0.3, h: 0.06 }, arms: { sleeve: 'short', color: pick(tees, h), cuff: null }, face: { mood: 'happy' }, extras: [],
  };
  switch (npc.role) {
    case 'ruler': return { ...base, top: { c: 0x2a3050, kind: 'pin', c2: 0x5a6890, y0: -0.78, thick: 0.065 }, legs: undefined, skirt: undefined, coat: { c: 0x2a3050, kind: 'pin', c2: 0x5a6890, y0: -0.82, y1: 0.14, thick: 0.08, flare: 0.04 }, collar: { kind: 'collar', c: 0xffffff, y: 0.2 }, shoes: { kind: 'shoes', c: 0x14141a, c2: 0x0a0a0a }, hat: { kind: 'tophat', c: 0x1a1a22, c2: 0x8a2fb0 }, belt: undefined, arms: { sleeve: 'long', color: 0x2a3050, kind: 'pin', c2: 0x5a6890, cuff: 0xffffff }, face: { mood: 'stern', glasses: true, moustache: 1 }, extras: [tie(0xe8452c), badge(0xf2c230, 'pin', -0.25, 0.06), (f, g) => { const s = slab(f, 0.0, 0.1); const sa = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.8, 0.03), cm(0x8a2fb0)); sa.position.set(s.cx + 0.1, -0.1, s.maxZ + 0.11); sa.rotation.z = 0.7; g.add(sa); }] };
    case 'shop': return { ...base, top: { c: 0x1e8a4c, kind: 'plain', y0: -0.3, thick: 0.045 }, hat: { kind: 'cap', c: 0x1e8a4c, c2: 0xffffff }, shoes: { kind: 'sneakers', c: 0xffffff }, collar: { kind: 'collar', c: 0x16703c, y: 0.2 }, arms: { sleeve: 'short', color: 0x1e8a4c, cuff: 0xffffff }, extras: [apron(0xffffff), (f, g) => { const s = slab(f, 0.0, 0.1); const t = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.07, 0.02), cm(0xffffff)); t.position.set(s.cx - 0.2, 0.05, s.maxZ + 0.11); g.add(t); }], prop: { kind: 'tablet' }, face: { mood: 'happy', lashes: true } };
    case 'engineer': return { ...base, top: { c: 0x2f9bdc, y0: -0.3, thick: 0.04 }, coat: { c: 0xffffff, kind: 'lab', c2: 0xcfd5e2, y0: -0.7, y1: 0.16, thick: 0.095, flare: 0.05 }, legs: { c: 0x3a4a6a, kind: 'plain' }, hat: { kind: 'hardhat', c: 0xffd23a, c2: 0x2b2118, c3: 0xfff2b0 }, collar: { kind: 'collar', c: 0xffffff, y: 0.2 }, prop: { kind: 'wrench' }, arms: { sleeve: 'long', color: 0xffffff, cuff: 0xcfd5e2, hand: 'hold' }, face: { mood: 'happy', glasses: true }, extras: [pocket(0xcfd5e2, -0.28, -0.22), (f, g) => { const s = slab(f, 0.1, 0.1); const pen = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.1, 0.02), cm(0xe8452c)); pen.position.set(s.cx - 0.22, 0.04, s.maxZ + 0.1); g.add(pen); }] };
    case 'child': return { ...base, top: { c: npc.color, kind: 'plain', y0: -0.3, thick: 0.05 }, coat: undefined, hat: { kind: 'pigtails', c: 0x3a2418, c2: 0xe86fa6 }, extras: [pocket(shade(npc.color, 0.8), -0.25, 0.2)], arms: { sleeve: 'long', color: npc.color, cuff: shade(npc.color, 0.8) }, face: { mood: 'happy', lashes: true } };
    default: {
      const hoodie = h % 3 === 0, jacket = h % 3 === 1, female = h % 2 === 1;
      const hats: Look['hat'][] = [undefined, { kind: 'cap', c: pick(tees, h, 2), c2: 0xffffff }, { kind: 'beanie', c: pick(tees, h, 2), c2: 0xffffff }, { kind: 'hair', c: pick([0x3a2418, 0x2a1a10, 0xc8a050], h, 5) }];
      if (npc.id === 'zorba') return { ...base, top: { c: 0xffffff, y0: -0.3, thick: 0.045 }, legs: { c: 0x3a3a46, kind: 'check', c2: 0xffffff }, hat: { kind: 'chef', c: 0xffffff }, extras: [apron(0xf4f4f4), tie(0xe8452c)], prop: { kind: 'ladle' }, face: { mood: 'happy', moustache: 1.5 }, arms: { sleeve: 'long', color: 0xffffff, cuff: 0xffffff } };
      if (npc.id === 'zippy') return { ...base, top: { c: 0xf2c230, y0: -0.3, thick: 0.05 }, coat: { c: 0xf2c230, y0: -0.5, y1: 0.12, thick: 0.07, flare: 0.05 }, hat: { kind: 'cap', c: 0x2f6fb0, c2: 0xf2c230 }, prop: { kind: 'crate' }, extras: [pocket(0x2f6fb0, -0.28, 0.2)], face: { mood: 'happy' }, arms: { sleeve: 'long', color: 0xf2c230, cuff: 0x2f6fb0, hand: 'hold' } };
      if (npc.id === 'zelda') return { ...base, top: { c: 0x2a3f6a, kind: 'plain', y0: -0.3, thick: 0.045 }, coat: { c: 0xe8452c, y0: -0.5, y1: 0.12, thick: 0.07, flare: 0.05 }, legs: { c: 0x2a3f6a, kind: 'plain' }, hat: { kind: 'conductor', c: 0x2a3f6a, c2: 0x1a1a22, c3: 0xf2d060 }, collar: { kind: 'collar', c: 0xffffff, y: 0.2 }, prop: { kind: 'clipboard' }, extras: [buttons(0xf2d060, 4, 0.1, -0.3)], arms: { sleeve: 'long', color: 0xe8452c, cuff: 0xf2d060, hand: 'hold' }, face: { mood: 'happy', lashes: true } };
      return { ...base, top: hoodie ? { c: pick(tees, h, 1), kind: 'plain', y0: -0.45, thick: 0.06 } : { c: pick(tees, h, 1), kind: base.top!.kind, c2: 0xffffff, y0: -0.3, thick: 0.045 }, coat: jacket ? { c: pick([0x2a2a30, 0x6a4a2a, 0x2a4a2a, 0x8a2a2a], h, 8), y0: -0.55, y1: 0.12, thick: 0.075, flare: 0.04 } : undefined, legs: female && h % 4 === 1 ? undefined : base.legs, skirt: female && h % 4 === 1 ? { c: pick([0x3a3a46, 0x8a2f6a, 0x2f6a8a], h, 4), kind: 'plain', waist: -0.28, hem: -0.6, flare: 0.14, folds: 14 } : undefined, hat: pick(hats, h, 7), arms: { sleeve: hoodie || jacket ? 'long' : 'short', color: jacket ? pick([0x2a2a30, 0x6a4a2a, 0x2a4a2a, 0x8a2a2a], h, 8) : pick(tees, h, 1), cuff: hoodie ? shade(pick(tees, h, 1), 0.8) : null }, prop: pick<Look['prop'] | undefined>([undefined, { kind: 'tablet' }, { kind: 'bag' }, undefined, { kind: 'cup' }], h, 11), face: { mood: pick(['happy', 'sleepy', 'stern', 'happy'] as const, h, 13), lashes: female, glasses: h % 5 === 0 }, extras: hoodie ? [pocket(shade(pick(tees, h, 1), 0.85), -0.28, 0), (f, g) => { g.add(collar(f, 0.2, 'cowl', pick(tees, h, 1), 0xffffff)); }] : [] };
    }
  }
}

// ------------------------------------------------------------------ putting a look on a person
export interface Dressed { wear: THREE.Group; faceGroup: THREE.Group; handR: THREE.Vector3; look: Look }

export function lookFor(npc: Npc): Look {
  const h = hash(npc.id);
  switch (npc.land) { case 'B': return lookB(npc, h); case 'C': return lookC(npc, h); case 'D': return lookD(npc, h); case 'E': return lookE(npc, h); case 'F': return lookF(npc, h); case 'G': return lookG(npc, h); case 'P': return lookP(npc, h); case 'I': return lookI(npc, h); case 'H': return lookH(npc, h); case 'K': return lookK(npc, h); case 'L': return lookL(npc, h); case 'M': return lookM(npc, h); case 'N': return lookN(npc, h); case 'O': return lookO(npc, h); case 'Q': return lookQ(npc, h); case 'R': return lookR(npc, h); case 'S': return lookS(npc, h); case 'T': return lookT(npc, h); case 'U': return lookU(npc, h); case 'V': return lookV(npc, h); case 'W': return lookW(npc, h); case 'X': return lookX(npc, h); case 'Y': return lookY(npc, h); case 'J': return lookJ(npc, h); case 'Z': return lookZ(npc, h); default: return lookA(npc, h); }
}

/** Build all the clothes of a look on the letter. Everything is in letter-local coordinates. */
export function dress(fit: Fit, look: Look, realFit: Fit): Dressed {
  const wear = new THREE.Group(); wear.scale.setScalar(DESIGN_K);
  if (look.legs) wear.add(garment(fit, FEET, look.legs.y1 ?? -0.26, look.legs.c, look.legs.kind ?? 'plain', look.legs.c2 ?? 0xffffff, 0.03, look.legs.rep ?? [2, 2]));
  if (look.skirt) { const s = look.skirt; wear.add(skirt(fit, s.waist ?? -0.28, s.hem ?? -0.76, s.c, s.kind ?? 'plain', s.c2 ?? 0xffffff, s.flare ?? 0.2, s.folds ?? 10, s.trim)); }
  if (look.top) { const t = look.top; wear.add(garment(fit, t.y0 ?? -0.3, 0.18, t.c, t.kind ?? 'plain', t.c2 ?? 0xffffff, t.thick ?? 0.045, t.rep ?? [3, 1.5])); }
  if (look.coat) { const c = look.coat; wear.add(garment(fit, c.y0, c.y1 ?? 0.18, c.c, c.kind ?? 'plain', c.c2 ?? 0xffffff, c.thick ?? 0.075, [2, 2], c.flare ?? 0)); }
  { const sh = look.shoes ?? { kind: 'bare' as ShoeKind, c: 0xf0d8c0 };
    const leg = look.legs ? { c: look.legs.c, kind: look.legs.kind, c2: look.legs.c2 } : (look.skirt && (look.skirt.hem ?? -0.76) > -0.7) || !look.skirt ? (look.top && !look.skirt ? { c: look.top.c } : null) : null;
    wear.add(legsAndFeet(fit, { kind: sh.kind, shoe: sh.c, sole: sh.c2, leg })); }
  if (look.belt) { const b = look.belt, y = b.y ?? -0.3; wear.add(band(fit, y, b.h ?? 0.06, b.c, 0.085)); if (b.buckle !== undefined) wear.add(frontPlate(fit, y, 0, 0.11, 0.09, b.buckle)); }
  if (look.collar) wear.add(collar(fit, look.collar.y ?? 0.2, look.collar.kind, look.collar.c, look.collar.c2));
  if (look.cape) wear.add(cape(fit, look.cape.c, look.cape));
  for (const e of look.extras ?? []) e(fit, wear);
  const a = arms(fit, look.arms ?? {});
  wear.add(a.group);
  if (look.hat) wear.add(hat(fit, look.hat.kind, look.hat.c, look.hat.c2, look.hat.c3));
  if (look.prop) { const p = prop(look.prop.kind, look.prop.c, look.prop.c2); p.position.copy(a.handR); wear.add(p); }
  const faceGroup = face(realFit, look.face ?? {});
  return { wear, faceGroup, handR: a.handR, look };
}


// ------------------------------------------------------------------ the people who fight you (made of letters too)
export interface EnemySpec { char: string; color: number; look: Look; scale?: number }
const eyePatch = (f: Fit, g: THREE.Group) => { void f; void g; };
export function enemyLookFor(type: string): EnemySpec | null {
  switch (type) {
    case 'thief': return { char: 'B', color: 0x6b5a45, look: { top: { c: 0x4a3a2c, kind: 'weave', c2: 0x6a5a44, y0: -0.4, thick: 0.05 }, legs: { c: 0x3a2c20, kind: 'plain' }, shoes: { kind: 'wraps', c: 0x5a4a38, c2: 0x2a1a10 }, belt: { c: 0x2a1a10, buckle: 0x8a6a3a, y: -0.3 }, hat: { kind: 'hood', c: 0x3a2c20 }, collar: { kind: 'scarf', c: 0x6a2a2a, c2: 0x2a1a10, y: 0.2 }, arms: { sleeve: 'long', color: 0x4a3a2c, cuff: 0x2a1a10, hand: 'hold' }, prop: { kind: 'dagger' }, face: { mood: 'grumpy' }, extras: [(f, g) => { const s = slab(f, -0.2, 0.1); const bag = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), cm(0xb98a55)); bag.position.set(s.minX - 0.15, -0.2, -0.1); bag.scale.set(1, 1.2, 0.9); g.add(bag); }] } };
    case 'banditking': return { char: 'B', color: 0xc98a2e, scale: 1.7, look: { top: { c: 0xd9992f, kind: 'plate', c2: 0xf2c25a, y0: -0.4, thick: 0.07 }, legs: { c: 0x7a2a2a, kind: 'plain' }, shoes: { kind: 'boots', c: 0x4a2e18, c2: 0x2a1a10 }, belt: { c: 0x2a1a10, buckle: 0xf2c25a, y: -0.3, h: 0.1 }, hat: { kind: 'horned', c: 0xd9992f, c2: 0xfff3d6 }, cape: { c: 0x7a2a2a, length: 1.1, clasp: 0xf2c25a, fur: 0xe8d8b8 }, arms: { sleeve: 'long', color: 0x7a2a2a, cuff: 0xd9992f, bracer: 0xd9992f, hand: 'hold' }, prop: { kind: 'club' }, face: { mood: 'grumpy', moustache: 1.6 }, collar: { kind: 'fur', c: 0xe8d8b8, c2: 0x6a4a2a, y: 0.2 }, extras: [(f, g) => { g.add(garment(f, -0.5, 0.1, 0xd9992f, 'plate', 0xf2c25a, 0.1, [1, 1])); }] } };
    case 'bandit': return { char: 'C', color: 0x7a6a55, look: { top: { c: 0x8a6a45, kind: 'leather', c2: 0x4a3018, y0: -0.4, thick: 0.05 }, legs: { c: 0x5a4a38, kind: 'plain' }, shoes: { kind: 'sandals', c: 0x6a4a2a, c2: 0x2a1a10 }, belt: { c: 0x3a2410, buckle: 0x9a7a4a, y: -0.3 }, hat: { kind: 'headband', c: 0xb02a2a, c2: 0x2a1a10 }, arms: { sleeve: 'short', color: 0x8a6a45, cuff: null, bracer: 0x3a2410, hand: 'hold' }, prop: { kind: 'club' }, face: { mood: 'grumpy' }, collar: { kind: 'scarf', c: 0xb02a2a, c2: 0x2a1a10, y: 0.2 } } };
    case 'gladiator': return { char: 'C', color: 0xaab2c2, look: { top: { c: 0x8a5a30, kind: 'leather', c2: 0x4a2e18, y0: -0.4, thick: 0.065 }, skirt: { c: 0x7a3a2a, kind: 'leather', c2: 0x4a2010, waist: -0.3, hem: -0.62, flare: 0.1, trim: 0xb08a3a, folds: 14 }, shoes: { kind: 'sandals', c: 0x6a4a2a, c2: 0x2a1a10 }, belt: { c: 0x3a2410, buckle: 0xb08a3a, y: -0.3, h: 0.1 }, hat: { kind: 'gladiator', c: 0xaab2c2, c2: 0x2b2118, c3: 0xb02a2a }, arms: { sleeve: 'none', bracer: 0x9aa3b0, hand: 'hold' }, prop: { kind: 'sword' }, face: { mood: 'grumpy' }, extras: [(f, g) => { const s = slab(f, -0.1, 0.1); const sp = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), cm(0x9aa3b0)); sp.position.set(-s.maxX - 0.05, 0.0, 0); sp.scale.set(1, 0.7, 1); g.add(sp); }] } };
    case 'crassus': return { char: 'C', color: 0xe2b23a, scale: 1.7, look: { top: { c: 0xe8c040, kind: 'plate', c2: 0xfff0a0, y0: -0.4, thick: 0.07 }, skirt: { c: 0xb02a2a, kind: 'plain', waist: -0.3, hem: -0.66, flare: 0.14, trim: 0xe8c040, folds: 14 }, shoes: { kind: 'sandals', c: 0xe2b23a, c2: 0x6a4a2a }, belt: { c: 0xb02a2a, buckle: 0xfff0a0, y: -0.3, h: 0.1 }, hat: { kind: 'romanHelm', c: 0xe8c040, c2: 0xb02a2a }, cape: { c: 0xb02a2a, length: 1.15, lining: 0xe8c040, clasp: 0xfff0a0 }, arms: { sleeve: 'none', bracer: 0xe8c040, hand: 'hold' }, prop: { kind: 'sword' }, face: { mood: 'stern' } } };
    case 'pirate': return { char: 'E', color: 0x6b5a45, look: { top: { c: 0xf4ead8, kind: 'hoops', c2: 0x2a3f6a, y0: -0.35, thick: 0.05 }, legs: { c: 0x3a3a46, kind: 'plain' }, shoes: { kind: 'boots', c: 0x4a2e18, c2: 0x2a1a10 }, belt: { c: 0xb02a2a, buckle: 0xe2b23a, y: -0.32, h: 0.14 }, hat: { kind: 'bandana', c: 0xb02a2a, c2: 0x2a1a10 }, arms: { sleeve: 'long', color: 0xf4ead8, kind: 'hoops', c2: 0x2a3f6a, cuff: 0x4a2e18, hand: 'hold' }, prop: { kind: 'sword' }, face: { mood: 'grumpy', moustache: 1.3 }, extras: [(f, g) => { void f; const e = new THREE.Mesh(new THREE.CircleGeometry(0.1, 10), new THREE.MeshBasicMaterial({ color: 0x14141a })); e.position.set(0.18, 0.4, 0.43); g.add(e); const st = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.025, 0.02), cm(0x14141a)); st.position.set(0.0, 0.46, 0.4); st.rotation.z = 0.3; g.add(st); }] } };
    case 'piratecaptain': return { char: 'E', color: 0x2a2a34, scale: 1.7, look: { top: { c: 0xf4ead8, y0: -0.35, thick: 0.045 }, coat: { c: 0x8a1f1f, kind: 'plain', y0: -0.72, y1: 0.16, thick: 0.095, flare: 0.1 }, legs: { c: 0x2a2a34, kind: 'plain' }, shoes: { kind: 'boots', c: 0x2a1a10, c2: 0x0a0a0a }, belt: { c: 0x1a1008, buckle: 0xe2b23a, y: -0.34, h: 0.1 }, hat: { kind: 'tricorn', c: 0x1a1a22, c2: 0xe2b23a, c3: 0xffffff }, collar: { kind: 'collar', c: 0xf4ead8, y: 0.2 }, cape: { c: 0x1a1a22, length: 0.95, clasp: 0xe2b23a }, arms: { sleeve: 'long', color: 0x8a1f1f, cuff: 0xe2b23a, hand: 'hold' }, prop: { kind: 'sword' }, face: { mood: 'grumpy', moustache: 1.8 }, extras: [buttons(0xe2b23a, 5, 0.12, -0.5)] } };
    case 'blackbeard': return { char: 'P', color: 0x14141a, scale: 1.9, look: { top: { c: 0xf4ead8, y0: -0.35, thick: 0.045 }, coat: { c: 0x1a1a22, kind: 'plain', y0: -0.72, y1: 0.16, thick: 0.095, flare: 0.1 }, legs: { c: 0x2a2a34, kind: 'plain' }, shoes: { kind: 'boots', c: 0x2a1a10, c2: 0x0a0a0a }, belt: { c: 0x1a1008, buckle: 0xe2b23a, y: -0.34, h: 0.1 }, hat: { kind: 'tricorn', c: 0x1a1a22, c2: 0xe2b23a, c3: 0xffffff }, collar: { kind: 'collar', c: 0xf4ead8, y: 0.2 }, cape: { c: 0x1a1a22, length: 0.95, clasp: 0xe2b23a }, arms: { sleeve: 'long', color: 0x8a1f1f, cuff: 0xe2b23a, hand: 'hold' }, prop: { kind: 'sword' }, face: { mood: 'grumpy', moustache: 3 }, extras: [buttons(0xe2b23a, 5, 0.12, -0.5)] } };
    case 'outlaw': return { char: 'F', color: 0x7a6a50, look: { top: { c: 0xa87a3a, kind: 'plaid', c2: 0x4a2e18, y0: -0.3, thick: 0.045 }, coat: { c: 0x3a2a1c, kind: 'leather', c2: 0x1a1008, y0: -0.4, y1: 0.12, thick: 0.065 }, legs: { c: 0x4a4a52, kind: 'denim', c2: 0x8a8a96 }, shoes: { kind: 'cowboy', c: 0x4a2e18, c2: 0x1a1008 }, belt: { c: 0x2a1a10, buckle: 0xcfd5e2, y: -0.3, h: 0.08 }, hat: { kind: 'cowboy', c: 0x6a4a2a, c2: 0x2a1a10 }, collar: { kind: 'scarf', c: 0xb02a2a, c2: 0xffffff, y: 0.2 }, arms: { sleeve: 'long', color: 0xa87a3a, kind: 'plaid', c2: 0x4a2e18, cuff: null, hand: 'hold' }, prop: { kind: 'pistol' }, face: { mood: 'grumpy' }, extras: [holster] } };
    case 'yeticub': return { char: 'Y', color: 0xe8f0f8, scale: 1.0, look: { top: { c: 0xe8f0f8, kind: 'plain', y0: -0.4, thick: 0.14 }, legs: { c: 0xd0dce8, kind: 'plain' }, shoes: { kind: 'boots', c: 0x8a9ab8, c2: 0x4a5a78 }, belt: { c: 0x8a9ab8, buckle: 0x8ad8ff, y: -0.3, h: 0.1 }, hat: { kind: 'hood', c: 0xd0dce8 }, arms: { sleeve: 'long', color: 0xe8f0f8, cuff: 0xd0dce8, hand: 'hold' }, prop: { kind: 'hammer' }, face: { mood: 'grumpy', eyeColor: 0x4a9aff }, extras: [] } };
    case 'yetiwarrior': return { char: 'Y', color: 0xc8d8e8, scale: 1.25, look: { top: { c: 0xc8d8e8, kind: 'plate', c2: 0x6a8aa8, y0: -0.4, thick: 0.14 }, legs: { c: 0xa8bcd0, kind: 'plain' }, shoes: { kind: 'boots', c: 0x6a8aa8, c2: 0x2a3a58 }, belt: { c: 0x6a8aa8, buckle: 0x8ad8ff, y: -0.3, h: 0.1 }, hat: { kind: 'horned', c: 0xe8f0f8 }, cape: { c: 0x6a8aa8, length: 0.9, clasp: 0x8ad8ff }, arms: { sleeve: 'long', color: 0xc8d8e8, cuff: 0x6a8aa8, bracer: 0x8ad8ff, hand: 'hold' }, prop: { kind: 'hammer' }, face: { mood: 'grumpy', eyeColor: 0x4a9aff }, extras: [] } };
    case 'yarok': return { char: 'Y', color: 0xdcecff, scale: 2.2, look: { top: { c: 0xdcecff, kind: 'plate', c2: 0x4a8ad8, y0: -0.4, thick: 0.16 }, legs: { c: 0xb8d0e8, kind: 'plain' }, shoes: { kind: 'boots', c: 0x4a8ad8, c2: 0x1a2a58 }, belt: { c: 0x4a8ad8, buckle: 0xf0c030, y: -0.34, h: 0.12 }, hat: { kind: 'horned', c: 0x8ad8ff }, cape: { c: 0x2a4a8a, length: 1.3, lining: 0xdcecff, clasp: 0xf0c030 }, arms: { sleeve: 'long', color: 0xdcecff, cuff: 0x4a8ad8, bracer: 0x4a8ad8, hand: 'hold' }, prop: { kind: 'hammer' }, face: { mood: 'grumpy', moustache: 2.6, eyeColor: 0x4a9aff }, extras: [] } };
    case 'xenodrone': return { char: 'X', color: 0x3ac86a, scale: 1.0, look: { top: { c: 0x3ac86a, kind: 'plate', c2: 0x1a4a3a, y0: -0.4, thick: 0.08 }, legs: { c: 0x1a4a3a, kind: 'plain' }, shoes: { kind: 'boots', c: 0x0a2a20, c2: 0x000000 }, belt: { c: 0x1a4a3a, buckle: 0x4af8c0, y: -0.3, h: 0.1 }, hat: { kind: 'hood', c: 0x2a8a5a }, arms: { sleeve: 'long', color: 0x3ac86a, cuff: 0x1a4a3a, hand: 'hold' }, prop: { kind: 'spear' }, face: { mood: 'grumpy', eyeColor: 0xff4a8a }, extras: [] } };
    case 'xenoguard': return { char: 'X', color: 0x6a4ac8, scale: 1.2, look: { top: { c: 0x6a4ac8, kind: 'plate', c2: 0x4af8c0, y0: -0.4, thick: 0.1 }, legs: { c: 0x3a2a7a, kind: 'plain' }, shoes: { kind: 'boots', c: 0x2a1a5a, c2: 0x000000 }, belt: { c: 0x3a2a7a, buckle: 0x4af8c0, y: -0.3, h: 0.1 }, hat: { kind: 'romanHelm', c: 0x6a4ac8, c2: 0x4af8c0 }, arms: { sleeve: 'long', color: 0x6a4ac8, cuff: 0x3a2a7a, bracer: 0x4af8c0, hand: 'hold' }, prop: { kind: 'hammer' }, face: { mood: 'grumpy', eyeColor: 0x4af8c0 }, extras: [] } };
    case 'xarg': return { char: 'X', color: 0x2a6a4a, scale: 2.0, look: { top: { c: 0x2a6a4a, kind: 'plate', c2: 0xf86ad8, y0: -0.4, thick: 0.1 }, legs: { c: 0x1a3a2a, kind: 'plain' }, shoes: { kind: 'boots', c: 0x0a2a20, c2: 0x000000 }, belt: { c: 0xf86ad8, buckle: 0x4af8c0, y: -0.34, h: 0.12 }, hat: { kind: 'crown', c: 0xf86ad8 }, cape: { c: 0x1a0a3a, length: 1.3, lining: 0x4af8c0, clasp: 0xf86ad8 }, arms: { sleeve: 'long', color: 0x2a6a4a, cuff: 0xf86ad8, bracer: 0xf86ad8, hand: 'hold' }, prop: { kind: 'hammer' }, face: { mood: 'grumpy', moustache: 2.4, eyeColor: 0xff4a8a }, extras: [] } };
    case 'darkapprentice': return { char: 'W', color: 0x4a2a7a, scale: 1.0, look: { top: { c: 0x4a2a7a, kind: 'plain', y0: -0.5, thick: 0.09 }, legs: { c: 0x2a1a4a, kind: 'plain' }, shoes: { kind: 'boots', c: 0x1a1030, c2: 0x000000 }, belt: { c: 0x8a5ae0, buckle: 0xc080ff, y: -0.3, h: 0.1 }, hat: { kind: 'hood', c: 0x3a1a6a }, arms: { sleeve: 'long', color: 0x4a2a7a, cuff: 0x8a5ae0, hand: 'hold' }, prop: { kind: 'staff' }, face: { mood: 'grumpy', eyeColor: 0xc080ff }, extras: [] } };
    case 'warlock': return { char: 'W', color: 0x2a2a5a, scale: 1.15, look: { top: { c: 0x2a2a5a, kind: 'plate', c2: 0x8a5ae0, y0: -0.4, thick: 0.08 }, legs: { c: 0x1a1a3a, kind: 'plain' }, shoes: { kind: 'boots', c: 0x1a1a30, c2: 0x000000 }, belt: { c: 0x8a5ae0, buckle: 0xf0c030, y: -0.3, h: 0.1 }, hat: { kind: 'tophat', c: 0x2a2a5a }, cape: { c: 0x4a1a7a, length: 1.0, lining: 0x8a5ae0, clasp: 0xf0c030 }, arms: { sleeve: 'long', color: 0x2a2a5a, cuff: 0x8a5ae0, bracer: 0x8a5ae0, hand: 'hold' }, prop: { kind: 'staff' }, face: { mood: 'grumpy', moustache: 1.8, eyeColor: 0xff4a8a }, extras: [] } };
    case 'wyndrel': return { char: 'W', color: 0x3a1a6a, scale: 2.0, look: { top: { c: 0x3a1a6a, kind: 'plate', c2: 0xc080ff, y0: -0.4, thick: 0.1 }, legs: { c: 0x1a1030, kind: 'plain' }, shoes: { kind: 'boots', c: 0x1a1030, c2: 0x000000 }, belt: { c: 0xc080ff, buckle: 0xf0c030, y: -0.34, h: 0.12 }, hat: { kind: 'tophat', c: 0x2a0a5a }, cape: { c: 0x1a0a3a, length: 1.3, lining: 0xc080ff, clasp: 0xf0c030 }, arms: { sleeve: 'long', color: 0x3a1a6a, cuff: 0xc080ff, bracer: 0xc080ff, hand: 'hold' }, prop: { kind: 'staff' }, face: { mood: 'grumpy', moustache: 2.6, eyeColor: 0xff4a8a }, extras: [] } };
    case 'vikingraider': return { char: 'V', color: 0xb83a3a, scale: 1.05, look: { top: { c: 0x8a6a4a, kind: 'plate', c2: 0xb83a3a, y0: -0.4, thick: 0.08 }, legs: { c: 0x4a3a2a, kind: 'plain' }, shoes: { kind: 'boots', c: 0x2a1a10, c2: 0x000000 }, belt: { c: 0x3a2410, buckle: 0xc8c8d0, y: -0.3, h: 0.1 }, hat: { kind: 'horned', c: 0x8a8a92 }, arms: { sleeve: 'long', color: 0xb83a3a, cuff: 0x4a3a2a, hand: 'hold' }, prop: { kind: 'spear' }, face: { mood: 'grumpy', moustache: 2.0, eyeColor: 0x4a8ac8 }, extras: [] } };
    case 'berserker': return { char: 'V', color: 0x6a4a3a, scale: 1.2, look: { top: { c: 0x6a4a3a, kind: 'plate', c2: 0xe8dcc0, y0: -0.4, thick: 0.1 }, legs: { c: 0x4a3a2a, kind: 'plain' }, shoes: { kind: 'boots', c: 0x3a2a1a, c2: 0x000000 }, belt: { c: 0x3a2410, buckle: 0xe8dcc0, y: -0.3, h: 0.1 }, hat: { kind: 'horned', c: 0xe8dcc0 }, cape: { c: 0x8a8a92, length: 0.9, clasp: 0xe8dcc0 }, arms: { sleeve: 'long', color: 0x6a4a3a, cuff: 0xe8dcc0, bracer: 0x8a8a92, hand: 'hold' }, prop: { kind: 'hammer' }, face: { mood: 'grumpy', moustache: 2.4, eyeColor: 0xc83a3a }, extras: [] } };
    case 'valdor': return { char: 'V', color: 0x2a4a8a, scale: 2.0, look: { top: { c: 0x2a4a8a, kind: 'plate', c2: 0xf0c030, y0: -0.4, thick: 0.1 }, legs: { c: 0x3a2a1a, kind: 'plain' }, shoes: { kind: 'boots', c: 0x2a1a10, c2: 0x000000 }, belt: { c: 0xf0c030, buckle: 0x8ad8ff, y: -0.34, h: 0.12 }, hat: { kind: 'horned', c: 0xf0c030 }, cape: { c: 0x8a1a1a, length: 1.2, lining: 0xe8dcc0, clasp: 0x8ad8ff }, arms: { sleeve: 'long', color: 0x2a4a8a, cuff: 0xf0c030, bracer: 0xf0c030, hand: 'hold' }, prop: { kind: 'hammer' }, face: { mood: 'grumpy', moustache: 2.6, eyeColor: 0x8ad8ff }, extras: [] } };
    case 'tunnelgoblin': return { char: 'U', color: 0x6a8a3a, scale: 1.0, look: { top: { c: 0x6a8a3a, kind: 'plate', c2: 0x4a3a2a, y0: -0.4, thick: 0.08 }, legs: { c: 0x4a3a2a, kind: 'plain' }, shoes: { kind: 'boots', c: 0x2a1a10, c2: 0x000000 }, belt: { c: 0x3a2410, buckle: 0xf0c030, y: -0.3, h: 0.1 }, hat: { kind: 'hood', c: 0x4a3a2a }, arms: { sleeve: 'long', color: 0x6a8a3a, cuff: 0x4a3a2a, hand: 'hold' }, prop: { kind: 'spear' }, face: { mood: 'grumpy', eyeColor: 0xf8d030 }, extras: [] } };
    case 'rockgolem': return { char: 'U', color: 0x8a8a92, scale: 1.25, look: { top: { c: 0x8a8a92, kind: 'plate', c2: 0x5a5a62, y0: -0.4, thick: 0.1 }, legs: { c: 0x6a6a72, kind: 'plain' }, shoes: { kind: 'boots', c: 0x5a5a62, c2: 0x2a2a32 }, belt: { c: 0x5a5a62, buckle: 0x6ae8f8, y: -0.3, h: 0.1 }, hat: { kind: 'romanHelm', c: 0x7a7a82, c2: 0x6ae8f8 }, arms: { sleeve: 'long', color: 0x8a8a92, cuff: 0x5a5a62, bracer: 0x6ae8f8, hand: 'hold' }, prop: { kind: 'hammer' }, face: { mood: 'grumpy', eyeColor: 0x6ae8f8 }, extras: [] } };
    case 'ulgor': return { char: 'U', color: 0x5a4a3a, scale: 2.0, look: { top: { c: 0x5a4a3a, kind: 'plate', c2: 0xf0c030, y0: -0.4, thick: 0.1 }, legs: { c: 0x3a3028, kind: 'plain' }, shoes: { kind: 'boots', c: 0x2a2018, c2: 0x000000 }, belt: { c: 0xf0c030, buckle: 0x6ae8f8, y: -0.34, h: 0.12 }, hat: { kind: 'crown', c: 0x6ae8f8 }, cape: { c: 0x3a2a4a, length: 1.2, lining: 0xf0c030, clasp: 0x6ae8f8 }, arms: { sleeve: 'long', color: 0x5a4a3a, cuff: 0xf0c030, bracer: 0xf0c030, hand: 'hold' }, prop: { kind: 'hammer' }, face: { mood: 'grumpy', moustache: 2.4, eyeColor: 0x6ae8f8 }, extras: [] } };
    case 'windupsoldier': return { char: 'T', color: 0xe84a4a, scale: 1.05, look: { top: { c: 0xe84a4a, kind: 'plate', c2: 0xf8d030, y0: -0.4, thick: 0.08 }, legs: { c: 0x2a4aa0, kind: 'plain' }, shoes: { kind: 'boots', c: 0x1a1a20, c2: 0x000000 }, belt: { c: 0xf8d030, buckle: 0xf8d030, y: -0.3, h: 0.1 }, hat: { kind: 'tophat', c: 0x1a1a20 }, arms: { sleeve: 'long', color: 0xe84a4a, cuff: 0xf8d030, hand: 'hold' }, prop: { kind: 'spear' }, face: { mood: 'grumpy', eyeColor: 0xf8d030 }, extras: [] } };
    case 'tincaptain': return { char: 'T', color: 0xb8c0cc, scale: 1.15, look: { top: { c: 0xb8c0cc, kind: 'plate', c2: 0x3a7ae8, y0: -0.4, thick: 0.07 }, legs: { c: 0x8a92a0, kind: 'plain' }, shoes: { kind: 'boots', c: 0x6a7280, c2: 0x2a3240 }, belt: { c: 0x3a7ae8, buckle: 0xf8d030, y: -0.3, h: 0.1 }, hat: { kind: 'romanHelm', c: 0xb8c0cc, c2: 0xe84a4a }, cape: { c: 0x3a7ae8, length: 1.0, clasp: 0xf8d030 }, arms: { sleeve: 'long', color: 0xb8c0cc, cuff: 0x3a7ae8, bracer: 0x3a7ae8, hand: 'hold' }, prop: { kind: 'hammer' }, face: { mood: 'grumpy', eyeColor: 0x3a7ae8 }, extras: [] } };
    case 'tobor': return { char: 'T', color: 0x9a5ae0, scale: 2.0, look: { top: { c: 0x9a5ae0, kind: 'plate', c2: 0xf8d030, y0: -0.4, thick: 0.1 }, legs: { c: 0x3a7ae8, kind: 'plain' }, shoes: { kind: 'boots', c: 0xe84a4a, c2: 0x000000 }, belt: { c: 0xf8d030, buckle: 0xe84a4a, y: -0.34, h: 0.12 }, hat: { kind: 'crown', c: 0xf8d030 }, cape: { c: 0xe84a4a, length: 1.2, lining: 0xf8d030, clasp: 0x3a7ae8 }, arms: { sleeve: 'long', color: 0x9a5ae0, cuff: 0xf8d030, bracer: 0xf8d030, hand: 'hold' }, prop: { kind: 'hammer' }, face: { mood: 'grumpy', moustache: 2.4, eyeColor: 0xf8d030 }, extras: [] } };
    case 'dustraider': return { char: 'S', color: 0xc8a050, scale: 1.05, look: { top: { c: 0xc8a050, kind: 'leather', c2: 0x8a6a30, y0: -0.4, thick: 0.1 }, legs: { c: 0x6a4a2a, kind: 'plain' }, shoes: { kind: 'boots', c: 0x4a3220, c2: 0x2a1a10 }, belt: { c: 0x6a4a2a, buckle: 0xc83a2a, y: -0.3, h: 0.1 }, hat: { kind: 'bandana', c: 0xc83a2a }, arms: { sleeve: 'long', color: 0xc8a050, cuff: 0x8a6a30, hand: 'hold' }, prop: { kind: 'club' }, face: { mood: 'grumpy', eyeColor: 0xffd23a }, extras: [] } };
    case 'thornguard': return { char: 'S', color: 0x6a3a1a, scale: 1.15, look: { top: { c: 0x6a3a1a, kind: 'plate', c2: 0xf0c030, y0: -0.4, thick: 0.07 }, legs: { c: 0x3a2210, kind: 'plain' }, shoes: { kind: 'boots', c: 0x2a1a10, c2: 0x0a0a00 }, belt: { c: 0xf0c030, buckle: 0xc83a2a, y: -0.3, h: 0.1 }, hat: { kind: 'horned', c: 0x6a3a1a, c2: 0xf0e8d0 }, cape: { c: 0xc83a2a, length: 1.0, clasp: 0xf0c030 }, arms: { sleeve: 'long', color: 0x6a3a1a, cuff: 0xf0c030, bracer: 0xf0c030, hand: 'hold' }, prop: { kind: 'spear' }, face: { mood: 'grumpy', eyeColor: 0xffd23a }, extras: [] } };
    case 'sabu': return { char: 'S', color: 0xd88a2a, scale: 2.0, look: { top: { c: 0xd88a2a, kind: 'plate', c2: 0xf0c030, y0: -0.4, thick: 0.1 }, legs: { c: 0x6a3a1a, kind: 'plain' }, shoes: { kind: 'boots', c: 0x2a1a10, c2: 0x000000 }, belt: { c: 0xf0c030, buckle: 0xc83a2a, y: -0.34, h: 0.12 }, hat: { kind: 'feathers', c: 0xc83a2a }, cape: { c: 0xc83a2a, length: 1.2, lining: 0xf0c030, clasp: 0xf0c030 }, arms: { sleeve: 'long', color: 0xd88a2a, cuff: 0xf0c030, bracer: 0xf0c030, hand: 'hold' }, prop: { kind: 'hammer' }, face: { mood: 'grumpy', moustache: 2.4, eyeColor: 0xffd23a }, extras: [] } };
    case 'vinecreeper': return { char: 'R', color: 0x3a8a2a, scale: 1.05, look: { top: { c: 0x3a8a2a, kind: 'leather', c2: 0x2a5a1a, y0: -0.4, thick: 0.1 }, legs: { c: 0x2a5a1a, kind: 'plain' }, shoes: { kind: 'boots', c: 0x4a3220, c2: 0x2a1a10 }, belt: { c: 0x6a4a2a, buckle: 0xf0c030, y: -0.3, h: 0.1 }, hat: { kind: 'hood', c: 0x3a8a2a }, arms: { sleeve: 'long', color: 0x3a8a2a, cuff: 0x2a5a1a, hand: 'hold' }, prop: { kind: 'club' }, face: { mood: 'grumpy', eyeColor: 0xffd23a }, extras: [] } };
    case 'junglestalker': return { char: 'R', color: 0xd88a2a, scale: 1.15, look: { top: { c: 0xd88a2a, kind: 'stripes', c2: 0x1a1a20, y0: -0.4, thick: 0.07 }, legs: { c: 0x1a1a20, kind: 'plain' }, shoes: { kind: 'boots', c: 0x3a2a10, c2: 0x0a0a00 }, belt: { c: 0x1a1a20, buckle: 0xd88a2a, y: -0.3, h: 0.1 }, hat: { kind: 'horned', c: 0xd88a2a, c2: 0x1a1a20 }, arms: { sleeve: 'long', color: 0xd88a2a, cuff: 0x1a1a20, bracer: 0x1a1a20, hand: 'hold' }, prop: { kind: 'spear' }, face: { mood: 'grumpy', eyeColor: 0x7aff8a }, extras: [] } };
    case 'rokko': return { char: 'R', color: 0x3a8a2a, scale: 2.0, look: { top: { c: 0x2a6a2a, kind: 'plate', c2: 0xf0c030, y0: -0.4, thick: 0.1 }, legs: { c: 0x4a3220, kind: 'plain' }, shoes: { kind: 'boots', c: 0x2a1a10, c2: 0x000000 }, belt: { c: 0xf0c030, buckle: 0xd83a3a, y: -0.34, h: 0.12 }, hat: { kind: 'feathers', c: 0xd83a3a }, cape: { c: 0x2fa84a, length: 1.2, lining: 0xf0c030, clasp: 0xd83a3a }, arms: { sleeve: 'long', color: 0x2a6a2a, cuff: 0xf0c030, bracer: 0xf0c030, hand: 'hold' }, prop: { kind: 'hammer' }, face: { mood: 'grumpy', moustache: 2.4, eyeColor: 0xffd23a }, extras: [] } };
    case 'tombmummy': return { char: 'Q', color: 0xe8dcc0, scale: 1.05, look: { top: { c: 0xe8dcc0, kind: 'stripes', c2: 0xc8b890, y0: -0.4, thick: 0.1 }, legs: { c: 0xd8cca8, kind: 'plain' }, shoes: { kind: 'boots', c: 0xc8b890, c2: 0x8a7a58 }, belt: { c: 0xc8b890, buckle: 0xf0c030, y: -0.3, h: 0.1 }, hat: { kind: 'hood', c: 0xe8dcc0 }, arms: { sleeve: 'long', color: 0xe8dcc0, cuff: 0xc8b890, hand: 'hold' }, prop: { kind: 'club' }, face: { mood: 'grumpy', eyeColor: 0x7aff8a }, extras: [] } };
    case 'jackalguard': return { char: 'Q', color: 0x2a2a30, scale: 1.15, look: { top: { c: 0x2a2a30, kind: 'plate', c2: 0xf0c030, y0: -0.4, thick: 0.07 }, legs: { c: 0x1a1a20, kind: 'plain' }, shoes: { kind: 'boots', c: 0x3a2a10, c2: 0x0a0a00 }, belt: { c: 0xf0c030, buckle: 0x2a6ad0, y: -0.3, h: 0.1 }, hat: { kind: 'horned', c: 0x2a2a30, c2: 0xf0c030 }, cape: { c: 0x2a6ad0, length: 1.0, clasp: 0xf0c030 }, arms: { sleeve: 'long', color: 0x2a2a30, cuff: 0xf0c030, bracer: 0xf0c030, hand: 'hold' }, prop: { kind: 'spear' }, face: { mood: 'grumpy', eyeColor: 0xffd23a }, extras: [] } };
    case 'qazar': return { char: 'Q', color: 0xc83a2a, scale: 2.0, look: { top: { c: 0x20a0a0, kind: 'plate', c2: 0xf0c030, y0: -0.4, thick: 0.1 }, legs: { c: 0x8a2a1a, kind: 'plain' }, shoes: { kind: 'boots', c: 0x3a2a10, c2: 0x000000 }, belt: { c: 0xf0c030, buckle: 0x2a6ad0, y: -0.34, h: 0.12 }, hat: { kind: 'crown', c: 0xf0c030 }, cape: { c: 0x2a6ad0, length: 1.2, lining: 0xf0c030, clasp: 0xf0c030 }, arms: { sleeve: 'long', color: 0x20a0a0, cuff: 0xf0c030, bracer: 0xf0c030, hand: 'hold' }, prop: { kind: 'hammer' }, face: { mood: 'grumpy', moustache: 2.4, eyeColor: 0xffd23a }, extras: [] } };
    case 'strawfiend': return { char: 'O', color: 0xe8c458, scale: 1.05, look: { top: { c: 0xc8402a, kind: 'leather', c2: 0xe8c458, y0: -0.4, thick: 0.1 }, legs: { c: 0x6a4a2a, kind: 'plain' }, shoes: { kind: 'boots', c: 0x4a3220, c2: 0x2a1a10 }, belt: { c: 0x6a4a2a, buckle: 0xe8c458, y: -0.3, h: 0.1 }, hat: { kind: 'straw', c: 0xe8c458, c2: 0xc89a30 }, arms: { sleeve: 'long', color: 0xc8402a, cuff: 0xe8c458, hand: 'hold' }, prop: { kind: 'club' }, face: { mood: 'grumpy', eyeColor: 0xff8a2a }, extras: [] } };
    case 'gourdknight': return { char: 'O', color: 0xf08a1a, scale: 1.15, look: { top: { c: 0xf08a1a, kind: 'plate', c2: 0x6a8a3a, y0: -0.4, thick: 0.07 }, legs: { c: 0x6a4a2a, kind: 'plain' }, shoes: { kind: 'boots', c: 0x3a2a10, c2: 0x0a0a00 }, belt: { c: 0x6a8a3a, buckle: 0xf0c030, y: -0.3, h: 0.1 }, hat: { kind: 'kettle', c: 0xf08a1a, c2: 0x6a8a3a }, cape: { c: 0x6a4a2a, length: 1.0, clasp: 0xf0c030 }, arms: { sleeve: 'long', color: 0xf08a1a, cuff: 0x6a8a3a, bracer: 0x6a8a3a, hand: 'hold' }, prop: { kind: 'spear' }, face: { mood: 'grumpy', eyeColor: 0xffd23a }, extras: [] } };
    case 'orrin': return { char: 'O', color: 0x8a6a48, scale: 2.0, look: { top: { c: 0x8a6a48, kind: 'plate', c2: 0xe8c458, y0: -0.4, thick: 0.1 }, legs: { c: 0x5a4028, kind: 'plain' }, shoes: { kind: 'boots', c: 0x3a2a10, c2: 0x000000 }, belt: { c: 0xe8c458, buckle: 0xf0c030, y: -0.34, h: 0.12 }, hat: { kind: 'crown', c: 0xf0c030 }, cape: { c: 0xb8602a, length: 1.2, lining: 0xe8862a, clasp: 0xf0c030 }, arms: { sleeve: 'long', color: 0x8a6a48, cuff: 0xe8c458, bracer: 0xe8c458, hand: 'hold' }, prop: { kind: 'hammer' }, face: { mood: 'grumpy', moustache: 2.4, eyeColor: 0xffd23a }, extras: [] } };
    case 'snowbrute': return { char: 'N', color: 0xdce8f6, scale: 1.05, look: { top: { c: 0xdce8f6, kind: 'leather', c2: 0x8aa0c0, y0: -0.4, thick: 0.1 }, legs: { c: 0x8aa0c0, kind: 'plain' }, shoes: { kind: 'boots', c: 0x6a4a2a, c2: 0x2a1a10 }, belt: { c: 0x6a4a2a, buckle: 0xf4f0e4, y: -0.3, h: 0.1 }, hat: { kind: 'horned', c: 0xdce8f6, c2: 0x8aa0c0 }, arms: { sleeve: 'long', color: 0xdce8f6, cuff: 0x8aa0c0, hand: 'hold' }, prop: { kind: 'club' }, face: { mood: 'grumpy', eyeColor: 0x3a8ad0 }, extras: [] } };
    case 'frostguard': return { char: 'N', color: 0x3a6ab0, scale: 1.15, look: { top: { c: 0x3a6ab0, kind: 'plate', c2: 0xaaf0ff, y0: -0.4, thick: 0.07 }, legs: { c: 0x1a3a6a, kind: 'plain' }, shoes: { kind: 'boots', c: 0x1a2a4a, c2: 0x0a0a1a }, belt: { c: 0xaaf0ff, buckle: 0xf4f0e4, y: -0.3, h: 0.1 }, hat: { kind: 'romanHelm', c: 0x3a6ab0, c2: 0xaaf0ff }, cape: { c: 0x1a3a6a, length: 1.0, clasp: 0xf4f0e4 }, arms: { sleeve: 'long', color: 0x3a6ab0, cuff: 0xaaf0ff, bracer: 0xaaf0ff, hand: 'hold' }, prop: { kind: 'spear' }, face: { mood: 'grumpy', eyeColor: 0xaaf0ff }, extras: [] } };
    case 'norgul': return { char: 'N', color: 0x6ab4e0, scale: 2.0, look: { top: { c: 0x6ab4e0, kind: 'plate', c2: 0xffffff, y0: -0.4, thick: 0.1 }, legs: { c: 0x2a5a9a, kind: 'plain' }, shoes: { kind: 'boots', c: 0x1a3a6a, c2: 0x000000 }, belt: { c: 0xffffff, buckle: 0xaaf0ff, y: -0.34, h: 0.12 }, hat: { kind: 'crown', c: 0xaaf0ff }, cape: { c: 0xdce8f6, length: 1.2, lining: 0x3a8ad0, clasp: 0xaaf0ff }, arms: { sleeve: 'long', color: 0x6ab4e0, cuff: 0xffffff, bracer: 0xffffff, hand: 'hold' }, prop: { kind: 'hammer' }, face: { mood: 'grumpy', moustache: 2.4, eyeColor: 0xaaf0ff }, extras: [] } };
    case 'moonbot': return { char: 'M', color: 0xb8bcc8, look: { top: { c: 0xb8bcc8, kind: 'plate', c2: 0x4ac0ff, y0: -0.4, thick: 0.07 }, legs: { c: 0x7a7e8a, kind: 'plain' }, shoes: { kind: 'boots', c: 0x4a4e5a, c2: 0x2a2e3a }, belt: { c: 0x4ac0ff, buckle: 0xf4f0e4, y: -0.3, h: 0.1 }, hat: { kind: 'romanHelm', c: 0xb8bcc8, c2: 0x4ac0ff }, arms: { sleeve: 'long', color: 0x8a8e9a, cuff: 0x4ac0ff, bracer: 0x4ac0ff, hand: 'hold' }, prop: { kind: 'club' }, face: { mood: 'grumpy', eyeColor: 0x4af0ff }, extras: [] } };
    case 'mechguard': return { char: 'M', color: 0x7a3a3a, scale: 1.15, look: { top: { c: 0x7a3a3a, kind: 'plate', c2: 0xff6a3a, y0: -0.4, thick: 0.08 }, legs: { c: 0x3a2020, kind: 'plain' }, shoes: { kind: 'boots', c: 0x2a1a1a, c2: 0x0a0a0a }, belt: { c: 0xff6a3a, buckle: 0xf4f0e4, y: -0.3, h: 0.1 }, hat: { kind: 'horned', c: 0x7a3a3a, c2: 0xff6a3a }, cape: { c: 0x3a1a1a, length: 1.0, clasp: 0xf4f0e4 }, arms: { sleeve: 'long', color: 0x7a3a3a, cuff: 0xff6a3a, bracer: 0xff6a3a, hand: 'hold' }, prop: { kind: 'sword' }, face: { mood: 'grumpy', eyeColor: 0xff3030 }, extras: [] } };
    case 'mauler': return { char: 'M', color: 0x3a1a1a, scale: 2.0, look: { top: { c: 0x3a1a1a, kind: 'plate', c2: 0xff3030, y0: -0.4, thick: 0.1 }, legs: { c: 0x1a0a0a, kind: 'plain' }, shoes: { kind: 'boots', c: 0x100808, c2: 0x000000 }, belt: { c: 0xff3030, buckle: 0xf0c030, y: -0.34, h: 0.12 }, hat: { kind: 'horned', c: 0x3a1a1a, c2: 0xff3030 }, cape: { c: 0x6a1a1a, length: 1.2, clasp: 0xf0c030 }, arms: { sleeve: 'long', color: 0x3a1a1a, cuff: 0xff3030, bracer: 0xff3030, hand: 'hold' }, prop: { kind: 'hammer' }, face: { mood: 'grumpy', moustache: 2.2, eyeColor: 0xff3030 }, extras: [] } };
    case 'coralguard': return { char: 'L', color: 0xff7a8a, look: { top: { c: 0xff7a8a, kind: 'plate', c2: 0xf4c4cc, y0: -0.4, thick: 0.06 }, skirt: { c: 0xe8f4f8, kind: 'plain', c2: 0x7ad0e0, waist: -0.3, hem: -0.72, flare: 0.16, trim: 0xff7a8a, folds: 14 }, shoes: { kind: 'sandals', c: 0xd8c8a0, c2: 0x8a7a50 }, belt: { c: 0xf4f0e4, buckle: 0xff7a8a, y: -0.3, h: 0.1 }, hat: { kind: 'romanHelm', c: 0xff7a8a, c2: 0xf4f0e4 }, arms: { sleeve: 'short', color: 0xff9aa8, cuff: null, bracer: 0xf4c4cc, hand: 'hold' }, prop: { kind: 'spear' }, face: { mood: 'grumpy' }, extras: [] } };
    case 'shellknight': return { char: 'L', color: 0x6a4a9a, scale: 1.15, look: { top: { c: 0x6a4a9a, kind: 'plate', c2: 0xc08aff, y0: -0.4, thick: 0.07 }, legs: { c: 0x3a2a5a, kind: 'plain' }, shoes: { kind: 'boots', c: 0x2a1a4a, c2: 0x0a0a1a }, belt: { c: 0xc08aff, buckle: 0xf4f0e4, y: -0.3, h: 0.1 }, hat: { kind: 'horned', c: 0x6a4a9a, c2: 0xc08aff }, cape: { c: 0x2a1a5a, length: 1.0, clasp: 0xf4f0e4 }, arms: { sleeve: 'long', color: 0x6a4a9a, cuff: 0xc08aff, bracer: 0xc08aff, hand: 'hold' }, prop: { kind: 'sword' }, face: { mood: 'grumpy', eyeColor: 0x7af0ff }, extras: [] } };
    case 'lorcan': return { char: 'L', color: 0x1a3a5a, scale: 2.0, look: { top: { c: 0x1a3a5a, kind: 'plate', c2: 0x7af0ff, y0: -0.4, thick: 0.09 }, legs: { c: 0x0a1a2a, kind: 'plain' }, shoes: { kind: 'boots', c: 0x0a1a1a, c2: 0x000000 }, belt: { c: 0x7af0ff, buckle: 0xf0c030, y: -0.34, h: 0.12 }, hat: { kind: 'crown', c: 0x7af0ff }, cape: { c: 0x1a5a6a, length: 1.2, clasp: 0xf0c030 }, arms: { sleeve: 'long', color: 0x1a3a5a, cuff: 0x7af0ff, bracer: 0x7af0ff, hand: 'hold' }, prop: { kind: 'hammer' }, face: { mood: 'grumpy', moustache: 2.2, eyeColor: 0x7af0ff }, extras: [] } };
    case 'footman': return { char: 'K', color: 0x8a8a96, look: { top: { c: 0x8a8a96, kind: 'plate', c2: 0xc8c8d8, y0: -0.4, thick: 0.06 }, legs: { c: 0x4a4a52, kind: 'plain' }, shoes: { kind: 'boots', c: 0x4a2e18, c2: 0x2a1a10 }, belt: { c: 0x3a2410, buckle: 0xd8b030, y: -0.3, h: 0.1 }, hat: { kind: 'romanHelm', c: 0x8a8a96, c2: 0xd03a3a }, arms: { sleeve: 'long', color: 0x6a6a76, cuff: 0xc8c8d8, bracer: 0xc8c8d8, hand: 'hold' }, prop: { kind: 'sword' }, face: { mood: 'grumpy' }, extras: [] } };
    case 'blackknight': return { char: 'K', color: 0x2a2a34, scale: 1.15, look: { top: { c: 0x2a2a34, kind: 'plate', c2: 0x6a3fb0, y0: -0.4, thick: 0.07 }, legs: { c: 0x1a1a22, kind: 'plain' }, shoes: { kind: 'boots', c: 0x1a1a1a, c2: 0x0a0a0a }, belt: { c: 0x6a3fb0, buckle: 0xc8c8d8, y: -0.3, h: 0.1 }, hat: { kind: 'horned', c: 0x2a2a34, c2: 0x6a3fb0 }, cape: { c: 0x3a1a5a, length: 1.0, clasp: 0xc8c8d8 }, arms: { sleeve: 'long', color: 0x2a2a34, cuff: 0x6a3fb0, bracer: 0x6a3fb0, hand: 'hold' }, prop: { kind: 'sword' }, face: { mood: 'grumpy', eyeColor: 0xe8a0ff }, extras: [] } };
    case 'kragor': return { char: 'K', color: 0x1a1a22, scale: 2.0, look: { top: { c: 0x1a1a22, kind: 'plate', c2: 0xb02ad0, y0: -0.4, thick: 0.09 }, legs: { c: 0x101018, kind: 'plain' }, shoes: { kind: 'boots', c: 0x101010, c2: 0x000000 }, belt: { c: 0xb02ad0, buckle: 0xf0c030, y: -0.34, h: 0.12 }, hat: { kind: 'horned', c: 0x1a1a22, c2: 0xb02ad0 }, cape: { c: 0x4a1a6a, length: 1.2, clasp: 0xf0c030 }, arms: { sleeve: 'long', color: 0x1a1a22, cuff: 0xb02ad0, bracer: 0xb02ad0, hand: 'hold' }, prop: { kind: 'hammer' }, face: { mood: 'grumpy', moustache: 2.2, eyeColor: 0xe8a0ff }, extras: [] } };
    case 'islander': return { char: 'H', color: 0x2fa05a, look: { top: { c: 0xc9854a, kind: 'plain', y0: -0.4, thick: 0.04 }, skirt: { c: 0x4a9a3a, kind: 'plain', c2: 0x8ac04a, waist: -0.3, hem: -0.72, flare: 0.18, trim: 0xe8452c, folds: 14 }, shoes: { kind: 'sandals', c: 0x8a6a3a, c2: 0x3a2410 }, belt: { c: 0xe8452c, buckle: 0xf2c25a, y: -0.3, h: 0.1 }, hat: { kind: 'feathers', c: 0xe8452c, c2: 0xe8c040 }, arms: { sleeve: 'short', color: 0xc9854a, cuff: null, hand: 'hold' }, prop: { kind: 'club' }, face: { mood: 'grumpy' }, extras: [] } };
    case 'firedancer': return { char: 'H', color: 0xe8541c, scale: 1.15, look: { top: { c: 0xe8541c, kind: 'plain', y0: -0.4, thick: 0.05 }, skirt: { c: 0xb02a1a, kind: 'plain', c2: 0xffb02a, waist: -0.3, hem: -0.76, flare: 0.2, trim: 0xffd23a, folds: 14 }, shoes: { kind: 'sandals', c: 0x3a2410, c2: 0x1a1008 }, belt: { c: 0xffd23a, buckle: 0xffffff, y: -0.3, h: 0.1 }, hat: { kind: 'feathers', c: 0xff8a2a, c2: 0xffd23a }, arms: { sleeve: 'short', color: 0xe8541c, cuff: null, hand: 'hold' }, prop: { kind: 'staff' }, face: { mood: 'grumpy', eyeColor: 0xffe27a }, extras: [] } };
    case 'hakoa': return { char: 'H', color: 0x3a2a30, scale: 2.0, look: { top: { c: 0x2a2228, kind: 'plate', c2: 0xff6a1a, y0: -0.4, thick: 0.09 }, skirt: { c: 0x1a1418, kind: 'plain', c2: 0xff8a2a, waist: -0.3, hem: -0.8, flare: 0.2, trim: 0xff8a2a, folds: 14 }, shoes: { kind: 'sandals', c: 0x2a1a10, c2: 0x0a0a0a }, belt: { c: 0xff6a1a, buckle: 0xffd23a, y: -0.34, h: 0.12 }, hat: { kind: 'horned', c: 0x2a2228, c2: 0xff6a1a }, cape: { c: 0xb02a1a, length: 1.2, clasp: 0xffd23a }, arms: { sleeve: 'long', color: 0x2a2228, cuff: 0xff6a1a, hand: 'hold' }, prop: { kind: 'hammer' }, face: { mood: 'grumpy', moustache: 2.4, eyeColor: 0xffe27a }, extras: [] } };
    case 'samurai': return { char: 'J', color: 0x8a2a2a, look: { top: { c: 0x8a2a2a, kind: 'plate', c2: 0x2a2f4a, y0: -0.4, thick: 0.06 }, skirt: { c: 0x2a2f4a, kind: 'plain', c2: 0xf4ead8, waist: -0.3, hem: -0.7, flare: 0.14, trim: 0xc9a040, folds: 12 }, shoes: { kind: 'sandals', c: 0x3a2410, c2: 0x1a1008 }, belt: { c: 0x1a1008, buckle: 0xc9a040, y: -0.3, h: 0.1 }, hat: { kind: 'horned', c: 0x2a2f4a, c2: 0xc9a040 }, arms: { sleeve: 'long', color: 0x8a2a2a, cuff: 0x2a2f4a, hand: 'hold' }, prop: { kind: 'sword' }, face: { mood: 'grumpy' }, extras: [] } };
    case 'ronin': return { char: 'J', color: 0x3a3a46, scale: 1.15, look: { top: { c: 0x3a3a46, kind: 'plain', y0: -0.4, thick: 0.06 }, skirt: { c: 0x22222a, kind: 'plain', waist: -0.3, hem: -0.72, flare: 0.16, folds: 12 }, shoes: { kind: 'sandals', c: 0x2a1a10, c2: 0x0a0a0a }, belt: { c: 0x8a1f1f, buckle: 0xc9a040, y: -0.3, h: 0.12 }, hat: { kind: 'straw', c: 0x6a5a3a, c2: 0x3a2e1c }, arms: { sleeve: 'long', color: 0x3a3a46, cuff: 0x22222a, hand: 'hold' }, prop: { kind: 'sword' }, face: { mood: 'grumpy', eyeColor: 0xe8e0c8 }, extras: [] } };
    case 'ninja': return { char: 'J', color: 0x1c1c24, look: { top: { c: 0x1c1c24, kind: 'plain', y0: -0.4, thick: 0.045 }, legs: { c: 0x1c1c24, kind: 'plain' }, shoes: { kind: 'wraps', c: 0x2a2a34, c2: 0x0a0a0a }, belt: { c: 0xb02a2a, buckle: 0x9a9a9a, y: -0.3, h: 0.08 }, hat: { kind: 'headband', c: 0x1c1c24, c2: 0xb02a2a }, arms: { sleeve: 'long', color: 0x1c1c24, cuff: 0x2a2a34, hand: 'hold' }, prop: { kind: 'sword' }, face: { mood: 'grumpy', eyeColor: 0xff6a50 }, extras: [] } };
    case 'shogun': return { char: 'J', color: 0x8a1f1f, scale: 1.9, look: { top: { c: 0xc9a040, kind: 'plate', c2: 0x8a1f1f, y0: -0.4, thick: 0.08 }, skirt: { c: 0x8a1f1f, kind: 'plain', c2: 0xc9a040, waist: -0.3, hem: -0.78, flare: 0.18, trim: 0xc9a040, folds: 14 }, shoes: { kind: 'sandals', c: 0x3a2410, c2: 0x1a1008 }, belt: { c: 0x1a1008, buckle: 0xf2c25a, y: -0.34, h: 0.12 }, hat: { kind: 'horned', c: 0xc9a040, c2: 0x8a1f1f }, cape: { c: 0x8a1f1f, length: 1.2, clasp: 0xf2c25a }, arms: { sleeve: 'long', color: 0xc9a040, cuff: 0x8a1f1f, hand: 'hold' }, prop: { kind: 'sword' }, face: { mood: 'grumpy', moustache: 2.4 }, extras: [] } };
    case 'trooper': return { char: 'I', color: 0x6e7a66, look: { top: { c: 0x6e7a66, kind: 'plain', y0: -0.3, thick: 0.05 }, coat: { c: 0x5e6a58, kind: 'plain', y0: -0.55, y1: 0.14, thick: 0.075, flare: 0.04 }, legs: { c: 0x4e5648, kind: 'plain' }, shoes: { kind: 'boots', c: 0x2a1a10, c2: 0x0a0a0a }, belt: { c: 0x2a1a10, buckle: 0x9a9a9a, y: -0.3, h: 0.08 }, hat: { kind: 'kettle', c: 0x6a7068, c2: 0x3a4038 }, arms: { sleeve: 'long', color: 0x6e7a66, cuff: 0x4e5648, hand: 'hold' }, prop: { kind: 'club' }, face: { mood: 'grumpy' }, extras: [buttons(0x9a9a9a, 4, 0.1, -0.2)] } };
    case 'shocktrooper': return { char: 'I', color: 0x4a5246, scale: 1.15, look: { top: { c: 0x5a6454, kind: 'plain', y0: -0.3, thick: 0.05 }, coat: { c: 0x3e463a, kind: 'plain', y0: -0.6, y1: 0.14, thick: 0.085, flare: 0.05 }, legs: { c: 0x3a4036, kind: 'plain' }, shoes: { kind: 'boots', c: 0x1a1a1a, c2: 0x0a0a0a }, belt: { c: 0x14141a, buckle: 0x9a9a9a, y: -0.3, h: 0.1 }, hat: { kind: 'kettle', c: 0x4a5048, c2: 0x2a2e28 }, arms: { sleeve: 'long', color: 0x5a6454, cuff: 0x3a4036, hand: 'hold' }, prop: { kind: 'axe' }, face: { mood: 'grumpy', eyeColor: 0xe8e0c8 }, extras: [] } };
    case 'baron': return { char: 'I', color: 0xb02a2a, scale: 1.9, look: { top: { c: 0xf4ead8, y0: -0.35, thick: 0.045 }, coat: { c: 0x8a1f1f, kind: 'leather', c2: 0x4a1010, y0: -0.72, y1: 0.16, thick: 0.095, flare: 0.1 }, legs: { c: 0x3a2a20, kind: 'plain' }, shoes: { kind: 'boots', c: 0x2a1a10, c2: 0x0a0a0a }, belt: { c: 0x1a1008, buckle: 0xc9a040, y: -0.34, h: 0.1 }, hat: { kind: 'hood', c: 0x4a2a18 }, collar: { kind: 'scarf', c: 0xf4f6fa, c2: 0xb02a2a, y: 0.2 }, cape: { c: 0xf4f6fa, length: 1.2, clasp: 0xc9a040 }, arms: { sleeve: 'long', color: 0x8a1f1f, cuff: 0x3a2a20, hand: 'hold' }, prop: { kind: 'sword' }, face: { mood: 'grumpy', moustache: 2.4 }, extras: [buttons(0xc9a040, 5, 0.1, -0.2)] } };
    case 'grenadier': return { char: 'G', color: 0x2f4fb0, look: { top: { c: 0xf4ead8, y0: -0.3, thick: 0.045 }, coat: { c: 0x1a3a9a, kind: 'plain', y0: -0.6, y1: 0.14, thick: 0.075, flare: 0.05 }, legs: { c: 0xf4ead8, kind: 'plain' }, shoes: { kind: 'boots', c: 0x1a1a1a, c2: 0x0a0a0a }, belt: { c: 0xf4ead8, buckle: 0xc9a040, y: -0.3, h: 0.1 }, hat: { kind: 'bicorne', c: 0x1a1a22, c2: 0xb02a2a, c3: 0xf4ead8 }, collar: { kind: 'collar', c: 0xb02a2a, y: 0.2 }, arms: { sleeve: 'long', color: 0x1a3a9a, cuff: 0xf4ead8, hand: 'hold' }, prop: { kind: 'pistol' }, face: { mood: 'grumpy', moustache: 1.8 }, extras: [] } };
    case 'napoleon': return { char: 'N', color: 0x1a3a9a, scale: 1.7, look: { top: { c: 0xf4ead8, y0: -0.3, thick: 0.045 }, coat: { c: 0x1f4a3a, kind: 'plain', y0: -0.7, y1: 0.16, thick: 0.1, flare: 0.1 }, legs: { c: 0xf4ead8, kind: 'plain' }, shoes: { kind: 'boots', c: 0x1a1a1a, c2: 0x0a0a0a }, belt: { c: 0xc9a040, buckle: 0xc9a040, y: -0.32, h: 0.1 }, hat: { kind: 'bicorne', c: 0x14141a, c2: 0xc9a040, c3: 0xb02a2a }, collar: { kind: 'collar', c: 0xb02a2a, y: 0.2 }, cape: { c: 0x1a3a9a, length: 1.0, lining: 0xf4ead8 }, arms: { sleeve: 'long', color: 0x1f4a3a, cuff: 0xc9a040, hand: 'hold' }, prop: { kind: 'sword' }, face: { mood: 'grumpy', moustache: 0 }, extras: [] } };
    case 'outlawboss': return { char: 'F', color: 0x2a2a34, scale: 1.7, look: { top: { c: 0xe8e0d0, y0: -0.3, thick: 0.045 }, coat: { c: 0x1a1a22, kind: 'plain', y0: -0.8, y1: 0.16, thick: 0.1, flare: 0.1 }, legs: { c: 0x1a1a22, kind: 'plain' }, shoes: { kind: 'cowboy', c: 0x1a1a1a, c2: 0x0a0a0a }, belt: { c: 0x0a0a0a, buckle: 0xf2d060, y: -0.34, h: 0.1 }, hat: { kind: 'cowboy', c: 0x14141a, c2: 0xb02a2a }, collar: { kind: 'scarf', c: 0xb02a2a, c2: 0x14141a, y: 0.2 }, arms: { sleeve: 'long', color: 0x1a1a22, cuff: 0x14141a, hand: 'hold' }, prop: { kind: 'pistol' }, face: { mood: 'grumpy', moustache: 2 }, extras: [holster, (f, g) => { const s = slab(f, -0.1, 0.1); for (let i = 0; i < 3; i++) { const d = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.25, 6), cm(0xc02a2a)); d.position.set(s.cx + (i - 1) * 0.1, -0.12, s.maxZ + 0.14); d.rotation.z = (i - 1) * 0.3; g.add(d); } }] } };
    case 'darkknight': return { char: 'D', color: 0x2f3340, look: { top: { c: 0x3a3f4e, kind: 'plate', c2: 0x6a7184, y0: -0.4, thick: 0.075 }, coat: { c: 0x14141a, kind: 'tabard', c2: 0xb02a2a, y0: -0.62, y1: 0.12, thick: 0.1, flare: 0.08 }, legs: { c: 0x3a3f4e, kind: 'plate', c2: 0x6a7184 }, shoes: { kind: 'sabaton', c: 0x4a5062, c2: 0x2a2f3a }, belt: { c: 0x14141a, buckle: 0xb02a2a, y: -0.34, h: 0.1 }, hat: { kind: 'greatHelm', c: 0x3a3f4e, c2: 0x14141a, c3: 0xb02a2a }, cape: { c: 0x14141a, length: 1.05, lining: 0x6a1010 }, arms: { sleeve: 'long', color: 0x3a3f4e, kind: 'plate', c2: 0x6a7184, cuff: 0x6a7184, hand: 'hold' }, prop: { kind: 'sword' }, face: { mood: 'grumpy', eyeColor: 0xff4a2a }, extras: [] } };
    default: return null;
  }
}
void eyePatch;


// ------------------------------------------------------------------ what the hero wears (bought in the shops), fitted to the belly letter
/** A piece of gear on the hero's belly letter (size 1.3 at height 1.35). `gear` is one of knight_armor, explorer_coat, vest, cowboy_poncho. */
export function buildHeroGear(font: Font, belly: string, gear: string): THREE.Group {
  const size = 1.3, k = DESIGN_K * size / 1.7;
  const { design: fit } = fitsFor(font, belly, size, k);
  const g = new THREE.Group(); g.position.set(0, 1.35, 0); g.scale.setScalar(k);
  const s0 = slab(fit, 0.05, 0.1);
  if (gear === 'knight_armor') {
    g.add(garment(fit, -0.55, 0.2, 0xaab2c0, 'plate', 0xe8edf5, 0.09, [1, 1]));
    g.add(garment(fit, -0.62, -0.3, 0x2a3f6a, 'tabard', 0xb02a2a, 0.12, [1, 1], 0.1));
    for (const sg of [-1, 1]) { const p = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8, 0, Math.PI * 2, 0, Math.PI / 1.7), cm(0x9aa3b5)); p.position.set(s0.cx + sg * (s0.rx + 0.05), 0.12, 0); p.scale.set(1, 0.8, 1.1); g.add(p); const rim = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.02, 5, 12).rotateX(Math.PI / 2), cm(0xe2b23a)); rim.position.set(p.position.x, 0.12, 0); g.add(rim); }
    g.add(collar(fit, 0.22, 'cowl', 0x8a909c, 0xcfd5e2)); g.add(band(fit, -0.34, 0.08, 0x4a3322, 0.14)); g.add(frontPlate(fit, -0.34, 0, 0.14, 0.12, 0xe2b23a));
  } else if (gear === 'explorer_coat') {
    g.add(garment(fit, -0.62, 0.2, 0x24407a, 'pin', 0x5a78b0, 0.09, [2, 1.5], 0.08));
    g.add(collar(fit, 0.22, 'ruff', 0xf4ead8, 0xe8dcc0));
    for (let i = 0; i < 5; i++) g.add(frontPlate(fit, 0.08 - i * 0.14, 0.04, 0.07, 0.07, 0xe2b23a, true));
    g.add(band(fit, -0.35, 0.1, 0xb02a2a, 0.12));
    const s = slab(fit, 0.0, 0.1); const sash = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.9, 0.03), cm(0xb02a2a)); sash.position.set(s.cx + 0.05, -0.1, s.maxZ + 0.14); sash.rotation.z = 0.75; g.add(sash);
  } else if (gear === 'vest') {
    g.add(garment(fit, -0.5, 0.2, 0x2b3a5a, 'vest', 0xffd23a, 0.085, [1, 1]));
    g.add(band(fit, -0.18, 0.09, 0xe8e8e8, 0.1)); g.add(band(fit, -0.0, 0.09, 0xe8e8e8, 0.1));
    const s = slab(fit, -0.28, 0.1); const pk = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.2, 0.04), cm(0x1f2a40)); pk.position.set(s.cx + 0.22, -0.3, s.maxZ + 0.11); g.add(pk);
  } else if (gear === 'cowboy_poncho') {
    g.add(skirt(fit, 0.22, -0.55, 0xc8782a, 'poncho', 0x2f6a8a, 0.5, 14, 0xf2c230));
    g.add(collar(fit, 0.24, 'cowl', 0xc8782a, 0x2f6a8a));
  }
  return g;
}

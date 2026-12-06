import * as THREE from 'three';

/** How the hero looks: a name, a colour, a flip, a face, and bought hats, gloves, boots and body pieces. */
export interface Look {
  name: string;
  /** One colour for every letter on the body, or null to keep each letter's own colour. */
  color: string | null;
  /** Mirror the letters (left becomes right). */
  flip: boolean;
  face: 'none' | 'moustache' | 'beard' | 'goatee' | 'bigbeard';
  hat: string; gloves: string; boots: string; body: string;
  /** The coat of your own horse. */
  horse: string;
  /** Things bought, as "hat:crown". */
  owned: string[];
}

export const freshLook = (): Look => ({ name: '', color: null, flip: false, face: 'none', hat: 'none', gloves: 'none', boots: 'none', body: 'none', horse: 'brown', owned: [] });

export interface LookItem { id: string; label: string; price: number; color?: number }
export const LOOK_ITEMS: Record<'hat' | 'gloves' | 'boots' | 'body', LookItem[]> = {
  hat: [
    { id: 'cap', label: 'Red cap', price: 10 }, { id: 'tophat', label: 'Top hat', price: 25 }, { id: 'cowboy', label: 'Cowboy hat', price: 30 },
    { id: 'wizard', label: 'Wizard hat', price: 35 }, { id: 'pirate', label: 'Pirate hat', price: 40 }, { id: 'crown', label: 'Gold crown', price: 60 },
  ],
  gloves: [
    { id: 'white', label: 'White gloves', price: 10, color: 0xffffff }, { id: 'red', label: 'Red gloves', price: 10, color: 0xe8452c },
    { id: 'black', label: 'Black gloves', price: 15, color: 0x2b2f3a }, { id: 'gold', label: 'Gold gloves', price: 30, color: 0xf5c02a },
  ],
  boots: [
    { id: 'brown', label: 'Brown boots', price: 10, color: 0x7a4a24 }, { id: 'black', label: 'Black boots', price: 15, color: 0x2b2f3a },
    { id: 'red', label: 'Red boots', price: 15, color: 0xd23a2a }, { id: 'gold', label: 'Gold boots', price: 30, color: 0xf5c02a },
  ],
  body: [
    { id: 'scarf', label: 'Warm scarf', price: 15 }, { id: 'bowtie', label: 'Bow tie', price: 15 }, { id: 'medal', label: 'Gold medal', price: 25 }, { id: 'cape', label: 'Hero cape', price: 40 },
  ],
};
export const HORSE_COATS: Record<string, { label: string; coat: number; mane: number }> = {
  brown: { label: 'Brown', coat: 0xa86a35, mane: 0x1f130c }, white: { label: 'White', coat: 0xf1ece0, mane: 0xb8b0a0 }, black: { label: 'Black', coat: 0x2a2624, mane: 0x0e0c0b },
  golden: { label: 'Golden', coat: 0xe0b050, mane: 0xf5e6b0 }, grey: { label: 'Grey', coat: 0x8d939c, mane: 0x4a4f57 }, red: { label: 'Red chestnut', coat: 0xb0452a, mane: 0x4a1f10 },
};
export const LOOK_COLORS = ['#e8452c', '#f5b81b', '#2f6fed', '#18a374', '#8a4fe0', '#e86fa6', '#4aa8ff', '#ffffff', '#2b2f3a'];
export const FACES: Look['face'][] = ['none', 'moustache', 'goatee', 'beard', 'bigbeard'];

export const lookItem = (kind: keyof typeof LOOK_ITEMS, id: string) => LOOK_ITEMS[kind].find((i) => i.id === id);

/** Repairs an old or broken saved look. */
export function cleanLook(v: unknown): Look {
  const l = freshLook();
  if (!v || typeof v !== 'object') return l;
  const o = v as Partial<Look>;
  if (typeof o.name === 'string') l.name = o.name.slice(0, 12);
  if (typeof o.color === 'string' && /^#[0-9a-f]{6}$/i.test(o.color)) l.color = o.color;
  l.flip = o.flip === true;
  if (typeof o.horse === 'string' && o.horse in HORSE_COATS) l.horse = o.horse;
  if (o.face && FACES.includes(o.face)) l.face = o.face;
  if (Array.isArray(o.owned)) l.owned = o.owned.filter((s) => typeof s === 'string');
  for (const k of ['hat', 'gloves', 'boots', 'body'] as const) {
    const id = o[k];
    if (typeof id === 'string' && (id === 'none' || (lookItem(k, id) && l.owned.includes(`${k}:${id}`)))) l[k] = id;
  }
  return l;
}

const mats = new Map<number, THREE.MeshToonMaterial>();
const m = (c: number) => { let x = mats.get(c); if (!x) { x = new THREE.MeshToonMaterial({ color: c }); mats.set(c, x); } return x; };
const part = (g: THREE.BufferGeometry, c: number, x = 0, y = 0, z = 0) => { const me = new THREE.Mesh(g, m(c)); me.position.set(x, y, z); return me; };

/** A hat, with its base at y = 0 and a width of about 1 (scale it to the head). */
export function buildHat(id: string): THREE.Group {
  const g = new THREE.Group();
  switch (id) {
    case 'cap': g.add(part(new THREE.SphereGeometry(0.42, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), 0xe8452c), part(new THREE.BoxGeometry(0.5, 0.05, 0.4), 0xb8301f, 0, 0.02, 0.4)); break;
    case 'tophat': g.add(part(new THREE.CylinderGeometry(0.6, 0.6, 0.06, 14), 0x23262f, 0, 0.03), part(new THREE.CylinderGeometry(0.36, 0.38, 0.62, 14), 0x23262f, 0, 0.36), part(new THREE.CylinderGeometry(0.385, 0.385, 0.1, 14), 0xc23a2a, 0, 0.12)); break;
    case 'cowboy': g.add(part(new THREE.CylinderGeometry(0.85, 0.85, 0.05, 16), 0x8a5a2b, 0, 0.03), part(new THREE.CylinderGeometry(0.34, 0.42, 0.4, 12), 0x9a6a35, 0, 0.25), part(new THREE.CylinderGeometry(0.43, 0.43, 0.07, 12), 0x5a3a1a, 0, 0.1)); break;
    case 'wizard': g.add(part(new THREE.CylinderGeometry(0.7, 0.7, 0.05, 16), 0x5a2fa0, 0, 0.03), part(new THREE.ConeGeometry(0.42, 1.05, 12), 0x6a3fc0, 0, 0.58), part(new THREE.SphereGeometry(0.08, 6, 4), 0xffe14a, 0.14, 0.5, 0.4)); break;
    case 'pirate': g.add(part(new THREE.CylinderGeometry(0.65, 0.5, 0.35, 3), 0x1f2230, 0, 0.2), part(new THREE.BoxGeometry(0.12, 0.12, 0.05), 0xffffff, 0, 0.2, 0.52)); break;
    default: { // crown
      g.add(part(new THREE.CylinderGeometry(0.42, 0.42, 0.22, 12), 0xf5c02a, 0, 0.11));
      for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; g.add(part(new THREE.ConeGeometry(0.1, 0.25, 4), 0xf5c02a, Math.cos(a) * 0.36, 0.34, Math.sin(a) * 0.36)); }
      g.add(part(new THREE.SphereGeometry(0.07, 6, 4), 0xe8452c, 0, 0.12, 0.43));
    }
  }
  return g;
}

/** Hair on the face, centred on the mouth. `w` is the face width. */
export function buildFace(kind: Look['face'], w: number, color = 0x4a3020): THREE.Group {
  const g = new THREE.Group();
  if (kind === 'none') return g;
  const mo = part(new THREE.BoxGeometry(w * 0.55, w * 0.1, w * 0.08), color, 0, 0, 0); g.add(mo);
  [-1, 1].forEach((s) => g.add(part(new THREE.SphereGeometry(w * 0.07, 6, 4), color, s * w * 0.3, -w * 0.04, 0)));
  if (kind !== 'moustache') {
    const len = kind === 'bigbeard' ? 0.55 : kind === 'beard' ? 0.35 : 0.2, wide = kind === 'goatee' ? 0.22 : 0.62;
    g.add(part(new THREE.ConeGeometry(w * wide * 0.5, w * len * 1.6, 7).rotateX(Math.PI), color, 0, -w * (len * 0.8 + 0.08), -w * 0.02));
  }
  return g;
}

/** Gloves, boots and body pieces. */
export const buildGlove = (c: number) => part(new THREE.SphereGeometry(0.17, 8, 6), c);
export const buildBoot = (c: number) => { const g = new THREE.Group(); g.add(part(new THREE.BoxGeometry(0.34, 0.2, 0.46), c, 0, 0, 0.06)); g.add(part(new THREE.BoxGeometry(0.3, 0.12, 0.3), 0xffffff, 0, 0.14, 0)); return g; };
export function buildBody(id: string, w: number): THREE.Group {
  const g = new THREE.Group();
  if (id === 'scarf') g.add(part(new THREE.TorusGeometry(w * 0.3, w * 0.07, 6, 14).rotateX(Math.PI / 2), 0xd23a2a), part(new THREE.BoxGeometry(w * 0.1, w * 0.45, w * 0.06), 0xd23a2a, w * 0.18, -w * 0.25, w * 0.3));
  if (id === 'bowtie') g.add(part(new THREE.ConeGeometry(w * 0.12, w * 0.2, 4).rotateZ(Math.PI / 2), 0xc23a2a, w * 0.1, 0, 0), part(new THREE.ConeGeometry(w * 0.12, w * 0.2, 4).rotateZ(-Math.PI / 2), 0xc23a2a, -w * 0.1, 0, 0), part(new THREE.SphereGeometry(w * 0.05, 6, 4), 0x8a1f14));
  if (id === 'medal') g.add(part(new THREE.CylinderGeometry(w * 0.09, w * 0.09, w * 0.03, 12).rotateX(Math.PI / 2), 0xf5c02a), part(new THREE.BoxGeometry(w * 0.05, w * 0.22, w * 0.02), 0x2f6fed, 0, w * 0.14, 0));
  if (id === 'cape') g.add(part(new THREE.BoxGeometry(w * 0.9, w * 1.0, w * 0.05), 0xc42f2f, 0, -w * 0.4, 0), part(new THREE.BoxGeometry(w * 0.9, w * 0.08, w * 0.07), 0xf5c02a, 0, w * 0.1, 0));
  return g;
}

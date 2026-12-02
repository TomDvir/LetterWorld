/** Round obstacles (huts, tree trunks, big rocks). The hero cannot walk through them. */
interface Circle { x: number; z: number; r: number; tag?: string }

const CELL = 12;
const grid = new Map<string, Circle[]>();
const key = (cx: number, cz: number) => cx + ',' + cz;

export function clearColliders() { grid.clear(); }

/** `tag` lets a group of obstacles be taken away later (for example the wall of a gate that opens). */
export function addCollider(x: number, z: number, r: number, tag?: string) {
  const c: Circle = { x, z, r, tag };
  const x0 = Math.floor((x - r) / CELL), x1 = Math.floor((x + r) / CELL);
  const z0 = Math.floor((z - r) / CELL), z1 = Math.floor((z + r) / CELL);
  for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) {
    const k = key(i, j);
    (grid.get(k) ?? grid.set(k, []).get(k)!).push(c);
  }
}

export function removeColliders(tag: string) {
  for (const [k, list] of grid) {
    const keep = list.filter((c) => c.tag !== tag);
    if (keep.length) grid.set(k, keep); else grid.delete(k);
  }
}

/** Push a body of radius `body` out of any obstacle it overlaps. */
export function pushOut(x: number, z: number, body = 0.5): [number, number] {
  const cx = Math.floor(x / CELL), cz = Math.floor(z / CELL);
  for (let pass = 0; pass < 5; pass++) {
    let moved = false;
    for (let i = cx - 1; i <= cx + 1; i++) for (let j = cz - 1; j <= cz + 1; j++) {
      const list = grid.get(key(i, j));
      if (!list) continue;
      for (const c of list) {
        const dx = x - c.x, dz = z - c.z;
        const d = Math.hypot(dx, dz);
        const min = c.r + body;
        if (d < min) {
          if (d < 1e-4) { x += min; continue; }
          x = c.x + (dx / d) * min; z = c.z + (dz / d) * min; moved = true;
        }
      }
    }
    if (!moved) return [x, z];
  }
  // still inside something after five tries (packed obstacles): step to the nearest free spot
  return freeSpot(x, z, body);
}

/** Is a body of radius `body` at (x, z) touching any obstacle? */
export function overlaps(x: number, z: number, body = 0.5): boolean {
  const cx = Math.floor(x / CELL), cz = Math.floor(z / CELL);
  for (let i = cx - 1; i <= cx + 1; i++) for (let j = cz - 1; j <= cz + 1; j++) {
    for (const c of grid.get(key(i, j)) ?? []) if (Math.hypot(x - c.x, z - c.z) < c.r + body - 1e-6) return true;
  }
  return false;
}

/** The nearest spot (looking in growing circles) where a body of radius `body` touches nothing. */
export function freeSpot(x: number, z: number, body = 0.5): [number, number] {
  if (!overlaps(x, z, body)) return [x, z];
  for (let r = 0.5; r <= 12; r += 0.5) {
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * Math.PI * 2, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
      if (!overlaps(px, pz, body)) return [px, pz];
    }
  }
  return [x, z];
}

export function colliderCount(): number {
  const set = new Set<Circle>();
  grid.forEach((l) => l.forEach((c) => set.add(c)));
  return set.size;
}

// ----- tree crowns: only the camera cares (the hero walks under them, but the camera must not sit inside the leaves) -----
interface Crown { x: number; z: number; r: number; y0: number; y1: number }
const crowns = new Map<string, Crown[]>();
export function clearCrowns() { crowns.clear(); }
/** A leafy crown of radius `r` at the heights `y0` to `y1` above the ground. */
export function addCrown(x: number, z: number, r: number, y0: number, y1: number) {
  const c: Crown = { x, z, r, y0, y1 };
  const x0 = Math.floor((x - r) / CELL), x1 = Math.floor((x + r) / CELL), z0 = Math.floor((z - r) / CELL), z1 = Math.floor((z + r) / CELL);
  for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) { const k = key(i, j); (crowns.get(k) ?? crowns.set(k, []).get(k)!).push(c); }
}
/** Push a camera at height `above` (over the ground) out of any crown it would sit inside. */
export function pushOutCrowns(x: number, z: number, above: number, body = 0.6): [number, number] {
  const cx = Math.floor(x / CELL), cz = Math.floor(z / CELL);
  for (let pass = 0; pass < 3; pass++) {
    let moved = false;
    for (let i = cx - 1; i <= cx + 1; i++) for (let j = cz - 1; j <= cz + 1; j++) {
      for (const c of crowns.get(key(i, j)) ?? []) {
        if (above < c.y0 - body || above > c.y1 + body) continue;
        const dx = x - c.x, dz = z - c.z, d = Math.hypot(dx, dz), min = c.r + body;
        if (d < min) { if (d < 1e-4) { x += min; } else { x = c.x + (dx / d) * min; z = c.z + (dz / d) * min; } moved = true; }
      }
    }
    if (!moved) break;
  }
  return [x, z];
}

/** Is a camera at (x, z), `above` metres over the ground, inside the leaves of any tree? */
export function inCrown(x: number, z: number, above: number, body = 0.3): boolean {
  const cx = Math.floor(x / CELL), cz = Math.floor(z / CELL);
  for (let i = cx - 1; i <= cx + 1; i++) for (let j = cz - 1; j <= cz + 1; j++) {
    for (const c of crowns.get(key(i, j)) ?? []) {
      if (above < c.y0 - body || above > c.y1 + body) continue;
      if (Math.hypot(x - c.x, z - c.z) < c.r + body - 1e-3) return true;
    }
  }
  return false;
}

/** A solid box (a house wall): circles along its edge, so there is no invisible wall at the sides and no gap at the corners. `rot` turns it like a THREE rotation.y. */
export function addRectCollider(cx: number, cz: number, w: number, d: number, rot = 0, r = 1.6, tag?: string) {
  const hx = Math.max(0, w / 2 - r * 0.5), hz = Math.max(0, d / 2 - r * 0.5), step = r * 1.4;
  const nx = Math.max(1, Math.ceil(2 * hx / step)), nz = Math.max(1, Math.ceil(2 * hz / step));
  const cs = Math.cos(rot), sn = Math.sin(rot);
  const put = (lx: number, lz: number) => addCollider(cx + lx * cs + lz * sn, cz - lx * sn + lz * cs, r, tag);
  for (let i = 0; i <= nx; i++) { const lx = -hx + 2 * hx * i / nx; put(lx, -hz); put(lx, hz); }
  for (let j = 1; j < nz; j++) { const lz = -hz + 2 * hz * j / nz; put(-hx, lz); put(hx, lz); }
  put(0, 0);
}

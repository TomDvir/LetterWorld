import * as THREE from 'three';
import { LAND_I_CENTER as C } from '../world/lands';
import { AIRFIELD_I, BUNKER_I, CAMP_I, CRATERS_I, FRONT_I, HILL_I, LAND_I_RADIUS, NO_MANS_LAND_I, PORTAL_I, TANK_PARK_I, TRENCHES_I, TRENCH_LINKS_I, VILLAGE_I, heightI, trenchDistance } from '../world/landI';
import { SIDE } from '../world/sidePlaces';
import { addCollider, addRectCollider } from '../world/colliders';
import { Rng } from '../core/rng';
import { at, box, cone, cyl, matP, sign } from './sceneryP';
import { flicker, registerAnimation, waveFlag } from './anim';
import { mergeStatic } from './mergeStatic';
import { paintVertexColors } from './cityZ';

const mix = (a: number[], b: number[], t: number) => a.map((v, i) => v + (b[i] - v) * Math.min(1, Math.max(0, t)));
const rgb = (c: number) => new THREE.Color(c).toArray().slice(0, 3);
const smooth = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const dist = (x: number, z: number, p: { x: number; z: number }) => Math.hypot(x - p.x, z - p.z);

/** Ground colours: muddy fields, green at the edge, packed earth in the camp, dark mud in the trenches and craters, concrete at the bunker. */
function groundColor(x: number, z: number): number[] {
  const d = dist(x, z, C);
  let c = rgb(0x7d6d4c);
  c = mix(c, rgb(0x6c5d40), 0.5 + 0.5 * Math.sin(x * 0.05 + z * 0.037));
  c = mix(c, rgb(0x7f8a4c), smooth(LAND_I_RADIUS * 0.55, LAND_I_RADIUS * 0.95, d) * 0.9);                   // grass at the far edge
  c = mix(c, rgb(0x6a5a3e), (1 - smooth(NO_MANS_LAND_I.r * 0.6, NO_MANS_LAND_I.r * 1.5, dist(x, z, NO_MANS_LAND_I))) * 0.8);   // churned mud
  c = mix(c, rgb(0xb8a67a), 1 - smooth(CAMP_I.r * 0.8, CAMP_I.r * 1.15, dist(x, z, CAMP_I)));
  c = mix(c, rgb(0xa89a76), 1 - smooth(AIRFIELD_I.r * 0.6, AIRFIELD_I.r * 1.1, dist(x, z, AIRFIELD_I)));
  c = mix(c, rgb(0x6e6858), 1 - smooth(TANK_PARK_I.r * 0.7, TANK_PARK_I.r * 1.1, dist(x, z, TANK_PARK_I)));
  c = mix(c, rgb(0x8a8678), (1 - smooth(VILLAGE_I.r * 0.5, VILLAGE_I.r * 1.1, dist(x, z, VILLAGE_I))) * 0.8);
  c = mix(c, rgb(0x6f8a4a), (1 - smooth(HILL_I.r * 0.3, HILL_I.r * 1.0, dist(x, z, HILL_I))) * 0.8);
  c = mix(c, rgb(0x8d8d84), (1 - smooth(BUNKER_I.r * 0.4, BUNKER_I.r * 0.9, dist(x, z, BUNKER_I))) * 0.8);
  for (const k of CRATERS_I) { const dk = dist(x, z, k); if (dk < k.r * 1.2) c = mix(c, rgb(0x4a3e2a), 1 - smooth(k.r * 0.5, k.r * 1.2, dk)); }
  c = mix(c, rgb(0x43372a), 1 - smooth(1.2, 3.8, trenchDistance(x, z)));
  return c;
}

function buildTerrain(): THREE.Mesh {
  const size = 820, seg = 164;
  const g = new THREE.PlaneGeometry(size, size, seg, seg).rotateX(-Math.PI / 2).translate(C.x, 0, C.z);
  const pos = g.getAttribute('position'), cols = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    pos.setY(i, heightI(x, z));
    const c = groundColor(x, z);
    cols[i * 3] = c[0]; cols[i * 3 + 1] = c[1]; cols[i * 3 + 2] = c[2];
  }
  g.setAttribute('color', new THREE.BufferAttribute(cols, 3)); g.computeVertexNormals();
  return new THREE.Mesh(g, new THREE.MeshToonMaterial({ vertexColors: true }));
}

export interface LandI { group: THREE.Group; update: (t: number) => void; counts: { buildings: number; planes: number; tanks: number } }

const gy = (x: number, z: number) => heightI(x, z);
const glowRing = (parent: THREE.Object3D, x: number, z: number, color = 0xffd23a, r = 0.9) => {
  const m = new THREE.Mesh(new THREE.TorusGeometry(r, 0.07, 5, 18), new THREE.MeshBasicMaterial({ color })); m.rotation.x = Math.PI / 2; m.position.set(x, gy(x, z) + 0.25, z); m.userData.keep = true; parent.add(m); return m;
};

/** The Land of I: the First World War. A muddy front line with trenches, barbed wire, tents, a field hospital, biplanes, tanks, a ruined village and a bunker. */
export function buildLandI(scene: THREE.Scene): LandI {
  const group = new THREE.Group();
  group.add(buildTerrain());
  const fixed = new THREE.Group();
  const rng = new Rng(9300);
  const sand = matP(0xb09a6a), sandDk = matP(0x8f7a50), wood = matP(0x7a5230), woodDk = matP(0x4e3320), canvas = matP(0xcbbf98), canvasDk = matP(0xa89a70), olive = matP(0x66704a), oliveDk = matP(0x474f35);
  const steel = matP(0x6b7078), steelDk = matP(0x3e4248), concrete = matP(0x9a9a92), concreteDk = matP(0x77776f), rust = matP(0x7a4a2a), white = matP(0xf4f2ea), red = matP(0xc03030), black = matP(0x1a1a1e), brick = matP(0x9a6a52), rubble = matP(0x8a8478);
  let buildings = 0, planes = 0, tanks = 0;
  const animated: ((t: number) => void)[] = [];

  // ---------- sandbag walls along both trench lines (and the links) ----------
  const bagGeo = (len: number) => new THREE.BoxGeometry(len, 0.55, 0.9);
  for (const line of [...TRENCHES_I, ...TRENCH_LINKS_I]) {
    for (let i = 0; i + 1 < line.length; i++) {
      const a = line[i], b = line[i + 1], dx = b.x - a.x, dz = b.z - a.z, len = Math.hypot(dx, dz), ang = Math.atan2(dx, dz);
      const nx = dz / len, nz = -dx / len;                                                        // sideways
      for (const side of [-1, 1]) {
        const mx = (a.x + b.x) / 2 + nx * side * 2.5, mz = (a.z + b.z) / 2 + nz * side * 2.5;
        const bag = new THREE.Mesh(bagGeo(len), (i + side) % 2 ? sand : sandDk); at(bag, fixed, mx, gy(mx, mz) + 0.3, mz, ang - Math.PI / 2 + Math.PI / 2);
        bag.rotation.y = ang + Math.PI / 2;
        if (line === TRENCHES_I[0] || line === TRENCHES_I[1]) { const top = new THREE.Mesh(bagGeo(len * 0.8), sand); at(top, fixed, mx, gy(mx, mz) + 0.8, mz); top.rotation.y = ang + Math.PI / 2; }
      }
      if (i % 3 === 0 && line.length > 3) { for (const side of [-1, 1]) { const px = a.x + nx * side * 1.2, pz = a.z + nz * side * 1.2; cyl(0.12, 0.12, 2.6, woodDk, fixed, px, gy(px, pz) + 0.4, pz, 5); } }   // posts holding the planks
    }
  }

  // ---------- barbed wire across no-man's land ----------
  const wire = matP(0x2a2a2e);
  for (let row = 0; row < 7; row++) {
    const z = C.z - 40 - row * 17 + (row % 2) * 4;
    const n = 20;
    for (let k = 0; k < n; k++) {
      const x = C.x - 190 + k * 20 + (row % 2) * 8, px = x, pz = z + Math.sin(k * 1.7 + row) * 3;
      if (trenchDistance(px, pz) < 6) continue;
      cyl(0.08, 0.1, 1.9, woodDk, fixed, px, gy(px, pz) + 0.9, pz, 5);
      const nx = x + 20, nz = z + Math.sin((k + 1) * 1.7 + row) * 3;
      if (k < n - 1 && trenchDistance(nx, nz) > 6) for (const h of [0.5, 1.1, 1.6]) { const mid = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 20.2, 3), wire); at(mid, fixed, (px + nx) / 2, gy((px + nx) / 2, (pz + nz) / 2) + h, (pz + nz) / 2); mid.rotation.z = Math.PI / 2; mid.rotation.y = -Math.atan2(nz - pz, nx - px); }
    }
  }

  // ---------- bare dead trees ----------
  const deadTree = (x: number, z: number, h: number) => {
    const y = gy(x, z); cyl(0.2, 0.42, h, woodDk, fixed, x, y + h / 2, z, 5);
    for (let k = 0; k < 3; k++) { const a = k * 2.1 + x, br = cyl(0.07, 0.15, h * 0.45, woodDk, fixed, x + Math.cos(a) * 0.5, y + h * (0.55 + k * 0.12), z + Math.sin(a) * 0.5, 4); br.rotation.z = Math.cos(a) * 0.9; br.rotation.x = Math.sin(a) * 0.9; }
    addCollider(x, z, 0.5);
  };
  for (let i = 0; i < 30; i++) { const a = rng.range(0, 6.28), r = rng.range(20, 200), x = NO_MANS_LAND_I.x + Math.cos(a) * r * 1.2, z = NO_MANS_LAND_I.z + Math.sin(a) * r * 0.5; if (trenchDistance(x, z) > 7 && Math.hypot(x - CAMP_I.x, z - CAMP_I.z) > 70) deadTree(x, z, rng.range(4, 7.5)); }

  // ---------- Camp Ivor: tents, HQ bunker, field hospital, supplies, flag, fire, barbed-wire fence ----------
  {
    const P = CAMP_I, y0 = gy(P.x, P.z);
    for (let i = 0; i < 9; i++) {                                                                  // bell tents
      const a = i / 9 * Math.PI * 2 + 0.4, x = P.x + Math.cos(a) * 36, z = P.z + Math.sin(a) * 30;
      if (dist(x, z, SIDE.ida) < 18 || dist(x, z, SIDE.ike) < 10 || dist(x, z, SIDE.ivor) < 14) continue;
      const y = gy(x, z); cyl(3.2, 3.4, 2, i % 2 ? canvas : canvasDk, fixed, x, y + 1, z, 12); cone(3.5, 2.8, i % 2 ? canvas : canvasDk, fixed, x, y + 3.3, z, 12); addCollider(x, z, 3.6); buildings++;
    }
    // HQ bunker: a low box with a sandbag roof and a flag
    const hx = SIDE.ivor.x - 6, hz = SIDE.ivor.z - 8, hy = gy(hx, hz);
    box(14, 4, 9, concrete, fixed, hx, hy + 2, hz); box(15, 0.9, 10, sand, fixed, hx, hy + 4.4, hz); box(3, 3, 0.4, black, fixed, hx, hy + 1.6, hz + 4.6);
    addRectCollider(hx, hz, 14.4, 9.4, 0, 1.2); buildings++;
    sign(fixed, 'Camp Ivor HQ', 7, 1.2, hx, hy + 5.6, hz + 4.8, '#3a3a2a', '#f2e8c0', '#c9a040');
    // the field hospital: a long white tent with a red cross
    const fx = SIDE.ida.x, fz = SIDE.ida.z - 4, fy = gy(fx, fz);
    box(16, 4, 9, white, fixed, fx, fy + 2, fz); box(17, 0.5, 10, canvasDk, fixed, fx, fy + 4.3, fz); cone(6.2, 2.6, white, fixed, fx - 6, fy + 5.2, fz, 4).rotation.y = Math.PI / 4;
    box(0.4, 3.2, 1, red, fixed, fx, fy + 5.2, fz + 5.1); box(3.2, 1, 0.4, red, fixed, fx, fy + 5.2, fz + 5.1); box(1, 3.2, 0.4, red, fixed, fx, fy + 3, fz + 5.15); box(3.2, 1, 0.4, red, fixed, fx, fy + 3, fz + 5.15);
    addRectCollider(fx, fz, 16.4, 9.4, 0, 1.2); buildings++;
    for (let i = 0; i < 4; i++) { const bx = fx - 5 + i * 3.4, bz = fz + 7.2; box(2, 0.5, 0.9, canvas, fixed, bx, gy(bx, bz) + 0.5, bz); box(0.2, 0.5, 0.9, red, fixed, bx - 0.8, gy(bx, bz) + 0.85, bz); }   // cots outside
    // the cook's tent and a field kitchen
    const kx = SIDE.ike.x - 4, kz = SIDE.ike.z + 4, ky = gy(kx, kz);
    box(9, 3, 7, canvas, fixed, kx, ky + 1.5, kz); box(9.6, 0.4, 7.6, canvasDk, fixed, kx, ky + 3.2, kz); sign(fixed, "Ike's Store", 5.4, 1.1, kx, ky + 4.2, kz + 3.9, '#3a2c18', '#ffe27a', '#c9a040'); addRectCollider(kx, kz, 9.4, 7.4, 0, 1.2); buildings++;
    cyl(1, 1.1, 1.5, steelDk, fixed, SIDE.ike.x + 5, gy(SIDE.ike.x + 5, SIDE.ike.z - 1) + 0.9, SIDE.ike.z - 1, 10); cyl(0.2, 0.3, 3, steelDk, fixed, SIDE.ike.x + 5, gy(SIDE.ike.x + 5, SIDE.ike.z - 1) + 3, SIDE.ike.z - 1, 6); addCollider(SIDE.ike.x + 5, SIDE.ike.z - 1, 1.3);
    // supply crates and barrels
    for (let i = 0; i < 12; i++) { const a = i * 0.9 + 1, x = P.x + 8 + Math.cos(a) * (14 + (i % 3) * 3), z = P.z + 20 + Math.sin(a) * 8; const y = gy(x, z); if (i % 2) { cyl(0.55, 0.55, 1.1, i % 4 === 1 ? olive : rust, fixed, x, y + 0.55, z, 8); addCollider(x, z, 0.7); } else { box(1.3, 1.1, 1.3, wood, fixed, x, y + 0.55, z, a); box(1.34, 0.12, 1.34, woodDk, fixed, x, y + 1.1, z, a); addCollider(x, z, 0.9); } }
    // flag pole and a campfire
    cyl(0.14, 0.18, 14, matP(0x3a2a1c), fixed, P.x + 6, y0 + 7, P.z - 4, 6);
    waveFlag(group, 3, 1.8, 0x3a6a3a, P.x + 7.6, y0 + 13, P.z - 4);
    const fire = cone(0.9, 2.1, new THREE.MeshBasicMaterial({ color: 0xff8a2a }), group, P.x - 6, y0 + 1.4, P.z + 18, 7); fire.userData.keep = true; flicker(fire, 3);
    cyl(1.5, 1.7, 0.4, steelDk, fixed, P.x - 6, y0 + 0.2, P.z + 18, 8);
    for (let k = 0; k < 5; k++) { const a = k * 1.3, lx = P.x - 6 + Math.cos(a) * 3, lz = P.z + 18 + Math.sin(a) * 3; cyl(0.35, 0.35, 2.2, woodDk, fixed, lx, gy(lx, lz) + 0.45, lz, 5).rotation.z = 1.4; }
    // a barbed-wire fence ring around the camp (with a gap to the north and the south)
    for (let k = 0; k < 40; k++) {
      const a = k / 40 * Math.PI * 2, x = P.x + Math.cos(a) * 62, z = P.z + Math.sin(a) * 62;
      if (Math.abs(Math.cos(a)) < 0.3) continue;
      cyl(0.1, 0.12, 2, woodDk, fixed, x, gy(x, z) + 1, z, 5);
      const a2 = (k + 1) / 40 * Math.PI * 2, x2 = P.x + Math.cos(a2) * 62, z2 = P.z + Math.sin(a2) * 62;
      for (const h of [0.7, 1.4]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, Math.hypot(x2 - x, z2 - z), 3), wire); at(w, fixed, (x + x2) / 2, gy(x, z) + h, (z + z2) / 2); w.rotation.z = Math.PI / 2; w.rotation.y = -Math.atan2(z2 - z, x2 - x); }
    }
  }

  // ---------- Airfield: a hangar, three biplanes (propellers spin), a windsock ----------
  {
    const P = AIRFIELD_I, hy = gy(P.x, P.z - 26);
    box(22, 8, 14, canvasDk, fixed, P.x, hy + 4, P.z - 26); const roof = cyl(7.3, 7.3, 22, steel, fixed, P.x, hy + 8, P.z - 26, 14); roof.rotation.z = Math.PI / 2; roof.scale.set(0.5, 1, 1); roof.position.y = hy + 8.2;
    box(14, 6, 0.4, black, fixed, P.x, hy + 3, P.z - 18.8); sign(fixed, 'Airfield', 7, 1.2, P.x, hy + 8.6, P.z - 18.6, '#2a2a22', '#f2e8c0', '#c03030'); addRectCollider(P.x, P.z - 26, 22.4, 14.4, 0, 1.4); buildings++;
    const spinners: THREE.Mesh[] = [];
    const biplane = (x: number, z: number, ry: number, color: number) => {
      const g = new THREE.Group(); g.position.set(x, gy(x, z), z); g.rotation.y = ry; fixed.add(g);
      const body = matP(color), wingM = matP(0xe8e0c8);
      const fus = cyl(0.55, 0.35, 6, body, g, 0, 1.5, 0, 8); fus.rotation.x = Math.PI / 2;
      for (const wy of [1.2, 2.7]) { box(9, 0.14, 1.6, wingM, g, 0, wy + 0.3, 0.4); }
      for (const sx of [-3, 3]) for (const sz of [0.1, 0.8]) cyl(0.04, 0.04, 1.6, woodDk, g, sx, 1.7, sz, 4);
      box(2.6, 0.12, 0.9, wingM, g, 0, 1.6, -2.8); box(0.12, 1.2, 0.9, body, g, 0, 2.1, -2.8);
      for (const sx of [-0.8, 0.8]) { cyl(0.45, 0.45, 0.14, black, g, sx, 0.5, 0.6, 10).rotation.z = Math.PI / 2; cyl(0.05, 0.05, 1.2, woodDk, g, sx, 1, 0.6, 4); }
      for (const sx of [-1, 1]) { const rd = new THREE.Mesh(new THREE.CircleGeometry(0.4, 12), new THREE.MeshBasicMaterial({ color: 0xc03030, side: THREE.DoubleSide })); rd.position.set(sx * 3.4, 1.92, 0.4); rd.rotation.x = -Math.PI / 2; rd.userData.keep = true; g.add(rd); }
      const prop = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.2, 0.08), woodDk); prop.position.set(0, 1.5, 3.1); prop.userData.keep = true; g.add(prop); spinners.push(prop);
      addCollider(x, z, 3.2); planes++;
    };
    biplane(P.x - 14, P.z + 6, 0.4, 0xc03030); biplane(P.x + 12, P.z + 12, -0.5, 0x3a5aa8); biplane(P.x - 2, P.z + 28, 0.1, 0xe0a030);
    animated.push((t) => { spinners.forEach((s, i) => { s.rotation.z = t * 22 + i; }); });
    cyl(0.1, 0.12, 9, woodDk, fixed, P.x + 28, gy(P.x + 28, P.z) + 4.5, P.z, 5);
    const sock = new THREE.Mesh(new THREE.ConeGeometry(0.7, 3, 8, 1, true).rotateZ(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xff7a2a, side: THREE.DoubleSide })); sock.position.set(P.x + 29.6, gy(P.x + 28, P.z) + 8.6, P.z); sock.userData.keep = true; group.add(sock);
    animated.push((t) => { sock.rotation.y = Math.sin(t * 0.6) * 0.5; });
  }

  // ---------- Tank park: three lozenge tanks (WW1 style) with a big gun each side ----------
  {
    const P = TANK_PARK_I;
    const tank = (x: number, z: number, ry: number) => {
      const g = new THREE.Group(); g.position.set(x, gy(x, z), z); g.rotation.y = ry; fixed.add(g);
      box(9, 2.6, 3.4, olive, g, 0, 2.2, 0); box(8, 1, 3, oliveDk, g, 0, 3.8, 0);
      for (const sx of [-1, 1]) {
        box(10.2, 0.4, 0.9, steelDk, g, 0, 3.0, sx * 2.2).scale.y = 1; box(10.4, 3.2, 0.9, steel, g, 0, 2, sx * 2.2);
        for (const ex of [-5.2, 5.2]) { const e = cyl(1.6, 1.6, 0.9, steel, g, ex, 2.4, sx * 2.2, 14); e.rotation.x = Math.PI / 2; }
        box(0.9, 0.9, 0.9, steelDk, g, 1.5, 2.6, sx * 3.1); const bar = cyl(0.14, 0.14, 2.6, steelDk, g, 1.5 + 1.2, 2.6, sx * 3.5, 6); bar.rotation.z = Math.PI / 2;
      }
      cyl(0.18, 0.18, 3.4, steelDk, g, 5.2, 4, 0, 6).rotation.z = Math.PI / 2; cyl(1, 1.1, 0.8, steel, g, -1, 4.6, 0, 8);
      addCollider(x, z, 4.4); addCollider(x + Math.cos(ry) * 3, z - Math.sin(ry) * 3, 3); addCollider(x - Math.cos(ry) * 3, z + Math.sin(ry) * 3, 3); tanks++;
    };
    tank(P.x - 18, P.z + 2, 0.3); tank(P.x + 14, P.z - 8, -0.4); tank(P.x - 2, P.z - 26, 0.1);
    for (let i = 0; i < 8; i++) { const x = P.x - 30 + i * 3, z = P.z + 24; cyl(0.5, 0.5, 1.1, i % 3 ? rust : olive, fixed, x, gy(x, z) + 0.55, z, 8); addCollider(x, z, 0.7); }
    sign(fixed, 'Tank Park', 6, 1.1, P.x, gy(P.x, P.z + 20) + 3.2, P.z + 20, '#2a2a22', '#f2e8c0', '#9aa05a');
    cyl(0.1, 0.12, 3.2, woodDk, fixed, P.x, gy(P.x, P.z + 20) + 1.2, P.z + 20, 5);
    buildings++;
  }

  // ---------- Hill 60: a wooden watchtower, sandbags, a signal lamp ----------
  {
    const P = HILL_I, y = gy(P.x, P.z);
    for (const [dx, dz] of [[-2.4, -2.4], [2.4, -2.4], [-2.4, 2.4], [2.4, 2.4]]) { const l = cyl(0.25, 0.3, 11.5, woodDk, fixed, P.x + dx, y + 5.7, P.z + dz, 6); l.rotation.z = -dx * 0.01; addCollider(P.x + dx, P.z + dz, 0.6); }
    for (const h of [3, 7]) { box(5.6, 0.25, 0.25, wood, fixed, P.x, y + h, P.z - 2.4); box(5.6, 0.25, 0.25, wood, fixed, P.x, y + h, P.z + 2.4); box(0.25, 0.25, 5.6, wood, fixed, P.x - 2.4, y + h, P.z); box(0.25, 0.25, 5.6, wood, fixed, P.x + 2.4, y + h, P.z); }
    box(6.6, 0.4, 6.6, wood, fixed, P.x, y + 11.4, P.z); box(6, 2.4, 0.3, woodDk, fixed, P.x, y + 12.8, P.z - 3); box(6, 2.4, 0.3, woodDk, fixed, P.x, y + 12.8, P.z + 3); box(0.3, 2.4, 6, woodDk, fixed, P.x - 3, y + 12.8, P.z); box(0.3, 2.4, 6, woodDk, fixed, P.x + 3, y + 12.8, P.z);
    cone(5.2, 2.4, olive, fixed, P.x, y + 15.2, P.z, 4).rotation.y = Math.PI / 4; buildings++;
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2, x = P.x + Math.cos(a) * 9, z = P.z + Math.sin(a) * 9; box(2, 0.6, 0.9, i % 2 ? sand : sandDk, fixed, x, gy(x, z) + 0.3, z, -a + Math.PI / 2); }
    sign(fixed, 'Hill 60', 4.6, 1.1, P.x - 6.5, y + 2.2, P.z + 6.5, '#2a2a22', '#f2e8c0', '#9aa05a');
  }

  // ---------- the ruined village of Ivry: broken walls, a church tower, rubble, dead trees ----------
  {
    const P = VILLAGE_I;
    const wall = (x: number, z: number, w: number, h: number, ry: number, mat: THREE.Material) => { const y = gy(x, z); box(w, h, 0.9, mat, fixed, x, y + h / 2, z, ry); addRectCollider(x, z, w, 1, ry, 1.0); };
    const house = (dx: number, dz: number, w: number, d: number, ry: number) => {
      const x = P.x + dx, z = P.z + dz, cs = Math.cos(ry), sn = Math.sin(ry);
      wall(x - sn * d / 2, z - cs * d / 2 * 0 + 0, w, 5.5, ry, brick); wall(x + sn * d / 2, z + cs * d / 2 * 0 + 0, w * 0.55, 3.2, ry, brick);
      wall(x + cs * w / 2, z - sn * w / 2, d, 4.2, ry + Math.PI / 2, brick); wall(x - cs * w / 2, z + sn * w / 2, d * 0.6, 2.4, ry + Math.PI / 2, brick);
      for (let k = 0; k < 5; k++) { const rx = x + rng.range(-w / 2, w / 2), rz = z + rng.range(-d / 2, d / 2); const rb = new THREE.Mesh(new THREE.DodecahedronGeometry(rng.range(0.4, 1.1), 0), rubble); at(rb, fixed, rx, gy(rx, rz) + 0.3, rz, rng.range(0, 3)); }
      buildings++;
    };
    house(-26, 4, 14, 10, 0.2); house(22, -12, 12, 9, -0.3); house(-10, -30, 13, 9, 0.5); house(18, 24, 12, 8, 2.8); house(-36, -20, 10, 8, 1.1);
    // the church tower: tall stone, a broken top and a bell hole
    const tx = P.x + 2, tz = P.z + 4, ty = gy(tx, tz);
    box(7, 18, 7, matP(0x8f8a7c), fixed, tx, ty + 9, tz); box(7.2, 1, 7.2, rubble, fixed, tx, ty + 18.4, tz); box(3.4, 3, 0.3, black, fixed, tx, ty + 14, tz + 3.6); box(1, 3, 1, matP(0x8f8a7c), fixed, tx + 2, ty + 20, tz - 1.6);
    cone(2.6, 4, matP(0x4a4a50), fixed, tx - 1.6, ty + 20.4, tz + 1.4, 4); addRectCollider(tx, tz, 7.4, 7.4, 0, 1.4); buildings++;
    for (let i = 0; i < 24; i++) { const a = rng.range(0, 6.28), r = rng.range(8, 50), x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r; const rb = new THREE.Mesh(new THREE.DodecahedronGeometry(rng.range(0.5, 1.6), 0), rubble); at(rb, fixed, x, gy(x, z) + 0.4, z, a); }
    for (let i = 0; i < 6; i++) { const a = i * 1.1 + 0.4, r = 38 + (i % 2) * 8, x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r; deadTree(x, z, rng.range(4, 7)); }
    // a broken fountain in the square
    cyl(2.6, 2.8, 0.8, rubble, fixed, P.x + 12, gy(P.x + 12, P.z + 6) + 0.4, P.z + 6, 12); cyl(0.5, 0.7, 2.2, rubble, fixed, P.x + 12, gy(P.x + 12, P.z + 6) + 1.5, P.z + 6, 8); addCollider(P.x + 12, P.z + 6, 3);
  }

  // ---------- Baron Ironwing's bunker: a concrete dome with a steel door, a big gun, searchlights, red banners ----------
  {
    const P = BUNKER_I, y = gy(P.x, P.z);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(14, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), concrete); at(dome, fixed, P.x, y + 0.2, P.z - 4); dome.scale.set(1.3, 0.55, 1);
    box(10, 6, 12, concreteDk, fixed, P.x, y + 3, P.z + 6); box(5.6, 4.6, 0.5, steelDk, fixed, P.x, y + 2.4, P.z + 12.2);
    for (const sx of [-1, 1]) { box(1.4, 6.6, 1.4, red, fixed, P.x + sx * 6, y + 4, P.z + 13); box(1.8, 0.4, 1.8, black, fixed, P.x + sx * 6, y + 7.4, P.z + 13); }
    box(7, 1.1, 0.4, red, fixed, P.x, y + 7.6, P.z + 12.4); sign(fixed, "Baron's Bunker", 9, 1.5, P.x, y + 8, P.z + 12.9, '#1a1a1e', '#ffd2d2', '#c03030');
    addRectCollider(P.x, P.z + 6, 10.4, 12.4, 0, 1.4); addCollider(P.x - 12, P.z - 3, 7); addCollider(P.x + 12, P.z - 3, 7); addCollider(P.x, P.z - 10, 8); buildings++;
    for (const sx of [-1, 1]) { const x = P.x + sx * 18, z = P.z + 6, gyy = gy(x, z); const barrel = cyl(0.5, 0.75, 7, steelDk, fixed, x, gyy + 2.2, z - 2, 10); barrel.rotation.x = Math.PI / 2 + 0.35; box(2.6, 1.2, 3, steel, fixed, x, gyy + 1, z + 1); addCollider(x, z, 2); }
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, x = P.x + Math.cos(a) * 26, z = P.z + Math.sin(a) * 26; if (Math.sin(a) > 0.6) continue; box(2.2, 0.7, 1, i % 2 ? sand : sandDk, fixed, x, gy(x, z) + 0.35, z, -a + Math.PI / 2); }
  }

  // ---------- glowing quest things (look at them: gold rings mark the places to walk into) ----------
  const bag = (x: number, z: number, mat: THREE.Material) => { const y = gy(x, z); box(0.9, 0.7, 0.5, mat, fixed, x, y + 0.45, z, rng.range(0, 3)); glowRing(group, x, z); };
  SIDE.dispatches.forEach((p) => bag(p.x, p.z, matP(0x6a4a2a)));
  SIDE.crates.forEach((p) => { const y = gy(p.x, p.z); box(1.4, 1.1, 1.2, matP(0xe8e0c8), fixed, p.x, y + 0.55, p.z); box(1.45, 0.22, 0.3, red, fixed, p.x, y + 0.72, p.z + 0.62); glowRing(group, p.x, p.z, 0xff6a5a, 1.3); });
  SIDE.wrecks.forEach((p, i) => { const y = gy(p.x, p.z); box(2.8, 0.14, 1.1, matP(0xe8e0c8), fixed, p.x, y + 0.5, p.z, i); cyl(0.4, 0.3, 1.8, matP(0xc03030), fixed, p.x + 1, y + 0.4, p.z, 7).rotation.z = 1.2; glowRing(group, p.x, p.z, 0xffd23a, 1.5); });
  SIDE.fuel.forEach((p) => { const y = gy(p.x, p.z); cyl(0.45, 0.45, 1, olive, fixed, p.x, y + 0.5, p.z, 8); cyl(0.12, 0.12, 0.25, black, fixed, p.x, y + 1.1, p.z, 6); glowRing(group, p.x, p.z); });
  SIDE.sacks.forEach((p) => { const y = gy(p.x, p.z); cyl(0.5, 0.65, 1, matP(0xc9b98a), fixed, p.x, y + 0.5, p.z, 7); cone(0.4, 0.4, matP(0xc9b98a), fixed, p.x, y + 1.15, p.z, 7); glowRing(group, p.x, p.z); });
  SIDE.lampPosts.forEach((p) => { const y = gy(p.x, p.z); cyl(0.12, 0.16, 3.4, woodDk, fixed, p.x, y + 1.7, p.z, 5); const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffd23a })); lamp.position.set(p.x, y + 3.6, p.z); lamp.userData.keep = true; group.add(lamp); glowRing(group, p.x, p.z, 0xffd23a, 1.6); });
  box(1.2, 1.2, 1.2, rust, fixed, SIDE.frontFlag.x + 3, gy(SIDE.frontFlag.x + 3, SIDE.frontFlag.z) + 0.6, SIDE.frontFlag.z);
  cyl(0.12, 0.16, 8, woodDk, fixed, SIDE.frontFlag.x, gy(SIDE.frontFlag.x, SIDE.frontFlag.z) + 4, SIDE.frontFlag.z, 5);
  waveFlag(group, 2.6, 1.6, 0x8a2a2a, SIDE.frontFlag.x + 1.4, gy(SIDE.frontFlag.x, SIDE.frontFlag.z) + 7.2, SIDE.frontFlag.z);

  // ---------- wrecks in no-man's land: a burnt tank and a crashed plane, with drifting smoke ----------
  {
    const x = NO_MANS_LAND_I.x - 20, z = NO_MANS_LAND_I.z - 20, y = gy(x, z);
    box(8, 2.4, 3.4, matP(0x2e2c28), fixed, x, y + 1.4, z, 0.6).rotation.z = 0.12; box(7, 0.8, 2.6, matP(0x3a3834), fixed, x, y + 2.8, z, 0.6); addCollider(x, z, 4);
    const px = NO_MANS_LAND_I.x + 40, pz = NO_MANS_LAND_I.z + 20, py = gy(px, pz);
    box(7, 0.14, 1.5, matP(0xcfc6aa), fixed, px, py + 1.2, pz, 0.8).rotation.z = 0.3; box(0.9, 0.9, 5, matP(0xa83a3a), fixed, px, py + 0.9, pz, 0.8); addCollider(px, pz, 3);
    const smoke = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 7, 5), new THREE.MeshBasicMaterial({ color: 0x55524c, transparent: true, opacity: 0.55, depthWrite: false }), 24);
    smoke.frustumCulled = false; group.add(smoke);
    const o = new THREE.Object3D();
    animated.push((t) => {
      for (let i = 0; i < 24; i++) {
        const src = i < 12 ? { x, z, y } : { x: px, z: pz, y: py }, k = ((t * 0.18 + i * 0.083) % 1);
        o.position.set(src.x + Math.sin(i + k * 3) * 1.5 + k * 6, src.y + 2.5 + k * 16, src.z + Math.cos(i) * 1); o.scale.setScalar(0.7 + k * 2.8); o.updateMatrix(); smoke.setMatrixAt(i, o.matrix);
      }
      smoke.instanceMatrix.needsUpdate = true;
    });
  }

  // ---------- poppies on the fields (red flowers) ----------
  {
    const poppy = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.22, 0).translate(0, 0.35, 0), new THREE.MeshBasicMaterial({ color: 0xd02a2a }), 520);
    const o = new THREE.Object3D(); let n = 0;
    for (let i = 0; i < 520 * 3 && n < 520; i++) {
      const a = rng.range(0, 6.28), r = Math.sqrt(rng.range(0, 1)) * (LAND_I_RADIUS - 20), x = C.x + Math.cos(a) * r, z = C.z + Math.sin(a) * r;
      if (trenchDistance(x, z) < 5 || dist(x, z, CAMP_I) < 56 || dist(x, z, AIRFIELD_I) < 40 || dist(x, z, TANK_PARK_I) < 36 || dist(x, z, BUNKER_I) < 32) continue;
      if (((x * 0.07) | 0) % 3 !== 0 && ((z * 0.09) | 0) % 3 !== 0) continue;
      o.position.set(x, gy(x, z), z); o.scale.setScalar(rng.range(0.8, 1.5)); o.updateMatrix(); poppy.setMatrixAt(n++, o.matrix);
    }
    poppy.count = n; poppy.instanceMatrix.needsUpdate = true; group.add(poppy);
  }

  // ---------- the glowing ring that leads home ----------
  const portal = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(3, 0.35, 10, 36), new THREE.MeshBasicMaterial({ color: 0xffd23a }));
  const film = new THREE.Mesh(new THREE.CircleGeometry(2.8, 32), new THREE.MeshBasicMaterial({ color: 0xfff3b0, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false }));
  portal.add(ring, film); portal.position.set(PORTAL_I.x, gy(PORTAL_I.x, PORTAL_I.z) + 3.4, PORTAL_I.z); group.add(portal);
  sign(fixed, 'Way home', 5, 1, PORTAL_I.x, gy(PORTAL_I.x, PORTAL_I.z) + 7.4, PORTAL_I.z, '#2a2a22', '#ffe27a', '#c9a040');
  animated.push((t) => { portal.rotation.y = t * 0.8; ring.rotation.z = t; film.scale.setScalar(1 + Math.sin(t * 3) * 0.05); });

  paintVertexColors(fixed);
  group.add(mergeStatic(fixed));
  registerAnimation((t) => { if (group.visible) animated.forEach((f) => f(t)); });
  scene.add(group);
  return { group, update: () => {}, counts: { buildings, planes, tanks } };
}

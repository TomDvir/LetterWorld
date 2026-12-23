import { addLandDetail } from './groundDetail';
import * as THREE from 'three';
import { LAND_L_CENTER as C } from '../world/lands';
import { PALACE_L, KELP_L, GATE_L, CORAL_L, LAGOON_L, LAND_L_RADIUS, PORTAL_L, ROAD_L, TOWN_L, TEMPLE_L, heightL } from '../world/landL';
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

/** Ground colours: pale sea-floor sand with ripples, white marble in the city, pink and orange coral patches, dark green kelp floor, a glowing pearl pool. */
function groundColor(x: number, z: number): number[] {
  const d = dist(x, z, C);
  let c = rgb(0xe8dcb8);
  c = mix(c, rgb(0xd8ccaa), 0.5 + 0.5 * Math.sin(x * 0.09 + Math.sin(z * 0.05) * 3));
  c = mix(c, rgb(0xf0f0ee), 1 - smooth(TOWN_L.r * 0.7, TOWN_L.r * 1.15, dist(x, z, TOWN_L)));
  c = mix(c, rgb(0xf0a0a8), (1 - smooth(CORAL_L.r * 0.5, CORAL_L.r * 1.1, dist(x, z, CORAL_L))) * 0.6);
  c = mix(c, rgb(0x9ae8e0), (1 - smooth(10, 30, dist(x, z, { x: LAGOON_L.x + 14, z: LAGOON_L.z + 4 }))) * 0.8);
  c = mix(c, rgb(0xc8c8d8), (1 - smooth(TEMPLE_L.r * 0.3, TEMPLE_L.r * 1.0, dist(x, z, TEMPLE_L))) * 0.7);
  c = mix(c, rgb(0x4a8a5a), (1 - smooth(KELP_L.r * 0.5, KELP_L.r * 1.1, dist(x, z, KELP_L))) * 0.8);
  c = mix(c, rgb(0xb8c0cc), (1 - smooth(GATE_L.r * 0.4, GATE_L.r * 0.8, dist(x, z, GATE_L))) * 0.6);
  c = mix(c, rgb(0x6a7a90), (1 - smooth(PALACE_L.r * 0.4, PALACE_L.r * 1.2, dist(x, z, PALACE_L))) * 0.9);
  if (Math.abs(x - C.x) < 5 && z < C.z + 60 && z > C.z - 235) c = mix(c, rgb(0xf4f4f0), 0.9 * (1 - smooth(2.5, 5, Math.abs(x - C.x))));        // the white Sunken Road
  if (d > LAND_L_RADIUS - 20) c = mix(c, rgb(0x3a7a8a), smooth(LAND_L_RADIUS - 20, LAND_L_RADIUS + 40, d));
  return c;
}

function buildTerrain(): THREE.Mesh {
  const size = 820, seg = 164;
  const g = new THREE.PlaneGeometry(size, size, seg, seg).rotateX(-Math.PI / 2).translate(C.x, 0, C.z);
  const pos = g.getAttribute('position'), cols = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    pos.setY(i, heightL(x, z));
    const c = groundColor(x, z);
    cols[i * 3] = c[0]; cols[i * 3 + 1] = c[1]; cols[i * 3 + 2] = c[2];
  }
  g.setAttribute('color', new THREE.BufferAttribute(cols, 3)); g.computeVertexNormals();
  return new THREE.Mesh(g, new THREE.MeshToonMaterial({ vertexColors: true }));
}

export interface LandL { group: THREE.Group; update: (t: number) => void; counts: { buildings: number; trees: number; towers: number } }

const gy = (x: number, z: number) => heightL(x, z);
const glowRing = (parent: THREE.Object3D, x: number, z: number, color = 0xffd23a, r = 0.9) => {
  const m = new THREE.Mesh(new THREE.TorusGeometry(r, 0.07, 5, 18), new THREE.MeshBasicMaterial({ color })); m.rotation.x = Math.PI / 2; m.position.set(x, gy(x, z) + 0.25, z); m.userData.keep = true; parent.add(m); return m;
};

/** The Land of L: sunken Atlantis. Lumina City with marble domes and fountains, the Coral Gardens, the Pearl Lagoon, Temple Hill, the Kelp Forest, the white Sunken Road, the Trident Gate and Lorcan's Palace. */
export function buildLandL(scene: THREE.Scene): LandL {
  const group = new THREE.Group();
  group.add(buildTerrain());
  const fixed = new THREE.Group();
  const rng = new Rng(7500);
  const marble = matP(0xf0f0ee), marbleDk = matP(0xc8c8d0), marbleBlue = matP(0xa8d0e0), gold = matP(0xe0b030), aqua = matP(0x3ad0d0), coralPink = matP(0xff7a8a), coralOr = matP(0xff9a5a), coralPurple = matP(0xb08aff),
    kelp = matP(0x2f9a4a), kelpDk = matP(0x1f7a3a), shellPink = matP(0xf4c4cc), shellCream = matP(0xf8f0d8), stone = matP(0x8a90a0), stoneDk = matP(0x5a6070), glass = new THREE.MeshBasicMaterial({ color: 0x9ae8ff, transparent: true, opacity: 0.55, depthWrite: false }),
    purple = matP(0x6a4a9a), black = matP(0x1a2030), woodDk = matP(0x4e3320), wood = matP(0x8a5a30), white = matP(0xf4f0e4), pearl = matP(0xfaf4fa);
  let buildings = 0, trees = 0, towers = 0;
  const animated: ((t: number) => void)[] = [];
  const kelps: { m: THREE.Mesh; ph: number }[] = [];

  // ---------- helpers ----------
  const coral = (x: number, z: number, s = 1, k = 0) => {                                          // a branching coral: a trunk with round-tipped arms
    const y = gy(x, z), mat = [coralPink, coralOr, coralPurple][k % 3];
    cyl(0.3 * s, 0.45 * s, 2.6 * s, mat, fixed, x, y + 1.3 * s, z, 6);
    for (let a = 0; a < 4; a++) { const ang = a * 1.57 + k, bx = x + Math.cos(ang) * 0.9 * s, bz = z + Math.sin(ang) * 0.9 * s; const arm = cyl(0.18 * s, 0.26 * s, 2 * s, mat, fixed, bx, y + 2.6 * s, bz, 5); arm.rotation.set(Math.sin(ang) * 0.5, 0, -Math.cos(ang) * 0.5); at(new THREE.Mesh(new THREE.SphereGeometry(0.24 * s, 6, 4), mat), fixed, bx + Math.cos(ang) * 0.5 * s, y + 3.6 * s, bz + Math.sin(ang) * 0.5 * s); }
    addCollider(x, z, 0.8 * s); trees++;
  };
  let swaying = 0;
  const kelpPlant = (x: number, z: number, s = 1) => {                                              // tall kelp; only the first few sway (the rest are merged to keep draw calls low)
    const y = gy(x, z);
    for (let a = 0; a < 3; a++) {
      const px = x + (a - 1) * 0.6 * s, pz = z + (a % 2) * 0.4, mat = a % 2 ? kelp : kelpDk;
      if (swaying < 14) { swaying++; const m = new THREE.Mesh(new THREE.CylinderGeometry(0.1 * s, 0.22 * s, 7 * s, 5), mat); m.position.set(px, y + 3.5 * s, pz); m.userData.keep = true; group.add(m); kelps.push({ m, ph: x * 0.3 + a }); }
      else cyl(0.1 * s, 0.22 * s, 7 * s, mat, fixed, px, y + 3.5 * s, pz, 5);
    }
    addCollider(x, z, 0.5 * s); trees++;
  };
  const column = (x: number, z: number, h = 7, broken = false, mat: THREE.Material = marble) => {   // a marble column, sometimes cracked and short
    const y = gy(x, z), hh = broken ? h * 0.55 : h;
    box(1.8, 0.5, 1.8, marbleDk, fixed, x, y + 0.25, z); cyl(0.6, 0.7, hh, mat, fixed, x, y + 0.5 + hh / 2, z, 10);
    if (!broken) box(1.9, 0.5, 1.9, marbleDk, fixed, x, y + hh + 0.75, z); else cone(0.7, 0.6, mat, fixed, x, y + hh + 0.8, z, 5);
    addCollider(x, z, 0.9);
  };
  const dome = (x: number, z: number, r = 4.5, h = 4, mat: THREE.Material = marbleBlue) => {         // a round marble building with a glass dome
    const y = gy(x, z);
    cyl(r, r + 0.2, h, marble, fixed, x, y + h / 2, z, 14); box(1.3, 2.2, 0.3, black, fixed, x, y + 1.1, z + r - 0.1);
    at(new THREE.Mesh(new THREE.SphereGeometry(r + 0.2, 14, 8, 0, 6.28, 0, 1.57), mat), fixed, x, y + h, z);
    cyl(0.12, 0.12, 2, gold, fixed, x, y + h + r + 0.8, z, 5); at(new THREE.Mesh(new THREE.SphereGeometry(0.35, 6, 5), gold), fixed, x, y + h + r + 1.9, z);
    addCollider(x, z, r + 0.6); buildings++;
  };
  const shellHouse = (x: number, z: number, s = 1, c: THREE.Material = shellPink) => {              // a house shaped like a big spiral shell
    const y = gy(x, z);
    at(new THREE.Mesh(new THREE.SphereGeometry(3 * s, 10, 7, 0, 6.28, 0, 1.75), c), fixed, x, y, z).scale.set(1, 0.9, 1.25);
    cone(1.4 * s, 3.4 * s, shellCream, fixed, x + 1.4 * s, y + 3 * s, z - 0.4 * s, 7).rotation.z = -0.5;
    box(1.2 * s, 1.8 * s, 0.3, black, fixed, x, y + 0.9 * s, z + 3 * s);
    addCollider(x, z, 3.4 * s); buildings++;
  };
  const crystal = (x: number, z: number, s = 1, c = 0x7af0ff, solid = true) => {                    // a bright crystal cluster
    const y = gy(x, z), m = matP(c);
    for (let k = 0; k < 3; k++) { const m2 = cone(0.6 * s, (2.8 - k * 0.6) * s, m, fixed, x + (k - 1) * 0.7 * s, y + (1.4 - k * 0.3) * s, z + (k % 2) * 0.5 * s, 5); m2.rotation.z = (k - 1) * 0.25; }
    if (solid) addCollider(x, z, 0.9 * s);
  };
  const lamp = (x: number, z: number, s = 1) => {
    const y = gy(x, z); cyl(0.12 * s, 0.16 * s, 3 * s, marbleDk, fixed, x, y + 1.5 * s, z, 6);
    const o = new THREE.Mesh(new THREE.SphereGeometry(0.5 * s, 8, 6), new THREE.MeshBasicMaterial({ color: 0xcaf8ff })); o.position.set(x, y + 3.4 * s, z); o.userData.keep = true; group.add(o);
    animated.push((t) => { o.scale.setScalar(1 + Math.sin(t * 2.2 + x) * 0.12); });
  };
  const clear = (x: number, z: number, pad = 10) => [TOWN_L, CORAL_L, LAGOON_L, TEMPLE_L, GATE_L, PALACE_L].every((p) => dist(x, z, p) > p.r + pad - 12) && Math.abs(x - C.x) > 7;
  const isQuestSpot = (x: number, z: number, r = 5) => ([] as { x: number; z: number }[]).concat(SIDE.lbanners, SIDE.lpearls, SIDE.kelps, SIDE.bubbles, SIDE.lamps, SIDE.lshells, SIDE.fishes).some((p) => dist(x, z, p) < r);

  // ---------- Lumina City: marble domes round a plaza, the market, a fountain, the royal banner ----------
  {
    const P = TOWN_L;
    for (let i = 0; i < 10; i++) {
      const a = i / 10 * Math.PI * 2 + 0.3, x = P.x + Math.cos(a) * 38, z = P.z + Math.sin(a) * 30;
      if (dist(x, z, SIDE.lyra) < 14 || dist(x, z, SIDE.leo) < 10 || dist(x, z, SIDE.lulu) < 8 || dist(x, z, SIDE.lola) < 8 || dist(x, z, SIDE.lily) < 8) continue;
      if (i % 3 === 0) shellHouse(x, z, 1, i % 2 ? shellPink : shellCream); else dome(x, z, 4 + (i % 3) * 0.5, 3.6, i % 2 ? marbleBlue : matP(0xd8c8f0));
    }
    sign(fixed, 'Lumina City', 6.4, 1.1, P.x, gy(P.x, P.z - 40) + 8.4, P.z - 40, '#1a4a6a', '#e8ffff', '#7af0ff');
    cyl(0.25, 0.3, 8, marbleDk, fixed, P.x - 3.5, gy(P.x - 3.5, P.z - 40) + 4, P.z - 40, 6); cyl(0.25, 0.3, 8, marbleDk, fixed, P.x + 3.5, gy(P.x + 3.5, P.z - 40) + 4, P.z - 40, 6);
    for (const [dx, dz, c] of [[-22, 10, coralPink], [-8, 14, aqua], [8, 14, coralPurple]] as [number, number, THREE.Material][]) {          // the market: three stalls with shell awnings
      const x = P.x + dx, z = P.z + dz, y = gy(x, z);
      box(4.2, 1, 2, marbleDk, fixed, x, y + 0.5, z); for (const s of [-1, 1]) cyl(0.12, 0.12, 2.8, marble, fixed, x + s * 1.9, y + 1.4, z - 0.8, 5);
      const r = box(4.8, 0.15, 3, c, fixed, x, y + 2.9, z - 0.3); r.rotation.x = 0.2;
      at(new THREE.Mesh(new THREE.SphereGeometry(0.4, 7, 5), pearl), fixed, x - 1, y + 1.3, z); box(1, 0.4, 0.8, coralOr, fixed, x + 0.9, y + 1.2, z);
      addRectCollider(x, z, 4.4, 2.2, 0, 1.2);
    }
    sign(fixed, "Lani's shop", 4.4, 1, P.x - 22, gy(P.x - 22, P.z + 10) + 4.1, P.z + 10, '#1a4a6a', '#e8ffff', '#7af0ff');
    const fy = gy(P.x + 6, P.z - 2);                                                                // the fountain
    cyl(2.2, 2.4, 0.9, marble, fixed, P.x + 6, fy + 0.45, P.z - 2, 12); cyl(1.8, 1.8, 0.1, glass, fixed, P.x + 6, fy + 0.9, P.z - 2, 12); cyl(0.35, 0.45, 3, marble, fixed, P.x + 6, fy + 2.2, P.z - 2, 8); at(new THREE.Mesh(new THREE.SphereGeometry(0.6, 8, 6), aqua), fixed, P.x + 6, fy + 3.8, P.z - 2);
    addCollider(P.x + 6, P.z - 2, 2.4);
    waveFlag(group, 1.6, 3.4, 0x2ab0d0, P.x + 16, gy(P.x + 16, P.z - 20) + 9.6, P.z - 20); cyl(0.12, 0.14, 9, marbleDk, fixed, P.x + 15.2, gy(P.x + 15.2, P.z - 20) + 4.5, P.z - 20, 5);
    coral(P.x + 14, P.z + 8, 1.1, 0); coral(P.x - 2, P.z + 26, 1, 1);
    for (const s of [-1, 1]) lamp(P.x + s * 7, P.z - 36, 1.2);
    for (let i = 0; i < 4; i++) column(P.x - 28 + i * 18, P.z + 40, 6, i === 1);
    buildings++;
  }

  // ---------- the Coral Gardens: pink, orange and purple coral, giant clams, glowing sea flowers ----------
  {
    const P = CORAL_L;
    for (let i = 0; i < 22; i++) { const a = rng.range(0, 6.28), r = rng.range(8, P.r + 16), x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r; if (isQuestSpot(x, z, 6) || dist(x, z, SIDE.leo) < 6 || dist(x, z, SIDE.coralGuard) < 6) continue; coral(x, z, rng.range(0.9, 1.5), i); }
    for (let i = 0; i < 4; i++) { const x = P.x - 26 + i * 16, z = P.z + 24, y = gy(x, z); if (isQuestSpot(x, z, 6)) continue; at(new THREE.Mesh(new THREE.SphereGeometry(2.2, 10, 6, 0, 6.28, 0, 1.4), shellPink), fixed, x, y + 0.2, z).scale.set(1, 0.7, 1); at(new THREE.Mesh(new THREE.SphereGeometry(0.7, 8, 6), pearl), fixed, x, y + 0.7, z); addCollider(x, z, 2); }
    crystal(P.x + 22, P.z - 12, 1.2, 0xff8ac0); crystal(P.x - 24, P.z - 20, 1, 0xff8ac0);
  }

  // ---------- the Pearl Lagoon: a glowing turquoise pool, a pearl on a shell, bubble columns ----------
  {
    const P = LAGOON_L, px = P.x + 14, pz = P.z + 4, py = gy(px, pz);
    cyl(17, 17, 0.2, new THREE.MeshBasicMaterial({ color: 0x4af0e0, transparent: true, opacity: 0.8 }), fixed, px, py + 2.45, pz, 28);
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28, x = px + Math.cos(a) * 19, z = pz + Math.sin(a) * 19; cone(1.8 + (i % 3) * 0.5, 2.4, i % 2 ? stone : stoneDk, fixed, x, gy(x, z) + 1, z, 6); addCollider(x, z, 1.5); }
    at(new THREE.Mesh(new THREE.SphereGeometry(2.6, 10, 6, 0, 6.28, 0, 1.4), shellCream), fixed, px, py + 2.8, pz); at(new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshBasicMaterial({ color: 0xfff4ff })), group, px, py + 4, pz).userData.keep = true;
    const bub: THREE.Mesh[] = []; const bm = new THREE.MeshBasicMaterial({ color: 0xcaf8ff, transparent: true, opacity: 0.6, depthWrite: false }), bg = new THREE.SphereGeometry(0.35, 6, 5);
    for (let i = 0; i < 24; i++) { const b = new THREE.Mesh(bg, bm); b.userData.keep = true; group.add(b); bub.push(b); }
    animated.push((t) => bub.forEach((b, i) => { const col = i % 3, k = (t * 0.22 + i * 0.137) % 1, bx = SIDE.bubbles[col].x, bz = SIDE.bubbles[col].z; b.position.set(bx + Math.sin(t * 2 + i) * 0.5, gy(bx, bz) + k * 12, bz + Math.cos(t * 1.7 + i) * 0.5); b.scale.setScalar(0.6 + k * 0.8); }));
    for (let i = 0; i < 8; i++) { const a = rng.range(0, 6.28), r = rng.range(24, P.r + 20), x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r; if (dist(x, z, { x: px, z: pz }) < 24 || isQuestSpot(x, z, 6) || dist(x, z, SIDE.lars) < 6 || dist(x, z, SIDE.lagoonGuardL) < 6) continue; coral(x, z, rng.range(0.9, 1.3), i + 3); }
  }

  // ---------- Temple Hill: a pillared temple of the sea with a glowing crystal ----------
  {
    const P = TEMPLE_L, y = gy(P.x, P.z);
    box(30, 1.2, 22, marbleDk, fixed, P.x, y + 0.4, P.z); box(26, 0.8, 18, marble, fixed, P.x, y + 1.2, P.z);
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28, x = P.x + Math.cos(a) * 11, z = P.z + Math.sin(a) * 8; if (dist(x, z, SIDE.luka) < 6) continue; column(x, z, 8, i === 5); }
    box(26, 1, 20, marble, fixed, P.x, y + 10.8, P.z).visible = true;
    cone(15, 4, marbleBlue, fixed, P.x, y + 13.3, P.z, 4).rotation.y = Math.PI / 4;
    crystal(P.x, P.z, 1.8, 0x7af0ff);
    for (let i = 0; i < 10; i++) { const x = P.x - 6 + i * 0.5, z = P.z + 34 - i * 2.4; box(5, 0.4, 1.2, marbleDk, fixed, x, gy(x, z) + 0.2, z, 0.1); }
    for (const s of [-1, 1]) lamp(P.x + s * 6, P.z + 30, 1.2);
    sign(fixed, 'Temple Hill', 4.4, 0.9, P.x, y + 3.5, P.z + 28, '#1a4a6a', '#e8ffff', '#7af0ff');
    addRectCollider(P.x, P.z, 4, 4, 0, 1.2);
    buildings++;
  }

  // ---------- the Kelp Forest: tall swaying kelp, round boulders, a kelp farm hut ----------
  {
    const P = KELP_L;
    for (let i = 0; i < 80; i++) {
      const a = rng.range(0, 6.28), r = Math.sqrt(rng.range(0.02, 1)) * (P.r + 25), x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r;
      if (isQuestSpot(x, z, 5) || dist(x, z, SIDE.kelpGuard) < 9 || dist(x, z, SIDE.lena) < 8) continue;
      if (i % 4) kelpPlant(x, z, rng.range(0.9, 1.5)); else { cone(1.6, 2.2, stone, fixed, x, gy(x, z) + 1, z, 6); addCollider(x, z, 1.4); }
    }
    const hx = SIDE.lena.x - 8, hz = SIDE.lena.z - 6; shellHouse(hx, hz, 0.9, shellCream);
    sign(fixed, "Lena's kelp farm", 5, 0.9, hx, gy(hx, hz) + 5.5, hz + 3.2, '#1a4a2a', '#e8ffe8', '#6ac06a');
  }

  // ---------- the Sunken Road: white stone, columns, crystals, giant fans of coral ----------
  for (let k = 0; k < 16; k++) {
    const z = C.z + 28 - k * 15;
    for (const side of [-1, 1]) {
      const x = C.x + side * (9 + (k % 3) * 1.6);
      if (z < GATE_L.z + 8 && z > GATE_L.z - 8) continue;
      if (isQuestSpot(x, z, 4)) continue;
      if (k % 3 === 0) column(C.x + side * 7, z, 6, k % 2 === 0); else if (k % 2) coral(x, z, 0.9, k); else crystal(x, z, 0.9, k % 4 ? 0x7af0ff : 0xc08aff);
    }
  }
  for (let i = 0; i < 70; i++) {
    const a = rng.range(0, 6.28), r = rng.range(60, 300), x = C.x + Math.cos(a) * r, z = C.z + Math.sin(a) * r;
    if (!clear(x, z, 12) || dist(x, z, KELP_L) < KELP_L.r + 10 || dist(x, z, ROAD_L) < 20 || isQuestSpot(x, z, 5) || dist(x, z, LAGOON_L) < LAGOON_L.r + 14 || dist(x, z, CORAL_L) < CORAL_L.r + 10) continue;
    if (i % 3) coral(x, z, rng.range(0.9, 1.4), i); else if (i % 2) kelpPlant(x, z, rng.range(0.9, 1.3)); else column(x, z, 6, true);
  }

  // ---------- the Trident Gate: two huge trident pillars, a glowing arch, rock walls ----------
  {
    const P = GATE_L, gz = P.z - 4, y = gy(P.x, gz);
    for (const s of [-1, 1]) {
      const x = P.x + s * 11; cyl(2.2, 2.6, 18, marble, fixed, x, gy(x, gz) + 9, gz, 12); addCollider(x, gz, 2.8);
      for (let k = -1; k <= 1; k++) cone(0.5, 5, gold, fixed, x + k * 1.2, gy(x, gz) + 20.5, gz, 6);
      box(2.4, 0.5, 0.6, gold, fixed, x, gy(x, gz) + 18.2, gz);
      for (let i = 0; i < 6; i++) { const wx = P.x + s * (18 + i * 8), wz = gz + Math.sin(i) * 1.5; cone(5.5 - i * 0.2, 6 + (i % 2) * 1.5, i % 2 ? stoneDk : stone, fixed, wx, gy(wx, wz) + 3, wz, 6); addCollider(wx, wz, 4.2); }
      lamp(P.x + s * 7.2, gz + 4.6, 1.4);
    }
    box(24, 2.4, 3, marble, fixed, P.x, y + 17.5, gz);
    const arch = new THREE.Mesh(new THREE.TorusGeometry(8.5, 0.5, 6, 24, Math.PI), new THREE.MeshBasicMaterial({ color: 0x7af0ff })); arch.position.set(P.x, y + 8, gz); arch.userData.keep = true; group.add(arch);
    sign(fixed, 'Trident Gate', 6, 1.2, P.x, y + 17.5, gz + 1.7, '#0a2a4a', '#7af0ff', '#2ab0d0');
    waveFlag(group, 2.6, 1.6, 0x2ab0d0, SIDE.lGate.x + 1.4, gy(SIDE.lGate.x, SIDE.lGate.z) + 7.2, SIDE.lGate.z);
    cyl(0.12, 0.14, 7.6, marbleDk, fixed, SIDE.lGate.x, gy(SIDE.lGate.x, SIDE.lGate.z) + 3.8, SIDE.lGate.z, 5);
    glowRing(group, SIDE.lGate.x, SIDE.lGate.z, 0x7aeaff, 1.6);
    buildings++;
  }

  // ---------- Lorcan's Palace: a great dark-blue domed palace, spires, glowing windows ----------
  {
    const P = PALACE_L, y = gy(P.x, P.z), vz = P.z - 40;
    box(44, 20, 22, matP(0x3a4a6a), fixed, vz === 0 ? P.x : P.x, y + 10, vz); box(46, 1, 24, matP(0x5a6a8a), fixed, P.x, y + 20.5, vz);
    at(new THREE.Mesh(new THREE.SphereGeometry(13, 16, 8, 0, 6.28, 0, 1.57), matP(0x4a3a8a)), fixed, P.x, y + 21, vz - 2);
    for (const [dx, dz, h] of [[-24, 8, 26], [24, 8, 26], [-24, -12, 22], [24, -12, 22]]) { cyl(3.6, 4, h, matP(0x3a4a6a), fixed, P.x + dx, y + h / 2, vz + dz, 10); cone(4.4, 8, purple, fixed, P.x + dx, y + h + 4, vz + dz, 10); addCollider(P.x + dx, vz + dz, 4.4); }
    cyl(0.2, 0.25, 8, gold, fixed, P.x, y + 40, vz - 2, 5);
    for (let k = 0; k < 6; k++) { const wx = P.x - 15 + k * 6; box(2, 4, 0.3, matP(0xaef4ff), fixed, wx, y + 11, vz + 11.2); }
    box(10, 12, 0.8, black, fixed, P.x, y + 6, vz + 11.2); box(10.4, 0.8, 1, marbleDk, fixed, P.x, y + 12.2, vz + 11.2);
    sign(fixed, "Lorcan's Palace", 9, 1.6, P.x, y + 14.5, vz + 12.2, '#0a1a2a', '#7af0ff', '#2ab0d0');
    addRectCollider(P.x, vz, 46, 24, 0, 1.5); buildings++;
    for (const [dx, dz] of [[-14, 14], [14, 14], [0, 22]]) lamp(P.x + dx, P.z + dz, 1.4);
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28, x = P.x + Math.cos(a) * 26, z = P.z + Math.sin(a) * 18 + 4; if (z < vz + 16) continue; cone(2.2, 3 + (i % 2) * 2, i % 2 ? stoneDk : stone, fixed, x, gy(x, z) + 1.5, z, 5); addCollider(x, z, 1.8); }
    waveFlag(group, 3, 2, 0x7af0ff, P.x, y + 45, vz - 2);
  }

  // ---------- glowing quest things (gold rings mark the places to walk into) ----------
  SIDE.lbanners.forEach((p, i) => { crystal(p.x, p.z, 0.9, i % 2 ? 0xc08aff : 0x7af0ff, false); glowRing(group, p.x, p.z, 0xffd23a, 1.5); });
  SIDE.lpearls.forEach((p) => { const y = gy(p.x, p.z); at(new THREE.Mesh(new THREE.SphereGeometry(1.2, 8, 5, 0, 6.28, 0, 1.4), shellPink), fixed, p.x, y + 0.1, p.z); at(new THREE.Mesh(new THREE.SphereGeometry(0.5, 8, 6), pearl), fixed, p.x, y + 0.6, p.z); glowRing(group, p.x, p.z, 0xffd23a, 1.3); });
  SIDE.kelps.forEach((p, i) => { const y = gy(p.x, p.z); for (let k = 0; k < 3; k++) box(1.6, 0.3, 0.5, k % 2 ? kelp : kelpDk, fixed, p.x, y + 0.2 + k * 0.3, p.z, i + k * 0.6); glowRing(group, p.x, p.z, 0x7aff8a, 1.3); });
  SIDE.bubbles.forEach((p) => { const y = gy(p.x, p.z); cyl(0.8, 1, 0.5, stoneDk, fixed, p.x, y + 0.25, p.z, 8); glowRing(group, p.x, p.z, 0x9ae8ff, 1.6); });
  SIDE.lamps.forEach((p) => { lamp(p.x, p.z, 1.3); glowRing(group, p.x, p.z, 0xffd23a, 1.4); });
  SIDE.lshells.forEach((p) => { const y = gy(p.x, p.z); at(new THREE.Mesh(new THREE.SphereGeometry(1.4, 8, 5, 0, 6.28, 0, 1.5), shellCream), fixed, p.x, y + 0.1, p.z).scale.set(1, 0.8, 1); cone(0.5, 1.5, coralPink, fixed, p.x + 1, y + 1, p.z, 6); glowRing(group, p.x, p.z, 0xffd23a, 1.4); });
  SIDE.fishes.forEach((p) => {
    const y = gy(p.x, p.z);
    at(new THREE.Mesh(new THREE.SphereGeometry(0.7, 8, 6), matP(0xc8d8e8)), fixed, p.x, y + 1.2, p.z).scale.set(1.6, 0.8, 0.7); cone(0.5, 1, matP(0xc8d8e8), fixed, p.x - 1.4, y + 1.2, p.z, 4).rotation.z = Math.PI / 2;
    glowRing(group, p.x, p.z, 0x7aeaff, 1.3);
  });

  // ---------- signposts ----------
  const post = (x: number, z: number, text: string) => { cyl(0.15, 0.18, 3.2, marbleDk, fixed, x, gy(x, z) + 1.6, z, 5); sign(fixed, text, 4.8, 0.9, x, gy(x, z) + 3.4, z, '#1a4a6a', '#e8ffff', '#7af0ff'); };
  post(TOWN_L.x + 6, TOWN_L.z - 46, 'Palace  >'); post(C.x - 62, C.z + 20, 'Coral Gardens  <'); post(C.x + 62, C.z + 28, 'Lagoon  >'); post(PORTAL_L.x + 5, PORTAL_L.z - 4, 'Home  <');

  // ---------- the glowing ring that leads home ----------
  const portal = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(3, 0.35, 10, 36), new THREE.MeshBasicMaterial({ color: 0xffd23a }));
  const film = new THREE.Mesh(new THREE.CircleGeometry(2.8, 32), new THREE.MeshBasicMaterial({ color: 0xfff3b0, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false }));
  portal.add(ring, film); portal.position.set(PORTAL_L.x, gy(PORTAL_L.x, PORTAL_L.z) + 3.4, PORTAL_L.z); group.add(portal);
  sign(fixed, 'Way home', 5, 1, PORTAL_L.x, gy(PORTAL_L.x, PORTAL_L.z) + 7.4, PORTAL_L.z, '#2a2a22', '#ffe27a', '#e0b030');
  animated.push((t) => { portal.rotation.y = t * 0.8; ring.rotation.z = t; film.scale.setScalar(1 + Math.sin(t * 3) * 0.05); });

  // ---------- drifting bubbles over the city and swaying kelp ----------
  const drift: THREE.Mesh[] = [];
  const dg = new THREE.SphereGeometry(0.25, 6, 5), dm = new THREE.MeshBasicMaterial({ color: 0xcaf8ff, transparent: true, opacity: 0.55, depthWrite: false });
  for (let i = 0; i < 30; i++) { const m = new THREE.Mesh(dg, dm); m.userData.keep = true; group.add(m); drift.push(m); }
  animated.push((t) => {
    drift.forEach((m, i) => { const k = (t * 0.08 + i * 0.173) % 1, a = i * 2.4, r = 20 + (i * 13) % 60; const x = TOWN_L.x + Math.cos(a) * r + Math.sin(t * 0.7 + i) * 2, z = TOWN_L.z - 20 + Math.sin(a) * r * 0.8 - (i % 4) * 25; m.position.set(x, gy(x, z) + k * 16 + 0.5, z); });
    kelps.forEach((k) => { k.m.rotation.z = Math.sin(t * 0.9 + k.ph) * 0.12; k.m.rotation.x = Math.cos(t * 0.7 + k.ph) * 0.08; });
  });

  paintVertexColors(fixed);
  group.add(mergeStatic(fixed));
  registerAnimation((t) => { if (group.visible) animated.forEach((f) => f(t)); });
  scene.add(group);
  addLandDetail(group, 'L');
  return { group, update: () => {}, counts: { buildings, trees, towers } };
}

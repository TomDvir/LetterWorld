import * as THREE from 'three';
import { addLandDetail } from './groundDetail';
import { BASE_G, CRATER_G, GARDEN_G, LANDING_G, HILLS_G, NEST_G, OBSERVATORY_G, PAD_G, heightAt, smooth } from '../world/terrain';
import { GATE_F_WEST, GATE_G, LAND_G_CENTER } from '../world/lands';
import { buildGate } from './gates';
import { buildSceneryG } from './sceneryG';
import { paintVertexColors } from './cityZ';
import { mergeStatic } from './mergeStatic';

const dist = (x: number, z: number, p: { x: number; z: number }) => Math.hypot(x - p.x, z - p.z);
const mix = (a: number[], b: number[], t: number) => a.map((v, i) => v + (b[i] - v) * t);
const rgb = (c: number) => new THREE.Color(c).toArray().slice(0, 3);

/** Ground colours of the French countryside: green meadows, golden wheat, a cobbled street, a trampled camp. */
function groundColor(x: number, z: number): number[] {
  const lx = x - LAND_G_CENTER.x, lz = z - LAND_G_CENTER.z, e = Math.hypot(lx, lz);
  let c = rgb(0x7ab05a);
  c = mix(c, rgb(0x6a9e4a), 0.5 + 0.5 * Math.sin(lx * 0.021 - lz * 0.017));
  c = mix(c, rgb(0x8aba62), 0.3 + 0.3 * Math.sin(lx * 0.06 + lz * 0.05));
  c = mix(c, rgb(0xd9c46a), 0.55 * smooth(0.55, 0.8, 0.5 + 0.5 * Math.sin(lx * 0.012 + 2) * Math.cos(lz * 0.015)));   // golden wheat fields
  for (const [cx, cz, r] of HILLS_G) c = mix(c, rgb(0x8ac06a), 0.4 * (1 - smooth(r * 0.3, r, Math.hypot(lx - cx, lz - cz))));
  c = mix(c, rgb(0xb8b0a0), 1 - smooth(BASE_G.r - 10, BASE_G.r + 24, dist(x, z, BASE_G)));
  c = mix(c, rgb(0xc8c0b0), (1 - smooth(5, 11, Math.abs(z - LAND_G_CENTER.z))) * (1 - smooth(BASE_G.r + 30, BASE_G.r + 70, Math.abs(x - LAND_G_CENTER.x))));   // the cobbled street
  c = mix(c, rgb(0xb0a890), 1 - smooth(PAD_G.r - 8, PAD_G.r + 6, dist(x, z, PAD_G)));
  c = mix(c, rgb(0x9a9a7a), 1 - smooth(CRATER_G.r - 10, CRATER_G.r + 14, dist(x, z, CRATER_G)));
  c = mix(c, rgb(0x8a7a5a), 1 - smooth(NEST_G.r - 8, NEST_G.r + 8, dist(x, z, NEST_G)));
  c = mix(c, rgb(0xb0a890), 1 - smooth(LANDING_G.r - 8, LANDING_G.r + 6, dist(x, z, LANDING_G)));
  c = mix(c, rgb(0x6a8a3a), 1 - smooth(GARDEN_G.r - 22, GARDEN_G.r - 6, dist(x, z, GARDEN_G)));
  c = mix(c, rgb(0x8aba62), 1 - smooth(OBSERVATORY_G.r - 8, OBSERVATORY_G.r + 8, dist(x, z, OBSERVATORY_G)));
  c = mix(c, rgb(0xb0a890), 1 - smooth(8, 18, dist(x, z, GATE_G)));
  c = mix(c, rgb(0xb0a890), 1 - smooth(8, 18, dist(x, z, GATE_F_WEST)));
  c = mix(c, rgb(0x5a7a4a), smooth(354, 384, e));
  return c;
}

function buildTerrain(): THREE.Mesh {
  const size = 800, seg = 134;
  const g = new THREE.PlaneGeometry(size, size, seg, seg).rotateX(-Math.PI / 2).translate(LAND_G_CENTER.x, 0, LAND_G_CENTER.z);
  const pos = g.getAttribute('position');
  const cols = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    pos.setY(i, heightAt(x, z));
    const c = groundColor(x, z);
    cols[i * 3] = c[0]; cols[i * 3 + 1] = c[1]; cols[i * 3 + 2] = c[2];
  }
  g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  g.computeVertexNormals();
  return new THREE.Mesh(g, new THREE.MeshToonMaterial({ vertexColors: true }));
}

export interface LandG {
  group: THREE.Group;
  update: (time: number) => void;
  counts: { buildings: number; rocks: number; cannons: number };
}

/** The Land of G (the age of Napoleon): a French town, the battery with a balloon, a windmill, a vineyard, a battlefield and Napoleon's camp. */
export function buildLandG(scene: THREE.Scene): LandG {
  const group = new THREE.Group();
  group.add(buildTerrain());
  const fixed = new THREE.Group();
  const scenery = buildSceneryG(group, fixed);
  const east = buildGate({ x: GATE_G.x, z: GATE_G.z, yaw: -Math.PI / 2, open: ['Back to the', 'Land of F', 'walk through the gate'], tag: 'gateWallGF' });
  group.add(east.group);
  paintVertexColors(fixed);
  group.add(mergeStatic(fixed));
  addLandDetail(group, 'G');
  scene.add(group);
  return { group, update: scenery.update, counts: scenery.counts };
}

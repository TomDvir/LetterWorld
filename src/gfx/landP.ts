import * as THREE from 'three';
import { addLandDetail } from './groundDetail';
import { BAY_P, CAMP_P, FORT_P, ISLAND_P, JUNGLE_P, SEA_LEVEL_E, TOWN_P, heightAt, heightPGround, smooth } from '../world/terrain';
import { LAND_P_CENTER } from '../world/lands';
import { buildSceneryP } from './sceneryP';
import { paintVertexColors } from './cityZ';
import { mergeStatic } from './mergeStatic';
import { registerAnimation } from './anim';
import { buildIsles } from './isles';

const dist = (x: number, z: number, p: { x: number; z: number }) => Math.hypot(x - p.x, z - p.z);
const mix = (a: number[], b: number[], t: number) => a.map((v, i) => v + (b[i] - v) * t);
const rgb = (c: number) => new THREE.Color(c).toArray().slice(0, 3);

/** Ground colours of the pirate island: sand on the beach, green grass and jungle, wooden-dusty town, grey rock at the fortress, dark sea bed. */
function groundColor(x: number, z: number, h: number): number[] {
  const d = dist(x, z, LAND_P_CENTER);
  let c = rgb(0x7fb458);
  c = mix(c, rgb(0x68a24a), 0.5 + 0.5 * Math.sin((x - LAND_P_CENTER.x) * 0.03 - (z - LAND_P_CENTER.z) * 0.021));
  c = mix(c, rgb(0x3f8a45), 1 - smooth(JUNGLE_P.r - 26, JUNGLE_P.r + 6, dist(x, z, JUNGLE_P)));
  c = mix(c, rgb(0xcdbf96), 1 - smooth(TOWN_P.r - 16, TOWN_P.r + 6, dist(x, z, TOWN_P)));
  c = mix(c, rgb(0x8f948f), (1 - smooth(FORT_P.r - 6, FORT_P.r + 16, dist(x, z, FORT_P))) * 0.9);
  c = mix(c, rgb(0xb8a67a), 1 - smooth(CAMP_P.r - 12, CAMP_P.r + 6, dist(x, z, CAMP_P)));
  c = mix(c, rgb(0xdccb98), 1 - smooth(BAY_P.r - 6, BAY_P.r + 12, dist(x, z, BAY_P)));
  c = mix(c, rgb(0xeadba8), smooth(ISLAND_P.r - 34, ISLAND_P.r - 14, d) * (1 - smooth(ISLAND_P.r + 4, ISLAND_P.r + 12, d)));     // the beach
  c = mix(c, rgb(0x3f7fa0), smooth(ISLAND_P.r + 2, ISLAND_P.r + 22, d));                                                         // the sea bed
  void h;
  return c;
}

function buildTerrain(): THREE.Mesh {
  const size = 800, seg = 160;
  const g = new THREE.PlaneGeometry(size, size, seg, seg).rotateX(-Math.PI / 2).translate(LAND_P_CENTER.x, 0, LAND_P_CENTER.z);
  const pos = g.getAttribute('position');
  const cols = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), h = heightPGround(x, z);
    pos.setY(i, h);
    const c = groundColor(x, z, h);
    cols[i * 3] = c[0]; cols[i * 3 + 1] = c[1]; cols[i * 3 + 2] = c[2];
  }
  g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  g.computeVertexNormals();
  return new THREE.Mesh(g, new THREE.MeshToonMaterial({ vertexColors: true }));
}

export interface LandP {
  group: THREE.Group;
  /** The big open sea between the Land of E and the island (always drawn while you sail). */
  ocean: THREE.Mesh;
  /** The small pirate islands on the voyage (shown with the ocean). */
  isles: THREE.Group;
  update: (time: number) => void;
  counts: { buildings: number; palms: number; ships: number };
}

/** The Land of P: a pirate island in the middle of the sea, far south of the Land of E. */
export function buildLandP(scene: THREE.Scene): LandP {
  const group = new THREE.Group();
  group.add(buildTerrain());
  const fixed = new THREE.Group();
  const scenery = buildSceneryP(group, fixed);
  paintVertexColors(fixed);
  group.add(mergeStatic(fixed));
  addLandDetail(group, 'P');
  scene.add(group);
  // the ocean: from the sea of the Land of E all the way past the island
  const zFrom = 660, zTo = LAND_P_CENTER.z + 420;
  const ocean = new THREE.Mesh(new THREE.PlaneGeometry(900, zTo - zFrom, 30, 70).rotateX(-Math.PI / 2), new THREE.MeshToonMaterial({ color: 0x2a93cc }));
  ocean.position.set(LAND_P_CENTER.x, SEA_LEVEL_E - 0.03, (zFrom + zTo) / 2);
  scene.add(ocean);
  const geo = ocean.geometry as THREE.PlaneGeometry, pos = geo.getAttribute('position') as THREE.BufferAttribute, base = Float32Array.from(pos.array as Float32Array);
  let frame = 0;
  registerAnimation((t) => {
    if (!ocean.visible || (frame++ & 1)) return;
    for (let i = 0; i < pos.count; i++) { const x = base[i * 3], z = base[i * 3 + 2]; pos.setY(i, Math.sin(x * 0.045 + t * 1.2) * 0.14 + Math.sin(z * 0.06 - t * 0.9) * 0.12); }
    pos.needsUpdate = true;
  });
  void heightAt;
  const isles = buildIsles(scene);
  return { group, ocean, isles, update: scenery.update, counts: scenery.counts };
}

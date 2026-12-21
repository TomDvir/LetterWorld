import * as THREE from 'three';
import { addLandDetail } from './groundDetail';
import { wildflowers, streetLamps } from './flora';
import { COVE, HARBOUR, HILL_E, JUNGLE, NEW_SHORE, PALACE, PIER, SEA_LEVEL_E, TOWN_E, coastE, heightAt, heightEGround, smooth } from '../world/terrain';
import { GATE_D_WEST, GATE_E, GATE_E_WEST, LAND_E_CENTER } from '../world/lands';
import { buildGate } from './gates';
import { buildSceneryE } from './sceneryE';
import { paintVertexColors } from './cityZ';
import { mergeStatic } from './mergeStatic';
import { registerAnimation } from './anim';

const dist = (x: number, z: number, p: { x: number; z: number }) => Math.hypot(x - p.x, z - p.z);
const mix = (a: number[], b: number[], t: number) => a.map((v, i) => v + (b[i] - v) * t);
const rgb = (c: number) => new THREE.Color(c).toArray().slice(0, 3);

/** Ground colours of the land of the sailing ships: warm grass, sand on the beaches, stone in the town, the dark sea bed under the water. */
function groundColor(x: number, z: number, h: number): number[] {
  let c = rgb(0x8fb85a);
  c = mix(c, rgb(0x76a64a), 0.5 + 0.5 * Math.sin((x - LAND_E_CENTER.x) * 0.02 - (z - LAND_E_CENTER.z) * 0.017));
  c = mix(c, rgb(0x4f8a45), 1 - smooth(JUNGLE.r - 35, JUNGLE.r + 5, dist(x, z, JUNGLE)));
  c = mix(c, rgb(0xd6caa4), 1 - smooth(TOWN_E.r - 26, TOWN_E.r - 4, dist(x, z, TOWN_E)));
  c = mix(c, rgb(0xe3d7b2), 1 - smooth(PALACE.r - 6, PALACE.r + 6, dist(x, z, PALACE)));
  c = mix(c, rgb(0xcdbf9a), 1 - smooth(HARBOUR.r - 8, HARBOUR.r + 8, dist(x, z, HARBOUR)));
  c = mix(c, rgb(0xe8d9a8), 1 - smooth(NEW_SHORE.r - 10, NEW_SHORE.r + 14, dist(x, z, NEW_SHORE)) * 0.8);
  c = mix(c, rgb(0xdccb98), 1 - smooth(COVE.r - 8, COVE.r + 14, dist(x, z, COVE)));
  c = mix(c, rgb(0x8a8f7a), smooth(10, 30, h) * (1 - smooth(HILL_E.r * 0.9, HILL_E.r, dist(x, z, HILL_E))));
  const coast = coastE(x);
  c = mix(c, rgb(0xeadba8), smooth(coast - 34, coast - 12, z) * (1 - smooth(coast - 2, coast + 6, z)));    // the beach
  c = mix(c, rgb(0x3f7fa0), smooth(coast - 4, coast + 18, z));                                              // the sea bed
  c = mix(c, rgb(0xc9bd98), 1 - smooth(8, 18, dist(x, z, GATE_E)));
  c = mix(c, rgb(0xc9bd98), 1 - smooth(8, 18, dist(x, z, GATE_D_WEST)));
  if (h > 1.0 && Math.hypot(x - LAND_E_CENTER.x, z - LAND_E_CENTER.z) > 354) c = mix(c, rgb(0x8f948f), smooth(354, 384, Math.hypot(x - LAND_E_CENTER.x, z - LAND_E_CENTER.z)));
  return c;
}

function buildTerrain(): THREE.Mesh {
  const size = 800, seg = 160;
  const g = new THREE.PlaneGeometry(size, size, seg, seg).rotateX(-Math.PI / 2).translate(LAND_E_CENTER.x, 0, LAND_E_CENTER.z);
  const pos = g.getAttribute('position');
  const cols = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), h = heightEGround(x, z);
    pos.setY(i, h);
    const c = groundColor(x, z, h);
    cols[i * 3] = c[0]; cols[i * 3 + 1] = c[1]; cols[i * 3 + 2] = c[2];
  }
  g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  g.computeVertexNormals();
  return new THREE.Mesh(g, new THREE.MeshToonMaterial({ vertexColors: true }));
}

export interface LandE {
  group: THREE.Group;
  setEGateOpen: (open: boolean) => void;
  update: (time: number) => void;
  counts: { buildings: number; trees: number; ships: number };
}

/** The Land of E (about the year 1492): a harbour town with ships, a lighthouse, the sea in the south, a palm jungle, an island village and a pirate cove. */
export function buildLandE(scene: THREE.Scene): LandE {
  const group = new THREE.Group();
  group.add(buildTerrain());
  const fixed = new THREE.Group();
  const scenery = buildSceneryE(group, fixed);
  wildflowers(group, LAND_E_CENTER.x, LAND_E_CENTER.z, 30, 330, 2800, (x, z) => heightAt(x, z) > 1.2 && z < LAND_E_CENTER.z + 40, [0xff6a5a, 0xffd23a, 0xff8ac8, 0xffffff], 5);
  const east = buildGate({ x: GATE_E.x, z: GATE_E.z, yaw: -Math.PI / 2, open: ['Back to the', 'Land of D', 'walk through the gate'], tag: 'gateWallEE' });
  group.add(east.group);
  const west = buildGate({ x: GATE_E_WEST.x, z: GATE_E_WEST.z, yaw: Math.PI / 2, closed: ['Sealed gate', 'Win the letter E', 'The Land of F is behind it!'], open: ['Land of F', 'this way!', 'walk through the gate'], tag: 'gateWallEW' });
  group.add(west.group);
  paintVertexColors(fixed);
  group.add(mergeStatic(fixed));
  // the sea: a big blue sheet that gently moves
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(1000, 520, 50, 26).rotateX(-Math.PI / 2), new THREE.MeshToonMaterial({ color: 0x2f9fd8, transparent: true, opacity: 0.86 }));
  sea.position.set(LAND_E_CENTER.x, SEA_LEVEL_E, LAND_E_CENTER.z + 150 + 260);
  group.add(sea);
  const seaGeo = sea.geometry as THREE.PlaneGeometry, seaPos = seaGeo.getAttribute('position') as THREE.BufferAttribute, seaBase = Float32Array.from(seaPos.array as Float32Array);
  registerAnimation((t) => {                                                                          // the waves roll in
    for (let i = 0; i < seaPos.count; i++) { const x = seaBase[i * 3], z = seaBase[i * 3 + 2]; seaPos.setY(i, Math.sin(x * 0.045 + t * 1.2) * 0.14 + Math.sin(z * 0.06 - t * 0.9) * 0.12); }
    seaPos.needsUpdate = true;
  });
  void PIER;
  addLandDetail(group, 'E');
  scene.add(group);
  return { group, setEGateOpen: west.setOpen, update: (t: number) => { sea.position.y = SEA_LEVEL_E + Math.sin(t * 0.8) * 0.08; scenery.update(t); }, counts: scenery.counts };
}

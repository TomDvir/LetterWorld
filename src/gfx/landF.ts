import * as THREE from 'three';
import { addLandDetail } from './groundDetail';
import { CANYON, DRY_GULCH, HIDEOUT, MINE_F, RANCH, STATION_F, TOWN_F, heightAt, smooth } from '../world/terrain';
import { GATE_E_WEST, GATE_F, GATE_F_WEST, LAND_F_CENTER } from '../world/lands';
import { buildGate } from './gates';
import { buildSceneryF } from './sceneryF';
import { paintVertexColors } from './cityZ';
import { mergeStatic } from './mergeStatic';

const dist = (x: number, z: number, p: { x: number; z: number }) => Math.hypot(x - p.x, z - p.z);
const mix = (a: number[], b: number[], t: number) => a.map((v, i) => v + (b[i] - v) * t);
const rgb = (c: number) => new THREE.Color(c).toArray().slice(0, 3);

/** Ground colours of the Wild West: sandy desert with darker patches, packed dirt in town, red rock in the canyon. */
function groundColor(x: number, z: number): number[] {
  const e = Math.hypot(x - LAND_F_CENTER.x, z - LAND_F_CENTER.z);
  let c = rgb(0xe2c48a);
  c = mix(c, rgb(0xd4b078), 0.5 + 0.5 * Math.sin((x - LAND_F_CENTER.x) * 0.021 - (z - LAND_F_CENTER.z) * 0.017));
  c = mix(c, rgb(0xcfa86a), 0.3 + 0.3 * Math.sin((x - LAND_F_CENTER.x) * 0.06 + (z - LAND_F_CENTER.z) * 0.05));
  c = mix(c, rgb(0xb89a68), 1 - smooth(TOWN_F.r - 10, TOWN_F.r + 24, dist(x, z, TOWN_F)));
  c = mix(c, rgb(0xa8885a), (1 - smooth(5, 11, Math.abs(z - LAND_F_CENTER.z))) * (1 - smooth(TOWN_F.r + 30, TOWN_F.r + 70, Math.abs(x - LAND_F_CENTER.x))));   // the street
  c = mix(c, rgb(0xc9a878), 1 - smooth(STATION_F.r - 8, STATION_F.r + 6, dist(x, z, STATION_F)));
  c = mix(c, rgb(0xb8643c), 1 - smooth(CANYON.r - 10, CANYON.r + 14, dist(x, z, CANYON)));
  c = mix(c, rgb(0xa8583a), 1 - smooth(HIDEOUT.r - 8, HIDEOUT.r + 8, dist(x, z, HIDEOUT)));
  c = mix(c, rgb(0xb89060), 1 - smooth(DRY_GULCH.r - 8, DRY_GULCH.r + 6, dist(x, z, DRY_GULCH)));
  c = mix(c, rgb(0x9a8a70), 1 - smooth(MINE_F.r - 8, MINE_F.r + 8, dist(x, z, MINE_F)));
  c = mix(c, rgb(0xb89868), 1 - smooth(RANCH.r - 10, RANCH.r + 6, dist(x, z, RANCH)));
  c = mix(c, rgb(0xb89868), 1 - smooth(8, 18, dist(x, z, GATE_F)));
  c = mix(c, rgb(0xb89868), 1 - smooth(8, 18, dist(x, z, GATE_E_WEST)));
  c = mix(c, rgb(0xb89868), 1 - smooth(8, 18, dist(x, z, GATE_F_WEST)));
  c = mix(c, rgb(0xa86a4a), smooth(354, 384, e));
  return c;
}

function buildTerrain(): THREE.Mesh {
  const size = 800, seg = 134;
  const g = new THREE.PlaneGeometry(size, size, seg, seg).rotateX(-Math.PI / 2).translate(LAND_F_CENTER.x, 0, LAND_F_CENTER.z);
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

export interface LandF {
  group: THREE.Group;
  setFGateOpen: (open: boolean) => void;
  update: (time: number) => void;
  counts: { buildings: number; trees: number; train: number };
}

/** The Land of F (the Wild West): a dusty frontier town, a railway station with a train, a corral, an old mine and a gold canyon with an outlaw hideout. */
export function buildLandF(scene: THREE.Scene): LandF {
  const group = new THREE.Group();
  group.add(buildTerrain());
  const fixed = new THREE.Group();
  const scenery = buildSceneryF(group, fixed);
  const east = buildGate({ x: GATE_F.x, z: GATE_F.z, yaw: -Math.PI / 2, open: ['Back to the', 'Land of E', 'walk through the gate'], tag: 'gateWallFE' });
  group.add(east.group);
  const west = buildGate({ x: GATE_F_WEST.x, z: GATE_F_WEST.z, yaw: Math.PI / 2, closed: ['Sealed gate', 'Win the letter F', 'The Land of G is behind it!'], open: ['Land of G', 'this way!', 'walk through the gate'], tag: 'gateWallFW' });
  group.add(west.group);
  paintVertexColors(fixed);
  group.add(mergeStatic(fixed));
  addLandDetail(group, 'F');
  scene.add(group);
  return { group, setFGateOpen: west.setOpen, update: scenery.update, counts: scenery.counts };
}

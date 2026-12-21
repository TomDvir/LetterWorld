import * as THREE from 'three';
import { addLandDetail } from './groundDetail';
import { wildflowers, streetLamps } from './flora';
import { CASTLE, DARK_FOREST, FARMLAND, KNIGHT_CAMP, LAIR, PEAK, TOWN_D, heightAt, smooth } from '../world/terrain';
import { GATE_D, GATE_D_WEST, LAND_D_CENTER } from '../world/lands';
import { buildGate } from './gates';
import { buildSceneryD } from './sceneryD';
import { paintVertexColors } from './cityZ';
import { mergeStatic } from './mergeStatic';

const dist = (x: number, z: number, p: { x: number; z: number }) => Math.hypot(x - p.x, z - p.z);
const mix = (a: number[], b: number[], t: number) => a.map((v, i) => v + (b[i] - v) * t);
const rgb = (c: number) => new THREE.Color(c).toArray().slice(0, 3);

/** Ground colours of the dragon kingdom: green meadows, cobbles in the town, dark forest floor, bare rock on Dragon's Peak. */
function groundColor(x: number, z: number, h: number): number[] {
  const e = Math.hypot(x - LAND_D_CENTER.x, z - LAND_D_CENTER.z);
  let c = rgb(0x7aa65a);
  c = mix(c, rgb(0x5f9050), 0.5 + 0.5 * Math.sin((x - LAND_D_CENTER.x) * 0.02 - (z - LAND_D_CENTER.z) * 0.017));
  c = mix(c, rgb(0xe2c36a), 1 - smooth(FARMLAND.r - 24, FARMLAND.r - 4, dist(x, z, FARMLAND)));
  c = mix(c, rgb(0x3f6a42), 1 - smooth(DARK_FOREST.r - 30, DARK_FOREST.r + 5, dist(x, z, DARK_FOREST)));
  c = mix(c, rgb(0xb9b4a6), 1 - smooth(TOWN_D.r - 24, TOWN_D.r - 4, dist(x, z, TOWN_D)));
  c = mix(c, rgb(0xa9a49a), 1 - smooth(CASTLE.r - 6, CASTLE.r + 4, dist(x, z, CASTLE)));
  c = mix(c, rgb(0x8a6a4a), 1 - smooth(KNIGHT_CAMP.r - 6, KNIGHT_CAMP.r + 4, dist(x, z, KNIGHT_CAMP)));
  c = mix(c, rgb(0x6d6a68), 1 - smooth(LAIR.r - 6, LAIR.r + 4, dist(x, z, LAIR)));
  c = mix(c, rgb(0x8a8680), smooth(8, 30, h) * (1 - smooth(PEAK.r * 0.9, PEAK.r, dist(x, z, PEAK))));       // rock on the mountain
  c = mix(c, rgb(0xb9b4a6), 1 - smooth(8, 18, dist(x, z, GATE_D)));
  c = mix(c, rgb(0x8f948f), smooth(354, 384, e));
  return c;
}

function buildTerrain(): THREE.Mesh {
  const size = 800, seg = 134;
  const g = new THREE.PlaneGeometry(size, size, seg, seg).rotateX(-Math.PI / 2).translate(LAND_D_CENTER.x, 0, LAND_D_CENTER.z);
  const pos = g.getAttribute('position');
  const cols = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), h = heightAt(x, z);
    pos.setY(i, h);
    const c = groundColor(x, z, h);
    cols[i * 3] = c[0]; cols[i * 3 + 1] = c[1]; cols[i * 3 + 2] = c[2];
  }
  g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  g.computeVertexNormals();
  return new THREE.Mesh(g, new THREE.MeshToonMaterial({ vertexColors: true }));
}

export interface LandD {
  group: THREE.Group;
  update: (time: number) => void;
  setDGateOpen: (open: boolean) => void;
  counts: { buildings: number; trees: number; towers: number };
}

/** The Land of D: the ground, the gate back to the Land of B and (from stage D2) the castle town. */
export function buildLandD(scene: THREE.Scene): LandD {
  const group = new THREE.Group();
  group.add(buildTerrain());
  const fixed = new THREE.Group();
  const scenery = buildSceneryD(group, fixed);
  wildflowers(group, LAND_D_CENTER.x, LAND_D_CENTER.z, 30, 330, 3500, (x, z) => heightAt(x, z) > 0.6, [0xffd23a, 0xff8ac8, 0xffffff, 0x8ab8ff], 4);
  const east = buildGate({ x: GATE_D.x, z: GATE_D.z, yaw: -Math.PI / 2, open: ['Back to the', 'Land of B', 'walk through the gate'], tag: 'gateWallDE' });
  group.add(east.group);
  const west = buildGate({ x: GATE_D_WEST.x, z: GATE_D_WEST.z, yaw: Math.PI / 2, closed: ['Sealed gate', 'Win the letter D', 'The Land of E is behind it!'], open: ['Land of E', 'this way!', 'walk through the gate'], tag: 'gateWallDW' });
  group.add(west.group);
  paintVertexColors(fixed);
  group.add(mergeStatic(fixed));
  addLandDetail(group, 'D');
  scene.add(group);
  return { group, update: scenery.update, setDGateOpen: west.setOpen, counts: scenery.counts };
}

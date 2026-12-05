import * as THREE from 'three';
import { mergeStatic } from './mergeStatic';
import { addCollider } from '../world/colliders';
import { CITY_HALL, FACTORIES, PARK, STATION, TOWER_PLAZA, heightAt, smooth } from '../world/terrain';
import { GATE_Z, LAND_Z_CENTER } from '../world/lands';
import { buildCity, paintVertexColors, type CityZ } from './cityZ';
import { wildflowers, streetLamps } from './flora';

const matCache = new Map<number, THREE.MeshToonMaterial>();
/** Shared materials: same colour, same material. Lets mergeStatic join many meshes into one. */
export const matZ = (c: number) => { let m = matCache.get(c); if (!m) { m = new THREE.MeshToonMaterial({ color: c }); matCache.set(c, m); } return m; };
const dist = (x: number, z: number, p: { x: number; z: number }) => Math.hypot(x - p.x, z - p.z);
const mix = (a: number[], b: number[], t: number) => a.map((v, i) => v + (b[i] - v) * t);
const rgb = (c: number) => new THREE.Color(c).toArray().slice(0, 3);

/** Ground colours of the modern city: asphalt, paved plazas, factory yards, the park, grass and rock at the edge. */
function groundColor(x: number, z: number): number[] {
  const e = Math.hypot(x - LAND_Z_CENTER.x, z - LAND_Z_CENTER.z);
  let c = rgb(0xa8c88a);                                                           // grass outside the city
  c = mix(c, rgb(0x8e949c), 1 - smooth(304, 329, e));                              // asphalt inside
  c = mix(c, rgb(0xd9dde2), 1 - smooth(CITY_HALL.r - 8, CITY_HALL.r + 4, dist(x, z, CITY_HALL)));
  c = mix(c, rgb(0xb8bec6), 1 - smooth(TOWER_PLAZA.r - 6, TOWER_PLAZA.r + 4, dist(x, z, TOWER_PLAZA)));
  for (const f of FACTORIES) c = mix(c, rgb(0xa0a6ae), 1 - smooth(f.r - 6, f.r + 4, dist(x, z, f)));
  c = mix(c, rgb(0x78b86a), 1 - smooth(PARK.r - 8, PARK.r + 2, dist(x, z, PARK)));
  c = mix(c, rgb(0xc4c8cc), 1 - smooth(STATION.r - 8, STATION.r + 2, dist(x, z, STATION)));
  c = mix(c, rgb(0xd9dde2), 1 - smooth(8, 18, dist(x, z, GATE_Z)));
  if (x > GATE_Z.x && x < LAND_Z_CENTER.x - 150) c = mix(c, rgb(0x8e949c), 1 - smooth(2.5, 4, Math.abs(z)));   // the street from the gate into the city
  c = mix(c, rgb(0x9aa0a6), smooth(354, 384, e));
  return c;
}

function buildTerrain(): THREE.Mesh {
  const size = 800, seg = 134;
  const g = new THREE.PlaneGeometry(size, size, seg, seg).rotateX(-Math.PI / 2).translate(LAND_Z_CENTER.x, 0, LAND_Z_CENTER.z);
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

export interface LandZ { group: THREE.Group; update: (time: number) => void; counts: CityZ['counts']; carCircles: CityZ['carCircles']; train: CityZ['train']; setFactoryRebooted: CityZ['setFactoryRebooted']; setControlRoomOpen: CityZ['setControlRoomOpen'] }

/** The Land of Z: the ground, the gate back to the Land of C and the whole modern city. */
export function buildLandZ(scene: THREE.Scene): LandZ {
  const group = new THREE.Group();
  group.add(buildTerrain());
  const fixed = new THREE.Group();
  const city = buildCity(group, fixed);
  paintVertexColors(fixed);
  group.add(mergeStatic(fixed));   // the special places of the city
  streetLamps(group, GATE_Z.x + 12, LAND_Z_CENTER.x - 150, 0, 22);
  for (const c of city.chunks) group.add(mergeStatic(c));   // the skyscraper blocks, in chunks

  // the gate back to the Land of C: always open, steel and concrete, with a golden glow between the pillars
  const gate = new THREE.Group();
  const concrete = matZ(0xcfd3d8), steel = matZ(0x59616d), accent = matZ(0x2f9bdc);
  [-4.2, 4.2].forEach((x) => {
    const pil = new THREE.Mesh(new THREE.BoxGeometry(2.4, 9, 2.4), concrete); pil.position.set(x, 4.5, 0); gate.add(pil);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.6, 2.5), accent); stripe.position.set(x, 7.5, 0); gate.add(stripe);
  });
  const top = new THREE.Mesh(new THREE.BoxGeometry(11.5, 1.6, 2.2), steel); top.position.set(0, 9.8, 0); gate.add(top);
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 2.6, 6), steel); post.position.set(0, 1.3, 4.5); gate.add(post);
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256;
  const g2 = cv.getContext('2d')!;
  g2.fillStyle = '#e8f1fa'; g2.fillRect(0, 0, 512, 256);
  g2.strokeStyle = '#2f9bdc'; g2.lineWidth = 14; g2.strokeRect(7, 7, 498, 242);
  g2.fillStyle = '#1f2a3a'; g2.textAlign = 'center'; g2.textBaseline = 'middle';
  g2.font = '900 64px "Lilita One", system-ui, sans-serif'; g2.fillText('Back to the', 256, 88); g2.fillText('Land of C', 256, 160);
  g2.font = '900 34px "Lilita One", system-ui, sans-serif'; g2.fillStyle = '#2f9bdc'; g2.fillText('walk through the gate', 256, 222);
  const board = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.1, 0.2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv) }));
  board.position.set(0, 3.3, 4.6); board.userData.keep = true; gate.add(board);
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(7.4, 9), new THREE.MeshBasicMaterial({ color: 0xffd23a, transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false }));
  glow.position.set(0, 4.8, 0); glow.userData.keep = true; gate.add(glow);
  gate.position.set(GATE_Z.x, heightAt(GATE_Z.x, GATE_Z.z), GATE_Z.z);
  gate.rotation.y = Math.PI / 2;   // the front faces east, into the city
  const merged = mergeStatic(gate);
  merged.position.copy(gate.position); merged.rotation.copy(gate.rotation);
  group.add(merged);
  [-4.2, 4.2].forEach((o) => addCollider(GATE_Z.x, GATE_Z.z + o, 1.4));
  addCollider(GATE_Z.x + 4.5, GATE_Z.z, 0.5);

  scene.add(group);
  return { group, counts: city.counts, carCircles: city.carCircles, train: city.train, update: city.update, setFactoryRebooted: city.setFactoryRebooted, setControlRoomOpen: city.setControlRoomOpen };
}

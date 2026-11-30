import * as THREE from 'three';
import { mergeStatic } from './mergeStatic';
import { addCollider } from '../world/colliders';
import { BANDIT_CAMP, COLOSSEUM, FORUM, WOLF_HILLS, heightAt, smooth } from '../world/terrain';
import { GATE_C, LAND_C_CENTER } from '../world/lands';

const matCache = new Map<number, THREE.MeshToonMaterial>();
const mat = (c: number) => { let m = matCache.get(c); if (!m) { m = new THREE.MeshToonMaterial({ color: c }); matCache.set(c, m); } return m; };
const dist = (x: number, z: number, p: { x: number; z: number }) => Math.hypot(x - p.x, z - p.z);
const mix = (a: number[], b: number[], t: number) => a.map((v, i) => v + (b[i] - v) * t);
const rgb = (c: number) => new THREE.Color(c).toArray().slice(0, 3);

/** Ground colours of the Roman land: dry grass, hills, paved forum, arena sand, camp dirt, rocky edge. */
function groundColor(x: number, z: number): number[] {
  let c = rgb(0x9ccb6a);
  c = mix(c, rgb(0x7aa85a), 1 - smooth(WOLF_HILLS.r - 40, WOLF_HILLS.r, dist(x, z, WOLF_HILLS)));
  c = mix(c, rgb(0xd8cdb4), 1 - smooth(FORUM.r - 8, FORUM.r + 6, dist(x, z, FORUM)));
  c = mix(c, rgb(0xe8d09a), 1 - smooth(COLOSSEUM.r - 4, COLOSSEUM.r + 6, dist(x, z, COLOSSEUM)));
  c = mix(c, rgb(0xc8a878), 1 - smooth(BANDIT_CAMP.r - 6, BANDIT_CAMP.r + 6, dist(x, z, BANDIT_CAMP)));
  c = mix(c, rgb(0xd8cdb4), 1 - smooth(8, 18, dist(x, z, GATE_C)));
  const e = Math.hypot(x - LAND_C_CENTER.x, z - LAND_C_CENTER.z);
  c = mix(c, rgb(0xa89a8a), smooth(225, 255, e));
  return c;
}

function buildTerrain(): THREE.Mesh {
  const size = 560, seg = 112;
  const g = new THREE.PlaneGeometry(size, size, seg, seg).rotateX(-Math.PI / 2).translate(LAND_C_CENTER.x, 0, LAND_C_CENTER.z);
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

export interface LandC { group: THREE.Group; update: (time: number) => void; counts: { buildings: number } }

/** The Land of C (stage C1: the ground and the gate back to the Land of A; the town comes in the next stage). */
export function buildLandC(scene: THREE.Scene): LandC {
  const group = new THREE.Group();
  group.add(buildTerrain());

  // the gate back to the Land of A: always open, with a golden glow between the pillars
  const gate = new THREE.Group();
  const marble = mat(0xf0e8d8), marbleDk = mat(0xcfc4ac);
  [-4.2, 4.2].forEach((x) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.3, 9, 12), marble); col.position.set(x, 4.5, 0); gate.add(col);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(3, 0.8, 3), marbleDk); cap.position.set(x, 9.4, 0); gate.add(cap);
    const base = new THREE.Mesh(new THREE.BoxGeometry(3, 0.6, 3), marbleDk); base.position.set(x, 0.3, 0); gate.add(base);
  });
  const top = new THREE.Mesh(new THREE.BoxGeometry(11.5, 1.6, 2.2), marble); top.position.set(0, 10.2, 0); gate.add(top);
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.2, 2.6, 6), mat(0x8a5a2b)); post.position.set(0, 1.3, 4.5); gate.add(post);
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256;
  const g2 = cv.getContext('2d')!;
  g2.fillStyle = '#f0e2c0'; g2.fillRect(0, 0, 512, 256);
  g2.strokeStyle = '#a2362b'; g2.lineWidth = 14; g2.strokeRect(7, 7, 498, 242);
  g2.fillStyle = '#2b1d14'; g2.textAlign = 'center'; g2.textBaseline = 'middle';
  g2.font = '900 64px "Lilita One", system-ui, sans-serif'; g2.fillText('Back to the', 256, 88); g2.fillText('Land of A', 256, 160);
  g2.font = '900 34px "Lilita One", system-ui, sans-serif'; g2.fillStyle = '#a2362b'; g2.fillText('walk through the gate', 256, 222);
  const board = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.1, 0.2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv) }));
  board.position.set(0, 3.3, 4.6); board.userData.keep = true; gate.add(board);
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(7.4, 9), new THREE.MeshBasicMaterial({ color: 0xffd23a, transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false }));
  glow.position.set(0, 4.8, 0); glow.userData.keep = true; gate.add(glow);
  gate.position.set(GATE_C.x, heightAt(GATE_C.x, GATE_C.z), GATE_C.z);
  gate.rotation.y = Math.PI / 2; // the front faces east, into the land
  const merged = mergeStatic(gate);
  merged.position.copy(gate.position); merged.rotation.copy(gate.rotation);
  group.add(merged);
  // pillars are obstacles; the gap between them is free to walk through
  [-4.2, 4.2].forEach((o) => addCollider(GATE_C.x, GATE_C.z + o, 1.4));
  addCollider(GATE_C.x + 4.5, GATE_C.z, 0.5);

  scene.add(group);
  return { group, counts: { buildings: 0 }, update: () => {} };
}

import * as THREE from 'three';
import { addLandDetail } from './groundDetail';
import { wildflowers, streetLamps } from './flora';
import { mergeStatic } from './mergeStatic';
import { addCollider, removeColliders } from '../world/colliders';
import { BEAR_WOODS, FARMS, FORGE, HILLFORT, MOOT, heightAt, smooth } from '../world/terrain';
import { GATE_A_WEST, GATE_B, GATE_B_WEST, LAND_B_CENTER } from '../world/lands';
import { buildGate } from './gates';
import { roadDistanceB } from '../world/placesB';
import { buildSceneryB } from './sceneryB';
import { paintVertexColors } from './cityZ';

const matCache = new Map<number, THREE.MeshToonMaterial>();
/** Shared materials: same colour, same material (so they can be merged). */
export const matB = (c: number) => { let m = matCache.get(c); if (!m) { m = new THREE.MeshToonMaterial({ color: c }); matCache.set(c, m); } return m; };
const dist = (x: number, z: number, p: { x: number; z: number }) => Math.hypot(x - p.x, z - p.z);
const mix = (a: number[], b: number[], t: number) => a.map((v, i) => v + (b[i] - v) * t);
const rgb = (c: number) => new THREE.Color(c).toArray().slice(0, 3);

/** Ground colours of the Bronze Age land: golden grass, trodden earth in the village, wheat fields, dark woods, rock at the edge. */
function groundColor(x: number, z: number): number[] {
  const e = Math.hypot(x - LAND_B_CENTER.x, z - LAND_B_CENTER.z);
  let c = rgb(0xb9c46a);                                                               // golden-green grass
  c = mix(c, rgb(0x8fb35a), 0.5 + 0.5 * Math.sin((x - LAND_B_CENTER.x) * 0.02 + (z - LAND_B_CENTER.z) * 0.015));   // patches of greener grass
  c = mix(c, rgb(0xe4c872), 1 - smooth(FARMS.r - 24, FARMS.r - 4, dist(x, z, FARMS)));   // wheat fields
  c = mix(c, rgb(0x5f8f4a), 1 - smooth(BEAR_WOODS.r - 30, BEAR_WOODS.r + 5, dist(x, z, BEAR_WOODS)));   // woods floor
  c = mix(c, rgb(0xcfb287), 1 - smooth(MOOT.r - 20, MOOT.r - 2, dist(x, z, MOOT)));     // trodden earth in the village
  c = mix(c, rgb(0xc9a877), 1 - smooth(FORGE.r - 4, FORGE.r + 8, dist(x, z, FORGE)));
  c = mix(c, rgb(0xa89870), 1 - smooth(HILLFORT.r - 6, HILLFORT.r + 6, dist(x, z, HILLFORT)));   // bare hilltop
  c = mix(c, rgb(0xcfb287), 1 - smooth(8, 18, dist(x, z, GATE_B)));
  c = mix(c, rgb(0xcfb287), 1 - smooth(2.2, 3.6, roadDistanceB(x, z)));                  // dirt roads
  c = mix(c, rgb(0x9a9486), smooth(354, 384, e));                                        // rock at the edge
  return c;
}

function buildTerrain(): THREE.Mesh {
  const size = 800, seg = 134;
  const g = new THREE.PlaneGeometry(size, size, seg, seg).rotateX(-Math.PI / 2).translate(LAND_B_CENTER.x, 0, LAND_B_CENTER.z);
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

function signTexture(lines: string[], bg: string, border: string, ink: string, accent: string): THREE.CanvasTexture {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256;
  const g = cv.getContext('2d')!;
  g.fillStyle = bg; g.fillRect(0, 0, 512, 256);
  g.strokeStyle = border; g.lineWidth = 14; g.strokeRect(7, 7, 498, 242);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = ink; g.font = '900 62px "Lilita One", system-ui, sans-serif';
  g.fillText(lines[0], 256, 78); g.fillText(lines[1], 256, 150);
  g.fillStyle = accent; g.font = '900 34px "Lilita One", system-ui, sans-serif'; g.fillText(lines[2], 256, 218);
  return new THREE.CanvasTexture(cv);
}

export interface LandB {
  group: THREE.Group;
  update: (time: number) => void;
  /** The west gate of the Land of B (it stands in the Land of B): opens when the letter B is won. */
  setBGateOpen: (open: boolean) => void;
  /** The west gate of the Land of A (it stands in the Land of A's valley): opens when the letter A is won. */
  setAGateOpen: (open: boolean) => void;
  counts: { buildings: number; trees: number; fields: number; stones: number; huts: number };
}

/** The Land of B: the ground and its two gates. (The village and the rest come in the next stage.) */
export function buildLandB(scene: THREE.Scene): LandB {
  const group = new THREE.Group();
  group.add(buildTerrain());
  const fixed = new THREE.Group();
  const scenery = buildSceneryB(group, fixed);
  wildflowers(group, LAND_B_CENTER.x, LAND_B_CENTER.z, 30, 330, 3500, (x, z) => heightAt(x, z) > 0.6, [0xffd23a, 0xffffff, 0xb78aff], 2);

  // ----- the sealed stone gate on the west edge of the Land of A: opens when the letter A is won -----
  const stone = matB(0x8b8176), stoneDk = matB(0x6f6a60), wood = matB(0x8a5a2b);
  const gate = new THREE.Group();
  [-4.2, 4.2].forEach((x) => {
    const pil = new THREE.Mesh(new THREE.BoxGeometry(2.4, 9, 2.4), stone); pil.position.set(x, 4.5, 0); gate.add(pil);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(3, 0.8, 3), stoneDk); cap.position.set(x, 9.3, 0); gate.add(cap);
  });
  const top = new THREE.Mesh(new THREE.BoxGeometry(11.5, 1.6, 2.2), stone); top.position.set(0, 8.6, 0); gate.add(top);
  for (let i = 0; i < 5; i++) { const s = new THREE.Mesh(new THREE.BoxGeometry(1.7, 7.6 - (i % 2) * 0.4, 1.2), i % 2 ? stoneDk : stone); s.position.set(-3.4 + i * 1.7, 3.8, 0); s.userData.keep = true; s.userData.part = 'slab'; gate.add(s); }
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.2, 2.6, 6), wood); post.position.set(0, 1.3, 4.5); gate.add(post);
  const closedTex = signTexture(['Sealed gate', 'Win the letter A', 'The Land of B is behind it!'], '#c9985a', '#5e3b25', '#2b1d14', '#c23a2b');
  const openTex = signTexture(['Land of B', 'this way!', 'walk through the gate'], '#f0e2c0', '#a2362b', '#2b1d14', '#a2362b');
  const boardMat = new THREE.MeshBasicMaterial({ map: closedTex });
  const board = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.1, 0.2), boardMat); board.position.set(0, 3.3, 4.6); board.userData.keep = true; board.userData.part = 'board'; gate.add(board);
  const portal = new THREE.Mesh(new THREE.PlaneGeometry(7.4, 8), new THREE.MeshBasicMaterial({ color: 0xffd23a, transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false }));
  portal.position.set(0, 4.2, 0); portal.visible = false; portal.userData.keep = true; portal.userData.part = 'portal'; gate.add(portal);
  gate.position.set(GATE_A_WEST.x, heightAt(GATE_A_WEST.x, GATE_A_WEST.z), GATE_A_WEST.z);
  gate.rotation.y = Math.atan2(-GATE_A_WEST.x, -GATE_A_WEST.z);   // the front faces the valley
  const gateMerged = mergeStatic(gate);
  gateMerged.position.copy(gate.position); gateMerged.rotation.copy(gate.rotation);
  group.add(gateMerged);
  const keptSlabs = gateMerged.children.filter((c) => c.userData.part === 'slab') as THREE.Mesh[];
  const keptPortal = gateMerged.children.find((c) => c.userData.part === 'portal') as THREE.Mesh;
  const keptBoard = gateMerged.children.find((c) => c.userData.part === 'board') as THREE.Mesh;
  let open = false;
  const setAGateOpen = (o: boolean) => {
    if (o === open) return;
    open = o;
    keptSlabs.forEach((m) => { m.visible = !o; });
    if (keptPortal) keptPortal.visible = o;
    if (keptBoard) { (keptBoard.material as THREE.MeshBasicMaterial).map = o ? openTex : closedTex; (keptBoard.material as THREE.MeshBasicMaterial).needsUpdate = true; }
    if (o) removeColliders('gateWallAW');
  };
  {
    const fx = Math.cos(gate.rotation.y), fz = -Math.sin(gate.rotation.y);
    [-5, -3, -1, 1, 3, 5].forEach((off) => addCollider(GATE_A_WEST.x + fx * off, GATE_A_WEST.z + fz * off, 1.4, 'gateWallAW'));
    addCollider(GATE_A_WEST.x + Math.sin(gate.rotation.y) * 4.5, GATE_A_WEST.z + Math.cos(gate.rotation.y) * 4.5, 0.5);
  }

  // ----- the gate at the east edge of the Land of B: a wooden gate trimmed with bronze, always open, leads back to the Land of A -----
  const bronze = matB(0xc98a2e), timber = matB(0x7a5230), timberDk = matB(0x5e3b25);
  const gb = new THREE.Group();
  [-4.2, 4.2].forEach((x) => {
    const pil = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.1, 9, 10), timber); pil.position.set(x, 4.5, 0); gb.add(pil);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(1.15, 10, 8), bronze); cap.position.set(x, 9.3, 0); gb.add(cap);
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 0.4, 10), bronze); ring.position.set(x, 6, 0); gb.add(ring);
  });
  const beam = new THREE.Mesh(new THREE.BoxGeometry(11.5, 1.1, 1.2), timberDk); beam.position.set(0, 8.9, 0); gb.add(beam);
  const trim = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.25, 1.3), bronze); trim.position.set(0, 8.2, 0); gb.add(trim);
  const post2 = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.2, 2.6, 6), timber); post2.position.set(0, 1.3, 4.5); gb.add(post2);
  const board2 = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.1, 0.2), new THREE.MeshBasicMaterial({ map: signTexture(['Back to the', 'Land of A', 'walk through the gate'], '#f0e2c0', '#7a5230', '#2b1d14', '#a2362b') }));
  board2.position.set(0, 3.3, 4.6); board2.userData.keep = true; gb.add(board2);
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(7.4, 8), new THREE.MeshBasicMaterial({ color: 0xffd23a, transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false }));
  glow.position.set(0, 4.2, 0); glow.userData.keep = true; gb.add(glow);
  gb.position.set(GATE_B.x, heightAt(GATE_B.x, GATE_B.z), GATE_B.z);
  gb.rotation.y = -Math.PI / 2;     // the front faces west, into the land
  const gbm = mergeStatic(gb);
  gbm.position.copy(gb.position); gbm.rotation.copy(gb.rotation);
  group.add(gbm);
  [-4.2, 4.2].forEach((off) => addCollider(GATE_B.x, GATE_B.z + off, 1.2));
  addCollider(GATE_B.x - 4.5, GATE_B.z, 0.5);

  paintVertexColors(fixed);
  group.add(mergeStatic(fixed));   // the village and everything standing in the land: a few draw calls
  const west = buildGate({ x: GATE_B_WEST.x, z: GATE_B_WEST.z, yaw: Math.PI / 2, closed: ['Sealed gate', 'Win the letter B', 'The Land of D is behind it!'], open: ['Land of D', 'this way!', 'walk through the gate'], tag: 'gateWallBW' });
  group.add(west.group);
  addLandDetail(group, 'B');
  scene.add(group);
  return { group, update: scenery.update, setAGateOpen, setBGateOpen: west.setOpen, counts: { buildings: scenery.counts.buildings, trees: scenery.counts.trees, fields: scenery.counts.fields, stones: scenery.counts.stones, huts: scenery.counts.huts } };
}

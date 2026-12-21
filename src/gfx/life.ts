import * as THREE from 'three';
import { PONDS, WATER_Y } from '../world/hamlets';
import { landAt, LAND_B_CENTER, LAND_C_CENTER, LAND_D_CENTER, LAND_E_CENTER, LAND_F_CENTER, LAND_G_CENTER, LAND_P_CENTER, LAND_Z_CENTER, LAND_I_CENTER, LAND_J_CENTER, LAND_H_CENTER, LAND_K_CENTER, LAND_L_CENTER, LAND_M_CENTER, LAND_N_CENTER, LAND_O_CENTER, LAND_Q_CENTER, LAND_R_CENTER, LAND_S_CENTER, LAND_T_CENTER, LAND_U_CENTER, LAND_V_CENTER, LAND_W_CENTER, LAND_X_CENTER, LAND_Y_CENTER } from '../world/lands';
import { heightAt } from '../world/terrain';

const FLAME_COLORS = new Set([0xff8a2e, 0xff7a1f]);
const CENTER = { A: { x: 0, z: 0 }, B: LAND_B_CENTER, C: LAND_C_CENTER, D: LAND_D_CENTER, E: LAND_E_CENTER, F: LAND_F_CENTER, G: LAND_G_CENTER, P: LAND_P_CENTER, Z: LAND_Z_CENTER, I: LAND_I_CENTER, J: LAND_J_CENTER, H: LAND_H_CENTER, K: LAND_K_CENTER, L: LAND_L_CENTER, M: LAND_M_CENTER, N: LAND_N_CENTER, O: LAND_O_CENTER, Q: LAND_Q_CENTER, R: LAND_R_CENTER, S: LAND_S_CENTER, T: LAND_T_CENTER, U: LAND_U_CENTER, V: LAND_V_CENTER, W: LAND_W_CENTER, X: LAND_X_CENTER, Y: LAND_Y_CENTER };

export interface Life { update: (t: number, hx: number, hz: number) => void; counts: { flames: number; birds: number; ponds: number } }

/**
 * Things that make the lands feel alive: flickering fires, shallow ponds with water that gently moves, and a flock of birds
 * circling over the land you are in.
 */
export function buildLife(scene: THREE.Scene): Life {
  // ----- flames: every glowing fire (camp fires, the forge, the stone circle) flickers -----
  const flames: { m: THREE.Mesh; sy: number; sx: number; i: number }[] = [];
  scene.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || !m.userData.keep || m.userData.base !== undefined) return;
    const mat = m.material as THREE.MeshBasicMaterial;
    if (mat.isMeshBasicMaterial && !mat.transparent && FLAME_COLORS.has(mat.color.getHex())) flames.push({ m, sy: m.scale.y, sx: m.scale.x, i: flames.length });
  });

  // ----- ponds -----
  const water: THREE.Mesh[] = [];
  const waterMat = new THREE.MeshToonMaterial({ color: 0x4fb3e8, transparent: true, opacity: 0.78, depthWrite: false });
  const group = new THREE.Group();
  for (const p of PONDS) {
    const w = new THREE.Mesh(new THREE.CircleGeometry(p.r * 0.64 + 0.5, 36).rotateX(-Math.PI / 2), waterMat);
    w.position.set(p.x, WATER_Y, p.z); w.renderOrder = 2; group.add(w); water.push(w);
    for (let k = 0; k < 14; k++) {                                   // reeds round the edge
      const a = k * 0.449, r = p.r * 0.64 + 2 + (k % 3);
      const reed = new THREE.Mesh(new THREE.ConeGeometry(0.12, 1.8 + (k % 3) * 0.4, 5), new THREE.MeshToonMaterial({ color: 0x6b8f3a }));
      const x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r;
      reed.position.set(x, heightAt(x, z) + 0.9, z); group.add(reed);
    }
  }
  scene.add(group);

  // ----- birds -----
  const N = 18;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, 0.35, -1.1, 0.25, 0, 0, 0, -0.35, 0, 0, 0.35, 0, 0, -0.35, 1.1, 0.25, 0]), 3));
  geo.computeVertexNormals();
  const birds = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ color: 0x2b2f3a, side: THREE.DoubleSide, fog: true }), N);
  birds.frustumCulled = false; scene.add(birds);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), p3 = new THREE.Vector3(), sc = new THREE.Vector3(), e = new THREE.Euler();

  const update = (t: number, hx: number, hz: number) => {
    for (const f of flames) {
      const k = 1 + Math.sin(t * 9 + f.i * 2.1) * 0.14 + Math.sin(t * 23 + f.i) * 0.06;
      f.m.scale.set(f.sx * (1.02 - (k - 1) * 0.5), f.sy * k, f.m.scale.z);
    }
    waterMat.opacity = 0.74 + Math.sin(t * 1.4) * 0.04;
    for (const w of water) w.scale.setScalar(1 + Math.sin(t * 0.9 + w.position.x) * 0.012);
    const c = CENTER[landAt(hx, hz)];
    for (let i = 0; i < N; i++) {                                    // a flock circles over the land in two rings
      const ring = i % 2 ? 170 : 110, sp = (i % 2 ? 0.045 : 0.06) * (1 + (i % 3) * 0.08), a = t * sp + i * 0.9;
      const x = c.x + Math.cos(a) * ring + Math.sin(i * 3.1) * 30, z = c.z + Math.sin(a) * ring + Math.cos(i * 2.3) * 30;
      const y = 48 + (i % 5) * 6 + Math.sin(t * 0.4 + i) * 3, flap = 0.3 + 0.7 * Math.abs(Math.sin(t * 6 + i));
      q.setFromEuler(e.set(0, -a, 0));
      birds.setMatrixAt(i, m4.compose(p3.set(x, y, z), q, sc.set(1.6, 1.6 * flap + 0.2, 1.6)));
    }
    birds.instanceMatrix.needsUpdate = true;
  };
  update(0, 0, 0);
  return { update, counts: { flames: flames.length, birds: N, ponds: PONDS.length } };
}

import * as THREE from 'three';
import { mergeStatic } from './mergeStatic';

/** Things that move by themselves in the world: wind in the trees, waving flags, turning windmills, rocking ships, rising smoke. */
const anims: ((t: number) => void)[] = [];
/** Register something that changes with the time (seconds). */
export function registerAnimation(fn: (t: number) => void) { anims.push(fn); }
/** How many things are animated (for tests). */
export const animationCount = () => anims.length;
/** Called once per picture by the game. */
export function runAnimations(t: number) { windUniform.value = t; for (const f of anims) f(t); }

/** The wind: one clock for every swaying tree (a shader reads it). */
export const windUniform = { value: 0 };

/** Make a material sway in the wind: the higher a point is above the root, the more it moves; every instance has its own timing. */
export function applyWind(mat: THREE.Material, strength = 1): THREE.Material {
  const m = mat.clone();
  m.onBeforeCompile = (shader) => {
    shader.uniforms.windTime = windUniform;
    shader.vertexShader = 'uniform float windTime;\n' + shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        float wph = instanceMatrix[3].x * 0.13 + instanceMatrix[3].z * 0.11;
      #else
        float wph = 0.0;
      #endif
      float wsw = (sin(windTime * 1.5 + wph) * 0.06 + sin(windTime * 2.9 + wph * 1.7) * 0.03) * ${strength.toFixed(2)};
      transformed.x += wsw * max(position.y, 0.0) * 0.4;
      transformed.z += wsw * max(position.y, 0.0) * 0.25;`);
  };
  m.customProgramCacheKey = () => 'wind' + strength;
  return m;
}

/** Merge a little group into a few draw calls, but keep it movable (a windmill's sails, a ship). The result sits where `root` was. */
export function movable(root: THREE.Object3D): THREE.Group {
  const pos = root.position.clone(), rot = root.rotation.clone(), sc = root.scale.clone();
  root.position.set(0, 0, 0); root.rotation.set(0, 0, 0); root.scale.set(1, 1, 1);
  const g = mergeStatic(root);
  g.position.copy(pos); g.rotation.copy(rot); g.scale.copy(sc);
  return g;
}

/** A flag that waves: a cloth with a few segments that ripples. `map` is an optional picture. */
export function waveFlag(parent: THREE.Object3D, w: number, h: number, color: number, x: number, y: number, z: number, ry = 0, map?: THREE.Texture): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(w, h, 8, 3);
  const mat = new THREE.MeshBasicMaterial({ color: map ? 0xffffff : color, map, side: THREE.DoubleSide });
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z); m.rotation.y = ry; m.userData.keep = true;
  parent.add(m);
  const base = Array.from(geo.getAttribute('position').array as Float32Array);
  const ph = x * 0.37 + z * 0.21;
  registerAnimation((t) => {
    const p = geo.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const bx = base[i * 3], by = base[i * 3 + 1], k = (bx / w + 0.5);                // 0 at the pole, 1 at the free end
      p.setZ(i, Math.sin(t * 5 + bx * 2.2 + ph) * 0.18 * w * 0.35 * k);
      p.setY(i, by + Math.sin(t * 4 + bx * 1.7 + ph) * 0.05 * h * k);
    }
    p.needsUpdate = true;
  });
  return m;
}

/** Rising smoke: a few soft puffs above every chimney, drawn with one call. */
export function chimneySmoke(group: THREE.Object3D, spots: { x: number; y: number; z: number }[], color = 0xe4e7eb): void {
  if (!spots.length) return;
  const per = 4, n = spots.length * per;
  const im = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.6, depthWrite: false }), n);
  im.frustumCulled = false; group.add(im);
  const o = new THREE.Object3D();
  registerAnimation((t) => {
    for (let s = 0; s < spots.length; s++) for (let k = 0; k < per; k++) {
      const f = (t * 0.22 + k / per + s * 0.37) % 1;                                  // 0 at the chimney, 1 high up
      o.position.set(spots[s].x + Math.sin(t * 0.7 + s + k) * 0.5 * f + f * 1.6, spots[s].y + f * 5.5, spots[s].z + Math.cos(t * 0.6 + k) * 0.4 * f);
      o.scale.setScalar(0.25 + f * 0.9 * (1 - f * 0.3)); o.updateMatrix(); im.setMatrixAt(s * per + k, o.matrix);
    }
    im.instanceMatrix.needsUpdate = true;
  });
}

/** Make a flame or a glowing thing flicker. */
export function flicker(mesh: THREE.Mesh, seed = 0) {
  const sx = mesh.scale.x, sy = mesh.scale.y, sz = mesh.scale.z;
  registerAnimation((t) => { const k = 1 + Math.sin(t * 9 + seed * 2.1) * 0.14 + Math.sin(t * 23 + seed) * 0.06; mesh.scale.set(sx * (1.02 - (k - 1) * 0.5), sy * k, sz); });
}

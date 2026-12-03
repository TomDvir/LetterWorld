import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { animationCount, applyWind, chimneySmoke, flicker, registerAnimation, runAnimations, waveFlag, windUniform } from '../../src/gfx/anim';

describe('animations', () => {
  it('runAnimations calls everything registered with the time, and sets the wind clock', () => {
    const before = animationCount(); const seen: number[] = [];
    registerAnimation((t) => seen.push(t)); runAnimations(2.5);
    expect(animationCount()).toBe(before + 1); expect(seen).toEqual([2.5]); expect(windUniform.value).toBe(2.5);
  });
  it('wind makes a copy of the material (the shared one stays still) that reads the wind clock', () => {
    const base = new THREE.MeshToonMaterial({ color: 0x00ff00 }); const w = applyWind(base, 1.5) as THREE.MeshToonMaterial;
    expect(w).not.toBe(base); expect(w.color.getHex()).toBe(0x00ff00); expect(base.onBeforeCompile.toString()).not.toContain('windTime');
    const shader: any = { uniforms: {}, vertexShader: '#include <begin_vertex>' }; w.onBeforeCompile(shader, null as any);
    expect(shader.uniforms.windTime).toBe(windUniform); expect(shader.vertexShader).toContain('instanceMatrix');
  });
  it('a flag ripples: its free end moves over time, the pole side stays', () => {
    const g = new THREE.Group(); const f = waveFlag(g, 4, 2, 0xff0000, 0, 0, 0);
    const pos = f.geometry.getAttribute('position') as THREE.BufferAttribute;
    const z = (i: number) => pos.getZ(i);
    runAnimations(0.3); const endA = z(8), poleA = z(0);
    runAnimations(1.1); const endB = z(8), poleB = z(0);
    expect(Math.abs(endA - endB)).toBeGreaterThan(0.01); expect(poleA).toBeCloseTo(0, 5); expect(poleB).toBeCloseTo(0, 5);
  });
  it('smoke rises and flames flicker', () => {
    const g = new THREE.Group(); chimneySmoke(g, [{ x: 0, y: 10, z: 0 }]);
    const im = g.children[0] as THREE.InstancedMesh; expect(im.count).toBe(4);
    runAnimations(0); const m = new THREE.Matrix4(), p = new THREE.Vector3(); im.getMatrixAt(0, m); const y0 = p.setFromMatrixPosition(m).y;
    runAnimations(1.0); im.getMatrixAt(0, m); const y1 = p.setFromMatrixPosition(m).y;
    expect(y0).toBeGreaterThanOrEqual(10); expect(Math.abs(y1 - y0)).toBeGreaterThan(0.2);
    const fl = new THREE.Mesh(new THREE.ConeGeometry(1, 2), new THREE.MeshBasicMaterial()); flicker(fl);
    runAnimations(0.1); const s1 = fl.scale.y; runAnimations(0.37); expect(fl.scale.y).not.toBe(s1);
  });
});

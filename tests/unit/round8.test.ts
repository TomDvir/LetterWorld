import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { Enemy } from '../../src/combat/enemy';
import { Projectile, Weapons } from '../../src/combat/weapons';
import { Target } from '../../src/combat/target';
import { gableRoof } from '../../src/gfx/roofs';
import { addRectCollider, clearColliders, overlaps } from '../../src/world/colliders';

describe('tough ones (elite enemies)', () => {
  it('have more health, hit harder, are a bit faster and pay three times as much; it stays after a respawn', () => {
    const a = new Enemy('wolf', 0, 0), b = new Enemy('wolf', 0, 0).makeElite();
    expect(b.elite).toBe(true); expect(b.maxHp).toBeGreaterThan(a.maxHp * 2); expect(b.cfg.damage).toBeGreaterThan(a.cfg.damage);
    expect(b.cfg.speed).toBeGreaterThan(a.cfg.speed); expect(b.cfg.coins[0]).toBe(a.cfg.coins[0] * 3);
    b.takeDamage(99999); b.respawn(); expect(b.hp).toBe(b.maxHp);
    expect(b.makeElite().maxHp).toBe(b.maxHp);                                              // only once
  });
});

describe('weapons do not go through walls', () => {
  it('an arrow stops at a solid thing; a sword blow is blocked by a wall in the way', () => {
    const p = new Projectile(0, 0, 1, 0, 10, 30, 20); const t = new Target('x', 10, 0, 50);
    p.update(0.2, [t], undefined, (x) => x > 3); p.update(0.5, [t], undefined, (x) => x > 3);
    expect(p.done).toBe(true); expect(t.hp).toBe(50);
    const w = new Weapons(); const e = new Target('y', 1.5, 0, 50);
    const r = w.attack({ x: 0, z: 0, aimX: 1, aimZ: 0, targets: [e], spawnProjectile: () => {}, blocked: () => true });
    expect(r.hits.length).toBe(0); expect(e.hp).toBe(50);
    const w2 = new Weapons(); const r2 = w2.attack({ x: 0, z: 0, aimX: 1, aimZ: 0, targets: [e], spawnProjectile: () => {}, blocked: () => false });
    expect(r2.hits.length).toBe(1);
  });
});

describe('roofs and houses', () => {
  it('a gable roof is one closed prism: its ridge is the given height above the wall top and it overhangs by the given amount', () => {
    const m = gableRoof(10, 8, 3, 0.5, new THREE.MeshBasicMaterial());
    m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox!;
    expect(b.max.y).toBeCloseTo(3, 5); expect(b.min.y).toBeLessThan(0); expect(b.min.y).toBeGreaterThan(-0.6);
    expect(b.max.x - b.min.x).toBeCloseTo(11, 5);       // ridge along x: length plus both overhangs
    expect(b.max.z - b.min.z).toBeCloseTo(9, 5);        // across the slope: span plus both overhangs
  });
  it('a rectangle collider is solid on the walls and at the corners, and free just outside', () => {
    clearColliders(); addRectCollider(0, 0, 10, 8, 0.6, 1.6);
    const c = Math.cos(0.6), s = Math.sin(0.6);
    const at = (lx: number, lz: number) => [lx * c + lz * s, -lx * s + lz * c] as const;
    for (const [lx, lz] of [[4.6, 3.6], [-4.6, 3.6], [4.6, -3.6], [0, 3.6], [4.6, 0], [0, 0]]) { const [x, z] = at(lx, lz); expect(overlaps(x, z, 0.5), `${lx},${lz}`).toBe(true); }
    for (const [lx, lz] of [[7.4, 0], [0, 6.4], [7.4, 6.4]]) { const [x, z] = at(lx, lz); expect(overlaps(x, z, 0.5), `${lx},${lz}`).toBe(false); }
    clearColliders();
  });
});

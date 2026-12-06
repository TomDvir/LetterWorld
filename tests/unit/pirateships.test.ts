import { describe, expect, it } from 'vitest';
import { PirateShip, pirateRoutes, stepBall, SHIP_HP, SHIP_RADIUS, type Ball } from '../../src/combat/pirateShips';
import { heightAt } from '../../src/world/terrain';

const hero = (x: number, z: number, sailing = true) => ({ x, z, hp: 100, sailing });
describe('pirate ships', () => {
  it('sail on real sea, patrol their route, and sink and come back', () => {
    for (const r of pirateRoutes()) for (const p of r) expect(heightAt(p.x, p.z)).toBeLessThan(-1);
    const s = new PirateShip(pirateRoutes()[0], 0); const x0 = s.x, z0 = s.z;
    for (let i = 0; i < 200; i++) s.update(0.1, hero(0, 0, false), () => { throw new Error('should not fire'); });
    expect(Math.hypot(s.x - x0, s.z - z0)).toBeGreaterThan(30);
    s.hurt(SHIP_HP); expect(s.dead).toBe(true);
    for (let i = 0; i < 1000 && s.dead; i++) s.update(0.1, hero(0, 0, false), () => {});
    expect(s.dead).toBe(false); expect(s.hp).toBe(SHIP_HP);
  });
  it('chase a sailing hero and fire cannonballs; cannonballs hurt', () => {
    const s = new PirateShip(pirateRoutes()[0], 0); const shots: number[][] = [];
    const h = hero(s.x + 40, s.z);
    for (let i = 0; i < 100; i++) s.update(0.1, h, (x, z, dx, dz) => shots.push([x, z, dx, dz]));
    expect(shots.length).toBeGreaterThan(0);
    let dmg = 0; const target = { x: 10, z: 0, hp: 100, takeDamage: (n: number) => { dmg += n; } };
    const b: Ball = { x: 0, z: 0, dx: 1, dz: 0, speed: 16, damage: 9, friendly: false, travelled: 0, done: false };
    for (let i = 0; i < 60; i++) stepBall(b, 0.1, target, [], () => {}); expect(dmg).toBe(9);
  });
  it('the hero cannonball sinks a ship in a few hits', () => {
    const s = new PirateShip(pirateRoutes()[0], 0); let hits = 0;
    for (let k = 0; k < 5 && !s.dead; k++) {
      const b: Ball = { x: s.x - 20, z: s.z, dx: 1, dz: 0, speed: 20, damage: 45, friendly: true, travelled: 0, done: false };
      for (let i = 0; i < 40; i++) stepBall(b, 0.1, hero(0, 0) as any, [s], () => { hits++; });
    }
    expect(s.dead).toBe(true); expect(hits).toBeLessThanOrEqual(4); expect(SHIP_RADIUS).toBeGreaterThan(4);
  });
});

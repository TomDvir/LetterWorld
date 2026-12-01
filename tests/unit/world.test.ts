import { describe, expect, it } from 'vitest';
import { ARENA, MEADOW, VOLCANO, WORLD_RADIUS, clampToWorld, heightAt, volcanoHeight } from '../../src/world/terrain';
import { CAMPFIRE, PLACES, SAFE_RADIUS, SPAWNS, TELEPORTS, WAKE_POINT, inSafeZone, zoneAt } from '../../src/world/zones';
import { addCollider, clearColliders, pushOut } from '../../src/world/colliders';
import { HeroBody } from '../../src/hero/heroBody';
import { Enemy } from '../../src/combat/enemy';
import { Rng } from '../../src/core/rng';

describe('terrain', () => {
  it('the village, arena and meadow are flat', () => {
    for (const [x, z] of [[0, 0], [20, 10], [-18, -15], [ARENA.x, ARENA.z], [ARENA.x + 20, ARENA.z], [MEADOW.x, MEADOW.z], [MEADOW.x + 6, MEADOW.z - 5]]) {
      expect(Math.abs(heightAt(x, z)), `${x},${z}`).toBeLessThan(0.01);
    }
  });
  it('the volcano is about 38 m at the rim, with a bowl-shaped crater', () => {
    const rim = volcanoHeight(VOLCANO.craterR);
    expect(rim).toBeGreaterThan(36); expect(rim).toBeLessThan(41);
    expect(volcanoHeight(0)).toBeLessThan(rim - 6);
    expect(volcanoHeight(VOLCANO.r + 1)).toBe(0);
  });
  it('slopes are walkable (at most about 40 degrees) everywhere on the volcano', () => {
    let steepest = 0;
    for (let a = 0; a < Math.PI * 2; a += 0.3) for (let r = 15; r < VOLCANO.r; r += 3) {
      const x = VOLCANO.x + Math.cos(a) * r, z = VOLCANO.z + Math.sin(a) * r;
      const g = Math.abs(heightAt(x + 1, z) - heightAt(x, z));
      steepest = Math.max(steepest, g);
    }
    expect(steepest).toBeLessThan(0.85);
  });
  it('is deterministic', () => { expect(heightAt(33.3, -71.1)).toBe(heightAt(33.3, -71.1)); });
  it('the world wall keeps points inside the valley', () => {
    const [x, z] = clampToWorld(600, 0);
    expect(Math.hypot(x, z)).toBeCloseTo(WORLD_RADIUS);
    expect(clampToWorld(10, 10)).toEqual([10, 10]);
  });
});

describe('zones and places', () => {
  it('every teleport spot is inside the zone it is named after', () => {
    expect(zoneAt(TELEPORTS.village.x, TELEPORTS.village.z)?.id).toBe('village');
    expect(zoneAt(TELEPORTS.forest.x, TELEPORTS.forest.z)?.id).toBe('forest');
    expect(zoneAt(TELEPORTS.cave.x, TELEPORTS.cave.z)?.id).toBe('cave');
    expect(zoneAt(TELEPORTS.volcano.x, TELEPORTS.volcano.z)?.id).toBe('volcano');
    expect(zoneAt(TELEPORTS.valley.x, TELEPORTS.valley.z)?.id).toBe('valley');
    expect(zoneAt(TELEPORTS.arena.x, TELEPORTS.arena.z)?.id).toBe('arena');
  });
  it('the hero wakes up inside the village next to the campfire', () => {
    expect(inSafeZone(WAKE_POINT.x, WAKE_POINT.z)).toBe(true);
    expect(Math.hypot(WAKE_POINT.x - CAMPFIRE.x, WAKE_POINT.z - CAMPFIRE.z)).toBeLessThan(8);
  });
  it('no animal lives in the village, all live inside the valley', () => {
    expect(SPAWNS.length).toBeGreaterThanOrEqual(12);
    expect(SPAWNS.length).toBeLessThanOrEqual(14);   // fewer animals than at first (playtest 1: too many)
    const boars = SPAWNS.filter(([t]) => t === 'boar').length, cats = SPAWNS.filter(([t]) => t === 'cat').length;
    expect(boars).toBeGreaterThanOrEqual(3); expect(cats).toBeGreaterThanOrEqual(3);   // the quest needs 3 of each
    for (const [i, a] of SPAWNS.entries()) for (const b of SPAWNS.slice(i + 1)) expect(Math.hypot(a[1] - b[1], a[2] - b[2]), `${a} / ${b}`).toBeGreaterThan(25);   // spread out: never a pile
    for (const [, x, z] of SPAWNS) {
      expect(inSafeZone(x, z)).toBe(false);
      expect(Math.hypot(x, z)).toBeLessThan(WORLD_RADIUS - 20);
    }
  });
  it('story places exist and are inside the valley', () => {
    for (const p of Object.values(PLACES)) expect(Math.hypot(p.x, p.z)).toBeLessThan(WORLD_RADIUS);
  });
  it('animals do not chase the hero inside the village', () => {
    const hero = new HeroBody(WAKE_POINT.x, WAKE_POINT.z);
    const boar = new Enemy('boar', SAFE_RADIUS + 5, 0);
    for (let i = 0; i < 120; i++) boar.update(1 / 60, hero, new Rng(1));
    expect(boar.phase).toBe('idle');
  });
});

describe('collisions', () => {
  it('the hero cannot walk through a hut', () => {
    clearColliders();
    addCollider(0, -5, 3);
    const h = new HeroBody(0, 0);
    for (let i = 0; i < 120; i++) h.update(1 / 60, { forward: 1, right: 0, jump: false }, 0); // walk toward -z
    expect(Math.hypot(h.x - 0, h.z + 5)).toBeGreaterThanOrEqual(3.5 - 0.05);
    clearColliders();
  });
  it('pushOut leaves free points alone', () => {
    clearColliders();
    addCollider(10, 10, 2);
    expect(pushOut(0, 0)).toEqual([0, 0]);
    clearColliders();
  });
});

describe('walking on slopes', () => {
  it('the hero stays on the ground when walking up and down the volcano', () => {
    const h = new HeroBody(VOLCANO.x, VOLCANO.z + VOLCANO.r - 5);
    let airborne = 0;
    for (let i = 0; i < 60 * 12; i++) {
      h.update(1 / 60, { forward: 1, right: 0, jump: false }, 0); // toward -z: up toward the crater
      if (!h.grounded) airborne++;
    }
    expect(h.y).toBeGreaterThan(20);
    expect(airborne).toBe(0);
    for (let i = 0; i < 60 * 8; i++) {
      h.update(1 / 60, { forward: -1, right: 0, jump: false }, 0); // back down
      if (!h.grounded) airborne++;
    }
    expect(airborne).toBe(0);
  });
});

describe('camera and obstacles', () => {
  it('the camera is pushed out of a tree trunk behind the hero', async () => {
    const { CameraRig } = await import('../../src/hero/cameraRig');
    clearColliders();
    const r = new CameraRig();
    const free = r.compute(0, 0, 0).pos;
    addCollider(free[0], free[2], 1);            // a trunk exactly where the camera would be
    const moved = r.compute(0, 0, 0).pos;
    expect(Math.hypot(moved[0] - free[0], moved[2] - free[2])).toBeGreaterThan(1.5);
    clearColliders();
  });
});

describe('nobody gets stuck inside packed obstacles', () => {
  it('pushOut finds a free spot even between many overlapping obstacles', async () => {
    const { addCollider, clearColliders, overlaps, pushOut } = await import('../../src/world/colliders');
    clearColliders();
    for (let i = 0; i < 40; i++) addCollider(50 + (i % 8) * 0.9, 50 + Math.floor(i / 8) * 0.9, 1.2);   // a thick clump
    const [x, z] = pushOut(53.2, 52, 0.5);
    expect(overlaps(x, z, 0.5)).toBe(false);
    clearColliders();
  });
});

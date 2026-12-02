import { test, expect } from '@playwright/test';

const watch = (page: any) => {
  const errors: string[] = [];
  page.on('console', (m: any) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e: any) => errors.push(String(e)));
  return errors;
};
const ready = (page: any) => page.waitForFunction(() => (window as any).__lw?.ready === true, null, { timeout: 40000 });
const st = (page: any) => page.evaluate(() => (window as any).__lw.state());

test('nobody starts or arrives inside something solid: every teleport spot, wake-up spot, gate arrival and person', async ({ page }) => {
  const errors = watch(page);
  await page.goto('/?empty=1&start=A');
  await ready(page);
  const stuck = await page.evaluate(() => {
    const l = (window as any).__lw; const bad: string[] = [];
    for (const n of l.teleportNames()) { l.teleportTo(n); l.advance(0.1); if (l.heroStuck()) bad.push('teleport ' + n); }
    const spots: [string, number, number][] = [['A wake', 0, 4.5], ['C wake', 1500, 9], ['Z wake', 3000, 9], ['arrive A', 369, 30], ['arrive C', 1166, 0], ['arrive C (from Z)', 1834, 0], ['arrive Z', 2666, 0]];
    for (const [name, x, z] of spots) { l.teleport(x, z); l.advance(0.1); if (l.heroStuck()) bad.push(name); }
    for (const n of l.state().npcs) { l.teleport(n.x + 1.8, n.z + 1.8); l.advance(0.1); if (l.heroStuck()) bad.push('next to ' + n.id); }
    return bad;
  });
  expect(stuck).toEqual([]);
  expect(errors).toEqual([]);
});

test('people are solid: walking into somebody stops you in front of them', async ({ page }) => {
  const errors = watch(page);
  await page.goto('/?z=1&empty=1&start=A');
  await ready(page);
  const r = await page.evaluate(() => {
    const l = (window as any).__lw;
    const zed = l.state().npcs.find((n: any) => n.id === 'zed');
    l.teleport(zed.x, zed.z + 8); l.setCamera(0, 0.25); l.setKey('KeyW', true); l.advance(3); l.setKey('KeyW', false);
    const h = l.state().hero;
    return Math.hypot(h.x - zed.x, h.z - zed.z);
  });
  expect(r).toBeGreaterThan(1.1);
  expect(errors).toEqual([]);
});

test('driving cars are solid, and animals and robots cannot stand inside the hero', async ({ page }) => {
  test.setTimeout(90000);
  const errors = watch(page);
  await page.goto('/?z=1&empty=1&start=A');
  await ready(page);
  const minCar = await page.evaluate(() => {
    const l = (window as any).__lw;
    l.teleport(3072, -50); l.setCamera(0, 0.25);                 // in the lane of the cars on the street east of the tower
    let min = 99;
    for (let i = 0; i < 600; i++) {
      l.advance(0.05);
      const h = l.state().hero;
      for (const c of l.carCircles()) min = Math.min(min, Math.hypot(h.x - c.x, h.z - c.z) - c.r);
    }
    return min;
  });
  expect(minCar).toBeGreaterThan(0.3);                            // never inside a car
  const d = await page.evaluate(() => {
    const l = (window as any).__lw;
    l.teleport(3150, -50); l.advance(0.1);
    l.spawnEnemyNear('guardrobot', 0.2, 0.2); l.advance(0.1);
    const s = l.state(); const g = s.targets.find((t: any) => t.kind === 'guardrobot');
    return Math.hypot(g.x - s.hero.x, g.z - s.hero.z);
  });
  expect(d).toBeGreaterThan(1.4);
  expect(errors).toEqual([]);
});

test('on hills the hero shadow lies on the ground, and animals walk around trees and rocks instead of through them', async ({ page }) => {
  test.setTimeout(120000);
  const errors = watch(page);
  await page.goto('/?lands=1&start=A'); await ready(page);
  const r = await page.evaluate(() => {
    const l = (window as any).__lw;
    const off: number[] = [];
    for (const [x, z] of [[1330, 100], [1380, 60], [1290, 150], [1400, 110], [1250, 90]]) { l.teleport(x, z); l.advance(0.3); const s = l.state(); off.push(Math.abs(s.shadowY - s.ground - 0.04)); }
    // wolves chase the hero around the Wolf Hills for a minute: how often is one inside a tree or rock?
    l.teleport(1330, 100); l.advance(0.2);
    let inside = 0, samples = 0;
    for (let i = 0; i < 1200; i++) {
      l.setCamera(i * 0.02, 0.3); l.setKey('KeyW', i % 60 < 40);
      l.advance(1 / 20);
      for (const t of l.state().targets) { if (t.kind !== 'wolf' || t.dead) continue; samples++; if (l.blockedAt(t.x, t.z)) inside++; }
    }
    l.setKey('KeyW', false);
    return { off: Math.max(...off), inside, samples };
  });
  expect(r.off).toBeLessThan(0.01);                    // the shadow is on the ground (it used to stay at height 0 and vanish on hills)
  expect(r.inside / r.samples).toBeLessThan(0.002);    // animals are not inside solid things (it was 1 in 100)
  expect(errors).toEqual([]);
});

test('the camera never sits inside the leaves of a tree, also in the dense Bear Woods and the Wolf Hills', async ({ page }) => {
  test.setTimeout(150000);
  const errors = watch(page);
  await page.goto('/?lands=1&b=1&empty=1&start=A'); await ready(page);
  const bad = await page.evaluate(() => {
    const l = (window as any).__lw; let n = 0, total = 0;
    for (const [cx, cz] of [[-1670, 100], [-1700, 60], [1330, 100], [100, 15]]) {
      for (let k = 0; k < 60; k++) {
        const a = k * 2.399, r = 5 + (k * 7) % 60;
        l.teleport(cx + Math.cos(a) * r, cz + Math.sin(a) * r);
        for (const yaw of [0, 1.6, 3.1, 4.7]) { l.setCamera(yaw + k * 0.1, 0.3); l.advance(0.05); total++; if (l.cameraInLeaves()) n++; }
      }
    }
    return { n, total };
  });
  expect(bad.n).toBe(0);
  expect(errors).toEqual([]);
});

test('you can see your shields and your vest on the letter (and they show up after loading a game)', async ({ page }) => {
  test.setTimeout(100000);
  const errors = watch(page);
  await page.goto('/?lands=1&b=1&z=1&empty=1&start=A'); await ready(page);
  expect(await page.evaluate(() => (window as any).__lw.armorPieces())).toBe(0);
  await page.evaluate(() => { const l = (window as any).__lw; l.teleportTo('village'); l.setCamera(2.6, 0.2); l.advance(0.3); });
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'test-results/shield-none.png' });
  await page.evaluate(() => (window as any).__lw.giveGear('shield'));
  expect(await page.evaluate(() => (window as any).__lw.armorPieces())).toBe(1);
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'test-results/shield-roman.png' });
  await page.evaluate(() => (window as any).__lw.giveGear('bronze_shield'));
  await page.evaluate(() => (window as any).__lw.giveGear('vest'));
  expect(await page.evaluate(() => (window as any).__lw.armorPieces())).toBe(3);
  await page.evaluate(() => { const l = (window as any).__lw; l.setCamera(0.5, 0.2); l.advance(0.3); });
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'test-results/shield-all-back.png' });
  await page.evaluate(() => { const l = (window as any).__lw; l.setCamera(Math.PI + 0.5, 0.2); l.advance(0.3); });
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'test-results/shield-all-front.png' });
  await page.evaluate(() => (window as any).__lw.save());
  await page.goto('/'); await page.click('#continue'); await ready(page);
  expect(await page.evaluate(() => (window as any).__lw.armorPieces())).toBe(3);
  expect(errors).toEqual([]);
});

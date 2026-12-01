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

import { test, expect } from '@playwright/test';

const watch = (page: any) => {
  const errors: string[] = [];
  page.on('console', (m: any) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e: any) => errors.push(String(e)));
  return errors;
};
const ready = (page: any) => page.waitForFunction(() => (window as any).__lw?.ready === true, null, { timeout: 40000 });
const go = (page: any, x: number, z: number, yaw: number, pitch = 0.28) => page.evaluate(([a, b, c, d]: number[]) => { const l = (window as any).__lw; l.teleport(a, b); l.setCamera(c, d); l.advance(0.3); }, [x, z, yaw, pitch]);

test('the lands have more: second villages, a suburb, more trees; and every view stays cheap to draw', async ({ page }) => {
  test.setTimeout(240000);
  const errors = watch(page);
  await page.goto('/?lands=1&b=1&z=1&empty=1&start=A'); await ready(page);
  const info0 = await page.evaluate(() => (window as any).__lw.renderInfo());
  expect(info0.extras.hamlets).toBeGreaterThanOrEqual(6); expect(info0.extras.houses).toBeGreaterThanOrEqual(50);
  expect(info0.extras.suburb).toBeGreaterThanOrEqual(90); expect(info0.extras.streetTrees).toBeGreaterThanOrEqual(100);
  expect(info0.trees).toBeGreaterThanOrEqual(1800);
  expect(info0.landC.trees).toBeGreaterThanOrEqual(1200);
  expect(info0.landB.trees).toBeGreaterThanOrEqual(900);
  const views: [string, number, number, number, number][] = [
    ['a-camp', -215, 190, 0.1, 0.3], ['a-camp2', 245, -85, 0.1, 0.3], ['a-forest', 125, 60, 0.5, 0.25],
    ['b-farm', -1635, -150, 0.1, 0.3], ['b-farm2', -1485, 275, 3.1, 0.3], ['b-woods', -1670, 60, -1.2, 0.25],
    ['c-hamlet', 1660, -135, 0.1, 0.3], ['c-hamlet2', 1460, 280, 3.1, 0.3], ['c-olives', 1400, 200, 0.5, 0.25],
    ['z-suburb', 3330, 20, -1.57, 0.2], ['z-suburb2', 3000, 350, 0, 0.25], ['z-city', 3000 - 200, 80, -1.0, 0.25],
  ];
  let worstCalls = 0, worstTris = 0;
  for (const [name, x, z, yaw, pitch] of views) {
    await go(page, x, z, yaw, pitch);
    await page.waitForTimeout(400);
    const info = await page.evaluate(() => (window as any).__lw.renderInfo());
    worstCalls = Math.max(worstCalls, info.calls); worstTris = Math.max(worstTris, info.triangles);
    await page.screenshot({ path: `test-results/m1-${name}.png` });
  }
  console.log('more things: worst draw calls', worstCalls, 'triangles', worstTris);
  expect(worstCalls).toBeLessThan(300);
  expect(worstTris).toBeLessThan(450000);
  expect(errors).toEqual([]);
});

test('nobody is stuck in the new villages and houses; the hamlets can be walked into', async ({ page }) => {
  const errors = watch(page);
  await page.goto('/?lands=1&b=1&z=1&empty=1&start=A'); await ready(page);
  const r = await page.evaluate(() => {
    const l = (window as any).__lw; const bad: string[] = [];
    const spots: [string, number, number][] = [['a1', -215, 150], ['a2', 245, -125], ['b1', -1635, -195], ['b2', -1485, 235], ['c1', 1660, -175], ['c2', 1460, 240]];
    for (const [n, x, z] of spots) { l.teleport(x, z); l.advance(0.1); if (l.heroStuck()) bad.push(n); }
    // walk into a village from the outside: reach the middle area without a sudden jump
    let maxJump = 0;
    for (const [n, x, z] of spots) {
      l.teleport(x + 60, z); l.setCamera(Math.PI / 2, 0.25); l.setKey('KeyW', true);
      let px = l.state().hero.x, pz = l.state().hero.z;
      for (let i = 0; i < 80; i++) { l.advance(0.05); const h = l.state().hero; maxJump = Math.max(maxJump, Math.hypot(h.x - px, h.z - pz)); px = h.x; pz = h.z; }
      l.setKey('KeyW', false);
    }
    return { bad, maxJump };
  });
  expect(r.bad).toEqual([]);
  expect(r.maxJump).toBeLessThan(0.7);
  expect(errors).toEqual([]);
});

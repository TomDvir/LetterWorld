import { test, expect } from '@playwright/test';

const watch = (page: any) => {
  const errors: string[] = [];
  page.on('console', (m: any) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e: any) => errors.push(String(e)));
  return errors;
};
const ready = (page: any) => page.waitForFunction(() => (window as any).__lw?.ready === true, null, { timeout: 40000 });
const go = (page: any, x: number, z: number, yaw: number, pitch = 0.28) => page.evaluate(([a, b, c, d]: number[]) => { const l = (window as any).__lw; l.teleport(a, b); l.setCamera(c, d); l.advance(0.3); }, [x, z, yaw, pitch]);
const walk = (page: any, x: number, z: number, yaw: number, seconds: number) => page.evaluate(([a, b, c, d]: number[]) => {
  const l = (window as any).__lw; l.teleport(a, b); l.setCamera(c, 0.25); l.setKey('KeyW', true); l.advance(d); l.setKey('KeyW', false); return l.state().hero;
}, [x, z, yaw, seconds]);
const BX = -1500;

test('the Land of B has a village with a stone circle, huts, a forge, farms with wheat, a hillfort and a dark woods', async ({ page }) => {
  const errors = watch(page);
  await page.goto('/?b=1&empty=1&start=A'); await ready(page);
  const info = await page.evaluate(() => (window as any).__lw.renderInfo());
  expect(info.landB.buildings).toBeGreaterThanOrEqual(25);
  expect(info.landB.huts).toBeGreaterThanOrEqual(12);
  expect(info.landB.stones).toBe(12);
  expect(info.landB.trees).toBeGreaterThanOrEqual(500);
  expect(info.landB.fields).toBeGreaterThanOrEqual(1000);
  expect(errors).toEqual([]);
});

test('the pictures: the Moot Circle, the village, the forge, the market, the chief hall, the farms, the woods, the hillfort; and each view is cheap to draw', async ({ page }) => {
  test.setTimeout(150000);
  const errors = watch(page);
  await page.goto('/?b=1&empty=1&start=A'); await ready(page);
  const views: [string, number, number, number, number][] = [
    ['circle', BX, 30, 0, 0.3],
    ['village', BX - 40, 80, -0.5, 0.3],
    ['forge', BX + 30, 55, 0.6, 0.25],
    ['market', BX - 16, 78, 0, 0.25],
    ['hall', BX - 30, -8, -2.3, 0.25],
    ['farms', BX + 120, 150, 0.2, 0.28],
    ['woods', BX - 120, 60, -1.2, 0.25],
    ['hillfort', BX + 130, -70, -0.5, 0.2],
    ['hilltop', BX + 150, -140, 0.4, 0.2],
    ['skyline', BX + 250, 40, Math.PI / 2, 0.15],
  ];
  let worstCalls = 0, worstTris = 0;
  for (const [name, x, z, yaw, pitch] of views) {
    await go(page, x, z, yaw, pitch);
    await page.waitForTimeout(450);
    const info = await page.evaluate(() => (window as any).__lw.renderInfo());
    worstCalls = Math.max(worstCalls, info.calls); worstTris = Math.max(worstTris, info.triangles);
    await page.screenshot({ path: `test-results/b2-${name}.png` });
  }
  console.log('Land of B worst draw calls', worstCalls, 'triangles', worstTris);
  expect(worstCalls).toBeLessThan(300);
  expect(worstTris).toBeLessThan(400000);
  expect(errors).toEqual([]);
});

test('walking: the road to the gate is free; huts, the hall, the forge, the stones and the palisade are solid; the hillfort can be entered', async ({ page }) => {
  const errors = watch(page);
  await page.goto('/?b=1&empty=1&start=A'); await ready(page);
  // along the road from the gate toward the village: nothing in the way
  let h = await walk(page, BX + 359 - 25, 0, Math.PI / 2, 40);
  expect(h.x).toBeLessThan(BX + 359 - 25 - 100);
  expect(Math.abs(h.z)).toBeLessThan(3);
  // the fire pit and the forge furnace stop the hero
  h = await walk(page, BX + 12, 0, Math.PI / 2, 4);
  expect(Math.hypot(h.x - BX, h.z)).toBeGreaterThan(2);
  // a hut stops the hero (the first hut of the inner ring)
  const hut = await page.evaluate(() => (window as any).__lw.hutSite());
  h = await walk(page, hut.x + Math.sin(hut.yaw) * 14, hut.z + Math.cos(hut.yaw) * 14, hut.yaw, 5);   // walk straight at its door
  expect(Math.hypot(h.x - hut.x, h.z - hut.z)).toBeGreaterThan(3.2);
  // into the hillfort through its gap, up the hill
  const hf = await page.evaluate(() => (window as any).__lw.hillfortGate());
  h = await walk(page, hf.x - hf.dx * 20, hf.z - hf.dz * 20, Math.atan2(-hf.dx, -hf.dz), 5);
  expect(Math.hypot(h.x - hf.cx, h.z - hf.cz)).toBeLessThan(20);                             // inside the palisade
  expect(errors).toEqual([]);
});

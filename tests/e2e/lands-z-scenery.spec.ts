import { test, expect } from '@playwright/test';

const watch = (page: any) => {
  const errors: string[] = [];
  page.on('console', (m: any) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e: any) => errors.push(String(e)));
  return errors;
};
const ready = (page: any) => page.waitForFunction(() => (window as any).__lw?.ready === true, null, { timeout: 40000 });
const go = (page: any, x: number, z: number, yaw: number, pitch = 0.28) => page.evaluate(([a, b, c, d]: number[]) => { const l = (window as any).__lw; l.teleport(a, b); l.setCamera(c, d); l.advance(0.3); }, [x, z, yaw, pitch]);

test('the pictures: gate, hall, shops, tower, factories, park, station, skyline; each view is cheap to draw', async ({ page }) => {
  test.setTimeout(150000);
  const errors = watch(page);
  await page.goto('/?z=1&empty=1&start=A');
  await ready(page);
  const info0 = await page.evaluate(() => (window as any).__lw.renderInfo());
  expect(info0.landZ.buildings).toBeGreaterThanOrEqual(30);
  expect(info0.landZ.cars).toBeGreaterThanOrEqual(40);
  expect(info0.landZ.trees).toBeGreaterThanOrEqual(20);
  const C = 3000;
  const views: [string, number, number, number, number][] = [
    ['gate', C - 205, 0, -Math.PI / 2, 0.22],
    ['street', C - 150, 0, -Math.PI / 2, 0.2],
    ['hall', C, 22, 0, 0.3],
    ['shops', C - 20, 40, Math.PI * 0.62, 0.25],
    ['tower', C + 50, -55, 0.5, -0.42],
    ['plaza', C + 30, -118, 0.75, 0.05],
    ['factory1', C - 108, -62, 0.72, 0.22],
    ['factory2', C + 128, -22, -0.92, 0.22],
    ['factory3', C + 28, 120, -2.88, 0.22],
    ['control', C - 45, -85, 0, 0.3],
    ['park', C - 100, 100, 0, 0.3],
    ['station', C + 110, 140, 0, 0.25],
    ['skyline', C + 60, 70, Math.PI * 0.75, 0.12],
  ];
  let worstCalls = 0, worstTris = 0;
  for (const [name, x, z, yaw, pitch] of views) {
    await go(page, x, z, yaw, pitch);
    await page.waitForTimeout(450);
    const info = await page.evaluate(() => (window as any).__lw.renderInfo());
    worstCalls = Math.max(worstCalls, info.calls); worstTris = Math.max(worstTris, info.triangles);
    await page.screenshot({ path: `test-results/z2-${name}.png` });
  }
  console.log('Land of Z worst draw calls', worstCalls, 'triangles', worstTris);
  expect(worstCalls).toBeLessThan(300);
  expect(worstTris).toBeLessThan(250000);
  expect(errors).toEqual([]);
});

const walk = (page: any, x: number, z: number, yaw: number, seconds: number) => page.evaluate(([a, b, c, d]: number[]) => {
  const l = (window as any).__lw; l.teleport(a, b); l.setCamera(c, 0.25); l.setKey('KeyW', true); l.advance(d); l.setKey('KeyW', false); return l.state().hero;
}, [x, z, yaw, seconds]);

test('walking: the street from the gate is free, buildings, City Hall, the tower, the shops and the train are solid', async ({ page }) => {
  const errors = watch(page);
  await page.goto('/?z=1&empty=1&start=A');
  await ready(page);
  const C = 3000;
  // along the main street from the arrival spot to the City Hall plaza: nothing in the way
  let h = await walk(page, C - 205, 0, -Math.PI / 2, 8);
  expect(h.x).toBeGreaterThan(C - 205 + 25);
  expect(Math.abs(h.z)).toBeLessThan(3);
  // straight into City Hall from the plaza: stopped by the wall
  h = await walk(page, C, -5, 0, 5);
  expect(h.z).toBeGreaterThan(-24);
  // into the Central Tower
  h = await walk(page, C, -110, 0, 6);
  expect(h.z).toBeGreaterThan(-150 + 12);
  // into the fountain
  h = await walk(page, C, 20, Math.PI, 5);
  expect(h.z).toBeLessThan(38);
  // into the train from the platform
  h = await walk(page, C + 110, 92, Math.PI, 4);
  expect(h.z).toBeLessThan(97.5);
  // into a skyscraper: find the block just north of the street and walk into it
  const b = await page.evaluate(() => { const l = (window as any).__lw; return l.renderInfo().landZ; });
  expect(b.buildings).toBeGreaterThan(30);
  h = await walk(page, C - 90, 2, 0, 5);              // from the main street into a block on the north side
  expect(h.z).toBeGreaterThan(-20);
  expect(errors).toEqual([]);
});

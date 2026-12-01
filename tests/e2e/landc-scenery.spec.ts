import { test, expect } from '@playwright/test';

const watch = (page: any) => {
  const errors: string[] = [];
  page.on('console', (m: any) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e: any) => errors.push(String(e)));
  return errors;
};
const ready = (page: any) => page.waitForFunction(() => (window as any).__lw?.ready === true, null, { timeout: 40000 });
const st = (page: any) => page.evaluate(() => (window as any).__lw.state());
const go = (page: any, x: number, z: number, yaw: number, pitch = 0.28) => page.evaluate(([a, b, c, d]: number[]) => { const l = (window as any).__lw; l.teleport(a, b); l.setCamera(c, d); l.advance(0.3); }, [x, z, yaw, pitch]);
const walk = (page: any, x: number, z: number, yaw: number, seconds: number, key = 'KeyW') => page.evaluate(([a, b, c, d, k]: any[]) => {
  const l = (window as any).__lw; l.teleport(a, b); l.setCamera(c, 0.25); l.setKey(k, true); l.advance(d); l.setKey(k, false); return l.state().hero;
}, [x, z, yaw, seconds, key]);

test('the Land of C has a town, a Colosseum with a crowd, an aqueduct, a camp and many trees', async ({ page }) => {
  const errors = watch(page);
  await page.goto('/?lands=1&empty=1&start=A');
  await ready(page);
  const info = await page.evaluate(() => (window as any).__lw.renderInfo());
  expect(info.landC.buildings).toBeGreaterThanOrEqual(25);
  expect(info.landC.bays).toBeGreaterThanOrEqual(60);        // arches of the Colosseum
  expect(info.landC.crowd).toBeGreaterThanOrEqual(250);
  expect(info.landC.trees).toBeGreaterThanOrEqual(300);
  expect(errors).toEqual([]);
});

test('the pictures: forum, Colosseum, arena floor, aqueduct, camp, hills; and each view is cheap to draw', async ({ page }) => {
  test.setTimeout(120000);
  const errors = watch(page);
  await page.goto('/?lands=1&empty=1&start=A');
  await ready(page);
  const views: [string, number, number, number, number][] = [
    ['forum', 1500, 24, 0, 0.3],                  // looking north from where the hero wakes up: the C faces us
    ['town', 1500, -34, Math.PI, 0.3],             // looking south at the town hall
    ['colosseum', 1500, -62, 0, 0.18],
    ['arena', 1500, -128, -Math.PI / 2, 0.32],
    ['aqueduct', 1380, -45, 0.15, 0.2],
    ['camp', 1622, 100, -1.9, 0.32],
    ['hills', 1370, 82, Math.PI / 2, 0.25],
  ];
  let worstCalls = 0, worstTris = 0;
  for (const [name, x, z, yaw, pitch] of views) {
    await go(page, x, z, yaw, pitch);
    await page.waitForTimeout(500);
    const info = await page.evaluate(() => (window as any).__lw.renderInfo());
    worstCalls = Math.max(worstCalls, info.calls); worstTris = Math.max(worstTris, info.triangles);
    await page.screenshot({ path: `test-results/c2-${name}.png` });
  }
  console.log('Land of C worst draw calls', worstCalls, 'triangles', worstTris);
  expect(worstCalls).toBeLessThan(300);
  expect(worstTris).toBeLessThan(400000);
  expect(errors).toEqual([]);
});

test('walking: the roads are free, the buildings are solid, the arena can be entered, the seats are solid', async ({ page }) => {
  const errors = watch(page);
  await page.goto('/?lands=1&empty=1&start=A');
  await ready(page);
  // along the west road from the gate toward the forum: nothing in the way
  let h = await walk(page, 1149, 0, -Math.PI / 2, 58);
  expect(h.x).toBeGreaterThan(1440);
  expect(h.x).toBeLessThan(1499);                              // stopped by the statue in the forum, not by anything on the road
  // the statue and the town hall are solid
  h = await walk(page, 1500, 22, Math.PI, 8);                  // walk south toward the town hall
  expect(h.z).toBeLessThan(49);
  // into the Colosseum through its entrance in the south, onto the sand
  h = await walk(page, 1500, -78, 0, 9);
  expect(h.z).toBeLessThan(-118);
  expect(Math.abs(h.x - 1500)).toBeLessThan(6);
  // the seats stop the hero: from the middle of the arena, walk east for a long time
  h = await walk(page, 1500, -130, -Math.PI / 2, 12);
  expect(Math.hypot(h.x - 1500, h.z + 130)).toBeLessThan(31);
  // the bandit camp palisade is solid; the way in from the road is open
  h = await walk(page, 1560, 140, -Math.PI / 2, 10);           // walk east at the camp's south side
  expect(Math.hypot(h.x - 1650, h.z - 120)).toBeGreaterThan(20);   // stopped outside the wall, never inside
  const s = await st(page);
  expect(s.hero.grounded).toBe(true);
  expect(errors).toEqual([]);
});

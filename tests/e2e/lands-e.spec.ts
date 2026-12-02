import { test, expect } from '@playwright/test';

const watch = (page: any) => {
  const errors: string[] = [];
  page.on('console', (m: any) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e: any) => errors.push(String(e)));
  return errors;
};
const ready = (page: any) => page.waitForFunction(() => (window as any).__lw?.ready === true, null, { timeout: 40000 });
const st = (page: any) => page.evaluate(() => (window as any).__lw.state());
const FOG_E = 0xc6e8f2;
const open = (page: any) => page.goto('/?e=1&d=1&b=1&empty=1&start=A&land=e');

test('the Land of E: places with names, the sea, the pier, ships; the sea is not walkable; draw calls stay low', async ({ page }) => {
  test.setTimeout(150000);
  const errors = watch(page);
  await open(page); await ready(page);
  let worst = 0;
  for (const spot of ['e_town', 'e_palace', 'e_harbour', 'e_pier', 'e_light', 'e_jungle', 'e_shore', 'e_cove']) {
    await page.evaluate((n) => { const l = (window as any).__lw; l.teleportTo(n); l.setCamera(Math.PI * 0.9, 0.2); l.advance(0.4); }, spot);
    await page.waitForTimeout(250);
    const s = await st(page);
    expect(s.land, spot).toBe('E'); expect(s.fog, spot).toBe(FOG_E);
    const info = await page.evaluate(() => (window as any).__lw.renderInfo());
    worst = Math.max(worst, info.calls); expect(info.calls, spot).toBeLessThan(300); expect(info.triangles, spot).toBeLessThan(450000);
    await page.screenshot({ path: `test-results/e1-${spot}.png` });
  }
  console.log('Land of E worst draw calls', worst);
  const info = await page.evaluate(() => (window as any).__lw.renderInfo());
  expect(info.landE.ships).toBe(3); expect(info.landE.buildings).toBeGreaterThan(30); expect(info.landE.trees).toBeGreaterThan(600);
  // the sea is not walkable (walk south from the quay), the pier is
  const sea = await page.evaluate(() => {
    const l = (window as any).__lw; l.teleport(-4450, 150); l.setCamera(Math.PI, 0.2); l.setKey('KeyW', true);
    for (let i = 0; i < 160; i++) l.advance(0.05);
    l.setKey('KeyW', false); l.advance(0.2); return l.state().hero;
  });
  expect(sea.z).toBeLessThan(230); expect(sea.y).toBeGreaterThan(-1);
  const pier = await page.evaluate(() => {
    const l = (window as any).__lw; l.teleport(-4500, 170); l.setCamera(Math.PI, 0.2); l.setKey('KeyW', true);
    for (let i = 0; i < 320; i++) l.advance(0.05);
    l.setKey('KeyW', false); l.advance(0.2); return l.state().hero;
  });
  expect(pier.z).toBeGreaterThan(240); expect(pier.y).toBeGreaterThan(0.3);                 // all the way out on the deck, not under water
  expect(errors).toEqual([]);
});

test('the west gate of the Land of D: sealed until the letter D is won, then it leads to the Land of E and back', async ({ page }) => {
  test.setTimeout(150000);
  const errors = watch(page);
  await page.goto('/?e=1&d=1&b=1&empty=1&start=A&land=d'); await ready(page);
  const walk = (x: number, z: number, yaw: number) => page.evaluate(([a, b, c]: number[]) => {
    const l = (window as any).__lw; l.teleport(a, b); l.setCamera(c, 0.25); l.setKey('KeyW', true);
    for (let i = 0; i < 400; i++) { l.advance(0.05); if (l.state().travelling) break; }
    l.setKey('KeyW', false); l.advance(1); return l.state();
  }, [x, z, yaw]);
  let s = await walk(-3359 + 10, 0, Math.PI / 2);
  expect(s.land).toBe('D'); expect(s.gateDWestOpen).toBe(false);
  await page.evaluate(() => (window as any).__lw.setQuestStepD(6));
  s = await walk(-3359 + 10, 0, Math.PI / 2);
  expect(s.gateDWestOpen).toBe(true); expect(s.land).toBe('E'); expect(s.fog).toBe(FOG_E);
  s = await walk(-4500 + 349, 0, -Math.PI / 2);
  expect(s.land).toBe('D');
  expect(errors).toEqual([]);
});

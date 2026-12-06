import { test, expect } from '@playwright/test';

const watch = (page: any) => {
  const errors: string[] = [];
  page.on('console', (m: any) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e: any) => errors.push(String(e)));
  return errors;
};
const ready = (page: any) => page.waitForFunction(() => (window as any).__lw?.ready === true, null, { timeout: 40000 });
const st = (page: any) => page.evaluate(() => (window as any).__lw.state());
const FOG_G = 0xdde3ec;
const URL = '/?g=1&f=1&e=1&d=1&b=1&empty=1&start=A';

test('the Land of G: the French town, the battery, the battlefield, the vineyard; solid buildings; draw calls stay low', async ({ page }) => {
  test.setTimeout(150000);
  const errors = watch(page);
  await page.goto(URL + '&land=g'); await ready(page);
  let worst = 0;
  for (const spot of ['g_base', 'g_pad', 'g_crater', 'g_nest', 'g_obs', 'g_garden', 'g_landing']) {
    await page.evaluate((n) => { const l = (window as any).__lw; l.teleportTo(n); l.setCamera(Math.PI * 0.95, 0.2); l.advance(0.4); }, spot);
    await page.waitForTimeout(250);
    const s = await st(page);
    expect(s.land, spot).toBe('G'); expect(s.fog, spot).toBe(FOG_G);
    const info = await page.evaluate(() => (window as any).__lw.renderInfo());
    worst = Math.max(worst, info.calls); expect(info.calls, spot).toBeLessThan(300); expect(info.triangles, spot).toBeLessThan(450000);
    await page.screenshot({ path: `test-results/g1-${spot}.png` });
  }
  console.log('Land of G worst draw calls', worst);
  const info = await page.evaluate(() => (window as any).__lw.renderInfo());
  expect(info.landG.buildings).toBeGreaterThan(20); expect(info.landG.rocks).toBeGreaterThan(60);
  expect(errors).toEqual([]);
});

test('the west gate of the Land of F: sealed until the letter F is won, then it leads to the Land of G and back', async ({ page }) => {
  test.setTimeout(150000);
  const errors = watch(page);
  await page.goto(URL + '&land=f'); await ready(page);
  const walk = (x: number, z: number, yaw: number) => page.evaluate(([a, b, c]: number[]) => {
    const l = (window as any).__lw; l.teleport(a, b); l.setCamera(c, 0.25); l.setKey('KeyW', true);
    for (let i = 0; i < 400; i++) { l.advance(0.05); if (l.state().travelling) break; }
    l.setKey('KeyW', false); l.advance(1); return l.state();
  }, [x, z, yaw]);
  let s = await walk(-6359 + 10, 0, Math.PI / 2);
  expect(s.land).toBe('F'); expect(s.gateFWestOpen).toBe(false);
  await page.evaluate(() => (window as any).__lw.setQuestStepF(6));
  s = await walk(-6359 + 10, 0, Math.PI / 2);
  expect(s.gateFWestOpen).toBe(true); expect(s.land).toBe('G'); expect(s.fog).toBe(FOG_G);
  s = await walk(-7500 + 349, 0, -Math.PI / 2);
  expect(s.land).toBe('F');
  expect(errors).toEqual([]);
});

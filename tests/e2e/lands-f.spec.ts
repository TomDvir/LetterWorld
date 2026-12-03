import { test, expect } from '@playwright/test';

const watch = (page: any) => {
  const errors: string[] = [];
  page.on('console', (m: any) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e: any) => errors.push(String(e)));
  return errors;
};
const ready = (page: any) => page.waitForFunction(() => (window as any).__lw?.ready === true, null, { timeout: 40000 });
const st = (page: any) => page.evaluate(() => (window as any).__lw.state());
const FOG_F = 0xf2dcb8;
const URL = '/?f=1&e=1&d=1&b=1&empty=1&start=A';

test('the Land of F: the town, the station with the train, the canyon; solid buildings; draw calls stay low', async ({ page }) => {
  test.setTimeout(150000);
  const errors = watch(page);
  await page.goto(URL + '&land=f'); await ready(page);
  let worst = 0;
  for (const spot of ['f_town', 'f_station', 'f_canyon', 'f_hideout', 'f_mine', 'f_ranch', 'f_gulch']) {
    await page.evaluate((n) => { const l = (window as any).__lw; l.teleportTo(n); l.setCamera(Math.PI * 0.95, 0.2); l.advance(0.4); }, spot);
    await page.waitForTimeout(250);
    const s = await st(page);
    expect(s.land, spot).toBe('F'); expect(s.fog, spot).toBe(FOG_F);
    const info = await page.evaluate(() => (window as any).__lw.renderInfo());
    worst = Math.max(worst, info.calls); expect(info.calls, spot).toBeLessThan(300); expect(info.triangles, spot).toBeLessThan(450000);
    await page.screenshot({ path: `test-results/f1-${spot}.png` });
  }
  console.log('Land of F worst draw calls', worst);
  const info = await page.evaluate(() => (window as any).__lw.renderInfo());
  expect(info.landF.buildings).toBeGreaterThan(30); expect(info.landF.trees).toBeGreaterThan(300);
  expect(errors).toEqual([]);
});

test('the west gate of the Land of E: sealed until the letter E is won, then it leads to the Land of F and back', async ({ page }) => {
  test.setTimeout(150000);
  const errors = watch(page);
  await page.goto(URL + '&land=e'); await ready(page);
  const walk = (x: number, z: number, yaw: number) => page.evaluate(([a, b, c]: number[]) => {
    const l = (window as any).__lw; l.teleport(a, b); l.setCamera(c, 0.25); l.setKey('KeyW', true);
    for (let i = 0; i < 400; i++) { l.advance(0.05); if (l.state().travelling) break; }
    l.setKey('KeyW', false); l.advance(1); return l.state();
  }, [x, z, yaw]);
  let s = await walk(-4859 + 10, 0, Math.PI / 2);
  expect(s.land).toBe('E'); expect(s.gateEWestOpen).toBe(false);
  await page.evaluate(() => (window as any).__lw.setQuestStepE(6));
  s = await walk(-4859 + 10, 0, Math.PI / 2);
  expect(s.gateEWestOpen).toBe(true); expect(s.land).toBe('F'); expect(s.fog).toBe(FOG_F);
  s = await walk(-6000 + 349, 0, -Math.PI / 2);
  expect(s.land).toBe('E');
  expect(errors).toEqual([]);
});

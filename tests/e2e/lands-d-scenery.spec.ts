import { test, expect } from '@playwright/test';

const ready = (page: any) => page.waitForFunction(() => (window as any).__lw?.ready === true, null, { timeout: 40000 });

test('the castle town of D: buildings, towers and forest exist, stay light for the graphics card, and are solid', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e: any) => errors.push(String(e)));
  page.on('console', (m: any) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto('/?b=1&d=1&empty=1&start=A'); await ready(page);
  for (const spot of ['d_town', 'd_castle', 'd_lair', 'd_forest', 'd_farm', 'd_camp']) {
    await page.evaluate((n) => { const l = (window as any).__lw; l.teleportTo(n); l.setCamera(Math.PI, 0.3); l.advance(0.5); }, spot);
    await page.waitForTimeout(300);
    const info = await page.evaluate(() => (window as any).__lw.renderInfo());
    expect(info.calls, spot).toBeLessThan(300);
    expect(info.triangles, spot).toBeLessThan(450000);
    await page.screenshot({ path: `test-results/d2-${spot}.png` });
  }
  const info = await page.evaluate(() => (window as any).__lw.renderInfo());
  expect(info.landD.towers).toBe(4);
  expect(info.landD.buildings).toBeGreaterThan(30);
  expect(info.landD.trees).toBeGreaterThan(600);
  // walking straight at the keep: stopped by the stone
  const end = await page.evaluate(() => {
    const l = (window as any).__lw; l.teleportTo('d_castle'); l.setCamera(0, 0.25); l.setKey('KeyW', true);
    for (let i = 0; i < 100; i++) l.advance(0.05);
    l.setKey('KeyW', false); return l.state();
  });
  expect(end.travelling).toBe(false);
  expect(errors).toEqual([]);
});

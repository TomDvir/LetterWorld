import { test, expect } from '@playwright/test';

const ready = (page: any) => page.waitForFunction(() => (window as any).__lw?.ready === true, null, { timeout: 40000 });

test('everybody wears real clothes: every person is dressed (many pieces), the shapes are sound, they stand on legs on the ground, and the scenes stay cheap to draw', async ({ page }) => {
  test.setTimeout(240000);
  const errors: string[] = [];
  page.on('pageerror', (e: any) => errors.push(String(e)));
  page.on('console', (m: any) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto('/?f=1&e=1&d=1&b=1&empty=1&start=A'); await ready(page);
  await page.evaluate(() => (window as any).__lw.advance(0.1));      // let everybody stand on the ground first
  const stats: { id: string; meshes: number; tris: number; finite: boolean; minY: number; maxY: number }[] = await page.evaluate(() => (window as any).__lw.npcStats());
  expect(stats.length).toBeGreaterThan(70);
  for (const s of stats) {
    expect(s.finite, s.id).toBe(true);
    expect(s.meshes, s.id + ' is dressed').toBeGreaterThanOrEqual(2);
    expect(s.tris, s.id + ' is dressed (many pieces of cloth)').toBeGreaterThan(3500);
    expect(s.minY, s.id + ' has legs down to the ground').toBeLessThan(0.15);
    expect(s.minY, s.id + ' does not sink into the ground').toBeGreaterThan(-0.3);
    expect(s.maxY - s.minY, s.id + ' has a sensible height').toBeGreaterThan(1.4);
    expect(s.maxY - s.minY, s.id + ' is not a giant').toBeLessThan(6.5);
  }
  // pictures of the people of every land, and the draw calls with them in view
  await page.evaluate(() => (window as any).__lw.hideHero(true));
  let worst = 0;
  for (const [spot, id] of [['village', 'arok'], ['b_moot', 'bran'], ['c_forum', 'caesar'], ['d_town', 'dorian'], ['e_town', 'ezra'], ['f_town', 'frank'], ['z_hall', 'zed']] as [string, string][]) {
    await page.evaluate(([n, i]) => { const l = (window as any).__lw; l.teleportTo(n); l.standNear(i); l.setCamera(Math.PI / 4, 0.1); l.advance(0.8); }, [spot, id]);
    await page.waitForTimeout(150);
    worst = Math.max(worst, (await page.evaluate(() => (window as any).__lw.renderInfo())).calls);
    await page.screenshot({ path: `test-results/clothes-${id}.png` });
  }
  console.log('worst draw calls with people in view', worst);
  expect(worst).toBeLessThan(300);
  expect(errors).toEqual([]);
});

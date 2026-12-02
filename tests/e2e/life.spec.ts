import { test, expect } from '@playwright/test';

const watch = (page: any) => {
  const errors: string[] = [];
  page.on('console', (m: any) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e: any) => errors.push(String(e)));
  return errors;
};
const ready = (page: any) => page.waitForFunction(() => (window as any).__lw?.ready === true, null, { timeout: 40000 });

test('the lands are alive: flickering fires, ponds you can wade through, birds; and each land plays its own tune', async ({ page }) => {
  test.setTimeout(150000);
  const errors = watch(page);
  await page.goto('/?lands=1&b=1&z=1&empty=1&start=A'); await ready(page);
  const info = await page.evaluate(() => (window as any).__lw.renderInfo());
  expect(info.life.flames).toBeGreaterThanOrEqual(6); expect(info.life.birds).toBeGreaterThanOrEqual(10); expect(info.life.ponds).toBe(3);
  // wading: standing in the middle of a pond puts the hero's feet below the water
  const r = await page.evaluate(() => {
    const l = (window as any).__lw; const out: any[] = [];
    for (const [x, z] of [[-95, -150], [-1500 - 30, -250], [1500 + 250, -20]]) { l.teleport(x, z); l.advance(0.3); const s = l.state(); out.push({ y: s.hero.y, zone: s.zone, stuck: l.heroStuck() }); }
    return out;
  });
  for (const p of r) { expect(p.y).toBeLessThan(-0.25 - 0.4); expect(p.stuck).toBe(false); expect(p.zone).toMatch(/_pond$/); }
  // the tune follows the land
  const tunes = await page.evaluate(() => {
    const l = (window as any).__lw; const out: string[] = [];
    for (const n of ['village', 'c_forum', 'b_moot', 'z_hall']) { l.teleportTo(n); l.advance(0.3); out.push(l.musicLand()); }
    return out;
  });
  expect(tunes).toEqual(['A', 'C', 'B', 'Z']);
  // pictures
  for (const [name, x, z, yaw] of [['pond-a', -95, -120, 0], ['pond-c', 1500 + 250, 10, 0], ['forge-fire', -1500 + 25, 62, 0.6], ['birds', 0, 20, 0.2]] as [string, number, number, number][]) {
    await page.evaluate(([a, b, c, n]) => { const l = (window as any).__lw; l.teleport(a as number, b as number); l.setCamera(c as number, n === 'birds' ? 0.9 : 0.25); l.advance(0.5); }, [x, z, yaw, name]);
    await page.waitForTimeout(350);
    await page.screenshot({ path: `test-results/life-${name}.png` });
  }
  expect(errors).toEqual([]);
});

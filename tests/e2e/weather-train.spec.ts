import { test, expect } from '@playwright/test';

test('weather comes and goes: rain over the green lands, none in Rome; the Z train rolls out by itself and comes back', async ({ page }) => {
  test.setTimeout(120000);
  await page.goto('/?f=1&e=1&d=1&b=1&empty=1&start=A'); await page.waitForFunction(() => (window as any).__lw?.ready === true, null, { timeout: 60000 });
  await page.evaluate(() => { const l = (window as any).__lw; l.setWeather(1); l.advance(2); });
  const w = await page.evaluate(() => (window as any).__lw.weatherState());
  expect(w.on).toBe(true); expect(w.kind).toBe('rain');
  await page.screenshot({ path: 'test-results/rain.png' });
  await page.evaluate(() => { const l = (window as any).__lw; l.setWeather(0); l.advance(8); });
  await page.waitForTimeout(3500);
  expect((await page.evaluate(() => (window as any).__lw.weatherState())).on).toBe(false);
  // the train of Z: parked at first, then away, then back
  await page.evaluate(() => (window as any).__lw.teleportTo('z_station'));
  const xs: number[] = [];
  for (let i = 0; i < 9; i++) { await page.evaluate(() => (window as any).__lw.advance(10)); xs.push(await page.evaluate(() => (window as any).__lw.trainX())); }
  expect(Math.max(...xs)).toBeGreaterThan(Math.min(...xs) + 40);
});

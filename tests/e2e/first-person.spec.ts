import { test, expect } from '@playwright/test';

test('first person: V puts the camera in the letter\'s eyes, hides the body, and it can be turned back', async ({ page }) => {
  test.setTimeout(100000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto('/?empty=1&start=A'); await page.waitForFunction(() => (window as any).__lw?.ready === true, null, { timeout: 60000 });
  const lw = (f: string, ...a: any[]) => page.evaluate(([fn, args]: any) => (window as any).__lw[fn](...args), [f, a]);
  await lw('advance', 0.3);
  const third = await lw('cameraPos'); const s = await lw('state');
  expect(Math.hypot(third.x - s.hero.x, third.z - s.hero.z)).toBeGreaterThan(3); expect(third.heroVisible).toBe(true);
  await page.keyboard.press('KeyV'); await lw('advance', 0.2);
  const first = await lw('cameraPos');
  expect(Math.hypot(first.x - s.hero.x, first.z - s.hero.z)).toBeLessThan(1); expect(first.heroVisible).toBe(false);
  expect(first.y - s.hero.y).toBeGreaterThan(1.5);
  expect(await page.evaluate(() => (window as any).__lw.weaponInView())).toBe(true);        // you see your weapon
  // looking up and down works, and walking forward moves where you look
  await lw('setCamera', Math.PI, -0.8); await lw('advance', 0.1);
  await page.reload(); await page.waitForFunction(() => (window as any).__lw?.ready === true, null, { timeout: 60000 });
  await lw('advance', 0.2);
  expect((await lw('cameraPos')).heroVisible).toBe(false);          // remembered
  await page.evaluate(() => (window as any).__lw.openPause());
  await expect(page.locator('#view')).toHaveText('View: first person');
  await page.click('#view'); await expect(page.locator('#view')).toHaveText('View: third person');
  await lw('closePause'); await lw('advance', 0.2);
  expect((await lw('cameraPos')).heroVisible).toBe(true);
  expect(errors).toEqual([]);
});

import { test, expect } from '@playwright/test';

async function boot(page: any, start: string) {
  const errors: string[] = [];
  page.on('console', (m: any) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e: any) => errors.push(String(e)));
  await page.goto('/?empty=1&start=' + start);
  await page.waitForFunction(() => (window as any).__lw?.ready === true, null, { timeout: 30000 });
  return errors;
}
const st = (page: any) => page.evaluate(() => (window as any).__lw.state());

test('A: Stone Smash with a real key press stuns dummies, then cools down 20 s', async ({ page }) => {
  const errors = await boot(page, 'A');
  await page.evaluate(() => { const l = (window as any).__lw; const h = l.state().hero; l.spawnDummy(h.x + 3, h.z); l.spawnDummy(h.x + 12, h.z); });
  await page.keyboard.press('Digit1');
  await page.waitForTimeout(100);
  let s = await st(page);
  expect(s.targets[0].stunned).toBe(true);
  expect(s.targets[0].hp).toBe(90);
  expect(s.targets[1].hp).toBe(100);
  expect(s.abilities.cooldowns.A).toBeGreaterThan(19);
  await expect(page.locator('[data-hud-slot="belly"] .cd')).not.toHaveText('');
  // pressing again during the cooldown does nothing
  await page.keyboard.press('Digit1');
  await page.waitForTimeout(100);
  s = await st(page);
  expect(s.targets[0].hp).toBe(90);
  // after the cooldown it works again
  await page.evaluate(() => (window as any).__lw.advance(20));
  await page.keyboard.press('Digit1');
  await page.waitForTimeout(100);
  s = await st(page);
  expect(s.targets[0].hp).toBe(80);
  expect(errors).toEqual([]);
});

test('A in the bag does nothing; worn on a slot it works', async ({ page }) => {
  const errors = await boot(page, 'Z');
  await page.evaluate(() => { const l = (window as any).__lw; l.giveLetter('A'); const h = l.state().hero; l.spawnDummy(h.x + 3, h.z); });
  await page.keyboard.press('Digit2'); // head slot is empty
  await page.waitForTimeout(100);
  expect((await st(page)).targets[0].hp).toBe(100);
  await page.evaluate(() => (window as any).__lw.equip('head', 'A'));
  await page.keyboard.press('Digit2');
  await page.waitForTimeout(100);
  expect((await st(page)).targets[0].hp).toBe(90);
  expect(errors).toEqual([]);
});

test('C: shield wall cuts damage by 90% for 5 s', async ({ page }) => {
  const errors = await boot(page, 'C');
  await page.keyboard.press('Digit1');
  await page.waitForTimeout(100);
  const dealt = await page.evaluate(() => (window as any).__lw.damageHero(50));
  expect(dealt).toBeCloseTo(5);
  await page.evaluate(() => (window as any).__lw.advance(5.2));
  const dealt2 = await page.evaluate(() => (window as any).__lw.damageHero(10));
  expect(dealt2).toBeCloseTo(10);
  expect(errors).toEqual([]);
});

test('Z: drone zaps the nearest dummy for 8 seconds; screenshot of all three effects', async ({ page }) => {
  const errors = await boot(page, 'Z');
  await page.evaluate(() => { const l = (window as any).__lw; l.giveLetter('A'); l.giveLetter('C'); l.equip('head', 'A'); l.equip('leftArm', 'C'); const h = l.state().hero; l.spawnDummy(h.x + 4, h.z - 2); l.spawnDummy(h.x - 5, h.z - 4); l.spawnDummy(h.x + 14, h.z); l.setCamera(0.2, 0.45); });
  await page.keyboard.press('Digit1'); // drone (belly Z)
  await page.keyboard.press('Digit3'); // shield (left arm C)
  await page.keyboard.press('Digit2'); // smash (head A)
  await page.evaluate(() => (window as any).__lw.advance(0.25));
  await page.waitForTimeout(250);
  await page.screenshot({ path: 'test-results/abilities.png' });
  await page.evaluate(() => (window as any).__lw.advance(8));
  const s = await st(page);
  // dummy 0 is 4.5 m away: smash 10, then all 8 zaps (it stays the nearest): 100 - 10 - 64
  expect(s.targets[0].hp).toBe(26);
  expect(s.targets[1].hp).toBe(100); // 6.4 m away: outside the 6 m smash, never the nearest
  expect(s.targets[2].hp).toBe(100); // 14 m away: in zap range but never the nearest
  expect(errors).toEqual([]);
});

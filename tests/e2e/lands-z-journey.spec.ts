import { test, expect } from '@playwright/test';

const watch = (page: any) => {
  const errors: string[] = [];
  page.on('console', (m: any) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e: any) => errors.push(String(e)));
  return errors;
};
const ready = (page: any) => page.waitForFunction(() => (window as any).__lw?.ready === true, null, { timeout: 90000 });
const st = (page: any) => page.evaluate(() => (window as any).__lw.state());
const walkInto = (page: any, x: number, z: number, yaw: number) => page.evaluate(([a, b, c]: number[]) => {
  const l = (window as any).__lw; l.teleport(a, b); l.setCamera(c, 0.25); l.setKey('KeyW', true);
  for (let i = 0; i < 400; i++) { l.advance(0.05); if (l.state().travelling) break; }
  l.setKey('KeyW', false); l.advance(1); return l.state();
}, [x, z, yaw]);

test('the whole journey with a plain link: new game, win A, gate to C, win C, gate to Z, the letter Z, and back', async ({ page }) => {
  test.setTimeout(180000);
  const errors = watch(page);
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.goto('/');
  await page.fill('#username', 'Tester'); await page.click('#new-game');
  await page.click('[data-pick="A"]');
  await ready(page);
  await page.waitForFunction(() => (window as any).__lw.state().zone === 'village');
  await expect(page.locator('#dialogue')).toBeVisible({ timeout: 10000 });          // Alo wakes you up (the lesson pauses the game): close it
  await page.keyboard.press('Escape');
  await expect(page.locator('#dialogue')).toBeHidden();
  let s = await st(page);
  expect(s.landZEnabled).toBe(true); expect(s.land).toBe('A');
  // the east gate of the Land of C is sealed until C is won
  await page.evaluate(() => { const l = (window as any).__lw; l.setQuestStep(6); l.setQuestStepC(5); l.teleportTo('c_gate_east'); l.setCamera(-Math.PI / 2, 0.25); l.setKey('KeyW', true); l.advance(3); l.setKey('KeyW', false); });
  s = await st(page); expect(s.gateCOpen).toBe(false); expect(s.hero.x).toBeLessThan(1859);
  await page.evaluate(() => { const l = (window as any).__lw; l.setQuestStepC(6); l.teleportTo('c_gate_east'); l.advance(0.3); });
  s = await walkInto(page, 1851, 3, -Math.PI / 2);
  expect(s.land, JSON.stringify({ land: s.land, open: s.gateCOpen, trav: s.travelling, x: s.hero.x, z: s.hero.z, enabled: s.landZEnabled })).toBe('Z'); expect(s.zone).not.toBe('village');
  // the quest from the start, with real talking
  await page.evaluate(() => { const l = (window as any).__lw; l.standNear('zed'); });
  await page.keyboard.press('KeyE');
  await expect(page.locator('#dialogue')).toBeVisible();
  for (let i = 0; i < 10 && await page.locator('#dialogue').isVisible(); i++) { await page.keyboard.press('KeyE'); await page.waitForTimeout(110); }
  expect((await st(page)).questZ.step).toBe(2);
  await page.evaluate(() => { const l = (window as any).__lw; l.setQuestStepZ(6); l.save(); });
  // back through the gate of the Land of Z to the Land of C
  s = await walkInto(page, 2649, 3, Math.PI / 2);
  expect(s.land).toBe('C');
  await page.goto('/'); await page.click('#continue'); await ready(page);
  s = await st(page);
  expect(s.land).toBe('C'); expect(s.questZ.completed).toBe(true);        // travelling saves: Continue brings you back to the Land of C with the quest done
  expect(errors).toEqual([]);
});

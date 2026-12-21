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

test('the whole journey with a plain link: new game, win A, the west gate, the Land of B, the quest, and back', async ({ page }) => {
  test.setTimeout(180000);
  const errors = watch(page);
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.goto('/');
  await page.fill('#username', 'Tester'); await page.click('#new-game');
  await page.click('[data-pick="A"]');
  await ready(page);
  await expect(page.locator('#dialogue')).toBeVisible({ timeout: 10000 });          // Alo wakes you up (the lesson pauses the game): close it
  await page.keyboard.press('Escape');
  await expect(page.locator('#dialogue')).toBeHidden();
  let s = await st(page);
  expect(s.landBEnabled).toBe(true); expect(s.land).toBe('A');
  // the west gate is sealed until A is won
  await page.evaluate(() => { const l = (window as any).__lw; l.teleportTo('a_gate_west'); l.setCamera(Math.PI / 2, 0.25); l.setKey('KeyW', true); l.advance(3); l.setKey('KeyW', false); });
  s = await st(page); expect(s.gateWestOpen).toBe(false); expect(s.hero.x).toBeGreaterThan(-381);
  await page.evaluate(() => { const l = (window as any).__lw; l.setQuestStep(6); l.teleportTo('a_gate_west'); l.advance(0.3); });
  s = await walkInto(page, -373, -27, Math.PI / 2);
  expect(s.land).toBe('B');
  // the quest begins with real talking
  await page.evaluate(() => (window as any).__lw.standNear('bran'));
  await page.keyboard.press('KeyE');
  await expect(page.locator('#dialogue')).toBeVisible();
  for (let i = 0; i < 10 && await page.locator('#dialogue').isVisible(); i++) { await page.keyboard.press('KeyE'); await page.waitForTimeout(110); }
  expect((await st(page)).questB.step).toBe(2);
  await page.evaluate(() => { const l = (window as any).__lw; l.setQuestStepB(6); l.save(); });
  // back through the gate of the Land of B to the Land of A, and Continue brings you back with the quest done
  s = await walkInto(page, -1500 + 359 - 8, 3, -Math.PI / 2);
  expect(s.land).toBe('A');
  await page.goto('/'); await page.click('#continue'); await ready(page);
  s = await st(page);
  expect(s.land).toBe('A'); expect(s.questB.completed).toBe(true);
  expect(errors).toEqual([]);
});

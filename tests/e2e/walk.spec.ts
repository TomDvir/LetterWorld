import { test, expect } from '@playwright/test';

test('hero walks with WASD, turns with the camera, and jumps', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto('/?empty=1');
  await page.waitForFunction(() => (window as any).__lw?.ready === true, null, { timeout: 30000 });
  const st = () => page.evaluate(() => (window as any).__lw.state());

  await page.evaluate(() => (window as any).__lw.teleportTo('meadow'));
  const s0 = await st();
  expect(s0.hero.grounded).toBe(true);

  // walk forward with real key presses
  await page.keyboard.down('KeyW');
  await page.waitForTimeout(800);
  await page.keyboard.up('KeyW');
  const s1 = await st();
  const dist = Math.hypot(s1.hero.x - s0.hero.x, s1.hero.z - s0.hero.z);
  expect(dist).toBeGreaterThan(1.5);

  // deterministic: advance simulation with the key held
  await page.evaluate(() => { const l = (window as any).__lw; l.teleportTo('meadow'); l.setKey('KeyW', true); l.advance(1); l.setKey('KeyW', false); });
  const s2 = await st();
  expect(Math.hypot(s2.hero.x - s0.hero.x, s2.hero.z - s0.hero.z)).toBeCloseTo(6, 0);

  // jump leaves the ground and returns
  await page.evaluate(() => { const l = (window as any).__lw; l.setKey('Space', true); l.advance(0.2); });
  const air = await st();
  expect(air.hero.grounded).toBe(false);
  expect(air.hero.y - air.ground).toBeGreaterThan(0.5);
  await page.evaluate(() => { const l = (window as any).__lw; l.setKey('Space', false); l.advance(1.5); });
  const down = await st();
  expect(down.hero.grounded).toBe(true);

  // turning the camera changes walking direction
  await page.evaluate(() => { const l = (window as any).__lw; l.teleportTo('meadow'); l.setKey('ArrowRight', true); l.advance(1); l.setKey('ArrowRight', false); });
  const turned = await st();
  expect(Math.abs(turned.camera.yaw)).toBeGreaterThan(1);

  // a clean three-quarter view from the front for the picture
  await page.evaluate(() => { const l = (window as any).__lw; l.teleportTo('meadow'); l.advance(0.5); l.setCamera(2.5, 0.25); });
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'test-results/walk.png' });
  expect(errors).toEqual([]);
});

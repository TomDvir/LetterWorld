import { test, expect } from '@playwright/test';

const VIEWS: Record<string, { zone: string; yaw: number; pitch: number; shot?: [number, number] }> = {
  village: { zone: 'village', yaw: 0.5, pitch: 0.28 },
  forest: { zone: 'forest', yaw: -Math.PI / 2, pitch: 0.25, shot: [58, 12] },
  cave: { zone: 'cave', yaw: Math.PI, pitch: 0.22 },
  volcano: { zone: 'volcano', yaw: 0, pitch: 0.1, shot: [40, -60] },
  valley: { zone: 'valley', yaw: Math.PI / 2 + 0.3, pitch: 0.22 },
  arena: { zone: 'arena', yaw: Math.PI / 2, pitch: 0.35 },
};

test('every zone of the Land of A exists, has a name, and looks right (pictures)', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto('/?empty=1');
  await page.waitForFunction(() => (window as any).__lw?.ready === true, null, { timeout: 30000 });
  for (const [name, v] of Object.entries(VIEWS)) {
    await page.evaluate(([n, yaw, pitch]) => { const l = (window as any).__lw; l.teleportTo(n); l.setCamera(yaw, pitch); l.advance(0.3); }, [name, v.yaw, v.pitch] as const);
    await page.waitForTimeout(300);
    const s = await page.evaluate(() => (window as any).__lw.state());
    expect(s.zone, name).toBe(v.zone);
    await expect(page.locator('#zone')).not.toHaveText('');
    if (v.shot) { // a better spot for the picture
      await page.evaluate(([x, z, yaw, pitch]) => { const l = (window as any).__lw; l.teleport(x, z); l.setCamera(yaw, pitch); l.advance(0.1); }, [v.shot[0], v.shot[1], v.yaw, v.pitch] as const);
    }
    await page.waitForTimeout(300);
    await page.screenshot({ path: `test-results/zone-${name}.png` });
    expect(s.hero.y - s.ground).toBeCloseTo(0, 1); // standing on the ground, not floating or buried
  }
  expect(errors).toEqual([]);
});

test('the world is cheap enough to draw: few draw calls, many trees', async ({ page }) => {
  await page.goto('/?start=A');
  await page.waitForFunction(() => (window as any).__lw?.ready === true, null, { timeout: 30000 });
  const worst = { calls: 0 };
  for (const name of ['village', 'forest', 'cave', 'volcano', 'valley']) {
    await page.evaluate((n) => { const l = (window as any).__lw; l.teleportTo(n); l.advance(0.1); }, name);
    await page.waitForTimeout(500);
    const info = await page.evaluate(() => (window as any).__lw.renderInfo());
    worst.calls = Math.max(worst.calls, info.calls);
    expect(info.trees).toBeGreaterThan(900); // forest plus scattered trees
  }
  console.log('worst draw calls', worst.calls);
  expect(worst.calls).toBeLessThan(300);
  // average frame rate over two seconds in the village (software rendering in a headless browser is slow; real GPUs are much faster)
  await page.evaluate(() => (window as any).__lw.teleportTo('village'));
  await page.waitForTimeout(2500);
  const fps = await page.evaluate(() => (window as any).__lw.fps());
  console.log('headless fps', Math.round(fps));
  expect(fps).toBeGreaterThan(4);
});

test('the climb: walking up the volcano with real key presses', async ({ page }) => {
  await page.goto('/?empty=1');
  await page.waitForFunction(() => (window as any).__lw?.ready === true, null, { timeout: 30000 });
  // from the foot of the volcano, walk toward the crater (north) in simulated time
  const top = await page.evaluate(() => {
    const l = (window as any).__lw;
    l.teleportTo('volcano'); l.setCamera(0, 0.3);
    l.setKey('KeyW', true); l.advance(14); l.setKey('KeyW', false);
    return l.state();
  });
  expect(top.zone).toBe('volcano');
  expect(top.hero.y).toBeGreaterThan(20);
  expect(top.hero.grounded).toBe(true);
});

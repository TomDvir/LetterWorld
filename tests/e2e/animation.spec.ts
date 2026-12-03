import { test, expect } from '@playwright/test';

const ready = (page: any) => page.waitForFunction(() => (window as any).__lw?.ready === true, null, { timeout: 40000 });

test('the world is alive: many animations run, the letter leans when it runs and stretches in the air, people sway and hop, and the land stays cheap to draw', async ({ page }) => {
  test.setTimeout(150000);
  const errors: string[] = [];
  page.on('pageerror', (e: any) => errors.push(String(e)));
  page.on('console', (m: any) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto('/?e=1&d=1&b=1&empty=1&start=A&land=e'); await ready(page);
  expect(await page.evaluate(() => (window as any).__lw.animationCount())).toBeGreaterThan(25);
  // the hero: still, then running, then in the air
  const still = await page.evaluate(() => { const l = (window as any).__lw; l.teleportTo('e_town'); l.advance(0.6); return l.heroPose(); });
  expect(Math.abs(still.rx)).toBeLessThan(0.03);
  const run = await page.evaluate(() => { const l = (window as any).__lw; l.setCamera(0, 0.2); l.setKey('KeyW', true); l.advance(0.7); const p = l.heroPose(); l.setKey('KeyW', false); return p; });
  expect(run.rx).toBeGreaterThan(0.05);
  const air = await page.evaluate(() => { const l = (window as any).__lw; l.advance(0.5); l.setKey('Space', true); l.advance(0.15); const p = l.heroPose(); l.setKey('Space', false); return p; });
  expect(air.sy).toBeGreaterThan(1.03);
  // people: breathing and a hop when the hero is close
  const far = await page.evaluate(() => { const l = (window as any).__lw; l.teleportTo('e_palace'); l.advance(0.5); return l.npcPose('ezra'); });
  const near = await page.evaluate(() => { const l = (window as any).__lw; l.standNear('ezra'); const out: number[] = []; for (let i = 0; i < 20; i++) { l.advance(0.05); out.push(Math.abs(l.npcPose('ezra').rz)); } return Math.max(...out); });
  expect(Math.abs(far.rz)).toBeLessThan(0.05); expect(near).toBeGreaterThan(0.03);
  // ships rock, flags wave, the sea moves: the picture changes between two moments, and the count of draw calls is still low
  await page.evaluate(() => { const l = (window as any).__lw; l.teleportTo('e_pier'); l.setCamera(Math.PI * 0.9, 0.15); l.advance(0.2); });
  await page.waitForTimeout(200);
  const a = await page.screenshot({ path: 'test-results/an-a.png' });
  await page.evaluate(() => (window as any).__lw.advance(1.7));
  await page.waitForTimeout(200);
  const b = await page.screenshot({ path: 'test-results/an-b.png' });
  expect(Buffer.compare(a, b)).not.toBe(0);
  let worst = 0;
  for (const spot of ['e_harbour', 'e_town', 'e_palace', 'e_pier', 'e_light']) {
    await page.evaluate((n) => { const l = (window as any).__lw; l.teleportTo(n); l.advance(0.3); }, spot);
    await page.waitForTimeout(150);
    worst = Math.max(worst, (await page.evaluate(() => (window as any).__lw.renderInfo())).calls);
  }
  console.log('Land of E with animations: worst draw calls', worst);
  expect(worst).toBeLessThan(300);
  // the Land of D: windmills turn, smoke, flags
  await page.evaluate(() => { const l = (window as any).__lw; l.teleportTo('d_farm'); l.advance(0.3); });
  const dCalls = await page.evaluate(() => (window as any).__lw.renderInfo().calls);
  expect(dCalls).toBeLessThan(300);
  expect(errors).toEqual([]);
});

import { test, expect } from '@playwright/test';

const watch = (page: any) => {
  const errors: string[] = [];
  page.on('console', (m: any) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e: any) => errors.push(String(e)));
  return errors;
};
const ready = (page: any) => page.waitForFunction(() => (window as any).__lw?.ready === true, null, { timeout: 40000 });
const st = (page: any) => page.evaluate(() => (window as any).__lw.state());
const FOG_A = 0xdff1ff, FOG_C = 0xfff0d8;

test('the Land of C exists: its places have names, ground is flat where it should be, fog and sky change', async ({ page }) => {
  const errors = watch(page);
  await page.goto('/?lands=1&empty=1&start=A');
  await ready(page);
  expect((await st(page)).land).toBe('A');
  expect((await st(page)).fog).toBe(FOG_A);
  for (const [spot, zone] of [['c_forum', 'c_forum'], ['c_arena', 'c_arena'], ['c_camp', 'c_camp'], ['c_hills', 'c_hills']]) {
    await page.evaluate((n) => { const l = (window as any).__lw; l.teleportTo(n); l.setCamera(-Math.PI / 2, 0.3); l.advance(0.3); }, spot);
    await page.waitForTimeout(250);
    const s = await st(page);
    expect(s.land, spot).toBe('C');
    expect(s.zone, spot).toBe(zone);
    expect(s.fog, spot).toBe(FOG_C);
    expect(s.hero.y - s.ground, spot).toBeCloseTo(0, 1);
    await expect(page.locator('#zone')).not.toHaveText('');
    await page.screenshot({ path: `test-results/c1-${spot}.png` });
  }
  // the quest log shows the Land of C quest, not the Land of A one
  await expect(page.locator('#quest')).toContainText('Gladiator games');
  // back in the Land of A everything is as before
  await page.evaluate(() => (window as any).__lw.teleportTo('village'));
  await page.evaluate(() => (window as any).__lw.advance(0.3));
  const a = await st(page);
  expect(a.land).toBe('A'); expect(a.fog).toBe(FOG_A); expect(a.zone).toBe('village');
  expect(errors).toEqual([]);
});

test('the gate in the Land of A: sealed before the letter A is won, then it opens and leads to the Land of C and back', async ({ page }) => {
  test.setTimeout(120000);
  const errors = watch(page);
  await page.goto('/?lands=1&empty=1&start=A');
  await ready(page);
  // sealed: the wall stops the hero
  const stopped = await page.evaluate(() => {
    const l = (window as any).__lw;
    l.teleport(369, 30); l.setCamera(-Math.PI / 2, 0.25);
    l.setKey('KeyW', true); l.advance(4); l.setKey('KeyW', false);
    return l.state();
  });
  expect(stopped.gateOpen).toBe(false);
  expect(stopped.land).toBe('A');
  expect(stopped.hero.x).toBeLessThan(381);
  // the letter A is won (the quest is finished): the gate opens
  await page.evaluate(() => { const l = (window as any).__lw; l.setQuestStep(6); l.teleport(369, 27); l.setCamera(-Math.PI / 2, 0.25); l.advance(0.3); });
  expect((await st(page)).gateOpen).toBe(true);
  await page.waitForTimeout(400);
  await page.screenshot({ path: 'test-results/c1-gate-open.png' });
  // walk through it
  const mid = await page.evaluate(() => { const l = (window as any).__lw; l.setKey('KeyW', true); for (let i = 0; i < 400; i++) { l.advance(0.05); if (l.state().travelling) break; } l.setKey('KeyW', false); return l.state(); });
  expect(mid.travelling).toBe(true);                           // the screen is fading
  await expect.poll(async () => parseFloat(await page.locator('#fade').evaluate((e: HTMLElement) => getComputedStyle(e).opacity)), { timeout: 3000, intervals: [10] }).toBeGreaterThan(0.85);   // nearly black (the fade back starts soon after)
  const inC = await page.evaluate(() => { const l = (window as any).__lw; l.advance(1); return l.state(); });
  expect(inC.land).toBe('C');
  expect(inC.travelling).toBe(false);
  expect(inC.fog).toBe(FOG_C);
  expect(Math.hypot(inC.hero.x - 1166, inC.hero.z - 0)).toBeLessThan(2);   // arrives inside the Land of C, away from the gate
  await expect(page.locator('#toast')).toContainText('Land of C');
  // and it does not bounce straight back
  await page.evaluate(() => (window as any).__lw.advance(2));
  expect((await st(page)).land).toBe('C');
  // the way back: the gate in the Land of C is always open
  await page.evaluate(() => { const l = (window as any).__lw; l.teleportTo('c_gate'); l.setCamera(Math.PI / 2, 0.25); l.advance(0.3); });
  await page.waitForTimeout(400);
  await page.screenshot({ path: 'test-results/c1-gate-c.png' });
  const back = await page.evaluate(() => { const l = (window as any).__lw; l.setKey('KeyW', true); for (let i = 0; i < 400; i++) { l.advance(0.05); if (l.state().travelling) break; } l.setKey('KeyW', false); l.advance(1); return l.state(); });
  expect(back.land).toBe('A');
  expect(back.fog).toBe(FOG_A);
  expect(Math.hypot(back.hero.x - 369, back.hero.z - 30)).toBeLessThan(2);
  expect(errors).toEqual([]);
});

test('with the Land of C switched off (?lands=0) the gate stays sealed even after winning A', async ({ page }) => {
  const errors = watch(page);
  await page.goto('/?lands=0&empty=1&start=A');
  await ready(page);
  const s = await page.evaluate(() => {
    const l = (window as any).__lw;
    l.setQuestStep(6); l.teleport(369, 27); l.setCamera(-Math.PI / 2, 0.25);
    l.setKey('KeyW', true); l.advance(5); l.setKey('KeyW', false);
    return l.state();
  });
  expect(s.landCEnabled).toBe(false);
  expect(s.gateOpen).toBe(false);
  expect(s.land).toBe('A');
  expect(s.hero.x).toBeLessThan(381);
  expect(errors).toEqual([]);
});

test('starting in the Land of C (choosing C): wakes up in the forum; it only works when the land is open', async ({ page }) => {
  const errors = watch(page);
  await page.goto('/?lands=1&empty=1&start=C&land=c');
  await ready(page);
  await page.evaluate(() => (window as any).__lw.advance(0.3));
  let s = await st(page);
  expect(s.land).toBe('C');
  expect(s.zone).toBe('c_forum');
  expect(s.visual.belly).toBe('C');
  expect(s.equipment.owned).toEqual([]);
  expect(Math.hypot(s.hero.x - 1500, s.hero.z - 9)).toBeLessThan(2);
  await page.goto('/?lands=0&empty=1&start=C&land=c');     // land switched off: starts in the Land of A
  await ready(page);
  await page.evaluate(() => (window as any).__lw.advance(0.3));
  s = await st(page);
  expect(s.land).toBe('A');
  expect(errors).toEqual([]);
});

test('in the Land of C: defeat wakes you in the forum, and saving and Continue bring you back there', async ({ page }) => {
  const errors = watch(page);
  await page.goto('/?lands=1&empty=1&start=Z');
  await ready(page);
  await page.evaluate(() => { const l = (window as any).__lw; l.teleportTo('c_hills'); l.giveCoins(50); l.advance(0.2); l.damageHero(9999); l.advance(0.2); });
  let s = await st(page);
  expect(s.land).toBe('C');                                 // woke up in the Land of C, not the Land of A
  expect(s.zone).toBe('c_forum');
  expect(s.hero.hp).toBe(100);
  expect(s.coins).toBe(45);
  await page.evaluate(() => { const l = (window as any).__lw; l.teleportTo('c_arena'); l.advance(0.2); l.save(); });
  await page.goto('/');                                      // plain link: title screen, then Continue
  await page.click('#continue');
  await ready(page);
  await page.waitForFunction(() => (window as any).__lw.state().zone === 'c_arena');
  s = await st(page);
  expect(s.land).toBe('C');
  expect(s.fog).toBe(FOG_C);
  expect(s.coins).toBe(45);
  expect(errors).toEqual([]);
});

test('an old save without a land still loads, in the Land of A', async ({ page }) => {
  const errors = watch(page);
  await page.goto('/?empty=1&start=A');
  await ready(page);
  await page.evaluate(() => { (window as any).__lw.save(); const d = JSON.parse(localStorage.getItem('letterworld.save.v1')!); delete d.land; localStorage.setItem('letterworld.save.v1', JSON.stringify(d)); });
  await page.goto('/');
  await page.click('#continue');
  await ready(page);
  await page.evaluate(() => (window as any).__lw.advance(0.3));
  expect((await st(page)).land).toBe('A');
  expect(errors).toEqual([]);
});

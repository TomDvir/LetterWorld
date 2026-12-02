import { test, expect } from '@playwright/test';

const watch = (page: any) => {
  const errors: string[] = [];
  page.on('console', (m: any) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e: any) => errors.push(String(e)));
  return errors;
};
const ready = (page: any) => page.waitForFunction(() => (window as any).__lw?.ready === true, null, { timeout: 40000 });
const st = (page: any) => page.evaluate(() => (window as any).__lw.state());
const talkAll = async (page: any, id: string) => {
  await page.evaluate((i: string) => (window as any).__lw.standNear(i), id);
  await page.keyboard.press('KeyE');
  await expect(page.locator('#dialogue')).toBeVisible();
  for (let i = 0; i < 10 && await page.locator('#dialogue').isVisible(); i++) { await page.keyboard.press('KeyE'); await page.waitForTimeout(110); }
  await expect(page.locator('#dialogue')).toBeHidden();
};
const kills = (page: any, type: string, n: number) => page.evaluate(([t, count]: [string, number]) => {
  const l = (window as any).__lw;
  for (let i = 0; i < count; i++) { l.spawnEnemyNear(t, 0, -3); l.killNearestEnemy(); l.advance(0.2); }
}, [type, n]);
const walkTo = (page: any, pts: { x: number; z: number }[]) => page.evaluate((ps: { x: number; z: number }[]) => { const l = (window as any).__lw; for (const p of ps) { l.teleport(p.x, p.z); l.advance(0.3); } }, pts);
const SIDE = {
  footprints: [{ x: -80, z: 62 }, { x: -22, z: 102 }, { x: 44, z: 112 }], bait: { x: 80, z: 80 },
  hoofprints: [{ x: -1500 + 100, z: 172 }, { x: -1500 + 32, z: 186 }, { x: -1500 - 45, z: 200 }],
  sheaves: [{ x: -1500 + 130 + 30, z: 110 + 6 }, { x: -1500 + 130 - 12, z: 110 - 27 }, { x: -1500 + 130 - 30, z: 110 - 12 }],
};

test('all the places of the extra stories can be reached (nobody stuck on the givers, prints, sheaves)', async ({ page }) => {
  const errors = watch(page);
  await page.goto('/?lands=1&b=1&z=1&empty=1&start=A'); await ready(page);
  const bad = await page.evaluate((places: { x: number; z: number }[]) => {
    const l = (window as any).__lw; const out: string[] = [];
    for (const id of ['atlas', 'bertha', 'cassian', 'zelda']) { l.standNear(id); l.advance(0.1); if (l.heroStuck()) out.push('next to ' + id); const n = l.state().npcs.find((x: any) => x.id === id); if (!n) out.push('no ' + id); }
    for (const p of places) if (l.blockedAt(p.x, p.z)) out.push(`blocked ${p.x},${p.z}`);
    return out;
  }, [...SIDE.footprints, SIDE.bait, ...SIDE.hoofprints, ...SIDE.sheaves]);
  expect(bad).toEqual([]);
  expect(errors).toEqual([]);
});

test('The great mammoth hunt (Land of A): footprints, boars, bait, the Mammoth, the spear; saved at every step', async ({ page }) => {
  test.setTimeout(150000);
  const errors = watch(page);
  await page.goto('/?empty=1&start=A'); await ready(page);
  await page.evaluate(() => { const l = (window as any).__lw; l.teleportTo('village'); l.advance(0.3); });
  let s = await st(page);
  expect(s.side.mammoth.step).toBe(0);
  await expect(page.locator('#side-text')).toContainText('Atlas');
  await walkTo(page, SIDE.footprints);                                            // before the quest: does not count
  expect((await st(page)).side.mammoth.step).toBe(0);
  await page.evaluate(() => (window as any).__lw.standNear('atlas'));
  await page.keyboard.press('KeyE'); await expect(page.locator('#dialogue')).toBeVisible();
  await page.keyboard.press('Escape'); await page.waitForTimeout(150);
  expect((await st(page)).side.mammoth.step).toBe(0);                             // Esc does not count
  await talkAll(page, 'atlas');
  s = await st(page); expect(s.side.mammoth.step).toBe(1);
  await expect(page.locator('#side-text')).toContainText('footprints');
  await page.screenshot({ path: 'test-results/m2-side-log.png' });
  const c0 = s.coins;
  await page.evaluate((p) => { const l = (window as any).__lw; l.teleport(p.x - 8, p.z); l.setCamera(Math.PI / 2, 0.3); l.advance(0.4); }, SIDE.footprints[0]);
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'test-results/m3-footprint.png' });
  await walkTo(page, SIDE.footprints);
  s = await st(page); expect(s.side.mammoth.step).toBe(2); expect(s.coins - c0).toBe(15);
  await kills(page, 'boar', 3);
  s = await st(page); expect(s.side.mammoth.step).toBe(3);
  await page.evaluate(() => (window as any).__lw.save());
  await page.goto('/'); await page.click('#continue'); await ready(page);                  // saved in the middle: still step 3
  expect((await st(page)).side.mammoth.step).toBe(3);
  await walkTo(page, [SIDE.bait]);
  s = await st(page); expect(s.side.mammoth.step).toBe(4); expect(s.mammoth).not.toBeNull();
  await page.evaluate(() => { const l = (window as any).__lw; l.teleport(80 - 14, 80 + 10); l.setCamera(-0.7, 0.25); l.advance(0.4); });
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'test-results/m3-mammoth.png' });
  await page.evaluate(() => { const l = (window as any).__lw; l.hurtMammoth(99999); l.advance(0.5); });
  s = await st(page); expect(s.side.mammoth.step).toBe(5); expect(s.coins - c0).toBe(60);
  expect(s.weapon.owned).not.toContain('tusk_spear');                                // the spear comes after the talk
  await talkAll(page, 'atlas');
  s = await st(page); expect(s.side.mammoth.done).toBe(true); expect(s.weapon.owned).toContain('tusk_spear'); expect(s.weapon.held).toBe('tusk_spear');
  await page.screenshot({ path: 'test-results/m3-spear.png' });
  await talkAll(page, 'atlas');                                                      // paid once
  expect((await st(page)).coins).toBe(s.coins);
  await page.evaluate(() => (window as any).__lw.save());
  await page.goto('/'); await page.click('#continue'); await ready(page);
  s = await st(page); expect(s.side.mammoth.done).toBe(true); expect(s.weapon.owned).toContain('tusk_spear');
  expect(errors).toEqual([]);
});

test('The runaway golden bull (Land of B): hoof prints, wheat, calming the bull, the axe', async ({ page }) => {
  test.setTimeout(150000);
  const errors = watch(page);
  await page.goto('/?b=1&empty=1&start=A'); await ready(page);
  await page.evaluate(() => { const l = (window as any).__lw; l.teleportTo('b_farms'); l.advance(0.3); });
  await walkTo(page, SIDE.hoofprints);                                            // before the quest: nothing
  expect((await st(page)).side.bull.step).toBe(0);
  await talkAll(page, 'bertha');
  let s = await st(page); expect(s.side.bull.step).toBe(1);
  const c0 = s.coins;
  await walkTo(page, SIDE.sheaves);                                               // wrong step: the sheaves do not count yet
  expect((await st(page)).side.bull.step).toBe(1);
  await walkTo(page, SIDE.hoofprints);
  s = await st(page); expect(s.side.bull.step).toBe(2);
  await walkTo(page, SIDE.sheaves);
  s = await st(page); expect(s.side.bull.step).toBe(3); expect(s.bull).not.toBeNull(); expect(s.coins - c0).toBe(30);
  await page.evaluate(() => { const l = (window as any).__lw; const b = l.state().bull; l.teleport(b.x + 3, b.z + 10); l.setCamera(0.3, 0.25); l.advance(0.3); });
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'test-results/m4-bull.png' });
  await page.evaluate(() => { const l = (window as any).__lw; l.hurtBull(240 * 0.8); l.advance(0.3); });   // down to 20%: it calms
  s = await st(page); expect(s.side.bull.step).toBe(4); expect(s.bull).toBeNull(); expect(s.coins - c0).toBe(60);
  await talkAll(page, 'bertha');
  s = await st(page); expect(s.side.bull.done).toBe(true); expect(s.weapon.owned).toContain('bull_axe');
  expect(errors).toEqual([]);
});

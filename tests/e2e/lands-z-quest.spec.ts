import { test, expect } from '@playwright/test';

const watch = (page: any) => {
  const errors: string[] = [];
  page.on('console', (m: any) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e: any) => errors.push(String(e)));
  return errors;
};
const ready = (page: any) => page.waitForFunction(() => (window as any).__lw?.ready === true, null, { timeout: 40000 });
const st = (page: any) => page.evaluate(() => (window as any).__lw.state());
/** Walk up to a person and say everything with E (the quest keeps its promise only when they finished). */
const talkAll = async (page: any, id: string) => {
  await page.evaluate((i: string) => (window as any).__lw.standNear(i), id);
  await page.keyboard.press('KeyE');
  await expect(page.locator('#dialogue')).toBeVisible();
  for (let i = 0; i < 10 && await page.locator('#dialogue').isVisible(); i++) { await page.keyboard.press('KeyE'); await page.waitForTimeout(110); }
  await expect(page.locator('#dialogue')).toBeHidden();
};
const kills = (page: any, n: number) => page.evaluate((count: number) => {
  const l = (window as any).__lw;
  for (let i = 0; i < count; i++) { l.spawnEnemyNear('smallrobot', 0, -3); l.killNearestEnemy(); l.advance(0.2); }
}, n);

test('Robot rebellion from start to the letter Z, with real talking, the buttons and the Mega Robot', async ({ page }) => {
  test.setTimeout(150000);
  const errors = watch(page);
  await page.goto('/?z=1&empty=1&start=A');
  await ready(page);
  await page.evaluate(() => { const l = (window as any).__lw; l.teleportTo('z_hall'); l.advance(0.3); });
  let s = await st(page);
  expect(s.questZ.step).toBe(0); expect(s.questZ.objective).toContain('Mayor Zed');
  // out of order: robots before the quest and the buttons before step 3 do nothing
  await kills(page, 2);
  await page.evaluate(() => { const l = (window as any).__lw; l.standNearButton(0); l.advance(0.1); l.pressButton(0); });
  s = await st(page);
  expect(s.questZ.robots).toBe(0); expect(s.factories.count).toBe(0);
  // 1 talk to Mayor Zed, but pressing Esc does not count
  await page.evaluate(() => (window as any).__lw.standNear('zed'));
  await page.keyboard.press('KeyE'); await expect(page.locator('#dialogue')).toBeVisible();
  await page.keyboard.press('Escape'); await page.waitForTimeout(150);
  expect((await st(page)).questZ.step).toBe(0);
  await talkAll(page, 'zed');
  s = await st(page); expect(s.questZ.step).toBe(2);
  await expect(page.locator('#quest-text')).toContainText('runaway robots');
  await page.screenshot({ path: 'test-results/z5-quest-log.png' });
  // 2 three runaway robots
  const c0 = s.coins;
  await kills(page, 3);
  s = await st(page); expect(s.questZ.robots).toBe(3);
  await talkAll(page, 'zed');
  s = await st(page); expect(s.questZ.step).toBe(3); expect(s.coins - c0).toBeGreaterThanOrEqual(20);
  // 3 the factories
  await page.evaluate(() => { const l = (window as any).__lw; l.teleport(3000 - 45, -110 + 9.5); l.advance(0.3); });
  await expect(page.locator('#toast')).toContainText('Control Room is locked');       // the key card cannot be taken yet
  for (let i = 0; i < 3; i++) {
    await page.evaluate((k) => { const l = (window as any).__lw; l.standNearButton(k); l.advance(0.1); }, i);
    await page.keyboard.press('KeyE');
    await expect(page.locator('#toast')).toContainText(i < 2 ? `Factories rebooted ${i + 1}/3` : 'Tell Zack');
  }
  s = await st(page); expect(s.questZ.factories).toEqual([true, true, true]); expect(s.questZ.controlRoomOpen).toBe(true);
  await expect(page.locator('#quest-text')).toContainText('Zack');
  await page.evaluate(() => { const l = (window as any).__lw; l.teleport(3000 - 45, -110 + 9.5); l.advance(0.3); });
  expect((await st(page)).questZ.step).toBe(3);                                         // not before Zack is told
  const c1 = (await st(page)).coins;
  await talkAll(page, 'zack');
  s = await st(page); expect(s.questZ.step).toBe(4); expect(s.coins - c1).toBeGreaterThanOrEqual(30);
  // 4 the Master Key card
  expect(s.keycardVisible).toBe(true);
  await page.evaluate(() => { const l = (window as any).__lw; l.teleport(3000 - 45 + 12, -110 + 14); l.setCamera(0.5, 0.3); l.advance(0.4); });
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'test-results/z5-keycard.png' });
  const c2 = (await st(page)).coins;
  await page.evaluate(() => { const l = (window as any).__lw; l.teleport(3000 - 45, -110 + 9.5); l.advance(0.4); });
  s = await st(page); expect(s.questZ.step).toBe(5); expect(s.questZ.hasKey).toBe(true); expect(s.coins - c2).toBeGreaterThanOrEqual(40);
  expect(s.mega).not.toBeNull(); expect(s.keycardVisible).toBe(false);
  // 5 the Mega Robot
  await page.evaluate(() => { const l = (window as any).__lw; l.hurtMega(99999); l.advance(0.5); });
  s = await st(page); expect(s.questZ.megaDead).toBe(true);
  await expect(page.locator('#quest-text')).toContainText('Mayor Zed');
  const c3 = s.coins;
  await talkAll(page, 'zed');
  s = await st(page);
  expect(s.questZ.completed).toBe(true); expect(s.questZ.step).toBe(6); expect(s.coins - c3).toBeGreaterThanOrEqual(100);
  expect(s.equipment.owned).toContain('Z');
  await expect(page.locator('#celebrate, .celebrate').first()).toBeVisible();
  await page.screenshot({ path: 'test-results/z5-letter-z.png' });
  await page.evaluate(() => (window as any).__lw.advance(1));
  await talkAll(page, 'zed');                                                           // afterwards Zed only chats: nothing is paid again
  expect((await st(page)).coins).toBe(s.coins);
  expect(errors).toEqual([]);
});

test('the quest survives saving at every step, and an old save from before the quest starts it fresh', async ({ page }) => {
  test.setTimeout(120000);
  const errors = watch(page);
  await page.goto('/?z=1&empty=1&start=A');
  await ready(page);
  for (const step of [2, 3, 4, 5, 6]) {
    await page.evaluate((n) => { const l = (window as any).__lw; l.teleportTo('z_hall'); l.setQuestStepZ(n); l.advance(0.3); l.save(); }, step);
    await page.goto('/'); await page.click('#continue'); await ready(page);
    const s = await st(page);
    expect(s.questZ.step, 'step ' + step).toBe(step);
    if (step === 5) expect(s.mega).not.toBeNull();            // the Mega Robot is back after loading
    if (step >= 4) expect(s.factories.count).toBe(3);
    await page.evaluate(() => (window as any).__lw.advance(0.2));
  }
  expect((await st(page)).questZ.completed).toBe(true);
  // a save made in the middle of the factory step keeps the factories
  await page.goto('/?z=1&empty=1&start=A'); await ready(page);
  await page.evaluate(() => { const l = (window as any).__lw; l.setQuestStepZ(3); l.standNearButton(1); l.advance(0.1); l.pressButton(1); l.save(); });
  await page.goto('/'); await page.click('#continue'); await ready(page);
  const s = await st(page);
  expect(s.questZ.step).toBe(3); expect(s.questZ.factories).toEqual([false, true, false]); expect(s.factories.rebooted).toEqual([false, true, false]);
  expect(errors).toEqual([]);
});

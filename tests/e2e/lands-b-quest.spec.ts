import { test, expect } from '@playwright/test';

const watch = (page: any) => {
  const errors: string[] = [];
  page.on('console', (m: any) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e: any) => errors.push(String(e)));
  return errors;
};
const ready = (page: any) => page.waitForFunction(() => (window as any).__lw?.ready === true, null, { timeout: 40000 });
const st = (page: any) => page.evaluate(() => (window as any).__lw.state());
const BX = -1500;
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

test('The stolen bronze from start to the letter B, with real talking, the chest, the bars and the Bandit King', async ({ page }) => {
  test.setTimeout(150000);
  const errors = watch(page);
  await page.goto('/?b=1&empty=1&start=A'); await ready(page);
  await page.evaluate(() => { const l = (window as any).__lw; l.teleportTo('b_woods'); l.advance(0.3); });
  let s = await st(page);
  expect(s.questB.step).toBe(0); expect(s.questB.objective).toContain('Chief Bran');
  await kills(page, 'bear', 2);                                                   // before the quest: does not count
  expect((await st(page)).questB.bears).toBe(0);
  // 1 Chief Bran: Esc does not count
  await page.evaluate(() => (window as any).__lw.standNear('bran'));
  await page.keyboard.press('KeyE'); await expect(page.locator('#dialogue')).toBeVisible();
  await page.keyboard.press('Escape'); await page.waitForTimeout(150);
  expect((await st(page)).questB.step).toBe(0);
  await talkAll(page, 'bran');
  s = await st(page); expect(s.questB.step).toBe(2);
  await expect(page.locator('#quest-text')).toContainText('bears');
  await page.screenshot({ path: 'test-results/b5-quest-log.png' });
  // 2 three bears
  const c0 = s.coins;
  await page.evaluate(() => (window as any).__lw.teleportTo('b_woods'));
  await kills(page, 'thief', 2);                                                  // wrong kind: does not count
  await kills(page, 'bear', 3);
  s = await st(page); expect(s.questB.bears).toBe(3); expect(s.questB.thieves).toBe(0);
  await talkAll(page, 'bran');
  s = await st(page); expect(s.questB.step).toBe(3); expect(s.coins - c0).toBeGreaterThanOrEqual(20);
  // 3 thieves, chest, Brokk
  await page.evaluate(() => { const l = (window as any).__lw; l.teleport(-1500 + 150 + 8, -130 - 3 + 2); l.advance(0.3); });
  expect((await st(page)).questB.hasChest).toBe(false);                           // the thieves guard it
  await expect(page.locator('#toast')).toContainText('guarding');
  await page.evaluate(() => (window as any).__lw.teleportTo('b_hillfort'));
  await kills(page, 'thief', 3);
  s = await st(page); expect(s.questB.thieves).toBe(3); expect(s.chestVisible).toBe(true);
  await page.evaluate(() => { const l = (window as any).__lw; l.teleport(-1500 + 150 + 8, -130 - 3 + 2); l.advance(0.4); });
  expect((await st(page)).questB.hasChest).toBe(true);
  await page.waitForTimeout(250);
  await page.screenshot({ path: 'test-results/b5-chest.png' });
  const c1 = (await st(page)).coins;
  await talkAll(page, 'bran');                                                    // the chest does not go to Bran
  expect((await st(page)).questB.step).toBe(3);
  await talkAll(page, 'brokk');
  s = await st(page); expect(s.questB.step).toBe(4); expect(s.coins - c1).toBeGreaterThanOrEqual(30);
  // 4 three bronze bars on the farms
  expect(s.barsVisible).toEqual([true, true, true]);
  await page.evaluate(() => (window as any).__lw.teleportTo('b_farms'));
  await page.evaluate(() => { const l = (window as any).__lw; l.setCamera(0.5, 0.3); l.advance(0.4); });
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'test-results/b5-bars.png' });
  const c2 = (await st(page)).coins;
  for (const [i, p] of [[0, [12, -9]], [1, [-22, 8]]] as [number, number[]][]) {
    await page.evaluate(([x, z]) => { const l = (window as any).__lw; l.teleport(x, z); l.advance(0.3); }, [-1500 + 130 + p[0], 110 + p[1]]);
    s = await st(page); expect(s.questB.bars[i]).toBe(true); expect(s.questB.step).toBe(4);
  }
  await page.evaluate(() => { const l = (window as any).__lw; l.teleport(-1500 + 130 + 4, 110 + 33); l.advance(0.3); });
  s = await st(page); expect(s.questB.step).toBe(5); expect(s.coins - c2).toBeGreaterThanOrEqual(40);
  expect(s.king).not.toBeNull(); expect(s.barsVisible).toEqual([false, false, false]);
  // 5 the Bandit King
  await page.evaluate(() => { const l = (window as any).__lw; l.hurtKing(99999); l.advance(0.5); });
  s = await st(page); expect(s.questB.kingDead).toBe(true);
  await expect(page.locator('#quest-text')).toContainText('Chief Bran');
  const c3 = s.coins;
  await talkAll(page, 'bran');
  s = await st(page);
  expect(s.questB.completed).toBe(true); expect(s.questB.step).toBe(6); expect(s.coins - c3).toBeGreaterThanOrEqual(100);
  expect(s.equipment.owned).toContain('B');
  await page.screenshot({ path: 'test-results/b5-letter-b.png' });
  await page.evaluate(() => (window as any).__lw.advance(1));
  await talkAll(page, 'bran');                                                    // afterwards Bran only chats: nothing is paid again
  expect((await st(page)).coins).toBe(s.coins);
  expect(errors).toEqual([]);
});

test('the quest survives saving at every step; the chest and the bars are where they should be', async ({ page }) => {
  test.setTimeout(120000);
  const errors = watch(page);
  await page.goto('/?b=1&empty=1&start=A'); await ready(page);
  const stuck = await page.evaluate(() => {
    const l = (window as any).__lw; const bad: string[] = [];
    const spots: [string, number, number][] = [['chest', -1500 + 150 + 8, -130 - 3], ['bar0', -1500 + 142, 101], ['bar1', -1500 + 108, 118], ['bar2', -1500 + 134, 143]];
    for (const [name, x, z] of spots) { l.teleport(x, z); l.advance(0.1); if (l.heroStuck()) bad.push(name); }
    return bad;
  });
  expect(stuck).toEqual([]);
  for (const step of [2, 3, 4, 5, 6]) {
    await page.evaluate((n) => { const l = (window as any).__lw; l.teleportTo('b_moot'); l.setQuestStepB(n); l.advance(0.3); l.save(); }, step);
    await page.goto('/'); await page.click('#continue'); await ready(page);
    const s = await st(page);
    expect(s.questB.step, 'step ' + step).toBe(step);
    if (step === 5) expect(s.king).not.toBeNull();            // the Bandit King is back after loading
    await page.evaluate(() => (window as any).__lw.advance(0.2));
  }
  expect((await st(page)).questB.completed).toBe(true);
  await page.goto('/?b=1&empty=1&start=A'); await ready(page);
  await page.evaluate(() => { const l = (window as any).__lw; l.setQuestStepB(4); l.teleport(-1500 + 142, 101); l.advance(0.3); l.save(); });
  await page.goto('/'); await page.click('#continue'); await ready(page);
  const s = await st(page);
  expect(s.questB.step).toBe(4); expect(s.questB.bars).toEqual([true, false, false]);   // the first bar was taken and saved
  expect(errors).toEqual([]);
});

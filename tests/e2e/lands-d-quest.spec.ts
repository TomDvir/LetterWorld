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
}, [t0(type), n]);
const t0 = (s: string) => s;
const DC = -3000;

test('Dragon trouble from start to the letter D: king, goblins, dark knights, crown, rune stones, the Dragon', async ({ page }) => {
  test.setTimeout(150000);
  const errors = watch(page);
  await page.goto('/?b=1&d=1&empty=1&start=A'); await ready(page);
  await page.evaluate(() => { const l = (window as any).__lw; l.teleportTo('d_forest'); l.advance(0.3); });
  let s = await st(page);
  expect(s.questD.step).toBe(0); expect(s.questD.objective).toContain('King Dorian');
  await kills(page, 'goblin', 2);
  expect((await st(page)).questD.goblins).toBe(0);
  await talkAll(page, 'dorian');
  s = await st(page); expect(s.questD.step).toBe(2);
  const c0 = s.coins;
  await page.evaluate(() => (window as any).__lw.teleportTo('d_forest'));
  await kills(page, 'darkknight', 2);
  await kills(page, 'goblin', 3);
  s = await st(page); expect(s.questD.goblins).toBe(3); expect(s.questD.knights).toBe(0);
  await talkAll(page, 'dorian');
  s = await st(page); expect(s.questD.step).toBe(3); expect(s.coins - c0).toBeGreaterThanOrEqual(20);
  await page.evaluate(() => { const l = (window as any).__lw; l.teleport(-3000 - 150 - 4, -160 + 3); l.advance(0.3); });
  expect((await st(page)).questD.hasCrown).toBe(false);
  await page.evaluate(() => (window as any).__lw.teleportTo('d_camp'));
  await kills(page, 'darkknight', 3);
  s = await st(page); expect(s.questD.knights).toBe(3); expect(s.crownVisible).toBe(true);
  await page.evaluate(() => { const l = (window as any).__lw; l.teleport(-3000 - 150 - 4, -160 + 3); l.advance(0.4); });
  expect((await st(page)).questD.hasCrown).toBe(true);
  await page.waitForTimeout(250);
  await page.screenshot({ path: 'test-results/d5-crown.png' });
  const c1 = (await st(page)).coins;
  await talkAll(page, 'dunstan');
  s = await st(page); expect(s.questD.step).toBe(4); expect(s.coins - c1).toBeGreaterThanOrEqual(30);
  expect(s.runesVisible).toEqual([true, true, true]);
  const c2 = s.coins;
  const R = [[40, -55], [-55, 10], [15, 62]];
  for (const [i, p] of R.entries()) {
    await page.evaluate(([x, z]) => { const l = (window as any).__lw; l.teleport(x, z); l.advance(0.3); }, [DC - 170 + p[0], 110 + p[1]]);
    s = await st(page); expect(s.questD.runes[i]).toBe(true);
  }
  s = await st(page); expect(s.questD.step).toBe(5); expect(s.coins - c2).toBeGreaterThanOrEqual(40);
  expect(s.dragon).not.toBeNull();
  await page.evaluate(() => { const l = (window as any).__lw; l.teleportTo('d_lair'); l.advance(0.5); });
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'test-results/d5-dragon.png' });
  await page.evaluate(() => { const l = (window as any).__lw; l.hurtDragon(99999); l.advance(0.5); });
  s = await st(page); expect(s.questD.dragonDead).toBe(true);
  const c3 = s.coins;
  await talkAll(page, 'dorian');
  s = await st(page);
  expect(s.questD.completed).toBe(true); expect(s.coins - c3).toBeGreaterThanOrEqual(100);
  expect(s.equipment.owned).toContain('D');
  await talkAll(page, 'dorian');
  expect((await st(page)).coins).toBe(s.coins);
  expect(errors).toEqual([]);
});

test('the quest survives saving; the crown and runes are reachable; the shop of Dara works', async ({ page }) => {
  test.setTimeout(120000);
  const errors = watch(page);
  await page.goto('/?b=1&d=1&empty=1&start=A'); await ready(page);
  const stuck = await page.evaluate(() => {
    const l = (window as any).__lw; const bad: string[] = [];
    const spots: [string, number, number][] = [['crown', -3000 - 154, -157], ['r0', -3000 - 130, 55], ['r1', -3000 - 225, 120], ['r2', -3000 - 155, 172], ['king', -3000, -68], ['dunstan', -2965, 23], ['dara', -3027, 30.6]];
    for (const [name, x, z] of spots) { l.teleport(x, z); l.advance(0.1); if (l.heroStuck()) bad.push(name); }
    return bad;
  });
  expect(stuck).toEqual([]);
  for (const step of [2, 4, 5, 6]) {
    await page.evaluate((n) => { const l = (window as any).__lw; l.teleportTo('d_town'); l.setQuestStepD(n); l.advance(0.3); l.save(); }, step);
    await page.goto('/?d=1'); await page.click('#continue'); await ready(page);
    const s = await st(page);
    expect(s.questD.step).toBe(step); expect(s.land).toBe('D');
  }
  expect(errors).toEqual([]);
});

test("The knight's lost sword (Land of D): three blade pieces, four dark knights, Dunstan, the Dragon-slayer Blade", async ({ page }) => {
  test.setTimeout(150000);
  const errors = watch(page);
  await page.goto('/?b=1&d=1&empty=1&start=A'); await ready(page);
  const shards = [{ x: -3150 + 20, z: -160 + 20 }, { x: -2860 + 30, z: 120 - 30 }, { x: -2905, z: -170 }];
  const walkTo = (pts: { x: number; z: number }[]) => page.evaluate((ps: { x: number; z: number }[]) => { const l = (window as any).__lw; for (const p of ps) { l.teleport(p.x, p.z); l.advance(0.3); } }, pts);
  const stuck = await page.evaluate((ps: { x: number; z: number }[]) => { const l = (window as any).__lw; const bad: number[] = []; ps.forEach((p, i) => { l.teleport(p.x, p.z); l.advance(0.1); if (l.heroStuck()) bad.push(i); }); l.teleport(-2868, 126); l.advance(0.1); if (l.heroStuck()) bad.push(9); return bad; }, shards);
  expect(stuck).toEqual([]);
  await page.evaluate(() => { const l = (window as any).__lw; l.teleportTo('d_farm'); l.advance(0.3); });
  await walkTo(shards);
  expect((await st(page)).side.sword.step).toBe(0);
  await talkAll(page, 'duncan');
  let s = await st(page); expect(s.side.sword.step).toBe(1);
  const c0 = s.coins;
  await walkTo(shards);
  s = await st(page); expect(s.side.sword.step).toBe(2);
  await kills(page, 'darkknight', 4);
  s = await st(page); expect(s.side.sword.step).toBe(3);
  await walkTo([{ x: -2965 - 3, z: 23 }]);
  s = await st(page); expect(s.side.sword.step).toBe(4); expect(s.coins - c0).toBe(60);
  await talkAll(page, 'duncan');
  s = await st(page); expect(s.side.sword.done).toBe(true); expect(s.weapon.owned).toContain('dragon_blade');
  expect(errors).toEqual([]);
});

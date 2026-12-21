import { test, expect } from '@playwright/test';

const watch = (page: any) => {
  const errors: string[] = [];
  page.on('console', (m: any) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e: any) => errors.push(String(e)));
  return errors;
};
const ready = (page: any) => page.waitForFunction(() => (window as any).__lw?.ready === true, null, { timeout: 90000 });
const st = (page: any) => page.evaluate(() => (window as any).__lw.state());
const stand = (page: any, id: string) => page.evaluate((i: string) => { const l = (window as any).__lw; l.standNear(i); l.advance(0.2); }, id);
const E = async (page: any) => { await page.keyboard.press('KeyE'); await page.waitForTimeout(130); };
const openC = (page: any, extra = '') => page.goto('/?lands=1&empty=1&start=A&land=c' + extra);
async function talkThrough(page: any, id: string, lines: number) {
  await stand(page, id);
  await page.keyboard.press('KeyE');
  await expect(page.locator('#dialogue')).toBeVisible();
  for (let i = 1; i < lines; i++) await E(page);
  await E(page);
  await expect(page.locator('#dialogue')).toBeHidden();
}
const killNear = (page: any, type: string, n = 1) => page.evaluate(([t, k]: any) => {
  const l = (window as any).__lw;
  for (let i = 0; i < k; i++) { l.spawnEnemyNear(t, 0, -1.5); l.killNearestEnemy(); l.advance(1.3); }
}, [type, n]);

test('Gladiator games: the whole quest from Caesar Cato to the letter C', async ({ page }) => {
  test.setTimeout(150000);
  const errors = watch(page);
  await openC(page); await ready(page);
  await page.evaluate(() => (window as any).__lw.advance(0.3));
  let s = await st(page);
  expect(s.land).toBe('C');
  expect(s.questC.step).toBe(0);
  await expect(page.locator('#quest-text')).toContainText('Talk to Caesar Cato');
  await expect(page.locator('#quest')).toContainText('Gladiator games');

  // 1: closing with Esc does not start it; hearing all three lines does
  await stand(page, 'caesar');
  await page.keyboard.press('KeyE'); await page.keyboard.press('Escape'); await page.waitForTimeout(150);
  expect((await st(page)).questC.step).toBe(0);
  await page.evaluate(() => { const l = (window as any).__lw; l.teleportTo('c_hills'); l.spawnEnemyNear('wolf', 0, -1.5); l.killNearestEnemy(); l.advance(1.3); });
  expect((await st(page)).questC.wolves).toBe(0);                   // wolves before the quest do not count
  await talkThrough(page, 'caesar', 3);
  s = await st(page);
  expect(s.questC.step).toBe(2);
  await expect(page.locator('#quest-text')).toContainText('wolves');
  await page.evaluate(() => (window as any).__lw.setCamera(0.5, 0.3));
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'test-results/c5-questlog.png' });

  // 2: three wolves (the wolves in the hills), then Caesar pays 20
  await page.evaluate(() => (window as any).__lw.teleportTo('c_hills'));
  await killNear(page, 'wolf', 2);
  expect((await st(page)).questC.wolves).toBe(2);
  await expect(page.locator('#quest-text')).toContainText('2/3');
  await talkThrough(page, 'caesar', 1);                              // not yet: he only counts
  expect((await st(page)).questC.step).toBe(2);
  await page.evaluate(() => (window as any).__lw.teleportTo('c_hills'));
  await killNear(page, 'wolf', 1);
  await expect(page.locator('#quest-text')).toContainText('Tell Caesar');
  let coins = (await st(page)).coins;
  await talkThrough(page, 'caesar', 2);
  s = await st(page);
  expect(s.questC.step).toBe(3); expect(s.coins).toBe(coins + 20);

  // 3: bandits guard the helmet
  await page.evaluate(() => { const l = (window as any).__lw; l.teleport(1652, 117); l.advance(0.5); });
  s = await st(page);
  expect(s.questC.hasHelmet).toBe(false);                            // too early
  await expect(page.locator('#toast')).toContainText('guarding');
  await page.evaluate(() => (window as any).__lw.teleportTo('c_camp'));
  await killNear(page, 'bandit', 3);
  await expect(page.locator('#quest-text')).toContainText('helmet');
  s = await st(page);
  expect(s.helmetVisible).toBe(true);
  await page.evaluate(() => { const l = (window as any).__lw; l.teleport(1650, 117); l.setCamera(-1.9, 0.3); l.advance(0.1); });
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'test-results/c5-helmet.png' });
  await page.evaluate(() => { const l = (window as any).__lw; l.teleport(1652, 117); l.advance(0.4); });
  s = await st(page);
  expect(s.questC.hasHelmet).toBe(true);
  expect(s.helmetVisible).toBe(false);
  await expect(page.locator('#quest-text')).toContainText('Cornelius');
  coins = s.coins;
  await talkThrough(page, 'cornelius', 2);
  s = await st(page);
  expect(s.questC.step).toBe(4); expect(s.coins).toBe(coins + 30);
  expect(s.arena.enabled).toBe(true);
  await expect(page.locator('#quest-text')).toContainText('three rounds');

  // 4: the games (round 1 starts by itself when the hero steps onto the sand)
  coins = s.coins;
  await page.evaluate(() => { const l = (window as any).__lw; l.teleport(1500, -118); l.advance(3.4); });
  expect((await st(page)).arena.round).toBe(1);
  for (let round = 1; round <= 3; round++) {
    await page.evaluate(() => { const l = (window as any).__lw; while (l.state().arena.alive > 0) { l.killNearestEnemy(); l.advance(0.3); } });   // exactly the gladiators of this round
    if (round < 3) await page.evaluate(() => (window as any).__lw.advance(6));
  }
  s = await st(page);
  expect(s.arena.phase).toBe('won');
  expect(s.questC.step).toBe(5);
  expect(s.coins).toBe(coins + 40);
  expect(s.arena.enabled).toBe(false);
  expect(s.champion).not.toBeNull();                                 // Crassus is on the sand
  expect(s.champion.hp).toBe(400);
  await expect(page.locator('#quest-text')).toContainText('Crassus');

  // 5: the champion falls, the crowd cheers, Caesar gives the letter C
  await page.evaluate(() => { const l = (window as any).__lw; l.teleport(1500 + 14, -130); l.hurtChampion(9999); l.advance(0.4); });
  s = await st(page);
  expect(s.questC.championDead).toBe(true);
  await expect(page.locator('#toast')).toContainText('Crassus is beaten');
  expect(s.equipment.owned).not.toContain('C');
  await expect(page.locator('#quest-text')).toContainText('Caesar');
  coins = s.coins;
  await talkThrough(page, 'caesar', 2);
  s = await st(page);
  expect(s.questC.step).toBe(6); expect(s.questC.completed).toBe(true);
  expect(s.equipment.owned).toContain('C');
  expect(s.coins).toBe(coins + 100);
  await expect(page.locator('#celebrate')).toBeVisible();
  await page.waitForTimeout(700);
  await page.screenshot({ path: 'test-results/c5-won.png' });
  await page.evaluate(() => { const l = (window as any).__lw; l.equip('head', 'C'); });
  expect((await st(page)).visual.head).toBe('C');                    // the won letter can be worn
  // saying it all again pays nothing more
  await talkThrough(page, 'caesar', 1);
  expect((await st(page)).coins).toBe(coins + 100);
  expect(errors).toEqual([]);
});

test('out of order does not count: no champion before step 5, no arena games before step 4, Land of A quest untouched', async ({ page }) => {
  const errors = watch(page);
  await openC(page); await ready(page);
  await page.evaluate(() => { const l = (window as any).__lw; l.teleport(1500, -118); l.advance(5); });
  let s = await st(page);
  expect(s.arena.phase).toBe('idle'); expect(s.champion).toBeNull();
  await page.evaluate(() => { const l = (window as any).__lw; l.teleportTo('c_camp'); l.spawnEnemyNear('bandit', 0, -1.5); l.killNearestEnemy(); l.advance(1.3); });
  s = await st(page);
  expect(s.questC.bandits).toBe(0);
  expect(s.quest.step).toBe(0);                                     // the Land of A quest is not affected by anything here
  await page.evaluate(() => (window as any).__lw.setQuestStepC(4));
  s = await st(page);
  expect(s.arena.enabled).toBe(true);
  await page.evaluate(() => (window as any).__lw.setQuestStepC(5));
  s = await st(page);
  expect(s.arena.enabled).toBe(false); expect(s.champion).not.toBeNull();
  expect(errors).toEqual([]);
});

test('the Gladiator games are saved: step, counts, the arena switch and Crassus come back after Continue', async ({ page }) => {
  test.setTimeout(300000);
  const errors = watch(page);
  await openC(page); await ready(page);
  await page.evaluate(() => { const l = (window as any).__lw; l.setQuestStepC(3); l.advance(0.2); l.save(); });
  await page.goto('/'); await page.click('#continue'); await ready(page);
  let s = await st(page);
  expect(s.questC.step).toBe(3); expect(s.questC.wolves).toBe(3); expect(s.questC.hasHelmet).toBe(false);
  await page.evaluate(() => (window as any).__lw.advance(0.3));
  expect((await st(page)).helmetVisible).toBe(true);
  await page.evaluate(() => { const l = (window as any).__lw; l.setQuestStepC(4); l.advance(0.2); l.save(); });
  await page.goto('/'); await page.click('#continue'); await ready(page);
  s = await st(page);
  expect(s.questC.step).toBe(4); expect(s.arena.enabled).toBe(true); expect(s.quest.step).toBe(0);
  await page.evaluate(() => { const l = (window as any).__lw; l.setQuestStepC(5); l.advance(0.2); l.save(); });
  await page.goto('/'); await page.click('#continue'); await ready(page);
  s = await st(page);
  expect(s.questC.step).toBe(5); expect(s.champion).not.toBeNull(); expect(s.arena.enabled).toBe(false);
  await page.evaluate(() => { const l = (window as any).__lw; l.setQuestStepC(6); l.giveLetter('C'); l.advance(0.2); l.save(); });
  await page.goto('/'); await page.click('#continue'); await ready(page);
  s = await st(page);
  expect(s.questC.completed).toBe(true); expect(s.equipment.owned).toContain('C'); expect(s.champion).toBeNull();
  expect(errors).toEqual([]);
});

test('a new game in the Land of C: Cornelius wakes you up and gives the lesson', async ({ page }) => {
  test.setTimeout(120000);
  const errors = watch(page);
  await page.goto('/?lands=1');
  await page.evaluate(() => localStorage.clear());
  await page.goto('/?lands=1');
  await page.fill('#username', 'Tester'); await page.click('#new-game');
  await page.click('[data-pick="C"]');
  await ready(page);
  await page.waitForFunction(() => (window as any).__lw.state().zone === 'c_forum');
  let s = await st(page);
  expect(s.land).toBe('C'); expect(s.visual.belly).toBe('C'); expect(s.introGiver).toBe('cornelius');
  await expect(page.locator('#dialogue')).toBeVisible({ timeout: 10000 });
  s = await st(page);
  expect(s.dialogue.speaker).toBe('Cornelius');
  expect(s.dialogue.line).toContain('Wake up');
  await page.screenshot({ path: 'test-results/c5-lesson.png' });
  for (let i = 0; i < 5; i++) { await page.keyboard.press('KeyE'); await page.waitForTimeout(120); }
  await expect(page.locator('#dialogue')).toBeHidden();
  await expect(page.locator('#tutorial')).toBeVisible();
  await expect(page.locator('#tutorial')).toContainText("Cornelius' lesson");
  await page.evaluate(() => { const l = (window as any).__lw; l.setCamera(-Math.PI / 2, 0.3); l.setKey('KeyW', true); l.advance(1.3); l.setKey('KeyW', false); });
  await page.evaluate(() => { const l = (window as any).__lw; l.setKey('Space', true); l.advance(0.2); l.setKey('Space', false); l.advance(1); });
  await page.evaluate(() => { const l = (window as any).__lw; l.attack(); l.advance(0.6); });
  await page.keyboard.press('Digit1'); await page.waitForTimeout(150);
  s = await st(page);
  expect(s.tutorial.tasks.map((t: any) => t.done)).toEqual([true, true, true, true, false]);
  await page.evaluate(() => (window as any).__lw.standNear('cornelius'));        // the teacher himself does not count
  await page.keyboard.press('KeyE'); await page.waitForTimeout(150); await page.keyboard.press('Escape'); await page.waitForTimeout(150);
  expect((await st(page)).tutorial.done).toBe(false);
  await page.evaluate(() => (window as any).__lw.standNear('clio'));
  await page.keyboard.press('KeyE'); await page.waitForTimeout(150); await page.keyboard.press('Escape'); await page.waitForTimeout(200);
  expect((await st(page)).tutorial.done).toBe(true);
  expect(errors).toEqual([]);
});

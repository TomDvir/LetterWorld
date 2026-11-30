import { test, expect } from '@playwright/test';

async function boot(page: any, start = 'A') {
  const errors: string[] = [];
  page.on('console', (m: any) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e: any) => errors.push(String(e)));
  await page.goto('/?empty=1&start=' + start);
  await page.waitForFunction(() => (window as any).__lw?.ready === true, null, { timeout: 30000 });
  return errors;
}
const st = (page: any) => page.evaluate(() => (window as any).__lw.state());
const stand = (page: any, id: string) => page.evaluate((i: string) => { const l = (window as any).__lw; l.standNear(i); l.advance(0.2); }, id);
const E = async (page: any) => { await page.keyboard.press('KeyE'); await page.waitForTimeout(130); };
/** Talk to a person and read every line. */
async function talkThrough(page: any, id: string, lines: number) {
  await stand(page, id);
  await page.keyboard.press('KeyE');
  await expect(page.locator('#dialogue')).toBeVisible();
  for (let i = 1; i < lines; i++) await E(page);
  await E(page); // after the last line the box closes
  await expect(page.locator('#dialogue')).toBeHidden();
}
const fight = (page: any) => page.evaluate(() => {
  const l = (window as any).__lw; let t = 0;
  while (t < 15) { l.attack(true); l.advance(0.55); t += 0.55; if (l.state().targets.every((x: any) => x.dead)) break; }
});

test('Hunt and fire: the whole quest from the chief to the letter A', async ({ page }) => {
  test.setTimeout(120000);
  const errors = await boot(page);
  let s = await st(page);
  expect(s.quest.step).toBe(0);
  await expect(page.locator('#quest-text')).toContainText('Talk to Chief Arok');
  await stand(page, 'arok');
  await page.evaluate(() => (window as any).__lw.setCamera(0.4, 0.3));
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'test-results/quest-start.png' });

  // 1 + 2: talk to the chief, hunt three boars, bring the meat
  await page.keyboard.press('KeyE'); await page.keyboard.press('Escape');       // closing with Esc does not start the quest
  await page.waitForTimeout(150);
  expect((await st(page)).quest.step).toBe(0);
  await talkThrough(page, 'arok', 3);
  s = await st(page);
  expect(s.quest.step).toBe(2);
  await expect(page.locator('#quest-text')).toContainText('boars');
  await page.evaluate(() => (window as any).__lw.teleportTo('meadow'));
  for (let i = 1; i <= 3; i++) {
    await page.evaluate(() => (window as any).__lw.spawnEnemyNear('boar', 0, -6));
    await fight(page);
    expect((await st(page)).quest.meat).toBe(i);
    await page.evaluate(() => (window as any).__lw.advance(1)); // collect the coins
  }
  s = await st(page);
  const coinsFromFights = s.coins;
  await expect(page.locator('#quest-text')).toContainText('meat');
  await talkThrough(page, 'arok', 2);
  s = await st(page);
  expect(s.quest.step).toBe(3);
  expect(s.coins).toBe(coinsFromFights + 20);

  // 3: the cats guard Aba. She cannot leave before three are beaten
  await talkThrough(page, 'aba', 1);
  expect((await st(page)).quest.abaRescued).toBe(false);
  await page.evaluate(() => { const l = (window as any).__lw; l.teleportTo('cave'); for (let i = 0; i < 3; i++) { l.spawnEnemyNear('cat', 3 + i, -3); l.killNearestEnemy(); l.advance(0.2); } });
  s = await st(page);
  expect(s.quest.catsKilled).toBe(3);
  await talkThrough(page, 'aba', 2);
  s = await st(page);
  expect(s.quest.abaRescued).toBe(true);
  await expect(page.locator('#quest-text')).toContainText('Aba home');
  // walk her home: Aba follows the hero, over a long way
  const cavePos = (await st(page)).aba;
  await page.evaluate(() => { const l = (window as any).__lw; l.teleportTo('village'); l.advance(30); });
  s = await st(page);
  expect(s.quest.abaHome).toBe(true);
  expect(Math.hypot(s.aba.x - cavePos.x, s.aba.z - cavePos.z)).toBeGreaterThan(100); // she really walked
  await talkThrough(page, 'arok', 2);
  s = await st(page);
  expect(s.quest.step).toBe(4);
  expect(s.coins).toBe(coinsFromFights + 20 + 30);

  // 4: the Spark on top of Fire Mountain
  await page.evaluate(() => { const l = (window as any).__lw; l.teleportTo('volcano'); l.advance(0.2); });
  expect((await st(page)).quest.hasSpark).toBe(false);                            // too far away
  await page.evaluate(() => { const l = (window as any).__lw; l.teleport(40, -195); l.advance(0.3); l.teleport(40, -199); l.setCamera(0.5, 0.3); l.advance(0.3); });
  s = await st(page);
  expect(s.quest.hasSpark).toBe(true);
  expect(s.quest.step).toBe(5);
  expect(s.coins).toBe(coinsFromFights + 20 + 30 + 40);
  expect(s.trex).not.toBeNull();                                                   // the T-Rex arrived in the arena
  expect(s.trex.hp).toBe(300);

  // 5: the T-Rex falls, the fire is lit, the chief gives the letter A
  await page.evaluate(() => { const l = (window as any).__lw; l.teleportTo('village'); l.hurtTrex(9999); l.advance(0.3); });
  s = await st(page);
  expect(s.quest.trexDead).toBe(true);
  await expect(page.locator('#quest-text')).toContainText('campfire');
  expect(s.fireLit).toBe(false);
  await page.evaluate(() => { const l = (window as any).__lw; l.teleport(0, 3); l.advance(0.2); });
  await expect(page.locator('#prompt')).toContainText('Light the fire');
  await page.keyboard.press('KeyE');
  await page.waitForTimeout(200);
  expect((await st(page)).fireLit).toBe(true);
  await page.evaluate(() => (window as any).__lw.advance(1.5));                     // the chief speaks
  await expect(page.locator('#dialogue')).toBeVisible();
  expect((await st(page)).dialogue.speaker).toBe('Chief Arok');
  expect((await st(page)).equipment.owned).not.toContain('A');                      // not yet
  await E(page);
  await E(page);
  s = await st(page);
  expect(s.quest.step).toBe(6);
  expect(s.quest.completed).toBe(true);
  expect(s.equipment.owned).toContain('A');
  expect(s.coins).toBe(coinsFromFights + 20 + 30 + 40 + 100);
  await expect(page.locator('#celebrate')).toBeVisible();
  await page.evaluate(() => { const l = (window as any).__lw; l.equip('head', 'A'); l.setCamera(2.6, 0.2); l.advance(0.5); });
  await page.waitForTimeout(500);
  await page.screenshot({ path: 'test-results/quest-won.png' });
  expect((await st(page)).visual.head).toBe('A');                                  // the won letter can be worn

  // talking again never pays twice
  await talkThrough(page, 'arok', 1);
  expect((await st(page)).coins).toBe(coinsFromFights + 190);
  expect(errors).toEqual([]);
});

test('the Spark and the T-Rex only appear at the right time', async ({ page }) => {
  const errors = await boot(page);
  let s = await st(page);
  expect(s.trex).toBeNull();
  await page.evaluate(() => { const l = (window as any).__lw; l.teleport(40, -199); l.advance(0.5); });
  expect((await st(page)).quest.hasSpark).toBe(false);                             // quest not at step 4: standing there does nothing
  // switch to step 4 and look at the world in the same moment (the live game loop keeps running between commands)
  const before = await page.evaluate(() => { const l = (window as any).__lw; l.setQuestStep(4); return l.state(); });
  expect(before.trex).toBeNull();
  expect(before.quest.hasSpark).toBe(false);
  await page.evaluate(() => (window as any).__lw.advance(0.3));
  s = await st(page);
  expect(s.quest.hasSpark).toBe(true);
  expect(s.trex).not.toBeNull();
  expect(errors).toEqual([]);
});

/**
 * A simple player bot fights the T-Rex for real (no shortcuts for damage): it walks in, swings an axe, steps back when
 * the bite winds up, jumps when the stomp warning shows, raises the shield wall, and kills the raptors it calls.
 */
test('the T-Rex fight can be won, for real', async ({ page }) => {
  test.setTimeout(180000);
  const errors = await boot(page, 'C');
  const result = await page.evaluate(() => {
    const l = (window as any).__lw;
    l.giveWeapon('axe'); l.holdWeapon('axe');
    l.setQuestStep(5);
    l.teleport(-165 + 14, -40);
    const faceTrex = (s: any) => l.setCamera(Math.atan2(s.hero.x - s.trex.x, s.hero.z - s.trex.z), 0.3);
    let t = 0, stompSeen = -1, jumped = false, log: string[] = [];
    while (t < 240) {
      const s = l.state();
      if (s.trex.dead) break;
      if (s.defeats > 0) { log.push('defeated at ' + t.toFixed(1)); break; }
      // nearest living enemy (a raptor first, if any)
      const foes = s.targets.filter((x: any) => !x.dead);
      const near = foes.reduce((a: any, b: any) => (Math.hypot(a.x - s.hero.x, a.z - s.hero.z) < Math.hypot(b.x - s.hero.x, b.z - s.hero.z) ? a : b));
      const dn = Math.hypot(near.x - s.hero.x, near.z - s.hero.z);
      const d = Math.hypot(s.trex.x - s.hero.x, s.trex.z - s.hero.z);
      faceTrex(s);
      l.setKey('KeyW', false); l.setKey('KeyS', false); l.setKey('Space', false);
      if (s.trex.phase === 'stomp') {
        if (stompSeen < 0) stompSeen = t;
        if (!jumped && t - stompSeen >= 0.85) { l.setKey('Space', true); jumped = true; }   // lands 1.5 s after the warning starts
      } else { stompSeen = -1; jumped = false; }
      if (s.trex.phase === 'windup' || s.trex.phase === 'roar') {
        if (s.trex.phase === 'windup' && d < 6.5) l.setKey('KeyS', true);              // step back out of the bite
        if (s.abilities.cooldowns.C === 0 && d < 8) l.useKey(1);                          // shield wall
      } else if (s.trex.phase !== 'stomp') {
        if (dn > 2.4) l.setKey('KeyW', true);                                             // walk up to the nearest enemy
        if (dn <= 3.4) l.attack(true);
      }
      l.advance(0.05); t += 0.05;
    }
    const f = l.state();
    return { t, dead: f.trex.dead, hp: f.hero.hp, defeats: f.defeats, trexHp: f.trex.hp, roared: f.trex.roared, log };
  });
  console.log('T-Rex fight', JSON.stringify(result));
  expect(result.defeats, 'the bot should survive: ' + JSON.stringify(result)).toBe(0);
  expect(result.dead).toBe(true);
  expect(result.roared).toBe(true);                    // the roar and the raptors happened on the way
  expect(result.t).toBeGreaterThan(10);                // it was a real fight, not a one-hit kill
  const s = await st(page);
  expect(s.quest.trexDead).toBe(true);
  expect(errors).toEqual([]);
});

test('picture: the T-Rex in its arena, and its stomp warning', async ({ page }) => {
  const errors = await boot(page);
  await page.evaluate(() => { const l = (window as any).__lw; l.setQuestStep(5); l.teleport(-165 + 36, -40); l.setCamera(Math.PI / 2, 0.18); l.advance(0.05); });
  await page.waitForTimeout(500);
  await page.screenshot({ path: 'test-results/quest-trex.png' });
  // let the boss come close and wait for its stomp warning
  const phase = await page.evaluate(() => {
    const l = (window as any).__lw; l.teleport(-165 + 20, -40); l.setCamera(Math.PI / 2, 0.55);
    for (let i = 0; i < 400; i++) { l.advance(0.05); if (l.state().trex.phase === 'stomp') { l.advance(0.55); break; } }
    return l.state().trex.phase;
  });
  expect(phase).toBe('stomp');
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'test-results/quest-stomp.png' });
  expect(errors).toEqual([]);
});

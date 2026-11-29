import { test, expect } from '@playwright/test';

async function boot(page: any, start = 'A') {
  const errors: string[] = [];
  page.on('console', (m: any) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e: any) => errors.push(String(e)));
  await page.goto('/?empty=1&start=' + start);
  await page.waitForFunction(() => (window as any).__lw?.ready === true, null, { timeout: 30000 });
  await page.evaluate(() => (window as any).__lw.teleportTo('meadow')); // open ground, outside the safe village
  return errors;
}
const st = (page: any) => page.evaluate(() => (window as any).__lw.state());

/** Fight with the club until the first enemy is dead (or 15 s pass). Returns seconds used. */
const fightUntilDead = (page: any) => page.evaluate(() => {
  const l = (window as any).__lw;
  let t = 0;
  while (t < 15) {
    l.attack(true); l.advance(0.55); t += 0.55;
    if (l.state().targets.every((x: any) => x.dead)) break;
  }
  return t;
});

test('a boar attacks, the club beats it, and it drops coins', async ({ page }) => {
  const errors = await boot(page);
  await page.evaluate(() => (window as any).__lw.spawnEnemyNear('boar', 0, -9));
  await page.evaluate(() => (window as any).__lw.advance(1.2));
  expect((await st(page)).targets[0].phase).not.toBe('idle'); // it noticed the hero
  await fightUntilDead(page);
  let s = await st(page);
  expect(s.targets[0].dead).toBe(true);
  await page.evaluate(() => (window as any).__lw.advance(1));
  s = await st(page);
  expect(s.coins).toBeGreaterThanOrEqual(2);
  expect(s.coins).toBeLessThanOrEqual(4);
  expect(s.pickups.length).toBe(0); // picked up
  expect(errors).toEqual([]);
});

for (const type of ['boar', 'raptor', 'cat', 'dragonfly']) {
  test(`${type}: hurts the hero and can be defeated`, async ({ page }) => {
    const errors = await boot(page);
    await page.evaluate((t) => (window as any).__lw.spawnEnemyNear(t, 0, -8), type);
    await page.evaluate(() => (window as any).__lw.advance(2.5));
    expect((await st(page)).hero.hp).toBeLessThan(100);
    await fightUntilDead(page);
    const s = await st(page);
    expect(s.targets[0].dead).toBe(true);
    expect(errors).toEqual([]);
  });
}

test('hero defeat: wakes at the campfire with full health and 10% fewer coins', async ({ page }) => {
  const errors = await boot(page);
  await page.evaluate(() => { const l = (window as any).__lw; l.giveCoins(100); l.teleportTo('meadow'); l.damageHero(9999); l.advance(0.1); });
  const s = await st(page);
  expect(s.defeats).toBe(1);
  expect(s.hero.hp).toBe(100);
  expect(s.zone).toBe('village'); // woke up in the village
  expect(Math.hypot(s.hero.x, s.hero.z)).toBeLessThan(6);
  expect(s.coins).toBe(90);
  expect(errors).toEqual([]);
});

test('sling shoots from range; weapons can be switched in the inventory', async ({ page }) => {
  const errors = await boot(page);
  await page.evaluate(() => { const l = (window as any).__lw; l.giveWeapon('sling'); l.giveWeapon('spear'); l.spawnDummy(l.state().hero.x, l.state().hero.z - 18); });
  await page.keyboard.press('KeyI');
  await page.click('[data-weapon="sling"]');
  expect((await st(page)).weapon.held).toBe('sling');
  await page.keyboard.press('KeyI');
  await page.evaluate(() => { const l = (window as any).__lw; l.setCamera(0, 0.35); l.attack(); l.advance(1.2); });
  expect((await st(page)).targets[0].hp).toBe(92);
  await page.keyboard.press('KeyI');
  await page.click('[data-weapon="spear"]');
  expect((await st(page)).weapon.held).toBe('spear');
  expect(errors).toEqual([]);
});

test('picture: the four animals of the Land of A', async ({ page }) => {
  const errors = await boot(page);
  await page.evaluate(() => {
    const l = (window as any).__lw;
    l.spawnEnemyNear('boar', -6.5, -8); l.spawnEnemyNear('raptor', -2.2, -8); l.spawnEnemyNear('cat', 2.2, -8); l.spawnEnemyNear('dragonfly', 6.5, -8);
    l.setCamera(0, 0.25); l.advance(0.02);
  });
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'test-results/combat.png' });
  expect(errors).toEqual([]);
});

import { test, expect } from '@playwright/test';

const watch = (page: any) => {
  const errors: string[] = [];
  page.on('console', (m: any) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e: any) => errors.push(String(e)));
  return errors;
};
const ready = (page: any) => page.waitForFunction(() => (window as any).__lw?.ready === true, null, { timeout: 40000 });
const st = (page: any) => page.evaluate(() => (window as any).__lw.state());
const open = (page: any, extra = '') => page.goto('/?lands=1&empty=1&start=A' + extra);
/** Fight with whatever is held until nothing is left (or 20 s pass). */
const fight = (page: any) => page.evaluate(() => {
  const l = (window as any).__lw; let t = 0;
  while (t < 20) { l.attack(true); l.advance(0.55); t += 0.55; if (l.state().targets.every((x: any) => x.dead)) break; }
});

for (const type of ['wolf', 'bandit', 'gladiator']) {
  test(`${type}: hurts the hero and the starting club beats it`, async ({ page }) => {
    const errors = watch(page);
    await open(page); await ready(page);
    await page.evaluate((t) => { const l = (window as any).__lw; l.teleportTo('c_hills'); l.advance(0.2); l.spawnEnemyNear(t, 0, -8); l.advance(4); }, type);
    expect((await st(page)).hero.hp).toBeLessThan(100);
    await fight(page);
    const s = await st(page);
    expect(s.targets.filter((t: any) => t.kind === type)[0].dead).toBe(true);
    expect(s.hero.hp).toBeGreaterThan(40);                   // a first-timer swinging a club does not lose
    expect(errors).toEqual([]);
  });
}

test('wolves drop pelts for Cassia and coins; bandits drop 3 to 5 coins', async ({ page }) => {
  const errors = watch(page);
  await open(page); await ready(page);
  await page.evaluate(() => { const l = (window as any).__lw; l.teleportTo('c_hills'); l.giveWeapon('gladius'); l.holdWeapon('gladius'); l.advance(0.2); });
  for (let i = 0; i < 8; i++) {
    await page.evaluate(() => { const l = (window as any).__lw; l.spawnEnemyNear('wolf', 0, -1.5); l.killNearestEnemy(); l.advance(1.2); });
  }
  const s = await st(page);
  expect(s.parts.wolf_pelt ?? 0).toBeGreaterThanOrEqual(2);       // about 60% of wolves leave a pelt
  expect(s.coins).toBeGreaterThanOrEqual(16);                       // 2 to 4 coins each
  expect(s.coins).toBeLessThanOrEqual(32);
  const before = s.coins;
  await page.evaluate(() => { const l = (window as any).__lw; l.spawnEnemyNear('bandit', 0, -1.5); l.killNearestEnemy(); l.advance(1.2); });
  const gained = (await st(page)).coins - before;
  expect(gained).toBeGreaterThanOrEqual(3); expect(gained).toBeLessThanOrEqual(5);
  expect(errors).toEqual([]);
});

test('the Land of C is lived in: 5 wolves in the hills, 6 bandits at the camp and on the road, none in the forum', async ({ page }) => {
  const errors = watch(page);
  await page.goto('/?lands=1&start=A');       // with the default animals
  await ready(page);
  const s = await st(page);
  const wolves = s.targets.filter((t: any) => t.kind === 'wolf'), bandits = s.targets.filter((t: any) => t.kind === 'bandit');
  expect(wolves.length).toBeGreaterThanOrEqual(5); expect(bandits.length).toBeGreaterThanOrEqual(6);   // the first ones, and more in the outer part of the bigger land
  for (const t of [...wolves, ...bandits]) expect(Math.hypot(t.x - 1500, t.z - 0), `${t.kind} ${t.x},${t.z}`).toBeGreaterThan(75);
  expect(s.targets.filter((t: any) => t.kind === 'boar').length).toBeGreaterThanOrEqual(4);        // the Land of A animals are still there
  expect(errors).toEqual([]);
});

test('the arena games: three rounds, then you have won; a heal between rounds; the gladiators go away', async ({ page }) => {
  test.setTimeout(120000);
  const errors = watch(page);
  await open(page); await ready(page);
  // switched off: standing on the sand does nothing
  await page.evaluate(() => { const l = (window as any).__lw; l.teleport(1500, -110); l.advance(5); });
  expect((await st(page)).arena.phase).toBe('idle');
  await page.evaluate(() => { const l = (window as any).__lw; l.teleportTo('c_arena'); l.setArenaEnabled(true); l.setCamera(0, 0.3); l.advance(0.3); });
  expect((await st(page)).arena.phase).toBe('idle');                 // not on the sand yet
  // walk in through the entrance in the south
  await page.evaluate(() => { const l = (window as any).__lw; l.setKey('KeyW', true); l.advance(4); l.setKey('KeyW', false); });
  let s = await st(page);
  expect(s.arena.phase).toBe('countdown');
  expect(s.arena.round).toBe(1);
  await expect(page.locator('#toast')).toContainText('Round 1');
  await page.evaluate(() => (window as any).__lw.advance(3.2));
  s = await st(page);
  expect(s.arena.phase).toBe('fight');
  expect(s.arena.alive).toBe(1);
  await expect(page.locator('#round')).toContainText('Round 1 of 3');
  await page.screenshot({ path: 'test-results/c4-round1.png' });
  // round 1: a real fight with the starting club
  await page.evaluate(() => { const l = (window as any).__lw; l.damageHero(1); });
  await fight(page);
  s = await st(page);
  expect(s.arena.phase).toBe('break');
  expect(s.coins).toBe(0);                                           // the games pay nothing; the quest does
  // round 2: two gladiators
  await page.evaluate(() => (window as any).__lw.advance(6));
  s = await st(page);
  expect(s.arena.round).toBe(2); expect(s.arena.phase).toBe('fight'); expect(s.arena.alive).toBe(2);
  await page.evaluate(() => { const l = (window as any).__lw; l.killNearestEnemy(); l.advance(0.3); l.killNearestEnemy(); l.advance(0.3); });
  await page.evaluate(() => (window as any).__lw.advance(6));
  s = await st(page);
  expect(s.arena.round).toBe(3); expect(s.arena.alive).toBe(2);
  const tough = s.targets.filter((t: any) => t.kind === 'gladiator' && !t.dead);
  expect(tough.every((t: any) => t.hp === 98)).toBe(true);           // 30% tougher than 75
  await page.evaluate(() => { const l = (window as any).__lw; l.killNearestEnemy(); l.advance(0.3); l.killNearestEnemy(); l.advance(0.3); });
  s = await st(page);
  expect(s.arena.phase).toBe('won');
  await expect(page.locator('#toast')).toContainText('won all three rounds');
  // the gladiators are cleared away after their goodbye
  await page.evaluate(() => (window as any).__lw.advance(3));
  expect((await st(page)).targets.filter((t: any) => t.kind === 'gladiator').length).toBe(0);
  expect(errors).toEqual([]);
});

test('arena: losing sends you out of the arena to the forum and you can try again; leaving the sand also ends the games', async ({ page }) => {
  const errors = watch(page);
  await open(page); await ready(page);
  await page.evaluate(() => { const l = (window as any).__lw; l.setArenaEnabled(true); l.teleport(1500, -120); l.advance(3.4); });
  expect((await st(page)).arena.phase).toBe('fight');
  await page.evaluate(() => { const l = (window as any).__lw; l.damageHero(9999); l.advance(0.3); });
  let s = await st(page);
  expect(s.arena.phase).toBe('idle');
  expect(s.zone === 'c_forum' || Math.hypot(s.hero.x - 1500, s.hero.z - 9) < 3).toBe(true);   // woke up in the forum
  await page.evaluate(() => (window as any).__lw.advance(3));
  expect((await st(page)).targets.filter((t: any) => t.kind === 'gladiator').length).toBe(0);
  // try again: go back in, round 1 starts from the beginning
  await page.evaluate(() => { const l = (window as any).__lw; l.teleport(1500, -120); l.advance(0.3); });
  s = await st(page);
  expect(s.arena.phase).toBe('countdown'); expect(s.arena.round).toBe(1);
  // walking out for more than 2 seconds ends it
  await page.evaluate(() => { const l = (window as any).__lw; l.teleport(1500, -80); l.advance(2.6); });
  expect((await st(page)).arena.phase).toBe('idle');
  expect(errors).toEqual([]);
});

/**
 * A simple player bot fights Champion Crassus for real: gladius and shield, steps back when the sword winds up, jumps over the
 * sweep, raises the shield wall, and deals with the gladiator he calls.
 */
test('Champion Crassus can be beaten for real', async ({ page }) => {
  test.setTimeout(180000);
  const errors = watch(page);
  await page.goto('/?lands=1&empty=1&start=C&land=c');
  await ready(page);
  const result = await page.evaluate(() => {
    const l = (window as any).__lw;
    l.giveCoins(0); l.giveWeapon('gladius'); l.holdWeapon('gladius');
    l.spawnChampion();
    l.teleport(1500 + 14, -130);
    const faceBoss = (s: any) => l.setCamera(Math.atan2(s.hero.x - s.champion.x, s.hero.z - s.champion.z), 0.3);
    let t = 0, seen = -1, jumped = false;
    while (t < 240) {
      const s = l.state();
      if (s.champion.dead) break;
      if (s.defeats > 0) return { t, dead: false, defeats: s.defeats, hp: s.hero.hp };
      const foes = s.targets.filter((x: any) => !x.dead);
      const near = foes.reduce((a: any, b: any) => (Math.hypot(a.x - s.hero.x, a.z - s.hero.z) < Math.hypot(b.x - s.hero.x, b.z - s.hero.z) ? a : b));
      const dn = Math.hypot(near.x - s.hero.x, near.z - s.hero.z), d = Math.hypot(s.champion.x - s.hero.x, s.champion.z - s.hero.z);
      faceBoss(s);
      l.setKey('KeyW', false); l.setKey('KeyS', false); l.setKey('Space', false);
      if (s.champion.phase === 'stomp') {
        if (seen < 0) seen = t;
        if (!jumped && t - seen >= 0.7) { l.setKey('Space', true); jumped = true; }      // the sweep lands 1.2 s after its warning
      } else { seen = -1; jumped = false; }
      if (s.champion.phase === 'windup' || s.champion.phase === 'roar') {
        if (s.champion.phase === 'windup' && d < 5) l.setKey('KeyS', true);
        if ((s.abilities.cooldowns.C ?? 0) === 0 && d < 8) l.useKey(1);
      } else if (s.champion.phase !== 'stomp') {
        if (dn > 2.4) l.setKey('KeyW', true);
        if (dn <= 3.2) l.attack(true);
      }
      l.advance(0.05); t += 0.05;
    }
    const f = l.state();
    return { t, dead: f.champion.dead, hp: f.hero.hp, defeats: f.defeats, roared: f.champion.roared };
  });
  console.log('Champion fight', JSON.stringify(result));
  expect(result.defeats, JSON.stringify(result)).toBe(0);
  expect(result.dead).toBe(true);
  expect(result.roared).toBe(true);                    // he called a gladiator on the way
  expect(result.t).toBeGreaterThan(8);                 // a real fight
  expect(errors).toEqual([]);
});

test('pictures: wolf, bandit, gladiator, the champion, an arena round; and the Land of C stays cheap to draw with all of them', async ({ page }) => {
  test.setTimeout(120000);
  const errors = watch(page);
  await open(page); await ready(page);
  const shot = async (name: string, setup: string) => {
    await page.evaluate(setup);
    await page.waitForTimeout(450);
    await page.screenshot({ path: `test-results/c4-${name}.png` });
  };
  await page.evaluate(() => { const l = (window as any).__lw; l.setArenaEnabled(true); l.teleport(1500, -118); l.setCamera(0, 0.4); l.advance(3.4); });
  await page.waitForTimeout(500);
  await page.screenshot({ path: 'test-results/c4-round.png' });
  await page.evaluate(() => { const l = (window as any).__lw; l.resetArena(); l.setArenaEnabled(false); l.advance(1.6); });
  await shot('wolf', `(() => { const l = window.__lw; l.teleportTo('c_hills'); l.setCamera(0, 0.25); l.advance(0.5); const h = l.state().hero; l.spawnEnemy('wolf', h.x - 2.5, h.z - 7); l.advance(0.9); })()`);
  await shot('bandit', `(() => { const l = window.__lw; l.teleportTo('c_hills'); l.setCamera(0, 0.25); l.advance(0.5); const h = l.state().hero; l.spawnEnemy('bandit', h.x - 2.5, h.z - 6); l.advance(0.1); })()`);
  await shot('gladiator', `(() => { const l = window.__lw; l.teleportTo('c_hills'); l.setCamera(0, 0.25); l.advance(0.5); const h = l.state().hero; l.spawnEnemy('gladiator', h.x - 2.5, h.z - 6.5); l.advance(0.1); })()`);
  await shot('champion', `(() => { const l = window.__lw; l.spawnChampion(); l.teleport(1500 + 12, -112); l.setCamera(Math.PI / 2 + 0.2, 0.25); l.advance(0.4); })()`);
  const info = await page.evaluate(() => (window as any).__lw.renderInfo());
  expect(info.calls).toBeLessThan(300);
  expect(info.triangles).toBeLessThan(400000);
  expect(errors).toEqual([]);
});

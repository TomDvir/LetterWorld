import { test, expect } from '@playwright/test';

const watch = (page: any) => {
  const errors: string[] = [];
  page.on('console', (m: any) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e: any) => errors.push(String(e)));
  return errors;
};
const ready = (page: any) => page.waitForFunction(() => (window as any).__lw?.ready === true, null, { timeout: 40000 });
const st = (page: any) => page.evaluate(() => (window as any).__lw.state());
const open = (page: any) => page.goto('/?b=1&empty=1&start=A');
const fight = (page: any) => page.evaluate(() => {
  const l = (window as any).__lw; let t = 0;
  while (t < 25) { l.attack(true); l.advance(0.55); t += 0.55; if (l.state().targets.every((x: any) => x.dead)) break; }
});

test.describe.configure({ retries: 2 });   // a dropped coin is only picked up if the hero stands close: this can vary a little
for (const type of ['bear', 'thief']) {
  test(`${type}: hurts the hero and the starting club beats it`, async ({ page }) => {
    const errors = watch(page);
    await open(page); await ready(page);
    await page.evaluate((t) => { const l = (window as any).__lw; l.teleportTo('b_woods'); l.advance(0.2); l.spawnEnemyNear(t, 0, -8); l.advance(4); }, type);
    expect((await st(page)).hero.hp).toBeLessThan(100);
    await fight(page);
    const s = await st(page);
    expect(s.targets.filter((t: any) => t.kind === type)[0].dead).toBe(true);
    expect(s.hero.hp).toBeGreaterThan(30);
    expect(s.coins).toBeGreaterThan(0);
    expect(errors).toEqual([]);
  });
}

test('the Land of B is lived in: bears in the woods, boars on the farms, thieves in the hillfort, none in the village', async ({ page }) => {
  const errors = watch(page);
  await page.goto('/?b=1&start=A'); await ready(page);
  const s = await st(page);
  const near = (t: any, c: [number, number], r: number) => Math.hypot(t.x - c[0], t.z - c[1]) < r;
  const bears = s.targets.filter((t: any) => t.kind === 'bear'), thieves = s.targets.filter((t: any) => t.kind === 'thief');
  expect(bears.filter((t: any) => near(t, [-1500 - 170, 100], 100)).length).toBeGreaterThanOrEqual(6);
  expect(thieves.filter((t: any) => near(t, [-1500 + 150, -130], 22)).length).toBeGreaterThanOrEqual(4);
  for (const t of [...bears, ...thieves]) expect(Math.hypot(t.x + 1500, t.z), `${t.kind} ${t.x},${t.z}`).toBeGreaterThan(75);
  expect(errors).toEqual([]);
});

/**
 * A simple bot fights the Bandit King for real, with the bronze sword it bought: it steps back when the club winds up,
 * jumps over the ground smash and deals with the thieves he calls.
 */
test('the Bandit King can be beaten for real', async ({ page }) => {
  test.setTimeout(240000);
  const errors = watch(page);
  await open(page); await ready(page);
  const result = await page.evaluate(() => {
    const l = (window as any).__lw;
    l.giveWeapon('bronze_sword'); l.holdWeapon('bronze_sword');
    l.spawnKing();
    const h0 = l.state().king;
    l.teleport(h0.x + 14, h0.z + 8);
    const faceKing = (s: any) => l.setCamera(Math.atan2(s.hero.x - s.king.x, s.hero.z - s.king.z), 0.3);
    let t = 0, seen = -1, jumped = false;
    while (t < 240) {
      const s = l.state();
      if (s.king.dead) break;
      if (s.defeats > 0) return { t, dead: false, defeats: s.defeats, hp: s.hero.hp };
      const foes = s.targets.filter((x: any) => !x.dead);
      const near = foes.reduce((a: any, b: any) => (Math.hypot(a.x - s.hero.x, a.z - s.hero.z) < Math.hypot(b.x - s.hero.x, b.z - s.hero.z) ? a : b));
      const dn = Math.hypot(near.x - s.hero.x, near.z - s.hero.z), d = Math.hypot(s.king.x - s.hero.x, s.king.z - s.hero.z);
      faceKing(s);
      l.setKey('KeyW', false); l.setKey('KeyS', false); l.setKey('Space', false);
      if (s.king.phase === 'stomp') {
        if (seen < 0) seen = t;
        if (!jumped && t - seen >= 0.8) { l.setKey('Space', true); jumped = true; }          // the smash lands 1.3 s after its warning
      } else { seen = -1; jumped = false; }
      if (s.king.phase === 'windup' || s.king.phase === 'roar') {
        if (s.king.phase === 'windup' && d < 5) l.setKey('KeyS', true);
      } else if (s.king.phase !== 'stomp') {
        if (dn > 2.2) l.setKey('KeyW', true);
        if (dn <= 3.0) l.attack(true);
      }
      l.advance(0.05); t += 0.05;
    }
    const f = l.state();
    return { t, dead: f.king.dead, hp: f.hero.hp, defeats: f.defeats, roared: f.king.roared };
  });
  console.log('Bandit King fight', JSON.stringify(result));
  expect(result.defeats, JSON.stringify(result)).toBe(0);
  expect(result.dead).toBe(true);
  expect(result.roared).toBe(true);
  expect(result.t).toBeGreaterThan(8);
  expect(errors).toEqual([]);
});

test('pictures of the bear, the thief and the Bandit King, and the Land of B stays cheap to draw with all of them', async ({ page }) => {
  test.setTimeout(120000);
  const errors = watch(page);
  await page.goto('/?b=1&start=A'); await ready(page);
  const shot = async (name: string, setup: string) => { await page.evaluate(setup); await page.waitForTimeout(450); await page.screenshot({ path: `test-results/b4-${name}.png` }); };
  await shot('bear', `(() => { const l = window.__lw; l.teleportTo('b_woods'); l.setCamera(0, 0.25); l.advance(0.5); const h = l.state().hero; l.spawnEnemy('bear', h.x - 2, h.z - 7); l.advance(0.1); })()`);
  await shot('thief', `(() => { const l = window.__lw; l.teleportTo('b_farms'); l.setCamera(0, 0.25); l.advance(0.5); const h = l.state().hero; l.spawnEnemy('thief', h.x - 2, h.z - 6); l.advance(0.1); })()`);
  await shot('king', `(() => { const l = window.__lw; l.teleportTo('b_hillfort'); for (let i = 0; i < 8; i++) { l.killNearestEnemy(); l.advance(0.1); } l.advance(1.5); l.spawnKing(); const k = l.state().king; l.teleport(k.x - 7.6, k.z + 6.5); l.setCamera(-0.86, 0.2); l.advance(0.4); })()`);
  const info = await page.evaluate(() => (window as any).__lw.renderInfo());
  expect(info.calls).toBeLessThan(300);
  expect(errors).toEqual([]);
});

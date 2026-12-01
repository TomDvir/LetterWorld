import { test, expect } from '@playwright/test';

const watch = (page: any) => {
  const errors: string[] = [];
  page.on('console', (m: any) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e: any) => errors.push(String(e)));
  return errors;
};
const ready = (page: any) => page.waitForFunction(() => (window as any).__lw?.ready === true, null, { timeout: 40000 });
const st = (page: any) => page.evaluate(() => (window as any).__lw.state());
const open = (page: any, extra = '') => page.goto('/?z=1&empty=1&start=A' + extra);
const fight = (page: any) => page.evaluate(() => {
  const l = (window as any).__lw; let t = 0;
  while (t < 25) { l.attack(true); l.advance(0.55); t += 0.55; if (l.state().targets.every((x: any) => x.dead)) break; }
});
// a street away from City Hall Plaza (the safe zone), where the robots live
const street = 'z_station';

for (const type of ['smallrobot', 'guardrobot']) {
  test(`${type}: hurts the hero and the starting club beats it`, async ({ page }) => {
    const errors = watch(page);
    await open(page); await ready(page);
    await page.evaluate((t) => { const l = (window as any).__lw; l.teleport(3150, -150 + 100); l.advance(0.2); l.spawnEnemyNear(t, 0, -8); l.advance(t === 'guardrobot' ? 6 : 4); }, type);
    expect((await st(page)).hero.hp).toBeLessThan(100);
    await fight(page);
    const s = await st(page);
    expect(s.targets.filter((t: any) => t.kind === type)[0].dead).toBe(true);
    expect(s.hero.hp).toBeGreaterThan(30);
    expect(s.coins).toBeGreaterThan(0);                   // coins dropped and picked up
    expect(errors).toEqual([]);
  });
}

test('a drone shoots slow sparks that hurt, and the pistol brings it down', async ({ page }) => {
  const errors = watch(page);
  await open(page); await ready(page);
  const r = await page.evaluate(() => {
    const l = (window as any).__lw;
    l.teleport(3150, -50); l.setCamera(0, 0.2); l.advance(0.2);
    l.spawnEnemyNear('drone', 0, -12);
    let sawSpark = false;
    for (let t = 0; t < 8; t += 0.1) { l.advance(0.1); if (l.state().sparks > 0) sawSpark = true; }
    return { sawSpark, hp: l.state().hero.hp };
  });
  expect(r.sawSpark).toBe(true);
  expect(r.hp).toBeLessThan(100);
  const s = await page.evaluate(() => {
    const l = (window as any).__lw; l.giveWeapon('pistol'); l.holdWeapon('pistol');
    let t = 0;
    while (t < 20) { l.attack(true); l.advance(0.45); t += 0.45; if (l.state().targets.every((x: any) => x.dead)) break; }
    return l.state();
  });
  expect(s.targets.filter((t: any) => t.kind === 'drone')[0].dead).toBe(true);
  expect(errors).toEqual([]);
});

test('the taser stuns a robot; the minigun keeps firing while the button is held', async ({ page }) => {
  const errors = watch(page);
  await open(page); await ready(page);
  const a = await page.evaluate(() => {
    const l = (window as any).__lw; l.giveWeapon('taser'); l.holdWeapon('taser');
    l.teleport(3150, -50); l.setCamera(0, 0.2); l.advance(0.2);
    l.spawnEnemyNear('guardrobot', 0, -2.4);
    l.attack(true); l.advance(0.1);
    const t = l.state().targets.find((x: any) => x.kind === 'guardrobot');
    return { stunned: t.stunned, hp: t.hp };
  });
  expect(a.stunned).toBe(true); expect(a.hp).toBe(102);
  const b = await page.evaluate(() => {
    const l = (window as any).__lw; l.giveWeapon('minigun'); l.holdWeapon('minigun');
    l.teleport(3150, 20); l.setCamera(0, 0.2); l.advance(0.2);
    l.spawnEnemyNear('guardrobot', 0, -7);
    l.setKey('Mouse0', true); l.advance(1.3); l.setKey('Mouse0', false);
    const t = l.state().targets.filter((x: any) => x.kind === 'guardrobot').pop();
    return { hp: t.hp };
  });
  expect(b.hp).toBeLessThanOrEqual(90);                  // at least four bullets hit: a single click does only 5
  expect(errors).toEqual([]);
});

test('the factory reset buttons: the guard must be beaten first; a rebooted factory stays rebooted, also after saving', async ({ page }) => {
  test.setTimeout(90000);
  const errors = watch(page);
  await page.goto('/?z=1&start=A');                       // with the real robots
  await ready(page);
  await page.evaluate(() => { const l = (window as any).__lw; l.setQuestStepZ(3); l.standNearButton(0); l.advance(0.3); });
  await expect(page.locator('#prompt')).toContainText('reset button');
  await page.keyboard.press('KeyE');
  await expect(page.locator('#toast')).toContainText('guard robot');
  expect((await st(page)).factories.count).toBe(0);
  await page.evaluate(() => { const l = (window as any).__lw; l.teleportTo('z_factory1'); for (let i = 0; i < 4; i++) { l.killNearestEnemy(); l.advance(0.2); } l.standNearButton(0); l.advance(0.1); });
  await page.waitForTimeout(250);
  await page.screenshot({ path: 'test-results/z4-button.png' });
  await page.keyboard.press('KeyE');
  await expect(page.locator('#toast')).toContainText('Factories rebooted 1/3');
  let s = await st(page);
  expect(s.factories.rebooted).toEqual([true, false, false]);
  await page.keyboard.press('KeyE'); await expect(page.locator('#toast')).toContainText('already');
  await page.evaluate(() => { const l = (window as any).__lw; l.advance(200); l.save(); });             // the guard does not come back
  await page.waitForTimeout(250);
  await page.screenshot({ path: 'test-results/z4-rebooted.png' });
  await page.goto('/'); await page.click('#continue'); await ready(page);
  s = await st(page);
  expect(s.factories.rebooted).toEqual([true, false, false]);
  await page.evaluate(() => (window as any).__lw.advance(120));
  s = await st(page);
  const guards = s.targets.filter((t: any) => t.kind === 'guardrobot');
  expect(guards.length).toBe(3); expect(guards.filter((t: any) => !t.dead).length).toBe(2);
  expect(errors).toEqual([]);
});

/**
 * A simple bot fights the Mega Robot for real, with the pistol it bought: it keeps its distance (the robot is slower),
 * shoots, jumps over the stomp wave and shoots the small robots the boss calls.
 */
test('the Mega Robot can be beaten for real', async ({ page }) => {
  test.setTimeout(240000);
  const errors = watch(page);
  await open(page); await ready(page);
  const result = await page.evaluate(() => {
    const l = (window as any).__lw;
    l.giveWeapon('pistol'); l.holdWeapon('pistol');
    l.spawnMega();
    l.teleport(3000, -80);
    let t = 0, seen = -1, jumped = false;
    while (t < 200) {
      const s = l.state(), m = s.mega;
      if (m.dead) break;
      if (s.defeats > 0) return { t, dead: false, defeats: s.defeats, hp: s.hero.hp };
      const d = Math.hypot(m.x - s.hero.x, m.z - s.hero.z);
      const foes = s.targets.filter((x: any) => !x.dead);
      const near = foes.reduce((a: any, b: any) => (Math.hypot(a.x - s.hero.x, a.z - s.hero.z) < Math.hypot(b.x - s.hero.x, b.z - s.hero.z) ? a : b));
      const dn = Math.hypot(near.x - s.hero.x, near.z - s.hero.z);
      // face the nearest foe (small robots first when they are close)
      const target = dn < 7 ? near : m;
      l.setCamera(Math.atan2(s.hero.x - target.x, s.hero.z - target.z), 0.3);
      l.setKey('KeyW', false); l.setKey('KeyS', false); l.setKey('Space', false);
      if (m.phase === 'stomp') {
        if (seen < 0) seen = t;
        if (!jumped && t - seen >= 0.9) { l.setKey('Space', true); jumped = true; }      // the wave lands 1.4 s after its warning
      } else { seen = -1; jumped = false; }
      if (dn < 4 && target !== m) l.setKey('KeyS', true);          // back off from small robots
      else if (d < 9) l.setKey('KeyS', true);
      else if (d > 13) l.setKey('KeyW', true);
      l.attack(false);
      l.advance(0.05); t += 0.05;
    }
    const f = l.state();
    return { t, dead: f.mega.dead, hp: f.hero.hp, defeats: f.defeats, roared: f.mega.roared };
  });
  console.log('Mega Robot fight', JSON.stringify(result));
  expect(result.defeats, JSON.stringify(result)).toBe(0);
  expect(result.dead).toBe(true);
  expect(result.roared).toBe(true);
  expect(result.t).toBeGreaterThan(10);
  expect(errors).toEqual([]);
});

test('pictures of the robots, and the Land of Z stays cheap to draw with all of them', async ({ page }) => {
  test.setTimeout(120000);
  const errors = watch(page);
  await page.goto('/?z=1&start=A');
  await ready(page);
  const shot = async (name: string, setup: string) => {
    await page.evaluate(setup);
    await page.waitForTimeout(450);
    await page.screenshot({ path: `test-results/z4-${name}.png` });
  };
  await shot('smallrobot', `(() => { const l = window.__lw; l.teleport(3150, -20); l.setCamera(0, 0.25); l.advance(0.5); const h = l.state().hero; l.spawnEnemy('smallrobot', h.x - 2.2, h.z - 7); l.advance(0.1); })()`);
  await shot('drone', `(() => { const l = window.__lw; l.teleport(3150, -60); l.setCamera(0, 0.1); l.advance(0.5); const h = l.state().hero; l.spawnEnemy('drone', h.x - 1.5, h.z - 8); l.advance(0.1); })()`);
  await shot('guard', `(() => { const l = window.__lw; l.teleportTo('z_factory2'); l.setCamera(Math.PI / 2, 0.25); l.advance(0.5); l.damageHero(0); })()`);
  await shot('mega', `(() => { const l = window.__lw; l.spawnMega(); l.teleport(3030, -92); l.setCamera(0.6, 0.2); l.advance(0.4); })()`);
  const info = await page.evaluate(() => (window as any).__lw.renderInfo());
  expect(info.calls).toBeLessThan(300);
  expect(info.triangles).toBeLessThan(250000);
  expect(errors).toEqual([]);
});

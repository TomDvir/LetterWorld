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
  expect(await page.evaluate(() => (window as any).__lw.sideBoxVisible())).toBe(false);          // not found yet: nothing in the quest log
  expect(await page.evaluate(() => (window as any).__lw.npcMark('atlas'))).toBe(true);           // a golden ! shows who has a story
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

/** The bot drives the chariot round the track: it aims at a point a little ahead on the circle and holds W. */
const drive = (page: any, seconds: number, line = 1.0) => page.evaluate(([secs, ln]: number[]) => {
  const l = (window as any).__lw; const c = { x: 1500 + 90, z: -60, r: 30 };
  let t = 0;
  l.setKey('KeyW', true);
  while (t < secs) {
    const s = l.state();
    if (s.race.phase === 'won' || s.race.phase === 'lost') break;
    if (s.race.phase === 'running') {
      const a = Math.atan2(s.hero.z - c.z, s.hero.x - c.x), ahead = a + 0.32;
      const tx = c.x + Math.cos(ahead) * c.r * ln, tz = c.z + Math.sin(ahead) * c.r * ln;
      l.setCamera(Math.atan2(-(tx - s.hero.x), -(tz - s.hero.z)), 0.3);
    }
    l.advance(0.05); t += 0.05;
  }
  l.setKey('KeyW', false);
  return l.state();
}, [seconds, line]);

test('The great chariot race (Land of C): the race starts after Cassian talks; losing means trying again; winning gives the whip', async ({ page }) => {
  test.setTimeout(240000);
  const errors = watch(page);
  await page.goto('/?lands=1&empty=1&start=A'); await ready(page);
  await page.evaluate(() => { const l = (window as any).__lw; l.teleportTo('c_track'); l.advance(0.3); });
  await talkAll(page, 'cassian');
  let s = await st(page); expect(s.side.race.step).toBe(1); expect(s.race.phase).toBe('idle');
  await expect(page.locator('#side-text')).toContainText('Cassian');
  await talkAll(page, 'cassian');                                                   // the second talk starts the race
  s = await st(page); expect(s.race.phase).toBe('countdown'); expect(s.side.race.running).toBe(true);
  await page.evaluate(() => (window as any).__lw.advance(1));
  await page.screenshot({ path: 'test-results/m5-countdown.png' });
  // first try: stand still: a rival wins
  await page.evaluate(() => (window as any).__lw.advance(4));
  await page.evaluate(() => { const l = (window as any).__lw; l.advance(0.1); });
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'test-results/m5-race.png' });
  s = await page.evaluate(() => { const l = (window as any).__lw; for (let i = 0; i < 2000 && l.state().race.phase === 'running'; i++) l.advance(0.1); return l.state(); });
  expect(s.race.phase).toBe('lost'); expect(s.side.race.step).toBe(1); expect(s.side.race.running).toBe(false);
  // second try: the bot drives well
  await talkAll(page, 'cassian');
  s = await st(page); expect(s.race.phase).toBe('countdown');
  s = await drive(page, 140);
  expect(s.race.phase, JSON.stringify(s.race)).toBe('won');
  expect(s.race.t).toBeGreaterThan(50);
  expect(s.side.race.step).toBe(2); expect(s.coins).toBeGreaterThanOrEqual(60);
  await page.screenshot({ path: 'test-results/m5-won.png' });
  await talkAll(page, 'cassian');
  s = await st(page); expect(s.side.race.done).toBe(true); expect(s.weapon.owned).toContain('whip');
  expect(errors).toEqual([]);
});

test('The train station rescue (Land of Z): the train rolls after Zelda talks; the three buttons stop it; a crash means trying again; the baton', async ({ page }) => {
  test.setTimeout(200000);
  const errors = watch(page);
  await page.goto('/?z=1&empty=1&start=A'); await ready(page);
  await page.evaluate(() => { const l = (window as any).__lw; l.teleportTo('z_station'); l.advance(0.3); });
  await talkAll(page, 'zelda');
  let s = await st(page); expect(s.side.train.step).toBe(1); expect(s.train.on).toBe(false);
  await page.evaluate(() => { const l = (window as any).__lw; l.teleport(3110 - 30 + 1.5, 95 + 1.5); l.advance(0.2); });
  await page.keyboard.press('KeyE');                                              // the train is parked: pressing does nothing
  expect((await st(page)).side.train.progress).toBe(0);
  await talkAll(page, 'zelda');                                                   // the second talk starts the train
  s = await st(page); expect(s.train.on).toBe(true); expect(s.side.train.running).toBe(true);
  // first try: do nothing, the train crashes after 75 s
  await page.evaluate(() => { const l = (window as any).__lw; l.teleport(3110 + 12, 95 - 8); l.setCamera(0, 0.25); l.advance(30); });
  await page.screenshot({ path: 'test-results/m6-train.png' });
  s = await page.evaluate(() => { const l = (window as any).__lw; for (let i = 0; i < 60 && l.state().train.on; i++) l.advance(1); return l.state(); });
  expect(s.train.on).toBe(false); expect(s.side.train.step).toBe(1); expect(s.side.train.running).toBe(false);
  await page.evaluate(() => (window as any).__lw.advance(6));                      // the train goes back to the platform
  // second try: press the three buttons, one after the other, with real key presses
  await talkAll(page, 'zelda');
  s = await st(page); expect(s.train.on).toBe(true);
  const c0 = s.coins;
  for (const [i, x] of [[0, 3110 - 30], [1, 3110], [2, 3110 + 30]] as [number, number][]) {
    await page.evaluate((xx) => { const l = (window as any).__lw; l.teleport(xx + 1.5, 95 + 1.5); l.advance(0.5); }, x);
    await expect(page.locator('#prompt')).toContainText('emergency button');
    await page.keyboard.press('KeyE'); await page.waitForTimeout(100);
    s = await st(page);
    if (i < 2) { expect(s.train.pressed.filter(Boolean).length).toBe(i + 1); }
  }
  s = await st(page);
  expect(s.side.train.step).toBe(2); expect(s.coins - c0).toBe(60); expect(s.train.on).toBe(false);
  await page.screenshot({ path: 'test-results/m6-stopped.png' });
  await talkAll(page, 'zelda');
  s = await st(page); expect(s.side.train.done).toBe(true); expect(s.weapon.owned).toContain('stun_baton');
  expect(errors).toEqual([]);
});

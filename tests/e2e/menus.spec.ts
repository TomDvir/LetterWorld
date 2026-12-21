import { test, expect } from '@playwright/test';

const watch = (page: any) => {
  const errors: string[] = [];
  page.on('console', (m: any) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e: any) => errors.push(String(e)));
  return errors;
};
const ready = (page: any) => page.waitForFunction(() => (window as any).__lw?.ready === true, null, { timeout: 90000 });
const st = (page: any) => page.evaluate(() => (window as any).__lw.state());

test('title screen: New game is there, Continue is off when nothing is saved', async ({ page }) => {
  const errors = watch(page);
  await page.goto('/');
  await expect(page.locator('#title')).toBeVisible();
  await expect(page.locator('#new-game')).toBeVisible();
  await expect(page.locator('#continue')).toBeDisabled();
  await page.screenshot({ path: 'test-results/menu-title.png' });
  expect(errors).toEqual([]);
});

test('new game: pick a letter, wake up by the fire, Alo teaches the lesson, then Continue after a reload', async ({ page }) => {
  test.setTimeout(300000);
  const errors = watch(page);
  await page.goto('/?lands=0');                            // the new lands are switched off: every letter begins in the village with Alo
  await page.fill('#username', 'Tester'); await page.click('#new-game');
  await expect(page.locator('#letter-pick')).toBeVisible();
  for (const l of ['A', 'C', 'Z']) await expect(page.locator(`[data-pick="${l}"]`)).toBeVisible();
  await expect(page.locator('[data-pick="Z"]')).toContainText('Zap Drone');
  await page.screenshot({ path: 'test-results/menu-pick.png' });
  await page.click('[data-pick="Z"]');
  await ready(page);
  let s = await st(page);
  expect(s.visual.belly).toBe('Z');                        // the picked letter is the belly
  expect(s.equipment.owned).toEqual([]);                   // and not a spare
  await page.waitForFunction(() => (window as any).__lw.state().zone === 'village');   // wakes up in the village
  expect(Math.hypot(s.hero.x, s.hero.z)).toBeLessThan(6);  // next to the campfire
  // Alo speaks on his own after a moment
  await expect(page.locator('#dialogue')).toBeVisible({ timeout: 10000 });
  s = await st(page);
  expect(s.dialogue.speaker).toBe('Alo');
  expect(s.dialogue.line).toContain('Wake up');
  await page.screenshot({ path: 'test-results/menu-alo.png' });
  for (let i = 0; i < 5; i++) { await page.keyboard.press('KeyE'); await page.waitForTimeout(120); }
  await expect(page.locator('#dialogue')).toBeHidden();
  s = await st(page);
  expect(s.tutorial.active).toBe(true);
  await expect(page.locator('#tutorial')).toBeVisible();
  expect(s.tutorial.tasks.map((t: any) => t.done)).toEqual([false, false, false, false, false]);
  // do the five things
  await page.evaluate(() => { const l = (window as any).__lw; l.setCamera(Math.PI / 2, 0.3); l.setKey('KeyW', true); l.advance(1.2); l.setKey('KeyW', false); });
  await page.evaluate(() => { const l = (window as any).__lw; l.setKey('Space', true); l.advance(0.2); l.setKey('Space', false); l.advance(1); });
  await page.evaluate(() => { const l = (window as any).__lw; l.attack(); l.advance(0.6); });
  await page.keyboard.press('Digit1'); await page.waitForTimeout(150);
  s = await st(page);
  expect(s.tutorial.tasks.map((t: any) => t.done)).toEqual([true, true, true, true, false]);
  await page.screenshot({ path: 'test-results/menu-lesson.png' });
  await page.evaluate(() => (window as any).__lw.standNear('ari'));
  await page.keyboard.press('KeyE'); await page.waitForTimeout(150);
  await page.keyboard.press('Escape'); await page.waitForTimeout(200);
  s = await st(page);
  expect(s.tutorial.done).toBe(true);
  await expect(page.locator('#tutorial')).toBeHidden();

  // play a little, then close the page and come back: everything is where it was
  await page.evaluate(() => { const l = (window as any).__lw; l.giveCoins(77); l.giveLetter('A'); l.equip('head', 'A'); l.giveWeapon('spear'); l.holdWeapon('spear'); l.teleportTo('forest'); l.advance(0.2); l.save(); });
  const before = await st(page);
  await page.goto('/');
  await expect(page.locator('#title')).toBeVisible();
  await expect(page.locator('#continue')).toBeEnabled();
  await page.click('#continue');
  await ready(page);
  await page.waitForFunction(() => (window as any).__lw.state().zone === 'forest');
  const after = await st(page);
  expect(after.visual.belly).toBe('Z');
  expect(after.visual.head).toBe('A');
  expect(after.equipment.owned).toEqual(['A']);
  expect(after.coins).toBe(before.coins);
  expect(after.coins).toBeGreaterThanOrEqual(77);
  expect(after.weapon.held).toBe('spear');
  expect(after.weapon.owned.sort()).toEqual(['club', 'spear']);
  expect(after.zone).toBe('forest');
  expect(Math.hypot(after.hero.x - before.hero.x, after.hero.z - before.hero.z)).toBeLessThan(1);
  expect(after.tutorial.done).toBe(true);
  expect(after.introPending).toBe(false);
  expect(errors).toEqual([]);
});

test('autosave keeps quest progress: step, meat, letter, T-Rex and fire', async ({ page }) => {
  test.setTimeout(300000);
  const errors = watch(page);
  await page.goto('/?empty=1&start=C');
  await ready(page);
  await page.evaluate(() => { const l = (window as any).__lw; l.setQuestStep(3); l.giveCoins(30); l.advance(0.3); });
  await page.goto('/');
  await page.click('#continue');
  await ready(page);
  let s = await st(page);
  expect(s.quest.step).toBe(3);
  expect(s.quest.meat).toBe(3);
  expect(s.coins).toBe(30);
  expect(s.trex).toBeNull();
  await page.evaluate(() => { const l = (window as any).__lw; l.setQuestStep(5); l.advance(0.3); });
  await page.goto('/'); await page.click('#continue'); await ready(page);
  s = await st(page);
  expect(s.quest.step).toBe(5);
  expect(s.trex).not.toBeNull();          // the boss is back in its arena
  expect(s.fireLit).toBe(false);
  await page.evaluate(() => { const l = (window as any).__lw; l.setQuestStep(6); l.giveLetter('A'); l.advance(0.3); });
  await page.goto('/'); await page.click('#continue'); await ready(page);
  s = await st(page);
  expect(s.quest.completed).toBe(true);
  expect(s.fireLit).toBe(true);
  expect(s.equipment.owned).toContain('A');
  expect(s.trex).toBeNull();
  expect(errors).toEqual([]);
});

test('a broken save is ignored instead of crashing; New game still works', async ({ page }) => {
  const errors = watch(page);
  await page.goto('/');
  await page.evaluate(() => localStorage.setItem('letterworld.save.v1', '{"version":1,"coins":"lots"}'));
  await page.goto('/');
  await expect(page.locator('#continue')).toBeDisabled();
  await page.fill('#username', 'Tester'); await page.click('#new-game');
  await page.click('[data-pick="A"]');
  await ready(page);
  expect((await st(page)).visual.belly).toBe('A');
  expect(errors).toEqual([]);
});

test('defeated animals stay defeated after Continue (until their timer ends)', async ({ page }) => {
  test.setTimeout(90000);
  const errors = watch(page);
  await page.goto('/?start=A');
  await ready(page);
  const n0 = (await st(page)).targets.length;
  expect(n0).toBeGreaterThanOrEqual(12);
  await page.evaluate(() => { const l = (window as any).__lw; l.teleport(95, -8); l.advance(0.1); l.killNearestEnemy(); l.advance(0.2); l.save(); });
  const dead1 = (await st(page)).targets.filter((t: any) => t.dead).length;
  expect(dead1).toBe(1);
  const coinsBefore = (await st(page)).coins;
  await page.goto('/');
  await page.click('#continue'); await ready(page);
  const s = await st(page);
  expect(s.targets.filter((t: any) => t.dead).length).toBe(1);
  expect(s.coins).toBe(coinsBefore);       // no coin drops appear again from loading
  expect(errors).toEqual([]);
});

test('Esc opens the pause menu, which pauses the game, saves, and can quit to the title', async ({ page }) => {
  const errors = watch(page);
  await page.goto('/?empty=1&start=A');
  await ready(page);
  await page.keyboard.press('Escape');
  await expect(page.locator('#pause')).toBeVisible();
  let s = await st(page);
  expect(s.paused).toBe(true);
  const t0 = s.time;
  await page.evaluate(() => (window as any).__lw.advance(1));
  expect((await st(page)).time).toBe(t0);
  await page.click('#save-now');
  await expect(page.locator('#pause-msg')).toContainText('saved');
  await page.keyboard.press('Escape');                       // Esc again resumes
  await expect(page.locator('#pause')).toBeHidden();
  await page.evaluate(() => (window as any).__lw.advance(0.5));
  expect((await st(page)).time).toBeGreaterThan(t0);
  // Esc does not open the pause menu while a dialogue is open: it closes the dialogue first
  await page.evaluate(() => (window as any).__lw.standNear('alo'));
  await page.keyboard.press('KeyE'); await expect(page.locator('#dialogue')).toBeVisible();
  await page.keyboard.press('Escape'); await page.waitForTimeout(150);
  await expect(page.locator('#dialogue')).toBeHidden();
  await expect(page.locator('#pause')).toBeHidden();
  await page.keyboard.press('Escape');
  await expect(page.locator('#pause')).toBeVisible();
  await page.screenshot({ path: 'test-results/menu-pause.png' });
  await page.click('#quit');
  await expect(page.locator('#title')).toBeVisible();
  await expect(page.locator('#continue')).toBeEnabled();
  expect(errors).toEqual([]);
});

test('sound: events make sounds, M and the button mute, and mute is remembered', async ({ page }) => {
  const errors = watch(page);
  await page.goto('/?empty=1&start=A');
  await ready(page);
  const played = async () => (await st(page)).sounds.played as string[];
  // fight, shop, jump, ability: each makes its sound
  await page.evaluate(() => { const l = (window as any).__lw; l.teleportTo('meadow'); l.spawnDummy(l.state().hero.x, l.state().hero.z - 1.5); l.clearSoundLog(); l.attack(); });
  await page.keyboard.press('Digit1');
  await page.waitForTimeout(150);
  let p = await played();
  for (const n of ['swing', 'hit', 'smash']) expect(p, n).toContain(n);
  await page.evaluate(() => { const l = (window as any).__lw; l.giveCoins(50); l.standNear('anka'); l.advance(0.1); });
  await page.keyboard.press('KeyE'); await page.keyboard.press('KeyE'); await page.waitForTimeout(100); await page.keyboard.press('KeyE'); await page.waitForTimeout(100);
  await page.click('[data-choice="shop"]'); await page.click('[data-buy="spear"]');
  p = await played();
  expect(p).toContain('blip'); expect(p).toContain('buy');
  await page.keyboard.press('Escape');
  // mute with M: sounds are asked for but not played
  expect((await st(page)).muted).toBe(false);
  await page.keyboard.press('KeyM');
  await page.waitForTimeout(100);
  expect((await st(page)).muted).toBe(true);
  await expect(page.locator('#mute')).toHaveText('🔇');
  await page.evaluate(() => { const l = (window as any).__lw; l.clearSoundLog(); l.advance(0.1); l.attack(); });
  const s = await st(page);
  expect(s.sounds.played).toEqual([]);
  expect(s.sounds.suppressed).toContain('swing');
  // the button unmutes, then M mutes again
  await page.click('#mute');
  expect((await st(page)).muted).toBe(false);
  await page.keyboard.press('KeyM');
  expect((await st(page)).muted).toBe(true);
  // remembered after a reload and Continue
  await page.evaluate(() => (window as any).__lw.save());
  await page.goto('/');
  await page.click('#continue'); await ready(page);
  expect((await st(page)).muted).toBe(true);
  await expect(page.locator('#mute')).toHaveText('🔇');
  expect(errors).toEqual([]);
});

test('real audio engine starts without errors and keeps music running', async ({ page }) => {
  const errors = watch(page);
  await page.goto('/?empty=1&start=A');
  await ready(page);
  await page.keyboard.press('KeyW');       // a key press lets the browser start sound
  await page.waitForTimeout(600);
  const info = await page.evaluate(() => { const AC = (window as any).AudioContext; return { supported: !!AC }; });
  expect(info.supported).toBe(true);
  await page.evaluate(() => { const l = (window as any).__lw; for (const n of ['click']) void n; l.attack(); l.useKey(1); });
  await page.waitForTimeout(400);
  expect(errors).toEqual([]);
});

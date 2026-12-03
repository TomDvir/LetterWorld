import { test, expect } from '@playwright/test';

const ready = (page: any) => page.waitForFunction(() => (window as any).__lw?.ready === true, null, { timeout: 40000 });
const st = (page: any) => page.evaluate(() => (window as any).__lw.state());
const talkAll = async (page: any, id: string) => {
  await page.evaluate((i: string) => (window as any).__lw.standNear(i), id);
  await page.keyboard.press('KeyE');
  await expect(page.locator('#dialogue')).toBeVisible();
  for (let i = 0; i < 12 && await page.locator('#dialogue').isVisible(); i++) { await page.keyboard.press('KeyE'); await page.waitForTimeout(100); }
  await expect(page.locator('#dialogue')).toBeHidden();
};
const GIVERS: [string, string][] = [['mammoth', 'atlas'], ['watch', 'ayla'], ['cub', 'ando'], ['bull', 'bertha'], ['harvest', 'boris'], ['bridge', 'bela'],
  ['race', 'cassian'], ['messenger', 'cleo'], ['aqueduct', 'cora'], ['sword', 'duncan'], ['tournament', 'dale'], ['feast', 'doris'],
  ['treasure', 'eduardo'], ['bread', 'emilia'], ['parrot', 'enzo'], ['train', 'zelda'], ['alarm', 'zane'], ['robodog', 'zoe']];

test('extra quests have to be found: nothing shows in the quest log until you talk to the person; a golden ! shows who has one; every land has three', async ({ page }) => {
  test.setTimeout(240000);
  const errors: string[] = [];
  page.on('pageerror', (e: any) => errors.push(String(e)));
  await page.goto('/?e=1&d=1&b=1&empty=1&start=A'); await ready(page);
  expect(await page.evaluate(() => (window as any).__lw.sideBoxVisible())).toBe(false);          // nothing known yet
  for (const [id, giver] of GIVERS) {
    await page.evaluate((g: string) => { const l = (window as any).__lw; l.standNear(g); l.advance(0.3); }, giver);
    expect(await page.evaluate((g: string) => (window as any).__lw.npcMark(g), giver), giver + ' has a !').toBe(true);
    expect((await st(page)).side[id].step, id).toBe(0);
    await talkAll(page, giver);
    expect((await st(page)).side[id].step, id).toBe(1);
    await page.evaluate((g: string) => (window as any).__lw.advance(0.3), giver);
    expect(await page.evaluate((g: string) => (window as any).__lw.npcMark(g), giver), giver + ' lost the !').toBe(false);
    expect(await page.evaluate(() => (window as any).__lw.sideBoxVisible())).toBe(true);
    expect((await st(page)).side[id].objective.length).toBeGreaterThan(5);
  }
  expect(errors).toEqual([]);
});

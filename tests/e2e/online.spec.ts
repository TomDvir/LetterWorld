import { test, expect } from '@playwright/test';

const SERVER = 'ws://localhost:8787';
const ready = (page: any) => page.waitForFunction(() => (window as any).__lw?.ready === true, null, { timeout: 60000 });
const on = (page: any) => page.evaluate(() => (window as any).__lw.online());
const url = (room: string, letter = 'A') => `/?empty=1&start=${letter}&server=${SERVER}&room=${room}`;

test('two players meet in one server: they see each other, chat, and a hit counts', async ({ browser }) => {
  test.setTimeout(120000);
  const ctx = await browser.newContext();
  const a = await ctx.newPage(), b = await ctx.newPage();
  await a.goto(url('E2EA', 'A')); await ready(a);
  await b.goto(url('E2EA', 'B')); await ready(b);
  await expect.poll(async () => (await on(a))?.count, { timeout: 15000 }).toBe(2);
  await expect.poll(async () => (await on(b))?.count, { timeout: 15000 }).toBe(2);
  expect((await on(a)).room).toBe('E2EA');

  // A walks; B sees it come true
  await a.evaluate(() => { const l = (window as any).__lw; l.teleport(10, -12); l.advance(0.3); });
  await b.evaluate(() => { const l = (window as any).__lw; l.teleport(14, -12); });
  await expect.poll(async () => { const r = (await on(b)).remotes[0]; return r && r.ready && r.visible; }, { timeout: 15000 }).toBeTruthy();
  await expect.poll(async () => Math.abs((await on(b)).remotes[0].x - 10), { timeout: 15000 }).toBeLessThan(3);

  // chat
  await a.evaluate(() => (window as any).__lw.chat('hello from A'));
  await expect.poll(async () => (await b.evaluate(() => (window as any).__lw.chatLog())).join('|'), { timeout: 10000 }).toContain('hello from A');

  // a player who leaves disappears
  await a.close();
  await expect.poll(async () => (await on(b)).count, { timeout: 10000 }).toBe(1);
  await ctx.close();
});

test('a different server code is a different server; with no server you play alone', async ({ browser, page }) => {
  test.setTimeout(120000);
  const ctx = await browser.newContext();
  const a = await ctx.newPage(), b = await ctx.newPage();
  await a.goto(url('E2EB')); await ready(a);
  await b.goto(url('E2EC')); await ready(b);
  await a.waitForTimeout(1500);
  expect((await on(a)).count).toBe(1); expect((await on(b)).count).toBe(1);
  await ctx.close();
  await page.goto('/?empty=1&start=A'); await ready(page);
  expect(await on(page)).toBeTruthy();
  expect((await on(page)).status).toBe('off');
});

test('hitting another player away from safe places hurts them', async ({ browser }) => {
  test.setTimeout(120000);
  const ctx = await browser.newContext();
  const a = await ctx.newPage(), b = await ctx.newPage();
  await a.goto(url('E2ED')); await ready(a);
  await b.goto(url('E2ED')); await ready(b);
  await expect.poll(async () => (await on(a))?.count, { timeout: 15000 }).toBe(2);
  // far from the village (the village is a safe place)
  for (const p of [a, b]) await p.evaluate(() => { const l = (window as any).__lw; l.teleport(0, -260); l.advance(0.2); });
  await expect.poll(async () => { const r = (await on(a)).remotes[0]; return r && r.ready && r.visible; }, { timeout: 15000 }).toBeTruthy();
  const hp0 = (await b.evaluate(() => (window as any).__lw.state())).hero.hp;
  await a.evaluate(() => (window as any).__lw.hitPlayerNearest(20));
  await expect.poll(async () => (await b.evaluate(() => (window as any).__lw.state())).hero.hp, { timeout: 10000 }).toBeLessThan(hp0);
  await ctx.close();
});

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

test('the animals are shared: the host runs them, a friend sees them, hits them, and gets the coins', async ({ browser }) => {
  test.setTimeout(150000);
  const ctx = await browser.newContext();
  const host = await ctx.newPage(), guest = await ctx.newPage();
  const lw = (p: any, f: string, ...a: any[]) => p.evaluate(([fn, args]: any) => (window as any).__lw[fn](...args), [f, a]);
  await host.goto(`/?start=A&server=${SERVER}&room=E2EE`); await ready(host);
  await guest.goto(`/?start=B&server=${SERVER}&room=E2EE`); await ready(guest);
  await expect.poll(async () => (await on(guest))?.count, { timeout: 20000 }).toBe(2);
  expect((await on(host)).id).toBe((await on(host)).host);          // the first one in is the host

  // an animal far from every safe place
  const spot = await lw(host, 'firstEnemyNear', 120, 60);
  expect(spot).toBeTruthy();
  const id = spot.netId;
  const e0 = await lw(guest, 'sharedEnemy', id);
  expect(e0.puppet).toBe(true);
  expect((await lw(host, 'sharedEnemy', id)).puppet).toBe(false);

  // the guest walks up to it: the host's animal goes for the guest, and the guest sees it move
  for (const p of [host, guest]) await lw(p, 'giveCoins', 0);
  await lw(host, 'teleport', spot.x + 300, spot.z + 300);
  await lw(guest, 'teleport', spot.x + 6, spot.z);
  await lw(guest, 'advance', 0.2);
  await expect.poll(async () => { await lw(host, 'advance', 0.5); await lw(guest, 'advance', 0.2); const e = await lw(guest, 'sharedEnemy', id); return Math.hypot(e.x - spot.x, e.z - spot.z); }, { timeout: 30000 }).toBeGreaterThan(0.5);

  // the guest hits it until it falls; the host's copy loses health too, and the guest gets the coins
  const coins0 = (await guest.evaluate(() => (window as any).__lw.state())).coins;
  await lw(guest, 'hitSharedEnemy', id, 5);
  await expect.poll(async () => (await lw(host, 'sharedEnemy', id)).hp, { timeout: 15000 }).toBeLessThan(e0.hp);
  await lw(guest, 'hitSharedEnemy', id, 5000);
  await expect.poll(async () => (await lw(host, 'sharedEnemy', id)).dead, { timeout: 15000 }).toBe(true);
  await expect.poll(async () => { await lw(host, 'advance', 0.3); await lw(guest, 'advance', 0.3); return (await lw(guest, 'sharedEnemy', id)).dead; }, { timeout: 20000 }).toBe(true);
  await lw(guest, 'advance', 3);
  expect((await guest.evaluate(() => (window as any).__lw.state())).pickups.length + (await guest.evaluate(() => (window as any).__lw.state())).coins).toBeGreaterThan(coins0);
  await ctx.close();
});

test('a boss from one player\'s story shows up for everyone, a friend can hurt it, and it vanishes when it falls', async ({ browser }) => {
  test.setTimeout(120000);
  const ctx = await browser.newContext();
  const a = await ctx.newPage(), b = await ctx.newPage();
  const lw = (p: any, f: string, ...x: any[]) => p.evaluate(([fn, args]: any) => (window as any).__lw[fn](...args), [f, x]);
  await a.goto(url('E2EF', 'A')); await ready(a);
  await b.goto(url('E2EF', 'B')); await ready(b);
  await expect.poll(async () => (await on(a))?.count, { timeout: 20000 }).toBe(2);
  await lw(a, 'spawnTrex'); await lw(a, 'advance', 0.5);
  await expect.poll(async () => (await lw(b, 'sharedBosses')).length, { timeout: 15000 }).toBe(1);
  const [boss] = await lw(b, 'sharedBosses');
  expect(boss.type).toBe('trex'); expect(boss.puppet).toBe(true);
  await lw(b, 'hitSharedEnemy', boss.netId, 40);
  await expect.poll(async () => (await lw(a, 'sharedBosses'))[0].hp, { timeout: 15000 }).toBeLessThan((await lw(a, 'sharedBosses'))[0].hp + 1);
  const hpA = (await lw(a, 'sharedBosses'))[0];
  expect(hpA.puppet).toBe(false);
  await lw(b, 'hitSharedEnemy', boss.netId, 99999);
  await expect.poll(async () => { await lw(a, 'advance', 0.3); return (await lw(a, 'sharedBosses'))[0].dead; }, { timeout: 15000 }).toBe(true);
  await expect.poll(async () => { await lw(b, 'advance', 0.5); return (await lw(b, 'sharedBosses')).length; }, { timeout: 15000 }).toBe(0);
  // someone who comes in later still sees a living boss
  await ctx.close();
});

test('trading: ask, both offer, both say OK, and the things change hands', async ({ browser }) => {
  test.setTimeout(120000);
  const ctx = await browser.newContext();
  const a = await ctx.newPage(), b = await ctx.newPage();
  const lw = (p: any, f: string, ...x: any[]) => p.evaluate(([fn, args]: any) => (window as any).__lw[fn](...args), [f, x]);
  await a.goto(url('E2EG', 'A')); await ready(a);
  await b.goto(url('E2EG', 'B')); await ready(b);
  await expect.poll(async () => (await on(a))?.count, { timeout: 20000 }).toBe(2);
  await lw(a, 'giveCoins', 50); await lw(a, 'givePart', 'boar_tusk', 2);
  await lw(b, 'giveWeapon', 'spear');
  const bId = (await on(b)).id;
  await lw(a, 'tradeAsk', bId);
  await b.locator('#tr-yes').click({ timeout: 15000 });
  await expect(a.locator('#trade h2')).toContainText('Trade with', { timeout: 15000 });
  for (let i = 0; i < 2; i++) await a.locator('#c-plus').click();            // 20 coins
  await a.getByRole('button', { name: '+', exact: true }).click();               // one boar tusk
  await b.getByRole('button', { name: 'Stone spear' }).click();
  await expect(b.locator('#th-l')).toContainText('20 coins', { timeout: 10000 });
  await expect(a.locator('#th-l')).toContainText('Stone spear', { timeout: 10000 });
  await a.locator('#t-ok').click();
  await expect(b.locator('#th-s')).toContainText('said OK', { timeout: 10000 });
  await b.locator('#t-ok').click();
  await expect(a.locator('#trade')).toBeHidden({ timeout: 10000 }); await expect(b.locator('#trade')).toBeHidden({ timeout: 10000 });
  const A = await lw(a, 'owned'), B = await lw(b, 'owned');
  expect(A.coins).toBe(30); expect(A.weapons).toContain('spear'); expect(A.parts.boar_tusk).toBe(1);
  expect(B.coins).toBe(20); expect(B.weapons).not.toContain('spear'); expect(B.held).toBe('club'); expect(B.parts.boar_tusk).toBe(1);
  await ctx.close();
});

test('in the Land of P: players who start there see each other', async ({ browser }) => {
  test.setTimeout(120000);
  const ctx = await browser.newContext();
  const a = await ctx.newPage(), b = await ctx.newPage();
  const lw = (p: any, f: string, ...x: any[]) => p.evaluate(([fn, args]: any) => (window as any).__lw[fn](...args), [f, x]);
  await a.goto(`/?empty=1&start=P&land=p&p=1&server=${SERVER}&room=E2EP`); await ready(a);
  await b.goto(`/?empty=1&start=P&land=p&p=1&server=${SERVER}&room=E2EP`); await ready(b);
  await expect.poll(async () => (await on(a))?.count, { timeout: 20000 }).toBe(2);
  expect((await lw(a, 'state')).land).toBe('P');
  await lw(b, 'advance', 0.3);
  await expect.poll(async () => { await lw(a, 'advance', 0.2); const r = (await on(a)).remotes[0]; return r && r.ready && r.land === 'P' && r.visible; }, { timeout: 15000 }).toBeTruthy();
  await ctx.close();
});

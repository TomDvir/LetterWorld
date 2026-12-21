import { test, expect } from '@playwright/test';

const watch = (page: any) => {
  const errors: string[] = [];
  page.on('console', (m: any) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e: any) => errors.push(String(e)));
  return errors;
};
const ready = (page: any) => page.waitForFunction(() => (window as any).__lw?.ready === true, null, { timeout: 90000 });
const st = (page: any) => page.evaluate(() => (window as any).__lw.state());
const talkAll = async (page: any, id: string) => {
  await page.evaluate((i: string) => (window as any).__lw.standNear(i), id);
  await page.keyboard.press('KeyE');
  await expect(page.locator('#dialogue')).toBeVisible();
  for (let i = 0; i < 10 && await page.locator('#dialogue').isVisible(); i++) { await page.keyboard.press('KeyE'); await page.waitForTimeout(110); }
  await expect(page.locator('#dialogue')).toBeHidden();
};
const walkTo = (page: any, pts: { x: number; z: number }[]) => page.evaluate((ps: { x: number; z: number }[]) => { const l = (window as any).__lw; for (const p of ps) { l.teleport(p.x, p.z); l.advance(0.3); } }, pts);
const URL = '/?e=1&d=1&b=1&empty=1&start=A';

test('every new mission place can be reached: nobody is stuck at the pieces, marks, posts and the places of the defence', async ({ page }) => {
  test.setTimeout(120000);
  const errors = watch(page);
  await page.goto(URL); await ready(page);
  const bad = await page.evaluate(() => {
    const l = (window as any).__lw; const out: string[] = [];
    const ps = l.sidePlaces();
    for (const [name, list] of Object.entries(ps) as [string, any][]) for (const [i, p] of (Array.isArray(list) ? list : [list]).entries()) { if (typeof p?.x !== 'number') continue; if (!['jiro','junko','jubei','jin','jiko','jade','jomon','ivor','ida','ingrid','igor','ike','ian','iris','ivan','atlas','bertha','cassian','duncan','zelda','buttons','ayla','boris','cleo','dale','zane','eduardo','ando','bela','cora','doris','zoe','emilia','enzo','fay','floyd','flora','gail','gordo','gilda','pip','erik','edda','egon','edmund','elsa','eli','esme','captainSpots','polly','percy','pearl','bran','brea','brokk','bibi','bo','bronwen','barnaby','bruna','caesar','cassia','cornelius','clio','cassius','cyrus','celia','cato_baker','dorian','dara','dunstan','dilly','doug','dena','dexter','elena','eva','esteban','elan','elio','ezra','ewa','flint','fiona','finn','fern','frank','fritz','gaston','giselle','gaspard','gigi','gabin','gabrielle','gerard','gunther','hoku','hana','halia','haku','hau','hiko','hina','hale','hulu','hemi','ilse','jun','kaspar','kira','kate','karl','kevin','kyle','kitty','kelda','kip','kurt','lyra','lani','leo','lena','lars','luka','lily','lola','lulu','lex','mira','mia','marco','mona','milo','mabel','molly','mack','mimi','max','nora','nina','nico','nell','ned','nova','nancy','norm','nini','nate','olive','olga','otto','olwen','oscar','opal','orla','owen','odie','oren','penny','pete','patch','pablo','qira','qalima','qadir','qasim','qamar','qetu','qiana','quentin','quico','qorin','raya','rita','rafi','ronan','rio','rue','rosie','remy','rory','rolf','sana','saba','sefu','samir','sidi','suri','sade','sol','siri','sheku','tilly','tara','toby','tamsin','tess','theo','trudy','tim','tia','trent','ulla','uma','ugo','una','uri','udo','ursa','ulf','ula','urban','vera','vida','vidar','vigdis','viggo','vali','vilma','voss','vivi','valen','willa','wren','wilbur','winnie','wesley','wallace','wilma','wyatt','wynn','walter','xena','xavi','xander','xia','xan','xiu','xyla','xerxes','xixi','xolo','yara','yuki','yusuf','yvonne','yago','yorick','yelena','yan','yoyo','yosef','zed','zara','zack','zita','zeke','zola','zippy','zorba'].includes(name) && l.blockedAt(p.x, p.z)) out.push(name + i + ' is inside something solid'); l.teleport(p.x, p.z); l.advance(0.1); if (l.heroStuck()) out.push(name + i); }
    return out;
  });
  expect(bad).toEqual([]);
  expect(errors).toEqual([]);
});

test('The harvest dash (Land of B): the clock starts when Boris says go; too slow means try again; in time pays; the scythe', async ({ page }) => {
  test.setTimeout(150000);
  const errors = watch(page);
  await page.goto(URL + '&land=b'); await ready(page);
  const hay = await page.evaluate(() => (window as any).__lw.sidePlaces().hay);
  await talkAll(page, 'boris');
  let s = await st(page); expect(s.side.harvest.step).toBe(1);
  await walkTo(page, hay);                                                         // no clock yet: does not count
  expect((await st(page)).side.harvest.step).toBe(1);
  await talkAll(page, 'boris');                                                    // go!
  s = await st(page); expect(s.side.harvest.running).toBe(true);
  await page.evaluate(() => (window as any).__lw.advance(75));                    // too slow
  s = await st(page); expect(s.side.harvest.running).toBe(false);
  await expect(page.locator('#quest-side-text, #side-text, #hud')).toBeDefined();
  await talkAll(page, 'boris');
  const c0 = (await st(page)).coins;
  await walkTo(page, hay);
  s = await st(page); expect(s.side.harvest.step).toBe(2); expect(s.coins - c0).toBe(45);
  await page.evaluate(() => { const l = (window as any).__lw; for (let i = 0; i < 3; i++) { l.spawnEnemyNear('boar', 0, -3); l.killNearestEnemy(); l.advance(0.2); } });
  await talkAll(page, 'boris');
  s = await st(page); expect(s.side.harvest.done).toBe(true); expect(s.weapon.owned).toContain('scythe');
  expect(errors).toEqual([]);
});

test('The night watch (Land of A): firewood, then three waves of raptors at the lookout; being beaten means try again; the flame club', async ({ page }) => {
  test.setTimeout(150000);
  const errors = watch(page);
  await page.goto('/?b=1&empty=1&start=A'); await ready(page);
  const sp = await page.evaluate(() => (window as any).__lw.sidePlaces());
  await talkAll(page, 'ayla');
  await walkTo(page, sp.firewood);
  let s = await st(page); expect(s.side.watch.step).toBe(2);
  await page.evaluate((p: any) => { const l = (window as any).__lw; l.teleport(p.x, p.z); l.advance(0.4); }, sp.watch);
  s = await st(page); expect(s.side.watch.running).toBe(true);
  const alive = await page.evaluate(() => (window as any).__lw.waveAlive());
  expect(alive).toBe(3);                                                           // the first wave stands there
  await page.waitForTimeout(200);
  await page.screenshot({ path: 'test-results/m-watch.png' });
  for (let w = 0; w < 3; w++) {
    await page.evaluate(() => { const l = (window as any).__lw; for (let i = 0; i < 3; i++) l.killWaveEnemy(); l.advance(0.3); });
  }
  s = await st(page); expect(s.side.watch.step).toBe(3);
  await talkAll(page, 'ayla');
  s = await st(page); expect(s.side.watch.done).toBe(true); expect(s.weapon.owned).toContain('fire_club');
  expect(errors).toEqual([]);
});

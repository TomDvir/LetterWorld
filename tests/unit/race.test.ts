import { describe, expect, it } from 'vitest';
import { RaceEngine, RACE_DEFAULT, CHARIOT_SPEED } from '../../src/quests/race';
import { SIDE } from '../../src/world/sidePlaces';
import { RACE, heightAt, FORUM, COLOSSEUM, BANDIT_CAMP } from '../../src/world/terrain';
import { zoneAt, inSafeZone } from '../../src/world/zones';
import { landAt } from '../../src/world/lands';

function make() {
  const log = { counts: [] as number[], go: 0, finish: [] as [boolean, string][] };
  const e = new RaceEngine({ cx: SIDE.race.x, cz: SIDE.race.z, r: SIDE.race.r, ...RACE_DEFAULT }, { count: (n) => log.counts.push(n), go: () => { log.go++; }, finish: (w, why) => log.finish.push([w, why]) });
  return { e, log };
}
/** Drive the hero round the track at `speed` m/s on the middle lane and return the result. */
function drive(e: RaceEngine, speed: number, line = 1.0, seconds = 200) {
  const c = SIDE.race, dt = 1 / 20;
  let a = -0.14;
  for (let t = 0; t < seconds && e.phase !== 'won' && e.phase !== 'lost'; t += dt) {
    if (e.phase === 'running') a += (speed * line / c.r) * dt;
    e.update(dt, c.x + Math.cos(a) * c.r, c.z + Math.sin(a) * c.r);
  }
  return e.phase;
}

describe('the chariot race: the rules', () => {
  it('counts 3, 2, 1, then GO', () => {
    const { e, log } = make(); e.start(); drive(e, 0, 1, 4);
    expect(log.counts).toEqual([3, 2, 1]); expect(log.go).toBe(1); expect(e.phase).toBe('running');
  });
  it('a chariot driver on the line wins; a slow walker loses to a rival', () => {
    const a = make(); a.e.start(); expect(drive(a.e, 6 * CHARIOT_SPEED)).toBe('won'); expect(a.log.finish[0][0]).toBe(true);
    const b = make(); b.e.start(); expect(drive(b.e, 6)).toBe('lost'); expect(b.log.finish[0]).toEqual([false, 'A rival won!']);
  });
  it('cutting corners (a shorter line) does not skip checkpoints, but standing still never wins', () => {
    const a = make(); a.e.start(); expect(drive(a.e, 6 * CHARIOT_SPEED, 0.85)).toBe('won');
    const b = make(); b.e.start(); expect(drive(b.e, 0)).toBe('lost');                      // a rival or the clock
  });
  it('going backwards or leaving the track loses', () => {
    const { e, log } = make(); e.start(); drive(e, 0, 1, 3.5);
    for (let i = 0; i < 60; i++) e.update(0.05, SIDE.race.x + 200, SIDE.race.z);
    expect(e.phase).toBe('lost'); expect(log.finish[0][1]).toBe('You left the track!');
  });
  it('the checkpoints must be passed in order: all in one spot does nothing', () => {
    const { e } = make(); e.start(); drive(e, 0, 1, 3.5);
    const far = e.checkpoint(5);
    for (let i = 0; i < 20; i++) e.update(0.05, far.x, far.z);
    expect(e.passed).toBe(0);
  });
  it('the hero cannot win in under 40 s of game time (three laps are long) and the rivals need about 90 s', () => {
    const { e } = make(); e.start(); drive(e, 6 * CHARIOT_SPEED);
    expect(e.t).toBeGreaterThan(55); expect(e.t).toBeLessThan(90);
  });
});

describe('the chariot track', () => {
  it('is a flat round clearing east of the forum, away from the other places, in the Land of C', () => {
    expect(landAt(RACE.x, RACE.z)).toBe('C'); expect(zoneAt(RACE.x, RACE.z)?.id).toBe('c_track');
    for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; for (const r of [20, 30, 40]) expect(Math.abs(heightAt(RACE.x + Math.cos(a) * r, RACE.z + Math.sin(a) * r)), `${k} ${r}`).toBeLessThan(0.35); }
    for (const o of [FORUM, COLOSSEUM, BANDIT_CAMP]) expect(Math.hypot(RACE.x - o.x, RACE.z - o.z)).toBeGreaterThan(o.r + RACE.r + 10);
    expect(inSafeZone(RACE.x, RACE.z)).toBe(false);
    expect(Math.hypot(SIDE.cassian.x - RACE.x, SIDE.cassian.z - RACE.z)).toBeGreaterThan(RACE.r + 3);   // Cassian stands outside the track
  });
});

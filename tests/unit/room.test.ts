import { describe, expect, it } from 'vitest';
import { Room, Rooms } from '../../src/net/room';
import { MAX_PLAYERS, cleanChat, cleanCode, cleanName } from '../../src/net/protocol';

function client(room: Room) {
  const got: any[] = [];
  const id = room.connect((s) => got.push(JSON.parse(s)));
  return { id, got, send: (m: object) => room.message(id, JSON.stringify(m)), last: (t: string) => [...got].reverse().find((m) => m.t === t) };
}

describe('online room', () => {
  it('welcomes players and tells the others', () => {
    const r = new Room('ABC');
    const a = client(r); a.send({ t: 'hello', name: 'Ann' });
    expect(a.last('welcome').players).toEqual([{ id: a.id, name: 'Ann' }]);
    expect(a.last('welcome').host).toBe(a.id);
    const b = client(r); b.send({ t: 'hello', name: 'Bob' });
    expect(a.last('join')).toMatchObject({ id: b.id, name: 'Bob' });
    expect(b.last('welcome').players.length).toBe(2);
  });
  it('passes positions on with who sent them, and one-to-one messages only to that player', () => {
    const r = new Room('ABC');
    const a = client(r), b = client(r), c = client(r);
    [a, b, c].forEach((p, i) => p.send({ t: 'hello', name: 'P' + i }));
    a.send({ t: 's', x: 1, z: 2 });
    expect(b.last('s')).toMatchObject({ from: a.id, x: 1 });
    expect(c.last('s')).toBeTruthy();
    expect(a.last('s')).toBeUndefined();
    b.send({ t: 'hit', to: c.id, dmg: 5 });
    expect(c.last('hit')).toMatchObject({ from: b.id, dmg: 5 });
    expect(a.last('hit')).toBeUndefined();
  });
  it('ignores strangers, unknown kinds and giant messages', () => {
    const r = new Room('ABC');
    const a = client(r), b = client(r);
    b.send({ t: 'hello', name: 'B' });
    a.send({ t: 's', x: 1 });                    // not said hello yet
    expect(b.last('s')).toBeUndefined();
    a.send({ t: 'hello', name: 'A' });
    a.send({ t: 'evil', x: 1 });
    a.send({ t: 's', pad: 'x'.repeat(5000) });
    expect(b.last('evil')).toBeUndefined();
    expect(b.last('s')).toBeUndefined();
  });
  it('limits chat speed and cleans the text', () => {
    let now = 1000;
    const r = new Room('ABC', () => now);
    const a = client(r), b = client(r);
    [a, b].forEach((p) => p.send({ t: 'hello', name: 'P' }));
    a.send({ t: 'chat', text: '<b>hi</b>' });
    a.send({ t: 'chat', text: 'again' });          // too fast
    expect(b.got.filter((m) => m.t === 'chat').length).toBe(1);
    expect(b.last('chat').text).toBe('bhi/b');
    now += 1000; a.send({ t: 'chat', text: 'later' });
    expect(b.got.filter((m) => m.t === 'chat').length).toBe(2);
  });
  it('is full at 20 and passes the host on when the host leaves', () => {
    const r = new Room('ABC');
    const all = Array.from({ length: MAX_PLAYERS }, () => { const c = client(r); c.send({ t: 'hello', name: 'x' }); return c; });
    const extra = client(r);
    expect(extra.id).toBe(0);
    expect(extra.got[0].t).toBe('full');
    expect(r.host).toBe(all[0].id);
    r.close(all[0].id);
    expect(r.host).toBe(all[1].id);
    expect(all[1].last('host').id).toBe(all[1].id);
    expect(all[2].last('leave').id).toBe(all[0].id);
  });
  it('makes names, chat and codes safe', () => {
    expect(cleanName('  <script>Al  ')).toBe('scriptAl');
    expect(cleanName('')).toBe('Letter');
    expect(cleanChat('a\u0000b'.padEnd(300, 'z')).length).toBe(120);
    expect(cleanCode('ab-12 cd!')).toBe('AB12CD');
  });
  it('forgets empty rooms', () => {
    const rs = new Rooms(); const r = rs.get('X1'); const c = client(r); c.send({ t: 'hello', name: 'a' });
    r.close(c.id); rs.drop('X1'); expect(rs.count).toBe(0);
  });
});

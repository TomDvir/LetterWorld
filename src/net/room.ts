import { CHAT_MAX, MAX_MESSAGE, MAX_PLAYERS, RELAY_TYPES, cleanChat, cleanName, type Player, type Welcome } from './protocol';

/** One online room. Pure logic with no network code, so the same file runs in the test, on a laptop and in the cloud. */
export class Room {
  private players = new Map<number, { name: string; send: (s: string) => void; lastChat: number; joined: boolean }>();
  private nextId = 1;
  host = 0;
  constructor(public code: string, private now: () => number = Date.now) {}

  get size() { return this.players.size; }
  get full() { return this.players.size >= MAX_PLAYERS; }

  /** A new connection. Returns its id, or 0 when the room is full. */
  connect(send: (s: string) => void): number {
    if (this.full) { send(JSON.stringify({ t: 'full' })); return 0; }
    const id = this.nextId++;
    this.players.set(id, { name: 'Letter', send, lastChat: 0, joined: false });
    return id;
  }

  close(id: number) {
    const p = this.players.get(id);
    if (!p) return;
    this.players.delete(id);
    if (!p.joined) return;
    this.sendAll({ t: 'leave', id });
    if (this.host === id) this.pickHost();
  }

  private pickHost() {
    let best = 0;
    for (const [id, p] of this.players) if (p.joined && (best === 0 || id < best)) best = id;
    this.host = best;
    if (best) this.sendAll({ t: 'host', id: best });
  }

  private list(): Player[] { return [...this.players].filter(([, p]) => p.joined).map(([id, p]) => ({ id, name: p.name })); }

  private sendAll(m: object, except = 0) {
    const s = JSON.stringify(m);
    for (const [id, p] of this.players) if (id !== except && p.joined) p.send(s);
  }

  message(id: number, raw: string) {
    const me = this.players.get(id);
    if (!me || raw.length > MAX_MESSAGE) return;
    let m: any;
    try { m = JSON.parse(raw); } catch { return; }
    if (!m || typeof m.t !== 'string') return;
    if (m.t === 'hello') {
      if (me.joined) return;
      me.name = cleanName(m.name); me.joined = true;
      if (!this.host) this.host = id;
      const w: Welcome = { t: 'welcome', id, host: this.host, room: this.code, players: this.list() };
      me.send(JSON.stringify(w));
      this.sendAll({ t: 'join', id, name: me.name }, id);
      return;
    }
    if (!me.joined || !RELAY_TYPES.has(m.t)) return;
    if (m.t === 'chat') {
      const text = cleanChat(m.text);
      const t = this.now();
      if (!text || t - me.lastChat < 700) return;
      me.lastChat = t;
      this.sendAll({ t: 'chat', from: id, name: me.name, text: text.slice(0, CHAT_MAX) });
      return;
    }
    const out = { ...m, from: id };
    delete out.to;
    const s = JSON.stringify(out);
    if (typeof m.to === 'number') { const p = this.players.get(m.to); if (p?.joined) p.send(s); return; }
    for (const [pid, p] of this.players) if (pid !== id && p.joined) p.send(s);
  }
}

/** The rooms of one server. */
export class Rooms {
  private rooms = new Map<string, Room>();
  get(code: string) { let r = this.rooms.get(code); if (!r) { r = new Room(code); this.rooms.set(code, r); } return r; }
  drop(code: string) { const r = this.rooms.get(code); if (r && r.size === 0) this.rooms.delete(code); }
  get count() { return this.rooms.size; }
}

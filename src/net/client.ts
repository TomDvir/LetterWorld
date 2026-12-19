import { cleanCode, type Player, type Welcome } from './protocol';
import { makePeerSocket } from './p2p';

export type NetStatus = 'off' | 'connecting' | 'online' | 'full' | 'error';

/** One connection to the online server (one room). */
export class NetClient {
  status: NetStatus = 'off';
  id = 0; host = 0; room = '';
  players = new Map<number, string>();
  onMessage: (m: any) => void = () => {};
  onStatus: () => void = () => {};
  private ws?: WebSocket;
  /** True when this connection is with a friend (no server): the host's browser is the server. */
  p2p = false;
  private opened = 0;

  get isHost() { return this.id !== 0 && this.id === this.host; }

  /** Try to join `room`. Resolves true when the server said welcome. */
  connect(base: string, room: string, name: string, timeoutMs = 5000): Promise<boolean> {
    this.close();
    const code = cleanCode(room) || 'PUB1';
    const stamp = ++this.opened;
    this.p2p = base.startsWith('p2p:');
    this.status = 'connecting'; this.onStatus();
    return new Promise<boolean>((resolve) => {
      let done = false;
      const finish = (ok: boolean, st: NetStatus) => { if (done) return; done = true; if (!ok) { this.status = st; try { ws.close(); } catch { /* */ } this.onStatus(); } resolve(ok); };
      let ws: WebSocket;
      try { ws = this.p2p ? (makePeerSocket(base === 'p2p:host' ? 'host' : 'join', code) as unknown as WebSocket) : new WebSocket(`${base.replace(/\/+$/, '')}/room/${code}`); } catch { this.status = 'error'; this.onStatus(); resolve(false); return; }
      this.ws = ws;
      const timer = setTimeout(() => finish(false, 'error'), timeoutMs);
      ws.onopen = () => ws.send(JSON.stringify({ t: 'hello', name }));
      ws.onerror = () => { clearTimeout(timer); finish(false, 'error'); };
      ws.onclose = () => {
        clearTimeout(timer);
        if (!done) { finish(false, 'full'); return; }
        if (stamp === this.opened && this.status === 'online') { this.status = 'error'; this.players.clear(); this.onStatus(); this.onMessage({ t: 'closed' }); }
      };
      ws.onmessage = (ev) => {
        let m: any; try { m = JSON.parse(String(ev.data)); } catch { return; }
        if (m.t === 'full') { clearTimeout(timer); finish(false, 'full'); return; }
        if (m.t === 'welcome') {
          const w = m as Welcome;
          this.id = w.id; this.host = w.host; this.room = w.room; this.players.clear();
          for (const p of w.players as Player[]) this.players.set(p.id, p.name);
          this.status = 'online'; clearTimeout(timer); this.onStatus(); finish(true, 'online');
        } else if (m.t === 'join') { this.players.set(m.id, m.name); this.onStatus(); }
        else if (m.t === 'leave') { this.players.delete(m.id); this.onStatus(); }
        else if (m.t === 'host') { this.host = m.id; this.onStatus(); }
        this.onMessage(m);
      };
    });
  }

  /** Join any room that has space: PUB1, PUB2, ... */
  async autoJoin(base: string, name: string): Promise<boolean> {
    for (let i = 1; i <= 25; i++) {
      if (await this.connect(base, 'PUB' + i, name)) return true;
      if (this.status === 'error') return false;       // the server is not there: do not try 25 times
    }
    return false;
  }

  send(m: object) { if (this.status === 'online' && this.ws?.readyState === 1) this.ws.send(JSON.stringify(m)); }

  close() {
    this.opened++;
    const ws = this.ws; this.ws = undefined;
    if (ws) { ws.onclose = null; ws.onerror = null; ws.onmessage = null; try { ws.close(); } catch { /* */ } }
    this.status = 'off'; this.id = 0; this.host = 0; this.room = ''; this.players.clear();
  }
}

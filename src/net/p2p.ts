import { Peer } from 'peerjs';
import { Room } from './room';

/** Playing with a friend with NO server of ours: one player's browser is the server (WebRTC, found through PeerJS's free public matchmaker).
 *  It looks like a WebSocket to the rest of the game, so chat, players, bosses and trading work the same. */
export interface SocketLike {
  readyState: number;
  onopen: (() => void) | null;
  onmessage: ((ev: { data: string }) => void) | null;
  onclose: (() => void) | null;
  onerror: (() => void) | null;
  send(s: string): void;
  close(): void;
}

const PREFIX = 'letterworld-';

function peerOptions(): Record<string, unknown> {
  try {
    const p = new URLSearchParams(location.search).get('peer');        // ?peer=localhost:9000 for tests with our own matchmaker
    if (p) { const [host, port] = p.split(':'); return { host, port: Number(port || 9000), path: '/', secure: false }; }
  } catch { /* default */ }
  return {};
}

export function makePeerSocket(mode: 'host' | 'join', code: string): SocketLike {
  const sock: SocketLike = { readyState: 0, onopen: null, onmessage: null, onclose: null, onerror: null, send: () => {}, close: () => {} };
  const fail = () => { if (sock.readyState !== 3) { sock.readyState = 3; sock.onerror?.(); } };
  let peer: Peer;
  try { peer = new Peer(mode === 'host' ? PREFIX + code : undefined as any, peerOptions() as any); } catch { setTimeout(fail, 0); return sock; }
  peer.on('error', () => fail());
  peer.on('disconnected', () => { try { peer.reconnect(); } catch { /* gone */ } });

  if (mode === 'host') {
    const room = new Room(code);
    peer.on('open', () => {
      // the host plays too: a private pipe straight into the room
      const id = room.connect((s) => setTimeout(() => sock.onmessage?.({ data: s }), 0));
      sock.send = (s) => room.message(id, s);
      sock.close = () => { sock.readyState = 3; room.close(id); try { peer.destroy(); } catch { /* */ } };
      sock.readyState = 1; sock.onopen?.();
    });
    peer.on('connection', (conn) => {
      conn.on('open', () => {
        const id = room.connect((s) => { try { conn.send(s); } catch { /* gone */ } });
        if (!id) { setTimeout(() => conn.close(), 200); return; }
        conn.on('data', (d) => room.message(id, String(d)));
        conn.on('close', () => room.close(id));
        conn.on('error', () => room.close(id));
      });
    });
  } else {
    peer.on('open', () => {
      const conn = peer.connect(PREFIX + code, { reliable: true });
      conn.on('open', () => {
        sock.send = (s) => { try { conn.send(s); } catch { /* gone */ } };
        sock.close = () => { sock.readyState = 3; try { conn.close(); peer.destroy(); } catch { /* */ } };
        sock.readyState = 1; sock.onopen?.();
      });
      conn.on('data', (d) => sock.onmessage?.({ data: String(d) }));
      conn.on('close', () => { if (sock.readyState !== 3) { sock.readyState = 3; sock.onclose?.(); } });
      conn.on('error', () => fail());
    });
  }
  return sock;
}

const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
/** A short friend code that is easy to say out loud: 4 letters. */
export const friendCode = () => Array.from({ length: 4 }, () => ABC[Math.floor(Math.random() * ABC.length)]).join('');

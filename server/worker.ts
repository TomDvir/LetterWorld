// The online server for Cloudflare Workers (free plan). Each room is one Durable Object.
// Players connect to wss://YOUR-WORKER.workers.dev/room/CODE
import { Room } from '../src/net/room';
import { cleanCode } from '../src/net/protocol';

interface Env { ROOMS: any }

export class GameRoom {
  private room: Room;
  private sockets = new Map<number, any>();
  constructor(_state: unknown, _env: Env) { this.room = new Room('?'); }
  async fetch(req: Request): Promise<Response> {
    if (req.headers.get('Upgrade') !== 'websocket') return new Response('Letter World room');
    const code = cleanCode(new URL(req.url).pathname.split('/')[2]) || 'PUB1';
    this.room.code = code;
    const pair = new (globalThis as any).WebSocketPair();
    const [client, server] = [pair[0], pair[1]];
    server.accept();
    const id = this.room.connect((s) => { try { server.send(s); } catch { /* gone */ } });
    if (!id) { server.close(1013, 'full'); return new Response(null, { status: 101, webSocket: client } as any); }
    this.sockets.set(id, server);
    server.addEventListener('message', (e: any) => this.room.message(id, typeof e.data === 'string' ? e.data : ''));
    const gone = () => { this.room.close(id); this.sockets.delete(id); };
    server.addEventListener('close', gone);
    server.addEventListener('error', gone);
    return new Response(null, { status: 101, webSocket: client } as any);
  }
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);
    const code = cleanCode(url.pathname.split('/')[2]);
    if (!url.pathname.startsWith('/room/') || !code) return new Response('Letter World server', { headers: { 'access-control-allow-origin': '*' } });
    return env.ROOMS.get(env.ROOMS.idFromName(code)).fetch(req);
  },
};

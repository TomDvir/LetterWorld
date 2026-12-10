// A small server for testing on your own computer:  npx tsx server/dev.ts   (port 8787)
// Players connect to ws://localhost:8787/room/CODE
import { WebSocketServer } from 'ws';
import { createServer } from 'node:http';
import { Rooms } from '../src/net/room';
import { cleanCode } from '../src/net/protocol';

const port = Number(process.env.PORT || 8787);
const rooms = new Rooms();
const http = createServer((_req, res) => { res.writeHead(200, { 'access-control-allow-origin': '*' }); res.end('Letter World server'); });
const wss = new WebSocketServer({ server: http });
wss.on('connection', (ws, req) => {
  const code = cleanCode(new URL(req.url ?? '/', 'http://x').pathname.split('/')[2]) || 'PUB1';
  const room = rooms.get(code);
  const id = room.connect((s) => { if (ws.readyState === 1) ws.send(s); });
  if (!id) { ws.close(); return; }
  ws.on('message', (d) => room.message(id, d.toString()));
  ws.on('close', () => { room.close(id); rooms.drop(code); });
});
http.listen(port, () => console.log('Letter World server on port ' + port));

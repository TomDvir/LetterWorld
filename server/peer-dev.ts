// A matchmaker for testing "play with a friend" on your own computer: npx tsx server/peer-dev.ts (port 9000)
import { PeerServer } from 'peer';
PeerServer({ port: Number(process.env.PORT || 9000), path: '/', host: '0.0.0.0' }, () => console.log('Peer matchmaker on port 9000'));

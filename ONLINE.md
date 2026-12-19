# Online play: how it works and how to switch it on

Letter World can be played with other people. Players join a **server** (up to 20 in one), see each other, chat, fight enemies together, and can fight each other outside safe places.

## What is built

- `src/net/room.ts`: the rules of one room (join, leave, host, chat speed limit, 20 players). It knows nothing about the game and only passes messages on.
- `server/worker.ts` + `server/wrangler.toml`: the same room as a **Cloudflare Worker** (free plan). One room = one Durable Object.
- `server/dev.ts`: the same room on your own computer (`npx tsx server/dev.ts`, port 8787) for testing.
- `src/net/online.ts`: the game side: connect, send my place 10 times a second, show other players, chat box, the "Online" box in the pause menu.
- `src/net/shared.ts`: shared enemies. The **host** (first player in the server) runs the world's animals; a player whose story starts a boss runs that boss. Everybody else sees the enemy and sends their hits to the one who runs it. Kills pay the players who hit the enemy.
- Your quests, coins, letters and saves stay **yours** (saved in your own browser). Only the world around you is shared.

## Switch it on (once, about 10 minutes)

1. Make a free account at https://dash.cloudflare.com (no card needed).
2. On your computer, in this project folder:
   ```bash
   cd server
   npx wrangler login
   npx wrangler deploy
   ```
3. Wrangler prints an address like `https://letterworld-online.YOURNAME.workers.dev`. Change `https` to `wss` and give it to the builder (or put it in `src/net/config.ts` as `DEFAULT_SERVER`), then build and push.

Until the server address is set, the game works exactly as before (you play alone) and the Online box says so.

## Playing

- Press Play: the game joins the first server with space (`PUB1`, `PUB2`, ...).
- Pause menu, **Online**: shows your server code. A friend types that code in the same box to join you.
- **Enter** opens chat (a CHAT button shows on phones).
- Try it by hand: `npx tsx server/dev.ts`, then open `http://localhost:4173/?server=ws://localhost:8787` in two windows (add `&room=ABC` to choose the code).

## Poki

Poki games may talk to their own server (a WebSocket). Build the game with the server address set, then upload the `docs/` folder as usual. Poki's review team will test the online part, so keep the server running.

## Honest limits

- The host runs the animals, so friends far from the host feel a short delay (a tenth of a second or so) when they hit things.
- If the host leaves, the next player takes over the animals; they pause for a moment.
- Nobody can check what a player's browser says (no anti-cheat). Hits are capped so a cheater cannot one-shot a friend.

## Where can the game and the server live? (not only Poki)

The game page and the online server are two different things.

- **The game page** is only files. It can live on GitHub Pages (as now), itch.io (upload a zip of `docs/` or run `npm run build` and zip the `docs` folder, set "This file will be played in the browser"), Poki (`npm run build:poki`, then upload `letterworld-poki.zip`), Netlify, and so on.
- **The server** needs a program that keeps running. GitHub Pages and itch.io cannot run it. Free choices: Cloudflare Workers (`server/worker.ts`, the easiest), or any small Node host (Render, Fly.io, Railway, a Raspberry Pi at home) running `npx tsx server/dev.ts`. Give the address as `wss://...` (the game page is https, so plain `ws://` is blocked by browsers).
- One server serves every place at once: players from GitHub, itch.io and Poki can meet in the same server if the game points at the same address.

## Playing together: one on VR, one on a computer (no Cloudflare needed)
1. Put the server on Render (free, you only click, no keys): render.com > New > Blueprint > choose the LetterWorld repository > Apply. It reads `render.yaml`. After a few minutes you get an address like `https://letterworld-server.onrender.com`.
2. Both players open the game with that address, written as `wss://`:
   `https://tomdvir.github.io/LetterWorld/?server=wss://letterworld-server.onrender.com`
   (Quest: type that link once in the Quest browser, pick your letter, then press Enter VR.)
3. Both are in the same server automatically and see each other. To make a private server, add `&room=MYCODE` to both links.
Free Render servers sleep after 15 minutes without players; the first connection can take about a minute.

## Easiest way to play together: a friend code (no server at all)
Pause menu > "Play with a friend (online)" > **Start a game for my friend**. You get a 4-letter code (and a link). Your friend opens the game, pauses, taps the same button, types the code and taps **Join my friend** (or just opens the link). One player's browser acts as the server, found through PeerJS's free public matchmaker, so there is nothing to set up. Works for VR + computer: the VR player can start the game (the code shows on the left wrist), the computer player types it. If the person who started leaves, the game ends for everybody. Limits: needs the internet to reach `0.peerjs.com`; a few strict school or company networks block this kind of connection (then use the server way above). Not tested over the real internet from here, only on one computer with a test matchmaker.

#!/usr/bin/env bun
/**
 * solidUI Realtime WebSocket Relay — minimal Bun WebSocket server (zero deps).
 *
 * `createRealtimeConnection({ url })` in `src/reactive/createRealtime.ts` already
 * speaks this exact wire protocol (JSON `RealtimeTransportMessage` envelopes).
 * This server does two things, nothing more:
 *
 *   1. Rebroadcasts every message it receives to every OTHER connected client
 *      (the sender already applies its own message optimistically client-side).
 *   2. Pushes a `{ type: "room", topic: "presence:count", payload: { count } }`
 *      message to every client whenever a client connects or disconnects, so
 *      `createLiveOnlineCount()` can show a real, live cross-visitor count —
 *      not just a simulated/local one.
 *
 * Deploy this as its own long-running process (Railway, Fly.io, Render — NOT
 * Vercel serverless functions, which can't hold persistent WebSocket
 * connections). Then set `VITE_REALTIME_WS_URL=wss://your-deployed-host` in
 * your frontend's environment and redeploy; `createRealtimeConnection()` picks
 * it up automatically and falls back to `BroadcastChannel` if it's unset.
 *
 * Run locally:   bun realtime-server/server.mjs
 * Run on a host: PORT=8080 bun realtime-server/server.mjs
 */

const PORT = Number(process.env.PORT ?? 8787);

/** @type {Set<import("bun").ServerWebSocket<unknown>>} */
const clients = new Set();

function broadcastCount() {
  const envelope = JSON.stringify({
    type: "room",
    topic: "presence:count",
    seq: Date.now(),
    senderId: "server",
    ts: Date.now(),
    payload: { count: clients.size },
  });
  for (const ws of clients) {
    ws.send(envelope);
  }
}

const server = Bun.serve({
  port: PORT,
  fetch(req, srv) {
    if (srv.upgrade(req)) return;
    return new Response("solidUI realtime relay — connect via WebSocket (wss://).", {
      headers: { "content-type": "text/plain" },
    });
  },
  websocket: {
    open(ws) {
      clients.add(ws);
      broadcastCount();
    },
    message(ws, message) {
      // Dumb relay: rebroadcast verbatim to everyone else. Topic-based
      // filtering already happens client-side in each createLiveX() primitive,
      // so the server doesn't need to understand rooms/topics at all.
      for (const peer of clients) {
        if (peer !== ws) peer.send(message);
      }
    },
    close(ws) {
      clients.delete(ws);
      broadcastCount();
    },
  },
});

console.log(`solidUI realtime relay listening on :${server.port}`);

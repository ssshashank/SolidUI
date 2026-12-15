---
name: solidui-realtime
description: Build zero-boilerplate WebSocket RPCs, reactive live streams, collaborative rooms, distributed locks, leader election, and chunked binary uploads in solidUI using Solid 2.0 createRealtime primitives. Use when implementing real-time sync, live presence/cursors, multi-tab BroadcastChannel sync, or streaming binary transfers.
---

# solidUI Realtime (Solid 2.0)

## Overview

solidUI Realtime provides zero-boilerplate WebSocket RPCs, reactive live streams, collaborative rooms, cluster coordination, and chunked binary transfers via fine-grained Solid 2.0 primitives in `src/reactive/createRealtime.ts`, with automatic `WebSocket` + `BroadcastChannel` multi-tab fallback and gap-free SSR initial state handoff.

## Primitives Reference

### 1. Streams & RPC

| Primitive | Signature | Responsibility |
| --- | --- | --- |
| `createRealtimeConnection()` | `(opts?: RealtimeConnectionOptions)` | Persistent WebSocket transport with `BroadcastChannel` fallback, latency tracking, and reconnect backoff |
| `createLiveStream()` | `<T>(topic, initialValue, opts?)` | Reactive signal with monotonic `seq`, bounded replay buffer, `map()`, and `replaySince(seq)` |
| `createLiveRpc()` | `<TArgs, TRes>(name, handler)` | Typed async RPC with `pending()`, `error()`, `lastResult()`, and `idempotencyKey` deduplication |
| `createLiveBus()` | `(connection?)` | Sharded multi-channel Pub/Sub event bus (`publish(channel, payload)`) |
| `createLiveOptimistic()` | `<T>(initial)` | Instant optimistic state updates with automatic rollback on rejection |
| `createLiveOfflineQueue()` | `()` | Buffers mutations while offline (`online() === false`) and auto-flushes FIFO on reconnect |
| `createLiveBinary()` | `(channel, chunkSize?)` | Chunked `ArrayBuffer` transfer with reactive `progress()` (`0–100`) and `lastBytes()` |
| `createLiveDedupUpload()` | `()` | Content-addressed SHA-256 uploads short-circuiting duplicates with `0 B` stored |

### 2. Collaboration & Presence

| Primitive | Signature | Responsibility |
| --- | --- | --- |
| `createLiveRoom()` | `(roomId, self, connection?)` | Bundled member presence, live pointer cursors (`updateCursor`), and room chat (`sendMessage`) |
| `createLiveSignal()` | `<T>(selfUserId, connection?)` | Point-to-point targeted signaling (`signal(userId, event, data)`) with reactive `inbox()` |
| `createLiveBoard()` | `(boardId, connection?)` | Multiplayer spatial sticky-note board synced across open tabs |
| `createLiveLobby()` | `(selfName)` | Room browser with deterministic host ownership and short share codes (`K7X-9M2`) |
| `createLiveTyping()` | `(selfName, expiryMs?, connection?)` | Ephemeral typing indicator with automatic inactivity expiry |
| `createOnlinePresence()` | `(channelName?, connection?)` | Live "N online" counter. Real cross-visitor count via `connection` (if its `transportMode()` is `"websocket"`); otherwise a same-device `BroadcastChannel` heartbeat fallback |
| `createLiveOnlineCount()` | `(connection?)` | Real, server-pushed connected-client count from `realtime-server/server.mjs` — the backing primitive `createOnlinePresence` delegates to over a real WebSocket |

### 3. Cluster, Guards & Observability

| Primitive | Signature | Responsibility |
| --- | --- | --- |
| `createLiveLeader()` | `(nodeId, leaseMs?, connection?)` | Distributed leader election with monotonic `term()` and heartbeat lease TTL |
| `createLiveCron()` | `(jobName, intervalMs?, isLeader?)` | Periodic background job guarded by `isLeader()` |
| `createLiveLock()` | `(resourceId, defaultTtlMs?, connection?)` | Advisory mutex lease (`acquire`, `release`, TTL expiry) |
| `createLiveRateLimiter()` | `(capacity?, refillIntervalMs?)` | Token-bucket burst protection with automatic token refill and `blockedCount()` |
| `createLiveFlags()` | `(connection?)` | Multi-tab synced live feature flag toggles |
| `formatPrometheusMetrics()` | `(snapshot)` | OpenMetrics / Prometheus text-exposition formatter for socket, stream, latency, and rate-limit gauges |

### 4. Lifecycle & Context Handlers

| Primitive | Signature | Responsibility |
| --- | --- | --- |
| `createRealtimeHook()` | `(opts?: RealtimeHookOptions)` | Connection `upgrade()` auth gate + `open`/`close` session lifecycle tracking |
| `createLiveHandler()` | `(conn, getSession, fn)` | Context-aware handler providing `ctx.session`, `ctx.publish(topic, event, data)`, and `ctx.skip()` |

---

## Usage Examples

### Connection, Stream & Idempotent RPC

```tsx
import {
  createRealtimeConnection,
  createLiveStream,
  createLiveRpc,
} from "../reactive/createRealtime";

export function ClusterPanel() {
  const conn = createRealtimeConnection({ channelName: "ops" });
  const tasks = createLiveStream("cluster:tasks", 42, { connection: conn, replayLimit: 20 });
  const doubled = tasks.map((n) => n * 2);

  const deployRpc = createLiveRpc("deployEdge", async (args: { region: string }) => {
    tasks.patch((n) => n + 1);
    return { ok: true, region: args.region };
  });

  return (
    <div>
      <span>{conn.status()} · seq #{tasks.seq()} · 2x={doubled()}</span>
      <button
        type="button"
        disabled={deployRpc.pending()}
        onClick={() => void deployRpc.call({ region: "iad-1" }, { idempotencyKey: "deploy-101" })}
      >
        Deploy
      </button>
    </div>
  );
}
```

### Auth Upgrade Gate & Context Handler (`ctx.publish` / `ctx.skip`)

```tsx
import {
  createRealtimeConnection,
  createRealtimeHook,
  createLiveHandler,
} from "../reactive/createRealtime";

const conn = createRealtimeConnection({ channelName: "secure-ops" });
const hook = createRealtimeHook({
  upgrade: ({ sessionId, role }) =>
    !sessionId || role === "guest"
      ? false
      : { id: `ws_${sessionId}`, role: role ?? "member", authenticated: true },
});

const publishCounter = createLiveHandler(conn, hook.session, (ctx, delta: number) => {
  if (!ctx.session?.authenticated) ctx.skip();
  ctx.publish("counter", "updated", { delta, by: ctx.session.role });
  return delta;
});
```

### Collaborative Room, Cursors & Presence

```tsx
import { For } from "solid-js";
import { createLiveRoom, createOnlinePresence } from "../reactive/createRealtime";

export function CollabCanvas() {
  const { onlineCount } = createOnlinePresence();
  const room = createLiveRoom("design-ops", { name: "You", color: "#10b981" });

  return (
    <div
      onPointerMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        room.updateCursor(
          Math.round(((e.clientX - rect.left) / rect.width) * 100),
          Math.round(((e.clientY - rect.top) / rect.height) * 100)
        );
      }}
    >
      <span>{onlineCount()} online</span>
      <For each={room.members()}>
        {(m) => <span style={{ left: `${m.x}%`, top: `${m.y}%` }}>{m.name}</span>}
      </For>
    </div>
  );
}
```

### Leader Election, Cron & Distributed Lock

```tsx
import { createLiveLeader, createLiveCron, createLiveLock } from "../reactive/createRealtime";

const leader = createLiveLeader("node-a", 5000);
const cron = createLiveCron("cleanup-sessions", 2500, leader.isLeader);
const lock = createLiveLock("deploy-pipeline", 4500);

if (lock.acquire("node-a")) {
  // Exclusive critical section
  lock.release("node-a");
}
```

---

## Real Cross-Visitor Presence (Beyond BroadcastChannel)

`BroadcastChannel` only syncs tabs on the **same device** — it cannot show real visitors-across-the-internet presence on a deployed static site (e.g. Vercel), because there's no shared channel between two different browser processes. `createOnlinePresence()`'s heartbeat fallback and `createLiveRoom()`'s member list are both honest about this: fine for local dev/demo, not a real multiplayer counter in production.

To get a **genuine** cross-visitor count:

1. **`realtime-server/server.mjs`** — a ~60-line, zero-dependency Bun WebSocket relay. It does exactly two things: (a) rebroadcasts every received message verbatim to every other connected client (topic-based filtering already happens client-side in each `createLiveX()` primitive, so the server doesn't need to understand rooms/topics at all), and (b) pushes a `{ type: "room", topic: "presence:count", payload: { count } }` message to all clients on every connect/disconnect.
2. **Deploy it as its own long-running process** — Railway, Fly.io, or Render. **Not** Vercel serverless/edge functions: those are stateless and can't hold a persistent `WebSocket` connection across requests the way a real presence counter needs.
3. **Wire the URL**: pass `url: import.meta.env.VITE_REALTIME_WS_URL` into any `createRealtimeConnection()` call (see `src/inspector/DocsTopbar.tsx` and `src/inspector/RealtimeLab.tsx` for the exact pattern). Leave the env var unset and everything behaves exactly as before — `transportMode()` reports `"broadcast-channel"` and local-only fallbacks keep working, zero regression.
4. **`createLiveOnlineCount(connection)`** reads the server-pushed `presence:count` messages into a `count()` signal. `createOnlinePresence(channelName, connection)` automatically delegates to it whenever `connection.transportMode() === "websocket"`, so existing call sites don't need to change their return-value shape (`{ onlineCount, tabId }`) to benefit.
5. Run the relay locally with `bun run realtime-server` (defaults to port `8787`, override via `PORT`).

This is the same shape svelte-realtime.dev's own "online now" counter uses (a real `uWebSockets.js`-class persistent socket server) — Bun's native WebSocket server is built on the same `uSockets` foundation, so `realtime-server/server.mjs` is the equivalent for a Bun-based stack, just without the Redis/Postgres fan-out layer (not needed until you're running more than one relay instance).

---

## Solid 2.0 & SSR Rules

1. **Gap-Free SSR Handoff**: All primitives initialize with deterministic server-safe defaults (`isServer` guards) and bind `WebSocket` / `BroadcastChannel` / `setInterval` inside `onSettled()` with automatic cleanup.
2. **Multi-Tab Sync Without a Server**: When `url` is omitted in `createRealtimeConnection()`, `BroadcastChannel` automatically synchronizes streams, boards, flags, locks, and presence across all open browser tabs.
3. **Interactive Explorer**: Browse all 20 primitives with live previews, API signatures, and copyable snippets at `/realtime` (`/realtime/:slug`).

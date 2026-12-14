export type RealtimeCategory =
  | "Streams & RPC"
  | "Collaboration"
  | "Cluster & Guards"
  | "Lifecycle";

export interface RealtimeEntry {
  slug: string;
  name: string;
  primitive: string;
  category: RealtimeCategory;
  summary: string;
  description: string;
  apiSignature: string;
  howItWorks: string[];
  useCases: string[];
  code: string;
  sourcePath: string;
}

export const REALTIME_PRIMITIVES: RealtimeEntry[] = [
  {
    slug: "live-stream",
    name: "Live Reactive Stream",
    primitive: "createLiveStream",
    category: "Streams & RPC",
    summary: "Reactive signal with monotonic sequence numbers and a delta replay buffer.",
    description:
      "Exposes server or multi-tab channel state as a fine-grained Solid 2.0 signal. Supports gap-free initial state handoff, monotonic sequence tracking, derived projections via stream.map(), and catch-up replay via stream.replaySince().",
    apiSignature:
      "createLiveStream<T>(topic: string, initialValue: T, options?: { connection?: RealtimeConnection; replayLimit?: number })",
    howItWorks: [
      "Initializes with an SSR-safe value and sequence number 0 so there is zero loading flicker on first paint.",
      "Every publish() or patch() increments the monotonic seq counter and broadcasts the delta over WebSocket or BroadcastChannel.",
      "Maintains a bounded replay buffer so reconnecting clients can call replaySince(lastSeq) to catch up missed updates.",
      "Use stream.map(fn) to create derived read-only accessors without duplicating subscriptions.",
    ],
    useCases: [
      "Live orderbooks, task counters, and deployment progress feeds",
      "Gap-free SSR hydration handed off to live WebSocket updates",
      "Multi-tab synchronized application state",
    ],
    code: `const conn = createRealtimeConnection({ channelName: "ops" });
const tasks = createLiveStream("cluster:tasks", 42, { connection: conn });
const doubled = tasks.map((n) => n * 2);

tasks.patch((n) => n + 1);
const missed = tasks.replaySince(0);`,
    sourcePath: "src/reactive/createRealtime.ts",
  },
  {
    slug: "live-rpc",
    name: "Typed WebSocket RPC",
    primitive: "createLiveRpc",
    category: "Streams & RPC",
    summary: "Invoke async actions with in-flight pending state and idempotency deduplication.",
    description:
      "Wraps asynchronous WebSocket or local transport calls with reactive pending(), error(), and lastResult() accessors, plus built-in idempotency-key caching to prevent duplicate mutations during retry storms.",
    apiSignature:
      "createLiveRpc<TArgs, TRes>(name: string, handler: (args: TArgs) => Promise<TRes> | TRes)",
    howItWorks: [
      "Sets pending(true) and clears prior error() before invoking the handler.",
      "When opts.idempotencyKey is provided, repeated calls with the same key return the cached result immediately.",
      "Exposes lastResult() and error() as Solid signals for declarative UI feedback.",
    ],
    useCases: [
      "Payment, deployment, or mutation triggers that must remain idempotent",
      "Low-latency RPC calls over an already-open WebSocket connection",
      "Form/action buttons with automatic loading and error states",
    ],
    code: `const deployRpc = createLiveRpc("deployEdge", async (args: { region: string }) => {
  return { ok: true, region: args.region };
});

await deployRpc.call({ region: "iad-edge-1" }, { idempotencyKey: "op-101" });`,
    sourcePath: "src/reactive/createRealtime.ts",
  },
  {
    slug: "live-room",
    name: "Collaborative Room",
    primitive: "createLiveRoom",
    category: "Collaboration",
    summary: "Bundled member presence, live pointer cursors, and room chat.",
    description:
      "Combines presence tracking, high-frequency cursor coordinates, and scoped room messages into a single composable primitive that syncs across browser tabs or WebSocket peers.",
    apiSignature:
      "createLiveRoom(roomId: string, self: { name: string; color?: string }, connection?: RealtimeConnection)",
    howItWorks: [
      "Registers the local user in members() alongside remote peers.",
      "updateCursor(x, y) updates local state immediately and emits cursor coordinates to peers on the same roomId.",
      "sendMessage(text) appends to the bounded messages() feed and broadcasts to all room participants.",
    ],
    useCases: [
      "Multiplayer whiteboards, design canvases, and document cursors",
      "Team presence indicators ('3 viewing now')",
      "Scoped inline chat rooms attached to a workspace or ticket",
    ],
    code: `const room = createLiveRoom("design-ops", { name: "You", color: "#10b981" }, conn);

room.updateCursor(42, 68);
room.sendMessage("Ready for review!");`,
    sourcePath: "src/reactive/createRealtime.ts",
  },
  {
    slug: "live-binary",
    name: "Binary & Chunked Upload",
    primitive: "createLiveBinary",
    category: "Streams & RPC",
    summary: "Stream ArrayBuffer payloads in chunks with reactive progress tracking.",
    description:
      "Splits raw ArrayBuffer payloads into fixed-size frames and tracks transfer completion via progress(), transferring(), and lastBytes() signals.",
    apiSignature: "createLiveBinary(channel: string, chunkSize?: number)",
    howItWorks: [
      "Calculates total chunk count from buffer.byteLength / chunkSize.",
      "Streams frames sequentially while updating progress() from 0 to 100.",
      "Resets transferring() to false and records lastBytes() on completion.",
    ],
    useCases: [
      "Uploading model weights, audio/image blobs, or Wasm binaries over WebSocket",
      "Progress-tracked file transfers without multipart HTTP overhead",
    ],
    code: `const binary = createLiveBinary("model-weights", 16 * 1024);
await binary.sendBuffer(new Uint8Array(128 * 1024).buffer);`,
    sourcePath: "src/reactive/createRealtime.ts",
  },
  {
    slug: "live-signal",
    name: "Point-to-Point Direct Signal",
    primitive: "createLiveSignal",
    category: "Collaboration",
    summary: "Send targeted peer/user events without broadcasting to the whole room.",
    description:
      "Delivers user-scoped notifications and control events (such as schema updates, WebRTC offers, or direct pings) directly to a target userId inbox.",
    apiSignature: "createLiveSignal<T>(selfUserId: string, connection?: RealtimeConnection)",
    howItWorks: [
      "Subscribes exclusively to the signal:<selfUserId> topic on the active connection.",
      "signal(targetUserId, event, data) delivers a typed DirectSignalEvent directly to that recipient.",
      "Stores recent events in inbox() for immediate reactive rendering.",
    ],
    useCases: [
      "Direct user notifications and toast triggers",
      "WebRTC SDP/ICE signaling handshakes",
      "Targeted cache invalidation prompts",
    ],
    code: `const direct = createLiveSignal<{ note: string }>(conn.clientId, conn);
direct.signal(conn.clientId, "peer:ping", { note: "Sync schema v2" });`,
    sourcePath: "src/reactive/createRealtime.ts",
  },
  {
    slug: "live-leader",
    name: "Leader Election & Lease",
    primitive: "createLiveLeader",
    category: "Cluster & Guards",
    summary: "Coordinate single-writer tasks across tabs or workers using heartbeat leases.",
    description:
      "Elects a single active leader with monotonic election terms and automatic TTL lease countdown so only one tab or worker executes background syncs or cron tasks.",
    apiSignature: "createLiveLeader(nodeId: string, leaseMs?: number, connection?: RealtimeConnection)",
    howItWorks: [
      "Tracks leaderId(), isLeader(), term(), and leaseLeftMs() reactively.",
      "claimLeadership(candidateId) increments the election term and broadcasts the new leader across tabs/nodes.",
      "Monitors lease TTL intervals so failover is deterministic.",
    ],
    useCases: [
      "Single-tab WebSocket/IndexedDB synchronization",
      "Distributed cron or background worker coordination",
      "Primary/standby failover demos",
    ],
    code: `const leader = createLiveLeader(conn.clientId, 5000, conn);
leader.claimLeadership(conn.clientId);`,
    sourcePath: "src/reactive/createRealtime.ts",
  },
  {
    slug: "live-rate-limiter",
    name: "Token-Bucket Rate Limiter",
    primitive: "createLiveRateLimiter",
    category: "Cluster & Guards",
    summary: "Protect WebSocket RPCs from burst floods with automatic token refill.",
    description:
      "Implements a reactive token bucket that caps burst invocations, counts blocked requests, and refills tokens at a steady interval.",
    apiSignature: "createLiveRateLimiter(capacity?: number, refillIntervalMs?: number)",
    howItWorks: [
      "Initializes tokens() to capacity and schedules an interval to replenish 1 token per refillIntervalMs.",
      "tryConsume() atomically decrements tokens() and returns true, or increments blockedCount() and returns false when empty.",
    ],
    useCases: [
      "Preventing double-clicks or client-side RPC spam",
      "Rate-limiting cursor/typing/telemetry broadcasts",
    ],
    code: `const limiter = createLiveRateLimiter(5, 1400);
if (limiter.tryConsume()) {
  await rpc.call(payload);
}`,
    sourcePath: "src/reactive/createRealtime.ts",
  },
  {
    slug: "live-lock",
    name: "Distributed Lock & Delta Replay",
    primitive: "createLiveLock",
    category: "Cluster & Guards",
    summary: "Advisory mutex lease (acquire/release) paired with stream projections.",
    description:
      "Provides a TTL-backed advisory lock so multiple clients or tabs cannot mutate a shared resource simultaneously, with automatic expiry if a holder disconnects.",
    apiSignature: "createLiveLock(resourceId: string, defaultTtlMs?: number, connection?: RealtimeConnection)",
    howItWorks: [
      "acquire(owner, ttlMs) grants the lock only if unlocked or already held by owner.",
      "Counts down ttlLeftMs() and automatically releases the lock when the lease expires.",
      "Broadcasts lock state changes over the connection so all peers stay in sync.",
    ],
    useCases: [
      "Preventing concurrent edits on a shared record or pipeline",
      "Coordinating exclusive deployment or migration steps",
    ],
    code: `const lock = createLiveLock("deploy-pipeline", 4500, conn);
lock.acquire(conn.clientId);
lock.release();`,
    sourcePath: "src/reactive/createRealtime.ts",
  },
  {
    slug: "prometheus-metrics",
    name: "Prometheus Metrics Exposition",
    primitive: "formatPrometheusMetrics",
    category: "Cluster & Guards",
    summary: "Zero-overhead OpenMetrics / Prometheus text-exposition formatter.",
    description:
      "Formats live socket, stream sequence, latency, and rate-limiter counters into standard Prometheus gauge/counter text blocks ready for /metrics scraping.",
    apiSignature:
      "formatPrometheusMetrics(snapshot: { connected: number; seq: number; latencyMs: number; rateLimited: number })",
    howItWorks: [
      "Outputs # HELP and # TYPE metadata headers followed by current metric values.",
      "Reactively recomputes whenever connection status, stream sequence, or rate-limit counts change.",
    ],
    useCases: [
      "Exposing /metrics endpoints for Grafana & Prometheus",
      "Live observability panels inside admin dashboards",
    ],
    code: `const text = formatPrometheusMetrics({
  connected: conn.status() === "connected" ? 1 : 0,
  seq: stream.seq(),
  latencyMs: conn.latencyMs(),
  rateLimited: limiter.blockedCount(),
});`,
    sourcePath: "src/reactive/createRealtime.ts",
  },
  {
    slug: "realtime-hook",
    name: "Upgrade Auth Gate & Lifecycle",
    primitive: "createRealtimeHook",
    category: "Lifecycle",
    summary: "Authenticate WebSocket upgrades and track open/close session lifecycle.",
    description:
      "Mirrors server WebSocket upgrade hooks: validates session/role credentials before accepting a connection, attaches session metadata, and fires onOpen/onClose lifecycle callbacks.",
    apiSignature:
      "createRealtimeHook(options?: { upgrade?: (req) => RealtimeSession | false; onOpen?: (s) => void; onClose?: (s) => void })",
    howItWorks: [
      "attemptUpgrade(req) runs your upgrade() guard; returning false rejects with a 401 reason.",
      "Accepted sessions populate session() and trigger onOpen(session).",
      "closeSession() invokes onClose(session) and clears the active session.",
    ],
    useCases: [
      "Cookie or JWT validation during WebSocket handshake",
      "Role-based connection gating (admin/member/guest)",
    ],
    code: `const hook = createRealtimeHook({
  upgrade: ({ sessionId, role }) =>
    !sessionId || role === "guest" ? false : { id: \`ws_\${sessionId}\`, role, authenticated: true },
});`,
    sourcePath: "src/reactive/createRealtime.ts",
  },
  {
    slug: "live-handler",
    name: "Context Handler (ctx.publish & ctx.skip)",
    primitive: "createLiveHandler",
    category: "Lifecycle",
    summary: "Gate broadcasts with ctx.skip() or emit topic updates with ctx.publish().",
    description:
      "Wraps live handlers with a structured context object containing session metadata, ctx.publish(topic, event, data) for broadcasting, and ctx.skip() for clean early filtering.",
    apiSignature:
      "createLiveHandler<TArgs, TRes>(connection, getSession, (ctx: LiveContext, args: TArgs) => TRes)",
    howItWorks: [
      "Injects a fresh LiveContext with the current session and publish/skip helpers on every invoke().",
      "Calling ctx.skip() aborts execution cleanly via a sentinel without throwing an unhandled error.",
      "Calling ctx.publish() emits the event onto the realtime transport and records it in publishedLog().",
    ],
    useCases: [
      "Authorization or validation gates inside live RPCs",
      "Conditional topic broadcasting after database/state updates",
    ],
    code: `const handler = createLiveHandler(conn, hook.session, (ctx, delta: number) => {
  if (!allowBroadcast()) ctx.skip();
  ctx.publish("counter", "updated", { delta });
});`,
    sourcePath: "src/reactive/createRealtime.ts",
  },
  {
    slug: "live-cron",
    name: "Leader-Coordinated Cron",
    primitive: "createLiveCron",
    category: "Cluster & Guards",
    summary: "Periodic background job that executes only on the elected leader node.",
    description:
      "Pairs leader election with a reactive interval timer so scheduled cleanup, metrics aggregation, or cache warming runs on exactly one node without duplicate work.",
    apiSignature: "createLiveCron(jobName: string, intervalMs?: number, isLeader?: () => boolean)",
    howItWorks: [
      "Checks isLeader() before every scheduled execution tick.",
      "Increments runs() and updates lastRunAt() reactively when active.",
      "Can be paused or resumed via setActive(boolean) at runtime.",
    ],
    useCases: [
      "Single-leader database/cache compaction",
      "Periodic telemetry flush across a multi-tab or multi-node fleet",
    ],
    code: `const cron = createLiveCron("cleanup-stale-sessions", 2500, leader.isLeader);
cron.setActive(true);`,
    sourcePath: "src/reactive/createRealtime.ts",
  },
  {
    slug: "live-bus",
    name: "Sharded Pub/Sub Bus",
    primitive: "createLiveBus",
    category: "Streams & RPC",
    summary: "Multi-channel publish/subscribe event bus across tabs and WebSocket nodes.",
    description:
      "Provides lightweight topic-routed pub/sub over the shared realtime connection for decoupled microservices, notifications, and cross-module eventing.",
    apiSignature: "createLiveBus(connection?: RealtimeConnection)",
    howItWorks: [
      "publish(channel, payload) emits onto bus:<channel> over the active transport.",
      "Incoming events from peers are appended to the reactive events() feed.",
    ],
    useCases: [
      "Cross-component and multi-tab event broadcasting",
      "Sharded notification channels (orders, billing, alerts)",
    ],
    code: `const bus = createLiveBus(conn);
bus.publish("orders", "order.paid #842");`,
    sourcePath: "src/reactive/createRealtime.ts",
  },
  {
    slug: "live-optimistic",
    name: "Optimistic State & Rollback",
    primitive: "createLiveOptimistic",
    category: "Streams & RPC",
    summary: "Instant UI updates with automatic rollback if the server rejects the mutation.",
    description:
      "Applies optimistic mutations immediately to optimistic() while tracking pending/committed/rolled-back status and reverting to committed() on failure.",
    apiSignature: "createLiveOptimistic<T>(initial: T)",
    howItWorks: [
      "Immediately updates optimistic() so the UI responds in 0ms.",
      "Awaits server acknowledgement; commits on success or rolls back to committed() on error.",
    ],
    useCases: [
      "Instant like/bookmark/status toggles over WebSocket",
      "Collaborative task board drag-and-drop updates",
    ],
    code: `const state = createLiveOptimistic("Draft");
await state.mutate("Published", false);`,
    sourcePath: "src/reactive/createRealtime.ts",
  },
  {
    slug: "live-typing",
    name: "Live Typing Indicator",
    primitive: "createLiveTyping",
    category: "Collaboration",
    summary: "Ephemeral typing/activity indicator with automatic inactivity expiry.",
    description:
      "Broadcasts ephemeral typing activity to peers and clears the indicator automatically after a configurable idle timeout.",
    apiSignature: "createLiveTyping(selfName: string, expiryMs?: number, connection?: RealtimeConnection)",
    howItWorks: [
      "notifyTyping() adds selfName to typingUsers() and emits an ephemeral __typing__ event.",
      "Resets an internal expiry timer so typingUsers() clears automatically when input stops.",
    ],
    useCases: [
      "Chat and comment box 'User is typing...' indicators",
      "Live form-field editing locks and activity badges",
    ],
    code: `const typing = createLiveTyping("You", 1800, conn);
<input onInput={() => typing.notifyTyping()} />`,
    sourcePath: "src/reactive/createRealtime.ts",
  },
  {
    slug: "live-board",
    name: "Shared Sticky-Note Board",
    primitive: "createLiveBoard",
    category: "Collaboration",
    summary: "Multiplayer sticky-note canvas synced live across open browser tabs.",
    description:
      "Maintains a shared array of positioned sticky notes that any participant can add or remove, broadcasting updates immediately across tabs or WebSocket peers.",
    apiSignature: "createLiveBoard(boardId: string, connection?: RealtimeConnection)",
    howItWorks: [
      "Holds reactive notes() state initialized with starter board items.",
      "addNote() and removeNote() broadcast the updated board snapshot over the connection.",
    ],
    useCases: [
      "Multiplayer brainstorming boards and retros",
      "Real-time spatial annotation canvases",
    ],
    code: `const board = createLiveBoard("sprint-retro", conn);
board.addNote("Ship Solid Realtime", "#10b981");`,
    sourcePath: "src/reactive/createRealtime.ts",
  },
  {
    slug: "live-lobby",
    name: "Multiplayer Lobby & Share Codes",
    primitive: "createLiveLobby",
    category: "Collaboration",
    summary: "Dynamic room browser with deterministic host ownership and short share codes.",
    description:
      "Manages active multiplayer rooms with generated share codes (e.g. K7X-9M2), host ownership metadata, and instant join-by-code support.",
    apiSignature: "createLiveLobby(selfName: string)",
    howItWorks: [
      "createRoom(name) generates a unique XXX-XXX share code and assigns selfName as owner.",
      "joinByCode(code) looks up matching rooms case-insensitively and increments player count.",
    ],
    useCases: [
      "Multiplayer game lobbies and pair-programming sessions",
      "Invite-only collaboration rooms with shareable codes",
    ],
    code: `const lobby = createLiveLobby("You");
const room = lobby.createRoom("Design Sync");
lobby.joinByCode(room.code);`,
    sourcePath: "src/reactive/createRealtime.ts",
  },
  {
    slug: "live-offline-queue",
    name: "Offline Action Queue",
    primitive: "createLiveOfflineQueue",
    category: "Streams & RPC",
    summary: "Buffer mutations while offline and auto-flush in order on reconnect.",
    description:
      "Queues user actions locally whenever the transport goes offline and automatically drains them in FIFO order the moment connectivity is restored.",
    apiSignature: "createLiveOfflineQueue()",
    howItWorks: [
      "enqueue(action) dispatches immediately when online() is true, or appends to queued() when offline.",
      "setOnlineStatus(true) flushes every buffered item in order and clears the queue.",
    ],
    useCases: [
      "Mobile/PWA apps with flaky connectivity",
      "Local-first collaborative editors and field-ops forms",
    ],
    code: `const queue = createLiveOfflineQueue();
queue.setOnlineStatus(false);
queue.enqueue("save-draft");
queue.setOnlineStatus(true); // auto-flushes`,
    sourcePath: "src/reactive/createRealtime.ts",
  },
  {
    slug: "live-dedup-upload",
    name: "SHA-256 Dedup Upload",
    primitive: "createLiveDedupUpload",
    category: "Streams & RPC",
    summary: "Content-addressed SHA-256 uploads that store 0 bytes on duplicate payloads.",
    description:
      "Hashes payloads using Web Crypto SHA-256 before storage so identical re-uploads short-circuit immediately with zero redundant bytes written.",
    apiSignature: "createLiveDedupUpload()",
    howItWorks: [
      "Computes a SHA-256 digest of the payload via crypto.subtle.digest().",
      "Checks seenHashes; duplicate payloads return deduped: true and bytesStored: 0.",
    ],
    useCases: [
      "Content-addressed asset/attachment uploads",
      "Idempotent binary sync pipelines",
    ],
    code: `const dedup = createLiveDedupUpload();
await dedup.uploadText("config.json", '{"v":2}');`,
    sourcePath: "src/reactive/createRealtime.ts",
  },
  {
    slug: "live-flags",
    name: "Live Feature Flags",
    primitive: "createLiveFlags",
    category: "Cluster & Guards",
    summary: "Instant multi-tab feature flag toggles without page reloads.",
    description:
      "Propagates boolean feature flag changes across all connected tabs and clients in real time for instant rollouts and kill-switches.",
    apiSignature: "createLiveFlags(connection?: RealtimeConnection)",
    howItWorks: [
      "Stores reactive flags() map keyed by flag name.",
      "toggle(key) updates local state and broadcasts the flag map over the realtime connection.",
    ],
    useCases: [
      "Ops kill-switches and progressive rollouts",
      "Multi-tenant workspace capability toggles",
    ],
    code: `const flags = createLiveFlags(conn);
flags.toggle("ai-copilot");`,
    sourcePath: "src/reactive/createRealtime.ts",
  },
];

export function findRealtimeBySlug(slug: string): RealtimeEntry | undefined {
  return REALTIME_PRIMITIVES.find((p) => p.slug === slug);
}

export function getAdjacentRealtime(slug: string): {
  prev?: RealtimeEntry;
  next?: RealtimeEntry;
} {
  const idx = REALTIME_PRIMITIVES.findIndex((p) => p.slug === slug);
  if (idx === -1) return {};
  return {
    prev: idx > 0 ? REALTIME_PRIMITIVES[idx - 1] : undefined,
    next: idx < REALTIME_PRIMITIVES.length - 1 ? REALTIME_PRIMITIVES[idx + 1] : undefined,
  };
}

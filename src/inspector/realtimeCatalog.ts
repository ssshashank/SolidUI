export type RealtimeCategory =
  | "Streams & RPC"
  | "Collaboration"
  | "Cluster & Guards"
  | "Lifecycle";

export interface RealtimeParamDoc {
  name: string;
  type: string;
  defaultVal: string;
  description: string;
}

export interface RealtimeReturnDoc {
  name: string;
  type: string;
  description: string;
}

export interface RealtimeExampleDoc {
  title: string;
  description: string;
  code: string;
}

export interface RealtimeUseCaseDoc {
  title: string;
  description: string;
}

export interface RealtimeEntry {
  slug: string;
  name: string;
  primitive: string;
  category: RealtimeCategory;
  summary: string;
  description: string;
  apiSignature: string;
  params: RealtimeParamDoc[];
  returns: RealtimeReturnDoc[];
  howToTest: string[];
  examples: RealtimeExampleDoc[];
  howItWorks: string[];
  useCases: RealtimeUseCaseDoc[];
  keywords?: string[];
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
    params: [
      { name: "topic", type: "string", defaultVal: "—", description: "Channel topic name (e.g. 'cluster:tasks') used to route stream updates." },
      { name: "initialValue", type: "T", defaultVal: "—", description: "SSR-safe initial state handed off before live transport events arrive." },
      { name: "options.connection", type: "RealtimeConnection", defaultVal: "undefined", description: "Optional shared realtime connection for multi-tab BroadcastChannel or WebSocket sync." },
      { name: "options.replayLimit", type: "number", defaultVal: "12", description: "Maximum number of recent sequence entries retained in the local replay buffer." },
    ],
    returns: [
      { name: "data", type: "Accessor<T>", description: "Reactive Solid 2.0 signal holding the latest stream value." },
      { name: "seq", type: "Accessor<number>", description: "Monotonic sequence counter incremented on every publish or patch." },
      { name: "history", type: "Accessor<{ seq: number; value: T; ts: number }[]>", description: "Bounded ring buffer of recent updates with timestamps." },
      { name: "publish(nextVal)", type: "(nextVal: T) => void", description: "Sets a new value, bumps seq, records history, and broadcasts to peers." },
      { name: "patch(updater)", type: "(updater: (prev: T) => T) => void", description: "Functional state update helper that derives the next value from current data()." },
      { name: "map(projector)", type: "<U>(fn: (value: T) => U) => Accessor<U>", description: "Creates a derived read-only accessor without duplicating transport subscriptions." },
      { name: "replaySince(lastSeq)", type: "(lastSeenSeq: number) => Entry[]", description: "Returns all buffered entries with seq > lastSeenSeq for gap-free reconnect catch-up." },
    ],
    howToTest: [
      "Click +1 or -1 in the Interactive Preview to call stream.patch() and watch data() and seq() increment together.",
      "Open this same page in a second browser tab and click +1 — BroadcastChannel syncs the new value and sequence number to the other tab automatically.",
      "Click 'Replay since seq' to inspect the delta catch-up entries returned by stream.replaySince(anchor).",
    ],
    examples: [
      {
        title: "Basic Counter Stream with Derived Projection",
        description: "Bind a live stream to Solid 2.0 JSX and derive a computed view with stream.map() without extra subscriptions.",
        code: `import { createLiveStream, createRealtimeConnection } from "../reactive/createRealtime";

export function TaskCounter() {
  const conn = createRealtimeConnection({ channelName: "ops" });
  const tasks = createLiveStream("cluster:tasks", 42, { connection: conn, replayLimit: 20 });
  const doubled = tasks.map((n) => n * 2);

  return (
    <div>
      <p>Active: {tasks.data()} (seq #{tasks.seq()})</p>
      <p>Doubled: {doubled()}</p>
      <button onClick={() => tasks.patch((n) => n + 1)}>+1 Task</button>
    </div>
  );
}`,
      },
      {
        title: "Reconnect Catch-Up with replaySince()",
        description: "Track the last acknowledged sequence number and replay missed deltas after a temporary disconnect.",
        code: `const stream = createLiveStream("orders:total", 100, { connection: conn, replayLimit: 50 });

let lastAckSeq = stream.seq();
stream.publish(105);
stream.publish(112);

// Recover only events after lastAckSeq
const missedDeltas = stream.replaySince(lastAckSeq);
lastAckSeq = stream.seq();`,
      },
    ],
    howItWorks: [
      "Initializes with an SSR-safe value and sequence number 0 so there is zero loading flicker on first paint.",
      "Every publish() or patch() increments the monotonic seq counter and broadcasts the delta over WebSocket or BroadcastChannel.",
      "Maintains a bounded replay buffer so reconnecting clients can call replaySince(lastSeq) to catch up missed updates.",
      "Use stream.map(fn) to create derived read-only accessors without duplicating subscriptions.",
    ],
    useCases: [
      {
        title: "Live Orderbooks & Telemetry Counters",
        description: "Stream high-frequency numeric metrics, active job counts, or deployment progress with monotonic ordering.",
      },
      {
        title: "Gap-Free SSR Hydration Handoff",
        description: "Render initial server state at seq 0 immediately, then seamlessly apply live deltas once the socket connects.",
      },
      {
        title: "Multi-Tab Synchronized State",
        description: "Keep dashboards, carts, or workspace counters identical across all open browser tabs via BroadcastChannel.",
      },
    ],
    keywords: ["signal", "stream", "sequence", "replay", "sync", "broadcast", "websocket"],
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
    params: [
      { name: "name", type: "string", defaultVal: "—", description: "Human-readable RPC identifier used in fallback error messages." },
      { name: "handler", type: "(args: TArgs) => Promise<TRes> | TRes", defaultVal: "—", description: "Async or sync action executed when call() is invoked." },
    ],
    returns: [
      { name: "call(args, opts?)", type: "(args: TArgs, opts?: { idempotencyKey?: string }) => Promise<TRes>", description: "Executes the RPC; returns cached result immediately if idempotencyKey was already seen." },
      { name: "pending", type: "Accessor<boolean>", description: "True while an uncached RPC call is in flight." },
      { name: "error", type: "Accessor<string | null>", description: "Holds the latest error message if the handler throws, or null on success." },
      { name: "lastResult", type: "Accessor<TRes | undefined>", description: "Reactive accessor containing the most recent resolved or cached response." },
    ],
    howToTest: [
      "Click 'Trigger Deploy RPC' in the preview and watch pending() switch to true briefly, then populate lastResult().",
      "Click the button a second time with the same idempotency key ('op-101') — notice it resolves instantaneously from cache without re-running the handler.",
      "Change the idempotency key (e.g. 'op-102') and click again to execute a fresh RPC call.",
    ],
    examples: [
      {
        title: "Idempotent Mutation Button",
        description: "Prevent duplicate charges or deployments when users double-click or retry a flaky connection.",
        code: `import { Show } from "solid-js";
import { createLiveRpc } from "../reactive/createRealtime";

export function DeployButton() {
  const deployRpc = createLiveRpc("deployEdge", async (args: { region: string }) => {
    const res = await fetch(\`/api/deploy?region=\${args.region}\`, { method: "POST" });
    if (!res.ok) throw new Error("Deploy failed");
    return res.json();
  });

  return (
    <div>
      <button
        disabled={deployRpc.pending()}
        onClick={() => deployRpc.call({ region: "iad-edge-1" }, { idempotencyKey: "deploy-v2" })}
      >
        {deployRpc.pending() ? "Deploying..." : "Deploy Edge"}
      </button>
      <Show when={deployRpc.error()}>
        {(err) => <p class="text-red-500">{err()}</p>}
      </Show>
    </div>
  );
}`,
      },
      {
        title: "Chaining RPCs with Reactive Feedback",
        description: "Observe lastResult() in JSX or a split createEffect to trigger downstream notifications.",
        code: `const createInvoice = createLiveRpc("createInvoice", async (orderId: string) => {
  return { invoiceId: \`inv_\${orderId}\`, status: "issued" };
});

await createInvoice.call("ord_991", { idempotencyKey: "inv-ord_991" });
// Subsequent call with same key returns cached { invoiceId: "inv_ord_991", status: "issued" }`,
      },
    ],
    howItWorks: [
      "Sets pending(true) and clears prior error() before invoking the handler.",
      "When opts.idempotencyKey is provided, repeated calls with the same key return the cached result immediately.",
      "Exposes lastResult() and error() as Solid signals for declarative UI feedback.",
    ],
    useCases: [
      {
        title: "Payment & Checkout Mutations",
        description: "Guarantee at-most-once execution for billing or order submission using deterministic idempotency keys.",
      },
      {
        title: "Deployment & Admin Actions",
        description: "Disable action buttons automatically with pending() and surface structured errors with error().",
      },
      {
        title: "Low-Latency Socket Commands",
        description: "Wrap WebSocket request/response flows in a familiar Promise API with reactive Solid state.",
      },
    ],
    keywords: ["rpc", "idempotency", "pending", "mutation", "action", "async"],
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
    params: [
      { name: "roomId", type: "string", defaultVal: "—", description: "Unique room identifier used to scope cursors and chat messages." },
      { name: "self", type: "{ name: string; color?: string }", defaultVal: "color: '#10b981'", description: "Local participant's display name and cursor badge color." },
      { name: "connection", type: "RealtimeConnection", defaultVal: "undefined", description: "Shared realtime connection for broadcasting cursor and chat events." },
    ],
    returns: [
      { name: "members", type: "Accessor<RoomMember[]>", description: "List of active participants with their id, name, color, and (x, y) cursor coordinates." },
      { name: "messages", type: "Accessor<RoomMessage[]>", description: "Bounded feed (last 20) of room chat messages with author and timestamp." },
      { name: "updateCursor(x, y)", type: "(x: number, y: number) => void", description: "Updates your local cursor position and broadcasts it to peers in the room." },
      { name: "sendMessage(text)", type: "(text: string) => void", description: "Trims and appends a chat message locally and emits it to all room participants." },
    ],
    howToTest: [
      "Move your mouse across the interactive canvas in the preview to see your live cursor coordinates update.",
      "Type a message in the room chat input and press Send to append it to messages().",
      "Open a second browser tab on this same page — moving the cursor or sending chat in one tab updates the other tab in real time.",
    ],
    examples: [
      {
        title: "Multiplayer Canvas with Live Cursors",
        description: "Render each peer's cursor using percentage coordinates and forward pointer moves to updateCursor().",
        code: `import { For } from "solid-js";
import { createLiveRoom, createRealtimeConnection } from "../reactive/createRealtime";

export function SharedCanvas() {
  const conn = createRealtimeConnection({ channelName: "canvas" });
  const room = createLiveRoom("design-ops", { name: "Alex", color: "#3b82f6" }, conn);

  const onMove = (e: PointerEvent & { currentTarget: HTMLDivElement }) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.round(((e.clientX - rect.left) / rect.width) * 100);
    const y = Math.round(((e.clientY - rect.top) / rect.height) * 100);
    room.updateCursor(x, y);
  };

  return (
    <div onPointerMove={onMove} class="relative h-64 border">
      <For each={room.members()}>
        {(m) => (
          <div style={{ left: \`\${m.x}%\`, top: \`\${m.y}%\`, color: m.color }} class="absolute">
            ● {m.name}
          </div>
        )}
      </For>
    </div>
  );
}`,
      },
      {
        title: "Scoped Room Chat Feed",
        description: "Bind room.messages() and room.sendMessage() to a lightweight inline chat box.",
        code: `const [draft, setDraft] = createSignal("");

const submit = () => {
  room.sendMessage(draft());
  setDraft("");
};`,
      },
    ],
    howItWorks: [
      "Registers the local user in members() alongside remote peers.",
      "updateCursor(x, y) updates local state immediately and emits cursor coordinates to peers on the same roomId.",
      "sendMessage(text) appends to the bounded messages() feed and broadcasts to all room participants.",
    ],
    useCases: [
      {
        title: "Multiplayer Whiteboards & Design Tools",
        description: "Show real-time collaborator pointers and names over canvases, charts, or slide decks.",
      },
      {
        title: "Workspace Presence Indicators",
        description: "Display live avatars ('3 viewing now') scoped to a specific document or ticket ID.",
      },
      {
        title: "Inline Contextual Chat",
        description: "Embed a zero-setup room chat alongside code reviews, incident war-rooms, or support tickets.",
      },
    ],
    keywords: ["room", "presence", "cursor", "chat", "multiplayer", "collaboration"],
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
    params: [
      { name: "channel", type: "string", defaultVal: "—", description: "Target binary channel identifier returned in the transfer receipt." },
      { name: "chunkSize", type: "number", defaultVal: "16384 (16 KB)", description: "Byte size of each frame when slicing the ArrayBuffer." },
    ],
    returns: [
      { name: "progress", type: "Accessor<number>", description: "Completion percentage from 0 to 100 updated after each chunk." },
      { name: "transferring", type: "Accessor<boolean>", description: "True while chunks are actively being streamed." },
      { name: "lastBytes", type: "Accessor<number>", description: "Total byteLength of the most recently completed upload." },
      { name: "sendBuffer(buffer)", type: "(buffer: ArrayBuffer) => Promise<{ channel, bytes, chunks }>", description: "Streams the buffer in chunks and resolves with transfer metadata." },
    ],
    howToTest: [
      "Click 'Stream 128 KB Buffer' in the preview to watch progress() animate from 0% to 100% across 8 chunks.",
      "Observe transferring() disable the button during flight and lastBytes() record 131,072 bytes upon completion.",
    ],
    examples: [
      {
        title: "Streaming a File Input as ArrayBuffer",
        description: "Read a user-selected File via file.arrayBuffer() and stream it with live progress feedback.",
        code: `import { createLiveBinary } from "../reactive/createRealtime";

export function BinaryUploader() {
  const binary = createLiveBinary("assets", 32 * 1024);

  const onFile = async (e: Event & { currentTarget: HTMLInputElement }) => {
    const file = e.currentTarget.files?.[0];
    if (!file) return;
    const receipt = await binary.sendBuffer(await file.arrayBuffer());
    console.log("Uploaded", receipt.chunks, "chunks");
  };

  return (
    <div>
      <input type="file" onChange={onFile} disabled={binary.transferring()} />
      <progress value={binary.progress()} max={100} />
      <span>{binary.progress()}%</span>
    </div>
  );
}`,
      },
      {
        title: "Sending Generated Binary Payloads",
        description: "Stream typed arrays (e.g. Float32Array embeddings or Uint8Array snapshots) directly.",
        code: `const weights = new Float32Array(16384);
const binary = createLiveBinary("model-weights", 16 * 1024);
const result = await binary.sendBuffer(weights.buffer);
// result => { channel: "model-weights", bytes: 65536, chunks: 4 }`,
      },
    ],
    howItWorks: [
      "Calculates total chunk count from buffer.byteLength / chunkSize.",
      "Streams frames sequentially while updating progress() from 0 to 100.",
      "Resets transferring() to false and records lastBytes() on completion.",
    ],
    useCases: [
      {
        title: "Model Weights & Wasm Artifacts",
        description: "Stream large binary payloads over WebSocket frames with deterministic progress reporting.",
      },
      {
        title: "Audio, Image & Video Blob Transfers",
        description: "Avoid multipart HTTP overhead by chunking media buffers directly over an existing realtime socket.",
      },
    ],
    keywords: ["binary", "upload", "arraybuffer", "chunks", "progress", "file"],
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
    params: [
      { name: "selfUserId", type: "string", defaultVal: "—", description: "Current user or client ID whose private inbox (`signal:<selfUserId>`) is subscribed." },
      { name: "connection", type: "RealtimeConnection", defaultVal: "undefined", description: "Shared realtime connection used to route targeted peer events." },
    ],
    returns: [
      { name: "inbox", type: "Accessor<DirectSignalEvent<T>[]>", description: "Most recent direct events (up to 12) delivered to selfUserId." },
      { name: "signal(targetUserId, event, data)", type: "(targetUserId: string, event: string, data: T) => void", description: "Sends a typed event directly to targetUserId." },
      { name: "clear()", type: "() => void", description: "Empties the local inbox() list." },
    ],
    howToTest: [
      "Edit the signal note in the preview and click 'Send Direct Signal' to deliver an event to your own clientId inbox.",
      "Click 'Clear' to reset inbox().",
      "To test peer-to-peer delivery, pass another tab's clientId as targetUserId and watch it appear only in that tab's inbox.",
    ],
    examples: [
      {
        title: "Targeted User Toast / Notification Inbox",
        description: "Subscribe to direct events for the logged-in user without polluting global room feeds.",
        code: `import { For } from "solid-js";
import { createLiveSignal, createRealtimeConnection } from "../reactive/createRealtime";

export function DirectInbox() {
  const conn = createRealtimeConnection({ channelName: "app" });
  const direct = createLiveSignal<{ note: string }>(conn.clientId, conn);

  return (
    <div>
      <button onClick={() => direct.signal(conn.clientId, "peer:ping", { note: "Schema v2 ready" })}>
        Ping Self
      </button>
      <For each={direct.inbox()}>
        {(ev) => <div>[{ev.event}] {ev.data.note}</div>}
      </For>
    </div>
  );
}`,
      },
      {
        title: "WebRTC Signaling Handshake",
        description: "Exchange SDP offers and ICE candidates between two specific peer IDs.",
        code: `type RtcPayload = { sdp?: string; candidate?: unknown };
const rtcSignal = createLiveSignal<RtcPayload>(myPeerId, conn);

// Send offer only to remotePeerId
rtcSignal.signal(remotePeerId, "webrtc:offer", { sdp: localOffer.sdp });`,
      },
    ],
    howItWorks: [
      "Subscribes exclusively to the signal:<selfUserId> topic on the active connection.",
      "signal(targetUserId, event, data) delivers a typed DirectSignalEvent directly to that recipient.",
      "Stores recent events in inbox() for immediate reactive rendering.",
    ],
    useCases: [
      {
        title: "WebRTC SDP / ICE Signaling",
        description: "Pair two browsers for audio, video, or data-channel calls without broadcasting handshake payloads.",
      },
      {
        title: "Targeted Cache Invalidation",
        description: "Prompt a specific user session to refresh permissions or reload stale workspace metadata.",
      },
      {
        title: "Private Mentions & Alerts",
        description: "Push @mention alerts or approval requests directly to the assigned reviewer.",
      },
    ],
    keywords: ["signal", "p2p", "webrtc", "direct", "inbox", "notification", "user"],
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
    params: [
      { name: "nodeId", type: "string", defaultVal: "—", description: "Unique identifier for the current tab, worker, or server node." },
      { name: "leaseMs", type: "number", defaultVal: "5000", description: "Lease duration in milliseconds before renewal/countdown." },
      { name: "connection", type: "RealtimeConnection", defaultVal: "undefined", description: "Shared connection used to broadcast leadership terms across peers." },
    ],
    returns: [
      { name: "leaderId", type: "Accessor<string>", description: "ID of the node currently holding the leadership lease." },
      { name: "isLeader", type: "() => boolean", description: "Returns true when leaderId() === nodeId." },
      { name: "term", type: "Accessor<number>", description: "Monotonically increasing election term counter." },
      { name: "leaseLeftMs", type: "Accessor<number>", description: "Remaining milliseconds in the current lease cycle." },
      { name: "claimLeadership(candidateId?)", type: "(candidateId?: string) => void", description: "Increments term() and broadcasts the new leaderId to all connected tabs/nodes." },
    ],
    howToTest: [
      "Watch leaseLeftMs() count down every 250ms in the preview.",
      "Click 'Simulate Peer Takeover' to assign leadership to another node and see isLeader() flip to false.",
      "Click 'Claim Leadership' to bump the election term and reclaim leadership for the current node.",
    ],
    examples: [
      {
        title: "Single-Tab Background Poller",
        description: "Ensure only the elected leader tab opens an expensive SSE/polling loop.",
        code: `import { createEffect } from "solid-js";
import { createLiveLeader, createRealtimeConnection } from "../reactive/createRealtime";

const conn = createRealtimeConnection({ channelName: "cluster" });
const leader = createLiveLeader(conn.clientId, 5000, conn);

createEffect(
  () => leader.isLeader(),
  (active) => {
    if (!active) return;
    const id = setInterval(() => console.log("Leader syncing..."), 3000);
    return () => clearInterval(id);
  }
);`,
      },
      {
        title: "Manual Failover / Claiming Leadership",
        description: "Trigger a new election term when a primary worker steps down.",
        code: `if (!leader.isLeader()) {
  leader.claimLeadership(conn.clientId);
}`,
      },
    ],
    howItWorks: [
      "Tracks leaderId(), isLeader(), term(), and leaseLeftMs() reactively.",
      "claimLeadership(candidateId) increments the election term and broadcasts the new leader across tabs/nodes.",
      "Monitors lease TTL intervals so failover is deterministic.",
    ],
    useCases: [
      {
        title: "Single-Writer IndexedDB / Sync",
        description: "Prevent race conditions when multiple browser tabs write to local storage or sync queues.",
      },
      {
        title: "Leader-Only WebSocket Multiplexing",
        description: "Keep one upstream server connection open in the leader tab and fan out updates via BroadcastChannel.",
      },
      {
        title: "Primary/Standby Failover",
        description: "Coordinate deterministic handoff with monotonic terms to avoid split-brain writes.",
      },
    ],
    keywords: ["leader", "election", "lease", "failover", "single-writer", "tab"],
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
    params: [
      { name: "capacity", type: "number", defaultVal: "5", description: "Maximum burst tokens available in the bucket." },
      { name: "refillIntervalMs", type: "number", defaultVal: "1500", description: "Interval in milliseconds at which 1 token is replenished." },
    ],
    returns: [
      { name: "tokens", type: "Accessor<number>", description: "Current number of available tokens." },
      { name: "capacity", type: "number", description: "Configured maximum bucket capacity." },
      { name: "blockedCount", type: "Accessor<number>", description: "Total number of calls rejected because tokens() was 0." },
      { name: "tryConsume()", type: "() => boolean", description: "Consumes 1 token and returns true, or increments blockedCount() and returns false." },
    ],
    howToTest: [
      "Click 'Invoke Guarded RPC' rapidly 6+ times in the preview.",
      "The first 5 calls consume tokens and succeed; the 6th call is rejected and increments blockedCount().",
      "Wait 1.4 seconds and watch tokens() automatically refill by +1.",
    ],
    examples: [
      {
        title: "Guarding an RPC Call",
        description: "Gate expensive mutations with tryConsume() and surface a friendly cooldown state.",
        code: `import { createLiveRateLimiter, createLiveRpc } from "../reactive/createRealtime";

const limiter = createLiveRateLimiter(5, 1400);
const saveRpc = createLiveRpc("saveDoc", async (doc: string) => ({ ok: true, doc }));

async function handleSave(doc: string) {
  if (!limiter.tryConsume()) {
    console.warn("Rate limited — wait for token refill");
    return;
  }
  await saveRpc.call(doc);
}`,
      },
      {
        title: "Visual Token Meter",
        description: "Bind tokens() and blockedCount() directly to a status badge.",
        code: `<div class="text-xs">
  Tokens: {limiter.tokens()} / {limiter.capacity} · Blocked: {limiter.blockedCount()}
</div>`,
      },
    ],
    howItWorks: [
      "Initializes tokens() to capacity and schedules an interval to replenish 1 token per refillIntervalMs.",
      "tryConsume() atomically decrements tokens() and returns true, or increments blockedCount() and returns false when empty.",
    ],
    useCases: [
      {
        title: "Client-Side Burst Protection",
        description: "Stop double-clicks, key-repeat spam, or runaway loops from flooding your WebSocket.",
      },
      {
        title: "High-Frequency Telemetry Throttling",
        description: "Cap cursor, typing, or analytics events while still allowing short interactive bursts.",
      },
    ],
    keywords: ["rate-limit", "throttle", "token-bucket", "burst", "guard", "rpc"],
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
    params: [
      { name: "resourceId", type: "string", defaultVal: "—", description: "Identifier of the shared resource being locked (e.g. 'deploy-pipeline')." },
      { name: "defaultTtlMs", type: "number", defaultVal: "4000", description: "Default lease duration in milliseconds before auto-release." },
      { name: "connection", type: "RealtimeConnection", defaultVal: "undefined", description: "Shared realtime connection for broadcasting lock state across peers." },
    ],
    returns: [
      { name: "holder", type: "Accessor<string | null>", description: "Owner ID currently holding the lock, or null when unlocked." },
      { name: "locked", type: "() => boolean", description: "True when holder() is non-null." },
      { name: "ttlLeftMs", type: "Accessor<number>", description: "Remaining lease milliseconds before automatic expiry." },
      { name: "acquire(owner, ttlMs?)", type: "(owner: string, ttlMs?: number) => boolean", description: "Acquires the lock if free or already held by owner; returns false if held by someone else." },
      { name: "release(owner?)", type: "(owner?: string) => boolean", description: "Releases the lock (optionally verifying owner matches holder())." },
    ],
    howToTest: [
      "Click 'Acquire Lock' in the preview to claim the mutex and watch ttlLeftMs() count down.",
      "Open a second tab — it will immediately show the resource as locked by the first tab's clientId.",
      "Click 'Release' to free it early, or wait 4.5s to observe automatic TTL expiry.",
    ],
    examples: [
      {
        title: "Exclusive Critical Section Guard",
        description: "Wrap a sensitive deployment or migration step in acquire() / release().",
        code: `import { createLiveLock, createRealtimeConnection } from "../reactive/createRealtime";

const conn = createRealtimeConnection({ channelName: "ops" });
const lock = createLiveLock("deploy-pipeline", 4500, conn);

async function runMigration() {
  if (!lock.acquire(conn.clientId)) {
    throw new Error(\`Locked by \${lock.holder()}\`);
  }
  try {
    await performMigrationStep();
  } finally {
    lock.release(conn.clientId);
  }
}`,
      },
      {
        title: "Lock-Aware UI Controls",
        description: "Disable edit buttons when another collaborator holds the advisory lock.",
        code: `<button disabled={lock.locked() && lock.holder() !== conn.clientId}>
  {lock.locked() ? \`Locked by \${lock.holder()} (\${lock.ttlLeftMs()}ms)\` : "Edit Config"}
</button>`,
      },
    ],
    howItWorks: [
      "acquire(owner, ttlMs) grants the lock only if unlocked or already held by owner.",
      "Counts down ttlLeftMs() and automatically releases the lock when the lease expires.",
      "Broadcasts lock state changes over the connection so all peers stay in sync.",
    ],
    useCases: [
      {
        title: "Preventing Concurrent Record Edits",
        description: "Ensure only one operator edits a shared configuration, schema, or deployment pipeline at a time.",
      },
      {
        title: "Crash-Safe Lease Expiry",
        description: "Automatic TTL countdown guarantees locks never stay wedged if a tab closes unexpectedly.",
      },
    ],
    keywords: ["lock", "mutex", "lease", "ttl", "exclusive", "distributed"],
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
    params: [
      { name: "snapshot.connected", type: "number", defaultVal: "—", description: "Active connection count (0 or 1 for client, or total sockets on server)." },
      { name: "snapshot.seq", type: "number", defaultVal: "—", description: "Latest monotonic stream sequence number." },
      { name: "snapshot.latencyMs", type: "number", defaultVal: "—", description: "Current transport round-trip latency in milliseconds." },
      { name: "snapshot.rateLimited", type: "number", defaultVal: "—", description: "Cumulative count of rate-limited RPC attempts." },
    ],
    returns: [
      { name: "return", type: "string", description: "Prometheus/OpenMetrics text-exposition payload with # HELP and # TYPE headers." },
    ],
    howToTest: [
      "View the live Prometheus text block in the Interactive Preview.",
      "Toggle the socket connection or increment the stream in other previews and watch the metric values update reactively.",
    ],
    examples: [
      {
        title: "Reactive /metrics Preview Panel",
        description: "Compute live Prometheus exposition text inside a Solid 2.0 createMemo.",
        code: `import { createMemo } from "solid-js";
import { formatPrometheusMetrics } from "../reactive/createRealtime";

const metricsText = createMemo(() =>
  formatPrometheusMetrics({
    connected: conn.status() === "connected" ? 1 : 0,
    seq: stream.seq(),
    latencyMs: conn.latencyMs(),
    rateLimited: limiter.blockedCount(),
  })
);`,
      },
      {
        title: "Serving a /metrics HTTP Endpoint",
        description: "Return the formatted string with the standard Prometheus content-type header.",
        code: `export function GET() {
  const body = formatPrometheusMetrics({
    connected: activeSockets.size,
    seq: globalStream.seq(),
    latencyMs: 6,
    rateLimited: limiter.blockedCount(),
  });
  return new Response(body, {
    headers: { "content-type": "text/plain; version=0.0.4; charset=utf-8" },
  });
}`,
      },
    ],
    howItWorks: [
      "Outputs # HELP and # TYPE metadata headers followed by current metric values.",
      "Reactively recomputes whenever connection status, stream sequence, or rate-limit counts change.",
    ],
    useCases: [
      {
        title: "Prometheus & Grafana Scraping",
        description: "Expose /metrics endpoints directly from Solid/Nitro/Bun servers with zero extra dependencies.",
      },
      {
        title: "In-App Observability Consoles",
        description: "Display real-time OpenMetrics output inside admin or developer diagnostic panels.",
      },
    ],
    keywords: ["prometheus", "metrics", "openmetrics", "grafana", "observability", "telemetry"],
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
    params: [
      { name: "options.upgrade", type: "(req: { sessionId?: string; role?: string }) => RealtimeSession | false", defaultVal: "accept all", description: "Guard called before accepting a socket; return false to reject with 401." },
      { name: "options.onOpen", type: "(session: RealtimeSession) => void", defaultVal: "undefined", description: "Callback invoked after upgrade() succeeds." },
      { name: "options.onClose", type: "(session: RealtimeSession) => void", defaultVal: "undefined", description: "Callback invoked when closeSession() tears down the session." },
    ],
    returns: [
      { name: "session", type: "Accessor<RealtimeSession | null>", description: "Active authenticated session object, or null when disconnected/rejected." },
      { name: "rejectedReason", type: "Accessor<string | null>", description: "401 reason string if the last upgrade attempt was rejected." },
      { name: "events", type: "Accessor<string[]>", description: "Audit log of the last 8 [open], [close], and [rejected] lifecycle events." },
      { name: "attemptUpgrade(req)", type: "(req: { sessionId?: string; role?: string }) => boolean", description: "Runs the upgrade() gate and transitions session() state." },
      { name: "closeSession()", type: "() => void", description: "Triggers onClose() and clears session()." },
    ],
    howToTest: [
      "Select role 'guest' in the preview and click 'Attempt Upgrade' — it is rejected with a 401 reason.",
      "Switch role to 'admin' or 'member' and click 'Attempt Upgrade' — session() populates and an [open] event is logged.",
      "Click 'Close Session' to fire onClose() and clear session().",
    ],
    examples: [
      {
        title: "Role-Based WebSocket Upgrade Gate",
        description: "Reject unauthenticated or guest handshakes before allocating room/stream subscriptions.",
        code: `import { createRealtimeHook } from "../reactive/createRealtime";

const hook = createRealtimeHook({
  upgrade: ({ sessionId, role }) => {
    if (!sessionId || role === "guest") return false;
    return { id: \`ws_\${sessionId}\`, role, authenticated: true };
  },
  onOpen: (s) => console.log("Connected:", s.id, s.role),
  onClose: (s) => console.log("Disconnected:", s.id),
});

hook.attemptUpgrade({ sessionId: "u_42", role: "admin" });`,
      },
      {
        title: "Pairing with createLiveHandler",
        description: "Pass hook.session as the session accessor to downstream live handlers.",
        code: `const handler = createLiveHandler(conn, hook.session, (ctx, payload) => {
  if (!ctx.session?.authenticated) ctx.skip();
  ctx.publish("audit", "action", payload);
});`,
      },
    ],
    howItWorks: [
      "attemptUpgrade(req) runs your upgrade() guard; returning false rejects with a 401 reason.",
      "Accepted sessions populate session() and trigger onOpen(session).",
      "closeSession() invokes onClose(session) and clears the active session.",
    ],
    useCases: [
      {
        title: "Handshake JWT / Cookie Validation",
        description: "Verify session tokens during the HTTP-to-WebSocket upgrade before any frames are processed.",
      },
      {
        title: "Role-Based Connection Gating",
        description: "Allow admins or paid members while rejecting guest/anonymous upgrade requests.",
      },
    ],
    keywords: ["auth", "upgrade", "websocket", "session", "lifecycle", "hook", "401"],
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
    params: [
      { name: "connection", type: "RealtimeConnection", defaultVal: "—", description: "Transport connection used by ctx.publish()." },
      { name: "getSession", type: "() => RealtimeSession | null", defaultVal: "—", description: "Accessor returning the current session metadata injected into ctx.session." },
      { name: "fn", type: "(ctx: LiveContext, args: TArgs) => TRes", defaultVal: "—", description: "Handler body receiving LiveContext and typed arguments." },
    ],
    returns: [
      { name: "invoke(args)", type: "(args: TArgs) => { skipped: boolean; result?: TRes }", description: "Executes the handler; catches ctx.skip() cleanly and returns { skipped: true }." },
      { name: "skippedCount", type: "Accessor<number>", description: "Total invocations aborted via ctx.skip()." },
      { name: "publishedLog", type: "Accessor<string[]>", description: "Recent topic:event -> payload log entries emitted via ctx.publish()." },
    ],
    howToTest: [
      "With 'Allow Broadcast' enabled in the preview, click 'Invoke Handler (+1)' to see a new entry in publishedLog().",
      "Toggle 'Allow Broadcast' off and click again — ctx.skip() aborts cleanly and increments skippedCount() without throwing.",
    ],
    examples: [
      {
        title: "Authorization & Validation Gate with ctx.skip()",
        description: "Abort unauthorized or noisy updates cleanly without try/catch boilerplate at call sites.",
        code: `import { createLiveHandler } from "../reactive/createRealtime";

const updateCounter = createLiveHandler(conn, hook.session, (ctx, delta: number) => {
  if (!ctx.session || ctx.session.role === "guest") ctx.skip();
  if (delta === 0) ctx.skip();

  ctx.publish("counter", "updated", { delta, actor: ctx.session.id });
  return { accepted: true, delta };
});

const outcome = updateCounter.invoke(5);
// outcome => { skipped: false, result: { accepted: true, delta: 5 } }`,
      },
      {
        title: "Inspecting Skipped & Published Logs",
        description: "Monitor handler throughput reactively in a dev/ops panel.",
        code: `<div>
  <span>Skipped: {updateCounter.skippedCount()}</span>
  <span>Published: {updateCounter.publishedLog().length}</span>
</div>`,
      },
    ],
    howItWorks: [
      "Injects a fresh LiveContext with the current session and publish/skip helpers on every invoke().",
      "Calling ctx.skip() aborts execution cleanly via a sentinel without throwing an unhandled error.",
      "Calling ctx.publish() emits the event onto the realtime transport and records it in publishedLog().",
    ],
    useCases: [
      {
        title: "Permission & Rate Guards in RPCs",
        description: "Short-circuit unauthorized or no-op mutations before they broadcast to subscribers.",
      },
      {
        title: "Multi-Topic Fan-Out",
        description: "Publish to one or more realtime topics only after validation succeeds.",
      },
    ],
    keywords: ["handler", "context", "publish", "skip", "middleware", "guard"],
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
    params: [
      { name: "jobName", type: "string", defaultVal: "—", description: "Descriptive name of the scheduled background job." },
      { name: "intervalMs", type: "number", defaultVal: "2500", description: "Execution interval in milliseconds." },
      { name: "isLeader", type: "() => boolean", defaultVal: "() => true", description: "Predicate checked on each tick; job only runs when this returns true." },
    ],
    returns: [
      { name: "jobName", type: "string", description: "Configured job name." },
      { name: "runs", type: "Accessor<number>", description: "Total number of times the job has executed." },
      { name: "active", type: "Accessor<boolean>", description: "Whether the cron scheduler is currently enabled." },
      { name: "setActive(next)", type: "(next: boolean) => void", description: "Pause or resume the periodic timer at runtime." },
      { name: "lastRunAt", type: "Accessor<string>", description: "Formatted timestamp of the most recent execution." },
    ],
    howToTest: [
      "Observe runs() and lastRunAt() increment every 2 seconds while this node is leader.",
      "Click 'Pause Cron' to stop ticks via setActive(false), or step down leadership to verify non-leader nodes skip execution.",
    ],
    examples: [
      {
        title: "Pairing Cron with createLiveLeader",
        description: "Ensure periodic cleanup runs on only one tab/worker in the cluster.",
        code: `import { createLiveCron, createLiveLeader, createRealtimeConnection } from "../reactive/createRealtime";

const conn = createRealtimeConnection({ channelName: "workers" });
const leader = createLiveLeader(conn.clientId, 5000, conn);
const cron = createLiveCron("cleanup-stale-sessions", 2500, leader.isLeader);

// Pause during maintenance
cron.setActive(false);`,
      },
      {
        title: "Monitoring Cron Health in UI",
        description: "Display job status, execution count, and last run time.",
        code: `<div>
  <strong>{cron.jobName}</strong> — {cron.active() ? "Active" : "Paused"}
  <span>Runs: {cron.runs()} (last: {cron.lastRunAt()})</span>
</div>`,
      },
    ],
    howItWorks: [
      "Checks isLeader() before every scheduled execution tick.",
      "Increments runs() and updates lastRunAt() reactively when active.",
      "Can be paused or resumed via setActive(boolean) at runtime.",
    ],
    useCases: [
      {
        title: "Single-Leader Cache & Session Compaction",
        description: "Run periodic eviction or IndexedDB pruning without multiple tabs contending.",
      },
      {
        title: "Fleet Telemetry Flush",
        description: "Aggregate and ship buffered metrics from a single elected coordinator.",
      },
    ],
    keywords: ["cron", "scheduler", "leader", "interval", "background", "job"],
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
    params: [
      { name: "connection", type: "RealtimeConnection", defaultVal: "undefined", description: "Optional shared realtime connection for cross-tab/peer pub/sub." },
    ],
    returns: [
      { name: "events", type: "Accessor<{ channel: string; payload: string; ts: number }[]>", description: "Most recent 12 bus events received locally or from peers." },
      { name: "publish(channel, payload)", type: "(channel: string, payload: string) => void", description: "Emits an event on bus:<channel> and prepends it to events()." },
    ],
    howToTest: [
      "Select a channel (e.g. 'orders', 'billing', or 'alerts') in the preview and click 'Publish Event'.",
      "Open a second browser tab and publish from one tab — the event appears in the other tab's events() feed.",
    ],
    examples: [
      {
        title: "Decoupled Cross-Module Eventing",
        description: "Publish domain events from one feature module and render them in a global activity log.",
        code: `import { For } from "solid-js";
import { createLiveBus, createRealtimeConnection } from "../reactive/createRealtime";

const conn = createRealtimeConnection({ channelName: "app-bus" });
const bus = createLiveBus(conn);

// From billing module
bus.publish("billing", "invoice.paid #409");

// In activity drawer
<For each={bus.events()}>
  {(ev) => <div>[{ev.channel}] {ev.payload}</div>}
</For>`,
      },
      {
        title: "Filtering Events by Channel",
        description: "Derive a channel-specific feed using createMemo.",
        code: `const orderEvents = createMemo(() =>
  bus.events().filter((ev) => ev.channel === "orders")
);`,
      },
    ],
    howItWorks: [
      "publish(channel, payload) emits onto bus:<channel> over the active transport.",
      "Incoming events from peers are appended to the reactive events() feed.",
    ],
    useCases: [
      {
        title: "Sharded Notification Channels",
        description: "Route orders, billing, and system alerts over one multiplexed connection.",
      },
      {
        title: "Cross-Tab Command Broadcasting",
        description: "Notify all open tabs when a user logs out, switches workspace, or updates preferences.",
      },
    ],
    keywords: ["bus", "pubsub", "events", "channels", "broadcast", "topics"],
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
    params: [
      { name: "initial", type: "T", defaultVal: "—", description: "Initial confirmed value for both committed() and optimistic()." },
    ],
    returns: [
      { name: "committed", type: "Accessor<T>", description: "Last server-confirmed value." },
      { name: "optimistic", type: "Accessor<T>", description: "Immediate UI value (updates in 0ms on mutate, reverts to committed() on failure)." },
      { name: "status", type: "Accessor<'idle' | 'pending' | 'committed' | 'rolled-back'>", description: "Current lifecycle state of the optimistic mutation." },
      { name: "mutate(nextVal, shouldFail?)", type: "(nextVal: T, shouldFail?: boolean) => Promise<boolean>", description: "Applies nextVal optimistically, awaits confirmation, and commits or rolls back." },
    ],
    howToTest: [
      "Click 'Mutate (Succeed)' in the preview — optimistic() updates to 'Published' immediately, then status() transitions pending → committed.",
      "Click 'Mutate (Simulate Reject)' — optimistic() flips immediately, then automatically rolls back to committed() with status 'rolled-back'.",
    ],
    examples: [
      {
        title: "Instant Status Toggle with Rollback",
        description: "Bind UI to optimistic() so interactions feel instant while keeping committed() as the source of truth.",
        code: `import { createLiveOptimistic } from "../reactive/createRealtime";

export function PublishToggle() {
  const state = createLiveOptimistic<"Draft" | "Published">("Draft");

  return (
    <div>
      <span>Current: {state.optimistic()} ({state.status()})</span>
      <button onClick={() => state.mutate("Published", false)}>Publish</button>
      <button onClick={() => state.mutate("Published", true)}>Simulate Reject</button>
    </div>
  );
}`,
      },
      {
        title: "Optimistic Counter / Like Button",
        description: "Use optimistic() for zero-latency feedback on likes or votes.",
        code: `const likes = createLiveOptimistic(12);
await likes.mutate(likes.committed() + 1, false);`,
      },
    ],
    howItWorks: [
      "Immediately updates optimistic() so the UI responds in 0ms.",
      "Awaits server acknowledgement; commits on success or rolls back to committed() on error.",
    ],
    useCases: [
      {
        title: "Instant Like, Bookmark & Status Toggles",
        description: "Give users 0ms visual feedback on interactive controls without waiting for network round-trips.",
      },
      {
        title: "Kanban & Task Board Drag-and-Drop",
        description: "Move cards immediately and snap back cleanly if a server validation rule rejects the move.",
      },
    ],
    keywords: ["optimistic", "rollback", "mutation", "instant", "ui", "state"],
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
    params: [
      { name: "selfName", type: "string", defaultVal: "—", description: "Display name broadcast to peers while typing." },
      { name: "expiryMs", type: "number", defaultVal: "1800", description: "Idle timeout in milliseconds before the typing indicator clears automatically." },
      { name: "connection", type: "RealtimeConnection", defaultVal: "undefined", description: "Shared realtime connection for broadcasting ephemeral typing events." },
    ],
    returns: [
      { name: "typingUsers", type: "Accessor<string[]>", description: "List of user names currently marked as typing." },
      { name: "notifyTyping()", type: "() => void", description: "Marks selfName as typing, emits to peers, and resets the idle expiry timer." },
    ],
    howToTest: [
      "Type into the text input in the Interactive Preview and watch your name appear in typingUsers().",
      "Stop typing and wait ~1.6 seconds — the indicator clears automatically.",
      "Open a second tab to see typing activity broadcast across tabs.",
    ],
    examples: [
      {
        title: "Chat Composer with Typing Indicator",
        description: "Call notifyTyping() inside onInput and render typingUsers() below the message list.",
        code: `import { Show } from "solid-js";
import { createLiveTyping, createRealtimeConnection } from "../reactive/createRealtime";

export function ChatComposer() {
  const conn = createRealtimeConnection({ channelName: "chat" });
  const typing = createLiveTyping("Alex", 1800, conn);

  return (
    <div>
      <input
        placeholder="Write a message..."
        onInput={() => typing.notifyTyping()}
      />
      <Show when={typing.typingUsers().length > 0}>
        <p class="text-xs">{typing.typingUsers().join(", ")} typing...</p>
      </Show>
    </div>
  );
}`,
      },
      {
        title: "Form Field Active-Editor Badge",
        description: "Show when a collaborator is actively editing a shared description field.",
        code: `<textarea onInput={() => typing.notifyTyping()} />`,
      },
    ],
    howItWorks: [
      "notifyTyping() adds selfName to typingUsers() and emits an ephemeral __typing__ event.",
      "Resets an internal expiry timer so typingUsers() clears automatically when input stops.",
    ],
    useCases: [
      {
        title: "Chat & Comment Box Indicators",
        description: "Show 'Alex is typing...' in real time without storing ephemeral state in a database.",
      },
      {
        title: "Form Field Activity Badges",
        description: "Signal when another teammate is actively editing a shared ticket or document section.",
      },
    ],
    keywords: ["typing", "ephemeral", "indicator", "chat", "presence", "debounce"],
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
    params: [
      { name: "boardId", type: "string", defaultVal: "—", description: "Unique board identifier used to scope note synchronization." },
      { name: "connection", type: "RealtimeConnection", defaultVal: "undefined", description: "Shared realtime connection for multi-tab/peer board syncing." },
    ],
    returns: [
      { name: "notes", type: "Accessor<StickyNote[]>", description: "Reactive array of sticky notes ({ id, text, color, x, y })." },
      { name: "addNote(text, color?)", type: "(text: string, color?: string) => void", description: "Creates a positioned sticky note and broadcasts the updated board." },
      { name: "removeNote(id)", type: "(id: string) => void", description: "Deletes a sticky note by ID and syncs the removal to peers." },
    ],
    howToTest: [
      "Type a note in the preview input and click 'Add Note' to place a new sticky note on the canvas.",
      "Click the '×' button on any note to remove it.",
      "Open a second browser tab — adding or removing notes in one tab updates the other tab immediately.",
    ],
    examples: [
      {
        title: "Retrospective Sticky-Note Canvas",
        description: "Render positioned notes with For and allow adding/removing notes live.",
        code: `import { For, createSignal } from "solid-js";
import { createLiveBoard, createRealtimeConnection } from "../reactive/createRealtime";

export function RetroBoard() {
  const conn = createRealtimeConnection({ channelName: "retro" });
  const board = createLiveBoard("sprint-42", conn);
  const [text, setText] = createSignal("");

  return (
    <div>
      <input value={text()} onInput={(e) => setText(e.currentTarget.value)} />
      <button onClick={() => { board.addNote(text(), "#10b981"); setText(""); }}>
        Add Note
      </button>
      <For each={board.notes()}>
        {(note) => (
          <div style={{ "border-color": note.color }}>
            <span>{note.text}</span>
            <button onClick={() => board.removeNote(note.id)}>×</button>
          </div>
        )}
      </For>
    </div>
  );
}`,
      },
      {
        title: "Color-Coded Note Categories",
        description: "Pass semantic hex colors for 'Went Well', 'To Improve', and 'Action Items'.",
        code: `board.addNote("Zero-downtime deploy", "#10b981");
board.addNote("Need faster CI", "#f59e0b");`,
      },
    ],
    howItWorks: [
      "Holds reactive notes() state initialized with starter board items.",
      "addNote() and removeNote() broadcast the updated board snapshot over the connection.",
    ],
    useCases: [
      {
        title: "Sprint Retrospectives & Brainstorming",
        description: "Let distributed teams post and organize sticky notes together in real time.",
      },
      {
        title: "Spatial Design & QA Annotations",
        description: "Pin positioned feedback notes onto prototypes or staging previews.",
      },
    ],
    keywords: ["board", "sticky", "notes", "canvas", "multiplayer", "retro"],
    code: `const board = createLiveBoard("sprint-retro", conn);
board.addNote("Ship Solid Realtime", "#10b981");`,
    sourcePath: "src/reactive/createRealtime.ts",
  },
  {
    slug: "live-lobby",
    name: "Multiplayer Lobby & Share Codes",
    primitive: "createLiveLobby",
    category: "Collaboration",
    summary: "Dynamic lobby browser with host ownership, ready checks, share codes, and multi-tab sync.",
    description:
      "Manages active multiplayer lobbies with generated share codes (e.g. K7X-9M2), capacity limits, host ownership with automatic transfer on leave, participant ready-checks, and multi-tab BroadcastChannel/WebSocket synchronization.",
    apiSignature: "createLiveLobby(selfName: string, connection?: RealtimeConnection)",
    params: [
      { name: "selfName", type: "string", defaultVal: "—", description: "Display name for the local participant when creating or joining a lobby." },
      { name: "connection", type: "RealtimeConnection", defaultVal: "undefined", description: "Optional shared realtime connection for syncing lobbies, ready states, and joins across tabs/peers." },
    ],
    returns: [
      { name: "selfId", type: "string", description: "Unique client identifier for the local participant." },
      { name: "rooms", type: "Accessor<LobbyRoom[]>", description: "Reactive list of active lobbies with code, host, capacity, status, and members." },
      { name: "activeRoom", type: "() => LobbyRoom | undefined", description: "Currently joined lobby object, or undefined when browsing." },
      { name: "activeRoomId", type: "Accessor<string | null>", description: "ID of the currently joined lobby." },
      { name: "error", type: "Accessor<string | null>", description: "Validation error message (invalid code, full room, or non-host start attempt)." },
      { name: "createRoom(name, opts?)", type: "(name: string, opts?: { maxPlayers?: number; isPrivate?: boolean }) => LobbyRoom", description: "Creates a new lobby, assigns selfName as host, and enters it immediately." },
      { name: "joinRoom(roomId)", type: "(roomId: string) => boolean", description: "Joins an existing public lobby by ID if capacity allows." },
      { name: "joinByCode(code)", type: "(code: string) => boolean", description: "Joins a lobby matching code (case-insensitive); sets error() if missing or full." },
      { name: "leaveRoom()", type: "() => void", description: "Leaves the active lobby and transfers host ownership if the host departs." },
      { name: "toggleReady()", type: "() => void", description: "Flips the local participant's ready state and syncs to all peers." },
      { name: "startRoom()", type: "() => boolean", description: "Transitions the active lobby status to 'in-progress' (host-only)." },
    ],
    howToTest: [
      "Enter a lobby name and click 'Create Lobby' to spin up a new room with an auto-generated XXX-XXX share code.",
      "Open this same page in a second browser tab — your newly created lobby appears in the second tab's browser list automatically.",
      "In the second tab, click 'Join' (or enter the XXX-XXX share code and click 'Join Code'), then toggle 'Mark Ready' to watch both tabs update live.",
      "As the host in Tab 1, click 'Start Session' to transition the lobby to 'in-progress', or click 'Leave Lobby' to observe automatic host transfer.",
    ],
    examples: [
      {
        title: "Multi-Tab Synchronized Lobby Browser & Ready Room",
        description: "Connect createLiveLobby to a shared RealtimeConnection for live room discovery, share codes, and ready checks.",
        code: `import { For, Show, createSignal } from "solid-js";
import { createLiveLobby, createRealtimeConnection } from "../reactive/createRealtime";

export function LobbyBrowser() {
  const conn = createRealtimeConnection({ channelName: "game-lobbies" });
  const lobby = createLiveLobby("You", conn);
  const [code, setCode] = createSignal("");

  return (
    <Show
      when={lobby.activeRoom()}
      fallback={
        <div>
          <button onClick={() => lobby.createRoom("Squad Match", { maxPlayers: 4 })}>
            Create Lobby
          </button>
          <input value={code()} onInput={(e) => setCode(e.currentTarget.value)} placeholder="K7X-9M2" />
          <button onClick={() => lobby.joinByCode(code())}>Join by Code</button>
          <For each={lobby.rooms()}>
            {(r) => (
              <div>
                {r.name} ({r.code}) — {r.players}/{r.maxPlayers} · {r.status}
                <button onClick={() => lobby.joinRoom(r.id)}>Join</button>
              </div>
            )}
          </For>
        </div>
      }
    >
      {(room) => (
        <div>
          <h3>{room().name} ({room().code})</h3>
          <button onClick={() => lobby.toggleReady()}>Toggle Ready</button>
          <button onClick={() => lobby.startRoom()}>Start Session</button>
          <button onClick={() => lobby.leaveRoom()}>Leave</button>
        </div>
      )}
    </Show>
  );
}`,
      },
      {
        title: "Private Invite-Only Lobby with Error Handling",
        description: "Create a private lobby hidden from public listings and validate joinByCode() errors.",
        code: `const privateRoom = lobby.createRoom("VIP Review", { maxPlayers: 3, isPrivate: true });
console.log("Share this code:", privateRoom.code);

if (!lobby.joinByCode("BAD-000")) {
  console.warn(lobby.error()); // 'No lobby found for code "BAD-000".'
}`,
      },
    ],
    howItWorks: [
      "createRoom(name, opts) generates a unique XXX-XXX share code, sets self as host, and broadcasts the updated lobby list.",
      "joinRoom() and joinByCode() enforce maxPlayers capacity and append the participant to room.members.",
      "toggleReady() and startRoom() mutate room state and broadcast deltas across all connected tabs/peers.",
      "leaveRoom() removes the participant cleanly and promotes the next member to Host if the host leaves.",
    ],
    useCases: [
      {
        title: "Multiplayer Game & Quiz Lobbies",
        description: "Let players browse public rooms or join private matches with 6-character invite codes and ready checks.",
      },
      {
        title: "Pair-Programming & Incident War Rooms",
        description: "Spin up capacity-bounded collaboration rooms with clear host ownership and automatic handoff.",
      },
      {
        title: "Live Workshop & Classroom Breakouts",
        description: "Group participants into numbered rooms synced across tabs or WebSocket peers in real time.",
      },
    ],
    keywords: ["lobby", "lobbies", "room", "share-code", "multiplayer", "ready", "invite", "host", "matchmaking"],
    code: `const conn = createRealtimeConnection({ channelName: "lobbies" });
const lobby = createLiveLobby("You", conn);
const room = lobby.createRoom("Design Sync", { maxPlayers: 4 });
lobby.toggleReady();
lobby.startRoom();`,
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
    params: [],
    returns: [
      { name: "online", type: "Accessor<boolean>", description: "Current connectivity state (defaults to true)." },
      { name: "queued", type: "Accessor<{ id: string; action: string }[]>", description: "Pending actions buffered while offline." },
      { name: "flushed", type: "Accessor<string[]>", description: "Recent log of immediately sent and auto-flushed actions." },
      { name: "enqueue(action)", type: "(action: string) => void", description: "Sends immediately if online(), otherwise appends to queued()." },
      { name: "setOnlineStatus(next)", type: "(next: boolean) => void", description: "Updates online(); transitioning to true automatically flushes queued() in FIFO order." },
    ],
    howToTest: [
      "Click 'Go Offline' in the preview, then enqueue 2–3 actions and watch queued() grow.",
      "Click 'Go Online' — all buffered actions flush automatically in order and queued() clears to 0.",
    ],
    examples: [
      {
        title: "Wiring to Browser online/offline Events",
        description: "Sync queue online status with window.navigator.onLine inside onSettled.",
        code: `import { onSettled } from "solid-js";
import { createLiveOfflineQueue } from "../reactive/createRealtime";

export function OfflineSyncBar() {
  const queue = createLiveOfflineQueue();

  onSettled(() => {
    const onOnline = () => queue.setOnlineStatus(true);
    const onOffline = () => queue.setOnlineStatus(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  });

  return (
    <div>
      <span>{queue.online() ? "Online" : "Offline"} · Queued: {queue.queued().length}</span>
      <button onClick={() => queue.enqueue("save-draft")}>Save Draft</button>
    </div>
  );
}`,
      },
      {
        title: "Simulating Offline Buffering in Tests",
        description: "Verify FIFO flush behavior deterministically in unit tests.",
        code: `const queue = createLiveOfflineQueue();
queue.setOnlineStatus(false);
queue.enqueue("step-1");
queue.enqueue("step-2");
queue.setOnlineStatus(true); // flushes step-1 then step-2`,
      },
    ],
    howItWorks: [
      "enqueue(action) dispatches immediately when online() is true, or appends to queued() when offline.",
      "setOnlineStatus(true) flushes every buffered item in order and clears the queue.",
    ],
    useCases: [
      {
        title: "Offline-First PWAs & Mobile Web",
        description: "Keep user workflows unblocked in subways or flaky networks and replay mutations on reconnect.",
      },
      {
        title: "Field-Ops & Inspection Forms",
        description: "Buffer form submissions safely until connectivity returns.",
      },
    ],
    keywords: ["offline", "queue", "pwa", "reconnect", "buffer", "fifo", "local-first"],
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
    params: [],
    returns: [
      { name: "history", type: "Accessor<{ name: string; hash: string; deduped: boolean; bytesStored: number }[]>", description: "Most recent 6 upload receipts showing hash prefix, dedup status, and bytes written." },
      { name: "uploadText(name, content)", type: "(name: string, content: string) => Promise<UploadReceipt>", description: "Computes SHA-256 digest and stores 0 bytes if the hash was already seen." },
    ],
    howToTest: [
      "Click 'Upload Payload' in the preview — the first upload stores the full byte length with deduped: false.",
      "Click 'Upload Payload' a second time with the same content — it returns deduped: true and bytesStored: 0.",
      "Modify the JSON text and upload again to generate a new SHA-256 hash.",
    ],
    examples: [
      {
        title: "Content-Addressed Config / JSON Uploader",
        description: "Avoid redundant storage writes when users re-save unchanged snapshots.",
        code: `import { For, createSignal } from "solid-js";
import { createLiveDedupUpload } from "../reactive/createRealtime";

export function ConfigUploader() {
  const dedup = createLiveDedupUpload();
  const [body, setBody] = createSignal('{"release":"v2.0"}');

  return (
    <div>
      <textarea value={body()} onInput={(e) => setBody(e.currentTarget.value)} />
      <button onClick={() => dedup.uploadText("config.json", body())}>Upload</button>
      <For each={dedup.history()}>
        {(item) => (
          <div>
            {item.name} ({item.hash}) — {item.deduped ? "DEDUPED (0 B)" : \`\${item.bytesStored} B\`}
          </div>
        )}
      </For>
    </div>
  );
}`,
      },
      {
        title: "Checking Receipt Before Remote Put",
        description: "Skip downstream object-storage writes whenever receipt.deduped is true.",
        code: `const receipt = await dedup.uploadText("manifest.json", rawJson);
if (!receipt.deduped) {
  await putToBucket(receipt.hash, rawJson);
}`,
      },
    ],
    howItWorks: [
      "Computes a SHA-256 digest of the payload via crypto.subtle.digest().",
      "Checks seenHashes; duplicate payloads return deduped: true and bytesStored: 0.",
    ],
    useCases: [
      {
        title: "Content-Addressed Asset Storage",
        description: "Deduplicate identical attachments, manifests, or snapshots before hitting S3/R2.",
      },
      {
        title: "Idempotent Config Sync Pipelines",
        description: "Ignore no-op saves cheaply using cryptographic content hashes.",
      },
    ],
    keywords: ["dedup", "sha256", "hash", "upload", "content-addressed", "storage"],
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
    params: [
      { name: "connection", type: "RealtimeConnection", defaultVal: "undefined", description: "Optional shared realtime connection for syncing flag toggles across tabs/clients." },
    ],
    returns: [
      { name: "flags", type: "Accessor<Record<string, boolean>>", description: "Reactive map of feature flag keys to boolean states." },
      { name: "toggle(key)", type: "(key: string) => void", description: "Flips the boolean value for key and broadcasts the updated map to peers." },
    ],
    howToTest: [
      "Click any ON/OFF pill in the Interactive Preview to toggle a feature flag.",
      "Open a second browser tab on this page — toggling a flag in one tab flips it in the other tab immediately.",
    ],
    examples: [
      {
        title: "Gating UI Features Reactively",
        description: "Conditionally render experimental UI with <Show> — changes apply live without reloading.",
        code: `import { Show } from "solid-js";
import { createLiveFlags, createRealtimeConnection } from "../reactive/createRealtime";

export function WorkspaceShell() {
  const conn = createRealtimeConnection({ channelName: "flags" });
  const flags = createLiveFlags(conn);

  return (
    <div>
      <Show when={flags.flags()["ai-copilot"]}>
        <aside>AI Copilot Panel Enabled</aside>
      </Show>
      <button onClick={() => flags.toggle("ai-copilot")}>
        Toggle AI Copilot
      </button>
    </div>
  );
}`,
      },
      {
        title: "Rendering an Ops Flag Matrix",
        description: "Iterate over Object.entries(flags.flags()) for an instant admin toggle board.",
        code: `<For each={Object.entries(flags.flags())}>
  {([key, enabled]) => (
    <button onClick={() => flags.toggle(key)}>
      {key}: {enabled ? "ON" : "OFF"}
    </button>
  )}
</For>`,
      },
    ],
    howItWorks: [
      "Stores reactive flags() map keyed by flag name.",
      "toggle(key) updates local state and broadcasts the flag map over the realtime connection.",
    ],
    useCases: [
      {
        title: "Instant Ops Kill-Switches",
        description: "Disable a misbehaving feature across all connected clients in milliseconds without redeploying.",
      },
      {
        title: "Multi-Tenant Capability Toggles",
        description: "Enable beta modules live during customer demos or staged rollouts.",
      },
    ],
    keywords: ["flags", "feature-flags", "toggle", "kill-switch", "rollout", "config"],
    code: `const flags = createLiveFlags(conn);
flags.toggle("ai-copilot");`,
    sourcePath: "src/reactive/createRealtime.ts",
  },
  {
    slug: "live-jobs",
    name: "Background Jobs & Progress",
    primitive: "createLiveJobs",
    category: "Streams & RPC",
    summary: "Stream background worker job progress, step labels, cancel/retry, and multi-tab sync.",
    description:
      "Tracks asynchronous background jobs (exports, builds, migrations, or ML tasks) as reactive Solid 2.0 signals with live progress bars, step descriptions, cancellation, retries, and BroadcastChannel/WebSocket sync.",
    apiSignature: "createLiveJobs(connection?: RealtimeConnection)",
    params: [
      { name: "connection", type: "RealtimeConnection", defaultVal: "undefined", description: "Optional shared realtime connection for syncing job status and progress across tabs/peers." },
    ],
    returns: [
      { name: "jobs", type: "Accessor<LiveJob[]>", description: "Reactive list of active and recent jobs with status, progress (0-100), and step label." },
      { name: "enqueueJob(title, opts?)", type: "(title: string, opts?: { shouldFail?: boolean }) => LiveJob", description: "Starts a new background job and streams progress updates until completion or failure." },
      { name: "cancelJob(jobId)", type: "(jobId: string) => void", description: "Stops a running or queued job and marks its status as 'cancelled'." },
      { name: "retryJob(jobId)", type: "(jobId: string) => void", description: "Re-runs a failed or cancelled job from 10% progress." },
      { name: "clearCompleted()", type: "() => void", description: "Removes finished/failed/cancelled jobs while keeping running ones." },
    ],
    howToTest: [
      "Click 'Enqueue Job' in the preview to start a background worker and watch its progress bar and step label advance to 100%.",
      "Click 'Enqueue Failing' to simulate a worker failure at 50%, then click 'Retry' to recover it.",
      "Click 'Cancel' mid-flight on a running job, or open a second tab to see job progress sync live.",
    ],
    examples: [
      {
        title: "Live Job Queue Dashboard",
        description: "Render a reactive list of background jobs with progress bars and cancel/retry actions.",
        code: `import { For, Show } from "solid-js";
import { createLiveJobs, createRealtimeConnection } from "../reactive/createRealtime";

export function JobQueuePanel() {
  const conn = createRealtimeConnection({ channelName: "jobs" });
  const jobs = createLiveJobs(conn);

  return (
    <div>
      <button onClick={() => jobs.enqueueJob("Export CSV")}>Start Export</button>
      <For each={jobs.jobs()}>
        {(job) => (
          <div>
            <span>{job.title} — {job.status} ({job.progress}%)</span>
            <Show when={job.status === "running"}>
              <button onClick={() => jobs.cancelJob(job.id)}>Cancel</button>
            </Show>
            <Show when={job.status === "failed"}>
              <button onClick={() => jobs.retryJob(job.id)}>Retry</button>
            </Show>
          </div>
        )}
      </For>
    </div>
  );
}`,
      },
      {
        title: "Pruning Completed Jobs",
        description: "Keep the queue tidy by clearing completed/failed entries without interrupting active jobs.",
        code: `jobs.clearCompleted();`,
      },
    ],
    howItWorks: [
      "enqueueJob() inserts a LiveJob record and starts streaming progress ticks across intervals.",
      "Every progress update, cancel, or retry commits to jobs() and broadcasts over the realtime connection.",
      "Timers are automatically cleaned up in onSettled when the owning component unmounts.",
    ],
    useCases: [
      {
        title: "CSV / PDF Report Exports",
        description: "Show real-time generation progress and completion without blocking the user's current page.",
      },
      {
        title: "CI/CD Pipelines & Batch Imports",
        description: "Stream step-by-step worker status with instant cancel and retry controls.",
      },
    ],
    keywords: ["jobs", "queue", "worker", "background", "progress", "cancel", "retry", "export"],
    code: `const conn = createRealtimeConnection({ channelName: "jobs" });
const jobs = createLiveJobs(conn);
const job = jobs.enqueueJob("Generate analytics rollup");`,
    sourcePath: "src/reactive/createRealtime.ts",
  },
  {
    slug: "live-denials",
    name: "Access Denials & Policy Guard",
    primitive: "createLiveDenials",
    category: "Cluster & Guards",
    summary: "Role-based authorization guard that rejects unauthorized RPCs with 403 audit logs.",
    description:
      "Enforces hierarchical role clearance (guest < member < admin) before executing realtime actions, recording structured 403 denial events and broadcasting policy violations across monitoring tabs.",
    apiSignature: "createLiveDenials(initialRole?: 'guest' | 'member' | 'admin', connection?: RealtimeConnection)",
    params: [
      { name: "initialRole", type: "'guest' | 'member' | 'admin'", defaultVal: "'guest'", description: "Starting clearance role for policy evaluation." },
      { name: "connection", type: "RealtimeConnection", defaultVal: "undefined", description: "Optional shared realtime connection for broadcasting denial audit events." },
    ],
    returns: [
      { name: "role", type: "Accessor<PolicyRole>", description: "Current active actor role." },
      { name: "setRole(next)", type: "(next: PolicyRole) => void", description: "Switches the active role for testing or session updates." },
      { name: "denials", type: "Accessor<DenialRecord[]>", description: "Most recent 12 rejected attempts with HTTP-style 403 code and reason." },
      { name: "allowedCount", type: "Accessor<number>", description: "Total number of authorized actions." },
      { name: "deniedCount", type: "Accessor<number>", description: "Total number of denied actions." },
      { name: "attempt(action, requiredRole)", type: "(action: string, requiredRole: PolicyRole) => { allowed: boolean; denial?: DenialRecord }", description: "Evaluates whether role() meets requiredRole; logs and broadcasts on denial." },
      { name: "clearLog()", type: "() => void", description: "Resets denials(), allowedCount(), and deniedCount()." },
    ],
    howToTest: [
      "Leave the active role on 'guest' and click 'Post Message (member+)' or 'Rotate Keys (admin)' — both are blocked with a 403 denial record.",
      "Switch the active role to 'member' and notice 'Post Message' is now allowed while 'Rotate Keys' is still denied.",
      "Switch to 'admin' to authorize all actions, or open a second tab to watch denial audit events stream live.",
    ],
    examples: [
      {
        title: "Guarding Realtime Actions by Role",
        description: "Check clearance before calling an RPC or emitting a mutation.",
        code: `import { createLiveDenials, createRealtimeConnection } from "../reactive/createRealtime";

const conn = createRealtimeConnection({ channelName: "security" });
const policy = createLiveDenials("member", conn);

function rotateApiKeys() {
  const check = policy.attempt("cluster:rotateKeys", "admin");
  if (!check.allowed) {
    console.warn(check.denial?.reason);
    return;
  }
  // Proceed with privileged mutation
}`,
      },
      {
        title: "Live Security Denial Audit Feed",
        description: "Render recent 403 denials in an admin observability panel.",
        code: `<For each={policy.denials()}>
  {(d) => <div>[{d.code}] {d.action} blocked for {d.actorRole}</div>}
</For>`,
      },
    ],
    howItWorks: [
      "Compares ROLE_RANK[role()] against ROLE_RANK[requiredRole] synchronously.",
      "Allowed calls increment allowedCount(); insufficient roles create a DenialRecord (403) and emit to __denials__.",
    ],
    useCases: [
      {
        title: "RBAC Enforcement on WebSocket RPCs",
        description: "Prevent guest or read-only clients from invoking admin mutations or private topic subscriptions.",
      },
      {
        title: "Live Security & Compliance Auditing",
        description: "Stream unauthorized access attempts in real time to operator dashboards.",
      },
    ],
    keywords: ["denials", "rbac", "auth", "policy", "403", "forbidden", "guard", "security"],
    code: `const policy = createLiveDenials("guest", conn);
const res = policy.attempt("cluster:rotateKeys", "admin");
// res.allowed === false`,
    sourcePath: "src/reactive/createRealtime.ts",
  },
  {
    slug: "live-chat",
    name: "Multi-Channel Live Chat",
    primitive: "createLiveChat",
    category: "Collaboration",
    summary: "Channel-scoped real-time chat (#general, #engineering, #ops) with emoji reactions.",
    description:
      "Provides a multi-channel chat primitive with instant channel switching, scoped message feeds, live emoji reactions, and BroadcastChannel/WebSocket synchronization across tabs.",
    apiSignature: "createLiveChat(selfName: string, initialChannel?: string, connection?: RealtimeConnection)",
    params: [
      { name: "selfName", type: "string", defaultVal: "—", description: "Display name attached to outgoing chat messages." },
      { name: "initialChannel", type: "string", defaultVal: "'general'", description: "Default channel selected on mount (e.g. 'general')." },
      { name: "connection", type: "RealtimeConnection", defaultVal: "undefined", description: "Shared realtime connection for broadcasting messages and emoji reactions." },
    ],
    returns: [
      { name: "channels", type: "Accessor<string[]>", description: "Available channel names (['general', 'engineering', 'ops', 'random'])." },
      { name: "activeChannel", type: "Accessor<string>", description: "Currently selected channel slug." },
      { name: "messages", type: "() => LiveChatMessage[]", description: "Filtered message list for activeChannel()." },
      { name: "switchChannel(channel)", type: "(channel: string) => void", description: "Switches activeChannel() without losing messages in other channels." },
      { name: "sendMessage(text)", type: "(text: string) => void", description: "Posts a message to activeChannel() and broadcasts to peers." },
      { name: "react(messageId, emoji)", type: "(messageId: string, emoji: string) => void", description: "Increments an emoji reaction on a message and syncs to peers." },
    ],
    howToTest: [
      "Switch between #general, #engineering, #ops, and #random pills in the preview.",
      "Send a message in #general and click an emoji reaction (👍, 🚀, 🔥) to increment its counter.",
      "Open a second browser tab on this page — messages and reactions sent in one tab appear instantly in the other.",
    ],
    examples: [
      {
        title: "Channel Switcher & Message Composer",
        description: "Bind channels(), messages(), switchChannel(), and sendMessage() to a Slack-style chat widget.",
        code: `import { For, createSignal } from "solid-js";
import { createLiveChat, createRealtimeConnection } from "../reactive/createRealtime";

export function TeamChat() {
  const conn = createRealtimeConnection({ channelName: "workspace-chat" });
  const chat = createLiveChat("Alex", "general", conn);
  const [draft, setDraft] = createSignal("");

  return (
    <div>
      <For each={chat.channels()}>
        {(ch) => <button onClick={() => chat.switchChannel(ch)}>#{ch}</button>}
      </For>
      <For each={chat.messages()}>
        {(m) => (
          <div>
            <strong>{m.author}:</strong> {m.text}
            <button onClick={() => chat.react(m.id, "👍")}>👍 {m.reactions["👍"] ?? 0}</button>
          </div>
        )}
      </For>
      <input value={draft()} onInput={(e) => setDraft(e.currentTarget.value)} />
      <button onClick={() => { chat.sendMessage(draft()); setDraft(""); }}>Send</button>
    </div>
  );
}`,
      },
      {
        title: "Deep-Linking to a Specific Channel",
        description: "Initialize createLiveChat with a route param (e.g. params.channel ?? 'general').",
        code: `const chat = createLiveChat("Alex", props.channel ?? "general", conn);`,
      },
    ],
    howItWorks: [
      "Maintains a bounded message store across channels and derives messages() for activeChannel().",
      "sendMessage() and react() update local state immediately and emit typed payloads on __chat__.",
    ],
    useCases: [
      {
        title: "Workspace & Community Channels",
        description: "Organize conversations into #general, #engineering, and #ops rooms over one shared socket.",
      },
      {
        title: "Incident Response & Support Chat",
        description: "Spin up channel-scoped discussions with lightweight emoji acknowledgements.",
      },
    ],
    keywords: ["chat", "general", "channels", "messages", "reactions", "slack", "messaging"],
    code: `const conn = createRealtimeConnection({ channelName: "chat" });
const chat = createLiveChat("You", "general", conn);
chat.sendMessage("Hello #general!");`,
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

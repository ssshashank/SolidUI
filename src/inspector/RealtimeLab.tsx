import { Title } from "@solidjs/meta";
import { createMemo, createSignal, For, Match, Show, Switch } from "solid-js";
import {
  createLiveBinary,
  createLiveBoard,
  createLiveBus,
  createLiveCron,
  createLiveDedupUpload,
  createLiveFlags,
  createLiveHandler,
  createLiveLeader,
  createLiveLobby,
  createLiveLock,
  createLiveOfflineQueue,
  createLiveOptimistic,
  createLiveRateLimiter,
  createLiveRoom,
  createLiveRpc,
  createLiveSignal,
  createLiveStream,
  createLiveTyping,
  createRealtimeConnection,
  createRealtimeHook,
  formatPrometheusMetrics,
} from "../reactive/createRealtime";
import { motionEnter, motionHoverLift, motionPress } from "../utils/motion";
import { CodeBlock } from "./CodeBlock";
import {
  getAdjacentRealtime,
  REALTIME_PRIMITIVES,
  type RealtimeCategory,
  type RealtimeEntry,
} from "./realtimeCatalog";

const CATEGORIES: ("All" | RealtimeCategory)[] = [
  "All",
  "Streams & RPC",
  "Collaboration",
  "Cluster & Guards",
  "Lifecycle",
];

function categoryBadgeClass(cat: RealtimeCategory): string {
  switch (cat) {
    case "Streams & RPC":
      return "border-emerald-500/30 bg-emerald-500/10 text-emerald-500";
    case "Collaboration":
      return "border-info-subtle-border bg-info-subtle-bg text-info-subtle-text";
    case "Cluster & Guards":
      return "border-warning-subtle-border bg-warning-subtle-bg text-warning-subtle-text";
    case "Lifecycle":
      return "border-primary-subtle-border bg-primary-subtle-bg text-primary-600 dark:text-primary-300";
  }
}

export function RealtimeLab() {
  const [filter, setFilter] = createSignal<"All" | RealtimeCategory>("All");
  const conn = createRealtimeConnection({ channelName: "solidui-realtime-lab" });

  const visible = createMemo(() => {
    const f = filter();
    return f === "All"
      ? REALTIME_PRIMITIVES
      : REALTIME_PRIMITIVES.filter((item) => item.category === f);
  });

  return (
    <div ref={motionEnter()} class="min-h-full w-full">
      <Title>Solid Realtime — solidUI</Title>

      <div class="mx-auto w-full max-w-[1040px] px-4 py-8 sm:px-6 lg:px-8">
        <header class="mb-7 flex flex-col gap-4 border-b border-border-subtle pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div class="mb-2 flex flex-wrap items-center gap-2">
              <span class="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-500">
                Solid 2.0 Realtime Engine
              </span>
              <span class="rounded-full border border-border-subtle bg-bg-surface-2 px-2.5 py-0.5 font-mono text-[11px] text-text-tertiary">
                {conn.transportMode()} · {conn.latencyMs()}ms
              </span>
            </div>
            <h1 class="text-2xl font-bold tracking-tight text-text-primary sm:text-3xl">
              Solid Realtime Primitives
            </h1>
            <p class="mt-1.5 max-w-2xl text-sm leading-relaxed text-text-secondary">
              Select any primitive below to open its interactive live preview, API reference, and architecture guide.
            </p>
          </div>

          <div class="flex flex-wrap items-center gap-2">
            <a
              ref={motionPress()}
              href="/skills/solidui-realtime"
              class="inline-flex items-center gap-1.5 rounded-md border border-border bg-bg-surface px-3 py-1.5 text-xs font-medium text-text-primary no-underline hover:border-border-strong hover:no-underline"
            >
              Open Realtime Skill
            </a>
            <button
              type="button"
              ref={motionPress()}
              onClick={() => (conn.status() === "connected" ? conn.disconnect() : conn.connect())}
              class={[
                "inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors",
                conn.status() === "connected"
                  ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-700 hover:bg-emerald-500/25 dark:text-emerald-300"
                  : "border-warning-subtle-border bg-warning-subtle-bg text-warning-subtle-text",
              ]}
            >
              {conn.status() === "connected" ? "Socket Connected" : "Reconnect Socket"}
            </button>
          </div>
        </header>

        {/* Category Filter Pills */}
        <div class="mb-6 flex flex-wrap items-center gap-1.5">
          <For each={CATEGORIES}>
            {(cat) => (
              <button
                type="button"
                onClick={() => setFilter(cat)}
                class={[
                  "rounded-full border px-3 py-1 text-xs font-medium transition-colors cursor-pointer",
                  filter() === cat
                    ? "border-primary-subtle-border bg-primary-subtle-bg text-primary-600 dark:text-primary-300"
                    : "border-border bg-bg-surface text-text-secondary hover:border-border-strong hover:text-text-primary",
                ]}
              >
                {cat}
              </button>
            )}
          </For>
        </div>

        {/* Clean Card Grid */}
        <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <For each={visible()}>
            {(item) => (
              <a
                ref={motionHoverLift()}
                href={`/realtime/${item.slug}`}
                class="group flex min-w-0 flex-col justify-between overflow-hidden rounded-xl border border-border bg-bg-surface p-5 no-underline transition-colors hover:border-border-strong hover:no-underline"
              >
                <div class="min-w-0">
                  <div class="mb-3 flex flex-wrap items-center justify-between gap-2 min-w-0">
                    <span
                      class={[
                        "shrink-0 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[10px] font-medium",
                        categoryBadgeClass(item.category),
                      ]}
                    >
                      {item.category}
                    </span>
                    <span class="min-w-0 truncate font-mono text-[10px] text-text-tertiary">
                      {item.primitive}
                    </span>
                  </div>
                  <h2 class="truncate text-base font-semibold text-text-primary group-hover:text-primary-600 dark:group-hover:text-primary-300">
                    {item.name}
                  </h2>
                  <p class="mt-1.5 line-clamp-2 break-words text-xs leading-relaxed text-text-secondary">
                    {item.summary}
                  </p>
                </div>

                <div class="mt-4 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-border-subtle pt-3 text-[11px] font-medium text-text-tertiary group-hover:text-text-primary">
                  <span class="min-w-0 truncate font-mono">{item.slug}</span>
                  <span class="shrink-0 whitespace-nowrap">Open Preview &amp; Docs →</span>
                </div>
              </a>
            )}
          </For>
        </div>
      </div>
    </div>
  );
}

function RealtimeInteractiveDemo(props: { slug: string }) {
  const conn = createRealtimeConnection({ channelName: "solidui-realtime-lab" });
  const stream = createLiveStream("cluster:tasks", 42, { connection: conn });

  const [idemKey, setIdemKey] = createSignal("op-101");
  const deployRpc = createLiveRpc("deployEdge", async (payload: { region: string }) => {
    await new Promise((r) => setTimeout(r, 240));
    stream.patch((n) => n + 1);
    return { ok: true, region: payload.region, at: new Date().toLocaleTimeString() };
  });

  const room = createLiveRoom("design-ops", { name: "You", color: "#10b981" }, conn);
  const [chatInput, setChatInput] = createSignal("");
  const binary = createLiveBinary("model-weights", 16 * 1024);
  const directSignal = createLiveSignal<{ note: string }>(conn.clientId, conn);
  const [signalNote, setSignalNote] = createSignal("Sync schema v2");
  const leader = createLiveLeader(conn.clientId, 5000, conn);
  const limiter = createLiveRateLimiter(5, 1400);
  const [acceptedHits, setAcceptedHits] = createSignal(0);
  const lock = createLiveLock("deploy-pipeline", 4500, conn);
  const doubledTasks = stream.map((n) => n * 2);
  const [replayAnchor, setReplayAnchor] = createSignal(0);

  const [authRole, setAuthRole] = createSignal<"admin" | "member" | "guest">("admin");
  const hook = createRealtimeHook({
    upgrade: ({ sessionId, role }) => {
      if (!sessionId || role === "guest") return false;
      return { id: `ws_${sessionId}`, role: role ?? "member", authenticated: true };
    },
  });

  const [allowBroadcast, setAllowBroadcast] = createSignal(true);
  const ctxHandler = createLiveHandler(conn, hook.session, (ctx, amount: number) => {
    if (!allowBroadcast()) ctx.skip();
    ctx.publish("counter", "updated", { delta: amount, by: ctx.session?.role ?? "local" });
    return amount;
  });

  const cron = createLiveCron("cleanup-stale-sessions", 2000, leader.isLeader);
  const bus = createLiveBus(conn);
  const [busChannel, setBusChannel] = createSignal("orders");
  const optimistic = createLiveOptimistic("Draft");
  const typing = createLiveTyping("You", 1600, conn);
  const board = createLiveBoard("retro", conn);
  const [noteInput, setNoteInput] = createSignal("");
  const lobby = createLiveLobby("You");
  const [joinCode, setJoinCode] = createSignal("K7X-9M2");
  const offlineQ = createLiveOfflineQueue();
  const dedup = createLiveDedupUpload();
  const [uploadBody, setUploadBody] = createSignal('{"release":"v2.0","env":"edge"}');
  const flags = createLiveFlags(conn);

  return (
    <Switch fallback={<div class="text-xs text-text-secondary">Interactive preview ready.</div>}>
      <Match when={props.slug === "live-stream"}>
        <div class="flex flex-col gap-4">
          <div class="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border-subtle bg-bg-surface-2/40 p-4">
            <div>
              <div class="text-xs text-text-tertiary">Topic: cluster:tasks · seq #{stream.seq()}</div>
              <div class="mt-0.5 font-mono text-2xl font-bold text-text-primary tabular-nums">{stream.data()}</div>
            </div>
            <div class="flex items-center gap-2">
              <button
                type="button"
                onClick={() => stream.patch((n) => Math.max(0, n - 1))}
                class="rounded-md border border-border bg-bg-surface px-3 py-1.5 text-xs font-medium text-text-primary hover:border-border-strong cursor-pointer"
              >
                -1
              </button>
              <button
                type="button"
                onClick={() => stream.patch((n) => n + 1)}
                class="rounded-md border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-500/25 dark:text-emerald-300 cursor-pointer"
              >
                Publish +1
              </button>
            </div>
          </div>
          <div class="flex flex-wrap gap-1.5">
            <For each={stream.history()}>
              {(entry) => (
                <span class="rounded border border-border-subtle bg-bg-surface-2 px-2 py-0.5 font-mono text-[11px] text-text-secondary">
                  #{entry.seq}: {entry.value}
                </span>
              )}
            </For>
          </div>
        </div>
      </Match>

      <Match when={props.slug === "live-rpc"}>
        <div class="flex flex-col gap-3">
          <div class="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={idemKey()}
              onInput={(e) => setIdemKey(e.currentTarget.value)}
              class="min-w-0 flex-1 rounded-md border border-border bg-bg-surface-2 px-3 py-1.5 font-mono text-xs text-text-primary focus:border-primary-500 focus:outline-none"
            />
            <button
              type="button"
              disabled={deployRpc.pending()}
              onClick={() => void deployRpc.call({ region: "iad-edge-1" }, { idempotencyKey: idemKey() })}
              class="rounded-md border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-500/25 dark:text-emerald-300 cursor-pointer disabled:opacity-50"
            >
              {deployRpc.pending() ? "Invoking..." : "Call deployEdge()"}
            </button>
          </div>
          <div class="rounded-lg border border-border-subtle bg-bg-surface-2/40 p-3 font-mono text-xs text-text-secondary">
            <Show when={deployRpc.lastResult()} fallback="No RPC calls yet.">
              {(res) => `Result: ${JSON.stringify(res())}`}
            </Show>
          </div>
        </div>
      </Match>

      <Match when={props.slug === "live-room"}>
        <div class="flex flex-col gap-3">
          <div
            onPointerMove={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const x = Math.round(((e.clientX - rect.left) / Math.max(rect.width, 1)) * 100);
              const y = Math.round(((e.clientY - rect.top) / Math.max(rect.height, 1)) * 100);
              room.updateCursor(Math.max(4, Math.min(96, x)), Math.max(8, Math.min(92, y)));
            }}
            class="relative h-40 w-full overflow-hidden rounded-lg border border-border-subtle bg-bg-base"
          >
            <span class="pointer-events-none absolute top-2 left-2.5 font-mono text-[10px] text-text-tertiary">
              Move pointer here to sync cursor ({room.members().length} online)
            </span>
            <For each={room.members()}>
              {(m) => (
                <div
                  style={{ left: `${m.x}%`, top: `${m.y}%` }}
                  class="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 transition-all duration-75"
                >
                  <span
                    class="inline-flex items-center rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold text-white shadow-sm"
                    style={{ "background-color": m.color }}
                  >
                    {m.name}
                  </span>
                </div>
              )}
            </For>
          </div>
          <div class="max-h-24 space-y-1 overflow-y-auto rounded-lg border border-border-subtle bg-bg-surface-2/30 p-2.5 text-xs">
            <For each={room.messages()}>
              {(msg) => (
                <div class="text-text-secondary">
                  <span class="font-semibold text-text-primary">{msg.author}:</span> {msg.text}
                </div>
              )}
            </For>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!chatInput().trim()) return;
              room.sendMessage(chatInput());
              setChatInput("");
            }}
            class="flex gap-2"
          >
            <input
              type="text"
              value={chatInput()}
              onInput={(e) => setChatInput(e.currentTarget.value)}
              placeholder="Message #design-ops..."
              class="min-w-0 flex-1 rounded-md border border-border bg-bg-surface-2 px-3 py-1.5 text-xs text-text-primary focus:border-primary-500 focus:outline-none"
            />
            <button type="submit" class="rounded-md border border-border bg-bg-surface-2 px-3 py-1.5 text-xs font-medium text-text-primary cursor-pointer">
              Send
            </button>
          </form>
        </div>
      </Match>

      <Match when={props.slug === "live-binary"}>
        <div class="flex flex-col gap-4">
          <div class="rounded-lg border border-border-subtle bg-bg-surface-2/40 p-4">
            <div class="mb-2 flex items-center justify-between text-xs">
              <span class="font-medium text-text-primary">Chunked ArrayBuffer Transfer (128 KB)</span>
              <span class="font-mono text-text-secondary tabular-nums">{binary.progress()}%</span>
            </div>
            <div class="h-2.5 w-full overflow-hidden rounded-full bg-bg-surface">
              <div class="h-full rounded-full bg-emerald-500 transition-all duration-150" style={{ width: `${binary.progress()}%` }} />
            </div>
          </div>
          <div class="flex items-center justify-between">
            <span class="font-mono text-[11px] text-text-tertiary">Last transferred: {(binary.lastBytes() / 1024).toFixed(0)} KB</span>
            <button
              type="button"
              disabled={binary.transferring()}
              onClick={() => void binary.sendBuffer(new Uint8Array(128 * 1024).buffer)}
              class="rounded-md border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-500/25 dark:text-emerald-300 cursor-pointer disabled:opacity-50"
            >
              {binary.transferring() ? "Streaming..." : "Stream 128 KB Buffer"}
            </button>
          </div>
        </div>
      </Match>

      <Match when={props.slug === "live-signal"}>
        <div class="flex flex-col gap-3">
          <div class="flex gap-2">
            <input
              type="text"
              value={signalNote()}
              onInput={(e) => setSignalNote(e.currentTarget.value)}
              class="min-w-0 flex-1 rounded-md border border-border bg-bg-surface-2 px-3 py-1.5 text-xs text-text-primary focus:border-primary-500 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => directSignal.signal(conn.clientId, "peer:ping", { note: signalNote() })}
              class="rounded-md border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-500/25 dark:text-emerald-300 cursor-pointer"
            >
              Send Signal
            </button>
          </div>
          <div class="max-h-28 space-y-1.5 overflow-y-auto rounded-lg border border-border-subtle bg-bg-surface-2/30 p-3 font-mono text-[11px]">
            <Show when={directSignal.inbox().length > 0} fallback={<span class="text-text-tertiary">No direct signals yet.</span>}>
              <For each={directSignal.inbox()}>
                {(ev) => (
                  <div class="flex items-center justify-between gap-2">
                    <span class="text-emerald-500">{ev.event}</span>
                    <span class="truncate text-text-secondary">{ev.data.note}</span>
                  </div>
                )}
              </For>
            </Show>
          </div>
        </div>
      </Match>

      <Match when={props.slug === "live-leader"}>
        <div class="flex flex-col gap-3">
          <div class="grid grid-cols-3 gap-2.5">
            <div class="rounded-lg border border-border-subtle bg-bg-surface-2/40 p-3">
              <div class="text-[10px] text-text-tertiary">Active Leader</div>
              <div class="mt-0.5 truncate font-mono text-xs font-semibold text-text-primary">{leader.leaderId()}</div>
            </div>
            <div class="rounded-lg border border-border-subtle bg-bg-surface-2/40 p-3">
              <div class="text-[10px] text-text-tertiary">Term</div>
              <div class="mt-0.5 font-mono text-xs font-semibold text-text-primary">#{leader.term()}</div>
            </div>
            <div class="rounded-lg border border-border-subtle bg-bg-surface-2/40 p-3">
              <div class="text-[10px] text-text-tertiary">Lease TTL</div>
              <div class="mt-0.5 font-mono text-xs font-semibold text-emerald-500 tabular-nums">{(leader.leaseLeftMs() / 1000).toFixed(1)}s</div>
            </div>
          </div>
          <div class="flex flex-wrap gap-2">
            <button type="button" onClick={() => leader.claimLeadership(conn.clientId)} class="rounded-md border border-border bg-bg-surface-2 px-3 py-1.5 text-xs font-medium text-text-primary cursor-pointer">
              Claim Self ({conn.clientId})
            </button>
            <button type="button" onClick={() => leader.claimLeadership(`edge-worker-${leader.term() + 1}`)} class="rounded-md border border-border bg-bg-surface-2 px-3 py-1.5 text-xs font-medium text-text-secondary cursor-pointer">
              Failover to Peer
            </button>
          </div>
        </div>
      </Match>

      <Match when={props.slug === "live-rate-limiter"}>
        <div class="flex flex-col gap-3">
          <div class="flex items-center justify-between rounded-lg border border-border-subtle bg-bg-surface-2/40 p-3.5">
            <div class="flex items-center gap-1.5">
              <For each={Array.from({ length: limiter.capacity })}>
                {(_, idx) => (
                  <span
                    class={[
                      "h-3 w-6 rounded-sm border transition-colors",
                      idx() < limiter.tokens() ? "border-emerald-500/40 bg-emerald-500" : "border-border-subtle bg-bg-surface",
                    ]}
                  />
                )}
              </For>
            </div>
            <span class="font-mono text-xs text-text-secondary tabular-nums">{limiter.tokens()}/{limiter.capacity} tokens</span>
          </div>
          <div class="flex items-center justify-between">
            <span class="font-mono text-[11px] text-text-tertiary">Accepted: {acceptedHits()} · Blocked: {limiter.blockedCount()}</span>
            <button
              type="button"
              onClick={() => { if (limiter.tryConsume()) setAcceptedHits((n) => n + 1); }}
              class="rounded-md border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-500/25 dark:text-emerald-300 cursor-pointer"
            >
              Burst Request
            </button>
          </div>
        </div>
      </Match>

      <Match when={props.slug === "live-lock"}>
        <div class="flex flex-col gap-3">
          <div class="flex items-center justify-between rounded-lg border border-border-subtle bg-bg-surface-2/40 p-3">
            <div class="text-xs">
              <div class="text-text-tertiary">Lock Holder (TTL {(lock.ttlLeftMs() / 1000).toFixed(1)}s)</div>
              <div class="mt-0.5 font-mono font-semibold text-text-primary">{lock.holder() ?? "unlocked"}</div>
            </div>
            <div class="flex gap-1.5">
              <button type="button" onClick={() => lock.acquire(conn.clientId)} class="rounded-md border border-border bg-bg-surface px-2.5 py-1 text-xs font-medium text-text-primary cursor-pointer">
                Acquire
              </button>
              <button type="button" onClick={() => lock.release()} class="rounded-md border border-border bg-bg-surface px-2.5 py-1 text-xs font-medium text-text-secondary cursor-pointer">
                Release
              </button>
            </div>
          </div>
          <div class="flex items-center justify-between rounded-lg border border-border-subtle bg-bg-surface-2/30 px-3 py-2 text-xs">
            <span class="text-text-secondary">Projected 2x: <strong class="font-mono text-emerald-500">{doubledTasks()}</strong></span>
            <button type="button" onClick={() => setReplayAnchor(Math.max(0, stream.seq() - 2))} class="font-mono text-[11px] text-text-tertiary cursor-pointer">
              Replay missed: {stream.replaySince(replayAnchor()).length}
            </button>
          </div>
        </div>
      </Match>

      <Match when={props.slug === "prometheus-metrics"}>
        <pre class="overflow-auto rounded-lg border border-border-subtle bg-bg-base p-3.5 font-mono text-[11px] leading-relaxed text-text-secondary">
          {formatPrometheusMetrics({
            connected: conn.status() === "connected" ? 1 : 0,
            seq: stream.seq(),
            latencyMs: conn.latencyMs(),
            rateLimited: limiter.blockedCount(),
          })}
        </pre>
      </Match>

      <Match when={props.slug === "realtime-hook"}>
        <div class="flex flex-col gap-3">
          <div class="flex flex-wrap items-center gap-2">
            <For each={["admin", "member", "guest"] as const}>
              {(role) => (
                <button
                  type="button"
                  onClick={() => setAuthRole(role)}
                  class={[
                    "rounded-md border px-2.5 py-1 text-xs font-medium cursor-pointer",
                    authRole() === role ? "border-primary-subtle-border bg-primary-subtle-bg text-primary-600 dark:text-primary-300" : "border-border bg-bg-surface-2 text-text-secondary",
                  ]}
                >
                  {role} {role === "guest" ? "(reject)" : ""}
                </button>
              )}
            </For>
            <button
              type="button"
              onClick={() => hook.attemptUpgrade({ sessionId: "sess_94a", role: authRole() })}
              class="ml-auto rounded-md border border-emerald-500/40 bg-emerald-500/15 px-3 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-500/25 dark:text-emerald-300 cursor-pointer"
            >
              Test Upgrade
            </button>
          </div>
          <div class="rounded-lg border border-border-subtle bg-bg-surface-2/40 p-3 font-mono text-xs">
            <Show when={hook.session()} fallback={<span class={hook.rejectedReason() ? "text-danger-500" : "text-text-tertiary"}>{hook.rejectedReason() ?? "No active upgraded session."}</span>}>
              {(s) => <span class="text-emerald-500">Connected: {s().id} · role={s().role}</span>}
            </Show>
          </div>
        </div>
      </Match>

      <Match when={props.slug === "live-handler"}>
        <div class="flex flex-col gap-3">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <button type="button" onClick={() => setAllowBroadcast((v) => !v)} class="rounded-md border border-border bg-bg-surface-2 px-2.5 py-1 text-xs font-medium text-text-primary cursor-pointer">
              Gate: {allowBroadcast() ? "Allow Publish" : "ctx.skip() Active"}
            </button>
            <button
              type="button"
              onClick={() => ctxHandler.invoke(1)}
              class="rounded-md border border-emerald-500/40 bg-emerald-500/15 px-3 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-500/25 dark:text-emerald-300 cursor-pointer"
            >
              Invoke Handler (+1)
            </button>
          </div>
          <div class="flex items-center justify-between font-mono text-[11px] text-text-tertiary">
            <span>Published: {ctxHandler.publishedLog().length}</span>
            <span>Skipped via ctx.skip(): {ctxHandler.skippedCount()}</span>
          </div>
          <div class="max-h-24 space-y-1 overflow-y-auto rounded-lg border border-border-subtle bg-bg-surface-2/30 p-2.5 font-mono text-[11px] text-text-secondary">
            <Show when={ctxHandler.publishedLog().length > 0} fallback="Invoke handler to see ctx.publish() log.">
              <For each={ctxHandler.publishedLog()}>{(line) => <div>{line}</div>}</For>
            </Show>
          </div>
        </div>
      </Match>

      <Match when={props.slug === "live-cron"}>
        <div class="flex flex-col gap-3">
          <div class="grid grid-cols-3 gap-2.5">
            <div class="rounded-lg border border-border-subtle bg-bg-surface-2/40 p-3">
              <div class="text-[10px] text-text-tertiary">Job Runs</div>
              <div class="mt-0.5 font-mono text-lg font-bold text-text-primary tabular-nums">{cron.runs()}</div>
            </div>
            <div class="rounded-lg border border-border-subtle bg-bg-surface-2/40 p-3">
              <div class="text-[10px] text-text-tertiary">Leader Guard</div>
              <div class="mt-0.5 font-mono text-xs font-semibold text-emerald-500">{leader.isLeader() ? "Active Leader" : "Standby"}</div>
            </div>
            <div class="rounded-lg border border-border-subtle bg-bg-surface-2/40 p-3">
              <div class="text-[10px] text-text-tertiary">Last Run</div>
              <div class="mt-0.5 font-mono text-xs text-text-secondary">{cron.lastRunAt()}</div>
            </div>
          </div>
          <div class="flex gap-2">
            <button
              type="button"
              onClick={() => cron.setActive((a) => !a)}
              class="rounded-md border border-border bg-bg-surface-2 px-3 py-1.5 text-xs font-medium text-text-primary cursor-pointer"
            >
              {cron.active() ? "Pause Cron" : "Resume Cron"}
            </button>
          </div>
        </div>
      </Match>

      <Match when={props.slug === "live-bus"}>
        <div class="flex flex-col gap-3">
          <div class="flex flex-wrap items-center gap-2">
            <For each={["orders", "alerts", "metrics"]}>
              {(ch) => (
                <button
                  type="button"
                  onClick={() => setBusChannel(ch)}
                  class={[
                    "rounded-md border px-2.5 py-1 text-xs font-medium cursor-pointer",
                    busChannel() === ch ? "border-primary-subtle-border bg-primary-subtle-bg text-primary-600 dark:text-primary-300" : "border-border bg-bg-surface-2 text-text-secondary",
                  ]}
                >
                  #{ch}
                </button>
              )}
            </For>
            <button
              type="button"
              onClick={() => bus.publish(busChannel(), `event @ ${new Date().toLocaleTimeString()}`)}
              class="ml-auto rounded-md border border-emerald-500/40 bg-emerald-500/15 px-3 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-500/25 dark:text-emerald-300 cursor-pointer"
            >
              Publish Event
            </button>
          </div>
          <div class="max-h-28 space-y-1 overflow-y-auto rounded-lg border border-border-subtle bg-bg-surface-2/30 p-3 font-mono text-[11px]">
            <Show when={bus.events().length > 0} fallback={<span class="text-text-tertiary">Publish an event to any channel.</span>}>
              <For each={bus.events()}>
                {(ev) => (
                  <div class="flex justify-between gap-2">
                    <span class="text-emerald-500">#{ev.channel}</span>
                    <span class="text-text-secondary">{ev.payload}</span>
                  </div>
                )}
              </For>
            </Show>
          </div>
        </div>
      </Match>

      <Match when={props.slug === "live-optimistic"}>
        <div class="flex flex-col gap-3">
          <div class="flex items-center justify-between rounded-lg border border-border-subtle bg-bg-surface-2/40 p-3.5">
            <div>
              <div class="text-[11px] text-text-tertiary">Optimistic State ({optimistic.status()})</div>
              <div class="mt-0.5 font-mono text-base font-bold text-text-primary">{optimistic.optimistic()}</div>
            </div>
            <div class="text-right text-xs text-text-tertiary">
              Committed: <strong class="font-mono text-text-primary">{optimistic.committed()}</strong>
            </div>
          </div>
          <div class="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void optimistic.mutate("Published v2", false)}
              class="rounded-md border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-500/25 dark:text-emerald-300 cursor-pointer"
            >
              Mutate (Commit)
            </button>
            <button
              type="button"
              onClick={() => void optimistic.mutate("Invalid State", true)}
              class="rounded-md border border-border bg-bg-surface-2 px-3 py-1.5 text-xs font-medium text-text-secondary hover:text-text-primary cursor-pointer"
            >
              Mutate (Fail &amp; Rollback)
            </button>
          </div>
        </div>
      </Match>

      <Match when={props.slug === "live-typing"}>
        <div class="flex flex-col gap-3">
          <input
            type="text"
            onInput={() => typing.notifyTyping()}
            placeholder="Start typing here to trigger ephemeral typing indicator..."
            class="w-full rounded-md border border-border bg-bg-surface-2 px-3 py-2 text-xs text-text-primary focus:border-primary-500 focus:outline-none"
          />
          <div class="rounded-lg border border-border-subtle bg-bg-surface-2/40 px-3 py-2 font-mono text-xs text-text-secondary">
            <Show when={typing.typingUsers().length > 0} fallback="No one is typing right now.">
              {typing.typingUsers().join(", ")} typing...
            </Show>
          </div>
        </div>
      </Match>

      <Match when={props.slug === "live-board"}>
        <div class="flex flex-col gap-3">
          <div class="flex gap-2">
            <input
              type="text"
              value={noteInput()}
              onInput={(e) => setNoteInput(e.currentTarget.value)}
              placeholder="Add sticky note..."
              class="min-w-0 flex-1 rounded-md border border-border bg-bg-surface-2 px-3 py-1.5 text-xs text-text-primary focus:border-primary-500 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => {
                board.addNote(noteInput());
                setNoteInput("");
              }}
              class="rounded-md border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-500/25 dark:text-emerald-300 cursor-pointer"
            >
              Add Note
            </button>
          </div>
          <div class="relative h-44 w-full overflow-hidden rounded-lg border border-border-subtle bg-bg-base">
            <For each={board.notes()}>
              {(n) => (
                <div
                  style={{ left: `${n.x}%`, top: `${n.y}%`, "border-color": n.color }}
                  class="absolute flex items-center gap-2 rounded-md border bg-bg-surface px-2.5 py-1.5 text-xs text-text-primary shadow-sm"
                >
                  <span>{n.text}</span>
                  <button
                    type="button"
                    onClick={() => board.removeNote(n.id)}
                    class="text-text-tertiary hover:text-text-primary cursor-pointer"
                  >
                    ×
                  </button>
                </div>
              )}
            </For>
          </div>
        </div>
      </Match>

      <Match when={props.slug === "live-lobby"}>
        <div class="flex flex-col gap-3">
          <div class="flex flex-wrap gap-2">
            <input
              type="text"
              value={joinCode()}
              onInput={(e) => setJoinCode(e.currentTarget.value)}
              class="w-32 rounded-md border border-border bg-bg-surface-2 px-3 py-1.5 font-mono text-xs uppercase text-text-primary"
            />
            <button
              type="button"
              onClick={() => lobby.joinByCode(joinCode())}
              class="rounded-md border border-border bg-bg-surface-2 px-3 py-1.5 text-xs font-medium text-text-primary cursor-pointer"
            >
              Join Code
            </button>
            <button
              type="button"
              onClick={() => lobby.createRoom(`Room #${lobby.rooms().length + 1}`)}
              class="ml-auto rounded-md border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-500/25 dark:text-emerald-300 cursor-pointer"
            >
              Create Room
            </button>
          </div>
          <div class="space-y-1.5">
            <For each={lobby.rooms()}>
              {(r) => (
                <div class="flex items-center justify-between rounded-lg border border-border-subtle bg-bg-surface-2/40 px-3 py-2 text-xs">
                  <div>
                    <span class="font-medium text-text-primary">{r.name}</span>{" "}
                    <span class="font-mono text-[11px] text-text-tertiary">({r.owner})</span>
                  </div>
                  <div class="flex items-center gap-3 font-mono text-[11px]">
                    <span class="text-emerald-500">{r.code}</span>
                    <span class="text-text-secondary">{r.players}p</span>
                  </div>
                </div>
              )}
            </For>
          </div>
        </div>
      </Match>

      <Match when={props.slug === "live-offline-queue"}>
        <div class="flex flex-col gap-3">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => offlineQ.setOnlineStatus(!offlineQ.online())}
              class={[
                "rounded-md border px-3 py-1.5 text-xs font-medium cursor-pointer",
                offlineQ.online()
                  ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                  : "border-warning-subtle-border bg-warning-subtle-bg text-warning-subtle-text",
              ]}
            >
              Network: {offlineQ.online() ? "Online" : "Offline (Buffering)"}
            </button>
            <button
              type="button"
              onClick={() => offlineQ.enqueue(`mutation_${Date.now().toString(36)}`)}
              class="rounded-md border border-border bg-bg-surface-2 px-3 py-1.5 text-xs font-medium text-text-primary cursor-pointer"
            >
              Enqueue Mutation ({offlineQ.queued().length} buffered)
            </button>
          </div>
          <div class="max-h-28 space-y-1 overflow-y-auto rounded-lg border border-border-subtle bg-bg-surface-2/30 p-3 font-mono text-[11px] text-text-secondary">
            <Show when={offlineQ.flushed().length > 0} fallback="Toggle Offline, enqueue actions, then go Online to flush.">
              <For each={offlineQ.flushed()}>{(line) => <div>{line}</div>}</For>
            </Show>
          </div>
        </div>
      </Match>

      <Match when={props.slug === "live-dedup-upload"}>
        <div class="flex flex-col gap-3">
          <div class="flex gap-2">
            <input
              type="text"
              value={uploadBody()}
              onInput={(e) => setUploadBody(e.currentTarget.value)}
              class="min-w-0 flex-1 rounded-md border border-border bg-bg-surface-2 px-3 py-1.5 font-mono text-xs text-text-primary"
            />
            <button
              type="button"
              onClick={() => void dedup.uploadText("payload.json", uploadBody())}
              class="rounded-md border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-500/25 dark:text-emerald-300 cursor-pointer"
            >
              Upload (SHA-256)
            </button>
          </div>
          <div class="space-y-1.5">
            <For each={dedup.history()}>
              {(item) => (
                <div class="flex items-center justify-between rounded-lg border border-border-subtle bg-bg-surface-2/40 px-3 py-1.5 font-mono text-[11px]">
                  <span class="text-text-secondary">sha256:{item.hash}</span>
                  <span class={item.deduped ? "text-amber-500" : "text-emerald-500"}>
                    {item.deduped ? "DEDUPED (0 B)" : `STORED (${item.bytesStored} B)`}
                  </span>
                </div>
              )}
            </For>
          </div>
        </div>
      </Match>

      <Match when={props.slug === "live-flags"}>
        <div class="space-y-2">
          <For each={Object.entries(flags.flags())}>
            {([key, enabled]) => (
              <div class="flex items-center justify-between rounded-lg border border-border-subtle bg-bg-surface-2/40 px-3.5 py-2.5 text-xs">
                <span class="font-mono text-text-primary">{key}</span>
                <button
                  type="button"
                  onClick={() => flags.toggle(key)}
                  class={[
                    "rounded-full border px-2.5 py-0.5 font-mono text-[11px] cursor-pointer",
                    enabled
                      ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-600 dark:text-emerald-300"
                      : "border-border bg-bg-surface text-text-tertiary",
                  ]}
                >
                  {enabled ? "ON" : "OFF"}
                </button>
              </div>
            )}
          </For>
        </div>
      </Match>
    </Switch>
  );
}

export function RealtimeDetail(props: { entry: RealtimeEntry }) {
  const [tab, setTab] = createSignal<"preview" | "code">("preview");
  const adjacent = createMemo(() => getAdjacentRealtime(props.entry.slug));

  const tocSections = [
    { id: "preview", label: "Interactive Preview" },
    { id: "how-it-works", label: "How It Works" },
    { id: "api", label: "API Signature" },
    { id: "use-cases", label: "Use Cases" },
  ];

  return (
    <div ref={motionEnter()} class="flex min-h-full w-full items-start">
      <Title>{props.entry.name} — Solid Realtime — solidUI</Title>

      {/* Main Content Column */}
      <div class="min-w-0 flex-1">
        <div class="mx-auto w-full max-w-[920px] px-4 py-6 sm:px-6 lg:px-8">
          <div class="mb-4">
            <a
              href="/realtime"
              class="inline-flex items-center gap-1.5 text-xs font-medium text-text-tertiary no-underline hover:text-text-primary hover:no-underline"
            >
              ← All Realtime Primitives
            </a>
          </div>

          <header class="mb-7 border-b border-border-subtle pb-6">
            <div class="mb-2 flex flex-wrap items-center gap-2">
              <span class={["rounded-full border px-2.5 py-0.5 text-[11px] font-medium", categoryBadgeClass(props.entry.category)]}>
                {props.entry.category}
              </span>
              <span class="rounded-full border border-border-subtle bg-bg-surface-2 px-2.5 py-0.5 font-mono text-[11px] text-text-tertiary">
                {props.entry.primitive}()
              </span>
            </div>
            <h1 class="text-2xl font-bold tracking-tight text-text-primary sm:text-3xl">
              {props.entry.name}
            </h1>
            <p class="mt-2 max-w-2xl text-[15px] leading-relaxed text-text-secondary">
              {props.entry.description}
            </p>
          </header>

          {/* Interactive Preview | Code */}
          <section id="preview" class="mb-8 scroll-mt-16">
            <div class="mb-3 flex items-center justify-between gap-2">
              <div class="flex items-center gap-1 rounded-md border border-border bg-bg-surface-2 p-0.5">
                <button
                  type="button"
                  onClick={() => setTab("preview")}
                  class={[
                    "rounded px-2.5 py-1 text-xs font-medium cursor-pointer transition-colors",
                    tab() === "preview" ? "bg-bg-surface text-text-primary shadow-sm" : "text-text-tertiary hover:text-text-primary",
                  ]}
                >
                  Preview
                </button>
                <button
                  type="button"
                  onClick={() => setTab("code")}
                  class={[
                    "rounded px-2.5 py-1 text-xs font-medium cursor-pointer transition-colors",
                    tab() === "code" ? "bg-bg-surface text-text-primary shadow-sm" : "text-text-tertiary hover:text-text-primary",
                  ]}
                >
                  Code
                </button>
              </div>
              <span class="font-mono text-xs text-text-tertiary">{props.entry.primitive}()</span>
            </div>

            <Show
              when={tab() === "preview"}
              fallback={<CodeBlock title={props.entry.name} language="tsx" showLineNumbers={false} code={props.entry.code} />}
            >
              <div class="rounded-xl border border-border bg-bg-surface p-5">
                <RealtimeInteractiveDemo slug={props.entry.slug} />
              </div>
            </Show>
          </section>

          {/* How It Works */}
          <section id="how-it-works" class="mb-8 scroll-mt-16">
            <h2 class="mb-3 border-b border-border-subtle pb-2 text-lg font-semibold text-text-primary">
              How It Works
            </h2>
            <ul class="space-y-2.5 text-sm leading-relaxed text-text-secondary">
              <For each={props.entry.howItWorks}>
                {(point) => (
                  <li class="flex items-start gap-2.5">
                    <span class="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary-500" />
                    <span>{point}</span>
                  </li>
                )}
              </For>
            </ul>
          </section>

          {/* API Signature */}
          <section id="api" class="mb-8 scroll-mt-16">
            <h2 class="mb-3 border-b border-border-subtle pb-2 text-lg font-semibold text-text-primary">
              API Signature
            </h2>
            <CodeBlock title="TypeScript Signature" language="ts" showLineNumbers={false} code={props.entry.apiSignature} />
          </section>

          {/* Use Cases */}
          <section id="use-cases" class="mb-8 scroll-mt-16">
            <h2 class="mb-3 border-b border-border-subtle pb-2 text-lg font-semibold text-text-primary">
              Use Cases
            </h2>
            <div class="grid gap-2.5 sm:grid-cols-2">
              <For each={props.entry.useCases}>
                {(item) => (
                  <div class="rounded-lg border border-border-subtle bg-bg-surface p-3.5 text-xs leading-relaxed text-text-secondary">
                    {item}
                  </div>
                )}
              </For>
            </div>
          </section>

          {/* Adjacent Navigation */}
          <nav
            aria-label="Adjacent primitives"
            class="flex items-center justify-between gap-4 border-t border-border-subtle pt-5"
          >
            <Show when={adjacent().prev} fallback={<span />}>
              {(prev) => (
                <a
                  href={`/realtime/${prev().slug}`}
                  class="rounded-md border border-border bg-bg-surface px-3 py-2 text-xs text-text-secondary no-underline hover:border-border-strong hover:text-text-primary hover:no-underline"
                >
                  ← {prev().name}
                </a>
              )}
            </Show>
            <Show when={adjacent().next} fallback={<span />}>
              {(next) => (
                <a
                  href={`/realtime/${next().slug}`}
                  class="rounded-md border border-border bg-bg-surface px-3 py-2 text-xs text-text-secondary no-underline hover:border-border-strong hover:text-text-primary hover:no-underline"
                >
                  {next().name} →
                </a>
              )}
            </Show>
          </nav>
        </div>
      </div>

      {/* Right Sticky Sidebar (ON THIS PAGE + QUICK INFO) */}
      <aside class="hidden w-56 shrink-0 border-l border-border-subtle px-4 py-6 lg:sticky lg:top-0 lg:block xl:w-64">
        <div class="mb-3 flex items-center justify-between">
          <span class="font-mono text-[11px] font-semibold uppercase tracking-wider text-text-primary">
            On This Page
          </span>
          <span class="flex h-5 w-5 items-center justify-center rounded-full bg-bg-surface-2 font-mono text-[10px] text-text-tertiary">
            {tocSections.length}
          </span>
        </div>

        <nav aria-label="On this page" class="mb-5 border-l border-border-subtle">
          <For each={tocSections}>
            {(sec, i) => (
              <a
                href={`#${sec.id}`}
                class={[
                  "block border-l-2 py-1.5 pl-3 text-xs no-underline transition-colors hover:no-underline",
                  i() === 0
                    ? "border-text-primary font-medium text-text-primary"
                    : "border-transparent text-text-tertiary hover:text-text-primary",
                ]}
              >
                {sec.label}
              </a>
            )}
          </For>
        </nav>

        <div class="rounded-lg border border-border-subtle bg-bg-surface p-3.5 text-xs">
          <div class="mb-2.5 font-mono text-[10px] uppercase tracking-wider text-text-tertiary">
            Quick Info
          </div>
          <div class="space-y-2">
            <div class="flex items-center justify-between gap-2">
              <span class="text-text-tertiary">Category</span>
              <span class="font-medium text-text-primary">{props.entry.category}</span>
            </div>
            <div class="flex items-center justify-between gap-2">
              <span class="text-text-tertiary">Primitive</span>
              <span class="font-mono text-[11px] text-text-primary">{props.entry.primitive}</span>
            </div>
            <div class="flex items-center justify-between gap-2">
              <span class="text-text-tertiary">Transport</span>
              <span class="font-mono text-[11px] text-emerald-500">WS / BC</span>
            </div>
            <div class="flex items-center justify-between gap-2">
              <span class="text-text-tertiary">File</span>
              <span class="truncate font-mono text-[11px] text-text-secondary">{props.entry.sourcePath}</span>
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}

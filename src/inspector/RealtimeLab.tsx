import { Title } from "@solidjs/meta";
import { type Accessor, createMemo, createSignal, For, Match, onSettled, Show, Switch } from "solid-js";
import { Button } from "../components/_common/button";
import { Input } from "../components/_common/inputField";
import { _CN } from "../utils/cn";
import {
  createLiveBinary,
  createLiveBoard,
  createLiveBus,
  createLiveChat,
  createLiveCron,
  createLiveDedupUpload,
  createLiveDenials,
  createLiveFlags,
  createLiveHandler,
  createLiveJobs,
  createLiveLeader,
  createLiveLobby,
  createLiveLock,
  createLiveOfflineQueue,
  createLiveOnlineCount,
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
  type PolicyRole,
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
  const [query, setQuery] = createSignal("");
  let searchInputRef: HTMLInputElement | undefined;
  const conn = createRealtimeConnection({
    channelName: "solidui-realtime-lab",
    // Set VITE_REALTIME_WS_URL once realtime-server/server.mjs is deployed
    // (Railway/Fly.io/Render) to get a real, cross-visitor online count
    // instead of the BroadcastChannel fallback's same-device-only count.
    url: import.meta.env.VITE_REALTIME_WS_URL || undefined,
  });
  const online = createLiveOnlineCount(conn);

  onSettled(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchInputRef?.focus();
        searchInputRef?.select();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  const visible = createMemo(() => {
    const f = filter();
    const q = query().trim().toLowerCase();
    return REALTIME_PRIMITIVES.filter((item) => {
      if (f !== "All" && item.category !== f) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.primitive.toLowerCase().includes(q) ||
        item.slug.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        (item.keywords?.some((k) => k.toLowerCase().includes(q)) ?? false) ||
        item.useCases.some(
          (u) => u.title.toLowerCase().includes(q) || u.description.toLowerCase().includes(q)
        )
      );
    });
  });

  return (
    <div ref={motionEnter()} class="min-h-full w-full">
      <Title>Solid Realtime — solidUI</Title>

      <div class="mx-auto w-full max-w-[1040px] px-4 py-8 sm:px-6 lg:px-8">
        <header class="mb-7 flex flex-col gap-4 border-b border-border-subtle pb-6 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div class="mb-2 flex flex-wrap items-center gap-2">
              <span class="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-500">
                Solid 2.0 Realtime Engine
              </span>
              <span class="rounded-full border border-border-subtle bg-bg-surface-2 px-2.5 py-0.5 font-mono text-[11px] text-text-tertiary">
                {conn.transportMode()} · {conn.latencyMs()}ms
              </span>
              <span
                title={
                  conn.transportMode() === "websocket"
                    ? "Real cross-visitor count from the realtime relay server"
                    : "BroadcastChannel fallback — only counts tabs on this device (no relay server configured)"
                }
                class="inline-flex items-center gap-1.5 rounded-full border border-success-subtle-border bg-success-subtle-bg px-2.5 py-0.5 font-mono text-[11px] font-medium text-success-subtle-text"
              >
                <span class="h-1.5 w-1.5 rounded-full bg-success-subtle-text" />
                {online.count()} online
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
            <Button variant="unstyled" size="none"
              type="button"
              ref={motionPress()}
              onClick={() => (conn.status() === "connected" ? conn.disconnect() : conn.connect())}
              class={_CN(
                "inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors",
                conn.status() === "connected"
                  ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-700 hover:bg-emerald-500/25 dark:text-emerald-300"
                  : "border-warning-subtle-border bg-warning-subtle-bg text-warning-subtle-text",
              )}
            >
              {conn.status() === "connected" ? "Socket Connected" : "Reconnect Socket"}
            </Button>
          </div>
        </header>

        {/* Search Bar & Category Filter Pills */}
        <div class="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div class="flex flex-wrap items-center gap-1.5">
            <For each={CATEGORIES}>
              {(cat) => (
                <Button variant="unstyled" size="none"
                  type="button"
                  onClick={() => setFilter(cat)}
                  class={_CN(
                    "rounded-full border px-3 py-1 text-xs font-medium transition-colors cursor-pointer",
                    filter() === cat
                      ? "border-primary-subtle-border bg-primary-subtle-bg text-primary-600 dark:text-primary-300"
                      : "border-border bg-bg-surface text-text-secondary hover:border-border-strong hover:text-text-primary",
                  )}
                >
                  {cat}
                </Button>
              )}
            </For>
          </div>

          <div class="relative flex w-full items-center sm:w-72">
            <svg
              aria-hidden="true"
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              class="pointer-events-none absolute left-3 text-text-tertiary"
            >
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.3-4.3" />
            </svg>
            <Input.Field
              ref={(el: HTMLElement) => {
                searchInputRef = el as HTMLInputElement;
              }}
              type="search"
              value={query()}
              onInput={(e) => setQuery(e.currentTarget.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  if (query()) setQuery("");
                  else e.currentTarget.blur();
                }
              }}
              placeholder="Search realtime primitives..."
              aria-label="Search realtime primitives (⌘K)"
              class="w-full rounded-lg border border-border bg-bg-surface py-1.5 pr-12 pl-8 text-xs text-text-primary placeholder:text-text-tertiary outline-none transition-colors focus:border-primary-500"
            />
            <Show
              when={query().length > 0}
              fallback={
                <kbd
                  aria-hidden="true"
                  class="pointer-events-none absolute right-2.5 rounded border border-border bg-bg-surface-2 px-1.5 py-0.5 font-mono text-[10px] leading-none text-text-tertiary"
                >
                  ⌘K
                </kbd>
              }
            >
              <Button variant="unstyled" size="none"
                type="button"
                onClick={() => {
                  setQuery("");
                  searchInputRef?.focus();
                }}
                aria-label="Clear search"
                title="Clear search"
                class="absolute right-2 inline-flex h-5 w-5 items-center justify-center rounded border border-border-subtle bg-bg-surface-2 text-text-tertiary transition-colors hover:border-border-strong hover:text-text-primary cursor-pointer"
              >
                <svg
                  width="11"
                  height="11"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2.2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                >
                  <path d="M18 6 6 18" />
                  <path d="m6 6 12 12" />
                </svg>
              </Button>
            </Show>
          </div>
        </div>

        <Show when={query().trim().length > 0 || filter() !== "All"}>
          <div class="mb-4 flex items-center justify-between text-xs text-text-tertiary">
            <span>
              Showing <strong class="font-medium text-text-primary">{visible().length}</strong> of{" "}
              {REALTIME_PRIMITIVES.length} primitives
            </span>
            <Button variant="unstyled" size="none"
              type="button"
              onClick={() => {
                setQuery("");
                setFilter("All");
              }}
              class="text-xs font-medium text-primary-600 hover:underline dark:text-primary-300 cursor-pointer"
            >
              Reset filters
            </Button>
          </div>
        </Show>

        {/* Clean Card Grid */}
        <Show
          when={visible().length > 0}
          fallback={
            <div class="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-bg-surface/60 px-6 py-14 text-center">
              <p class="text-sm font-medium text-text-primary">
                No realtime primitives match "{query()}"
              </p>
              <p class="mt-1 text-xs text-text-secondary">
                Try searching by primitive name (e.g. createLiveStream), concept (lock, rpc, offline), or clear filters.
              </p>
              <Button variant="unstyled" size="none"
                type="button"
                onClick={() => {
                  setQuery("");
                  setFilter("All");
                  searchInputRef?.focus();
                }}
                class="mt-4 rounded-md border border-border bg-bg-surface px-3 py-1.5 text-xs font-medium text-text-primary hover:border-border-strong cursor-pointer"
              >
                Clear search &amp; filters
              </Button>
            </div>
          }
        >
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
                        class={_CN(
                          "shrink-0 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[10px] font-medium",
                          categoryBadgeClass(item.category),
                        )}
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
        </Show>
      </div>
    </div>
  );
}

function LiveLeaderDemo() {
  const conn = createRealtimeConnection({ channelName: "solidui-realtime-lab" });
  const leader = createLiveLeader(conn.clientId, 5000, conn);
  return (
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
          <div class="mt-0.5 font-mono text-xs font-semibold text-emerald-500 tabular-nums">
            {(leader.leaseLeftMs() / 1000).toFixed(1)}s
          </div>
        </div>
      </div>
      <div class="flex flex-wrap gap-2">
        <Button variant="unstyled" size="none"
          type="button"
          onClick={() => leader.claimLeadership(conn.clientId)}
          class="rounded-md border border-border bg-bg-surface-2 px-3 py-1.5 text-xs font-medium text-text-primary cursor-pointer"
        >
          Claim Self ({conn.clientId})
        </Button>
        <Button variant="unstyled" size="none"
          type="button"
          onClick={() => leader.claimLeadership(`edge-worker-${leader.term() + 1}`)}
          class="rounded-md border border-border bg-bg-surface-2 px-3 py-1.5 text-xs font-medium text-text-secondary cursor-pointer"
        >
          Failover to Peer
        </Button>
      </div>
    </div>
  );
}

function LiveRateLimiterDemo() {
  const limiter = createLiveRateLimiter(5, 1400);
  const [acceptedHits, setAcceptedHits] = createSignal(0);
  return (
    <div class="flex flex-col gap-3">
      <div class="flex items-center justify-between rounded-lg border border-border-subtle bg-bg-surface-2/40 p-3.5">
        <div class="flex items-center gap-1.5">
          <For each={Array.from({ length: limiter.capacity })}>
            {(_, idx) => (
              <span
                class={_CN(
                  "h-3 w-6 rounded-sm border transition-colors",
                  idx() < limiter.tokens() ? "border-emerald-500/40 bg-emerald-500" : "border-border-subtle bg-bg-surface",
                )}
              />
            )}
          </For>
        </div>
        <span class="font-mono text-xs text-text-secondary tabular-nums">
          {limiter.tokens()}/{limiter.capacity} tokens
        </span>
      </div>
      <div class="flex items-center justify-between">
        <span class="font-mono text-[11px] text-text-tertiary">
          Accepted: {acceptedHits()} · Blocked: {limiter.blockedCount()}
        </span>
        <Button variant="unstyled" size="none"
          type="button"
          onClick={() => {
            if (limiter.tryConsume()) setAcceptedHits((n) => n + 1);
          }}
          class="rounded-md border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-500/25 dark:text-emerald-300 cursor-pointer"
        >
          Burst Request
        </Button>
      </div>
    </div>
  );
}

function LiveLockDemo(props: {
  stream: ReturnType<typeof createLiveStream<number>>;
  doubledTasks: Accessor<number>;
}) {
  const conn = createRealtimeConnection({ channelName: "solidui-realtime-lab" });
  const lock = createLiveLock("deploy-pipeline", 4500, conn);
  const [replayAnchor, setReplayAnchor] = createSignal(0);
  return (
    <div class="flex flex-col gap-3">
      <div class="flex items-center justify-between rounded-lg border border-border-subtle bg-bg-surface-2/40 p-3">
        <div class="text-xs">
          <div class="text-text-tertiary">Lock Holder (TTL {(lock.ttlLeftMs() / 1000).toFixed(1)}s)</div>
          <div class="mt-0.5 font-mono font-semibold text-text-primary">{lock.holder() ?? "unlocked"}</div>
        </div>
        <div class="flex gap-1.5">
          <Button variant="unstyled" size="none"
            type="button"
            onClick={() => lock.acquire(conn.clientId)}
            class="rounded-md border border-border bg-bg-surface px-2.5 py-1 text-xs font-medium text-text-primary cursor-pointer"
          >
            Acquire
          </Button>
          <Button variant="unstyled" size="none"
            type="button"
            onClick={() => lock.release()}
            class="rounded-md border border-border bg-bg-surface px-2.5 py-1 text-xs font-medium text-text-secondary cursor-pointer"
          >
            Release
          </Button>
        </div>
      </div>
      <div class="flex items-center justify-between rounded-lg border border-border-subtle bg-bg-surface-2/30 px-3 py-2 text-xs">
        <span class="text-text-secondary">
          Projected 2x: <strong class="font-mono text-emerald-500">{props.doubledTasks()}</strong>
        </span>
        <Button variant="unstyled" size="none"
          type="button"
          onClick={() => setReplayAnchor(Math.max(0, props.stream.seq() - 2))}
          class="font-mono text-[11px] text-text-tertiary cursor-pointer"
        >
          Replay missed: {props.stream.replaySince(replayAnchor()).length}
        </Button>
      </div>
    </div>
  );
}

function LiveCronDemo() {
  const conn = createRealtimeConnection({ channelName: "solidui-realtime-lab" });
  const leader = createLiveLeader(conn.clientId, 5000, conn);
  const cron = createLiveCron("cleanup-stale-sessions", 2000, leader.isLeader);
  return (
    <div class="flex flex-col gap-3">
      <div class="grid grid-cols-3 gap-2.5">
        <div class="rounded-lg border border-border-subtle bg-bg-surface-2/40 p-3">
          <div class="text-[10px] text-text-tertiary">Job Runs</div>
          <div class="mt-0.5 font-mono text-lg font-bold text-text-primary tabular-nums">{cron.runs()}</div>
        </div>
        <div class="rounded-lg border border-border-subtle bg-bg-surface-2/40 p-3">
          <div class="text-[10px] text-text-tertiary">Leader Guard</div>
          <div class="mt-0.5 font-mono text-xs font-semibold text-emerald-500">
            {leader.isLeader() ? "Active Leader" : "Standby"}
          </div>
        </div>
        <div class="rounded-lg border border-border-subtle bg-bg-surface-2/40 p-3">
          <div class="text-[10px] text-text-tertiary">Last Run</div>
          <div class="mt-0.5 font-mono text-xs text-text-secondary">{cron.lastRunAt()}</div>
        </div>
      </div>
      <div class="flex gap-2">
        <Button variant="unstyled" size="none"
          type="button"
          onClick={() => cron.setActive((a) => !a)}
          class="rounded-md border border-border bg-bg-surface-2 px-3 py-1.5 text-xs font-medium text-text-primary cursor-pointer"
        >
          {cron.active() ? "Pause Cron" : "Resume Cron"}
        </Button>
      </div>
    </div>
  );
}

function RealtimeInteractiveDemo(props: { slug: string }) {
  const conn = createRealtimeConnection({ channelName: "solidui-realtime-lab" });
  const stream = createLiveStream("cluster:tasks", 42, { connection: conn });

  const [rpcFail, setRpcFail] = createSignal(false);
  const [rpcHitType, setRpcHitType] = createSignal<"fresh" | "cached" | null>(null);
  const seenRpcKeys = new Set<string>();
  const [idemKey, setIdemKey] = createSignal("op-101");
  const deployRpc = createLiveRpc("deployEdge", async (payload: { region: string }) => {
    await new Promise((r) => setTimeout(r, 240));
    if (rpcFail()) throw new Error(`Edge timeout in ${payload.region}`);
    stream.patch((n) => n + 1);
    return { ok: true, region: payload.region, at: new Date().toLocaleTimeString() };
  });

  const room = createLiveRoom("design-ops", { name: "You", color: "#10b981" }, conn);
  const [chatInput, setChatInput] = createSignal("");
  const binary = createLiveBinary("model-weights", 16 * 1024);
  const directSignal = createLiveSignal<{ note: string }>(conn.clientId, conn);
  const [targetUserId, setTargetUserId] = createSignal(conn.clientId);
  const [signalNote, setSignalNote] = createSignal("Sync schema v2");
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

  const bus = createLiveBus(conn);
  const [busChannel, setBusChannel] = createSignal("orders");
  const optimistic = createLiveOptimistic("Draft");
  const typing = createLiveTyping("You", 1600, conn);
  const board = createLiveBoard("retro", conn);
  const [noteInput, setNoteInput] = createSignal("");
  const [noteColor, setNoteColor] = createSignal("#10b981");
  const lobby = createLiveLobby("You", conn);
  const [joinCode, setJoinCode] = createSignal("K7X-9M2");
  const [lobbyRoomName, setLobbyRoomName] = createSignal("");
  const offlineQ = createLiveOfflineQueue();
  const dedup = createLiveDedupUpload();
  const [uploadBody, setUploadBody] = createSignal('{"release":"v2.0","env":"edge"}');
  const flags = createLiveFlags(conn);
  const jobs = createLiveJobs(conn);
  const [jobTitle, setJobTitle] = createSignal("Export workspace CSV");
  const denials = createLiveDenials("guest", conn);
  const chat = createLiveChat("You", "general", conn);
  const [chatDraft, setChatDraft] = createSignal("");

  return (
    <Switch fallback={<div class="text-xs text-text-secondary">Interactive preview ready.</div>}>
      <Match when={props.slug === "live-stream"}>
        <div class="flex flex-col gap-4">
          <div class="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border-subtle bg-bg-surface-2/40 p-4">
            <div class="flex items-center gap-6">
              <div>
                <div class="text-xs text-text-tertiary">Topic: cluster:tasks · seq #{stream.seq()}</div>
                <div class="mt-0.5 font-mono text-2xl font-bold text-text-primary tabular-nums">{stream.data()}</div>
              </div>
              <div class="border-l border-border-subtle pl-6">
                <div class="text-xs text-text-tertiary">Derived stream.map(2x)</div>
                <div class="mt-0.5 font-mono text-2xl font-bold text-emerald-500 tabular-nums">{doubledTasks()}</div>
              </div>
            </div>
            <div class="flex items-center gap-2">
              <Button variant="unstyled" size="none"
                type="button"
                onClick={() => stream.patch((n) => Math.max(0, n - 1))}
                class="rounded-md border border-border bg-bg-surface px-3 py-1.5 text-xs font-medium text-text-primary hover:border-border-strong cursor-pointer"
              >
                -1
              </Button>
              <Button variant="unstyled" size="none"
                type="button"
                onClick={() => stream.patch((n) => n + 1)}
                class="rounded-md border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-500/25 dark:text-emerald-300 cursor-pointer"
              >
                Publish +1
              </Button>
            </div>
          </div>

          <div class="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border-subtle bg-bg-surface-2/30 px-3 py-2 text-xs">
            <span class="font-mono text-[11px] text-text-secondary">
              Replay buffer since seq #{replayAnchor()}:{" "}
              <strong class="text-text-primary">{stream.replaySince(replayAnchor()).length} deltas</strong>
            </span>
            <Button variant="unstyled" size="none"
              type="button"
              onClick={() => setReplayAnchor(stream.seq())}
              class="rounded border border-border bg-bg-surface px-2.5 py-1 font-mono text-[11px] text-text-secondary hover:text-text-primary cursor-pointer"
            >
              Set Anchor (#{stream.seq()})
            </Button>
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
            <Input.Field
              type="text"
              value={idemKey()}
              onInput={(e) => setIdemKey(e.currentTarget.value)}
              placeholder="Idempotency key (e.g. op-101)"
              class="min-w-0 flex-1 rounded-md border border-border bg-bg-surface-2 px-3 py-1.5 font-mono text-xs text-text-primary focus:border-primary-500 focus:outline-none"
            />
            <Button variant="unstyled" size="none"
              type="button"
              onClick={() => setRpcFail((v) => !v)}
              class={_CN(
                "rounded-md border px-2.5 py-1.5 text-xs font-medium cursor-pointer",
                rpcFail()
                  ? "border-warning-subtle-border bg-warning-subtle-bg text-warning-subtle-text"
                  : "border-border bg-bg-surface-2 text-text-secondary",
              )}
            >
              {rpcFail() ? "Error Mode: ON" : "Error Mode: OFF"}
            </Button>
            <Button variant="unstyled" size="none"
              type="button"
              disabled={deployRpc.pending()}
              onClick={() => {
                const key = idemKey().trim();
                const isCached = Boolean(key && seenRpcKeys.has(key));
                void deployRpc
                  .call({ region: "iad-edge-1" }, key ? { idempotencyKey: key } : undefined)
                  .then(() => {
                    if (key) seenRpcKeys.add(key);
                    setRpcHitType(isCached ? "cached" : "fresh");
                  })
                  .catch(() => {
                    setRpcHitType(null);
                  });
              }}
              class="rounded-md border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-500/25 dark:text-emerald-300 cursor-pointer disabled:opacity-50"
            >
              {deployRpc.pending() ? "Invoking..." : "Call deployEdge()"}
            </Button>
          </div>
          <Show when={deployRpc.error()}>
            {(err) => (
              <div class="rounded-lg border border-warning-subtle-border bg-warning-subtle-bg px-3 py-2 font-mono text-xs text-warning-subtle-text">
                RPC Error: {err()}
              </div>
            )}
          </Show>
          <div class="flex items-center justify-between gap-2 rounded-lg border border-border-subtle bg-bg-surface-2/40 p-3 font-mono text-xs text-text-secondary">
            <Show when={deployRpc.lastResult()} fallback="No RPC calls yet.">
              {(res) => <span class="truncate">Result: {JSON.stringify(res())}</span>}
            </Show>
            <Show when={rpcHitType()}>
              {(hit) => (
                <span
                  class={_CN(
                    "shrink-0 rounded-full border px-2 py-0.5 text-[10px]",
                    hit() === "cached"
                      ? "border-info-subtle-border bg-info-subtle-bg text-info-subtle-text"
                      : "border-emerald-500/40 bg-emerald-500/15 text-emerald-600 dark:text-emerald-300",
                  )}
                >
                  {hit() === "cached" ? "Idempotent Cache Hit" : "Fresh Execution"}
                </span>
              )}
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
            <Input.Field
              type="text"
              value={chatInput()}
              onInput={(e) => setChatInput(e.currentTarget.value)}
              placeholder="Message #design-ops..."
              class="min-w-0 flex-1 rounded-md border border-border bg-bg-surface-2 px-3 py-1.5 text-xs text-text-primary focus:border-primary-500 focus:outline-none"
            />
            <Button variant="unstyled" size="none" type="submit" class="rounded-md border border-border bg-bg-surface-2 px-3 py-1.5 text-xs font-medium text-text-primary cursor-pointer">
              Send
            </Button>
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
            <Button variant="unstyled" size="none"
              type="button"
              disabled={binary.transferring()}
              onClick={() => void binary.sendBuffer(new Uint8Array(128 * 1024).buffer)}
              class="rounded-md border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-500/25 dark:text-emerald-300 cursor-pointer disabled:opacity-50"
            >
              {binary.transferring() ? "Streaming..." : "Stream 128 KB Buffer"}
            </Button>
          </div>
        </div>
      </Match>

      <Match when={props.slug === "live-signal"}>
        <div class="flex flex-col gap-3">
          <div class="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border-subtle bg-bg-surface-2/40 px-3 py-2 text-xs">
            <span class="text-text-tertiary">
              Your clientId: <strong class="font-mono text-text-primary">{conn.clientId}</strong>
            </span>
            <Button variant="unstyled" size="none"
              type="button"
              onClick={() => directSignal.clear()}
              class="rounded border border-border bg-bg-surface px-2 py-0.5 text-[11px] text-text-secondary hover:text-text-primary cursor-pointer"
            >
              Clear Inbox
            </Button>
          </div>
          <div class="flex flex-wrap gap-2">
            <Input.Field
              type="text"
              value={targetUserId()}
              onInput={(e) => setTargetUserId(e.currentTarget.value)}
              placeholder="Target userId"
              class="w-36 rounded-md border border-border bg-bg-surface-2 px-2.5 py-1.5 font-mono text-xs text-text-primary focus:border-primary-500 focus:outline-none"
            />
            <Input.Field
              type="text"
              value={signalNote()}
              onInput={(e) => setSignalNote(e.currentTarget.value)}
              placeholder="Payload note..."
              class="min-w-0 flex-1 rounded-md border border-border bg-bg-surface-2 px-3 py-1.5 text-xs text-text-primary focus:border-primary-500 focus:outline-none"
            />
            <Button variant="unstyled" size="none"
              type="button"
              onClick={() => directSignal.signal(targetUserId().trim() || conn.clientId, "peer:ping", { note: signalNote() })}
              class="rounded-md border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-500/25 dark:text-emerald-300 cursor-pointer"
            >
              Send Signal
            </Button>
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
        <LiveLeaderDemo />
      </Match>

      <Match when={props.slug === "live-rate-limiter"}>
        <LiveRateLimiterDemo />
      </Match>

      <Match when={props.slug === "live-lock"}>
        <LiveLockDemo stream={stream} doubledTasks={doubledTasks} />
      </Match>

      <Match when={props.slug === "prometheus-metrics"}>
        <pre class="overflow-auto rounded-lg border border-border-subtle bg-bg-base p-3.5 font-mono text-[11px] leading-relaxed text-text-secondary">
          {formatPrometheusMetrics({
            connected: conn.status() === "connected" ? 1 : 0,
            seq: stream.seq(),
            latencyMs: conn.latencyMs(),
            rateLimited: 0,
          })}
        </pre>
      </Match>

      <Match when={props.slug === "realtime-hook"}>
        <div class="flex flex-col gap-3">
          <div class="flex flex-wrap items-center gap-2">
            <For each={["admin", "member", "guest"] as const}>
              {(role) => (
                <Button variant="unstyled" size="none"
                  type="button"
                  onClick={() => setAuthRole(role)}
                  class={_CN(
                    "rounded-md border px-2.5 py-1 text-xs font-medium cursor-pointer",
                    authRole() === role ? "border-primary-subtle-border bg-primary-subtle-bg text-primary-600 dark:text-primary-300" : "border-border bg-bg-surface-2 text-text-secondary",
                  )}
                >
                  {role} {role === "guest" ? "(reject)" : ""}
                </Button>
              )}
            </For>
            <div class="ml-auto flex items-center gap-2">
              <Button variant="unstyled" size="none"
                type="button"
                onClick={() => hook.attemptUpgrade({ sessionId: "sess_94a", role: authRole() })}
                class="rounded-md border border-emerald-500/40 bg-emerald-500/15 px-3 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-500/25 dark:text-emerald-300 cursor-pointer"
              >
                Test Upgrade
              </Button>
              <Show when={hook.session()}>
                <Button variant="unstyled" size="none"
                  type="button"
                  onClick={() => hook.closeSession()}
                  class="rounded-md border border-border bg-bg-surface px-2.5 py-1 text-xs font-medium text-text-secondary hover:text-text-primary cursor-pointer"
                >
                  Close Session
                </Button>
              </Show>
            </div>
          </div>
          <div class="rounded-lg border border-border-subtle bg-bg-surface-2/40 p-3 font-mono text-xs">
            <Show when={hook.session()} fallback={<span class={hook.rejectedReason() ? "text-danger-500" : "text-text-tertiary"}>{hook.rejectedReason() ?? "No active upgraded session."}</span>}>
              {(s) => <span class="text-emerald-500">Connected: {s().id} · role={s().role}</span>}
            </Show>
          </div>
          <Show when={hook.events().length > 0}>
            <div class="max-h-24 space-y-1 overflow-y-auto rounded-lg border border-border-subtle bg-bg-surface-2/30 p-2.5 font-mono text-[11px] text-text-secondary">
              <For each={hook.events()}>{(ev) => <div>{ev}</div>}</For>
            </div>
          </Show>
        </div>
      </Match>

      <Match when={props.slug === "live-handler"}>
        <div class="flex flex-col gap-3">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <Button variant="unstyled" size="none" type="button" onClick={() => setAllowBroadcast((v) => !v)} class="rounded-md border border-border bg-bg-surface-2 px-2.5 py-1 text-xs font-medium text-text-primary cursor-pointer">
              Gate: {allowBroadcast() ? "Allow Publish" : "ctx.skip() Active"}
            </Button>
            <Button variant="unstyled" size="none"
              type="button"
              onClick={() => ctxHandler.invoke(1)}
              class="rounded-md border border-emerald-500/40 bg-emerald-500/15 px-3 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-500/25 dark:text-emerald-300 cursor-pointer"
            >
              Invoke Handler (+1)
            </Button>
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
        <LiveCronDemo />
      </Match>

      <Match when={props.slug === "live-bus"}>
        <div class="flex flex-col gap-3">
          <div class="flex flex-wrap items-center gap-2">
            <For each={["orders", "alerts", "metrics"]}>
              {(ch) => (
                <Button variant="unstyled" size="none"
                  type="button"
                  onClick={() => setBusChannel(ch)}
                  class={_CN(
                    "rounded-md border px-2.5 py-1 text-xs font-medium cursor-pointer",
                    busChannel() === ch ? "border-primary-subtle-border bg-primary-subtle-bg text-primary-600 dark:text-primary-300" : "border-border bg-bg-surface-2 text-text-secondary",
                  )}
                >
                  #{ch}
                </Button>
              )}
            </For>
            <Button variant="unstyled" size="none"
              type="button"
              onClick={() => bus.publish(busChannel(), `event @ ${new Date().toLocaleTimeString()}`)}
              class="ml-auto rounded-md border border-emerald-500/40 bg-emerald-500/15 px-3 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-500/25 dark:text-emerald-300 cursor-pointer"
            >
              Publish Event
            </Button>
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
            <Button variant="unstyled" size="none"
              type="button"
              onClick={() => void optimistic.mutate("Published v2", false)}
              class="rounded-md border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-500/25 dark:text-emerald-300 cursor-pointer"
            >
              Mutate (Commit)
            </Button>
            <Button variant="unstyled" size="none"
              type="button"
              onClick={() => void optimistic.mutate("Invalid State", true)}
              class="rounded-md border border-border bg-bg-surface-2 px-3 py-1.5 text-xs font-medium text-text-secondary hover:text-text-primary cursor-pointer"
            >
              Mutate (Fail &amp; Rollback)
            </Button>
          </div>
        </div>
      </Match>

      <Match when={props.slug === "live-typing"}>
        <div class="flex flex-col gap-3">
          <Input.Field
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
          <div class="flex flex-wrap items-center gap-2">
            <Input.Field
              type="text"
              value={noteInput()}
              onInput={(e) => setNoteInput(e.currentTarget.value)}
              placeholder="Add sticky note..."
              class="min-w-0 flex-1 rounded-md border border-border bg-bg-surface-2 px-3 py-1.5 text-xs text-text-primary focus:border-primary-500 focus:outline-none"
            />
            <div class="flex items-center gap-1">
              <For each={["#10b981", "#3b82f6", "#f59e0b", "#ec4899"]}>
                {(swatch) => (
                  <Button variant="unstyled" size="none"
                    type="button"
                    aria-label={`Select color ${swatch}`}
                    onClick={() => setNoteColor(swatch)}
                    class={_CN(
                      "h-5 w-5 rounded-full border-2 cursor-pointer transition-transform",
                      noteColor() === swatch ? "scale-110 border-text-primary" : "border-transparent",
                    )}
                    style={{ "background-color": swatch }}
                  />
                )}
              </For>
            </div>
            <Button variant="unstyled" size="none"
              type="button"
              onClick={() => {
                board.addNote(noteInput(), noteColor());
                setNoteInput("");
              }}
              class="rounded-md border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-500/25 dark:text-emerald-300 cursor-pointer"
            >
              Add Note
            </Button>
          </div>
          <div class="relative h-44 w-full overflow-hidden rounded-lg border border-border-subtle bg-bg-base">
            <For each={board.notes()}>
              {(n) => (
                <div
                  style={{ left: `${n.x}%`, top: `${n.y}%`, "border-color": n.color }}
                  class="absolute flex items-center gap-2 rounded-md border bg-bg-surface px-2.5 py-1.5 text-xs text-text-primary shadow-sm"
                >
                  <span>{n.text}</span>
                  <Button variant="unstyled" size="none"
                    type="button"
                    onClick={() => board.removeNote(n.id)}
                    class="text-text-tertiary hover:text-text-primary cursor-pointer"
                  >
                    ×
                  </Button>
                </div>
              )}
            </For>
          </div>
        </div>
      </Match>

      <Match when={props.slug === "live-lobby"}>
        <div class="flex flex-col gap-3">
          <Show when={lobby.error()}>
            {(err) => (
              <div class="rounded-lg border border-warning-subtle-border bg-warning-subtle-bg px-3 py-2 text-xs text-warning-subtle-text">
                {err()}
              </div>
            )}
          </Show>

          <Show
            when={lobby.activeRoom()}
            fallback={
              <>
                <div class="flex flex-wrap items-center gap-2">
                  <Input.Field
                    type="text"
                    value={joinCode()}
                    onInput={(e) => setJoinCode(e.currentTarget.value)}
                    placeholder="K7X-9M2"
                    class="w-28 rounded-md border border-border bg-bg-surface-2 px-3 py-1.5 font-mono text-xs uppercase text-text-primary outline-none focus:border-primary-500"
                  />
                  <Button variant="unstyled" size="none"
                    type="button"
                    onClick={() => lobby.joinByCode(joinCode())}
                    class="rounded-md border border-border bg-bg-surface-2 px-3 py-1.5 text-xs font-medium text-text-primary hover:border-border-strong cursor-pointer"
                  >
                    Join Code
                  </Button>

                  <div class="ml-auto flex flex-wrap items-center gap-2">
                    <Input.Field
                      type="text"
                      value={lobbyRoomName()}
                      onInput={(e) => setLobbyRoomName(e.currentTarget.value)}
                      placeholder="New lobby name..."
                      class="w-36 rounded-md border border-border bg-bg-surface-2 px-3 py-1.5 text-xs text-text-primary outline-none focus:border-primary-500"
                    />
                    <Button variant="unstyled" size="none"
                      type="button"
                      onClick={() => {
                        lobby.createRoom(lobbyRoomName() || `Lobby #${lobby.rooms().length + 1}`);
                        setLobbyRoomName("");
                      }}
                      class="rounded-md border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-500/25 dark:text-emerald-300 cursor-pointer"
                    >
                      Create Lobby
                    </Button>
                  </div>
                </div>

                <div class="space-y-1.5">
                  <For each={lobby.rooms().filter((r) => !r.isPrivate)}>
                    {(r) => (
                      <div class="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border-subtle bg-bg-surface-2/40 px-3.5 py-2.5 text-xs">
                        <div>
                          <span class="font-medium text-text-primary">{r.name}</span>{" "}
                          <span class="font-mono text-[11px] text-text-tertiary">· Host: {r.owner}</span>
                        </div>
                        <div class="flex items-center gap-3 font-mono text-[11px]">
                          <span
                            class={_CN(
                              "rounded-full border px-2 py-0.5 text-[10px]",
                              r.status === "in-progress"
                                ? "border-info-subtle-border bg-info-subtle-bg text-info-subtle-text"
                                : "border-border-subtle bg-bg-surface text-text-tertiary",
                            )}
                          >
                            {r.status}
                          </span>
                          <span class="text-emerald-500">{r.code}</span>
                          <span class="text-text-secondary">
                            {r.players}/{r.maxPlayers}
                          </span>
                          <Button variant="unstyled" size="none"
                            type="button"
                            onClick={() => lobby.joinRoom(r.id)}
                            class="rounded border border-border bg-bg-surface px-2.5 py-1 font-sans text-[11px] font-medium text-text-primary hover:border-border-strong cursor-pointer"
                          >
                            Join
                          </Button>
                        </div>
                      </div>
                    )}
                  </For>
                </div>
              </>
            }
          >
            {(room) => {
              const isHost = () => room().members.some((m) => m.id === lobby.selfId && m.isHost);
              const selfMember = () => room().members.find((m) => m.id === lobby.selfId);

              return (
                <div class="rounded-lg border border-border-subtle bg-bg-surface-2/40 p-4">
                  <div class="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle pb-3">
                    <div>
                      <div class="flex items-center gap-2">
                        <span class="text-sm font-semibold text-text-primary">{room().name}</span>
                        <span class="rounded border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[11px] text-emerald-600 dark:text-emerald-300">
                          {room().code}
                        </span>
                        <span class="rounded-full border border-border-subtle bg-bg-surface px-2 py-0.5 font-mono text-[10px] text-text-tertiary">
                          {room().status}
                        </span>
                      </div>
                      <div class="mt-0.5 text-[11px] text-text-tertiary">
                        {room().players}/{room().maxPlayers} participants · Host: {room().owner}
                      </div>
                    </div>
                    <Button variant="unstyled" size="none"
                      type="button"
                      onClick={() => lobby.leaveRoom()}
                      class="rounded-md border border-border bg-bg-surface px-2.5 py-1 text-xs font-medium text-text-secondary hover:border-border-strong hover:text-text-primary cursor-pointer"
                    >
                      Leave Lobby
                    </Button>
                  </div>

                  <div class="mt-3 space-y-1.5">
                    <For each={room().members}>
                      {(member) => (
                        <div class="flex items-center justify-between rounded-md border border-border-subtle bg-bg-surface px-3 py-2 text-xs">
                          <div class="flex items-center gap-2">
                            <span class="font-medium text-text-primary">
                              {member.name}
                              {member.id === lobby.selfId ? " (you)" : ""}
                            </span>
                            <Show when={member.isHost}>
                              <span class="rounded border border-primary-subtle-border bg-primary-subtle-bg px-1.5 py-0.5 font-mono text-[10px] text-primary-600 dark:text-primary-300">
                                Host
                              </span>
                            </Show>
                          </div>
                          <span
                            class={_CN(
                              "rounded-full border px-2 py-0.5 font-mono text-[10px]",
                              member.ready
                                ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-600 dark:text-emerald-300"
                                : "border-border bg-bg-surface-2 text-text-tertiary",
                            )}
                          >
                            {member.ready ? "Ready" : "Waiting"}
                          </span>
                        </div>
                      )}
                    </For>
                  </div>

                  <div class="mt-3 flex flex-wrap items-center gap-2 pt-1">
                    <Button variant="unstyled" size="none"
                      type="button"
                      onClick={() => lobby.toggleReady()}
                      class="rounded-md border border-border bg-bg-surface px-3 py-1.5 text-xs font-medium text-text-primary hover:border-border-strong cursor-pointer"
                    >
                      {selfMember()?.ready ? "Mark Not Ready" : "Mark Ready"}
                    </Button>
                    <Show when={isHost()}>
                      <Button variant="unstyled" size="none"
                        type="button"
                        disabled={room().status === "in-progress"}
                        onClick={() => lobby.startRoom()}
                        class="rounded-md border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-500/25 disabled:opacity-50 dark:text-emerald-300 cursor-pointer"
                      >
                        {room().status === "in-progress" ? "Session Started" : "Start Session"}
                      </Button>
                    </Show>
                  </div>
                </div>
              );
            }}
          </Show>
        </div>
      </Match>

      <Match when={props.slug === "live-offline-queue"}>
        <div class="flex flex-col gap-3">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <Button variant="unstyled" size="none"
              type="button"
              onClick={() => offlineQ.setOnlineStatus(!offlineQ.online())}
              class={_CN(
                "rounded-md border px-3 py-1.5 text-xs font-medium cursor-pointer",
                offlineQ.online()
                  ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                  : "border-warning-subtle-border bg-warning-subtle-bg text-warning-subtle-text",
              )}
            >
              Network: {offlineQ.online() ? "Online" : "Offline (Buffering)"}
            </Button>
            <Button variant="unstyled" size="none"
              type="button"
              onClick={() => offlineQ.enqueue(`mutation_${Date.now().toString(36)}`)}
              class="rounded-md border border-border bg-bg-surface-2 px-3 py-1.5 text-xs font-medium text-text-primary cursor-pointer"
            >
              Enqueue Mutation ({offlineQ.queued().length} buffered)
            </Button>
          </div>
          <div class="grid gap-2.5 sm:grid-cols-2">
            <div class="max-h-28 space-y-1 overflow-y-auto rounded-lg border border-border-subtle bg-bg-surface-2/30 p-3 font-mono text-[11px] text-text-secondary">
              <div class="mb-1 text-[10px] uppercase tracking-wider text-text-tertiary">
                Buffered Queue ({offlineQ.queued().length})
              </div>
              <Show when={offlineQ.queued().length > 0} fallback={<span class="text-text-tertiary">Queue empty</span>}>
                <For each={offlineQ.queued()}>{(item) => <div class="text-amber-500">⏳ {item.action}</div>}</For>
              </Show>
            </div>
            <div class="max-h-28 space-y-1 overflow-y-auto rounded-lg border border-border-subtle bg-bg-surface-2/30 p-3 font-mono text-[11px] text-text-secondary">
              <div class="mb-1 text-[10px] uppercase tracking-wider text-text-tertiary">
                Sent / Flushed Log
              </div>
              <Show when={offlineQ.flushed().length > 0} fallback={<span class="text-text-tertiary">No flushed items yet</span>}>
                <For each={offlineQ.flushed()}>{(line) => <div class="text-emerald-500">{line}</div>}</For>
              </Show>
            </div>
          </div>
        </div>
      </Match>

      <Match when={props.slug === "live-dedup-upload"}>
        <div class="flex flex-col gap-3">
          <div class="flex gap-2">
            <Input.Field
              type="text"
              value={uploadBody()}
              onInput={(e) => setUploadBody(e.currentTarget.value)}
              class="min-w-0 flex-1 rounded-md border border-border bg-bg-surface-2 px-3 py-1.5 font-mono text-xs text-text-primary"
            />
            <Button variant="unstyled" size="none"
              type="button"
              onClick={() => void dedup.uploadText("payload.json", uploadBody())}
              class="rounded-md border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-500/25 dark:text-emerald-300 cursor-pointer"
            >
              Upload (SHA-256)
            </Button>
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
                <Button variant="unstyled" size="none"
                  type="button"
                  onClick={() => flags.toggle(key)}
                  class={_CN(
                    "rounded-full border px-2.5 py-0.5 font-mono text-[11px] cursor-pointer",
                    enabled
                      ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-600 dark:text-emerald-300"
                      : "border-border bg-bg-surface text-text-tertiary",
                  )}
                >
                  {enabled ? "ON" : "OFF"}
                </Button>
              </div>
            )}
          </For>
        </div>
      </Match>

      <Match when={props.slug === "live-jobs"}>
        <div class="flex flex-col gap-3">
          <div class="flex flex-wrap items-center gap-2">
            <Input.Field
              type="text"
              value={jobTitle()}
              onInput={(e) => setJobTitle(e.currentTarget.value)}
              placeholder="Job title..."
              class="min-w-0 flex-1 rounded-md border border-border bg-bg-surface-2 px-3 py-1.5 text-xs text-text-primary outline-none focus:border-primary-500"
            />
            <Button variant="unstyled" size="none"
              type="button"
              onClick={() => jobs.enqueueJob(jobTitle())}
              class="rounded-md border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-500/25 dark:text-emerald-300 cursor-pointer"
            >
              Enqueue Job
            </Button>
            <Button variant="unstyled" size="none"
              type="button"
              onClick={() => jobs.enqueueJob(`${jobTitle()} (failing)`, { shouldFail: true })}
              class="rounded-md border border-warning-subtle-border bg-warning-subtle-bg px-3 py-1.5 text-xs font-medium text-warning-subtle-text cursor-pointer"
            >
              Enqueue Failing
            </Button>
            <Button variant="unstyled" size="none"
              type="button"
              onClick={() => jobs.clearCompleted()}
              class="rounded-md border border-border bg-bg-surface-2 px-2.5 py-1.5 text-xs text-text-secondary hover:text-text-primary cursor-pointer"
            >
              Clear Done
            </Button>
          </div>

          <div class="space-y-2">
            <For each={jobs.jobs()}>
              {(job) => (
                <div class="rounded-lg border border-border-subtle bg-bg-surface-2/40 p-3 text-xs">
                  <div class="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span class="font-medium text-text-primary">{job.title}</span>
                      <span class="ml-2 font-mono text-[11px] text-text-tertiary">{job.step}</span>
                    </div>
                    <div class="flex items-center gap-2">
                      <span
                        class={_CN(
                          "rounded-full border px-2 py-0.5 font-mono text-[10px]",
                          job.status === "completed"
                            ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-600 dark:text-emerald-300"
                            : job.status === "failed" || job.status === "cancelled"
                              ? "border-warning-subtle-border bg-warning-subtle-bg text-warning-subtle-text"
                              : "border-info-subtle-border bg-info-subtle-bg text-info-subtle-text",
                        )}
                      >
                        {job.status} · {job.progress}%
                      </span>
                      <Show when={job.status === "running" || job.status === "queued"}>
                        <Button variant="unstyled" size="none"
                          type="button"
                          onClick={() => jobs.cancelJob(job.id)}
                          class="rounded border border-border bg-bg-surface px-2 py-0.5 text-[11px] text-text-secondary hover:text-text-primary cursor-pointer"
                        >
                          Cancel
                        </Button>
                      </Show>
                      <Show when={job.status === "failed" || job.status === "cancelled"}>
                        <Button variant="unstyled" size="none"
                          type="button"
                          onClick={() => jobs.retryJob(job.id)}
                          class="rounded border border-border bg-bg-surface px-2 py-0.5 text-[11px] text-text-primary hover:border-border-strong cursor-pointer"
                        >
                          Retry
                        </Button>
                      </Show>
                    </div>
                  </div>
                  <div class="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-bg-surface-2">
                    <div
                      class={_CN(
                        "h-full transition-all duration-200",
                        job.status === "failed" ? "bg-amber-500" : "bg-emerald-500",
                      )}
                      style={{ width: `${job.progress}%` }}
                    />
                  </div>
                </div>
              )}
            </For>
          </div>
        </div>
      </Match>

      <Match when={props.slug === "live-denials"}>
        <div class="flex flex-col gap-3">
          <div class="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border-subtle bg-bg-surface-2/40 p-3 text-xs">
            <div class="flex items-center gap-1.5">
              <span class="text-text-tertiary">Active Role:</span>
              <For each={["guest", "member", "admin"] as PolicyRole[]}>
                {(r) => (
                  <Button variant="unstyled" size="none"
                    type="button"
                    onClick={() => denials.setRole(r)}
                    class={_CN(
                      "rounded-full border px-2.5 py-0.5 font-mono text-[11px] cursor-pointer",
                      denials.role() === r
                        ? "border-primary-subtle-border bg-primary-subtle-bg text-primary-600 dark:text-primary-300"
                        : "border-border bg-bg-surface text-text-secondary",
                    )}
                  >
                    {r}
                  </Button>
                )}
              </For>
            </div>
            <div class="flex items-center gap-3 font-mono text-[11px]">
              <span class="text-emerald-500">Allowed: {denials.allowedCount()}</span>
              <span class="text-amber-500">Denied: {denials.deniedCount()}</span>
            </div>
          </div>

          <div class="flex flex-wrap items-center gap-2">
            <Button variant="unstyled" size="none"
              type="button"
              onClick={() => denials.attempt("read:publicFeed", "guest")}
              class="rounded-md border border-border bg-bg-surface-2 px-3 py-1.5 text-xs font-medium text-text-primary hover:border-border-strong cursor-pointer"
            >
              Read Public (guest+)
            </Button>
            <Button variant="unstyled" size="none"
              type="button"
              onClick={() => denials.attempt("chat:postMessage", "member")}
              class="rounded-md border border-border bg-bg-surface-2 px-3 py-1.5 text-xs font-medium text-text-primary hover:border-border-strong cursor-pointer"
            >
              Post Message (member+)
            </Button>
            <Button variant="unstyled" size="none"
              type="button"
              onClick={() => denials.attempt("cluster:rotateKeys", "admin")}
              class="rounded-md border border-warning-subtle-border bg-warning-subtle-bg px-3 py-1.5 text-xs font-medium text-warning-subtle-text cursor-pointer"
            >
              Rotate Keys (admin)
            </Button>
            <Button variant="unstyled" size="none"
              type="button"
              onClick={() => denials.clearLog()}
              class="ml-auto rounded-md border border-border bg-bg-surface px-2.5 py-1.5 text-xs text-text-secondary hover:text-text-primary cursor-pointer"
            >
              Clear Log
            </Button>
          </div>

          <div class="max-h-36 space-y-1.5 overflow-y-auto rounded-lg border border-border-subtle bg-bg-surface-2/30 p-3 font-mono text-[11px]">
            <Show
              when={denials.denials().length > 0}
              fallback={<span class="text-text-tertiary">No denials yet — try clicking a higher-privilege action as guest or member.</span>}
            >
              <For each={denials.denials()}>
                {(d) => (
                  <div class="rounded border border-warning-subtle-border/60 bg-warning-subtle-bg/50 px-2.5 py-1.5 text-warning-subtle-text">
                    [{d.code}] {d.reason}
                  </div>
                )}
              </For>
            </Show>
          </div>
        </div>
      </Match>

      <Match when={props.slug === "live-chat"}>
        <div class="flex flex-col gap-3">
          <div class="flex flex-wrap items-center gap-1.5">
            <For each={chat.channels()}>
              {(ch) => (
                <Button variant="unstyled" size="none"
                  type="button"
                  onClick={() => chat.switchChannel(ch)}
                  class={_CN(
                    "rounded-full border px-3 py-1 font-mono text-xs cursor-pointer transition-colors",
                    chat.activeChannel() === ch
                      ? "border-primary-subtle-border bg-primary-subtle-bg text-primary-600 dark:text-primary-300"
                      : "border-border bg-bg-surface-2 text-text-secondary hover:text-text-primary",
                  )}
                >
                  #{ch}
                </Button>
              )}
            </For>
          </div>

          <div class="max-h-48 space-y-2 overflow-y-auto rounded-lg border border-border-subtle bg-bg-surface-2/30 p-3 text-xs">
            <Show
              when={chat.messages().length > 0}
              fallback={<div class="text-text-tertiary">No messages in #{chat.activeChannel()} yet. Say hello!</div>}
            >
              <For each={chat.messages()}>
                {(m) => (
                  <div class="rounded-md border border-border-subtle bg-bg-surface p-2.5">
                    <div class="flex items-center justify-between gap-2">
                      <span class="font-semibold text-text-primary">{m.author}</span>
                      <span class="font-mono text-[10px] text-text-tertiary">#{m.channel}</span>
                    </div>
                    <p class="mt-1 text-text-secondary">{m.text}</p>
                    <div class="mt-2 flex flex-wrap items-center gap-1.5">
                      <For each={["👍", "🚀", "🔥"]}>
                        {(emoji) => (
                          <Button variant="unstyled" size="none"
                            type="button"
                            onClick={() => chat.react(m.id, emoji)}
                            class="inline-flex items-center gap-1 rounded-full border border-border-subtle bg-bg-surface-2 px-2 py-0.5 text-[11px] text-text-secondary hover:border-border-strong cursor-pointer"
                          >
                            <span>{emoji}</span>
                            <Show when={(m.reactions[emoji] ?? 0) > 0}>
                              <span class="font-mono text-[10px] text-text-primary">{m.reactions[emoji]}</span>
                            </Show>
                          </Button>
                        )}
                      </For>
                    </div>
                  </div>
                )}
              </For>
            </Show>
          </div>

          <form
            class="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              chat.sendMessage(chatDraft());
              setChatDraft("");
            }}
          >
            <Input.Field
              type="text"
              value={chatDraft()}
              onInput={(e) => setChatDraft(e.currentTarget.value)}
              placeholder={`Message #${chat.activeChannel()}...`}
              class="min-w-0 flex-1 rounded-md border border-border bg-bg-surface-2 px-3 py-1.5 text-xs text-text-primary outline-none focus:border-primary-500"
            />
            <Button variant="unstyled" size="none"
              type="submit"
              class="rounded-md border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-500/25 dark:text-emerald-300 cursor-pointer"
            >
              Send
            </Button>
          </form>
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
    { id: "how-to-test", label: "How to Test" },
    { id: "api", label: "API Reference" },
    { id: "examples", label: "Examples" },
    { id: "how-it-works", label: "How It Works" },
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
              <span class={_CN("rounded-full border px-2.5 py-0.5 text-[11px] font-medium", categoryBadgeClass(props.entry.category))}>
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
                <Button variant="unstyled" size="none"
                  type="button"
                  onClick={() => setTab("preview")}
                  class={_CN(
                    "rounded px-2.5 py-1 text-xs font-medium cursor-pointer transition-colors",
                    tab() === "preview" ? "bg-bg-surface text-text-primary shadow-sm" : "text-text-tertiary hover:text-text-primary",
                  )}
                >
                  Preview
                </Button>
                <Button variant="unstyled" size="none"
                  type="button"
                  onClick={() => setTab("code")}
                  class={_CN(
                    "rounded px-2.5 py-1 text-xs font-medium cursor-pointer transition-colors",
                    tab() === "code" ? "bg-bg-surface text-text-primary shadow-sm" : "text-text-tertiary hover:text-text-primary",
                  )}
                >
                  Code
                </Button>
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

          {/* How to Test */}
          <section id="how-to-test" class="mb-8 scroll-mt-16">
            <h2 class="mb-3 border-b border-border-subtle pb-2 text-lg font-semibold text-text-primary">
              How to Test
            </h2>
            <div class="rounded-xl border border-border-subtle bg-bg-surface p-4">
              <ol class="space-y-2.5 text-sm leading-relaxed text-text-secondary">
                <For each={props.entry.howToTest}>
                  {(step, idx) => (
                    <li class="flex items-start gap-3">
                      <span class="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-border bg-bg-surface-2 font-mono text-[11px] font-semibold text-text-primary">
                        {idx() + 1}
                      </span>
                      <span>{step}</span>
                    </li>
                  )}
                </For>
              </ol>
            </div>
          </section>

          {/* API Reference */}
          <section id="api" class="mb-8 scroll-mt-16">
            <h2 class="mb-3 border-b border-border-subtle pb-2 text-lg font-semibold text-text-primary">
              API Reference
            </h2>
            <CodeBlock title="TypeScript Signature" language="ts" showLineNumbers={false} code={props.entry.apiSignature} />

            <Show when={props.entry.params.length > 0}>
              <h3 class="mt-5 mb-2.5 text-sm font-semibold text-text-primary">Parameters</h3>
              <div class="overflow-x-auto rounded-lg border border-border bg-bg-surface">
                <table class="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr class="border-b border-border bg-bg-surface-2/60 text-text-tertiary">
                      <th class="px-3.5 py-2.5 font-medium">Name</th>
                      <th class="px-3.5 py-2.5 font-medium">Type</th>
                      <th class="px-3.5 py-2.5 font-medium">Default</th>
                      <th class="px-3.5 py-2.5 font-medium">Description</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-border-subtle">
                    <For each={props.entry.params}>
                      {(p) => (
                        <tr>
                          <td class="px-3.5 py-2.5 font-mono font-medium text-text-primary whitespace-nowrap">{p.name}</td>
                          <td class="px-3.5 py-2.5 font-mono text-primary-600 dark:text-primary-300">{p.type}</td>
                          <td class="px-3.5 py-2.5 font-mono text-text-tertiary whitespace-nowrap">{p.defaultVal}</td>
                          <td class="px-3.5 py-2.5 text-text-secondary leading-relaxed">{p.description}</td>
                        </tr>
                      )}
                    </For>
                  </tbody>
                </table>
              </div>
            </Show>

            <Show when={props.entry.returns.length > 0}>
              <h3 class="mt-5 mb-2.5 text-sm font-semibold text-text-primary">Returned Signals &amp; Methods</h3>
              <div class="overflow-x-auto rounded-lg border border-border bg-bg-surface">
                <table class="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr class="border-b border-border bg-bg-surface-2/60 text-text-tertiary">
                      <th class="px-3.5 py-2.5 font-medium">Property</th>
                      <th class="px-3.5 py-2.5 font-medium">Type</th>
                      <th class="px-3.5 py-2.5 font-medium">Description</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-border-subtle">
                    <For each={props.entry.returns}>
                      {(r) => (
                        <tr>
                          <td class="px-3.5 py-2.5 font-mono font-medium text-text-primary whitespace-nowrap">{r.name}</td>
                          <td class="px-3.5 py-2.5 font-mono text-emerald-600 dark:text-emerald-300">{r.type}</td>
                          <td class="px-3.5 py-2.5 text-text-secondary leading-relaxed">{r.description}</td>
                        </tr>
                      )}
                    </For>
                  </tbody>
                </table>
              </div>
            </Show>
          </section>

          {/* Examples */}
          <section id="examples" class="mb-8 scroll-mt-16">
            <h2 class="mb-3 border-b border-border-subtle pb-2 text-lg font-semibold text-text-primary">
              Examples
            </h2>
            <div class="space-y-6">
              <For each={props.entry.examples}>
                {(ex) => (
                  <div>
                    <h3 class="text-sm font-semibold text-text-primary">{ex.title}</h3>
                    <p class="mt-1 mb-2.5 text-xs leading-relaxed text-text-secondary">{ex.description}</p>
                    <CodeBlock title={ex.title} language="tsx" showLineNumbers={false} code={ex.code} />
                  </div>
                )}
              </For>
            </div>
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

          {/* Use Cases */}
          <section id="use-cases" class="mb-8 scroll-mt-16">
            <h2 class="mb-3 border-b border-border-subtle pb-2 text-lg font-semibold text-text-primary">
              Use Cases
            </h2>
            <div class="grid gap-3 sm:grid-cols-2">
              <For each={props.entry.useCases}>
                {(item) => (
                  <div class="rounded-xl border border-border-subtle bg-bg-surface p-4">
                    <h3 class="text-sm font-semibold text-text-primary">{item.title}</h3>
                    <p class="mt-1 text-xs leading-relaxed text-text-secondary">{item.description}</p>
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
                class={_CN(
                  "block border-l-2 py-1.5 pl-3 text-xs no-underline transition-colors hover:no-underline",
                  i() === 0
                    ? "border-text-primary font-medium text-text-primary"
                    : "border-transparent text-text-tertiary hover:text-text-primary",
                )}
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

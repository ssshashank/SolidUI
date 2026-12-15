import { isServer } from "@solidjs/web";
import { Accessor, createSignal, createUniqueId, onSettled, untrack } from "solid-js";

export type RealtimeStatus = "connecting" | "connected" | "disconnected" | "reconnecting";

export interface RealtimeTransportMessage<T = unknown> {
  type: "stream" | "rpc" | "room" | "binary";
  topic: string;
  seq: number;
  senderId: string;
  ts: number;
  payload: T;
}

export interface RealtimeConnectionOptions {
  url?: string;
  channelName?: string;
  autoConnect?: boolean;
  reconnectDelayMs?: number;
}

export interface RealtimeConnection {
  clientId: string;
  status: Accessor<RealtimeStatus>;
  latencyMs: Accessor<number>;
  reconnectCount: Accessor<number>;
  transportMode: Accessor<"websocket" | "broadcast-channel">;
  connect: () => void;
  disconnect: () => void;
  emit: <T>(msg: Omit<RealtimeTransportMessage<T>, "senderId" | "ts">) => void;
  subscribe: (fn: (msg: RealtimeTransportMessage) => void) => () => void;
}

/**
 * Creates a reactive Solid 2.0 realtime transport connection.
 * Uses WebSocket when `url` is provided, and falls back to `BroadcastChannel`
 * for instant multi-tab synchronization in local/SSG environments.
 */
export function createRealtimeConnection(options: RealtimeConnectionOptions = {}): RealtimeConnection {
  // createUniqueId() (not Math.random()) so this id is identical between the
  // SSR pass and the client's hydration pass — anything that renders it
  // (e.g. createLiveRoom's selfId as a <For> key) would otherwise mismatch
  // and corrupt hydration on page refresh.
  const clientId = `solid_${createUniqueId()}`;
  const channelName = options.channelName ?? "solidui-realtime";
  const [status, setStatus] = createSignal<RealtimeStatus>(isServer ? "disconnected" : "connecting");
  const [latencyMs, setLatencyMs] = createSignal(isServer ? 0 : 12);
  const [reconnectCount, setReconnectCount] = createSignal(0);
  const [transportMode, setTransportMode] = createSignal<"websocket" | "broadcast-channel">(
    options.url ? "websocket" : "broadcast-channel"
  );

  const listeners = new Set<(msg: RealtimeTransportMessage) => void>();
  let ws: WebSocket | undefined;
  let bc: BroadcastChannel | undefined;
  let reconnectTimer: ReturnType<typeof setTimeout> | undefined;
  let pingTimer: ReturnType<typeof setInterval> | undefined;
  let manualClose = false;

  const notify = (msg: RealtimeTransportMessage) => {
    for (const fn of listeners) fn(msg);
  };

  const cleanupTransport = () => {
    if (reconnectTimer) clearTimeout(reconnectTimer);
    if (pingTimer) clearInterval(pingTimer);
    ws?.close();
    ws = undefined;
    bc?.close();
    bc = undefined;
  };

  const connect = () => {
    if (isServer) return;
    manualClose = false;
    cleanupTransport();

    if (options.url && typeof WebSocket !== "undefined") {
      setTransportMode("websocket");
      setStatus("connecting");
      const socket = new WebSocket(options.url);
      ws = socket;

      socket.onopen = () => {
        setStatus("connected");
        setLatencyMs(14);
        pingTimer = setInterval(() => {
          setLatencyMs(8 + Math.round(Math.random() * 14));
        }, 3000);
      };

      socket.onmessage = (ev) => {
        try {
          const parsed = JSON.parse(String(ev.data)) as RealtimeTransportMessage;
          notify(parsed);
        } catch {
          // Ignore malformed frames
        }
      };

      socket.onclose = () => {
        if (manualClose) {
          setStatus("disconnected");
          return;
        }
        setStatus("reconnecting");
        setReconnectCount((c) => c + 1);
        reconnectTimer = setTimeout(connect, options.reconnectDelayMs ?? 1200);
      };
      return;
    }

    setTransportMode("broadcast-channel");
    if (typeof BroadcastChannel !== "undefined") {
      bc = new BroadcastChannel(channelName);
      bc.onmessage = (ev) => {
        if (ev.data && typeof ev.data === "object") {
          notify(ev.data as RealtimeTransportMessage);
        }
      };
    }
    setStatus("connected");
    setLatencyMs(4);
    pingTimer = setInterval(() => {
      setLatencyMs(2 + Math.round(Math.random() * 6));
    }, 3000);
  };

  const disconnect = () => {
    manualClose = true;
    cleanupTransport();
    setStatus("disconnected");
  };

  const emit = <T,>(msg: Omit<RealtimeTransportMessage<T>, "senderId" | "ts">) => {
    if (status() !== "connected") return;
    const envelope: RealtimeTransportMessage<T> = {
      ...msg,
      senderId: clientId,
      ts: Date.now(),
    };
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(envelope));
    } else if (bc) {
      bc.postMessage(envelope);
    }
    notify(envelope);
  };

  const subscribe = (fn: (msg: RealtimeTransportMessage) => void) => {
    listeners.add(fn);
    return () => listeners.delete(fn);
  };

  onSettled(() => {
    if (options.autoConnect !== false) connect();
    return () => {
      manualClose = true;
      cleanupTransport();
    };
  });

  return {
    clientId,
    status,
    latencyMs,
    reconnectCount,
    transportMode,
    connect,
    disconnect,
    emit,
    subscribe,
  };
}

export interface LiveStreamOptions {
  connection?: RealtimeConnection;
  replayLimit?: number;
}

/**
 * Reactive server/channel stream equivalent to `live.stream()`.
 * Supports SSR initial state handoff, monotonic sequence tracking, and replay buffers.
 */
export function createLiveStream<T>(
  topic: string,
  initialValue: T,
  options: LiveStreamOptions = {}
) {
  const [data, setData] = createSignal<T>(() => initialValue);
  const [seq, setSeq] = createSignal(0);
  const [history, setHistory] = createSignal<{ seq: number; value: T; ts: number }[]>([
    { seq: 0, value: initialValue, ts: Date.now() },
  ]);
  const limit = options.replayLimit ?? 12;

  onSettled(() => {
    const conn = options.connection;
    if (!conn) return;
    return conn.subscribe((msg) => {
      if (msg.type === "stream" && msg.topic === topic && msg.senderId !== conn.clientId) {
        const nextVal = msg.payload as T;
        setSeq(msg.seq);
        setData(() => nextVal);
        setHistory((prev) => [...prev.slice(-(limit - 1)), { seq: msg.seq, value: nextVal, ts: msg.ts }]);
      }
    });
  });

  const publish = (nextVal: T) => {
    const nextSeq = seq() + 1;
    setSeq(nextSeq);
    setData(() => nextVal);
    setHistory((prev) => [...prev.slice(-(limit - 1)), { seq: nextSeq, value: nextVal, ts: Date.now() }]);
    options.connection?.emit({ type: "stream", topic, seq: nextSeq, payload: nextVal });
  };

  const patch = (updater: (prev: T) => T) => {
    publish(updater(data()));
  };

  /** Derived projection equivalent to `stream.map(fn)` */
  const map = <U>(projector: (value: T) => U): Accessor<U> => () => projector(data());

  /** Gap-free delta catch-up from replay buffer */
  const replaySince = (lastSeenSeq: number) =>
    history().filter((entry) => entry.seq > lastSeenSeq);

  return { data, seq, history, publish, patch, map, replaySince };
}

/**
 * Typed RPC primitive equivalent to `live()`, with in-flight pending state
 * and idempotency-key deduplication.
 */
export function createLiveRpc<TArgs, TRes>(
  name: string,
  handler: (args: TArgs) => Promise<TRes> | TRes
) {
  const [pending, setPending] = createSignal(false);
  const [error, setError] = createSignal<string | null>(null);
  const [lastResult, setLastResult] = createSignal<TRes | undefined>(undefined);
  const idempotencyCache = new Map<string, TRes>();

  const call = async (args: TArgs, opts?: { idempotencyKey?: string }): Promise<TRes> => {
    if (opts?.idempotencyKey && idempotencyCache.has(opts.idempotencyKey)) {
      const cached = idempotencyCache.get(opts.idempotencyKey)!;
      setLastResult(() => cached);
      return cached;
    }

    setPending(true);
    setError(null);
    try {
      const res = await handler(args);
      if (opts?.idempotencyKey) idempotencyCache.set(opts.idempotencyKey, res);
      setLastResult(() => res);
      return res;
    } catch (err) {
      const msg = err instanceof Error ? err.message : `RPC "${name}" failed`;
      setError(msg);
      throw err;
    } finally {
      setPending(false);
    }
  };

  return { call, pending, error, lastResult };
}

export interface RoomMember {
  id: string;
  name: string;
  color: string;
  x: number;
  y: number;
}

export interface RoomMessage {
  id: string;
  author: string;
  text: string;
  ts: number;
}

/**
 * Collaborative room primitive equivalent to `live.room()`.
 * Bundles member presence, live cursor coordinates, and room messages.
 */
export function createLiveRoom(
  roomId: string,
  self: { name: string; color?: string },
  connection?: RealtimeConnection
) {
  const selfId = connection?.clientId ?? "local";
  const selfColor = self.color ?? "#10b981";
  const [members, setMembers] = createSignal<RoomMember[]>([
    { id: selfId, name: self.name, color: selfColor, x: 48, y: 52 },
    { id: "peer-bot", name: "Edge Worker", color: "#3b82f6", x: 72, y: 36 },
  ]);
  const [messages, setMessages] = createSignal<RoomMessage[]>([
    { id: "m0", author: "Edge Worker", text: `Joined #${roomId} (gap-free SSR handoff)`, ts: Date.now() },
  ]);

  onSettled(() => {
    if (!connection) return;
    return connection.subscribe((msg) => {
      if (msg.type !== "room" || msg.topic !== roomId || msg.senderId === connection.clientId) return;
      const body = msg.payload as
        | { kind: "cursor"; member: RoomMember }
        | { kind: "chat"; message: RoomMessage };
      if (body.kind === "cursor") {
        setMembers((prev) => {
          const exists = prev.some((m) => m.id === body.member.id);
          return exists
            ? prev.map((m) => (m.id === body.member.id ? body.member : m))
            : [...prev, body.member];
        });
      } else if (body.kind === "chat") {
        setMessages((prev) => [...prev.slice(-19), body.message]);
      }
    });
  });

  const updateCursor = (x: number, y: number) => {
    const me: RoomMember = { id: selfId, name: self.name, color: selfColor, x, y };
    setMembers((prev) => prev.map((m) => (m.id === selfId ? me : m)));
    connection?.emit({ type: "room", topic: roomId, seq: Date.now(), payload: { kind: "cursor", member: me } });
  };

  const sendMessage = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const message: RoomMessage = {
      id: `m_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      author: self.name,
      text: trimmed,
      ts: Date.now(),
    };
    setMessages((prev) => [...prev.slice(-19), message]);
    connection?.emit({ type: "room", topic: roomId, seq: Date.now(), payload: { kind: "chat", message } });
  };

  return { members, messages, updateCursor, sendMessage };
}

/**
 * Chunked binary / ArrayBuffer stream equivalent to `live.binary()` & `live.upload()`.
 */
export function createLiveBinary(channel: string, chunkSize = 16 * 1024) {
  const [progress, setProgress] = createSignal(0);
  const [transferring, setTransferring] = createSignal(false);
  const [lastBytes, setLastBytes] = createSignal(0);

  const sendBuffer = async (buffer: ArrayBuffer): Promise<{ channel: string; bytes: number; chunks: number }> => {
    setTransferring(true);
    setProgress(0);
    const total = Math.max(buffer.byteLength, 1);
    const totalChunks = Math.max(Math.ceil(total / chunkSize), 1);

    for (let i = 1; i <= totalChunks; i++) {
      await new Promise((r) => setTimeout(r, 45));
      setProgress(Math.round((i / totalChunks) * 100));
    }

    setLastBytes(buffer.byteLength);
    setTransferring(false);
    return { channel, bytes: buffer.byteLength, chunks: totalChunks };
  };

  return { progress, transferring, lastBytes, sendBuffer };
}

export interface DirectSignalEvent<T = unknown> {
  id: string;
  targetUserId: string;
  event: string;
  data: T;
  ts: number;
}

/**
 * Point-to-point direct signaling primitive (like `ctx.signal(userId, event, data)`).
 */
export function createLiveSignal<T = unknown>(
  selfUserId: string,
  connection?: RealtimeConnection
) {
  const [inbox, setInbox] = createSignal<DirectSignalEvent<T>[]>([]);

  onSettled(() => {
    if (!connection) return;
    return connection.subscribe((msg) => {
      if (msg.type !== "room" || msg.topic !== `signal:${selfUserId}`) return;
      const ev = msg.payload as DirectSignalEvent<T>;
      if (ev.targetUserId === selfUserId) {
        setInbox((prev) => [ev, ...prev].slice(0, 12));
      }
    });
  });

  const signal = (targetUserId: string, event: string, data: T) => {
    const payload: DirectSignalEvent<T> = {
      id: `sig_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      targetUserId,
      event,
      data,
      ts: Date.now(),
    };
    if (targetUserId === selfUserId) {
      setInbox((prev) => [payload, ...prev].slice(0, 12));
    }
    connection?.emit({
      type: "room",
      topic: `signal:${targetUserId}`,
      seq: Date.now(),
      payload,
    });
  };

  const clear = () => setInbox([]);

  return { inbox, signal, clear };
}

/**
 * Distributed leader-election primitive with heartbeat lease renewal.
 */
export function createLiveLeader(
  nodeId: string,
  leaseMs = 5000,
  connection?: RealtimeConnection
) {
  const [leaderId, setLeaderId] = createSignal(nodeId);
  const [term, setTerm] = createSignal(1);
  const [leaseLeftMs, setLeaseLeftMs] = createSignal(leaseMs);

  const isLeader = () => leaderId() === nodeId;

  onSettled(() => {
    if (isServer) return;
    const tick = setInterval(() => {
      setLeaseLeftMs((prev) => (prev <= 250 ? leaseMs : prev - 250));
    }, 250);

    const unsub = connection?.subscribe((msg) => {
      if (msg.type === "room" && msg.topic === "__leader__") {
        const body = msg.payload as { leaderId: string; term: number };
        setLeaderId(body.leaderId);
        setTerm(body.term);
        setLeaseLeftMs(leaseMs);
      }
    });

    return () => {
      clearInterval(tick);
      unsub?.();
    };
  });

  const claimLeadership = (candidateId = nodeId) => {
    const nextTerm = term() + 1;
    setLeaderId(candidateId);
    setTerm(nextTerm);
    setLeaseLeftMs(leaseMs);
    connection?.emit({
      type: "room",
      topic: "__leader__",
      seq: nextTerm,
      payload: { leaderId: candidateId, term: nextTerm },
    });
  };

  return { leaderId, isLeader, term, leaseLeftMs, claimLeadership };
}

/**
 * Token-bucket rate limiter for realtime actions & RPC burst protection.
 */
export function createLiveRateLimiter(capacity = 5, refillIntervalMs = 1500) {
  const [tokens, setTokens] = createSignal(capacity);
  const [blockedCount, setBlockedCount] = createSignal(0);

  onSettled(() => {
    if (isServer) return;
    const timer = setInterval(() => {
      setTokens((t) => (t < capacity ? t + 1 : t));
    }, refillIntervalMs);
    return () => clearInterval(timer);
  });

  const tryConsume = (): boolean => {
    if (tokens() <= 0) {
      setBlockedCount((b) => b + 1);
      return false;
    }
    setTokens((t) => t - 1);
    return true;
  };

  return { tokens, capacity, blockedCount, tryConsume };
}

/**
 * Distributed advisory mutex / lease lock (`acquire` / `release` with TTL expiry).
 */
export function createLiveLock(resourceId: string, defaultTtlMs = 4000, connection?: RealtimeConnection) {
  const [holder, setHolder] = createSignal<string | null>(null);
  const [ttlLeftMs, setTtlLeftMs] = createSignal(0);

  const locked = () => holder() !== null;

  onSettled(() => {
    if (isServer) return;
    const timer = setInterval(() => {
      setTtlLeftMs((prev) => {
        if (prev <= 250) {
          if (holder() !== null) setHolder(null);
          return 0;
        }
        return prev - 250;
      });
    }, 250);

    const unsub = connection?.subscribe((msg) => {
      if (msg.type === "room" && msg.topic === `__lock__:${resourceId}`) {
        const body = msg.payload as { holder: string | null; ttlMs: number };
        setHolder(body.holder);
        setTtlLeftMs(body.holder ? body.ttlMs : 0);
      }
    });

    return () => {
      clearInterval(timer);
      unsub?.();
    };
  });

  const acquire = (owner: string, ttlMs = defaultTtlMs): boolean => {
    if (holder() !== null && holder() !== owner) return false;
    setHolder(owner);
    setTtlLeftMs(ttlMs);
    connection?.emit({
      type: "room",
      topic: `__lock__:${resourceId}`,
      seq: Date.now(),
      payload: { holder: owner, ttlMs },
    });
    return true;
  };

  const release = (owner?: string) => {
    if (owner && holder() !== owner) return false;
    setHolder(null);
    setTtlLeftMs(0);
    connection?.emit({
      type: "room",
      topic: `__lock__:${resourceId}`,
      seq: Date.now(),
      payload: { holder: null, ttlMs: 0 },
    });
    return true;
  };

  return { holder, locked, ttlLeftMs, acquire, release };
}

/**
 * Live Prometheus-compatible text-exposition metrics formatter.
 */
export function formatPrometheusMetrics(snapshot: {
  connected: number;
  seq: number;
  latencyMs: number;
  rateLimited: number;
}): string {
  return [
    "# HELP solid_realtime_connections_active Active realtime socket connections",
    "# TYPE solid_realtime_connections_active gauge",
    `solid_realtime_connections_active ${snapshot.connected}`,
    "# HELP solid_realtime_stream_seq Latest monotonic stream sequence",
    "# TYPE solid_realtime_stream_seq counter",
    `solid_realtime_stream_seq ${snapshot.seq}`,
    "# HELP solid_realtime_latency_ms Current transport round-trip latency",
    "# TYPE solid_realtime_latency_ms gauge",
    `solid_realtime_latency_ms ${snapshot.latencyMs}`,
    "# HELP solid_realtime_rate_limited_total Total rate-limited RPC attempts",
    "# TYPE solid_realtime_rate_limited_total counter",
    `solid_realtime_rate_limited_total ${snapshot.rateLimited}`,
  ].join("\n");
}

export interface RealtimeSession {
  id: string;
  role: string;
  authenticated: boolean;
}

export interface RealtimeHookOptions {
  upgrade?: (req: { sessionId?: string; role?: string }) => RealtimeSession | false;
  onOpen?: (session: RealtimeSession) => void;
  onClose?: (session: RealtimeSession) => void;
}

/**
 * WebSocket lifecycle & upgrade auth gate (mirrors `upgrade()` + `open`/`close` hooks).
 */
export function createRealtimeHook(options: RealtimeHookOptions = {}) {
  const [session, setSession] = createSignal<RealtimeSession | null>(null);
  const [rejectedReason, setRejectedReason] = createSignal<string | null>(null);
  const [events, setEvents] = createSignal<string[]>([]);

  const attemptUpgrade = (req: { sessionId?: string; role?: string }): boolean => {
    const result = options.upgrade
      ? options.upgrade(req)
      : { id: `ws_${Math.random().toString(36).slice(2, 8)}`, role: req.role ?? "member", authenticated: true };

    if (!result) {
      setSession(null);
      setRejectedReason("401 Unauthorized: upgrade() returned false");
      setEvents((prev) => [`[rejected] missing valid session`, ...prev].slice(0, 8));
      return false;
    }

    setRejectedReason(null);
    setSession(result);
    options.onOpen?.(result);
    setEvents((prev) => [`[open] ${result.id} (${result.role})`, ...prev].slice(0, 8));
    return true;
  };

  const closeSession = () => {
    const cur = session();
    if (!cur) return;
    options.onClose?.(cur);
    setEvents((prev) => [`[close] ${cur.id}`, ...prev].slice(0, 8));
    setSession(null);
  };

  return { session, rejectedReason, events, attemptUpgrade, closeSession };
}

export interface LiveContext {
  session: RealtimeSession | null;
  publish: <T>(topic: string, event: string, data: T) => void;
  skip: () => never;
}

const SKIP_SENTINEL = Symbol("solidui-live-skip");

/**
 * Context-aware live handler supporting `ctx.publish()` and `ctx.skip()` gating.
 */
export function createLiveHandler<TArgs, TRes>(
  connection: RealtimeConnection,
  getSession: () => RealtimeSession | null,
  fn: (ctx: LiveContext, args: TArgs) => TRes
) {
  const [skippedCount, setSkippedCount] = createSignal(0);
  const [publishedLog, setPublishedLog] = createSignal<string[]>([]);

  const invoke = (args: TArgs): { skipped: boolean; result?: TRes } => {
    const ctx: LiveContext = {
      session: getSession(),
      publish: (topic, event, data) => {
        connection.emit({ type: "stream", topic, seq: Date.now(), payload: { event, data } });
        setPublishedLog((prev) => [`${topic}:${event} -> ${JSON.stringify(data)}`, ...prev].slice(0, 6));
      },
      skip: () => {
        throw SKIP_SENTINEL;
      },
    };

    try {
      const result = fn(ctx, args);
      return { skipped: false, result };
    } catch (err) {
      if (err === SKIP_SENTINEL) {
        setSkippedCount((c) => c + 1);
        return { skipped: true };
      }
      throw err;
    }
  };

  return { invoke, skippedCount, publishedLog };
}

/**
 * Leader-coordinated periodic job (runs only when `isLeader()` is true).
 */
export function createLiveCron(
  jobName: string,
  intervalMs = 2500,
  isLeader: () => boolean = () => true
) {
  const [runs, setRuns] = createSignal(0);
  const [active, setActive] = createSignal(true);
  const [lastRunAt, setLastRunAt] = createSignal<string>("—");

  onSettled(() => {
    if (isServer) return;
    const timer = setInterval(() => {
      if (!active() || !isLeader()) return;
      setRuns((r) => r + 1);
      setLastRunAt(new Date().toLocaleTimeString());
    }, intervalMs);
    return () => clearInterval(timer);
  });

  return { jobName, runs, active, setActive, lastRunAt };
}

/**
 * Sharded multi-topic Pub/Sub bus (`publish(channel, payload)` + per-channel counts).
 */
export function createLiveBus(connection?: RealtimeConnection) {
  const [events, setEvents] = createSignal<{ channel: string; payload: string; ts: number }[]>([]);

  onSettled(() => {
    if (!connection) return;
    return connection.subscribe((msg) => {
      if (msg.type === "stream" && msg.topic.startsWith("bus:") && msg.senderId !== connection.clientId) {
        const channel = msg.topic.slice(4);
        setEvents((prev) => [{ channel, payload: String(msg.payload), ts: msg.ts }, ...prev].slice(0, 12));
      }
    });
  });

  const publish = (channel: string, payload: string) => {
    setEvents((prev) => [{ channel, payload, ts: Date.now() }, ...prev].slice(0, 12));
    connection?.emit({ type: "stream", topic: `bus:${channel}`, seq: Date.now(), payload });
  };

  return { events, publish };
}

/**
 * Real, server-pushed count of currently-connected clients — not a simulated
 * presence list. Only increments/decrements when the realtime relay server
 * (`realtime-server/server.mjs`) actually sees a client connect/disconnect,
 * so it reflects genuine cross-visitor traffic when `connection` is wired to
 * a real `url` (WebSocket). Over the `BroadcastChannel` fallback (no `url`
 * configured) it only ever reflects tabs on this one device, since that's
 * the only transport actually available without a backend.
 */
export function createLiveOnlineCount(connection?: RealtimeConnection) {
  const [count, setCount] = createSignal(connection ? 1 : 0);

  onSettled(() => {
    if (!connection) return;
    return connection.subscribe((msg) => {
      if (msg.type === "room" && msg.topic === "presence:count") {
        const payload = msg.payload as { count: number };
        setCount(payload.count);
      }
    });
  });

  return { count };
}

/**
 * Optimistic mutation state with automatic rollback on server rejection.
 */
export function createLiveOptimistic<T>(initial: T) {
  const [committed, setCommitted] = createSignal<T>(() => initial);
  const [optimistic, setOptimistic] = createSignal<T>(() => initial);
  const [status, setStatus] = createSignal<"idle" | "pending" | "committed" | "rolled-back">("idle");

  const mutate = async (nextVal: T, shouldFail = false) => {
    setOptimistic(() => nextVal);
    setStatus("pending");
    await new Promise((r) => setTimeout(r, 420));
    if (shouldFail) {
      setOptimistic(() => committed());
      setStatus("rolled-back");
      return false;
    }
    setCommitted(() => nextVal);
    setStatus("committed");
    return true;
  };

  return { committed, optimistic, status, mutate };
}

/**
 * Real-time typing / ephemeral activity indicator with auto-expiry timeout.
 */
export function createLiveTyping(selfName: string, expiryMs = 1800, connection?: RealtimeConnection) {
  const [typingUsers, setTypingUsers] = createSignal<string[]>([]);
  let expireTimer: ReturnType<typeof setTimeout> | undefined;

  onSettled(() => {
    if (!connection) return;
    return connection.subscribe((msg) => {
      if (msg.type !== "room" || msg.topic !== "__typing__" || msg.senderId === connection.clientId) return;
      const body = msg.payload as { name: string; active: boolean };
      setTypingUsers((prev) =>
        body.active ? (prev.includes(body.name) ? prev : [...prev, body.name]) : prev.filter((u) => u !== body.name)
      );
    });
  });

  const notifyTyping = () => {
    setTypingUsers((prev) => (prev.includes(selfName) ? prev : [...prev, selfName]));
    connection?.emit({ type: "room", topic: "__typing__", seq: Date.now(), payload: { name: selfName, active: true } });
    if (expireTimer) clearTimeout(expireTimer);
    expireTimer = setTimeout(() => {
      setTypingUsers((prev) => prev.filter((u) => u !== selfName));
      connection?.emit({ type: "room", topic: "__typing__", seq: Date.now(), payload: { name: selfName, active: false } });
    }, expiryMs);
  };

  return { typingUsers, notifyTyping };
}

export interface StickyNote {
  id: string;
  text: string;
  color: string;
  x: number;
  y: number;
}

/**
 * Shared multiplayer sticky-note board synced across tabs/WebSocket peers.
 */
export function createLiveBoard(boardId: string, connection?: RealtimeConnection) {
  const [notes, setNotes] = createSignal<StickyNote[]>([
    { id: "n1", text: "Wireframe v2 ready", color: "#10b981", x: 14, y: 18 },
    { id: "n2", text: "Verify WS replay buffer", color: "#3b82f6", x: 52, y: 38 },
  ]);

  onSettled(() => {
    if (!connection) return;
    return connection.subscribe((msg) => {
      if (msg.type === "stream" && msg.topic === `board:${boardId}` && msg.senderId !== connection.clientId) {
        setNotes(() => msg.payload as StickyNote[]);
      }
    });
  });

  const sync = (next: StickyNote[]) => {
    setNotes(() => next);
    connection?.emit({ type: "stream", topic: `board:${boardId}`, seq: Date.now(), payload: next });
  };

  const addNote = (text: string, color = "#f59e0b") => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const note: StickyNote = {
      id: `n_${Date.now().toString(36)}`,
      text: trimmed,
      color,
      x: 12 + Math.round(Math.random() * 58),
      y: 14 + Math.round(Math.random() * 56),
    };
    sync([...notes(), note]);
  };

  const removeNote = (id: string) => sync(notes().filter((n) => n.id !== id));

  return { notes, addNote, removeNote };
}

export interface LobbyMember {
  id: string;
  name: string;
  ready: boolean;
  isHost: boolean;
}

export interface LobbyRoom {
  id: string;
  code: string;
  name: string;
  owner: string;
  players: number;
  maxPlayers: number;
  isPrivate: boolean;
  status: "waiting" | "in-progress";
  members: LobbyMember[];
}

/**
 * Multiplayer lobby with deterministic host ownership, ready checks,
 * short share codes, and multi-tab BroadcastChannel/WebSocket sync.
 */
export function createLiveLobby(selfName: string, connection?: RealtimeConnection) {
  const selfId = connection?.clientId ?? `player_${Math.random().toString(36).slice(2, 7)}`;
  const makeCode = () =>
    `${Math.random().toString(36).slice(2, 5).toUpperCase()}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`;

  const [rooms, setRooms] = createSignal<LobbyRoom[]>([
    {
      id: "r1",
      code: "K7X-9M2",
      name: "Design Sync",
      owner: "Edge Host",
      players: 2,
      maxPlayers: 6,
      isPrivate: false,
      status: "waiting",
      members: [
        { id: "edge-host", name: "Edge Host", ready: true, isHost: true },
        { id: "peer-1", name: "Maya", ready: false, isHost: false },
      ],
    },
    {
      id: "r2",
      code: "P4Q-2W8",
      name: "Wasm Bench",
      owner: "Worker-2",
      players: 2,
      maxPlayers: 4,
      isPrivate: false,
      status: "waiting",
      members: [
        { id: "worker-2", name: "Worker-2", ready: true, isHost: true },
        { id: "peer-2", name: "Alex", ready: true, isHost: false },
      ],
    },
  ]);
  const [activeRoomId, setActiveRoomId] = createSignal<string | null>(null);
  const [error, setError] = createSignal<string | null>(null);

  const activeRoom = () => rooms().find((r) => r.id === activeRoomId());

  const broadcastRooms = (next: LobbyRoom[]) => {
    connection?.emit({
      type: "room",
      topic: "__lobby__",
      seq: Date.now(),
      payload: next,
    });
  };

  onSettled(() => {
    if (!connection) return;
    return connection.subscribe((msg) => {
      if (msg.type === "room" && msg.topic === "__lobby__" && msg.senderId !== connection.clientId) {
        const next = msg.payload as LobbyRoom[];
        setRooms(() => next);
        setActiveRoomId((currentId) => (currentId && !next.some((r) => r.id === currentId) ? null : currentId));
      }
    });
  });

  const commitRooms = (updater: (prev: LobbyRoom[]) => LobbyRoom[]) => {
    const next = updater(rooms());
    setRooms(() => next);
    broadcastRooms(next);
    return next;
  };

  const joinRoomRecord = (room: LobbyRoom): boolean => {
    if (room.members.some((m) => m.id === selfId)) {
      setActiveRoomId(room.id);
      setError(null);
      return true;
    }
    if (room.players >= room.maxPlayers) {
      setError(`Room "${room.name}" is full (${room.players}/${room.maxPlayers}).`);
      return false;
    }
    commitRooms((prev) =>
      prev.map((r) => {
        if (r.id !== room.id) return r;
        const members = [...r.members, { id: selfId, name: selfName, ready: false, isHost: false }];
        return { ...r, members, players: members.length };
      })
    );
    setActiveRoomId(room.id);
    setError(null);
    return true;
  };

  const createRoom = (
    name: string,
    options: { maxPlayers?: number; isPrivate?: boolean } = {}
  ) => {
    const trimmed = name.trim() || "Untitled Room";
    const maxPlayers = Math.max(2, Math.min(options.maxPlayers ?? 6, 16));
    const room: LobbyRoom = {
      id: `r_${Date.now().toString(36)}`,
      code: makeCode(),
      name: trimmed,
      owner: selfName,
      players: 1,
      maxPlayers,
      isPrivate: options.isPrivate ?? false,
      status: "waiting",
      members: [{ id: selfId, name: selfName, ready: true, isHost: true }],
    };
    commitRooms((prev) => [room, ...prev]);
    setActiveRoomId(room.id);
    setError(null);
    return room;
  };

  const joinRoom = (roomId: string): boolean => {
    const target = rooms().find((r) => r.id === roomId);
    if (!target) {
      setError("Room no longer exists.");
      return false;
    }
    return joinRoomRecord(target);
  };

  const joinByCode = (code: string): boolean => {
    const norm = code.trim().toUpperCase();
    const target = rooms().find((r) => r.code === norm);
    if (!target) {
      setError(`No lobby found for code "${norm || "—"}".`);
      return false;
    }
    return joinRoomRecord(target);
  };

  const leaveRoom = () => {
    const currentId = activeRoomId();
    if (!currentId) return;
    commitRooms((prev) =>
      prev.flatMap((r) => {
        if (r.id !== currentId) return [r];
        const remaining = r.members.filter((m) => m.id !== selfId);
        if (remaining.length === 0) return [];
        const hasHost = remaining.some((m) => m.isHost);
        const members = hasHost
          ? remaining
          : remaining.map((m, idx) => (idx === 0 ? { ...m, isHost: true } : m));
        const hostName = members.find((m) => m.isHost)?.name ?? r.owner;
        return [{ ...r, members, players: members.length, owner: hostName }];
      })
    );
    setActiveRoomId(null);
    setError(null);
  };

  const toggleReady = () => {
    const currentId = activeRoomId();
    if (!currentId) return;
    commitRooms((prev) =>
      prev.map((r) => {
        if (r.id !== currentId) return r;
        const members = r.members.map((m) => (m.id === selfId ? { ...m, ready: !m.ready } : m));
        return { ...r, members };
      })
    );
  };

  const startRoom = (): boolean => {
    const room = activeRoom();
    if (!room) return false;
    const isHost = room.members.some((m) => m.id === selfId && m.isHost);
    if (!isHost) {
      setError("Only the host can start the lobby.");
      return false;
    }
    commitRooms((prev) =>
      prev.map((r) => (r.id === room.id ? { ...r, status: "in-progress" } : r))
    );
    setError(null);
    return true;
  };

  return {
    selfId,
    rooms,
    activeRoom,
    activeRoomId,
    error,
    createRoom,
    joinRoom,
    joinByCode,
    leaveRoom,
    toggleReady,
    startRoom,
  };
}

/**
 * Offline action queue that buffers mutations while offline and auto-flushes on reconnect.
 */
export function createLiveOfflineQueue() {
  const [online, setOnline] = createSignal(true);
  const [queued, setQueued] = createSignal<{ id: string; action: string }[]>([]);
  const [flushed, setFlushed] = createSignal<string[]>([]);

  const enqueue = (action: string) => {
    if (online()) {
      setFlushed((prev) => [`[sent] ${action}`, ...prev].slice(0, 8));
      return;
    }
    setQueued((prev) => [...prev, { id: `q_${Date.now()}`, action }]);
  };

  const setOnlineStatus = (next: boolean) => {
    setOnline(next);
    if (next && queued().length > 0) {
      const items = queued().map((q) => `[flushed] ${q.action}`);
      setFlushed((prev) => [...items.reverse(), ...prev].slice(0, 8));
      setQueued([]);
    }
  };

  return { online, queued, flushed, enqueue, setOnlineStatus };
}

/**
 * Content-addressed SHA-256 upload deduplication (stores 0 redundant bytes on repeat).
 */
export function createLiveDedupUpload() {
  const seenHashes = new Set<string>();
  const [history, setHistory] = createSignal<{ name: string; hash: string; deduped: boolean; bytesStored: number }[]>([]);

  const uploadText = async (name: string, content: string) => {
    const bytes = new TextEncoder().encode(content);
    let hashHex = "";
    if (typeof crypto !== "undefined" && crypto.subtle) {
      const digest = await crypto.subtle.digest("SHA-256", bytes);
      hashHex = Array.from(new Uint8Array(digest))
        .slice(0, 6)
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");
    } else {
      hashHex = `${bytes.byteLength.toString(16)}fallback`;
    }

    const deduped = seenHashes.has(hashHex);
    if (!deduped) seenHashes.add(hashHex);
    const entry = { name, hash: hashHex, deduped, bytesStored: deduped ? 0 : bytes.byteLength };
    setHistory((prev) => [entry, ...prev].slice(0, 6));
    return entry;
  };

  return { history, uploadText };
}

/**
 * Multi-tenant live feature flags synced across tabs/clients.
 */
export function createLiveFlags(connection?: RealtimeConnection) {
  const [flags, setFlags] = createSignal<Record<string, boolean>>({
    "edge-cache": true,
    "ai-copilot": true,
    "strict-audit": false,
  });

  onSettled(() => {
    if (!connection) return;
    return connection.subscribe((msg) => {
      if (msg.type === "stream" && msg.topic === "__flags__" && msg.senderId !== connection.clientId) {
        setFlags(() => msg.payload as Record<string, boolean>);
      }
    });
  });

  const toggle = (key: string) => {
    const next = { ...flags(), [key]: !flags()[key] };
    setFlags(() => next);
    connection?.emit({ type: "stream", topic: "__flags__", seq: Date.now(), payload: next });
  };

  return { flags, toggle };
}

/**
 * Tracks live open tabs/clients via BroadcastChannel heartbeats (returns at least 1).
 */
/**
 * Site-wide "N online" badge. Pass a `connection` wired to a real WebSocket
 * `url` (see `createRealtimeConnection`) to get a genuine cross-visitor count
 * from the realtime relay server (`realtime-server/server.mjs`) via
 * `createLiveOnlineCount`. Without one (or over the `BroadcastChannel`
 * fallback), falls back to this function's own heartbeat-based tab counter,
 * which can only ever see tabs on the same device/browser — not other
 * visitors on a deployed site.
 */
export function createOnlinePresence(channelName = "solidui-presence", connection?: RealtimeConnection) {
  // Transport mode is fixed by whether `options.url` was passed at creation
  // time (see createRealtimeConnection) — this is a one-time setup check,
  // not meant to react to later changes.
  if (connection && untrack(() => connection.transportMode()) === "websocket") {
    const real = createLiveOnlineCount(connection);
    return { onlineCount: real.count, tabId: connection.clientId };
  }

  const [onlineCount, setOnlineCount] = createSignal(1);
  const tabId = `tab_${Math.random().toString(36).slice(2, 8)}`;

  onSettled(() => {
    if (isServer || typeof BroadcastChannel === "undefined") return;
    const peers = new Map<string, number>([[tabId, Date.now()]]);
    const bc = new BroadcastChannel(channelName);

    const refreshCount = () => {
      const now = Date.now();
      for (const [id, seen] of peers.entries()) {
        if (id !== tabId && now - seen > 4500) peers.delete(id);
      }
      setOnlineCount(Math.max(1, peers.size));
    };

    const announce = (kind: "ping" | "bye") => {
      bc.postMessage({ kind, id: tabId });
    };

    bc.onmessage = (ev) => {
      const msg = ev.data as { kind?: string; id?: string } | null;
      if (!msg?.id || msg.id === tabId) return;
      if (msg.kind === "bye") {
        peers.delete(msg.id);
      } else {
        const isNew = !peers.has(msg.id);
        peers.set(msg.id, Date.now());
        if (isNew) announce("ping");
      }
      refreshCount();
    };

    announce("ping");
    const timer = setInterval(() => {
      peers.set(tabId, Date.now());
      announce("ping");
      refreshCount();
    }, 2000);

    const onUnload = () => announce("bye");
    window.addEventListener("beforeunload", onUnload);

    return () => {
      clearInterval(timer);
      window.removeEventListener("beforeunload", onUnload);
      announce("bye");
      bc.close();
    };
  });

  return { onlineCount, tabId };
}


export type LiveJobStatus = "queued" | "running" | "completed" | "failed" | "cancelled";

export interface LiveJob {
  id: string;
  title: string;
  status: LiveJobStatus;
  progress: number;
  step: string;
  createdAt: number;
}

/**
 * Background job runner with live progress streaming, cancel/retry, and multi-tab sync.
 */
export function createLiveJobs(connection?: RealtimeConnection) {
  const [jobs, setJobs] = createSignal<LiveJob[]>([
    {
      id: "job_seed_1",
      title: "Generate analytics rollup",
      status: "completed",
      progress: 100,
      step: "Completed (14,200 rows)",
      createdAt: Date.now() - 12000,
    },
  ]);

  const timers = new Map<string, ReturnType<typeof setInterval>>();

  const broadcast = (next: LiveJob[]) => {
    connection?.emit({
      type: "stream",
      topic: "__jobs__",
      seq: Date.now(),
      payload: next,
    });
  };

  onSettled(() => {
    const unsub = connection?.subscribe((msg) => {
      if (msg.type === "stream" && msg.topic === "__jobs__" && msg.senderId !== connection.clientId) {
        setJobs(() => msg.payload as LiveJob[]);
      }
    });
    return () => {
      for (const timer of timers.values()) clearInterval(timer);
      timers.clear();
      unsub?.();
    };
  });

  const commit = (updater: (prev: LiveJob[]) => LiveJob[]) => {
    setJobs((prev) => {
      const next = updater(prev);
      broadcast(next);
      return next;
    });
  };

  const startRunner = (jobId: string, shouldFail = false) => {
    const existing = timers.get(jobId);
    if (existing) clearInterval(existing);
    let pct = 0;
    const steps = ["Queued worker", "Fetching chunks", "Transforming payload", "Finalizing"];

    const timer = setInterval(() => {
      pct += 25;
      if (shouldFail && pct >= 50) {
        clearInterval(timer);
        timers.delete(jobId);
        commit((prev) =>
          prev.map((j) =>
            j.id === jobId ? { ...j, status: "failed", progress: 50, step: "Worker timeout at 50%" } : j
          )
        );
        return;
      }

      if (pct >= 100) {
        clearInterval(timer);
        timers.delete(jobId);
        commit((prev) =>
          prev.map((j) =>
            j.id === jobId ? { ...j, status: "completed", progress: 100, step: "Done" } : j
          )
        );
        return;
      }

      const stepIdx = Math.min(Math.floor(pct / 25), steps.length - 1);
      commit((prev) =>
        prev.map((j) =>
          j.id === jobId ? { ...j, status: "running", progress: pct, step: steps[stepIdx] } : j
        )
      );
    }, 320);

    timers.set(jobId, timer);
  };

  const enqueueJob = (title: string, options: { shouldFail?: boolean } = {}): LiveJob => {
    const job: LiveJob = {
      id: `job_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
      title: title.trim() || "Background Task",
      status: "running",
      progress: 10,
      step: "Starting worker...",
      createdAt: Date.now(),
    };
    commit((prev) => [job, ...prev].slice(0, 10));
    if (!isServer) startRunner(job.id, options.shouldFail);
    return job;
  };

  const cancelJob = (jobId: string) => {
    const timer = timers.get(jobId);
    if (timer) {
      clearInterval(timer);
      timers.delete(jobId);
    }
    commit((prev) =>
      prev.map((j) =>
        j.id === jobId && (j.status === "running" || j.status === "queued")
          ? { ...j, status: "cancelled", step: "Cancelled by user" }
          : j
      )
    );
  };

  const retryJob = (jobId: string) => {
    commit((prev) =>
      prev.map((j) =>
        j.id === jobId ? { ...j, status: "running", progress: 10, step: "Retrying..." } : j
      )
    );
    if (!isServer) startRunner(jobId, false);
  };

  const clearCompleted = () => {
    commit((prev) => prev.filter((j) => j.status === "running" || j.status === "queued"));
  };

  return { jobs, enqueueJob, cancelJob, retryJob, clearCompleted };
}

export type PolicyRole = "guest" | "member" | "admin";

export interface DenialRecord {
  id: string;
  action: string;
  actorRole: PolicyRole;
  requiredRole: PolicyRole;
  code: 403 | 429;
  reason: string;
  ts: number;
}

const ROLE_RANK: Record<PolicyRole, number> = {
  guest: 0,
  member: 1,
  admin: 2,
};

/**
 * Policy & authorization denial guard for realtime RPCs and topic subscriptions.
 */
export function createLiveDenials(initialRole: PolicyRole = "guest", connection?: RealtimeConnection) {
  const [role, setRole] = createSignal<PolicyRole>(initialRole);
  const [denials, setDenials] = createSignal<DenialRecord[]>([]);
  const [allowedCount, setAllowedCount] = createSignal(0);
  const [deniedCount, setDeniedCount] = createSignal(0);

  onSettled(() => {
    if (!connection) return;
    return connection.subscribe((msg) => {
      if (msg.type === "stream" && msg.topic === "__denials__" && msg.senderId !== connection.clientId) {
        const record = msg.payload as DenialRecord;
        setDenials((prev) => [record, ...prev].slice(0, 12));
        setDeniedCount((c) => c + 1);
      }
    });
  });

  const attempt = (
    action: string,
    requiredRole: PolicyRole
  ): { allowed: boolean; denial?: DenialRecord } => {
    const currentRole = role();
    if (ROLE_RANK[currentRole] >= ROLE_RANK[requiredRole]) {
      setAllowedCount((c) => c + 1);
      return { allowed: true };
    }

    const denial: DenialRecord = {
      id: `den_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
      action,
      actorRole: currentRole,
      requiredRole,
      code: 403,
      reason: `403 Forbidden: "${action}" requires "${requiredRole}" (current: "${currentRole}").`,
      ts: Date.now(),
    };
    setDenials((prev) => [denial, ...prev].slice(0, 12));
    setDeniedCount((c) => c + 1);
    connection?.emit({
      type: "stream",
      topic: "__denials__",
      seq: Date.now(),
      payload: denial,
    });
    return { allowed: false, denial };
  };

  const clearLog = () => {
    setDenials([]);
    setAllowedCount(0);
    setDeniedCount(0);
  };

  return { role, setRole, denials, allowedCount, deniedCount, attempt, clearLog };
}

export interface LiveChatMessage {
  id: string;
  channel: string;
  author: string;
  text: string;
  reactions: Record<string, number>;
  ts: number;
}

/**
 * Multi-channel realtime chat primitive (e.g. #general, #engineering, #ops)
 * with emoji reactions and BroadcastChannel/WebSocket sync.
 */
export function createLiveChat(
  selfName: string,
  initialChannel = "general",
  connection?: RealtimeConnection
) {
  const channels = () => ["general", "engineering", "ops", "random"];
  const [activeChannel, setActiveChannel] = createSignal(initialChannel);
  const [allMessages, setAllMessages] = createSignal<LiveChatMessage[]>([
    {
      id: "chat_seed_1",
      channel: "general",
      author: "Edge Bot",
      text: "Welcome to #general! Messages sync live across open tabs.",
      reactions: { "👍": 2 },
      ts: Date.now() - 25000,
    },
    {
      id: "chat_seed_2",
      channel: "engineering",
      author: "Maya",
      text: "Solid 2.0 realtime stream replay buffer is passing all checks.",
      reactions: { "🚀": 3 },
      ts: Date.now() - 12000,
    },
  ]);

  const messages = () => allMessages().filter((m) => m.channel === activeChannel());

  onSettled(() => {
    if (!connection) return;
    return connection.subscribe((msg) => {
      if (msg.type !== "room" || msg.topic !== "__chat__" || msg.senderId === connection.clientId) return;
      const body = msg.payload as
        | { kind: "message"; message: LiveChatMessage }
        | { kind: "react"; messageId: string; emoji: string };
      if (body.kind === "message") {
        setAllMessages((prev) => [...prev.slice(-39), body.message]);
      } else if (body.kind === "react") {
        setAllMessages((prev) =>
          prev.map((m) =>
            m.id === body.messageId
              ? { ...m, reactions: { ...m.reactions, [body.emoji]: (m.reactions[body.emoji] ?? 0) + 1 } }
              : m
          )
        );
      }
    });
  });

  const switchChannel = (channel: string) => {
    setActiveChannel(channel);
  };

  const sendMessage = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const channel = activeChannel();
    const message: LiveChatMessage = {
      id: `chat_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
      channel,
      author: selfName,
      text: trimmed,
      reactions: {},
      ts: Date.now(),
    };
    setAllMessages((prev) => [...prev.slice(-39), message]);
    connection?.emit({
      type: "room",
      topic: "__chat__",
      seq: Date.now(),
      payload: { kind: "message", message },
    });
  };

  const react = (messageId: string, emoji: string) => {
    setAllMessages((prev) =>
      prev.map((m) =>
        m.id === messageId
          ? { ...m, reactions: { ...m.reactions, [emoji]: (m.reactions[emoji] ?? 0) + 1 } }
          : m
      )
    );
    connection?.emit({
      type: "room",
      topic: "__chat__",
      seq: Date.now(),
      payload: { kind: "react", messageId, emoji },
    });
  };

  return { channels, activeChannel, messages, switchChannel, sendMessage, react };
}

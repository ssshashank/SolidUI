import { createSignal } from "solid-js";
import type { AguiAction, AguiArtifact, AguiMutation, AguiResource, AguiShape, Operand } from "./types";

type Payload = Record<string, unknown> | undefined;
/** Inside an `each`: `as` names the item, `of` is the list's binding (state.todos) and `index` the item's position. */
export interface AguiScope {
  name: string;
  of: string;
  index: number;
}

const isBind = (v: unknown): v is { bind: string } => v !== null && typeof v === "object" && "bind" in (v as object);
const isFn = (v: unknown): v is { fn: string; args: Operand[] } => v !== null && typeof v === "object" && "fn" in (v as object);
export const isDynamic = (v: unknown) => isBind(v) || isFn(v);

const FN: Record<string, (...a: any[]) => unknown> = {
  eq: (a, b) => a === b,
  neq: (a, b) => a !== b,
  gt: (a, b) => a > b,
  gte: (a, b) => a >= b,
  lt: (a, b) => a < b,
  lte: (a, b) => a <= b,
  not: (a) => !a,
  and: (...a) => a.every(Boolean),
  or: (...a) => a.some(Boolean),
  add: (...a) => a.reduce((x, y) => x + y, 0),
  sub: (a, b) => a - b,
  mul: (...a) => a.reduce((x, y) => x * y, 1),
  min: (...a) => Math.min(...a),
  max: (...a) => Math.max(...a),
  concat: (...a) => a.map((x) => (x == null ? "" : String(x))).join(""),
  has: (set, x) => Array.isArray(set) && set.some((i) => i === x),
  length: (a) => (a == null ? 0 : Array.isArray(a) ? a.length : String(a).length),
  // dates as text ("2026-12-22", "2026-12-22T09:30"); an empty or unreadable date makes both false (same as the Rust runtime)
  before: (a, b) => { const x = dateKey(a), y = dateKey(b); return x !== null && y !== null && x < y; },
  after: (a, b) => { const x = dateKey(a), y = dateKey(b); return x !== null && y !== null && x > y; },
  // the whole text against a pattern the compiler checked
  matches: (text, pattern) => patternOf(String(pattern)).test(text == null ? "" : String(text)),
};

/** Same rule as agui_types::date_key: a sortable key, or null for text that is not a real date. */
function dateKey(v: unknown): string | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2}))?Z?)?$/.exec(String(v ?? "").trim());
  if (!m) return null;
  const [y, mo, d, h = "00", mi = "00", se = "00"] = m.slice(1);
  const days = [31, (+y % 4 === 0 && +y % 100 !== 0) || +y % 400 === 0 ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  if (+mo < 1 || +mo > 12 || +d < 1 || +d > days[+mo - 1] || +h > 23 || +mi > 59 || +se > 59) return null;
  return `${y}${mo}${d}${h}${mi}${se}`;
}
const PATTERNS = new Map<string, RegExp>();
const patternOf = (p: string): RegExp => {
  let re = PATTERNS.get(p);
  if (!re) PATTERNS.set(p, (re = new RegExp(`^(?:${p})$`, "u")));
  return re;
};

export interface AguiRuntime {
  /** Evaluate a literal / binding / expression. Inside a reactive scope this tracks the state it reads. `scope`: inside an `each`. */
  value(v: unknown, payload?: Payload, scope?: AguiScope): unknown;
  /** Run an event's actions in order. Each action sees the writes of the ones before it. */
  run(actions: AguiAction[] | undefined, payload?: Payload, scope?: AguiScope): void;
  /** Current value of a state (tracked). */
  get(name: string): unknown;
  /** Stops answers of requests still in flight from writing state (call when the UI goes away). */
  dispose(): void;
  /** Called for nav.go, and for resource.refetch of a resource the artifact does not declare. */
  onNavigate?: (to: string) => void;
  onRefetch?: (resource: string) => void;
  /** Used for resources and mutations instead of the global fetch (tests, offline demos). */
  fetch?: typeof fetch;
  /** Mutations send cookies only when this is true (resources never do). */
  credentials?: boolean;
  /** Asked before every mutation: false (or a promise of false) cancels it, e.g. to confirm a DELETE. */
  confirm?: (method: string, url: string) => boolean | Promise<boolean>;
}

const DEFAULTS = { string: "", number: 0, boolean: false } as const;

type Scalar = "string" | "number" | "boolean";
/** Values are converted to the declared item type, like the Rust runtime does, so a list never holds a wrong type. */
/** Same rule as the Rust runtime: text that is not a plain decimal number, NaN and infinity become 0, so a list never holds NaN or null. */
const DECIMAL = /^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/;
const toNumber = (v: unknown): number => {
  const n = typeof v === "number" ? v : typeof v === "boolean" ? Number(v) : typeof v === "string" && DECIMAL.test(v.trim()) ? Number(v.trim()) : 0;
  return Number.isFinite(n) ? (n === 0 ? 0 : n) : 0;
};
/** The empty value of a type: "", 0, false, [] or an object of empty fields. */
const defaultOf = (t: AguiShape): unknown =>
  typeof t === "string" ? DEFAULTS[t] : "items" in t ? [] : Object.fromEntries(Object.entries(t.fields).map(([k, f]) => [k, defaultOf(f)]));
/** Converts to a scalar type, or deeply to a nested list or object (only declared fields; a missing one gets its empty value). */
const coerce = (t: AguiShape | undefined, v: unknown): unknown => {
  if (t !== undefined && typeof t !== "string") {
    if ("items" in t) return Array.isArray(v) ? v.map((x) => coerce(t.items, x)) : [];
    const o = (v ?? {}) as Record<string, unknown>;
    return Object.fromEntries(Object.entries(t.fields).map(([k, f]) => [k, k in o ? coerce(f, o[k]) : defaultOf(f)]));
  }
  return t === "number" ? toNumber(v) : t === "string" ? (v == null ? "" : String(v)) : t === "boolean" ? Boolean(v) : v;
};
const same = (a: unknown, b: unknown) => a === b || (typeof a === "number" && typeof b === "number" && a === b);

/**
 * AGUI's state model on Solid signals: one signal per declared state for reactivity, plus a plain mirror that handlers
 * read and write synchronously. Solid 2.0 reads lag writes until the microtask, but AGUI's semantics are that the second
 * action of a handler sees the first action's write, so handlers never read signals.
 */
export function createAguiRuntime(
  art: Pick<AguiArtifact, "state" | "resources" | "mutations">,
  hooks: Pick<AguiRuntime, "onNavigate" | "onRefetch" | "fetch" | "credentials" | "confirm"> = {},
): AguiRuntime {
  const mirror: Record<string, unknown> = {};
  // auto resources start before the first render, so the first frame already shows loading = true (same as the Rust runtime)
  const autoStart = Object.entries(art.resources ?? {}).filter(([, r]) => r.auto !== false);
  const sig: Record<string, { get: () => unknown; set: (v: unknown) => void }> = {};
  for (const [name, d] of Object.entries(art.state ?? {})) {
    mirror[name] =
      d.type === "object"
        ? Object.fromEntries(Object.entries(d.fields ?? {}).map(([f, t]) => [f, (d.initial as Record<string, unknown> | undefined)?.[f] ?? defaultOf(t)]))
        : d.initial !== undefined ? d.initial : d.type === "array" || d.type === "set" ? [] : DEFAULTS[d.type];
    if (autoStart.some(([, r]) => r.loading === name)) mirror[name] = true;
    const [get, set] = createSignal<unknown>(mirror[name]);
    sig[name] = { get, set: (v) => set(() => v) };
  }
  const write = (name: string, v: unknown) => {
    mirror[name] = v;
    sig[name]?.set(v);
  };
  const readState = (path: string, reactive: boolean) => {
    const [, head, ...rest] = path.split(".");
    let cur: unknown = reactive ? sig[head]?.get() : mirror[head];
    for (const k of rest) cur = cur == null ? cur : (cur as Record<string, unknown>)[k];
    return cur;
  };
  const evalv = (v: unknown, payload: Payload, reactive: boolean, scope?: AguiScope): unknown => {
    if (isBind(v)) {
      const parts = v.bind.split(".");
      if (scope && v.bind === "index") return scope.index;
      if (scope && parts[0] === scope.name) {
        // the item is read from the list itself, so a handler sees the writes of the actions before it
        const list = readState(scope.of, reactive);
        let cur: unknown = Array.isArray(list) ? list[scope.index] : undefined;
        for (const k of parts.slice(1)) cur = cur == null ? cur : (cur as Record<string, unknown>)[k];
        return cur;
      }
      if (parts[0] === "event") {
        // event.file.name: a field of an object the event carries
        let cur: unknown = payload;
        for (const k of parts.slice(1)) cur = cur == null ? cur : (cur as Record<string, unknown>)[k];
        return cur;
      }
      return readState(v.bind, reactive);
    }
    if (isFn(v)) {
      if (v.fn === "if") return evalv(v.args[0], payload, reactive, scope) ? evalv(v.args[1], payload, reactive, scope) : evalv(v.args[2], payload, reactive, scope);
      const f = FN[v.fn];
      if (!f) throw new Error(`AGUI: unknown function '${v.fn}'`);
      return f(...v.args.map((a) => evalv(a, payload, reactive, scope)));
    }
    return v;
  };
  const listOf = (name: string) => (Array.isArray(mirror[name]) ? (mirror[name] as unknown[]) : []);
  const itemsOf = (name: string) => art.state?.[name]?.items;
  /** Which item an action means: `index`, or the first item whose `where` fields all equal the given values. -1 when nothing matches. */
  const locate = (a: AguiAction, list: unknown[], payload: Payload, scope?: AguiScope): number => {
    if (a.where) {
      const want = Object.entries(a.where).map(([k, v]) => [k, evalv(v, payload, false, scope)] as const);
      return list.findIndex((it) => it !== null && typeof it === "object" && want.every(([k, v]) => same((it as Record<string, unknown>)[k], v)));
    }
    const i = Number(evalv(a.index, payload, false, scope));
    return Number.isInteger(i) && i >= 0 && i < list.length ? i : -1;
  };
  const rt: AguiRuntime = {
    ...hooks,
    value: (v, payload, scope) => evalv(v, payload, true, scope),
    get: (name) => sig[name]?.get(),
    dispose: () => {
      alive = false;
    },
    run(actions, payload, scope) {
      for (const a of actions ?? []) {
        const dot = a.target?.indexOf(".") ?? -1;
        if ((a.action === "state.set" || a.action === "state.update") && dot > 0) {
          // one field of an object state: the other fields stay (same as the Rust runtime)
          // owner.name goes down through nested objects; every object on the way is copied, so the other fields stay
          const head = a.target!.slice(0, dot), path = a.target!.slice(dot + 1).split(".");
          let t: AguiShape | undefined = art.state?.[head]?.fields?.[path[0]];
          for (const seg of path.slice(1)) t = t && typeof t === "object" && "fields" in t ? t.fields[seg] : undefined;
          if (!t) continue;
          const setIn = (o: Record<string, unknown>, i: number): Record<string, unknown> => {
            if (i === path.length - 1) {
              const cur = o[path[i]], by = a.by ?? 1;
              const next = a.action === "state.set" ? coerce(t, evalv(a.value, payload, false, scope)) : a.op === "inc" ? toNumber(cur) + by : a.op === "dec" ? toNumber(cur) - by : !cur;
              return { ...o, [path[i]]: next };
            }
            return { ...o, [path[i]]: setIn((o[path[i]] ?? {}) as Record<string, unknown>, i + 1) };
          };
          write(head, setIn((mirror[head] ?? {}) as Record<string, unknown>, 0));
        } else if (a.action === "state.set" && art.state?.[a.target!]?.type === "object") {
          // a whole object from an event: only the declared fields, each converted to its type
          const src = (evalv(a.value, payload, false, scope) ?? {}) as Record<string, unknown>, fields = art.state[a.target!].fields ?? {};
          write(a.target!, Object.fromEntries(Object.entries(fields).map(([f, t]) => [f, coerce(t, src[f])])));
        } else if (a.action === "state.set") write(a.target!, evalv(a.value, payload, false, scope));
        else if (a.action === "state.update") {
          const cur = mirror[a.target!] as number, by = a.by ?? 1;
          write(a.target!, a.op === "inc" ? cur + by : a.op === "dec" ? cur - by : !mirror[a.target!]);
        } else if (a.action === "list.append") {
          const items = itemsOf(a.target!), v = a.value;
          const item =
            items && typeof items === "object" && "fields" in items && v && typeof v === "object" && !("bind" in v) && !("fn" in v)
              ? Object.fromEntries(Object.entries(items.fields).map(([k, t]) => [k, coerce(t, evalv((v as Record<string, Operand>)[k], payload, false, scope))]))
              : coerce(typeof items === "string" ? items : undefined, evalv(v, payload, false, scope));
          write(a.target!, [...listOf(a.target!), item]);
        } else if (a.action === "list.remove") {
          const list = listOf(a.target!), i = locate(a, list, payload, scope);
          if (i >= 0) write(a.target!, list.filter((_, j) => j !== i));
        } else if (a.action === "list.set") {
          const list = listOf(a.target!), i = locate(a, list, payload, scope), items = itemsOf(a.target!);
          if (i < 0) continue;
          const v = evalv(a.value, payload, false, scope);
          const next = list.slice();
          if (items && typeof items === "object" && "fields" in items) {
            const t = items.fields[a.field ?? ""];
            if (!t) continue;
            next[i] = { ...(list[i] as Record<string, unknown>), [a.field!]: coerce(t, v) };
          } else next[i] = coerce(typeof items === "string" ? items : undefined, v);
          write(a.target!, next);
        } else if (a.action === "set.add" || a.action === "set.remove" || a.action === "set.toggle") {
          const items = itemsOf(a.target!), list = listOf(a.target!);
          const v = coerce(typeof items === "string" ? items : undefined, evalv(a.value, payload, false, scope));
          const at = list.findIndex((x) => x === v);
          if (a.action !== "set.remove" && at < 0) write(a.target!, [...list, v]);
          else if (a.action !== "set.add" && at >= 0) write(a.target!, list.filter((_, j) => j !== at));
        } else if (a.action === "set.replace") {
          // the whole set from one text, split at the separator (a table's `keys`): trimmed, empty parts and non-numbers (for a number set) dropped, each once
          const items = itemsOf(a.target!), t = typeof items === "string" ? items : undefined, next: unknown[] = [];
          const given = evalv(a.value, payload, false, scope);
          // an event's list is taken as it is; text is split at the separator
          const parts = Array.isArray(given) ? given.map((x) => String(x ?? "")) : String(given ?? "").split(a.separator ?? ",");
          for (const part of parts.map((x) => x.trim()).filter(Boolean)) {
            if (t === "number" && !DECIMAL.test(part)) continue;
            const v = coerce(t, part);
            if (!next.some((x) => same(x, v))) next.push(v);
          }
          write(a.target!, next);
        } else if (a.action === "list.replace") {
          const items = itemsOf(a.target!), given = evalv(a.value, payload, false, scope);
          if (Array.isArray(given) && typeof items === "string") write(a.target!, given.map((x) => coerce(items, x)));
        } else if (a.action === "list.clear" || a.action === "set.clear") {
          if (listOf(a.target!).length) write(a.target!, []);
        }
        else if (a.action === "nav.go") rt.onNavigate?.(a.to!);
        else if (a.action === "mutation.run") {
          if (art.mutations?.[a.mutation!]) send(a.mutation!);
        } else if (a.action === "resource.refetch") {
          if (art.resources?.[a.resource!]) start(a.resource!);
          else rt.onRefetch?.(a.resource!);
        }
      }
    },
  };

  // ---- resources: same rules as the Rust runtime (agui-runtime Res, start, resource_result) ----
  let alive = true;
  const req: Record<string, number> = {};
  const snapshot: Record<string, unknown[] | undefined> = {};
  /** `{state}` in the url becomes the state's text, percent-encoded (everything but A-Z a-z 0-9 - . _ ~). */
  const fillUrl = (url: string) =>
    url.replace(/\{(\w+)\}/g, (_, name: string) =>
      encodeURIComponent(textOf(mirror[name])).replace(/[!'()*]/g, (c) => "%" + c.charCodeAt(0).toString(16).toUpperCase()),
    );
  const targetsOf = (r: AguiResource | AguiMutation): [string, string[]][] =>
    r.fields ? Object.entries(r.fields).map(([st, path]) => [st, splitPath(path)]) : [[r.into!, splitPath(r.path ?? "")]];
  function start(name: string, first = false) {
    const r = art.resources![name];
    const id = (req[name] = (req[name] ?? 0) + 1);
    if (r.mergeBy && snapshot[name] === undefined) snapshot[name] = Array.isArray(mirror[r.into!]) ? (mirror[r.into!] as unknown[]).slice() : [];
    if (!first) {
      if (r.loading) write(r.loading, true);
      if (r.error) write(r.error, "");
    }
    const url = fillUrl(r.url);
    const answer = (ok: boolean, body: string) => {
      if (!alive || req[name] !== id) return; // gone, or a newer request is in flight: this answer is stale
      const outcome = ok ? extract(targetsOf(r), body) : { error: body };
      if (r.loading) write(r.loading, false);
      if ("error" in outcome) {
        if (r.error) write(r.error, outcome.error);
        return;
      }
      for (const [st, v] of outcome.values) {
        let next = v;
        if (r.mergeBy && Array.isArray(v) && Array.isArray(mirror[st])) {
          next = mergeRows(r.mergeBy, v, snapshot[name] ?? [], mirror[st] as unknown[]);
          snapshot[name] = (next as unknown[]).slice();
        }
        write(st, next);
      }
      if (r.error) write(r.error, "");
    };
    if (!url.startsWith("https://")) return void queueMicrotask(() => answer(false, "only https URLs are fetched"));
    // no cookies; a request that takes over 15 s counts as failed (same as the Rust runtime's host)
    const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 15000);
    (hooks.fetch ?? fetch)(url, { credentials: "omit", signal: ctl.signal })
      .then((res) => (res.ok ? res.text() : Promise.reject(new Error("request failed: " + res.status))))
      .then(
        (t) => answer(true, t),
        (e: Error) => answer(false, e.name === "AbortError" ? "request timed out" : String(e.message || e)),
      )
      .finally(() => clearTimeout(timer));
  }
  /** Every target out of the answer, or the first error: nothing is written unless all of them convert. */
  function extract(targets: [string, string[]][], body: string): { values: [string, unknown][] } | { error: string } {
    let whole: unknown;
    try {
      whole = JSON.parse(body);
    } catch {
      return { error: "response is not JSON" };
    }
    const values: [string, unknown][] = [];
    for (const [st, path] of targets) {
      try {
        values.push([st, extractOne(st, path, whole)]);
      } catch (e) {
        return { error: targets.length > 1 ? `${st}: ${(e as Error).message}` : (e as Error).message };
      }
    }
    return { values };
  }
  function extractOne(st: string, path: string[], whole: unknown): unknown {
    let cur = whole;
    for (const seg of path) {
      const next = Array.isArray(cur) ? (/^\d+$/.test(seg) ? cur[Number(seg)] : undefined) : cur !== null && typeof cur === "object" ? (cur as Record<string, unknown>)[seg] : undefined;
      if (next === undefined) throw new Error(`'${path.join(".")}' not found in response`);
      cur = next;
    }
    const d = art.state?.[st];
    if (d?.items !== undefined) {
      if (!Array.isArray(cur)) throw new Error(`expected an array in the response, got ${kindOf(cur)}`);
      return cur.map((x, i) => {
        try {
          return strictShape(d.items!, x);
        } catch (e) {
          throw new Error(`item ${i}: ${(e as Error).message}`);
        }
      });
    }
    const ty = d?.type ?? "string";
    if (ty === "string" && (typeof cur === "string" || typeof cur === "number" || typeof cur === "boolean")) return textOf(cur);
    if (ty === "number" && typeof cur === "number") return cur;
    if (ty === "boolean" && typeof cur === "boolean") return cur;
    throw new Error(`expected a ${ty} in the response, got ${kindOf(cur)}`);
  }
  // ---- mutations: same rules as the Rust runtime (start_mutation, mutation_result) and its host (doMutate) ----
  const inflight: Record<string, number | undefined> = {};
  const sent: Record<string, number> = {};
  /** Sends a mutation unless one is already in flight (a double click sends one request). */
  function send(name: string) {
    const m = art.mutations![name];
    if (inflight[name] !== undefined) return;
    const id = (sent[name] = (sent[name] ?? 0) + 1);
    inflight[name] = id;
    if (m.loading) write(m.loading, true);
    if (m.error) write(m.error, "");
    const url = fillUrl(m.url), method = m.method ?? "POST";
    const entries = Object.entries(m.body ?? {}).map(([k, src]) => [k, typeof src === "string" ? mirror[src] : (src?.literal ?? null)]);
    const body = entries.length ? JSON.stringify(Object.fromEntries(entries)) : "";
    const answer = (ok: boolean, text: string) => {
      if (!alive || inflight[name] !== id) return;
      inflight[name] = undefined;
      const targets = m.into || m.fields ? targetsOf(m) : [];
      const outcome = !ok ? { error: serverMessage(text) } : targets.length ? extract(targets, text) : { values: [] as [string, unknown][] };
      if (m.loading) write(m.loading, false);
      if ("error" in outcome) {
        if (m.error) write(m.error, outcome.error);
        return;
      }
      for (const [st, v] of outcome.values) write(st, v);
      if (m.error) write(m.error, "");
      rt.run(m.then);
    };
    if (!url.startsWith("https://")) return void queueMicrotask(() => answer(false, "only https URLs are fetched"));
    const go = () => {
      const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 15000);
      const init: RequestInit = { method, credentials: hooks.credentials ? "include" : "omit", signal: ctl.signal };
      if (body) {
        init.body = body;
        init.headers = { "content-type": "application/json" };
      }
      (hooks.fetch ?? fetch)(url, init)
        .then((res) => res.text().then((t) => answer(res.ok, res.ok ? t : t || "HTTP " + res.status)))
        .catch((e: Error) => answer(false, e.name === "AbortError" ? "request timed out" : String(e.message || e)))
        .finally(() => clearTimeout(timer));
    };
    Promise.resolve(hooks.confirm ? hooks.confirm(method, url) : true).then(
      (yes) => (yes === false ? answer(false, "cancelled") : go()),
      () => answer(false, "cancelled"),
    );
  }

  for (const [name] of autoStart) start(name, true);
  return rt;
}

/** The text to show for a failed request: a JSON `message` or `error` field of the answer, else the text itself (cut to 200 characters). */
function serverMessage(text: string): string {
  try {
    const o = JSON.parse(text);
    if (o && typeof o === "object" && !Array.isArray(o)) for (const k of ["message", "error"]) if (typeof o[k] === "string") return [...o[k]].slice(0, 200).join("");
  } catch {
    /* not JSON: the text itself */
  }
  const t = text.trim();
  return t ? [...t].slice(0, 200).join("") : "request failed";
}

const splitPath = (p: string) => p.split(".").filter(Boolean);
/** A value as text, the way the Rust runtime shows it: whole numbers without ".0", lists and objects as JSON. */
const textOf = (v: unknown): string => (v == null ? "" : typeof v === "object" ? JSON.stringify(v) : String(v));
const kindOf = (v: unknown) =>
  v === null || v === undefined ? "null" : Array.isArray(v) ? "an array" : typeof v === "object" ? "an object" : typeof v === "boolean" ? "a boolean" : typeof v === "number" ? "a number" : "a string";
/** One value of a server answer: strict about numbers and booleans, text accepts any scalar; lists and objects all the way down. */
function strictShape(t: AguiShape, v: unknown): unknown {
  if (typeof t === "string") {
    if (t === "string" && (typeof v === "string" || typeof v === "number" || typeof v === "boolean")) return textOf(v);
    if (t === "number" && typeof v === "number") return v;
    if (t === "boolean" && typeof v === "boolean") return v;
    throw new Error(`expected a ${t}, got ${kindOf(v)}`);
  }
  if ("items" in t) {
    if (!Array.isArray(v)) throw new Error(`expected a list, got ${kindOf(v)}`);
    return v.map((x, i) => {
      try {
        return strictShape(t.items, x);
      } catch (e) {
        throw new Error(`item ${i}: ${(e as Error).message}`);
      }
    });
  }
  if (v === null || typeof v !== "object" || Array.isArray(v)) throw new Error(`expected an object, got ${kindOf(v)}`);
  const o = v as Record<string, unknown>;
  return Object.fromEntries(
    Object.entries(t.fields).map(([k, f]) => {
      if (!(k in o)) throw new Error(`missing '${k}'`);
      try {
        return [k, strictShape(f, o[k])];
      } catch (e) {
        throw new Error(`'${k}': ${(e as Error).message}`);
      }
    }),
  );
}
const deepEqual = (a: unknown, b: unknown): boolean => {
  if (a === b) return true;
  if (a === null || b === null || typeof a !== "object" || typeof b !== "object" || Array.isArray(a) !== Array.isArray(b)) return false;
  const ka = Object.keys(a as object), kb = Object.keys(b as object);
  return ka.length === kb.length && ka.every((k) => deepEqual((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k]));
};
/**
 * Rows merged by `key` (same as the Rust runtime's merge_rows): `answer` is the server's list, `snap` the list when the request started,
 * `local` the list now. A row the user changed or removed while loading stays that way; a row the user added stays (after the answer's
 * rows) unless the answer has the same key; everything else comes from the answer, in its order.
 */
export function mergeRows(key: string, answer: unknown[], snap: unknown[], local: unknown[]): unknown[] {
  const k = (r: unknown) => (r !== null && typeof r === "object" && key in r ? JSON.stringify((r as Record<string, unknown>)[key]) : undefined);
  const find = (list: unknown[], id: string | undefined) => (id === undefined ? undefined : list.find((r) => k(r) === id));
  const out: unknown[] = [];
  for (const row of answer) {
    const id = k(row), was = find(snap, id), now = find(local, id);
    if (was !== undefined && now === undefined) continue; // removed while loading
    out.push(was !== undefined && now !== undefined && !deepEqual(was, now) ? now : row); // changed while loading, or the answer's
  }
  const answerIds = answer.map(k);
  for (const row of local) {
    const id = k(row);
    if (find(snap, id) === undefined && !answerIds.includes(id)) out.push(row); // added while loading
  }
  return out;
}

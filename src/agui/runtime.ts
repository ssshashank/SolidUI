import { createSignal } from "solid-js";
import type { AguiAction, AguiArtifact, AguiShape, Operand } from "./types";

type Payload = Record<string, unknown> | undefined;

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
  /** Evaluate a literal / binding / expression. Inside a reactive scope this tracks the state it reads. */
  value(v: unknown, payload?: Payload): unknown;
  /** Run an event's actions in order. Each action sees the writes of the ones before it. */
  run(actions: AguiAction[] | undefined, payload?: Payload): void;
  /** Current value of a state (tracked). */
  get(name: string): unknown;
  /** Called for nav.go and resource.refetch, which the host app decides how to perform. */
  onNavigate?: (to: string) => void;
  onRefetch?: (resource: string) => void;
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
export function createAguiRuntime(art: Pick<AguiArtifact, "state">, hooks: Pick<AguiRuntime, "onNavigate" | "onRefetch"> = {}): AguiRuntime {
  const mirror: Record<string, unknown> = {};
  const sig: Record<string, { get: () => unknown; set: (v: unknown) => void }> = {};
  for (const [name, d] of Object.entries(art.state ?? {})) {
    mirror[name] =
      d.type === "object"
        ? Object.fromEntries(Object.entries(d.fields ?? {}).map(([f, t]) => [f, (d.initial as Record<string, unknown> | undefined)?.[f] ?? defaultOf(t)]))
        : d.initial !== undefined ? d.initial : d.type === "array" || d.type === "set" ? [] : DEFAULTS[d.type];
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
  const evalv = (v: unknown, payload: Payload, reactive: boolean): unknown => {
    if (isBind(v)) {
      const parts = v.bind.split(".");
      if (parts[0] === "event") {
        // event.file.name: a field of an object the event carries
        let cur: unknown = payload;
        for (const k of parts.slice(1)) cur = cur == null ? cur : (cur as Record<string, unknown>)[k];
        return cur;
      }
      return readState(v.bind, reactive);
    }
    if (isFn(v)) {
      if (v.fn === "if") return evalv(v.args[0], payload, reactive) ? evalv(v.args[1], payload, reactive) : evalv(v.args[2], payload, reactive);
      const f = FN[v.fn];
      if (!f) throw new Error(`AGUI: unknown function '${v.fn}'`);
      return f(...v.args.map((a) => evalv(a, payload, reactive)));
    }
    return v;
  };
  const listOf = (name: string) => (Array.isArray(mirror[name]) ? (mirror[name] as unknown[]) : []);
  const itemsOf = (name: string) => art.state?.[name]?.items;
  /** Which item an action means: `index`, or the first item whose `where` fields all equal the given values. -1 when nothing matches. */
  const locate = (a: AguiAction, list: unknown[], payload: Payload): number => {
    if (a.where) {
      const want = Object.entries(a.where).map(([k, v]) => [k, evalv(v, payload, false)] as const);
      return list.findIndex((it) => it !== null && typeof it === "object" && want.every(([k, v]) => same((it as Record<string, unknown>)[k], v)));
    }
    const i = Number(evalv(a.index, payload, false));
    return Number.isInteger(i) && i >= 0 && i < list.length ? i : -1;
  };
  const rt: AguiRuntime = {
    ...hooks,
    value: (v, payload) => evalv(v, payload, true),
    get: (name) => sig[name]?.get(),
    run(actions, payload) {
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
              const next = a.action === "state.set" ? coerce(t, evalv(a.value, payload, false)) : a.op === "inc" ? toNumber(cur) + by : a.op === "dec" ? toNumber(cur) - by : !cur;
              return { ...o, [path[i]]: next };
            }
            return { ...o, [path[i]]: setIn((o[path[i]] ?? {}) as Record<string, unknown>, i + 1) };
          };
          write(head, setIn((mirror[head] ?? {}) as Record<string, unknown>, 0));
        } else if (a.action === "state.set" && art.state?.[a.target!]?.type === "object") {
          // a whole object from an event: only the declared fields, each converted to its type
          const src = (evalv(a.value, payload, false) ?? {}) as Record<string, unknown>, fields = art.state[a.target!].fields ?? {};
          write(a.target!, Object.fromEntries(Object.entries(fields).map(([f, t]) => [f, coerce(t, src[f])])));
        } else if (a.action === "state.set") write(a.target!, evalv(a.value, payload, false));
        else if (a.action === "state.update") {
          const cur = mirror[a.target!] as number, by = a.by ?? 1;
          write(a.target!, a.op === "inc" ? cur + by : a.op === "dec" ? cur - by : !mirror[a.target!]);
        } else if (a.action === "list.append") {
          const items = itemsOf(a.target!), v = a.value;
          const item =
            items && typeof items === "object" && "fields" in items && v && typeof v === "object" && !("bind" in v) && !("fn" in v)
              ? Object.fromEntries(Object.entries(items.fields).map(([k, t]) => [k, coerce(t, evalv((v as Record<string, Operand>)[k], payload, false))]))
              : coerce(typeof items === "string" ? items : undefined, evalv(v, payload, false));
          write(a.target!, [...listOf(a.target!), item]);
        } else if (a.action === "list.remove") {
          const list = listOf(a.target!), i = locate(a, list, payload);
          if (i >= 0) write(a.target!, list.filter((_, j) => j !== i));
        } else if (a.action === "list.set") {
          const list = listOf(a.target!), i = locate(a, list, payload), items = itemsOf(a.target!);
          if (i < 0) continue;
          const v = evalv(a.value, payload, false);
          const next = list.slice();
          if (items && typeof items === "object" && "fields" in items) {
            const t = items.fields[a.field ?? ""];
            if (!t) continue;
            next[i] = { ...(list[i] as Record<string, unknown>), [a.field!]: coerce(t, v) };
          } else next[i] = coerce(typeof items === "string" ? items : undefined, v);
          write(a.target!, next);
        } else if (a.action === "set.add" || a.action === "set.remove" || a.action === "set.toggle") {
          const items = itemsOf(a.target!), list = listOf(a.target!);
          const v = coerce(typeof items === "string" ? items : undefined, evalv(a.value, payload, false));
          const at = list.findIndex((x) => x === v);
          if (a.action !== "set.remove" && at < 0) write(a.target!, [...list, v]);
          else if (a.action !== "set.add" && at >= 0) write(a.target!, list.filter((_, j) => j !== at));
        } else if (a.action === "set.replace") {
          // the whole set from one text, split at the separator (a table's `keys`): trimmed, empty parts and non-numbers (for a number set) dropped, each once
          const items = itemsOf(a.target!), t = typeof items === "string" ? items : undefined, next: unknown[] = [];
          const given = evalv(a.value, payload, false);
          // an event's list is taken as it is; text is split at the separator
          const parts = Array.isArray(given) ? given.map((x) => String(x ?? "")) : String(given ?? "").split(a.separator ?? ",");
          for (const part of parts.map((x) => x.trim()).filter(Boolean)) {
            if (t === "number" && !DECIMAL.test(part)) continue;
            const v = coerce(t, part);
            if (!next.some((x) => same(x, v))) next.push(v);
          }
          write(a.target!, next);
        } else if (a.action === "list.replace") {
          const items = itemsOf(a.target!), given = evalv(a.value, payload, false);
          if (Array.isArray(given) && typeof items === "string") write(a.target!, given.map((x) => coerce(items, x)));
        } else if (a.action === "list.clear" || a.action === "set.clear") {
          if (listOf(a.target!).length) write(a.target!, []);
        }
        else if (a.action === "nav.go") rt.onNavigate?.(a.to!);
        else if (a.action === "resource.refetch") rt.onRefetch?.(a.resource!);
      }
    },
  };
  return rt;
}

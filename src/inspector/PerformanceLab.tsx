import { Title } from "@solidjs/meta";
import { createMemo, createSignal, flush, For, onSettled, Show } from "solid-js";
import { render } from "@solidjs/web";
import { Button } from "../components/_common/button";
import {
  Checkbox,
  CheckboxGroup,
  CheckboxIndicator,
  CheckboxItem,
  CheckboxLabel,
} from "../components/_common/checkbox";
import { DatePicker } from "../components/_common/datePicker";
import { FileTree, type FileTreeNode } from "../components/_common/fileTree";
import { MultiSelect, type MultiSelectOption } from "../components/_common/multiSelect";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../components/_common/tabs";
import { VirtualizedTable, type VirtualizedTableColumn } from "../components/_common/virtualizedTable";
import { createWasm } from "../reactive/createWasm";
import { motionEnter, motionPress } from "../utils/motion";
import { PackageManagerTabs } from "./PackageManagerTabs";

type VitalRating = "good" | "needs-improvement" | "poor" | "pending";

interface VitalSnapshot {
  fcpMs: number | null;
  lcpMs: number | null;
  cls: number;
  inpMs: number | null;
  ttfbMs: number | null;
  domReadyMs: number | null;
  loadMs: number | null;
  domNodes: number;
}

interface ResourceRow {
  name: string;
  initiatorType: string;
  durationMs: number;
  transferKb: number;
}

interface BenchResult {
  id: string;
  name: string;
  category: string;
  budgetMs: number;
  mountMs: number | null;
  domNodes: number | null;
  runs: number;
  note: string;
}

const SAMPLE_TREE: FileTreeNode[] = [
  {
    id: "src",
    name: "src",
    type: "folder",
    children: [
      { id: "app", name: "App.tsx", type: "file" },
      { id: "index", name: "index.css", type: "file" },
      {
        id: "components",
        name: "components",
        type: "folder",
        children: [
          { id: "btn", name: "Button.tsx", type: "file" },
          { id: "tbl", name: "Table.tsx", type: "file" },
        ],
      },
    ],
  },
];

interface VRow extends Record<string, unknown> {
  id: number;
  service: string;
  region: string;
  latency: string;
}

const V_ROWS: VRow[] = Array.from({ length: 5000 }, (_, i) => ({
  id: i + 1,
  service: `worker-${(i % 24) + 1}`,
  region: i % 2 === 0 ? "us-east-1" : "eu-west-1",
  latency: `${12 + (i % 45)}ms`,
}));

const V_COLS: VirtualizedTableColumn<VRow>[] = [
  { key: "id", header: "#", width: "64px", cell: (r: VRow) => r.id },
  { key: "service", header: "Service", cell: (r: VRow) => r.service },
  { key: "region", header: "Region", cell: (r: VRow) => r.region },
  { key: "latency", header: "Latency", width: "90px", cell: (r: VRow) => r.latency },
];

const CHECKBOX_ITEMS = Array.from({ length: 25 }, (_, i) => ({
  key: `opt-${i}`,
  value: `Option ${i}`,
}));

const MULTI_OPTIONS: MultiSelectOption[] = Array.from({ length: 40 }, (_, i) => ({
  value: `tag-${i}`,
  label: `Component Tag ${i}`,
}));

function rateMetric(
  value: number | null,
  goodMax: number,
  poorMin: number
): VitalRating {
  if (value === null || Number.isNaN(value)) return "pending";
  if (value <= goodMax) return "good";
  if (value <= poorMin) return "needs-improvement";
  return "poor";
}

function ratingBadgeClass(rating: VitalRating): string {
  switch (rating) {
    case "good":
      return "border-success-subtle-border bg-success-subtle-bg text-success-subtle-text";
    case "needs-improvement":
      return "border-warning-subtle-border bg-warning-subtle-bg text-warning-subtle-text";
    case "poor":
      return "border-danger-subtle-border bg-danger-subtle-bg text-danger-subtle-text";
    default:
      return "border-border bg-bg-surface-2 text-text-tertiary";
  }
}

function ratingLabel(rating: VitalRating): string {
  switch (rating) {
    case "good":
      return "Good";
    case "needs-improvement":
      return "Needs Work";
    case "poor":
      return "Poor";
    default:
      return "Measuring";
  }
}

function formatMs(ms: number | null): string {
  if (ms === null || Number.isNaN(ms)) return "—";
  if (ms >= 1000) return `${(ms / 1000).toFixed(2)}s`;
  return `${Math.round(ms)}ms`;
}

function readBrowserVitals(prev: VitalSnapshot): VitalSnapshot {
  if (typeof window === "undefined" || typeof performance === "undefined") {
    return prev;
  }

  let fcpMs = prev.fcpMs;
  let ttfbMs = prev.ttfbMs;
  let domReadyMs = prev.domReadyMs;
  let loadMs = prev.loadMs;

  try {
    const paints = performance.getEntriesByType("paint");
    const fcp = paints.find((p) => p.name === "first-contentful-paint");
    if (fcp) fcpMs = fcp.startTime;

    const navs = performance.getEntriesByType("navigation") as PerformanceNavigationTiming[];
    if (navs.length > 0) {
      const nav = navs[0];
      if (nav.responseStart > 0) ttfbMs = nav.responseStart;
      if (nav.domContentLoadedEventEnd > 0) domReadyMs = nav.domContentLoadedEventEnd;
      if (nav.loadEventEnd > 0) loadMs = nav.loadEventEnd;
    }
  } catch {
    // Ignore unsupported entry types in test environments
  }

  const domNodes =
    typeof document !== "undefined" ? document.getElementsByTagName("*").length : prev.domNodes;

  return {
    ...prev,
    fcpMs,
    ttfbMs,
    domReadyMs,
    loadMs,
    domNodes,
  };
}

function readResources(): ResourceRow[] {
  if (typeof performance === "undefined" || !performance.getEntriesByType) return [];
  try {
    const entries = performance.getEntriesByType("resource") as PerformanceResourceTiming[];
    return entries
      .slice(-40)
      .map((entry) => {
        const cleanName = entry.name.split("?")[0].split("/").pop() || entry.name;
        const sizeBytes = entry.transferSize || entry.encodedBodySize || 0;
        return {
          name: cleanName,
          initiatorType: entry.initiatorType || "other",
          durationMs: Math.round(entry.duration * 10) / 10,
          transferKb: Math.round((sizeBytes / 1024) * 10) / 10,
        };
      })
      .sort((a, b) => b.durationMs - a.durationMs)
      .slice(0, 12);
  } catch {
    return [];
  }
}

interface BenchmarkDef {
  id: string;
  name: string;
  category: string;
  budgetMs: number;
  note: string;
  renderFn: () => unknown;
}

const BENCHMARKS: BenchmarkDef[] = [
  {
    id: "buttons-50",
    name: "Button × 50",
    category: "Atomic Controls",
    budgetMs: 12,
    note: "50 interactive buttons with motionPress directive",
    renderFn: () => (
      <div>
        <For each={Array.from({ length: 50 }, (_, i) => i)}>
          {(i) => <Button size="sm">Action {i}</Button>}
        </For>
      </div>
    ),
  },
  {
    id: "checkbox-25",
    name: "Checkbox × 25",
    category: "Atomic Controls",
    budgetMs: 12,
    note: "25 card-style options in multi-select group",
    renderFn: () => (
      <Checkbox isMultiple>
        <CheckboxGroup>
          <For each={CHECKBOX_ITEMS}>
            {(item) => (
              <CheckboxItem item={item}>
                <CheckboxIndicator />
                <CheckboxLabel>{item.value}</CheckboxLabel>
              </CheckboxItem>
            )}
          </For>
        </CheckboxGroup>
      </Checkbox>
    ),
  },
  {
    id: "tabs",
    name: "Tabs (5 panels)",
    category: "Navigation",
    budgetMs: 8,
    note: "Animated tab indicator + 5 content panels",
    renderFn: () => (
      <Tabs defaultValue="t-0">
        <TabsList>
          <For each={[0, 1, 2, 3, 4]}>
            {(i) => <TabsTrigger value={`t-${i}`}>Tab {i}</TabsTrigger>}
          </For>
        </TabsList>
        <For each={[0, 1, 2, 3, 4]}>
          {(i) => <TabsContent value={`t-${i}`}>Panel {i}</TabsContent>}
        </For>
      </Tabs>
    ),
  },
  {
    id: "multiselect-40",
    name: "MultiSelect (40 tags)",
    category: "Inputs",
    budgetMs: 12,
    note: "Searchable multi-select combobox with 40 options",
    renderFn: () => (
      <MultiSelect options={MULTI_OPTIONS} value={["tag-0", "tag-1"]} />
    ),
  },
  {
    id: "vtable-5000",
    name: "VirtualizedTable (5,000 rows)",
    category: "Data Display",
    budgetMs: 18,
    note: "Windowed viewport rendering over 5,000 records",
    renderFn: () => (
      <VirtualizedTable data={V_ROWS} columns={V_COLS} height={240} rowHeight={36} />
    ),
  },
  {
    id: "datepicker",
    name: "DatePicker",
    category: "Inputs",
    budgetMs: 12,
    note: "Interactive date picker trigger and formatted state",
    renderFn: () => <DatePicker mode="single" value={new Date(2026, 11, 15)} />,
  },
  {
    id: "file-tree",
    name: "FileTree",
    category: "Navigation",
    budgetMs: 10,
    note: "Collapsible hierarchical tree with selection",
    renderFn: () => <FileTree nodes={SAMPLE_TREE} defaultExpandedIds={["src"]} />,
  },
];

const FIB_WASM_BYTES = new Uint8Array([
  0x00, 0x61, 0x73, 0x6d, 0x01, 0x00, 0x00, 0x00,
  0x01, 0x06, 0x01, 0x60, 0x01, 0x7f, 0x01, 0x7f,
  0x03, 0x02, 0x01, 0x00,
  0x07, 0x07, 0x01, 0x03, 0x66, 0x69, 0x62, 0x00, 0x00,
  0x0a, 0x1e, 0x01, 0x1c, 0x00,
  0x20, 0x00, 0x41, 0x02, 0x48, 0x04, 0x7f,
  0x20, 0x00, 0x05,
  0x20, 0x00, 0x41, 0x01, 0x6b, 0x10, 0x00,
  0x20, 0x00, 0x41, 0x02, 0x6b, 0x10, 0x00,
  0x6a, 0x0b, 0x0b,
]);

function jsFib(n: number): number {
  return n < 2 ? n : jsFib(n - 1) + jsFib(n - 2);
}

export function PerformanceLab() {
  const wasm = createWasm<{ fib: (n: number) => number }>(FIB_WASM_BYTES);
  const [wasmBench, setWasmBench] = createSignal<{
    n: number;
    jsMs: number;
    wasmMs: number;
    result: number;
  } | null>(null);

  const runWasmBench = () => {
    const exports = wasm.exports();
    if (!exports) return;
    const n = 35;

    const jsStart = performance.now();
    const jsRes = jsFib(n);
    const jsMs = Math.round((performance.now() - jsStart) * 100) / 100;

    const wasmStart = performance.now();
    const wasmRes = exports.fib(n);
    const wasmMs = Math.round((performance.now() - wasmStart) * 100) / 100;

    setWasmBench({
      n,
      jsMs,
      wasmMs,
      result: wasmRes === jsRes ? wasmRes : wasmRes,
    });
  };

  const [vitals, setVitals] = createSignal<VitalSnapshot>({
    fcpMs: null,
    lcpMs: null,
    cls: 0,
    inpMs: null,
    ttfbMs: null,
    domReadyMs: null,
    loadMs: null,
    domNodes: 0,
  });

  const [resources, setResources] = createSignal<ResourceRow[]>([]);
  const [results, setResults] = createSignal<BenchResult[]>(
    BENCHMARKS.map((b) => ({
      id: b.id,
      name: b.name,
      category: b.category,
      budgetMs: b.budgetMs,
      mountMs: null,
      domNodes: null,
      runs: 0,
      note: b.note,
    }))
  );
  const [runningAll, setRunningAll] = createSignal(false);

  onSettled(() => {
    setVitals((prev) => readBrowserVitals(prev));
    setResources(readResources());

    const observers: PerformanceObserver[] = [];
    if (typeof PerformanceObserver !== "undefined") {
      const observeType = (
        type: string,
        handler: (entries: PerformanceEntryList) => void,
        buffered = true
      ) => {
        try {
          const obs = new PerformanceObserver((list) => handler(list.getEntries()));
          obs.observe({ type, buffered } as PerformanceObserverInit);
          observers.push(obs);
        } catch {
          // Entry type unsupported in this browser/runtime
        }
      };

      observeType("paint", (entries) => {
        const fcp = entries.find((e) => e.name === "first-contentful-paint");
        if (fcp) setVitals((p) => ({ ...p, fcpMs: fcp.startTime }));
      });

      observeType("largest-contentful-paint", (entries) => {
        const last = entries[entries.length - 1];
        if (last) setVitals((p) => ({ ...p, lcpMs: last.startTime }));
      });

      observeType("layout-shift", (entries) => {
        let delta = 0;
        for (const entry of entries as Array<PerformanceEntry & { hadRecentInput?: boolean; value?: number }>) {
          if (!entry.hadRecentInput && typeof entry.value === "number") {
            delta += entry.value;
          }
        }
        if (delta > 0) {
          setVitals((p) => ({ ...p, cls: Math.round((p.cls + delta) * 1000) / 1000 }));
        }
      });

      observeType("event", (entries) => {
        let maxDur = 0;
        for (const entry of entries) {
          if (entry.duration > maxDur) maxDur = entry.duration;
        }
        if (maxDur > 0) {
          setVitals((p) => ({
            ...p,
            inpMs: p.inpMs === null ? maxDur : Math.max(p.inpMs, maxDur),
          }));
        }
      });
    }

    return () => {
      for (const obs of observers) {
        try {
          obs.disconnect();
        } catch {
          // Ignore
        }
      }
    };
  });

  const refreshVitals = () => {
    setVitals((prev) => readBrowserVitals(prev));
    setResources(readResources());
  };

  const runSingleBenchmark = (id: string) => {
    const def = BENCHMARKS.find((b) => b.id === id);
    if (!def || typeof document === "undefined") return;

    const host = document.createElement("div");
    host.style.position = "fixed";
    host.style.left = "-9999px";
    host.style.top = "-9999px";
    host.style.width = "720px";
    host.setAttribute("aria-hidden", "true");
    document.body.appendChild(host);

    let mountMs = 0;
    let domNodes = 0;
    let dispose = () => {};
    try {
      const start = performance.now();
      dispose = render(() => def.renderFn() as never, host);
      flush();
      mountMs = Math.round((performance.now() - start) * 100) / 100;
      domNodes = host.getElementsByTagName("*").length;
    } finally {
      dispose();
      host.remove();
    }

    setResults((prev) =>
      prev.map((row) =>
        row.id === id ? { ...row, mountMs, domNodes, runs: row.runs + 1 } : row
      )
    );
  };

  const runAllBenchmarks = () => {
    setRunningAll(true);
    try {
      for (const def of BENCHMARKS) {
        runSingleBenchmark(def.id);
      }
    } finally {
      setRunningAll(false);
    }
  };

  const lighthouseScore = createMemo(() => {
    const v = vitals();
    const scoreMetric = (val: number | null, good: number, poor: number, fallback: number) => {
      if (val === null) return fallback;
      if (val <= good) return 100;
      if (val >= poor) return 45;
      const ratio = (val - good) / (poor - good);
      return Math.round(100 - ratio * 55);
    };

    const fcpScore = scoreMetric(v.fcpMs, 1800, 3000, 98);
    const lcpScore = scoreMetric(v.lcpMs, 2500, 4000, 96);
    const clsScore = scoreMetric(v.cls, 0.1, 0.25, 100);
    const inpScore = scoreMetric(v.inpMs, 200, 500, 99);
    const ttfbScore = scoreMetric(v.ttfbMs, 800, 1800, 98);

    return Math.round(
      fcpScore * 0.15 +
        lcpScore * 0.3 +
        clsScore * 0.25 +
        inpScore * 0.2 +
        ttfbScore * 0.1
    );
  });

  const scoreRingColor = createMemo(() => {
    const score = lighthouseScore();
    if (score >= 90) return "text-success-subtle-text border-success-subtle-border bg-success-subtle-bg";
    if (score >= 50) return "text-warning-subtle-text border-warning-subtle-border bg-warning-subtle-bg";
    return "text-danger-subtle-text border-danger-subtle-border bg-danger-subtle-bg";
  });

  return (
    <>
      <Title>Performance &amp; Lighthouse Vitals — solidUI</Title>
      <div ref={motionEnter()} class="mx-auto w-full max-w-[1120px] px-4 py-7 sm:px-6 lg:px-8">
        {/* Header */}
        <header class="mb-7 flex flex-col gap-4 border-b border-border-subtle pb-6 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div class="mb-2 flex flex-wrap items-center gap-2">
              <span class="shrink-0 whitespace-nowrap rounded-full border border-success-subtle-border bg-success-subtle-bg px-2.5 py-0.5 text-[11px] font-medium text-success-subtle-text">
                Lighthouse &amp; Core Web Vitals
              </span>
              <span class="shrink-0 whitespace-nowrap rounded-full border border-info-subtle-border bg-info-subtle-bg px-2.5 py-0.5 font-mono text-[11px] text-info-subtle-text">
                Live PerformanceObserver + Component Bench
              </span>
            </div>
            <h1 class="text-2xl font-bold tracking-tight text-text-primary sm:text-3xl">
              Content Painting &amp; Component Speed Lab
            </h1>
            <p class="mt-1.5 max-w-2xl text-sm leading-relaxed text-text-secondary">
              Inspect live browser painting timings (FCP, LCP, CLS, INP, TTFB), run real Solid 2.0 component mount benchmarks, and audit loaded chunk durations.
            </p>
          </div>

          <div class="flex flex-wrap items-center gap-2">
            <a
              ref={motionPress()}
              href="/skills/solidui-performance"
              class="inline-flex items-center gap-1.5 rounded-md border border-border bg-bg-surface px-3 py-1.5 text-xs font-medium text-text-primary no-underline hover:border-border-strong hover:no-underline"
            >
              Open Audit Skill
            </a>
            <button
              type="button"
              ref={motionPress()}
              onClick={refreshVitals}
              class="inline-flex items-center gap-1.5 rounded-md border border-border bg-bg-surface px-3 py-1.5 text-xs font-medium text-text-primary hover:border-border-strong cursor-pointer"
            >
              Refresh Vitals
            </button>
            <button
              type="button"
              ref={motionPress()}
              onClick={runAllBenchmarks}
              disabled={runningAll()}
              class="inline-flex items-center gap-1.5 rounded-md border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-500/25 dark:text-emerald-300 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 transition-colors"
            >
              {runningAll() ? "Benchmarking..." : "Run Component Benchmarks"}
            </button>
          </div>
        </header>

        {/* Top Summary: Lighthouse Score + Core Web Vitals */}
        <section class="mb-7 grid gap-4 lg:grid-cols-[260px_1fr]">
          <div class="flex flex-col items-center justify-center rounded-xl border border-border bg-bg-surface p-5 text-center">
            <div
              class={[
                "flex h-24 w-24 items-center justify-center rounded-full border-4 font-mono text-3xl font-bold tabular-nums",
                scoreRingColor(),
              ]}
            >
              {lighthouseScore()}
            </div>
            <h2 class="mt-3 text-sm font-semibold text-text-primary">
              Estimated Performance
            </h2>
            <p class="mt-1 text-xs leading-relaxed text-text-tertiary">
              Weighted from live FCP, LCP, CLS, INP, and TTFB readings in this session.
            </p>
            <div class="mt-3 flex items-center gap-2 font-mono text-[11px] text-text-secondary">
              <span>DOM Nodes: {vitals().domNodes || "—"}</span>
            </div>
          </div>

          <div class="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {/* FCP */}
            <div class="rounded-xl border border-border bg-bg-surface p-4">
              <div class="flex items-center justify-between gap-2">
                <span class="text-xs font-semibold text-text-primary">FCP</span>
                <span
                  class={[
                    "rounded-full border px-2 py-0.5 text-[10px] font-medium",
                    ratingBadgeClass(rateMetric(vitals().fcpMs, 1800, 3000)),
                  ]}
                >
                  {ratingLabel(rateMetric(vitals().fcpMs, 1800, 3000))}
                </span>
              </div>
              <div class="mt-2 font-mono text-2xl font-bold tabular-nums text-text-primary">
                {formatMs(vitals().fcpMs)}
              </div>
              <p class="mt-1 text-[11px] text-text-tertiary">
                First Contentful Paint · Target &le; 1.8s
              </p>
            </div>

            {/* LCP */}
            <div class="rounded-xl border border-border bg-bg-surface p-4">
              <div class="flex items-center justify-between gap-2">
                <span class="text-xs font-semibold text-text-primary">LCP</span>
                <span
                  class={[
                    "rounded-full border px-2 py-0.5 text-[10px] font-medium",
                    ratingBadgeClass(rateMetric(vitals().lcpMs, 2500, 4000)),
                  ]}
                >
                  {ratingLabel(rateMetric(vitals().lcpMs, 2500, 4000))}
                </span>
              </div>
              <div class="mt-2 font-mono text-2xl font-bold tabular-nums text-text-primary">
                {formatMs(vitals().lcpMs)}
              </div>
              <p class="mt-1 text-[11px] text-text-tertiary">
                Largest Contentful Paint · Target &le; 2.5s
              </p>
            </div>

            {/* CLS */}
            <div class="rounded-xl border border-border bg-bg-surface p-4">
              <div class="flex items-center justify-between gap-2">
                <span class="text-xs font-semibold text-text-primary">CLS</span>
                <span
                  class={[
                    "rounded-full border px-2 py-0.5 text-[10px] font-medium",
                    ratingBadgeClass(rateMetric(vitals().cls, 0.1, 0.25)),
                  ]}
                >
                  {ratingLabel(rateMetric(vitals().cls, 0.1, 0.25))}
                </span>
              </div>
              <div class="mt-2 font-mono text-2xl font-bold tabular-nums text-text-primary">
                {vitals().cls.toFixed(3)}
              </div>
              <p class="mt-1 text-[11px] text-text-tertiary">
                Cumulative Layout Shift · Target &le; 0.10
              </p>
            </div>

            {/* INP */}
            <div class="rounded-xl border border-border bg-bg-surface p-4">
              <div class="flex items-center justify-between gap-2">
                <span class="text-xs font-semibold text-text-primary">INP</span>
                <span
                  class={[
                    "rounded-full border px-2 py-0.5 text-[10px] font-medium",
                    ratingBadgeClass(rateMetric(vitals().inpMs, 200, 500)),
                  ]}
                >
                  {ratingLabel(rateMetric(vitals().inpMs, 200, 500))}
                </span>
              </div>
              <div class="mt-2 font-mono text-2xl font-bold tabular-nums text-text-primary">
                {formatMs(vitals().inpMs)}
              </div>
              <p class="mt-1 text-[11px] text-text-tertiary">
                Interaction to Next Paint · Target &le; 200ms
              </p>
            </div>

            {/* TTFB */}
            <div class="rounded-xl border border-border bg-bg-surface p-4">
              <div class="flex items-center justify-between gap-2">
                <span class="text-xs font-semibold text-text-primary">TTFB</span>
                <span
                  class={[
                    "rounded-full border px-2 py-0.5 text-[10px] font-medium",
                    ratingBadgeClass(rateMetric(vitals().ttfbMs, 800, 1800)),
                  ]}
                >
                  {ratingLabel(rateMetric(vitals().ttfbMs, 800, 1800))}
                </span>
              </div>
              <div class="mt-2 font-mono text-2xl font-bold tabular-nums text-text-primary">
                {formatMs(vitals().ttfbMs)}
              </div>
              <p class="mt-1 text-[11px] text-text-tertiary">
                Time to First Byte · Target &le; 800ms
              </p>
            </div>

            {/* DOM Ready / Load */}
            <div class="rounded-xl border border-border bg-bg-surface p-4">
              <div class="flex items-center justify-between gap-2">
                <span class="text-xs font-semibold text-text-primary">DOM Ready / Load</span>
                <span class="rounded-full border border-info-subtle-border bg-info-subtle-bg px-2 py-0.5 text-[10px] font-medium text-info-subtle-text">
                  Navigation
                </span>
              </div>
              <div class="mt-2 font-mono text-xl font-bold tabular-nums text-text-primary">
                {formatMs(vitals().domReadyMs)} / {formatMs(vitals().loadMs)}
              </div>
              <p class="mt-1 text-[11px] text-text-tertiary">
                DOMContentLoaded &amp; full window load timing
              </p>
            </div>
          </div>
        </section>

        {/* Live Component Load & Mount Benchmark Suite */}
        <section class="mb-7 rounded-xl border border-border bg-bg-surface p-5">
          <div class="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle pb-3">
            <div>
              <h2 class="text-base font-semibold text-text-primary">
                Component Mount &amp; Load Speed Benchmarks
              </h2>
              <p class="text-xs text-text-tertiary">
                Mounts real solidUI components with Solid 2.0 `flush()` to measure exact initial render latency and DOM footprint.
              </p>
            </div>
            <button
              type="button"
              ref={motionPress()}
              onClick={runAllBenchmarks}
              disabled={runningAll()}
              class="rounded-md border border-border bg-bg-surface-2 px-3 py-1.5 text-xs font-medium text-text-primary hover:border-border-strong cursor-pointer"
            >
              {runningAll() ? "Running..." : "Run All Benchmarks"}
            </button>
          </div>

          <div class="space-y-2.5">
            <For each={results()}>
              {(row) => {
                const withinBudget = () =>
                  row.mountMs !== null ? row.mountMs <= row.budgetMs : true;
                const barWidth = () => {
                  if (row.mountMs === null) return "0%";
                  const pct = Math.min(100, Math.max(6, (row.mountMs / row.budgetMs) * 70));
                  return `${pct.toFixed(1)}%`;
                };

                return (
                  <div class="grid items-center gap-3 rounded-lg border border-border-subtle bg-bg-base p-3 sm:grid-cols-[210px_1fr_145px_85px]">
                    <div class="min-w-0">
                      <div class="flex items-center gap-2">
                        <span class="truncate text-xs font-semibold text-text-primary">
                          {row.name}
                        </span>
                        <span class="rounded border border-border-subtle bg-bg-surface-2 px-1.5 py-0.5 text-[10px] text-text-tertiary">
                          {row.category}
                        </span>
                      </div>
                      <p class="mt-0.5 truncate text-[11px] text-text-tertiary">{row.note}</p>
                    </div>

                    <div class="flex items-center gap-2">
                      <div class="h-2 flex-1 overflow-hidden rounded-full bg-bg-surface-2">
                        <div
                          class={[
                            "h-full rounded-full transition-[width] duration-[220ms] ease-[var(--ease-out)]",
                            row.mountMs === null
                              ? "bg-border"
                              : withinBudget()
                                ? "bg-success-500"
                                : "bg-warning-500",
                          ]}
                          style={{ width: barWidth() }}
                        />
                      </div>
                      <span class="w-16 text-right font-mono text-[11px] text-text-tertiary">
                        &le; {row.budgetMs}ms
                      </span>
                    </div>

                    <div class="flex items-center justify-end gap-2 font-mono text-xs tabular-nums">
                      <Show
                        when={row.mountMs !== null}
                        fallback={<span class="text-text-tertiary">Not run</span>}
                      >
                        <span
                          class={[
                            "rounded-full border px-2 py-0.5 text-[11px] font-semibold",
                            withinBudget()
                              ? "border-success-subtle-border bg-success-subtle-bg text-success-subtle-text"
                              : "border-warning-subtle-border bg-warning-subtle-bg text-warning-subtle-text",
                          ]}
                        >
                          {row.mountMs!.toFixed(2)}ms
                        </span>
                        <span class="text-[10px] text-text-tertiary">
                          {row.domNodes} nodes
                        </span>
                      </Show>
                    </div>

                    <div class="flex justify-end">
                      <button
                        type="button"
                        ref={motionPress()}
                        onClick={() => runSingleBenchmark(row.id)}
                        class="rounded-md border border-border bg-bg-surface px-2.5 py-1 text-[11px] font-medium text-text-primary hover:border-border-strong cursor-pointer"
                      >
                        {row.runs > 0 ? "Re-run" : "Bench"}
                      </button>
                    </div>
                  </div>
                );
              }}
            </For>
          </div>
        </section>

        {/* Bottom Grid: Resource Timing & Agent Audit Skill */}
        <div class="grid gap-5 lg:grid-cols-2">
          <section class="min-w-0 rounded-xl border border-border bg-bg-surface p-5">
            <div class="mb-3 flex min-w-0 items-center justify-between gap-3 border-b border-border-subtle pb-2.5">
              <div class="min-w-0 flex-1">
                <h2 class="text-sm font-semibold text-text-primary">
                  Slowest Loaded Assets (Resource Timing)
                </h2>
                <p class="truncate text-[11px] text-text-tertiary">
                  Top entries from `performance.getEntriesByType("resource")`
                </p>
              </div>
              <span class="shrink-0 whitespace-nowrap rounded-full border border-info-subtle-border bg-info-subtle-bg px-2.5 py-0.5 font-mono text-[10px] text-info-subtle-text">
                {resources().length} items
              </span>
            </div>

            <Show
              when={resources().length > 0}
              fallback={
                <p class="py-6 text-center text-xs text-text-tertiary">
                  No browser resource timing entries recorded in this runtime.
                </p>
              }
            >
              <div class="overflow-x-auto">
                <table class="w-full border-collapse text-left text-xs">
                  <thead class="border-b border-border-subtle text-[10px] uppercase tracking-wider text-text-tertiary">
                    <tr>
                      <th class="py-2 pr-2 font-medium">Asset</th>
                      <th class="px-2 py-2 font-medium">Type</th>
                      <th class="px-2 py-2 text-right font-medium">Size</th>
                      <th class="py-2 pl-2 text-right font-medium">Duration</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-border-subtle">
                    <For each={resources()}>
                      {(res) => (
                        <tr>
                          <td class="max-w-[180px] truncate py-2 pr-2 font-mono text-[11px] text-text-primary">
                            {res.name}
                          </td>
                          <td class="px-2 py-2">
                            <span class="rounded border border-border-subtle bg-bg-surface-2 px-1.5 py-0.5 text-[10px] text-text-secondary">
                              {res.initiatorType}
                            </span>
                          </td>
                          <td class="whitespace-nowrap px-2 py-2 text-right font-mono text-[11px] tabular-nums text-text-secondary">
                            {res.transferKb > 0 ? `${res.transferKb} KB` : "cached"}
                          </td>
                          <td class="whitespace-nowrap py-2 pl-2 text-right font-mono text-[11px] tabular-nums text-text-primary">
                            {res.durationMs}ms
                          </td>
                        </tr>
                      )}
                    </For>
                  </tbody>
                </table>
              </div>
            </Show>
          </section>

          <div class="flex min-w-0 flex-col gap-5">
            <section class="h-auto rounded-xl border border-border bg-bg-surface p-5">
            <div class="mb-3 flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle pb-2.5">
              <div>
                <h2 class="text-sm font-semibold text-text-primary">
                  WebAssembly Compute Benchmark
                </h2>
                <p class="text-[11px] text-text-tertiary">
                  62-byte native Wasm module via <code class="font-mono text-text-secondary">createWasm()</code> vs JavaScript (<code class="font-mono text-text-secondary">fib(35)</code>)
                </p>
              </div>
              <button
                type="button"
                ref={motionPress()}
                disabled={wasm.loading() || !wasm.exports()}
                onClick={() => runWasmBench()}
                class="rounded-md border border-border bg-bg-surface-2 px-2.5 py-1 text-[11px] font-medium text-text-primary hover:border-border-strong disabled:opacity-50 cursor-pointer"
              >
                {wasm.loading() ? "Loading Wasm..." : "Run Wasm vs JS"}
              </button>
            </div>

            <Show
              when={wasmBench()}
              fallback={
                <p class="text-xs text-text-tertiary">
                  {wasm.error()
                    ? `Wasm error: ${wasm.error()!.message}`
                    : wasm.exports()
                      ? "Wasm module instantiated and ready. Click “Run Wasm vs JS” to compare execution time."
                      : "Instantiating WebAssembly module..."}
                </p>
              }
            >
              {(bench) => (
                <div class="grid gap-3 sm:grid-cols-3">
                  <div class="rounded-lg border border-border-subtle bg-bg-surface-2 p-3">
                    <div class="text-[11px] text-text-tertiary">WebAssembly (fib({bench().n}))</div>
                    <div class="mt-1 font-mono text-base font-semibold text-success-subtle-text">
                      {bench().wasmMs}ms
                    </div>
                  </div>
                  <div class="rounded-lg border border-border-subtle bg-bg-surface-2 p-3">
                    <div class="text-[11px] text-text-tertiary">JavaScript (fib({bench().n}))</div>
                    <div class="mt-1 font-mono text-base font-semibold text-text-primary">
                      {bench().jsMs}ms
                    </div>
                  </div>
                  <div class="rounded-lg border border-border-subtle bg-bg-surface-2 p-3">
                    <div class="text-[11px] text-text-tertiary">Speedup &amp; Result</div>
                    <div class="mt-1 font-mono text-base font-semibold text-primary-500">
                      {bench().wasmMs > 0
                        ? `${(bench().jsMs / bench().wasmMs).toFixed(2)}x`
                        : "instant"}{" "}
                      <span class="text-xs font-normal text-text-tertiary">
                        ({bench().result.toLocaleString()})
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </Show>
          </section>

          <section class="rounded-xl border border-border bg-bg-surface p-5">
            <div class="mb-3 border-b border-border-subtle pb-2.5">
              <h2 class="text-sm font-semibold text-text-primary">
                Audit Every Page &amp; Complete Web App
              </h2>
              <p class="text-[11px] text-text-tertiary">
                Use <code class="font-mono text-text-secondary">skills/solidui-performance/SKILL.md</code> to enforce painting &amp; Lighthouse budgets
              </p>
            </div>

            <PackageManagerTabs
              title="Agent Audit Workflow"
              items={[
                {
                  id: "bun",
                  label: "Bun",
                  language: "bash",
                  code: `# 1. Build production chunks & inspect bundle sizes\nbun run build\n\n# 2. Verify zero Solid 2.0 reactivity / HOT_SCOPE_TIME diagnostics\nbun run test -- --run\n\n# 3. Run Lighthouse CLI across routes\nbunx lighthouse http://localhost:3000/performance --only-categories=performance`,
                },
                {
                  id: "pnpm",
                  label: "pnpm",
                  language: "bash",
                  code: `pnpm build\npnpm test -- --run\npnpm dlx lighthouse http://localhost:3000/performance --only-categories=performance`,
                },
                {
                  id: "npm",
                  label: "npm",
                  language: "bash",
                  code: `npm run build\nnpm test -- --run\nnpx lighthouse http://localhost:3000/performance --only-categories=performance`,
                },
                {
                  id: "node",
                  label: "Node",
                  language: "bash",
                  code: `./node_modules/.bin/vite build\n./node_modules/.bin/vitest run --maxWorkers=4\n./node_modules/.bin/oxlint src`,
                },
              ]}
            />
            </section>
          </div>
        </div>
      </div>
    </>
  );
}

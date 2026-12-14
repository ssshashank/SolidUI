---
name: solidui-speed-lab
description: Use and extend solidUI's Content Painting & Component Speed Lab (/performance) to measure live FCP, LCP, CLS, INP, TTFB, resource load durations, and Solid 2.0 component mount latency with flush().
---

# Content Painting & Component Speed Lab

## What the Speed Lab Does (`/performance`)

The **Content Painting & Component Speed Lab** (`src/inspector/PerformanceLab.tsx`, routed at `/performance`) gives you a live in-browser telemetry & micro-benchmarking console:

1. **Estimated Lighthouse Performance Score**: Computes a weighted `0–100` score from live browser `FCP`, `LCP`, `CLS`, `INP`, and `TTFB` readings.
2. **Live `PerformanceObserver` Vitals**: Subscribes to `paint`, `largest-contentful-paint`, `layout-shift` (`!hadRecentInput`), and `event` entries with automatic cleanup on unmount.
3. **Real Component Mount Benchmarks**: Mounts actual solidUI components into an offscreen scratch host, calls Solid 2.0 `flush()`, measures `performance.now()` mount duration + DOM node count, and immediately `dispose()`s them.
4. **Resource Timing Table**: Inspects `performance.getEntriesByType("resource")` sorted by duration so slow chunks, fonts, or images stand out immediately.

## Built-in Benchmark Suite (`BENCHMARKS`)

| Benchmark | Category | Budget | What It Tests |
| --- | --- | --- | --- |
| `Button × 50` | Atomic Controls | `<= 12ms` | 50 interactive buttons with `motionPress()` |
| `Checkbox × 25` | Atomic Controls | `<= 12ms` | 25 card-style multi-select options |
| `Tabs (5 panels)` | Navigation | `<= 8ms` | Sliding indicator + 5 panels |
| `MultiSelect (40 tags)` | Inputs | `<= 12ms` | Searchable combobox with 40 options |
| `VirtualizedTable (5,000 rows)` | Data Display | `<= 18ms` | Windowed viewport over 5,000 records |
| `DatePicker (Calendar)` | Inputs | `<= 12ms` | Date picker trigger + formatted state |
| `FileTree` | Navigation | `<= 10ms` | Collapsible hierarchical tree |

## Adding a New Component Benchmark

To benchmark a new or updated component in `src/inspector/PerformanceLab.tsx`:

```tsx
{
  id: "my-widget",
  name: "MyWidget (100 items)",
  category: "Data Display",
  budgetMs: 14,
  note: "Initial mount + flush() cost",
  renderFn: () => <MyWidget items={SAMPLE_ITEMS} />,
}
```

## Rules for Accurate Component Benchmarking

1. **Always `flush()` before stopping the timer:** Solid 2.0 batches writes/renders per microtask; `flush()` forces synchronous DOM application so `performance.now()` captures real mount cost.
2. **Always `dispose()` and `host.remove()` in `finally`:** Prevents leaked reactive scopes or orphaned DOM nodes between runs.
3. **Use an offscreen `position: fixed; left: -9999px` host:** Avoids visible layout flash while still exercising real DOM creation and Solid signal wiring.
4. **Verify zero diagnostics in Vitest:** Keep `src/inspector/performanceLab.test.tsx` passing so every benchmarked component stays free of `[STRICT_*]` and `[REACTIVE_*]` warnings.

## Core Web Vitals Thresholds Used in Scoring

| Vital | Good | Needs Improvement | Poor | Weight |
| --- | --- | --- | --- | --- |
| **FCP** | `<= 1800ms` | `<= 3000ms` | `> 3000ms` | 15% |
| **LCP** | `<= 2500ms` | `<= 4000ms` | `> 4000ms` | 30% |
| **CLS** | `<= 0.1` | `<= 0.25` | `> 0.25` | 25% |
| **INP** | `<= 200ms` | `<= 500ms` | `> 500ms` | 20% |
| **TTFB** | `<= 800ms` | `<= 1800ms` | `> 1800ms` | 10% |

## CLI Audit Commands

```bash
# Build production chunks & inspect sizes
bun run build:ssg

# Verify zero Solid 2.0 reactivity diagnostics
./node_modules/.bin/vitest run src/inspector/performanceLab.test.tsx
```

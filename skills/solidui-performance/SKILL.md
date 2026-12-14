---
name: solidui-performance
description: Audit and optimize Lighthouse Performance, Core Web Vitals (FCP, LCP, INP, CLS, TTFB, TBT), and solidUI component mount/render speed across individual pages and complete web applications. Use when profiling content painting speed, diagnosing slow routes, or enforcing performance budgets.
---

# solidUI Performance, Content Painting & Lighthouse Audit

## Operating Posture

Fast **content painting** and **instant interaction** are first-class UI requirements. Every page and web app built with solidUI should hit **95+ Lighthouse Performance** on desktop and **90+ on mobile** by minimizing main-thread blocking, avoiding layout shifts, and keeping Solid 2.0 reactive scopes lean.

## Core Web Vitals & Lighthouse Budgets

| Metric | Meaning | Good (Green) | Needs Improvement | Poor (Red) | Weight |
| --- | --- | --- | --- | --- | --- |
| **FCP** | First Contentful Paint | `<= 1.8s` | `1.8s – 3.0s` | `> 3.0s` | 10% |
| **LCP** | Largest Contentful Paint | `<= 2.5s` | `2.5s – 4.0s` | `> 4.0s` | 25% |
| **TBT** | Total Blocking Time (proxy for INP) | `<= 200ms` | `200ms – 600ms` | `> 600ms` | 30% |
| **INP** | Interaction to Next Paint | `<= 200ms` | `200ms – 500ms` | `> 500ms` | Field |
| **CLS** | Cumulative Layout Shift | `<= 0.1` | `0.1 – 0.25` | `> 0.25` | 25% |
| **SI / TTFB** | Speed Index / Time to First Byte | `<= 3.4s` / `<= 800ms` | `3.4s – 5.8s` | `> 5.8s` | 10% |

## Component Load & Mount Budgets

| Workload | Target Mount Time | Key Technique |
| --- | --- | --- |
| Atomic control (`Button`, `Switch`, `Label`, `Badge`) | `< 0.5ms` per instance | Zero layout reads in `onSettled`; compositor-only hover/press |
| Composite control (`Select`, `DatePicker`, `PromptInput`) | `< 4ms` initial mount | Lazy `<Portal>` mount only when opened |
| Heavy data view (`Table`, `FileTree`) | `< 12ms` for 50 rows | Keyed `<For>`, fine-grained signal reads |
| Large dataset (`VirtualizedTable` 5,000+ rows) | `< 15ms` initial mount | Windowed row rendering (`overscan` + fixed `rowHeight`) |

## Page-by-Page & Full-App Audit Workflow

When asked to check **content painting speed** or **Lighthouse health** across a page or complete web app, run this 5-step audit:

### 1. Measure Real Browser Timings (`PerformanceObserver`)
Inspect `NavigationTiming`, `PaintTiming`, `largest-contentful-paint`, `layout-shift`, and `event` timings in the browser (or via solidUI's `/performance` lab):
- Check `FCP` (`first-contentful-paint`) and `LCP` element size/timing.
- Check `CLS` entries (`hadRecentInput === false`) to catch late-loading fonts, images without dimensions, or unguarded conditional banners.
- Check `resource` entries for oversized JS/CSS chunks (`> 150 KB` gzipped) or render-blocking stylesheets.

### 2. Inspect Bundle & Route Code-Splitting
Run a production build and inspect chunk sizes:

```bash
./node_modules/.bin/vite build
```

- Verify heavy routes (syntax highlighters, icon catalogs, data tables, playgrounds) are route-split or dynamically imported so the initial `/` entry chunk stays lean.
- Never import entire icon packs eagerly on the critical path when only a few icons are needed.

### 3. Eliminate Content Painting Bottlenecks (FCP & LCP)
1. **Reserve media & skeleton space:** Always set explicit `width`/`height` or `aspect-ratio` on `<Image>` and `<Skeleton>` containers so LCP elements do not shift.
2. **Preload critical fonts & avoid FOIT:** Use `font-display: swap` for web fonts and keep theme CSS tokens inline/minimal.
3. **Stream/defer below-the-fold data:** Wrap async memos in `<Loading fallback={<Skeleton />}>` so the shell paints immediately on first frame.
4. **Never block initial paint with heavy JS loops:** Move expensive transforms out of synchronous route setup.

### 4. Keep Interactions Under 200ms (INP & TBT)
1. **Compositor-only animations:** Animate `transform` and `opacity` instead of `width`, `height`, `top`, or `left` (use `src/utils/motion.ts`).
2. **Window large lists:** Switch from `<Table>` to `<VirtualizedTable>` once row count exceeds ~100 rows.
3. **Avoid `STRICT_READ_UNTRACKED` and cascading `createEffect` chains:** Keep `onSettled` callbacks under `8ms` (enforced by `@solidjs/diagnostics` in Vitest).
4. **Use `class={[base, { active: cond() }]}`** instead of template-string concatenation so Solid patches only changed class keys.

### 5. Verify Programmatically
1. Run the test suite to ensure zero Solid reactivity diagnostics or slow `HOT_SCOPE_TIME` warnings:

```bash
./node_modules/.bin/vitest run --maxWorkers=4
```

2. Run Lighthouse CLI (when auditing a live server) across every key route (`/`, `/motion`, `/performance`, `/components/:slug`, `/skills`):

```bash
bunx lighthouse http://localhost:3000 --only-categories=performance --output=json --quiet
```

## Quick Audit Checklist (Every Page & App)

- [ ] **FCP <= 1.8s** and **LCP <= 2.5s** with no render-blocking scripts in `<head>`
- [ ] **CLS <= 0.1** — every image, media slot, and async region reserves dimensions
- [ ] **INP <= 200ms** — no synchronous >50ms long tasks on click/input handlers
- [ ] **Virtualized lists** used for 100+ row tables or log streams
- [ ] **Portals mounted lazily** for `Modal`, `Drawer`, `Dropdown`, `Popover`, `ContextMenu`
- [ ] **Production chunks inspected** via `vite build` with no accidental barrel-import bloat

## SSG Prerendering (`bun run build:ssg`)

solidUI prerenders all static routes (`/`, `/motion`, `/performance`, `/mcp`, `/graphs`, `/realtime/*`, `/skills/*`, `/guides/*`, `/components/*`) via `scripts/prerender.mjs` into `dist/client/**/index.html`:

- Keep module-level code SSR-safe (`isServer` / `typeof window !== "undefined"` guards).
- Run `bun run build:ssg` whenever adding a new route or markdown guide/skill to verify zero SSR hydration or prerender errors.

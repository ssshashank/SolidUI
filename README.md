# solidUI

- **What it is**: A full-stack **Solid 2.0 + Tailwind CSS v4 + Motion** design system, component inspector, and realtime playground.
- **What's included**:
  - Editorial landing page (`/`) and interactive component catalog (`/overview` & `/components/:slug`).
  - **Solid Realtime** engine (`/realtime` & `/realtime/:slug`) with 20 reactive primitives.
  - **SVG Graphs & Charts** gallery (`/graphs`) with 13 zero-dependency charts.
  - **Motion & View Transitions** playground (`/motion`) with 17 interactive demos.
  - **Speed Lab** (`/performance`), **SSG Markdown Guides** (`/guides`), **16 AI Agent Skills** (`/skills`), **WebAssembly** hooks, **PWA** support, and a zero-dependency **MCP** server (`/mcp`).

---

## Key Features

- **Landing & Component Inspector (`/`, `/overview` & `/components/:slug`)**:
  - Editorial landing showcase (`/`) with hover mega-menus, stepped pixel-wave cards, and stack specs.
  - Interactive catalog (`/overview`) with API/props tables, import snippets, and **Preview | Code** tabs across 71+ components (`Button`, `Input`, `DatePicker`, `TimePicker`, `Select`, `MultiSelect`, `VirtualizedTable`, `Drawer`, `Modal`, `BottomSheet`, `Popover`, `ContextMenu`, `FileTree`, `Carousel`, `BottomNavbar`, `Avatar`, **AI Elements**, **Formisch + Valibot** forms, and **Wasm** widgets).
- **Solid Realtime (`/realtime` & `/realtime/:slug`)**:
  - 20 reactive Solid 2.0 primitives in `src/reactive/createRealtime.ts` with `WebSocket` + automatic `BroadcastChannel` multi-tab sync and live topbar `online` tab counter.
  - *Streams & RPC*: `createRealtimeConnection`, `createLiveStream` (`map`, `replaySince`), `createLiveRpc`, `createLiveBus`, `createLiveOptimistic`, `createLiveOfflineQueue`, `createLiveBinary`, `createLiveDedupUpload` (SHA-256).
  - *Collaboration*: `createLiveRoom` (presence, live cursors, chat), `createLiveSignal`, `createLiveBoard`, `createLiveLobby`, `createLiveTyping`, `createOnlinePresence`.
  - *Cluster & Lifecycle*: `createLiveLeader`, `createLiveCron`, `createLiveLock`, `createLiveRateLimiter`, `createLiveFlags`, `createRealtimeHook`, `createLiveHandler`, `formatPrometheusMetrics`.
- **Graphs & Charts Gallery (`/graphs`)**:
  - 13 zero-dependency SVG visualizations — Sparklines, Line, Stacked Area, Grouped/Stacked Bar, Horizontal Bar, Pie/Donut, Radar, Scatter/Bubble, Activity Heatmap, Radial Progress Rings, Conversion Funnel, Circular Ring Buffer, and Debounced Signal vs Live Input — each with **Preview | Code** tabs.
- **Motion & View Transition Playground (`/motion`)**:
  - 17 live demos covering spring physics, cubic-bezier curves, staggered lists, `motionPress` / `motionPop` / `motionEnter` directives, native `document.startViewTransition()` shared-element morphing, and `vt-page` page transitions.
- **Performance & Speed Lab (`/performance`)**:
  - Live `PerformanceObserver` Core Web Vitals (`FCP`, `LCP`, `CLS`, `INP`, `TTFB`), estimated score ring, resource timing breakdown, and Solid 2.0 `flush()` mount benchmarks.
- **Static Site Generation (SSG) & Content Guides (`/guides`)**:
  - Markdown guides under `content/guides/*.md` prerendered via `bun run build:ssg` (`scripts/prerender.mjs`) into static HTML across **120 routes**.
- **16 AI Agent Skills (`/skills` & `skills/*/SKILL.md`)**:
  - Filterable card catalog with playbooks for components, forms, Valibot, theming, typography, interface craft, responsiveness, motion, performance, PWA, speed lab, testing, reactivity, Wasm, MCP, and realtime.
- **Zero-Dependency MCP Server (`/mcp` & `mcp/server.mjs`)**:
  - JSON-RPC 2.0 stdio server exposing `list_components`, `get_component`, `list_skills`, `get_skill`, and `solidui://*` resources for Antigravity, Cursor, VS Code, and Claude Desktop.
- **Multi-Theme System & PWA**:
  - Light/dark modes + 7 palette presets (`Warm`, `Slate`, `Sage`, `Rose`, `Ocean`, `Violet`, `Ink`) with zero-FOUC `<head>` initialization, `Allo` + `Paper Mono` fonts, and offline service worker caching (`public/sw.js`).

---

## Getting Started

- **Install dependencies** (`bun` recommended; `pnpm` / `npm` also work):
  - `bun install`
- **Start development server**:
  - `bun run dev`
  - Open [http://localhost:3000](http://localhost:3000) (or the active port printed by Vite).
- **Build & prerender 120 static SSG routes**:
  - `bun run build:ssg`
- **Preview production build locally**:
  - `bun run serve`

---

## How to Use

### 1. Import UI Components

```tsx
import { createSignal } from "solid-js";
import { Button } from "./components/_common/button";
import { Avatar } from "./components/_common/avatar";

export function ProfileCard() {
  const [shape, setShape] = createSignal<"circle" | "rounded" | "square">("rounded");

  return (
    <div class="flex items-center gap-3">
      <Avatar.Root shape={shape()}>
        <Avatar.Container>
          <Avatar.Fallback text="Solid UI" />
          <Avatar.Badge />
        </Avatar.Container>
      </Avatar.Root>
      <Button size="sm" onClick={() => setShape("square")}>
        Square Avatar
      </Button>
    </div>
  );
}
```

### 2. Use Solid Realtime Primitives

```tsx
import { createRealtimeConnection, createLiveStream } from "./reactive/createRealtime";

export function LiveCounter() {
  const conn = createRealtimeConnection({ channelName: "ops" });
  const count = createLiveStream("counter", 0, { connection: conn });

  return (
    <button type="button" onClick={() => count.patch((n) => n + 1)}>
      Count: {count.data()} (seq #{count.seq()})
    </button>
  );
}
```

### 3. Connect Your AI Assistant via MCP

Run the MCP server directly or open `/mcp` in the app to copy ready-to-use configs for Antigravity, Cursor, VS Code, or Claude Desktop:

```json
{
  "mcpServers": {
    "solidui": {
      "command": "bun",
      "args": ["/absolute/path/to/solidUI/mcp/server.mjs"]
    }
  }
}
```

### 4. Add a New SSG Content Guide

1. Create `content/guides/my-guide.md` with frontmatter (`title`, `category`, `description`, `order`).
2. Run `bun run build:ssg` — `scripts/prerender.mjs` automatically discovers and prerenders `/guides/my-guide`.

---

## Project Structure

- `content/guides/` — Static Markdown guides prerendered at build time.
- `mcp/server.mjs` — Zero-dependency JSON-RPC 2.0 MCP stdio server.
- `public/` — PWA manifest, service worker (`sw.js`), fonts, and icons.
- `scripts/prerender.mjs` — Post-build SSG prerenderer for all 120 static routes.
- `skills/*/SKILL.md` — 16 AI agent skill playbooks.
- `src/components/_common/` — Solid 2.0 UI primitives (forms, overlays, AI, Wasm, etc.).
- `src/components/_icons/` — Custom and Lucide icon wrappers.
- `src/inspector/` — `LandingShowcase`, `Overview`, `ComponentInspector`, `GraphsGallery`, `RealtimeLab`, `MotionPlayground`, `PerformanceLab`, `McpSetup`, and `SkillViewer`.
- `src/reactive/` — Theme, Realtime, Wasm, PWA, Clipboard, Debounce, Storage, Idle, and KeyCombo hooks.
- `src/routes/` — File-system routes (`/`, `/overview`, `/components/:slug`, `/realtime`, `/graphs`, `/motion`, `/performance`, `/skills`, `/guides`, `/mcp`).
- `src/styles/` — Centralized CSS tokens, light/dark themes, and 7 palette presets.
- `src/utils/` — Motion directives, `cn` helper, and Prism highlighting.

---

## Scripts

- `bun run dev` — Start Vite + Solid 2.0 dev server with HMR.
- `bun run build` — Build production client and SSR bundles to `dist/`.
- `bun run build:ssg` — Build and prerender all 120 static HTML routes into `dist/client`.
- `bun run serve` — Preview the production build locally.
- `bun run lint` — Run `oxlint` across `src/`.
- `bun run mcp` / `bun run mcp:node` — Start the MCP stdio server via Bun or Node.js.
- `./node_modules/.bin/tsc --noEmit` — Run strict TypeScript type checking.
- `./node_modules/.bin/vitest run --maxWorkers=4` — Run unit & `@solidjs/diagnostics` tests.

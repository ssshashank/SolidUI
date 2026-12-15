<div align="center">
  <img src="./public/favicon.svg" alt="solidUI logo" width="64" height="64" />
  <h1>solidUI</h1>
  <p>
    <strong>A full-stack Solid 2.0 + Tailwind CSS v4 + Motion design system, spatial canvas studio, realtime engine, and AI-ready component inspector.</strong>
  </p>

  <p>
    <img src="https://img.shields.io/badge/SolidJS-2.0-2c4f7c?style=flat-square&logo=solid" alt="Solid 2.0" />
    <img src="https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS v4" />
    <img src="https://img.shields.io/badge/Components-79%2B-10b981?style=flat-square" alt="79+ Components" />
    <img src="https://img.shields.io/badge/Agent_Skills-23-8b5cf6?style=flat-square" alt="23 Skills" />
    <img src="https://img.shields.io/badge/MCP-JSON--RPC_2.0-f59e0b?style=flat-square" alt="MCP Server" />
  </p>

  <img src="./public/screenshots/landing-hero.png" alt="solidUI landing page hero section" width="100%" />
</div>

---

## 🚀 Key Modules & Features

| Module | Route | Highlights |
| :--- | :--- | :--- |
| 🧩 **Component Catalog** | `/overview` | 79+ primitives · Preview \| Code \| JSON tabs |
| 📋 **Sprint Kanban & Draggable** | `/components/kanban` | Flicker-free drag-and-drop · Undo toast |
| 🔀 **Code Diff Viewer** | `/components/diff-viewer` | Split/Unified diffs · `j/k/v/s/?` shortcuts |
| 🎨 **Canvas & Workflow Builder** | `/canvas` | FlowScript syntax · `Trigger`/`Action`/`If-Else` nodes |
| 🧠 **JSON Tree → Live UI** | `/json-ui` | Split editor/preview · SSR & CSR recipes |
| ⚡ **Solid Realtime Engine** | `/realtime` | 20 primitives · rooms, locks, offline queues |
| 📊 **SVG Graphs & Charts** | `/graphs` | 13 zero-dependency chart types |
| 🎞️ **Motion & View Transitions** | `/motion` | 17 spring/easing & `startViewTransition()` demos |
| ⏳ **Unicode Text Spinners** | `/components/unicode-spinner` | 40 glyph loaders · solid/gradient/cycle color |
| ⏱️ **Performance Speed Lab** | `/performance` | Live Core Web Vitals & mount benchmarks |
| 💧 **Hydration & SSG Guides** | `/guides` | Static Markdown, prerendered via `bun run build:ssg` |
| 🖥️ **WebGPU Pipelines** | `/overview` → WebGPU | Native `webgpu.org` canvas · WGSL shaders · `createWebGPU()` |
| 🤖 **23 AI Agent Skills & MCP** | `/skills`, `/mcp` | `SKILL.md` playbooks + JSON-RPC 2.0 MCP server |

---

## 🛠️ Getting Started

```bash
# 1. Install dependencies (Bun recommended; pnpm / npm also supported)
bun install

# 2. Start the development server
bun run dev

# 3. Run typecheck & linter
./node_modules/.bin/tsc --noEmit && bun run lint

# 4. Build & prerender static SSG routes
bun run build:ssg

# 5. Preview production build locally
bun run serve
```

---

## 💻 Quick Usage Examples

### 1. Solid 2.0 Component Composition

```tsx
import { createSignal } from "solid-js";
import { Button } from "./src/components/_common/button";
import { Avatar } from "./src/components/_common/avatar";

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

### 2. Declarative JSON → Live UI (SSR & CSR)

```tsx
import { JsonTreeRenderer, type JsonUiNode } from "./src/components/_common/jsonRenderer";

const tree: JsonUiNode = {
  type: "Card",
  props: { title: "Edge Cluster Deployment", subtitle: "Rendered from JSON" },
  children: [
    { type: "Badge", props: { label: "Solid 2.0 SSR" } },
    { type: "Progress", props: { label: "Hydration", value: 92, variant: "success" } },
    { type: "Button", props: { label: "Deploy", variant: "primary", action: "deploy:start" } },
  ],
};

export function DynamicPanel() {
  return <JsonTreeRenderer tree={tree} onAction={(action) => console.log(action)} />;
}
```

### 3. Unicode Text Spinner (AI "Thinking…" state)

```tsx
import { UnicodeSpinner } from "./src/components/_common/unicodeSpinner";

export function AgentStatus() {
  return (
    <UnicodeSpinner
      name="shimmer"
      label="Thinking…"
      shimmerLabel
      colorMode="gradient"
      colors={["#f0b27a", "#22d3ee"]}
    />
  );
}
```

---

## 🛰️ Real Cross-Visitor "Online" Count (Optional)

By default, the `● N online` badge and the Solid Realtime demo (`/realtime`) use `BroadcastChannel`, which only syncs across tabs **on the same device** — this is enough for local multi-tab testing, but on a deployed static site (e.g. Vercel) different visitors can never see each other this way.

To get a genuine, cross-visitor live count:

1. Deploy `realtime-server/server.mjs` (a minimal, zero-dependency Bun WebSocket relay) as its own long-running process on a host that supports persistent connections — **Railway, Fly.io, or Render** (not Vercel serverless functions). Run it with `bun run realtime-server`.
2. Set `VITE_REALTIME_WS_URL=wss://your-deployed-host` in your local `.env` (see `.env.example`) and in your Vercel project's Environment Variables, then redeploy.
3. Leave it unset to keep the existing local-only `BroadcastChannel` behavior — nothing else changes.

See `skills/solidui-realtime/SKILL.md` for the wire protocol and the `createLiveOnlineCount()` primitive.

---

## 🎨 Multi-Theme System & PWA

- **7 Curated Palettes**: `Warm`, `Slate`, `Sage`, `Rose`, `Ocean`, `Violet`, and `Ink` across Light & Dark modes.
- **Zero-FOUC Initialization**: `src/Document.tsx` applies `data-theme` and `data-preset` synchronously in `<head>` before first paint alongside `<HydrationScript />`.
- **Offline PWA**: Service Worker (`public/sw.js`) caches prerendered routes for instant offline navigation.

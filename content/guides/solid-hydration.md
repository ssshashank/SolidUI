---
title: Solid 2.0 Hydration Guide
description: Complete guide to full-app SSR/SSG hydration, streaming <Loading> boundaries, <NoHydration>/<Hydration> islands, and hydration-safe client restoration in Solid 2.0.
category: Architecture
order: 6
---

# Solid 2.0 Hydration Guide

Solid 2.0 hydrates server-rendered or SSG-prerendered HTML without re-creating DOM nodes—attaching fine-grained reactive computations and event listeners directly to the existing markup.

## 1. Full-App SSR & SSG Hydration

In **solidUI**, `vite.config.ts` enables `solid({ start: true, ssr: true })`, and `src/Document.tsx` places `<HydrationScript />` in `<head>`:

```tsx
import { HydrationScript } from "@solidjs/web";

export default function Document(props) {
  return (
    <html lang="en">
      <head>
        <HydrationScript />
      </head>
      <body>{props.children}</body>
    </html>
  );
}
```

- **SSR (`renderToString`)**: Renders the complete HTML synchronously on the server; client entry calls `hydrate(() => <App />, document)`.
- **SSG (`bun run build:ssg`)**: `scripts/prerender.mjs` renders every route into static HTML (`dist/client/`) which hydrates on load.

## 2. Streaming SSR Hydration (`renderToStream` + `<Loading>`)

Use `renderToStream` with `<Loading>` boundaries to flush the initial shell immediately while async memos/promises stream in later:

- The server streams fallback markup first, then sends resolved chunks + inline hydration scripts.
- Solid 2.0 buffers user interactions on pending boundaries and replays them once the streamed chunk hydrates.

## 3. Partial & Island Hydration (`<NoHydration>` / `<Hydration>`)

Skip client hydration on purely static sections while keeping interactive islands alive:

```tsx
import { NoHydration, Hydration } from "@solidjs/web";

export function ArticlePage() {
  return (
    <NoHydration>
      <article>Static server-rendered prose...</article>
      <Hydration>
        <InteractiveLikeButton />
      </Hydration>
    </NoHydration>
  );
}
```

- **`<NoHydration>`**: Emits HTML on the server and skips hydration on the client (zero JS cost for static content).
- **`<Hydration>`**: Re-opens a hydration boundary inside `<NoHydration>` for interactive components.

## 4. Hydration-Safe Client Restoration (`isServer`, `isHydrating()`, `restoreOnClient`)

Never read `localStorage`, `window.innerWidth`, or `Date.now()` differently on the server vs. initial client render. Instead:

- **Guard browser-only branches with `isServer`**:
  ```tsx
  import { isServer } from "@solidjs/web";
  if (isServer) return;
  ```
- **Defer client state restoration with `restoreOnClient()`** (`src/reactive/restoreOnClient.ts`):
  ```tsx
  import { isHydrating, onSettled } from "solid-js";
  import { isServer } from "@solidjs/web";

  export function restoreOnClient(restore: () => unknown): void {
    const hydrating = !isServer && isHydrating();
    if (!isServer && !hydrating) void restore();
    onSettled(() => {
      if (hydrating) void restore();
    });
  }
  ```
- **Guard `<Portal>` overlays**: Wrap portals in `<Show when={!isServer && typeof document !== "undefined"}>` so modals, dropdowns, and toasts only mount on the client.
- **Pre-paint theme script**: `src/Document.tsx` runs `THEME_INIT_SCRIPT` synchronously in `<head>` before hydration to apply `data-theme` and `data-preset` without FOUC.

## 5. Server-to-Client Hydration Data (`getHydrationWriter` / `takeHydrationValue`)

For custom server-to-client state transfer during `renderToString` or `renderToStream`:

- Server writes keyed values with `getHydrationWriter()?.write(key, value)`.
- Client reads them during hydration with `takeHydrationValue(key)`.

## 6. JSON UI (`<JsonTreeRenderer />`) in SSR vs. CSR

`<JsonTreeRenderer />` (`src/components/_common/jsonRenderer/index.tsx`) works seamlessly in both **SSR** and **CSR**:

### SSR (Server-Rendered + Hydrated)
Pass a deterministic or server-hydrated `JsonUiNode` tree so HTML is rendered on the server and hydrated on the client without mismatch:

```tsx
import { isServer, getHydrationWriter, takeHydrationValue } from "@solidjs/web";
import { JsonTreeRenderer, type JsonUiNode } from "../components/_common/jsonRenderer";

export function ServerDrivenCard(props: { initialTree: JsonUiNode }) {
  if (isServer) {
    getHydrationWriter()?.write("json-ui-tree", props.initialTree);
  }
  const hydratedTree = !isServer
    ? (takeHydrationValue<JsonUiNode>("json-ui-tree")?.value ?? props.initialTree)
    : props.initialTree;

  return <JsonTreeRenderer tree={hydratedTree} onAction={(a) => console.log(a)} />;
}
```

### CSR (Client-Side Dynamic / Uploaded JSON)
For live editing, file uploads (`/json-ui`), or `localStorage` restoration, keep the JSON state in a `createSignal` and restore client-only drafts after hydration via `restoreOnClient()`:

```tsx
import { createSignal } from "solid-js";
import { restoreOnClient } from "../reactive/restoreOnClient";
import { JsonTreeRenderer, type JsonUiNode } from "../components/_common/jsonRenderer";

export function ClientJsonBoard(props: { fallbackTree: JsonUiNode }) {
  const [tree, setTree] = createSignal<JsonUiNode>(props.fallbackTree);

  restoreOnClient(() => {
    const saved = localStorage.getItem("custom-ui-tree");
    if (saved) setTree(JSON.parse(saved) as JsonUiNode);
  });

  return <JsonTreeRenderer tree={tree()} onAction={(a) => console.log(a)} />;
}
```

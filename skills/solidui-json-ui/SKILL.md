---
name: solidui-json-ui
description: Render declarative JSON component trees and Canvas snapshots into live, interactive Solid 2.0 UIs with <JsonTreeRenderer /> and /json-ui.
---

# solidUI JSON Tree → Live UI Renderer

Use `src/components/_common/jsonRenderer/index.tsx` (`<JsonTreeRenderer />`) to render declarative JSON trees or exported `<Canvas />` snapshots into live Solid 2.0 components.

## Core Import & Usage

```tsx
import { JsonTreeRenderer, type JsonUiNode } from "../components/_common/jsonRenderer";

const tree: JsonUiNode = {
  type: "Card",
  props: {
    title: "Edge Cluster Deployment",
    subtitle: "Rendered dynamically from a JSON UI tree.",
  },
  children: [
    {
      type: "Row",
      children: [
        { type: "Badge", props: { label: "iad-edge-1" } },
        { type: "Badge", props: { label: "Solid 2.0 SSR" } },
      ],
    },
    { type: "Progress", props: { label: "Bundle Hydration", value: 84, variant: "success" } },
    { type: "Switch", props: { label: "Enable Auto-Rollback", checked: true } },
    {
      type: "Button",
      props: { label: "Deploy Release", variant: "primary", action: "deploy:start" },
    },
  ],
};

export function DynamicPanel() {
  return (
    <JsonTreeRenderer
      tree={tree}
      onAction={(action, node) => console.log("Action:", action, node)}
    />
  );
}
```

## Supported Node Types

- **Layout**: `Card` (`title`, `subtitle`, `class`), `Stack` (`class`), `Row` (`class`), `Grid` (`class`)
- **Typography & Status**: `Heading` (`text`, `class`), `Text` (`text`, `class`), `Badge` (`label`, `class`)
- **Interactive Controls**:
  - `Button`: `label`, `variant` (`default | primary | secondary | success | warning | info | danger | ghost`), `size` (`sm | md`), `action`
  - `Input`: `label`, `name`, `inputType`, `placeholder`, `value`
  - `Switch`: `label`, `checked` (fires `switch:<label>:on/off` via `onAction`)
- **Rich Widgets**:
  - `Progress`: `label`, `value` (`0–100`), `variant`
  - `Accordion`: `title`, `open` (`boolean`), `children`
  - `Canvas`: `height`, `showGrid`, `snapToGrid`, `nodes`, `edges`, `strokes` (also auto-normalized in `/json-ui` if you upload a raw `{ nodes, edges, strokes }` Canvas export)

## Inspecting JSON on Any Component Page

Every component page (`/components/:slug`) includes a **JSON** tab next to **Preview** and **Code** in the top tab bar so you can copy its declarative JSON representation or open `/json-ui` to test and edit it live.

## Solid 2.0 Conventions

- Never destructure `props` inside custom JSON node renderers; read `props.node.*` inside reactive scopes.
- Always route interactive events through `onAction(action, node)` so host state stays deterministic.

## Using JSON UI in SSR vs. CSR

- **SSR (Server-Rendered & Hydrated)**:
  - Render deterministic `JsonUiNode` trees directly on the server, or pass dynamic server payloads via `getHydrationWriter()?.write("ui-tree", tree)` and `takeHydrationValue<JsonUiNode>("ui-tree")` from `@solidjs/web`.
  - Keep initial server and client trees identical to avoid hydration mismatches.
- **CSR (Client-Side Editing, Uploads & `localStorage`)**:
  - Store mutable JSON trees in `createSignal<JsonUiNode>(...)` for real-time preview.
  - Gate browser-only persistence (`localStorage`, uploaded files) with `restoreOnClient()` (`src/reactive/restoreOnClient.ts`) or `isServer` checks.

---
title: Canvas, FlowScript & Draggable Primitives
description: Build freehand boards, interactive node graphs, FlowScript flowcharts, and bounded draggable UIs in Solid 2.0.
category: Capabilities
order: 5
---

# Canvas, FlowScript & Draggable Primitives

solidUI includes a unified spatial workspace (`<Canvas />` at `/canvas`), a bidirectional FlowScript parser/exporter, and a pointer-based `<Draggable />` primitive built on Solid 2.0 reactivity.

## `<Canvas />` (`src/components/_common/canvas/index.tsx`)

Switch seamlessly between three integrated modes inside one component:

1. **Canvas Mode (`initialMode="canvas"`)**: Freehand drawing (`Draw`), `Eraser`, `Box`, `Ellipse`, and `Note` tools with an 8-color swatch palette and `S / M / L / XL` sizing (scales pen stroke width and selected node dimensions).
2. **Flow Mode (`initialMode="flow"`)**: Directed node-graph editor with green output handles, edge-midpoint `+` insertion, animated cubic-bezier edges, `Connect to →` dropdown, MiniMap, Zoom (`-`, `+`), `Fit`, and Lock toggle.
3. **FlowScript Mode (`initialMode="script"`)**: Live split-pane editor and graph preview powered by `parseFlowScriptToSnapshot()` and `exportSnapshotToFlowScript()`.

### Workspace Controls

- **Top-Left Menu Pill**: Full-screen toggle (`[ ]`, `Esc` to exit), Canvas Dark Mode toggle, background pattern (`dots` / `lines` / `none`), `Snap`, `Map`, and `Export`.
- **Bottom History & Tool Dock**: Text-labeled `Undo`, `Redo`, `Delete`, and `Clear` strip above the mode-aware tool dock.

### Workflow-Builder FlowScript (Trigger / Action / If-Else)

`parseFlowScriptToSnapshot()` also understands an n8n/Zapier-style workflow syntax on top of plain Mermaid flowcharts:

- **Edge branch labels**: `Gate -->|Is True| Pass` renders a colored pill badge ("Is True" in emerald, "If False" in violet) at the edge's midpoint.
- **Step types**: suffix any node with `:::trigger`, `:::action`, `:::decision`, or `:::end` to render automation-builder styling — a colored top accent bar + badge, or (for `:::decision`, the default for bare `{Brace}` nodes) a compact rotated diamond.

```
flowchart TD
  Trigger[New Candidate from Submission]:::trigger --> Gate{If / Else}
  Gate -->|Is True| Pass[Passing Criteria]:::action
  Gate -->|If False| Fail[Doesn't Pass the Criteria]:::action
```

Open `/canvas` → **FlowScript Editor** → **Workflow Builder (Trigger/Action/If-Else)** to see this live.

## `<Draggable />` (`src/components/_common/draggable/index.tsx`)

Use `<Draggable>` to make any SolidUI card, panel, or widget draggable with pointer events:

- **Controlled or Uncontrolled**: Pass `defaultPosition={{ x, y }}` or controlled `position` + `onDrag` / `onDragEnd`.
- **Constraints**: Supports `axis="both" | "x" | "y"`, `grid={24}` snapping, `bounds="parent"` (or `{ left, top, right, bottom }`), and CSS `handle` selectors.

## JSON UI Renderer (`/json-ui`)

Upload or paste a JSON component tree into `<JsonTreeRenderer />` (`src/components/_common/jsonRenderer/index.tsx`) to render live SolidUI components (`Button`, `Card`, `Input`, `Pills`, `Avatar`, etc.) directly in the browser.

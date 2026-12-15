---
name: solidui-canvas
description: Build freehand drawing canvases, node graphs, and FlowScript flowcharts in solidUI using the Solid 2.0 <Canvas /> component (fullscreen, dark mode, eraser, handles, MiniMap, S/M/L/XL sizing, JSON & FlowScript import/export).
---

# solidUI Canvas, Flow & FlowScript Studio

Use `src/components/_common/canvas/index.tsx` (`<Canvas />`) for spatial whiteboards, interactive node-flow graphs, and FlowScript flowchart editors in Solid 2.0.

## Core Import & Usage

```tsx
import {
  Canvas,
  parseFlowScriptToSnapshot,
  exportSnapshotToFlowScript,
} from "../components/_common/canvas";

export function WorkspaceBoard() {
  return (
    <Canvas
      initialMode="flow"
      height={560}
      showGrid={true}
      snapToGrid={true}
      showMiniMap={true}
      onExport={(json) => console.log("Snapshot:", json)}
    />
  );
}
```

## 1. Canvas Mode (`initialMode="canvas"` — freehand)

Clean whiteboard interface without node handles or flow edges:
- **2-Tier Floating Dock**:
  - Upper strip: Text-labeled actions `Undo` (`⌘Z`), `Redo` (`⌘⇧Z`), `Delete` (`Del` / `Backspace`), and `Clear`.
  - Lower tool dock: `Select (V)`, `Hand (H)`, `Draw (D)`, `Eraser (E)`, `Box (R)`, `Ellipse (O)`, `Note (N)`.
- **Eraser (`E`)**: Click or drag across freehand strokes (or click shapes) to erase them.
- **Top-Left Menu Pill**: `[ ]` Full-Screen toggle (`Esc` exits), Canvas Dark Mode toggle, background pattern (`dots` / `lines` / `none`), `Snap`, `Map`, and `Export`.
- **Top-Right Style Panel**: 8-color swatch grid and `S` / `M` / `L` / `XL` size controls (defaults to `M`). Clicking a size updates the freehand pen stroke width (`1.5`, `3`, `5.5`, `9`) **and**, when a node is selected, scales that node's dimensions (`0.8×`, `1×`, `1.25×`, `1.5×`) with undo history.

## 2. Flow Mode (`initialMode="flow"` — node-graph)

Interactive directed node-graph editor:
- **Tools**: `Select (V)`, `Hand (H)`, `Node (R)`, `Sink (O)`, `Sticky (N)`, `Arrow (A)`.
- **Connecting Nodes**:
  1. Drag from any node's right-side **green output handle** onto another node to create an animated cubic-bezier edge.
  2. Hover a node and click its right-side **`+`** button to add a connected node or pick from **Connect to Existing**.
  3. Select a node and use the SolidUI **`Connect to →`** `<Dropdown>` in the top-right inspector panel.
- **Insert on Edge**: Click the **`+`** button at any edge's midpoint to insert a new node (`A → NewNode → B`).
- **Animated Edges**: Click any edge to toggle `Flow: ON/OFF` or delete it.
- **MiniMap & Controls**: Bottom-left Zoom (`-`, `+`), `Fit` (auto-frames all nodes), and `🔒/🔓` Lock toggle; bottom-right live MiniMap.

## 3. FlowScript Mode & Utilities (`initialMode="script"`)

Convert between FlowScript flowchart syntax and interactive Flow graphs:
- **`parseFlowScriptToSnapshot(source: string): CanvasSnapshot`**:
  - Parses `flowchart LR`, `flowchart TD`, `graph LR`, and `graph TD`.
  - Supports `[Box]`, `(Round)`, `{Decision}`, `((Circle))` nodes and `-->`, `-.->`, `==>` edges with automatic layered BFS layout.
  - **Edge labels**: `A -->|Is True| B` renders a colored pill badge at the edge's midpoint (green for `true`/`yes`, violet for `false`/`no`, neutral otherwise) — use this for `If / Else` branch outcomes.
  - **Workflow step types**: append `:::trigger`, `:::action`, `:::decision`, or `:::end` to any node to render automation-builder styling (colored top accent bar + `Trigger`/`Action`/`End` badge). A bare `{Brace}` node defaults to `:::decision` and renders as a compact rotated diamond, matching n8n/Zapier-style workflow diagrams:
    ```
    flowchart TD
      Trigger[New Candidate from Submission]:::trigger --> Gate{If / Else}
      Gate -->|Is True| Pass[Passing Criteria]:::action
      Gate -->|If False| Fail[Doesn't Pass the Criteria]:::action
    ```
- **`exportSnapshotToFlowScript(nodes, edges): string`**:
  - Serializes the current node graph (including edge labels and `:::stepType` suffixes) into clean `flowchart LR` FlowScript syntax.
- Switching to the **`FlowScript`** tab inside `<Canvas />` opens a live split-pane editor + preview directly in the workspace (including full-screen mode). `CanvasStudio`'s example picker includes a **"Workflow Builder (Trigger/Action/If-Else)"** preset demonstrating this syntax.

## 4. Playground & Related Spatial Primitives

- **`/canvas` (`CanvasStudio`)**: Full interactive playground with preset boards (`Signal Flow`, `AI Agent Pipeline`, `Whiteboard Sketch`, `Blank Board`), `[ ] Full Playground` mode, FlowScript Studio, and JSON import/export.
- **`<Draggable />` (`src/components/_common/draggable/index.tsx`)**: Pointer-based 2D/axis-locked (`both`, `x`, `y`) dragging with `grid` snapping, `"parent"` or custom `bounds`, and optional `handle` selector.

## Solid 2.0 Conventions

- Never destructure `props` in custom canvas extensions; read `props.*` directly.
- Reuse SolidUI's `<Button>`, `<Input.Field>`, and `<Dropdown>` for all floating controls and inspector panels.

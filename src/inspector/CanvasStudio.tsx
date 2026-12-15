import { Title } from "@solidjs/meta";
import { createSignal, For, Show } from "solid-js";
import { Button } from "../components/_common/button";
import {
  Canvas,
  type CanvasEdge,
  type CanvasNode,
  type CanvasSnapshot,
  type CanvasStroke,
  exportSnapshotToFlowScript,
  parseFlowScriptToSnapshot,
} from "../components/_common/canvas";
import { motionEnter } from "../utils/motion";
import { CodeBlock } from "./CodeBlock";

const FLOW_PRESETS: { id: string; label: string; mode: "canvas" | "flow"; snapshot: CanvasSnapshot }[] = [
  {
    id: "signals",
    label: "Signal Flow",
    mode: "flow",
    snapshot: {
      nodes: [
        { id: "n1", kind: "rect", x: 96, y: 128, width: 156, height: 68, label: "Signal Source", color: "#10b981" },
        { id: "n2", kind: "sticky", x: 336, y: 112, width: 164, height: 88, label: "Computed Memo", color: "#3b82f6" },
        { id: "n3", kind: "circle", x: 576, y: 124, width: 116, height: 76, label: "DOM Sink", color: "#f59e0b" },
      ],
      edges: [
        { id: "e1", from: "n1", to: "n2", animated: true },
        { id: "e2", from: "n2", to: "n3", animated: true },
      ],
      strokes: [],
    },
  },
  {
    id: "agent",
    label: "AI Agent Pipeline",
    mode: "flow",
    snapshot: {
      nodes: [
        { id: "a1", kind: "rect", x: 64, y: 144, width: 156, height: 64, label: "User Prompt", color: "#8b5cf6" },
        { id: "a2", kind: "rect", x: 272, y: 64, width: 160, height: 64, label: "RAG Retriever", color: "#3b82f6" },
        { id: "a3", kind: "rect", x: 272, y: 224, width: 160, height: 64, label: "Tool Executor", color: "#ec4899" },
        { id: "a4", kind: "circle", x: 512, y: 138, width: 120, height: 76, label: "Stream Reply", color: "#10b981" },
      ],
      edges: [
        { id: "ae1", from: "a1", to: "a2", animated: true },
        { id: "ae2", from: "a1", to: "a3", animated: true },
        { id: "ae3", from: "a2", to: "a4", animated: true },
        { id: "ae4", from: "a3", to: "a4", animated: true },
      ],
      strokes: [],
    },
  },
  {
    id: "whiteboard",
    label: "Whiteboard Sketch",
    mode: "canvas",
    snapshot: {
      nodes: [
        { id: "w1", kind: "sticky", x: 112, y: 112, width: 164, height: 88, label: "Sprint Ideas", color: "#f59e0b" },
        { id: "w2", kind: "rect", x: 336, y: 128, width: 160, height: 68, label: "Wireframe Box", color: "#10b981" },
      ],
      edges: [],
      strokes: [],
    },
  },
  {
    id: "blank",
    label: "Blank Board",
    mode: "canvas",
    snapshot: { nodes: [], edges: [], strokes: [] },
  },
];

const FLOWSCRIPT_EXAMPLES: { label: string; code: string }[] = [
  {
    label: "Auth Flow",
    code: `flowchart LR
  Client[Browser Client] --> Gate{JWT Auth Gate}
  Gate -.-> Session[Active Session]
  Gate --> Reject((401 Rejected))`,
  },
  {
    label: "CI/CD Pipeline",
    code: `flowchart LR
  Push[Git Push] --> Lint[Oxlint + TSC]
  Lint --> Build[Vite Build]
  Build -.-> Edge((Deploy Edge))`,
  },
  {
    label: "Top-Down Tree",
    code: `flowchart TD
  Root[App Root] --> Store[Solid Store]
  Root --> Router[Router]
  Store -.-> View((Live UI))`,
  },
  {
    label: "Workflow Builder (Trigger/Action/If-Else)",
    code: `flowchart TD
  Trigger[New Candidate from Submission]:::trigger --> Gate{If / Else}
  Gate -->|Is True| Pass[Passing Criteria]:::action
  Gate -->|If False| Fail[Doesn't Pass the Criteria]:::action
  Pass --> Identify[Mark as "Job Offer", notify department heads]:::action
  Fail --> End((Close Candidate)):::end`,
  },
];

export function CanvasStudio() {
  const [scene, setScene] = createSignal<CanvasSnapshot>(FLOW_PRESETS[0].snapshot);
  const [canvasMode, setCanvasMode] = createSignal<"canvas" | "flow" | "script">("flow");
  const [isFullscreen, setIsFullscreen] = createSignal(false);
  const [exportedJson, setExportedJson] = createSignal<string | null>(null);
  const [exportedFlowScript, setExportedFlowScript] = createSignal<string | null>(null);
  const [showFlowScript, setShowFlowScript] = createSignal(false);
  const [flowScriptCode, setFlowScriptCode] = createSignal(FLOWSCRIPT_EXAMPLES[0].code);
  const [importError, setImportError] = createSignal<string | null>(null);
  let fileInputRef: HTMLInputElement | undefined;

  const handleImportFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text()) as {
        nodes?: CanvasNode[];
        edges?: CanvasEdge[];
        strokes?: CanvasStroke[];
      };
      if (!Array.isArray(parsed.nodes) && !Array.isArray(parsed.strokes)) {
        throw new Error('Expected a Canvas JSON with "nodes", "edges", or "strokes".');
      }
      setScene({
        nodes: Array.isArray(parsed.nodes) ? parsed.nodes : [],
        edges: Array.isArray(parsed.edges) ? parsed.edges : [],
        strokes: Array.isArray(parsed.strokes) ? parsed.strokes : [],
      });
      setImportError(null);
    } catch (err) {
      setImportError(err instanceof Error ? err.message : "Invalid JSON file");
    }
  };

  const renderFlowScript = () => {
    const snap = parseFlowScriptToSnapshot(flowScriptCode());
    if (snap.nodes.length === 0) {
      setImportError("Could not parse any FlowScript nodes. Use syntax like: A[Start] --> B[End]");
      return;
    }
    setImportError(null);
    setCanvasMode("flow");
    setScene(snap);
  };

  return (
    <div class="min-h-full w-full">
      <Title>Canvas &amp; Flow Playground — solidUI</Title>

      <div ref={motionEnter()} class="mx-auto w-full max-w-[1100px] px-4 py-8 sm:px-6 lg:px-8">
        <header class="mb-6 flex flex-col gap-4 border-b border-border-subtle pb-6 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div class="mb-2 flex flex-wrap items-center gap-2">
              <span class="inline-flex items-center gap-1.5 rounded-full border border-primary-subtle-border bg-primary-subtle-bg px-2.5 py-0.5 text-[11px] font-medium text-primary-600 dark:text-primary-300">
                Solid 2.0 Canvas &amp; Flow
              </span>
              <span class="rounded-full border border-border-subtle bg-bg-surface-2 px-2.5 py-0.5 font-mono text-[11px] text-text-tertiary">
                Freehand Canvas · Node Graph · FlowScript
              </span>
            </div>
            <h1 class="text-2xl font-bold tracking-tight text-text-primary sm:text-3xl">
              Canvas &amp; Flow Playground
            </h1>
            <p class="mt-1.5 max-w-2xl text-sm leading-relaxed text-text-secondary">
              Switch between <strong>Canvas</strong> (freehand drawing, eraser, notes &amp; shapes) and <strong>Flow</strong> (node handles, animated edges, MiniMap, &amp; FlowScript import/export).
            </p>
          </div>

          <div class="flex shrink-0 flex-wrap items-center gap-2">
            <input
              ref={(el) => {
                fileInputRef = el;
              }}
              type="file"
              accept=".json,application/json"
              class="hidden"
              onChange={(e) => void handleImportFile(e.currentTarget.files?.[0])}
            />
            <Button variant="default" size="sm" onClick={() => setIsFullscreen(true)}>
              [ ] Full Playground
            </Button>
            <Button variant="default" size="sm" onClick={() => setShowFlowScript((v) => !v)}>
              {showFlowScript() ? "Hide FlowScript" : "FlowScript Editor"}
            </Button>
            <Button variant="primary" size="sm" onClick={() => fileInputRef?.click()}>
              Import .json
            </Button>
            <a
              href="/skills/solidui-canvas"
              class="inline-flex items-center gap-1.5 rounded-md border border-border bg-bg-surface px-3 py-1.5 text-xs font-medium text-text-primary no-underline hover:border-border-strong hover:no-underline"
            >
              Open Canvas Skill
            </a>
          </div>
        </header>

        {/* Presets */}
        <div class="mb-4 flex flex-wrap items-center gap-2">
          <span class="text-xs font-medium text-text-tertiary">Presets:</span>
          <For each={FLOW_PRESETS}>
            {(preset) => (
              <Button
                variant="default"
                size="sm"
                onClick={() => {
                  setImportError(null);
                  setCanvasMode(preset.mode);
                  setScene(preset.snapshot);
                }}
              >
                {preset.label}
              </Button>
            )}
          </For>
        </div>

        {/* Optional FlowScript Import/Export Panel */}
        <Show when={showFlowScript()}>
          <section class="mb-5 rounded-xl border border-border bg-bg-surface p-4">
            <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div class="flex flex-wrap items-center gap-1.5">
                <span class="text-xs font-semibold text-text-primary">FlowScript Flowchart → Flow</span>
                <For each={FLOWSCRIPT_EXAMPLES}>
                  {(ex) => (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setFlowScriptCode(ex.code)}
                      class="px-2 py-0.5 text-[11px]"
                    >
                      {ex.label}
                    </Button>
                  )}
                </For>
              </div>
              <Button variant="primary" size="sm" onClick={renderFlowScript}>
                Render FlowScript → Flow
              </Button>
            </div>
            <textarea
              value={flowScriptCode()}
              onInput={(e) => setFlowScriptCode(e.currentTarget.value)}
              spellcheck="false"
              aria-label="FlowScript diagram editor"
              class="h-28 w-full resize-y rounded-lg border border-border bg-bg-base p-3 font-mono text-xs leading-relaxed text-text-primary outline-none focus:border-primary-500"
            />
          </section>
        </Show>

        <Show when={importError()}>
          {(err) => (
            <div class="mb-4 rounded-lg border border-warning-subtle-border bg-warning-subtle-bg px-3 py-2 font-mono text-xs text-warning-subtle-text">
              {err()}
            </div>
          )}
        </Show>

        <Canvas
          height={560}
          fullscreen={isFullscreen()}
          onFullscreenChange={setIsFullscreen}
          initialMode={canvasMode()}
          initialNodes={scene().nodes}
          initialEdges={scene().edges}
          initialStrokes={scene().strokes}
          onExport={(json) => {
            setExportedJson(json);
            try {
              const snap = JSON.parse(json) as CanvasSnapshot;
              setExportedFlowScript(exportSnapshotToFlowScript(snap.nodes ?? [], snap.edges ?? []));
            } catch {
              setExportedFlowScript(null);
            }
          }}
        />

        <Show when={exportedJson() || exportedFlowScript()}>
          <section class="mt-6 grid gap-4 lg:grid-cols-2">
            <Show when={exportedJson()}>
              {(json) => (
                <div class="min-w-0">
                  <h2 class="mb-2 text-sm font-semibold text-text-primary">Exported JSON Snapshot</h2>
                  <div class="max-h-72 overflow-y-auto rounded-lg">
                    <CodeBlock title="canvas-snapshot.json" language="json" showLineNumbers={false} code={json()} />
                  </div>
                </div>
              )}
            </Show>
            <Show when={exportedFlowScript()}>
              {(mmd) => (
                <div class="min-w-0">
                  <h2 class="mb-2 text-sm font-semibold text-text-primary">Exported FlowScript Flowchart</h2>
                  <div class="max-h-72 overflow-y-auto rounded-lg">
                    <CodeBlock title="diagram.flow" language="markdown" showLineNumbers={false} code={mmd()} />
                  </div>
                </div>
              )}
            </Show>
          </section>
        </Show>

        {/* Detailed Modes, Shortcuts & Integration Guide */}
        <section class="mt-8 grid gap-4 md:grid-cols-3">
          <div class="rounded-xl border border-border bg-bg-surface p-4">
            <div class="mb-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-primary-500">
              01 · Canvas Mode
            </div>
            <h2 class="text-sm font-semibold text-text-primary">Freehand Whiteboard</h2>
            <p class="mt-1.5 text-xs leading-relaxed text-text-secondary">
              Sketch freely with smooth pointer strokes, erase strokes or shapes with the <strong>Eraser</strong>, place boxes, ellipses, and sticky notes, and scale selected items with <strong>S / M / L / XL</strong>.
            </p>
          </div>

          <div class="rounded-xl border border-border bg-bg-surface p-4">
            <div class="mb-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-emerald-500">
              02 · Flow Mode
            </div>
            <h2 class="text-sm font-semibold text-text-primary">Interactive Node Graph</h2>
            <p class="mt-1.5 text-xs leading-relaxed text-text-secondary">
              Drag from green output handles to connect nodes, click <strong>+</strong> on any node or edge midpoint to insert steps, toggle animated flow edges, and navigate large graphs with the live <strong>MiniMap</strong>.
            </p>
          </div>

          <div class="rounded-xl border border-border bg-bg-surface p-4">
            <div class="mb-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-violet-500">
              03 · FlowScript Mode
            </div>
            <h2 class="text-sm font-semibold text-text-primary">Text-to-Graph Sync</h2>
            <p class="mt-1.5 text-xs leading-relaxed text-text-secondary">
              Author <code class="rounded bg-bg-surface-2 px-1 py-0.5 font-mono text-[11px]">flowchart LR</code> or{" "}
              <code class="rounded bg-bg-surface-2 px-1 py-0.5 font-mono text-[11px]">flowchart TD</code> syntax with live split-pane preview, auto BFS layout, and bidirectional JSON/FlowScript export.
            </p>
          </div>
        </section>

        <section class="mt-4 grid gap-4 lg:grid-cols-2">
          <div class="rounded-xl border border-border bg-bg-surface p-5">
            <h2 class="text-sm font-semibold text-text-primary">Keyboard Shortcuts &amp; Controls</h2>
            <div class="mt-3 grid grid-cols-2 gap-x-6 gap-y-2 text-xs">
              <div class="flex items-center justify-between">
                <span class="text-text-secondary">Select / Hand Pan</span>
                <span class="font-mono text-text-primary">V / H</span>
              </div>
              <div class="flex items-center justify-between">
                <span class="text-text-secondary">Draw / Eraser</span>
                <span class="font-mono text-text-primary">D / E</span>
              </div>
              <div class="flex items-center justify-between">
                <span class="text-text-secondary">Node / Sink / Sticky</span>
                <span class="font-mono text-text-primary">R / O / N</span>
              </div>
              <div class="flex items-center justify-between">
                <span class="text-text-secondary">Connect Arrow</span>
                <span class="font-mono text-text-primary">A</span>
              </div>
              <div class="flex items-center justify-between">
                <span class="text-text-secondary">Undo / Redo</span>
                <span class="font-mono text-text-primary">⌘Z / ⌘⇧Z</span>
              </div>
              <div class="flex items-center justify-between">
                <span class="text-text-secondary">Delete / Exit Fullscreen</span>
                <span class="font-mono text-text-primary">Del / Esc</span>
              </div>
            </div>
          </div>

          <div class="rounded-xl border border-border bg-bg-surface p-5">
            <div class="flex items-center justify-between gap-2">
              <h2 class="text-sm font-semibold text-text-primary">Embed in Solid 2.0</h2>
              <div class="flex items-center gap-3 text-xs">
                <a href="/json-ui" class="font-medium text-primary-500 no-underline hover:underline">
                  Test JSON in Studio →
                </a>
                <a href="/guides/canvas-flow-and-draggable" class="font-medium text-text-secondary no-underline hover:text-text-primary hover:underline">
                  Read Guide →
                </a>
              </div>
            </div>
            <div class="mt-3">
              <CodeBlock
                title="WorkspaceBoard.tsx"
                language="tsx"
                showLineNumbers={false}
                code={`import { Canvas } from "../components/_common/canvas";

<Canvas
  initialMode="flow"
  height={560}
  showGrid={true}
  snapToGrid={true}
  showMiniMap={true}
  onExport={(json) => console.log(json)}
/>`}
              />
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

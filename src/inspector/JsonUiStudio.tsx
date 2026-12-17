import { Title } from "@solidjs/meta";
import { createEffect, createMemo, createSignal, For, Show } from "solid-js";
import { Button } from "../components/_common/button";
import { JsonTreeRenderer, type JsonUiNode } from "../components/_common/jsonRenderer";
import { HighlightedTokens } from "./CodeBlock";
import { useTheme } from "../reactive/createTheme";
import { _CN } from "../utils/cn";
import { motionEnter } from "../utils/motion";

const PRESETS: { id: string; label: string; tree: JsonUiNode }[] = [
  {
    id: "deploy",
    label: "Deploy Card",
    tree: {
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
        {
          type: "Progress",
          props: { label: "Bundle Hydration", value: 84, variant: "success" },
        },
        {
          type: "Switch",
          props: { label: "Enable Auto-Rollback", checked: true },
        },
        {
          type: "Row",
          children: [
            { type: "Button", props: { label: "Deploy Release", variant: "primary", action: "deploy:start" } },
            { type: "Button", props: { label: "View Logs", variant: "default", action: "deploy:logs" } },
          ],
        },
      ],
    },
  },
  {
    id: "form",
    label: "Contact Form",
    tree: {
      type: "Card",
      props: {
        title: "Workspace Access Request",
        subtitle: "Interactive inputs & actions driven by JSON.",
      },
      children: [
        {
          type: "Grid",
          children: [
            { type: "Input", props: { label: "Full Name", name: "name", placeholder: "Alex Chen" } },
            { type: "Input", props: { label: "Work Email", name: "email", inputType: "email", placeholder: "alex@company.dev" } },
          ],
        },
        {
          type: "Accordion",
          props: { title: "Permissions & Data Policy", open: false },
          children: [
            { type: "Text", props: { text: "Access tokens are scoped per workspace and rotated every 24 hours." } },
          ],
        },
        {
          type: "Button",
          props: { label: "Submit Request", variant: "success", action: "form:submit" },
        },
      ],
    },
  },
  {
    id: "metrics",
    label: "Metrics Grid",
    tree: {
      type: "Card",
      props: {
        title: "Production Telemetry",
        subtitle: "Live metrics layout composed purely from JSON.",
      },
      children: [
        {
          type: "Grid",
          children: [
            { type: "Progress", props: { label: "Edge Cache Hit", value: 94, variant: "success" } },
            { type: "Progress", props: { label: "Worker CPU Load", value: 38, variant: "info" } },
          ],
        },
        {
          type: "Row",
          children: [
            { type: "Badge", props: { label: "99.98% Uptime" } },
            { type: "Badge", props: { label: "12ms p95" } },
          ],
        },
        { type: "Switch", props: { label: "Auto-Scale Replicas", checked: true } },
      ],
    },
  },
  {
    id: "canvas",
    label: "Embedded Canvas",
    tree: {
      type: "Card",
      props: {
        title: "Canvas Scene via JSON",
        subtitle: "Upload an exported Canvas JSON snapshot or embed a Canvas node.",
      },
      children: [
        {
          type: "Canvas",
          props: { height: 280, showGrid: true, snapToGrid: true },
        },
      ],
    },
  },
];

const QUICK_SNIPPETS: { label: string; node: JsonUiNode }[] = [
  { label: "+ Button", node: { type: "Button", props: { label: "Run Action", variant: "primary", action: "custom:run" } } },
  { label: "+ Badge", node: { type: "Badge", props: { label: "New Tag" } } },
  { label: "+ Input", node: { type: "Input", props: { label: "API Key", name: "apiKey", placeholder: "sk-..." } } },
  { label: "+ Progress", node: { type: "Progress", props: { label: "Sync Progress", value: 72, variant: "info" } } },
  { label: "+ Switch", node: { type: "Switch", props: { label: "Enable Feature", checked: true } } },
  {
    label: "+ Accordion",
    node: {
      type: "Accordion",
      props: { title: "Advanced Settings", open: false },
      children: [{ type: "Text", props: { text: "Configure runtime flags here." } }],
    },
  },
  { label: "+ Heading", node: { type: "Heading", props: { text: "Section Title" } } },
];

function countJsonNodes(tree: JsonUiNode | JsonUiNode[]): number {
  if (Array.isArray(tree)) return tree.reduce((sum, n) => sum + countJsonNodes(n), 0);
  if (!tree || typeof tree !== "object") return 0;
  let total = 1;
  if (Array.isArray(tree.children)) {
    for (const c of tree.children) {
      if (typeof c !== "string") total += countJsonNodes(c);
    }
  }
  return total;
}

function normalizeUploadedTree(raw: unknown): JsonUiNode | JsonUiNode[] {
  if (Array.isArray(raw)) {
    return raw as JsonUiNode[];
  }
  if (raw && typeof raw === "object") {
    const obj = raw as Record<string, unknown>;
    // Support direct Canvas JSON snapshots ({ nodes, edges, strokes })
    if (!("type" in obj) && ("nodes" in obj || "strokes" in obj)) {
      return {
        type: "Canvas",
        props: {
          height: 340,
          nodes: obj.nodes,
          edges: obj.edges,
          strokes: obj.strokes,
        },
      };
    }
    if (typeof obj.type === "string") {
      return obj as unknown as JsonUiNode;
    }
  }
  throw new Error('JSON must be a { "type": "...", "props": {}, "children": [] } tree or Canvas snapshot.');
}

function HighlightedJsonEditor(props: {
  value: string;
  onInput: (next: string) => void;
  ariaLabel: string;
  class?: string;
}) {
  let preRef: HTMLPreElement | undefined;

  const syncScroll = (target: HTMLTextAreaElement) => {
    if (!preRef) return;
    preRef.scrollTop = target.scrollTop;
    preRef.scrollLeft = target.scrollLeft;
  };

  return (
    <div
      class={_CN(
        "relative overflow-hidden bg-code-bg text-code-text",
        props.class
      )}
    >
      <pre
        ref={(el) => {
          preRef = el;
        }}
        aria-hidden="true"
        class="json-editor-prism pointer-events-none absolute inset-0 m-0 overflow-hidden whitespace-pre-wrap break-words p-4 font-mono text-xs leading-relaxed"
      >
        <code class="font-mono text-xs leading-relaxed">
          <HighlightedTokens code={`${props.value}\n`} language="json" />
        </code>
      </pre>
      <textarea
        value={props.value}
        onInput={(e) => {
          props.onInput(e.currentTarget.value);
          syncScroll(e.currentTarget);
        }}
        onScroll={(e) => syncScroll(e.currentTarget)}
        spellcheck="false"
        aria-label={props.ariaLabel}
        class="relative z-10 h-full w-full resize-none bg-transparent p-4 font-mono text-xs leading-relaxed text-transparent caret-text-primary selection:bg-primary-500/25 outline-none whitespace-pre-wrap break-words"
      />
    </div>
  );
}

export function JsonUiStudio() {
  const [rawJson, setRawJson] = createSignal(JSON.stringify(PRESETS[0].tree, null, 2));
  const [activePresetId, setActivePresetId] = createSignal<string>(PRESETS[0].id);
  const [fileName, setFileName] = createSignal<string | null>(null);
  const [dragging, setDragging] = createSignal(false);
  const [copiedJson, setCopiedJson] = createSignal(false);
  const [isFullscreen, setIsFullscreen] = createSignal(false);
  const [fullscreenLayout, setFullscreenLayout] = createSignal<"split" | "editor" | "preview">("split");
  const [renderModeTab, setRenderModeTab] = createSignal<"ssr" | "csr">("ssr");
  const [actionLog, setActionLog] = createSignal<string[]>([]);
  const { isDark, toggleTheme } = useTheme();
  let fileInputRef: HTMLInputElement | undefined;

  createEffect(
    () => isFullscreen(),
    (active) => {
      if (!active) return;
      const onKey = (e: KeyboardEvent) => {
        if (e.key === "Escape") setIsFullscreen(false);
      };
      window.addEventListener("keydown", onKey);
      return () => window.removeEventListener("keydown", onKey);
    }
  );

  const insertSnippet = (node: JsonUiNode) => {
    try {
      const current = JSON.parse(rawJson()) as JsonUiNode | JsonUiNode[];
      if (Array.isArray(current)) {
        setRawJson(JSON.stringify([...current, node], null, 2));
      } else if (current && typeof current === "object") {
        const nextChildren = Array.isArray(current.children) ? [...current.children, node] : [node];
        setRawJson(JSON.stringify({ ...current, children: nextChildren }, null, 2));
      }
    } catch {
      setRawJson(JSON.stringify(node, null, 2));
    }
  };

  const resetToPreset = () => {
    const preset = PRESETS.find((p) => p.id === activePresetId()) ?? PRESETS[0];
    setFileName(null);
    setRawJson(JSON.stringify(preset.tree, null, 2));
  };

  const formatJson = () => {
    try {
      const formatted = JSON.stringify(JSON.parse(rawJson()), null, 2);
      setRawJson(formatted);
    } catch {
      // Keep invalid JSON as-is so the error banner guides the user
    }
  };

  const copyJson = async () => {
    try {
      await navigator.clipboard.writeText(rawJson());
      setCopiedJson(true);
      setTimeout(() => setCopiedJson(false), 1800);
    } catch {
      // Ignore clipboard failures in restricted contexts
    }
  };

  const downloadJson = () => {
    const blob = new Blob([rawJson()], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName() ?? "solidui-tree.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  const parsed = createMemo<{ tree?: JsonUiNode | JsonUiNode[]; error?: string }>(() => {
    try {
      const json = JSON.parse(rawJson());
      return { tree: normalizeUploadedTree(json) };
    } catch (err) {
      return { error: err instanceof Error ? err.message : "Invalid JSON" };
    }
  });

  const loadFile = async (file: File | undefined) => {
    if (!file) return;
    const text = await file.text();
    setFileName(file.name);
    setRawJson(text);
  };

  return (
    <div ref={motionEnter()} class="min-h-full w-full">
      <Title>JSON → UI Renderer — solidUI</Title>

      <div class="mx-auto w-full max-w-[1140px] px-4 py-8 sm:px-6 lg:px-8">
        <header class="mb-7 flex flex-col gap-4 border-b border-border-subtle pb-6 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div class="mb-2 flex flex-wrap items-center gap-2">
              <span class="inline-flex items-center gap-1.5 rounded-full border border-info-subtle-border bg-info-subtle-bg px-2.5 py-0.5 text-[11px] font-medium text-info-subtle-text">
                Declarative JSON Tree
              </span>
              <span class="rounded-full border border-border-subtle bg-bg-surface-2 px-2.5 py-0.5 font-mono text-[11px] text-text-tertiary">
                Card · Button · Input · Progress · Canvas
              </span>
            </div>
            <h1 class="text-2xl font-bold tracking-tight text-text-primary sm:text-3xl">
              JSON Tree → Live UI Renderer
            </h1>
            <p class="mt-1.5 max-w-2xl text-sm leading-relaxed text-text-secondary">
              Upload any <code class="font-mono text-xs">.json</code> UI tree (or exported Canvas snapshot) to render live, interactive solidUI components immediately.
            </p>
          </div>

          <div class="flex flex-wrap items-center gap-2">
            <input
              ref={(el) => {
                fileInputRef = el;
              }}
              type="file"
              accept=".json,application/json"
              class="hidden"
              onChange={(e) => void loadFile(e.currentTarget.files?.[0])}
            />
            <Button variant="default" size="sm" onClick={() => setIsFullscreen(true)}>
              [ ] Full Playground
            </Button>
            <Button variant="primary" size="sm" onClick={() => fileInputRef?.click()}>
              Upload .json File
            </Button>
          </div>
        </header>

        {/* Full-Screen Split Playground Overlay */}
        <Show when={isFullscreen()}>
          <div class="fixed inset-0 z-50 flex flex-col bg-bg-base">
            <div class="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-bg-surface px-4 py-2.5">
              <div class="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  title="Exit Full Screen (Esc)"
                  aria-label="Exit Full Screen"
                  onClick={() => setIsFullscreen(false)}
                  class="px-2 py-1"
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M4 14h6v6" />
                    <path d="M20 10h-6V4" />
                    <path d="m14 10 7-7" />
                    <path d="m3 21 7-7" />
                  </svg>
                </Button>
                <span class="text-sm font-semibold text-text-primary">JSON Tree Playground</span>
                <span class="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] text-emerald-600 dark:text-emerald-300">
                  <span class="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  Live · {parsed().tree ? countJsonNodes(parsed().tree!) : 0} nodes
                </span>
              </div>

              <div class="flex flex-wrap items-center gap-1.5">
                <div class="inline-flex rounded-lg border border-border bg-bg-surface-2 p-0.5">
                  <Button
                    variant={fullscreenLayout() === "split" ? "primary" : "ghost"}
                    size="sm"
                    onClick={() => setFullscreenLayout("split")}
                    class="px-2 py-0.5 text-[11px]"
                  >
                    Split
                  </Button>
                  <Button
                    variant={fullscreenLayout() === "editor" ? "primary" : "ghost"}
                    size="sm"
                    onClick={() => setFullscreenLayout("editor")}
                    class="px-2 py-0.5 text-[11px]"
                  >
                    Editor
                  </Button>
                  <Button
                    variant={fullscreenLayout() === "preview" ? "primary" : "ghost"}
                    size="sm"
                    onClick={() => setFullscreenLayout("preview")}
                    class="px-2 py-0.5 text-[11px]"
                  >
                    Preview
                  </Button>
                </div>
                <span class="mx-0.5 h-4 w-px bg-border-subtle" />
                <For each={PRESETS}>
                  {(preset) => (
                    <Button
                      variant={activePresetId() === preset.id ? "primary" : "default"}
                      size="sm"
                      onClick={() => {
                        setFileName(null);
                        setActivePresetId(preset.id);
                        setRawJson(JSON.stringify(preset.tree, null, 2));
                      }}
                    >
                      {preset.label}
                    </Button>
                  )}
                </For>
                <span class="mx-0.5 h-4 w-px bg-border-subtle" />
                <Button variant="ghost" size="sm" onClick={formatJson}>Format</Button>
                <Button variant="ghost" size="sm" onClick={() => void copyJson()}>
                  {copiedJson() ? "Copied" : "Copy"}
                </Button>
                <Button variant="ghost" size="sm" onClick={resetToPreset}>Reset</Button>
                <Button variant="default" size="sm" onClick={() => fileInputRef?.click()}>
                  Upload .json
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={toggleTheme}
                  title={isDark() ? "Switch to Light Mode" : "Switch to Dark Mode"}
                  aria-label={isDark() ? "Switch to Light Mode" : "Switch to Dark Mode"}
                  class="px-2 py-1"
                >
                  <Show
                    when={isDark()}
                    fallback={
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
                      </svg>
                    }
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                      <circle cx="12" cy="12" r="4" />
                      <path d="M12 2v2" />
                      <path d="M12 20v2" />
                      <path d="m4.93 4.93 1.41 1.41" />
                      <path d="m17.66 17.66 1.41 1.41" />
                      <path d="M2 12h2" />
                      <path d="M20 12h2" />
                      <path d="m6.34 17.66-1.41 1.41" />
                      <path d="m19.07 4.93-1.41 1.41" />
                    </svg>
                  </Show>
                </Button>
              </div>
            </div>

            <div class="flex flex-wrap items-center gap-1.5 border-b border-border-subtle bg-bg-surface-2/40 px-4 py-2">
              <span class="text-[11px] font-medium text-text-tertiary">Insert Node:</span>
              <For each={QUICK_SNIPPETS}>
                {(item) => (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => insertSnippet(item.node)}
                    class="px-2 py-0.5 font-mono text-[11px]"
                  >
                    {item.label}
                  </Button>
                )}
              </For>
            </div>

            <div
              class={_CN(
                "grid min-h-0 flex-1 grid-cols-1",
                fullscreenLayout() === "split" ? "lg:grid-cols-2" : "grid-cols-1"
              )}
            >
              {/* Left: Full-Height JSON Editor */}
              <Show when={fullscreenLayout() !== "preview"}>
              <div class="flex min-h-0 flex-col border-b border-border lg:border-r lg:border-b-0">
                <div class="flex items-center justify-between border-b border-border-subtle bg-bg-surface px-4 py-2">
                  <span class="font-mono text-[11px] font-semibold uppercase tracking-wider text-text-tertiary">
                    JSON Input (Paste or Write)
                  </span>
                  <span class="font-mono text-[10px] text-text-tertiary">Auto-syncs on edit</span>
                </div>
                <HighlightedJsonEditor
                  value={rawJson()}
                  onInput={setRawJson}
                  ariaLabel="Full screen JSON UI tree editor"
                  class="min-h-0 flex-1 w-full"
                />
                <Show when={parsed().error}>
                  {(err) => (
                    <div class="border-t border-warning-subtle-border bg-warning-subtle-bg px-4 py-2 font-mono text-xs text-warning-subtle-text">
                      {err()}
                    </div>
                  )}
                </Show>
              </div>
              </Show>

              {/* Right: Full-Height Live UI Preview */}
              <Show when={fullscreenLayout() !== "editor"}>
              <div class="flex min-h-0 flex-col overflow-y-auto bg-bg-base p-5">
                <div class="mb-3 flex items-center justify-between">
                  <span class="font-mono text-[11px] font-semibold uppercase tracking-wider text-text-tertiary">
                    Real-Time UI Preview
                  </span>
                </div>
                <div class="rounded-xl border border-border bg-bg-surface p-5">
                  <Show
                    when={parsed().tree}
                    fallback={
                      <p class="py-12 text-center text-xs text-text-tertiary">
                        Fix JSON syntax on the left to render UI.
                      </p>
                    }
                  >
                    {(tree) => (
                      <JsonTreeRenderer
                        tree={tree()}
                        onAction={(action) =>
                          setActionLog((prev) => [`[${new Date().toLocaleTimeString()}] ${action}`, ...prev].slice(0, 8))
                        }
                      />
                    )}
                  </Show>
                </div>

                <div class="mt-4 rounded-xl border border-border-subtle bg-bg-surface p-3.5">
                  <div class="mb-1.5 flex items-center justify-between">
                    <span class="font-mono text-[10px] uppercase tracking-wider text-text-tertiary">
                      Interactive Action Log
                    </span>
                    <Show when={actionLog().length > 0}>
                      <Button variant="ghost" size="sm" onClick={() => setActionLog([])} class="px-2 py-0.5 text-[11px]">
                        Clear
                      </Button>
                    </Show>
                  </div>
                  <div class="space-y-1 font-mono text-[11px] text-text-secondary">
                    <Show when={actionLog().length > 0} fallback={<span class="text-text-tertiary">Click buttons or toggle switches in the rendered UI to see events.</span>}>
                      <For each={actionLog()}>{(entry) => <div>{entry}</div>}</For>
                    </Show>
                  </div>
                </div>
              </div>
              </Show>
            </div>
          </div>
        </Show>

        {/* Presets & Quick-Add Playground Toolbar */}
        <div class="mb-4 flex flex-col gap-2.5 rounded-xl border border-border-subtle bg-bg-surface-2/40 p-3">
          <div class="flex flex-wrap items-center gap-2">
            <span class="text-xs font-medium text-text-tertiary">Presets:</span>
            <For each={PRESETS}>
              {(preset) => (
                <Button
                  variant={activePresetId() === preset.id ? "primary" : "default"}
                  size="sm"
                  onClick={() => {
                    setFileName(null);
                    setActivePresetId(preset.id);
                    setRawJson(JSON.stringify(preset.tree, null, 2));
                  }}
                >
                  {preset.label}
                </Button>
              )}
            </For>
            <Show when={fileName()}>
              {(name) => (
                <span class="ml-auto rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[11px] text-emerald-600 dark:text-emerald-300">
                  Loaded: {name()}
                </span>
              )}
            </Show>
          </div>

          <div class="flex flex-wrap items-center gap-1.5 border-t border-border-subtle/70 pt-2">
            <span class="text-[11px] font-medium text-text-tertiary">Insert Node:</span>
            <For each={QUICK_SNIPPETS}>
              {(item) => (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => insertSnippet(item.node)}
                  class="px-2 py-0.5 font-mono text-[11px]"
                >
                  {item.label}
                </Button>
              )}
            </For>
          </div>
        </div>

        <div class="grid gap-5 lg:grid-cols-2">
          {/* Left: Dropzone + JSON Editor */}
          <div class="flex flex-col gap-3">
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                void loadFile(e.dataTransfer?.files?.[0]);
              }}
              onClick={() => fileInputRef?.click()}
              class={_CN(
                "flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed px-4 py-5 text-center transition-colors",
                dragging()
                  ? "border-primary-500 bg-primary-subtle-bg/50"
                  : "border-border bg-bg-surface hover:border-border-strong"
              )}
            >
              <span class="text-xs font-medium text-text-primary">
                Drop a <code class="font-mono">.json</code> file here, or click to browse
              </span>
              <span class="mt-1 text-[11px] text-text-tertiary">
                Supports UI trees (Card, Stack, Row, Grid, Button, Input, Progress, Switch, Accordion, Canvas) and Canvas snapshots.
              </span>
            </div>

            <div class="flex items-center justify-between gap-2">
              <span class="font-mono text-[11px] font-semibold uppercase tracking-wider text-text-tertiary">
                JSON Tree Editor
              </span>
              <div class="flex items-center gap-1.5">
                <Button variant="ghost" size="sm" onClick={formatJson} class="px-2 py-0.5 text-[11px]">
                  Format
                </Button>
                <Button variant="ghost" size="sm" onClick={() => void copyJson()} class="px-2 py-0.5 text-[11px]">
                  {copiedJson() ? "Copied" : "Copy"}
                </Button>
                <Button variant="ghost" size="sm" onClick={downloadJson} class="px-2 py-0.5 text-[11px]">
                  Download
                </Button>
                <Button variant="ghost" size="sm" onClick={resetToPreset} class="px-2 py-0.5 text-[11px]">
                  Reset
                </Button>
              </div>
            </div>

            <HighlightedJsonEditor
              value={rawJson()}
              onInput={setRawJson}
              ariaLabel="JSON UI tree editor"
              class="h-[380px] w-full rounded-xl border border-border focus-within:border-primary-500"
            />

            <Show when={parsed().error}>
              {(err) => (
                <div class="rounded-lg border border-warning-subtle-border bg-warning-subtle-bg px-3 py-2 font-mono text-xs text-warning-subtle-text">
                  {err()}
                </div>
              )}
            </Show>
          </div>

          {/* Right: Live Rendered UI + Action Log */}
          <div class="flex flex-col gap-3">
            <div class="rounded-xl border border-border bg-bg-surface p-4">
              <div class="mb-3 flex items-center justify-between border-b border-border-subtle pb-2">
                <span class="font-mono text-[11px] font-semibold uppercase tracking-wider text-text-tertiary">
                  Real-Time Preview
                </span>
                <span class="inline-flex items-center gap-1.5 font-mono text-[10px] text-emerald-500">
                  <span class="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  Live · {parsed().tree ? countJsonNodes(parsed().tree!) : 0} nodes
                </span>
              </div>

              <Show
                when={parsed().tree}
                fallback={
                  <p class="py-10 text-center text-xs text-text-tertiary">
                    Fix JSON syntax on the left to render UI.
                  </p>
                }
              >
                {(tree) => (
                  <JsonTreeRenderer
                    tree={tree()}
                    onAction={(action) =>
                      setActionLog((prev) => [`[${new Date().toLocaleTimeString()}] ${action}`, ...prev].slice(0, 6))
                    }
                  />
                )}
              </Show>
            </div>

            <div class="rounded-xl border border-border-subtle bg-bg-surface p-3.5">
              <div class="mb-1.5 flex items-center justify-between">
                <span class="font-mono text-[10px] uppercase tracking-wider text-text-tertiary">
                  Interactive Action Log
                </span>
                <Show when={actionLog().length > 0}>
                  <Button variant="ghost" size="sm" onClick={() => setActionLog([])} class="px-2 py-0.5 text-[11px]">
                    Clear
                  </Button>
                </Show>
              </div>
              <div class="space-y-1 font-mono text-[11px] text-text-secondary">
                <Show when={actionLog().length > 0} fallback={<span class="text-text-tertiary">Click buttons or toggle switches in the rendered UI to see events.</span>}>
                  <For each={actionLog()}>{(entry) => <div>{entry}</div>}</For>
                </Show>
              </div>
            </div>
          </div>
        </div>

        {/* How to Use & Supported Node Schema */}
        <section class="mt-8 grid gap-4 lg:grid-cols-2">
          <div class="rounded-xl border border-border bg-bg-surface p-5">
            <h2 class="text-sm font-semibold text-text-primary">How to Use in Solid 2.0</h2>
            <ol class="mt-3 space-y-2 text-xs leading-relaxed text-text-secondary">
              <li>
                <strong class="text-text-primary">1. Author or upload a JSON tree:</strong> Every node uses{" "}
                <code class="rounded bg-bg-surface-2 px-1 py-0.5 font-mono text-[11px]">{"{ type, props?, children? }"}</code>{" "}
                (or an exported Canvas snapshot with <code class="rounded bg-bg-surface-2 px-1 py-0.5 font-mono text-[11px]">nodes</code> / <code class="rounded bg-bg-surface-2 px-1 py-0.5 font-mono text-[11px]">strokes</code>).
              </li>
              <li>
                <strong class="text-text-primary">2. Render with &lt;JsonTreeRenderer /&gt;:</strong> Pass your parsed JSON to{" "}
                <code class="rounded bg-bg-surface-2 px-1 py-0.5 font-mono text-[11px]">tree</code> and handle interactive events via{" "}
                <code class="rounded bg-bg-surface-2 px-1 py-0.5 font-mono text-[11px]">onAction</code>.
              </li>
              <li>
                <strong class="text-text-primary">3. Inspect any component&apos;s Luna document:</strong> Open any component page and switch to the{" "}
                <strong class="text-text-primary">Luna</strong> tab next to Preview &amp; Code to copy the document an AI agent writes for it.
              </li>
            </ol>
            <pre class="mt-3 overflow-x-auto rounded-lg border border-border-subtle bg-code-bg p-3 font-mono text-[11px] text-code-text">
{`import { JsonTreeRenderer } from "../components/_common/jsonRenderer";

<JsonTreeRenderer
  tree={jsonTree}
  onAction={(action, node) => console.log(action, node)}
/>`}
            </pre>
          </div>

          <div class="rounded-xl border border-border bg-bg-surface p-5">
            <h2 class="text-sm font-semibold text-text-primary">Supported Node Types</h2>
            <div class="mt-3 grid grid-cols-2 gap-2 text-[11px]">
              <div class="rounded-lg border border-border-subtle bg-bg-surface-2/60 p-2">
                <div class="font-mono font-semibold text-text-primary">Card / Stack / Row / Grid</div>
                <div class="mt-0.5 text-text-secondary">Layout containers (`title`, `subtitle`, `class`, `children`)</div>
              </div>
              <div class="rounded-lg border border-border-subtle bg-bg-surface-2/60 p-2">
                <div class="font-mono font-semibold text-text-primary">Heading / Text / Badge</div>
                <div class="mt-0.5 text-text-secondary">Typography &amp; pills (`text`, `label`, `class`)</div>
              </div>
              <div class="rounded-lg border border-border-subtle bg-bg-surface-2/60 p-2">
                <div class="font-mono font-semibold text-text-primary">Button / Input / Switch</div>
                <div class="mt-0.5 text-text-secondary">Interactive controls (`label`, `variant`, `action`, `checked`)</div>
              </div>
              <div class="rounded-lg border border-border-subtle bg-bg-surface-2/60 p-2">
                <div class="font-mono font-semibold text-text-primary">Progress / Accordion / Canvas</div>
                <div class="mt-0.5 text-text-secondary">Rich widgets (`value`, `title`, `open`, `height`, `nodes`)</div>
              </div>
            </div>
          </div>
        </section>

        {/* SSR & CSR Usage Details */}
        <section class="mt-5 rounded-xl border border-border bg-bg-surface p-5">
          <div class="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle pb-3">
            <div>
              <h2 class="text-sm font-semibold text-text-primary">Using JSON UI in SSR &amp; CSR</h2>
              <p class="mt-0.5 text-xs text-text-secondary">
                Render deterministic JSON trees on the server during SSR/SSG, or stream &amp; edit dynamically on the client.
              </p>
            </div>
            <div class="inline-flex rounded-lg border border-border bg-bg-surface-2 p-0.5">
              <Button
                variant={renderModeTab() === "ssr" ? "primary" : "ghost"}
                size="sm"
                onClick={() => setRenderModeTab("ssr")}
                class="px-2.5 py-0.5 text-[11px]"
              >
                SSR (Hydrated)
              </Button>
              <Button
                variant={renderModeTab() === "csr" ? "primary" : "ghost"}
                size="sm"
                onClick={() => setRenderModeTab("csr")}
                class="px-2.5 py-0.5 text-[11px]"
              >
                CSR (Client-Side)
              </Button>
            </div>
          </div>

          <Show when={renderModeTab() === "ssr"}>
            <div class="mt-3 space-y-2">
              <p class="text-xs leading-relaxed text-text-secondary">
                Pass the server-fetched <code class="rounded bg-bg-surface-2 px-1 py-0.5 font-mono text-[11px]">JsonUiNode</code> tree via{" "}
                <code class="rounded bg-bg-surface-2 px-1 py-0.5 font-mono text-[11px]">getHydrationWriter()</code> and{" "}
                <code class="rounded bg-bg-surface-2 px-1 py-0.5 font-mono text-[11px]">takeHydrationValue()</code> so SSR markup matches client hydration cleanly.
              </p>
              <pre class="overflow-x-auto rounded-lg border border-border-subtle bg-code-bg p-3.5 font-mono text-[11px] text-code-text">
{`import { isServer, getHydrationWriter, takeHydrationValue } from "@solidjs/web";
import { JsonTreeRenderer, type JsonUiNode } from "../components/_common/jsonRenderer";

export function ServerJsonPage(props: { initialTree: JsonUiNode }) {
  if (isServer) getHydrationWriter()?.write("json-ui-tree", props.initialTree);
  const tree = !isServer
    ? (takeHydrationValue<JsonUiNode>("json-ui-tree")?.value ?? props.initialTree)
    : props.initialTree;

  return <JsonTreeRenderer tree={tree} onAction={(action) => console.log(action)} />;
}`}
              </pre>
            </div>
          </Show>

          <Show when={renderModeTab() === "csr"}>
            <div class="mt-3 space-y-2">
              <p class="text-xs leading-relaxed text-text-secondary">
                For interactive editing, file uploads, or <code class="rounded bg-bg-surface-2 px-1 py-0.5 font-mono text-[11px]">localStorage</code> drafts, store the tree in{" "}
                <code class="rounded bg-bg-surface-2 px-1 py-0.5 font-mono text-[11px]">createSignal</code> and restore client state after hydration via{" "}
                <code class="rounded bg-bg-surface-2 px-1 py-0.5 font-mono text-[11px]">restoreOnClient()</code>.
              </p>
              <pre class="overflow-x-auto rounded-lg border border-border-subtle bg-code-bg p-3.5 font-mono text-[11px] text-code-text">
{`import { createSignal } from "solid-js";
import { restoreOnClient } from "../reactive/restoreOnClient";
import { JsonTreeRenderer, type JsonUiNode } from "../components/_common/jsonRenderer";

export function ClientJsonPlayground(props: { fallbackTree: JsonUiNode }) {
  const [tree, setTree] = createSignal<JsonUiNode>(props.fallbackTree);

  restoreOnClient(() => {
    const saved = localStorage.getItem("custom-ui-tree");
    if (saved) setTree(JSON.parse(saved) as JsonUiNode);
  });

  return <JsonTreeRenderer tree={tree()} onAction={(action) => console.log(action)} />;
}`}
              </pre>
            </div>
          </Show>
        </section>
      </div>
    </div>
  );
}

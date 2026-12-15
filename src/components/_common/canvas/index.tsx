import { createEffect, createMemo, createSignal, For, onSettled, Show } from "solid-js";
import { _CN } from "../../../utils/cn";
import { Button } from "../button";
import { Dropdown, DropdownContent, DropdownItem, DropdownTrigger } from "../dropdown";
import { Input } from "../inputField";

export type CanvasMode = "canvas" | "flow" | "script";
export type CanvasTool =
  | "select"
  | "hand"
  | "pen"
  | "marker"
  | "pencil"
  | "eraser"
  | "rect"
  | "circle"
  | "sticky"
  | "connect";
export type CanvasBackground = "dots" | "lines" | "none";

export type FlowStepType = "trigger" | "action" | "decision" | "end";

export interface CanvasNode {
  id: string;
  kind: "rect" | "circle" | "sticky";
  x: number;
  y: number;
  width: number;
  height: number;
  label: string;
  color: string;
  stepType?: FlowStepType;
}

export interface CanvasEdge {
  id: string;
  from: string;
  to: string;
  animated?: boolean;
  label?: string;
}

export interface CanvasStroke {
  id: string;
  points: { x: number; y: number }[];
  color: string;
  width: number;
  opacity?: number;
}

export interface CanvasSnapshot {
  nodes: CanvasNode[];
  edges: CanvasEdge[];
  strokes: CanvasStroke[];
}

export interface CanvasProps {
  initialMode?: CanvasMode;
  fullscreen?: boolean;
  onFullscreenChange?: (next: boolean) => void;
  initialNodes?: CanvasNode[];
  initialEdges?: CanvasEdge[];
  initialStrokes?: CanvasStroke[];
  height?: number;
  showGrid?: boolean;
  snapToGrid?: boolean;
  showMiniMap?: boolean;
  onExport?: (json: string) => void;
  class?: string;
}

const FLOWSCRIPT_PALETTE = ["#10b981", "#3b82f6", "#f59e0b", "#8b5cf6", "#ec4899"];

const FLOW_STEP_TYPES: readonly FlowStepType[] = ["trigger", "action", "decision", "end"];

/** Visual accents per workflow step-type, used by both the node & FlowScript preview renderers. */
export const FLOW_STEP_STYLES: Record<FlowStepType, { badge: string; accent: string; barClass: string; badgeClass: string }> = {
  trigger: { badge: "Trigger", accent: "#ef4444", barClass: "bg-red-500", badgeClass: "border-red-500/25 bg-red-500/10 text-red-600 dark:text-red-300" },
  action: { badge: "Action", accent: "#10b981", barClass: "bg-emerald-500", badgeClass: "border-emerald-500/25 bg-emerald-500/10 text-emerald-600 dark:text-emerald-300" },
  decision: { badge: "If / Else", accent: "#f97316", barClass: "bg-orange-500", badgeClass: "border-orange-500/25 bg-orange-500/10 text-orange-600 dark:text-orange-300" },
  end: { badge: "End", accent: "#64748b", barClass: "bg-slate-500", badgeClass: "border-slate-500/25 bg-slate-500/10 text-slate-600 dark:text-slate-300" },
};

function parseFlowScriptToken(
  raw: string
): { id: string; label: string; kind: "rect" | "circle" | "sticky"; stepType?: FlowStepType } {
  let token = raw.trim();
  let stepType: FlowStepType | undefined;
  const classMatch = token.match(/^(.*):::\s*([A-Za-z]+)$/);
  if (classMatch) {
    token = classMatch[1].trim();
    const cls = classMatch[2].toLowerCase() as FlowStepType;
    if (FLOW_STEP_TYPES.includes(cls)) stepType = cls;
  }
  const circleMatch = token.match(/^([A-Za-z0-9_-]+)\(\((.+?)\)\)$/);
  if (circleMatch) return { id: circleMatch[1], label: circleMatch[2].trim(), kind: "circle", stepType };
  const roundMatch = token.match(/^([A-Za-z0-9_-]+)\((.+?)\)$/);
  if (roundMatch) return { id: roundMatch[1], label: roundMatch[2].trim(), kind: "rect", stepType };
  const braceMatch = token.match(/^([A-Za-z0-9_-]+)\{(.+?)\}$/);
  if (braceMatch) return { id: braceMatch[1], label: braceMatch[2].trim(), kind: "sticky", stepType: stepType ?? "decision" };
  const rectMatch = token.match(/^([A-Za-z0-9_-]+)\[(.+?)\]$/);
  if (rectMatch) return { id: rectMatch[1], label: rectMatch[2].trim(), kind: "rect", stepType };
  const bareId = token.replace(/[^A-Za-z0-9_-]/g, "") || "node";
  return { id: bareId, label: token, kind: "rect", stepType };
}

/**
 * Parses FlowScript `flowchart TD` / `flowchart LR` syntax into auto-laid-out Canvas nodes & edges.
 */
export function parseFlowScriptToSnapshot(source: string): CanvasSnapshot {
  const lines = source
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith("%%"));

  const isTopDown = lines.some((l) => /^(?:flowchart|graph)\s+(TD|TB)\b/i.test(l));
  const nodeMap = new Map<
    string,
    { id: string; label: string; kind: "rect" | "circle" | "sticky"; stepType?: FlowStepType }
  >();
  const edges: CanvasEdge[] = [];
  const inDegree = new Map<string, number>();

  const ensureNode = (tok: string) => {
    const parsed = parseFlowScriptToken(tok);
    const existing = nodeMap.get(parsed.id);
    if (!parsed.stepType && existing?.stepType) parsed.stepType = existing.stepType;
    if (!existing || (existing.label === existing.id && parsed.label !== parsed.id)) {
      nodeMap.set(parsed.id, parsed);
    } else if (existing && parsed.stepType && !existing.stepType) {
      existing.stepType = parsed.stepType;
    }
    if (!inDegree.has(parsed.id)) inDegree.set(parsed.id, 0);
    return parsed.id;
  };

  for (const line of lines) {
    if (/^(?:flowchart|graph)\s+/i.test(line)) continue;
    const edgeMatch = line.match(
      /^(.+?)\s+(-->|-.->|==>)(?:\|([^|]+)\|)?\s+(.+?)$/
    );
    if (edgeMatch) {
      const fromId = ensureNode(edgeMatch[1]);
      const arrow = edgeMatch[2];
      const label = edgeMatch[3]?.trim();
      const toId = ensureNode(edgeMatch[4]);
      inDegree.set(toId, (inDegree.get(toId) ?? 0) + 1);
      edges.push({
        id: `m_edge_${edges.length + 1}`,
        from: fromId,
        to: toId,
        animated: arrow !== "==>",
        label,
      });
    } else if (/^[A-Za-z0-9_-]+(?:\[|\(|\{)/.test(line)) {
      ensureNode(line);
    }
  }

  // Layered BFS depth layout
  const depth = new Map<string, number>();
  const queue = Array.from(nodeMap.keys()).filter((id) => (inDegree.get(id) ?? 0) === 0);
  if (queue.length === 0 && nodeMap.size > 0) {
    queue.push(Array.from(nodeMap.keys())[0]);
  }
  for (const id of queue) depth.set(id, 0);

  let qi = 0;
  while (qi < queue.length) {
    const cur = queue[qi++];
    const curDepth = depth.get(cur) ?? 0;
    for (const ed of edges) {
      if (ed.from !== cur) continue;
      const nextDepth = curDepth + 1;
      if ((depth.get(ed.to) ?? -1) < nextDepth && nextDepth < 16) {
        depth.set(ed.to, nextDepth);
        queue.push(ed.to);
      }
    }
  }

  const columns = new Map<number, string[]>();
  let idx = 0;
  for (const id of nodeMap.keys()) {
    const d = depth.get(id) ?? idx;
    const list = columns.get(d) ?? [];
    list.push(id);
    columns.set(d, list);
    idx++;
  }

  const nodes: CanvasNode[] = [];
  let colorIdx = 0;
  for (const [layer, ids] of Array.from(columns.entries()).sort((a, b) => a[0] - b[0])) {
    ids.forEach((id, row) => {
      const meta = nodeMap.get(id)!;
      const isDecision = meta.stepType === "decision";
      const width = isDecision ? 96 : meta.kind === "circle" ? 120 : 156;
      const height = isDecision ? 96 : meta.kind === "sticky" ? 84 : meta.kind === "circle" ? 76 : 64;
      const x = isTopDown ? 80 + row * 200 : 64 + layer * 224;
      const y = isTopDown ? 72 + layer * 136 : 80 + row * 120;
      nodes.push({
        id: meta.id,
        kind: meta.kind,
        x,
        y,
        width,
        height,
        label: meta.label,
        color: meta.stepType
          ? FLOW_STEP_STYLES[meta.stepType].accent
          : FLOWSCRIPT_PALETTE[colorIdx++ % FLOWSCRIPT_PALETTE.length],
        stepType: meta.stepType,
      });
    });
  }

  return { nodes, edges, strokes: [] };
}

/**
 * Exports Canvas nodes & edges back into clean FlowScript `flowchart LR` syntax.
 */
export function exportSnapshotToFlowScript(nodes: CanvasNode[], edges: CanvasEdge[]): string {
  const safeId = (id: string) => id.replace(/[^A-Za-z0-9_]/g, "_");
  const nodeLines = nodes.map((n) => {
    const sid = safeId(n.id);
    const label = n.label.replace(/"/g, "'");
    const suffix = n.stepType ? `:::${n.stepType}` : "";
    if (n.kind === "circle") return `  ${sid}(("${label}"))${suffix}`;
    if (n.kind === "sticky") return `  ${sid}{"${label}"}${suffix}`;
    return `  ${sid}["${label}"]${suffix}`;
  });
  const edgeLines = edges.map((e) => {
    const arrow = e.animated ? "-.->" : "-->";
    const label = e.label ? `|${e.label}|` : "";
    return `  ${safeId(e.from)} ${arrow}${label} ${safeId(e.to)}`;
  });
  return ["flowchart LR", ...nodeLines, ...edgeLines].join("\n");
}

const DEFAULT_COLORS = [
  "#111827",
  "#64748b",
  "#3b82f6",
  "#10b981",
  "#f59e0b",
  "#ec4899",
  "#8b5cf6",
  "#ef4444",
];

function buildSmoothPath(points: { x: number; y: number }[]): string {
  if (points.length === 0) return "";
  if (points.length === 1) return `M ${points[0].x} ${points[0].y} l 0.1 0.1`;
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1];
    const curr = points[i];
    const mx = (prev.x + curr.x) / 2;
    const my = (prev.y + curr.y) / 2;
    d += ` Q ${prev.x} ${prev.y} ${mx} ${my}`;
  }
  const last = points[points.length - 1];
  d += ` L ${last.x} ${last.y}`;
  return d;
}

const EDGE_LABEL_TONE: { match: RegExp; classes: string }[] = [
  { match: /^(is\s*)?true$|^yes$/i, classes: "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-300" },
  { match: /^(is\s*)?false$|^no$/i, classes: "border-violet-500/30 bg-violet-500/10 text-violet-600 dark:text-violet-300" },
];

function edgeLabelClasses(label: string): string {
  return (
    EDGE_LABEL_TONE.find((t) => t.match.test(label.trim()))?.classes ??
    "border-border-strong bg-bg-surface text-text-secondary"
  );
}

/** Small pill rendered at an edge's midpoint for FlowScript branch labels (e.g. `Is True` / `If False`). */
function EdgeLabelBadge(props: {
  edge: CanvasEdge;
  outputPort: (id: string) => { x: number; y: number };
  inputPort: (id: string) => { x: number; y: number };
}) {
  const a = () => props.outputPort(props.edge.from);
  const b = () => props.inputPort(props.edge.to);
  const midX = () => (a().x + b().x) / 2;
  const midY = () => (a().y + b().y) / 2;
  return (
    <div
      style={{ left: `${midX()}px`, top: `${midY()}px` }}
      class={_CN(
        "pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full border px-2 py-0.5 font-mono text-[10px] font-medium shadow-sm",
        edgeLabelClasses(props.edge.label ?? "")
      )}
    >
      {props.edge.label}
    </div>
  );
}

const DEFAULT_NODES: CanvasNode[] = [
  {
    id: "node_1",
    kind: "rect",
    x: 96,
    y: 128,
    width: 156,
    height: 68,
    label: "Signal Source",
    color: "#10b981",
  },
  {
    id: "node_2",
    kind: "sticky",
    x: 336,
    y: 112,
    width: 164,
    height: 88,
    label: "Computed Memo",
    color: "#3b82f6",
  },
  {
    id: "node_3",
    kind: "circle",
    x: 576,
    y: 124,
    width: 116,
    height: 76,
    label: "DOM Sink",
    color: "#f59e0b",
  },
];

const DEFAULT_EDGES: CanvasEdge[] = [
  { id: "edge_1", from: "node_1", to: "node_2", animated: true },
  { id: "edge_2", from: "node_2", to: "node_3", animated: true },
];

/**
 * Interactive Solid 2.0 Canvas with freehand floating tool dock, top-right style panel,
 * Node Graph node handles, animated edges, MiniMap, Fit View, Eraser, Undo/Redo, and JSON export.
 */
export function Canvas(props: CanvasProps) {
  const [mode, setMode] = createSignal<CanvasMode>(() => props.initialMode ?? "flow");
  const [canvasDark, setCanvasDark] = createSignal(false);
  const [internalFullscreen, setInternalFullscreen] = createSignal(false);
  const isFullscreen = () => props.fullscreen ?? internalFullscreen();
  const setFullscreen = (next: boolean) => {
    if (props.onFullscreenChange) props.onFullscreenChange(next);
    else setInternalFullscreen(next);
  };
  const [flowScriptSource, setFlowScriptSource] = createSignal(
    `flowchart LR\n  Client[Browser Client] --> Gate{JWT Auth Gate}\n  Gate -.-> Session[Active Session]\n  Gate --> Reject((401 Rejected))`
  );
  const [tool, setTool] = createSignal<CanvasTool>("pen");
  const [activeColor, setActiveColor] = createSignal("#18181b");
  const [strokeWidth, setStrokeWidth] = createSignal(3);
  const [rulerVisible, setRulerVisible] = createSignal(false);
  const [bgVariant, setBgVariant] = createSignal<CanvasBackground>(() =>
    props.showGrid === false ? "none" : "dots"
  );
  const [snapToGrid, setSnapToGrid] = createSignal(() => props.snapToGrid ?? true);
  const [showMiniMap, setShowMiniMap] = createSignal(() => props.showMiniMap ?? true);

  const [zoom, setZoom] = createSignal(1);
  const [pan, setPan] = createSignal({ x: 0, y: 0 });
  const [locked, setLocked] = createSignal(false);

  const [nodes, setNodes] = createSignal<CanvasNode[]>(props.initialNodes ?? DEFAULT_NODES);
  const [edges, setEdges] = createSignal<CanvasEdge[]>(props.initialEdges ?? DEFAULT_EDGES);
  const [strokes, setStrokes] = createSignal<CanvasStroke[]>(props.initialStrokes ?? []);

  createEffect(
    () => props.initialMode,
    (nextMode) => {
      if (nextMode) setMode(nextMode);
    }
  );

  createEffect(
    () => [props.initialNodes, props.initialEdges, props.initialStrokes] as const,
    ([nextNodes, nextEdges, nextStrokes]) => {
      if (nextNodes) setNodes(nextNodes);
      if (nextEdges) setEdges(nextEdges);
      if (nextStrokes) setStrokes(nextStrokes);
    }
  );

  const [selectedId, setSelectedId] = createSignal<string | null>(null);
  const [selectedEdgeId, setSelectedEdgeId] = createSignal<string | null>(null);
  const [connectFromId, setConnectFromId] = createSignal<string | null>(null);
  const [draftEdgeFromId, setDraftEdgeFromId] = createSignal<string | null>(null);
  const [draftEdgeTarget, setDraftEdgeTarget] = createSignal<{ x: number; y: number } | null>(null);
  const [addMenu, setAddMenu] = createSignal<
    | { mode: "node"; sourceId: string; x: number; y: number }
    | { mode: "edge"; edgeId: string; x: number; y: number }
    | { mode: "free"; x: number; y: number }
    | null
  >(null);

  const [past, setPast] = createSignal<CanvasSnapshot[]>([]);
  const [future, setFuture] = createSignal<CanvasSnapshot[]>([]);
  const [exportNotice, setExportNotice] = createSignal<string | null>(null);

  let stageEl: HTMLDivElement | undefined;
  let dragState:
    | { mode: "node"; id: string; startX: number; startY: number; origX: number; origY: number }
    | { mode: "resize"; id: string; startX: number; startY: number; origW: number; origH: number }
    | { mode: "pan"; startX: number; startY: number; origPanX: number; origPanY: number }
    | { mode: "pen"; id: string }
    | { mode: "eraser" }
    | { mode: "handle"; fromId: string }
    | null = null;

  const pushHistory = () => {
    setPast((prev) => [
      ...prev.slice(-24),
      { nodes: nodes(), edges: edges(), strokes: strokes() },
    ]);
    setFuture([]);
  };

  const undo = () => {
    const prevList = past();
    if (prevList.length === 0) return;
    const prev = prevList[prevList.length - 1];
    setFuture((f) => [{ nodes: nodes(), edges: edges(), strokes: strokes() }, ...f]);
    setPast(prevList.slice(0, -1));
    setNodes(prev.nodes);
    setEdges(prev.edges);
    setStrokes(prev.strokes);
  };

  const redo = () => {
    const nextList = future();
    if (nextList.length === 0) return;
    const next = nextList[0];
    setPast((p) => [...p, { nodes: nodes(), edges: edges(), strokes: strokes() }]);
    setFuture(nextList.slice(1));
    setNodes(next.nodes);
    setEdges(next.edges);
    setStrokes(next.strokes);
  };

  const deleteSelected = () => {
    const id = selectedId();
    if (id) {
      pushHistory();
      setNodes((prev) => prev.filter((n) => n.id !== id));
      setEdges((prev) => prev.filter((e) => e.from !== id && e.to !== id));
      setSelectedId(null);
      return;
    }
    const edgeId = selectedEdgeId();
    if (edgeId) {
      pushHistory();
      setEdges((prev) => prev.filter((e) => e.id !== edgeId));
      setSelectedEdgeId(null);
    }
  };

  onSettled(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT")) {
        return;
      }
      if (e.key === "Escape") {
        if (addMenu()) {
          setAddMenu(null);
          return;
        }
        if (isFullscreen()) {
          setFullscreen(false);
          return;
        }
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
        return;
      }
      if (e.key === "Delete" || e.key === "Backspace") {
        if (selectedId() || selectedEdgeId()) {
          e.preventDefault();
          deleteSelected();
        }
        return;
      }
      const k = e.key.toLowerCase();
      if (k === "v") setTool("select");
      else if (k === "h") setTool("hand");
      else if (k === "d") setTool("pen");
      else if (k === "e") setTool("eraser");
      else if (k === "r") setTool("rect");
      else if (k === "o") setTool("circle");
      else if (k === "n") setTool("sticky");
      else if (k === "a") setTool("connect");
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  const toWorldPoint = (clientX: number, clientY: number) => {
    const rect = stageEl?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    const z = zoom();
    const p = pan();
    return {
      x: Math.round((clientX - rect.left - p.x) / z),
      y: Math.round((clientY - rect.top - p.y) / z),
    };
  };

  const snap = (val: number) => (snapToGrid() ? Math.round(val / 16) * 16 : val);

  const selectedNode = createMemo(() => nodes().find((n) => n.id === selectedId()));
  const selectedEdge = createMemo(() => edges().find((e) => e.id === selectedEdgeId()));

  const addNodeAt = (kind: "rect" | "circle" | "sticky", x: number, y: number) => {
    pushHistory();
    const id = `node_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 4)}`;
    const width = kind === "circle" ? 112 : 156;
    const height = kind === "sticky" ? 88 : kind === "circle" ? 76 : 64;
    const next: CanvasNode = {
      id,
      kind,
      x: snap(x - width / 2),
      y: snap(y - height / 2),
      width,
      height,
      label: kind === "sticky" ? "Note" : kind === "circle" ? "Ellipse" : "Box",
      color: activeColor(),
    };
    setNodes((prev) => [...prev, next]);
    setSelectedId(id);
    setSelectedEdgeId(null);
    setTool("select");
  };

  const createEdgeBetween = (fromId: string, toId: string) => {
    if (fromId === toId) return;
    const exists = edges().some((ed) => ed.from === fromId && ed.to === toId);
    if (exists) return;
    pushHistory();
    setEdges((prev) => [
      ...prev,
      { id: `edge_${Date.now().toString(36)}`, from: fromId, to: toId, animated: true },
    ]);
  };

  const clearCanvas = () => {
    pushHistory();
    setNodes([]);
    setEdges([]);
    setStrokes([]);
    setSelectedId(null);
    setSelectedEdgeId(null);
    setConnectFromId(null);
  };

  const fitView = () => {
    const list = nodes();
    if (!stageEl || list.length === 0) {
      setZoom(1);
      setPan({ x: 0, y: 0 });
      return;
    }
    const rect = stageEl.getBoundingClientRect();
    const minX = Math.min(...list.map((n) => n.x));
    const minY = Math.min(...list.map((n) => n.y));
    const maxX = Math.max(...list.map((n) => n.x + n.width));
    const maxY = Math.max(...list.map((n) => n.y + n.height));
    const pad = 64;
    const contentW = Math.max(1, maxX - minX + pad * 2);
    const contentH = Math.max(1, maxY - minY + pad * 2);
    const nextZoom = Math.max(0.5, Math.min(1.35, Math.min(rect.width / contentW, rect.height / contentH)));
    const centerX = (minX + maxX) / 2;
    const centerY = (minY + maxY) / 2;
    setZoom(Number(nextZoom.toFixed(2)));
    setPan({
      x: Math.round(rect.width / 2 - centerX * nextZoom),
      y: Math.round(rect.height / 2 - centerY * nextZoom),
    });
  };

  const exportJson = () => {
    const payload = JSON.stringify({ nodes: nodes(), edges: edges(), strokes: strokes() }, null, 2);
    props.onExport?.(payload);
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      void navigator.clipboard.writeText(payload).catch(() => {});
    }
    setExportNotice("Copied!");
    setTimeout(() => setExportNotice(null), 1800);
  };

  const addNodeFromMenu = (preset: {
    kind: "rect" | "circle" | "sticky";
    label: string;
    color: string;
  }) => {
    const menu = addMenu();
    if (!menu) return;
    pushHistory();

    const width = preset.kind === "circle" ? 116 : 160;
    const height = preset.kind === "sticky" ? 88 : preset.kind === "circle" ? 76 : 68;
    const id = `node_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 4)}`;

    if (menu.mode === "node") {
      const src = nodes().find((n) => n.id === menu.sourceId);
      const nx = snap(src ? src.x + src.width + 72 : menu.x);
      const ny = snap(src ? src.y : menu.y);
      const next: CanvasNode = {
        id,
        kind: preset.kind,
        x: nx,
        y: ny,
        width,
        height,
        label: preset.label,
        color: preset.color,
      };
      setNodes((prev) => [...prev, next]);
      if (src) {
        setEdges((prev) => [
          ...prev,
          { id: `edge_${Date.now().toString(36)}`, from: src.id, to: id, animated: true },
        ]);
      }
      setSelectedId(id);
    } else if (menu.mode === "edge") {
      const targetEdge = edges().find((e) => e.id === menu.edgeId);
      const next: CanvasNode = {
        id,
        kind: preset.kind,
        x: snap(menu.x - width / 2),
        y: snap(menu.y - height / 2),
        width,
        height,
        label: preset.label,
        color: preset.color,
      };
      setNodes((prev) => [...prev, next]);
      if (targetEdge) {
        setEdges((prev) => [
          ...prev.filter((e) => e.id !== targetEdge.id),
          { id: `edge_${Date.now().toString(36)}_a`, from: targetEdge.from, to: id, animated: true },
          { id: `edge_${Date.now().toString(36)}_b`, from: id, to: targetEdge.to, animated: true },
        ]);
      }
      setSelectedId(id);
    } else {
      const next: CanvasNode = {
        id,
        kind: preset.kind,
        x: snap(menu.x - width / 2),
        y: snap(menu.y - height / 2),
        width,
        height,
        label: preset.label,
        color: preset.color,
      };
      setNodes((prev) => [...prev, next]);
      setSelectedId(id);
    }

    setAddMenu(null);
  };

  const eraseAt = (pt: { x: number; y: number }) => {
    const threshold = 18;
    setStrokes((prev) =>
      prev.filter(
        (s) =>
          !s.points.some(
            (p) => Math.hypot(p.x - pt.x, p.y - pt.y) <= threshold + s.width
          )
      )
    );
  };

  const onStagePointerDown = (e: PointerEvent & { currentTarget: HTMLDivElement }) => {
    setAddMenu(null);
    if (locked()) return;

    if (e.button === 1 || (e.button === 0 && e.altKey) || tool() === "hand") {
      dragState = {
        mode: "pan",
        startX: e.clientX,
        startY: e.clientY,
        origPanX: pan().x,
        origPanY: pan().y,
      };
      e.currentTarget.setPointerCapture(e.pointerId);
      return;
    }

    const pt = toWorldPoint(e.clientX, e.clientY);
    const activeTool = tool();

    if (activeTool === "pen" || activeTool === "marker" || activeTool === "pencil") {
      pushHistory();
      const id = `stroke_${Date.now().toString(36)}`;
      const width =
        activeTool === "marker"
          ? Math.max(12, strokeWidth() * 3.5)
          : activeTool === "pencil"
            ? Math.max(1.5, strokeWidth() * 0.65)
            : strokeWidth();
      const opacity = activeTool === "marker" ? 0.4 : activeTool === "pencil" ? 0.85 : 1;
      setStrokes((prev) => [
        ...prev,
        { id, points: [pt], color: activeColor(), width, opacity },
      ]);
      dragState = { mode: "pen", id };
      e.currentTarget.setPointerCapture(e.pointerId);
      return;
    }

    if (activeTool === "eraser") {
      pushHistory();
      eraseAt(pt);
      dragState = { mode: "eraser" };
      e.currentTarget.setPointerCapture(e.pointerId);
      return;
    }

    if (activeTool === "rect" || activeTool === "circle" || activeTool === "sticky") {
      addNodeAt(activeTool, pt.x, pt.y);
      return;
    }

    if (activeTool === "select") {
      setSelectedId(null);
      setSelectedEdgeId(null);
      dragState = {
        mode: "pan",
        startX: e.clientX,
        startY: e.clientY,
        origPanX: pan().x,
        origPanY: pan().y,
      };
      e.currentTarget.setPointerCapture(e.pointerId);
    }
  };

  const onStagePointerMove = (e: PointerEvent) => {
    if (!dragState) return;
    if (dragState.mode === "pan") {
      const dx = e.clientX - dragState.startX;
      const dy = e.clientY - dragState.startY;
      setPan({ x: dragState.origPanX + dx, y: dragState.origPanY + dy });
      return;
    }

    if (dragState.mode === "handle") {
      setDraftEdgeTarget(toWorldPoint(e.clientX, e.clientY));
      return;
    }

    if (dragState.mode === "eraser") {
      eraseAt(toWorldPoint(e.clientX, e.clientY));
      return;
    }

    if (dragState.mode === "pen") {
      const pt = toWorldPoint(e.clientX, e.clientY);
      const id = dragState.id;
      setStrokes((prev) =>
        prev.map((s) => (s.id === id ? { ...s, points: [...s.points, pt] } : s))
      );
      return;
    }

    if (dragState.mode === "node") {
      const z = zoom();
      const dx = (e.clientX - dragState.startX) / z;
      const dy = (e.clientY - dragState.startY) / z;
      const targetId = dragState.id;
      const nx = snap(dragState.origX + dx);
      const ny = snap(dragState.origY + dy);
      setNodes((prev) =>
        prev.map((n) => (n.id === targetId ? { ...n, x: nx, y: ny } : n))
      );
      return;
    }

    if (dragState.mode === "resize") {
      const z = zoom();
      const dw = (e.clientX - dragState.startX) / z;
      const dh = (e.clientY - dragState.startY) / z;
      const targetId = dragState.id;
      const nw = Math.max(40, snap(dragState.origW + dw));
      const nh = Math.max(24, snap(dragState.origH + dh));
      setNodes((prev) =>
        prev.map((n) => (n.id === targetId ? { ...n, width: nw, height: nh } : n))
      );
    }
  };

  const onStagePointerUp = (e: PointerEvent) => {
    if (dragState?.mode === "handle") {
      const fromId = dragState.fromId;
      const pt = toWorldPoint(e.clientX, e.clientY);
      const target = nodes().find(
        (n) =>
          n.id !== fromId &&
          pt.x >= n.x - 14 &&
          pt.x <= n.x + n.width + 14 &&
          pt.y >= n.y - 10 &&
          pt.y <= n.y + n.height + 10
      );
      if (target) createEdgeBetween(fromId, target.id);
      setDraftEdgeFromId(null);
      setDraftEdgeTarget(null);
    }
    dragState = null;
  };

  const onNodePointerDown = (
    node: CanvasNode,
    e: PointerEvent & { currentTarget: HTMLDivElement }
  ) => {
    e.stopPropagation();
    setAddMenu(null);
    if (tool() === "eraser" && !locked()) {
      pushHistory();
      setNodes((prev) => prev.filter((n) => n.id !== node.id));
      setEdges((prev) => prev.filter((ed) => ed.from !== node.id && ed.to !== node.id));
      return;
    }
    if (locked()) {
      setSelectedId(node.id);
      return;
    }
    const activeTool = tool();
    if (activeTool === "connect") {
      const from = connectFromId();
      if (!from) {
        setConnectFromId(node.id);
        setSelectedId(node.id);
      } else if (from !== node.id) {
        createEdgeBetween(from, node.id);
        setConnectFromId(null);
      } else {
        setConnectFromId(null);
      }
      return;
    }

    if (activeTool === "select") {
      pushHistory();
      setSelectedId(node.id);
      setSelectedEdgeId(null);
      dragState = {
        mode: "node",
        id: node.id,
        startX: e.clientX,
        startY: e.clientY,
        origX: node.x,
        origY: node.y,
      };
      stageEl?.setPointerCapture(e.pointerId);
    }
  };

  const outputPort = (id: string) => {
    const n = nodes().find((item) => item.id === id);
    if (!n) return { x: 0, y: 0 };
    return { x: n.x + n.width, y: n.y + n.height / 2 };
  };

  const inputPort = (id: string) => {
    const n = nodes().find((item) => item.id === id);
    if (!n) return { x: 0, y: 0 };
    return { x: n.x, y: n.y + n.height / 2 };
  };

  const cycleBg = () => {
    setBgVariant((v) => (v === "dots" ? "lines" : v === "lines" ? "none" : "dots"));
  };

  const DOCK_TOOLS = createMemo<{ id: CanvasTool; label: string; key: string }[]>(() =>
    mode() === "canvas"
      ? [
          { id: "select", label: "Select", key: "V" },
          { id: "hand", label: "Hand", key: "H" },
          { id: "pen", label: "Draw", key: "D" },
          { id: "eraser", label: "Eraser", key: "E" },
          { id: "rect", label: "Box", key: "R" },
          { id: "circle", label: "Ellipse", key: "O" },
          { id: "sticky", label: "Note", key: "N" },
        ]
      : [
          { id: "select", label: "Select", key: "V" },
          { id: "hand", label: "Hand", key: "H" },
          { id: "rect", label: "Node", key: "R" },
          { id: "circle", label: "Sink", key: "O" },
          { id: "sticky", label: "Sticky", key: "N" },
          { id: "connect", label: "Arrow", key: "A" },
        ]
  );

  const QUICK_ADD_OPTIONS: {
    kind: "rect" | "circle" | "sticky";
    label: string;
    desc: string;
    color: string;
  }[] = [
    { kind: "rect", label: "Process Node", desc: "Action or transform step", color: "#3b82f6" },
    { kind: "rect", label: "Condition Branch", desc: "Route or filter logic", color: "#8b5cf6" },
    { kind: "sticky", label: "Sticky Note", desc: "Inline team annotation", color: "#f59e0b" },
    { kind: "circle", label: "Output Sink", desc: "Terminal response or DB", color: "#10b981" },
  ];

  const miniMapBounds = createMemo(() => {
    const list = nodes();
    if (list.length === 0) return { minX: 0, minY: 0, scale: 0.15 };
    const minX = Math.min(0, ...list.map((n) => n.x)) - 20;
    const minY = Math.min(0, ...list.map((n) => n.y)) - 20;
    const maxX = Math.max(680, ...list.map((n) => n.x + n.width)) + 20;
    const maxY = Math.max(320, ...list.map((n) => n.y + n.height)) + 20;
    const scale = Math.min(112 / Math.max(1, maxX - minX), 64 / Math.max(1, maxY - minY));
    return { minX, minY, scale };
  });

  return (
    <div
      data-theme={canvasDark() ? "dark" : undefined}
      style={
        canvasDark()
          ? {
              "--color-bg-base": "#0e1116",
              "--color-bg-surface": "#161b22",
              "--color-bg-surface-2": "#1f2630",
              "--color-bg-surface-3": "#28303d",
              "--color-border-subtle": "#262d38",
              "--color-border": "#303947",
              "--color-border-strong": "#445063",
              "--color-text-primary": "#f0f4f8",
              "--color-text-secondary": "#9fb0c3",
              "--color-text-tertiary": "#6e7f94",
              "--color-code-bg": "#0d1117",
              "--color-code-text": "#e6edf3",
            }
          : undefined
      }
      class={_CN(
        isFullscreen()
          ? "fixed inset-0 z-50 h-screen w-screen bg-bg-base"
          : "relative w-full",
        canvasDark() && "dark",
        props.class
      )}
    >
      {/* Full-bleed freehand Viewport */}
      <div
        ref={(el) => {
          stageEl = el;
        }}
        onPointerDown={onStagePointerDown}
        onPointerMove={onStagePointerMove}
        onPointerUp={onStagePointerUp}
        onWheel={(e) => {
          if (!e.ctrlKey && !e.metaKey) return;
          e.preventDefault();
          const delta = e.deltaY > 0 ? -0.1 : 0.1;
          setZoom((z) => Math.max(0.5, Math.min(2, Number((z + delta).toFixed(2)))));
        }}
        style={{
          height: isFullscreen() ? "100vh" : `${props.height ?? 560}px`,
          "background-image":
            bgVariant() === "dots"
              ? canvasDark()
                ? "radial-gradient(circle, rgba(255,255,255,0.14) 1px, transparent 1px)"
                : "radial-gradient(circle, var(--color-border) 1px, transparent 1px)"
              : bgVariant() === "lines"
                ? canvasDark()
                  ? "linear-gradient(to right, rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.06) 1px, transparent 1px)"
                  : "linear-gradient(to right, var(--color-border-subtle) 1px, transparent 1px), linear-gradient(to bottom, var(--color-border-subtle) 1px, transparent 1px)"
                : "none",
          "background-size": `${16 * zoom()}px ${16 * zoom()}px`,
          "background-position": `${pan().x}px ${pan().y}px`,
        }}
        class={_CN(
          "relative w-full overflow-hidden select-none touch-none transition-colors duration-200",
          canvasDark() ? "bg-[#111317] text-zinc-100" : "bg-bg-base text-text-primary",
          isFullscreen() ? "rounded-none border-0" : "rounded-2xl border border-border shadow-sm",
          tool() === "pen" || tool() === "marker" || tool() === "pencil" || tool() === "eraser"
            ? "cursor-crosshair"
            : tool() === "hand"
              ? "cursor-grab active:cursor-grabbing"
              : "cursor-default"
        )}
      >
        {/* Top-Left + Top-Center Minimal Floating Row */}
        <div class="pointer-events-none absolute top-3 left-3 right-3 z-30 flex flex-wrap items-center justify-between gap-2 md:right-52">
          {/* Top-Left Minimal Menu Pill */}
          <div
            onPointerDown={(e) => e.stopPropagation()}
            class="pointer-events-auto flex items-center gap-0.5 rounded-2xl border border-border/80 bg-bg-surface/88 p-1 shadow-[0_8px_24px_-6px_rgba(15,23,42,0.12)] ring-1 ring-black/[0.04] backdrop-blur-md dark:ring-white/[0.06]"
          >
            <Button
              variant="ghost"
              size="sm"
              title={isFullscreen() ? "Exit Full Screen (Esc)" : "Full Screen"}
              aria-label={isFullscreen() ? "Exit Full Screen" : "Full Screen"}
              onClick={() => setFullscreen(!isFullscreen())}
              class="px-2 py-1"
            >
              <Show
                when={isFullscreen()}
                fallback={
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M15 3h6v6" />
                    <path d="M9 21H3v-6" />
                    <path d="m21 3-7 7" />
                    <path d="m3 21 7-7" />
                  </svg>
                }
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M4 14h6v6" />
                  <path d="M20 10h-6V4" />
                  <path d="m14 10 7-7" />
                  <path d="m3 21 7-7" />
                </svg>
              </Show>
            </Button>
            <Button
              variant="ghost"
              size="sm"
              title={canvasDark() ? "Switch Canvas to Light Mode" : "Switch Canvas to Dark Mode"}
              aria-label={canvasDark() ? "Switch Canvas to Light Mode" : "Switch Canvas to Dark Mode"}
              onClick={() => setCanvasDark((d) => !d)}
              class="px-2 py-1"
            >
              <Show
                when={canvasDark()}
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
          <span class="h-3.5 w-px bg-border-subtle" />
          <Button
            variant="ghost"
            size="sm"
            title="Toggle Background Grid"
            onClick={cycleBg}
            class="px-2 py-1 text-[11px] capitalize"
          >
            {bgVariant()}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            title="Toggle Snap to Grid"
            onClick={() => setSnapToGrid((v) => !v)}
            class={_CN(
              "px-2 py-1 text-[11px] transition-colors duration-150",
              snapToGrid() && "bg-primary-subtle-bg text-primary-600 dark:text-primary-300"
            )}
          >
            Snap
          </Button>
          <Button
            variant="ghost"
            size="sm"
            title="Toggle MiniMap"
            onClick={() => setShowMiniMap((v) => !v)}
            class={_CN(
              "px-2 py-1 text-[11px] transition-colors duration-150",
              showMiniMap() && "bg-primary-subtle-bg text-primary-600 dark:text-primary-300"
            )}
          >
            Map
          </Button>
          <Button
            variant="ghost"
            size="sm"
            title="Export JSON & FlowScript"
            onClick={exportJson}
            class="px-2 py-1 text-[11px] font-medium"
          >
            {exportNotice() ?? "Export"}
          </Button>
        </div>

        {/* Top-Center Floating Mode Switcher (Canvas | Flow | FlowScript) */}
        <div
          onPointerDown={(e) => e.stopPropagation()}
          class="pointer-events-auto flex shrink-0 items-center gap-0.5 rounded-2xl border border-border/80 bg-bg-surface/88 p-1 shadow-[0_8px_24px_-6px_rgba(15,23,42,0.12)] ring-1 ring-black/[0.04] backdrop-blur-md dark:ring-white/[0.06] md:mx-auto"
        >
          <Button
            variant="unstyled"
            size="none"
            onClick={() => {
              setMode("canvas");
              if (tool() === "connect") setTool("select");
              setConnectFromId(null);
            }}
            class={_CN(
              "rounded-lg px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer",
              mode() === "canvas"
                ? "bg-primary-600 text-white shadow-sm"
                : "text-text-secondary hover:text-text-primary"
            )}
          >
            Canvas
          </Button>
          <Button
            variant="unstyled"
            size="none"
            onClick={() => {
              setMode("flow");
              if (tool() === "pen" || tool() === "marker" || tool() === "pencil" || tool() === "eraser") setTool("select");
            }}
            class={_CN(
              "rounded-lg px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer",
              mode() === "flow"
                ? "bg-primary-600 text-white shadow-sm"
                : "text-text-secondary hover:text-text-primary"
            )}
          >
            Flow
          </Button>
          <Button
            variant="unstyled"
            size="none"
            onClick={() => {
              setFlowScriptSource(exportSnapshotToFlowScript(nodes(), edges()));
              setMode("script");
            }}
            class={_CN(
              "rounded-lg px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer",
              mode() === "script"
                ? "bg-primary-600 text-white shadow-sm"
                : "text-text-secondary hover:text-text-primary"
            )}
          >
            FlowScript
          </Button>
          </div>
        </div>

        {/* FlowScript Split Workspace Overlay (when mode === "script") */}
        <Show when={mode() === "script"}>
          <div
            onPointerDown={(e) => e.stopPropagation()}
            class="pointer-events-auto absolute inset-x-3 top-16 bottom-3 z-25 grid gap-3 rounded-xl border border-border bg-bg-surface p-3 shadow-lg md:grid-cols-[340px_1fr]"
          >
            <div class="flex min-h-0 flex-col gap-2">
              <div class="flex items-center justify-between">
                <span class="font-mono text-[11px] font-semibold uppercase tracking-wider text-text-tertiary">
                  FlowScript Flowchart
                </span>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    const snap = parseFlowScriptToSnapshot(flowScriptSource());
                    if (snap.nodes.length > 0) {
                      pushHistory();
                      setNodes(snap.nodes);
                      setEdges(snap.edges);
                    }
                  }}
                >
                  Apply to Flow
                </Button>
              </div>
              <textarea
                value={flowScriptSource()}
                onInput={(e) => {
                  const val = e.currentTarget.value;
                  setFlowScriptSource(val);
                  const snap = parseFlowScriptToSnapshot(val);
                  if (snap.nodes.length > 0) {
                    setNodes(snap.nodes);
                    setEdges(snap.edges);
                  }
                }}
                spellcheck="false"
                aria-label="FlowScript flowchart syntax"
                class="min-h-0 flex-1 resize-none rounded-lg border border-border bg-bg-base p-3 font-mono text-xs leading-relaxed text-text-primary outline-none focus:border-primary-500"
              />
            </div>

            <div class="flex min-h-0 flex-col overflow-hidden rounded-lg border border-border-subtle bg-bg-base p-4">
              <div class="mb-3 flex shrink-0 items-center justify-between text-[11px] text-text-tertiary">
                <span>Live FlowScript Graph Preview ({nodes().length} nodes · {edges().length} edges)</span>
                <Button variant="ghost" size="sm" onClick={() => setMode("flow")} class="px-2 py-0.5 text-[11px]">
                  Edit in Flow →
                </Button>
              </div>
              <div class="relative min-h-0 flex-1 overflow-auto">
                <svg class="h-[600px] w-[1200px] overflow-visible">
                  <defs>
                    <marker
                      id="mmd-arrow"
                      viewBox="0 0 10 10"
                      refX="8"
                      refY="5"
                      markerWidth="6"
                      markerHeight="6"
                      orient="auto-start-reverse"
                    >
                      <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--color-border-strong)" />
                    </marker>
                  </defs>
                  <For each={edges()}>
                    {(edge) => {
                      const d = () => {
                        const p1 = outputPort(edge.from);
                        const p2 = inputPort(edge.to);
                        if (p2.x < p1.x) {
                          const arcY = Math.min(p1.y, p2.y) - 68;
                          return `M ${p1.x} ${p1.y} C ${p1.x + 64} ${arcY}, ${p2.x - 64} ${arcY}, ${p2.x} ${p2.y}`;
                        }
                        const dx = Math.max(40, Math.abs(p2.x - p1.x) * 0.5);
                        return `M ${p1.x} ${p1.y} C ${p1.x + dx} ${p1.y}, ${p2.x - dx} ${p2.y}, ${p2.x} ${p2.y}`;
                      };
                      return (
                        <path
                          d={d()}
                          fill="none"
                          stroke="var(--color-border-strong)"
                          stroke-width="2"
                          marker-end="url(#mmd-arrow)"
                          class={edge.animated ? "rf-edge-animated" : ""}
                        />
                      );
                    }}
                  </For>
                </svg>
                <For each={edges()}>
                  {(edge) => (
                    <Show when={edge.label}>
                      <EdgeLabelBadge edge={edge} outputPort={outputPort} inputPort={inputPort} />
                    </Show>
                  )}
                </For>
                <For each={nodes()}>
                  {(n) => (
                    <div
                      style={{
                        left: `${n.x}px`,
                        top: `${n.y}px`,
                        width: `${n.width}px`,
                        height: `${n.height}px`,
                        "border-color": n.color,
                      }}
                      class={_CN(
                        "absolute flex flex-col overflow-hidden border bg-bg-surface text-center text-xs font-semibold text-text-primary shadow-sm",
                        n.stepType === "decision"
                          ? "items-center justify-center rounded-2xl rotate-45"
                          : n.kind === "circle"
                            ? "items-center justify-center rounded-full"
                            : "rounded-xl"
                      )}
                    >
                      <Show when={n.stepType && n.stepType !== "decision"}>
                        <div class={_CN("h-1 w-full shrink-0", FLOW_STEP_STYLES[n.stepType!].barClass)} />
                      </Show>
                      <div class={_CN("flex min-h-0 flex-1 items-center justify-center px-3", n.stepType === "decision" ? "-rotate-45" : "")}>
                        <span class="truncate">{n.label}</span>
                      </div>
                    </div>
                  )}
                </For>
              </div>
            </div>
          </div>
        </Show>

        {/* Top-Right Floating Freehand Style Panel (hidden in FlowScript mode) */}
        <Show when={mode() !== "script"}>
        <div
          onPointerDown={(e) => e.stopPropagation()}
          class="pointer-events-auto absolute top-3 right-3 z-20 flex w-44 flex-col gap-2.5 rounded-2xl border border-border/80 bg-bg-surface/88 p-3 shadow-[0_10px_28px_-6px_rgba(15,23,42,0.14)] ring-1 ring-black/[0.04] backdrop-blur-md dark:ring-white/[0.06]"
        >
          {/* 2-Row Color Grid (Freehand style) */}
          <div class="grid grid-cols-4 gap-2">
            <For each={DEFAULT_COLORS}>
              {(swatch) => (
                <Button
                  variant="unstyled"
                  size="none"
                  aria-label={`Color ${swatch}`}
                  onClick={() => {
                    setActiveColor(swatch);
                    const sel = selectedId();
                    if (sel) {
                      pushHistory();
                      setNodes((prev) =>
                        prev.map((n) => (n.id === sel ? { ...n, color: swatch } : n))
                      );
                    }
                  }}
                  class={_CN(
                    "mx-auto h-5 w-5 rounded-full cursor-pointer transition-transform duration-150 ease-out hover:scale-110",
                    activeColor() === swatch
                      ? "scale-110 ring-2 ring-text-primary ring-offset-2 ring-offset-bg-surface"
                      : "ring-1 ring-black/10 dark:ring-white/15"
                  )}
                  style={{ "background-color": swatch }}
                />
              )}
            </For>
          </div>

          {/* Size / Stroke Width S / M / L / XL */}
          <div class="grid grid-cols-4 gap-1 border-t border-border-subtle/80 pt-2.5">
            <For
              each={[
                { label: "S", val: 1.5, scale: 0.8 },
                { label: "M", val: 3, scale: 1 },
                { label: "L", val: 5.5, scale: 1.25 },
                { label: "XL", val: 9, scale: 1.5 },
              ]}
            >
              {(w) => (
                <Button
                  variant="unstyled"
                  size="none"
                  onClick={() => {
                    setStrokeWidth(w.val);
                    const sel = selectedId();
                    if (sel) {
                      pushHistory();
                      setNodes((prev) =>
                        prev.map((n) => {
                          if (n.id !== sel) return n;
                          const baseW = n.kind === "circle" ? 116 : 160;
                          const baseH = n.kind === "sticky" ? 88 : n.kind === "circle" ? 76 : 68;
                          return {
                            ...n,
                            width: Math.round(baseW * w.scale),
                            height: Math.round(baseH * w.scale),
                          };
                        })
                      );
                    }
                  }}
                  class={_CN(
                    "rounded-lg border py-1 font-mono text-[10px] font-medium transition-[background-color,border-color,color] duration-150 cursor-pointer",
                    strokeWidth() === w.val
                      ? "border-primary-subtle-border bg-primary-subtle-bg text-primary-600 shadow-xs dark:text-primary-300"
                      : "border-transparent bg-bg-surface-2/80 text-text-secondary hover:bg-bg-surface-2 hover:text-text-primary"
                  )}
                >
                  {w.label}
                </Button>
              )}
            </For>
          </div>

          {/* Selected Node or Edge Controls */}
          <Show when={selectedNode()}>
            {(node) => {
              const connectableTargets = () =>
                nodes().filter(
                  (n) =>
                    n.id !== node().id &&
                    !edges().some((ed) => ed.from === node().id && ed.to === n.id)
                );

              return (
                <div class="flex flex-col gap-2 border-t border-border-subtle/80 pt-2.5">
                  <span class="font-mono text-[10px] font-medium uppercase tracking-wider text-text-tertiary">
                    Selected Node
                  </span>
                  <Input.Field
                    type="text"
                    value={node().label}
                    onInput={(e) => {
                      const val = e.currentTarget.value;
                      const id = node().id;
                      setNodes((prev) => prev.map((n) => (n.id === id ? { ...n, label: val } : n)));
                    }}
                    class="h-8 rounded-lg py-1 text-xs"
                  />
                  <div class="grid grid-cols-2 gap-2">
                    <div>
                      <label class="mb-1 block font-mono text-[10px] text-text-tertiary">Width</label>
                      <Input.Field
                        type="number"
                        min={40}
                        value={node().width}
                        onInput={(e) => {
                          const val = Math.max(40, Number(e.currentTarget.value) || node().width);
                          const id = node().id;
                          setNodes((prev) => prev.map((n) => (n.id === id ? { ...n, width: val } : n)));
                        }}
                        class="h-8 rounded-lg py-1 text-xs"
                      />
                    </div>
                    <div>
                      <label class="mb-1 block font-mono text-[10px] text-text-tertiary">Height</label>
                      <Input.Field
                        type="number"
                        min={24}
                        value={node().height}
                        onInput={(e) => {
                          const val = Math.max(24, Number(e.currentTarget.value) || node().height);
                          const id = node().id;
                          setNodes((prev) => prev.map((n) => (n.id === id ? { ...n, height: val } : n)));
                        }}
                        class="h-8 rounded-lg py-1 text-xs"
                      />
                    </div>
                  </div>
                  <Show when={mode() === "flow" && connectableTargets().length > 0}>
                    <Dropdown>
                      <DropdownTrigger class="flex h-8 w-full items-center justify-between rounded-lg border border-border bg-bg-surface-2 px-2.5 text-xs font-medium text-text-primary transition-colors hover:border-border-strong">
                        <span>Connect to</span>
                        <span class="rounded bg-bg-surface px-1.5 py-0.5 font-mono text-[10px] text-text-secondary">
                          {connectableTargets().length}
                        </span>
                      </DropdownTrigger>
                      <DropdownContent class="w-48 p-1">
                        <For each={connectableTargets()}>
                          {(t) => (
                            <DropdownItem
                              onClick={() => createEdgeBetween(node().id, t.id)}
                              class="flex items-center gap-2 text-xs"
                            >
                              <span
                                class="h-2 w-2 shrink-0 rounded-full"
                                style={{ "background-color": t.color }}
                              />
                              <span class="truncate">{t.label}</span>
                            </DropdownItem>
                          )}
                        </For>
                      </DropdownContent>
                    </Dropdown>
                  </Show>
                  <Button variant="danger" size="sm" onClick={deleteSelected} class="w-full py-1 text-[11px]">
                    Delete Node
                  </Button>
                </div>
              );
            }}
          </Show>

          <Show when={selectedEdge()}>
            {(edge) => (
              <div class="flex flex-col gap-1.5 border-t border-border-subtle pt-2">
                <span class="truncate font-mono text-[10px] text-text-tertiary">
                  Edge: {edge().from} → {edge().to}
                </span>
                <div class="flex gap-1.5">
                  <Button
                    variant="default"
                    size="sm"
                    onClick={() => {
                      const id = edge().id;
                      pushHistory();
                      setEdges((prev) =>
                        prev.map((ed) => (ed.id === id ? { ...ed, animated: !ed.animated } : ed))
                      );
                    }}
                    class="flex-1 py-1 text-[11px]"
                  >
                    {edge().animated ? "Flow: ON" : "Flow: OFF"}
                  </Button>
                  <Button variant="danger" size="sm" onClick={deleteSelected} class="py-1 text-[11px]">
                    Del
                  </Button>
                </div>
              </div>
            )}
          </Show>
        </div>
        </Show>

        {/* World Transform Layer */}
        <div
          style={{
            transform: `translate(${pan().x}px, ${pan().y}px) scale(${zoom()})`,
            "transform-origin": "0 0",
          }}
          class="pointer-events-none absolute inset-0"
        >
          {/* Edges + Live Drag Connection + Pen Strokes SVG */}
          <svg class="h-[2400px] w-[2400px] overflow-visible">
            <defs>
              <marker
                id="rf-arrow"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--color-border-strong)" />
              </marker>
            </defs>

            <Show when={mode() === "flow"}>
              <For each={edges()}>
                {(edge) => {
                  const d = () => {
                    const a = outputPort(edge.from);
                    const b = inputPort(edge.to);
                    const dx = Math.max(40, Math.abs(b.x - a.x) * 0.5);
                    return `M ${a.x} ${a.y} C ${a.x + dx} ${a.y}, ${b.x - dx} ${b.y}, ${b.x} ${b.y}`;
                  };
                  const isSel = () => selectedEdgeId() === edge.id;
                  return (
                    <g class="pointer-events-auto cursor-pointer">
                      <path
                        d={d()}
                        fill="none"
                        stroke="transparent"
                        stroke-width="14"
                        onPointerDown={(e) => {
                          e.stopPropagation();
                          if (tool() === "eraser" && !locked()) {
                            pushHistory();
                            setEdges((prev) => prev.filter((ed) => ed.id !== edge.id));
                            return;
                          }
                          setSelectedEdgeId(edge.id);
                          setSelectedId(null);
                        }}
                      />
                      <path
                        d={d()}
                        fill="none"
                        stroke={isSel() ? "var(--color-primary-500)" : "var(--color-border-strong)"}
                        stroke-width={isSel() ? "2.5" : "2"}
                        marker-end="url(#rf-arrow)"
                        class={edge.animated ? "rf-edge-animated" : ""}
                        onPointerDown={(e) => {
                          e.stopPropagation();
                          setSelectedEdgeId(edge.id);
                          setSelectedId(null);
                        }}
                      />
                    </g>
                  );
                }}
              </For>
            </Show>

            <Show when={draftEdgeTarget()}>
              {(target) => {
                const fromId = draftEdgeFromId();
                if (!fromId) return null;
                const a = outputPort(fromId);
                const b = target();
                const dx = Math.max(40, Math.abs(b.x - a.x) * 0.5);
                return (
                  <path
                    d={`M ${a.x} ${a.y} C ${a.x + dx} ${a.y}, ${b.x - dx} ${b.y}, ${b.x} ${b.y}`}
                    fill="none"
                    stroke="var(--color-primary-500)"
                    stroke-width="2"
                    stroke-dasharray="4 4"
                  />
                );
              }}
            </Show>

            <For each={strokes()}>
              {(stroke) => (
                <path
                  d={buildSmoothPath(stroke.points)}
                  fill="none"
                  stroke={stroke.color}
                  stroke-width={stroke.width}
                  stroke-opacity={stroke.opacity ?? 1}
                  stroke-linecap="round"
                  stroke-linejoin="round"
                />
              )}
            </For>
          </svg>

          {/* Straight-Edge Ruler Overlay */}
          <Show when={rulerVisible()}>
            <div
              aria-label="Canvas ruler guide"
              class="pointer-events-none absolute left-1/2 top-1/2 z-10 flex h-11 w-[72%] -translate-x-1/2 -translate-y-1/2 -rotate-6 items-end justify-between rounded-md border border-border-strong/70 bg-bg-surface/75 px-3 pb-1 shadow-md backdrop-blur-xs"
            >
              <For each={[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]}>
                {(tick) => (
                  <div class="flex flex-col items-center gap-0.5">
                    <span class="font-mono text-[8px] text-text-tertiary">{tick * 50}</span>
                    <span class={tick % 2 === 0 ? "h-2.5 w-px bg-text-secondary" : "h-1.5 w-px bg-text-tertiary"} />
                  </div>
                )}
              </For>
            </div>
          </Show>

          {/* FlowScript Branch Labels (e.g. "Is True" / "If False") */}
          <Show when={mode() === "flow"}>
            <For each={edges()}>
              {(edge) => (
                <Show when={edge.label}>
                  <EdgeLabelBadge edge={edge} outputPort={outputPort} inputPort={inputPort} />
                </Show>
              )}
            </For>
          </Show>

          {/* Draggable Nodes with Handles & Quick-Add (+) */}
          <For each={nodes()}>
            {(node) => {
              const isSelected = () => selectedId() === node.id || connectFromId() === node.id;
              const isDecision = () => node.stepType === "decision";
              return (
                <div
                  onPointerDown={(e) => onNodePointerDown(node, e)}
                  style={{
                    left: `${node.x}px`,
                    top: `${node.y}px`,
                    width: `${node.width}px`,
                    height: `${node.height}px`,
                    "border-color": isSelected() ? node.color : undefined,
                  }}
                  class={_CN(
                    "pointer-events-auto group absolute flex flex-col overflow-hidden border bg-bg-surface text-xs shadow-[0_4px_16px_-4px_rgba(15,23,42,0.14)] transition-[box-shadow,border-color] duration-150 cursor-move",
                    isDecision() ? "" : "justify-between p-3",
                    isDecision()
                      ? "items-center justify-center rounded-2xl rotate-45 text-center"
                      : node.kind === "circle"
                        ? "rounded-full items-center justify-center text-center"
                        : node.kind === "sticky"
                          ? "rounded-xl bg-amber-50/90 border-amber-200/80 dark:bg-amber-950/30 dark:border-amber-700/40"
                          : "rounded-xl",
                    isSelected()
                      ? "ring-2 ring-primary-500/40 shadow-[0_8px_24px_-4px_rgba(15,23,42,0.22)]"
                      : "border-border hover:border-border-strong"
                  )}
                >
                  <Show when={mode() === "flow"}>
                    <span
                      title="Input Handle"
                      class={_CN(
                        "absolute top-1/2 -left-1.5 h-3 w-3 -translate-y-1/2 rounded-full border-2 border-bg-surface bg-text-tertiary transition-colors group-hover:bg-primary-500",
                        isDecision() ? "-rotate-45" : ""
                      )}
                    />
                  </Show>

                  <Show when={isDecision()}>
                    <div class="-rotate-45 truncate px-2 font-semibold text-text-primary">{node.label}</div>
                  </Show>

                  <Show when={!isDecision() && node.stepType}>
                    <div class="mb-1.5 flex items-center justify-between gap-2">
                      <span class={_CN("rounded-full border px-2 py-0.5 font-mono text-[9px] font-medium", FLOW_STEP_STYLES[node.stepType!].badgeClass)}>
                        {FLOW_STEP_STYLES[node.stepType!].badge}
                      </span>
                    </div>
                  </Show>

                  <Show when={!isDecision() && !node.stepType && node.kind !== "circle"}>
                    <div class="flex items-center justify-between gap-2">
                      <span
                        class="h-2 w-2 shrink-0 rounded-full"
                        style={{ "background-color": node.color }}
                      />
                      <span class="font-mono text-[10px] uppercase text-text-tertiary">
                        {node.kind}
                      </span>
                    </div>
                  </Show>
                  <Show when={!isDecision()}>
                    <div class="truncate font-semibold text-text-primary">{node.label}</div>
                  </Show>

                  <Show when={mode() === "flow"}>
                    <span
                      title="Drag to connect"
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        if (locked()) return;
                        dragState = { mode: "handle", fromId: node.id };
                        setDraftEdgeFromId(node.id);
                        setDraftEdgeTarget(outputPort(node.id));
                        stageEl?.setPointerCapture(e.pointerId);
                      }}
                      class="absolute top-1/2 -right-1.5 h-3 w-3 -translate-y-1/2 rounded-full border-2 border-bg-surface bg-emerald-500 cursor-crosshair transition-transform hover:scale-125"
                    />

                    <button
                      type="button"
                      title="Add or connect node"
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={(e) => {
                        e.stopPropagation();
                        setAddMenu({
                          mode: "node",
                          sourceId: node.id,
                          x: node.x + node.width + 18,
                          y: node.y + node.height / 2,
                        });
                      }}
                      class="absolute top-1/2 -right-7 flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-bg-surface text-[11px] font-bold text-text-secondary opacity-0 shadow-sm transition-[opacity,border-color,color] duration-150 hover:border-primary-500 hover:text-primary-600 group-hover:opacity-100 dark:hover:text-primary-300 cursor-pointer"
                    >
                      +
                    </button>
                  </Show>

                  <Show when={isSelected() && !locked()}>
                    <span
                      title="Drag to resize"
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        pushHistory();
                        dragState = {
                          mode: "resize",
                          id: node.id,
                          startX: e.clientX,
                          startY: e.clientY,
                          origW: node.width,
                          origH: node.height,
                        };
                        stageEl?.setPointerCapture(e.pointerId);
                      }}
                      class="absolute right-0 bottom-0 h-3.5 w-3.5 translate-x-1/2 translate-y-1/2 cursor-nwse-resize rounded-full border-2 border-bg-surface bg-primary-500 transition-transform hover:scale-125"
                    />
                  </Show>
                </div>
              );
            }}
          </For>

          {/* Edge Midpoint (+) Buttons (Flow mode only) */}
          <Show when={mode() === "flow"}>
            <For each={edges()}>
              {(edge) => {
                const mid = () => {
                  const a = outputPort(edge.from);
                  const b = inputPort(edge.to);
                  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
                };
                return (
                  <button
                    type="button"
                    title="Insert node on this edge"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => {
                      e.stopPropagation();
                      const m = mid();
                      setAddMenu({ mode: "edge", edgeId: edge.id, x: m.x, y: m.y });
                    }}
                    style={{ left: `${mid().x}px`, top: `${mid().y}px` }}
                    class="pointer-events-auto absolute flex h-5 w-5 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-bg-surface text-[11px] font-bold text-text-secondary shadow-sm transition-transform hover:scale-110 hover:border-primary-500 hover:text-primary-600 dark:hover:text-primary-300 cursor-pointer"
                  >
                    +
                  </button>
                );
              }}
            </For>
          </Show>

          {/* Quick-Add & Connect-to-Existing Popover */}
          <Show when={addMenu()}>
            {(menu) => (
              <div
                onPointerDown={(e) => e.stopPropagation()}
                style={{ left: `${menu().x}px`, top: `${menu().y}px` }}
                class="pointer-events-auto absolute z-30 w-52 -translate-y-1/2 rounded-xl border border-border-strong bg-bg-surface p-1.5 shadow-lg"
              >
                <div class="mb-1 flex items-center justify-between px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-text-tertiary">
                  <span>{menu().mode === "edge" ? "Insert on Edge" : "Add Next Node"}</span>
                  <button
                    type="button"
                    onClick={() => setAddMenu(null)}
                    class="text-text-tertiary hover:text-text-primary cursor-pointer"
                  >
                    ×
                  </button>
                </div>
                <div class="space-y-0.5">
                  <For each={QUICK_ADD_OPTIONS}>
                    {(opt) => (
                      <button
                        type="button"
                        onClick={() => addNodeFromMenu(opt)}
                        class="flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-bg-surface-2 cursor-pointer"
                      >
                        <span
                          class="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ "background-color": opt.color }}
                        />
                        <div class="min-w-0">
                          <div class="text-xs font-medium text-text-primary">{opt.label}</div>
                          <div class="truncate text-[10px] text-text-tertiary">{opt.desc}</div>
                        </div>
                      </button>
                    )}
                  </For>

                  <Show
                    when={
                      menu().mode === "node" &&
                      nodes().some(
                        (n) =>
                          n.id !== (menu() as { mode: "node"; sourceId: string }).sourceId &&
                          !edges().some(
                            (ed) =>
                              ed.from === (menu() as { mode: "node"; sourceId: string }).sourceId &&
                              ed.to === n.id
                          )
                      )
                    }
                  >
                    <div class="mt-1.5 border-t border-border-subtle pt-1.5">
                      <div class="px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-text-tertiary">
                        Connect to Existing
                      </div>
                      <div class="max-h-28 space-y-0.5 overflow-y-auto">
                        <For
                          each={nodes().filter(
                            (n) =>
                              menu().mode === "node" &&
                              n.id !== (menu() as { mode: "node"; sourceId: string }).sourceId &&
                              !edges().some(
                                (ed) =>
                                  ed.from === (menu() as { mode: "node"; sourceId: string }).sourceId &&
                                  ed.to === n.id
                              )
                          )}
                        >
                          {(target) => (
                            <button
                              type="button"
                              onClick={() => {
                                const srcId = (menu() as { mode: "node"; sourceId: string }).sourceId;
                                createEdgeBetween(srcId, target.id);
                                setAddMenu(null);
                              }}
                              class="flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1 text-left text-xs transition-colors hover:bg-bg-surface-2 cursor-pointer"
                            >
                              <span class="flex min-w-0 items-center gap-2">
                                <span
                                  class="h-2 w-2 shrink-0 rounded-full"
                                  style={{ "background-color": target.color }}
                                />
                                <span class="truncate font-medium text-text-primary">{target.label}</span>
                              </span>
                              <span class="font-mono text-[10px] text-emerald-500">Connect →</span>
                            </button>
                          )}
                        </For>
                      </div>
                    </div>
                  </Show>
                </div>
              </div>
            )}
          </Show>
        </div>

        {/* Bottom-Center Floating Dock */}
        <Show when={mode() === "canvas"}>
          <div
            onPointerDown={(e) => e.stopPropagation()}
            class="pointer-events-auto absolute bottom-3 left-1/2 z-20 -translate-x-1/2"
          >
            <div class="relative flex items-center gap-3 rounded-full border border-border/80 bg-bg-surface/95 px-4 pt-3 pb-2 shadow-[0_14px_38px_-8px_rgba(15,23,42,0.2)] ring-1 ring-black/[0.04] backdrop-blur-md dark:ring-white/[0.08]">
              {/* Top pill grab indicator */}
              <span
                aria-hidden="true"
                class="absolute left-1/2 top-1.5 h-1 w-8 -translate-x-1/2 rounded-full bg-border-strong/60"
              />

              {/* Undo & Redo circular buttons */}
              <div class="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  aria-label="Undo (⌘Z)"
                  disabled={past().length === 0}
                  onClick={undo}
                  class="inline-flex h-8 w-8 items-center justify-center rounded-full bg-bg-surface-2 text-text-secondary hover:bg-bg-surface-3 hover:text-text-primary disabled:opacity-40 disabled:pointer-events-none transition-colors cursor-pointer"
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M9 14 4 9l5-5" />
                    <path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5a5.5 5.5 0 0 1-5.5 5.5H11" />
                  </svg>
                </button>
                <button
                  type="button"
                  aria-label="Redo (⌘⇧Z)"
                  disabled={future().length === 0}
                  onClick={redo}
                  class="inline-flex h-8 w-8 items-center justify-center rounded-full bg-bg-surface-2 text-text-secondary hover:bg-bg-surface-3 hover:text-text-primary disabled:opacity-40 disabled:pointer-events-none transition-colors cursor-pointer"
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="m15 14 5-5-5-5" />
                    <path d="M20 9H9.5A5.5 5.5 0 0 0 4 14.5A5.5 5.5 0 0 0 9.5 20H13" />
                  </svg>
                </button>
              </div>

              {/* Stylized Vertical Drawing Instruments */}
              <div class="flex items-end gap-2.5 px-1">
                {/* 1. Fine Pen */}
                <button
                  type="button"
                  title="Pen (D)"
                  aria-label="Pen tool"
                  aria-pressed={tool() === "pen" ? "true" : "false"}
                  onClick={() => setTool("pen")}
                  class={_CN(
                    "group relative flex h-11 w-6 items-end justify-center transition-transform duration-150 cursor-pointer",
                    tool() === "pen" ? "-translate-y-2" : "hover:-translate-y-1 opacity-85 hover:opacity-100"
                  )}
                >
                  <svg width="20" height="44" viewBox="0 0 20 44" fill="none" aria-hidden="true">
                    <path d="M10 1L14.5 14H5.5L10 1Z" fill="#f4f4f5" stroke="#d4d4d8" stroke-width="1" />
                    <path d="M10 1L11.8 6.5H8.2L10 1Z" fill={activeColor()} />
                    <rect x="5.5" y="14" width="9" height="30" rx="1" fill="#fafafa" stroke="#d4d4d8" stroke-width="1" />
                    <rect x="5.5" y="17" width="9" height="2" fill={activeColor()} />
                  </svg>
                </button>

                {/* 2. Highlighter Marker (80) */}
                <button
                  type="button"
                  title="Marker 80"
                  aria-label="Highlighter marker tool"
                  aria-pressed={tool() === "marker" ? "true" : "false"}
                  onClick={() => setTool("marker")}
                  class={_CN(
                    "group relative flex h-11 w-6 items-end justify-center transition-transform duration-150 cursor-pointer",
                    tool() === "marker" ? "-translate-y-2" : "hover:-translate-y-1 opacity-85 hover:opacity-100"
                  )}
                >
                  <svg width="20" height="42" viewBox="0 0 20 42" fill="none" aria-hidden="true">
                    <path d="M7.5 3L12.5 1V7H7.5V3Z" fill={activeColor()} />
                    <path d="M6.5 7H13.5L15 15H5L6.5 7Z" fill="#f4f4f5" stroke="#d4d4d8" stroke-width="1" />
                    <rect x="4.5" y="15" width="11" height="27" rx="1.5" fill="#fafafa" stroke="#d4d4d8" stroke-width="1" />
                    <rect x="4.5" y="20" width="11" height="3" fill={activeColor()} />
                    <text x="10" y="34" text-anchor="middle" font-size="6.5" fill="#71717a" font-family="monospace">80</text>
                  </svg>
                </button>

                {/* 3. Pencil (50) */}
                <button
                  type="button"
                  title="Pencil 50"
                  aria-label="Pencil tool"
                  aria-pressed={tool() === "pencil" ? "true" : "false"}
                  onClick={() => setTool("pencil")}
                  class={_CN(
                    "group relative flex h-11 w-6 items-end justify-center transition-transform duration-150 cursor-pointer",
                    tool() === "pencil" ? "-translate-y-2" : "hover:-translate-y-1 opacity-85 hover:opacity-100"
                  )}
                >
                  <svg width="18" height="42" viewBox="0 0 18 42" fill="none" aria-hidden="true">
                    <path d="M9 2L13 13H5L9 2Z" fill="#f4f4f5" stroke="#d4d4d8" stroke-width="1" />
                    <path d="M9 2L10.6 6.5H7.4L9 2Z" fill="#27272a" />
                    <rect x="5" y="13" width="8" height="29" fill="#fafafa" stroke="#d4d4d8" stroke-width="1" />
                    <rect x="5" y="16" width="8" height="1.5" fill="#18181b" />
                    <text x="9" y="32" text-anchor="middle" font-size="6" fill="#71717a" font-family="monospace">50</text>
                  </svg>
                </button>

                {/* 4. Eraser */}
                <button
                  type="button"
                  title="Eraser (E)"
                  aria-label="Eraser tool"
                  aria-pressed={tool() === "eraser" ? "true" : "false"}
                  onClick={() => setTool("eraser")}
                  class={_CN(
                    "group relative flex h-11 w-6 items-end justify-center transition-transform duration-150 cursor-pointer",
                    tool() === "eraser" ? "-translate-y-2" : "hover:-translate-y-1 opacity-85 hover:opacity-100"
                  )}
                >
                  <svg width="18" height="40" viewBox="0 0 18 40" fill="none" aria-hidden="true">
                    <rect x="4.5" y="3" width="9" height="9" rx="2.5" fill="#e5989b" />
                    <rect x="4.5" y="11" width="9" height="29" fill="#fafafa" stroke="#d4d4d8" stroke-width="1" />
                    <path d="M7.2 16.5L10.8 20.1M10.8 16.5L7.2 20.1" stroke="#b56576" stroke-width="1.4" stroke-linecap="round" />
                  </svg>
                </button>

                {/* 5. Lasso / Select */}
                <button
                  type="button"
                  title="Select / Pan (V)"
                  aria-label="Select tool"
                  aria-pressed={tool() === "select" ? "true" : "false"}
                  onClick={() => setTool("select")}
                  class={_CN(
                    "group relative flex h-11 w-6 items-end justify-center transition-transform duration-150 cursor-pointer",
                    tool() === "select" ? "-translate-y-2" : "hover:-translate-y-1 opacity-85 hover:opacity-100"
                  )}
                >
                  <svg width="18" height="42" viewBox="0 0 18 42" fill="none" aria-hidden="true">
                    <path d="M9 2L13.5 16H4.5L9 2Z" fill="#e4e4e7" stroke="#d4d4d8" stroke-width="1" />
                    <path d="M7 9L11 6M6 13.5L12 9.5" stroke="#a1a1aa" stroke-width="1.2" />
                    <rect x="4.5" y="16" width="9" height="26" fill="#fafafa" stroke="#d4d4d8" stroke-width="1" />
                  </svg>
                </button>

                {/* 6. Ruler Toggle */}
                <button
                  type="button"
                  title="Toggle Ruler"
                  aria-label="Ruler tool"
                  aria-pressed={rulerVisible() ? "true" : "false"}
                  onClick={() => setRulerVisible((r) => !r)}
                  class={_CN(
                    "group relative flex h-11 w-6 items-end justify-center transition-transform duration-150 cursor-pointer",
                    rulerVisible() ? "-translate-y-2" : "hover:-translate-y-1 opacity-85 hover:opacity-100"
                  )}
                >
                  <svg width="16" height="40" viewBox="0 0 16 40" fill="none" aria-hidden="true">
                    <rect x="2" y="2" width="12" height="38" rx="1.5" fill="#fafafa" stroke="#d4d4d8" stroke-width="1" />
                    <path d="M2 7H6M2 11H4.5M2 15H6M2 19H4.5M2 23H6M2 27H4.5M2 31H6M2 35H4.5" stroke="#71717a" stroke-width="1" />
                  </svg>
                </button>
              </div>

              {/* 2x3 Color Swatches + Rainbow Picker */}
              <div class="grid grid-cols-3 gap-1.5 px-1 shrink-0">
                <For
                  each={[
                    "#18181b",
                    "#3b82f6",
                    "#6ee787",
                    "#facc15",
                    "#ef4444",
                  ]}
                >
                  {(hex) => (
                    <button
                      type="button"
                      aria-label={`Color ${hex}`}
                      onClick={() => setActiveColor(hex)}
                      style={{ "background-color": hex }}
                      class={_CN(
                        "h-5 w-5 rounded-full transition-transform hover:scale-110 cursor-pointer",
                        activeColor().toLowerCase() === hex
                          ? "ring-2 ring-text-primary ring-offset-2 ring-offset-bg-surface"
                          : "ring-1 ring-black/10"
                      )}
                    />
                  )}
                </For>

                {/* Rainbow Color Picker */}
                <label
                  title="Custom color"
                  aria-label="Custom color picker"
                  style={{
                    background:
                      "conic-gradient(#ef4444, #f59e0b, #10b981, #3b82f6, #8b5cf6, #ec4899, #ef4444)",
                  }}
                  class="relative h-5 w-5 rounded-full ring-1 ring-black/10 transition-transform hover:scale-110 cursor-pointer"
                >
                  <input
                    type="color"
                    value={activeColor()}
                    onInput={(e) => setActiveColor(e.currentTarget.value)}
                    class="sr-only"
                  />
                </label>
              </div>

              {/* More Tools Menu (...) */}
              <Dropdown>
                <DropdownTrigger
                  type="button"
                  aria-label="More canvas tools"
                  class="inline-flex h-8 w-8 items-center justify-center rounded-full bg-bg-surface-2 text-text-secondary hover:bg-bg-surface-3 hover:text-text-primary transition-colors cursor-pointer"
                >
                  <span class="font-bold tracking-widest text-xs">•••</span>
                </DropdownTrigger>
                <DropdownContent placement="top-end" class="min-w-[160px]">
                  <DropdownItem onClick={() => setTool("hand")} class="text-xs">
                    Hand / Pan (H)
                  </DropdownItem>
                  <DropdownItem onClick={() => setTool("rect")} class="text-xs">
                    Add Box (R)
                  </DropdownItem>
                  <DropdownItem onClick={() => setTool("circle")} class="text-xs">
                    Add Ellipse (O)
                  </DropdownItem>
                  <DropdownItem onClick={() => setTool("sticky")} class="text-xs">
                    Add Sticky Note (N)
                  </DropdownItem>
                  <DropdownItem
                    onClick={() => {
                      pushHistory();
                      setStrokes([]);
                    }}
                    class="text-xs"
                  >
                    Clear Drawings
                  </DropdownItem>
                  <DropdownItem onClick={clearCanvas} class="text-xs text-red-500">
                    Clear Canvas
                  </DropdownItem>
                </DropdownContent>
              </Dropdown>
            </div>
          </div>
        </Show>

        <Show when={mode() === "flow"}>
        <div
          onPointerDown={(e) => e.stopPropagation()}
          class="pointer-events-auto absolute bottom-3 left-1/2 z-20 flex -translate-x-1/2 flex-col items-center gap-1.5"
        >
          {/* Upper compact history/delete strip */}
          <div class="flex items-center gap-0.5 rounded-full border border-border/80 bg-bg-surface/88 px-2 py-0.5 shadow-[0_6px_18px_-4px_rgba(15,23,42,0.1)] ring-1 ring-black/[0.04] backdrop-blur-md dark:ring-white/[0.06]">
            <Button
              variant="ghost"
              size="sm"
              aria-label="Undo (⌘Z)"
              disabled={past().length === 0}
              onClick={undo}
              class="px-2 py-0.5 text-[11px]"
            >
              Undo
            </Button>
            <Button
              variant="ghost"
              size="sm"
              aria-label="Redo (⌘⇧Z)"
              disabled={future().length === 0}
              onClick={redo}
              class="px-2 py-0.5 text-[11px]"
            >
              Redo
            </Button>
            <Button
              variant="ghost"
              size="sm"
              aria-label="Delete Selected (Del)"
              disabled={!selectedId() && !selectedEdgeId()}
              onClick={deleteSelected}
              class="px-2 py-0.5 text-[11px]"
            >
              Delete
            </Button>
            <span class="h-3 w-px bg-border-subtle" />
            <Button
              variant="ghost"
              size="sm"
              aria-label="Clear Canvas"
              onClick={clearCanvas}
              class="px-2 py-0.5 text-[11px] text-warning-subtle-text"
            >
              Clear
            </Button>
          </div>

          {/* Main Tool Dock */}
          <div class="flex items-center gap-0.5 rounded-2xl border border-border/80 bg-bg-surface/90 p-1 shadow-[0_12px_32px_-6px_rgba(15,23,42,0.16)] ring-1 ring-black/[0.04] backdrop-blur-md dark:ring-white/[0.06]">
            <For each={DOCK_TOOLS()}>
              {(item) => (
                <Button
                  variant="unstyled"
                  size="none"
                  title={`${item.label} (${item.key})`}
                  onClick={() => {
                    setTool(item.id);
                    if (item.id !== "connect") setConnectFromId(null);
                  }}
                  class={_CN(
                    "flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium transition-[background-color,color,box-shadow] duration-150 ease-out cursor-pointer",
                    tool() === item.id
                      ? "bg-primary-600 text-white shadow-sm"
                      : "text-text-secondary hover:bg-bg-surface-2/80 hover:text-text-primary"
                  )}
                >
                  <span>{item.label}</span>
                  <span
                    class={_CN(
                      "hidden font-mono text-[9px] sm:inline",
                      tool() === item.id ? "text-white/75" : "text-text-tertiary"
                    )}
                  >
                    {item.key}
                  </span>
                </Button>
              )}
            </For>
          </div>
        </div>
        </Show>

        {/* Bottom-Left Zoom & Lock Bar */}
        <div
          onPointerDown={(e) => e.stopPropagation()}
          class="pointer-events-auto absolute bottom-3 left-3 z-20 hidden items-center gap-0.5 rounded-2xl border border-border/80 bg-bg-surface/88 p-1 shadow-[0_8px_24px_-6px_rgba(15,23,42,0.12)] ring-1 ring-black/[0.04] backdrop-blur-md dark:ring-white/[0.06] md:flex"
        >
          <Button
            variant="ghost"
            size="sm"
            title="Zoom Out"
            onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.1).toFixed(2))))}
            class="px-2 py-1 font-mono text-xs"
          >
            -
          </Button>
          <span class="min-w-[40px] text-center font-mono text-[11px] tabular-nums text-text-secondary">
            {Math.round(zoom() * 100)}%
          </span>
          <Button
            variant="ghost"
            size="sm"
            title="Zoom In"
            onClick={() => setZoom((z) => Math.min(2, Number((z + 0.1).toFixed(2))))}
            class="px-2 py-1 font-mono text-xs"
          >
            +
          </Button>
          <Button
            variant="ghost"
            size="sm"
            title="Fit View"
            onClick={fitView}
            class="px-2 py-1 font-mono text-[10px]"
          >
            Fit
          </Button>
          <Button
            variant="ghost"
            size="sm"
            title={locked() ? "Unlock Canvas" : "Lock Canvas"}
            aria-label={locked() ? "Unlock Canvas" : "Lock Canvas"}
            onClick={() => setLocked((v) => !v)}
            class="px-2 py-1"
          >
            <Show
              when={locked()}
              fallback={
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
                  <path d="M7 11V7a5 5 0 0 1 9.9-1" />
                </svg>
              }
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
                <path d="M7 11V7a5 5 0 0 1 10 0v4" />
              </svg>
            </Show>
          </Button>
        </div>

        {/* Bottom-Right MiniMap */}
        <Show when={showMiniMap()}>
          <div
            onPointerDown={(e) => e.stopPropagation()}
            class="pointer-events-auto absolute right-3 bottom-3 z-20 hidden h-20 w-36 overflow-hidden rounded-2xl border border-border/80 bg-bg-surface/88 p-2 shadow-[0_8px_24px_-6px_rgba(15,23,42,0.14)] ring-1 ring-black/[0.04] backdrop-blur-md dark:ring-white/[0.06] lg:block"
          >
            <div class="mb-1 flex items-center justify-between">
              <span class="font-mono text-[9px] font-semibold uppercase tracking-wider text-text-tertiary">
                Map
              </span>
              <span class="font-mono text-[9px] tabular-nums text-text-tertiary">
                {nodes().length}
              </span>
            </div>
            <div class="relative h-12 w-full">
              <For each={nodes()}>
                {(n) => {
                  const b = () => miniMapBounds();
                  return (
                    <div
                      style={{
                        left: `${(n.x - b().minX) * b().scale}px`,
                        top: `${(n.y - b().minY) * b().scale}px`,
                        width: `${Math.max(8, n.width * b().scale)}px`,
                        height: `${Math.max(5, n.height * b().scale)}px`,
                        "background-color": n.color,
                      }}
                      class="absolute rounded-[2px] opacity-90 shadow-2xs"
                    />
                  );
                }}
              </For>
            </div>
          </div>
        </Show>

        <Show when={tool() === "connect"}>
          <div class="pointer-events-none absolute top-14 left-3 rounded-md border border-info-subtle-border bg-info-subtle-bg px-2.5 py-1 text-[11px] font-medium text-info-subtle-text">
            {connectFromId()
              ? "Click a target node to connect"
              : "Click a source node (or drag any green output dot)"}
          </div>
        </Show>
      </div>
    </div>
  );
}

import {
  createEffect,
  createSignal,
  createUniqueId,
  omit,
  onCleanup,
  onSettled,
  Show,
} from "solid-js";
import { isServer, type JSX } from "@solidjs/web";
import type { PrimitiveDivProps } from "../../../types/primitive";
import { _CN } from "../../../utils/cn";
import {
  ResizableContext,
  useResizable,
  type ResizableDirection,
  type ResizablePanelMeta,
} from "./context";

export type { ResizableContextValue, ResizableDirection, ResizablePanelMeta } from "./context";
export { useResizable } from "./context";

export interface ResizablePanelGroupProps extends PrimitiveDivProps {
  direction?: ResizableDirection;
  orientation?: ResizableDirection;
  autoSaveId?: string;
  onLayout?: (sizes: number[]) => void;
  children?: JSX.Element;
  style?: string;
}

function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

function computeInitialSizes(panels: ResizablePanelMeta[]): number[] {
  if (panels.length === 0) return [];
  const specified = panels.map((p) => p.defaultSize);
  const specifiedSum = specified.reduce<number>((acc, s) => acc + (s ?? 0), 0);
  const unspecifiedCount = specified.filter((s) => s === undefined).length;
  const remaining = Math.max(0, 100 - specifiedSum);
  const fallback = unspecifiedCount > 0 ? remaining / unspecifiedCount : 100 / panels.length;

  const raw = specified.map((s) => (s !== undefined ? s : fallback));
  const total = raw.reduce((a, b) => a + b, 0) || 100;
  return raw.map((v) => (v / total) * 100);
}

export function ResizablePanelGroup(props: ResizablePanelGroupProps) {
  const rest = omit(
    props,
    "direction",
    "orientation",
    "autoSaveId",
    "onLayout",
    "children",
    "class",
    "style"
  );

  const [panels, setPanels] = createSignal<ResizablePanelMeta[]>([]);
  const [handles, setHandles] = createSignal<string[]>([]);
  const [sizes, setSizes] = createSignal<number[]>([]);
  const [activeHandleIndex, setActiveHandleIndex] = createSignal<number | null>(null);

  let groupRef: HTMLDivElement | undefined;
  let dragCleanup: (() => void) | undefined;

  const direction = (): ResizableDirection => props.orientation ?? props.direction ?? "horizontal";

  const loadSavedSizes = (count: number): number[] | null => {
    if (!props.autoSaveId || isServer || typeof localStorage === "undefined") return null;
    try {
      const raw = localStorage.getItem(`solidui-resizable:${props.autoSaveId}`);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length === count && parsed.every((n) => typeof n === "number")) {
        return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return null;
  };

  const saveSizes = (next: number[]) => {
    if (!props.autoSaveId || isServer || typeof localStorage === "undefined") return;
    try {
      localStorage.setItem(`solidui-resizable:${props.autoSaveId}`, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  };

  // Initialize sizes whenever the registered panel list changes
  createEffect(
    () => panels(),
    (panelList) => {
      if (panelList.length === 0) {
        setSizes([]);
        return;
      }
      const saved = loadSavedSizes(panelList.length);
      const next = saved ?? computeInitialSizes(panelList);
      setSizes(next);
    }
  );

  const applyDeltaAtHandle = (handleIdx: number, deltaPct: number, baseSizes: number[]) => {
    const list = panels();
    const leftIdx = handleIdx;
    const rightIdx = handleIdx + 1;
    if (leftIdx < 0 || rightIdx >= list.length) return;

    const leftMeta = list[leftIdx];
    const rightMeta = list[rightIdx];
    const pairTotal = (baseSizes[leftIdx] ?? 50) + (baseSizes[rightIdx] ?? 50);

    const leftMin = leftMeta.collapsible() ? leftMeta.collapsedSize() : leftMeta.minSize();
    const leftMax = Math.min(leftMeta.maxSize(), pairTotal - (rightMeta.collapsible() ? rightMeta.collapsedSize() : rightMeta.minSize()));
    const rightMin = rightMeta.collapsible() ? rightMeta.collapsedSize() : rightMeta.minSize();
    const rightMax = Math.min(rightMeta.maxSize(), pairTotal - leftMin);

    let nextLeft = clamp((baseSizes[leftIdx] ?? 50) + deltaPct, leftMin, Math.max(leftMin, leftMax));
    let nextRight = pairTotal - nextLeft;

    if (nextRight < rightMin) {
      nextRight = rightMin;
      nextLeft = pairTotal - nextRight;
    } else if (nextRight > rightMax) {
      nextRight = rightMax;
      nextLeft = pairTotal - nextRight;
    }

    // Snap collapsible panels if dragged past halfway to collapsedSize
    if (leftMeta.collapsible() && nextLeft < leftMeta.minSize() * 0.65) {
      nextLeft = leftMeta.collapsedSize();
      nextRight = pairTotal - nextLeft;
    }
    if (rightMeta.collapsible() && nextRight < rightMeta.minSize() * 0.65) {
      nextRight = rightMeta.collapsedSize();
      nextLeft = pairTotal - nextRight;
    }

    const next = [...baseSizes];
    const prevLeft = next[leftIdx];
    const prevRight = next[rightIdx];
    next[leftIdx] = nextLeft;
    next[rightIdx] = nextRight;

    setSizes(next);
    saveSizes(next);
    props.onLayout?.(next);

    if (nextLeft !== prevLeft) {
      leftMeta.onResize?.(nextLeft);
      if (leftMeta.collapsible()) {
        if (nextLeft <= leftMeta.collapsedSize() + 0.01 && prevLeft > leftMeta.collapsedSize() + 0.01) {
          leftMeta.onCollapse?.();
        } else if (nextLeft > leftMeta.collapsedSize() + 0.01 && prevLeft <= leftMeta.collapsedSize() + 0.01) {
          leftMeta.onExpand?.();
        }
      }
    }
    if (nextRight !== prevRight) {
      rightMeta.onResize?.(nextRight);
      if (rightMeta.collapsible()) {
        if (nextRight <= rightMeta.collapsedSize() + 0.01 && prevRight > rightMeta.collapsedSize() + 0.01) {
          rightMeta.onCollapse?.();
        } else if (nextRight > rightMeta.collapsedSize() + 0.01 && prevRight <= rightMeta.collapsedSize() + 0.01) {
          rightMeta.onExpand?.();
        }
      }
    }
  };

  const startDrag = (handleIndex: number, startX: number, startY: number) => {
    if (isServer || !groupRef) return;
    dragCleanup?.();

    const rect = groupRef.getBoundingClientRect();
    const isHorizontal = direction() === "horizontal";
    const totalPx = isHorizontal ? rect.width : rect.height;
    if (totalPx <= 0) return;

    const initialSizes = [...sizes()];
    setActiveHandleIndex(handleIndex);

    const prevUserSelect = document.body.style.userSelect;
    const prevCursor = document.body.style.cursor;
    document.body.style.userSelect = "none";
    document.body.style.cursor = isHorizontal ? "col-resize" : "row-resize";

    const onPointerMove = (e: PointerEvent) => {
      const deltaPx = isHorizontal ? e.clientX - startX : e.clientY - startY;
      const deltaPct = (deltaPx / totalPx) * 100;
      applyDeltaAtHandle(handleIndex, deltaPct, initialSizes);
    };

    const stop = () => {
      setActiveHandleIndex(null);
      document.body.style.userSelect = prevUserSelect;
      document.body.style.cursor = prevCursor;
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", stop);
      window.removeEventListener("pointercancel", stop);
      dragCleanup = undefined;
    };

    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", stop);
    window.addEventListener("pointercancel", stop);
    dragCleanup = stop;
  };

  const nudgeHandle = (handleIndex: number, deltaPct: number) => {
    applyDeltaAtHandle(handleIndex, deltaPct, [...sizes()]);
  };

  const resetHandle = (handleIndex: number) => {
    const initial = computeInitialSizes(panels());
    if (initial.length === 0) return;
    const current = [...sizes()];
    const leftIdx = handleIndex;
    const rightIdx = handleIndex + 1;
    if (leftIdx < 0 || rightIdx >= initial.length) return;
    const pairTarget = (initial[leftIdx] ?? 50) + (initial[rightIdx] ?? 50);
    const pairCurrent = (current[leftIdx] ?? 50) + (current[rightIdx] ?? 50);
    const ratio = (initial[leftIdx] ?? 50) / (pairTarget || 100);
    const nextLeft = pairCurrent * ratio;
    const delta = nextLeft - (current[leftIdx] ?? 50);
    applyDeltaAtHandle(handleIndex, delta, current);
  };

  onCleanup(() => {
    dragCleanup?.();
  });

  const registerPanel = (meta: ResizablePanelMeta): number => {
    let index = -1;
    setPanels((prev) => {
      const existing = prev.findIndex((p) => p.id === meta.id);
      if (existing !== -1) {
        index = existing;
        return prev;
      }
      index = prev.length;
      return [...prev, meta];
    });
    return index;
  };

  const unregisterPanel = (id: string) => {
    setPanels((prev) => prev.filter((p) => p.id !== id));
  };

  const registerHandle = (id: string): number => {
    let index = -1;
    setHandles((prev) => {
      const existing = prev.indexOf(id);
      if (existing !== -1) {
        index = existing;
        return prev;
      }
      index = prev.length;
      return [...prev, id];
    });
    return index;
  };

  const unregisterHandle = (id: string) => {
    setHandles((prev) => prev.filter((h) => h !== id));
  };

  const getPanelSize = (id: string, fallback?: number): number => {
    const idx = panels().findIndex((p) => p.id === id);
    if (idx === -1) return fallback ?? 50;
    return sizes()[idx] ?? panels()[idx]?.defaultSize ?? fallback ?? 50;
  };

  return (
    <ResizableContext
      value={{
        direction,
        registerPanel,
        unregisterPanel,
        registerHandle,
        unregisterHandle,
        getPanelSize,
        startDrag,
        nudgeHandle,
        resetHandle,
        activeHandleIndex,
      }}
    >
      <div
        ref={groupRef}
        data-panel-group-direction={direction()}
        class={_CN(
          "flex h-full w-full overflow-hidden",
          direction() === "vertical" ? "flex-col" : "flex-row",
          props.class,
          props.style
        )}
        {...rest}
      >
        {props.children}
      </div>
    </ResizableContext>
  );
}

export interface ResizablePanelProps extends Omit<PrimitiveDivProps, "onResize"> {
  defaultSize?: number;
  minSize?: number;
  maxSize?: number;
  collapsible?: boolean;
  collapsedSize?: number;
  onCollapse?: () => void;
  onExpand?: () => void;
  onResize?: (size: number) => void;
  children?: JSX.Element;
  style?: string;
}

export function ResizablePanel(props: ResizablePanelProps) {
  const rest = omit(
    props,
    "defaultSize",
    "minSize",
    "maxSize",
    "collapsible",
    "collapsedSize",
    "onCollapse",
    "onExpand",
    "onResize",
    "children",
    "class",
    "style"
  );
  const ctx = useResizable();
  const id = `panel-${createUniqueId()}`;

  onSettled(() => {
    ctx.registerPanel({
      id,
      defaultSize: props.defaultSize,
      minSize: () => props.minSize ?? 10,
      maxSize: () => props.maxSize ?? 100,
      collapsible: () => Boolean(props.collapsible),
      collapsedSize: () => props.collapsedSize ?? 0,
      onCollapse: props.onCollapse,
      onExpand: props.onExpand,
      onResize: props.onResize,
    });
    return () => ctx.unregisterPanel(id);
  });

  const sizePct = () => ctx.getPanelSize(id, props.defaultSize);

  return (
    <div
      data-panel-id={id}
      style={{
        "flex-basis": `${sizePct()}%`,
        "flex-grow": 0,
        "flex-shrink": 0,
      }}
      class={_CN("min-h-0 min-w-0 overflow-auto", props.class, props.style)}
      {...rest}
    >
      {props.children}
    </div>
  );
}

export interface ResizableHandleProps extends PrimitiveDivProps {
  withHandle?: boolean;
  disabled?: boolean;
  style?: string;
}

export function ResizableHandle(props: ResizableHandleProps) {
  const rest = omit(props, "withHandle", "disabled", "class", "style", "onKeyDown", "onPointerDown");
  const ctx = useResizable();
  const id = `handle-${createUniqueId()}`;
  const [handleIndex, setHandleIndex] = createSignal(0);

  onSettled(() => {
    const idx = ctx.registerHandle(id);
    setHandleIndex(idx);
    return () => ctx.unregisterHandle(id);
  });

  const isHorizontal = () => ctx.direction() === "horizontal";
  const isActive = () => ctx.activeHandleIndex() === handleIndex();

  const handleKeyDown = (e: KeyboardEvent) => {
    if (props.disabled) return;
    const step = e.shiftKey ? 10 : 2;
    const idx = handleIndex();
    if (isHorizontal()) {
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        ctx.nudgeHandle(idx, -step);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        ctx.nudgeHandle(idx, step);
      }
    } else {
      if (e.key === "ArrowUp") {
        e.preventDefault();
        ctx.nudgeHandle(idx, -step);
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        ctx.nudgeHandle(idx, step);
      }
    }
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      ctx.resetHandle(idx);
    }
  };

  return (
    <div
      role="separator"
      tabindex={props.disabled ? -1 : 0}
      aria-orientation={ctx.direction()}
      aria-disabled={props.disabled ? "true" : undefined}
      data-resize-handle-active={isActive() ? "true" : undefined}
      onPointerDown={(e) => {
        if (props.disabled) return;
        e.preventDefault();
        ctx.startDrag(handleIndex(), e.clientX, e.clientY);
      }}
      onDblClick={() => {
        if (!props.disabled) ctx.resetHandle(handleIndex());
      }}
      onKeyDown={handleKeyDown}
      class={_CN(
        "group relative flex shrink-0 items-center justify-center select-none transition-colors duration-[150ms] ease-[var(--ease-out)] focus-visible:outline-none focus-visible:bg-primary-500",
        isHorizontal() ? "w-px cursor-col-resize" : "h-px w-full cursor-row-resize",
        isActive() ? "bg-primary-500" : "bg-border hover:bg-primary-500/70",
        props.disabled ? "opacity-40 pointer-events-none" : "",
        props.class,
        props.style
      )}
      {...rest}
    >
      {/* Invisible hit target for easy pointer grabbing */}
      <div
        aria-hidden="true"
        class={_CN(
          "absolute z-10",
          isHorizontal() ? "inset-y-0 -left-1.5 -right-1.5" : "inset-x-0 -top-1.5 -bottom-1.5"
        )}
      />

      <Show when={props.withHandle}>
        <div
          class={_CN(
            "z-20 flex items-center justify-center rounded-sm border transition-[transform,border-color,background-color] duration-[150ms] ease-[var(--ease-out)]",
            isHorizontal() ? "h-6 w-3.5" : "h-3.5 w-6",
            isActive()
              ? "scale-110 border-primary-500 bg-primary-subtle-bg text-primary-500"
              : "border-border bg-bg-surface text-text-tertiary group-hover:scale-105 group-hover:border-border-strong group-hover:text-text-primary"
          )}
        >
          <svg
            width="10"
            height="10"
            viewBox="0 0 24 24"
            fill="currentColor"
            class={isHorizontal() ? "" : "rotate-90"}
            aria-hidden="true"
          >
            <circle cx="9" cy="6" r="1.6" />
            <circle cx="15" cy="6" r="1.6" />
            <circle cx="9" cy="12" r="1.6" />
            <circle cx="15" cy="12" r="1.6" />
            <circle cx="9" cy="18" r="1.6" />
            <circle cx="15" cy="18" r="1.6" />
          </svg>
        </div>
      </Show>
    </div>
  );
}

export default ResizablePanelGroup;

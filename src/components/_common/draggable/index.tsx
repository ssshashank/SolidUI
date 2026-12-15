import { createSignal } from "solid-js";
import type { JSX } from "@solidjs/web";
import { _CN } from "../../../utils/cn";

export interface DraggablePosition {
  x: number;
  y: number;
}

export interface DraggableBounds {
  left?: number;
  top?: number;
  right?: number;
  bottom?: number;
}

export interface DraggableProps {
  children: JSX.Element;
  position?: DraggablePosition;
  defaultPosition?: DraggablePosition;
  axis?: "both" | "x" | "y";
  grid?: number;
  bounds?: "parent" | DraggableBounds;
  handle?: string;
  disabled?: boolean;
  onDragStart?: (pos: DraggablePosition) => void;
  onDrag?: (pos: DraggablePosition) => void;
  onDragEnd?: (pos: DraggablePosition) => void;
  class?: string;
}

/**
 * GPU-accelerated Solid 2.0 Draggable wrapper supporting 2D/axis-locked dragging,
 * grid snapping, parent/custom bounds, and optional handle selectors.
 */
export function Draggable(props: DraggableProps) {
  const [internalPos, setInternalPos] = createSignal<DraggablePosition>(
    () => props.defaultPosition ?? { x: 0, y: 0 }
  );
  const [dragging, setDragging] = createSignal(false);

  const isControlled = () => props.position !== undefined;
  const pos = () => (isControlled() ? props.position! : internalPos());

  let rootEl: HTMLDivElement | undefined;
  let dragOrigin: {
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    bounds: DraggableBounds | null;
  } | null = null;

  const computeBounds = (): DraggableBounds | null => {
    if (!props.bounds) return null;
    if (props.bounds !== "parent") return props.bounds;
    const parent = rootEl?.parentElement;
    if (!rootEl || !parent) return null;
    const pRect = parent.getBoundingClientRect();
    const elRect = rootEl.getBoundingClientRect();
    const cur = pos();
    const baseLeft = elRect.left - pRect.left - cur.x;
    const baseTop = elRect.top - pRect.top - cur.y;
    return {
      left: -baseLeft,
      top: -baseTop,
      right: pRect.width - elRect.width - baseLeft,
      bottom: pRect.height - elRect.height - baseTop,
    };
  };

  const applyConstraints = (rawX: number, rawY: number, b: DraggableBounds | null): DraggablePosition => {
    const axis = props.axis ?? "both";
    const step = props.grid && props.grid > 1 ? props.grid : 1;

    let x = axis === "y" ? pos().x : Math.round(rawX / step) * step;
    let y = axis === "x" ? pos().y : Math.round(rawY / step) * step;

    if (b) {
      if (b.left !== undefined) x = Math.max(b.left, x);
      if (b.right !== undefined) x = Math.min(b.right, x);
      if (b.top !== undefined) y = Math.max(b.top, y);
      if (b.bottom !== undefined) y = Math.min(b.bottom, y);
    }
    return { x, y };
  };

  const onPointerDown = (e: PointerEvent & { currentTarget: HTMLDivElement }) => {
    if (props.disabled || e.button !== 0) return;
    if (props.handle) {
      const target = e.target as HTMLElement | null;
      if (!target?.closest(props.handle)) return;
    }

    const cur = pos();
    dragOrigin = {
      startX: e.clientX,
      startY: e.clientY,
      origX: cur.x,
      origY: cur.y,
      bounds: computeBounds(),
    };
    setDragging(true);
    props.onDragStart?.(cur);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: PointerEvent) => {
    if (!dragOrigin) return;
    const next = applyConstraints(
      dragOrigin.origX + (e.clientX - dragOrigin.startX),
      dragOrigin.origY + (e.clientY - dragOrigin.startY),
      dragOrigin.bounds
    );
    if (!isControlled()) setInternalPos(next);
    props.onDrag?.(next);
  };

  const onPointerUp = () => {
    if (!dragOrigin) return;
    dragOrigin = null;
    setDragging(false);
    props.onDragEnd?.(pos());
  };

  return (
    <div
      ref={(el) => {
        rootEl = el;
      }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      data-dragging={dragging() ? "true" : "false"}
      style={{
        transform: `translate3d(${pos().x}px, ${pos().y}px, 0)`,
        "will-change": dragging() ? "transform" : undefined,
      }}
      class={_CN(
        "inline-block touch-none select-none",
        props.disabled
          ? "cursor-not-allowed opacity-60"
          : props.handle
            ? "cursor-default"
            : dragging()
              ? "cursor-grabbing"
              : "cursor-grab",
        props.class
      )}
    >
      {props.children}
    </div>
  );
}

import { createEffect, createSignal, onSettled, Show } from "solid-js";
import type { JSX } from "@solidjs/web/jsx-runtime";
import { _CN } from "../../../utils/cn";
import { LucideIcon } from "../../_icons/lucide";

export interface SignaturePoint {
  x: number;
  y: number;
}

export interface SignatureProps {
  /** Modal/card heading (defaults to "Sign the contract"). */
  title?: string;
  /** Subtitle below the signature pad. */
  description?: string;
  /** Legal confirmation copy next to the toggle switch. */
  agreementText?: string;
  /** Validation message shown when submitting without agreeing. */
  validationMessage?: string;
  /** Primary submit button label (defaults to "Sign the contract"). */
  submitLabel?: string;
  /** Cancel button label (defaults to "Cancel"). */
  cancelLabel?: string;
  /** Show the ESC badge next to the close button. */
  showEscHint?: boolean;
  /** Initial agreed state for the toggle switch. */
  initialAgreed?: boolean;
  /** Initial validation error visibility (useful for previews). */
  initialShowError?: boolean;
  /** Optional initial strokes (normalized 0..1 coordinates) to pre-draw a signature. */
  initialStrokes?: SignaturePoint[][];
  /** Called when the user clicks "Save signature" with a PNG data URL. */
  onSaveSignature?: (dataUrl: string) => void;
  /** Called when the user clicks "Sign the contract" while agreed. */
  onSign?: (payload: { dataUrl: string; agreed: boolean }) => void;
  /** Called when clicking "Cancel" or the close button. */
  onCancel?: () => void;
  /** Called when clicking "Manage signatures". */
  onManageSignatures?: () => void;
  /** Optional class override on the outer container. */
  class?: string;
}

export function Signature(props: SignatureProps): JSX.Element {
  let canvasRef: HTMLCanvasElement | undefined;
  let isDrawing = false;
  let currentStroke: SignaturePoint[] = [];

  const [strokes, setStrokes] = createSignal<SignaturePoint[][]>(
    props.initialStrokes ? props.initialStrokes.map((s) => [...s]) : []
  );
  const [agreed, setAgreed] = createSignal(Boolean(props.initialAgreed));
  const [showError, setShowError] = createSignal(Boolean(props.initialShowError));
  const [savedToast, setSavedToast] = createSignal(false);

  const hasSignature = () => strokes().length > 0;

  const redrawCanvas = (strokeList: SignaturePoint[][]) => {
    const canvas = canvasRef;
    if (!canvas) return;
    const ctx = typeof canvas.getContext === "function" ? canvas.getContext("2d") : null;
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    ctx.clearRect(0, 0, width, height);

    if (strokeList.length === 0) return;

    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = Math.max(2, width / 260);
    ctx.strokeStyle =
      typeof window !== "undefined" &&
      document.documentElement.getAttribute("data-theme") === "dark"
        ? "#f4f4f5"
        : "#18181b";

    for (const stroke of strokeList) {
      if (stroke.length === 0) continue;
      ctx.beginPath();
      const first = stroke[0];
      ctx.moveTo(first.x * width, first.y * height);
      if (stroke.length === 1) {
        ctx.lineTo(first.x * width + 0.5, first.y * height + 0.5);
      } else {
        for (let i = 1; i < stroke.length; i++) {
          const pt = stroke[i];
          ctx.lineTo(pt.x * width, pt.y * height);
        }
      }
      ctx.stroke();
    }
  };

  onSettled(() => {
    if (canvasRef) {
      const rect = canvasRef.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        canvasRef.width = Math.round(rect.width * 2);
        canvasRef.height = Math.round(rect.height * 2);
      }
      redrawCanvas(strokes());
    }
  });

  createEffect(
    () => strokes(),
    (list) => {
      redrawCanvas(list);
    }
  );

  const getNormalizedPoint = (e: PointerEvent): SignaturePoint => {
    const canvas = canvasRef!;
    const rect = canvas.getBoundingClientRect();
    const w = rect.width || 1;
    const h = rect.height || 1;
    return {
      x: Math.min(1, Math.max(0, (e.clientX - rect.left) / w)),
      y: Math.min(1, Math.max(0, (e.clientY - rect.top) / h)),
    };
  };

  const handlePointerDown: JSX.EventHandler<HTMLCanvasElement, PointerEvent> = (e) => {
    if (!canvasRef) return;
    isDrawing = true;
    currentStroke = [getNormalizedPoint(e)];
    if (typeof canvasRef.setPointerCapture === "function") {
      try {
        canvasRef.setPointerCapture(e.pointerId);
      } catch {
        // Ignore in synthetic test environments
      }
    }
    redrawCanvas([...strokes(), currentStroke]);
  };

  const handlePointerMove: JSX.EventHandler<HTMLCanvasElement, PointerEvent> = (e) => {
    if (!isDrawing || !canvasRef) return;
    currentStroke.push(getNormalizedPoint(e));
    redrawCanvas([...strokes(), currentStroke]);
  };

  const finishStroke = () => {
    if (!isDrawing) return;
    isDrawing = false;
    if (currentStroke.length > 0) {
      const committed = [...currentStroke];
      currentStroke = [];
      setStrokes((prev) => [...prev, committed]);
      setSavedToast(false);
    }
  };

  const handleUndo = () => {
    setStrokes((prev) => prev.slice(0, -1));
    setSavedToast(false);
  };

  const handleClear = () => {
    setStrokes([]);
    setSavedToast(false);
  };

  const exportDataUrl = (): string => {
    if (!canvasRef || typeof canvasRef.toDataURL !== "function") return "";
    try {
      return canvasRef.toDataURL("image/png");
    } catch {
      return "";
    }
  };

  const handleSaveSignature = () => {
    const dataUrl = exportDataUrl();
    setSavedToast(true);
    props.onSaveSignature?.(dataUrl);
  };

  const handleToggleAgreed = () => {
    const next = !agreed();
    setAgreed(next);
    if (next) {
      setShowError(false);
    }
  };

  const handleSubmit = () => {
    if (!agreed()) {
      setShowError(true);
      return;
    }
    setShowError(false);
    props.onSign?.({
      dataUrl: exportDataUrl(),
      agreed: true,
    });
  };

  return (
    <div
      role="dialog"
      aria-label={props.title ?? "Sign the contract"}
      class={_CN(
        "w-full max-w-lg rounded-2xl border border-border bg-bg-surface p-5 text-text-primary shadow-sm",
        props.class
      )}
    >
      {/* Header */}
      <div class="flex items-center justify-between gap-3">
        <h2 class="text-base font-semibold tracking-tight text-text-primary">
          {props.title ?? "Sign the contract"}
        </h2>

        <div class="flex items-center gap-2">
          <Show when={props.showEscHint ?? true}>
            <kbd class="rounded-md border border-border bg-bg-base px-1.5 py-0.5 font-mono text-[10px] font-medium text-text-tertiary">
              ESC
            </kbd>
          </Show>
          <button
            type="button"
            aria-label="Close"
            onClick={() => props.onCancel?.()}
            class="inline-flex h-7 w-7 items-center justify-center rounded-lg text-text-tertiary hover:bg-bg-surface-2 hover:text-text-primary transition-colors cursor-pointer"
          >
            <LucideIcon name="X" size={16} />
          </button>
        </div>
      </div>

      {/* Signature Canvas Pad */}
      <div class="mt-4 rounded-xl border border-border-subtle bg-bg-base/60 overflow-hidden">
        <div class="relative h-44 w-full">
          <Show when={!hasSignature()}>
            <span
              aria-hidden="true"
              class="pointer-events-none absolute inset-0 flex items-center justify-center text-xs text-text-tertiary select-none"
            >
              Draw your signature here
            </span>
          </Show>
          <canvas
            ref={(el) => {
              canvasRef = el;
            }}
            width={640}
            height={280}
            aria-label="Signature canvas"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={finishStroke}
            onPointerCancel={finishStroke}
            class="h-full w-full touch-none cursor-crosshair block"
          />
        </div>

        {/* Pad Action Strip */}
        <div class="flex items-center justify-between px-3.5 py-2.5 text-xs text-text-secondary">
          <div class="flex items-center gap-2">
            <button
              type="button"
              disabled={!hasSignature()}
              onClick={handleUndo}
              class="inline-flex items-center gap-1.5 rounded-md px-2 py-1 hover:bg-bg-surface-2 hover:text-text-primary disabled:opacity-40 disabled:pointer-events-none transition-colors cursor-pointer"
            >
              <LucideIcon name="Undo2" size={13} />
              <span>Back</span>
            </button>

            <span class="h-3.5 w-px bg-border-subtle" aria-hidden="true" />

            <button
              type="button"
              disabled={!hasSignature()}
              onClick={handleClear}
              class="inline-flex items-center gap-1.5 rounded-md px-2 py-1 hover:bg-bg-surface-2 hover:text-text-primary disabled:opacity-40 disabled:pointer-events-none transition-colors cursor-pointer"
            >
              <LucideIcon name="Eraser" size={13} />
              <span>Clear</span>
            </button>
          </div>

          <button
            type="button"
            disabled={!hasSignature()}
            onClick={handleSaveSignature}
            class="inline-flex items-center gap-1 rounded-md px-2 py-1 font-medium text-text-secondary hover:bg-bg-surface-2 hover:text-text-primary disabled:opacity-40 disabled:pointer-events-none transition-colors cursor-pointer"
          >
            <Show when={savedToast()}>
              <LucideIcon name="Check" size={12} class="text-emerald-500" />
            </Show>
            <span>{savedToast() ? "Saved" : "Save signature"}</span>
          </button>
        </div>
      </div>

      {/* Subtitle */}
      <p class="mt-3.5 text-xs text-text-secondary">
        {props.description ??
          "This contract will be signed by and sent to the subsequent signee"}
      </p>

      {/* Agreement Switch & Validation Alert */}
      <div class="mt-3 rounded-xl border border-border bg-bg-surface overflow-hidden">
        <div class="flex items-start gap-3 p-3.5">
          <button
            type="button"
            role="switch"
            aria-checked={agreed() ? "true" : "false"}
            aria-label="Agree to contractual terms"
            onClick={handleToggleAgreed}
            class={[
              "relative mt-0.5 inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors cursor-pointer",
              agreed() ? "bg-text-primary" : "bg-bg-surface-3 border border-border",
            ]}
          >
            <span
              class={[
                "inline-block h-3.5 w-3.5 rounded-full bg-bg-base shadow-xs transition-transform",
                agreed() ? "translate-x-4.5" : "translate-x-0.5",
              ]}
            />
          </button>

          <span
            onClick={handleToggleAgreed}
            class="text-xs leading-relaxed text-text-primary cursor-pointer select-none"
          >
            {props.agreementText ??
              "By signing, I confirm that I have read and therefore agree to all contractual terms, which become legally binding"}
          </span>
        </div>

        <Show when={showError() && !agreed()}>
          <div
            role="alert"
            class="flex items-center gap-2 border-t border-red-500/15 bg-red-500/8 px-3.5 py-2.5 text-xs font-medium text-red-700 dark:text-red-400"
          >
            <LucideIcon name="OctagonAlert" size={14} class="shrink-0 text-red-600 dark:text-red-400" />
            <span>
              {props.validationMessage ??
                "Please confirm that you agree to all terms before signing"}
            </span>
          </div>
        </Show>
      </div>

      {/* Footer */}
      <div class="mt-5 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => props.onManageSignatures?.()}
          class="inline-flex items-center gap-1.5 text-xs font-medium text-text-secondary hover:text-text-primary transition-colors cursor-pointer"
        >
          <LucideIcon name="PenTool" size={13} />
          <span>Manage signatures</span>
        </button>

        <div class="flex items-center gap-2">
          <button
            type="button"
            onClick={() => props.onCancel?.()}
            class="inline-flex items-center justify-center rounded-xl border border-border bg-bg-base/70 px-3.5 py-2 text-xs font-medium text-text-primary hover:bg-bg-surface-2 transition-colors cursor-pointer"
          >
            {props.cancelLabel ?? "Cancel"}
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            class="inline-flex items-center justify-center rounded-xl bg-text-primary px-4 py-2 text-xs font-medium text-bg-base hover:opacity-90 transition-opacity cursor-pointer"
          >
            {props.submitLabel ?? "Sign the contract"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default Signature;

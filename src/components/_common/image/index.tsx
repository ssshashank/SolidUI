import { createEffect, createSignal, omit, onSettled, Show } from "solid-js";
import { isServer, Portal, type JSX } from "@solidjs/web";
import type { PrimitiveImageProps } from "../../../types/primitive";
import { _CN } from "../../../utils/cn";
import { attachMotionPress } from "../../../utils/motion";
import { firstHtml } from "../../../utils/firstHtml";

export type ImageAspectRatio = "auto" | "1/1" | "4/3" | "16/9" | "21/9" | "3/4";
export type ImageFit = "cover" | "contain" | "fill" | "none" | "scale-down";
export type ImageRadius = "none" | "sm" | "md" | "lg" | "xl" | "full";
export type ImageCaptionAlign = "left" | "center" | "right";

export interface ImageProps extends Omit<PrimitiveImageProps, "src" | "alt"> {
  src: string;
  alt: string;
  fallbackSrc?: string;
  fallback?: JSX.Element;
  caption?: JSX.Element;
  captionAlign?: ImageCaptionAlign;
  aspectRatio?: ImageAspectRatio;
  fit?: ImageFit;
  radius?: ImageRadius;
  zoomable?: boolean;
  showSkeleton?: boolean;
  overlay?: JSX.Element;
  figureClass?: string;
  frameClass?: string;
  captionClass?: string;
  onLoadStatusChange?: (status: "loading" | "loaded" | "error") => void;
}

const ASPECT_CLASSES: Record<ImageAspectRatio, string> = {
  auto: "",
  "1/1": "aspect-square",
  "4/3": "aspect-[4/3]",
  "16/9": "aspect-video",
  "21/9": "aspect-[21/9]",
  "3/4": "aspect-[3/4]",
};

const FIT_CLASSES: Record<ImageFit, string> = {
  cover: "object-cover",
  contain: "object-contain",
  fill: "object-fill",
  none: "object-none",
  "scale-down": "object-scale-down",
};

const RADIUS_CLASSES: Record<ImageRadius, string> = {
  none: "rounded-none",
  sm: "rounded-sm",
  md: "rounded-md",
  lg: "rounded-lg",
  xl: "rounded-xl",
  full: "rounded-full",
};

const CAPTION_ALIGN_CLASSES: Record<ImageCaptionAlign, string> = {
  left: "text-left",
  center: "text-center",
  right: "text-right",
};

export function ImageCaption(props: {
  children?: JSX.Element;
  align?: ImageCaptionAlign;
  class?: string;
}) {
  return (
    <figcaption
      class={_CN(
        "mt-2 text-xs leading-relaxed text-text-secondary",
        CAPTION_ALIGN_CLASSES[props.align ?? "left"],
        props.class
      )}
    >
      {props.children}
    </figcaption>
  );
}

export function Image(props: ImageProps) {
  const imgRest = omit(
    props,
    "src",
    "alt",
    "fallbackSrc",
    "fallback",
    "caption",
    "captionAlign",
    "aspectRatio",
    "fit",
    "radius",
    "zoomable",
    "showSkeleton",
    "overlay",
    "figureClass",
    "frameClass",
    "captionClass",
    "class",
    "onLoadStatusChange",
    "onLoad",
    "onError"
  );

  const [status, setStatus] = createSignal<"loading" | "loaded" | "error">(firstHtml() ? "loaded" : "loading");
  const [activeSrc, setActiveSrc] = createSignal(props.src);
  const [zoomed, setZoomed] = createSignal(false);

  let imgEl: HTMLImageElement | undefined;
  let frameEl: HTMLDivElement | undefined;

  const updateStatus = (next: "loading" | "loaded" | "error") => {
    setStatus(next);
    props.onLoadStatusChange?.(next);
  };

  // Sync activeSrc when props.src changes
  createEffect(
    () => props.src,
    (nextSrc) => {
      setActiveSrc(nextSrc);
      updateStatus("loading");
    }
  );

  // Check if already cached/complete on mount
  onSettled(() => {
    if (imgEl && imgEl.complete && imgEl.naturalWidth > 0) {
      updateStatus("loaded");
    }
  });

  // Escape key closes lightbox when zoomed
  createEffect(
    () => zoomed(),
    (isZoomed) => {
      if (!isZoomed || isServer || typeof document === "undefined") return;
      const onKeyDown = (e: KeyboardEvent) => {
        if (e.key === "Escape") setZoomed(false);
      };
      document.addEventListener("keydown", onKeyDown);
      return () => document.removeEventListener("keydown", onKeyDown);
    }
  );

  // Attach motion press only when zoomable
  createEffect(
    () => Boolean(props.zoomable && status() === "loaded" && frameEl),
    (canZoom) => {
      if (!canZoom || !frameEl) return;
      return attachMotionPress(frameEl);
    }
  );

  const radiusClass = () => RADIUS_CLASSES[props.radius ?? "lg"];

  return (
    <figure class={_CN("m-0 flex flex-col", props.figureClass)}>
      <div
        ref={frameEl}
        role={props.zoomable ? "button" : undefined}
        tabindex={props.zoomable ? 0 : undefined}
        aria-label={props.zoomable ? `Zoom ${props.alt}` : undefined}
        onClick={() => {
          if (props.zoomable && status() === "loaded") setZoomed(true);
        }}
        onKeyDown={(e) => {
          if (props.zoomable && status() === "loaded" && (e.key === "Enter" || e.key === " ")) {
            e.preventDefault();
            setZoomed(true);
          }
        }}
        class={_CN(
          "group relative overflow-hidden border border-border bg-bg-surface-2",
          ASPECT_CLASSES[props.aspectRatio ?? "auto"],
          radiusClass(),
          props.zoomable && status() === "loaded" ? "cursor-zoom-in" : "",
          props.frameClass
        )}
      >
        {/* Loading shimmer skeleton */}
        <Show when={(props.showSkeleton ?? true) && status() === "loading"}>
          <div class="skeleton-shimmer absolute inset-0 z-10" aria-hidden="true" />
        </Show>

        {/* Error fallback */}
        <Show
          when={status() !== "error"}
          fallback={
            <Show
              when={!props.fallback}
              fallback={props.fallback}
            >
              <div class="flex min-h-[120px] h-full w-full flex-col items-center justify-center gap-2 p-4 text-center text-text-tertiary">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <rect width="18" height="18" x="3" y="3" rx="2" ry="2" />
                  <circle cx="9" cy="9" r="2" />
                  <path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" />
                </svg>
                <span class="text-xs font-medium text-text-secondary">{props.alt || "Image unavailable"}</span>
              </div>
            </Show>
          }
        >
          <img
            ref={imgEl}
            src={activeSrc()}
            alt={props.alt}
            loading={props.loading ?? "lazy"}
            decoding={props.decoding ?? "async"}
            onLoad={(e) => {
              updateStatus("loaded");
              if (typeof props.onLoad === "function") {
                (props.onLoad as (ev: Event) => void)(e);
              }
            }}
            onError={(e) => {
              if (props.fallbackSrc && activeSrc() !== props.fallbackSrc) {
                setActiveSrc(props.fallbackSrc);
                return;
              }
              updateStatus("error");
              if (typeof props.onError === "function") {
                (props.onError as (ev: Event) => void)(e);
              }
            }}
            class={_CN(
              "block h-full w-full transition-[opacity,transform] duration-[280ms] ease-[var(--ease-out)]",
              FIT_CLASSES[props.fit ?? "cover"],
              status() === "loaded" ? "opacity-100 scale-100" : "opacity-0 scale-[1.01]",
              props.zoomable && status() === "loaded" ? "group-hover:scale-[1.02]" : "",
              props.class
            )}
            {...imgRest}
          />
        </Show>

        {/* Optional overlay slot */}
        <Show when={props.overlay}>
          <div class="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between p-2.5">
            {props.overlay}
          </div>
        </Show>

        {/* Zoom indicator badge */}
        <Show when={props.zoomable && status() === "loaded"}>
          <span
            aria-hidden="true"
            class="pointer-events-none absolute right-2.5 bottom-2.5 z-20 inline-flex h-6 w-6 items-center justify-center rounded-md border border-border bg-bg-surface/85 text-text-primary opacity-0 backdrop-blur-sm transition-opacity duration-[150ms] group-hover:opacity-100"
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.3-4.3" />
              <path d="M11 8v6" />
              <path d="M8 11h6" />
            </svg>
          </span>
        </Show>
      </div>

      <Show when={props.caption}>
        <ImageCaption align={props.captionAlign} class={props.captionClass}>
          {props.caption}
        </ImageCaption>
      </Show>

      {/* Lightbox Portal when zoomed */}
      <Show when={zoomed() && !isServer && typeof document !== "undefined"}>
        <Portal mount={document.body}>
          <div
            role="dialog"
            aria-modal="true"
            aria-label={props.alt}
            onClick={() => setZoomed(false)}
            class="fixed inset-0 z-[110] flex flex-col items-center justify-center gap-3 bg-black/80 p-6 backdrop-blur-sm"
          >
            <button
              type="button"
              aria-label="Close zoomed image"
              onClick={() => setZoomed(false)}
              class="absolute top-4 right-4 inline-flex h-8 w-8 items-center justify-center rounded-md border border-border bg-bg-surface text-text-primary hover:bg-bg-surface-2 cursor-pointer"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
                <path d="M18 6 6 18" />
                <path d="m6 6 12 12" />
              </svg>
            </button>
            <img
              src={activeSrc()}
              alt={props.alt}
              onClick={(e) => e.stopPropagation()}
              class="max-h-[82vh] max-w-[90vw] rounded-lg border border-border object-contain"
            />
            <Show when={props.caption}>
              <p class="max-w-xl text-center text-xs text-white/85">{props.caption}</p>
            </Show>
          </div>
        </Portal>
      </Show>
    </figure>
  );
}

export default Image;

import { createEffect, createSignal, For, onSettled, Show } from "solid-js";
import type { JSX } from "@solidjs/web/jsx-runtime";
import { _CN } from "../../../utils/cn";
import { motionPress } from "../../../utils/motion";
import { ChevronLeftIcon } from "../../_icons/chevronLeft";
import { ChevronRightIcon } from "../../_icons/chevronRight";

export interface CarouselProps {
  /** Array of slide JSX elements to render inside the carousel track. */
  slides: JSX.Element[];
  /** Initial active slide index (default 0). */
  defaultIndex?: number;
  /** Wrap around from last slide to first and vice versa (default true). */
  loop?: boolean;
  /** Automatically advance slides on an interval (default false). */
  autoPlay?: boolean;
  /** Interval in ms when autoPlay is enabled (default 3500). */
  intervalMs?: number;
  /** Show previous/next navigation buttons (default true). */
  showArrows?: boolean;
  /** Show pagination dot indicators (default true). */
  showDots?: boolean;
  /** Callback fired whenever the active slide index changes. */
  onSlideChange?: (index: number) => void;
  style?: string;
}

/**
 * Accessible slide carousel with smooth horizontal track transitions, keyboard navigation,
 * optional autoplay, prev/next arrows, and clickable pagination dots.
 */
export function Carousel(props: CarouselProps) {
  const [index, setIndex] = createSignal(props.defaultIndex ?? 0);
  const [paused, setPaused] = createSignal(false);

  const count = () => props.slides.length;
  const shouldLoop = () => props.loop ?? true;

  const goTo = (nextIdx: number) => {
    const total = count();
    if (total === 0) return;
    let target = nextIdx;
    if (shouldLoop()) {
      target = ((nextIdx % total) + total) % total;
    } else {
      target = Math.max(0, Math.min(total - 1, nextIdx));
    }
    setIndex(target);
    props.onSlideChange?.(target);
  };

  const prev = () => goTo(index() - 1);
  const next = () => goTo(index() + 1);

  createEffect(
    () => [props.autoPlay, props.intervalMs, paused(), count()] as const,
    ([autoPlay, intervalMs, isPaused, total]) => {
      if (!autoPlay || isPaused || total <= 1) return;
      const id = setInterval(() => {
        goTo(index() + 1);
      }, intervalMs ?? 3500);
      return () => clearInterval(id);
    }
  );

  let rootEl: HTMLDivElement | undefined;
  onSettled(() => {
    if (!rootEl) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        prev();
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        next();
      }
    };
    rootEl.addEventListener("keydown", onKeyDown);
    return () => rootEl?.removeEventListener("keydown", onKeyDown);
  });

  return (
    <div
      ref={rootEl}
      tabindex={0}
      role="region"
      aria-roledescription="carousel"
      aria-label="Carousel"
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      class={_CN(
        "relative overflow-hidden rounded-xl border border-border bg-bg-surface outline-none focus-visible:border-primary-500",
        props.style
      )}
    >
      <div
        class="flex transition-transform duration-[320ms] ease-[var(--ease-out)]"
        style={{ transform: `translate3d(-${index() * 100}%, 0, 0)` }}
      >
        <For each={props.slides}>
          {(slide, idx) => (
            <div
              role="group"
              aria-roledescription="slide"
              aria-label={`Slide ${idx() + 1} of ${count()}`}
              class="w-full shrink-0"
            >
              {slide}
            </div>
          )}
        </For>
      </div>

      <Show when={(props.showArrows ?? true) && count() > 1}>
        <button
          type="button"
          ref={motionPress()}
          onClick={prev}
          disabled={!shouldLoop() && index() === 0}
          aria-label="Previous slide"
          class="absolute top-1/2 left-2.5 z-10 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-border-strong bg-bg-surface/90 text-text-primary backdrop-blur-sm transition-colors hover:bg-bg-surface-2 disabled:opacity-35 cursor-pointer"
        >
          <ChevronLeftIcon size={15} />
        </button>
        <button
          type="button"
          ref={motionPress()}
          onClick={next}
          disabled={!shouldLoop() && index() === count() - 1}
          aria-label="Next slide"
          class="absolute top-1/2 right-2.5 z-10 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-border-strong bg-bg-surface/90 text-text-primary backdrop-blur-sm transition-colors hover:bg-bg-surface-2 disabled:opacity-35 cursor-pointer"
        >
          <ChevronRightIcon size={15} />
        </button>
      </Show>

      <Show when={(props.showDots ?? true) && count() > 1}>
        <div class="flex items-center justify-center gap-1.5 border-t border-border-subtle bg-bg-surface-2/50 py-2.5">
          <For each={props.slides}>
            {(_, idx) => {
              const active = () => index() === idx();
              return (
                <button
                  type="button"
                  onClick={() => goTo(idx())}
                  aria-label={`Go to slide ${idx() + 1}`}
                  aria-current={active() ? "true" : undefined}
                  class={[
                    "h-1.5 rounded-full transition-all duration-[200ms] cursor-pointer",
                    active()
                      ? "w-5 bg-primary-500"
                      : "w-1.5 bg-text-disabled hover:bg-text-tertiary",
                  ]}
                />
              );
            }}
          </For>
        </div>
      </Show>
    </div>
  );
}

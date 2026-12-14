import { createEffect, createMemo, createSignal, ParentComponent, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import { _CN } from "../../../utils/cn";
import { ChevronLeftIcon } from "../../_icons/chevronLeft";
import { ChevronRightIcon } from "../../_icons/chevronRight";
import { Button } from "../button";
import {
  HorizontalSliderContext,
  HorizontalSliderLayout,
  HorizontalSliderVariant,
  useHorizontalSlider,
} from "./context";

type HorizontalSliderRootProps = {
  children?: JSX.Element;
  variant?: HorizontalSliderVariant;
  layout?: HorizontalSliderLayout;
  itemCount?: number;
  itemsPerView?: number;
  itemWidth?: number;
  gap?: number;
  scrollStep?: number;
  hideScrollbar?: boolean;
  showNavigation?: "auto" | "always" | "never";
  class?: string;
  previousButtonAriaLabel?: string;
  nextButtonAriaLabel?: string;
  previousButtonClass?: string;
  nextButtonClass?: string;
};

const DEFAULT_SCROLL_STEP = 180;

const HorizontalSliderRoot: ParentComponent<HorizontalSliderRootProps> = (props) => {
  const variant = () => props.variant ?? "slide";
  const layout = () => props.layout ?? "overlay";
  const itemsPerView = () => props.itemsPerView ?? 1;
  const itemWidth = () => props.itemWidth ?? 300;
  const gap = () => props.gap ?? 12;
  const scrollStep = () => props.scrollStep ?? DEFAULT_SCROLL_STEP;
  const hideScrollbar = () => props.hideScrollbar ?? true;
  const showNavigation = () => props.showNavigation ?? "auto";
  const itemCount = () => props.itemCount ?? 0;

  const [activeSlideIndex, setActiveSlideIndex] = createSignal(0);
  const [canScrollPrevious, setCanScrollPrevious] = createSignal(false);
  const [canScrollNext, setCanScrollNext] = createSignal(false);
  const [hasScrollOverflow, setHasScrollOverflow] = createSignal(false);
  const [viewportWidth, setViewportWidth] = createSignal(0);

  let viewportElement: HTMLElement | undefined;
  let trackElement: HTMLElement | undefined;
  let measureRafId: number | undefined;
  let overflowRafId: number | undefined;

  const slideStride = createMemo(() => itemWidth() + gap());

  const resolvedItemsPerView = createMemo(() => {
    if (variant() !== "slide") return itemsPerView();
    const count = itemCount();
    if (count <= 0) return 1;

    const width = viewportWidth();
    if (width <= 0) return Math.min(itemsPerView(), count);

    const fit = Math.max(1, Math.floor((width + gap()) / slideStride()));
    return Math.max(1, Math.min(fit, itemsPerView(), count));
  });

  const trackTransformStyle = createMemo(() => {
    if (variant() !== "slide") return undefined;
    return `translateX(-${activeSlideIndex() * slideStride()}px)`;
  });

  const updateScrollOverflowState = () => {
    const viewport = viewportElement;
    if (!viewport || variant() !== "scroll") {
      setHasScrollOverflow(false);
      setCanScrollPrevious(false);
      setCanScrollNext(false);
      return;
    }

    const hasOverflow = viewport.scrollWidth > viewport.clientWidth + 1;
    setHasScrollOverflow(hasOverflow);
    setCanScrollPrevious(viewport.scrollLeft > 0);
    setCanScrollNext(viewport.scrollLeft + viewport.clientWidth < viewport.scrollWidth - 1);
  };

  const updateSlideNavigationState = () => {
    if (variant() !== "slide") return;
    setCanScrollPrevious(activeSlideIndex() > 0);
    setCanScrollNext(activeSlideIndex() + resolvedItemsPerView() < itemCount());
  };

  const measureViewportWidth = () => {
    if (!viewportElement) return;
    setViewportWidth(viewportElement.clientWidth);
    updateSlideNavigationState();
  };

  const scheduleMeasureViewportWidth = () => {
    if (measureRafId !== undefined) return;
    measureRafId = requestAnimationFrame(() => {
      measureRafId = undefined;
      measureViewportWidth();
    });
  };

  const scheduleScrollOverflowUpdate = () => {
    if (overflowRafId !== undefined) return;
    overflowRafId = requestAnimationFrame(() => {
      overflowRafId = undefined;
      updateScrollOverflowState();
    });
  };

  const scrollPrevious = () => {
    if (variant() === "slide") {
      setActiveSlideIndex((currentIndex) =>
        Math.max(0, currentIndex - resolvedItemsPerView())
      );
      return;
    }

    viewportElement?.scrollBy({ left: -scrollStep(), behavior: "smooth" });
    scheduleScrollOverflowUpdate();
  };

  const scrollNext = () => {
    if (variant() === "slide") {
      const perView = resolvedItemsPerView();
      setActiveSlideIndex((currentIndex) =>
        Math.min(currentIndex + perView, Math.max(0, itemCount() - perView))
      );
      return;
    }

    viewportElement?.scrollBy({ left: scrollStep(), behavior: "smooth" });
    scheduleScrollOverflowUpdate();
  };

  const shouldShowPreviousButton = createMemo(() => {
    if (showNavigation() === "never") return false;
    if (showNavigation() === "always") return true;
    return variant() === "slide" ? canScrollPrevious() : hasScrollOverflow() && canScrollPrevious();
  });

  const shouldShowNextButton = createMemo(() => {
    if (showNavigation() === "never") return false;
    if (showNavigation() === "always") return true;
    return variant() === "slide" ? canScrollNext() : hasScrollOverflow() && canScrollNext();
  });

  createEffect(
    () => [variant(), itemCount(), itemsPerView(), resolvedItemsPerView(), activeSlideIndex()],
    () => updateSlideNavigationState()
  );

  createEffect(
    () => ({
      isSlide: variant() === "slide",
      maxIndex: Math.max(0, itemCount() - resolvedItemsPerView()),
      index: activeSlideIndex(),
    }),
    ({ isSlide, maxIndex, index }) => {
      if (isSlide && index > maxIndex) setActiveSlideIndex(maxIndex);
    }
  );

  createEffect(
    () => variant(),
    (v) => {
      if (v !== "slide" || !viewportElement) return;

      scheduleMeasureViewportWidth();

      const resizeObserver = new ResizeObserver(() => scheduleMeasureViewportWidth());
      resizeObserver.observe(viewportElement);
      if (trackElement) resizeObserver.observe(trackElement);

      window.addEventListener("resize", scheduleMeasureViewportWidth);

      return () => {
        if (measureRafId !== undefined) {
          cancelAnimationFrame(measureRafId);
          measureRafId = undefined;
        }
        resizeObserver.disconnect();
        window.removeEventListener("resize", scheduleMeasureViewportWidth);
      };
    }
  );

  createEffect(
    () => variant(),
    (v) => {
      if (v !== "scroll" || !viewportElement) return;
      const viewport = viewportElement;

      scheduleScrollOverflowUpdate();

      const resizeObserver = new ResizeObserver(() => scheduleScrollOverflowUpdate());
      resizeObserver.observe(viewport);
      if (trackElement) resizeObserver.observe(trackElement);

      const handleScroll = () => scheduleScrollOverflowUpdate();
      viewport.addEventListener("scroll", handleScroll, { passive: true });
      window.addEventListener("resize", handleScroll);

      return () => {
        if (overflowRafId !== undefined) {
          cancelAnimationFrame(overflowRafId);
          overflowRafId = undefined;
        }
        resizeObserver.disconnect();
        viewport.removeEventListener("scroll", handleScroll);
        window.removeEventListener("resize", handleScroll);
      };
    }
  );

  const defaultOverlayButtonClass =
    "absolute top-1/2 z-40 -translate-y-1/2 pointer-events-auto rounded-full border border-border-strong bg-bg-surface/95 p-1.5 text-text-primary hover:bg-bg-surface-2";
  const defaultInlineButtonClass =
    "flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-border bg-bg-surface text-text-secondary transition hover:bg-bg-surface-2 hover:text-text-primary cursor-pointer";

  return (
    <HorizontalSliderContext
      value={{
        variant,
        layout,
        canScrollPrevious,
        canScrollNext,
        scrollPrevious,
        scrollNext,
        trackTransformStyle,
        registerViewportElement: (element: HTMLElement | undefined) => {
          viewportElement = element;
          if (element) {
            scheduleMeasureViewportWidth();
            scheduleScrollOverflowUpdate();
          }
        },
        registerTrackElement: (element: HTMLElement | undefined) => {
          trackElement = element;
          if (element) scheduleScrollOverflowUpdate();
        },
        hideScrollbar,
      }}
    >
      <div
        class={_CN(
          layout() === "inline" ? "flex w-full min-w-0 items-center gap-1.5" : "relative w-full min-w-0",
          props.class
        )}
      >
        <Show when={shouldShowPreviousButton()}>
          <HorizontalSliderPreviousButton
            ariaLabel={props.previousButtonAriaLabel ?? "Scroll left"}
            class={_CN(
              layout() === "overlay" ? `${defaultOverlayButtonClass} left-2` : defaultInlineButtonClass,
              props.previousButtonClass
            )}
          />
        </Show>

        {props.children}

        <Show when={shouldShowNextButton()}>
          <HorizontalSliderNextButton
            ariaLabel={props.nextButtonAriaLabel ?? "Scroll right"}
            class={_CN(
              layout() === "overlay" ? `${defaultOverlayButtonClass} right-2` : defaultInlineButtonClass,
              props.nextButtonClass
            )}
          />
        </Show>
      </div>
    </HorizontalSliderContext>
  );
};

type HorizontalSliderViewportProps = {
  children?: JSX.Element;
  class?: string;
  style?: string;
  ariaLabel?: string;
};

const HorizontalSliderViewport: ParentComponent<HorizontalSliderViewportProps> = (props) => {
  const context = useHorizontalSlider();

  const onViewportKeyDown = (event: KeyboardEvent) => {
    if (context.variant() !== "scroll") return;
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      context.scrollPrevious();
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      context.scrollNext();
    }
  };

  return (
    <div
      ref={context.registerViewportElement}
      role="region"
      aria-label={props.ariaLabel}
      tabindex={context.variant() === "scroll" ? 0 : undefined}
      class={_CN(
        context.variant() === "slide"
          ? "w-full min-w-0 overflow-hidden"
          : "min-w-0 flex-1 overflow-x-auto outline-none",
        context.variant() === "scroll" &&
          context.hideScrollbar() &&
          "[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden",
        props.class
      )}
      style={props.style}
      onKeyDown={onViewportKeyDown}
    >
      {props.children}
    </div>
  );
};

type HorizontalSliderTrackProps = {
  children?: JSX.Element;
  class?: string;
  style?: JSX.CSSProperties;
};

const HorizontalSliderTrack: ParentComponent<HorizontalSliderTrackProps> = (props) => {
  const context = useHorizontalSlider();

  const trackStyle = createMemo((): JSX.CSSProperties => ({
    ...props.style,
    ...(context.trackTransformStyle() ? { transform: context.trackTransformStyle() } : {}),
  }));

  return (
    <div
      ref={context.registerTrackElement}
      class={_CN("flex transition-transform duration-300 ease-[var(--ease-out)]", props.class)}
      style={trackStyle()}
    >
      {props.children}
    </div>
  );
};

type HorizontalSliderNavButtonProps = {
  ariaLabel: string;
  class?: string;
};

const HorizontalSliderPreviousButton = (props: HorizontalSliderNavButtonProps) => {
  const context = useHorizontalSlider();

  return (
    <Show
      when={context.layout() === "inline"}
      fallback={
        <Button variant="secondary" size="icon" class={props.class} aria-label={props.ariaLabel} onClick={context.scrollPrevious}>
          <ChevronLeftIcon size={15} />
        </Button>
      }
    >
      <button type="button" class={props.class} aria-label={props.ariaLabel} onClick={context.scrollPrevious}>
        <ChevronLeftIcon size={16} />
      </button>
    </Show>
  );
};

const HorizontalSliderNextButton = (props: HorizontalSliderNavButtonProps) => {
  const context = useHorizontalSlider();

  return (
    <Show
      when={context.layout() === "inline"}
      fallback={
        <Button variant="secondary" size="icon" class={props.class} aria-label={props.ariaLabel} onClick={context.scrollNext}>
          <ChevronRightIcon size={15} />
        </Button>
      }
    >
      <button type="button" class={props.class} aria-label={props.ariaLabel} onClick={context.scrollNext}>
        <ChevronRightIcon size={16} />
      </button>
    </Show>
  );
};

const HorizontalSlider = {
  Root: HorizontalSliderRoot,
  Viewport: HorizontalSliderViewport,
  Track: HorizontalSliderTrack,
  Previous: HorizontalSliderPreviousButton,
  Next: HorizontalSliderNextButton,
};

export { HorizontalSlider };
export type { HorizontalSliderRootProps };

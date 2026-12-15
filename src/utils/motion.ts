import { animate, hover, initPrefersReducedMotion, prefersReducedMotion, press } from "motion";
import { onSettled } from "solid-js";

const EASE_OUT: [number, number, number, number] = [0.23, 1, 0.32, 1];

let reducedMotionInitialized = false;

function isReducedMotion(): boolean {
  if (typeof window === "undefined") return true;
  if (!reducedMotionInitialized) {
    initPrefersReducedMotion();
    reducedMotionInitialized = true;
  }
  return Boolean(
    prefersReducedMotion.current ||
      (typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches)
  );
}

/**
 * Attaches Motion pointer-press feedback (scale 0.94 -> spring back to 1)
 * with tap-safe pulse on quick clicks, returning a cleanup callback.
 */
export function attachMotionPress(el: Element, isEnabled: () => boolean = () => true): () => void {
  if (typeof window === "undefined") return () => {};
  let activeControls: ReturnType<typeof animate> | undefined;

  const stopPress = press(el, (target) => {
    if (!isEnabled() || isReducedMotion()) return;
    const pressedAt = performance.now();
    activeControls?.stop();
    activeControls = animate(target, { scale: 0.94 }, { duration: 0.08, ease: EASE_OUT });

    return () => {
      const elapsed = performance.now() - pressedAt;
      activeControls?.stop();
      // Quick clicks/taps release before the down-stroke finishes; pulse from 0.95 -> 1 so press stays legible.
      activeControls =
        elapsed < 85
          ? animate(target, { scale: [0.95, 1] }, { type: "spring", duration: 0.28, bounce: 0.25 })
          : animate(target, { scale: 1 }, { type: "spring", duration: 0.26, bounce: 0.2 });
    };
  });

  return () => {
    activeControls?.stop();
    stopPress();
  };
}

/**
 * Solid ref directive factory for tactile pointer-press feedback via Motion.
 */
export function motionPress(isEnabled: () => boolean = () => true) {
  let el: Element | undefined;
  onSettled(() => {
    if (!el) return;
    return attachMotionPress(el, isEnabled);
  });
  return (node: Element) => {
    el = node;
  };
}

/**
 * Solid ref directive factory for crisp icon/badge entrance pop via Motion.
 */
export function motionPop() {
  let el: Element | undefined;
  onSettled(() => {
    if (!el || typeof window === "undefined") return;
    let cancelled = false;
    let controls: ReturnType<typeof animate> | undefined;
    const rafId = requestAnimationFrame(() => {
      if (cancelled || !el) return;
      controls = isReducedMotion()
        ? animate(el, { opacity: [0, 1] }, { duration: 0.1, ease: EASE_OUT })
        : animate(el, { opacity: [0, 1], scale: [0.8, 1] }, { type: "spring", duration: 0.26, bounce: 0.25 });
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      controls?.stop();
    };
  });
  return (node: Element) => {
    el = node;
  };
}

/**
 * Solid ref directive factory for subtle upward entrance on mounted surfaces.
 */
export function motionEnter() {
  let el: Element | undefined;
  onSettled(() => {
    if (!el || typeof window === "undefined") return;
    let cancelled = false;
    let controls: ReturnType<typeof animate> | undefined;
    const rafId = requestAnimationFrame(() => {
      if (cancelled || !el) return;
      controls = isReducedMotion()
        ? animate(el, { opacity: [0, 1] }, { duration: 0.12, ease: EASE_OUT })
        : animate(el, { opacity: [0, 1], y: [8, 0] }, { duration: 0.22, ease: EASE_OUT });
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      controls?.stop();
    };
  });
  return (node: Element) => {
    el = node;
  };
}

/**
 * Solid ref directive factory for pointer-gated card hover lift (ignores touch emulation).
 */
export function motionHoverLift() {
  let el: Element | undefined;
  onSettled(() => {
    if (!el || typeof window === "undefined") return;
    return hover(el, (target) => {
      if (isReducedMotion()) return;
      animate(target, { y: -2 }, { duration: 0.16, ease: EASE_OUT });
      return () => {
        animate(target, { y: 0 }, { duration: 0.16, ease: EASE_OUT });
      };
    });
  });
  return (node: Element) => {
    el = node;
  };
}

/**
 * Solid ref directive factory for pointer-gated horizontal hover nudge (ignores touch emulation).
 */
export function motionNudge() {
  let el: Element | undefined;
  onSettled(() => {
    if (!el || typeof window === "undefined") return;
    return hover(el, (target) => {
      if (isReducedMotion()) return;
      animate(target, { x: 4 }, { duration: 0.15, ease: EASE_OUT });
      return () => {
        animate(target, { x: 0 }, { duration: 0.15, ease: EASE_OUT });
      };
    });
  });
  return (node: Element) => {
    el = node;
  };
}

/**
 * Combines horizontal hover nudge with subtle pointer-press feedback for sidebar nav items.
 */
export function motionNavItem() {
  let el: Element | undefined;
  onSettled(() => {
    if (!el || typeof window === "undefined") return;
    const stopHover = hover(el, (target) => {
      if (isReducedMotion()) return;
      animate(target, { x: 3 }, { duration: 0.15, ease: EASE_OUT });
      return () => {
        animate(target, { x: 0 }, { duration: 0.15, ease: EASE_OUT });
      };
    });
    const stopPress = attachMotionPress(el);
    return () => {
      stopHover();
      stopPress();
    };
  });
  return (node: Element) => {
    el = node;
  };
}

/**
 * Syncs an accordion chevron rotation with its parent `<details>` open state via Motion.
 */
export function attachMotionChevron(detailsEl: HTMLDetailsElement, chevronEl: Element): () => void {
  if (typeof window === "undefined") return () => {};

  let activeControls = animate(chevronEl, { rotate: detailsEl.open ? 180 : 0 }, { duration: 0 });

  const onToggle = () => {
    activeControls.stop();
    activeControls = animate(
      chevronEl,
      { rotate: detailsEl.open ? 180 : 0 },
      isReducedMotion() ? { duration: 0 } : { duration: 0.18, ease: EASE_OUT }
    );
  };

  detailsEl.addEventListener("toggle", onToggle);
  return () => {
    detailsEl.removeEventListener("toggle", onToggle);
    activeControls.stop();
  };
}

/**
 * Interruptible height, opacity, and chevron microanimation for native `<details>` accordions.
 */
export function attachMotionAccordion(
  detailsEl: HTMLDetailsElement,
  summaryEl: HTMLElement,
  contentEl: HTMLElement,
  chevronEl: Element
): () => void {
  if (typeof window === "undefined") return () => {};

  let chevronControls: ReturnType<typeof animate> | undefined;
  let contentControls: ReturnType<typeof animate> | undefined;
  let closingRunId = 0;

  if (detailsEl.open && chevronEl instanceof SVGElement) {
    chevronEl.style.transform = "rotate(180deg)";
  }

  const rotateChevron = (open: boolean) => {
    chevronControls?.stop();
    chevronControls = animate(
      chevronEl,
      { rotate: open ? 180 : 0 },
      isReducedMotion() ? { duration: 0 } : { type: "spring", duration: 0.28, bounce: 0.2 }
    );
  };

  const resetContentStyles = () => {
    contentEl.style.height = "";
    contentEl.style.opacity = "";
    contentEl.style.transform = "";
    contentEl.style.willChange = "";
    contentEl.style.contain = "";
  };

  const onSummaryClick = (event: MouseEvent) => {
    if (isReducedMotion()) return;

    if (detailsEl.open) {
      event.preventDefault();
      const runId = ++closingRunId;
      contentControls?.stop();
      rotateChevron(false);

      const currentHeight = contentEl.getBoundingClientRect().height || contentEl.scrollHeight;
      contentEl.style.willChange = "height, opacity";
      contentEl.style.contain = "layout style";
      contentEl.style.height = `${currentHeight}px`;
      contentControls = animate(
        contentEl,
        { height: "0px", opacity: 0 },
        { duration: 0.18, ease: EASE_OUT }
      );
      void contentControls.finished.then(() => {
        if (runId !== closingRunId) return;
        detailsEl.open = false;
        resetContentStyles();
      });
    } else {
      closingRunId++;
    }
  };

  const onToggle = () => {
    closingRunId++;
    rotateChevron(detailsEl.open);
    contentControls?.stop();

    if (!detailsEl.open) {
      resetContentStyles();
      return;
    }

    if (isReducedMotion()) {
      resetContentStyles();
      return;
    }

    const targetHeight = contentEl.scrollHeight;
    contentEl.style.willChange = "height, opacity";
    contentEl.style.contain = "layout style";
    contentControls = animate(
      contentEl,
      { height: ["0px", `${targetHeight}px`], opacity: [0, 1] },
      { duration: 0.22, ease: EASE_OUT }
    );
    void contentControls.finished.then(() => {
      if (detailsEl.open) resetContentStyles();
    });
  };

  const stopPress = attachMotionPress(chevronEl);
  summaryEl.addEventListener("click", onSummaryClick);
  detailsEl.addEventListener("toggle", onToggle);

  return () => {
    closingRunId++;
    summaryEl.removeEventListener("click", onSummaryClick);
    detailsEl.removeEventListener("toggle", onToggle);
    chevronControls?.stop();
    contentControls?.stop();
    stopPress();
  };
}

/**
 * GPU-composited backdrop fade via Motion.
 */
export function animateMotionBackdrop(el: Element, opened: boolean) {
  const reduced = isReducedMotion();
  return animate(
    el,
    { opacity: opened ? [0, 1] : [1, 0] },
    { duration: reduced ? 0.08 : opened ? 0.2 : 0.16, ease: EASE_OUT }
  );
}

/**
 * GPU-composited spring slide-up/down for bottom sheets and floating bottom bars.
 */
export function animateMotionSheet(el: Element, opened: boolean, distance = 28) {
  if (isReducedMotion()) {
    return animate(el, { opacity: opened ? [0, 1] : [1, 0] }, { duration: 0.1, ease: EASE_OUT });
  }
  if (el instanceof HTMLElement) el.style.willChange = "transform, opacity";
  const controls = opened
    ? animate(
        el,
        { opacity: [0, 1], y: [distance, 0] },
        { type: "spring", duration: 0.3, bounce: 0.12 }
      )
    : animate(
        el,
        { opacity: [1, 0], y: [0, distance] },
        { duration: 0.16, ease: EASE_OUT }
      );
  void controls.finished.then(() => {
    if (el instanceof HTMLElement) el.style.willChange = "";
  });
  return controls;
}

/**
 * GPU-composited spring scale/fade for centered modal dialogs.
 */
export function animateMotionModal(el: Element, opened: boolean) {
  if (isReducedMotion()) {
    return animate(el, { opacity: opened ? [0, 1] : [1, 0] }, { duration: 0.1, ease: EASE_OUT });
  }
  if (el instanceof HTMLElement) el.style.willChange = "transform, opacity";
  const controls = opened
    ? animate(
        el,
        { opacity: [0, 1], scale: [0.97, 1], y: [6, 0] },
        { type: "spring", duration: 0.24, bounce: 0.1 }
      )
    : animate(
        el,
        { opacity: [1, 0], scale: [1, 0.97], y: [0, 4] },
        { duration: 0.14, ease: EASE_OUT }
      );
  void controls.finished.then(() => {
    if (el instanceof HTMLElement) el.style.willChange = "";
  });
  return controls;
}

/**
 * Crisp Motion micro-animation for portaled Popover and Dropdown menus.
 */
export function animateMotionPopover(el: Element, opened: boolean) {
  if (isReducedMotion()) {
    return animate(el, { opacity: opened ? [0, 1] : [1, 0] }, { duration: 0.08, ease: EASE_OUT });
  }
  if (el instanceof HTMLElement) el.style.willChange = "transform, opacity";
  const controls = opened
    ? animate(
        el,
        { opacity: [0, 1], scale: [0.97, 1], y: [-3, 0] },
        { duration: 0.15, ease: EASE_OUT }
      )
    : animate(
        el,
        { opacity: [1, 0], scale: [1, 0.97], y: [0, -3] },
        { duration: 0.11, ease: EASE_OUT }
      );
  void controls.finished.then(() => {
    if (el instanceof HTMLElement) el.style.willChange = "";
  });
  return controls;
}

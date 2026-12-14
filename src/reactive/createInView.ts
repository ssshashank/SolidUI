import { createSignal, onSettled, type Accessor } from "solid-js";

export interface CreateInViewResult {
  ref: (el: Element) => void;
  inView: Accessor<boolean>;
  entry: Accessor<IntersectionObserverEntry | null>;
}

/**
 * Tracks whether a DOM element is visible in the viewport using `IntersectionObserver`.
 */
export function createInView(options?: IntersectionObserverInit): CreateInViewResult {
  const [inView, setInView] = createSignal(false);
  const [entry, setEntry] = createSignal<IntersectionObserverEntry | null>(null);
  let targetEl: Element | undefined;

  onSettled(() => {
    if (!targetEl || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver((entries) => {
      const first = entries[0];
      if (!first) return;
      setEntry(first);
      setInView(first.isIntersecting);
    }, options);
    observer.observe(targetEl);
    return () => observer.disconnect();
  });

  return {
    ref: (el: Element) => {
      targetEl = el;
    },
    inView,
    entry,
  };
}

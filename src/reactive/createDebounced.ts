import { createEffect, createSignal, type Accessor } from "solid-js";

/**
 * Returns a debounced accessor that updates `delayMs` after `source()` stops changing.
 */
export function createDebounced<T>(
  source: Accessor<T>,
  delayMs = 250
): Accessor<T> {
  const [debounced, setDebounced] = createSignal<T>(source() as Exclude<T, Function>);

  createEffect(
    () => source(),
    (next) => {
      const timer = setTimeout(() => {
        setDebounced(() => next);
      }, delayMs);
      return () => clearTimeout(timer);
    },
    { defer: true }
  );

  return debounced;
}

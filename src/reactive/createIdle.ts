import { createSignal, onSettled, type Accessor } from "solid-js";

export interface CreateIdleResult {
  isIdle: Accessor<boolean>;
  lastActiveAt: Accessor<number>;
  reset: () => void;
}

/**
 * Tracks user interaction (`pointermove`, `keydown`, `scroll`, `touchstart`)
 * and flips `isIdle()` to `true` after `timeoutMs` of inactivity.
 */
export function createIdle(timeoutMs = 5000): CreateIdleResult {
  const [isIdle, setIsIdle] = createSignal(false);
  const [lastActiveAt, setLastActiveAt] = createSignal(Date.now());

  let timer: ReturnType<typeof setTimeout> | undefined;

  const scheduleIdle = () => {
    if (timer) clearTimeout(timer);
    setIsIdle(false);
    setLastActiveAt(Date.now());
    timer = setTimeout(() => setIsIdle(true), timeoutMs);
  };

  onSettled(() => {
    if (typeof window === "undefined") return;
    const events = ["pointermove", "keydown", "scroll", "touchstart"] as const;
    scheduleIdle();

    for (const ev of events) {
      window.addEventListener(ev, scheduleIdle, { passive: true });
    }

    return () => {
      if (timer) clearTimeout(timer);
      for (const ev of events) {
        window.removeEventListener(ev, scheduleIdle);
      }
    };
  });

  return {
    isIdle,
    lastActiveAt,
    reset: scheduleIdle,
  };
}

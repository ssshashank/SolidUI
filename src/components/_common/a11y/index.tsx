import { createSignal, For, omit, onCleanup, onSettled, type ParentComponent } from "solid-js";
import type { JSX } from "@solidjs/web/jsx-runtime";
import type { PrimitiveSpanProps } from "../../../types/primitive";
import { _CN } from "../../../utils/cn";

interface VisuallyHiddenProps extends PrimitiveSpanProps {
  children?: JSX.Element;
  class?: string;
}

/**
 * Renders content that's read by screen readers but removed from the visual
 * layout (clip-rect pattern) — use for icon-only button labels, extra table
 * context, or any text sighted users don't need but assistive tech does.
 */
export function VisuallyHidden(props: VisuallyHiddenProps) {
  const rest = omit(props, "children", "class");
  return (
    <span
      class={_CN(
        "absolute h-px w-px overflow-hidden whitespace-nowrap border-0 p-0",
        "[clip:rect(0,0,0,0)] [clip-path:inset(50%)]",
        props.class
      )}
      {...rest}>
      {props.children}
    </span>
  );
}

interface SkipLinkProps extends Omit<JSX.AnchorHTMLAttributes<HTMLAnchorElement>, "href" | "children"> {
  /** id (without `#`) of the main content landmark to jump focus to. */
  target: string;
  children?: JSX.Element;
  class?: string;
}

/**
 * First focusable element on the page for keyboard-only users: hidden until
 * focused (Tab from the address bar), then jumps straight to `#target`,
 * skipping repeated nav/header markup. Place it as the first child of `<body>`.
 */
export function SkipLink(props: SkipLinkProps) {
  const rest = omit(props, "target", "children", "class");
  return (
    <a
      href={`#${props.target}`}
      class={_CN(
        "fixed top-2 left-2 z-[999] -translate-y-16 rounded-md border border-border-strong bg-bg-surface px-4 py-2 text-sm font-medium text-text-primary opacity-0 shadow-lg transition-[transform,opacity] duration-150",
        "focus-visible:translate-y-0 focus-visible:opacity-100 focus:translate-y-0 focus:opacity-100",
        props.class
      )}
      {...rest}>
      {props.children ?? "Skip to main content"}
    </a>
  );
}

type LiveRegionPoliteness = "polite" | "assertive";

export interface LiveRegionHandle {
  announce: (message: string) => void;
}

interface LiveRegionProps {
  /** `polite` (default, waits for a pause) or `assertive` (interrupts immediately). */
  politeness?: LiveRegionPoliteness;
  /** Receives imperative `{ announce }` once mounted. */
  ref?: (handle: LiveRegionHandle) => void;
  class?: string;
}

/**
 * Visually hidden `aria-live` region for announcing async state changes
 * (toast fired, form saved, results loaded) to screen reader users who have
 * no other cue that something happened off-screen. Mount once near the app
 * root and call `ref`'s `announce(message)` from anywhere.
 */
export function LiveRegion(props: LiveRegionProps) {
  const [message, setMessage] = createSignal("");
  let resetTimer: ReturnType<typeof setTimeout> | undefined;

  const announce = (next: string) => {
    // Clearing first guarantees a re-announcement even if the message is identical.
    setMessage("");
    clearTimeout(resetTimer);
    resetTimer = setTimeout(() => setMessage(next), 30);
  };

  onSettled(() => {
    props.ref?.({ announce });
  });
  onCleanup(() => clearTimeout(resetTimer));

  return (
    <div
      role="status"
      aria-live={props.politeness ?? "polite"}
      aria-atomic="true"
      class={_CN(
        "absolute h-px w-px overflow-hidden whitespace-nowrap border-0 p-0 [clip:rect(0,0,0,0)] [clip-path:inset(50%)]",
        props.class
      )}>
      {message()}
    </div>
  );
}

interface A11yPreferencesProps {
  class?: string;
}

/**
 * Small toggle group surfacing `prefers-reduced-motion` and a `data-contrast="high"`
 * override consumers can key high-contrast token overrides off of in `theme.css`.
 * Persists the user's choice in `localStorage` across visits.
 */
export const A11yPreferences: ParentComponent<A11yPreferencesProps> = (props) => {
  const [reducedMotion, setReducedMotion] = createSignal(
    typeof document !== "undefined" && document.documentElement.dataset.motion === "reduce"
  );
  const [highContrast, setHighContrast] = createSignal(
    typeof document !== "undefined" && document.documentElement.dataset.contrast === "high"
  );

  const toggleMotion = () => {
    const next = !reducedMotion();
    setReducedMotion(next);
    document.documentElement.dataset.motion = next ? "reduce" : "";
    localStorage.setItem("solidui-reduced-motion", String(next));
  };

  const toggleContrast = () => {
    const next = !highContrast();
    setHighContrast(next);
    document.documentElement.dataset.contrast = next ? "high" : "";
    localStorage.setItem("solidui-high-contrast", String(next));
  };

  const options: Array<{ label: string; pressed: () => boolean; onToggle: () => void }> = [
    { label: "Reduce motion", pressed: reducedMotion, onToggle: toggleMotion },
    { label: "High contrast", pressed: highContrast, onToggle: toggleContrast },
  ];

  return (
    <div class={_CN("flex flex-wrap items-center gap-2", props.class)}>
      <For each={options}>
        {(opt) => (
          <button
            type="button"
            aria-pressed={opt.pressed() ? "true" : "false"}
            onClick={opt.onToggle}
            class={_CN(
              "rounded-md border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer",
              opt.pressed()
                ? "border-primary-subtle-border bg-primary-subtle-bg text-primary-600 dark:text-primary-300"
                : "border-border bg-bg-surface-2 text-text-secondary hover:text-text-primary"
            )}>
            {opt.label}
          </button>
        )}
      </For>
    </div>
  );
};

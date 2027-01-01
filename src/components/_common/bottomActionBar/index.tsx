import { createEffect, createSignal, omit, ParentComponent, Show } from "solid-js";
import { Dynamic, isServer, Portal } from "@solidjs/web";
import { JSX } from "@solidjs/web/jsx-runtime";
import { As, PolymorphicComponent } from "../../../types";
import { PrimitiveButtonProps, PrimitiveDivProps } from "../../../types/primitive";
import { _CN } from "../../../utils/cn";
import { animateMotionSheet, motionPress } from "../../../utils/motion";
import { firstHtml } from "../../../utils/firstHtml";

export type BottomActionBarProps = {
  /** Controls visibility of the action bar (animates in/out cleanly). Defaults to true. */
  open?: boolean;
  /** Portals fixed to the viewport bottom when true (default), or renders inline when false. */
  floating?: boolean;
  /** Optional Escape-key / close handler. */
  onDismiss?: () => void;
  class?: string;
  children?: JSX.Element;
};

/**
 * Contextual bottom action bar for bulk selections, pending edits, or quick toolbar actions.
 */
export const BottomActionBar: ParentComponent<BottomActionBarProps> = (props) => {
  const isOpen = () => props.open ?? true;
  const isFloating = () => props.floating ?? true;

  const [mounted, setMounted] = createSignal(firstHtml() && isOpen());
  const [barEl, setBarEl] = createSignal<HTMLElement | undefined>();

  createEffect(
    () => isOpen(),
    (open) => {
      if (open) {
        setMounted(true);
        return;
      }
      const timer = setTimeout(() => {
        setMounted(false);
        setBarEl(undefined);
      }, 180);
      return () => clearTimeout(timer);
    }
  );

  createEffect(
    () => [mounted(), isOpen(), barEl()] as const,
    ([isMounted, opened, bar]) => {
      if (!isMounted || !bar || isServer) return;
      const anim = animateMotionSheet(bar, opened, 16);
      return () => anim.stop();
    },
    { defer: false }
  );

  createEffect(
    () => [isOpen(), props.onDismiss] as const,
    ([open, onDismiss]) => {
      if (!open || !onDismiss || isServer) return;
      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === "Escape") onDismiss();
      };
      document.addEventListener("keydown", handleKeyDown);
      return () => document.removeEventListener("keydown", handleKeyDown);
    }
  );

  const barNode = () => (
    <div
      ref={(el) => setBarEl(el)}
      role="region"
      aria-label="Action bar"
      data-animated
      data-state={isOpen() ? "open" : "closed"}
      class={_CN(
        "flex flex-wrap items-center gap-2.5 rounded-lg border border-border-strong bg-bg-surface px-3 py-2 text-xs text-text-primary will-change-[transform,opacity]",
        isOpen() ? "pointer-events-auto" : "pointer-events-none",
        isFloating()
          ? "fixed bottom-5 left-1/2 z-[95] -translate-x-1/2 max-w-[calc(100vw-2rem)]"
          : "w-full justify-between",
        props.class
      )}
      style={{ opacity: firstHtml() ? undefined : 0 }}
    >
      {props.children}
    </div>
  );

  return (
    <Show when={mounted()}>
      <Show
        when={isFloating() && !isServer && typeof document !== "undefined"}
        fallback={barNode()}
      >
        <Portal mount={document.body}>{barNode()}</Portal>
      </Show>
    </Show>
  );
};

export type BottomActionBarCountProps = {
  count: number;
  label?: string;
  class?: string;
};

/**
 * Displays a theme-highlighted selection counter inside a BottomActionBar.
 */
export function BottomActionBarCount(props: BottomActionBarCountProps) {
  return (
    <div class={_CN("flex items-center gap-2 text-xs text-text-secondary", props.class)}>
      <span class="inline-flex min-w-5 items-center justify-center rounded border border-primary-subtle-border bg-primary-subtle-bg px-1.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-primary-600 dark:text-primary-300">
        {props.count}
      </span>
      <span>{props.label ?? "selected"}</span>
    </div>
  );
}

/**
 * Subtle vertical hairline divider between BottomActionBar sections.
 */
export function BottomActionBarDivider(props: { class?: string }) {
  return <span aria-hidden="true" class={_CN("hidden h-4 w-px bg-border sm:inline-block", props.class)} />;
}

interface BottomActionBarActionsBaseProps extends PrimitiveDivProps, As {
  children?: JSX.Element;
  class?: string;
}
type BottomActionBarActionsProps = PolymorphicComponent<BottomActionBarActionsBaseProps, "div">;

/**
 * Flex action group for buttons inside a BottomActionBar.
 */
export const BottomActionBarActions = (props: BottomActionBarActionsProps) => {
  const rest = omit(props, "as", "class", "children");
  return (
    <Dynamic
      component={props.as || "div"}
      class={_CN("flex flex-wrap items-center gap-1.5", props.class)}
      {...rest}
    >
      {props.children}
    </Dynamic>
  );
};

interface BottomActionBarCloseBaseProps extends PrimitiveButtonProps {
  label?: string;
  class?: string;
}
type BottomActionBarCloseProps = PolymorphicComponent<BottomActionBarCloseBaseProps, "button">;

/**
 * Dismiss / clear-selection button for BottomActionBar.
 */
export const BottomActionBarClose = (props: BottomActionBarCloseProps) => {
  const rest = omit(props, "label", "class", "children", "onClick");
  return (
    <button
      type="button"
      ref={motionPress()}
      aria-label={props.label ?? "Dismiss action bar"}
      title={props.label ?? "Dismiss action bar"}
      onClick={(e) => {
        if (typeof props.onClick === "function") props.onClick(e);
      }}
      class={_CN(
        "inline-flex h-7 w-7 items-center justify-center rounded-md text-text-tertiary transition-colors duration-[140ms] ease-[var(--ease-out)] hover:bg-bg-surface-2 hover:text-text-primary cursor-pointer",
        props.class
      )}
      {...rest}
    >
      {props.children ?? (
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M18 6 6 18" />
          <path d="m6 6 12 12" />
        </svg>
      )}
    </button>
  );
};

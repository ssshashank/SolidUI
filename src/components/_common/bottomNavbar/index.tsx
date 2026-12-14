import { createSignal, For, Show } from "solid-js";
import { isServer, Portal } from "@solidjs/web";
import type { JSX } from "@solidjs/web/jsx-runtime";
import { _CN } from "../../../utils/cn";
import { motionPress } from "../../../utils/motion";

export interface BottomNavbarItem {
  id: string;
  label: string;
  icon: JSX.Element;
  badge?: string | number;
}

export interface BottomNavbarProps {
  items: BottomNavbarItem[];
  value?: string;
  defaultValue?: string;
  onChange?: (id: string, item: BottomNavbarItem) => void;
  floating?: boolean;
  showLabels?: boolean;
  ariaLabel?: string;
  style?: string;
}

/**
 * Floating or inline bottom navigation dock with icon tabs, active pill state, and optional labels/badges.
 */
export function BottomNavbar(props: BottomNavbarProps) {
  const [internalValue, setInternalValue] = createSignal<string | undefined>(props.defaultValue);

  const activeId = () => props.value ?? internalValue() ?? props.items[0]?.id;

  const handleSelect = (item: BottomNavbarItem) => {
    if (props.value === undefined) {
      setInternalValue(item.id);
    }
    props.onChange?.(item.id, item);
  };

  const navContent = () => (
    <nav
      aria-label={props.ariaLabel ?? "Bottom navigation"}
      class={_CN(
        "inline-flex items-center gap-1 rounded-xl border border-border-strong bg-bg-surface/90 p-1 backdrop-blur-lg shadow-lg",
        props.floating
          ? "fixed bottom-5 left-1/2 z-[90] -translate-x-1/2"
          : "",
        props.style
      )}
    >
      <For each={props.items}>
        {(item) => {
          const isActive = () => activeId() === item.id;
          return (
            <button
              type="button"
              ref={motionPress()}
              onClick={() => handleSelect(item)}
              aria-label={item.label}
              title={item.label}
              aria-current={isActive() ? "page" : undefined}
              class={[
                "relative inline-flex items-center justify-center gap-1.5 rounded-lg transition-[background-color,color] duration-[150ms] ease-[var(--ease-out)] cursor-pointer",
                props.showLabels ? "px-3 py-1.5 text-xs font-medium" : "h-9 w-10",
                isActive()
                  ? "bg-bg-surface-3 text-text-primary shadow-sm"
                  : "text-text-tertiary hover:bg-bg-surface-2 hover:text-text-secondary",
              ]}
            >
              <span class="shrink-0">{item.icon}</span>
              <Show when={props.showLabels}>
                <span>{item.label}</span>
              </Show>
              <Show when={item.badge !== undefined}>
                <span class="rounded-full bg-primary-500 px-1.5 py-0.2 font-mono text-[9px] font-semibold leading-tight text-white">
                  {item.badge}
                </span>
              </Show>
            </button>
          );
        }}
      </For>
    </nav>
  );

  return (
    <Show
      when={props.floating && !isServer && typeof document !== "undefined"}
      fallback={navContent()}
    >
      <Portal mount={document.body}>{navContent()}</Portal>
    </Show>
  );
}

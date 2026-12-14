import { createMemo, createSignal, For } from "solid-js";
import { motionPress } from "../utils/motion";
import { CodeBlock } from "./CodeBlock";

export type RuntimeId = "bun" | "node" | "pnpm" | "npm";

export interface RuntimeTabItem {
  id: RuntimeId;
  label: string;
  code: string;
  language?: string;
}

export interface PackageManagerTabsProps {
  title?: string;
  items: RuntimeTabItem[];
  defaultRuntime?: RuntimeId;
  onRuntimeChange?: (runtime: RuntimeId) => void;
}

/**
 * Reusable Bun / Node / pnpm / npm tabbed command & config viewer with copy feedback.
 */
export function PackageManagerTabs(props: PackageManagerTabsProps) {
  const [selected, setSelected] = createSignal<RuntimeId | null>(null);

  const active = createMemo(
    () => selected() ?? props.defaultRuntime ?? props.items[0]?.id ?? "bun"
  );

  const currentItem = createMemo(
    () => props.items.find((item) => item.id === active()) ?? props.items[0]
  );

  return (
    <div class="overflow-hidden rounded-xl border border-border bg-bg-surface">
      <div class="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle bg-bg-surface-2/60 px-3.5 py-2">
        <div class="flex flex-wrap items-center gap-1.5">
          {props.title && (
            <span class="mr-2 text-xs font-semibold text-text-primary">{props.title}</span>
          )}
          <div class="inline-flex rounded-md border border-border bg-bg-surface p-0.5">
            <For each={props.items}>
              {(item) => {
                const isSelected = () => active() === item.id;
                return (
                  <button
                    type="button"
                    ref={motionPress()}
                    onClick={() => {
                      setSelected(item.id);
                      props.onRuntimeChange?.(item.id);
                    }}
                    class={[
                      "rounded px-2.5 py-1 font-mono text-[11px] font-medium transition-colors cursor-pointer",
                      isSelected()
                        ? "bg-primary-subtle-bg text-primary-600 dark:text-primary-300"
                        : "text-text-secondary hover:text-text-primary",
                    ]}
                  >
                    {item.label}
                  </button>
                );
              }}
            </For>
          </div>
        </div>
      </div>

      <div class="p-3">
        <CodeBlock
          title={currentItem()?.label ?? "Command"}
          language={currentItem()?.language ?? "bash"}
          showLineNumbers={false}
          code={currentItem()?.code ?? ""}
        />
      </div>
    </div>
  );
}

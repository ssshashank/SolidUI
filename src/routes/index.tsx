import { Title } from "@solidjs/meta";
import { createMemo, createSignal, For, Show } from "solid-js";
import { Button } from "../components/_common/button";
import { EmptyState } from "../components/_common/emptyState";
import { COMPONENT_CATALOG, INSPECTOR_CATEGORIES } from "../inspector/catalog";
import { motionHoverLift } from "../utils/motion";

export default function Home() {
  const [filter, setFilter] = createSignal("");

  const categoriesWithItems = createMemo(() => {
    const q = filter().trim().toLowerCase();
    return INSPECTOR_CATEGORIES.map((category) => {
      const items = COMPONENT_CATALOG.filter((item) => {
        if (item.category !== category) return false;
        if (!q) return true;
        return (
          item.name.toLowerCase().includes(q) ||
          item.summary.toLowerCase().includes(q) ||
          item.exports.some((e) => e.toLowerCase().includes(q))
        );
      });
      return { category, items };
    }).filter((g) => g.items.length > 0);
  });

  return (
    <div class="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8">
      <Title>Overview — solidUI</Title>

      <header class="mb-7 flex flex-col gap-4 border-b border-border-subtle pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div class="mb-2 flex items-center gap-2 font-mono text-[11px] text-text-tertiary">
            <span>{COMPONENT_CATALOG.length} entries</span>
            <span>·</span>
            <span>31 icons</span>
            <span>·</span>
            <span>12 reactive hooks</span>
          </div>
          <h1 class="text-2xl font-semibold tracking-tight text-text-primary sm:text-[26px]">
            solidUI
          </h1>
          <p class="mt-1 max-w-2xl text-sm text-text-secondary">
            Component primitives, utilities, and reactive hooks built for Solid 2.0. Select an entry
            to inspect its API, usage snippets, and interactive behavior.
          </p>
        </div>

        <div class="w-full sm:w-64">
          <input
            type="search"
            value={filter()}
            onInput={(e) => setFilter(e.currentTarget.value)}
            placeholder="Filter components..."
            aria-label="Filter components or exports"
            class="w-full rounded-md border border-border bg-bg-surface px-3 py-1.5 text-xs text-text-primary placeholder:text-text-tertiary outline-none focus:border-primary-500"
          />
        </div>
      </header>

      <Show
        when={categoriesWithItems().length > 0}
        fallback={
          <EmptyState
            title="Component not found"
            description={`No components, utilities, or exports match "${filter().trim()}".`}
            class="py-12"
          >
            <Button size="sm" class="mt-2" onClick={() => setFilter("")}>
              Clear filter
            </Button>
          </EmptyState>
        }
      >
        <div class="space-y-8">
          <For each={categoriesWithItems()}>
            {(group) => (
              <section>
                <div class="mb-3 flex items-baseline justify-between border-b border-border-subtle pb-2">
                  <h2 class="text-sm font-semibold tracking-tight text-text-primary">
                    {group.category}
                  </h2>
                  <span class="font-mono text-[11px] text-text-tertiary">
                    {group.items.length}
                  </span>
                </div>

                <div class="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                  <For each={group.items}>
                    {(item) => (
                      <a
                        ref={motionHoverLift()}
                        href={`/components/${item.slug}`}
                        class="group flex flex-col justify-between rounded-md border border-border bg-bg-surface p-3.5 no-underline transition-[border-color,background-color] duration-[150ms] ease-[var(--ease-out)] hover:border-border-strong hover:bg-bg-surface-2/60 hover:no-underline"
                      >
                        <div>
                          <div class="flex items-center justify-between gap-2">
                            <h3 class="text-sm font-medium text-text-primary group-hover:text-primary-600 dark:group-hover:text-primary-300">
                              {item.name}
                            </h3>
                            <span class="font-mono text-[10px] text-text-tertiary">
                              {item.exports.length}
                            </span>
                          </div>
                          <p class="mt-1 text-xs leading-relaxed text-text-secondary">
                            {item.summary}
                          </p>
                        </div>
                        <div class="mt-2.5 truncate font-mono text-[10px] text-text-tertiary">
                          {item.sourcePath}
                        </div>
                      </a>
                    )}
                  </For>
                </div>
              </section>
            )}
          </For>
        </div>
      </Show>
    </div>
  );
}

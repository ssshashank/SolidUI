import { type JSX } from "@solidjs/web";
import { useLocation } from "@solidjs/router";
import { createSignal, For, Show } from "solid-js";
import { ThemeModeToggle } from "../inspector/ThemeControls";
import { groupedPages } from "./content";
import { COMPONENT_DOCS, COMPONENT_GROUPS } from "./registry";

const link = (active: boolean) =>
  [
    "block rounded-md px-2.5 py-1.5 text-[13px] no-underline hover:no-underline",
    active ? "bg-bg-surface-2 font-medium text-text-primary" : "text-text-secondary hover:bg-bg-surface-2/60 hover:text-text-primary",
  ];

function Section(props: { title: string; children: JSX.Element }) {
  return (
    <div class="flex flex-col gap-0.5">
      <p class="px-2.5 pb-1 pt-3 font-mono text-[10px] font-semibold uppercase tracking-wider text-text-tertiary">{props.title}</p>
      {props.children}
    </div>
  );
}

/** The Luna documentation shell: its own header and sidebar, separate from the solidUI component inspector. */
export function DocsLayout(props: { children: JSX.Element }) {
  const location = useLocation();
  const [open, setOpen] = createSignal(false);
  const path = () => location.pathname.replace(/\/+$/, "") || "/";
  const at = (p: string) => path() === p;
  return (
    <div class="flex h-screen flex-col bg-bg-base text-text-primary">
      <header class="flex h-12 shrink-0 items-center justify-between gap-3 border-b border-border-subtle px-4">
        <div class="flex items-center gap-3">
          <button
            type="button"
            class="cursor-pointer rounded-md border border-border px-2 py-1 text-xs text-text-secondary md:hidden"
            aria-expanded={open() ? "true" : "false"}
            aria-controls="luna-docs-sidebar"
            onClick={() => setOpen((v) => !v)}
          >
            Menu
          </button>
          <a href="/luna-docs" class="flex items-center gap-2 text-sm font-semibold tracking-tight text-text-primary no-underline hover:no-underline">
            <span class="grid h-6 w-6 place-items-center rounded-full bg-text-primary text-[11px] font-bold text-bg-base" aria-hidden="true">L</span>
            Luna <span class="font-normal text-text-tertiary">docs</span>
          </a>
        </div>
        <nav class="flex items-center gap-1" aria-label="Luna">
          <a href="/luna-docs/getting-started" class="hidden rounded-full px-3 py-1 text-xs text-text-secondary no-underline hover:bg-bg-surface-2 hover:no-underline sm:inline">Get started</a>
          <a href="/luna-docs/playground" class="rounded-full px-3 py-1 text-xs text-text-secondary no-underline hover:bg-bg-surface-2 hover:no-underline">Playground</a>
          <a href="/luna" class="hidden rounded-full px-3 py-1 text-xs text-text-secondary no-underline hover:bg-bg-surface-2 hover:no-underline sm:inline">Lab</a>
          <a href="/" class="hidden rounded-full px-3 py-1 text-xs text-text-secondary no-underline hover:bg-bg-surface-2 hover:no-underline sm:inline">solidUI</a>
          <ThemeModeToggle />
        </nav>
      </header>
      <div class="flex min-h-0 flex-1">
        <aside
          id="luna-docs-sidebar"
          class={[
            "w-64 shrink-0 overflow-y-auto border-r border-border-subtle bg-bg-base px-2 pb-8",
            "max-md:absolute max-md:inset-x-0 max-md:top-12 max-md:z-20 max-md:w-full max-md:border-r-0 max-md:bg-bg-base max-md:shadow-lg",
            open() ? "max-md:block" : "max-md:hidden",
          ]}
          aria-label="Documentation"
          onClick={() => setOpen(false)}
        >
          <For each={groupedPages()}>
            {(g) => (
              <Section title={g.group}>
                <For each={g.pages}>
                  {(p) => (
                    <a href={`/luna-docs/${p.slug}`} class={link(at(`/luna-docs/${p.slug}`) || (p.slug === "introduction" && at("/luna-docs")))} aria-current={at(`/luna-docs/${p.slug}`) ? "page" : undefined}>
                      {p.title}
                    </a>
                  )}
                </For>
              </Section>
            )}
          </For>
          <Section title="Playground">
            <a href="/luna-docs/playground" class={link(at("/luna-docs/playground"))}>Try Luna JSON</a>
          </Section>
          <Section title="Components">
            <a href="/luna-docs/components" class={link(at("/luna-docs/components"))}>All {COMPONENT_DOCS.length} components</a>
            <For each={COMPONENT_GROUPS}>
              {(g) => (
                <div class="flex flex-col gap-0.5 pt-1.5">
                  <p class="px-2.5 text-[11px] font-medium text-text-tertiary">{g}</p>
                  <For each={COMPONENT_DOCS.filter((c) => c.group === g)}>
                    {(c) => (
                      <a href={`/luna-docs/components/${c.name}`} class={[...link(at(`/luna-docs/components/${c.name}`)), "pl-4 font-mono text-xs"]}>
                        {c.name}
                      </a>
                    )}
                  </For>
                </div>
              )}
            </For>
          </Section>
        </aside>
        <main id="luna-docs-main" class="min-w-0 flex-1 overflow-y-auto [scrollbar-gutter:stable]">
          <div class="mx-auto w-full max-w-[860px] px-5 py-8 sm:px-8">
            <Show when={true}>{props.children}</Show>
          </div>
        </main>
      </div>
    </div>
  );
}

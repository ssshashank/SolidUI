import { Title } from "@solidjs/meta";
import { createMemo, createSignal, For, Show } from "solid-js";
import { Button } from "../components/_common/button";
import { EmptyState } from "../components/_common/emptyState";
import { COMPONENT_CATALOG, INSPECTOR_CATEGORIES } from "../inspector/catalog";
import { CONTENT_GUIDES } from "../inspector/content";
import { REALTIME_PRIMITIVES } from "../inspector/realtimeCatalog";
import { SKILLS_CATALOG } from "../inspector/skills";
import { motionHoverLift } from "../utils/motion";

const ECOSYSTEM_MODULES = [
  {
    title: "Solid Realtime",
    badge: `${REALTIME_PRIMITIVES.length} primitives`,
    href: "/realtime",
    desc: "WebSocket RPCs, live streams, rooms, leader election, locks, and offline queues.",
  },
  {
    title: "Canvas Studio",
    badge: "Board",
    href: "/canvas",
    desc: "Infinite pan/zoom whiteboard with pen strokes, draggable nodes, bezier edges, and JSON export.",
  },
  {
    title: "JSON → UI Renderer",
    badge: "Tree",
    href: "/json-ui",
    desc: "Upload a .json UI tree or Canvas snapshot to render live, interactive solidUI components.",
  },
  {
    title: "Graphs & Charts",
    badge: "13 charts",
    href: "/graphs",
    desc: "Zero-dependency SVG visualizations including Ring Buffer and Debounced Signal charts.",
  },
  {
    title: "Motion Playground",
    badge: "17 demos",
    href: "/motion",
    desc: "Spring physics, View Transition API morphing, page transitions, and directives.",
  },
  {
    title: "Performance & Vitals",
    badge: "Speed Lab",
    href: "/performance",
    desc: "Live FCP/LCP/CLS/INP/TTFB telemetry, component benchmarks, and Wasm vs JS speed.",
  },
  {
    title: "Skills & Guides",
    badge: `${SKILLS_CATALOG.length} skills`,
    href: "/skills",
    desc: "Structured AI agent playbooks covering Solid 2.0, forms, Wasm, PWA, and realtime.",
  },
  {
    title: "Content Guides",
    badge: `${CONTENT_GUIDES.length} SSG docs`,
    href: "/guides",
    desc: "Static Markdown documentation prerendered at build time for instant navigation.",
  },
  {
    title: "MCP Configurator",
    badge: "JSON-RPC 2.0",
    href: "/mcp",
    desc: "Zero-dependency stdio MCP server setup for Antigravity, Cursor, VS Code, and Claude.",
  },
] as const;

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
    <div class="mx-auto w-full max-w-[1440px] overflow-x-hidden px-4 py-6 sm:px-6 lg:px-8">
      <Title>Overview — solidUI</Title>

      <header class="mb-7 flex flex-col gap-4 border-b border-border-subtle pb-6 sm:flex-row sm:items-start sm:justify-between">
        <div class="min-w-0 flex-1">
          <div class="mb-2 flex flex-wrap items-center gap-2 font-mono text-[11px] text-text-tertiary">
            <span>{COMPONENT_CATALOG.length} components</span>
            <span>·</span>
            <span>{REALTIME_PRIMITIVES.length} realtime primitives</span>
            <span>·</span>
            <span>13 charts</span>
            <span>·</span>
            <span>{SKILLS_CATALOG.length} agent skills</span>
            <span>·</span>
            <span>{CONTENT_GUIDES.length} SSG guides</span>
          </div>
          <h1 class="text-2xl font-semibold tracking-tight text-text-primary sm:text-[26px]">
            solidUI
          </h1>
          <p class="mt-1 max-w-2xl text-sm text-text-secondary">
            Full-stack Solid 2.0 UI kit with AI Elements, WebAssembly kernels, Realtime primitives, SVG Graphs, View Transitions, PWA support, and MCP tooling.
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

      <Show when={filter().trim().length === 0}>
        <section class="mb-9">
          <div class="mb-3 flex items-baseline justify-between border-b border-border-subtle pb-2">
            <h2 class="text-sm font-semibold tracking-tight text-text-primary">
              Ecosystem &amp; Interactive Labs
            </h2>
            <span class="font-mono text-[11px] text-text-tertiary">
              {ECOSYSTEM_MODULES.length}
            </span>
          </div>
          <div class="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <For each={ECOSYSTEM_MODULES}>
              {(mod) => (
                <a
                  ref={motionHoverLift()}
                  href={mod.href}
                  class="group flex min-w-0 flex-col justify-between overflow-hidden rounded-md border border-border bg-bg-surface p-3.5 no-underline transition-[border-color,background-color] duration-[150ms] ease-[var(--ease-out)] hover:border-border-strong hover:bg-bg-surface-2/60 hover:no-underline"
                >
                  <div class="min-w-0">
                    <div class="flex min-w-0 items-center justify-between gap-2">
                      <h3 class="min-w-0 truncate text-sm font-medium text-text-primary group-hover:text-primary-600 dark:group-hover:text-primary-300">
                        {mod.title}
                      </h3>
                      <span class="shrink-0 whitespace-nowrap rounded-full border border-border-subtle bg-bg-surface-2 px-2 py-0.5 font-mono text-[10px] text-text-tertiary">
                        {mod.badge}
                      </span>
                    </div>
                    <p class="mt-1.5 line-clamp-2 break-words text-xs leading-relaxed text-text-secondary">
                      {mod.desc}
                    </p>
                  </div>
                  <span class="mt-2.5 truncate font-mono text-[10px] text-text-tertiary group-hover:text-text-primary">
                    {mod.href} →
                  </span>
                </a>
              )}
            </For>
          </div>
        </section>
      </Show>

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
                        class="group flex min-w-0 flex-col justify-between overflow-hidden rounded-md border border-border bg-bg-surface p-3.5 no-underline transition-[border-color,background-color] duration-[150ms] ease-[var(--ease-out)] hover:border-border-strong hover:bg-bg-surface-2/60 hover:no-underline"
                      >
                        <div class="min-w-0">
                          <div class="flex min-w-0 items-center justify-between gap-2">
                            <h3 class="min-w-0 truncate text-sm font-medium text-text-primary group-hover:text-primary-600 dark:group-hover:text-primary-300">
                              {item.name}
                            </h3>
                            <span class="shrink-0 font-mono text-[10px] text-text-tertiary">
                              {item.exports.length}
                            </span>
                          </div>
                          <p class="mt-1 line-clamp-2 break-words text-xs leading-relaxed text-text-secondary">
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

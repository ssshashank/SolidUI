import { Title } from "@solidjs/meta";
import { createEffect, createMemo, createSignal, For, onSettled, Show } from "solid-js";
import { Dynamic } from "@solidjs/web";
import { Copyable } from "../components/_common/copyable";
import { NotFoundState } from "../components/_common/emptyState";
import { ChevronLeftIcon } from "../components/_icons/chevronLeft";
import { ChevronRightIcon } from "../components/_icons/chevronRight";
import { EmptyMascotIcon } from "../components/_icons/emptyMascot";
import { COMPONENT_CATALOG, getComponentBySlug } from "./catalog";
import { CodeBlock, HighlightedTokens } from "./CodeBlock";
import { PREVIEW_REGISTRY } from "./previews";
import { motionEnter, motionPress } from "../utils/motion";
import gallery from "../luna/gallery.json";

/** Catalog names that differ from their Luna component name. */
const LUNA_ALIAS: Record<string, string> = { Pills: "Badge", "Skeleton & Presets": "Skeleton" };
const lunaItem = (name: string) => (gallery.items as { name: string; code: string }[]).find((i) => i.name === (LUNA_ALIAS[name] ?? name));

export interface ComponentInspectorProps {
  slug: string;
}

export function ComponentInspector(props: ComponentInspectorProps) {
  const entry = createMemo(() => getComponentBySlug(props.slug));
  const currentIndex = createMemo(() =>
    COMPONENT_CATALOG.findIndex((item) => item.slug === props.slug)
  );
  const prevEntry = createMemo(() => {
    const idx = currentIndex();
    return idx > 0 ? COMPONENT_CATALOG[idx - 1] : undefined;
  });
  const nextEntry = createMemo(() => {
    const idx = currentIndex();
    return idx >= 0 && idx < COMPONENT_CATALOG.length - 1
      ? COMPONENT_CATALOG[idx + 1]
      : undefined;
  });
  const PreviewComponent = createMemo(() => PREVIEW_REGISTRY[props.slug]);
  const [stageTab, setStageTab] = createSignal<"preview" | "code" | "luna">("preview");
  const [activeSection, setActiveSection] = createSignal<string>("preview");

  /** The Luna document for this component, from the same examples that the Luna registry is tested with. */
  const lunaDoc = createMemo(() => {
    const doc = entry();
    return doc ? lunaItem(doc.name) : undefined;
  });

  createEffect(
    () => props.slug,
    () => {
      setStageTab("preview");
      setActiveSection("preview");
    }
  );

  const tocSections = createMemo(() => {
    const doc = entry();
    if (!doc) return [];
    const items: { id: string; label: string; count?: number; sub?: boolean }[] = [
      { id: "preview", label: "Preview & Code" },
      { id: "import", label: "Import & Exports", count: doc.exports.length },
      { id: "details", label: "Details & Behavior", count: doc.details.length },
      { id: "details-notes", label: "Architecture & A11y", sub: true },
    ];
    if (doc.props.length > 0) {
      items.push({ id: "api", label: "API & Props", count: doc.props.length });
    }
    return items;
  });

  const renderInlineDetail = (text: string) => {
    const parts = text.split(/(`[^`]+`)/g);
    return (
      <For each={parts}>
        {(part) =>
          part.startsWith("`") && part.endsWith("`") ? (
            <code class="mx-0.5 rounded border border-border-subtle bg-bg-surface-2 px-1.5 py-0.5 font-mono text-[11px] text-text-primary">
              {part.slice(1, -1)}
            </code>
          ) : (
            <span>{part}</span>
          )
        }
      </For>
    );
  };

  onSettled(() => {
    if (typeof window === "undefined") return;
    const scrollTarget = document.getElementById("app-scroll-main") ?? window;
    const onScroll = () => {
      const sections = tocSections();
      if (sections.length === 0) return;
      let current = sections[0].id;
      for (const sec of sections) {
        const el = document.getElementById(sec.id);
        if (el && el.getBoundingClientRect().top <= 120) {
          current = sec.id;
        }
      }
      setActiveSection(current);
    };
    scrollTarget.addEventListener("scroll", onScroll, { passive: true });
    return () => scrollTarget.removeEventListener("scroll", onScroll);
  });

  return (
    <Show
      when={entry()}
      fallback={
        <div class="flex min-h-[70vh] items-center justify-center">
          <NotFoundState
            icon={<EmptyMascotIcon size={64} />}
            title="Component Not Found"
            message={`No component registered for "${props.slug}".`}
            actionLabel="Back to Overview"
            actionTo="/"
          />
        </div>
      }
    >
      {(doc) => (
        <div class="flex min-h-full w-full items-start">
          <div class="min-w-0 flex-1">
            <div class="mx-auto w-full max-w-[960px] px-4 py-6 text-left sm:px-6 lg:px-8">
              <Title>{`${doc().name} — solidUI`}</Title>

              {/* Page Header */}
              <header class="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div class="min-w-0">
                  <h1 class="text-left text-2xl font-semibold tracking-tight text-text-primary sm:text-[26px]">
                    {doc().name}
                  </h1>
                  <p class="mt-1 max-w-2xl text-sm text-text-secondary">
                    {doc().summary}
                  </p>
                </div>

                <div class="flex shrink-0 items-center gap-1.5 pt-0.5">
                  <Show when={prevEntry()}>
                    {(prev) => (
                      <a
                        ref={motionPress()}
                        href={`/components/${prev().slug}`}
                        aria-label={`Previous: ${prev().name}`}
                        title={`Previous: ${prev().name}`}
                        class="inline-flex h-8 w-8 items-center justify-center rounded-md border border-border bg-bg-surface text-text-secondary no-underline transition-[background-color,color,border-color] duration-[140ms] ease-[var(--ease-out)] hover:border-border-strong hover:text-text-primary hover:no-underline"
                      >
                        <ChevronLeftIcon size={15} />
                      </a>
                    )}
                  </Show>
                  <Show when={nextEntry()}>
                    {(next) => (
                      <a
                        ref={motionPress()}
                        href={`/components/${next().slug}`}
                        aria-label={`Next: ${next().name}`}
                        title={`Next: ${next().name}`}
                        class="inline-flex h-8 w-8 items-center justify-center rounded-md border border-border bg-bg-surface text-text-secondary no-underline transition-[background-color,color,border-color] duration-[140ms] ease-[var(--ease-out)] hover:border-border-strong hover:text-text-primary hover:no-underline"
                      >
                        <ChevronRightIcon size={15} />
                      </a>
                    )}
                  </Show>
                </div>
              </header>

              <div class="flex flex-col gap-6">
                {/* Preview / Code Tabbed Stage */}
                <section id="preview" class="scroll-mt-20">
                  <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <div class="inline-flex rounded-lg border border-border bg-bg-surface p-0.5">
                      <button
                        type="button"
                        ref={motionPress()}
                        onClick={() => setStageTab("preview")}
                        class={[
                          "rounded-md px-3 py-1 text-xs font-medium transition-colors cursor-pointer",
                          stageTab() === "preview"
                            ? "bg-primary-subtle-bg text-primary-600 dark:text-primary-300"
                            : "text-text-secondary hover:text-text-primary",
                        ]}
                      >
                        Preview
                      </button>
                      <button
                        type="button"
                        ref={motionPress()}
                        onClick={() => setStageTab("code")}
                        class={[
                          "rounded-md px-3 py-1 text-xs font-medium transition-colors cursor-pointer",
                          stageTab() === "code"
                            ? "bg-primary-subtle-bg text-primary-600 dark:text-primary-300"
                            : "text-text-secondary hover:text-text-primary",
                        ]}
                      >
                        Code
                      </button>
                      <button
                        type="button"
                        ref={motionPress()}
                        onClick={() => setStageTab("luna")}
                        class={[
                          "rounded-md px-3 py-1 text-xs font-medium transition-colors cursor-pointer",
                          stageTab() === "luna"
                            ? "bg-primary-subtle-bg text-primary-600 dark:text-primary-300"
                            : "text-text-secondary hover:text-text-primary",
                        ]}
                      >
                        Luna
                      </button>
                    </div>

                    <div class="flex items-center gap-3">
                      <a
                        href="/luna/setup"
                        class="font-mono text-[11px] text-primary-500 hover:underline"
                      >
                        Set up Luna →
                      </a>
                      <span class="font-mono text-[11px] text-text-tertiary">
                        &lt;{doc().name} /&gt;
                      </span>
                    </div>
                  </div>

                  <Show when={stageTab() === "preview"}>
                    <div class="overflow-hidden rounded-lg border border-border bg-bg-surface">
                      <div class="flex min-h-[220px] flex-col justify-center p-5 sm:p-6">
                        <Show when={doc()} keyed>
                          {(activeDoc) => (
                            <div ref={motionEnter()} class="w-full">
                              <Show
                                when={PreviewComponent()}
                                fallback={
                                  <p class="text-xs text-text-tertiary">
                                    No preview registered for {activeDoc.name}.
                                  </p>
                                }
                              >
                                {(Comp) => <Dynamic component={Comp()} />}
                              </Show>
                            </div>
                          )}
                        </Show>
                      </div>
                    </div>
                  </Show>
                  <Show when={stageTab() === "code"}>
                    <CodeBlock
                      title={`${doc().name} — Code & Usage`}
                      language="tsx"
                      code={doc().usageCode}
                    />
                  </Show>
                  <Show when={stageTab() === "luna"}>
                    <Show
                      when={lunaDoc()}
                      fallback={
                        <div class="rounded-lg border border-border bg-bg-surface p-5 text-left">
                          <p class="text-sm font-medium text-text-primary">{doc().name} is not in the Luna registry yet</p>
                          <p class="mt-1 text-xs text-text-secondary">
                            Agents can only use components the registry lists, so there is no Luna document for it. The Setup page shows how to add a
                            component to the registry.
                          </p>
                          <a class="mt-3 inline-block font-mono text-[11px] text-primary-500 hover:underline" href="/luna/setup">
                            Set up Luna with solidUI →
                          </a>
                        </div>
                      }
                    >
                      {(item) => (
                        <CodeBlock title={`${doc().name} — Luna document`} language="json" code={item().code} />
                      )}
                    </Show>
                  </Show>
                </section>

                {/* Import Path */}
                <section id="import" class="scroll-mt-20 rounded-lg border border-border bg-bg-surface p-4 text-left">
                  <div class="mb-2 flex items-center justify-between">
                    <h2 class="text-left text-xs font-semibold uppercase tracking-wider text-text-tertiary">
                      Import
                    </h2>
                    <span class="text-[11px] text-text-tertiary">Click icon to copy</span>
                  </div>
                  <div class="rounded-md border border-border-subtle bg-code-bg px-3 py-2">
                    <Copyable
                      value={doc().importStatement}
                      iconPosition="end"
                      showOnHover={false}
                      class="justify-between"
                    >
                      <code class="code-preview-prism min-w-0 overflow-x-auto whitespace-nowrap font-mono text-xs text-code-text">
                        <HighlightedTokens code={doc().importStatement} language="tsx" />
                      </code>
                    </Copyable>
                  </div>

                  <div class="mt-3 flex flex-wrap gap-1.5">
                    <For each={doc().exports}>
                      {(symbol) => (
                        <span class="rounded border border-border-subtle bg-bg-surface-2 px-2 py-0.5 font-mono text-[11px] text-text-secondary">
                          {symbol}
                        </span>
                      )}
                    </For>
                  </div>
                </section>

                {/* Details & Behavior */}
                <section id="details" class="scroll-mt-20 overflow-hidden rounded-lg border border-border bg-bg-surface text-left">
                  <div class="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle bg-bg-surface-2/50 px-4 py-3">
                    <div class="flex items-center gap-2">
                      <h2 class="text-xs font-semibold uppercase tracking-wider text-text-primary">
                        Details &amp; Behavior
                      </h2>
                      <span class="rounded-full border border-primary-subtle-border bg-primary-subtle-bg px-2 py-0.5 font-mono text-[10px] font-medium text-primary-600 dark:text-primary-300">
                        {doc().details.length} notes
                      </span>
                    </div>
                    <span class="font-mono text-[11px] text-text-tertiary">
                      {doc().category}
                    </span>
                  </div>

                  <div class="space-y-4 p-4 sm:p-5">
                    <ul class="space-y-2.5 text-[13px] leading-relaxed text-text-secondary">
                      <For each={doc().details}>
                        {(detail, idx) => (
                          <li class="flex items-start gap-3">
                            <span class="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border border-border-subtle bg-bg-surface-2 font-mono text-[10px] font-semibold text-text-tertiary">
                              {idx() + 1}
                            </span>
                            <span class="min-w-0 flex-1">{renderInlineDetail(detail)}</span>
                          </li>
                        )}
                      </For>
                    </ul>

                    <div
                      id="details-notes"
                      class="scroll-mt-20 grid gap-2.5 border-t border-border-subtle pt-4 sm:grid-cols-3"
                    >
                      <div class="rounded-md border border-border-subtle bg-bg-surface-2/60 p-3">
                        <div class="font-mono text-[10px] uppercase tracking-wider text-text-tertiary">
                          Reactivity
                        </div>
                        <div class="mt-1 text-xs font-medium text-text-primary">
                          Solid 2.0 Fine-Grained
                        </div>
                        <p class="mt-0.5 text-[11px] text-text-tertiary">
                          Reads props lazily in JSX &amp; memos without destructuring.
                        </p>
                      </div>
                      <div class="rounded-md border border-border-subtle bg-bg-surface-2/60 p-3">
                        <div class="font-mono text-[10px] uppercase tracking-wider text-text-tertiary">
                          Theming
                        </div>
                        <div class="mt-1 text-xs font-medium text-text-primary">
                          7 Presets · Dark &amp; Light
                        </div>
                        <p class="mt-0.5 text-[11px] text-text-tertiary">
                          Uses semantic CSS variables &amp; <code class="font-mono">_CN</code> merging.
                        </p>
                      </div>
                      <div class="rounded-md border border-border-subtle bg-bg-surface-2/60 p-3">
                        <div class="font-mono text-[10px] uppercase tracking-wider text-text-tertiary">
                          Source Path
                        </div>
                        <div class="mt-1 truncate font-mono text-[11px] font-medium text-primary-500">
                          {doc().sourcePath}
                        </div>
                        <p class="mt-0.5 text-[11px] text-text-tertiary">
                          {doc().exports.length} exported symbol{doc().exports.length === 1 ? "" : "s"}.
                        </p>
                      </div>
                    </div>
                  </div>
                </section>

                {/* Props / API Table */}
                <Show when={doc().props.length > 0}>
                  <section id="api" class="scroll-mt-20 overflow-hidden rounded-lg border border-border bg-bg-surface text-left">
                    <div class="border-b border-border-subtle px-4 py-2.5">
                      <h2 class="text-left text-xs font-semibold uppercase tracking-wider text-text-tertiary">
                        API &amp; Props
                      </h2>
                    </div>
                    <div class="overflow-x-auto">
                      <table class="w-full text-left text-xs">
                        <thead class="border-b border-border-subtle bg-bg-surface-2 text-[11px] uppercase tracking-wider text-text-tertiary">
                          <tr>
                            <th class="whitespace-nowrap px-4 py-2 font-medium">Prop / Member</th>
                            <th class="whitespace-nowrap px-4 py-2 font-medium">Type</th>
                            <th class="whitespace-nowrap px-4 py-2 font-medium">Default</th>
                            <th class="px-4 py-2 font-medium">Description</th>
                          </tr>
                        </thead>
                        <tbody class="divide-y divide-border-subtle">
                          <For each={doc().props}>
                            {(prop) => (
                              <tr>
                                <td class="whitespace-nowrap px-4 py-2.5 font-mono font-medium text-primary-600 dark:text-primary-300">
                                  {prop.name}
                                </td>
                                <td class="px-4 py-2.5 font-mono text-[11px] text-warning-subtle-text">
                                  {prop.type}
                                </td>
                                <td class="whitespace-nowrap px-4 py-2.5 font-mono text-[11px] text-text-tertiary">
                                  {prop.defaultVal ?? "—"}
                                </td>
                                <td class="px-4 py-2.5 text-text-secondary">
                                  {prop.description}
                                </td>
                              </tr>
                            )}
                          </For>
                        </tbody>
                      </table>
                    </div>
                  </section>
                </Show>
              </div>
            </div>
          </div>

          {/* Right Sidebar: Stylized On This Page */}
          <aside
            aria-label="On this page"
            class="hidden xl:sticky xl:top-0 xl:block xl:h-[calc(100vh-52px)] xl:w-60 xl:shrink-0 px-5 py-6 overflow-y-auto overscroll-contain"
          >
            <div class="mb-3 flex items-center justify-between">
              <span class="text-[11px] font-semibold uppercase tracking-wider text-text-primary">
                On This Page
              </span>
              <span class="rounded-full border border-border-subtle bg-bg-surface-2 px-1.5 py-0.5 font-mono text-[9px] text-text-tertiary">
                {tocSections().length}
              </span>
            </div>

            <nav class="space-y-1 border-l border-border-subtle">
              <For each={tocSections()}>
                {(sec) => {
                  const isActive = () => activeSection() === sec.id;
                  return (
                    <a
                      href={`#${sec.id}`}
                      onClick={(e) => {
                        e.preventDefault();
                        setActiveSection(sec.id);
                        document.getElementById(sec.id)?.scrollIntoView({
                          behavior: "smooth",
                          block: "start",
                        });
                      }}
                      class={[
                        "-ml-px flex items-center justify-between gap-2 border-l-2 py-1 pr-2 text-xs leading-snug no-underline transition-colors hover:no-underline",
                        sec.sub ? "pl-5 text-[11px]" : "pl-3",
                        isActive()
                          ? "border-primary-500 font-medium text-primary-500"
                          : "border-transparent text-text-tertiary hover:border-border-strong hover:text-text-primary",
                      ]}
                    >
                      <span class="truncate">{sec.label}</span>
                      <Show when={sec.count !== undefined}>
                        <span
                          class={[
                            "rounded px-1.5 py-0.2 font-mono text-[10px]",
                            isActive()
                              ? "bg-primary-subtle-bg text-primary-600 dark:text-primary-300"
                              : "bg-bg-surface-2 text-text-tertiary",
                          ]}
                        >
                          {sec.count}
                        </span>
                      </Show>
                    </a>
                  );
                }}
              </For>
            </nav>

            <div class="mt-6 rounded-lg border border-border-subtle bg-bg-surface/80 p-3 text-[11px]">
              <div class="mb-1.5 font-mono text-[10px] uppercase tracking-wider text-text-tertiary">
                Quick Info
              </div>
              <div class="space-y-1.5 text-text-secondary">
                <div class="flex items-center justify-between gap-2">
                  <span class="text-text-tertiary">Category</span>
                  <span class="truncate font-medium text-text-primary">{doc().category}</span>
                </div>
                <div class="flex items-center justify-between gap-2">
                  <span class="text-text-tertiary">Exports</span>
                  <span class="font-mono text-text-primary">{doc().exports.length}</span>
                </div>
                <div class="flex items-center justify-between gap-2">
                  <span class="text-text-tertiary">Props</span>
                  <span class="font-mono text-text-primary">{doc().props.length}</span>
                </div>
              </div>
            </div>
          </aside>
        </div>
      )}
    </Show>
  );
}

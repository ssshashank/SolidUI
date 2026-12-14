import { Title } from "@solidjs/meta";
import { createMemo, For, Show } from "solid-js";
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
        <div class="mx-auto w-full max-w-[1440px] px-4 py-6 text-left sm:px-6 lg:px-8">
          <Title>{`${doc().name} — solidUI`}</Title>

          {/* Page Header (matches clean greeting + CTA layout below Topbar) */}
          <header class="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div class="min-w-0">
              <h1 class="text-left text-2xl font-semibold tracking-tight text-text-primary sm:text-[26px]">
                {doc().name}
              </h1>
              <p class="mt-1 max-w-2xl text-sm text-text-secondary">
                {doc().summary}
              </p>
            </div>

            <div class="flex shrink-0 items-center gap-2">
              <Show when={prevEntry()}>
                {(prev) => (
                  <a
                    ref={motionPress()}
                    href={`/components/${prev().slug}`}
                    class="inline-flex items-center gap-1 rounded-md border border-border bg-bg-surface px-3 py-1.5 text-xs font-medium text-text-secondary no-underline transition-[background-color,color,border-color] duration-[140ms] ease-[var(--ease-out)] hover:border-border-strong hover:text-text-primary hover:no-underline"
                  >
                    <ChevronLeftIcon size={14} />
                    <span>{prev().name}</span>
                  </a>
                )}
              </Show>
              <Show when={nextEntry()}>
                {(next) => (
                  <a
                    ref={motionPress()}
                    href={`/components/${next().slug}`}
                    class="inline-flex items-center gap-1 rounded-md bg-primary-600 px-3 py-1.5 text-xs font-medium text-white no-underline transition-[background-color] duration-[140ms] ease-[var(--ease-out)] hover:bg-primary-500 hover:no-underline"
                  >
                    <span>{next().name}</span>
                    <ChevronRightIcon size={14} />
                  </a>
                )}
              </Show>
            </div>
          </header>

          {/* Split Layout: Left = Code, Usage & Details | Right = Live Preview */}
          <div class="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] xl:items-start">
            {/* LEFT PANE: Details, Import, Code Usage & API */}
            <section class="flex min-w-0 flex-col gap-5">
              {/* Import Path */}
              <div class="rounded-lg border border-border bg-bg-surface p-4 text-left">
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
              </div>

              {/* Code & Usage */}
              <CodeBlock
                title={`${doc().name} — Code & Usage`}
                language="tsx"
                code={doc().usageCode}
              />

              {/* Details */}
              <div class="rounded-lg border border-border bg-bg-surface p-4 text-left">
                <h2 class="mb-2.5 text-left text-xs font-semibold uppercase tracking-wider text-text-tertiary">
                  Details &amp; Behavior
                </h2>
                <ul class="space-y-1.5 text-xs leading-relaxed text-text-secondary">
                  <For each={doc().details}>
                    {(detail) => (
                      <li class="flex items-start gap-2.5">
                        <span class="mt-2 h-px w-2 shrink-0 bg-border-strong" />
                        <span>{detail}</span>
                      </li>
                    )}
                  </For>
                </ul>
              </div>

              {/* Props / API Table */}
              <Show when={doc().props.length > 0}>
                <div class="overflow-hidden rounded-lg border border-border bg-bg-surface text-left">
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
                </div>
              </Show>
            </section>

            {/* RIGHT PANE: Preview Canvas */}
            <section class="min-w-0 xl:sticky xl:top-[68px]">
              <div class="overflow-hidden rounded-lg border border-border bg-bg-surface">
                <div class="flex items-center justify-between border-b border-border-subtle bg-bg-surface-2/60 px-4 py-2.5">
                  <span class="text-xs font-medium text-text-secondary">
                    Preview
                  </span>
                  <span class="font-mono text-[11px] text-text-tertiary">
                    &lt;{doc().name} /&gt;
                  </span>
                </div>

                <div class="min-h-[300px] p-5 sm:p-6">
                  <Show when={doc()} keyed>
                    {(activeDoc) => (
                      <div ref={motionEnter()}>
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
            </section>
          </div>
        </div>
      )}
    </Show>
  );
}

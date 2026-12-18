import { Title } from "@solidjs/meta";
import { For } from "solid-js";
import { DocsLayout } from "../../../agui-docs/DocsLayout";
import { COMPONENT_DOCS, COMPONENT_GROUPS, REGISTRY_ID } from "../../../agui-docs/registry";

export default function ComponentsIndex() {
  return (
    <DocsLayout>
      <Title>Components | AGUI docs</Title>
      <div class="flex flex-col gap-6">
        <header class="flex flex-col gap-2">
          <h1 class="text-3xl font-semibold tracking-tight text-text-primary">Components</h1>
          <p class="text-base leading-7 text-text-secondary">
            The {COMPONENT_DOCS.length} components of the <code class="font-mono">{REGISTRY_ID}</code> registry. An agent can only use these. Each page shows the AGUI JSON
            for the component, lets you edit it with a live preview, and lists every prop, event and children rule.
          </p>
        </header>
        <For each={COMPONENT_GROUPS}>
          {(g) => (
            <section class="flex flex-col gap-2">
              <h2 class="text-sm font-semibold text-text-primary">{g}</h2>
              <div class="grid gap-2 sm:grid-cols-2">
                <For each={COMPONENT_DOCS.filter((c) => c.group === g)}>
                  {(c) => (
                    <a href={`/agui-docs/components/${c.name}`} class="rounded-lg border border-border bg-bg-surface p-3 no-underline hover:bg-bg-surface-2 hover:no-underline">
                      <span class="font-mono text-sm font-semibold text-text-primary">{c.name}</span>
                      <span class="mt-0.5 block text-xs leading-snug text-text-secondary">{c.about}</span>
                    </a>
                  )}
                </For>
              </div>
            </section>
          )}
        </For>
      </div>
    </DocsLayout>
  );
}

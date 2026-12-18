import { Title } from "@solidjs/meta";
import { Show } from "solid-js";
import { DocMarkdown } from "./markdown";
import { DocsLayout } from "./DocsLayout";
import { findPage, neighbours } from "./content";

/** One Markdown docs page inside the AGUI docs shell. */
export function DocPageView(props: { slug: string }) {
  return (
    <DocsLayout>
      <Show
        when={findPage(props.slug)}
        keyed
        fallback={
          <div class="flex flex-col gap-3">
            <Title>Not found | AGUI docs</Title>
            <h1 class="text-2xl font-semibold text-text-primary">Page not found</h1>
            <p class="text-text-secondary">There is no docs page called <code class="font-mono">{props.slug}</code>. Pick one from the sidebar, or <a class="underline" href="/agui-docs">start at the introduction</a>.</p>
          </div>
        }
      >
        {(page) => (
          <article class="flex flex-col gap-5">
            <Title>{`${page.title} | AGUI docs`}</Title>
            <header class="flex flex-col gap-2">
              <p class="font-mono text-[11px] font-semibold uppercase tracking-wider text-text-tertiary">{page.group}</p>
              <h1 class="text-3xl font-semibold tracking-tight text-text-primary">{page.title}</h1>
              <Show when={page.description}><p class="text-base leading-7 text-text-secondary">{page.description}</p></Show>
            </header>
            <DocMarkdown body={page.body} />
            <nav class="mt-8 grid gap-3 border-t border-border-subtle pt-5 sm:grid-cols-2" aria-label="Next and previous">
              <div>
                <Show when={neighbours(page.slug).prev} keyed>
                  {(p) => <a href={`/agui-docs/${p.slug}`} class="block rounded-lg border border-border p-3 no-underline hover:bg-bg-surface-2 hover:no-underline"><span class="text-[11px] text-text-tertiary">Previous</span><br /><span class="text-sm font-medium text-text-primary">{p.title}</span></a>}
                </Show>
              </div>
              <div>
                <Show when={neighbours(page.slug).next} keyed>
                  {(p) => <a href={`/agui-docs/${p.slug}`} class="block rounded-lg border border-border p-3 text-right no-underline hover:bg-bg-surface-2 hover:no-underline"><span class="text-[11px] text-text-tertiary">Next</span><br /><span class="text-sm font-medium text-text-primary">{p.title}</span></a>}
                </Show>
              </div>
            </nav>
          </article>
        )}
      </Show>
    </DocsLayout>
  );
}

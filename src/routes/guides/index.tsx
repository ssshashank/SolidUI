import { Title } from "@solidjs/meta";
import { For } from "solid-js";
import { CONTENT_GUIDES } from "../../inspector/content";
import { motionEnter, motionHoverLift } from "../../utils/motion";

export default function GuidesIndexPage() {
  return (
    <>
      <Title>Content Guides — solidUI</Title>
      <div ref={motionEnter()} class="mx-auto w-full max-w-[1040px] px-4 py-7 sm:px-6 lg:px-8">
        <header class="mb-7 border-b border-border-subtle pb-6">
          <div class="mb-2 flex items-center gap-2">
            <span class="rounded-md border border-primary-subtle-border bg-primary-subtle-bg px-2 py-0.5 text-[11px] font-medium text-primary-600 dark:text-primary-300">
              Static Markdown + SSG
            </span>
            <span class="rounded-md border border-border-subtle bg-bg-surface-2 px-2 py-0.5 font-mono text-[11px] text-text-secondary">
              content/guides/*.md
            </span>
          </div>
          <h1 class="text-2xl font-bold tracking-tight text-text-primary sm:text-3xl">
            Content Guides
          </h1>
          <p class="mt-2 max-w-2xl text-sm leading-relaxed text-text-secondary">
            Astro-style static Markdown collection auto-discovered from{" "}
            <code class="font-mono text-text-primary">content/guides/*.md</code> and prerendered
            into static HTML at build time via <code class="font-mono text-text-primary">bun run build:ssg</code>.
          </p>
        </header>

        <div class="grid gap-3 sm:grid-cols-2">
          <For each={CONTENT_GUIDES}>
            {(guide) => (
              <a
                ref={motionHoverLift()}
                href={`/guides/${guide.slug}`}
                class="group flex flex-col justify-between rounded-xl border border-border bg-bg-surface p-5 no-underline transition-colors hover:border-border-strong hover:bg-bg-surface-2/60 hover:no-underline"
              >
                <div>
                  <div class="mb-2 flex items-center justify-between gap-2">
                    <span class="rounded-full border border-border-subtle bg-bg-surface-2 px-2 py-0.5 font-mono text-[10px] font-medium text-text-secondary">
                      {guide.category}
                    </span>
                    <span class="font-mono text-[10px] text-text-tertiary">
                      {guide.filePath}
                    </span>
                  </div>
                  <h2 class="text-sm font-semibold text-text-primary group-hover:text-primary-500">
                    {guide.title}
                  </h2>
                  <p class="mt-1.5 text-xs leading-relaxed text-text-secondary">
                    {guide.description}
                  </p>
                </div>
                <div class="mt-4 font-mono text-[11px] font-medium text-primary-500">
                  Read guide →
                </div>
              </a>
            )}
          </For>
        </div>
      </div>
    </>
  );
}

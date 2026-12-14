import { Title } from "@solidjs/meta";
import type { RouteProps } from "@solidjs/router";
import { createMemo, Show } from "solid-js";
import { NotFoundState } from "../../components/_common/emptyState";
import { findGuideBySlug, getAdjacentGuides } from "../../inspector/content";
import { SkillViewer } from "../../inspector/SkillViewer";
import type { SkillEntry } from "../../inspector/skills";

export default function GuideDetailPage(props: RouteProps<"/guides/:slug">) {
  const slug = () => props.params.slug ?? "";
  const guide = createMemo(() => findGuideBySlug(slug()));
  const adjacent = createMemo(() => getAdjacentGuides(slug()));

  const asSkillEntry = createMemo<SkillEntry | undefined>(() => {
    const g = guide();
    if (!g) return undefined;
    return {
      slug: g.slug,
      name: g.title,
      title: g.title,
      category: "Core UI",
      description: g.description,
      filePath: g.filePath,
      rawMarkdown: g.rawMarkdown,
      bodyMarkdown: g.bodyMarkdown,
    };
  });

  return (
    <Show
      when={asSkillEntry()}
      fallback={
        <div class="p-6">
          <NotFoundState
            title="Guide Not Found"
            message={`No Markdown guide found for "${slug()}".`}
            actionLabel="All Content Guides"
            actionTo="/guides"
          />
        </div>
      }
    >
      {(entry) => (
        <>
          <Title>{entry().title} — solidUI</Title>
          <SkillViewer
            skill={entry()}
            badgeLabel={guide()?.category}
            copyLabel="Markdown"
            topSlot={
              <a
                href="/guides"
                class="inline-flex items-center gap-1.5 text-xs font-medium text-text-tertiary no-underline hover:text-text-primary hover:no-underline"
              >
                ← All Content Guides
              </a>
            }
            bottomSlot={
              <nav
                aria-label="Adjacent guides"
                class="flex w-full items-center justify-between gap-4 border-t border-border-subtle pt-5"
              >
                <Show when={adjacent().prev} fallback={<span />}>
                  {(prev) => (
                    <a
                      href={`/guides/${prev().slug}`}
                      class="rounded-md border border-border bg-bg-surface px-3 py-2 text-xs text-text-secondary no-underline hover:border-border-strong hover:text-text-primary hover:no-underline"
                    >
                      ← {prev().title}
                    </a>
                  )}
                </Show>
                <Show when={adjacent().next} fallback={<span />}>
                  {(next) => (
                    <a
                      href={`/guides/${next().slug}`}
                      class="rounded-md border border-border bg-bg-surface px-3 py-2 text-xs text-text-secondary no-underline hover:border-border-strong hover:text-text-primary hover:no-underline"
                    >
                      {next().title} →
                    </a>
                  )}
                </Show>
              </nav>
            }
          />
        </>
      )}
    </Show>
  );
}

import { Title } from "@solidjs/meta";
import type { RouteProps } from "@solidjs/router";
import { createMemo, Show } from "solid-js";
import { findSkillBySlug } from "../../inspector/skills";
import { SkillViewer } from "../../inspector/SkillViewer";

export default function SkillDetailPage(props: RouteProps<"/skills/:slug">) {
  const skill = createMemo(() => findSkillBySlug(props.params.slug ?? ""));

  return (
    <Show
      when={skill()}
      fallback={
        <div class="mx-auto max-w-xl px-6 py-16 text-center">
          <h1 class="text-xl font-semibold text-text-primary">Skill not found</h1>
          <p class="mt-2 text-sm text-text-secondary">
            The requested skill does not exist in the catalog.
          </p>
          <a
            href="/skills"
            class="mt-5 inline-flex items-center rounded-md border border-primary-700/40 bg-primary-600 px-3 py-1.5 text-xs font-medium text-white no-underline hover:bg-primary-500"
          >
            Browse All Skills
          </a>
        </div>
      }
    >
      {(entry) => (
        <>
          <Title>{entry().name} — solidUI Skills</Title>
          <SkillViewer
            skill={entry()}
            topSlot={
              <a
                href="/skills"
                class="inline-flex items-center gap-1.5 text-xs font-medium text-text-tertiary no-underline hover:text-text-primary hover:no-underline"
              >
                ← All Skills
              </a>
            }
          />
        </>
      )}
    </Show>
  );
}

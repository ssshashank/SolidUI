import { Title } from "@solidjs/meta";
import { createMemo, createSignal, For } from "solid-js";
import {
  getSkillCategoryBadgeClass,
  getSkillDotClass,
  SKILLS_CATALOG,
} from "../../inspector/skills";
import { createClipboard } from "../../reactive/createClipboard";
import { motionEnter, motionHoverLift, motionPress } from "../../utils/motion";

export default function SkillsIndexPage() {
  const { copy, copied } = createClipboard(1800);
  const [selectedCategory, setSelectedCategory] = createSignal("All");

  const categories = createMemo(() => [
    "All",
    ...Array.from(new Set(SKILLS_CATALOG.map((s) => s.category))),
  ]);

  const visibleSkills = createMemo(() => {
    const cat = selectedCategory();
    return cat === "All"
      ? SKILLS_CATALOG
      : SKILLS_CATALOG.filter((s) => s.category === cat);
  });

  return (
    <>
      <Title>Agent Skills — solidUI</Title>
      <div ref={motionEnter()} class="mx-auto w-full max-w-[1040px] px-4 py-7 sm:px-6 lg:px-8">
        <header class="mb-7 border-b border-border-subtle pb-6">
          <div class="mb-2 flex items-center gap-2">
            <span class="rounded-md border border-info-subtle-border bg-info-subtle-bg px-2 py-0.5 text-[11px] font-medium text-info-subtle-text">
              Agent Skills
            </span>
            <span class="rounded-md border border-warning-subtle-border bg-warning-subtle-bg px-2 py-0.5 font-mono text-[11px] text-warning-subtle-text">
              skills/*/SKILL.md
            </span>
          </div>
          <h1 class="text-2xl font-bold tracking-tight text-text-primary sm:text-3xl">
            solidUI Skills for AI Agents
          </h1>
          <p class="mt-2 max-w-2xl text-sm leading-relaxed text-text-secondary">
            Structured playbooks teaching coding agents how to compose solidUI components, apply centralized theme tokens, build Motion micro-interactions, wire Solid 2.0 hooks, and run Vitest diagnostic suites.
          </p>
          <div class="mt-4 flex flex-wrap items-center gap-2">
            <button
              type="button"
              ref={motionPress()}
              onClick={() =>
                copy(
                  `Read ${SKILLS_CATALOG.map((s) => s.filePath).join(", ")} before building with solidUI.`,
                  undefined,
                  "Copied agent skill prompt to clipboard"
                )
              }
              class="inline-flex items-center gap-1.5 rounded-md border border-border bg-bg-surface px-3 py-1.5 text-xs font-medium text-text-primary hover:border-border-strong cursor-pointer"
            >
              {copied() ? "Copied Agent Prompt" : "Copy Agent Prompt"}
            </button>
          </div>
        </header>

        <div class="mb-5 flex flex-wrap items-center gap-1.5">
          <For each={categories()}>
            {(cat) => (
              <button
                type="button"
                onClick={() => setSelectedCategory(cat)}
                class={[
                  "rounded-full border px-3 py-1 text-xs font-medium transition-colors cursor-pointer",
                  selectedCategory() === cat
                    ? "border-primary-subtle-border bg-primary-subtle-bg text-primary-600 dark:text-primary-300"
                    : "border-border bg-bg-surface text-text-secondary hover:border-border-strong hover:text-text-primary",
                ]}
              >
                {cat}
              </button>
            )}
          </For>
        </div>

        <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <For each={visibleSkills()}>
            {(skill) => (
              <a
                ref={motionHoverLift()}
                href={`/skills/${skill.slug}`}
                class="group flex flex-col justify-between rounded-xl border border-border bg-bg-surface p-4 no-underline transition-[border-color,background-color] duration-[150ms] ease-[var(--ease-out)] hover:border-primary-subtle-border hover:bg-bg-surface-2/60 hover:no-underline"
              >
                <div>
                  <div class="mb-2.5 flex items-center justify-between gap-2 min-w-0">
                    <span
                      class={[
                        "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[10px] font-medium",
                        getSkillCategoryBadgeClass(skill.category),
                      ]}
                    >
                      <span class={["h-1.5 w-1.5 shrink-0 rounded-full", getSkillDotClass(skill.category)]} />
                      {skill.category}
                    </span>
                    <span class="min-w-0 truncate rounded border border-border-subtle bg-bg-surface-2 px-1.5 py-0.5 font-mono text-[10px] text-text-secondary">
                      {skill.slug}
                    </span>
                  </div>
                  <h2 class="text-sm font-semibold text-text-primary group-hover:text-primary-600 dark:group-hover:text-primary-300">
                    {skill.title}
                  </h2>
                  <p class="mt-1.5 text-xs leading-relaxed text-text-secondary line-clamp-3">
                    {skill.description}
                  </p>
                </div>
                <span class="mt-3 text-xs font-medium text-primary-600 dark:text-primary-300">
                  Read skill →
                </span>
              </a>
            )}
          </For>
        </div>
      </div>
    </>
  );
}

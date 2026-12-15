import { Title } from "@solidjs/meta";
import { createMemo, createSignal, For, onSettled, Show } from "solid-js";
import { Button } from "../../components/_common/button";
import { Input } from "../../components/_common/inputField";
import {
  getSkillCategoryBadgeClass,
  getSkillDotClass,
  SKILLS_CATALOG,
} from "../../inspector/skills";
import { createClipboard } from "../../reactive/createClipboard";
import { _CN } from "../../utils/cn";
import { motionEnter, motionHoverLift } from "../../utils/motion";

export default function SkillsIndexPage() {
  const { copy, copied } = createClipboard(1800);
  const [selectedCategory, setSelectedCategory] = createSignal("All");
  const [query, setQuery] = createSignal("");
  let searchInputRef: HTMLInputElement | undefined;

  onSettled(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchInputRef?.focus();
        searchInputRef?.select();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  const categories = createMemo(() => [
    "All",
    ...Array.from(new Set(SKILLS_CATALOG.map((s) => s.category))),
  ]);

  const visibleSkills = createMemo(() => {
    const cat = selectedCategory();
    const q = query().trim().toLowerCase();
    return SKILLS_CATALOG.filter((s) => {
      if (cat !== "All" && s.category !== cat) return false;
      if (!q) return true;
      return (
        s.title.toLowerCase().includes(q) ||
        s.slug.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q) ||
        s.filePath.toLowerCase().includes(q)
      );
    });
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
          <div class="mt-4 flex flex-wrap items-center justify-between gap-3">
            <Button
              variant="default"
              size="sm"
              onClick={() =>
                copy(
                  `Read ${SKILLS_CATALOG.map((s) => s.filePath).join(", ")} before building with solidUI.`,
                  undefined,
                  "Copied agent skill prompt to clipboard"
                )
              }
            >
              {copied() ? "Copied Agent Prompt" : "Copy Agent Prompt"}
            </Button>

            <div class="relative flex w-full items-center sm:w-72">
              <svg
                aria-hidden="true"
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
                class="pointer-events-none absolute left-3 text-text-tertiary"
              >
                <circle cx="11" cy="11" r="8" />
                <path d="m21 21-4.3-4.3" />
              </svg>
              <Input.Field
                ref={(el: HTMLElement) => {
                  searchInputRef = el as HTMLInputElement;
                }}
                type="search"
                value={query()}
                onInput={(e) => setQuery(e.currentTarget.value)}
                onKeyDown={(e) => {
                  if (e.key === "Escape") {
                    if (query()) setQuery("");
                    else e.currentTarget.blur();
                  }
                }}
                placeholder="Search skills..."
                aria-label="Search skills (⌘K)"
                class="w-full rounded-lg border border-border bg-bg-surface py-1.5 pr-12 pl-8 text-xs text-text-primary placeholder:text-text-tertiary outline-none transition-colors focus:border-primary-500"
              />
              <Show
                when={query().length > 0}
                fallback={
                  <kbd
                    aria-hidden="true"
                    class="pointer-events-none absolute right-2.5 rounded border border-border bg-bg-surface-2 px-1.5 py-0.5 font-mono text-[10px] leading-none text-text-tertiary"
                  >
                    ⌘K
                  </kbd>
                }
              >
                <Button
                  variant="unstyled"
                  size="none"
                  onClick={() => {
                    setQuery("");
                    searchInputRef?.focus();
                  }}
                  aria-label="Clear search"
                  title="Clear search"
                  class="absolute right-2 inline-flex h-5 w-5 items-center justify-center rounded border border-border-subtle bg-bg-surface-2 text-text-tertiary transition-colors hover:border-border-strong hover:text-text-primary cursor-pointer"
                >
                  <svg
                    width="11"
                    height="11"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2.2"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  >
                    <path d="M18 6 6 18" />
                    <path d="m6 6 12 12" />
                  </svg>
                </Button>
              </Show>
            </div>
          </div>
        </header>

        <div class="mb-5 flex flex-wrap items-center gap-1.5">
          <For each={categories()}>
            {(cat) => (
              <Button
                variant="unstyled"
                size="none"
                onClick={() => setSelectedCategory(cat)}
                class={_CN(
                  "rounded-full border px-3 py-1 text-xs font-medium transition-colors cursor-pointer",
                  selectedCategory() === cat
                    ? "border-primary-subtle-border bg-primary-subtle-bg text-primary-600 dark:text-primary-300"
                    : "border-border bg-bg-surface text-text-secondary hover:border-border-strong hover:text-text-primary"
                )}
              >
                {cat}
              </Button>
            )}
          </For>
        </div>

        <Show when={query().trim().length > 0 || selectedCategory() !== "All"}>
          <div class="mb-4 flex items-center justify-between text-xs text-text-tertiary">
            <span>
              Showing <strong class="font-medium text-text-primary">{visibleSkills().length}</strong> of{" "}
              {SKILLS_CATALOG.length} skills
            </span>
            <Button
              variant="unstyled"
              size="none"
              onClick={() => {
                setQuery("");
                setSelectedCategory("All");
              }}
              class="text-xs font-medium text-primary-600 hover:underline dark:text-primary-300 cursor-pointer"
            >
              Reset filters
            </Button>
          </div>
        </Show>

        <Show
          when={visibleSkills().length > 0}
          fallback={
            <div class="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-bg-surface/60 px-6 py-14 text-center">
              <p class="text-sm font-medium text-text-primary">
                No skills match "{query()}"
              </p>
              <p class="mt-1 text-xs text-text-secondary">
                Try searching by skill name, slug (e.g. solidui-motion), or category.
              </p>
              <Button
                variant="default"
                size="sm"
                onClick={() => {
                  setQuery("");
                  setSelectedCategory("All");
                  searchInputRef?.focus();
                }}
                class="mt-4"
              >
                Clear search &amp; filters
              </Button>
            </div>
          }
        >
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
        </Show>
      </div>
    </>
  );
}

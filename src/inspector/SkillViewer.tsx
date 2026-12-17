import { type JSX } from "@solidjs/web";
import { createEffect, createMemo, createSignal, For, Match, onSettled, Show, Switch } from "solid-js";
import { createClipboard } from "../reactive/createClipboard";
import { motionEnter, motionPress } from "../utils/motion";
import { CodeBlock } from "./CodeBlock";
import { createNear } from "../luna/LazyMount";
import { PackageManagerTabs } from "./PackageManagerTabs";
import {
  getSkillCategoryBadgeClass,
  getSkillDotClass,
  type SkillEntry,
} from "./skills";

type MarkdownBlock =
  | { type: "h1"; text: string }
  | { type: "h2"; text: string }
  | { type: "h3"; text: string }
  | { type: "paragraph"; text: string }
  | { type: "ul"; items: string[] }
  | { type: "ol"; items: string[] }
  | { type: "code"; lang: string; code: string }
  | { type: "table"; headers: string[]; rows: string[][] };

/** A code block that is highlighted when it scrolls near (about 1.25rem per line until then), so a long skill opens fast. */
function LazyCode(props: { code: string; language: string; title: string }) {
  const [nearRef, near] = createNear();
  const minHeight = () => `${Math.min(40, 3 + props.code.split("\n").length * 1.25)}rem`;
  return (
    <div ref={nearRef} style={near() ? undefined : { "min-height": minHeight() }}>
      <Show when={near()}>
        <CodeBlock code={props.code} language={props.language} title={props.title} />
      </Show>
    </div>
  );
}

function parseMarkdownBlocks(md: string): MarkdownBlock[] {
  const lines = md.split(/\r?\n/);
  const blocks: MarkdownBlock[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    // Fenced code block
    if (trimmed.startsWith("```")) {
      const lang = trimmed.slice(3).trim() || "tsx";
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith("```")) {
        codeLines.push(lines[i]);
        i++;
      }
      i++; // skip closing ```
      blocks.push({ type: "code", lang, code: codeLines.join("\n") });
      continue;
    }

    // Headings
    if (trimmed.startsWith("### ")) {
      blocks.push({ type: "h3", text: trimmed.slice(4) });
      i++;
      continue;
    }
    if (trimmed.startsWith("## ")) {
      blocks.push({ type: "h2", text: trimmed.slice(3) });
      i++;
      continue;
    }
    if (trimmed.startsWith("# ")) {
      blocks.push({ type: "h1", text: trimmed.slice(2) });
      i++;
      continue;
    }

    // Markdown table
    if (trimmed.startsWith("|") && i + 1 < lines.length && lines[i + 1].trim().startsWith("|")) {
      const splitRow = (row: string) =>
        row
          .trim()
          .replace(/^\|/, "")
          .replace(/\|$/, "")
          .split("|")
          .map((c) => c.trim());

      const headers = splitRow(trimmed);
      i += 2; // skip header & separator
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().startsWith("|")) {
        rows.push(splitRow(lines[i]));
        i++;
      }
      blocks.push({ type: "table", headers, rows });
      continue;
    }

    // Unordered list
    if (/^[-*]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*]\s+/, ""));
        i++;
      }
      blocks.push({ type: "ul", items });
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ""));
        i++;
      }
      blocks.push({ type: "ol", items });
      continue;
    }

    // Paragraph
    const paraLines: string[] = [trimmed];
    i++;
    while (
      i < lines.length &&
      lines[i].trim() !== "" &&
      !lines[i].trim().startsWith("#") &&
      !lines[i].trim().startsWith("```") &&
      !lines[i].trim().startsWith("|") &&
      !/^[-*]\s+/.test(lines[i].trim()) &&
      !/^\d+\.\s+/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i].trim());
      i++;
    }
    blocks.push({ type: "paragraph", text: paraLines.join(" ") });
  }

  return blocks;
}

type InlineToken =
  | { kind: "text"; value: string }
  | { kind: "bold"; value: string }
  | { kind: "code"; value: string };

function tokenizeInline(text: string): InlineToken[] {
  const tokens: InlineToken[] = [];
  const regex = /(\*\*[^*]+\*\*|`[^`]+`)/g;
  let last = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > last) {
      tokens.push({ kind: "text", value: text.slice(last, match.index) });
    }
    const raw = match[0];
    if (raw.startsWith("**")) {
      tokens.push({ kind: "bold", value: raw.slice(2, -2) });
    } else {
      tokens.push({ kind: "code", value: raw.slice(1, -1) });
    }
    last = regex.lastIndex;
  }
  if (last < text.length) {
    tokens.push({ kind: "text", value: text.slice(last) });
  }
  return tokens;
}

function InlineText(props: { text: string }) {
  const parts = createMemo(() => tokenizeInline(props.text));
  return (
    <For each={parts()}>
      {(part) => (
        <Switch fallback={part.value}>
          <Match when={part.kind === "bold"}>
            <strong class="font-semibold text-text-primary">{part.value}</strong>
          </Match>
          <Match when={part.kind === "code"}>
            <code class="rounded border border-border-subtle bg-bg-surface-2 px-1 py-0.5 font-mono text-[11px] text-primary-600 dark:text-primary-300">
              {part.value}
            </code>
          </Match>
        </Switch>
      )}
    </For>
  );
}

function headingSlug(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function SkillViewer(props: {
  skill: SkillEntry;
  badgeLabel?: string;
  copyLabel?: string;
  topSlot?: JSX.Element;
  bottomSlot?: JSX.Element;
}) {
  const { copy, copied } = createClipboard(1800);
  const blocks = createMemo(() =>
    parseMarkdownBlocks(props.skill.bodyMarkdown).filter((b) => b.type !== "h1")
  );
  const tocItems = createMemo(() =>
    blocks()
      .filter((b): b is { type: "h2" | "h3"; text: string } => b.type === "h2" || b.type === "h3")
      .map((b) => ({
        level: b.type,
        text: b.text.replace(/`/g, ""),
        id: headingSlug(b.text),
      }))
  );
  const [activeId, setActiveId] = createSignal<string>("");

  createEffect(
    () => tocItems(),
    (items) => {
      setActiveId(items[0]?.id ?? "");
    }
  );

  onSettled(() => {
    if (typeof window === "undefined") return;
    const scrollTarget = document.getElementById("app-scroll-main") ?? window;
    const onScroll = () => {
      const items = tocItems();
      if (items.length === 0) return;
      let current = items[0].id;
      for (const item of items) {
        const el = document.getElementById(item.id);
        if (el && el.getBoundingClientRect().top <= 110) {
          current = item.id;
        }
      }
      setActiveId(current);
    };
    scrollTarget.addEventListener("scroll", onScroll, { passive: true });
    return () => scrollTarget.removeEventListener("scroll", onScroll);
  });

  return (
    <div ref={motionEnter()} class="flex min-h-full w-full items-start">
      <div class="min-w-0 flex-1">
        <div class="mx-auto w-full max-w-[920px] px-4 py-6 sm:px-6 lg:px-8">
      <Show when={props.topSlot}>
        <div class="mb-4">{props.topSlot}</div>
      </Show>
      {/* Header */}
      <header class="mb-7 flex flex-col gap-4 border-b border-border-subtle pb-6 sm:flex-row sm:items-start sm:justify-between">
        <div class="min-w-0">
          <div class="mb-2 flex flex-wrap items-center gap-2">
            <span
              class={[
                "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium",
                getSkillCategoryBadgeClass(props.skill.category),
              ]}
            >
              <span class={["h-1.5 w-1.5 rounded-full", getSkillDotClass(props.skill.category)]} />
              {props.badgeLabel ?? props.skill.category}
            </span>
            <span class="rounded-full border border-info-subtle-border bg-info-subtle-bg px-2.5 py-0.5 font-mono text-[11px] text-info-subtle-text">
              {props.skill.filePath}
            </span>
          </div>
          <h1 class="text-2xl font-bold tracking-tight text-text-primary sm:text-3xl">
            {props.skill.title}
          </h1>
          <p class="mt-2 max-w-2xl text-[15px] leading-relaxed text-text-secondary">
            {props.skill.description}
          </p>
        </div>

        <div class="flex shrink-0 items-center sm:pt-0.5">
          <button
            type="button"
            ref={motionPress()}
            onClick={() =>
              copy(
                props.skill.rawMarkdown,
                undefined,
                `Copied ${props.skill.filePath} to clipboard`
              )
            }
            class={[
              "inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors",
              copied()
                ? "border-success-subtle-border bg-success-subtle-bg text-success-subtle-text"
                : "border-primary-subtle-border bg-primary-subtle-bg text-primary-600 dark:text-primary-300 hover:border-primary-500",
            ]}
          >
            {copied()
              ? `Copied ${props.copyLabel ?? "SKILL.md"}`
              : `Copy ${props.copyLabel ?? "SKILL.md"}`}
          </button>
        </div>
      </header>

      {/* Interactive Runtime / Package Manager Tabs for CLI-oriented Skills */}
      <Show when={props.skill.slug === "solidui-mcp"}>
        <div class="mb-6 space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <span class="text-xs font-medium text-text-secondary">
              Quick Setup by Runtime / Package Manager
            </span>
            <a
              href="/mcp"
              class="rounded-md border border-primary-subtle-border bg-primary-subtle-bg px-2.5 py-1 text-[11px] font-medium text-primary-600 dark:text-primary-300 no-underline hover:no-underline"
            >
              Open Interactive MCP Configurator →
            </a>
          </div>
          <PackageManagerTabs
            title="Run & Configure MCP"
            items={[
              {
                id: "bun",
                label: "Bun",
                language: "bash",
                code: `# Run MCP server\nbun run mcp\n\n# mcpServers config\n{\n  "mcpServers": {\n    "solidui": {\n      "command": "bun",\n      "args": ["/absolute/path/to/solidUI/mcp/server.mjs"]\n    }\n  }\n}`,
              },
              {
                id: "node",
                label: "Node",
                language: "bash",
                code: `# Run MCP server\nnode mcp/server.mjs\n\n# mcpServers config\n{\n  "mcpServers": {\n    "solidui": {\n      "command": "node",\n      "args": ["/absolute/path/to/solidUI/mcp/server.mjs"]\n    }\n  }\n}`,
              },
              {
                id: "pnpm",
                label: "pnpm",
                language: "bash",
                code: `# Run MCP server\npnpm mcp\n\n# mcpServers config\n{\n  "mcpServers": {\n    "solidui": {\n      "command": "pnpm",\n      "args": ["--dir", "/absolute/path/to/solidUI", "mcp:node"]\n    }\n  }\n}`,
              },
              {
                id: "npm",
                label: "npm",
                language: "bash",
                code: `# Run MCP server\nnpm run mcp:node\n\n# mcpServers config\n{\n  "mcpServers": {\n    "solidui": {\n      "command": "npm",\n      "args": ["--prefix", "/absolute/path/to/solidUI", "run", "mcp:node", "--silent"]\n    }\n  }\n}`,
              },
            ]}
          />
        </div>
      </Show>

      <Show when={props.skill.slug === "solidui-testing" || props.skill.slug === "solidui-performance"}>
        <div class="mb-6">
          <PackageManagerTabs
            title="Run Checks & Build"
            items={[
              {
                id: "bun",
                label: "Bun",
                language: "bash",
                code: `bun run lint\nbun run test -- --run\nbun run build`,
              },
              {
                id: "pnpm",
                label: "pnpm",
                language: "bash",
                code: `pnpm lint\npnpm test -- --run\npnpm build`,
              },
              {
                id: "npm",
                label: "npm",
                language: "bash",
                code: `npm run lint\nnpm test -- --run\nnpm run build`,
              },
              {
                id: "node",
                label: "Node",
                language: "bash",
                code: `./node_modules/.bin/oxlint src\n./node_modules/.bin/vitest run\n./node_modules/.bin/vite build`,
              },
            ]}
          />
        </div>
      </Show>

      {/* Rendered Skill Content */}
      <article class="min-w-0 space-y-6">
          <For each={blocks()}>
            {(block) => (
              <Switch>
                <Match when={block.type === "h2"}>
                  <h2
                    id={headingSlug((block as { type: "h2"; text: string }).text)}
                    class="scroll-mt-20 pt-4 border-b border-border-subtle pb-2 text-lg font-semibold tracking-tight text-text-primary"
                  >
                    {(block as { type: "h2"; text: string }).text}
                  </h2>
                </Match>
                <Match when={block.type === "h3"}>
                  <h3
                    id={headingSlug((block as { type: "h3"; text: string }).text)}
                    class="scroll-mt-20 pt-2 text-[15px] font-semibold text-text-primary"
                  >
                    {(block as { type: "h3"; text: string }).text}
                  </h3>
                </Match>
              <Match when={block.type === "paragraph"}>
                <p class="max-w-3xl text-[15px] leading-7 text-text-secondary">
                  <InlineText text={(block as { type: "paragraph"; text: string }).text} />
                </p>
              </Match>
              <Match when={block.type === "ul"}>
                <ul class="space-y-2.5 rounded-xl border border-border bg-bg-surface p-4.5 text-sm leading-relaxed text-text-secondary">
                  <For each={(block as { type: "ul"; items: string[] }).items}>
                    {(item) => (
                      <li class="flex items-start gap-2.5">
                        <span class="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary-500" />
                        <span>
                          <InlineText text={item} />
                        </span>
                      </li>
                    )}
                  </For>
                </ul>
              </Match>
              <Match when={block.type === "ol"}>
                <ol class="space-y-2.5 rounded-xl border border-border bg-bg-surface p-4.5 text-sm leading-relaxed text-text-secondary">
                  <For each={(block as { type: "ol"; items: string[] }).items}>
                    {(item, idx) => (
                      <li class="flex items-start gap-3">
                        <span class="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-primary-subtle-bg font-mono text-[11px] font-semibold text-primary-600 dark:text-primary-300">
                          {idx() + 1}
                        </span>
                        <span>
                          <InlineText text={item} />
                        </span>
                      </li>
                    )}
                  </For>
                </ol>
              </Match>
              <Match when={block.type === "code"}>
                <LazyCode
                  code={(block as { type: "code"; lang: string; code: string }).code}
                  language={(block as { type: "code"; lang: string; code: string }).lang}
                  title={props.skill.name}
                />
              </Match>
              <Match when={block.type === "table"}>
                <div class="overflow-x-auto rounded-lg border border-border bg-bg-surface">
                  <table class="w-full border-collapse text-left text-xs">
                    <thead class="border-b border-border bg-bg-surface-2 text-[11px] uppercase tracking-wider text-text-tertiary">
                      <tr>
                        <For each={(block as { type: "table"; headers: string[]; rows: string[][] }).headers}>
                          {(head) => <th class="px-3.5 py-2.5 font-medium">{head}</th>}
                        </For>
                      </tr>
                    </thead>
                    <tbody class="divide-y divide-border-subtle">
                      <For each={(block as { type: "table"; headers: string[]; rows: string[][] }).rows}>
                        {(row) => (
                          <tr class="hover:bg-bg-surface-2/40">
                            <For each={row}>
                              {(cell) => (
                                <td class="px-3.5 py-2.5 text-text-secondary">
                                  <InlineText text={cell} />
                                </td>
                              )}
                            </For>
                          </tr>
                        )}
                      </For>
                    </tbody>
                  </table>
                </div>
              </Match>
            </Switch>
          )}
        </For>
        </article>
        <Show when={props.bottomSlot}>
          <div class="mt-8">{props.bottomSlot}</div>
        </Show>
        </div>
      </div>

      <Show when={tocItems().length > 1}>
        <aside
          aria-label="On this page"
          class="hidden xl:sticky xl:top-0 xl:block xl:h-[calc(100vh-52px)] xl:w-64 xl:shrink-0 px-5 py-6 overflow-y-auto overscroll-contain"
        >
          <div class="mb-3 flex items-center justify-between">
            <span class="text-[11px] font-semibold uppercase tracking-wider text-text-primary">
              On This Page
            </span>
            <span class="rounded-full border border-border-subtle bg-bg-surface-2 px-1.5 py-0.5 font-mono text-[9px] text-text-tertiary">
              {tocItems().length}
            </span>
          </div>

          <nav class="space-y-1 border-l border-border-subtle">
            <For each={tocItems()}>
              {(item) => {
                const isActive = () => activeId() === item.id;
                return (
                  <a
                    href={`#${item.id}`}
                    onClick={(e) => {
                      e.preventDefault();
                      setActiveId(item.id);
                      document.getElementById(item.id)?.scrollIntoView({
                        behavior: "smooth",
                        block: "start",
                      });
                    }}
                    class={[
                      "-ml-px block truncate border-l-2 py-1 pr-2 text-xs leading-snug no-underline transition-colors hover:no-underline",
                      item.level === "h3" ? "pl-5 text-[11px]" : "pl-3",
                      isActive()
                        ? "border-primary-500 font-medium text-primary-500"
                        : "border-transparent text-text-tertiary hover:border-border-strong hover:text-text-primary",
                    ]}
                  >
                    {item.text}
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
                <span class="truncate font-medium text-text-primary">
                  {props.badgeLabel ?? props.skill.category}
                </span>
              </div>
              <div class="flex items-center justify-between gap-2">
                <span class="text-text-tertiary">Sections</span>
                <span class="font-mono text-text-primary">{tocItems().length}</span>
              </div>
              <div class="flex items-center justify-between gap-2">
                <span class="text-text-tertiary">File</span>
                <span class="truncate font-mono text-[10px] text-primary-500">
                  {props.skill.filePath}
                </span>
              </div>
            </div>
          </div>
        </aside>
      </Show>
    </div>
  );
}

import { createMemo, For, Match, Switch } from "solid-js";
import { createClipboard } from "../reactive/createClipboard";
import { motionEnter, motionPress } from "../utils/motion";
import { CodeBlock } from "./CodeBlock";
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

export function SkillViewer(props: { skill: SkillEntry }) {
  const { copy, copied } = createClipboard(1800);
  const blocks = createMemo(() =>
    parseMarkdownBlocks(props.skill.bodyMarkdown).filter((b) => b.type !== "h1")
  );

  return (
    <div ref={motionEnter()} class="mx-auto w-full max-w-[1040px] px-4 py-6 sm:px-6 lg:px-8">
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
              {props.skill.category}
            </span>
            <span class="rounded-full border border-info-subtle-border bg-info-subtle-bg px-2.5 py-0.5 font-mono text-[11px] text-info-subtle-text">
              {props.skill.filePath}
            </span>
          </div>
          <h1 class="text-2xl font-bold tracking-tight text-text-primary sm:text-3xl">
            {props.skill.title}
          </h1>
          <p class="mt-1.5 max-w-2xl text-sm leading-relaxed text-text-secondary">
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
            {copied() ? "Copied SKILL.md" : "Copy SKILL.md"}
          </button>
        </div>
      </header>

      {/* Rendered Skill Content */}
      <article class="space-y-5">
        <For each={blocks()}>
          {(block) => (
            <Switch>
              <Match when={block.type === "h2"}>
                <h2 class="pt-3 border-b border-border-subtle pb-1.5 text-base font-semibold text-text-primary">
                  {(block as { type: "h2"; text: string }).text}
                </h2>
              </Match>
              <Match when={block.type === "h3"}>
                <h3 class="pt-1 text-sm font-semibold text-text-primary">
                  {(block as { type: "h3"; text: string }).text}
                </h3>
              </Match>
              <Match when={block.type === "paragraph"}>
                <p class="text-sm leading-relaxed text-text-secondary">
                  <InlineText text={(block as { type: "paragraph"; text: string }).text} />
                </p>
              </Match>
              <Match when={block.type === "ul"}>
                <ul class="space-y-2 rounded-lg border border-border bg-bg-surface p-4 text-xs leading-relaxed text-text-secondary">
                  <For each={(block as { type: "ul"; items: string[] }).items}>
                    {(item) => (
                      <li class="flex items-start gap-2">
                        <span class="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary-500" />
                        <span>
                          <InlineText text={item} />
                        </span>
                      </li>
                    )}
                  </For>
                </ul>
              </Match>
              <Match when={block.type === "ol"}>
                <ol class="space-y-2 rounded-lg border border-border bg-bg-surface p-4 text-xs leading-relaxed text-text-secondary">
                  <For each={(block as { type: "ol"; items: string[] }).items}>
                    {(item, idx) => (
                      <li class="flex items-start gap-2.5">
                        <span class="flex h-4 w-4 shrink-0 items-center justify-center rounded bg-primary-subtle-bg font-mono text-[10px] font-semibold text-primary-600 dark:text-primary-300">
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
                <CodeBlock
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
    </div>
  );
}

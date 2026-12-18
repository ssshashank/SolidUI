import { type JSX } from "@solidjs/web";
import { For, Match, Show, Switch } from "solid-js";
import { CodeBlock } from "../inspector/CodeBlock";
import { createNear } from "../agui/LazyMount";
import { LiveExample } from "./LiveExample";
import { DOC_MOCKS } from "./mocks";

/**
 * A small Markdown reader for the AGUI docs. It knows: # ## ### headings, paragraphs, - and 1. lists, > notes, tables,
 * fenced code, and one extra fence, ```agui-live, which becomes an editable example with a live preview:
 *
 *   ```agui-live mock=weather rows=18 title=Weather
 *   { ...an AGUI document... }
 *   ```
 */
export type Block =
  | { t: "h2" | "h3"; text: string; id: string }
  | { t: "p"; text: string }
  | { t: "ul" | "ol"; items: string[] }
  | { t: "note"; text: string }
  | { t: "code"; lang: string; code: string }
  | { t: "live"; code: string; opts: Record<string, string> }
  | { t: "table"; headers: string[]; rows: string[][] };

export const slugOf = (text: string) => text.toLowerCase().replace(/`/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

function options(info: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const m of info.matchAll(/(\w+)=("([^"]*)"|\S+)/g)) out[m[1]] = m[3] ?? m[2];
  return out;
}

export function parseBlocks(md: string): Block[] {
  const lines = md.split(/\r?\n/);
  const out: Block[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    const s = line.trim();
    if (!s) { i++; continue; }
    if (s.startsWith("```")) {
      const info = s.slice(3).trim();
      const body: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith("```")) body.push(lines[i++]);
      i++;
      const code = body.join("\n");
      if (info.startsWith("agui-live")) out.push({ t: "live", code, opts: options(info) });
      else out.push({ t: "code", lang: info.split(/\s/)[0] || "text", code });
      continue;
    }
    const h = s.match(/^(#{1,3})\s+(.*)$/);
    if (h) {
      if (h[1].length > 1) out.push({ t: h[1].length === 2 ? "h2" : "h3", text: h[2], id: slugOf(h[2]) });
      i++;
      continue;
    }
    if (s.startsWith("|") && lines[i + 1]?.trim().startsWith("|")) {
      const cells = (r: string) => r.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim());
      const headers = cells(s);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().startsWith("|")) rows.push(cells(lines[i++]));
      out.push({ t: "table", headers, rows });
      continue;
    }
    if (s.startsWith(">")) {
      const parts: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith(">")) parts.push(lines[i++].trim().replace(/^>\s?/, ""));
      out.push({ t: "note", text: parts.join(" ") });
      continue;
    }
    if (/^[-*]\s+/.test(s)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) items.push(lines[i++].trim().replace(/^[-*]\s+/, ""));
      out.push({ t: "ul", items });
      continue;
    }
    if (/^\d+\.\s+/.test(s)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) items.push(lines[i++].trim().replace(/^\d+\.\s+/, ""));
      out.push({ t: "ol", items });
      continue;
    }
    const para: string[] = [s];
    i++;
    while (i < lines.length && lines[i].trim() && !/^(#|```|\||>|[-*]\s|\d+\.\s)/.test(lines[i].trim())) para.push(lines[i++].trim());
    out.push({ t: "p", text: para.join(" ") });
  }
  return out;
}

/** `code`, **bold**, *italic* and [text](link) inside a line of text. */
export function Inline(props: { text: string }): JSX.Element {
  const parts = () => {
    const out: JSX.Element[] = [];
    const re = /(`[^`]+`)|(\*\*[^*]+\*\*)|(\[[^\]]+\]\([^)]+\))|(\*[^*\s][^*]*\*)/g;
    let last = 0;
    for (const m of props.text.matchAll(re)) {
      if (m.index! > last) out.push(props.text.slice(last, m.index));
      const tok = m[0];
      if (m[1]) out.push(<code class="rounded bg-bg-surface-2 px-1 py-0.5 font-mono text-[0.85em] text-text-primary">{tok.slice(1, -1)}</code>);
      else if (m[2]) out.push(<strong class="font-semibold text-text-primary">{tok.slice(2, -2)}</strong>);
      else if (m[3]) {
        const [, label, href] = tok.match(/\[([^\]]+)\]\(([^)]+)\)/)!;
        out.push(<a href={href} class="text-primary-text underline underline-offset-2">{label}</a>);
      } else out.push(<em>{tok.slice(1, -1)}</em>);
      last = m.index! + tok.length;
    }
    if (last < props.text.length) out.push(props.text.slice(last));
    return out;
  };
  return <>{parts()}</>;
}

function LazyCode(props: { code: string; lang: string }) {
  const [ref, near] = createNear();
  return (
    <div ref={ref} style={near() ? undefined : { "min-height": `${Math.min(30, 3 + props.code.split("\n").length * 1.25)}rem` }}>
      <Show when={near()}>
        <CodeBlock code={props.code} language={props.lang} maxHeight="520px" />
      </Show>
    </div>
  );
}

/** One docs page body. */
export function DocMarkdown(props: { body: string }) {
  const blocks = () => parseBlocks(props.body);
  return (
    <div class="flex flex-col gap-4 text-[15px] leading-7 text-text-secondary">
      <For each={blocks()}>
        {(b) => (
          <Switch>
            <Match when={b.t === "h2"}>
              <h2 id={(b as { id: string }).id} class="mt-6 scroll-mt-20 border-b border-border-subtle pb-1.5 text-xl font-semibold tracking-tight text-text-primary">
                <Inline text={(b as { text: string }).text} />
              </h2>
            </Match>
            <Match when={b.t === "h3"}>
              <h3 id={(b as { id: string }).id} class="mt-3 scroll-mt-20 text-base font-semibold text-text-primary">
                <Inline text={(b as { text: string }).text} />
              </h3>
            </Match>
            <Match when={b.t === "p"}>
              <p><Inline text={(b as { text: string }).text} /></p>
            </Match>
            <Match when={b.t === "ul"}>
              <ul class="flex list-disc flex-col gap-1.5 pl-6 marker:text-text-tertiary">
                <For each={(b as { items: string[] }).items}>{(it) => <li><Inline text={it} /></li>}</For>
              </ul>
            </Match>
            <Match when={b.t === "ol"}>
              <ol class="flex list-decimal flex-col gap-1.5 pl-6 marker:text-text-tertiary">
                <For each={(b as { items: string[] }).items}>{(it) => <li><Inline text={it} /></li>}</For>
              </ol>
            </Match>
            <Match when={b.t === "note"}>
              <aside class="rounded-lg border border-border bg-bg-surface-2/60 px-4 py-3 text-sm text-text-secondary">
                <Inline text={(b as { text: string }).text} />
              </aside>
            </Match>
            <Match when={b.t === "code"}>
              <LazyCode code={(b as { code: string }).code} lang={(b as { lang: string }).lang} />
            </Match>
            <Match when={b.t === "live"}>
              <LiveExample
                code={(b as { code: string }).code}
                title={(b as { opts: Record<string, string> }).opts.title}
                rows={Number((b as { opts: Record<string, string> }).opts.rows) || undefined}
                mocks={DOC_MOCKS[(b as { opts: Record<string, string> }).opts.mock ?? ""]}
              />
            </Match>
            <Match when={b.t === "table"}>
              <div class="overflow-x-auto rounded-lg border border-border">
                <table class="w-full border-collapse text-left text-sm">
                  <thead class="bg-bg-surface-2 text-xs uppercase tracking-wide text-text-tertiary">
                    <tr><For each={(b as { headers: string[] }).headers}>{(h) => <th class="px-3 py-2 font-medium"><Inline text={h} /></th>}</For></tr>
                  </thead>
                  <tbody>
                    <For each={(b as { rows: string[][] }).rows}>
                      {(r) => (
                        <tr class="border-t border-border-subtle align-top">
                          <For each={r}>{(c) => <td class="px-3 py-2"><Inline text={c} /></td>}</For>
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
    </div>
  );
}

import { createMemo, For, Show } from "solid-js";
import { CopyIcon } from "../../_icons/copy";
import { createClipboard } from "../../../reactive/createClipboard";
import { _CN } from "../../../utils/cn";
import { tokenizeCode } from "../../../utils/highlight";

export interface CodeBlockProps {
  /** The code, as one string. Line breaks at its end are left out. */
  code?: string | null;
  /** What the code is written in; text has no colours. */
  language?: "text" | "json" | "sh" | "js" | "ts" | "tsx" | "html" | "css";
  /** The file's name, or another short title. */
  title?: string;
  class?: string;
}

const GRAMMAR = new Map(Object.entries({ json: "json", sh: "bash", js: "javascript", ts: "typescript", tsx: "tsx", html: "markup", css: "css" }));

/** The code in the colours of the theme; for a language it does not know, only the text. */
export function HighlightedTokens(props: { code: string; language?: string }) {
  const segments = createMemo(() => tokenizeCode(props.code, props.language ?? "tsx"));

  return (
    <For each={segments()}>
      {(seg) => (
        <Show when={seg.className} fallback={seg.text}>
          <span class={seg.className}>{seg.text}</span>
        </Show>
      )}
    </For>
  );
}

/**
 * Code to read and to copy: in colours, with the file's name, the language and a Copy button.
 * A long line scrolls inside the box, the page keeps its width.
 */
export function CodeBlock(props: CodeBlockProps) {
  const { copy, copied } = createClipboard(1800, { showToast: false });
  const code = createMemo(() => String(props.code ?? "").replace(/[\r\n]+$/, ""));
  const grammar = () => GRAMMAR.get(String(props.language ?? "text"));
  const label = () => (props.language && props.language !== "text" ? props.language : "");

  return (
    <div class={_CN("w-full min-w-0 overflow-hidden rounded-lg border border-border bg-code-bg", props.class)}>
      <div class="flex items-center justify-between gap-2 border-b border-border-subtle bg-bg-surface px-3.5 py-2">
        <div class="flex min-w-0 items-center gap-2">
          <Show when={props.title}>
            <span class="truncate font-mono text-xs font-medium text-text-secondary">{props.title}</span>
          </Show>
          <Show when={label()}>
            <span class="font-mono text-[11px] uppercase tracking-wider text-text-secondary">{label()}</span>
          </Show>
        </div>
        <button
          type="button"
          onClick={() => copy(code())}
          class={_CN(
            "inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors",
            copied()
              ? "border-success-subtle-border bg-success-subtle-bg text-success-subtle-text"
              : "border-border bg-bg-surface-2 text-text-secondary hover:border-border-strong hover:text-text-primary"
          )}>
          <CopyIcon size={12} />
          <span aria-live="polite">{copied() ? "Copied" : "Copy"}</span>
        </button>
      </div>
      {/* it scrolls, so the keyboard can reach it */}
      <pre
        tabindex="0"
        role="region"
        aria-label={props.title ? `Code: ${props.title}` : "Code"}
        class="code-preview-prism m-0 overflow-x-auto p-3.5 font-mono text-[13px] leading-[1.65] text-code-text focus-visible:shadow-[inset_0_0_0_2px_var(--color-primary-500)]">
        <code class="block w-max min-w-full whitespace-pre">
          <Show when={grammar()} fallback={code()}>
            <HighlightedTokens code={code()} language={grammar()} />
          </Show>
        </code>
      </pre>
    </div>
  );
}

export default CodeBlock;

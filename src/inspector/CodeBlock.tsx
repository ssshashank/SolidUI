import { createMemo, For, Show } from "solid-js";
import { CopyIcon } from "../components/_icons/copy";
import { createClipboard } from "../reactive/createClipboard";
import { tokenizeCode } from "../utils/highlight";
import { motionPop, motionPress } from "../utils/motion";

export interface CodeBlockProps {
  code: string;
  title?: string;
  language?: string;
  showLineNumbers?: boolean;
  /** Caps the code body's height (e.g. "320px") and makes it scroll vertically instead of growing unbounded. */
  maxHeight?: string;
}

export function HighlightedTokens(props: { code: string; language?: string }) {
  const segments = createMemo(() =>
    tokenizeCode(props.code, props.language ?? "tsx")
  );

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

function CheckIcon() {
  return (
    <svg
      ref={motionPop()}
      width="12"
      height="12"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2.5"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

export function CodeBlock(props: CodeBlockProps) {
  const { copy, copied } = createClipboard(1800);
  const trimmedCode = createMemo(() => props.code.trimEnd());
  const lines = createMemo(() => trimmedCode().split("\n"));

  return (
    <div class="overflow-hidden rounded-lg border border-border bg-code-bg">
      <div class="flex items-center justify-between gap-2 border-b border-border-subtle bg-bg-surface px-3.5 py-2">
        <div class="flex min-w-0 items-center gap-2">
          <span class="truncate text-xs font-medium text-text-secondary">
            {props.title ?? "Usage"}
          </span>
          <Show when={props.language}>
            <span class="rounded bg-bg-surface-2 px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-text-tertiary">
              {props.language}
            </span>
          </Show>
        </div>
        <button
          type="button"
          ref={motionPress()}
          onClick={() => copy(trimmedCode(), undefined, `Copied ${props.title ?? "code"} to clipboard`)}
          class={[
            "inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium cursor-pointer transition-[background-color,color,border-color] duration-[140ms] ease-[var(--ease-out)]",
            copied()
              ? "border-success-subtle-border bg-success-subtle-bg text-success-subtle-text"
              : "border-border bg-bg-surface-2 text-text-secondary hover:border-border-strong hover:text-text-primary",
          ]}
        >
          <Show when={copied()} fallback={<CopyIcon size={12} />}>
            <CheckIcon />
          </Show>
          <span>{copied() ? "Copied" : "Copy"}</span>
        </button>
      </div>
      <div
        class="overflow-x-auto p-3.5 font-mono text-xs leading-[1.65] text-code-text"
        style={props.maxHeight ? { "max-height": props.maxHeight, "overflow-y": "auto" } : undefined}
      >
        <div class="flex min-w-max">
          <Show when={props.showLineNumbers ?? true}>
            <div
              aria-hidden="true"
              class="mr-4 flex w-6 shrink-0 select-none flex-col text-right text-text-disabled"
            >
              <For each={lines()}>
                {(_, idx) => <span>{idx() + 1}</span>}
              </For>
            </div>
          </Show>
          <pre class="m-0 flex-1 code-preview-prism">
            <code class="block whitespace-pre">
              <HighlightedTokens code={trimmedCode()} language={props.language} />
            </code>
          </pre>
        </div>
      </div>
    </div>
  );
}

import { safeHref } from "../../../agui/addresses";
import { createMemo, createSignal, For, Show } from "solid-js";
import type { JSX } from "@solidjs/web/jsx-runtime";
import { copyToClipboard } from "../../../utils/clipboard";
import { _CN } from "../../../utils/cn";
import { motionPress } from "../../../utils/motion";
import { ChevronDownIcon } from "../../_icons/chevronDown";

// ============================================================================
// AISources
// ============================================================================

export interface AISourceItem {
  title: string;
  url: string;
  domain?: string;
  snippet?: string;
}

export interface AISourcesProps {
  sources: AISourceItem[];
  defaultOpen?: boolean;
  style?: string;
}

/**
 * Collapsible citation sources list ("Used N sources") for RAG and web-search grounded AI responses.
 */
export function AISources(props: AISourcesProps) {
  const [open, setOpen] = createSignal(props.defaultOpen ?? false);

  const getDomain = (src: AISourceItem) => {
    if (src.domain) return src.domain;
    try {
      return new URL(src.url).hostname.replace(/^www\./, "");
    } catch {
      return src.url;
    }
  };

  return (
    <div class={_CN("rounded-lg border border-border bg-bg-surface text-xs", props.style)}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open() ? "true" : "false"}
        class="flex w-full items-center justify-between gap-2 px-3 py-2 text-left hover:bg-bg-surface-2/60 cursor-pointer"
      >
        <span class="flex items-center gap-2 font-medium text-text-secondary">
          <span>Used {props.sources.length} {props.sources.length === 1 ? "source" : "sources"}</span>
        </span>
        <ChevronDownIcon
          size={14}
          class={_CN(
            "text-text-tertiary transition-transform duration-[200ms]",
            open() ? "rotate-180" : ""
          )}
        />
      </button>

      <Show when={open()}>
        <div class="grid gap-2 border-t border-border-subtle p-3 sm:grid-cols-2">
          <For each={props.sources}>
            {(src) => (
              <a
                href={safeHref(src.url)}
                target="_blank"
                rel="noopener noreferrer"
                class="flex flex-col gap-1 rounded-md border border-border-subtle bg-bg-surface-2/60 p-2.5 no-underline transition-colors hover:border-border-strong hover:bg-bg-surface-2 hover:no-underline"
              >
                <span class="truncate font-medium text-text-primary">{src.title}</span>
                <span class="truncate font-mono text-[10px] text-primary-700 dark:text-primary-400">
                  {getDomain(src)}
                </span>
                <Show when={src.snippet}>
                  <span class="line-clamp-2 text-[11px] leading-snug text-text-tertiary">
                    {src.snippet}
                  </span>
                </Show>
              </a>
            )}
          </For>
        </div>
      </Show>
    </div>
  );
}

// ============================================================================
// AIPlan
// ============================================================================

export type AIPlanStepStatus = "done" | "in_progress" | "pending" | "error";

export interface AIPlanStep {
  title: string;
  description?: string;
  status: AIPlanStepStatus;
}

export interface AIPlanProps {
  title?: string;
  steps: AIPlanStep[];
  defaultOpen?: boolean;
  style?: string;
}

/**
 * Agentic execution plan checklist with step statuses and completion progress bar.
 */
export function AIPlan(props: AIPlanProps) {
  const [open, setOpen] = createSignal(props.defaultOpen ?? true);

  const doneCount = createMemo(
    () => props.steps.filter((s) => s.status === "done").length
  );
  const progressPct = createMemo(() =>
    props.steps.length > 0 ? Math.round((doneCount() / props.steps.length) * 100) : 0
  );

  const dotClass = (status: AIPlanStepStatus) => {
    if (status === "done") return "bg-success-500";
    if (status === "in_progress") return "animate-pulse bg-primary-500";
    if (status === "error") return "bg-danger-500";
    return "bg-text-disabled";
  };

  return (
    <div class={_CN("rounded-lg border border-border bg-bg-surface text-xs", props.style)}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open() ? "true" : "false"}
        class="flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left hover:bg-bg-surface-2/60 cursor-pointer"
      >
        <div class="flex min-w-0 items-center gap-2">
          <span class="truncate font-semibold text-text-primary">
            {props.title ?? "Execution Plan"}
          </span>
          <span class="rounded-full border border-border-subtle bg-bg-surface-2 px-2 py-0.5 font-mono text-[10px] text-text-secondary">
            {doneCount()}/{props.steps.length}
          </span>
        </div>
        <ChevronDownIcon
          size={14}
          class={_CN(
            "shrink-0 text-text-tertiary transition-transform duration-[200ms]",
            open() ? "rotate-180" : ""
          )}
        />
      </button>

      <div class="h-1 w-full bg-bg-surface-2">
        <div
          class="h-full bg-primary-500 transition-[width] duration-[250ms] ease-[var(--ease-out)]"
          style={{ width: `${progressPct()}%` }}
        />
      </div>

      <Show when={open()}>
        <ul class="divide-y divide-border-subtle">
          <For each={props.steps}>
            {(step) => (
              <li class="flex items-start gap-2.5 px-3.5 py-2.5">
                <span
                  class={_CN("mt-1 h-2 w-2 shrink-0 rounded-full", dotClass(step.status))}
                  aria-hidden="true"
                />
                <div class="min-w-0 flex-1">
                  <div
                    class={_CN(
                      "font-medium",
                      step.status === "done"
                        ? "text-text-secondary line-through"
                        : "text-text-primary"
                    )}
                  >
                    {step.title}
                  </div>
                  <Show when={step.description}>
                    <div class="mt-0.5 text-[11px] text-text-tertiary">{step.description}</div>
                  </Show>
                </div>
              </li>
            )}
          </For>
        </ul>
      </Show>
    </div>
  );
}

// ============================================================================
// AIConfirmation
// ============================================================================

export type AIConfirmationState = "pending" | "approved" | "denied";

export interface AIConfirmationProps {
  title: string;
  description: string;
  command?: string;
  state?: AIConfirmationState;
  onApprove?: () => void;
  onDeny?: () => void;
  style?: string;
}

/**
 * Human-in-the-loop tool approval card for confirming or denying sensitive agent actions.
 */
export function AIConfirmation(props: AIConfirmationProps) {
  const state = () => props.state ?? "pending";

  return (
    <div
      class={_CN(
        "rounded-lg border p-3.5 text-xs",
        state() === "approved"
          ? "border-success-subtle-border bg-success-subtle-bg/40"
          : state() === "denied"
            ? "border-danger-subtle-border bg-danger-subtle-bg/40"
            : "border-warning-subtle-border bg-warning-subtle-bg/30",
        props.style
      )}
    >
      <div class="flex flex-wrap items-start justify-between gap-2">
        <div class="space-y-1">
          <div class="font-semibold text-text-primary">{props.title}</div>
          <p class="text-[11px] text-text-secondary">{props.description}</p>
        </div>

        <Show when={state() !== "pending"}>
          <span
            class={_CN(
              "rounded-full border px-2 py-0.5 font-mono text-[10px] font-medium",
              state() === "approved"
                ? "border-success-subtle-border bg-success-subtle-bg text-success-subtle-text"
                : "border-danger-subtle-border bg-danger-subtle-bg text-danger-subtle-text"
            )}
          >
            {state() === "approved" ? "Approved" : "Denied"}
          </span>
        </Show>
      </div>

      <Show when={props.command}>
        <pre class="mt-2.5 overflow-x-auto rounded border border-border-subtle bg-bg-base px-2.5 py-2 font-mono text-[11px] text-text-primary">
          {props.command}
        </pre>
      </Show>

      <Show when={state() === "pending"}>
        <div class="mt-3 flex items-center justify-end gap-2">
          <button
            type="button"
            ref={motionPress()}
            onClick={() => props.onDeny?.()}
            class="rounded-md border border-border bg-bg-surface px-2.5 py-1 text-[11px] font-medium text-text-secondary hover:border-border-strong hover:text-text-primary cursor-pointer"
          >
            Deny
          </button>
          <button
            type="button"
            ref={motionPress()}
            onClick={() => props.onApprove?.()}
            class="rounded-md bg-primary-500 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-primary-600 cursor-pointer"
          >
            Approve
          </button>
        </div>
      </Show>
    </div>
  );
}

// ============================================================================
// AIContext
// ============================================================================

export interface AIContextProps {
  usedTokens: number;
  maxTokens: number;
  inputTokens?: number;
  outputTokens?: number;
  cachedTokens?: number;
  modelName?: string;
  style?: string;
}

/**
 * Context window and token budget meter showing utilization percentage and token breakdown.
 */
export function AIContext(props: AIContextProps) {
  const pct = createMemo(() => {
    if (props.maxTokens <= 0) return 0;
    return Math.min(100, Math.round((props.usedTokens / props.maxTokens) * 1000) / 10);
  });

  const barColor = createMemo(() => {
    if (pct() >= 85) return "bg-danger-500";
    if (pct() >= 65) return "bg-warning-500";
    return "bg-primary-500";
  });

  return (
    <div class={_CN("rounded-lg border border-border bg-bg-surface p-3.5 text-xs", props.style)}>
      <div class="mb-2 flex items-center justify-between gap-2">
        <div class="flex items-center gap-2">
          <span class="font-semibold text-text-primary">Context Window</span>
          <Show when={props.modelName}>
            <span class="font-mono text-[10px] text-text-tertiary">{props.modelName}</span>
          </Show>
        </div>
        <span class="font-mono text-[11px] font-semibold text-text-primary">
          {pct()}%
        </span>
      </div>

      <div class="h-1.5 w-full overflow-hidden rounded-full bg-bg-surface-2">
        <div
          class={_CN("h-full transition-[width] duration-[250ms]", barColor())}
          style={{ width: `${pct()}%` }}
        />
      </div>

      <div class="mt-2.5 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] text-text-tertiary">
        <span>
          {props.usedTokens.toLocaleString()} / {props.maxTokens.toLocaleString()} tokens
        </span>
        <div class="flex flex-wrap items-center gap-2">
          <Show when={props.inputTokens !== undefined}>
            <span>in: {props.inputTokens!.toLocaleString()}</span>
          </Show>
          <Show when={props.outputTokens !== undefined}>
            <span>out: {props.outputTokens!.toLocaleString()}</span>
          </Show>
          <Show when={props.cachedTokens !== undefined}>
            <span class="text-success-subtle-text">
              cached: {props.cachedTokens!.toLocaleString()}
            </span>
          </Show>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// AIArtifact
// ============================================================================

export interface AIArtifactProps {
  title: string;
  subtitle?: string;
  language?: string;
  code: string;
  preview?: JSX.Element;
  style?: string;
}

/**
 * Standalone artifact panel for generated code, documents, or live component previews.
 */
export function AIArtifact(props: AIArtifactProps) {
  const [tab, setTab] = createSignal<"preview" | "code">(() => (props.preview ? "preview" : "code"));
  const [copied, setCopied] = createSignal(false);

  const handleCopy = () => {
    void copyToClipboard(props.code).then((ok) => {
      if (!ok) return;
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  };

  return (
    <div
      class={_CN(
        "overflow-hidden rounded-lg border border-border bg-bg-surface text-xs",
        props.style
      )}
    >
      <div class="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle bg-bg-surface-2/60 px-3.5 py-2">
        <div class="min-w-0">
          <div class="truncate font-semibold text-text-primary">{props.title}</div>
          <Show when={props.subtitle}>
            <div class="truncate font-mono text-[10px] text-text-tertiary">{props.subtitle}</div>
          </Show>
        </div>

        <div class="flex items-center gap-1.5">
          <Show when={props.preview}>
            <div class="inline-flex rounded-md border border-border bg-bg-surface p-0.5 text-[10px]">
              <button
                type="button"
                onClick={() => setTab("preview")}
                class={[
                  "rounded px-2 py-0.5 font-medium cursor-pointer",
                  tab() === "preview"
                    ? "bg-primary-subtle-bg text-primary-600 dark:text-primary-300"
                    : "text-text-secondary hover:text-text-primary",
                ]}
              >
                Preview
              </button>
              <button
                type="button"
                onClick={() => setTab("code")}
                class={[
                  "rounded px-2 py-0.5 font-medium cursor-pointer",
                  tab() === "code"
                    ? "bg-primary-subtle-bg text-primary-600 dark:text-primary-300"
                    : "text-text-secondary hover:text-text-primary",
                ]}
              >
                Code
              </button>
            </div>
          </Show>
          <button
            type="button"
            ref={motionPress()}
            onClick={handleCopy}
            class="rounded border border-border bg-bg-surface px-2 py-1 text-[10px] text-text-secondary hover:text-text-primary cursor-pointer"
          >
            {copied() ? "Copied" : "Copy"}
          </button>
        </div>
      </div>

      <Show when={tab() === "preview" && props.preview} fallback={
        <pre class="overflow-x-auto bg-bg-base p-3.5 font-mono text-[11px] leading-relaxed text-text-primary">
          <code>{props.code}</code>
        </pre>
      }>
        <div class="p-4">{props.preview}</div>
      </Show>
    </div>
  );
}

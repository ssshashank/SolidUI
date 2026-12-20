import { createMemo, createSignal, For, Show } from "solid-js";
import type { JSX } from "@solidjs/web/jsx-runtime";
import { copyToClipboard } from "../../../utils/clipboard";
import { _CN } from "../../../utils/cn";
import { motionPress } from "../../../utils/motion";
import { ChevronDownIcon } from "../../_icons/chevronDown";

// ============================================================================
// AIMessage
// ============================================================================

export type AIMessageRole = "user" | "assistant" | "system";

export interface AIMessageProps {
  role: AIMessageRole;
  content: string;
  author?: string;
  timestamp?: string;
  streaming?: boolean;
  showCopy?: boolean;
  onRegenerate?: () => void;
  footer?: JSX.Element;
  style?: string;
}

/**
 * Chat message bubble for user, assistant, and system turns with streaming cursor and copy/regenerate actions.
 */
export function AIMessage(props: AIMessageProps) {
  const [copied, setCopied] = createSignal(false);

  const isUser = () => props.role === "user";
  const isSystem = () => props.role === "system";

  const roleLabel = () => {
    if (props.author) return props.author;
    if (isUser()) return "You";
    if (isSystem()) return "System";
    return "Assistant";
  };

  const handleCopy = () => {
    void copyToClipboard(props.content).then((ok) => {
      if (!ok) return;
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  };

  return (
    <div
      class={_CN(
        "flex flex-col gap-1.5 rounded-lg border p-3.5 text-xs",
        isUser()
          ? "border-primary-subtle-border bg-primary-subtle-bg/60 text-text-primary"
          : isSystem()
            ? "border-border-subtle bg-bg-surface-2/70 text-text-secondary"
            : "border-border bg-bg-surface text-text-primary",
        props.style
      )}
    >
      <div class="flex items-center justify-between gap-2">
        <div class="flex items-center gap-2">
          <span
            class={_CN(
              "inline-flex h-5 items-center rounded-full px-2 font-mono text-[10px] font-semibold",
              isUser()
                ? "bg-primary-500 text-white"
                : isSystem()
                  ? "border border-border bg-bg-surface text-text-tertiary"
                  : "border border-primary-subtle-border bg-primary-subtle-bg text-primary-600 dark:text-primary-300"
            )}
          >
            {roleLabel()}
          </span>
          <Show when={props.timestamp}>
            <span class="font-mono text-[10px] text-text-tertiary">{props.timestamp}</span>
          </Show>
          <Show when={props.streaming}>
            <span class="inline-flex items-center gap-1 font-mono text-[10px] text-primary-700 dark:text-primary-400">
              <span class="h-1.5 w-1.5 animate-pulse rounded-full bg-primary-500" />
              Streaming
            </span>
          </Show>
        </div>

        <div class="flex items-center gap-1">
          <Show when={props.showCopy ?? !isUser()}>
            <button
              type="button"
              ref={motionPress()}
              onClick={handleCopy}
              class="rounded border border-border bg-bg-surface-2 px-2 py-0.5 text-[10px] text-text-secondary hover:text-text-primary cursor-pointer"
            >
              {copied() ? "Copied" : "Copy"}
            </button>
          </Show>
          <Show when={props.onRegenerate}>
            <button
              type="button"
              ref={motionPress()}
              onClick={() => props.onRegenerate?.()}
              class="rounded border border-border bg-bg-surface-2 px-2 py-0.5 text-[10px] text-text-secondary hover:text-text-primary cursor-pointer"
            >
              Regenerate
            </button>
          </Show>
        </div>
      </div>

      <div class="whitespace-pre-wrap leading-relaxed text-text-primary">
        {props.content}
        <Show when={props.streaming}>
          <span class="ml-0.5 inline-block h-3.5 w-1.5 animate-pulse bg-primary-500 align-middle" />
        </Show>
      </div>

      <Show when={props.footer}>
        <div class="pt-1">{props.footer}</div>
      </Show>
    </div>
  );
}

// ============================================================================
// AIThinking
// ============================================================================

export interface AIThinkingProps {
  title?: string;
  durationLabel?: string;
  streaming?: boolean;
  defaultOpen?: boolean;
  steps?: string[];
  children?: JSX.Element;
  style?: string;
}

/**
 * Collapsible chain-of-thought / reasoning disclosure panel with live streaming state.
 */
export function AIThinking(props: AIThinkingProps) {
  const [open, setOpen] = createSignal(props.defaultOpen ?? false);

  return (
    <div
      class={_CN(
        "rounded-lg border border-border bg-bg-surface-2/60 text-xs",
        props.style
      )}
    >
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open() ? "true" : "false"}
        class="flex w-full items-center justify-between gap-2 px-3 py-2 text-left transition-colors hover:bg-bg-surface-2 cursor-pointer"
      >
        <span class="flex items-center gap-2 font-medium text-text-secondary">
          <span
            class={_CN(
              "h-2 w-2 rounded-full",
              props.streaming ? "animate-pulse bg-primary-500" : "bg-text-tertiary"
            )}
          />
          <span>{props.title ?? (props.streaming ? "Thinking..." : "Thought process")}</span>
          <Show when={props.durationLabel}>
            <span class="font-mono text-[10px] text-text-tertiary">
              ({props.durationLabel})
            </span>
          </Show>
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
        <div class="border-t border-border-subtle px-3 py-2.5 text-[11px] leading-relaxed text-text-secondary">
          <Show when={props.steps && props.steps.length > 0}>
            <ol class="space-y-1.5 pl-4 list-decimal">
              <For each={props.steps}>{(step) => <li>{step}</li>}</For>
            </ol>
          </Show>
          {props.children}
        </div>
      </Show>
    </div>
  );
}

// ============================================================================
// AIToolCall
// ============================================================================

export type AIToolStatus = "running" | "success" | "error";

export interface AIToolCallProps {
  toolName: string;
  status: AIToolStatus;
  durationMs?: number;
  args?: Record<string, unknown> | string;
  result?: unknown;
  defaultOpen?: boolean;
  style?: string;
}

/**
 * Structured agent tool-invocation card displaying status, duration, arguments, and output payload.
 */
export function AIToolCall(props: AIToolCallProps) {
  const [expanded, setExpanded] = createSignal(props.defaultOpen ?? false);

  const statusBadge = createMemo(() => {
    if (props.status === "running") {
      return {
        label: "Running",
        cls: "border-warning-subtle-border bg-warning-subtle-bg text-warning-subtle-text",
      };
    }
    if (props.status === "error") {
      return {
        label: "Failed",
        cls: "border-danger-subtle-border bg-danger-subtle-bg text-danger-subtle-text",
      };
    }
    return {
      label: "Completed",
      cls: "border-success-subtle-border bg-success-subtle-bg text-success-subtle-text",
    };
  });

  const formatPayload = (val: unknown) =>
    typeof val === "string" ? val : JSON.stringify(val, null, 2);

  return (
    <div
      class={_CN(
        "overflow-hidden rounded-lg border border-border bg-bg-surface text-xs",
        props.style
      )}
    >
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        aria-expanded={expanded() ? "true" : "false"}
        class="flex w-full items-center justify-between gap-2 px-3 py-2 text-left hover:bg-bg-surface-2/60 cursor-pointer"
      >
        <div class="flex min-w-0 items-center gap-2">
          <span class="truncate font-mono text-[11px] font-semibold text-text-primary">
            {props.toolName}
          </span>
          <span
            class={_CN(
              "inline-flex items-center rounded-full border px-2 py-0.5 font-mono text-[10px] font-medium",
              statusBadge().cls
            )}
          >
            {statusBadge().label}
          </span>
          <Show when={props.durationMs !== undefined}>
            <span class="font-mono text-[10px] text-text-tertiary">
              {props.durationMs}ms
            </span>
          </Show>
        </div>

        <ChevronDownIcon
          size={14}
          class={_CN(
            "shrink-0 text-text-tertiary transition-transform duration-[200ms]",
            expanded() ? "rotate-180" : ""
          )}
        />
      </button>

      <Show when={expanded()}>
        <div class="space-y-2 border-t border-border-subtle bg-bg-surface-2/50 p-3 font-mono text-[11px]">
          <Show when={props.args !== undefined}>
            <div>
              <div class="mb-1 text-[10px] uppercase tracking-wider text-text-tertiary">
                Arguments
              </div>
              <pre class="overflow-x-auto rounded border border-border-subtle bg-bg-base p-2 text-text-secondary">
                {formatPayload(props.args)}
              </pre>
            </div>
          </Show>
          <Show when={props.result !== undefined}>
            <div>
              <div class="mb-1 text-[10px] uppercase tracking-wider text-text-tertiary">
                Result
              </div>
              <pre class="overflow-x-auto rounded border border-border-subtle bg-bg-base p-2 text-text-primary">
                {formatPayload(props.result)}
              </pre>
            </div>
          </Show>
        </div>
      </Show>
    </div>
  );
}

// ============================================================================
// AIModelSelector
// ============================================================================

export interface AIModelOption {
  id: string;
  name: string;
  provider: string;
  contextWindow: string;
  badge?: string;
}

export interface AIModelSelectorProps {
  models: AIModelOption[];
  value: string;
  onChange: (modelId: string) => void;
  style?: string;
}

/**
 * Interactive AI model selector displaying provider, context window, and capability badge.
 */
export function AIModelSelector(props: AIModelSelectorProps) {
  return (
    <div class={_CN("grid gap-2 sm:grid-cols-2", props.style)}>
      <For each={props.models}>
        {(model) => {
          const selected = () => props.value === model.id;
          return (
            <button
              type="button"
              ref={motionPress()}
              onClick={() => props.onChange(model.id)}
              aria-pressed={selected() ? "true" : "false"}
              class={[
                "flex flex-col items-start gap-1 rounded-lg border p-3 text-left transition-colors cursor-pointer",
                selected()
                  ? "border-primary-subtle-border bg-primary-subtle-bg"
                  : "border-border bg-bg-surface hover:border-border-strong hover:bg-bg-surface-2/60",
              ]}
            >
              <div class="flex w-full items-center justify-between gap-2">
                <span class="text-xs font-semibold text-text-primary">{model.name}</span>
                <Show when={model.badge}>
                  <span class="rounded-full border border-border-subtle bg-bg-surface-2 px-1.5 py-0.5 font-mono text-[9px] font-medium text-text-secondary">
                    {model.badge}
                  </span>
                </Show>
              </div>
              <div class="flex items-center gap-2 font-mono text-[10px] text-text-tertiary">
                <span>{model.provider}</span>
                <span>·</span>
                <span>{model.contextWindow} ctx</span>
              </div>
            </button>
          );
        }}
      </For>
    </div>
  );
}

// ============================================================================
// AISuggestions
// ============================================================================

export interface AISuggestionItem {
  label: string;
  prompt: string;
}

export {
  AIArtifact,
  AIConfirmation,
  AIContext,
  AIPlan,
  AISources,
  type AIArtifactProps,
  type AIConfirmationProps,
  type AIConfirmationState,
  type AIContextProps,
  type AIPlanProps,
  type AIPlanStep,
  type AIPlanStepStatus,
  type AISourceItem,
  type AISourcesProps,
} from "./elements";

export interface AISuggestionsProps {
  items: AISuggestionItem[];
  onSelect: (item: AISuggestionItem) => void;
  style?: string;
}

/**
 * Clickable starter prompt chips and follow-up suggestion pills for AI chat interfaces.
 */
export function AISuggestions(props: AISuggestionsProps) {
  return (
    <div class={_CN("flex flex-wrap gap-2", props.style)}>
      <For each={props.items}>
        {(item) => (
          <button
            type="button"
            ref={motionPress()}
            onClick={() => props.onSelect(item)}
            class="rounded-full border border-border bg-bg-surface px-3 py-1.5 text-xs text-text-secondary transition-colors hover:border-primary-subtle-border hover:bg-primary-subtle-bg hover:text-primary-600 dark:hover:text-primary-300 cursor-pointer"
          >
            {item.label}
          </button>
        )}
      </For>
    </div>
  );
}

import { createEffect, createMemo, createSignal, For, Show } from "solid-js";
import { isServer, Portal } from "@solidjs/web";
import { createFloatingPopper } from "../../../reactive/createFloatingPopper";
import { createOutsideClick } from "../../../reactive/createOutsideClick";
import { _CN } from "../../../utils/cn";
import { motionPop } from "../../../utils/motion";
import { ChevronDownIcon } from "../../_icons/chevronDown";

export interface MultiSelectOption {
  value: string;
  label: string;
  description?: string;
  group?: string;
  disabled?: boolean;
}

export interface MultiSelectProps {
  options: MultiSelectOption[];
  /** Switch cleanly between single-select and multi-select with pill chips. Defaults to "multiple". */
  mode?: "single" | "multiple";
  value?: string[];
  defaultValue?: string[];
  onChange?: (values: string[]) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  searchable?: boolean;
  creatable?: boolean;
  clearable?: boolean;
  maxVisibleTags?: number;
  disabled?: boolean;
  class?: string;
}

/**
 * Searchable Single & Multi Select combobox with animated tag pills, grouped options,
 * keyboard navigation, clear-all, and optional creatable items.
 */
export function MultiSelect(props: MultiSelectProps) {
  const mode = () => props.mode ?? "multiple";
  const isMultiple = () => mode() === "multiple";
  const searchable = () => props.searchable ?? true;
  const clearable = () => props.clearable ?? true;
  const creatable = () => Boolean(props.creatable);
  const maxVisibleTags = () => props.maxVisibleTags ?? 4;

  const [internalSelected, setInternalSelected] = createSignal<string[]>(props.defaultValue ?? []);
  const [customOptions, setCustomOptions] = createSignal<MultiSelectOption[]>([]);
  const [query, setQuery] = createSignal("");
  const [isOpen, setIsOpen] = createSignal(false);
  const [highlightedIndex, setHighlightedIndex] = createSignal(0);
  const [triggerEl, setTriggerEl] = createSignal<HTMLElement>();
  const [contentEl, setContentEl] = createSignal<HTMLElement>();

  let inputEl: HTMLInputElement | undefined;

  const selectedValues = createMemo(() => {
    const raw = props.value !== undefined ? props.value : internalSelected();
    return mode() === "single" && raw.length > 1 ? [raw[0]] : raw;
  });

  const allOptions = createMemo(() => {
    const merged = [...props.options];
    for (const extra of customOptions()) {
      if (!merged.some((o) => o.value === extra.value)) {
        merged.push(extra);
      }
    }
    return merged;
  });

  const selectedOptions = createMemo(() => {
    const map = new Map(allOptions().map((o) => [o.value, o]));
    return selectedValues().map(
      (val) => map.get(val) ?? { value: val, label: val }
    );
  });

  const filteredOptions = createMemo(() => {
    const q = query().trim().toLowerCase();
    if (!q) return allOptions();
    return allOptions().filter(
      (o) =>
        o.label.toLowerCase().includes(q) ||
        o.value.toLowerCase().includes(q) ||
        (o.group && o.group.toLowerCase().includes(q))
    );
  });

  const canCreate = createMemo(() => {
    if (!creatable()) return false;
    const q = query().trim();
    if (!q) return false;
    return !allOptions().some(
      (o) => o.value.toLowerCase() === q.toLowerCase() || o.label.toLowerCase() === q.toLowerCase()
    );
  });

  const commitValues = (next: string[]) => {
    if (props.value === undefined) {
      setInternalSelected(next);
    }
    props.onChange?.(next);
  };

  const toggleOption = (option: MultiSelectOption) => {
    if (option.disabled || props.disabled) return;
    const current = selectedValues();

    if (!isMultiple()) {
      const next = current[0] === option.value ? [] : [option.value];
      commitValues(next);
      setQuery("");
      setIsOpen(false);
      return;
    }

    const exists = current.includes(option.value);
    const next = exists
      ? current.filter((v) => v !== option.value)
      : [...current, option.value];
    commitValues(next);
    setQuery("");
    inputEl?.focus();
  };

  const handleCreate = () => {
    const label = query().trim();
    if (!label) return;
    const newOption: MultiSelectOption = { value: label, label, group: "Custom" };
    setCustomOptions((prev) => [...prev, newOption]);
    toggleOption(newOption);
  };

  const removeValue = (val: string) => {
    if (props.disabled) return;
    commitValues(selectedValues().filter((v) => v !== val));
  };

  const clearAll = (e: MouseEvent) => {
    e.stopPropagation();
    if (props.disabled) return;
    commitValues([]);
    setQuery("");
  };

  // Sync listbox width and floating position via createFloatingPopper.
  createEffect(
    () => [isOpen(), triggerEl(), contentEl()] as const,
    ([open, t, c]) => {
      if (!open || !t || !c) return;
      c.style.minWidth = `${Math.max(240, t.getBoundingClientRect().width)}px`;
      return createFloatingPopper(() => t, () => c, "bottom-start", 6);
    }
  );

  createEffect(
    () => isOpen(),
    (open) => {
      if (!open) {
        setContentEl(undefined);
        return;
      }
      setHighlightedIndex(0);
      if (searchable()) {
        requestAnimationFrame(() => inputEl?.focus());
      }
      const onEscape = (e: KeyboardEvent) => {
        if (e.key === "Escape") setIsOpen(false);
      };
      document.addEventListener("keydown", onEscape);
      return () => document.removeEventListener("keydown", onEscape);
    }
  );

  createOutsideClick(isOpen, triggerEl, contentEl, () => setIsOpen(false));

  const onInputKeyDown = (e: KeyboardEvent) => {
    const opts = filteredOptions();
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!isOpen()) setIsOpen(true);
      if (opts.length > 0) setHighlightedIndex((i) => (i + 1) % opts.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (opts.length > 0) setHighlightedIndex((i) => (i - 1 + opts.length) % opts.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (canCreate()) {
        handleCreate();
        return;
      }
      const active = opts[highlightedIndex()];
      if (active) toggleOption(active);
    } else if (e.key === "Backspace" && !query() && isMultiple() && selectedValues().length > 0) {
      const last = selectedValues()[selectedValues().length - 1];
      removeValue(last);
    }
  };

  const visibleTags = createMemo(() => selectedOptions().slice(0, maxVisibleTags()));
  const hiddenCount = createMemo(() => Math.max(0, selectedOptions().length - maxVisibleTags()));

  return (
    <div class={_CN("relative w-full", props.class)}>
      <div
        ref={(el) => setTriggerEl(el)}
        role="combobox"
        aria-expanded={isOpen() ? "true" : "false"}
        aria-haspopup="listbox"
        tabindex={0}
        onClick={() => {
          if (props.disabled) return;
          setIsOpen((prev) => !prev || Boolean(searchable() && query()));
          if (searchable()) inputEl?.focus();
        }}
        class={_CN(
          "flex min-h-[38px] w-full flex-wrap items-center justify-between gap-1.5 rounded-md border bg-bg-surface px-2.5 py-1.5 text-xs transition-colors",
          props.disabled
            ? "cursor-not-allowed border-border-subtle opacity-55"
            : isOpen()
              ? "cursor-text border-primary-500"
              : "cursor-pointer border-border hover:border-border-strong"
        )}
      >
        <div class="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
          <Show
            when={isMultiple()}
            fallback={
              <Show
                when={selectedOptions()[0]}
                fallback={
                  <span class="px-0.5 text-text-tertiary">
                    {props.placeholder ?? "Select an option..."}
                  </span>
                }
              >
                {(chosen) => (
                  <span class="truncate px-0.5 font-medium text-text-primary">
                    {chosen().label}
                  </span>
                )}
              </Show>
            }
          >
            <For each={visibleTags()}>
              {(tag) => (
                <span
                  ref={motionPop()}
                  class="inline-flex items-center gap-1 rounded border border-primary-subtle-border bg-primary-subtle-bg px-2 py-0.5 text-[11px] font-medium text-primary-600 dark:text-primary-300"
                >
                  <span class="max-w-[140px] truncate">{tag.label}</span>
                  <button
                    type="button"
                    aria-label={`Remove ${tag.label}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      removeValue(tag.value);
                    }}
                    class="inline-flex h-3.5 w-3.5 items-center justify-center rounded-sm opacity-75 hover:opacity-100 cursor-pointer"
                  >
                    ×
                  </button>
                </span>
              )}
            </For>
            <Show when={hiddenCount() > 0}>
              <span class="rounded border border-border bg-bg-surface-2 px-1.5 py-0.5 font-mono text-[10px] text-text-secondary">
                +{hiddenCount()}
              </span>
            </Show>
            <Show when={selectedOptions().length === 0 && !isOpen()}>
              <span class="px-0.5 text-text-tertiary">
                {props.placeholder ?? "Select options..."}
              </span>
            </Show>
          </Show>

          <Show when={searchable() && (isOpen() || (isMultiple() && selectedOptions().length > 0))}>
            <input
              ref={(el) => (inputEl = el)}
              type="text"
              value={query()}
              disabled={props.disabled}
              onClick={(e) => {
                e.stopPropagation();
                if (!isOpen()) setIsOpen(true);
              }}
              onInput={(e) => {
                setQuery(e.currentTarget.value);
                setHighlightedIndex(0);
                if (!isOpen()) setIsOpen(true);
              }}
              onKeyDown={onInputKeyDown}
              placeholder={selectedOptions().length === 0 ? props.searchPlaceholder ?? "Search..." : ""}
              aria-label="Filter options"
              class="min-w-[72px] flex-1 bg-transparent text-xs text-text-primary placeholder:text-text-tertiary outline-none"
            />
          </Show>
        </div>

        <div class="flex shrink-0 items-center gap-1">
          <Show when={clearable() && selectedValues().length > 0}>
            <button
              type="button"
              aria-label="Clear selection"
              title="Clear all"
              onClick={clearAll}
              class="inline-flex h-5 w-5 items-center justify-center rounded text-text-tertiary hover:bg-bg-surface-2 hover:text-text-primary cursor-pointer"
            >
              ×
            </button>
          </Show>
          <ChevronDownIcon
            size={13}
            class={_CN(
              "text-text-tertiary transition-transform duration-[160ms]",
              isOpen() && "rotate-180"
            )}
          />
        </div>
      </div>

      <Show when={isOpen() && !isServer && typeof document !== "undefined"}>
        <Portal mount={document.body}>
          <div
            ref={(node) => setContentEl(node)}
            role="listbox"
            aria-multiselectable={isMultiple() ? "true" : "false"}
            class="max-h-64 overflow-y-auto rounded-lg border border-border-strong bg-bg-surface p-1.5 text-xs text-text-primary"
          >
            <Show when={searchable() && !isMultiple()}>
              <div class="mb-1.5 border-b border-border-subtle pb-1.5">
                <input
                  ref={(el) => (inputEl = el)}
                  type="text"
                  value={query()}
                  onInput={(e) => {
                    setQuery(e.currentTarget.value);
                    setHighlightedIndex(0);
                  }}
                  onKeyDown={onInputKeyDown}
                  placeholder={props.searchPlaceholder ?? "Search options..."}
                  class="w-full rounded-md border border-border bg-bg-surface-2 px-2.5 py-1.5 text-xs text-text-primary placeholder:text-text-tertiary outline-none focus:border-primary-500"
                />
              </div>
            </Show>

            <Show
              when={filteredOptions().length > 0 || canCreate()}
              fallback={
                <p class="px-3 py-3 text-center text-xs text-text-tertiary">
                  No matching options.
                </p>
              }
            >
              <For each={filteredOptions()}>
                {(opt, idx) => {
                  const selected = () => selectedValues().includes(opt.value);
                  const active = () => highlightedIndex() === idx();
                  const showGroup = () =>
                    Boolean(opt.group) &&
                    (idx() === 0 || filteredOptions()[idx() - 1]?.group !== opt.group);

                  return (
                    <>
                      <Show when={showGroup()}>
                        <div class="px-2.5 pb-1 pt-2 text-[10px] font-semibold uppercase tracking-wider text-text-tertiary">
                          {opt.group}
                        </div>
                      </Show>
                      <button
                        type="button"
                        role="option"
                        disabled={opt.disabled}
                        aria-selected={selected() ? "true" : "false"}
                        onMouseEnter={() => setHighlightedIndex(idx())}
                        onClick={() => toggleOption(opt)}
                        class={_CN(
                          "flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-left transition-colors duration-[120ms]",
                          opt.disabled
                            ? "cursor-not-allowed opacity-45"
                            : selected()
                              ? "bg-primary-subtle-bg text-primary-600 dark:text-primary-300 font-medium cursor-pointer"
                              : active()
                                ? "bg-bg-surface-2 text-text-primary cursor-pointer"
                                : "text-text-secondary hover:bg-bg-surface-2 hover:text-text-primary cursor-pointer"
                        )}
                      >
                        <div class="min-w-0 flex-1">
                          <div class="truncate">{opt.label}</div>
                          <Show when={opt.description}>
                            <div class="truncate text-[11px] text-text-tertiary">
                              {opt.description}
                            </div>
                          </Show>
                        </div>
                        <Show when={selected()}>
                          <svg
                            width="13"
                            height="13"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            stroke-width="2.4"
                            stroke-linecap="round"
                            stroke-linejoin="round"
                            class="shrink-0"
                            aria-hidden="true"
                          >
                            <polyline points="20 6 9 17 4 12" />
                          </svg>
                        </Show>
                      </button>
                    </>
                  );
                }}
              </For>

              <Show when={canCreate()}>
                <button
                  type="button"
                  onClick={handleCreate}
                  class="mt-1 flex w-full items-center gap-1.5 rounded-md border border-dashed border-primary-subtle-border bg-primary-subtle-bg/60 px-2.5 py-1.5 text-left text-xs font-medium text-primary-600 dark:text-primary-300 hover:bg-primary-subtle-bg cursor-pointer"
                >
                  <span>Create "{query().trim()}"</span>
                </button>
              </Show>
            </Show>
          </div>
        </Portal>
      </Show>
    </div>
  );
}

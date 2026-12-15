import { createEffect, createMemo, createSignal, For, Show } from "solid-js";
import { isServer, Portal } from "@solidjs/web";
import { createFloatingPopper } from "../../../reactive/createFloatingPopper";
import { createOutsideClick } from "../../../reactive/createOutsideClick";
import { _CN } from "../../../utils/cn";
import { ChevronDownIcon } from "../../_icons/chevronDown";
import { ChevronLeftIcon } from "../../_icons/chevronLeft";
import { ChevronRightIcon } from "../../_icons/chevronRight";
import { buildMonthCells, isAfterDay, isBeforeDay, isSameDay, startOfDay } from "./utils";
import { formatTimeValue, TimePicker, type TimeValue } from "../timePicker";

export interface DateRangeValue {
  start: Date | null;
  end: Date | null;
}

export interface DatePickerProps {
  mode?: "single" | "range" | "multiple" | "month" | "datetime";
  inline?: boolean;
  presets?: boolean;
  clearable?: boolean;
  disabled?: boolean;
  timeFormat?: "12h" | "24h";
  minDate?: Date;
  maxDate?: Date;
  placeholder?: string;
  value?: Date | null;
  defaultValue?: Date | null;
  onChange?: (date: Date | null) => void;
  rangeValue?: DateRangeValue;
  defaultRangeValue?: DateRangeValue;
  onRangeChange?: (range: DateRangeValue) => void;
  multipleValue?: Date[];
  defaultMultipleValue?: Date[];
  onMultipleChange?: (dates: Date[]) => void;
  class?: string;
}

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function formatDateShort(d: Date): string {
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

function addDays(base: Date, days: number): Date {
  const next = new Date(base);
  next.setDate(next.getDate() + days);
  return next;
}

/**
 * Multi-mode DatePicker supporting Single, Range, Multiple dates, Month/Year,
 * and combined DateTime modes with optional presets and inline or portaled popover.
 */
export function DatePicker(props: DatePickerProps) {
  const mode = () => props.mode ?? "single";
  const timeFormat = () => props.timeFormat ?? "24h";
  const clearable = () => props.clearable ?? true;

  const [internalSingle, setInternalSingle] = createSignal<Date | null>(props.defaultValue ?? null);
  const [internalRange, setInternalRange] = createSignal<DateRangeValue>(
    props.defaultRangeValue ?? { start: null, end: null }
  );
  const [internalMulti, setInternalMulti] = createSignal<Date[]>(props.defaultMultipleValue ?? []);
  const [hoverDay, setHoverDay] = createSignal<Date | null>(null);
  const [isOpen, setIsOpen] = createSignal(false);
  const [triggerEl, setTriggerEl] = createSignal<HTMLElement>();
  const [contentEl, setContentEl] = createSignal<HTMLElement>();

  const singleVal = () => (props.value !== undefined ? props.value : internalSingle());
  const rangeVal = () => (props.rangeValue !== undefined ? props.rangeValue : internalRange());
  const multiVal = () => (props.multipleValue !== undefined ? props.multipleValue : internalMulti());

  const [viewMonth, setViewMonth] = createSignal<Date>(() => {
    const seed = singleVal() ?? rangeVal().start ?? multiVal()[0] ?? new Date();
    return new Date(seed.getFullYear(), seed.getMonth(), 1);
  });

  const commitSingle = (next: Date | null) => {
    if (props.value === undefined) setInternalSingle(next);
    props.onChange?.(next);
  };

  const commitRange = (next: DateRangeValue) => {
    if (props.rangeValue === undefined) setInternalRange(next);
    props.onRangeChange?.(next);
  };

  const commitMulti = (next: Date[]) => {
    if (props.multipleValue === undefined) setInternalMulti(next);
    props.onMultipleChange?.(next);
  };

  const isDisabledDay = (d: Date) => {
    if (props.minDate && isBeforeDay(d, props.minDate)) return true;
    if (props.maxDate && isAfterDay(d, props.maxDate)) return true;
    return false;
  };

  const handleDayClick = (d: Date) => {
    if (isDisabledDay(d)) return;
    const currentMode = mode();

    if (currentMode === "single") {
      commitSingle(d);
      if (!props.inline) setIsOpen(false);
      return;
    }

    if (currentMode === "datetime") {
      const existing = singleVal();
      const merged = new Date(
        d.getFullYear(),
        d.getMonth(),
        d.getDate(),
        existing ? existing.getHours() : 9,
        existing ? existing.getMinutes() : 0,
        existing ? existing.getSeconds() : 0
      );
      commitSingle(merged);
      return;
    }

    if (currentMode === "multiple") {
      const curr = multiVal();
      const exists = curr.some((item) => isSameDay(item, d));
      const next = exists ? curr.filter((item) => !isSameDay(item, d)) : [...curr, d];
      commitMulti(next);
      return;
    }

    if (currentMode === "range") {
      const curr = rangeVal();
      if (!curr.start || (curr.start && curr.end)) {
        commitRange({ start: d, end: null });
        return;
      }
      if (isBeforeDay(d, curr.start)) {
        commitRange({ start: d, end: curr.start });
      } else {
        commitRange({ start: curr.start, end: d });
      }
      if (!props.inline) setIsOpen(false);
    }
  };

  const handleTimeChange = (nextTime: TimeValue | null) => {
    if (!nextTime) return;
    const base = singleVal() ?? new Date();
    commitSingle(
      new Date(
        base.getFullYear(),
        base.getMonth(),
        base.getDate(),
        nextTime.hours,
        nextTime.minutes,
        nextTime.seconds ?? 0
      )
    );
  };

  const currentTimeValue = createMemo<TimeValue | null>(() => {
    const v = singleVal();
    if (!v) return { hours: 9, minutes: 0, seconds: 0 };
    return { hours: v.getHours(), minutes: v.getMinutes(), seconds: v.getSeconds() };
  });

  const handleClear = (e: MouseEvent) => {
    e.stopPropagation();
    if (props.disabled) return;
    if (mode() === "range") commitRange({ start: null, end: null });
    else if (mode() === "multiple") commitMulti([]);
    else commitSingle(null);
  };

  const triggerDisplay = createMemo(() => {
    const m = mode();
    if (m === "single") {
      const v = singleVal();
      return v ? formatDateShort(v) : "";
    }
    if (m === "month") {
      const v = singleVal();
      return v ? v.toLocaleDateString(undefined, { month: "long", year: "numeric" }) : "";
    }
    if (m === "datetime") {
      const v = singleVal();
      if (!v) return "";
      const timePart = formatTimeValue(
        { hours: v.getHours(), minutes: v.getMinutes(), seconds: v.getSeconds() },
        timeFormat(),
        false
      );
      return `${formatDateShort(v)} · ${timePart}`;
    }
    if (m === "range") {
      const r = rangeVal();
      if (!r.start && !r.end) return "";
      return `${r.start ? formatDateShort(r.start) : "Start"} → ${r.end ? formatDateShort(r.end) : "End"}`;
    }
    const list = multiVal();
    if (list.length === 0) return "";
    if (list.length <= 2) return list.map(formatDateShort).join(", ");
    return `${list.length} dates selected`;
  });

  const isDaySelected = (d: Date) => {
    const m = mode();
    if (m === "single" || m === "datetime") {
      const v = singleVal();
      return v ? isSameDay(d, v) : false;
    }
    if (m === "multiple") {
      return multiVal().some((item) => isSameDay(item, d));
    }
    if (m === "range") {
      const r = rangeVal();
      return Boolean((r.start && isSameDay(d, r.start)) || (r.end && isSameDay(d, r.end)));
    }
    return false;
  };

  const isDayInRange = (d: Date) => {
    if (mode() !== "range") return false;
    const r = rangeVal();
    const start = r.start;
    const end = r.end ?? hoverDay();
    if (!start || !end) return false;
    const min = isBeforeDay(start, end) ? start : end;
    const max = isBeforeDay(start, end) ? end : start;
    return isAfterDay(d, min) && isBeforeDay(d, max);
  };

  const cells = createMemo(() => buildMonthCells(viewMonth()));
  const today = () => startOfDay(new Date());

  createEffect(
    () => [isOpen(), triggerEl(), contentEl()] as const,
    ([open, t, c]) => {
      if (!open || !t || !c) return;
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
      const onEscape = (e: KeyboardEvent) => {
        if (e.key === "Escape") setIsOpen(false);
      };
      document.addEventListener("keydown", onEscape);
      return () => document.removeEventListener("keydown", onEscape);
    }
  );

  createOutsideClick(isOpen, triggerEl, contentEl, () => setIsOpen(false));

  const pickerPanel = () => (
    <div class="flex flex-col gap-3 text-xs text-text-primary sm:flex-row sm:items-stretch">
      <Show when={props.presets && (mode() === "single" || mode() === "range" || mode() === "datetime")}>
        <div class="flex flex-row flex-wrap gap-1 border-b border-border-subtle pb-2 sm:w-32 sm:shrink-0 sm:flex-col sm:border-b-0 sm:border-r sm:pb-0 sm:pr-3">
          <span class="hidden px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-text-tertiary sm:block">
            Quick Select
          </span>
          <Show
            when={mode() === "range"}
            fallback={
              <>
                <button
                  type="button"
                  onClick={() => handleDayClick(new Date())}
                  class="rounded px-2 py-1 text-left text-text-secondary hover:bg-bg-surface-2 hover:text-text-primary cursor-pointer"
                >
                  Today
                </button>
                <button
                  type="button"
                  onClick={() => handleDayClick(addDays(new Date(), 1))}
                  class="rounded px-2 py-1 text-left text-text-secondary hover:bg-bg-surface-2 hover:text-text-primary cursor-pointer"
                >
                  Tomorrow
                </button>
                <button
                  type="button"
                  onClick={() => handleDayClick(addDays(new Date(), 7))}
                  class="rounded px-2 py-1 text-left text-text-secondary hover:bg-bg-surface-2 hover:text-text-primary cursor-pointer"
                >
                  In 7 days
                </button>
              </>
            }
          >
            <button
              type="button"
              onClick={() => {
                const end = new Date();
                commitRange({ start: addDays(end, -6), end });
              }}
              class="rounded px-2 py-1 text-left text-text-secondary hover:bg-bg-surface-2 hover:text-text-primary cursor-pointer"
            >
              Last 7 days
            </button>
            <button
              type="button"
              onClick={() => {
                const end = new Date();
                commitRange({ start: addDays(end, -29), end });
              }}
              class="rounded px-2 py-1 text-left text-text-secondary hover:bg-bg-surface-2 hover:text-text-primary cursor-pointer"
            >
              Last 30 days
            </button>
            <button
              type="button"
              onClick={() => {
                const now = new Date();
                commitRange({
                  start: new Date(now.getFullYear(), now.getMonth(), 1),
                  end: new Date(now.getFullYear(), now.getMonth() + 1, 0),
                });
              }}
              class="rounded px-2 py-1 text-left text-text-secondary hover:bg-bg-surface-2 hover:text-text-primary cursor-pointer"
            >
              This month
            </button>
          </Show>
        </div>
      </Show>

      <div class="w-[264px]">
        <Show
          when={mode() === "month"}
          fallback={
            <>
              <div class="mb-2.5 flex items-center justify-between">
                <button
                  type="button"
                  aria-label="Previous month"
                  onClick={() =>
                    setViewMonth(
                      (v) => new Date(v.getFullYear(), v.getMonth() - 1, 1)
                    )
                  }
                  class="inline-flex h-7 w-7 items-center justify-center rounded-md text-text-secondary hover:bg-bg-surface-2 hover:text-text-primary cursor-pointer"
                >
                  <ChevronLeftIcon size={14} />
                </button>
                <span class="font-medium text-text-primary">
                  {viewMonth().toLocaleDateString(undefined, { month: "long", year: "numeric" })}
                </span>
                <button
                  type="button"
                  aria-label="Next month"
                  onClick={() =>
                    setViewMonth(
                      (v) => new Date(v.getFullYear(), v.getMonth() + 1, 1)
                    )
                  }
                  class="inline-flex h-7 w-7 items-center justify-center rounded-md text-text-secondary hover:bg-bg-surface-2 hover:text-text-primary cursor-pointer"
                >
                  <ChevronRightIcon size={14} />
                </button>
              </div>

              <div class="mb-1.5 grid grid-cols-7 gap-1 text-center text-[11px] font-medium text-text-tertiary">
                <For each={WEEKDAYS}>
                  {(dayLabel) => <span class="flex h-7 w-full items-center justify-center">{dayLabel}</span>}
                </For>
              </div>

              <div role="grid" class="grid grid-cols-7 gap-1">
                <For each={cells()}>
                  {(cell) => (
                    <Show when={cell} fallback={<span class="w-full aspect-square" aria-hidden="true" />}>
                      {(day) => {
                        const selected = () => isDaySelected(day());
                        const inRange = () => isDayInRange(day());
                        const isToday = () => isSameDay(day(), today());
                        const disabled = () => isDisabledDay(day());

                        return (
                          <button
                            type="button"
                            role="gridcell"
                            disabled={disabled()}
                            onMouseEnter={() => mode() === "range" && setHoverDay(day())}
                            onMouseLeave={() => mode() === "range" && setHoverDay(null)}
                            onClick={() => handleDayClick(day())}
                            aria-selected={selected() ? "true" : "false"}
                            class={_CN(
                              "flex w-full aspect-square items-center justify-center rounded-md text-xs tabular-nums transition-colors duration-[110ms]",
                              disabled()
                                ? "cursor-not-allowed text-text-disabled"
                                : selected()
                                  ? "bg-primary-600 text-white font-semibold hover:bg-primary-500 cursor-pointer"
                                  : inRange()
                                    ? "bg-primary-subtle-bg text-primary-600 dark:text-primary-300 cursor-pointer"
                                    : isToday()
                                      ? "border border-primary-subtle-border text-primary-600 dark:text-primary-300 font-medium hover:bg-bg-surface-2 cursor-pointer"
                                      : "text-text-primary hover:bg-bg-surface-2 cursor-pointer"
                            )}
                          >
                            {day().getDate()}
                          </button>
                        );
                      }}
                    </Show>
                  )}
                </For>
              </div>
            </>
          }
        >
          <div class="mb-2.5 flex items-center justify-between">
            <button
              type="button"
              aria-label="Previous year"
              onClick={() =>
                setViewMonth((v) => new Date(v.getFullYear() - 1, v.getMonth(), 1))
              }
              class="inline-flex h-7 w-7 items-center justify-center rounded-md text-text-secondary hover:bg-bg-surface-2 hover:text-text-primary cursor-pointer"
            >
              <ChevronLeftIcon size={14} />
            </button>
            <span class="font-mono text-xs font-semibold text-text-primary">
              {viewMonth().getFullYear()}
            </span>
            <button
              type="button"
              aria-label="Next year"
              onClick={() =>
                setViewMonth((v) => new Date(v.getFullYear() + 1, v.getMonth(), 1))
              }
              class="inline-flex h-7 w-7 items-center justify-center rounded-md text-text-secondary hover:bg-bg-surface-2 hover:text-text-primary cursor-pointer"
            >
              <ChevronRightIcon size={14} />
            </button>
          </div>
          <div class="grid grid-cols-3 gap-1.5">
            <For each={MONTHS}>
              {(label, idx) => {
                const selected = () => {
                  const v = singleVal();
                  return Boolean(
                    v &&
                      v.getFullYear() === viewMonth().getFullYear() &&
                      v.getMonth() === idx()
                  );
                };
                return (
                  <button
                    type="button"
                    onClick={() => {
                      commitSingle(new Date(viewMonth().getFullYear(), idx(), 1));
                      if (!props.inline) setIsOpen(false);
                    }}
                    class={_CN(
                      "rounded-md border px-2 py-2 text-xs font-medium transition-colors cursor-pointer",
                      selected()
                        ? "border-primary-600 bg-primary-600 text-white"
                        : "border-border-subtle bg-bg-surface-2/60 text-text-secondary hover:border-border hover:text-text-primary"
                    )}
                  >
                    {label}
                  </button>
                );
              }}
            </For>
          </div>
        </Show>
      </div>

      <Show when={mode() === "datetime"}>
        <div class="border-t border-border-subtle pt-3 sm:border-l sm:border-t-0 sm:pl-3 sm:pt-0">
          <TimePicker
            inline
            format={timeFormat()}
            value={currentTimeValue()}
            onChange={handleTimeChange}
            class="border-0 p-0"
          />
        </div>
      </Show>
    </div>
  );

  return (
    <Show
      when={!props.inline}
      fallback={
        <div class={_CN("w-fit rounded-lg border border-border bg-bg-surface p-3", props.class)}>
          {pickerPanel()}
        </div>
      }
    >
      <div class={_CN("relative w-full", props.class)}>
        <button
          type="button"
          ref={(el) => setTriggerEl(el)}
          disabled={props.disabled}
          aria-expanded={isOpen() ? "true" : "false"}
          aria-haspopup="dialog"
          onClick={() => setIsOpen((v) => !v)}
          class={_CN(
            "flex min-h-[38px] w-full items-center justify-between gap-2 rounded-md border bg-bg-surface px-3 py-1.5 text-xs transition-colors",
            props.disabled
              ? "cursor-not-allowed border-border-subtle opacity-55"
              : isOpen()
                ? "cursor-pointer border-primary-500"
                : "cursor-pointer border-border hover:border-border-strong"
          )}
        >
          <span class={_CN("truncate", triggerDisplay() ? "text-text-primary" : "text-text-tertiary")}>
            {triggerDisplay() || (props.placeholder ?? "Select date...")}
          </span>
          <span class="flex shrink-0 items-center gap-1">
            <Show when={clearable() && Boolean(triggerDisplay())}>
              <span
                role="button"
                aria-label="Clear date"
                onClick={handleClear}
                class="inline-flex h-4 w-4 items-center justify-center rounded text-text-tertiary hover:bg-bg-surface-2 hover:text-text-primary cursor-pointer"
              >
                ×
              </span>
            </Show>
            <ChevronDownIcon size={13} class={_CN("text-text-tertiary transition-transform", isOpen() && "rotate-180")} />
          </span>
        </button>

        <Show when={isOpen() && !isServer && typeof document !== "undefined"}>
          <Portal mount={document.body}>
            <div
              ref={(node) => setContentEl(node)}
              role="dialog"
              aria-label="Date picker"
              class="rounded-lg border border-border-strong bg-bg-surface p-3"
            >
              {pickerPanel()}
            </div>
          </Portal>
        </Show>
      </div>
    </Show>
  );
}

import { createEffect, createMemo, createSignal, For, Show } from "solid-js";
import { isServer, Portal } from "@solidjs/web";
import { createFloatingPopper } from "../../../reactive/createFloatingPopper";
import { createOutsideClick } from "../../../reactive/createOutsideClick";
import { _CN } from "../../../utils/cn";
import { ChevronDownIcon } from "../../_icons/chevronDown";

export interface TimeValue {
  hours: number; // 0..23
  minutes: number; // 0..59
  seconds?: number; // 0..59
}

export interface TimeRangeValue {
  start: TimeValue | null;
  end: TimeValue | null;
}

export interface TimePickerProps {
  mode?: "single" | "range";
  format?: "12h" | "24h";
  variant?: "columns" | "steppers";
  showSeconds?: boolean;
  minuteStep?: number;
  inline?: boolean;
  clearable?: boolean;
  disabled?: boolean;
  placeholder?: string;
  /** what the time is for, said by a screen reader before the time */
  label?: string;
  value?: TimeValue | null;
  defaultValue?: TimeValue | null;
  onChange?: (val: TimeValue | null) => void;
  rangeValue?: TimeRangeValue;
  defaultRangeValue?: TimeRangeValue;
  onRangeChange?: (val: TimeRangeValue) => void;
  class?: string;
}

function pad2(n: number): string {
  return String(Math.max(0, Math.floor(n))).padStart(2, "0");
}

export function formatTimeValue(
  val: TimeValue | null | undefined,
  format: "12h" | "24h" = "24h",
  showSeconds = false
): string {
  if (!val) return "";
  const secs = showSeconds ? `:${pad2(val.seconds ?? 0)}` : "";
  if (format === "24h") {
    return `${pad2(val.hours)}:${pad2(val.minutes)}${secs}`;
  }
  const period = val.hours >= 12 ? "PM" : "AM";
  const h12 = val.hours % 12 === 0 ? 12 : val.hours % 12;
  return `${pad2(h12)}:${pad2(val.minutes)}${secs} ${period}`;
}

function clampTime(t: TimeValue): TimeValue {
  return {
    hours: ((t.hours % 24) + 24) % 24,
    minutes: ((t.minutes % 60) + 60) % 60,
    seconds: t.seconds !== undefined ? ((t.seconds % 60) + 60) % 60 : 0,
  };
}

/**
 * Multi-mode TimePicker supporting 12h/24h formats, optional seconds,
 * scrollable column or stepper controls, quick presets, and single/range modes.
 */
export function TimePicker(props: TimePickerProps) {
  const mode = () => props.mode ?? "single";
  const format = () => props.format ?? "24h";
  const variant = () => props.variant ?? "columns";
  const showSeconds = () => Boolean(props.showSeconds);
  const minuteStep = () => Math.max(1, props.minuteStep ?? 5);
  const clearable = () => props.clearable ?? true;

  const [internalSingle, setInternalSingle] = createSignal<TimeValue | null>(
    props.defaultValue ?? { hours: 9, minutes: 0, seconds: 0 }
  );
  const [internalRange, setInternalRange] = createSignal<TimeRangeValue>(
    props.defaultRangeValue ?? {
      start: { hours: 9, minutes: 0, seconds: 0 },
      end: { hours: 17, minutes: 0, seconds: 0 },
    }
  );
  const [activeRangeEdge, setActiveRangeEdge] = createSignal<"start" | "end">("start");
  const [isOpen, setIsOpen] = createSignal(false);
  const [triggerEl, setTriggerEl] = createSignal<HTMLElement>();
  const [contentEl, setContentEl] = createSignal<HTMLElement>();

  const singleVal = () => (props.value !== undefined ? props.value : internalSingle());
  const rangeVal = () => (props.rangeValue !== undefined ? props.rangeValue : internalRange());

  const activeTime = createMemo<TimeValue>(() => {
    if (mode() === "range") {
      const edge = activeRangeEdge() === "start" ? rangeVal().start : rangeVal().end;
      return edge ?? { hours: 9, minutes: 0, seconds: 0 };
    }
    return singleVal() ?? { hours: 9, minutes: 0, seconds: 0 };
  });

  const commitTime = (next: TimeValue) => {
    const clean = clampTime(next);
    if (mode() === "range") {
      const curr = rangeVal();
      const updated: TimeRangeValue =
        activeRangeEdge() === "start"
          ? { start: clean, end: curr.end }
          : { start: curr.start, end: clean };
      if (props.rangeValue === undefined) setInternalRange(updated);
      props.onRangeChange?.(updated);
      return;
    }
    if (props.value === undefined) setInternalSingle(clean);
    props.onChange?.(clean);
  };

  const handleClear = (e: Event) => {
    e.stopPropagation();
    if (props.disabled) return;
    if (mode() === "range") {
      const cleared = { start: null, end: null };
      if (props.rangeValue === undefined) setInternalRange(cleared);
      props.onRangeChange?.(cleared);
      return;
    }
    if (props.value === undefined) setInternalSingle(null);
    props.onChange?.(null);
  };

  /** closes the panel and gives the focus back to the field, so the keyboard goes on from there */
  const closePanel = () => {
    setIsOpen(false);
    triggerEl()?.focus();
  };
  /** In a column: up, down, Home and End move, left and right go to the next column, Enter picks (a button's own work). Tab stays inside the open panel. */
  const onPanelKey = (e: KeyboardEvent) => {
    const at = document.activeElement as HTMLElement | null;
    const col = at?.closest<HTMLElement>("[data-time-column]");
    const inCol = (c: Element) => [...c.querySelectorAll<HTMLElement>("button")];
    let to: HTMLElement | undefined;
    if (col && at && ["ArrowUp", "ArrowDown", "Home", "End", "ArrowLeft", "ArrowRight"].includes(e.key)) {
      const all = inCol(col);
      const i = all.indexOf(at);
      if (e.key === "Home") to = all[0];
      else if (e.key === "End") to = all[all.length - 1];
      else if (e.key === "ArrowUp" || e.key === "ArrowDown") to = all[(i + (e.key === "ArrowUp" ? -1 : 1) + all.length) % all.length];
      else {
        const cols = [...col.parentElement!.querySelectorAll("[data-time-column]")];
        const next = cols[cols.indexOf(col) + (e.key === "ArrowLeft" ? -1 : 1)];
        to = next && (inCol(next).find((b) => b.tabIndex === 0) ?? inCol(next)[0]);
      }
      e.preventDefault();
    } else if (e.key === "Tab" && contentEl()) {
      const stops = inCol(contentEl()!).filter((b) => b.tabIndex >= 0);
      const edge = e.shiftKey ? stops[0] : stops[stops.length - 1];
      if (at !== edge) return;
      e.preventDefault();
      to = e.shiftKey ? stops[stops.length - 1] : stops[0];
    }
    to?.focus();
  };
  /** the one button of a column that Tab reaches: the chosen one, or the first when the time is between two */
  const stop = (value: number, chosen: number, all: number[]) => ((all.includes(chosen) ? value === chosen : value === all[0]) ? 0 : -1);

  const hourOptions = createMemo(() =>
    format() === "12h"
      ? Array.from({ length: 12 }, (_, i) => (i === 0 ? 12 : i))
      : Array.from({ length: 24 }, (_, i) => i)
  );

  const minuteOptions = createMemo(() => {
    const step = minuteStep();
    const list: number[] = [];
    for (let m = 0; m < 60; m += step) list.push(m);
    return list;
  });

  const secondOptions = createMemo(() => {
    const list: number[] = [];
    for (let s = 0; s < 60; s += 5) list.push(s);
    return list;
  });

  const isPM = () => activeTime().hours >= 12;
  const displayHour12 = () => {
    const h = activeTime().hours % 12;
    return h === 0 ? 12 : h;
  };

  const setHour = (selected: number) => {
    const curr = activeTime();
    if (format() === "24h") {
      commitTime({ ...curr, hours: selected });
      return;
    }
    const base12 = selected % 12;
    commitTime({ ...curr, hours: isPM() ? base12 + 12 : base12 });
  };

  const setPeriod = (period: "AM" | "PM") => {
    const curr = activeTime();
    const h12 = curr.hours % 12;
    commitTime({ ...curr, hours: period === "PM" ? h12 + 12 : h12 });
  };

  const stepSegment = (field: "hours" | "minutes" | "seconds", delta: number) => {
    const curr = activeTime();
    if (field === "hours") commitTime({ ...curr, hours: curr.hours + delta });
    if (field === "minutes") commitTime({ ...curr, minutes: curr.minutes + delta });
    if (field === "seconds") commitTime({ ...curr, seconds: (curr.seconds ?? 0) + delta });
  };

  const triggerLabel = createMemo(() => {
    if (mode() === "range") {
      const r = rangeVal();
      if (!r.start && !r.end) return "";
      const s = r.start ? formatTimeValue(r.start, format(), showSeconds()) : "--:--";
      const e = r.end ? formatTimeValue(r.end, format(), showSeconds()) : "--:--";
      return `${s} → ${e}`;
    }
    return formatTimeValue(singleVal(), format(), showSeconds());
  });

  createEffect(
    () => [isOpen(), triggerEl(), contentEl()] as const,
    ([open, t, c]) => {
      if (!open || !t || !c) return;
      const undo = createFloatingPopper(() => t, () => c, "bottom-start", 6);
      // the chosen time is in sight in its column, and the keyboard starts at the hour
      const chosen = [...c.querySelectorAll<HTMLElement>("[data-time-column] button[tabindex='0']")];
      for (const b of chosen) b.parentElement!.scrollTop = b.offsetTop - b.parentElement!.offsetTop - 60;
      (chosen[0] ?? c.querySelector<HTMLElement>("button"))?.focus({ preventScroll: true });
      return undo;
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
        if (e.key === "Escape") closePanel();
      };
      document.addEventListener("keydown", onEscape);
      return () => document.removeEventListener("keydown", onEscape);
    }
  );

  createOutsideClick(isOpen, triggerEl, contentEl, () => setIsOpen(false));

  const panelBody = () => (
    <div class="flex flex-col gap-2.5 text-xs text-text-primary" onKeyDown={onPanelKey}>
      <Show when={mode() === "range"}>
        <div class="grid grid-cols-2 gap-1 rounded-md border border-border-subtle bg-bg-surface-2 p-1">
          <button
            type="button"
            onClick={() => setActiveRangeEdge("start")}
            class={_CN(
              "rounded px-2 py-1 text-left transition-colors cursor-pointer",
              activeRangeEdge() === "start"
                ? "bg-primary-600 text-white"
                : "text-text-secondary hover:text-text-primary"
            )}
          >
            <div class="text-[10px] opacity-80">Start</div>
            <div class="font-mono font-medium">
              {rangeVal().start ? formatTimeValue(rangeVal().start, format(), showSeconds()) : "--:--"}
            </div>
          </button>
          <button
            type="button"
            onClick={() => setActiveRangeEdge("end")}
            class={_CN(
              "rounded px-2 py-1 text-left transition-colors cursor-pointer",
              activeRangeEdge() === "end"
                ? "bg-primary-600 text-white"
                : "text-text-secondary hover:text-text-primary"
            )}
          >
            <div class="text-[10px] opacity-80">End</div>
            <div class="font-mono font-medium">
              {rangeVal().end ? formatTimeValue(rangeVal().end, format(), showSeconds()) : "--:--"}
            </div>
          </button>
        </div>
      </Show>

      <Show
        when={variant() === "columns"}
        fallback={
          <div class="flex items-center justify-center gap-2 py-2">
            <div class="flex flex-col items-center gap-1">
              <button
                type="button"
                aria-label="Increment hour"
                onClick={() => stepSegment("hours", 1)}
                class="h-7 w-11 rounded border border-border bg-bg-surface-2 text-text-secondary hover:text-text-primary cursor-pointer"
              >
                +
              </button>
              <div class="flex h-9 w-11 items-center justify-center rounded border border-border bg-bg-base font-mono text-sm font-semibold">
                {pad2(format() === "12h" ? displayHour12() : activeTime().hours)}
              </div>
              <button
                type="button"
                aria-label="Decrement hour"
                onClick={() => stepSegment("hours", -1)}
                class="h-7 w-11 rounded border border-border bg-bg-surface-2 text-text-secondary hover:text-text-primary cursor-pointer"
              >
                -
              </button>
            </div>

            <span class="font-mono text-base font-bold text-text-tertiary">:</span>

            <div class="flex flex-col items-center gap-1">
              <button
                type="button"
                aria-label="Increment minute"
                onClick={() => stepSegment("minutes", minuteStep())}
                class="h-7 w-11 rounded border border-border bg-bg-surface-2 text-text-secondary hover:text-text-primary cursor-pointer"
              >
                +
              </button>
              <div class="flex h-9 w-11 items-center justify-center rounded border border-border bg-bg-base font-mono text-sm font-semibold">
                {pad2(activeTime().minutes)}
              </div>
              <button
                type="button"
                aria-label="Decrement minute"
                onClick={() => stepSegment("minutes", -minuteStep())}
                class="h-7 w-11 rounded border border-border bg-bg-surface-2 text-text-secondary hover:text-text-primary cursor-pointer"
              >
                -
              </button>
            </div>

            <Show when={showSeconds()}>
              <span class="font-mono text-base font-bold text-text-tertiary">:</span>
              <div class="flex flex-col items-center gap-1">
                <button
                  type="button"
                  aria-label="Increment second"
                  onClick={() => stepSegment("seconds", 1)}
                  class="h-7 w-11 rounded border border-border bg-bg-surface-2 text-text-secondary hover:text-text-primary cursor-pointer"
                >
                  +
                </button>
                <div class="flex h-9 w-11 items-center justify-center rounded border border-border bg-bg-base font-mono text-sm font-semibold">
                  {pad2(activeTime().seconds ?? 0)}
                </div>
                <button
                  type="button"
                  aria-label="Decrement second"
                  onClick={() => stepSegment("seconds", -1)}
                  class="h-7 w-11 rounded border border-border bg-bg-surface-2 text-text-secondary hover:text-text-primary cursor-pointer"
                >
                  -
                </button>
              </div>
            </Show>

            <Show when={format() === "12h"}>
              <div class="ml-1 flex flex-col gap-1">
                <For each={["AM", "PM"] as const}>
                  {(p) => (
                    <button
                      type="button"
                      onClick={() => setPeriod(p)}
                      class={_CN(
                        "rounded border px-2.5 py-1.5 font-mono text-[11px] font-medium cursor-pointer",
                        (p === "PM") === isPM()
                          ? "border-primary-600 bg-primary-600 text-white"
                          : "border-border bg-bg-surface-2 text-text-secondary hover:text-text-primary"
                      )}
                    >
                      {p}
                    </button>
                  )}
                </For>
              </div>
            </Show>
          </div>
        }
      >
        <div class="flex gap-1.5">
          <div data-time-column="" class="flex max-h-44 w-14 flex-col gap-0.5 overflow-y-auto rounded border border-border-subtle bg-bg-base p-1">
            <span class="px-1 py-0.5 text-center font-mono text-[10px] text-text-tertiary">HR</span>
            <For each={hourOptions()}>
              {(hr) => {
                const selected = () =>
                  format() === "12h" ? displayHour12() === hr : activeTime().hours === hr;
                return (
                  <button
                    type="button"
                    onClick={() => setHour(hr)}
                    tabindex={stop(hr, format() === "12h" ? displayHour12() : activeTime().hours, hourOptions())}
                    aria-pressed={selected() ? "true" : "false"}
                    class={_CN(
                      "rounded py-1 text-center font-mono text-xs cursor-pointer",
                      selected()
                        ? "bg-primary-600 text-white font-semibold"
                        : "text-text-secondary hover:bg-bg-surface-2 hover:text-text-primary"
                    )}
                  >
                    {pad2(hr)}
                  </button>
                );
              }}
            </For>
          </div>

          <div data-time-column="" class="flex max-h-44 w-14 flex-col gap-0.5 overflow-y-auto rounded border border-border-subtle bg-bg-base p-1">
            <span class="px-1 py-0.5 text-center font-mono text-[10px] text-text-tertiary">MIN</span>
            <For each={minuteOptions()}>
              {(min) => {
                const selected = () => activeTime().minutes === min;
                return (
                  <button
                    type="button"
                    onClick={() => commitTime({ ...activeTime(), minutes: min })}
                    tabindex={stop(min, activeTime().minutes, minuteOptions())}
                    aria-pressed={selected() ? "true" : "false"}
                    class={_CN(
                      "rounded py-1 text-center font-mono text-xs cursor-pointer",
                      selected()
                        ? "bg-primary-600 text-white font-semibold"
                        : "text-text-secondary hover:bg-bg-surface-2 hover:text-text-primary"
                    )}
                  >
                    {pad2(min)}
                  </button>
                );
              }}
            </For>
          </div>

          <Show when={showSeconds()}>
            <div data-time-column="" class="flex max-h-44 w-14 flex-col gap-0.5 overflow-y-auto rounded border border-border-subtle bg-bg-base p-1">
              <span class="px-1 py-0.5 text-center font-mono text-[10px] text-text-tertiary">SEC</span>
              <For each={secondOptions()}>
                {(sec) => {
                  const selected = () => (activeTime().seconds ?? 0) === sec;
                  return (
                    <button
                      type="button"
                      onClick={() => commitTime({ ...activeTime(), seconds: sec })}
                    tabindex={stop(sec, activeTime().seconds ?? 0, secondOptions())}
                    aria-pressed={selected() ? "true" : "false"}
                      class={_CN(
                        "rounded py-1 text-center font-mono text-xs cursor-pointer",
                        selected()
                          ? "bg-primary-600 text-white font-semibold"
                          : "text-text-secondary hover:bg-bg-surface-2 hover:text-text-primary"
                      )}
                    >
                      {pad2(sec)}
                    </button>
                  );
                }}
              </For>
            </div>
          </Show>

          <Show when={format() === "12h"}>
            <div data-time-column="" class="flex w-12 flex-col gap-1 rounded border border-border-subtle bg-bg-base p-1">
              <For each={["AM", "PM"] as const}>
                {(p) => (
                  <button
                    type="button"
                    onClick={() => setPeriod(p)}
                    tabindex={(p === "PM") === isPM() ? 0 : -1}
                    aria-pressed={(p === "PM") === isPM() ? "true" : "false"}
                    class={_CN(
                      "rounded py-1.5 text-center font-mono text-[11px] font-medium cursor-pointer",
                      (p === "PM") === isPM()
                        ? "bg-primary-600 text-white"
                        : "text-text-secondary hover:bg-bg-surface-2 hover:text-text-primary"
                    )}
                  >
                    {p}
                  </button>
                )}
              </For>
            </div>
          </Show>
        </div>
      </Show>

      <div
        class={_CN(
          "flex items-center gap-1.5 border-t border-border-subtle pt-2",
          props.inline ? "justify-center" : "justify-between"
        )}
      >
        <div class="flex flex-wrap gap-1">
          <button
            type="button"
            onClick={() => {
              const now = new Date();
              commitTime({
                hours: now.getHours(),
                minutes: now.getMinutes(),
                seconds: now.getSeconds(),
              });
            }}
            class="rounded border border-border bg-bg-surface-2 px-2 py-0.5 text-[11px] text-text-secondary hover:text-text-primary cursor-pointer"
          >
            Now
          </button>
          <button
            type="button"
            onClick={() => commitTime({ hours: 9, minutes: 0, seconds: 0 })}
            class="rounded border border-border bg-bg-surface-2 px-2 py-0.5 font-mono text-[11px] text-text-secondary hover:text-text-primary cursor-pointer"
          >
            09:00
          </button>
          <button
            type="button"
            onClick={() => commitTime({ hours: 17, minutes: 30, seconds: 0 })}
            class="rounded border border-border bg-bg-surface-2 px-2 py-0.5 font-mono text-[11px] text-text-secondary hover:text-text-primary cursor-pointer"
          >
            17:30
          </button>
        </div>
        <Show when={!props.inline}>
          <button
            type="button"
            onClick={closePanel}
            class="rounded bg-primary-600 px-2.5 py-0.5 text-[11px] font-medium text-white hover:bg-primary-500 cursor-pointer"
          >
            Done
          </button>
        </Show>
      </div>
    </div>
  );

  return (
    <Show
      when={!props.inline}
      fallback={
        <div class={_CN("w-fit rounded-lg border border-border bg-bg-surface p-3", props.class)}>
          {panelBody()}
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
          aria-label={props.label ? `${props.label}: ${triggerLabel() || (props.placeholder ?? "Select time...")}` : undefined}
          onClick={() => setIsOpen((v) => !v)}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown" && !isOpen()) {
              e.preventDefault();
              setIsOpen(true);
            } else if ((e.key === "Delete" || e.key === "Backspace") && clearable() && triggerLabel()) {
              e.preventDefault();
              handleClear(e);
            }
          }}
          class={_CN(
            "flex h-[38px] w-full items-center justify-between gap-2 rounded-md border bg-bg-surface px-3 text-xs transition-colors",
            props.disabled
              ? "cursor-not-allowed border-border-subtle opacity-55"
              : isOpen()
                ? "cursor-pointer border-primary-500"
                : "cursor-pointer border-border hover:border-border-strong"
          )}
        >
          <span class={_CN("font-mono", triggerLabel() ? "text-text-primary" : "text-text-tertiary")}>
            {triggerLabel() || (props.placeholder ?? "Select time...")}
          </span>
          <span class="flex items-center gap-1">
            <Show when={clearable() && Boolean(triggerLabel())}>
              <span
                role="button"
                aria-label="Clear time"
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
              aria-modal="true"
              aria-label={props.label ?? "Time picker"}
              class="rounded-lg border border-border-strong bg-bg-surface p-3"
            >
              {panelBody()}
            </div>
          </Portal>
        </Show>
      </div>
    </Show>
  );
}

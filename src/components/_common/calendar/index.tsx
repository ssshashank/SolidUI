import { createEffect, createSignal, For, merge, omit, ParentComponent, Show } from "solid-js";
import { Dynamic, type JSX } from "@solidjs/web";
import { As, PolymorphicComponent } from "../../../types";
import { PrimitiveButtonProps, PrimitiveDivProps } from "../../../types/primitive";
import { _CN } from "../../../utils/cn";
import { ChevronDownIcon } from "../../_icons/chevronDown";
import { ChevronLeftIcon } from "../../_icons/chevronLeft";
import { ChevronRightIcon } from "../../_icons/chevronRight";
import Container from "../container";
import { Label } from "../label";
import { Popover, PopoverContent, usePopover } from "../popover";
import { CalendarContext, useCalendar } from "./context";
import { buildMonthCells, isAfterDay, isBeforeDay, isSameDay, startOfDay } from "./utils";

type CalendarRootProps = {
  children?: JSX.Element;
  value?: Date | null;
  defaultValue?: Date | null;
  onChange?: (date: Date) => void;
  minDate?: Date;
  maxDate?: Date;
  placeholder?: string;
  defaultViewMonth?: Date;
};

type MergedCalendarRootProps = CalendarRootProps & {
  placeholder: string;
  defaultValue: Date | null;
};

const CalendarRootInner: ParentComponent<{ merged: MergedCalendarRootProps }> = (props) => {
  const popover = usePopover();
  const [internalValue, setInternalValue] = createSignal<Date | null>(null);

  const value = () => (props.merged.value !== undefined ? props.merged.value : internalValue());
  const [viewMonth, setViewMonth] = createSignal<Date>(() => {
    const v = value() ?? props.merged.defaultValue;
    if (v) return new Date(v.getFullYear(), v.getMonth(), 1);
    return props.merged.defaultViewMonth ?? new Date();
  });
  const minDate = () => props.merged.minDate;
  const maxDate = () => props.merged.maxDate;
  const placeholder = () => props.merged.placeholder;

  const setValue = (d: Date) => {
    props.merged.onChange?.(d);
    if (props.merged.value === undefined) setInternalValue(d);
    popover.close();
  };

  const goPrevMonth = () => {
    const v = viewMonth();
    setViewMonth(new Date(v.getFullYear(), v.getMonth() - 1, 1));
  };

  const goNextMonth = () => {
    const v = viewMonth();
    setViewMonth(new Date(v.getFullYear(), v.getMonth() + 1, 1));
  };

  return (
    <CalendarContext
      value={{
        isOpen: popover.isOpen,
        toggle: popover.toggle,
        open: popover.open,
        close: popover.close,
        trigger: popover.trigger,
        content: popover.content,
        setTrigger: popover.setTrigger,
        setContent: popover.setContent,
        value,
        setValue,
        viewMonth,
        setViewMonth,
        goPrevMonth,
        goNextMonth,
        minDate,
        maxDate,
        placeholder,
      }}
    >
      {props.children}
    </CalendarContext>
  );
};

const CalendarRoot: ParentComponent<CalendarRootProps> = (props) => {
  const merged = merge({ placeholder: "Select date", defaultValue: null as Date | null }, props);

  return (
    <Popover>
      <CalendarRootInner merged={merged as MergedCalendarRootProps}>
        {merged.children}
      </CalendarRootInner>
    </Popover>
  );
};

interface CalendarTriggerBaseProps extends PrimitiveButtonProps, As {
  children?: JSX.Element;
  ref?: (el: HTMLElement) => void;
  style?: string;
}
type CalendarTriggerProps = PolymorphicComponent<CalendarTriggerBaseProps, "button">;

const CalendarTrigger = (props: CalendarTriggerProps) => {
  const rest = omit(props, "as", "ref", "style", "children", "class");
  const ctx = useCalendar();

  return (
    <Dynamic
      component={props.as || "button"}
      type="button"
      ref={(el: HTMLButtonElement) => {
        ctx.setTrigger(el);
        props.ref?.(el);
      }}
      aria-haspopup="dialog"
      role="combobox"
      aria-expanded={ctx.isOpen() ? "true" : "false"}
      aria-autocomplete="none"
      data-state={ctx.isOpen() ? "open" : "closed"}
      onClick={ctx.toggle}
      class={_CN(
        "flex items-center justify-between gap-2 cursor-pointer px-3 py-1.5 rounded-md border border-border bg-bg-surface text-sm w-full outline-none transition-colors hover:border-border-strong",
        props.style,
        props.class
      )}
      {...rest}
    >
      <Show
        when={props.children}
        fallback={
          <>
            <CalendarPlaceholder>{ctx.placeholder()}</CalendarPlaceholder>
            <ChevronDownIcon size={14} class="shrink-0 text-text-tertiary" />
          </>
        }
      >
        {props.children}
      </Show>
    </Dynamic>
  );
};

interface CalendarPlaceholderBaseProps extends PrimitiveDivProps, As {
  children?: JSX.Element;
  style?: string;
  ref?: (el: HTMLElement) => void;
}
type CalendarPlaceholderProps = PolymorphicComponent<CalendarPlaceholderBaseProps, "div">;

const CalendarPlaceholder = (props: CalendarPlaceholderProps) => {
  const rest = omit(props, "children", "ref", "style", "as", "class");
  const ctx = useCalendar();

  const displayValue = () => {
    const v = ctx.value();
    if (!v) return null;
    return v.toLocaleDateString(undefined, { dateStyle: "medium" });
  };

  return (
    <Dynamic
      component={props.as || "div"}
      ref={props.ref}
      class={_CN(ctx.value() ? "text-text-primary" : "text-text-tertiary", props.style, props.class)}
      {...rest}
    >
      {displayValue() ?? props.children}
    </Dynamic>
  );
};

interface CalendarBodyBaseProps extends PrimitiveDivProps, As {
  children?: JSX.Element;
  ref?: (el: HTMLElement) => void;
  style?: string;
}
type CalendarBodyProps = PolymorphicComponent<CalendarBodyBaseProps, "div">;

const CalendarBody = (props: CalendarBodyProps) => {
  const rest = omit(props, "children", "style", "ref", "as", "class");

  return (
    <PopoverContent
      as={props.as}
      ref={props.ref}
      role="dialog"
      aria-modal="true"
      aria-label="Calendar"
      style={_CN(
        "m-0 p-3 bg-bg-surface border border-border-strong rounded-lg min-w-[276px] text-text-primary",
        props.style,
        props.class
      )}
      {...rest}
    >
      {props.children}
    </PopoverContent>
  );
};

const weekdayLabels = () => {
  const d0 = new Date(2024, 0, 7);
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(d0);
    d.setDate(d0.getDate() + i);
    return d.toLocaleDateString(undefined, { weekday: "short" });
  });
};

const CalendarWeekdays: ParentComponent<{ style?: string }> = (props) => (
  <div class={_CN("grid grid-cols-7 gap-1 text-center text-[11px] font-medium text-text-tertiary mb-1.5", props.style)}>
    <For each={weekdayLabels()}>{(w) => <span>{w}</span>}</For>
  </div>
);

const CalendarNav: ParentComponent<{ style?: string }> = (props) => {
  const ctx = useCalendar();
  const [monthOpen, setMonthOpen] = createSignal(false);
  const [yearOpen, setYearOpen] = createSignal(false);
  let navMenusRef: HTMLDivElement | undefined;

  const monthLabels = () =>
    Array.from({ length: 12 }, (_, monthIndex) =>
      new Date(2024, monthIndex, 1).toLocaleDateString(undefined, { month: "long" })
    );

  const yearOptions = () => {
    const minYear = ctx.minDate()?.getFullYear();
    const maxYear = ctx.maxDate()?.getFullYear();
    const currentYear = ctx.viewMonth().getFullYear();
    const startYear = minYear ?? currentYear - 50;
    const endYear = maxYear ?? currentYear + 20;
    return Array.from({ length: endYear - startYear + 1 }, (_, i) => startYear + i);
  };

  const pickMonth = (monthIndex: number) => {
    const current = ctx.viewMonth();
    ctx.setViewMonth(new Date(current.getFullYear(), monthIndex, 1));
    setMonthOpen(false);
  };

  const pickYear = (year: number) => {
    const current = ctx.viewMonth();
    ctx.setViewMonth(new Date(year, current.getMonth(), 1));
    setYearOpen(false);
  };

  createEffect(
    () => monthOpen() || yearOpen(),
    (anyOpen) => {
      if (!anyOpen) return;
      const onDocClick = (e: MouseEvent) => {
        const target = e.target as Node;
        if (navMenusRef && !navMenusRef.contains(target)) {
          setMonthOpen(false);
          setYearOpen(false);
        }
      };
      document.addEventListener("mousedown", onDocClick);
      return () => document.removeEventListener("mousedown", onDocClick);
    }
  );

  const navControlClass =
    "h-8 rounded-md bg-transparent px-2 text-xs font-medium text-text-primary border border-transparent outline-none hover:bg-bg-surface-2 hover:border-border cursor-pointer";

  const menuListClass =
    "absolute left-0 top-full z-20 mt-1 max-h-48 overflow-y-auto rounded-md border border-border-strong bg-bg-surface py-1";

  const menuItemClass = (selected: boolean) =>
    _CN(
      "w-full px-3 py-1.5 text-left text-xs hover:bg-bg-surface-2 cursor-pointer",
      selected ? "bg-primary-subtle-bg font-medium text-primary-600 dark:text-primary-300" : "text-text-secondary"
    );

  const selectedMonth = () => ctx.viewMonth().getMonth();
  const selectedYear = () => ctx.viewMonth().getFullYear();
  const selectedMonthLabel = () => monthLabels()[selectedMonth()];

  return (
    <div class={_CN("flex items-center justify-between mb-2.5", props.style)}>
      <button
        type="button"
        class="inline-flex h-7 w-7 items-center justify-center rounded-md text-text-secondary hover:bg-bg-surface-2 hover:text-text-primary cursor-pointer"
        onClick={ctx.goPrevMonth}
        aria-label="Previous month"
      >
        <ChevronLeftIcon size={14} />
      </button>

      <div class="flex items-center gap-1" ref={(el) => { navMenusRef = el; }}>
        <div class="relative">
          <button
            type="button"
            aria-haspopup="listbox"
            aria-expanded={monthOpen() ? "true" : "false"}
            aria-label="Select month"
            class={_CN(navControlClass, "inline-flex items-center gap-1")}
            onClick={() => {
              setYearOpen(false);
              setMonthOpen((open) => !open);
            }}
          >
            {selectedMonthLabel()}
            <ChevronDownIcon size={12} class="opacity-65" />
          </button>
          <Show when={monthOpen()}>
            <div role="listbox" aria-label="Month" class={_CN(menuListClass, "min-w-[7rem]")}>
              <For each={monthLabels()}>
                {(monthLabel, monthIndex) => (
                  <button
                    type="button"
                    role="option"
                    aria-selected={monthIndex() === selectedMonth() ? "true" : "false"}
                    class={menuItemClass(monthIndex() === selectedMonth())}
                    onClick={() => pickMonth(monthIndex())}
                  >
                    {monthLabel}
                  </button>
                )}
              </For>
            </div>
          </Show>
        </div>

        <div class="relative">
          <button
            type="button"
            aria-haspopup="listbox"
            aria-expanded={yearOpen() ? "true" : "false"}
            aria-label="Select year"
            class={_CN(navControlClass, "inline-flex items-center gap-1 font-mono")}
            onClick={() => {
              setMonthOpen(false);
              setYearOpen((open) => !open);
            }}
          >
            {selectedYear()}
            <ChevronDownIcon size={12} class="opacity-65" />
          </button>
          <Show when={yearOpen()}>
            <div role="listbox" aria-label="Year" class={_CN(menuListClass, "min-w-[5.25rem]")}>
              <For each={yearOptions()}>
                {(year) => (
                  <button
                    type="button"
                    role="option"
                    aria-selected={year === selectedYear() ? "true" : "false"}
                    class={menuItemClass(year === selectedYear())}
                    onClick={() => pickYear(year)}
                  >
                    {year}
                  </button>
                )}
              </For>
            </div>
          </Show>
        </div>
      </div>

      <button
        type="button"
        class="inline-flex h-7 w-7 items-center justify-center rounded-md text-text-secondary hover:bg-bg-surface-2 hover:text-text-primary cursor-pointer"
        onClick={ctx.goNextMonth}
        aria-label="Next month"
      >
        <ChevronRightIcon size={14} />
      </button>
    </div>
  );
};

const CalendarGrid: ParentComponent<{ style?: string }> = (props) => {
  const ctx = useCalendar();
  const cells = () => buildMonthCells(ctx.viewMonth());
  const today = () => startOfDay(new Date());

  const disabled = (d: Date) => {
    const min = ctx.minDate();
    const max = ctx.maxDate();
    if (min && isBeforeDay(d, min)) return true;
    if (max && isAfterDay(d, max)) return true;
    return false;
  };

  return (
    <div role="grid" class={_CN("grid grid-cols-7 gap-1", props.style)} aria-readonly="true">
      <For each={cells()}>
        {(cell) => (
          <Show when={cell} fallback={<span class="aspect-square" aria-hidden="true" />}>
            {(day) => {
              const selected = () => {
                const v = ctx.value();
                return v ? isSameDay(day(), v) : false;
              };
              const isToday = () => isSameDay(day(), today());
              const isDisabled = () => disabled(day());

              return (
                <button
                  type="button"
                  role="gridcell"
                  disabled={isDisabled()}
                  class={_CN(
                    "aspect-square text-xs rounded-md flex items-center justify-center outline-none transition-colors duration-[120ms]",
                    isDisabled()
                      ? "text-text-disabled cursor-not-allowed"
                      : selected()
                        ? "bg-primary-600 text-white font-semibold hover:bg-primary-500 cursor-pointer"
                        : isToday()
                          ? "border border-primary-subtle-border bg-primary-subtle-bg text-primary-600 dark:text-primary-300 font-medium cursor-pointer"
                          : "text-text-primary hover:bg-bg-surface-2 cursor-pointer"
                  )}
                  aria-selected={selected() ? "true" : "false"}
                  aria-current={isToday() ? "date" : undefined}
                  onClick={() => !isDisabled() && ctx.setValue(day())}
                >
                  {day().getDate()}
                </button>
              );
            }}
          </Show>
        )}
      </For>
    </div>
  );
};

const CalendarPanel: ParentComponent<{ style?: string }> = (props) => (
  <div class={props.style}>
    <CalendarNav />
    <CalendarWeekdays />
    <CalendarGrid />
  </div>
);

const Calendar = {
  Root: CalendarRoot,
  Trigger: CalendarTrigger,
  Body: CalendarBody,
  Label,
  Container,
  Icon: Container,
  Placeholder: CalendarPlaceholder,
  Nav: CalendarNav,
  Weekdays: CalendarWeekdays,
  Grid: CalendarGrid,
  Panel: CalendarPanel,
};

export { Calendar };
export type { CalendarRootProps };

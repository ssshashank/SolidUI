import { As, PolymorphicComponent } from "../../../types";
import { PrimitiveButtonProps, PrimitiveDivProps } from "../../../types/primitive";
import { _CN } from "../../../utils/cn";
import { attachMotionPress } from "../../../utils/motion";
import { firstHtml } from "../../../utils/firstHtml";
import { ParentComponent, omit, createSignal, createEffect, onCleanup, onSettled, Show, untrack } from "solid-js";
import { Dynamic } from "@solidjs/web";
import { JSX } from "@solidjs/web/jsx-runtime";
import { TabsContext, TabRecord, useTabs } from "./context";
import { Button } from "../button";

type TabsType = {
  children?: JSX.Element;
  defaultValue?: string;
  orientation?: "horizontal" | "vertical";
  lockedTabs?: string[];
};

const Tabs: ParentComponent<TabsType> = (props) => {
  const [activeTab, setActiveTab] = createSignal<string>(props?.defaultValue || "");
  const [tabs, setTabs] = createSignal<TabRecord[]>([]);
  const [orientation] = createSignal<"horizontal" | "vertical">(props?.orientation || "horizontal");
  const lockedTabs = () => props?.lockedTabs ?? [];

  // The index comes from the list the setter is given, not from tabs(): in Solid 2.0 a read right after the write still
  // sees the old list, so every tab registered in one flush would get 0 (and the last one would become active).
  const registerTab = (tab: TabRecord) => {
    let index = -1;
    setTabs((prev) => {
      index = prev.length;
      return [...prev, { ...tab, index }];
    });
    if (index === 0 && !props?.defaultValue) {
      setActiveTab(tab.value);
    }
    return index;
  };

  const registerTriggerEl = (value: string, el: HTMLElement) => {
    setTabs((prev) => prev.map((t) => (t.value === value ? { ...t, el } : t)));
  };

  return (
    <TabsContext value={{ activeTab, setActiveTab, registerTab, registerTriggerEl, tabs, orientation, lockedTabs }}>
      {props?.children}
    </TabsContext>
  );
};

interface TabsListBaseProps extends PrimitiveDivProps, As {
  children?: JSX.Element;
  style?: string;
  ref?: (el: HTMLElement) => void;
  indicatorStyle?: string;
}
type TabsListProps = PolymorphicComponent<TabsListBaseProps, "div">;

const TabsList = (props: TabsListProps) => {
  const rest = omit(props, "children", "style", "ref", "as", "indicatorStyle");
  const ctx = useTabs();

  let listEl: HTMLElement | undefined;

  const [sliderStyle, setSliderStyle] = createSignal<string>("");

  const updateSliderStyle = (
    active: string,
    tabs: TabRecord[],
    orientation: "horizontal" | "vertical"
  ) => {
    const tab = tabs.find((t) => t.value === active);
    if (!tab?.el || !listEl) return;

    const isOffsetRelative = tab.el.offsetParent === listEl;
    const rawTop = isOffsetRelative
      ? tab.el.offsetTop
      : tab.el.getBoundingClientRect().top - listEl.getBoundingClientRect().top + listEl.scrollTop;
    const rawHeight = isOffsetRelative ? tab.el.offsetHeight : tab.el.getBoundingClientRect().height;

    if (orientation === "vertical") {
      setSliderStyle(`top: ${rawTop}px; height: ${rawHeight}px; left: 0; right: 0;`);
    } else {
      const rawLeft = isOffsetRelative
        ? tab.el.offsetLeft
        : tab.el.getBoundingClientRect().left - listEl.getBoundingClientRect().left + listEl.scrollLeft;
      const rawWidth = isOffsetRelative ? tab.el.offsetWidth : tab.el.getBoundingClientRect().width;
      setSliderStyle(`left: ${rawLeft}px; width: ${rawWidth}px; top: ${rawTop}px; height: ${rawHeight}px;`);
    }
  };

  const observer =
    typeof ResizeObserver !== "undefined"
      ? new ResizeObserver(() => {
          untrack(() => updateSliderStyle(ctx.activeTab(), ctx.tabs(), ctx.orientation()));
        })
      : undefined;

  onCleanup(() => observer?.disconnect());

  createEffect(
    () => [ctx.activeTab(), ctx.tabs(), ctx.orientation()] as const,
    ([active, tabs, orientation]) => {
      updateSliderStyle(active, tabs, orientation);
      if (!observer) return;
      observer.disconnect();
      if (listEl) observer.observe(listEl);
      for (const item of tabs) {
        if (item.el) observer.observe(item.el);
      }
    }
  );

  return (
    <Dynamic
      component={props?.as || "div"}
      role="tablist"
      aria-orientation={ctx.orientation()}
      ref={(el: HTMLElement) => {
        listEl = el;
        props?.ref?.(el);
      }}
      class={_CN("relative flex", ctx.orientation() === "vertical" ? "flex-col" : "flex-row", props?.style)}
      {...rest}>
      <div
        aria-hidden="true"
        style={sliderStyle()}
        class={_CN(
          "absolute rounded transition-[left,top,width,height] duration-[220ms] ease-[var(--ease-in-out)] bg-primary-600 z-0 pointer-events-none",
          props?.indicatorStyle
        )}
      />
      {props?.children}
    </Dynamic>
  );
};

interface TabsTriggerBaseProps extends PrimitiveButtonProps, As {
  children?: JSX.Element;
  style?: string;
  ref?: (el: HTMLElement) => void;
  value: string;
}
type TabsTriggerProps = PolymorphicComponent<TabsTriggerBaseProps, "button">;

const TabsTrigger = (props: TabsTriggerProps) => {
  const rest = omit(props, "children", "style", "ref", "as", "value");
  const ctx = useTabs();

  const [index, setIndex] = createSignal(-1);
  let elRef: HTMLElement | undefined;

  onSettled(() => {
    setIndex(ctx.registerTab({ value: props.value, index: -1 }));
    if (!elRef) return;
    ctx.registerTriggerEl(props.value, elRef);
    return attachMotionPress(elRef, () => !isLocked());
  });

  const isActive = () => ctx.activeTab() === props.value;
  const isLocked = () => ctx.lockedTabs().includes(props.value);

  // Roving tabindex: only one tab is in the Tab order (the active one, or the first when none is active); the arrow
  // keys, Home and End move between tabs, skip locked ones, and take the focus along.
  const isTabStop = () => isActive() || (index() === 0 && !ctx.tabs().some((t) => t.value === ctx.activeTab()));

  const moveTo = (target: TabRecord | undefined) => {
    if (!target) return;
    ctx.setActiveTab(target.value);
    target.el?.focus();
  };

  const onKeyDown = (e: KeyboardEvent) => {
    const all = ctx.tabs();
    const total = all.length;
    const isVertical = ctx.orientation() === "vertical";
    const open = (t: TabRecord | undefined) => !!t && !ctx.lockedTabs().includes(t.value);
    // the next tab that is not locked, `step` at a time from `from` (wrapping around)
    const seek = (from: number, step: number) => {
      for (let n = 1; n <= total; n++) {
        const t = all[(((from + step * n) % total) + total) % total];
        if (open(t)) return t;
      }
      return undefined;
    };

    const prevKey = isVertical ? "ArrowUp" : "ArrowLeft";
    const nextKey = isVertical ? "ArrowDown" : "ArrowRight";

    if (e.key === nextKey) {
      e.preventDefault();
      moveTo(seek(index(), 1));
    }

    if (e.key === prevKey) {
      e.preventDefault();
      moveTo(seek(index(), -1));
    }

    if (e.key === "Home") {
      e.preventDefault();
      moveTo(seek(-1, 1));
    }

    if (e.key === "End") {
      e.preventDefault();
      moveTo(seek(total, -1));
    }
  };

  return (
    <Dynamic
      component={props?.as || "button"}
      ref={(el: HTMLElement) => {
        elRef = el;
        props?.ref?.(el);
      }}
      role="tab"
      type="button"
      tabindex={isTabStop() ? 0 : -1}
      aria-selected={isActive() ? "true" : "false"}
      aria-disabled={isLocked() ? "true" : undefined}
      data-state={isActive() ? "active" : "inactive"}
      onClick={() => {
        if (!isLocked()) ctx.setActiveTab(props.value);
      }}
      onKeyDown={onKeyDown}
      class={_CN(
        "relative z-10 px-3 py-1 rounded text-sm transition-colors duration-[180ms] ease-[var(--ease-out)] focus:outline-none",
        // in the first HTML the sliding mark has no place yet (it is measured), so the active tab carries its colour
        isActive() ? (firstHtml() ? "text-white bg-primary-600" : "text-white") : "text-text-secondary hover:text-text-primary",
        isLocked() ? "opacity-40 cursor-not-allowed" : "cursor-pointer",
        props?.style
      )}
      {...rest}>
      {props?.children}
    </Dynamic>
  );
};

interface TabsContentBaseProps extends PrimitiveDivProps, As {
  children?: JSX.Element;
  style?: string;
  ref?: (el: HTMLElement) => void;
  value: string;
}
type TabsContentProps = PolymorphicComponent<TabsContentBaseProps, "div">;

const TabsContent = (props: TabsContentProps) => {
  const rest = omit(props, "children", "style", "ref", "as", "value");
  const { activeTab } = useTabs();

  return (
    <Show when={activeTab() === props.value}>
      <Dynamic
        component={props?.as || "div"}
        ref={props?.ref}
        role="tabpanel"
        tabindex={0}
        data-state="active"
        class={_CN("focus:outline-none", props?.style)}
        {...rest}>
        {props?.children}
      </Dynamic>
    </Show>
  );
};

interface TabsNavBaseProps extends PrimitiveDivProps, As {
  style?: string;
  ref?: (el: HTMLElement) => void;
  prevLabel?: string;
  nextLabel?: string;
  saveLabel?: string;
  onSave?: () => boolean | void | Promise<boolean | void>;
  onNext?: (currentValue: string, nextValue: string) => boolean | void | Promise<boolean | void>;
  onPrev?: (currentValue: string, prevValue: string) => boolean | void;
}
type TabsNavProps = PolymorphicComponent<TabsNavBaseProps, "div">;

const TabsNav = (props: TabsNavProps) => {
  const rest = omit(props, "style", "ref", "as", "prevLabel", "nextLabel", "saveLabel", "onNext", "onPrev", "onSave");
  const ctx = useTabs();

  const currentIndex = () => ctx.tabs().findIndex((t) => t.value === ctx.activeTab());
  const isFirst = () => currentIndex() === 0;
  const isLast = () => currentIndex() === ctx.tabs().length - 1;

  const goNext = async () => {
    const next = ctx.tabs()[currentIndex() + 1];
    if (!next) return;
    if (props?.onNext) {
      const result = await props.onNext(ctx.activeTab(), next.value);
      if (result === false) return;
    }
    ctx.setActiveTab(next.value);
  };

  const goPrev = () => {
    const prev = ctx.tabs()[currentIndex() - 1];
    if (!prev) return;
    if (props?.onPrev) {
      const result = props.onPrev(ctx.activeTab(), prev.value);
      if (result === false) return;
    }
    ctx.setActiveTab(prev.value);
  };

  return (
    <Dynamic component={props?.as || "div"} ref={props?.ref} class={_CN("flex items-center justify-between mt-4", props?.style)} {...rest}>
      <Show when={!isFirst()} fallback={<div />}>
        <Button
          variant="unstyled"
          size="none"
          onClick={goPrev}
          class="cursor-pointer px-4 py-1.5 rounded text-sm border border-border text-text-secondary hover:bg-bg-surface-2 transition-colors">
          {props?.prevLabel || "← Prev"}
        </Button>
      </Show>
      <Show
        when={!isLast()}
        fallback={
          <Button
            variant="unstyled"
            size="none"
            type="submit"
            onClick={props?.onSave}
            class="cursor-pointer px-4 py-1.5 rounded text-sm bg-primary-600 text-on-primary hover:bg-primary-500 transition-colors">
            {props?.saveLabel || "Save"}
          </Button>
        }>
        <Button
          variant="unstyled"
          size="none"
          onClick={goNext}
          class="cursor-pointer px-4 py-1.5 rounded text-sm bg-primary-600 text-on-primary hover:bg-primary-500 transition-colors">
          {props?.nextLabel || "Next →"}
        </Button>
      </Show>
    </Dynamic>
  );
};

export { Tabs, TabsList, TabsTrigger, TabsContent, TabsNav, useTabs };

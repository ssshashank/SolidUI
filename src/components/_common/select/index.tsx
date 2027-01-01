import { ParentComponent, omit, createSignal, createEffect, createUniqueId, Show, onSettled, For, untrack } from "solid-js";
import { Dynamic, isServer, Portal } from "@solidjs/web";
import { JSX } from "@solidjs/web/jsx-runtime";
import { As, PolymorphicComponent } from "../../../types";
import { PrimitiveButtonProps, PrimitiveDivProps, PrimitiveOptionsProps, PrimitiveParagraphProps, PrimitiveSpanProps } from "../../../types/primitive";
import { _CN } from "../../../utils/cn";
import { attachMotionPress } from "../../../utils/motion";
import { createOutsideClick } from "../../../reactive/createOutsideClick";
import { createFloatingPopper } from "../../../reactive/createFloatingPopper";
import { SelectContext, SelectItemRecord, useSelect } from "./context";
import { Button } from "../button";

type SelectType = {
  children?: JSX.Element;
  isMultiple?: boolean;
  selectedColor?: string;
  onValueChange?: (value: SelectItemRecord) => void;
  /** Form value — item.value string, or string[] when isMultiple */
  value?: string | string[];
  /** All choices — lets us show the label before the dropdown is opened */
  options?: SelectItemRecord[];
};

const Select: ParentComponent<SelectType> = (props) => {
  const [isOpen, setOpen] = createSignal(false);
  const [highlighted, setHighlighted] = createSignal(-1);
  const isMulti = () => props.isMultiple ?? false;
  /** the options a value (or a list of values) names; what is no option is left out */
  const chosenFrom = (raw: string | string[] | undefined, among: SelectItemRecord[]) =>
    (isMulti() || !Array.isArray(raw) ? [raw ?? []].flat() : raw.slice(0, 1))
      .filter(Boolean)
      .map((s) => among.find((i) => i.value === s || i.key === s || i.value.toLowerCase() === String(s).toLowerCase()))
      .filter((i): i is SelectItemRecord => Boolean(i));
  // a preset value is there from the first drawing, not one effect later
  const [items, setItems] = createSignal<SelectItemRecord[]>(untrack(() => props.options ?? []));
  const [values, setValues] = createSignal<SelectItemRecord[]>(untrack(() => chosenFrom(props.value, props.options ?? [])));
  const selectedColor = () => props.selectedColor ?? "bg-primary-600";
  const [trigger, setTrigger] = createSignal<HTMLElement>();
  const [content, setContent] = createSignal<HTMLElement>();
  const listId = createUniqueId();
  const itemId = (index: number) => `${listId}-${index}`;
  /** opens the list; the chosen option is the one the arrow keys start from */
  const open = () => {
    const chosen = items().findIndex((i) => i.value === values()[0]?.value);
    setHighlighted(chosen);
    setOpen(true);
    return chosen;
  };
  // closing forgets the list element here, in the handler, so no effect has to relay it (the next open sets a new one)
  const close = () => {
    // focus inside the list (an option was clicked) goes back to the trigger instead of getting lost with the list
    if (content()?.contains(document.activeElement)) trigger()?.focus();
    setOpen(false);
    setContent(undefined);
  };
  const toggle = () => (isOpen() ? close() : open());

  const setValue = (item: SelectItemRecord) => {
    setValues([item]);
  };

  const toggleValue = (item: SelectItemRecord) => {
    setValues((prev) => {
      if (isMulti()) {
        return prev.find((v) => v.key === item.key) ? prev.filter((v) => v.key !== item.key) : [...prev, item];
      }
      return prev[0]?.value === item.value ? [] : [item];
    });

    props?.onValueChange?.(item);
  };

  const highlight = (index: number) => {
    setHighlighted(index);
    content()?.querySelector(`[id="${itemId(index)}"]`)?.scrollIntoView?.({ block: "nearest" });
  };

  // Typing letters goes to the next option that starts with them, as in the browser's own select.
  let typed = "";
  let typedAt = 0;
  const typeAhead = (key: string, at: number) => {
    const now = Date.now();
    typed = now - typedAt > 700 ? key : typed + key;
    typedAt = now;
    const list = items();
    const same = [...typed].every((c) => c === typed[0]); // "ppp" walks over the options with p
    const word = (same ? typed[0] : typed).toLowerCase();
    const from = at < 0 ? 0 : at + (same ? 1 : 0);
    for (let i = 0; i < list.length; i++) {
      const n = (from + i) % list.length;
      if (list[n].value.toLowerCase().startsWith(word)) return highlight(n);
    }
  };

  // The focus stays on the trigger; the arrow keys move a mark over the options (the ARIA "select-only combobox").
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey) return;
    const total = items().length;
    const letter = e.key.length === 1 && e.key !== " " && !e.altKey;
    if (!isOpen()) {
      if (!["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key) && !letter) return;
      e.preventDefault();
      const chosen = open();
      typed = "";
      if (letter) typeAhead(e.key, chosen);
      else if (!values().length && total) setHighlighted(e.key === "ArrowUp" ? total - 1 : 0);
      return;
    }
    if (e.key === "Tab") return close();
    if (e.key === "Escape") {
      e.preventDefault();
      return close();
    }
    const h = highlighted();
    if (e.key === "Enter" || e.key === " ") {
      const item = items()[h];
      if (item) {
        toggleValue(item);
        if (!isMulti()) close();
      }
    } else if (!total) return;
    else if (e.key === "ArrowDown") highlight(h < 0 ? 0 : Math.min(h + 1, total - 1));
    else if (e.key === "ArrowUp") highlight(h < 0 ? total - 1 : Math.max(h - 1, 0));
    else if (e.key === "Home") highlight(0);
    else if (e.key === "End") highlight(total - 1);
    else if (letter) typeAhead(e.key, h);
    else return;
    e.preventDefault();
  };

  // The index comes from the list the setter is given, not from items(): in Solid 2.0 a read right after the write
  // still sees the old list, so a new item would get -1.
  const registerItem = (item: SelectItemRecord) => {
    let index = -1;
    setItems((prev) => {
      index = prev.findIndex((i) => i.key === item.key);
      if (index >= 0) return prev;
      index = prev.length;
      return [...prev, item];
    });
    return index;
  };

  // `known`: the options just given. In Solid 2.0 a signal written in this effect still reads the old value until the flush,
  // so the effect passes the new list in instead of reading it back (otherwise a preset value shows the placeholder until opened).
  const syncFromValue = (raw: string | string[] | undefined, known?: SelectItemRecord[]) => {
    const registered = known?.length ? known : items();
    if (registered.length) setValues(chosenFrom(raw, registered));
  };

  // Only a controlled Select (one given `value`) takes its selection from the prop; without `value` the user's choice
  // stays, also when the options change or the list is opened again.
  createEffect(
    () => [props.options, props.value] as const,
    ([opts, value]) => {
      if (opts?.length) setItems(opts);
      if (value !== undefined) syncFromValue(value, opts);
    }
  );

  createEffect(
    () => [isOpen(), props.value, items()] as const,
    ([open, value, known]) => {
      if (!open || value === undefined) return;
      syncFromValue(value, known);
    }
  );

  createEffect(
    () => isOpen(),
    (open) => {
      if (!open) return;
      const handler = (e: KeyboardEvent) => {
        if (e.key === "Escape") close();
      };
      document.addEventListener("keydown", handler);
      return () => document.removeEventListener("keydown", handler);
    }
  );

  createOutsideClick(isOpen, trigger, content, close);

  return (
    <SelectContext
      value={{
        isOpen,
        isMulti,
        values,
        highlighted,
        items,
        selectedColor,
        open,
        close,
        toggle,
        setValue,
        toggleValue,
        setHighlighted,
        itemId,
        listId,
        onKeyDown,
        registerItem,
        trigger,
        content,
        setTrigger,
        setContent,
      }}>
      {props.children}
    </SelectContext>
  );
};

interface SelectTriggerBaseProps extends PrimitiveButtonProps, As {
  children?: JSX.Element;
  ref?: (el: HTMLElement) => void;
  style?: string;
}
type SelectTriggerProps = PolymorphicComponent<SelectTriggerBaseProps, "button">;

const SelectTrigger = (props: SelectTriggerProps) => {
  const rest = omit(props, "as", "ref", "style", "children");
  const { setTrigger, isOpen, toggle, highlighted, itemId, listId, onKeyDown } = useSelect();
  let elRef: HTMLElement | undefined;

  onSettled(() => {
    if (!elRef) return;
    setTrigger(elRef);
    return attachMotionPress(elRef);
  });

  return (
    <Dynamic
      component={props?.as || "button"}
      ref={(el: HTMLElement) => {
        elRef = el;
        props?.ref?.(el);
      }}
      type="button"
      role="combobox"
      aria-expanded={isOpen() ? "true" : "false"}
      aria-autocomplete="none"
      aria-haspopup="listbox"
      aria-controls={isOpen() ? listId : undefined}
      aria-activedescendant={isOpen() && highlighted() >= 0 ? itemId(highlighted()) : undefined}
      data-state={isOpen() ? "open" : "closed"}
      onKeyDown={(e: KeyboardEvent) => {
        // not the keys of a button inside the trigger (✕ of a chosen option)
        if (e.target === e.currentTarget) onKeyDown(e);
      }}
      onKeyUp={(e: KeyboardEvent) => {
        // some browsers press a button when space is let go, also when its keydown was used
        if (e.key === " " && e.target === e.currentTarget) e.preventDefault();
      }}
      onClick={toggle}
      class={_CN("flex items-center justify-between cursor-pointer px-1 rounded text-sm w-full outline-none", props?.style)}
      {...rest}>
      {props?.children}
    </Dynamic>
  );
};

interface SelectContentBaseProps extends PrimitiveDivProps, As {
  children?: JSX.Element;
  ref?: (el: HTMLElement) => void;
  style?: string;
}
type SelectContentProps = PolymorphicComponent<SelectContentBaseProps, "div">;

const SelectContent = (props: SelectContentProps) => {
  const rest = omit(props, "children", "style", "ref", "as");
  const ctx = useSelect();

  createEffect(
    () => [ctx.isOpen(), ctx.trigger(), ctx.content()] as const,
    ([open, triggerEl, contentEl]) => {
      if (!open || !triggerEl || !contentEl) return;
      return createFloatingPopper(() => triggerEl, () => contentEl, "bottom-start", 8);
    }
  );

  return (
    <Show when={ctx.isOpen() && !isServer && typeof document !== "undefined"}>
      <Portal mount={document.body}>
        <Dynamic
          role="listbox"
          aria-multiselectable={ctx.isMulti() ? "true" : undefined}
          id={ctx.listId}
          tabindex="-1"
          onKeyDown={ctx.onKeyDown}
          component={props?.as || "div"}
          class={_CN("p-1.5 bg-bg-surface text-text-primary border border-border-strong w-fit rounded-md", props?.style)}
          ref={(node: HTMLElement) => {
            ctx.setContent(node);
            props?.ref?.(node);
          }}
          {...rest}>
          {props?.children}
        </Dynamic>
      </Portal>
    </Show>
  );
};

interface SelectItemBaseProps extends PrimitiveOptionsProps, As {
  children?: JSX.Element;
  ref?: (el: HTMLElement) => void;
  style?: string;
  item?: SelectItemRecord;
}
type SelectItemProps = PolymorphicComponent<SelectItemBaseProps, "option">;

const SelectItem = (props: SelectItemProps) => {
  const rest = omit(props, "children", "ref", "style", "as", "item");
  const ctx = useSelect();

  const [index, setIndex] = createSignal(-1);
  let elRef: HTMLElement | undefined;

  onSettled(() => {
    setIndex(ctx.registerItem(props.item!));
    if (elRef) return attachMotionPress(elRef);
  });

  const isSelected = () => ctx.values().some((v) => v.value === props?.item?.value);
  const isHighlighted = () => ctx.highlighted() === index();

  return (
    <Dynamic
      id={index() >= 0 ? ctx.itemId(index()) : undefined}
      onClick={() => {
        ctx.toggleValue(props.item!);
        if (!ctx.isMulti()) ctx.close();
      }}
      onMouseEnter={() => ctx.setHighlighted(index())}
      aria-selected={isSelected() ? "true" : "false"}
      role="option"
      data-variant="default"
      data-orientation="vertical"
      tabindex={-1}
      component={props?.as || "option"}
      ref={(el: HTMLElement) => {
        elRef = el;
        props?.ref?.(el);
      }}
      class={_CN(
        "my-0.5 cursor-pointer px-2.5 py-1.5 rounded text-sm w-auto whitespace-nowrap text-left transition-colors",
        isSelected() ? `${ctx.selectedColor()} text-white` : "text-text-primary hover:bg-bg-surface-2 focus:bg-bg-surface-2",
        isHighlighted() ? (isSelected() ? "ring-1 ring-inset ring-white/70" : "bg-bg-surface-3") : "",
        props?.style
      )}
      {...rest}>
      {props?.children}
    </Dynamic>
  );
};

interface SelectPlaceholderBaseProps extends PrimitiveSpanProps, As {
  children?: JSX.Element;
  style?: string;
  ref?: (el: HTMLElement) => void;
}
type SelectPlaceholderProps = PolymorphicComponent<SelectPlaceholderBaseProps, "span">;

const SelectPlaceholder = (props: SelectPlaceholderProps) => {
  const ctx = useSelect();

  const display = () => {
    if (!ctx?.values().length) return null;
    return ctx.isMulti() ? (
      <For each={ctx.values()}>
        {(item) => (
          <span class="bg-bg-surface-3 border border-border shrink-0 text-text-primary px-2 py-0.5 rounded text-xs flex items-center gap-2">
            {item.value}
            <Button
              variant="unstyled"
              size="none"
              class="cursor-pointer text-text-tertiary hover:text-text-primary"
              onClick={(e: MouseEvent) => {
                e.stopPropagation();
                ctx.toggleValue(item);
              }}>
              ✕
            </Button>
          </span>
        )}
      </For>
    ) : (
      ctx?.values()[0].value
    );
  };

  return (
    <Dynamic component={props?.as || "div"} ref={props?.ref} class={_CN(`${ctx?.values()?.length > 0 ? "text-text-primary" : "text-text-tertiary"}`, props?.style)}>
      {display() ? display() : props?.children}
    </Dynamic>
  );
};

interface SelectErrorBaseProps extends PrimitiveParagraphProps, As {
  children?: JSX.Element;
  ref?: (el: HTMLElement) => void;
  style?: string;
}
type SelectErrorProps = PolymorphicComponent<SelectErrorBaseProps, "p">;

const SelectError = (props: SelectErrorProps) => {
  const rest = omit(props, "children", "as", "style", "ref");
  return (
    <Dynamic ref={props?.ref} component={props.as || "p"} class={_CN("text-red-400 text-xs mt-1", props.style)} {...rest}>
      {props.children}
    </Dynamic>
  );
};

export { Select, SelectTrigger, SelectContent, SelectItem, SelectPlaceholder, SelectError, useSelect };

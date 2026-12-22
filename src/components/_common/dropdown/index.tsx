import { createEffect, createSignal, omit, onSettled, ParentComponent, Show, useContext } from "solid-js";
import { Dynamic, isServer, Portal } from "@solidjs/web";
import { JSX } from "@solidjs/web/jsx-runtime";
import { PolymorphicComponent } from "../../../types";
import { PrimitiveButtonProps, PrimitiveDivProps } from "../../../types/primitive";
import { _CN } from "../../../utils/cn";
import { animateMotionPopover, attachMotionPress } from "../../../utils/motion";
import { createOutsideClick } from "../../../reactive/createOutsideClick";
import { createFloatingPopper, Placement } from "../../../reactive/createFloatingPopper";
import { attachMenuArrowNav } from "../../../utils/menuKeyboardNav";
import { DropdownContext, useDropdown } from "./context";

type DropdownType = {
  children?: JSX.Element;
  open?: boolean;
  onOpenChange?: (val: boolean) => void;
};

const Dropdown: ParentComponent<DropdownType> = (props) => {
  const [internalOpen, setInternalOpen] = createSignal(false);
  const [trigger, setTrigger] = createSignal<HTMLElement>();
  const [content, setContent] = createSignal<HTMLElement>();

  const isOpen = () => props.open ?? internalOpen();
  const setOpen = (val: boolean) => {
    if (props.onOpenChange) {
      props.onOpenChange(val);
    } else {
      setInternalOpen(val);
    }
  };

  const toggle = () => setOpen(!isOpen());
  const open = () => setOpen(true);
  const close = () => setOpen(false);

  createEffect(
    () => isOpen(),
    (open) => {
      if (!open) return;
      const handleEscape = (e: KeyboardEvent) => {
        if (e.key === "Escape") close();
      };
      document.addEventListener("keydown", handleEscape);
      return () => document.removeEventListener("keydown", handleEscape);
    }
  );

  createOutsideClick(isOpen, trigger, content, close);

  return (
    <DropdownContext value={{ isOpen, toggle, open, close, setTrigger, setContent, trigger, content }}>
      {props?.children}
    </DropdownContext>
  );
};

interface DropdownTriggerBaseProps extends PrimitiveButtonProps {
  children?: JSX.Element;
  ref?: (el: HTMLElement) => void;
  style?: string;
  class?: string;
}
type DropdownTriggerProps = PolymorphicComponent<DropdownTriggerBaseProps, "button">;

const DropdownTrigger = (props: DropdownTriggerProps) => {
  const rest = omit(props, "as", "ref", "children", "style", "class", "onClick");
  const ctx = useDropdown();
  let elRef: HTMLElement | undefined;

  onSettled(() => {
    if (elRef) return attachMotionPress(elRef);
  });

  return (
    <Dynamic
      aria-haspopup="menu"
      aria-expanded={ctx.isOpen() ? "true" : "false"}
      data-state={ctx.isOpen() ? "open" : "closed"}
      component={props?.as || "button"}
      ref={(el: HTMLElement) => {
        elRef = el;
        props?.ref?.(el);
        ctx.setTrigger(el);
      }}
      class={_CN(
        !props?.as && "inline-flex items-center justify-center cursor-pointer px-1 rounded text-sm focus:outline-gray-400",
        props?.style,
        props?.class
      )}
      onClick={(event: MouseEvent & { currentTarget: HTMLButtonElement; target: Element }) => {
        event.stopPropagation();
        ctx.toggle();
        if (typeof props.onClick === "function") props.onClick(event);
      }}
      {...rest}>
      {props?.children}
    </Dynamic>
  );
};

interface DropdownContentBaseProps extends PrimitiveDivProps {
  children?: JSX.Element;
  ref?: (el: HTMLElement) => void;
  style?: string;
  class?: string;
  /** Align menu's right edge with the trigger's right edge (for right-side action buttons). */
  alignEnd?: boolean;
  placement?: Placement;
}
type DropdownContentProps = PolymorphicComponent<DropdownContentBaseProps, "div">;

const DropdownContent = (props: DropdownContentProps) => {
  const rest = omit(props, "children", "style", "class", "ref", "as", "alignEnd", "placement");
  const ctx = useDropdown();

  // Mounted as soon as it opens (derived in the same flush, so the effects below see open and mounted together), and
  // kept after it closes until the exit animation is over (the timer below).
  const [mounted, setMounted] = createSignal<boolean>((prev) => ctx.isOpen() || (prev ?? false));
  const [panelEl, setPanelEl] = createSignal<HTMLElement | undefined>();

  createEffect(
    () => ctx.isOpen(),
    (open) => {
      if (open) return;
      const timer = setTimeout(() => {
        setMounted(false);
        setPanelEl(undefined);
        ctx.setContent(undefined);
      }, 140);
      return () => clearTimeout(timer);
    }
  );

  createEffect(
    () => [mounted(), ctx.isOpen(), panelEl()] as const,
    ([isMounted, opened, panel]) => {
      if (!isMounted || !panel || isServer) return;
      const anim = animateMotionPopover(panel, opened);
      return () => anim.stop();
    }
  );

  // WAI-ARIA Menu pattern keyboard contract (same one Radix's Menu follows).
  createEffect(
    () => [mounted(), ctx.isOpen(), panelEl()] as const,
    ([isMounted, opened, panel]) => {
      if (!isMounted || !opened || !panel || isServer) return;
      return attachMenuArrowNav(panel);
    }
  );

  createEffect(
    () => [ctx.isOpen(), ctx.trigger(), ctx.content(), props.placement, props.alignEnd] as const,
    ([open, triggerEl, contentEl, placementProp, alignEnd]) => {
      if (!open || !triggerEl || !contentEl) return;
      const placement = placementProp ?? (alignEnd ? "bottom-end" : "bottom-start");
      return createFloatingPopper(() => triggerEl, () => contentEl, placement, 8);
    }
  );

  return (
    <Show when={mounted()}>
      <Portal mount={typeof document !== "undefined" ? document.body : undefined}>
        <Dynamic
          component={props?.as || "div"}
          role="menu"
          data-animated
          class={_CN(
            "rounded-md border border-border bg-bg-surface text-text-primary p-1.5 will-change-[transform,opacity]",
            props.alignEnd ? "origin-top-right" : "origin-top-left",
            ctx.isOpen() ? "pointer-events-auto" : "pointer-events-none",
            props?.style,
            props?.class
          )}
          style={{ opacity: 0 }}
          ref={(node: HTMLElement) => {
            setPanelEl(node);
            props?.ref?.(node);
            ctx.setContent(node);
          }}
          {...rest}>
          {props?.children}
        </Dynamic>
      </Portal>
    </Show>
  );
};

interface DropdownItemBaseProps extends PrimitiveDivProps {
  children?: JSX.Element;
  ref?: (el: HTMLElement) => void;
  style?: string;
  class?: string;
}
type DropdownItemProps = PolymorphicComponent<DropdownItemBaseProps, "div">;

const DropdownItem = (props: DropdownItemProps) => {
  const rest = omit(props, "children", "ref", "style", "class", "as", "onClick");
  // optional: an item outside a Dropdown still renders and runs its onClick
  const ctx = useContext(DropdownContext);
  let elRef: HTMLElement | undefined;

  onSettled(() => {
    if (elRef) return attachMotionPress(elRef);
  });

  return (
    <Dynamic
      role="menuitem"
      data-slot="dropdown-item"
      data-variant="default"
      data-orientation="vertical"
      tabindex={0}
      component={props?.as || "div"}
      ref={(el: HTMLElement) => {
        elRef = el;
        props?.ref?.(el);
      }}
      class={_CN(
        "outline-none cursor-pointer px-2.5 py-1.5 rounded text-sm text-text-primary focus:bg-bg-surface-2 hover:bg-bg-surface-2 transition-colors",
        props?.style,
        props?.class
      )}
      onClick={(event: MouseEvent) => {
        if (typeof props.onClick === "function") (props.onClick as (e: MouseEvent) => void)(event);
        // choosing an item closes the menu and gives focus back to the trigger (WAI-ARIA menu button); preventDefault keeps it open
        if (event.defaultPrevented || !ctx) return;
        ctx.close();
        ctx.trigger()?.focus();
      }}
      onKeyDown={(event: KeyboardEvent) => {
        if (typeof props.onKeyDown === "function") (props.onKeyDown as (e: KeyboardEvent) => void)(event);
        // Enter and Space choose the focused item, like a click
        if (event.defaultPrevented || (event.key !== "Enter" && event.key !== " ")) return;
        event.preventDefault();
        (event.currentTarget as HTMLElement).click();
      }}
      {...omit(rest, "onKeyDown")}>
      {props?.children}
    </Dynamic>
  );
};

export { Dropdown, DropdownTrigger, DropdownContent, DropdownItem, useDropdown };

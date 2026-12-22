import { createSignal, createEffect, omit, onSettled, ParentComponent, Show } from "solid-js";
import { Dynamic, isServer, Portal } from "@solidjs/web";
import { JSX } from "@solidjs/web/jsx-runtime";
import { As, PolymorphicComponent } from "../../../types";
import { PrimitiveButtonProps, PrimitiveDivProps } from "../../../types/primitive";
import { _CN } from "../../../utils/cn";
import { animateMotionPopover, attachMotionPress } from "../../../utils/motion";
import { createOutsideClick } from "../../../reactive/createOutsideClick";
import { createFloatingPopper, Placement } from "../../../reactive/createFloatingPopper";
import { PopoverContext, usePopover } from "./context";

type PopoverType = {
  children?: JSX.Element;
};

const Popover: ParentComponent<PopoverType> = (props) => {
  const [isOpen, setIsOpen] = createSignal(false);
  const [trigger, setTrigger] = createSignal<HTMLElement>();
  const [content, setContent] = createSignal<HTMLElement>();

  const toggle = () => setIsOpen((p) => !p);
  const open = () => setIsOpen(true);
  const close = () => setIsOpen(false);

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
    <PopoverContext value={{ isOpen, toggle, open, close, setTrigger, setContent, trigger, content }}>
      {props?.children}
    </PopoverContext>
  );
};

interface PopoverTriggerBaseProps extends PrimitiveButtonProps, As {
  children?: JSX.Element;
  ref?: (el: HTMLElement) => void;
  style?: string;
}
type PopoverTriggerProps = PolymorphicComponent<PopoverTriggerBaseProps, "button">;

const PopoverTrigger = (props: PopoverTriggerProps) => {
  const rest = omit(props, "as", "ref", "children", "style");
  const ctx = usePopover();
  let elRef: HTMLElement | undefined;

  onSettled(() => {
    if (!elRef) return;
    ctx.setTrigger(elRef);
    return attachMotionPress(elRef);
  });

  return (
    <Dynamic
      component={props?.as || "button"}
      type="button"
      ref={(el: HTMLElement) => {
        elRef = el;
        props?.ref?.(el);
      }}
      aria-haspopup="dialog"
      aria-expanded={ctx.isOpen() ? "true" : "false"}
      data-state={ctx.isOpen() ? "open" : "closed"}
      class={_CN(
        "flex min-w-0 cursor-pointer items-center justify-center rounded px-1 text-sm w-full outline-none focus:outline-gray-400",
        props?.style
      )}
      onClick={ctx.toggle}
      {...rest}>
      {props?.children}
    </Dynamic>
  );
};

interface PopoverContentBaseProps extends PrimitiveDivProps, As {
  children?: JSX.Element;
  ref?: (el: HTMLElement) => void;
  style?: string;
  placement?: Placement;
}
type PopoverContentProps = PolymorphicComponent<PopoverContentBaseProps, "div">;

const PopoverContent = (props: PopoverContentProps) => {
  const rest = omit(props, "children", "style", "ref", "as", "placement");
  const ctx = usePopover();

  const [panelEl, setPanelEl] = createSignal<HTMLElement | undefined>();
  // Mounted as soon as it opens (derived in the same flush as isOpen), and kept after it closes until the exit
  // animation is over (the timer below): no effect relays it, so nothing sees a stale value.
  const [mounted, setMounted] = createSignal<boolean>((prev) => ctx.isOpen() || (prev ?? false));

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

  createEffect(
    () => [ctx.isOpen(), ctx.trigger(), ctx.content()] as const,
    ([open, triggerEl, contentEl]) => {
      if (!open || !triggerEl || !contentEl) return;
      return createFloatingPopper(() => triggerEl, () => contentEl, props.placement ?? "bottom-start", 8);
    }
  );

  return (
    <Show when={mounted()}>
      <Portal mount={typeof document !== "undefined" ? document.body : undefined}>
        <Dynamic
          component={props?.as || "div"}
          data-animated
          class={_CN(
            "p-2.5 bg-bg-surface text-text-primary border border-border-strong rounded-md origin-top-left will-change-[transform,opacity]",
            ctx.isOpen() ? "pointer-events-auto" : "pointer-events-none",
            props?.style
          )}
          style={{ opacity: 0 }}
          ref={(node: HTMLElement) => {
            setPanelEl(node);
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

export { Popover, PopoverTrigger, PopoverContent, usePopover };

import { animate } from "motion";
import { createEffect, createSignal, omit, onSettled, Show, type ParentComponent } from "solid-js";
import { Dynamic, isServer, Portal, type JSX } from "@solidjs/web";
import type { As, PolymorphicComponent } from "../../../types";
import type { PrimitiveButtonProps, PrimitiveDivProps } from "../../../types/primitive";
import { _CN } from "../../../utils/cn";
import { createLocalId } from "../../../utils/createLocalId";
import { createFocusTrap } from "../../../utils/focusTrap";
import { attachMotionPress } from "../../../utils/motion";
import { DrawerContext, useDrawer, type DrawerSide, type DrawerSize } from "./context";

export type { DrawerContextValue, DrawerSide, DrawerSize } from "./context";
export { useDrawer } from "./context";

export interface DrawerProps {
  children?: JSX.Element;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  side?: DrawerSide;
  size?: DrawerSize;
  closeOnEscape?: boolean;
}

const HORIZONTAL_SIZE_CLASSES: Record<DrawerSize, string> = {
  sm: "w-full max-w-[280px]",
  md: "w-full max-w-[380px]",
  lg: "w-full max-w-[500px]",
  xl: "w-full max-w-[640px]",
  full: "w-full max-w-none",
};

const VERTICAL_SIZE_CLASSES: Record<DrawerSize, string> = {
  sm: "max-h-[240px]",
  md: "max-h-[360px]",
  lg: "max-h-[500px]",
  xl: "max-h-[680px]",
  full: "h-full max-h-none",
};

const EASE_OUT: [number, number, number, number] = [0.23, 1, 0.32, 1];
const EASE_DRAWER: [number, number, number, number] = [0.32, 0.72, 0, 1];

function isReducedMotion(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function getSlideKeyframes(side: DrawerSide, direction: "in" | "out") {
  const fromEdge =
    side === "left"
      ? { x: "-100%", y: "0%" }
      : side === "right"
        ? { x: "100%", y: "0%" }
        : side === "top"
          ? { x: "0%", y: "-100%" }
          : { x: "0%", y: "100%" };

  if (direction === "in") {
    return {
      x: [fromEdge.x, "0%"],
      y: [fromEdge.y, "0%"],
      opacity: [0.7, 1],
    };
  }
  return {
    x: ["0%", fromEdge.x],
    y: ["0%", fromEdge.y],
    opacity: [1, 0],
  };
}

function getPanelPlacementClass(side: DrawerSide, size: DrawerSize): string {
  switch (side) {
    case "left":
      return _CN("inset-y-0 left-0 h-full border-r rounded-r-xl", HORIZONTAL_SIZE_CLASSES[size]);
    case "top":
      return _CN("inset-x-0 top-0 w-full border-b rounded-b-xl", VERTICAL_SIZE_CLASSES[size]);
    case "bottom":
      return _CN("inset-x-0 bottom-0 w-full border-t rounded-t-xl", VERTICAL_SIZE_CLASSES[size]);
    case "right":
    default:
      return _CN("inset-y-0 right-0 h-full border-l rounded-l-xl", HORIZONTAL_SIZE_CLASSES[size]);
  }
}

const DrawerRoot: ParentComponent<DrawerProps> = (props) => {
  const [internalOpen, setInternalOpen] = createSignal(props.defaultOpen ?? false);
  const [trigger, setTrigger] = createSignal<HTMLElement | undefined>();
  const [content, setContent] = createSignal<HTMLElement | undefined>();
  const [titleId, setTitleId] = createSignal<string | undefined>();

  const isOpen = () => (props.open !== undefined ? props.open : internalOpen());
  const side = (): DrawerSide => props.side ?? "right";
  const size = (): DrawerSize => props.size ?? "md";

  const setOpen = (next: boolean) => {
    if (props.open === undefined) {
      setInternalOpen(next);
    }
    props.onOpenChange?.(next);
  };

  const open = () => setOpen(true);
  const close = () => setOpen(false);
  const toggle = () => setOpen(!isOpen());

  createEffect(
    () => [isOpen(), props.closeOnEscape ?? true] as const,
    ([opened, allowEscape]) => {
      if (!opened || !allowEscape || isServer || typeof document === "undefined") return;
      const onKeyDown = (e: KeyboardEvent) => {
        if (e.key === "Escape") {
          e.stopPropagation();
          close();
        }
      };
      document.addEventListener("keydown", onKeyDown);
      return () => document.removeEventListener("keydown", onKeyDown);
    }
  );

  return (
    <DrawerContext
      value={{
        isOpen,
        open,
        close,
        toggle,
        side,
        size,
        trigger,
        content,
        setTrigger,
        setContent,
        titleId,
        setTitleId,
      }}
    >
      {props.children}
    </DrawerContext>
  );
};

interface DrawerTriggerBaseProps extends PrimitiveButtonProps, As {
  children?: JSX.Element;
  ref?: (el: HTMLElement) => void;
  style?: string;
}
type DrawerTriggerProps = PolymorphicComponent<DrawerTriggerBaseProps, "button">;

export function DrawerTrigger(props: DrawerTriggerProps) {
  const rest = omit(props, "as", "children", "ref", "style", "class", "onClick");
  const ctx = useDrawer();
  let elRef: HTMLElement | undefined;

  onSettled(() => {
    if (!elRef) return;
    ctx.setTrigger(elRef);
    return attachMotionPress(elRef);
  });

  return (
    <Dynamic
      component={props.as || "button"}
      type="button"
      aria-haspopup="dialog"
      aria-expanded={ctx.isOpen()}
      ref={(el: HTMLElement) => {
        elRef = el;
        props.ref?.(el);
      }}
      onClick={(e: MouseEvent) => {
        ctx.open();
        if (typeof props.onClick === "function") {
          (props.onClick as (ev: MouseEvent) => void)(e);
        }
      }}
      class={_CN("cursor-pointer", props.style, props.class)}
      {...rest}
    >
      {props.children}
    </Dynamic>
  );
}

interface DrawerContentBaseProps extends PrimitiveDivProps, As {
  children?: JSX.Element;
  ref?: (el: HTMLElement) => void;
  side?: DrawerSide;
  size?: DrawerSize;
  closeOnBackdropClick?: boolean;
  showCloseButton?: boolean;
  style?: string;
}
type DrawerContentProps = PolymorphicComponent<DrawerContentBaseProps, "div">;

export function DrawerContent(props: DrawerContentProps) {
  const rest = omit(
    props,
    "as",
    "children",
    "ref",
    "side",
    "size",
    "closeOnBackdropClick",
    "showCloseButton",
    "style",
    "class"
  );
  const ctx = useDrawer();
  const [mounted, setMounted] = createSignal(false);
  const [backdropEl, setBackdropEl] = createSignal<HTMLDivElement | undefined>();
  const [panelEl, setPanelEl] = createSignal<HTMLElement | undefined>();
  let closeBtnRef: HTMLButtonElement | undefined;

  const activeSide = () => props.side ?? ctx.side();
  const activeSize = () => props.size ?? ctx.size();

  let hasMounted = false;

  // Manage mount lifecycle with exit animation delay
  createEffect(
    () => ctx.isOpen(),
    (opened) => {
      if (opened) {
        hasMounted = true;
        setMounted(true);
        return;
      }
      if (!hasMounted) return;
      const delay = isReducedMotion() ? 120 : 270;
      const timer = setTimeout(() => {
        hasMounted = false;
        setMounted(false);
        setBackdropEl(undefined);
        setPanelEl(undefined);
        ctx.setContent(undefined);
      }, delay);
      return () => clearTimeout(timer);
    }
  );

  // Drive Motion slide-in / slide-out + backdrop fade
  createEffect(
    () => [mounted(), ctx.isOpen(), activeSide(), panelEl(), backdropEl()] as const,
    ([isMounted, opened, side, panel, backdrop]) => {
      if (!isMounted || !panel || isServer) return;
      const reduced = isReducedMotion();

      const backdropAnim = backdrop
        ? animate(
            backdrop,
            { opacity: opened ? [0, 1] : [1, 0] },
            { duration: reduced ? 0.1 : opened ? 0.24 : 0.22, ease: EASE_OUT }
          )
        : undefined;

      const panelAnim = reduced
        ? animate(panel, { opacity: opened ? [0, 1] : [1, 0] }, { duration: 0.12, ease: EASE_OUT })
        : animate(
            panel,
            getSlideKeyframes(side, opened ? "in" : "out"),
            { duration: opened ? 0.32 : 0.26, ease: EASE_DRAWER }
          );

      return () => {
        backdropAnim?.stop();
        panelAnim.stop();
      };
    }
  );

  // Lock body scroll while mounted
  createEffect(
    () => mounted(),
    (isMounted) => {
      if (!isMounted || isServer || typeof document === "undefined") return;
      const prevOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = prevOverflow;
      };
    }
  );

  onSettled(() => {
    if (closeBtnRef) return attachMotionPress(closeBtnRef);
  });

  createFocusTrap(panelEl, () => mounted() && ctx.isOpen(), ctx.trigger);

  return (
    <Show when={mounted() && !isServer && typeof document !== "undefined"}>
      <Portal mount={document.body}>
        {/* Backdrop */}
        <div
          ref={setBackdropEl}
          data-animated
          aria-hidden="true"
          onClick={() => {
            if (props.closeOnBackdropClick ?? true) ctx.close();
          }}
          class={_CN(
            "fixed inset-0 z-[105] bg-black/55 backdrop-blur-[2px]",
            !ctx.isOpen() ? "pointer-events-none" : ""
          )}
        />

        {/* Sliding Drawer Panel */}
        <Dynamic
          component={props.as || "div"}
          role="dialog"
          aria-modal="true"
          aria-labelledby={ctx.titleId()}
          data-animated
          data-side={activeSide()}
          data-state={ctx.isOpen() ? "open" : "closed"}
          ref={(node: HTMLElement) => {
            setPanelEl(node);
            ctx.setContent(node);
            props.ref?.(node);
          }}
          class={_CN(
            "fixed z-[106] flex flex-col border-border-strong bg-bg-surface text-text-primary will-change-transform",
            getPanelPlacementClass(activeSide(), activeSize()),
            props.style,
            props.class
          )}
          {...rest}
        >
          <Show when={props.showCloseButton ?? true}>
            <button
              ref={closeBtnRef}
              type="button"
              aria-label="Close drawer"
              onClick={ctx.close}
              class="absolute top-3.5 right-3.5 z-10 inline-flex h-7 w-7 items-center justify-center rounded-md border border-transparent text-text-tertiary transition-colors hover:border-border hover:bg-bg-surface-2 hover:text-text-primary cursor-pointer"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
                <path d="M18 6 6 18" />
                <path d="m6 6 12 12" />
              </svg>
            </button>
          </Show>
          {props.children}
        </Dynamic>
      </Portal>
    </Show>
  );
}

export function DrawerHeader(props: PrimitiveDivProps & { style?: string }) {
  const rest = omit(props, "children", "class", "style");
  return (
    <div
      class={_CN("flex flex-col gap-1 border-b border-border-subtle px-5 py-4 pr-12", props.class, props.style)}
      {...rest}
    >
      {props.children}
    </div>
  );
}

export function DrawerTitle(props: PrimitiveDivProps & { style?: string }) {
  const rest = omit(props, "children", "class", "style");
  const ctx = useDrawer();
  const id = (rest as { id?: string }).id ?? `drawer-title-${createLocalId()}`;

  onSettled(() => {
    ctx.setTitleId(id);
    return () => ctx.setTitleId(undefined);
  });

  return (
    <h2
      id={id}
      class={_CN("text-sm font-semibold text-text-primary leading-tight", props.class, props.style)}
      {...rest}>
      {props.children}
    </h2>
  );
}

export function DrawerDescription(props: PrimitiveDivProps & { style?: string }) {
  const rest = omit(props, "children", "class", "style");
  return (
    <p class={_CN("text-xs text-text-secondary leading-relaxed", props.class, props.style)} {...rest}>
      {props.children}
    </p>
  );
}

export function DrawerBody(props: PrimitiveDivProps & { style?: string }) {
  const rest = omit(props, "children", "class", "style");
  return (
    <div class={_CN("flex-1 overflow-y-auto px-5 py-4 text-sm text-text-secondary", props.class, props.style)} {...rest}>
      {props.children}
    </div>
  );
}

export function DrawerFooter(props: PrimitiveDivProps & { style?: string }) {
  const rest = omit(props, "children", "class", "style");
  return (
    <div
      class={_CN(
        "flex items-center justify-end gap-2 border-t border-border-subtle px-5 py-3.5",
        props.class,
        props.style
      )}
      {...rest}
    >
      {props.children}
    </div>
  );
}

export function DrawerClose(props: DrawerTriggerProps) {
  const rest = omit(props, "as", "children", "ref", "style", "class", "onClick");
  const ctx = useDrawer();
  let elRef: HTMLElement | undefined;

  onSettled(() => {
    if (elRef) return attachMotionPress(elRef);
  });

  return (
    <Dynamic
      component={props.as || "button"}
      type="button"
      ref={(el: HTMLElement) => {
        elRef = el;
        props.ref?.(el);
      }}
      onClick={(e: MouseEvent) => {
        ctx.close();
        if (typeof props.onClick === "function") {
          (props.onClick as (ev: MouseEvent) => void)(e);
        }
      }}
      class={_CN("cursor-pointer", props.style, props.class)}
      {...rest}
    >
      {props.children}
    </Dynamic>
  );
}

export const Drawer = Object.assign(DrawerRoot, {
  Trigger: DrawerTrigger,
  Content: DrawerContent,
  Header: DrawerHeader,
  Title: DrawerTitle,
  Description: DrawerDescription,
  Body: DrawerBody,
  Footer: DrawerFooter,
  Close: DrawerClose,
});

export default Drawer;

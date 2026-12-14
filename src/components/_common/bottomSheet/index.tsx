import { createEffect, createSignal, omit, onSettled, ParentComponent, Show } from "solid-js";
import { Dynamic, isServer, type JSX, Portal } from "@solidjs/web";
import { As, PolymorphicComponent } from "../../../types";
import { PrimitiveButtonProps, PrimitiveDivProps } from "../../../types/primitive";
import { _CN } from "../../../utils/cn";
import { animateMotionBackdrop, animateMotionSheet, attachMotionPress } from "../../../utils/motion";
import Container from "../container";
import { BottomSheetContext, useBottomSheet } from "./context";

type BottomSheetType = {
  children?: JSX.Element;
  open?: boolean;
  onOpenChange?: (val: boolean) => void;
};

const BottomSheetRoot: ParentComponent<BottomSheetType> = (props) => {
  const [internalOpen, setInternalOpen] = createSignal<boolean>(false);
  const [trigger, setTrigger] = createSignal<HTMLElement | undefined>();
  const [content, setContent] = createSignal<HTMLElement | undefined>();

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
    (opened) => {
      if (!opened || isServer) return;
      const handleEscape = (e: KeyboardEvent) => {
        if (e.key === "Escape") close();
      };
      document.addEventListener("keydown", handleEscape);
      return () => document.removeEventListener("keydown", handleEscape);
    }
  );

  return (
    <BottomSheetContext value={{ isOpen, toggle, open, close, setTrigger, setContent, trigger, content }}>
      {props.children}
    </BottomSheetContext>
  );
};

interface BottomSheetTriggerBaseProps extends PrimitiveButtonProps, As {
  children?: JSX.Element;
  ref?: (el: HTMLElement) => void;
  style?: string;
}
type BottomSheetTriggerProps = PolymorphicComponent<BottomSheetTriggerBaseProps, "button">;

const BottomSheetTrigger = (props: BottomSheetTriggerProps) => {
  const rest = omit(props, "as", "children", "ref", "style", "class");
  const ctx = useBottomSheet();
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
      ref={(el: HTMLElement) => {
        elRef = el;
        props.ref?.(el);
      }}
      onClick={ctx.open}
      class={_CN(props.style, props.class)}
      {...rest}
    >
      {props.children}
    </Dynamic>
  );
};

interface BottomSheetBodyBaseProps extends PrimitiveDivProps, As {
  children?: JSX.Element;
  ref?: (el: HTMLElement) => void;
  style?: string;
}
type BottomSheetBodyProps = PolymorphicComponent<BottomSheetBodyBaseProps, "div">;

const BottomSheetBody = (props: BottomSheetBodyProps) => {
  const rest = omit(props, "as", "children", "ref", "style", "class");
  const ctx = useBottomSheet();
  const [mounted, setMounted] = createSignal(false);
  const [backdropEl, setBackdropEl] = createSignal<HTMLElement | undefined>();
  const [panelEl, setPanelEl] = createSignal<HTMLElement | undefined>();

  createEffect(
    () => ctx.isOpen(),
    (open) => {
      if (open) {
        setMounted(true);
        return;
      }
      const timer = setTimeout(() => {
        setMounted(false);
        setBackdropEl(undefined);
        setPanelEl(undefined);
        ctx.setContent(undefined);
      }, 200);
      return () => clearTimeout(timer);
    }
  );

  createEffect(
    () => [mounted(), ctx.isOpen(), backdropEl(), panelEl()] as const,
    ([isMounted, opened, backdrop, panel]) => {
      if (!isMounted || !panel || isServer) return;
      const backdropAnim = backdrop ? animateMotionBackdrop(backdrop, opened) : undefined;
      const panelAnim = animateMotionSheet(panel, opened, 28);
      return () => {
        backdropAnim?.stop();
        panelAnim.stop();
      };
    }
  );

  return (
    <Show when={mounted() && !isServer && typeof document !== "undefined"}>
      <Portal mount={document.body}>
        <div
          ref={(el) => setBackdropEl(el)}
          data-animated
          class={_CN(
            "fixed inset-0 z-[105] bg-black/55 will-change-[opacity]",
            ctx.isOpen() ? "pointer-events-auto" : "pointer-events-none"
          )}
          style={{ opacity: 0 }}
          onClick={() => ctx.close()}
        />
        <div class="pointer-events-none fixed inset-x-0 bottom-0 z-[106] flex justify-center p-2 sm:p-4">
          <Dynamic
            component={props.as || "div"}
            role="dialog"
            aria-modal="true"
            data-animated
            ref={(node: HTMLElement) => {
              setPanelEl(node);
              ctx.setContent(node);
              props.ref?.(node);
            }}
            class={_CN(
              "pointer-events-auto w-full max-w-lg rounded-xl border border-border-strong bg-bg-surface p-5 text-text-primary will-change-[transform,opacity]",
              props.style,
              props.class
            )}
            style={{ opacity: 0 }}
            {...rest}
          >
            <div class="mx-auto mb-3 h-1 w-10 rounded-full bg-border-strong" aria-hidden="true" />
            {props.children}
          </Dynamic>
        </div>
      </Portal>
    </Show>
  );
};

const BottomSheetClose = (props: BottomSheetTriggerProps) => {
  const rest = omit(props, "as", "children", "ref", "style", "class");
  const ctx = useBottomSheet();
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
      onClick={() => ctx.close()}
      class={_CN(props.style, props.class)}
      {...rest}
    >
      {props.children}
    </Dynamic>
  );
};

const BottomSheet = {
  Root: BottomSheetRoot,
  Trigger: BottomSheetTrigger,
  Close: BottomSheetClose,
  Group: Container,
  Body: BottomSheetBody,
};

export { BottomSheet, useBottomSheet };
export { DeleteConfirmBottomSheet } from "./deleteConfirmBottomSheet";
export type { DeleteConfirmBottomSheetProps } from "./deleteConfirmBottomSheet";
export type { BottomSheetType };

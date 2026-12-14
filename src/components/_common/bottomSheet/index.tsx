import { createEffect, createSignal, omit, onSettled, ParentComponent, Show } from "solid-js";
import { Dynamic, isServer, type JSX, Portal } from "@solidjs/web";
import { As, PolymorphicComponent } from "../../../types";
import { PrimitiveButtonProps, PrimitiveDivProps } from "../../../types/primitive";
import { _CN } from "../../../utils/cn";
import { attachMotionPress } from "../../../utils/motion";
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
  const [visible, setVisible] = createSignal(false);
  const [mounted, setMounted] = createSignal(false);

  createEffect(
    () => ctx.isOpen(),
    (open) => {
      if (open) {
        setMounted(true);
        const frame = requestAnimationFrame(() => setVisible(true));
        return () => cancelAnimationFrame(frame);
      }
      setVisible(false);
      const timer = setTimeout(() => {
        setMounted(false);
        ctx.setContent(undefined);
      }, 240);
      return () => clearTimeout(timer);
    }
  );

  return (
    <Show when={mounted() && !isServer && typeof document !== "undefined"}>
      <Portal mount={document.body}>
        <div
          data-animated
          class={_CN(
            "fixed inset-0 z-[105] bg-black/55 backdrop-blur-[2px] transition-opacity duration-[220ms] ease-[var(--ease-out)]",
            visible() ? "opacity-100" : "opacity-0 pointer-events-none"
          )}
          onClick={() => ctx.close()}
        />
        <div class="pointer-events-none fixed inset-x-0 bottom-0 z-[106] flex justify-center p-2 sm:p-4">
          <Dynamic
            component={props.as || "div"}
            role="dialog"
            aria-modal="true"
            data-animated
            ref={(node: HTMLElement) => {
              ctx.setContent(node);
              props.ref?.(node);
            }}
            class={_CN(
              "pointer-events-auto w-full max-w-lg rounded-xl border border-border-strong bg-bg-surface p-5 text-text-primary transition-[opacity,transform] duration-[240ms] ease-[var(--ease-drawer)]",
              visible() ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8",
              props.style,
              props.class
            )}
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

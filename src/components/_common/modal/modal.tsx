import { createEffect, createSignal, omit, onSettled, ParentComponent, Show } from "solid-js";
import { Dynamic, isServer, Portal } from "@solidjs/web";
import { JSX } from "@solidjs/web/jsx-runtime";
import { PolymorphicComponent } from "../../../types";
import {
  PrimitiveButtonProps,
  PrimitiveDivProps,
  PrimitiveParagraphProps,
  PrimitiveSpanProps,
} from "../../../types/primitive";
import { _CN } from "../../../utils/cn";
import { createFocusTrap } from "../../../utils/focusTrap";
import { createLocalId } from "../../../utils/createLocalId";
import { animateMotionBackdrop, animateMotionModal, attachMotionPress } from "../../../utils/motion";
import Container from "../container";
import { ModalContext, useModal } from "./context";

type ModalType = {
  children?: JSX.Element;
  open?: boolean; // control modal from parents
  onOpenChange?: (val: boolean) => void;
};

const ModalRoot: ParentComponent<ModalType> = (props) => {
  const [internalOpen, setInternalOpen] = createSignal<boolean>(false);
  const [trigger, setTrigger] = createSignal<HTMLElement>();
  const [content, setContent] = createSignal<HTMLElement>();
  const [titleId, setTitleId] = createSignal<string>();

  const isOpen = () => props.open ?? internalOpen();
  const toggle = () => setOpen(!isOpen());
  const open = () => setOpen(true);
  const close = () => setOpen(false);

  const setOpen = (val: boolean) => {
    if (props.onOpenChange) {
      props.onOpenChange(val);
    } else {
      setInternalOpen(val);
    }
  };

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

  return (
    <ModalContext
      value={{ isOpen, toggle, open, close, setTrigger, setContent, trigger, content, titleId, setTitleId }}
    >
      {props?.children}
    </ModalContext>
  );
};

interface ModalTriggerBaseProps extends PrimitiveButtonProps {
  children?: JSX.Element;
  ref?: (el: HTMLElement) => void;
  style?: string;
  class?: string;
}
type ModalTriggerProps = PolymorphicComponent<ModalTriggerBaseProps, "button">;

const ModalTrigger = (props: ModalTriggerProps) => {
  const rest = omit(props, "as", "children", "ref", "style", "class");
  const ctx = useModal();
  let elRef: HTMLElement | undefined;

  onSettled(() => {
    if (elRef) return attachMotionPress(elRef);
  });

  return (
    <Dynamic
      component={props?.as || "button"}
      class={_CN("", props?.style, props?.class)}
      ref={(el: HTMLElement) => {
        elRef = el;
        props?.ref?.(el);
        ctx?.setTrigger(el);
      }}
      onClick={ctx?.open}
      {...rest}>
      {props?.children}
    </Dynamic>
  );
};

interface ModalBodyBaseProps extends PrimitiveDivProps {
  children?: JSX.Element;
  ref?: (el: HTMLElement) => void;
  style?: string;
  class?: string;
  /** `center` (default), `top`, `bottom`, or `top-right` */
  placement?: "center" | "top" | "bottom" | "top-right";
}
type ModalBodyProps = PolymorphicComponent<ModalBodyBaseProps, "div">;

const ModalBody = (props: ModalBodyProps) => {
  const rest = omit(props, "as", "children", "ref", "style", "class", "placement");
  const ctx = useModal();
  const [mounted, setMounted] = createSignal(false);
  const [backdropEl, setBackdropEl] = createSignal<HTMLElement | undefined>();
  const [panelEl, setPanelEl] = createSignal<HTMLElement | undefined>();

  const placementClass = () => {
    switch (props.placement ?? "center") {
      case "top":
        return "items-start justify-center pt-10";
      case "bottom":
        return "items-end justify-center pb-6";
      case "top-right":
        return "items-start justify-end pt-6 pr-6";
      default:
        return "items-center justify-center";
    }
  };

  createEffect(
    () => ctx.isOpen(),
    (open) => {
      if (open) {
        setMounted(true);
        return;
      }
      const unmountTimer = setTimeout(() => {
        setMounted(false);
        setBackdropEl(undefined);
        setPanelEl(undefined);
      }, 180);
      return () => clearTimeout(unmountTimer);
    }
  );

  createEffect(
    () => [mounted(), ctx.isOpen(), backdropEl(), panelEl()] as const,
    ([isMounted, opened, backdrop, panel]) => {
      if (!isMounted || !panel || isServer) return;
      const backdropAnim = backdrop ? animateMotionBackdrop(backdrop, opened) : undefined;
      const panelAnim = animateMotionModal(panel, opened);
      return () => {
        backdropAnim?.stop();
        panelAnim.stop();
      };
    }
  );

  createFocusTrap(panelEl, () => mounted() && ctx.isOpen(), ctx.trigger);

  return (
    <Show when={mounted()}>
      <Portal>
        <div
          ref={(el) => setBackdropEl(el)}
          data-animated
          class="fixed inset-0 z-50 bg-black/55 will-change-[opacity]"
          style={{ opacity: 0 }}
          aria-hidden="true"
          onClick={() => ctx.close()}
        />
        <div
          class={_CN(
            "pointer-events-none fixed inset-0 z-50 flex p-4",
            placementClass()
          )}
        >
          <Dynamic
            component={props?.as || "div"}
            role="dialog"
            aria-modal="true"
            aria-labelledby={ctx.titleId?.()}
            data-animated
            data-visible={ctx.isOpen() ? "true" : "false"}
            class={_CN(
              "pointer-events-auto max-h-[calc(100vh-2rem)] max-w-[calc(100vw-2rem)] overflow-y-auto overscroll-contain rounded-sm bg-bg-surface text-text-primary p-2 will-change-[transform,opacity]",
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
        </div>
      </Portal>
    </Show>
  );
};

interface ModalActionButtonBaseProps extends PrimitiveButtonProps {
  children?: JSX.Element;
  ref?: (el: HTMLElement) => void;
  style?: string;
  class?: string;
}
type ModalActionButtonProps = PolymorphicComponent<ModalActionButtonBaseProps, "button">;

const ModalActionButton = (props: ModalActionButtonProps) => {
  const rest = omit(props, "as", "children", "ref", "style", "class");

  return (
    <Dynamic component={props?.as || "button"} ref={props?.ref} class={_CN("", props?.style, props?.class)} {...rest}>
      {props?.children}
    </Dynamic>
  );
};

interface ModalTitleBaseProps extends PrimitiveSpanProps {
  children?: JSX.Element;
  ref?: (el: HTMLElement) => void;
  style?: string;
  class?: string;
}
type ModalTitleProps = PolymorphicComponent<ModalTitleBaseProps, "span">;

const ModalTitle = (props: ModalTitleProps) => {
  const rest = omit(props, "as", "children", "ref", "style", "class");
  const ctx = useModal();
  const id = (rest as { id?: string }).id ?? `modal-title-${createLocalId()}`;

  onSettled(() => {
    ctx.setTitleId(id);
  });

  return (
    <Dynamic
      component={props?.as || "span"}
      id={id}
      ref={props?.ref}
      class={_CN("", props?.style, props?.class)}
      {...rest}>
      {props?.children}
    </Dynamic>
  );
};

interface ModalSubtitleBaseProps extends PrimitiveParagraphProps {
  children?: JSX.Element;
  ref?: (el: HTMLElement) => void;
  style?: string;
  class?: string;
}
type ModalSubtitleProps = PolymorphicComponent<ModalSubtitleBaseProps, "p">;

const ModalSubtitle = (props: ModalSubtitleProps) => {
  const rest = omit(props, "as", "children", "ref", "style", "class");

  return (
    <Dynamic component={props?.as || "p"} ref={props?.ref} class={_CN("", props?.style, props?.class)} {...rest}>
      {props?.children}
    </Dynamic>
  );
};

interface ModalCloseBaseProps extends PrimitiveButtonProps {
  children?: JSX.Element;
  ref?: (el: HTMLElement) => void;
  style?: string;
  class?: string;
}
type ModalCloseProps = PolymorphicComponent<ModalCloseBaseProps, "button">;

const ModalClose = (props: ModalCloseProps) => {
  const rest = omit(props, "as", "children", "ref", "style", "class");
  const ctx = useModal();
  let elRef: HTMLElement | undefined;

  onSettled(() => {
    if (elRef) return attachMotionPress(elRef);
  });

  return (
    <Dynamic
      component={props?.as || "button"}
      ref={(el: HTMLElement) => {
        elRef = el;
        props?.ref?.(el);
      }}
      class={_CN("", props?.style, props?.class)}
      onClick={ctx?.close}
      {...rest}>
      {props?.children}
    </Dynamic>
  );
};

const Modal = {
  Root: ModalRoot,
  Trigger: ModalTrigger,
  Body: ModalBody,
  Header: Container,
  Footer: Container,
  Content: Container,
  Title: ModalTitle,
  Subtitle: ModalSubtitle,
  ActionBtn: ModalActionButton,
  Close: ModalClose,
};

export { Modal };

import { Component, omit, onSettled, Show } from "solid-js";
import { Dynamic } from "@solidjs/web";
import { JSX } from "@solidjs/web/jsx-runtime";
import { As, PolymorphicComponent } from "../../../types";
import { PrimitiveButtonProps, PrimitiveParagraphProps } from "../../../types/primitive";
import { _CN } from "../../../utils/cn";
import { attachMotionPress } from "../../../utils/motion";
import { Spinner } from "../spinner";

type ButtonVariant =
  | "default"
  | "primary"
  | "secondary"
  | "success"
  | "warning"
  | "info"
  | "danger"
  | "ghost"
  | "unstyled";
type ButtonSize = "sm" | "md" | "icon" | "none";

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  default:
    "bg-bg-surface-2 hover:bg-bg-surface-3 text-text-primary border border-border hover:border-border-strong rounded-md font-medium",
  primary:
    "bg-primary-600 hover:bg-primary-500 text-on-primary border border-primary-700/40 rounded-md font-medium",
  secondary:
    "bg-bg-surface-2 hover:bg-bg-surface-3 text-text-primary border border-border hover:border-border-strong rounded-md font-medium",
  success:
    "bg-success-subtle-bg hover:brightness-110 text-success-subtle-text border border-success-subtle-border rounded-md font-medium",
  warning:
    "bg-warning-subtle-bg hover:brightness-110 text-warning-subtle-text border border-warning-subtle-border rounded-md font-medium",
  info:
    "bg-info-subtle-bg hover:brightness-110 text-info-subtle-text border border-info-subtle-border rounded-md font-medium",
  danger:
    "bg-danger-subtle-bg hover:brightness-110 text-danger-subtle-text border border-danger-subtle-border rounded-md font-medium",
  ghost: "rounded-md text-text-secondary hover:bg-bg-surface-2 hover:text-text-primary font-medium",
  unstyled: "",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "px-3 py-1.5 text-xs gap-1.5",
  md: "px-4 py-2 text-sm gap-2",
  icon: "p-1.5 gap-1 rounded-md",
  none: "",
};

interface ButtonBaseProps extends PrimitiveButtonProps {
  as?: keyof JSX.IntrinsicElements | Component<any>;
  children?: JSX.Element;
  ref?: (el: HTMLElement) => void;
  class?: string;
  type?: "reset" | "submit" | "button";
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
}
type ButtonProps = PolymorphicComponent<ButtonBaseProps, "button">;

/**
 * Reusable polymorphic Button supporting consistent variants, sizes, and loading state.
 */
const Button = (props: ButtonProps) => {
  let buttonEl: HTMLElement | undefined;
  const rest = omit(props, "as", "ref", "children", "class", "type", "variant", "size", "loading", "disabled");
  const variantClass = () => VARIANT_CLASSES[props.variant ?? "default"];
  const sizeClass = () => SIZE_CLASSES[props.size ?? "md"];
  const isDisabled = () => Boolean(props.disabled || props.loading);

  onSettled(() => {
    if (!buttonEl) return;
    return attachMotionPress(buttonEl, () => props.variant !== "unstyled" && !isDisabled());
  });

  return (
    <Dynamic
      component={props.as || "button"}
      ref={(el: HTMLElement) => {
        buttonEl = el;
        if (typeof props.ref === "function") {
          props.ref(el);
        }
      }}
      type={props?.type || "button"}
      disabled={isDisabled()}
      aria-busy={props.loading ? "true" : undefined}
      data-variant={props.variant ?? "default"}
      class={_CN(
        props.variant === "unstyled"
          ? ""
          : "inline-flex items-center justify-center outline-none cursor-pointer transition-[background-color,color,border-color,opacity] duration-[160ms] ease-[var(--ease-out)] disabled:opacity-45 disabled:pointer-events-none",
        variantClass(),
        sizeClass(),
        props?.class
      )}
      {...rest}>
      <Show when={props.loading}>
        <Spinner size={13} />
      </Show>
      {props.children}
    </Dynamic>
  );
};

interface ButtonTextBaseProps extends PrimitiveParagraphProps, As {
  children?: JSX.Element;
  ref?: (el: HTMLElement) => void;
  style?: string;
}
type ButtonTextProps = PolymorphicComponent<ButtonTextBaseProps, "p">;

const ButtonText = (props: ButtonTextProps) => {
  const rest = omit(props, "children", "as", "style");
  return (
    <Dynamic component={props?.as || "p"} class={_CN("text-sm", props?.style)} {...rest}>
      {props?.children}
    </Dynamic>
  );
};

export { Button, ButtonText };
export type { ButtonVariant, ButtonSize, ButtonProps };

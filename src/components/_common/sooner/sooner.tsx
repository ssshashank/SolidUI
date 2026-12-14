import { omit, For, Show, createSignal, onSettled } from "solid-js";
import { Dynamic, Portal, isServer } from "@solidjs/web";
import { JSX } from "@solidjs/web/jsx-runtime";
import { As, PolymorphicComponent } from "../../../types";
import { PrimitiveButtonProps } from "../../../types/primitive";
import { _CN } from "../../../utils/cn";
import { SoonerItem, soonerState, SoonerVariant } from "./store";

const _soonerPositionStyles = {
  "top-left": "top-4 left-4 items-start",
  "top-right": "top-4 right-4 items-end",
  "top-center": "top-4 left-1/2 -translate-x-1/2 items-center",
  "bottom-left": "bottom-4 left-4 items-start",
  "bottom-right": "bottom-4 right-4 items-end",
  "bottom-center": "bottom-4 left-1/2 -translate-x-1/2 items-center",
} as const;
type SoonerPosition = keyof typeof _soonerPositionStyles;

const _soonerVariantStyle: Record<SoonerVariant, string> = {
  default: "bg-bg-surface text-text-primary border border-border",
  success: "bg-bg-surface text-success-subtle-text border border-success-subtle-border",
  error: "bg-bg-surface text-danger-subtle-text border border-danger-subtle-border",
  warning: "bg-bg-surface text-warning-subtle-text border border-warning-subtle-border",
  info: "bg-bg-surface text-info-subtle-text border border-info-subtle-border",
};

interface SoonerActionBaseProps extends PrimitiveButtonProps, As {
  children?: JSX.Element;
  onClick?: (e: MouseEvent) => void;
  style?: string;
}
type SoonerActionProps = PolymorphicComponent<SoonerActionBaseProps, "button">;

const SoonerAction = (props: SoonerActionProps) => {
  const rest = omit(props, "children", "as", "style", "onClick");

  return (
    <Dynamic
      component={props.as ?? "button"}
      onClick={props.onClick}
      class={_CN(
        "mt-1 text-xs underline underline-offset-2 opacity-80 hover:opacity-100 transition-opacity cursor-pointer",
        props.style
      )}
      {...rest}>
      {props.children}
    </Dynamic>
  );
};

type SoonerItemCardProps = {
  sooner: SoonerItem;
  isBottom?: boolean;
};

const SoonerItemCard = (props: SoonerItemCardProps) => {
  const [visible, setVisible] = createSignal<boolean>(false);

  onSettled(() => {
    requestAnimationFrame(() => setVisible(true));
  });

  const variantStyle = () => _soonerVariantStyle[props.sooner.variant ?? "default"];
  const hiddenTransform = () =>
    props.isBottom ? "opacity-0 translate-y-4 scale-[0.97]" : "opacity-0 -translate-y-4 scale-[0.97]";

  return (
    <div
      data-animated
      class={_CN(
        "relative flex items-center justify-between gap-3 px-4 py-2.5 rounded-md border text-xs font-medium",
        "min-w-[240px] max-w-sm w-full",
        "transition-[opacity,transform] duration-[350ms] ease",
        variantStyle(),
        visible() ? "opacity-100 translate-y-0 scale-100" : hiddenTransform()
      )}
      role="status"
      aria-live="polite">
      <div class="flex-1 min-w-0">
        {typeof props.sooner.content === "string" ? <span>{props.sooner.content}</span> : props.sooner.content}
      </div>
    </div>
  );
};

type SoonerBodyProps = {
  position?: SoonerPosition;
  class?: string;
};

const SoonerBody = (props: SoonerBodyProps) => {
  const positionStyle = () => _soonerPositionStyles[props.position ?? "top-right"];
  const isBottom = () => (props.position ?? "top-right").startsWith("bottom");

  return (
    <Show when={!isServer && typeof document !== "undefined"}>
      <Portal mount={document.body}>
        <div class={_CN("pointer-events-none fixed z-[110] flex flex-col gap-2", positionStyle(), props.class)} aria-label="Notifications">
          <For each={soonerState.sooner}>
            {(sooner) => (
              <div class="pointer-events-auto">
                <SoonerItemCard sooner={sooner} isBottom={isBottom()} />
              </div>
            )}
          </For>
        </div>
      </Portal>
    </Show>
  );
};

export { SoonerAction, SoonerBody };
export type { SoonerPosition };

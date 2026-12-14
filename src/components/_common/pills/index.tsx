import { omit, ParentComponent } from "solid-js";
import { Dynamic } from "@solidjs/web";
import { JSX } from "@solidjs/web/jsx-runtime";
import { As, PolymorphicComponent } from "../../../types";
import { PrimitiveButtonProps, PrimitiveSpanProps } from "../../../types/primitive";
import { _CN } from "../../../utils/cn";
import { createBGColorGenerator } from "../../../reactive/createBgColor";

type PillsType = {
  children?: JSX.Element;
  style?: string;
};

const Pills: ParentComponent<PillsType> = (props) => {
  return <div class={_CN("flex flex-wrap items-center gap-1", props?.style)}>{props?.children}</div>;
};

interface PillsActionBaseProps extends PrimitiveButtonProps, As {
  children?: JSX.Element;
  ref?: (el: HTMLElement) => void;
  style?: string;
  isDismissible?: boolean;
}
type PillsActionProps = PolymorphicComponent<PillsActionBaseProps, "button">;

const PillsAction = (props: PillsActionProps) => {
  const rest = omit(props, "children", "ref", "style", "as", "isDismissible");

  return (
    <Dynamic component={props?.as || "button"} ref={props?.ref} class={_CN("", props?.style)} {...rest}>
      {props?.children}
    </Dynamic>
  );
};

interface PillsLabelBaseProps extends PrimitiveSpanProps, As {
  title?: string;
  style?: string;
}
type PillsLabelProps = PolymorphicComponent<PillsLabelBaseProps, "span">;

const PillsLabel = (props: PillsLabelProps) => {
  const rest = omit(props, "title", "style");
  const [bg] = createBGColorGenerator(() => props.title || "");

  return (
    <span
      {...rest}
      style={{
        "background-color": bg() + "28",
        padding: "2px 8px",
        "border-width": "1px",
        "border-color": bg() + "66",
        "border-radius": "9999px",
        "margin-right": "5px",
        "font-size": "11px",
        "line-height": "1.2",
      }}
      class={_CN("inline-flex items-center text-text-primary", props?.style)}>
      {props.title}
    </span>
  );
};

export { Pills, PillsAction, PillsLabel };

import { omit } from "solid-js";
import { Dynamic, type JSX } from "@solidjs/web";
import { As, PolymorphicComponent } from "../../../types";
import { PrimitiveParagraphProps } from "../../../types/primitive";
import { _CN } from "../../../utils/cn";

interface TextBaseProps extends PrimitiveParagraphProps, As {
  children?: JSX.Element;
  ref?: (el: HTMLElement) => void;
  style?: string;
}

type TextProps = PolymorphicComponent<TextBaseProps, "p">;

const Text = (props: TextProps) => {
  const rest = omit(props, "ref", "as", "children", "style", "class");

  return (
    <Dynamic
      class={_CN("text-text-primary", props.style, props.class)}
      ref={props.ref}
      component={props.as || "p"}
      {...rest}
    >
      {props.children}
    </Dynamic>
  );
};

export { Text };
export type { TextProps };

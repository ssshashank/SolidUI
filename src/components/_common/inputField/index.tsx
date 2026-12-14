import { omit, ParentComponent } from "solid-js";
import { Dynamic, type JSX } from "@solidjs/web";
import { As, PolymorphicComponent } from "../../../types";
import {
  PrimitiveDivProps,
  PrimitiveInputProps,
  PrimitiveLabelProps,
  PrimitiveParagraphProps,
} from "../../../types/primitive";
import { _CN } from "../../../utils/cn";
import { FIELD_ERROR_CLASS } from "../../../utils/formErrors";

const InputFieldRoot: ParentComponent = (props) => {
  return <>{props.children}</>;
};

interface InputFieldBaseProps extends PrimitiveInputProps, As {
  children?: JSX.Element;
  ref?: (el: HTMLElement) => void;
  style?: string;
}
type InputFieldProps = PolymorphicComponent<InputFieldBaseProps, "input">;

const InputFieldBase = (props: InputFieldProps) => {
  const rest = omit(props, "as", "ref", "children", "style", "class");

  return (
    <Dynamic
      component={props.as || "input"}
      ref={props.ref}
      class={_CN(
        "w-full rounded-md border border-border bg-bg-surface px-3 py-1.5 text-sm text-text-primary placeholder:text-text-tertiary outline-none transition-colors focus:border-primary-500",
        props.style,
        props.class
      )}
      {...rest}
    >
      {props.children}
    </Dynamic>
  );
};

interface InputFieldBaseLabelProps extends PrimitiveLabelProps, As {
  children?: JSX.Element;
  ref?: (el: HTMLElement) => void;
  style?: string;
}
type InputFieldLabelProps = PolymorphicComponent<InputFieldBaseLabelProps, "label">;

const InputFieldLabel = (props: InputFieldLabelProps) => {
  const rest = omit(props, "as", "children", "ref", "style", "class");

  return (
    <Dynamic
      component={props.as || "label"}
      ref={props.ref}
      class={_CN("text-xs font-medium text-text-secondary", props.style, props.class)}
      {...rest}
    >
      {props.children}
    </Dynamic>
  );
};

interface InputFieldBaseErrorProps extends PrimitiveParagraphProps, As {
  children?: JSX.Element;
  ref?: (el: HTMLElement) => void;
  style?: string;
}
type InputFieldErrorProps = PolymorphicComponent<InputFieldBaseErrorProps, "p">;

const InputFieldError = (props: InputFieldErrorProps) => {
  const rest = omit(props, "children", "as", "style", "ref", "class");
  return (
    <Dynamic
      ref={props.ref}
      component={props.as || "p"}
      class={_CN(FIELD_ERROR_CLASS, props.style, props.class)}
      data-form-error=""
      {...rest}
    >
      {props.children}
    </Dynamic>
  );
};

interface InputFieldBaseContainerProps extends PrimitiveDivProps, As {
  children?: JSX.Element;
  ref?: (el: HTMLElement) => void;
  style?: string;
}
type InputFieldContainerProps = PolymorphicComponent<InputFieldBaseContainerProps, "div">;

const InputFieldContainer = (props: InputFieldContainerProps) => {
  const rest = omit(props, "children", "as", "style", "ref", "class");

  return (
    <Dynamic
      ref={props.ref}
      component={props.as || "div"}
      class={_CN(props.style, props.class)}
      {...rest}
    >
      {props.children}
    </Dynamic>
  );
};

const Input = {
  Root: InputFieldRoot,
  Field: InputFieldBase,
  Label: InputFieldLabel,
  Error: InputFieldError,
  Icon: InputFieldContainer,
  Container: InputFieldContainer,
};

export { Input };

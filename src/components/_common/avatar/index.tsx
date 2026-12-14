import { Dynamic, type JSX } from "@solidjs/web";
import { Accessor, createEffect, createSignal, omit, ParentComponent, Show, useContext } from "solid-js";
import createInitial from "../../../reactive/createInitials";
import { createBGColorGenerator } from "../../../reactive/createBgColor";
import { As, PolymorphicComponent } from "../../../types";
import { PrimitiveImageProps, PrimitiveSpanProps } from "../../../types/primitive";
import { _CN } from "../../../utils/cn";
import { AvatarContext, type AvatarShape } from "./context";

const AVATAR_SHAPE_CLASSES: Record<AvatarShape, string> = {
  circle: "rounded-full",
  rounded: "rounded-lg",
  square: "rounded-none",
};

const useOptionalAvatarContext = () => {
  try {
    return useContext(AvatarContext);
  } catch {
    return undefined;
  }
};

type AvatarType = {
  children?: JSX.Element;
  shape?: AvatarShape;
};

const AvatarRoot: ParentComponent<AvatarType> = (props) => {
  const [isError, setError] = createSignal<boolean>(false);
  const [hasImage, setHasImage] = createSignal<boolean>(false);

  return (
    <AvatarContext value={{ isError, setError, hasImage, setHasImage, shape: () => props.shape ?? "circle" }}>
      {props.children}
    </AvatarContext>
  );
};

interface AvatarContainerBaseProps extends PrimitiveSpanProps, As {
  children?: JSX.Element;
  ref?: (el: HTMLElement) => void;
  style?: string;
  shape?: AvatarShape;
}
type AvatarContainerProps = PolymorphicComponent<AvatarContainerBaseProps, "span">;

const AvatarContainer = (props: AvatarContainerProps) => {
  const rest = omit(props, "children", "ref", "style", "as", "shape");
  const ctx = useOptionalAvatarContext();

  return (
    <Dynamic
      component={props.as || "span"}
      ref={props.ref}
      class={_CN(
        "relative inline-flex h-8 w-8 shrink-0 items-center justify-center",
        AVATAR_SHAPE_CLASSES[props.shape ?? ctx?.shape() ?? "circle"],
        props.style
      )}
      {...rest}
    >
      {props.children}
    </Dynamic>
  );
};

interface AvatarImageBaseProps extends PrimitiveImageProps {
  style?: string;
}
type AvatarImageProps = PolymorphicComponent<AvatarImageBaseProps, "img">;

const AvatarImage = (props: AvatarImageProps) => {
  const rest = omit(props, "style", "src", "class");
  const ctx = useOptionalAvatarContext();

  createEffect(
    () => props.src,
    (src) => {
      if (src && String(src).trim()) {
        ctx?.setHasImage(true);
        ctx?.setError(false);
      } else {
        ctx?.setHasImage(false);
        ctx?.setError(true);
      }
    }
  );

  return (
    <Show when={ctx?.hasImage() && !ctx?.isError()}>
      <img
        class={_CN(
          "h-full w-full object-cover",
          AVATAR_SHAPE_CLASSES[ctx?.shape() ?? "circle"],
          props.style,
          props.class
        )}
        onError={() => ctx?.setError(true)}
        src={props.src}
        {...rest}
      />
    </Show>
  );
};

type AvatarBadgeType = {
  style?: string;
  class?: string;
};

const AvatarBadge = (props: AvatarBadgeType) => {
  const rest = omit(props, "style", "class");
  return (
    <span
      data-av-badge="true"
      class={_CN(
        "absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-bg-surface bg-success-500",
        props.style,
        props.class
      )}
      {...rest}
    />
  );
};

type AvatarGroupType = {
  style?: string;
  class?: string;
  children?: JSX.Element;
};

const AvatarGroup = (props: AvatarGroupType) => {
  const rest = omit(props, "style", "class", "children");
  return (
    <div
      class={_CN("flex items-center -space-x-2", props.style, props.class)}
      role="group"
      {...rest}
    >
      {props.children}
    </div>
  );
};

type AvatarFallbackType = {
  style?: string;
  class?: string;
  text?: string | Accessor<string | undefined>;
};

const AvatarFallback = (props: AvatarFallbackType) => {
  const rest = omit(props, "style", "class", "text");
  const ctx = useOptionalAvatarContext();
  const text = () => (typeof props.text === "function" ? props.text() : props.text);
  const initials = createInitial(text);
  const [hexColor, textColor] = createBGColorGenerator(text, { mode: "soft-bg" });

  return (
    <Show when={!ctx?.hasImage() || ctx?.isError()}>
      <div
        data-av-badge="true"
        class={_CN(
          "flex h-full w-full items-center justify-center text-xs font-semibold select-none",
          AVATAR_SHAPE_CLASSES[ctx?.shape() ?? "circle"],
          props.style,
          props.class
        )}
        style={{
          "background-color": hexColor(),
          color: textColor(),
        }}
        {...rest}
      >
        {initials() || "?"}
      </div>
    </Show>
  );
};

type AvatarGroupCountType = {
  style?: string;
  class?: string;
  shape?: AvatarShape;
  children?: JSX.Element;
};

const AvatarGroupCount = (props: AvatarGroupCountType) => {
  const rest = omit(props, "style", "class", "shape", "children");

  return (
    <div
      class={_CN(
        "flex h-8 w-8 items-center justify-center border border-border bg-bg-surface-2 font-mono text-[11px] font-medium text-text-secondary",
        AVATAR_SHAPE_CLASSES[props.shape ?? "circle"],
        props.style,
        props.class
      )}
      role="group"
      {...rest}
    >
      {props.children}
    </div>
  );
};

const Avatar = {
  Root: AvatarRoot,
  Container: AvatarContainer,
  Group: AvatarGroup,
  Image: AvatarImage,
  Badge: AvatarBadge,
  Fallback: AvatarFallback,
  GroupCount: AvatarGroupCount,
};

export { Avatar };
export type { AvatarType, AvatarShape };

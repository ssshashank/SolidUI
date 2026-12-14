import { Show } from "solid-js";
import { createBGColorGenerator } from "../../../reactive/createBgColor";
import { createClipboard } from "../../../reactive/createClipboard";
import createInitial from "../../../reactive/createInitials";
import { _CN } from "../../../utils/cn";
import { motionPress } from "../../../utils/motion";

export type InitialsAvatarSize = "xs" | "sm" | "md" | "lg" | "xl";
export type InitialsAvatarShape = "circle" | "rounded" | "square";

export interface InitialsAvatarProps {
  name: string;
  size?: InitialsAvatarSize;
  shape?: InitialsAvatarShape;
  showName?: boolean;
  showHex?: boolean;
  copyHexOnClick?: boolean;
  class?: string;
}

const SIZE_CLASSES: Record<InitialsAvatarSize, string> = {
  xs: "h-6 w-6 text-[10px]",
  sm: "h-8 w-8 text-xs",
  md: "h-10 w-10 text-xs",
  lg: "h-12 w-12 text-sm",
  xl: "h-14 w-14 text-base",
};

const SHAPE_CLASSES: Record<InitialsAvatarShape, string> = {
  circle: "rounded-full",
  rounded: "rounded-lg",
  square: "rounded-xs",
};

export function InitialsAvatar(props: InitialsAvatarProps) {
  const [bg, text] = createBGColorGenerator(() => props.name || "");
  const initials = createInitial(() => props.name || "");
  const { copy } = createClipboard(1500);

  return (
    <div class={_CN("inline-flex items-center gap-2.5", props.class)}>
      <button
        type="button"
        ref={motionPress(() => Boolean(props.copyHexOnClick))}
        disabled={!props.copyHexOnClick}
        onClick={() => {
          if (props.copyHexOnClick) {
            copy(bg(), undefined, `Copied ${bg()} (${initials()})`);
          }
        }}
        title={props.copyHexOnClick ? `Copy ${bg()}` : props.name}
        style={{
          "background-color": bg(),
          color: text(),
        }}
        class={_CN(
          "flex shrink-0 items-center justify-center font-semibold tracking-wide select-none border border-border-subtle transition-[background-color,color] duration-[180ms] ease-[var(--ease-out)]",
          SIZE_CLASSES[props.size ?? "md"],
          SHAPE_CLASSES[props.shape ?? "circle"],
          props.copyHexOnClick ? "cursor-pointer" : "cursor-default disabled:opacity-100"
        )}
      >
        {initials() || "?"}
      </button>

      <Show when={props.showName || props.showHex}>
        <div class="min-w-0">
          <Show when={props.showName}>
            <p class="truncate text-xs font-medium text-text-primary leading-tight">
              {props.name || "Unnamed"}
            </p>
          </Show>
          <Show when={props.showHex}>
            <p class="truncate font-mono text-[11px] text-text-tertiary leading-tight">
              hex: {bg()} · text: {text()}
            </p>
          </Show>
        </div>
      </Show>
    </div>
  );
}

export const InitialsBadge = InitialsAvatar;
export default InitialsAvatar;

import { icons } from "lucide";
import { createMemo, For, omit, Show } from "solid-js";
import { Dynamic } from "@solidjs/web";
import type { IconProps } from "../../types";
import { _CN } from "../../utils/cn";

export type LucideIconName = keyof typeof icons;

export const LUCIDE_ICON_NAMES = Object.keys(icons) as LucideIconName[];

export interface LucideIconProps extends IconProps {
  name: LucideIconName | (string & {});
}

export function LucideIcon(props: LucideIconProps) {
  const rest = omit(props, "name", "size", "color", "strokeWidth", "class");
  const node = createMemo(() => icons[props.name as LucideIconName]);

  return (
    <Show when={node()}>
      {(items) => (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width={props.size ?? 18}
          height={props.size ?? 18}
          viewBox="0 0 24 24"
          fill="none"
          stroke={props.color ?? "currentColor"}
          stroke-width={props.strokeWidth ?? 2}
          stroke-linecap="round"
          stroke-linejoin="round"
          class={_CN("shrink-0", props.class)}
          aria-hidden="true"
          {...rest}
        >
          <For each={items()}>
            {([tag, attrs]) => <Dynamic component={tag} {...attrs} />}
          </For>
        </svg>
      )}
    </Show>
  );
}

export function createLucideIcon(name: LucideIconName) {
  return function NamedLucideIcon(props: IconProps) {
    return <LucideIcon name={name} {...props} />;
  };
}

export default LucideIcon;

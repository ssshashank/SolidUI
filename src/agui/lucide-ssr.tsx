import { createMemo, For, omit, Show } from "solid-js";
import { Dynamic } from "@solidjs/web";
import type { IconProps } from "../types";
import { _CN } from "../utils/cn";

/**
 * LucideIcon for the kit that writes HTML text (vite.agui-ssr.config.ts puts it in place of components/_icons/lucide.tsx). The table of
 * every icon would be two thirds of that file, so `agui` keeps it apart (kit-icons.txt) and answers for one icon at a time.
 */
type IconNode = [string, Record<string, string>][];
const iconOf = (name: string) => {
  const found = (globalThis as unknown as { aguiIcon?: (name: string) => string | undefined }).aguiIcon?.(name);
  return found ? (JSON.parse(found) as IconNode) : undefined;
};

export type LucideIconName = string;
/** Empty here: the kit never lists the icons (solidUI's own inspector imports the full module). */
export const LUCIDE_ICON_NAMES: LucideIconName[] = [];

export interface LucideIconProps extends IconProps {
  name: LucideIconName;
}

export function LucideIcon(props: LucideIconProps) {
  const rest = omit(props, "name", "size", "color", "strokeWidth", "class");
  const node = createMemo(() => iconOf(props.name));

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
          <For each={items()}>{([tag, attrs]) => <Dynamic component={tag} {...attrs} />}</For>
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

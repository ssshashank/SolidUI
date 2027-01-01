import { createMemo, createSignal, For, omit, Show } from "solid-js";
import { Dynamic } from "@solidjs/web";
import type { IconProps } from "../types";
import { _CN } from "../utils/cn";
import { waitFor } from "./first-drawing";

/**
 * The AGUI kit bundle's LucideIcon (vite.agui-kit.config.ts puts it in place of components/_icons/lucide.tsx). Lucide's table of
 * every icon is about 700 KB, so it is loaded the first time an icon is drawn, not with the page: until then the icon is empty.
 */
type IconNode = [string, Record<string, string>][];
const [table, setTable] = createSignal<Record<string, IconNode> | undefined>(undefined);
let asked: Promise<unknown> | undefined;
const load = () => {
  asked ??= import("lucide").then((m) => setTable(() => m.icons as unknown as Record<string, IconNode>));
  if (!table()) waitFor(asked);
};

export type LucideIconName = string;
/** Empty here: the kit never lists the icons (solidUI's own inspector imports the full module). */
export const LUCIDE_ICON_NAMES: LucideIconName[] = [];

export interface LucideIconProps extends IconProps {
  name: LucideIconName;
}

export function LucideIcon(props: LucideIconProps) {
  const rest = omit(props, "name", "size", "color", "strokeWidth", "class");
  load();
  const node = createMemo(() => table()?.[props.name]);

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

import { For, Show } from "solid-js";
import { Dynamic } from "@solidjs/web";
import type { JSX } from "@solidjs/web/jsx-runtime";
import { LUNA_COMPONENTS } from "./components";
import { createLunaRuntime, isDynamic } from "./runtime";
import type { LunaArtifact, LunaNode } from "./types";

export interface LunaRendererProps {
  /** A compiled artifact from `luna build` (compiled against registry/solidui). */
  artifact: LunaArtifact;
  onNavigate?: (to: string) => void;
  onRefetch?: (resource: string) => void;
}

/**
 * Renders a Luna artifact with solidUI components. State lives in signals, so a state change updates only the
 * props, text and `visible` conditions that read it: nothing is re-rendered wholesale.
 */
// An artifact is immutable: to show a different one, mount a new <LunaRenderer>. So props are read once on purpose.
export function LunaRenderer(props: LunaRendererProps) {
  const art = props.artifact;
  const rt = createLunaRuntime(art, { onNavigate: props.onNavigate, onRefetch: props.onRefetch });
  const kids = new Map<number | null, number[]>();
  art.nodes.forEach((n, i) => kids.set(n.parent, [...(kids.get(n.parent) ?? []), i]));

  const view = (i: number): JSX.Element => {
    const n: LunaNode = art.nodes[i];
    const body = (): JSX.Element => {
      if (n.kind === "text") return <>{String(rt.value(n.text) ?? "")}</>;
      const children = <For each={kids.get(i) ?? []}>{(c) => view(c)}</For>;
      if (n.kind === "element") {
        return (
          <Dynamic
            component={n.name!}
            onClick={n.on?.press ? () => rt.run(n.on!.press) : undefined}
            onInput={n.on?.change ? (e: InputEvent & { currentTarget: HTMLInputElement }) => rt.run(n.on!.change, { value: e.currentTarget.value }) : undefined}
          >
            {children}
          </Dynamic>
        );
      }
      const impl = LUNA_COMPONENTS[n.name!];
      if (!impl) {
        return (
          <div class="rounded-lg border border-dashed border-border p-2 text-xs text-text-secondary" data-luna-unsupported={n.name}>
            {n.name} is not implemented in the solidUI Luna kit yet
          </div>
        );
      }
      return impl({
        p: (name) => rt.value((n.props as Record<string, unknown> | undefined)?.[name]),
        emit: (event, payload) => rt.run(n.on?.[event], payload),
        children,
      });
    };
    return n.visible === undefined || n.visible === true ? (
      body()
    ) : n.visible === false ? null : isDynamic(n.visible) ? (
      <Show when={rt.value(n.visible)}>{body()}</Show>
    ) : null;
  };

  return <For each={kids.get(null) ?? []}>{(r) => view(r)}</For>;
}

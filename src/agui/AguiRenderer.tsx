import "./agui-core.css";
import { For, Show, onSettled } from "solid-js";
import { Dynamic } from "@solidjs/web";
import type { JSX } from "@solidjs/web/jsx-runtime";
import { AGUI_COMPONENTS } from "./kit";
import { createAguiRuntime, isDynamic, type AguiScope } from "./runtime";
import type { AguiArtifact, AguiNode } from "./types";

export interface AguiRendererProps {
  /** A compiled artifact from `agui build` (compiled against registry/solidui). */
  artifact: AguiArtifact;
  onNavigate?: (to: string) => void;
  onRefetch?: (resource: string) => void;
  /** Used for the artifact's resources and mutations instead of the global fetch (tests, offline demos). */
  fetch?: typeof fetch;
  /** Mutations send cookies only when this is true. */
  credentials?: boolean;
  /** Asked before every mutation: false cancels it (e.g. confirm a DELETE). */
  confirm?: (method: string, url: string) => boolean | Promise<boolean>;
}

/**
 * Renders an AGUI artifact with solidUI components. State lives in signals, so a state change updates only the
 * props, text and `visible` conditions that read it: nothing is re-rendered wholesale.
 */
// An artifact is immutable: to show a different one, mount a new <AguiRenderer>. So props are read once on purpose.
export function AguiRenderer(props: AguiRendererProps) {
  const art = props.artifact;
  const rt = createAguiRuntime(art, { onNavigate: props.onNavigate, onRefetch: props.onRefetch, fetch: props.fetch, credentials: props.credentials, confirm: props.confirm });
  // answers of requests still in flight are dropped once the UI is gone
  onSettled(() => () => rt.dispose());
  const kids = new Map<number | null, number[]>();
  art.nodes.forEach((n, i) => kids.set(n.parent, [...(kids.get(n.parent) ?? []), i]));

  // `scope`: inside an `each`, which item this copy of the template is for
  const view = (i: number, scope?: AguiScope): JSX.Element => {
    const n: AguiNode = art.nodes[i];
    const body = (): JSX.Element => {
      if (n.kind === "text") return <>{String(rt.value(n.text, undefined, scope) ?? "")}</>;
      if (n.kind === "each") {
        // the template (the each's children) once per item, by position: a changed item updates its copy in place
        const p = n.props as { of: { bind: string }; as: string };
        const list = () => {
          const v = rt.value(p.of);
          return Array.isArray(v) ? v : [];
        };
        return (
          <For each={list()} keyed={false}>
            {(_item, index) => <For each={kids.get(i) ?? []}>{(c) => view(c, { name: p.as, of: p.of.bind, index })}</For>}
          </For>
        );
      }
      const children = <For each={kids.get(i) ?? []}>{(c) => view(c, scope)}</For>;
      if (n.kind === "element") {
        return (
          <Dynamic
            component={n.name!}
            onClick={n.on?.press ? () => rt.run(n.on!.press, undefined, scope) : undefined}
            onInput={n.on?.change ? (e: InputEvent & { currentTarget: HTMLInputElement }) => rt.run(n.on!.change, { value: e.currentTarget.value }, scope) : undefined}
          >
            {children}
          </Dynamic>
        );
      }
      const impl = AGUI_COMPONENTS[n.name!];
      if (!impl) {
        return (
          <div class="rounded-lg border border-dashed border-border p-2 text-xs text-text-secondary" data-agui-unsupported={n.name}>
            {n.name} is not implemented in the solidUI AGUI kit yet
          </div>
        );
      }
      return impl({
        p: (name) => rt.value((n.props as Record<string, unknown> | undefined)?.[name], undefined, scope),
        emit: (event, payload) => {
          rt.run(n.on?.[event], payload, scope);
          return !!n.on?.[event];
        },
        children,
        // each child as its own view, for a component that has to wrap or separate them (ResizableSplit)
        get parts() {
          return (kids.get(i) ?? []).map((c) => view(c, scope));
        },
      });
    };
    return n.visible === undefined || n.visible === true ? (
      body()
    ) : n.visible === false ? null : isDynamic(n.visible) ? (
      <Show when={rt.value(n.visible, undefined, scope)}>{body()}</Show>
    ) : null;
  };

  return <For each={kids.get(null) ?? []}>{(r) => view(r)}</For>;
}

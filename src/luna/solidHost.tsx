import "./luna-classes.css";
import { createSignal } from "solid-js";
import { render } from "@solidjs/web";
import type { Ctx } from "./components";
import { LUNA_COMPONENTS } from "./kit";

/** What @luna/web's host gives a component implementation (see luna/packages/web/src/host.js). */
interface HostCtx {
  props: Record<string, unknown>;
  emit: (event: string, payload?: Record<string, unknown>) => void;
}
interface HostComponent {
  el: Node;
  mount: Node;
  set: (name: string, value: unknown) => void;
  dispose: () => void;
}

/**
 * The Solid kit as an implementation for the Rust runtime. The runtime decides what changes and tells the host; each component here is
 * a Solid component rendered once into its own root, whose props are signals the host sets. No Luna state or expression logic lives in
 * Solid on this path: the same kit components, a different engine.
 */
function adapt(impl: (c: Ctx) => ReturnType<(typeof LUNA_COMPONENTS)[string]>) {
  return (host: HostCtx): HostComponent => {
    const latest: Record<string, unknown> = { ...host.props };
    const sigs = new Map<string, [() => unknown, (v: () => unknown) => void]>();
    const read = (name: string) => {
      let s = sigs.get(name);
      if (!s) {
        s = createSignal<unknown>(latest[name]) as unknown as [() => unknown, (v: () => unknown) => void];
        sigs.set(name, s);
      }
      return s[0]();
    };
    // `display: contents` keeps both wrappers out of the layout: the kit's own containers lay out their children
    const el = document.createElement("div");
    el.style.display = "contents";
    const slot = document.createElement("div");
    slot.style.display = "contents";
    const dispose = render(() => impl({ p: read, emit: host.emit, children: slot as unknown as Ctx["children"] }), el);
    return {
      el,
      mount: slot,
      set: (name, value) => {
        latest[name] = value;
        sigs.get(name)?.[1](() => value);
      },
      dispose,
    };
  };
}

export const solidKit = Object.fromEntries(Object.entries(LUNA_COMPONENTS).map(([name, impl]) => [name, adapt(impl)]));

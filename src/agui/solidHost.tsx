import "./agui-core.css";
import "./agui-classes.css";
import { createSignal } from "solid-js";
import { render } from "@solidjs/web";
import type { Ctx } from "./components";
import { AGUI_COMPONENTS } from "./kit";

/** What @agui/web's host gives a component implementation (see agui/packages/web/src/host.js). */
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
 * a Solid component rendered once into its own root, whose props are signals the host sets. No AGUI state or expression logic lives in
 * Solid on this path: the same kit components, a different engine.
 */
function adapt(impl: (c: Ctx) => ReturnType<(typeof AGUI_COMPONENTS)[string]>) {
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
    // The host appends each child's element to `slot`. A component that lays its children out one by one (ResizableSplit) reads `parts`:
    // the children's elements in order, as they come and go. A child moved into a pane stays in the list; one the host removed is detached, so it drops out.
    let list: Node[] = [];
    const [parts, setParts] = createSignal<Node[]>([]);
    const watch = new MutationObserver((records) => {
      for (const m of records) if (m.target === slot) for (const n of m.addedNodes) if (!list.includes(n)) list.push(n);
      const next = list.filter((n) => n.parentNode !== null);
      if (next.length !== list.length || records.some((m) => m.target === slot && m.addedNodes.length)) {
        list = next;
        setParts(() => list.slice());
      }
    });
    watch.observe(slot, { childList: true });
    watch.observe(el, { childList: true, subtree: true });
    const dispose0 = render(
      () =>
        impl({
          p: read,
          emit: host.emit,
          children: slot as unknown as Ctx["children"],
          get parts() {
            return parts() as unknown as Ctx["parts"];
          },
        }),
      el,
    );
    const dispose = () => {
      watch.disconnect();
      dispose0();
    };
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

export const solidKit = Object.fromEntries(Object.entries(AGUI_COMPONENTS).map(([name, impl]) => [name, adapt(impl)]));

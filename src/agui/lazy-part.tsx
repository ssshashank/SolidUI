import { createSignal, Show } from "solid-js";
import { Dynamic } from "@solidjs/web";
import type { JSX } from "@solidjs/web/jsx-runtime";

/**
 * In the AGUI kit bundle, a hand-written component's library pieces (a Kanban, a DatePicker...) come from here instead of a static import
 * (the agui-kit-lazy-parts plugin in vite.agui-kit.config.ts rewrites the imports), so a page loads only the pieces it draws.
 * kit-lazy.ts loads a page's modules before the page is drawn, so the piece is ready at once and draws without a gap; a piece it did
 * not foresee loads when it is first drawn.
 */
const loaded = new Map<string, Record<string, unknown>>();
const pending = new Map<string, Promise<Record<string, unknown>>>();

/** Load a library module (components/_common/<dir>) once, and keep it for the parts drawn later. */
export function preload(dir: string, load: () => Promise<Record<string, unknown>>): Promise<Record<string, unknown>> {
  const have = loaded.get(dir);
  if (have) return Promise.resolve(have);
  let p = pending.get(dir);
  if (!p) {
    p = load().then((m) => (loaded.set(dir, m), m));
    pending.set(dir, p);
  }
  return p;
}

/** A component that draws `name` of module `dir`, loading the module first if it is not loaded yet. */
export function lazyPart(dir: string, load: () => Promise<Record<string, unknown>>, name: string) {
  return (props: Record<string, unknown>): JSX.Element => {
    const draw = (m: Record<string, unknown>) => <Dynamic component={m[name] as (p: Record<string, unknown>) => JSX.Element} {...props} />;
    const ready = loaded.get(dir);
    if (ready) return draw(ready);
    const [mod, setMod] = createSignal<Record<string, unknown> | undefined>(undefined);
    void preload(dir, load).then((m) => setMod(() => m));
    return <Show when={mod()}>{(m) => draw(m())}</Show>;
  };
}

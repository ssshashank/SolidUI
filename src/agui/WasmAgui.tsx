import "./agui-core.css";
import { createEffect } from "solid-js";
import "./wasm.css";

type Mount = (root: Element, artifact: object, impl: unknown, opts?: { fetch?: typeof fetch; onNavigate?: (to: string) => void }) => Promise<{ dispose(): void }>;
type Web = { mount: Mount; solidUi: unknown };
/** "solid": the Solid kit (real solidUI components). "plain": the small plain-DOM stand-in. Both run on the same Rust runtime. */
export type Kit = "solid" | "plain";
let web: Promise<Web> | undefined;
/** The Rust runtime (wasm) and its DOM host load on first use, so the other pages do not pay for them. */
const loadWeb = () => (web ??= import("./web/index.mjs") as unknown as Promise<Web>);

export interface Mocks {
  [url: string]: { delayMs?: number; body: unknown };
}

/** A fetch that answers from a table, after a delay. Demos use it so they work offline and the same every time. */
export function mockFetch(mocks: Mocks): typeof fetch {
  return ((input: RequestInfo | URL) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    const m = mocks[url];
    return new Promise<Response>((resolve) =>
      setTimeout(() => resolve(m ? new Response(JSON.stringify(m.body), { status: 200 }) : new Response("not found", { status: 404 })), m?.delayMs ?? 0),
    );
  }) as typeof fetch;
}

/** Runs a compiled AGUI artifact on the Rust runtime (wasm). State, `each` and resources are the runtime's, not Solid's; the components are the Solid kit unless `kit="plain"`. */
export function WasmAgui(props: { artifact: unknown; mocks?: Mocks; kit?: Kit }) {
  let root!: HTMLDivElement;
  createEffect(
    () => [props.artifact, props.kit ?? "solid"] as const,
    ([artifact, kit]) => {
      let app: { dispose(): void } | undefined;
      let gone = false;
      void Promise.all([loadWeb(), kit === "solid" ? import("./solidHost").then((m) => m.solidKit) : undefined]).then(async ([w, solid]) => {
        if (gone) return;
        root.textContent = "";
        app = await w.mount(root, artifact as object, solid ?? w.solidUi, { fetch: props.mocks ? mockFetch(props.mocks) : undefined });
        if (gone) app.dispose();
      });
      return () => {
        gone = true;
        app?.dispose();
      };
    },
  );
  return <div ref={root} class="agui-wasm" data-testid="agui-wasm" />;
}

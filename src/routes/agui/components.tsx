import { createSignal, For, Show } from "solid-js";
import gallery from "../../agui/gallery.json";
import demo2 from "../../agui/fixtures/solidui-kit-demo2.artifact.json";
import counter from "../../agui/fixtures/solidui-counter.artifact.json";
import demo from "../../agui/fixtures/solidui-kit-demo.artifact.json";
import { CodeBlock } from "../../inspector/CodeBlock";
import { AguiRenderer } from "../../agui/AguiRenderer";
import type { AguiArtifact } from "../../agui/types";
import { AguiNav } from "../../agui/AguiNav";
import { WasmAgui } from "../../agui/WasmAgui";
import { createNear } from "../../agui/LazyMount";

type Engine = "rust" | "signals";
/** The same artifact on the Rust runtime (wasm) or on the Solid kit's own signals runtime. */
function Run(props: { artifact: AguiArtifact; engine: Engine }) {
  return (
    <Show when={props.engine === "rust"} fallback={<AguiRenderer artifact={props.artifact} />}>
      <WasmAgui artifact={props.artifact} />
    </Show>
  );
}

interface Item {
  name: string;
  group: string;
  about: string;
  code: string;
  artifact: unknown;
}
const items = gallery.items as Item[];

const DEMOS: Record<string, AguiArtifact> = {
  "Kit demo": demo as unknown as AguiArtifact,
  "More components": demo2 as unknown as AguiArtifact,
  Counter: counter as unknown as AguiArtifact,
};

/** One component: live preview of the compiled artifact, or the AGUI JSON an agent writes for it. */
function Example(props: { item: Item; engine: Engine }) {
  const [tab, setTab] = createSignal<"preview" | "code">("preview");
  // the code block is highlighted only once somebody opens Code
  const [codeSeen, setCodeSeen] = createSignal(false);
  const [nearRef, near] = createNear();
  const open = (t: "preview" | "code") => {
    if (t === "code") setCodeSeen(true);
    setTab(t);
  };
  const tabClass = (t: "preview" | "code") =>
    `cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
      tab() === t ? "bg-bg-surface-2 text-text-primary" : "text-text-secondary hover:text-text-primary"
    }`;
  return (
    <section id={props.item.name} class="scroll-mt-6 rounded-lg border border-border bg-bg-surface">
      <header class="flex items-center justify-between gap-3 border-b border-border-subtle px-4 py-2.5">
        <div class="min-w-0">
          <h3 class="font-mono text-sm font-semibold text-text-primary">{props.item.name}</h3>
          <p class="truncate text-xs text-text-secondary">{props.item.about}</p>
        </div>
        <div class="flex shrink-0 gap-1" role="group" aria-label={`${props.item.name} view`}>
          <button type="button" class={tabClass("preview")} aria-pressed={tab() === "preview" ? "true" : "false"} onClick={() => open("preview")}>
            Preview
          </button>
          <button type="button" class={tabClass("code")} aria-pressed={tab() === "code" ? "true" : "false"} onClick={() => open("code")}>
            Code
          </button>
        </div>
      </header>
      {/* both stay mounted: switching to Code and back keeps the preview's state */}
      <div class={["p-4", tab() !== "preview" && "hidden"]}>
        <div ref={nearRef} style={near() ? undefined : { "min-height": "7rem" }}>
          <Show when={near()}>
            <Run artifact={props.item.artifact as AguiArtifact} engine={props.engine} />
          </Show>
        </div>
      </div>
      <div class={["p-3", tab() !== "code" && "hidden"]}>
        <Show when={codeSeen()}>
          <CodeBlock code={props.item.code} title={`${props.item.name}.json`} language="json" maxHeight="360px" />
        </Show>
      </div>
    </section>
  );
}

/** AGUI kit docs: every component of the solidui registry, as the JSON an agent writes and the UI it compiles to. */
export default function AguiRoute() {
  const [demoName, setDemoName] = createSignal("Kit demo");
  const [engine, setEngine] = createSignal<Engine>("rust");
  return (
    <main class="mx-auto flex max-w-3xl flex-col gap-8 p-6">
      <AguiNav />
      <header class="flex flex-col gap-2">
        <h1 class="text-xl font-semibold text-text-primary">AGUI components</h1>
        <p class="text-sm text-text-secondary">
          AGUI is a JSON UI language that AI agents write. A compiler checks it against a registry of components and
          produces an artifact; the Rust runtime keeps the state and the solidUI kit draws the components. Switch the engine to compare it with the kit's own signals runtime.
          Every component below is one small AGUI document: the preview is live, and Code is the document itself.
        </p>
        <p class="text-xs text-text-tertiary">
          Registry <code class="font-mono">{gallery.registry}</code> · {items.length} components · manifest at{" "}
          <a class="underline" href="/agui/manifest.json">/agui/manifest.json</a>
        </p>
        <div class="flex items-center gap-2 pt-1" role="group" aria-label="Engine">
          <span class="text-xs text-text-secondary">Engine</span>
          <For each={[["rust", "Rust runtime (wasm)"], ["signals", "Solid signals"]] as const}>
            {([id, label]) => (
              <button
                type="button"
                aria-pressed={engine() === id ? "true" : "false"}
                class={["cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium", engine() === id ? "bg-bg-surface-2 text-text-primary" : "text-text-secondary hover:text-text-primary"]}
                onClick={() => setEngine(id)}
              >
                {label}
              </button>
            )}
          </For>
        </div>
        <nav class="flex flex-wrap gap-1.5 pt-1" aria-label="Components">
          <For each={gallery.groups}>
            {(g) => (
              <a href={`#group-${g.replace(/\W+/g, "-")}`} class="rounded-full border border-border px-2.5 py-0.5 text-xs text-text-secondary hover:text-text-primary">
                {g}
              </a>
            )}
          </For>
          <a href="#demos" class="rounded-full border border-border px-2.5 py-0.5 text-xs text-text-secondary hover:text-text-primary">
            Full demos
          </a>
        </nav>
      </header>

      <For each={gallery.groups}>
        {(g) => (
          <section id={`group-${g.replace(/\W+/g, "-")}`} class="flex scroll-mt-6 flex-col gap-3">
            <h2 class="text-base font-semibold text-text-primary">{g}</h2>
            <For each={items.filter((i) => i.group === g)}>{(item) => <Example item={item} engine={engine()} />}</For>
          </section>
        )}
      </For>

      <section id="demos" class="flex scroll-mt-6 flex-col gap-3">
        <div class="flex items-center justify-between gap-3">
          <h2 class="text-base font-semibold text-text-primary">Full demos</h2>
          <select
            aria-label="Demo"
            class="rounded-md border border-border bg-bg-surface px-2 py-1 text-xs text-text-primary"
            value={demoName()}
            onChange={(e) => setDemoName(e.currentTarget.value)}
          >
            <For each={Object.keys(DEMOS)}>{(k) => <option value={k}>{k}</option>}</For>
          </select>
        </div>
        {/* an artifact is immutable: keyed so choosing another one mounts a fresh renderer */}
        <Show when={DEMOS[demoName()]} keyed>
          {(art) => <Run artifact={art} engine={engine()} />}
        </Show>
      </section>
    </main>
  );
}

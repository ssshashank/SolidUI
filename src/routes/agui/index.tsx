import { For } from "solid-js";
import { Title } from "@solidjs/meta";
import { AguiNav } from "../../agui/AguiNav";
import { WasmAgui } from "../../agui/WasmAgui";
import { Flowchart } from "../../agui/Flowchart";
import lists from "../../agui/lists.json";

const STEPS = [
  { name: "Write", text: "An AI agent writes one JSON document: state, a tree of nodes, actions. No code." },
  { name: "Check", text: "A Rust compiler validates it against a component registry (a pinned manifest) and answers every mistake with a JSON Pointer and a hint, so the agent can fix it." },
  { name: "Run", text: "A Rust runtime (compiled to wasm) keeps the state, updates only what changed and tells a host what to do. The host here is the browser DOM." },
];

const NUMBERS = [
  ["138", "conformance fixtures every implementation must pass"],
  ["27 + 20", "runtime tests and real-Chrome SDK checks"],
  ["29", "components in the solidui registry"],
  ["~112 KB", "runtime, wasm, gzip"],
];

const WHAT_RUNS_WHERE = [
  ["/agui/components", "Every component as an agent writes it and as it renders. Switch the engine: Rust runtime (wasm) or the Solid kit's own signals runtime."],
  ["/agui/setup", "Eight steps to render AGUI screens with the solidUI kit in your own Solid app. The Rust runtime decides what changes (state, each, resources); the components are the solidUI Solid kit."],
];

export default function AguiOverview() {
  return (
    <main class="mx-auto flex max-w-3xl flex-col gap-8 p-6">
      <Title>AGUI — solidUI</Title>
      <AguiNav />
      <header class="flex flex-col gap-2">
        <h1 class="text-xl font-semibold text-text-primary">AGUI</h1>
        <p class="text-sm text-text-secondary">
          AGUI is a versioned JSON UI language that AI agents write. The goal: agents build UI easily and get told exactly what is
          wrong when they get it wrong. solidUI is the first registry and the first renderer.
        </p>
      </header>

      <a
        href="/agui/setup"
        class="flex items-center justify-between gap-3 rounded-lg border border-border bg-bg-surface p-4 no-underline hover:bg-bg-surface-2 hover:no-underline"
      >
        <span class="flex flex-col gap-0.5">
          <span class="text-sm font-semibold text-text-primary">Set up AGUI with solidUI</span>
          <span class="text-xs text-text-secondary">Eight steps: build the compiler, point at the registry, write and check a document, render it in your Solid app.</span>
        </span>
        <span class="font-mono text-xs text-primary-500">Setup →</span>
      </a>

      <section class="grid gap-3 sm:grid-cols-3" aria-label="Pipeline">
        <For each={STEPS}>
          {(s, i) => (
            <div class="rounded-lg border border-border bg-bg-surface p-4">
              <p class="font-mono text-xs text-text-tertiary">{i() + 1}</p>
              <h2 class="text-sm font-semibold text-text-primary">{s.name}</h2>
              <p class="mt-1 text-xs text-text-secondary">{s.text}</p>
            </div>
          )}
        </For>
      </section>

      <section class="flex flex-col gap-3" aria-label="How it fits together">
        <h2 class="text-base font-semibold text-text-primary">From prompt to UI</h2>
        <p class="text-sm text-text-secondary">
          The agent never picks a framework. It writes AGUI JSON against a registry; the compiler tells it what is wrong; the host
          decides which components draw the result.
        </p>
        <Flowchart />
      </section>

      <section class="flex flex-col gap-3">
        <h2 class="text-base font-semibold text-text-primary">Live, on the Rust runtime</h2>
        <p class="text-sm text-text-secondary">
          This card is an AGUI document compiled with the solidui registry and running on the wasm runtime in your browser. Add, tick
          and remove.
        </p>
        <div class="rounded-lg border border-border bg-bg-surface p-4">
          <WasmAgui artifact={lists.items[0].artifact} />
        </div>
      </section>

      <section class="grid grid-cols-2 gap-3 sm:grid-cols-4" aria-label="Numbers">
        <For each={NUMBERS}>
          {([n, what]) => (
            <div class="rounded-lg border border-border bg-bg-surface p-3">
              <p class="font-mono text-lg font-semibold text-text-primary">{n}</p>
              <p class="text-xs text-text-secondary">{what}</p>
            </div>
          )}
        </For>
      </section>

      <section class="flex flex-col gap-2">
        <h2 class="text-base font-semibold text-text-primary">What runs where</h2>
        <ul class="flex flex-col gap-1.5 text-sm text-text-secondary">
          <For each={WHAT_RUNS_WHERE}>
            {([href, text]) => (
              <li>
                <span class="font-mono text-text-primary">{href}</span> {text}
              </li>
            )}
          </For>
        </ul>
        <p class="text-xs text-text-tertiary">
          Registry manifest: <a class="underline" href="/agui/manifest.json">/agui/manifest.json</a>. The Solid kit's own runtime (src/agui/runtime.ts) is still there for comparison; it does not support each or resources.
        </p>
      </section>
    </main>
  );
}

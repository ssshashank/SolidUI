import { createSignal, Show } from "solid-js";
import demo2 from "../luna/fixtures/solidui-kit-demo2.artifact.json";
import counter from "../luna/fixtures/solidui-counter.artifact.json";
import demo from "../luna/fixtures/solidui-kit-demo.artifact.json";
import { LunaRenderer } from "../luna/LunaRenderer";
import type { LunaArtifact } from "../luna/types";

const SAMPLES: Record<string, LunaArtifact> = {
  "Kit demo": demo as unknown as LunaArtifact,
  "More components": demo2 as unknown as LunaArtifact,
  Counter: counter as unknown as LunaArtifact,
};

/** Dev page for the Luna kit: renders compiled Luna artifacts (src/luna/fixtures) with solidUI components. */
export default function LunaRoute() {
  const [name, setName] = createSignal("Kit demo");
  return (
    <main class="mx-auto flex max-w-xl flex-col gap-4 p-6">
      <header class="flex items-center justify-between gap-3">
        <h1 class="text-lg font-semibold text-text-primary">Luna kit</h1>
        <select
          class="rounded-md border border-border bg-bg-surface px-2 py-1 text-xs text-text-primary"
          value={name()}
          onChange={(e) => setName(e.currentTarget.value)}
        >
          {Object.keys(SAMPLES).map((k) => (
            <option value={k}>{k}</option>
          ))}
        </select>
      </header>
      <p class="text-xs text-text-secondary">A compiled Luna artifact rendered with solidUI components. State lives in signals.</p>
      {/* an artifact is immutable: keyed so choosing another one mounts a fresh renderer */}
      <Show when={SAMPLES[name()]} keyed>
        {(art) => <LunaRenderer artifact={art} />}
      </Show>
    </main>
  );
}

import { Title } from "@solidjs/meta";
import { createSignal, For, Show } from "solid-js";
import gallery from "../../luna/gallery.json";
import lists from "../../luna/lists.json";
import { DocsLayout } from "../../luna-docs/DocsLayout";
import { LiveExample } from "../../luna-docs/LiveExample";
import { DOC_MOCKS } from "../../luna-docs/mocks";
import type { Mocks } from "../../luna/WasmLuna";

interface Sample { name: string; code: string; mock?: string }
const ALL_MOCKS = { ...(lists.mocks as object), ...DOC_MOCKS.weather, ...DOC_MOCKS.prices, ...DOC_MOCKS.users } as Mocks;
const SAMPLES: Sample[] = [
  { name: "Start with a typo", code: `{\n  "specVersion": "1",\n  "root": {\n    "kind": "component",\n    "name": "Buton",\n    "props": { "label": "Press me" }\n  }\n}` },
  ...(lists.items as Sample[]).map((d) => ({ name: d.name, code: d.code })),
  ...(gallery.items as Sample[]).map((i) => ({ name: `${i.name} (component)`, code: i.code })),
];

export default function PlaygroundPage() {
  const [index, setIndex] = createSignal(0);
  return (
    <DocsLayout>
      <Title>Playground | Luna docs</Title>
      <div class="flex flex-col gap-4">
        <header class="flex flex-col gap-2">
          <h1 class="text-2xl font-semibold tracking-tight text-text-primary">Playground</h1>
          <p class="text-[15px] leading-7 text-text-secondary">
            Write or paste Luna JSON. The real compiler (the Rust code behind the <code class="font-mono">luna</code> command, compiled to wasm) checks it as you type and
            explains every mistake with a hint. A valid document runs on the Rust runtime next to it. Nothing is sent anywhere: API calls use fake servers
            (<code class="font-mono">https://api.example.com/...</code>).
          </p>
          <label class="flex items-center gap-2 text-xs text-text-secondary">
            Load an example
            <select class="rounded-md border border-border bg-bg-surface px-2 py-1 text-xs text-text-primary" onChange={(e) => setIndex(Number(e.currentTarget.value))}>
              <For each={SAMPLES}>{(s, i) => <option value={i()}>{s.name}</option>}</For>
            </select>
          </label>
        </header>
        {/* keyed by the chosen example: a new one gets a fresh editor */}
        <Show when={SAMPLES[index()]} keyed>
          {(s) => <LiveExample code={s.code} title={s.name.replace(/\W+/g, "-").toLowerCase()} rows={24} tall mocks={ALL_MOCKS} />}
        </Show>
      </div>
    </DocsLayout>
  );
}

import { createMemo, createSignal, For, onSettled, Show } from "solid-js";
import { Title } from "@solidjs/meta";
import gallery from "../../luna/gallery.json";
import lists from "../../luna/lists.json";
import { checkDocument, type Report } from "../../luna/compiler";
import { LunaNav } from "../../luna/LunaNav";
import { WasmLuna } from "../../luna/WasmLuna";

interface Sample { name: string; code: string }
const SAMPLES: Sample[] = [
  ...(lists.items as Sample[]).map((d) => ({ name: d.name, code: d.code })),
  ...(gallery.items as Sample[]).filter((i) => ["Button", "Text", "Select"].includes(i.name)).map((i) => ({ name: `${i.name} (component)`, code: i.code })),
];
const BROKEN = `{
  "specVersion": "1",
  "root": {
    "kind": "component",
    "name": "Buton",
    "props": { "label": "Press me" }
  }
}`;

/** Type or paste Luna JSON: the real compiler (Rust, wasm) checks it as you type, and a valid document runs on the Rust runtime. No install, no server. */
export default function LunaPlayground() {
  const [code, setCode] = createSignal(BROKEN);
  const [report, setReport] = createSignal<Report | undefined>();
  const [problem, setProblem] = createSignal("");
  let timer: ReturnType<typeof setTimeout> | undefined;
  let run = 0;

  function schedule(text: string) {
    setCode(text);
    clearTimeout(timer);
    timer = setTimeout(async () => {
      const mine = ++run;
      try {
        const r = await checkDocument(text);
        if (mine !== run) return; // a newer edit already answered
        setProblem(r.error ?? "");
        setReport(r.error ? undefined : r);
      } catch (e) {
        if (mine === run) setProblem(`The compiler could not load: ${(e as Error).message}`);
      }
    }, 200);
  }
  onSettled(() => schedule(BROKEN));

  const diagnostics = createMemo(() => report()?.diagnostics ?? []);

  return (
    <main class="mx-auto flex max-w-5xl flex-col gap-6 p-6">
      <Title>Luna playground — solidUI</Title>
      <LunaNav />
      <header class="flex flex-col gap-2">
        <h1 class="text-xl font-semibold text-text-primary">Playground</h1>
        <p class="text-sm text-text-secondary">
          Paste or write Luna JSON. The compiler (the same Rust code as the <code class="font-mono">luna</code> CLI, compiled to wasm) checks it as you type against the solidui registry,
          and a valid document runs on the Rust runtime on the right. It starts with a typo (<code class="font-mono">Buton</code>): see the hint.
        </p>
        <div class="flex items-center gap-2">
          <label class="text-xs text-text-secondary" for="pg-sample">Load an example</label>
          <select
            id="pg-sample"
            class="rounded-md border border-border bg-bg-surface px-2 py-1 text-xs text-text-primary"
            onChange={(e) => { const s = SAMPLES.find((x) => x.name === e.currentTarget.value); if (s) schedule(s.code); }}
          >
            <option value="">…</option>
            <For each={SAMPLES}>{(s) => <option value={s.name}>{s.name}</option>}</For>
          </select>
        </div>
      </header>

      <div class="grid gap-4 md:grid-cols-2">
        <section class="flex flex-col gap-2">
          <label class="text-xs font-medium text-text-secondary" for="pg-code">Luna JSON</label>
          <textarea
            id="pg-code"
            spellcheck="false"
            class="min-h-96 rounded-md border border-border bg-bg-surface p-3 font-mono text-xs text-text-primary"
            value={code()}
            onInput={(e) => schedule(e.currentTarget.value)}
          />
        </section>
        <section class="flex flex-col gap-3" aria-live="polite">
          <Show when={problem()}><p class="rounded-md border border-danger-subtle-border bg-danger-subtle-bg p-3 text-sm text-danger-subtle-text" role="alert">{problem()}</p></Show>
          <Show when={report()}>
            {(r) => (
              <>
                <p class="text-sm font-medium text-text-primary" data-testid="verdict">
                  {r().ok ? "Valid" : `${r().errors} error(s)`}
                  {r().warnings ? `, ${r().warnings} warning(s)` : ""}
                  <span class="ml-2 font-mono text-xs font-normal text-text-tertiary">{r().registry.id}@{r().registry.version}</span>
                </p>
                <ul class="flex flex-col gap-2" data-testid="diagnostics">
                  <For each={diagnostics()}>
                    {(d) => (
                      <li class="rounded-md border border-border bg-bg-surface p-2.5 text-xs">
                        <p class="text-text-primary"><span class="font-mono font-semibold">{d.code}</span> {d.message}</p>
                        <p class="font-mono text-text-tertiary">{d.pointer || "(document)"}</p>
                        <Show when={d.hint?.didYouMean}><p class="text-text-secondary">Did you mean <span class="font-mono">{String(d.hint?.didYouMean)}</span>?</p></Show>
                        <Show when={Array.isArray(d.hint?.allowed ?? d.hint?.available)}>
                          <p class="text-text-secondary">Allowed: <span class="font-mono">{(((d.hint?.allowed ?? d.hint?.available) as unknown[]) ?? []).join(", ")}</span></p>
                        </Show>
                      </li>
                    )}
                  </For>
                </ul>
                <Show when={r().ok && r().artifact}>
                  <div class="rounded-lg border border-border bg-bg-surface p-4"><WasmLuna artifact={r().artifact} /></div>
                </Show>
              </>
            )}
          </Show>
        </section>
      </div>
    </main>
  );
}

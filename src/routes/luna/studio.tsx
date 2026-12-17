import { createSignal, For, Show } from "solid-js";
import { Title } from "@solidjs/meta";
import { CodeBlock } from "../../inspector/CodeBlock";
import { LunaNav } from "../../luna/LunaNav";
import { WasmLuna } from "../../luna/WasmLuna";

const SERVER = "http://127.0.0.1:8787";
const EXAMPLES = [
  "A todo list: add tasks, tick them, remove them, and show how many are left.",
  "A signup form with name, email and a password that must be at least 8 characters. The button stays disabled until it is valid.",
  "A pricing card with a quantity stepper (1 to 10) and a live total at 499 per item.",
  "A list of products fetched from https://api.example.com/products with a loading state and a retry button.",
];

interface Diag { code: string; message: string; pointer: string; hint?: Record<string, unknown> }
type Event =
  | { type: "draft"; round: number; document: string }
  | { type: "diagnostics"; round: number; errors: Diag[]; warnings: Diag[] }
  | { type: "done"; ok: boolean; document?: string; artifact?: unknown; errors?: Diag[]; warnings?: Diag[]; cost?: number; error?: string };
interface Round { round: number; errors: Diag[]; warnings: Diag[] }

/** Prompt in, UI out. The model writes Luna, the compiler checks it, errors go back until it passes, then the Rust runtime runs it. */
export default function LunaStudio() {
  const [prompt, setPrompt] = createSignal(EXAMPLES[0]);
  const [busy, setBusy] = createSignal(false);
  const [rounds, setRounds] = createSignal<Round[]>([]);
  const [status, setStatus] = createSignal("");
  const [doc, setDoc] = createSignal("");
  const [artifact, setArtifact] = createSignal<unknown>(undefined);
  const [failure, setFailure] = createSignal("");
  const [cost, setCost] = createSignal<number | undefined>();
  const [tab, setTab] = createSignal<"preview" | "code">("preview");
  let abort: AbortController | undefined;

  async function run() {
    abort?.abort();
    abort = new AbortController();
    setBusy(true); setRounds([]); setDoc(""); setArtifact(undefined); setFailure(""); setCost(undefined); setStatus("Asking the model...");
    try {
      const res = await fetch(`${SERVER}/generate`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ prompt: prompt() }), signal: abort.signal });
      if (!res.ok || !res.body) throw new Error(res.status === 429 ? "The server is busy, try again in a moment." : `Server answered ${res.status}`);
      const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
      let buf = "";
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += value;
        let i: number;
        while ((i = buf.indexOf("\n")) >= 0) {
          const line = buf.slice(0, i);
          buf = buf.slice(i + 1);
          if (line.trim()) handle(JSON.parse(line) as Event);
        }
      }
    } catch (e) {
      if ((e as Error).name === "AbortError") return;
      const m = (e as Error).message;
      setFailure(/fetch|NetworkError|Failed/i.test(m) ? "Cannot reach the Studio server. Start it from the Luna repo: node tools/studio/server.mjs" : m);
    } finally {
      setBusy(false); setStatus("");
    }
  }

  function handle(ev: Event) {
    if (ev.type === "draft") { setDoc(ev.document); setStatus(`Checking draft ${ev.round + 1}...`); }
    else if (ev.type === "diagnostics") {
      setRounds((r) => [...r, { round: ev.round, errors: ev.errors, warnings: ev.warnings }]);
      if (ev.errors.length) setStatus(`${ev.errors.length} error(s): sending them back to the model...`);
    } else {
      setCost(ev.cost);
      if (ev.document) setDoc(ev.document);
      if (ev.ok) setArtifact(ev.artifact);
      else setFailure(ev.error ?? "The model could not produce a valid document in 3 tries. The last errors are listed above.");
    }
  }

  return (
    <main class="mx-auto flex max-w-3xl flex-col gap-6 p-6">
      <Title>Luna Studio — solidUI</Title>
      <LunaNav />
      <header class="flex flex-col gap-2">
        <h1 class="text-xl font-semibold text-text-primary">Studio</h1>
        <p class="text-sm text-text-secondary">
          Describe a UI. A model writes it as Luna JSON, the compiler checks it against the solidui registry and sends every error back until it
          passes, then the Rust runtime runs it here. Local for now: it needs{" "}
          <code class="font-mono">node tools/studio/server.mjs</code> running from the Luna repo (the model is called through your logged-in Claude CLI).
        </p>
      </header>

      <section class="flex flex-col gap-2">
        <label class="text-xs font-medium text-text-secondary" for="studio-prompt">What should it build?</label>
        <textarea
          id="studio-prompt"
          class="min-h-24 rounded-md border border-border bg-bg-surface p-3 text-sm text-text-primary"
          maxlength={2000}
          value={prompt()}
          onInput={(e) => setPrompt(e.currentTarget.value)}
        />
        <div class="flex flex-wrap gap-1.5">
          <For each={EXAMPLES}>
            {(ex) => (
              <button type="button" class="cursor-pointer rounded-full border border-border px-2.5 py-0.5 text-xs text-text-secondary hover:text-text-primary" onClick={() => setPrompt(ex)}>
                {ex.length > 44 ? ex.slice(0, 44) + "…" : ex}
              </button>
            )}
          </For>
        </div>
        <div class="flex items-center gap-3">
          <button
            type="button"
            disabled={busy() || prompt().trim().length === 0}
            class="cursor-pointer rounded-md border border-primary-700/40 bg-primary-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-primary-500 disabled:cursor-not-allowed disabled:opacity-50"
            onClick={() => void run()}
          >
            {busy() ? "Working..." : "Generate"}
          </button>
          <span class="text-xs text-text-tertiary" role="status">{status()}</span>
        </div>
      </section>

      <Show when={rounds().length}>
        <section class="flex flex-col gap-2" aria-label="Compiler loop">
          <h2 class="text-sm font-semibold text-text-primary">Compiler loop</h2>
          <ol class="flex flex-col gap-2">
            <For each={rounds()}>
              {(r) => (
                <li class="rounded-md border border-border bg-bg-surface p-3 text-xs">
                  <p class="font-medium text-text-primary">
                    Draft {r.round + 1}: {r.errors.length ? `${r.errors.length} error(s)` : "valid"}
                    {r.warnings.length ? `, ${r.warnings.length} warning(s)` : ""}
                  </p>
                  <ul class="mt-1 flex flex-col gap-1 text-text-secondary">
                    <For each={[...r.errors, ...r.warnings]}>
                      {(d) => (
                        <li>
                          <span class="font-mono text-text-primary">{d.code}</span> {d.message} <span class="font-mono text-text-tertiary">{d.pointer || "(document)"}</span>
                          <Show when={d.hint?.didYouMean}><span class="text-text-tertiary"> · did you mean {String(d.hint?.didYouMean)}?</span></Show>
                        </li>
                      )}
                    </For>
                  </ul>
                </li>
              )}
            </For>
          </ol>
        </section>
      </Show>

      <Show when={failure()}>
        <p class="rounded-md border border-danger-subtle-border bg-danger-subtle-bg p-3 text-sm text-danger-subtle-text" role="alert">{failure()}</p>
      </Show>

      <Show when={doc()}>
        <section class="rounded-lg border border-border bg-bg-surface">
          <header class="flex items-center justify-between gap-3 border-b border-border-subtle px-4 py-2.5">
            <h2 class="text-sm font-semibold text-text-primary">Result</h2>
            <div class="flex gap-1" role="group" aria-label="Result view">
              <For each={["preview", "code"] as const}>
                {(t) => (
                  <button
                    type="button"
                    class={["cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium capitalize", tab() === t ? "bg-bg-surface-2 text-text-primary" : "text-text-secondary hover:text-text-primary"]}
                    aria-pressed={tab() === t ? "true" : "false"}
                    onClick={() => setTab(t)}
                  >
                    {t}
                  </button>
                )}
              </For>
            </div>
          </header>
          <div class={["p-4", tab() !== "preview" && "hidden"]}>
            <Show when={artifact()} fallback={<p class="text-xs text-text-tertiary">No preview: the document is not valid yet.</p>}>
              <WasmLuna artifact={artifact()} />
            </Show>
          </div>
          <div class={["p-3", tab() !== "code" && "hidden"]}>
            <CodeBlock code={doc()} title="generated.json" language="json" maxHeight="480px" />
          </div>
          <Show when={cost() !== undefined}>
            <p class="border-t border-border-subtle px-4 py-2 text-xs text-text-tertiary">Model cost for this run: ${cost()!.toFixed(3)}</p>
          </Show>
        </section>
      </Show>
    </main>
  );
}

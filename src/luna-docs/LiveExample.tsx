import { createEffect, createSignal, For, Show } from "solid-js";
import { checkDocument, type Report } from "../luna/compiler";
import { createNear } from "../luna/LazyMount";
import { WasmLuna, type Mocks } from "../luna/WasmLuna";

/**
 * An example you can change: the Luna JSON on the left, the verdict and the running UI on the right.
 * The compiler is the real one (Rust, compiled to wasm) and a valid document runs on the Rust runtime. Nothing leaves the page:
 * `mocks` are fake servers, so API-call examples work offline. It starts compiling when it scrolls near.
 */
export function LiveExample(props: { code: string; title?: string; rows?: number; mocks?: Mocks; tall?: boolean }) {
  const [text, setText] = createSignal(props.code);
  const [report, setReport] = createSignal<Report | undefined>();
  const [problem, setProblem] = createSignal("");
  const [ref, near] = createNear("300px 0px");
  const [copied, setCopied] = createSignal(false);
  let timer: ReturnType<typeof setTimeout> | undefined;
  let run = 0;

  function compile(src: string, delay = 220) {
    clearTimeout(timer);
    timer = setTimeout(async () => {
      const mine = ++run;
      try {
        const r = await checkDocument(src);
        if (mine !== run) return;
        setProblem(r.error ?? "");
        setReport(r.error ? undefined : r);
      } catch (e) {
        if (mine === run) setProblem(`The compiler could not load: ${(e as Error).message}`);
      }
    }, delay);
  }
  // compile the first time it is near, then on every edit
  let started = false;
  createEffect(
    () => near(),
    (isNear) => {
      if (isNear && !started) {
        started = true;
        compile(text(), 0);
      }
    },
  );

  const edit = (v: string) => {
    setText(v);
    compile(v);
  };
  const reset = () => edit(props.code);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text());
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* the browser refused: nothing to do */
    }
  };
  const lines = () => Math.max(props.rows ?? 0, Math.min(40, text().split("\n").length + 1), 8);

  return (
    <div ref={ref} class="overflow-hidden rounded-xl border border-border bg-bg-surface" data-testid="live-example">
      <div class="flex items-center justify-between gap-2 border-b border-border-subtle px-3 py-1.5">
        <span class="font-mono text-xs text-text-tertiary">{props.title ? `${props.title}.json` : "example.json"}</span>
        <span class="flex gap-1">
          <button type="button" class="cursor-pointer rounded px-2 py-0.5 text-xs text-text-secondary hover:bg-bg-surface-2 hover:text-text-primary" onClick={reset}>Reset</button>
          <button type="button" class="cursor-pointer rounded px-2 py-0.5 text-xs text-text-secondary hover:bg-bg-surface-2 hover:text-text-primary" onClick={copy}>{copied() ? "Copied" : "Copy"}</button>
        </span>
      </div>
      <div class="grid md:grid-cols-2">
        <textarea
          aria-label={`${props.title ?? "Example"} Luna JSON`}
          spellcheck="false"
          wrap="off"
          rows={lines()}
          class="block min-h-40 w-full resize-y border-0 border-b border-border-subtle bg-transparent p-3 font-mono text-xs leading-5 text-text-primary outline-none md:border-b-0 md:border-r"
          value={text()}
          onInput={(e) => edit(e.currentTarget.value)}
        />
        <div class="flex min-w-0 flex-col gap-3 p-3" aria-live="polite">
          <Show when={problem()}>
            <p class="rounded-md border border-danger-subtle-border bg-danger-subtle-bg p-2.5 text-xs text-danger-subtle-text" role="alert">{problem()}</p>
          </Show>
          <Show when={report()} fallback={<p class="text-xs text-text-tertiary">Checking...</p>}>
            {(r) => (
              <>
                <p class="text-xs font-medium text-text-primary" data-testid="verdict">
                  {r().ok ? "Valid" : `${r().errors} error(s)`}
                  {r().warnings ? `, ${r().warnings} warning(s)` : ""}
                </p>
                <Show when={r().diagnostics.length}>
                  <ul class="flex flex-col gap-1.5" data-testid="diagnostics">
                    <For each={r().diagnostics}>
                      {(d) => (
                        <li class="rounded-md border border-border bg-bg-surface-2/50 p-2 text-xs">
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
                </Show>
                <Show when={r().ok && r().artifact}>
                  <div class={["rounded-lg border border-border bg-bg-base p-3", props.tall && "min-h-60"]} data-testid="preview">
                    <WasmLuna artifact={r().artifact} mocks={props.mocks} />
                  </div>
                </Show>
              </>
            )}
          </Show>
        </div>
      </div>
    </div>
  );
}

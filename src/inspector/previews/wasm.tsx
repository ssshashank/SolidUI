import { createSignal, For, Show } from "solid-js";
import {
  WASM_MODULES,
  WasmHasher,
  WasmHostBridge,
  WasmMemoryInspector,
  WasmPrimeBenchmark,
  WasmRunner,
} from "../../components/_common/wasm";
import { motionPress } from "../../utils/motion";

function jsFib(n: number): number {
  return n < 2 ? n : jsFib(n - 1) + jsFib(n - 2);
}

export function WasmRunnerPreview() {
  const [n, setN] = createSignal(30);
  const [stats, setStats] = createSignal<{
    n: number;
    result: number;
    wasmMs: number;
    jsMs: number;
  } | null>(null);

  return (
    <WasmRunner<{ fib: (n: number) => number }>
      title="Fibonacci Wasm (62 bytes)"
      source={WASM_MODULES.fib}
    >
      {(wasm) => {
        const runCompare = (target: number) => {
          const exports = wasm.exports();
          if (!exports) return;
          const wStart = performance.now();
          const wRes = exports.fib(target);
          const wasmMs = Math.round((performance.now() - wStart) * 100) / 100;

          const jStart = performance.now();
          jsFib(target);
          const jsMs = Math.round((performance.now() - jStart) * 100) / 100;

          setStats({ n: target, result: wRes, wasmMs, jsMs });
        };

        return (
          <div class="space-y-3">
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="text-[11px] text-text-secondary">Input n:</span>
              <For each={[10, 20, 30, 35]}>
                {(preset) => (
                  <button
                    type="button"
                    ref={motionPress()}
                    onClick={() => {
                      setN(preset);
                      runCompare(preset);
                    }}
                    class={[
                      "rounded-md border px-2 py-1 font-mono text-[11px] transition-colors cursor-pointer",
                      n() === preset
                        ? "border-primary-subtle-border bg-primary-subtle-bg font-semibold text-primary-600 dark:text-primary-300"
                        : "border-border bg-bg-surface-2 text-text-secondary hover:text-text-primary",
                    ]}
                  >
                    fib({preset})
                  </button>
                )}
              </For>
              <button
                type="button"
                ref={motionPress()}
                onClick={() => runCompare(n())}
                class="ml-auto rounded-md bg-primary-500 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-primary-600 cursor-pointer"
              >
                Run Wasm vs JS
              </button>
            </div>

            <Show
              when={stats()}
              fallback={
                <p class="text-[11px] text-text-tertiary">
                  Click a preset or “Run Wasm vs JS” to execute the compiled WebAssembly module.
                </p>
              }
            >
              {(s) => (
                <div class="grid gap-2 sm:grid-cols-3">
                  <div class="rounded-md border border-border-subtle bg-bg-surface-2 p-2.5">
                    <div class="text-[10px] text-text-tertiary">Result (fib({s().n}))</div>
                    <div class="mt-0.5 font-mono text-sm font-semibold text-text-primary">
                      {s().result.toLocaleString()}
                    </div>
                  </div>
                  <div class="rounded-md border border-border-subtle bg-bg-surface-2 p-2.5">
                    <div class="text-[10px] text-text-tertiary">Wasm Time</div>
                    <div class="mt-0.5 font-mono text-sm font-semibold text-success-subtle-text">
                      {s().wasmMs}ms
                    </div>
                  </div>
                  <div class="rounded-md border border-border-subtle bg-bg-surface-2 p-2.5">
                    <div class="text-[10px] text-text-tertiary">JS Time</div>
                    <div class="mt-0.5 font-mono text-sm font-semibold text-text-primary">
                      {s().jsMs}ms
                    </div>
                  </div>
                </div>
              )}
            </Show>
          </div>
        );
      }}
    </WasmRunner>
  );
}

export function WasmPrimePreview() {
  return <WasmPrimeBenchmark defaultLimit={50000} />;
}

export function WasmHasherPreview() {
  return <WasmHasher defaultValue="solidUI" />;
}

export function WasmMemoryPreview() {
  return <WasmMemoryInspector initialBytes={[10, 20, 30, 40, 50]} />;
}

export function WasmBridgePreview() {
  return <WasmHostBridge defaultA={19} defaultB={23} />;
}

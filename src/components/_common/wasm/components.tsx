import { createMemo, createSignal, For, Show } from "solid-js";
import { copyToClipboard } from "../../../utils/clipboard";
import { _CN } from "../../../utils/cn";
import { motionPress } from "../../../utils/motion";
import { WasmRunner } from "./index";
import { WASM_MODULES } from "./modules";

function jsCountPrimes(limit: number): number {
  let count = 0;
  for (let n = 2; n <= limit; n++) {
    let isPrime = true;
    for (let d = 2; d * d <= n; d++) {
      if (n % d === 0) {
        isPrime = false;
        break;
      }
    }
    if (isPrime) count++;
  }
  return count;
}

export interface WasmPrimeBenchmarkProps {
  defaultLimit?: number;
  presets?: number[];
  style?: string;
}

/**
 * Benchmarks trial-division prime counting in WebAssembly vs JavaScript.
 */
export function WasmPrimeBenchmark(props: WasmPrimeBenchmarkProps) {
  const [limit, setLimit] = createSignal(props.defaultLimit ?? 50000);
  const [stats, setStats] = createSignal<{
    limit: number;
    count: number;
    wasmMs: number;
    jsMs: number;
  } | null>(null);

  const presets = () => props.presets ?? [10000, 50000, 100000];

  return (
    <WasmRunner<{ countPrimes: (limit: number) => number }>
      title="Prime Counter Wasm (133 bytes)"
      source={WASM_MODULES.primeCount}
      style={props.style}
    >
      {(wasm) => {
        const run = (target: number) => {
          const ex = wasm.exports();
          if (!ex) return;
          const wStart = performance.now();
          const count = ex.countPrimes(target);
          const wasmMs = Math.round((performance.now() - wStart) * 100) / 100;

          const jStart = performance.now();
          jsCountPrimes(target);
          const jsMs = Math.round((performance.now() - jStart) * 100) / 100;

          setStats({ limit: target, count, wasmMs, jsMs });
        };

        return (
          <div class="space-y-3">
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="text-[11px] text-text-secondary">Limit:</span>
              <For each={presets()}>
                {(preset) => (
                  <button
                    type="button"
                    ref={motionPress()}
                    onClick={() => {
                      setLimit(preset);
                      run(preset);
                    }}
                    class={[
                      "rounded-md border px-2 py-1 font-mono text-[11px] transition-colors cursor-pointer",
                      limit() === preset
                        ? "border-primary-subtle-border bg-primary-subtle-bg font-semibold text-primary-600 dark:text-primary-300"
                        : "border-border bg-bg-surface-2 text-text-secondary hover:text-text-primary",
                    ]}
                  >
                    {preset.toLocaleString()}
                  </button>
                )}
              </For>
              <button
                type="button"
                ref={motionPress()}
                onClick={() => run(limit())}
                class="ml-auto rounded-md bg-primary-500 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-primary-600 cursor-pointer"
              >
                Count Primes
              </button>
            </div>

            <Show
              when={stats()}
              fallback={
                <p class="text-[11px] text-text-tertiary">
                  Click a limit or “Count Primes” to compare Wasm vs JS prime counting.
                </p>
              }
            >
              {(s) => (
                <div class="grid gap-2 sm:grid-cols-3">
                  <div class="rounded-md border border-border-subtle bg-bg-surface-2 p-2.5">
                    <div class="text-[10px] text-text-tertiary">
                      Primes ≤ {s().limit.toLocaleString()}
                    </div>
                    <div class="mt-0.5 font-mono text-sm font-semibold text-text-primary">
                      {s().count.toLocaleString()}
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

export interface WasmHasherProps {
  defaultValue?: string;
  placeholder?: string;
  style?: string;
}

/**
 * Real-time UTF-8 string hasher computing FNV-1a 32-bit digests inside Wasm linear memory.
 */
export function WasmHasher(props: WasmHasherProps) {
  const [text, setText] = createSignal(props.defaultValue ?? "solidUI");
  const [copied, setCopied] = createSignal(false);

  return (
    <WasmRunner<{ memory: WebAssembly.Memory; fnv1a: (len: number) => number }>
      title="FNV-1a 32-bit Hasher (101 bytes)"
      source={WASM_MODULES.fnv1a}
      style={props.style}
    >
      {(wasm) => {
        const digest = createMemo(() => {
          const mem = wasm.memory();
          const ex = wasm.exports();
          if (!mem || !ex) return { hex: "—", bytes: 0 };
          const encoded = new TextEncoder().encode(text());
          const view = new Uint8Array(mem.buffer);
          const len = Math.min(encoded.length, view.length);
          view.set(encoded.subarray(0, len), 0);
          const hash = ex.fnv1a(len) >>> 0;
          return {
            hex: `0x${hash.toString(16).padStart(8, "0")}`,
            bytes: len,
          };
        });

        const handleCopy = () => {
          void copyToClipboard(digest().hex).then((ok) => {
            if (!ok) return;
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          });
        };

        return (
          <div class="space-y-3">
            <input
              type="text"
              value={text()}
              onInput={(e) => setText(e.currentTarget.value)}
              placeholder={props.placeholder ?? "Type text to hash in Wasm..."}
              class="w-full rounded-md border border-border bg-bg-surface-2 px-3 py-1.5 font-mono text-xs text-text-primary outline-none focus:border-primary-500"
            />
            <div class="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border-subtle bg-bg-surface-2 px-3 py-2 font-mono text-[11px]">
              <span class="text-text-tertiary">UTF-8 bytes: {digest().bytes}</span>
              <div class="flex items-center gap-2">
                <span class="font-semibold text-primary-500">FNV-1a: {digest().hex}</span>
                <button
                  type="button"
                  ref={motionPress()}
                  onClick={handleCopy}
                  class="rounded border border-border bg-bg-surface px-2 py-0.5 text-[10px] text-text-secondary hover:text-text-primary cursor-pointer"
                >
                  {copied() ? "Copied" : "Copy"}
                </button>
              </div>
            </div>
          </div>
        );
      }}
    </WasmRunner>
  );
}

export interface WasmMemoryInspectorProps {
  initialBytes?: number[];
  style?: string;
}

/**
 * Interactive shared `WebAssembly.Memory` buffer editor with live hex view and Wasm `sum()`.
 */
export function WasmMemoryInspector(props: WasmMemoryInspectorProps) {
  const [bytes, setBytes] = createSignal<number[]>(props.initialBytes ?? [10, 20, 30, 40, 50]);
  const [sum, setSum] = createSignal<number | null>(null);

  return (
    <WasmRunner<{ memory: WebAssembly.Memory; sum: (len: number) => number }>
      title="Linear Memory Buffer (85 bytes)"
      source={WASM_MODULES.memorySum}
      style={props.style}
    >
      {(wasm) => {
        const computeSum = (nextBytes: number[]) => {
          const mem = wasm.memory();
          const ex = wasm.exports();
          if (!mem || !ex) return;
          const view = new Uint8Array(mem.buffer);
          view.set(nextBytes, 0);
          setSum(ex.sum(nextBytes.length));
        };

        return (
          <div class="space-y-3">
            <div class="flex flex-wrap items-center gap-2">
              <For each={bytes()}>
                {(val, idx) => (
                  <input
                    type="number"
                    min="0"
                    max="255"
                    aria-label={`Byte ${idx()}`}
                    value={val}
                    onInput={(e) => {
                      const nextVal = Math.max(
                        0,
                        Math.min(255, Number(e.currentTarget.value) || 0)
                      );
                      const next = bytes().map((v, i) => (i === idx() ? nextVal : v));
                      setBytes(next);
                      computeSum(next);
                    }}
                    class="w-14 rounded border border-border bg-bg-surface-2 px-2 py-1 font-mono text-xs text-text-primary outline-none focus:border-primary-500"
                  />
                )}
              </For>
              <button
                type="button"
                ref={motionPress()}
                onClick={() => computeSum(bytes())}
                class="ml-auto rounded-md bg-primary-500 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-primary-600 cursor-pointer"
              >
                Sum in Wasm
              </button>
            </div>

            <div class="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border-subtle bg-bg-surface-2 px-3 py-2 font-mono text-[11px]">
              <span class="text-text-tertiary">
                Hex: {bytes().map((b) => b.toString(16).padStart(2, "0")).join(" ")}
              </span>
              <span class="font-semibold text-text-primary">
                sum({bytes().length}) = {sum() ?? "—"}
              </span>
            </div>
          </div>
        );
      }}
    </WasmRunner>
  );
}

export interface WasmHostBridgeProps {
  defaultA?: number;
  defaultB?: number;
  style?: string;
}

/**
 * Bidirectional Wasm <-> JS host-import bridge logging `env.onResult(i32)` callbacks.
 */
export function WasmHostBridge(props: WasmHostBridgeProps) {
  const [argA, setArgA] = createSignal(props.defaultA ?? 19);
  const [argB, setArgB] = createSignal(props.defaultB ?? 23);
  const [logs, setLogs] = createSignal<string[]>([]);

  return (
    <WasmRunner<{ addAndNotify: (a: number, b: number) => number }>
      title="Host Imports Bridge (80 bytes)"
      source={WASM_MODULES.hostImport}
      style={_CN(props.style)}
      imports={{
        env: {
          onResult: (val: number) => {
            setLogs((prev) => [`env.onResult(${val}) called from Wasm`, ...prev].slice(0, 5));
          },
        },
      }}
    >
      {(wasm) => (
        <div class="space-y-3">
          <div class="flex flex-wrap items-center gap-2">
            <input
              type="number"
              aria-label="Operand A"
              value={argA()}
              onInput={(e) => setArgA(Number(e.currentTarget.value) || 0)}
              class="w-20 rounded border border-border bg-bg-surface-2 px-2 py-1 font-mono text-xs text-text-primary outline-none focus:border-primary-500"
            />
            <span class="font-mono text-text-tertiary">+</span>
            <input
              type="number"
              aria-label="Operand B"
              value={argB()}
              onInput={(e) => setArgB(Number(e.currentTarget.value) || 0)}
              class="w-20 rounded border border-border bg-bg-surface-2 px-2 py-1 font-mono text-xs text-text-primary outline-none focus:border-primary-500"
            />
            <button
              type="button"
              ref={motionPress()}
              onClick={() => wasm.exports()?.addAndNotify(argA(), argB())}
              class="ml-auto rounded-md bg-primary-500 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-primary-600 cursor-pointer"
            >
              Call addAndNotify()
            </button>
          </div>

          <Show
            when={logs().length > 0}
            fallback={
              <p class="text-[11px] text-text-tertiary">
                Click “Call addAndNotify()” to invoke Wasm, which calls back into JS{" "}
                <code class="font-mono">env.onResult(sum)</code>.
              </p>
            }
          >
            <ul class="space-y-1 rounded-md border border-border-subtle bg-bg-surface-2 p-2.5 font-mono text-[11px] text-text-secondary">
              <For each={logs()}>{(entry) => <li>{entry}</li>}</For>
            </ul>
          </Show>
        </div>
      )}
    </WasmRunner>
  );
}

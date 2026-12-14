import { createMemo, For, Show, type Accessor } from "solid-js";
import type { JSX } from "@solidjs/web/jsx-runtime";
import {
  createWasm,
  type CreateWasmResult,
  type WasmSource,
} from "../../../reactive/createWasm";
import { _CN } from "../../../utils/cn";
import { motionPress } from "../../../utils/motion";

export interface WasmRunnerProps<TExports extends WebAssembly.Exports = WebAssembly.Exports> {
  /** Wasm URL, raw bytes, Vite `*.wasm?init` loader, or reactive accessor. */
  source: WasmSource | Accessor<WasmSource | null | undefined>;
  /** Optional host import object passed to WebAssembly.instantiate. */
  imports?: WebAssembly.Imports;
  /** Optional card title. */
  title?: string;
  /** Show live instantiation status badge (default true). */
  showStatus?: boolean;
  /** Show discovered Wasm export names (default true). */
  showExports?: boolean;
  /** Show exported WebAssembly.Memory size pill when present (default true). */
  showMemory?: boolean;
  /** Show a reload button in the header (default true). */
  showReload?: boolean;
  /** Optional extra container classes. */
  style?: string;
  /** Optional custom loading fallback. */
  loadingFallback?: JSX.Element;
  /** Optional custom error fallback. */
  errorFallback?: (error: Error, reload: () => void) => JSX.Element;
  /** Render-prop receiving the instantiated Wasm handle when ready. */
  children: (wasm: CreateWasmResult<TExports>) => JSX.Element;
}

/**
 * Declarative WebAssembly module container powered by `createWasm()`.
 * Handles streaming/buffer instantiation, status & export inspection, reload, and error states.
 */
export function WasmRunner<TExports extends WebAssembly.Exports = WebAssembly.Exports>(
  props: WasmRunnerProps<TExports>
) {
  const wasm = createWasm<TExports>(() => {
    const src = props.source;
    return typeof src === "function" && src.length === 0
      ? (src as Accessor<WasmSource | null | undefined>)()
      : (src as WasmSource);
  }, {
    get imports() {
      return props.imports;
    },
  });

  const exportEntries = createMemo(() => {
    const ex = wasm.exports();
    if (!ex) return [];
    return Object.entries(ex).map(([name, value]) => ({
      name,
      isFunc: typeof value === "function",
    }));
  });

  const memoryLabel = createMemo(() => {
    const bytes = wasm.memoryBytes();
    if (!bytes) return null;
    const kb = Math.round(bytes / 1024);
    const pages = Math.round(bytes / 65536);
    return `${kb} KB (${pages} ${pages === 1 ? "page" : "pages"})`;
  });

  const statusLabel = createMemo(() => {
    if (wasm.loading()) return "Loading";
    if (wasm.error()) return "Error";
    if (wasm.exports()) return "Ready";
    return "Idle";
  });

  const statusClass = createMemo(() => {
    if (wasm.loading()) {
      return "border-warning-subtle-border bg-warning-subtle-bg text-warning-subtle-text";
    }
    if (wasm.error()) {
      return "border-danger-subtle-border bg-danger-subtle-bg text-danger-subtle-text";
    }
    if (wasm.exports()) {
      return "border-success-subtle-border bg-success-subtle-bg text-success-subtle-text";
    }
    return "border-border-subtle bg-bg-surface-2 text-text-tertiary";
  });

  return (
    <div
      class={_CN(
        "rounded-lg border border-border bg-bg-surface p-4 text-xs text-text-primary",
        props.style
      )}
    >
      <div class="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle pb-2.5">
        <div class="flex min-w-0 items-center gap-2">
          <span class="truncate font-medium text-text-primary">
            {props.title ?? "WebAssembly Module"}
          </span>
          <Show when={props.showStatus ?? true}>
            <span
              class={_CN(
                "inline-flex items-center rounded-full border px-2 py-0.5 font-mono text-[10px] font-medium",
                statusClass()
              )}
            >
              {statusLabel()}
            </span>
          </Show>
        </div>

        <Show when={props.showReload ?? true}>
          <button
            type="button"
            ref={motionPress()}
            disabled={wasm.loading()}
            onClick={() => wasm.reload()}
            class="rounded-md border border-border bg-bg-surface-2 px-2 py-1 text-[11px] font-medium text-text-secondary transition-colors hover:border-border-strong hover:text-text-primary disabled:opacity-50 cursor-pointer"
          >
            Reload
          </button>
        </Show>
      </div>

      <Show when={(props.showExports ?? true) && exportEntries().length > 0}>
        <div class="mb-3 flex flex-wrap items-center gap-1.5">
          <span class="text-[11px] text-text-tertiary">Exports:</span>
          <For each={exportEntries()}>
            {(entry) => (
              <span class="rounded-full border border-primary-subtle-border bg-primary-subtle-bg px-2 py-0.5 font-mono text-[10px] font-medium text-primary-600 dark:text-primary-300">
                {entry.isFunc ? `${entry.name}()` : entry.name}
              </span>
            )}
          </For>
          <Show when={(props.showMemory ?? true) && memoryLabel()}>
            {(label) => (
              <span class="rounded-full border border-info-subtle-border bg-info-subtle-bg px-2 py-0.5 font-mono text-[10px] font-medium text-info-subtle-text">
                Memory: {label()}
              </span>
            )}
          </Show>
        </div>
      </Show>

      <Show
        when={!wasm.error()}
        fallback={
          props.errorFallback ? (
            props.errorFallback(wasm.error()!, wasm.reload)
          ) : (
            <div class="rounded-md border border-danger-subtle-border bg-danger-subtle-bg p-3 text-xs text-danger-subtle-text">
              {wasm.error()!.message}
            </div>
          )
        }
      >
        <Show
          when={wasm.exports()}
          fallback={
            props.loadingFallback ?? (
              <div class="py-2 text-xs text-text-tertiary">
                Instantiating WebAssembly module...
              </div>
            )
          }
        >
          {props.children(wasm)}
        </Show>
      </Show>
    </div>
  );
}

export { createWasm };
export { WASM_MODULES } from "./modules";
export {
  WasmHasher,
  WasmHostBridge,
  WasmMemoryInspector,
  WasmPrimeBenchmark,
  type WasmHasherProps,
  type WasmHostBridgeProps,
  type WasmMemoryInspectorProps,
  type WasmPrimeBenchmarkProps,
} from "./components";
export type { CreateWasmResult, WasmSource };

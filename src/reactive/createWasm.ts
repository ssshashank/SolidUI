import { createEffect, createSignal, type Accessor } from "solid-js";

export type WasmInitFn = (imports?: WebAssembly.Imports) => Promise<WebAssembly.Instance>;
export type WasmBinarySource = Uint8Array | ArrayBuffer;
export type WasmSource = string | WasmBinarySource | WasmInitFn;

export interface CreateWasmOptions {
  imports?: WebAssembly.Imports;
}

export interface CreateWasmResult<TExports extends WebAssembly.Exports = WebAssembly.Exports> {
  instance: Accessor<WebAssembly.Instance | null>;
  exports: Accessor<TExports | null>;
  memory: Accessor<WebAssembly.Memory | null>;
  memoryBytes: Accessor<number>;
  loading: Accessor<boolean>;
  error: Accessor<Error | null>;
  reload: () => void;
}

async function instantiateFromUrl(
  url: string,
  imports?: WebAssembly.Imports
): Promise<WebAssembly.Instance> {
  if (typeof WebAssembly.instantiateStreaming === "function") {
    try {
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`Failed to fetch Wasm module (${response.status}): ${url}`);
      }
      const contentType = response.headers.get("content-type") ?? "";
      if (contentType.includes("application/wasm")) {
        const result = await WebAssembly.instantiateStreaming(response, imports);
        return result.instance;
      }
      const buffer = await response.arrayBuffer();
      const result = await WebAssembly.instantiate(buffer, imports);
      return result.instance;
    } catch (err) {
      if (err instanceof TypeError) {
        // Fallback when streaming fails due to server MIME or environment constraints
        const response = await fetch(url);
        if (!response.ok) {
          throw new Error(`Failed to fetch Wasm module (${response.status}): ${url}`);
        }
        const buffer = await response.arrayBuffer();
        const result = await WebAssembly.instantiate(buffer, imports);
        return result.instance;
      }
      throw err;
    }
  }

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch Wasm module (${response.status}): ${url}`);
  }
  const buffer = await response.arrayBuffer();
  const result = await WebAssembly.instantiate(buffer, imports);
  return result.instance;
}

/**
 * Loads and instantiates a WebAssembly module reactively in Solid 2.0.
 * Supports URL strings, raw ArrayBuffer/Uint8Array bytes, or Vite `*.wasm?init` loaders.
 */
export function createWasm<TExports extends WebAssembly.Exports = WebAssembly.Exports>(
  source: WasmSource | Accessor<WasmSource | null | undefined>,
  options: CreateWasmOptions = {}
): CreateWasmResult<TExports> {
  const [instance, setInstance] = createSignal<WebAssembly.Instance | null>(null);
  const [loading, setLoading] = createSignal(false);
  const [error, setError] = createSignal<Error | null>(null);
  const [reloadTick, setReloadTick] = createSignal(0);

  let activeRunId = 0;

  const resolveSource = (): WasmSource | null | undefined =>
    typeof source === "function" && source.length === 0
      ? (source as Accessor<WasmSource | null | undefined>)()
      : (source as WasmSource);

  createEffect(
    () => ({
      src: resolveSource(),
      tick: reloadTick(),
    }),
    ({ src }) => {
      if (typeof WebAssembly === "undefined" || !src) {
        setInstance(null);
        setLoading(false);
        return;
      }

      const runId = ++activeRunId;
      setLoading(true);
      setError(null);

      const loadPromise =
        typeof src === "string"
          ? instantiateFromUrl(src, options.imports)
          : typeof src === "function"
            ? src(options.imports)
            : WebAssembly.instantiate(src as BufferSource, options.imports).then(
                (res) => res.instance
              );

      void loadPromise
        .then((inst) => {
          if (runId !== activeRunId) return;
          setInstance(inst);
        })
        .catch((err: unknown) => {
          if (runId !== activeRunId) return;
          setInstance(null);
          setError(err instanceof Error ? err : new Error(String(err)));
        })
        .finally(() => {
          if (runId === activeRunId) {
            setLoading(false);
          }
        });
    }
  );

  const exportsAccessor = () => (instance()?.exports as TExports | undefined) ?? null;

  const memoryAccessor = () => {
    const ex = exportsAccessor();
    if (!ex) return null;
    for (const val of Object.values(ex)) {
      if (val instanceof WebAssembly.Memory) return val;
    }
    return null;
  };

  const memoryBytesAccessor = () => memoryAccessor()?.buffer.byteLength ?? 0;

  return {
    instance,
    exports: exportsAccessor,
    memory: memoryAccessor,
    memoryBytes: memoryBytesAccessor,
    loading,
    error,
    reload: () => setReloadTick((n) => n + 1),
  };
}

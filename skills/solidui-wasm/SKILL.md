---
name: solidui-wasm
description: Load, instantiate, and benchmark WebAssembly (.wasm) modules reactively in solidUI using Solid 2.0 createWasm(), Vite native Wasm imports, and Service Worker caching. Use when offloading CPU-heavy compute, integrating .wasm binaries, or benchmarking JS vs Wasm performance.
---

# solidUI WebAssembly (Wasm) Support

## Overview

solidUI supports native WebAssembly with zero extra build plugins, leveraging Vite 8 (`build.target: "esnext"`), TypeScript `.wasm` module declarations (`src/vite-env.d.ts`), and the Solid 2.0 reactive hook `createWasm()`.

| Layer | File | Responsibility |
| --- | --- | --- |
| **Type Declarations** | `src/vite-env.d.ts` | Types for `*.wasm?init`, `*.wasm?url`, and `*.wasm` |
| **Reactive Hook** | `src/reactive/createWasm.ts` | `createWasm()` with `instantiateStreaming` + `ArrayBuffer` fallback |
| **PWA Caching** | `public/sw.js` | Stale-while-revalidate caching for `.wasm` binaries |
| **Live Benchmark** | `src/inspector/PerformanceLab.tsx` | Inline 62-byte Wasm `fib(35)` vs JS benchmark in Speed Lab |

## `createWasm()` Hook API

`createWasm` accepts a URL string, reactive `Accessor<string | Uint8Array | ArrayBuffer>`, raw `Uint8Array`/`ArrayBuffer` bytes, or a Vite `*.wasm?init` loader function:

```tsx
import { Show } from "solid-js";
import initHasher from "./hasher.wasm?init";
import { createWasm } from "../reactive/createWasm";

interface HasherExports extends WebAssembly.Exports {
  hash: (ptr: number, len: number) => number;
}

export function WasmHasher() {
  const wasm = createWasm<HasherExports>(initHasher);

  return (
    <Show when={wasm.exports()} fallback={<span>Loading Wasm...</span>}>
      {(exports) => (
        <button type="button" onClick={() => console.log(exports().hash(0, 16))}>
          Run Wasm
        </button>
      )}
    </Show>
  );
}
```

### Returned Signals & Actions

- `instance()` — `WebAssembly.Instance | null`
- `exports()` — Typed `TExports | null`
- `loading()` — `boolean` while fetching/compiling
- `error()` — `Error | null` if fetch or instantiation fails
- `reload()` — Re-runs instantiation for the current source

## Loading Patterns

1. **Vite `?init` import** (recommended for bundled `.wasm` files):
   `import init from "./module.wasm?init";` → `createWasm(init)`
2. **Public URL** (streamed via `WebAssembly.instantiateStreaming` with `ArrayBuffer` fallback):
   `createWasm("/wasm/module.wasm")`
3. **Inline / In-memory bytes**:
   `createWasm(new Uint8Array([...]))`

## Best Practices

- Keep `.wasm` binaries under `public/wasm/` (for URL streaming + SW caching) or import via `?init` for Vite asset hashing.
- Pass host imports via `createWasm(source, { imports: { env: { ... } } })`.
- Never block initial render on large Wasm compilation; gate Wasm-dependent UI behind `wasm.exports()` or `<Show>`.
- Use `/performance` (Speed Lab) to benchmark Wasm vs JS execution time on real workloads.

## Built-in Wasm Compute Components (`src/components/_common/wasm/`)

solidUI includes interactive Wasm-powered UI widgets built on `createWasm()` and inline `.wasm` kernels (`src/components/_common/wasm/modules.ts`):

| Component | Export | Purpose |
| --- | --- | --- |
| **WasmFibonacciBench** | `WasmFibonacciBench` | Side-by-side JS vs Wasm `fib(n)` latency & speedup comparison |
| **WasmHashDigest** | `WasmHashDigest` | Real-time FNV-1a / CRC-32 hashing in WebAssembly linear memory |
| **WasmPrimeSieve** | `WasmPrimeSieve` | Prime counting & sieve execution inside Wasm |
| **WasmMatrixKernel** | `WasmMatrixKernel` | 2D convolution / matrix dot-product benchmark |
| **WasmStatelessPlayground** | `WasmWorkbench` | Unified inspector panel in `/components/wasm` and `/components/wasm-compute` |

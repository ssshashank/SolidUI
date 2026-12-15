---
name: solidui-webgpu
description: Render native WebGPU (webgpu.org) pipelines — custom WGSL shaders, compute passes, GPU-accelerated visuals — reactively in solidUI using createWebGPU() and <WebGpuStage>/<WebGpuGradientTriangle>. Use when adding GPU-rendered canvases, particle systems, shader demos, or anything beyond what 2D Canvas/SVG can do performantly.
---

# solidUI WebGPU Support

## Overview

solidUI supports the native [WebGPU API](https://webgpu.org) — the modern successor to WebGL for high-performance GPU rendering and compute in the browser — via a Solid 2.0 reactive primitive and a ready-made canvas component.

| Layer | File | Responsibility |
| --- | --- | --- |
| **Type Declarations** | `@webgpu/types` (devDependency) + `tsconfig.json` `"types"` | `GPUDevice`, `GPUAdapter`, `GPUCanvasContext`, etc. — the browser ships these globally at runtime; the package only supplies compile-time types. |
| **Reactive Hook** | `src/reactive/createWebGPU.ts` | `createWebGPU()` — requests `GPUAdapter` → `GPUDevice`, feature-detects `navigator.gpu`, handles device-lost |
| **Canvas Primitive** | `src/components/_common/webgpu/index.tsx` | `<WebGpuStage>` — configures the canvas context, drives the render loop |
| **Ready-made Demo** | same file | `<WebGpuGradientTriangle>` — rotating WGSL gradient triangle |
| **Live Shader Editor** | same file | `<WebGpuShaderPlayground>` — edit + recompile a WGSL fragment shader with validation errors surfaced in the UI |
| **Compute-driven Animation** | same file | `<WebGpuParticleField>` — GPU compute pass animates a particle storage buffer, rendered directly from it |
| **Vertex-buffer Animation** | same file | `<WebGpuWaveGrid>` — real `GPUVertexBufferLayout` displaced by a time uniform in the vertex shader |
| **Realtime-synced Shader Room** | same file | `<WebGpuCollabShaderRoom>` — `WebGpuShaderPlayground` + Solid Realtime (`createLiveBus`/`createLiveRoom`) so peers recompile shared shader edits live |
| **Shader Source** | `src/components/_common/webgpu/shader.ts` | `GRADIENT_TRIANGLE_WGSL`, `FULLSCREEN_QUAD_VERTEX_WGSL`, `DEFAULT_PLAYGROUND_FRAGMENT_WGSL`, `PARTICLE_COMPUTE_WGSL`, `PARTICLE_RENDER_WGSL`, `WAVE_GRID_WGSL` |
| **Dedicated Page** | `src/routes/webgpu.tsx` → `src/inspector/WebGpuStudio.tsx` | `/webgpu` — full feature list + 6 live examples + migration notes, linked from the sidebar |
| **Component Catalog Entries** | `src/inspector/catalog.ts` | `webgpu`, `webgpu-particles`, `webgpu-wave-grid`, `webgpu-collab` — each gets its own `/components/:slug` Preview\|Code\|JSON inspector page |

This mirrors the `createWasm()` / `WasmRunner` pattern in `../solidui-wasm/SKILL.md` — same `loading`/`error`/`reload` signal shape, same "feature-detect, never throw" posture. For a live, interactive tour of every feature below, open `/webgpu` in the running app.

## `createWebGPU()` Hook API

```tsx
import { createWebGPU } from "../reactive/createWebGPU";

const gpu = createWebGPU({ powerPreference: "high-performance" });

gpu.supported(); // boolean — true once `navigator.gpu` exists at all
gpu.adapter();   // GPUAdapter | null
gpu.device();    // GPUDevice | null
gpu.loading();   // boolean
gpu.error();     // Error | null — includes "not supported" and device-lost errors
gpu.reload();    // re-requests adapter + device (e.g. after a lost device)
```

**Always check `supported()` before building UI that assumes WebGPU exists.** As of this writing it ships by default in Chromium browsers (Chrome, Edge); Firefox and Safari support is still rolling out — check current status at webgpu.org, don't hardcode a browser allowlist.

## `<WebGpuStage>` — Build Your Own Pipeline

```tsx
import { WebGpuStage } from "../components/_common/webgpu";

<WebGpuStage
  width={480}
  height={270}
  powerPreference="high-performance"
  onFrame={({ device, context, format, canvas, time }) => {
    // Called every requestAnimationFrame once the "webgpu" context is configured.
    const encoder = device.createCommandEncoder();
    const pass = encoder.beginRenderPass({
      colorAttachments: [{
        view: context.getCurrentTexture().createView(),
        clearValue: { r: 0.05, g: 0.6, b: 0.9, a: 1 },
        loadOp: "clear",
        storeOp: "store",
      }],
    });
    // pass.setPipeline(...); pass.draw(...); — build your pipeline once,
    // cache it in a closure variable keyed by `device` (see WebGpuGradientTriangle), not per-frame.
    pass.end();
    device.queue.submit([encoder.finish()]);
  }}
  fallback={(gpu) => (
    <div class="p-4 text-xs text-text-tertiary">
      {gpu.error()?.message ?? "WebGPU unavailable in this browser."}
    </div>
  )}
/>
```

- Builds and configures the `"webgpu"` canvas context automatically (`ctx.configure({ device, format, alphaMode: "premultiplied" })` using `navigator.gpu.getPreferredCanvasFormat()`).
- Renders the `fallback` prop (or a default status message) instead of the canvas while unsupported/loading/errored — never throws into the render tree.
- **Cache your `GPURenderPipeline`/`GPUBindGroup` outside the per-frame callback**, keyed by `device` identity (devices can be recreated after `reload()` or a lost-device event) — see `createTrianglePipeline` in `src/components/_common/webgpu/index.tsx` for the pattern.

## `<WebGpuGradientTriangle>` — Drop-in Demo

```tsx
import { WebGpuGradientTriangle } from "../components/_common/webgpu";

<WebGpuGradientTriangle width={480} height={270} />
```

A complete, working reference pipeline: WGSL shader module → uniform buffer (rotation angle) → bind group layout → render pipeline → per-frame render pass. Use it to verify your environment can run WebGPU at all, or copy its shape for a new shader.

## `<WebGpuShaderPlayground>` — Live Shader Editing

```tsx
import { WebGpuShaderPlayground } from "../components/_common/webgpu";

<WebGpuShaderPlayground width={420} height={260} defaultFragmentCode={myStartingShader} />
```

- Pairs a **fixed** vertex stage (`FULLSCREEN_QUAD_VERTEX_WGSL` — draws a 6-vertex full-viewport quad and hands the fragment stage a `uv: vec2<f32>` varying) with a **user-editable** fragment shader typed into a `<textarea>`.
- Clicking **Run Shader** calls `device.pushErrorScope("validation")` → `createShaderModule` + `createRenderPipeline` → `device.popErrorScope()`; a validation error is surfaced as plain text in the UI instead of only appearing in the browser console.
- The edited fragment source **must** define a `Uniforms` struct bound at `@group(0) @binding(0)` with a `time: f32` field and a `fn fs_main(@location(0) uv: vec2<f32>) -> @location(0) vec4<f32>` entry point — copy `DEFAULT_PLAYGROUND_FRAGMENT_WGSL` as the starting template.
- Use this component (or the same `pushErrorScope`/`popErrorScope` pattern directly) any time you need to compile untrusted or user-authored WGSL — e.g. a shader-toy-style feature, a theming system driven by user CSS-like input, or this very playground's realtime-synced variant below.

## Writing WGSL Shaders

- Keep shader source in a dedicated `.ts` file exporting a template string (see `shader.ts`) — not inline in the component — so it's easy to swap/extend and gets syntax highlighting with a `/* wgsl */` comment tag (Prism/VS Code convention, matches `../solidui-wasm/SKILL.md`'s treatment of binary assets as separate files).
- Uniform buffers must be sized to WebGPU's alignment rules (minimum binding size rounds up; a single `f32` still needs a 16-byte buffer in most layouts) — see the 16-byte `uniformBuffer` in `createTrianglePipeline`.
- Recreate the `GPUShaderModule`/`GPURenderPipeline` only when the shader source or device changes — never inside the `onFrame` callback body itself.

## Compute Pipelines (Beyond Rendering)

The same `createWebGPU()` device works for compute shaders — `device.createComputePipeline()` + `GPUBuffer` with `GPUBufferUsage.STORAGE` + `device.queue.submit([encoder.finish()])` — for GPU-accelerated data processing (not just visuals). `<WebGpuStage>` is render-loop-oriented; for a one-shot compute dispatch, call `createWebGPU()` directly and run your compute pass in a `createEffect` keyed on `gpu.device()` instead of wrapping it in a canvas component.

## `<WebGpuParticleField>` — Compute-Shader Animation

```tsx
import { WebGpuParticleField } from "../components/_common/webgpu";

<WebGpuParticleField particleCount={2000} width={480} height={270} />
```

- `PARTICLE_COMPUTE_WGSL` runs `@compute @workgroup_size(64)`, advancing `pos += vel * dt` for every particle in a `storage, read_write` buffer and wrapping positions at the NDC screen edges.
- `PARTICLE_RENDER_WGSL` reads that same buffer `storage, read` **directly from the vertex stage**, indexed by `@builtin(vertex_index)` — no vertex buffer, no per-frame CPU upload of positions.
- Each frame: `beginComputePass()` → `setPipeline`/`setBindGroup` → `dispatchWorkgroups(Math.ceil(particleCount / 64))` → `end()`, then a normal render pass in the **same** `GPUCommandEncoder`, `topology: "point-list"`.
- Use this shape (compute pass + render pass sharing a storage buffer, submitted together) as the template for any GPU-side simulation: boids, cloth, fluid grids, cellular automata.

## `<WebGpuWaveGrid>` — Vertex-Buffer Displacement Animation

```tsx
import { WebGpuWaveGrid } from "../components/_common/webgpu";

<WebGpuWaveGrid divisions={24} width={480} height={270} />
```

- The **only** solidUI WebGPU demo using a real `GPUVertexBufferLayout` (`arrayStride: 8, attributes: [{ shaderLocation: 0, format: "float32x2" }]`) instead of a storage buffer or fullscreen-quad trick — upload a flat `(x, z)` grid once via `buildGridLineVertices()`, then let `WAVE_GRID_WGSL`'s vertex shader displace height (`y`) from a `time` uniform every frame.
- Cheapest possible per-frame CPU cost: a single 4-byte uniform write; all animation math runs on the GPU.
- Good reference when you need actual mesh geometry (not a 2-triangle quad or a point cloud) driven by vertex attributes.

## `<WebGpuCollabShaderRoom>` — Realtime-Synced Shader Playground

```tsx
import { WebGpuCollabShaderRoom } from "../components/_common/webgpu";

<WebGpuCollabShaderRoom roomId="my-team-shader-room" selfName="Alex" />
```

Enhances `WebGpuShaderPlayground` with solidUI's Solid Realtime primitives (see `../solidui-realtime/SKILL.md`):

- `createRealtimeConnection({ channelName })` — WebSocket when a `url` is configured, falling back to `BroadcastChannel` for instant multi-tab sync otherwise.
- `createLiveBus(connection)` — broadcasts the active WGSL fragment source on a `"shader-code"` channel; every peer's effect watching `bus.events()` applies the incoming code and recompiles via the same `pushErrorScope("validation")` pattern as the base playground.
- `createLiveRoom(roomId, { name })` — tracks connected peers for the presence avatar list (`room.members()`).
- **Run & Share** compiles locally *and* publishes; remote peers auto-recompile on receipt — no action needed on their end. This is "last writer wins," not a CRDT — fine for a demo/pairing tool, not for conflict-free concurrent editing.
- Pattern to reuse: any time a WebGPU (or other expensive client-only) feature needs to be "live" across tabs/users, pair it with `createLiveBus`/`createLiveRoom` exactly this way rather than inventing a new sync transport.

## Migrating WebGPU Components to React, Vue & Svelte

The WebGPU calls themselves (`navigator.gpu`, `GPUDevice`, `GPUCanvasContext`, `GPUBuffer`, WGSL shader modules) are **plain browser APIs** — completely framework-agnostic, copy-paste unchanged. Only the reactive wiring around `createWebGPU()` / `WebGpuStage`'s render loop needs translating. See `../solidui-migration/SKILL.md` for the general cross-framework checklist; this section is WebGPU-specific.

| Solid 2.0 (`createWebGPU` / `WebGpuStage`) | React | Vue 3 | Svelte 5 |
| --- | --- | --- | --- |
| `createSignal` for `adapter`/`device`/`error` | `useState` | `shallowRef()` | `$state` |
| `createEffect` requesting adapter → device | `useEffect(() => { ... }, [])` | `onMounted(async () => { ... })` | `$effect(() => { ... })` |
| `createEffect` configuring the canvas context | same `useEffect` or a second one keyed on the canvas ref | `watchEffect` reading the canvas `ref` | `$effect` reading the canvas binding |
| `onFrame` + internal `requestAnimationFrame` loop | `requestAnimationFrame` loop started in the mount effect, cancelled in its cleanup function | loop started in `onMounted`, cancelled in `onUnmounted` | loop started in `$effect`, cancelled in its returned cleanup |
| `fallback` prop for unsupported/error UI | conditional render off the same `error`/`supported` state | `v-if` off the same refs | `{#if}` off the same `$state` |

Steps, in order, for any target framework:

1. **Port `isWebGPUSupported()` as-is** — it's a plain function (`typeof navigator !== "undefined" && "gpu" in navigator`), no Solid dependency.
2. **Port the adapter/device request** into the framework's mount lifecycle (`useEffect`/`onMounted`/`$effect`), storing `adapter`/`device`/`loading`/`error` in that framework's local-state primitive. Keep the `device.lost.then(...)` wiring — it's also framework-agnostic.
3. **Port the canvas-context configuration** (`canvas.getContext("webgpu")` → `ctx.configure({ device, format, alphaMode })`) into an effect keyed on `[device, canvasRef]` — same dependency shape as the Solid version.
4. **Port the render loop**: start `requestAnimationFrame` once `device`+`context` are both ready, cancel it on unmount/device-change — this is the part most likely to leak if the cleanup function is forgotten, in *any* framework.
5. **Cache pipelines/bind groups outside the loop**, keyed by device identity, exactly as `createTrianglePipeline`/`createParticleSim`/`createWaveGridPipeline` do here — this isn't Solid-specific, it's a WebGPU performance rule that applies everywhere.
6. For `<WebGpuCollabShaderRoom>` specifically: swap `createLiveBus`/`createLiveRoom` for whatever pub/sub primitive the target app already uses (a `BroadcastChannel` wrapper, a WebSocket hook, Yjs, etc.) — the realtime sync is a thin layer on top of the shader-compile logic, not coupled to Solid.
7. **Never call any `GPU*` API during SSR** in any framework — guard with the same `typeof navigator !== "undefined"` check, and make sure the mount-lifecycle hook you chose genuinely only runs client-side (React Server Components, Vue SSR, and SvelteKit all have footguns here if you pick the wrong hook).

## Testing & Fallback Checklist

- [ ] Confirm the component renders its `fallback` UI (not a crash) when run in a browser/environment without `navigator.gpu` (e.g. an older Firefox, or SSR where `navigator` is undefined — `isWebGPUSupported()` already guards `typeof navigator !== "undefined"`).
- [ ] Confirm `gpu.reload()` recovers after a simulated device loss (`device.destroy()` triggers the `.lost` promise).
- [ ] Don't call any `GPU*` API outside `createEffect`/`onFrame` — `navigator.gpu` and device objects are not available during SSR/prerender (`bun run build:ssg`); this component must only touch them client-side, same constraint as `createWasm()`.
- [ ] **Test a hard refresh (not just client-side navigation) in a real WebGPU-capable browser (Chrome/Edge).** `gpu.supported()` is `false` during SSR (no `navigator`) but `true` on a real client — if it were read as a plain non-reactive check instead of the signal-that-starts-false-then-flips-in-`onSettled` pattern `createWebGPU()` actually uses (see `../solidui-hydration/SKILL.md`'s case study), every `<Show when={gpu.supported()}>` branch renders different markup between the SSR pass and the client's hydration pass, breaking hydration specifically on hard refresh. Client-side navigation and headless/no-GPU test environments **both** fail to catch this class of bug — the former never runs SSR reconciliation, the latter never exercises the "actually supported" branch at all.

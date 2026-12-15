import { Title } from "@solidjs/meta";
import { createSignal, For, Match, Show, Switch } from "solid-js";
import {
  GRADIENT_TRIANGLE_WGSL,
  PLASMA_PLAYGROUND_FRAGMENT_WGSL,
  WebGpuCollabShaderRoom,
  WebGpuGradientTriangle,
  WebGpuParticleField,
  WebGpuShaderPlayground,
  WebGpuStage,
  WebGpuWaveGrid,
} from "../components/_common/webgpu";
import { createWebGPU } from "../reactive/createWebGPU";
import { motionEnter } from "../utils/motion";
import { _CN } from "../utils/cn";
import { Button } from "../components/_common/button";
import { CodeBlock } from "./CodeBlock";

type FeatureId =
  | "hook"
  | "stage"
  | "fallback"
  | "devicelost"
  | "wgsl"
  | "uniforms"
  | "playground"
  | "compute"
  | "vertexbuffer"
  | "realtime";

interface FeatureEntry {
  id: FeatureId;
  title: string;
  description: string;
}

const FEATURES: FeatureEntry[] = [
  {
    id: "hook",
    title: "createWebGPU() reactive hook",
    description:
      "Requests a GPUAdapter then a GPUDevice reactively — same loading()/error()/reload() shape as createWasm(). Feature-detects navigator.gpu instead of throwing.",
  },
  {
    id: "stage",
    title: "Automatic canvas context + render loop",
    description:
      '<WebGpuStage> configures a "webgpu" canvas context automatically and drives an onFrame({ device, context, format, canvas, time }) requestAnimationFrame loop, cleanly cancelled on unmount or device change.',
  },
  {
    id: "fallback",
    title: "Graceful unsupported-browser fallback",
    description:
      "Renders a customizable fallback UI (via the fallback prop) instead of a blank canvas or a thrown error on browsers without WebGPU yet — see webgpu.org for current support.",
  },
  {
    id: "devicelost",
    title: "Device-lost recovery",
    description:
      "device.lost is wired into the error() signal automatically; call reload() to re-request a fresh adapter + device after a GPU reset or tab backgrounding event.",
  },
  {
    id: "wgsl",
    title: "WGSL shader modules",
    description:
      "Shader source lives in dedicated .ts files (shader.ts) tagged with /* wgsl */ for editor syntax highlighting, not inlined in component bodies.",
  },
  {
    id: "uniforms",
    title: "Uniform buffers & bind groups",
    description:
      "The gradient triangle demonstrates a 16-byte time uniform wired through a GPUBindGroupLayout — the standard pattern for animating any pipeline.",
  },
  {
    id: "playground",
    title: "Live shader recompilation + validation errors",
    description:
      'WebGpuShaderPlayground uses device.pushErrorScope("validation") / popErrorScope() to surface real WGSL compiler errors in the UI when you edit and re-run a shader.',
  },
  {
    id: "compute",
    title: "Compute pipelines & particle animation",
    description:
      "WebGpuParticleField advances a storage buffer of positions/velocities on the GPU every frame via a compute pass, then renders points straight from that buffer — no per-particle CPU work.",
  },
  {
    id: "vertexbuffer",
    title: "Vertex-buffer displacement animation",
    description:
      "WebGpuWaveGrid uploads a real GPUVertexBufferLayout once and animates it purely in the vertex shader via a time uniform — a second animation technique alongside uniform-driven rotation and compute.",
  },
  {
    id: "realtime",
    title: "Realtime multi-peer sync",
    description:
      "WebGpuCollabShaderRoom layers solidUI's Solid Realtime primitives (createRealtimeConnection, createLiveBus, createLiveRoom) on top of the shader playground so edits broadcast to every connected peer and recompile live.",
  },
];

function GpuStatusPanel() {
  const gpu = createWebGPU();
  return (
    <div class="flex min-h-[160px] flex-col justify-center gap-2 rounded-lg border border-border bg-bg-surface p-4 text-xs">
      <div class="flex items-center justify-between">
        <span class="text-text-secondary">supported()</span>
        <span class="font-mono text-text-primary">{String(gpu.supported())}</span>
      </div>
      <div class="flex items-center justify-between">
        <span class="text-text-secondary">loading()</span>
        <span class="font-mono text-text-primary">{String(gpu.loading())}</span>
      </div>
      <div class="flex items-center justify-between">
        <span class="text-text-secondary">device()</span>
        <span class="font-mono text-text-primary">{gpu.device() ? "GPUDevice ✓" : "null"}</span>
      </div>
      <div class="flex items-center justify-between">
        <span class="text-text-secondary">error()</span>
        <span class="font-mono text-danger-subtle-text">{gpu.error()?.message ?? "null"}</span>
      </div>
    </div>
  );
}

function DeviceLossDemo() {
  const gpu = createWebGPU();
  return (
    <div class="flex min-h-[160px] flex-col justify-center gap-3 rounded-lg border border-border bg-bg-surface p-4 text-xs">
      <div class="flex items-center justify-between">
        <span class="text-text-secondary">device()</span>
        <span class="font-mono text-text-primary">{gpu.device() ? "GPUDevice ✓" : "null"}</span>
      </div>
      <div class="flex items-center justify-between">
        <span class="text-text-secondary">error()</span>
        <span class="font-mono text-danger-subtle-text">{gpu.error()?.message ?? "null"}</span>
      </div>
      <div class="flex flex-wrap gap-2">
        <Button
          variant="danger"
          size="sm"
          disabled={!gpu.device()}
          onClick={() => gpu.device()?.destroy()}
        >
          Simulate Device Loss
        </Button>
        <Button variant="default" size="sm" onClick={() => gpu.reload()}>
          Reload
        </Button>
      </div>
    </div>
  );
}

function FeatureDemo(props: { id: FeatureId }) {
  return (
    <Switch>
      <Match when={props.id === "hook"}>
        <GpuStatusPanel />
      </Match>
      <Match when={props.id === "stage"}>
        <WebGpuStage
          width={480}
          height={214}
          onFrame={({ device, context, time }) => {
            const encoder = device.createCommandEncoder();
            const pulse = 0.5 + 0.5 * Math.sin(time * 1.4);
            const pass = encoder.beginRenderPass({
              colorAttachments: [
                {
                  view: context.getCurrentTexture().createView(),
                  clearValue: { r: 0.08, g: 0.12 + pulse * 0.2, b: 0.4 + pulse * 0.3, a: 1 },
                  loadOp: "clear",
                  storeOp: "store",
                },
              ],
            });
            pass.end();
            device.queue.submit([encoder.finish()]);
          }}
        />
      </Match>
      <Match when={props.id === "fallback"}>
        <FallbackPreviewDemo />
      </Match>
      <Match when={props.id === "devicelost"}>
        <DeviceLossDemo />
      </Match>
      <Match when={props.id === "wgsl"}>
        <WebGpuGradientTriangle width={480} height={270} />
      </Match>
      <Match when={props.id === "uniforms"}>
        <WebGpuGradientTriangle width={480} height={270} />
      </Match>
      <Match when={props.id === "playground"}>
        <WebGpuShaderPlayground
          width={700}
          height={320}
          defaultFragmentCode={PLASMA_PLAYGROUND_FRAGMENT_WGSL}
        />
      </Match>
      <Match when={props.id === "compute"}>
        <WebGpuParticleField particleCount={1200} width={480} height={270} />
      </Match>
      <Match when={props.id === "vertexbuffer"}>
        <WebGpuWaveGrid divisions={20} width={480} height={270} />
      </Match>
      <Match when={props.id === "realtime"}>
        <WebGpuCollabShaderRoom roomId="webgpu-feature-preview" width={480} height={270} />
      </Match>
    </Switch>
  );
}

function FeatureCode(props: { id: FeatureId; title: string }) {
  return (
    <Switch>
      <Match when={props.id === "hook"}>
        <CodeBlock
          language="tsx"
          maxHeight="280px"
          code={`import { createWebGPU } from "../reactive/createWebGPU";

const gpu = createWebGPU({ powerPreference: "high-performance" });

gpu.supported(); // boolean
gpu.device();    // GPUDevice | null
gpu.loading();   // boolean
gpu.error();     // Error | null
gpu.reload();    // re-request adapter + device`}
        />
      </Match>
      <Match when={props.id === "wgsl"}>
        <CodeBlock language="wgsl" maxHeight="280px" code={GRADIENT_TRIANGLE_WGSL.trim()} />
      </Match>
      <Match when={true}>
        <CodeBlock
          language="tsx"
          maxHeight="280px"
          code={`import { ${
            props.id === "stage"
              ? "WebGpuStage"
              : props.id === "fallback" || props.id === "uniforms"
                ? "WebGpuGradientTriangle"
                : props.id === "devicelost"
                  ? "createWebGPU"
                  : props.id === "playground"
                    ? "WebGpuShaderPlayground"
                    : props.id === "compute"
                      ? "WebGpuParticleField"
                      : props.id === "vertexbuffer"
                        ? "WebGpuWaveGrid"
                        : "WebGpuCollabShaderRoom"
          } } from "../components/_common/webgpu";

// See Examples below for the full runnable snippet for "${props.title}".`}
        />
      </Match>
    </Switch>
  );
}

function FallbackPreviewDemo() {
  const [showFallback, setShowFallback] = createSignal(true);
  return (
    <div class="flex min-h-[160px] flex-col justify-center gap-3 rounded-lg border border-border bg-bg-surface p-4">
      <Show
        when={!showFallback()}
        fallback={
          <div class="flex min-h-[80px] items-center justify-center p-4 text-center text-xs text-text-tertiary">
            WebGPU is not supported in this browser (see webgpu.org for current browser support).
          </div>
        }
      >
        <WebGpuGradientTriangle width={360} height={120} />
      </Show>
      <Button variant="default" size="sm" onClick={() => setShowFallback((v) => !v)}>
        {showFallback() ? "Show real canvas instead" : "Preview fallback UI"}
      </Button>
    </div>
  );
}

export function WebGpuStudio() {
  return (
    <div ref={motionEnter()} class="min-h-full w-full">
      <Title>WebGPU — solidUI</Title>

      <div class="mx-auto w-full max-w-[1140px] px-4 py-8 sm:px-6 lg:px-8">
        <header class="mb-7 border-b border-border-subtle pb-6">
          <div class="mb-2 flex flex-wrap items-center gap-2">
            <span class="inline-flex items-center gap-1.5 rounded-full border border-pending-subtle-border bg-pending-subtle-bg px-2.5 py-0.5 text-[11px] font-medium text-pending-subtle-text">
              Native GPU Rendering
            </span>
            <span class="rounded-full border border-border-subtle bg-bg-surface-2 px-2.5 py-0.5 font-mono text-[11px] text-text-tertiary">
              createWebGPU() · WebGpuStage · WGSL
            </span>
          </div>
          <h1 class="text-2xl font-bold tracking-tight text-text-primary sm:text-3xl">WebGPU</h1>
          <p class="mt-1.5 max-w-2xl text-sm leading-relaxed text-text-secondary">
            solidUI's Solid 2.0 bindings for the native{" "}
            <a href="https://webgpu.org" target="_blank" rel="noreferrer" class="text-text-link underline">
              WebGPU API
            </a>{" "}
            — the modern successor to WebGL for high-performance GPU rendering and compute in the
            browser. Reactive adapter/device negotiation, a ready-made canvas stage, WGSL shader
            demos, and a live shader playground.
          </p>
          <p class="mt-2 max-w-2xl rounded-md border border-warning-subtle-border bg-warning-subtle-bg px-3 py-2 text-xs text-warning-subtle-text">
            Browser support varies: WebGPU ships by default in Chromium browsers (Chrome, Edge).
            Firefox and Safari support is still rolling out — check current status at{" "}
            <a href="https://webgpu.org" target="_blank" rel="noreferrer" class="underline">
              webgpu.org
            </a>{" "}
            before assuming availability. Every demo below renders a fallback message instead of
            crashing on unsupported browsers.
          </p>
        </header>

        {/* Features — one at a time, each with its live example directly underneath it */}
        <section class="mb-10">
          <h2 class="mb-1 text-sm font-semibold text-text-primary">Features &amp; Examples</h2>
          <p class="mb-5 max-w-2xl text-xs leading-relaxed text-text-secondary">
            Every feature, one by one — each with its live preview and runnable code right below it.
          </p>
          <div class="flex flex-col gap-8">
            <For each={FEATURES}>
              {(feature, index) => (
                <div class="border-b border-border-subtle pb-8 last:border-b-0 last:pb-0">
                  <div class="mb-3 flex items-center gap-2">
                    <span class="rounded-full border border-border-subtle bg-bg-surface-2 px-2 py-0.5 font-mono text-[10px] text-text-tertiary">
                      {String(index() + 1).padStart(2, "0")}
                    </span>
                    <h3 class="text-sm font-semibold text-text-primary">{feature.title}</h3>
                  </div>
                  <p class="mb-3 max-w-2xl text-xs leading-relaxed text-text-secondary">
                    {feature.description}
                  </p>
                  <Show
                    when={feature.id === "playground" || feature.id === "realtime"}
                    fallback={
                      <div class="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-start">
                        <div class="w-full">
                          <FeatureDemo id={feature.id} />
                        </div>
                        <FeatureCode id={feature.id} title={feature.title} />
                      </div>
                    }
                  >
                    {/* Playground-style demos already pair a canvas + editor horizontally
                        internally — give them full width and put the usage code below
                        instead of squeezing a 3rd column. */}
                    <div class="flex flex-col gap-4">
                      <FeatureDemo id={feature.id} />
                      <FeatureCode id={feature.id} title={feature.title} />
                    </div>
                  </Show>
                </div>
              )}
            </For>
          </div>
        </section>

        {/* Migration */}
        <section class="mb-6">
          <h2 class="mb-1 text-sm font-semibold text-text-primary">Migrating to React, Vue & Svelte</h2>
          <p class="mb-3 max-w-2xl text-xs leading-relaxed text-text-secondary">
            The WebGPU calls themselves (<code class="font-mono">navigator.gpu</code>,{" "}
            <code class="font-mono">GPUDevice</code>, <code class="font-mono">GPUCanvasContext</code>)
            are plain browser APIs — framework-agnostic. Only the reactive wiring around{" "}
            <code class="font-mono">createWebGPU()</code> needs translating. Full checklist in the{" "}
            <code class="font-mono">solidui-migration</code> skill; WebGPU-specific notes below.
          </p>
          <div class="grid grid-cols-1 gap-3 md:grid-cols-3">
            <div class="rounded-lg border border-border bg-bg-surface p-3.5">
              <h3 class="mb-1.5 text-xs font-semibold text-text-primary">React</h3>
              <p class="mb-2 text-[11px] leading-relaxed text-text-secondary">
                Port <code class="font-mono">createWebGPU()</code> to a <code class="font-mono">useEffect</code>{" "}
                requesting adapter/device into <code class="font-mono">useState</code>. Drive the render
                loop with a <code class="font-mono">requestAnimationFrame</code> loop started in the same
                effect, cleaned up in its return function — identical lifecycle shape to{" "}
                <code class="font-mono">onFrame</code>.
              </p>
            </div>
            <div class="rounded-lg border border-border bg-bg-surface p-3.5">
              <h3 class="mb-1.5 text-xs font-semibold text-text-primary">Vue 3</h3>
              <p class="mb-2 text-[11px] leading-relaxed text-text-secondary">
                Use <code class="font-mono">ref()</code>/<code class="font-mono">shallowRef()</code> for{" "}
                <code class="font-mono">adapter</code>/<code class="font-mono">device</code>, request them
                inside <code class="font-mono">onMounted</code>, and start the frame loop there too —
                cancel it in <code class="font-mono">onUnmounted</code>.
              </p>
            </div>
            <div class="rounded-lg border border-border bg-bg-surface p-3.5">
              <h3 class="mb-1.5 text-xs font-semibold text-text-primary">Svelte 5</h3>
              <p class="mb-2 text-[11px] leading-relaxed text-text-secondary">
                Closest 1:1 port: <code class="font-mono">$state</code> for device/context,{" "}
                <code class="font-mono">$effect</code> for the adapter/device request and the
                render loop — same shape as Solid's <code class="font-mono">createEffect</code>.
              </p>
            </div>
          </div>
          <p class="mt-3 max-w-2xl text-[11px] leading-relaxed text-text-tertiary">
            Whatever the target framework: never call <code class="font-mono">GPU*</code> APIs during SSR
            — guard with the same <code class="font-mono">typeof navigator !== "undefined"</code> check
            used in <code class="font-mono">isWebGPUSupported()</code>, and cache{" "}
            <code class="font-mono">GPURenderPipeline</code>/<code class="font-mono">GPUBindGroup</code>{" "}
            objects outside the per-frame callback, keyed by device identity.
          </p>
        </section>
      </div>
    </div>
  );
}

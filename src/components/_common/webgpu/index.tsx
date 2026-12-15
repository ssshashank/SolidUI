import { createEffect, createSignal, For, onCleanup, Show, untrack } from "solid-js";
import type { JSX } from "@solidjs/web/jsx-runtime";
import {
  createLiveBus,
  createLiveRoom,
  createRealtimeConnection,
} from "../../../reactive/createRealtime";
import { createWebGPU, type CreateWebGPUResult } from "../../../reactive/createWebGPU";
import { _CN } from "../../../utils/cn";
import { Button } from "../button";
import {
  DEFAULT_PLAYGROUND_FRAGMENT_WGSL,
  FULLSCREEN_QUAD_VERTEX_WGSL,
  GRADIENT_TRIANGLE_WGSL,
  PARTICLE_COMPUTE_WGSL,
  PARTICLE_RENDER_WGSL,
  WAVE_GRID_WGSL,
} from "./shader";

export interface WebGpuFrameContext {
  device: GPUDevice;
  context: GPUCanvasContext;
  format: GPUTextureFormat;
  canvas: HTMLCanvasElement;
  /** Seconds since the stage first configured its context. */
  time: number;
}

export interface WebGpuStageProps {
  width?: number;
  height?: number;
  class?: string;
  powerPreference?: GPUPowerPreference;
  /** Called once per `requestAnimationFrame` once the canvas context is configured. */
  onFrame?: (ctx: WebGpuFrameContext) => void;
  /** Custom loading / unsupported / error fallback; receives the raw `createWebGPU()` handle. */
  fallback?: (gpu: CreateWebGPUResult) => JSX.Element;
}

/**
 * Low-level WebGPU (https://webgpu.org) canvas primitive: requests an adapter
 * + device via `createWebGPU()`, configures a `"webgpu"` canvas context, and
 * drives an `onFrame` render loop. Renders a feature-detection fallback on
 * browsers without `navigator.gpu` instead of throwing.
 */
export function WebGpuStage(props: WebGpuStageProps) {
  const gpu = createWebGPU({ get powerPreference() { return props.powerPreference; } });
  const [canvasEl, setCanvasEl] = createSignal<HTMLCanvasElement>();
  const [context, setContext] = createSignal<GPUCanvasContext | null>(null);
  const [format, setFormat] = createSignal<GPUTextureFormat>("bgra8unorm");

  createEffect(
    () => [gpu.device(), canvasEl()] as const,
    ([device, canvas]) => {
      if (!device || !canvas) return;

      const ctx = canvas.getContext("webgpu") as GPUCanvasContext | null;
      if (!ctx) return;

      const preferredFormat = navigator.gpu.getPreferredCanvasFormat();
      ctx.configure({ device, format: preferredFormat, alphaMode: "premultiplied" });
      setFormat(preferredFormat);
      setContext(ctx);
    }
  );

  createEffect(
    () => [gpu.device(), context(), canvasEl()] as const,
    ([device, ctx, canvas]) => {
      if (!device || !ctx || !canvas || !props.onFrame) return;

      const startedAt = performance.now();
      let rafId: number;
      const loop = () => {
        props.onFrame?.({
          device,
          context: ctx,
          format: untrack(() => format()),
          canvas,
          time: (performance.now() - startedAt) / 1000,
        });
        rafId = requestAnimationFrame(loop);
      };
      rafId = requestAnimationFrame(loop);
      return () => cancelAnimationFrame(rafId);
    }
  );

  onCleanup(() => setContext(null));

  return (
    <div
      class={_CN(
        "relative overflow-hidden rounded-lg border border-border bg-bg-surface",
        props.class
      )}
    >
      <Show
        when={gpu.supported() && !gpu.error() && !gpu.loading()}
        fallback={
          props.fallback ? (
            props.fallback(gpu)
          ) : (
            <div class="flex min-h-[160px] items-center justify-center p-4 text-center text-xs text-text-tertiary">
              {!gpu.supported()
                ? "WebGPU is not supported in this browser (see webgpu.org for current browser support)."
                : gpu.error()
                  ? gpu.error()!.message
                  : "Requesting GPU adapter…"}
            </div>
          )
        }
      >
        <canvas
          ref={setCanvasEl}
          width={props.width ?? 480}
          height={props.height ?? 270}
          class="block h-auto w-full"
        />
      </Show>
    </div>
  );
}

interface TrianglePipelineState {
  device: GPUDevice;
  pipeline: GPURenderPipeline;
  bindGroup: GPUBindGroup;
  uniformBuffer: GPUBuffer;
}

function createTrianglePipeline(device: GPUDevice, format: GPUTextureFormat): TrianglePipelineState {
  const module = device.createShaderModule({ code: GRADIENT_TRIANGLE_WGSL });
  const uniformBuffer = device.createBuffer({
    size: 16,
    usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
  });
  const bindGroupLayout = device.createBindGroupLayout({
    entries: [{ binding: 0, visibility: GPUShaderStage.VERTEX, buffer: { type: "uniform" } }],
  });
  const bindGroup = device.createBindGroup({
    layout: bindGroupLayout,
    entries: [{ binding: 0, resource: { buffer: uniformBuffer } }],
  });
  const pipeline = device.createRenderPipeline({
    layout: device.createPipelineLayout({ bindGroupLayouts: [bindGroupLayout] }),
    vertex: { module, entryPoint: "vs_main" },
    fragment: { module, entryPoint: "fs_main", targets: [{ format }] },
    primitive: { topology: "triangle-list" },
  });
  return { device, pipeline, bindGroup, uniformBuffer };
}

export interface WebGpuGradientTriangleProps {
  width?: number;
  height?: number;
  class?: string;
}

/**
 * Ready-made WebGPU demo: a rotating gradient triangle rendered with a
 * minimal WGSL vertex/fragment shader pair (`./shader.ts`). Drop-in proof
 * that the GPU pipeline (adapter → device → shader module → render
 * pipeline → render pass) is wired correctly.
 */
export function WebGpuGradientTriangle(props: WebGpuGradientTriangleProps) {
  let pipelineState: TrianglePipelineState | undefined;

  return (
    <WebGpuStage
      width={props.width}
      height={props.height}
      class={props.class}
      onFrame={({ device, context, format, time }) => {
        if (!pipelineState || pipelineState.device !== device) {
          pipelineState = createTrianglePipeline(device, format);
        }
        const { pipeline, bindGroup, uniformBuffer } = pipelineState;

        device.queue.writeBuffer(uniformBuffer, 0, new Float32Array([time]));

        const encoder = device.createCommandEncoder();
        const pass = encoder.beginRenderPass({
          colorAttachments: [
            {
              view: context.getCurrentTexture().createView(),
              clearValue: { r: 0.07, g: 0.06, b: 0.055, a: 1 },
              loadOp: "clear",
              storeOp: "store",
            },
          ],
        });
        pass.setPipeline(pipeline);
        pass.setBindGroup(0, bindGroup);
        pass.draw(3);
        pass.end();
        device.queue.submit([encoder.finish()]);
      }}
    />
  );
}

interface ParticleSimState {
  device: GPUDevice;
  computePipeline: GPUComputePipeline;
  renderPipeline: GPURenderPipeline;
  computeBindGroup: GPUBindGroup;
  renderBindGroup: GPUBindGroup;
  paramsBuffer: GPUBuffer;
  particleCount: number;
}

function createParticleSim(
  device: GPUDevice,
  format: GPUTextureFormat,
  particleCount: number
): ParticleSimState {
  const particles = new Float32Array(particleCount * 4);
  for (let i = 0; i < particleCount; i++) {
    particles[i * 4 + 0] = Math.random() * 2 - 1;
    particles[i * 4 + 1] = Math.random() * 2 - 1;
    particles[i * 4 + 2] = (Math.random() - 0.5) * 0.3;
    particles[i * 4 + 3] = (Math.random() - 0.5) * 0.3;
  }

  const particleBuffer = device.createBuffer({
    size: particles.byteLength,
    usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST,
    mappedAtCreation: true,
  });
  new Float32Array(particleBuffer.getMappedRange()).set(particles);
  particleBuffer.unmap();

  const paramsBuffer = device.createBuffer({
    size: 16,
    usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
  });

  const computeModule = device.createShaderModule({ code: PARTICLE_COMPUTE_WGSL });
  const computeBindGroupLayout = device.createBindGroupLayout({
    entries: [
      { binding: 0, visibility: GPUShaderStage.COMPUTE, buffer: { type: "storage" } },
      { binding: 1, visibility: GPUShaderStage.COMPUTE, buffer: { type: "uniform" } },
    ],
  });
  const computeBindGroup = device.createBindGroup({
    layout: computeBindGroupLayout,
    entries: [
      { binding: 0, resource: { buffer: particleBuffer } },
      { binding: 1, resource: { buffer: paramsBuffer } },
    ],
  });
  const computePipeline = device.createComputePipeline({
    layout: device.createPipelineLayout({ bindGroupLayouts: [computeBindGroupLayout] }),
    compute: { module: computeModule, entryPoint: "cs_main" },
  });

  const renderModule = device.createShaderModule({ code: PARTICLE_RENDER_WGSL });
  const renderBindGroupLayout = device.createBindGroupLayout({
    entries: [{ binding: 0, visibility: GPUShaderStage.VERTEX, buffer: { type: "read-only-storage" } }],
  });
  const renderBindGroup = device.createBindGroup({
    layout: renderBindGroupLayout,
    entries: [{ binding: 0, resource: { buffer: particleBuffer } }],
  });
  const renderPipeline = device.createRenderPipeline({
    layout: device.createPipelineLayout({ bindGroupLayouts: [renderBindGroupLayout] }),
    vertex: { module: renderModule, entryPoint: "vs_main" },
    fragment: { module: renderModule, entryPoint: "fs_main", targets: [{ format }] },
    primitive: { topology: "point-list" },
  });

  return { device, computePipeline, renderPipeline, computeBindGroup, renderBindGroup, paramsBuffer, particleCount };
}

export interface WebGpuParticleFieldProps {
  width?: number;
  height?: number;
  class?: string;
  /** Number of GPU-simulated particles (default 2000). */
  particleCount?: number;
}

/**
 * Compute-shader-driven particle field: a storage buffer of positions +
 * velocities is advanced every frame on the GPU (`PARTICLE_COMPUTE_WGSL`)
 * before being rendered as points directly from the same buffer
 * (`PARTICLE_RENDER_WGSL`) — no CPU round-trip per frame.
 */
export function WebGpuParticleField(props: WebGpuParticleFieldProps) {
  let sim: ParticleSimState | undefined;
  let lastTime = 0;

  return (
    <WebGpuStage
      width={props.width}
      height={props.height}
      class={props.class}
      onFrame={({ device, context, format, time }) => {
        if (!sim || sim.device !== device) {
          sim = createParticleSim(device, format, props.particleCount ?? 2000);
          lastTime = time;
        }
        const dt = Math.min(time - lastTime, 0.05);
        lastTime = time;
        device.queue.writeBuffer(sim.paramsBuffer, 0, new Float32Array([dt, time]));

        const encoder = device.createCommandEncoder();
        const computePass = encoder.beginComputePass();
        computePass.setPipeline(sim.computePipeline);
        computePass.setBindGroup(0, sim.computeBindGroup);
        computePass.dispatchWorkgroups(Math.ceil(sim.particleCount / 64));
        computePass.end();

        const renderPass = encoder.beginRenderPass({
          colorAttachments: [
            {
              view: context.getCurrentTexture().createView(),
              clearValue: { r: 0.04, g: 0.04, b: 0.07, a: 1 },
              loadOp: "clear",
              storeOp: "store",
            },
          ],
        });
        renderPass.setPipeline(sim.renderPipeline);
        renderPass.setBindGroup(0, sim.renderBindGroup);
        renderPass.draw(sim.particleCount);
        renderPass.end();

        device.queue.submit([encoder.finish()]);
      }}
    />
  );
}

function buildGridLineVertices(divisions: number): Float32Array {
  const lines: number[] = [];
  for (let i = 0; i <= divisions; i++) {
    const t = (i / divisions) * 2 - 1;
    lines.push(-1, t, 1, t);
    lines.push(t, -1, t, 1);
  }
  return new Float32Array(lines);
}

interface WaveGridState {
  device: GPUDevice;
  pipeline: GPURenderPipeline;
  bindGroup: GPUBindGroup;
  uniformBuffer: GPUBuffer;
  vertexBuffer: GPUBuffer;
  vertexCount: number;
}

function createWaveGridPipeline(
  device: GPUDevice,
  format: GPUTextureFormat,
  divisions: number
): WaveGridState {
  const verts = buildGridLineVertices(divisions);
  const vertexBuffer = device.createBuffer({
    size: verts.byteLength,
    usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST,
    mappedAtCreation: true,
  });
  new Float32Array(vertexBuffer.getMappedRange()).set(verts);
  vertexBuffer.unmap();

  const uniformBuffer = device.createBuffer({
    size: 16,
    usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
  });
  const module = device.createShaderModule({ code: WAVE_GRID_WGSL });
  const bindGroupLayout = device.createBindGroupLayout({
    entries: [{ binding: 0, visibility: GPUShaderStage.VERTEX, buffer: { type: "uniform" } }],
  });
  const bindGroup = device.createBindGroup({
    layout: bindGroupLayout,
    entries: [{ binding: 0, resource: { buffer: uniformBuffer } }],
  });
  const pipeline = device.createRenderPipeline({
    layout: device.createPipelineLayout({ bindGroupLayouts: [bindGroupLayout] }),
    vertex: {
      module,
      entryPoint: "vs_main",
      buffers: [{ arrayStride: 8, attributes: [{ shaderLocation: 0, offset: 0, format: "float32x2" }] }],
    },
    fragment: { module, entryPoint: "fs_main", targets: [{ format }] },
    primitive: { topology: "line-list" },
  });

  return { device, pipeline, bindGroup, uniformBuffer, vertexBuffer, vertexCount: verts.length / 2 };
}

export interface WebGpuWaveGridProps {
  width?: number;
  height?: number;
  class?: string;
  /** Grid line divisions per axis (default 24). */
  divisions?: number;
}

/**
 * Vertex-displacement wave grid: uploads a flat (x, z) line-grid vertex
 * buffer once, then animates it entirely in the vertex shader
 * (`WAVE_GRID_WGSL`) via a `time` uniform — no per-frame CPU buffer writes
 * beyond the 4-byte uniform. Demonstrates custom vertex buffer attributes.
 */
export function WebGpuWaveGrid(props: WebGpuWaveGridProps) {
  let gridState: WaveGridState | undefined;

  return (
    <WebGpuStage
      width={props.width}
      height={props.height}
      class={props.class}
      onFrame={({ device, context, format, time }) => {
        if (!gridState || gridState.device !== device) {
          gridState = createWaveGridPipeline(device, format, props.divisions ?? 24);
        }
        const { pipeline, bindGroup, uniformBuffer, vertexBuffer, vertexCount } = gridState;

        device.queue.writeBuffer(uniformBuffer, 0, new Float32Array([time]));

        const encoder = device.createCommandEncoder();
        const pass = encoder.beginRenderPass({
          colorAttachments: [
            {
              view: context.getCurrentTexture().createView(),
              clearValue: { r: 0.05, g: 0.05, b: 0.08, a: 1 },
              loadOp: "clear",
              storeOp: "store",
            },
          ],
        });
        pass.setPipeline(pipeline);
        pass.setBindGroup(0, bindGroup);
        pass.setVertexBuffer(0, vertexBuffer);
        pass.draw(vertexCount);
        pass.end();
        device.queue.submit([encoder.finish()]);
      }}
    />
  );
}

interface PlaygroundPipelineState {
  device: GPUDevice;
  pipeline: GPURenderPipeline;
  bindGroup: GPUBindGroup;
  uniformBuffer: GPUBuffer;
}

async function compilePlaygroundPipeline(
  device: GPUDevice,
  format: GPUTextureFormat,
  fragmentSource: string
): Promise<PlaygroundPipelineState> {
  device.pushErrorScope("validation");

  const module = device.createShaderModule({
    code: `${FULLSCREEN_QUAD_VERTEX_WGSL}\n${fragmentSource}`,
  });
  const uniformBuffer = device.createBuffer({
    size: 16,
    usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
  });
  const bindGroupLayout = device.createBindGroupLayout({
    entries: [{ binding: 0, visibility: GPUShaderStage.FRAGMENT, buffer: { type: "uniform" } }],
  });
  const bindGroup = device.createBindGroup({
    layout: bindGroupLayout,
    entries: [{ binding: 0, resource: { buffer: uniformBuffer } }],
  });
  const pipeline = device.createRenderPipeline({
    layout: device.createPipelineLayout({ bindGroupLayouts: [bindGroupLayout] }),
    vertex: { module, entryPoint: "vs_main" },
    fragment: { module, entryPoint: "fs_main", targets: [{ format }] },
    primitive: { topology: "triangle-list" },
  });

  const validationError = await device.popErrorScope();
  if (validationError) {
    throw new Error(validationError.message);
  }
  return { device, pipeline, bindGroup, uniformBuffer };
}

export interface WebGpuShaderPlaygroundProps {
  width?: number;
  height?: number;
  class?: string;
  /** Initial WGSL fragment-shader source (must define `fs_main(@location(0) uv: vec2<f32>)`). */
  defaultFragmentCode?: string;
}

/**
 * Live WGSL fragment-shader editor: edits recompile a fullscreen-quad render
 * pipeline on demand (via `GPUDevice.pushErrorScope("validation")`) and
 * surface real compiler errors instead of silently failing. Pairs a fixed
 * vertex stage (`FULLSCREEN_QUAD_VERTEX_WGSL`) with a `time` uniform so
 * edited shaders can animate immediately.
 */
export function WebGpuShaderPlayground(props: WebGpuShaderPlaygroundProps) {
  const gpu = createWebGPU();
  const [canvasEl, setCanvasEl] = createSignal<HTMLCanvasElement>();
  const [context, setContext] = createSignal<GPUCanvasContext | null>(null);
  const [format, setFormat] = createSignal<GPUTextureFormat>("bgra8unorm");
  const [code, setCode] = createSignal(props.defaultFragmentCode ?? DEFAULT_PLAYGROUND_FRAGMENT_WGSL);
  const [pipelineState, setPipelineState] = createSignal<PlaygroundPipelineState | null>(null);
  const [compiling, setCompiling] = createSignal(false);
  const [compileError, setCompileError] = createSignal<string | null>(null);

  createEffect(
    () => [gpu.device(), canvasEl()] as const,
    ([device, canvas]) => {
      if (!device || !canvas) return;
      const ctx = canvas.getContext("webgpu") as GPUCanvasContext | null;
      if (!ctx) return;
      const preferredFormat = navigator.gpu.getPreferredCanvasFormat();
      ctx.configure({ device, format: preferredFormat, alphaMode: "premultiplied" });
      setFormat(preferredFormat);
      setContext(ctx);
    }
  );

  const compile = async (source: string) => {
    const device = untrack(() => gpu.device());
    if (!device) return;
    setCompiling(true);
    setCompileError(null);
    try {
      setPipelineState(await compilePlaygroundPipeline(device, untrack(() => format()), source));
    } catch (err) {
      setCompileError(err instanceof Error ? err.message : String(err));
    } finally {
      setCompiling(false);
    }
  };

  createEffect(
    () => [gpu.device(), context()] as const,
    ([device, ctx]) => {
      if (!device || !ctx || untrack(() => pipelineState())) return;
      void compile(untrack(() => code()));
    }
  );

  createEffect(
    () => [gpu.device(), context()] as const,
    ([device, ctx]) => {
      if (!device || !ctx) return;

      const startedAt = performance.now();
      let rafId: number;
      const loop = () => {
        const state = untrack(() => pipelineState());
        if (state && state.device === device) {
          const time = (performance.now() - startedAt) / 1000;
          device.queue.writeBuffer(state.uniformBuffer, 0, new Float32Array([time]));

          const encoder = device.createCommandEncoder();
          const pass = encoder.beginRenderPass({
            colorAttachments: [
              {
                view: ctx.getCurrentTexture().createView(),
                clearValue: { r: 0, g: 0, b: 0, a: 1 },
                loadOp: "clear",
                storeOp: "store",
              },
            ],
          });
          pass.setPipeline(state.pipeline);
          pass.setBindGroup(0, state.bindGroup);
          pass.draw(6);
          pass.end();
          device.queue.submit([encoder.finish()]);
        }
        rafId = requestAnimationFrame(loop);
      };
      rafId = requestAnimationFrame(loop);
      return () => cancelAnimationFrame(rafId);
    }
  );

  return (
    <div class={_CN("flex flex-col gap-3 lg:flex-row", props.class)}>
      <div class="overflow-hidden rounded-lg border border-border bg-bg-surface lg:w-1/2">
        <Show
          when={gpu.supported() && !gpu.error()}
          fallback={
            <div class="flex min-h-[200px] items-center justify-center p-4 text-center text-xs text-text-tertiary">
              {gpu.error()?.message ?? "WebGPU is not supported in this browser."}
            </div>
          }
        >
          <canvas
            ref={setCanvasEl}
            width={props.width ?? 420}
            height={props.height ?? 260}
            class="block h-auto w-full"
          />
        </Show>
      </div>

      <div class="flex flex-1 flex-col gap-2">
        <textarea
          value={code()}
          onInput={(e) => setCode(e.currentTarget.value)}
          rows={12}
          spellcheck="false"
          class="w-full flex-1 resize-none rounded-md border border-border bg-bg-surface-2 p-2 font-mono text-[11px] text-text-primary outline-none focus:border-border-strong"
        />
        <div class="flex flex-wrap items-center gap-2">
          <Button variant="primary" size="sm" loading={compiling()} onClick={() => compile(code())}>
            Run Shader
          </Button>
          <Show when={compileError()}>
            {(msg) => <span class="text-[11px] text-danger-subtle-text">{msg()}</span>}
          </Show>
        </div>
      </div>
    </div>
  );
}

export interface WebGpuCollabShaderRoomProps {
  /** Realtime room/channel id peers must share to sync (default a fixed demo room). */
  roomId?: string;
  /** Display name shown to other peers in the presence list. */
  selfName?: string;
  /** Initial WGSL fragment-shader source (same contract as WebGpuShaderPlayground's). */
  defaultFragmentCode?: string;
  width?: number;
  height?: number;
  class?: string;
}

/**
 * Realtime-synced WGSL shader playground: pairs `WebGpuShaderPlayground`'s
 * compile/validate pattern with `createRealtimeConnection()` +
 * `createLiveBus()` (shader-code broadcast) and `createLiveRoom()`
 * (presence) from `../../../reactive/createRealtime`. Every browser tab/peer
 * on the same `roomId` sees edits recompile live — a shared "shader toy"
 * room. Falls back to `BroadcastChannel` for instant multi-tab sync when no
 * WebSocket `url` is configured (see `createRealtimeConnection`).
 */
export function WebGpuCollabShaderRoom(props: WebGpuCollabShaderRoomProps) {
  // Room identity is setup-time config, not meant to react to prop changes mid-session.
  const roomId = untrack(() => props.roomId) ?? "solidui-webgpu-shader-room";

  const connection = createRealtimeConnection({ channelName: `solidui-${roomId}` });
  // Derived from connection.clientId (createUniqueId()-based), not Math.random() —
  // must stay identical between the SSR pass and the client hydration pass, since
  // it ends up as a <For> key via createLiveRoom's selfId/members[0].id.
  const selfName = untrack(() => props.selfName) ?? `Guest-${connection.clientId.slice(-6)}`;
  const room = createLiveRoom(roomId, { name: selfName }, connection);
  const bus = createLiveBus(connection);

  const gpu = createWebGPU();
  const [canvasEl, setCanvasEl] = createSignal<HTMLCanvasElement>();
  const [context, setContext] = createSignal<GPUCanvasContext | null>(null);
  const [format, setFormat] = createSignal<GPUTextureFormat>("bgra8unorm");
  const initialCode = untrack(() => props.defaultFragmentCode) ?? DEFAULT_PLAYGROUND_FRAGMENT_WGSL;
  const [editorCode, setEditorCode] = createSignal(initialCode);
  const [activeCode, setActiveCode] = createSignal(initialCode);
  const [pipelineState, setPipelineState] = createSignal<PlaygroundPipelineState | null>(null);
  const [compiling, setCompiling] = createSignal(false);
  const [compileError, setCompileError] = createSignal<string | null>(null);

  createEffect(
    () => [gpu.device(), canvasEl()] as const,
    ([device, canvas]) => {
      if (!device || !canvas) return;
      const ctx = canvas.getContext("webgpu") as GPUCanvasContext | null;
      if (!ctx) return;
      const preferredFormat = navigator.gpu.getPreferredCanvasFormat();
      ctx.configure({ device, format: preferredFormat, alphaMode: "premultiplied" });
      setFormat(preferredFormat);
      setContext(ctx);
    }
  );

  const compile = async (source: string) => {
    const device = untrack(() => gpu.device());
    if (!device) return;
    setCompiling(true);
    setCompileError(null);
    try {
      setPipelineState(await compilePlaygroundPipeline(device, untrack(() => format()), source));
    } catch (err) {
      setCompileError(err instanceof Error ? err.message : String(err));
    } finally {
      setCompiling(false);
    }
  };

  createEffect(
    () => [gpu.device(), context()] as const,
    ([device, ctx]) => {
      if (!device || !ctx || untrack(() => pipelineState())) return;
      void compile(untrack(() => activeCode()));
    }
  );

  createEffect(
    () => bus.events(),
    (events) => {
      const latest = events[0];
      if (!latest || latest.channel !== "shader-code" || latest.payload === untrack(() => activeCode())) return;
      setActiveCode(latest.payload);
      setEditorCode(latest.payload);
      void compile(latest.payload);
    }
  );

  const runAndShare = () => {
    const next = editorCode();
    setActiveCode(next);
    bus.publish("shader-code", next);
    void compile(next);
  };

  createEffect(
    () => [gpu.device(), context()] as const,
    ([device, ctx]) => {
      if (!device || !ctx) return;

      const startedAt = performance.now();
      let rafId: number;
      const loop = () => {
        const state = untrack(() => pipelineState());
        if (state && state.device === device) {
          const time = (performance.now() - startedAt) / 1000;
          device.queue.writeBuffer(state.uniformBuffer, 0, new Float32Array([time]));

          const encoder = device.createCommandEncoder();
          const pass = encoder.beginRenderPass({
            colorAttachments: [
              {
                view: ctx.getCurrentTexture().createView(),
                clearValue: { r: 0, g: 0, b: 0, a: 1 },
                loadOp: "clear",
                storeOp: "store",
              },
            ],
          });
          pass.setPipeline(state.pipeline);
          pass.setBindGroup(0, state.bindGroup);
          pass.draw(6);
          pass.end();
          device.queue.submit([encoder.finish()]);
        }
        rafId = requestAnimationFrame(loop);
      };
      rafId = requestAnimationFrame(loop);
      return () => cancelAnimationFrame(rafId);
    }
  );

  return (
    <div class={_CN("flex flex-col gap-3", props.class)}>
      <div class="flex flex-wrap items-center gap-2">
        <span class="text-[11px] font-medium text-text-secondary">
          Room: <code class="font-mono text-text-primary">{roomId}</code>
        </span>
        <div class="flex -space-x-1.5">
          <For each={room.members()}>
            {(m) => (
              <span
                title={m.name}
                class="flex h-5 w-5 items-center justify-center rounded-full border border-bg-surface text-[9px] font-semibold text-white"
                style={{ "background-color": m.color }}
              >
                {m.name.slice(0, 1).toUpperCase()}
              </span>
            )}
          </For>
        </div>
        <span class="text-[11px] text-text-tertiary">{room.members().length} connected</span>
      </div>

      <div class="flex flex-col gap-3 lg:flex-row">
        <div class="overflow-hidden rounded-lg border border-border bg-bg-surface lg:w-1/2">
          <Show
            when={gpu.supported() && !gpu.error()}
            fallback={
              <div class="flex min-h-[200px] items-center justify-center p-4 text-center text-xs text-text-tertiary">
                {gpu.error()?.message ?? "WebGPU is not supported in this browser."}
              </div>
            }
          >
            <canvas
              ref={setCanvasEl}
              width={props.width ?? 420}
              height={props.height ?? 260}
              class="block h-auto w-full"
            />
          </Show>
        </div>

        <div class="flex flex-1 flex-col gap-2">
          <textarea
            value={editorCode()}
            onInput={(e) => setEditorCode(e.currentTarget.value)}
            rows={12}
            spellcheck="false"
            class="w-full flex-1 resize-none rounded-md border border-border bg-bg-surface-2 p-2 font-mono text-[11px] text-text-primary outline-none focus:border-border-strong"
          />
          <div class="flex flex-wrap items-center gap-2">
            <Button variant="primary" size="sm" loading={compiling()} onClick={runAndShare}>
              Run &amp; Share
            </Button>
            <Show when={compileError()}>
              {(msg) => <span class="text-[11px] text-danger-subtle-text">{msg()}</span>}
            </Show>
          </div>
        </div>
      </div>
    </div>
  );
}

export { createWebGPU } from "../../../reactive/createWebGPU";
export type { CreateWebGPUOptions, CreateWebGPUResult } from "../../../reactive/createWebGPU";
export {
  DEFAULT_PLAYGROUND_FRAGMENT_WGSL,
  FULLSCREEN_QUAD_VERTEX_WGSL,
  GRADIENT_TRIANGLE_WGSL,
  PARTICLE_COMPUTE_WGSL,
  PARTICLE_RENDER_WGSL,
  PLASMA_PLAYGROUND_FRAGMENT_WGSL,
  WAVE_GRID_WGSL,
} from "./shader";

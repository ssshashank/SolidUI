import { createSignal, onCleanup, onSettled, type Accessor } from "solid-js";

export interface CreateWebGPUOptions {
  powerPreference?: GPUPowerPreference;
  requiredFeatures?: GPUFeatureName[];
  requiredLimits?: Record<string, number>;
}

export interface CreateWebGPUResult {
  /** `true` once `navigator.gpu` is present — browser has the API at all. */
  supported: Accessor<boolean>;
  adapter: Accessor<GPUAdapter | null>;
  device: Accessor<GPUDevice | null>;
  loading: Accessor<boolean>;
  error: Accessor<Error | null>;
  /** Re-requests an adapter + device (e.g. after a device-lost event). */
  reload: () => void;
}

function isWebGPUSupported(): boolean {
  return typeof navigator !== "undefined" && "gpu" in navigator && Boolean(navigator.gpu);
}

/**
 * Requests a GPUAdapter + GPUDevice reactively. Solid 2.0 counterpart to
 * `createWasm()` — same loading/error/reload shape, but for the WebGPU API
 * (https://webgpu.org) instead of a `.wasm` binary. Feature-detects
 * `navigator.gpu` so pages render a fallback instead of throwing on browsers
 * that don't support it yet.
 */
export function createWebGPU(options: CreateWebGPUOptions = {}): CreateWebGPUResult {
  // Always starts `false` — identical on the SSR pass and the client's first
  // hydration render, even on browsers that do support WebGPU. `navigator.gpu`
  // only exists client-side, so evaluating it synchronously here would render
  // a <canvas> during hydration where the server rendered fallback text,
  // breaking hydration on every hard refresh. Flipped to the real value via
  // `onSettled` below, once hydration has already attached — a normal
  // reactive update from then on, not a hydration-time mismatch.
  const [supported, setSupported] = createSignal(false);
  const [adapter, setAdapter] = createSignal<GPUAdapter | null>(null);
  const [device, setDevice] = createSignal<GPUDevice | null>(null);
  const [loading, setLoading] = createSignal(false);
  const [error, setError] = createSignal<Error | null>(null);

  let activeRunId = 0;

  // `supported` and the first `loading(true)` write both happen in this one
  // synchronous call — no separate signal-then-effect hop — so readers (e.g.
  // WebGpuStage's `<Show>`) never see a frame where `supported()` flipped but
  // `loading()` hasn't caught up yet.
  const connect = () => {
    const isSupported = isWebGPUSupported();
    setSupported(isSupported);

    if (!isSupported) {
      setDevice(null);
      setAdapter(null);
      setLoading(false);
      return;
    }

    const runId = ++activeRunId;
    setLoading(true);
    setError(null);

    void (async () => {
      try {
        const gpuAdapter = await navigator.gpu.requestAdapter({
          powerPreference: options.powerPreference,
        });
        if (!gpuAdapter) throw new Error("No GPUAdapter available (navigator.gpu.requestAdapter() returned null).");
        if (runId !== activeRunId) return;
        setAdapter(gpuAdapter);

        const gpuDevice = await gpuAdapter.requestDevice({
          requiredFeatures: options.requiredFeatures,
          requiredLimits: options.requiredLimits,
        });
        if (runId !== activeRunId) return;
        setDevice(gpuDevice);

        void gpuDevice.lost.then((info) => {
          if (runId !== activeRunId) return;
          setDevice(null);
          setError(new Error(`WebGPU device was lost: ${info.message || info.reason}`));
        });
      } catch (err) {
        if (runId !== activeRunId) return;
        setAdapter(null);
        setDevice(null);
        setError(err instanceof Error ? err : new Error(String(err)));
      } finally {
        if (runId === activeRunId) setLoading(false);
      }
    })();
  };

  onSettled(connect);

  onCleanup(() => {
    device()?.destroy();
  });

  return {
    supported,
    adapter,
    device,
    loading,
    error,
    reload: connect,
  };
}

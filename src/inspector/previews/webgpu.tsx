import {
  WebGpuCollabShaderRoom,
  WebGpuGradientTriangle,
  WebGpuParticleField,
  WebGpuWaveGrid,
} from "../../components/_common/webgpu";

export function WebGpuPreview() {
  return (
    <div class="space-y-2">
      <WebGpuGradientTriangle width={480} height={270} />
      <p class="text-[11px] text-text-tertiary">
        Rotating WGSL gradient triangle rendered via native WebGPU (webgpu.org). Falls back to a
        status message on browsers without <code class="font-mono">navigator.gpu</code>.
      </p>
    </div>
  );
}

export function WebGpuParticlesPreview() {
  return (
    <div class="space-y-2">
      <WebGpuParticleField particleCount={2000} width={480} height={270} />
      <p class="text-[11px] text-text-tertiary">
        2,000 particles simulated entirely on the GPU via a compute shader, rendered directly from
        the same storage buffer.
      </p>
    </div>
  );
}

export function WebGpuWaveGridPreview() {
  return (
    <div class="space-y-2">
      <WebGpuWaveGrid divisions={24} width={480} height={270} />
      <p class="text-[11px] text-text-tertiary">
        Vertex-shader-displaced wave grid — animation lives entirely on the GPU via a time uniform.
      </p>
    </div>
  );
}

export function WebGpuCollabPreview() {
  return (
    <div class="space-y-2">
      <WebGpuCollabShaderRoom width={420} height={240} />
      <p class="text-[11px] text-text-tertiary">
        Open this page in a second tab — edits you Run &amp; Share here recompile there instantly.
      </p>
    </div>
  );
}

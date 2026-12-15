export const GRADIENT_TRIANGLE_WGSL = /* wgsl */ `
struct Uniforms {
  time: f32,
};

@group(0) @binding(0) var<uniform> uniforms: Uniforms;

struct VertexOutput {
  @builtin(position) position: vec4<f32>,
  @location(0) color: vec3<f32>,
};

@vertex
fn vs_main(@builtin(vertex_index) vertexIndex: u32) -> VertexOutput {
  var positions = array<vec2<f32>, 3>(
    vec2<f32>(0.0, 0.62),
    vec2<f32>(-0.62, -0.5),
    vec2<f32>(0.62, -0.5)
  );
  var colors = array<vec3<f32>, 3>(
    vec3<f32>(0.976, 0.616, 0.051),
    vec3<f32>(0.129, 0.827, 0.937),
    vec3<f32>(0.608, 0.333, 0.949)
  );

  let angle = uniforms.time * 0.6;
  let c = cos(angle);
  let s = sin(angle);
  let p = positions[vertexIndex];
  let rotated = vec2<f32>(p.x * c - p.y * s, p.x * s + p.y * c);

  var out: VertexOutput;
  out.position = vec4<f32>(rotated, 0.0, 1.0);
  out.color = colors[vertexIndex];
  return out;
}

@fragment
fn fs_main(in: VertexOutput) -> @location(0) vec4<f32> {
  return vec4<f32>(in.color, 1.0);
}
`;

/**
 * Fixed vertex stage for the shader playground: draws a full-viewport quad
 * (2 triangles, 6 vertices, no vertex buffer needed) and hands the fragment
 * stage a 0..1 `uv` varying. Only the fragment shader below is user-editable.
 */
export const FULLSCREEN_QUAD_VERTEX_WGSL = /* wgsl */ `
struct VSOut {
  @builtin(position) position: vec4<f32>,
  @location(0) uv: vec2<f32>,
};

@vertex
fn vs_main(@builtin(vertex_index) vertexIndex: u32) -> VSOut {
  var positions = array<vec2<f32>, 6>(
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, -1.0), vec2<f32>(-1.0, 1.0),
    vec2<f32>(-1.0, 1.0), vec2<f32>(1.0, -1.0), vec2<f32>(1.0, 1.0)
  );
  var out: VSOut;
  let p = positions[vertexIndex];
  out.position = vec4<f32>(p, 0.0, 1.0);
  out.uv = p * 0.5 + vec2<f32>(0.5, 0.5);
  return out;
}
`;

export const DEFAULT_PLAYGROUND_FRAGMENT_WGSL = /* wgsl */ `struct Uniforms {
  time: f32,
};

@group(0) @binding(0) var<uniform> uniforms: Uniforms;

@fragment
fn fs_main(@location(0) uv: vec2<f32>) -> @location(0) vec4<f32> {
  let wave = 0.5 + 0.5 * sin(uniforms.time * 2.0 + uv.x * 10.0);
  return vec4<f32>(uv.x, uv.y, wave, 1.0);
}`;

/**
 * Compute shader: advances each particle's position by its velocity every
 * frame and wraps it back on screen at the NDC edges (-1..1). Reads/writes
 * the same storage buffer the render shader below reads from.
 */
export const PARTICLE_COMPUTE_WGSL = /* wgsl */ `
struct Particle {
  pos: vec2<f32>,
  vel: vec2<f32>,
};

struct Particles {
  data: array<Particle>,
};

struct SimParams {
  dt: f32,
  time: f32,
};

@group(0) @binding(0) var<storage, read_write> particles: Particles;
@group(0) @binding(1) var<uniform> params: SimParams;

@compute @workgroup_size(64)
fn cs_main(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= arrayLength(&particles.data)) {
    return;
  }
  var p = particles.data[i];
  p.pos = p.pos + p.vel * params.dt;

  if (p.pos.x > 1.0) { p.pos.x = -1.0; }
  if (p.pos.x < -1.0) { p.pos.x = 1.0; }
  if (p.pos.y > 1.0) { p.pos.y = -1.0; }
  if (p.pos.y < -1.0) { p.pos.y = 1.0; }

  particles.data[i] = p;
}
`;

/**
 * Render shader: reads the same particle storage buffer (read-only) directly
 * from the vertex stage, indexed by `vertex_index` — no vertex buffer needed.
 * Draws each particle as a point, tinted by its current speed.
 */
export const PARTICLE_RENDER_WGSL = /* wgsl */ `
struct Particle {
  pos: vec2<f32>,
  vel: vec2<f32>,
};

struct Particles {
  data: array<Particle>,
};

@group(0) @binding(0) var<storage, read> particles: Particles;

struct VSOut {
  @builtin(position) position: vec4<f32>,
  @location(0) speed: f32,
};

@vertex
fn vs_main(@builtin(vertex_index) vertexIndex: u32) -> VSOut {
  let p = particles.data[vertexIndex];
  var out: VSOut;
  out.position = vec4<f32>(p.pos, 0.0, 1.0);
  out.speed = length(p.vel);
  return out;
}

@fragment
fn fs_main(in: VSOut) -> @location(0) vec4<f32> {
  let c = clamp(in.speed * 2.2, 0.2, 1.0);
  return vec4<f32>(0.9 * c, 0.5 + 0.3 * c, 1.0 - 0.4 * c, 1.0);
}
`;

/**
 * Vertex-displacement wave grid: a flat (x, z) line-grid vertex buffer is
 * uploaded once; the vertex shader displaces each vertex's height via two
 * offset sine waves driven by a `time` uniform, then projects z into y for a
 * simple pseudo-3D tilt. Demonstrates custom vertex buffer attributes (as
 * opposed to the fullscreen-quad / storage-buffer tricks used elsewhere).
 */
export const WAVE_GRID_WGSL = /* wgsl */ `
struct Uniforms {
  time: f32,
};

@group(0) @binding(0) var<uniform> uniforms: Uniforms;

struct VSOut {
  @builtin(position) position: vec4<f32>,
  @location(0) height: f32,
};

@vertex
fn vs_main(@location(0) xz: vec2<f32>) -> VSOut {
  let y = sin(uniforms.time * 1.4 + xz.x * 3.0) * 0.18
    + sin(uniforms.time * 0.9 + xz.y * 2.2) * 0.12;

  var out: VSOut;
  let projectedY = xz.y * 0.5 + y;
  out.position = vec4<f32>(xz.x * 0.85, projectedY * 0.85, 0.0, 1.0);
  out.height = y;
  return out;
}

@fragment
fn fs_main(in: VSOut) -> @location(0) vec4<f32> {
  let c = clamp(in.height * 3.0 + 0.5, 0.0, 1.0);
  return vec4<f32>(0.2 + 0.6 * c, 0.6 + 0.3 * c, 0.9, 1.0);
}
`;

/**
 * Multi-color animated "plasma" fragment shader: four overlapping sine waves
 * drive a hue that's phase-shifted per RGB channel, producing a continuously
 * cycling rainbow field. Used as the solo shader-playground's starting
 * template so it reads visually distinct from the realtime collab room's
 * default (DEFAULT_PLAYGROUND_FRAGMENT_WGSL).
 */
export const PLASMA_PLAYGROUND_FRAGMENT_WGSL = /* wgsl */ `struct Uniforms {
  time: f32,
};

@group(0) @binding(0) var<uniform> uniforms: Uniforms;

@fragment
fn fs_main(@location(0) uv: vec2<f32>) -> @location(0) vec4<f32> {
  let t = uniforms.time;
  let x = uv.x * 8.0;
  let y = uv.y * 8.0;
  let v = sin(x + t) + sin(y + t * 1.3) + sin((x + y) * 0.5 + t * 0.7)
    + sin(sqrt(x * x + y * y) + t * 1.7);

  let r = 0.5 + 0.5 * sin(v);
  let g = 0.5 + 0.5 * sin(v + 2.094395);
  let b = 0.5 + 0.5 * sin(v + 4.18879);
  return vec4<f32>(r, g, b, 1.0);
}`;

/** The AGUI compiler (Rust, compiled to wasm). Loads on first use: only the playground needs it. */
export interface Diagnostic {
  code: string;
  severity: "error" | "warning";
  message: string;
  pointer: string;
  hint?: Record<string, unknown>;
}
export interface Report {
  ok: boolean;
  error?: string;
  errors: number;
  warnings: number;
  registry: { id: string; version: string; hash: string };
  diagnostics: Diagnostic[];
  artifact?: unknown;
}

type Wasm = { default: (m?: unknown) => Promise<unknown>; check: (doc: string, manifest: string, strip: boolean) => string };
let loaded: Promise<Wasm> | undefined;
let manifest: Promise<string> | undefined;

async function wasm(): Promise<Wasm> {
  loaded ??= (async () => {
    const m = (await import("./web/compiler/agui_compiler_wasm.js")) as unknown as Wasm;
    await m.default();
    return m;
  })();
  return loaded;
}

/** The registry manifest solidUI serves (the same file `agui check --registry` can pin by hash). */
export function registryManifest(): Promise<string> {
  manifest ??= fetch("/agui/manifest.json").then((r) => {
    if (!r.ok) throw new Error(`manifest: HTTP ${r.status}`);
    return r.text();
  });
  return manifest;
}

export async function checkDocument(doc: string): Promise<Report> {
  const [m, mf] = await Promise.all([wasm(), registryManifest()]);
  return JSON.parse(m.check(doc, mf, true)) as Report;
}

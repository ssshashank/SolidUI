import { For, Show, createSignal } from "solid-js";
import type { JSX } from "@solidjs/web/jsx-runtime";
import { Title } from "@solidjs/meta";
import { CodeBlock } from "../../inspector/CodeBlock";
import { AguiNav } from "../../agui/AguiNav";
import { WasmAgui } from "../../agui/WasmAgui";
import counterDoc from "../../../agui/screens/counter.json?raw";
import counterArtifact from "../../agui/artifacts/counter.artifact.json";

interface Step {
  title: string;
  body: JSX.Element;
  code?: { title: string; language: string; code: string };
  /** a live result, drawn by the thing the step set up */
  demo?: () => JSX.Element;
}

const MANIFEST = "https://solid-ui-eta.vercel.app/agui/manifest.json";
/** sha256 of public/agui/manifest.json; `shasum -a 256 public/agui/manifest.json` prints it. Update it when the manifest changes. */
const MANIFEST_SHA = "52eeae17661b1b9c99bd6f8284963fe6d7225e2e889366c47f88e44b1b0190b6";

/** A function, so the JSX is built while rendering (Solid cannot build it at import time). */
const makeSteps = (): Step[] => [
  {
    title: "Build the AGUI compiler",
    body: (
      <p>
        AGUI is built from source with Rust (stable). Nothing is on npm or crates.io yet. The compiler is one binary, <code>agui</code>; it
        checks documents and writes the artifact the runtime reads.
      </p>
    ),
    code: {
      title: "Terminal",
      language: "sh",
      code: `git clone https://github.com/AGUI-labs/agui.git agui
cd agui
cargo build --release
export PATH="$PWD/target/release:$PATH"   # or: export AGUI_BIN=$PWD/target/release/agui
agui                                       # prints usage`,
    },
  },
  {
    title: "Point at the solidUI registry",
    body: (
      <p>
        The registry is a JSON manifest that lists the components an agent may use. solidUI publishes its own, so you do not write one to
        start. Pin it by hash so a changed file is refused instead of trusted.
      </p>
    ),
    code: {
      title: "Terminal",
      language: "sh",
      code: `# in this repo the manifest is a file: public/agui/manifest.json
export REGISTRY=public/agui/manifest.json

# in another app, use the published link, pinned by hash
curl -s ${MANIFEST} | shasum -a 256       # ${MANIFEST_SHA}
export REGISTRY="${MANIFEST}#sha256=${MANIFEST_SHA}"`,
    },
  },
  {
    title: "Write an AGUI document",
    body: (
      <p>
        A document is JSON: <code>state</code>, a tree of <code>nodes</code>, and <code>actions</code>. No code. In practice an AI agent
        writes it for you (step 7), but you can write one by hand to try the loop.
      </p>
    ),
    code: {
      title: "agui/screens/counter.json",
      language: "json",
      code: counterDoc.trim(),
    },
  },
  {
    title: "Check it, then build the artifact",
    body: (
      <p>
        <code>agui check</code> answers every mistake with a JSON path and a hint. When it says <code>ok</code>, <code>agui build</code>{" "}
        writes the artifact: the checked document, pinned to the registry version.
      </p>
    ),
    code: {
      title: "Terminal",
      language: "sh",
      code: `agui check agui/screens/counter.json --registry "$REGISTRY"
agui build agui/screens/counter.json --registry "$REGISTRY" --strip -o src/agui/artifacts/counter.artifact.json

# or, every file in agui/screens at once (no Node needed)
agui check --dir agui/screens --registry "$REGISTRY"
agui build --dir agui/screens --out src/agui/artifacts --registry "$REGISTRY" --strip

# the same two, as npm scripts in this repo
npm run agui:check
npm run agui:build`,
    },
  },
  {
    title: "Add the AGUI kit to your Solid app",
    body: (
      <>
        <p>This repo already has them. In your own app, copy these into <code>src/agui</code>. Nothing in solidUI itself changes.</p>
        <ul class="mt-2 list-disc pl-5">
          <li>
            <code>src/agui/web/</code>: the Rust runtime compiled to wasm (about 112 KB gzip) and its small DOM host. It is generated, so do
            not edit it.
          </li>
          <li>
            <code>src/agui/components.tsx</code>, <code>solidHost.tsx</code> and <code>WasmAgui.tsx</code>: the adapter. One small function per
            component that reads AGUI's props and draws the real solidUI component.
          </li>
        </ul>
        <p class="mt-2">
          Serve the app over http, not <code>file://</code>, so the browser can load the wasm.
        </p>
      </>
    ),
  },
  {
    title: "Render the artifact",
    body: (
      <p>
        <code>WasmAgui</code> loads the runtime the first time it is used, so pages without AGUI do not pay for it. State, lists and API calls
        are the runtime's; solidUI only draws.
      </p>
    ),
    code: {
      title: "src/routes/counter.tsx",
      language: "tsx",
      code: `import { WasmAgui } from "../agui/WasmAgui";
import artifact from "../agui/artifacts/counter.artifact.json";

export default function Counter() {
  return <WasmAgui artifact={artifact} />;
}`,
    },
    demo: () => (
      <div class="rounded-md border border-border-subtle bg-bg-surface-2 p-3">
        <p class="mb-2 font-mono text-[10px] uppercase tracking-wider text-text-tertiary">Result: this is the artifact above, running</p>
        <WasmAgui artifact={counterArtifact} />
      </div>
    ),
  },
  {
    title: "Let an AI agent write the documents",
    body: (
      <>
        <p>
          Give the agent the AGUI skill (<code>skills/agui/SKILL.md</code> in the AGUI repository, also on the AGUI website) or the MCP server. It writes a document,
          runs <code>agui check</code>, reads the errors, fixes its own document and checks again. That loop is the point.
        </p>
        <p class="mt-2">
          Keep it inside your limits with <code>AGUI_ALLOW_HOSTS=api.example.com</code> or <code>AGUI_DENY_EXTERNAL=1</code>.
        </p>
      </>
    ),
    code: {
      title: "Terminal",
      language: "sh",
      code: `# a document an agent wrote, checked against the registry
agui check agent-output.json --registry "$REGISTRY" --json`,
    },
  },
  {
    title: "Add your own component to the registry",
    body: (
      <>
        <p>Two things, and the component itself is not touched:</p>
        <ul class="mt-2 list-disc pl-5">
          <li>
            A manifest entry: <code>semantics</code> (when to use it), <code>props</code>, <code>events</code>, <code>children</code>.
          </li>
          <li>
            An adapter function in <code>components.tsx</code> that maps those props onto your component and calls <code>c.emit(...)</code> from
            its handlers.
          </li>
        </ul>
        <p class="mt-2">
          Then run <code>agui registry check manifest.json --examples examples.json</code>. Every example must compile and every component must
          be used by one.
        </p>
      </>
    ),
    code: {
      title: "src/agui/components.tsx",
      language: "tsx",
      code: `Button: (c) => (
  <Button
    variant={(c.p("variant") ?? "primary") as ButtonVariant}
    disabled={c.p("disabled") === true}
    onClick={() => c.emit("press")}
  >
    {String(c.p("label") ?? "")}
  </Button>
),`,
    },
  },
];

const SSR_CODE = `import { isServer, getHydrationWriter, takeHydrationValue } from "@solidjs/web";
import { WasmAgui } from "../agui/WasmAgui";

// \`artifact\` is the output of \`agui build\`, fetched on the server (database, agent, file).
export function ServerAguiPage(props: { artifact: object }) {
  if (isServer) getHydrationWriter()?.write("agui-artifact", props.artifact);
  const artifact = !isServer
    ? (takeHydrationValue<object>("agui-artifact")?.value ?? props.artifact)
    : props.artifact;

  // Server: renders the empty shell. Client: loads the wasm runtime and draws the screen.
  return <WasmAgui artifact={artifact} />;
}`;

const CSR_CODE = `import { createSignal, onSettled } from "solid-js";
import { WasmAgui } from "../agui/WasmAgui";

export function ClientAguiPage() {
  const [artifact, setArtifact] = createSignal<object>();

  // Fetch the artifact in the browser, or swap it when an agent sends a new one.
  onSettled(async () => {
    const res = await fetch("/screens/dashboard.artifact.json");
    setArtifact(await res.json());
  });

  return <Show when={artifact()}>{(a) => <WasmAgui artifact={a()} />}</Show>;
}`;

/** The two ways to get an AGUI screen into a page, with what each one really does today. */
function SsrCsr() {
  const [mode, setMode] = createSignal<"ssr" | "csr">("ssr");
  const tab = (m: "ssr" | "csr") =>
    `rounded-md px-2.5 py-1 text-[11px] font-medium ${mode() === m ? "bg-text-primary text-bg-surface" : "text-text-secondary hover:text-text-primary"}`;
  return (
    <section class="rounded-lg border border-border bg-bg-surface p-4">
      <div class="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle pb-3">
        <div>
          <h2 class="text-sm font-semibold text-text-primary">Using AGUI in SSR &amp; CSR</h2>
          <p class="mt-0.5 text-xs text-text-secondary">
            Hand the checked artifact to the page from the server, or load and swap it on the client.
          </p>
        </div>
        <div class="inline-flex rounded-lg border border-border bg-bg-surface-2 p-0.5">
          <button type="button" class={tab("ssr")} onClick={() => setMode("ssr")}>SSR (Hydrated)</button>
          <button type="button" class={tab("csr")} onClick={() => setMode("csr")}>CSR (Client-Side)</button>
        </div>
      </div>
      <Show when={mode() === "ssr"}>
        <div class="mt-3 flex flex-col gap-2 text-sm text-text-secondary">
          <p>
            The server fetches the artifact and writes it with <code>getHydrationWriter()</code>; the client reads it back with{" "}
            <code>takeHydrationValue()</code>, so both sides run the same document and no second request is needed.
          </p>
          <CodeBlock title="src/routes/server-agui.tsx" language="tsx" code={SSR_CODE} />
          <p class="text-xs text-text-tertiary">
            Honest limit today: the server sends the shell and the artifact, not the finished HTML. The screen appears once the wasm runtime
            loads in the browser.
          </p>
        </div>
      </Show>
      <Show when={mode() === "csr"}>
        <div class="mt-3 flex flex-col gap-2 text-sm text-text-secondary">
          <p>
            For screens an agent writes while the user is on the page, fetch the artifact in the browser and set it in a signal.{" "}
            <code>WasmAgui</code> remounts when the artifact changes.
          </p>
          <CodeBlock title="src/routes/client-agui.tsx" language="tsx" code={CSR_CODE} />
          <p class="text-xs text-text-tertiary">
            Always run <code>agui check</code> (or the compiler wasm) on a document before it becomes an artifact. Never mount raw agent output.
          </p>
        </div>
      </Show>
    </section>
  );
}

const LIMITS = [
  "The AGUI compiler and runtime are built from source. They are not on npm or crates.io yet, so you copy src/agui/web.",
  "The wasm runtime is about 112 KB gzip and loads the first time AGUI is used.",
  "No finished HTML from the server yet: the server can pass the artifact, but the screen draws in the browser once the wasm has loaded.",
  "Only the components in the registry are available to an agent. Today that is 29 of solidUI's components.",
];

export default function AguiSetup() {
  return (
    <main class="mx-auto flex max-w-3xl flex-col gap-8 p-6">
      <Title>Set up AGUI with solidUI — solidUI</Title>
      <AguiNav />
      <header class="flex flex-col gap-2">
        <p class="font-mono text-[11px] font-semibold uppercase tracking-wider text-text-tertiary">Setup</p>
        <h1 class="text-xl font-semibold text-text-primary">Set up AGUI with solidUI</h1>
        <p class="text-sm text-text-secondary">
          Eight steps from nothing to an AGUI screen drawn by solidUI components in your Solid 2.0 app. Your component library is not
          rewritten: AGUI sits on top of it as a registry (JSON) and a small adapter (code).
        </p>
      </header>

      <ol class="flex flex-col gap-4">
        <For each={makeSteps()}>
          {(s, i) => (
            <li class="rounded-lg border border-border bg-bg-surface p-4">
              <div class="flex items-start gap-3">
                <span class="mt-0.5 inline-grid size-6 shrink-0 place-items-center rounded-full border border-border bg-bg-surface-2 font-mono text-[11px] text-text-primary">
                  {i() + 1}
                </span>
                <div class="min-w-0 flex-1">
                  <h2 class="text-sm font-semibold text-text-primary">{s.title}</h2>
                  <div class="mt-1 text-sm text-text-secondary [&_code]:rounded [&_code]:bg-bg-surface-2 [&_code]:px-1 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-[12px] [&_code]:text-text-primary">
                    {s.body}
                  </div>
                  {s.code && (
                    <div class="mt-3">
                      <CodeBlock title={s.code.title} language={s.code.language} code={s.code.code} />
                    </div>
                  )}
                  {s.demo && <div class="mt-3">{s.demo()}</div>}
                </div>
              </div>
            </li>
          )}
        </For>
      </ol>

      <SsrCsr />

      <section class="flex flex-col gap-2">
        <h2 class="text-base font-semibold text-text-primary">What to know before you ship</h2>
        <ul class="list-disc pl-5 text-sm text-text-secondary">
          <For each={LIMITS}>{(l) => <li>{l}</li>}</For>
        </ul>
        <p class="text-xs text-text-tertiary">
          The AGUI website has the playground, tutorials, the agent skill and the benchmarks.
        </p>
      </section>
    </main>
  );
}

import { For } from "solid-js";

/** One box of the chart: where it sits, what it is called, and one line on what it does. */
interface Box {
  id: string;
  x: number;
  y: number;
  title: string;
  text: string;
  /** "rust": the part AGUI ships; "host": the part the host picks; "plain": the rest */
  kind: "rust" | "host" | "plain";
  w?: number;
  h?: number;
}

const W = 200;
const H = 72;
const BOXES: Box[] = [
  { id: "prompt", x: 20, y: 56, title: "1  Prompt", text: "You describe the UI in words", kind: "plain" },
  { id: "agent", x: 290, y: 56, title: "2  AI agent", text: "Reads the AGUI skill or MCP tools, writes JSON", kind: "plain" },
  { id: "json", x: 560, y: 56, title: "3  AGUI JSON", text: "State, nodes, actions. No code", kind: "plain" },
  { id: "registry", x: 290, y: 144, title: "Registry manifest", text: "Components, props, events. Pinned by sha256", kind: "host", h: 72 },
  { id: "compiler", x: 560, y: 232, title: "4  Compiler (Rust)", text: "Parse, resolve, validate, host policy", kind: "rust" },
  { id: "artifact", x: 290, y: 232, title: "5  Artifact", text: "Pinned and hashed. A flat node table", kind: "rust" },
  { id: "runtime", x: 20, y: 232, title: "6  Runtime (Rust, wasm)", text: "State, each, resources. Says what changed", kind: "rust" },
  { id: "host", x: 20, y: 396, title: "7  Host (DOM)", text: "Applies those changes to the page", kind: "plain" },
  { id: "components", x: 290, y: 396, title: "8  Components", text: "solidUI kit now. Plain DOM. Other registries later", kind: "host" },
  { id: "ui", x: 560, y: 396, title: "9  UI", text: "What the user sees and clicks", kind: "plain" },
];

/** Arrows as polylines (points), with an optional label. Dashed ones carry something back or in from the side. */
const ARROWS: { pts: string; label?: { x: number; y: number; t: string; anchor?: "start" | "middle" | "end" }; dashed?: boolean }[] = [
  { pts: "220,92 288,92" },
  { pts: "490,92 558,92" },
  { pts: "660,128 660,230" },
  { pts: "558,268 492,268" },
  { pts: "288,268 222,268" },
  { pts: "120,304 120,394" },
  { pts: "222,432 288,432" },
  { pts: "492,432 558,432" },
  // registry: what the agent may use, what the compiler checks against
  { pts: "390,144 390,130", dashed: true },
  { pts: "492,180 610,180 610,230", dashed: true },
  // errors and hints go back to the agent (up the right margin, along the top)
  { pts: "762,268 784,268 784,24 390,24 390,54", dashed: true, label: { x: 590, y: 17, t: "errors with a JSON Pointer and a hint: fix loop", anchor: "middle" } },
];

const KIND: Record<Box["kind"], string> = {
  rust: "stroke-text-primary",
  host: "stroke-text-secondary [stroke-dasharray:5_3]",
  plain: "stroke-border-strong",
};

/** The path from a prompt to a UI: who does what, and where the registry and the host come in. */
export function Flowchart() {
  return (
    <figure class="flex flex-col gap-2">
      <div class="overflow-x-auto rounded-lg border border-border bg-bg-surface">
        <svg
          viewBox="0 0 800 490"
          role="img"
          aria-label="From prompt to UI: the prompt goes to an AI agent that writes AGUI JSON, the Rust compiler checks it against the registry and sends errors back to the agent, the artifact runs on the Rust runtime, a DOM host applies the changes using the registry's components, and the UI appears."
          class="block h-auto w-full min-w-[640px]"
        >
          <defs>
            <marker id="agui-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M0,0 L10,5 L0,10 z" class="fill-text-secondary" />
            </marker>
          </defs>
          <For each={ARROWS}>
            {(a) => (
              <>
                <polyline
                  points={a.pts}
                  fill="none"
                  class="stroke-text-secondary"
                  stroke-width="1.5"
                  stroke-dasharray={a.dashed ? "5 4" : undefined}
                  marker-end="url(#agui-arrow)"
                />
                {a.label && (
                  <text x={a.label.x} y={a.label.y} text-anchor={a.label.anchor ?? "start"} class="fill-text-secondary" font-size="11">
                    {a.label.t}
                  </text>
                )}
              </>
            )}
          </For>
          <For each={BOXES}>
            {(b) => (
              <g>
                <rect x={b.x} y={b.y} width={b.w ?? W} height={b.h ?? H} rx="8" class={`fill-bg-surface-2 ${KIND[b.kind]}`} stroke-width="1.5" />
                <text x={b.x + 12} y={b.y + 24} class="fill-text-primary" font-size="13" font-weight="600">
                  {b.title}
                </text>
                <foreignObject x={b.x + 8} y={b.y + 30} width={(b.w ?? W) - 16} height={(b.h ?? H) - 32}>
                  <p class="m-0 px-1 text-[11px] leading-snug text-text-secondary">{b.text}</p>
                </foreignObject>
              </g>
            )}
          </For>
        </svg>
      </div>
      <figcaption class="flex flex-wrap gap-x-4 gap-y-1 text-xs text-text-tertiary">
        <span>
          <span class="font-semibold text-text-secondary">Solid border</span> the parts AGUI ships (compiler, artifact, runtime)
        </span>
        <span>
          <span class="font-semibold text-text-secondary">Dashed border</span> the parts the host chooses (registry, components)
        </span>
        <span>Dashed arrows: what flows in from the side, and errors going back</span>
      </figcaption>
    </figure>
  );
}

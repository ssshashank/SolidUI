import { createSignal } from "solid-js";
import {
  AIArtifact,
  AIConfirmation,
  AIContext,
  AIMessage,
  AIModelSelector,
  AIPlan,
  AISources,
  AISuggestions,
  AIThinking,
  AIToolCall,
  type AIConfirmationState,
  type AIModelOption,
} from "../../components/_common/ai";
import { notifySooner } from "../sooner";

const SAMPLE_MODELS: AIModelOption[] = [
  { id: "gemini-pro", name: "Gemini 2.5 Pro", provider: "Google", contextWindow: "1M", badge: "Reasoning" },
  { id: "gemini-flash", name: "Gemini 2.5 Flash", provider: "Google", contextWindow: "1M", badge: "Fast" },
  { id: "claude-sonnet", name: "Claude Sonnet", provider: "Anthropic", contextWindow: "200K", badge: "Coding" },
  { id: "gpt-4o", name: "GPT-4o", provider: "OpenAI", contextWindow: "128K", badge: "Multimodal" },
];

export function AIMessagePreview() {
  const [streaming, setStreaming] = createSignal(false);

  return (
    <div class="space-y-3">
      <div class="flex items-center justify-end">
        <button
          type="button"
          onClick={() => setStreaming((v) => !v)}
          class="rounded-md border border-border bg-bg-surface-2 px-2.5 py-1 text-[11px] font-medium text-text-primary hover:border-border-strong cursor-pointer"
        >
          {streaming() ? "Stop Streaming" : "Simulate Streaming"}
        </button>
      </div>

      <AIMessage
        role="user"
        timestamp="02:06"
        content="Summarize how Solid 2.0 handles async memos under <Loading>."
      />

      <AIMessage
        role="assistant"
        timestamp="02:06"
        streaming={streaming()}
        content="In Solid 2.0, createMemo() tracks reactive dependencies and suspends automatically when returning a Promise. Wrapping readers in <Loading fallback={...}> shows pending UI without manual loading booleans."
        onRegenerate={() => notifySooner("Regenerating assistant response...", "info", 1600)}
      />
    </div>
  );
}

export function AIThinkingPreview() {
  return (
    <div class="space-y-3">
      <AIThinking
        title="Analyzed 3 files"
        durationLabel="1.4s"
        defaultOpen
        steps={[
          "Checked src/reactive/createWasm.ts for WebAssembly.Memory exports",
          "Verified zero Solid 2.0 diagnostics across catalog entries",
          "Confirmed production bundle splits route chunks cleanly",
        ]}
      />
      <AIThinking title="Synthesizing response" streaming />
    </div>
  );
}

export function AIToolCallPreview() {
  return (
    <div class="space-y-3">
      <AIToolCall
        toolName="run_command"
        status="success"
        durationMs={214}
        defaultOpen
        args={{ command: "oxlint src/components/_common/ai/index.tsx" }}
        result={{ warnings: 0, errors: 0, files: 1 }}
      />
      <AIToolCall
        toolName="fetch_embeddings"
        status="running"
        args={{ model: "text-embedding-004", batchSize: 32 }}
      />
      <AIToolCall
        toolName="parse_schema"
        status="error"
        durationMs={18}
        args={{ file: "missing.json" }}
        result="ENOENT: no such file or directory"
      />
    </div>
  );
}

export function AIModelSelectorPreview() {
  const [selected, setSelected] = createSignal("gemini-pro");

  return (
    <div class="space-y-2.5">
      <AIModelSelector
        models={SAMPLE_MODELS}
        value={selected()}
        onChange={(id) => {
          setSelected(id);
          notifySooner(`Switched model to ${id}`, "info", 1500);
        }}
      />
      <p class="font-mono text-[11px] text-text-tertiary">
        Active model: <span class="text-text-primary">{selected()}</span>
      </p>
    </div>
  );
}

export function AISuggestionsPreview() {
  const [lastPrompt, setLastPrompt] = createSignal<string | null>(null);

  return (
    <div class="space-y-3">
      <AISuggestions
        items={[
          { label: "Explain Solid 2.0 signals", prompt: "Explain createSignal vs createMemo in Solid 2.0" },
          { label: "Audit Lighthouse CLS", prompt: "Check layout shift across routes" },
          { label: "Generate Wasm module", prompt: "Create a Wasm FNV-1a hash helper" },
          { label: "Review accessibility", prompt: "Check ARIA roles and keyboard navigation" },
        ]}
        onSelect={(item) => {
          setLastPrompt(item.prompt);
          notifySooner(`Selected: ${item.label}`, "info", 1500);
        }}
      />
      <p class="font-mono text-[11px] text-text-tertiary">
        Selected prompt: <span class="text-text-primary">{lastPrompt() ?? "None"}</span>
      </p>
    </div>
  );
}

export function AISourcesPreview() {
  return (
    <AISources
      defaultOpen
      sources={[
        {
          title: "Solid 2.0 Signals & Memos",
          url: "https://v2.solidjs.com",
          snippet: "Fine-grained reactive primitives with microtask batching and async <Loading> boundaries.",
        },
        {
          title: "shadcn/ui AI Elements",
          url: "https://ui.shadcn.com/docs/components",
          snippet: "Composable primitives for reasoning, plans, citations, tool calls, and artifacts.",
        },
        {
          title: "Motion for Web",
          url: "https://motion.dev/docs",
          snippet: "Hardware-accelerated spring and easing animations for interactive UI.",
        },
        {
          title: "MDN WebAssembly Guide",
          url: "https://developer.mozilla.org/en-US/docs/WebAssembly",
          snippet: "Streaming compilation and shared linear memory for CPU-intensive workloads.",
        },
      ]}
    />
  );
}

export function AIPlanPreview() {
  return (
    <AIPlan
      title="Implement AI & Wasm Suite"
      steps={[
        {
          title: "Add PWA manifest & service worker",
          description: "Pre-cache shell, fonts, and .wasm assets",
          status: "done",
        },
        {
          title: "Build createWasm() reactive hook",
          description: "Streaming instantiation + linear memory inspection",
          status: "done",
        },
        {
          title: "Add shadcn-inspired AI elements",
          description: "AISources, AIPlan, AIConfirmation, AIContext, AIArtifact",
          status: "in_progress",
        },
        {
          title: "Verify typecheck & production build",
          status: "pending",
        },
      ]}
    />
  );
}

export function AIConfirmationPreview() {
  const [state, setState] = createSignal<AIConfirmationState>("pending");

  return (
    <div class="space-y-2.5">
      <AIConfirmation
        title="Run production build & deploy?"
        description="The agent wants to execute the following shell command in your workspace."
        command="vite build && vite preview --port 4173"
        state={state()}
        onApprove={() => {
          setState("approved");
          notifySooner("Action approved", "success", 1500);
        }}
        onDeny={() => {
          setState("denied");
          notifySooner("Action denied", "error", 1500);
        }}
      />
      <div class="flex justify-end">
        <button
          type="button"
          onClick={() => setState("pending")}
          class="rounded border border-border bg-bg-surface-2 px-2 py-0.5 text-[10px] text-text-secondary hover:text-text-primary cursor-pointer"
        >
          Reset State
        </button>
      </div>
    </div>
  );
}

export function AIContextPreview() {
  return (
    <div class="space-y-3">
      <AIContext
        modelName="Gemini 2.5 Pro"
        usedTokens={42800}
        maxTokens={128000}
        inputTokens={31200}
        outputTokens={11600}
        cachedTokens={18400}
      />
      <AIContext
        modelName="High Utilization"
        usedTokens={114000}
        maxTokens={128000}
        inputTokens={98000}
        outputTokens={16000}
      />
    </div>
  );
}

export function AIArtifactPreview() {
  return (
    <AIArtifact
      title="GreetingCard.tsx"
      subtitle="Solid 2.0 component · 12 lines"
      language="tsx"
      code={`export function GreetingCard(props: { name: string }) {\n  return (\n    <div class="rounded-lg border border-border bg-bg-surface-2 p-4">\n      <h3 class="text-sm font-semibold">Hello, {props.name}</h3>\n      <p class="mt-1 text-xs text-text-secondary">Generated AI Artifact preview.</p>\n    </div>\n  );\n}`}
      preview={
        <div class="rounded-lg border border-border bg-bg-surface-2 p-4">
          <h3 class="text-sm font-semibold text-text-primary">Hello, solidUI</h3>
          <p class="mt-1 text-xs text-text-secondary">
            Live rendered preview inside the AIArtifact canvas.
          </p>
        </div>
      }
    />
  );
}

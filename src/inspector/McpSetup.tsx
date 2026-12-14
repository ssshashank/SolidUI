import { Title } from "@solidjs/meta";
import { createMemo, createSignal, For } from "solid-js";
import { motionEnter, motionPress } from "../utils/motion";
import { PackageManagerTabs, type RuntimeId } from "./PackageManagerTabs";

type McpClient = "antigravity" | "claude" | "cursor" | "vscode";

const CLIENT_META: Record<
  McpClient,
  { label: string; configPath: string; rootKey: "mcpServers" | "servers" }
> = {
  antigravity: {
    label: "Antigravity",
    configPath: "~/.gemini/antigravity/mcp_config.json",
    rootKey: "mcpServers",
  },
  claude: {
    label: "Claude Desktop",
    configPath: "~/Library/Application Support/Claude/claude_desktop_config.json",
    rootKey: "mcpServers",
  },
  cursor: {
    label: "Cursor",
    configPath: ".cursor/mcp.json",
    rootKey: "mcpServers",
  },
  vscode: {
    label: "VS Code",
    configPath: ".vscode/mcp.json",
    rootKey: "servers",
  },
};

const MCP_TOOLS = [
  {
    name: "list_components",
    args: "{ category?, query? }",
    desc: "List components from catalog.ts filtered by category or search query.",
  },
  {
    name: "get_component",
    args: "{ slug, includeSource? }",
    desc: "Get import statement, metadata, and raw source code for any component.",
  },
  {
    name: "list_skills",
    args: "{}",
    desc: "List all solidUI AI agent skills in skills/*/SKILL.md.",
  },
  {
    name: "get_skill",
    args: "{ slug }",
    desc: "Read the full SKILL.md playbook for a given skill slug.",
  },
];

export function McpSetup() {
  const [repoPath, setRepoPath] = createSignal("/Users/shekhars/Documents/Projects/solidUI");
  const [client, setClient] = createSignal<McpClient>("antigravity");
  const [runtime, setRuntime] = createSignal<RuntimeId>("bun");

  const normalizedPath = createMemo(() => repoPath().trim().replace(/\/+$/, "") || ".");

  const buildConfigJson = (rt: RuntimeId) => {
    const serverPath = `${normalizedPath()}/mcp/server.mjs`;
    const rootKey = CLIENT_META[client()].rootKey;
    const cmdMap: Record<RuntimeId, { command: string; args: string[] }> = {
      bun: { command: "bun", args: [serverPath] },
      node: { command: "node", args: [serverPath] },
      pnpm: { command: "pnpm", args: ["--dir", normalizedPath(), "mcp:node"] },
      npm: { command: "npm", args: ["--prefix", normalizedPath(), "run", "mcp:node", "--silent"] },
    };

    const payload = {
      [rootKey]: {
        solidui: cmdMap[rt],
      },
    };
    return JSON.stringify(payload, null, 2);
  };

  return (
    <div ref={motionEnter()} class="mx-auto w-full max-w-[1160px] px-4 py-6 sm:px-6 lg:px-8">
      <Title>MCP Configurator — solidUI</Title>

      <header class="mb-7 border-b border-border-subtle pb-6">
        <div class="mb-2 flex flex-wrap items-center gap-2">
          <span class="rounded-full border border-primary-subtle-border bg-primary-subtle-bg px-2 py-0.5 font-mono text-[10px] font-semibold text-primary-600 dark:text-primary-300">
            MCP · JSON-RPC 2.0
          </span>
          <span class="rounded-full border border-success-subtle-border bg-success-subtle-bg px-2 py-0.5 font-mono text-[10px] font-medium text-success-subtle-text">
            Bun · Node · pnpm · npm
          </span>
        </div>
        <h1 class="text-2xl font-semibold tracking-tight text-text-primary sm:text-[26px]">
          MCP Server Configurator
        </h1>
        <p class="mt-1.5 max-w-3xl text-sm text-text-secondary">
          Configure <code class="font-mono text-text-primary">mcp/server.mjs</code> for your AI
          assistant using Bun, Node.js, pnpm, or npm. Expose all solidUI components, source files,
          and agent skills over stdio.
        </p>
      </header>

      <div class="space-y-6">
        {/* Step 1: Client + Workspace Path */}
        <section class="grid gap-4 rounded-xl border border-border bg-bg-surface p-5 md:grid-cols-2">
          <div>
            <label class="mb-2 block text-xs font-semibold text-text-primary">
              1. Choose MCP Client
            </label>
            <div class="flex flex-wrap gap-1.5">
              <For each={["antigravity", "claude", "cursor", "vscode"] as McpClient[]}>
                {(id) => (
                  <button
                    type="button"
                    ref={motionPress()}
                    onClick={() => setClient(id)}
                    class={[
                      "rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                      client() === id
                        ? "border-primary-subtle-border bg-primary-subtle-bg text-primary-600 dark:text-primary-300"
                        : "border-border bg-bg-surface-2 text-text-secondary hover:text-text-primary",
                    ]}
                  >
                    {CLIENT_META[id].label}
                  </button>
                )}
              </For>
            </div>
            <p class="mt-2 font-mono text-[11px] text-text-tertiary">
              Config file: <span class="text-text-secondary">{CLIENT_META[client()].configPath}</span>
            </p>
          </div>

          <div>
            <label
              for="mcp-repo-path"
              class="mb-2 block text-xs font-semibold text-text-primary"
            >
              2. Workspace Absolute Path
            </label>
            <input
              id="mcp-repo-path"
              type="text"
              value={repoPath()}
              onInput={(e) => setRepoPath(e.currentTarget.value)}
              class="w-full rounded-md border border-border bg-bg-surface-2 px-3 py-1.5 font-mono text-xs text-text-primary outline-none focus:border-primary-500"
            />
            <p class="mt-2 text-[11px] text-text-tertiary">
              Updates all generated <code class="font-mono">mcpServers</code> JSON paths live.
            </p>
          </div>
        </section>

        {/* Step 2: Client JSON Config with Bun / Node / pnpm / npm Tabs */}
        <PackageManagerTabs
          title={`3. ${CLIENT_META[client()].label} Configuration`}
          defaultRuntime={runtime()}
          onRuntimeChange={setRuntime}
          items={[
            { id: "bun", label: "Bun", language: "json", code: buildConfigJson("bun") },
            { id: "node", label: "Node", language: "json", code: buildConfigJson("node") },
            { id: "pnpm", label: "pnpm", language: "json", code: buildConfigJson("pnpm") },
            { id: "npm", label: "npm", language: "json", code: buildConfigJson("npm") },
          ]}
        />

        {/* Step 3: Run & Smoke Test Commands */}
        <PackageManagerTabs
          title="4. Run Server & Stdio Smoke Test"
          defaultRuntime={runtime()}
          onRuntimeChange={setRuntime}
          items={[
            {
              id: "bun",
              label: "Bun",
              language: "bash",
              code: `# Start MCP stdio server\nbun run mcp\n\n# Smoke test initialize + list_components\nprintf '%s\\n' \\\n  '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{}}' \\\n  '{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"list_components","arguments":{"category":"AI"}}}' \\\n  | bun mcp/server.mjs`,
            },
            {
              id: "node",
              label: "Node",
              language: "bash",
              code: `# Start MCP stdio server\nnode mcp/server.mjs\n\n# Smoke test initialize + list_components\nprintf '%s\\n' \\\n  '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{}}' \\\n  '{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"list_components","arguments":{"category":"AI"}}}' \\\n  | node mcp/server.mjs`,
            },
            {
              id: "pnpm",
              label: "pnpm",
              language: "bash",
              code: `# Start MCP stdio server\npnpm mcp\n\n# Smoke test via pnpm\nprintf '%s\\n' \\\n  '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{}}' \\\n  '{"jsonrpc":"2.0","id":2,"method":"tools/list"}' \\\n  | pnpm --silent mcp:node`,
            },
            {
              id: "npm",
              label: "npm",
              language: "bash",
              code: `# Start MCP stdio server\nnpm run mcp:node\n\n# Smoke test via npm\nprintf '%s\\n' \\\n  '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{}}' \\\n  '{"jsonrpc":"2.0","id":2,"method":"tools/list"}' \\\n  | npm run mcp:node --silent`,
            },
          ]}
        />

        {/* Tools & Resources Reference */}
        <section class="rounded-xl border border-border bg-bg-surface p-5">
          <h2 class="mb-3 border-b border-border-subtle pb-2 text-sm font-semibold text-text-primary">
            Exposed MCP Tools &amp; Resources
          </h2>
          <div class="grid gap-3 sm:grid-cols-2">
            <For each={MCP_TOOLS}>
              {(tool) => (
                <div class="rounded-lg border border-border-subtle bg-bg-surface-2/60 p-3">
                  <div class="flex items-center justify-between gap-2">
                    <span class="font-mono text-xs font-semibold text-primary-500">
                      {tool.name}
                    </span>
                    <span class="font-mono text-[10px] text-text-tertiary">{tool.args}</span>
                  </div>
                  <p class="mt-1 text-xs text-text-secondary">{tool.desc}</p>
                </div>
              )}
            </For>
          </div>
          <div class="mt-4 flex flex-wrap items-center gap-2 font-mono text-[11px] text-text-tertiary">
            <span>Resources:</span>
            <span class="rounded border border-border-subtle bg-bg-surface-2 px-2 py-0.5 text-text-secondary">
              solidui://catalog
            </span>
            <span class="rounded border border-border-subtle bg-bg-surface-2 px-2 py-0.5 text-text-secondary">
              solidui://skills/&lt;slug&gt;
            </span>
          </div>
        </section>
      </div>
    </div>
  );
}

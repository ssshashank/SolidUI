---
name: solidui-mcp
description: Connect AI coding assistants to solidUI via the zero-dependency Model Context Protocol (MCP) stdio server (mcp/server.mjs). Use when configuring MCP clients, querying the component catalog, or exposing solidUI skills over JSON-RPC 2.0.
---

# solidUI Model Context Protocol (MCP) Server

## Overview

solidUI includes a zero-dependency **MCP stdio server** at `mcp/server.mjs` speaking JSON-RPC 2.0 (`protocolVersion: "2024-11-05"`). Any MCP-compatible client (Antigravity, Claude Desktop, Cursor, VS Code) can query solidUI components, source files, and skills directly.

## Running the Server

```bash
bun mcp/server.mjs
# or via package.json script:
bun run mcp

# Node.js fallback:
node mcp/server.mjs
```

### Client Configuration Paths

| Client | Config File | Runtime |
| --- | --- | --- |
| **Antigravity** | `~/.gemini/antigravity/mcp_config.json` | `bun` / `node` |
| **Cursor** | `.cursor/mcp.json` | `bun` / `node` |
| **VS Code** | `.vscode/mcp.json` | `bun` / `node` |
| **Claude Desktop** | `claude_desktop_config.json` | `bun` / `node` |

### Client Configuration Example (`mcpServers`)

```json
{
  "mcpServers": {
    "solidui": {
      "command": "bun",
      "args": ["/absolute/path/to/solidUI/mcp/server.mjs"]
    }
  }
}
```

### Interactive Configurator (`/mcp`)

Visit `/mcp` (`src/inspector/McpSetup.tsx`) to copy pre-filled configs for `bun`, `pnpm`, `npm`, and `node` with your workspace path normalized automatically.

## Available MCP Tools

| Tool | Arguments | Description |
| --- | --- | --- |
| `list_components` | `{ category?, query? }` | Lists components from `src/inspector/catalog.ts`, optionally filtered by category (`"AI"`, `"Wasm"`, etc.) or search query. |
| `get_component` | `{ slug, includeSource? }` | Returns import statement, metadata, and raw source code for a component slug (e.g. `"ai-message"`, `"wasm"`, `"button"`). |
| `list_skills` | `{}` | Lists all `skills/*/SKILL.md` agent playbooks. |
| `get_skill` | `{ slug }` | Reads the full markdown content of a `solidui-*` skill. |

## Available MCP Resources

- `solidui://catalog` (`application/json`) — Full component catalog index.
- `solidui://skills/<slug>` (`text/markdown`) — Individual `SKILL.md` playbook documents.

## Smoke Test via Stdio

```bash
printf '%s\n' \
  '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{}}' \
  '{"jsonrpc":"2.0","id":2,"method":"tools/list"}' \
  '{"jsonrpc":"2.0","id":3,"method":"tools/call","params":{"name":"list_components","arguments":{"category":"AI"}}}' \
  | bun mcp/server.mjs
```

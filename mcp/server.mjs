#!/usr/bin/env bun
/**
 * solidUI Model Context Protocol (MCP) Server — stdio JSON-RPC 2.0 (Bun & Node compatible)
 *
 * Exposes solidUI's component catalog, source files, AI agent skills,
 * and WebAssembly modules to MCP-compatible clients (Antigravity, Claude, Cursor, VS Code).
 */

import fs from "node:fs";
import path from "node:path";
import readline from "node:readline";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");
const CATALOG_PATH = path.join(ROOT_DIR, "src", "inspector", "catalog.ts");
const SKILLS_DIR = path.join(ROOT_DIR, "skills");

const SERVER_INFO = {
  name: "solidui-mcp",
  version: "1.0.0",
};

const PROTOCOL_VERSION = "2024-11-05";

function parseCatalogEntries() {
  const raw = fs.readFileSync(CATALOG_PATH, "utf8");
  const entries = [];
  const blockRegex =
    /\{\s*slug:\s*"([^"]+)",\s*name:\s*"([^"]+)",\s*category:\s*"([^"]+)",\s*summary:\s*"([^"]*)",\s*sourcePath:\s*"([^"]+)",\s*importStatement:\s*'([^']*)'|"([^"]*)"/g;

  // Simpler line-anchored block splitter for reliable extraction
  const chunks = raw.split(/\n  \{\n\s+slug:\s*"/).slice(1);
  for (const chunk of chunks) {
    const slugMatch = chunk.match(/^([^"]+)"/);
    const nameMatch = chunk.match(/\n\s+name:\s*"([^"]+)"/);
    const categoryMatch = chunk.match(/\n\s+category:\s*"([^"]+)"/);
    const summaryMatch = chunk.match(/\n\s+summary:\s*"([^"]*)"/);
    const sourceMatch = chunk.match(/\n\s+sourcePath:\s*"([^"]+)"/);
    const importMatch = chunk.match(/\n\s+importStatement:\s*(?:'([^']*)'|"([^"]*)")/);
    if (!slugMatch || !nameMatch) continue;
    entries.push({
      slug: slugMatch[1],
      name: nameMatch[1],
      category: categoryMatch?.[1] ?? "General",
      summary: summaryMatch?.[1] ?? "",
      sourcePath: sourceMatch?.[1] ?? "",
      importStatement: importMatch?.[1] ?? importMatch?.[2] ?? "",
    });
  }
  void blockRegex;
  return entries;
}

function parseSkills() {
  if (!fs.existsSync(SKILLS_DIR)) return [];
  const dirs = fs.readdirSync(SKILLS_DIR, { withFileTypes: true }).filter((d) => d.isDirectory());
  const skills = [];
  for (const dir of dirs) {
    const file = path.join(SKILLS_DIR, dir.name, "SKILL.md");
    if (!fs.existsSync(file)) continue;
    const raw = fs.readFileSync(file, "utf8");
    const fm = raw.match(/^---\r?\n([\s\S]*?)\r?\n---/);
    const name = fm?.[1].match(/^name:\s*(.+)$/m)?.[1]?.trim() ?? dir.name;
    const description = fm?.[1].match(/^description:\s*(.+)$/m)?.[1]?.trim() ?? "";
    skills.push({
      slug: dir.name,
      name,
      description,
      path: `skills/${dir.name}/SKILL.md`,
    });
  }
  return skills.sort((a, b) => a.slug.localeCompare(b.slug));
}

const TOOLS = [
  {
    name: "list_components",
    description:
      "List solidUI components from the catalog, optionally filtered by category or search query.",
    inputSchema: {
      type: "object",
      properties: {
        category: {
          type: "string",
          description:
            'Optional category filter (e.g. "AI", "Wasm", "Inputs & Controls", "Layout & Surfaces").',
        },
        query: {
          type: "string",
          description: "Optional case-insensitive substring filter on name, slug, or summary.",
        },
      },
    },
  },
  {
    name: "get_component",
    description:
      "Get import statement, metadata, and source code for a solidUI component by slug.",
    inputSchema: {
      type: "object",
      properties: {
        slug: {
          type: "string",
          description: 'Component slug (e.g. "button", "ai-message", "wasm", "date-picker").',
        },
        includeSource: {
          type: "boolean",
          description: "Include the component source file contents when available (default true).",
        },
      },
      required: ["slug"],
    },
  },
  {
    name: "list_skills",
    description: "List all solidUI AI agent skills in skills/*/SKILL.md.",
    inputSchema: {
      type: "object",
      properties: {},
    },
  },
  {
    name: "get_skill",
    description: "Read the full SKILL.md playbook for a given solidUI skill slug.",
    inputSchema: {
      type: "object",
      properties: {
        slug: {
          type: "string",
          description: 'Skill directory name (e.g. "solidui-components", "solidui-pwa", "solidui-wasm", "solidui-mcp").',
        },
      },
      required: ["slug"],
    },
  },
];

function handleToolCall(name, args = {}) {
  if (name === "list_components") {
    let items = parseCatalogEntries();
    if (args.category) {
      const cat = String(args.category).toLowerCase();
      items = items.filter((item) => item.category.toLowerCase() === cat);
    }
    if (args.query) {
      const q = String(args.query).toLowerCase();
      items = items.filter(
        (item) =>
          item.slug.toLowerCase().includes(q) ||
          item.name.toLowerCase().includes(q) ||
          item.summary.toLowerCase().includes(q)
      );
    }
    return {
      content: [{ type: "text", text: JSON.stringify({ count: items.length, components: items }, null, 2) }],
    };
  }

  if (name === "get_component") {
    const slug = String(args.slug ?? "");
    const entry = parseCatalogEntries().find((item) => item.slug === slug);
    if (!entry) {
      return {
        isError: true,
        content: [{ type: "text", text: `Component "${slug}" not found in catalog.` }],
      };
    }
    const includeSource = args.includeSource !== false;
    let sourceCode = null;
    if (includeSource && entry.sourcePath) {
      const abs = path.resolve(ROOT_DIR, entry.sourcePath);
      if (abs.startsWith(ROOT_DIR) && fs.existsSync(abs) && fs.statSync(abs).isFile()) {
        sourceCode = fs.readFileSync(abs, "utf8");
      }
    }
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify({ ...entry, sourceCode }, null, 2),
        },
      ],
    };
  }

  if (name === "list_skills") {
    const skills = parseSkills();
    return {
      content: [{ type: "text", text: JSON.stringify({ count: skills.length, skills }, null, 2) }],
    };
  }

  if (name === "get_skill") {
    const slug = String(args.slug ?? "").replace(/[^a-z0-9-_]/gi, "");
    const skillPath = path.join(SKILLS_DIR, slug, "SKILL.md");
    if (!fs.existsSync(skillPath)) {
      return {
        isError: true,
        content: [{ type: "text", text: `Skill "${slug}" not found.` }],
      };
    }
    return {
      content: [{ type: "text", text: fs.readFileSync(skillPath, "utf8") }],
    };
  }

  throw { code: -32601, message: `Unknown tool: ${name}` };
}

function listResources() {
  const skillResources = parseSkills().map((s) => ({
    uri: `solidui://skills/${s.slug}`,
    name: s.name,
    description: s.description,
    mimeType: "text/markdown",
  }));

  return [
    {
      uri: "solidui://catalog",
      name: "solidUI Component Catalog",
      description: "JSON index of all solidUI components, categories, and import paths.",
      mimeType: "application/json",
    },
    ...skillResources,
  ];
}

function readResource(uri) {
  if (uri === "solidui://catalog") {
    return {
      contents: [
        {
          uri,
          mimeType: "application/json",
          text: JSON.stringify(parseCatalogEntries(), null, 2),
        },
      ],
    };
  }
  if (uri.startsWith("solidui://skills/")) {
    const slug = uri.slice("solidui://skills/".length).replace(/[^a-z0-9-_]/gi, "");
    const skillPath = path.join(SKILLS_DIR, slug, "SKILL.md");
    if (!fs.existsSync(skillPath)) {
      throw { code: -32002, message: `Resource not found: ${uri}` };
    }
    return {
      contents: [
        {
          uri,
          mimeType: "text/markdown",
          text: fs.readFileSync(skillPath, "utf8"),
        },
      ],
    };
  }
  throw { code: -32002, message: `Resource not found: ${uri}` };
}

function send(msg) {
  process.stdout.write(`${JSON.stringify(msg)}\n`);
}

function handleRequest(req) {
  const { id, method, params } = req;
  try {
    if (method === "initialize") {
      send({
        jsonrpc: "2.0",
        id,
        result: {
          protocolVersion: PROTOCOL_VERSION,
          capabilities: {
            tools: {},
            resources: {},
          },
          serverInfo: SERVER_INFO,
        },
      });
      return;
    }

    if (method === "notifications/initialized" || method === "notifications/cancelled") {
      return;
    }

    if (method === "ping") {
      send({ jsonrpc: "2.0", id, result: {} });
      return;
    }

    if (method === "tools/list") {
      send({ jsonrpc: "2.0", id, result: { tools: TOOLS } });
      return;
    }

    if (method === "tools/call") {
      const result = handleToolCall(params?.name, params?.arguments);
      send({ jsonrpc: "2.0", id, result });
      return;
    }

    if (method === "resources/list") {
      send({ jsonrpc: "2.0", id, result: { resources: listResources() } });
      return;
    }

    if (method === "resources/read") {
      const result = readResource(params?.uri ?? "");
      send({ jsonrpc: "2.0", id, result });
      return;
    }

    if (id !== undefined) {
      send({
        jsonrpc: "2.0",
        id,
        error: { code: -32601, message: `Method not found: ${method}` },
      });
    }
  } catch (err) {
    if (id !== undefined) {
      send({
        jsonrpc: "2.0",
        id,
        error: {
          code: err?.code ?? -32603,
          message: err?.message ?? String(err),
        },
      });
    }
  }
}

const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
rl.on("line", (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;
  try {
    const parsed = JSON.parse(trimmed);
    handleRequest(parsed);
  } catch {
    send({
      jsonrpc: "2.0",
      id: null,
      error: { code: -32700, message: "Parse error" },
    });
  }
});

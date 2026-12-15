---
title: Getting Started with solidUI
description: Install, run, and build solidUI with Bun, Node, pnpm, or npm and Solid 2.0.
category: Fundamentals
order: 1
---

# Getting Started with solidUI

solidUI is a **Solid 2.0 + Tailwind CSS v4 + Motion** component library with an interactive Component Inspector, Motion Playground, Speed Lab, WebAssembly runtime, AI Elements, PWA offline support, and an MCP stdio server.

## Quick Commands

- Start dev server: `bun dev` (or `pnpm dev` / `npm run dev`)
- Run linter & typecheck: `bun run lint && ./node_modules/.bin/tsc --noEmit`
- Build with multi-route SSG: `bun run build:ssg`
- Start MCP server: `bun run mcp`

## Architecture

- `src/components/_common/` — Reusable Solid 2.0 UI primitives (`Button`, `Input`, `DatePicker`, `BottomSheet`, `Draggable`, `Canvas`, `JsonTreeRenderer`, `AI`, `Wasm`, etc.)
- `src/reactive/` — Fine-grained Solid 2.0 hooks (`createTheme`, `createWasm`, `createRealtime`, `usePWA`, `createClipboard`, `createTableStore`)
- `content/guides/` — Static Markdown content collection prerendered via SSG
- `skills/` — Structured `SKILL.md` playbooks for AI coding agents

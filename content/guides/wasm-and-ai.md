---
title: WebAssembly & AI Elements
description: Zero-dependency Wasm modules via createWasm() and shadcn-inspired AI UI primitives.
category: Capabilities
order: 4
---

# WebAssembly & AI Elements

solidUI ships native WebAssembly support and a complete suite of AI interface components under dedicated sidebar sections.

## WebAssembly (`src/reactive/createWasm.ts`)

- `createWasm(source, { imports })` handles `WebAssembly.instantiateStreaming` with `ArrayBuffer` fallback, plus reactive `instance`, `exports`, `memory`, `loading`, and `error` signals.
- Prebuilt components: `WasmRunner`, `WasmPrimeBenchmark`, `WasmHasher`, `WasmMemoryInspector`, and `WasmHostBridge`.

## AI Elements (`src/components/_common/ai/`)

- **Messaging & Reasoning**: `AIMessage`, `AIThinking`, `AIToolCall`, `PromptInput`
- **Agentic Workflows**: `AIPlan`, `AIConfirmation`, `AIContext`, `AIArtifact`
- **Grounding & Selection**: `AISources`, `InlineCitation`, `AIModelSelector`, `AISuggestions`

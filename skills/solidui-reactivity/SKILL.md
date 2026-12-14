---
name: solidui-reactivity
description: Use solidUI's reactive hooks, utilities, and testing conventions in Solid 2.0 — createClipboard, createSooner, createFloatingPopper, createOutsideClick, createTableStore, createTheme, _CN, and Vitest + @solidjs/diagnostics verification. Use when wiring state, copy feedback, floating positioning, tables, or writing tests in solidUI.
---

# solidUI Reactive Hooks, Utilities & Testing

## Reactive Hooks (`src/reactive/`)

| Hook / Utility | Purpose |
| --- | --- |
| `useTheme()` (`createTheme.ts`) | Singleton theme controller: `theme()`, `toggleTheme()`, `setTheme()`, `preset()`, `setPreset()` |
| `createClipboard(timeoutMs)` (`createClipboard.ts`) | Copies text (`copy(text, onSuccess?, toastMsg?)`), tracks `copied()` state, and fires a Sooner toast |
| `createFloatingPopper(anchor, floating, placement, offset)` | Positions Portaled floating elements (`top`, `bottom`, `bottom-start`, `bottom-end`, `left`, `right`) with viewport collision handling; returns cleanup fn |
| `createOutsideClick(refs, onOutside)` | Dismisses overlays on outside `pointerdown` |
| `createTableStore(...)` (`createTable.ts`) | Sorting, row selection, search filtering, and pagination state for `<Table>` |
| `createBreadcrumb(options)` | Route-aware breadcrumb items from `@solidjs/router` |
| `createMediaQuery(query)` | Reactive `matchMedia` boolean accessor |
| `createPagination(...)` | Page count, clamping, and range helpers |
| `createSyncSignal(initial)` / `createLocalId()` | Immediate-read signal helper & unique ID generator |
| `createDebounced(source, delayMs)` | Debounced accessor that settles `delayMs` after `source()` stops changing |
| `createLocalStorage(key, initial)` | SSR-safe persisted signal synchronized with `window.localStorage` |
| `createIdle(timeoutMs)` | Reactive idle/active detector across pointer, keyboard, and scroll events |
| `createInView(ref, options)` | `IntersectionObserver` visibility accessor for scroll-triggered UI |
| `createKeyCombo(combo, handler)` | Global keyboard shortcut listener (e.g. `"mod+k"`, `"shift+/"`) |
| `createOTPCountdown(seconds)` | Resend OTP timer with `remaining()`, `running()`, `start()`, `reset()` |
| `createInitial(name)` / `createBGColorGenerator(text)` | Deterministic 2-letter initials + accessible contrast-matched color pairs |

## Solid 2.0 Rules & Examples

```tsx
import { createEffect, createMemo, createSignal, onSettled } from "solid-js";
import { createDebounced } from "../reactive/createDebounced";
import { createLocalStorage } from "../reactive/createLocalStorage";

export function SearchPanel() {
  const [query, setQuery] = createLocalStorage("solidui-search", "");
  const debounced = createDebounced(query, 250);
  const normalized = createMemo(() => debounced().trim().toLowerCase());

  // Two-argument createEffect: compute (tracks) -> apply (side effect)
  createEffect(
    () => normalized(),
    (q) => {
      if (q) console.debug("Searching:", q);
    }
  );

  onSettled(() => {
    // Runs after mount/hydration; return cleanup if subscribing
  });

  return <input value={query()} onInput={(e) => setQuery(e.currentTarget.value)} />;
}
```

## Utilities (`src/utils/`)

- **`_CN(...inputs)`** (`src/utils/cn.ts`): `clsx` + `tailwind-merge` class combiner used across all components.
- **`tokenizeCode(code, lang)`** (`src/utils/highlight.ts`): PrismJS tokenizer styled by `.code-preview-prism` theme variables.

## Solid 2.0 Diagnostics & Testing Checklist

Every new component in `src/components/_common/<name>/` should ship with `<name>/index.test.tsx` and be registered in `src/inspector/catalog.ts` + `src/inspector/previews/`.

1. **Always `flush()` after state changes or DOM events in Vitest** before asserting (`Reads lag writes` in Solid 2.0).
2. **Capture Solid 2.0 diagnostics** in tests (either via `captureArtifact` + `expectNoDiagnostics` from `@solidjs/diagnostics`, or spying on `console.warn`/`console.error` for `[STRICT_`, `[REACTIVE_`, `[EFFECT_`):
   - `STRICT_READ_UNTRACKED`: move reactive reads into JSX, `createMemo`, or `createEffect`'s compute fn. Never silence with `untrack`.
   - `REACTIVE_WRITE_IN_OWNED_SCOPE`: move signal writes out of component bodies into `onSettled`, event handlers, or actions.
   - `HOT_SCOPE_TIME`: keep `createMemo` and `onSettled` compute light; avoid unnecessary signal churn.
3. **Verify before finishing**:
   ```bash
   ./node_modules/.bin/tsc --noEmit
   ./node_modules/.bin/oxlint src
   ./node_modules/.bin/vite build
   ./node_modules/.bin/vitest run --reporter=verbose
   ```

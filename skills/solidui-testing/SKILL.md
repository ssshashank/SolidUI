---
name: solidui-testing
description: Write and run Vitest + Solid 2.0 diagnostic tests for solidUI components, portals, keyboard interactions, and themes. Use when creating a new component test, debugging STRICT_READ_UNTRACKED / REACTIVE_WRITE_IN_OWNED_SCOPE / HOT_SCOPE_TIME diagnostics, or verifying a build before handoff.
---

# Testing solidUI Components & Themes

## Operating Posture

Every component in `src/components/_common/<name>/` must ship with an `index.test.tsx` suite that verifies real DOM behavior, Portals, keyboard accessibility, and **zero Solid 2.0 reactivity diagnostics** in dev mode.

## Hard Rules

1. **Always call `flush()` after state writes or DOM events** before asserting (`Reads lag writes` in Solid 2.0).
2. **Always assert zero Solid 2.0 diagnostics** (`[STRICT_`, `[REACTIVE_`, `[EFFECT_`) via `captureArtifact` + `expectNoDiagnostics` or `console.warn`/`console.error` spies.
3. **Always clean up `dispose()` and `host.remove()` inside `finally {}`** so Portaled nodes (`document.body`) and document listeners never leak into other test files.
4. **Never silence `STRICT_READ_UNTRACKED` with `untrack` to paper over a lazy mistake.** Fix the read location (move into JSX, `createMemo`, or `createEffect` compute) *when the value should actually be reactive*. The one legitimate exception: a genuinely intentional one-time snapshot that must NOT re-track — e.g. reading the current signal value inside a `requestAnimationFrame` loop body (which re-runs every frame regardless of reactivity, not in response to signal changes) or inside an `async` function's arguments at call time. There, `untrack()` is the correct, explicit way to say "I know this won't update, that's the point" — see `src/components/_common/webgpu/index.tsx`'s per-frame render loops for the pattern. The test for which case you're in: would wrapping the read in a `createMemo` change behavior? If yes, it was a real bug — fix the location. If the memo would just recompute to the same thing every frame for no reason, it's the untrack() case.
5. **Run bounded workers if `HOT_SCOPE_TIME` spikes under CPU saturation**: `./node_modules/.bin/vitest run --maxWorkers=4 --reporter=verbose`.

## Standard Component Test Template

```tsx
import { describe, expect, it, vi } from "vitest";
import { createSignal, flush } from "solid-js";
import { render } from "@solidjs/web";
import { MyComponent } from "./index";

describe("<MyComponent />", () => {
  it("handles interaction without Solid 2.0 diagnostics", () => {
    const host = document.createElement("div");
    document.body.appendChild(host);

    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const errSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    const [open, setOpen] = createSignal(false);

    const dispose = render(
      () => <MyComponent open={open()} onOpenChange={setOpen} />,
      host
    );

    try {
      flush();
      // Trigger interaction & flush
      const btn = host.querySelector("button") as HTMLButtonElement;
      btn.click();
      flush();

      expect(open()).toBe(true);

      const solidDiagnostics = [...warnSpy.mock.calls, ...errSpy.mock.calls]
        .flat()
        .map(String)
        .filter(
          (msg) =>
            msg.includes("[STRICT_") ||
            msg.includes("[REACTIVE_") ||
            msg.includes("[EFFECT_")
        );
      expect(solidDiagnostics).toEqual([]);
    } finally {
      dispose();
      host.remove();
      warnSpy.mockRestore();
      errSpy.mockRestore();
    }
  });
});
```

## Testing Portals, Themes & Keyboard Events

| Scenario | Pattern |
| --- | --- |
| **Portals** (`Modal`, `Drawer`, `ContextMenu`, `Popover`, `InlineCitation`) | Query `document.body.querySelector('[role="dialog"]')` or `[role="menu"]`, not `host.querySelector(...)` |
| **Escape / Arrow keys** | Dispatch `new KeyboardEvent("keydown", { key: "Escape", bubbles: true })` on `document` or the focused trigger |
| **Theme & Presets** (`useTheme`) | Assert `document.documentElement.getAttribute("data-theme")`, `data-preset`, and `localStorage.getItem("solidui-theme*")` |
| **Animated Exit Timers** | Assert `data-state="closed"` immediately after close, or advance fake timers (`vi.useFakeTimers()`) before checking DOM unmount |

## Full Verification Pipeline

Run all four checks after your final edit:

```bash
./node_modules/.bin/tsc --noEmit
./node_modules/.bin/oxlint src
./node_modules/.bin/vite build
./node_modules/.bin/vitest run --maxWorkers=4 --reporter=verbose
```

## Testing Async Signals, Timers & SSG Routes

- **Debounced / Timer-driven hooks** (`createDebounced`, `createOTPCountdown`, `createIdle`): use `vi.useFakeTimers()` + `vi.advanceTimersByTime(...)` followed by `flush()`.
- **LocalStorage & Theme persistence**: clear `window.localStorage.clear()` in `beforeEach` so tests stay isolated.
- **SSG Route Smoke Check**: run `bun run build:ssg` after adding routes to confirm SSR serialization succeeds with HTTP 200 across all prerendered pages.

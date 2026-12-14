---
name: solidui-motion
description: Add and maintain micro-interactions and animations in solidUI using src/utils/motion.ts (Motion One / motion.dev), CSS easing tokens, and reduced-motion rules. Use when adding press/hover/entrance/exit animations, slide-over drawers, or animated expand/shrink lists in solidUI.
---

# solidUI Motion & Micro-interactions

## Operating Posture

Motion in solidUI serves **feedback**, **spatial continuity**, and **state legibility**—never decoration. Every animation uses centralized easing tokens (`--ease-out`, `--ease-in-out`, `--ease-drawer`), animates compositor-only properties (`transform`, `opacity`) by default, and respects `prefers-reduced-motion`.

## Hard Rules

1. **Always check `prefers-reduced-motion`** (`isReducedMotion()` in `src/utils/motion.ts` and `@media (prefers-reduced-motion: reduce)` in `src/styles/components.css`).
2. **Never `scale(0)`.** Pop entrances start from `scale(0.8–0.95)` + `opacity: 0`.
3. **Never `transition: all`.** Always list explicit properties (e.g., `transition-[background-color,color,border-color]`).
4. **Always clean up `animate()` / `press()` / `hover()` listeners.** Return cleanup functions from `onSettled` or `createEffect`.
5. **CSS transitions for simple toggles; `animate()` from `"motion"` for interruptible enter/exit slides and height expand/shrink.**

## Motion Primitives (`src/utils/motion.ts`)

| Helper | Type | Behavior | Where Used |
| --- | --- | --- | --- |
| `attachMotionPress(el, isEnabled?)` | Lifecycle fn | Scales `0.94` on press, springs back to `1` (with `[0.95, 1]` tap pulse for quick clicks) | `Button`, `DrawerTrigger`, `ContextMenuItem`, `FileTree` rows, `PromptInputButton` |
| `motionPress(isEnabled?)` | Ref directive | Wraps `attachMotionPress` in `onSettled` | Inline `<button ref={motionPress()}>` |
| `motionPop()` | Ref directive | Spring pop (`opacity: [0, 1]`, `scale: [0.8, 1]`) on mount | `MultiSelect` chips, `PromptInputAttachment`, check icons |
| `motionEnter()` | Ref directive | Subtle upward fade (`opacity: [0, 1]`, `y: [6, 0]`) on mount | Newly mounted cards/panels |
| `motionNavItem()` | Ref directive | Subtle horizontal hover nudge (`x: 2`) on pointer-fine devices | `DocsSidebar` links |

## Centralized Timing & Easing Tokens (`src/styles/theme.css`)

```css
--ease-out: cubic-bezier(0.23, 1, 0.32, 1);
--ease-in-out: cubic-bezier(0.77, 0, 0.175, 1);
--ease-drawer: cubic-bezier(0.32, 0.72, 0, 1);

--transition-fast: 120ms var(--ease-out);
--transition-base: 180ms var(--ease-out);
--transition-slow: 250ms var(--ease-out);
```

## Proven Component Animation Patterns

### 1. Interruptible Enter/Exit Overlay (e.g. `Drawer`)
Use `createEffect(() => [mounted(), ctx.isOpen(), ...] as const, ...)` with `animate()` from `"motion"`:
- Track `hasMounted` with a plain boolean (avoid reading `mounted()` untracked inside `apply`).
- On open: `setMounted(true)` immediately, then `animate()` slides from `±100%` to `0%` using `EASE_DRAWER` (`0.32s`).
- On close: `animate()` slides back to `±100%` (`0.26s`), then `setTimeout` unmounts the `<Portal>` (canceled if re-opened mid-exit).

### 2. Expand / Shrink Container (e.g. `FileTree`)
- On expand: measure `el.scrollHeight`, `animate(el, { height: [0, targetHeight], opacity: [0, 1], y: [-4, 0] }, { duration: 0.24, ease: EASE_OUT })`, then restore `el.style.height = "auto"` when `.finished` resolves so nested children can expand freely.
- On shrink: `animate(el, { height: [startHeight, 0], opacity: [1, 0], y: [0, -4] }, { duration: 0.2, ease: EASE_SHRINK })`, then unmount after exit duration.

### 3. Portaled Floating Menus (`Dropdown`, `Popover`, `ContextMenu`, `InlineCitation`)
- Mount `<Portal mount={document.body}>`, toggle `visible` on `requestAnimationFrame`, transition `opacity` + `transform` (`scale(0.95)` → `scale(1)`) over `150–180ms`.
- Mark animated overlays with `data-animated` so `styles/components.css` reduced-motion rules apply automatically.

## Testing Motion in Vitest

Keep `onSettled` callbacks lightweight (`attachMotionPress` only attaches listeners without heavy synchronous layout reads) so `@solidjs/diagnostics` stays well under its `8ms` `HOT_SCOPE_TIME` budget.

## View Transition API & Page Transitions (`/motion`)

solidUI supports native `document.startViewTransition()` paired with Solid 2.0 `flush()` so the browser captures the updated DOM snapshot synchronously:

```tsx
import { flush } from "solid-js";

function navigateWithTransition(applyUpdate: () => void) {
  const run = () => {
    applyUpdate();
    flush();
  };
  if ("startViewTransition" in document) {
    document.startViewTransition(run);
  } else {
    run();
  }
}
```

- Use `style={{ "view-transition-name": "vt-page" }}` for page-level cross-fade/slide transitions (`src/App.css` defines `::view-transition-old(vt-page)` and `::view-transition-new(vt-page)` with `prefers-reduced-motion` guards).
- Use unique `view-transition-name` values (`vt-card-${id}`) for shared-element morphing between grid cards and detail panels.

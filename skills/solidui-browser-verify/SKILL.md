---
name: solidui-browser-verify
description: Verify solidUI pages and components in a real browser — hard-refresh SSR hydration checks, multi-viewport pixel-perfect layout audits (375px/768px/1280px+), light/dark and preset contrast checks, zero console/Solid diagnostics, and keyboard accessibility. Use before finishing any UI, route, or hydration fix.
---

# solidUI Browser & Visual Verification

Unit tests (`vitest`) run in jsdom and **cannot** catch SSR hydration mismatches on hard refresh, sub-pixel layout overflow, clipped portals, or light/dark preset contrast bugs. Run this verification loop whenever you build or modify UI, routes, or browser-capability primitives.

## Hard Rules

1. **Test a hard refresh, not only SPA navigation.** Client-side route transitions skip SSR reconciliation; only a full page reload (`location.reload()` / direct URL load) catches hydration mismatches.
2. **Verify zero console errors and zero Solid 2.0 diagnostics.** Any `[STRICT_`, `[REACTIVE_`, `[EFFECT_`, or hydration mismatch warning is a failure.
3. **Check at least 3 viewports (`375px`, `768px`, `1280px+`)** with zero horizontal page overflow (`document.documentElement.scrollWidth <= window.innerWidth`).
4. **Check both `light` and `dark` modes** (and at least `warm` + `ink` presets) for surface stepping, hairline borders, and readable contrast.

## 5-Step Verification Protocol

### Step 1: Hard Refresh & Hydration Check
1. Open the target route directly (or trigger a full browser reload).
2. Inspect console logs:
   - `0` uncaught errors
   - `0` hydration mismatch warnings
   - `0` Solid 2.0 diagnostics (`[STRICT_READ_UNTRACKED]`, `[REACTIVE_WRITE_IN_OWNED_SCOPE]`, `[HOT_SCOPE_TIME]`)
3. If the page uses browser capability checks (`navigator.gpu`, `navigator.serviceWorker`, `localStorage`, `matchMedia`), confirm the SSR-safe default renders first and updates cleanly after `onSettled` without DOM reconciliation errors (see `../solidui-hydration/SKILL.md`).

### Step 2: Pixel-Perfect & Layout Geometry Audit
Inspect the rendered DOM and computed layout:
- [ ] **No horizontal overflow**: `document.documentElement.scrollWidth <= window.innerWidth` at `375px`, `768px`, and `1280px`.
- [ ] **No clipped or wrapped pills**: Status badges (`rounded-full`) stay single-line (`whitespace-nowrap`), never wrapping into tall ovals.
- [ ] **No squished icons or overflowing text**: Icons stay square (`shrink-0`), long labels truncate cleanly (`min-w-0 truncate` / `line-clamp-2`).
- [ ] **No double borders or orphan shadows**: Cards use `border-border` / `border-border-subtle` with flat surface stepping (`bg-bg-base` → `bg-bg-surface` → `bg-bg-surface-2`).
- [ ] **CLS = 0**: Images and async sections reserve space via `aspectRatio` or `<Skeleton>` fallbacks before data loads.

### Step 3: Theme & Preset Matrix Check
1. Toggle Dark ↔ Light mode via the theme switcher (or `localStorage("solidui-theme")`).
2. Switch preset (at minimum `warm` and `ink` or `slate`):
   - [ ] Text hierarchy (`text-text-primary`, `text-text-secondary`, `text-text-tertiary`) remains legible.
   - [ ] Interactive states (`hover`, `focus-visible`, `active`, `disabled`) are clearly distinguishable.
   - [ ] Code blocks and syntax highlighting remain readable.

### Step 4: Interactive, Portal & Keyboard Check
1. Open every overlay (`Modal`, `Drawer`, `Dropdown`, `Popover`, `ContextMenu`, `Select`):
   - [ ] Renders in `<Portal mount={document.body}>` (never clipped by `overflow-hidden` parents).
   - [ ] Clamped within viewport bounds (`>= 8px` margin on `375px` mobile).
   - [ ] `Escape` closes the overlay and restores focus to the trigger.
2. Keyboard-only pass: `Tab` / `Shift+Tab` order matches visual order; visible focus rings are intact; `ArrowUp`/`ArrowDown` work in menus.

### Step 5: Quick Console Audit Snippet

Run in browser DevTools (or Playwright/headless evaluation) to catch common layout & hydration issues fast:

```js
({
  overflowPx: document.documentElement.scrollWidth - window.innerWidth,
  theme: document.documentElement.dataset.theme,
  preset: document.documentElement.dataset.preset,
  unlabeledIconButtons: [...document.querySelectorAll("button")].filter(
    (b) => !b.textContent?.trim() && !b.getAttribute("aria-label") && !b.getAttribute("title")
  ).length,
})
```

Expected: `overflowPx === 0`, `unlabeledIconButtons === 0`.

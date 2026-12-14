---
name: solidui-responsive
description: Build responsive, touch-friendly layouts and components in solidUI — mobile-first breakpoints, adaptive sidebars/drawers, pointer-fine hover gating, touch long-press, and overflow-safe tables/code blocks. Use when making pages or components work cleanly across mobile, tablet, and desktop viewports.
---

# solidUI Responsiveness & Touch Ergonomics

## Operating Posture

Every screen and component in solidUI must work seamlessly from `375px` mobile viewports up to `1440px+` widescreens—without horizontal page overflow, trapped overlays, or hover-only interactions.

## Hard Rules

1. **Mobile-first Tailwind breakpoints + `createMediaQuery`.** Default classes target mobile; layer `sm:`, `md:`, `lg:` for wider layouts, or use `createMediaQuery("(min-width: 768px)")` when JS behavior differs (`Sidebar`).
2. **Never lock containers to fixed desktop heights/widths on mobile.** Use `w-full max-w-[...]` and `min-w-0 flex-1` on flex children so long labels/code truncate instead of overflowing.
3. **Gate hover-only micro-interactions to fine pointers.** Use `@media (hover: hover) and (pointer: fine)` (as in `motionNavItem()`) so touch devices never get stuck hover states.
4. **Provide touch equivalents for pointer-only triggers.** `ContextMenuTrigger` pairs desktop `contextmenu` right-click with a `500ms` touch `pointerdown` long-press.
5. **Make wide data horizontally scrollable inside its own container.** Wrap `<Table>` and `<CodeBlock>` in `overflow-x-auto` so the page itself never scrolls horizontally.

## Adaptive Layout Patterns in solidUI

| Pattern | Mobile (`< 768px`) | Desktop (`>= 768px`) |
| --- | --- | --- |
| **App Shell (`DocsSidebar`)** | Sticky top bar (`md:hidden`) + slide-over Portal drawer | Collapsible fixed `w-64` sidebar (`hidden md:block`) + `⌘K` search |
| **App `Sidebar` Component** | Floating bottom dock (`fixed bottom-10`) | Vertical `60px` icon rail + nested scrollable panel |
| **Inspector Grid (`ComponentInspector`)** | Single-column stacked (`Code` then `Preview`) | Balanced split layout inside `max-w-[1440px]` |
| **Floating Overlays (`Popover`, `ContextMenu`, `InlineCitation`)** | Viewport-clamped with `max-w-[calc(100vw-24px)]` | Anchored via `createFloatingPopper` with flip/shift |
| **Multi-column Grids (`Overview`, `Skills`)** | `grid-cols-1` | `sm:grid-cols-2` / `lg:grid-cols-3` |

## Responsive Hook & Breakpoint Example

```tsx
import { Show } from "solid-js";
import { createMediaQuery } from "../reactive/createMediaQuery";

export function ResponsiveShell(props: { children: any }) {
  const isDesktop = createMediaQuery("(min-width: 768px)");

  return (
    <div class="flex min-h-screen w-full flex-col md:flex-row">
      <Show when={isDesktop()} fallback={<MobileBottomDock />}>
        <aside class="w-64 shrink-0 border-r border-border-subtle">Sidebar</aside>
      </Show>
      <main class="min-w-0 flex-1 overflow-x-hidden px-4 py-6 sm:px-6 lg:px-8">
        {props.children}
      </main>
    </div>
  );
}
```

## Overflow & Touch Checklist

1. **Flex & Grid Children**: Always add `min-w-0` on flex items containing `truncate` text, code blocks, or tables so they shrink instead of pushing the viewport wide.
2. **Safe Touch Targets**: Minimum `36px × 36px` (`h-9 w-9` or `min-h-9`) for mobile tap targets; pair `1px` visual dividers with `-inset-1.5` invisible hit areas.
3. **Scroll Isolation**: Use `overscroll-contain` on sidebars, drawers, and modals so scrolling inside a panel never scrolls the underlying page body.
4. **Viewport Testing**: Verify `375px` (iPhone SE), `768px` (tablet), and `1280px+` (desktop) with zero horizontal document scroll (`document.documentElement.scrollWidth <= window.innerWidth`).

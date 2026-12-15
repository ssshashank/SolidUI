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

## Device & Viewport Breakdown

| Device Tier | Viewport Width | Tailwind Prefix | Grid Columns | Navigation & Overlays |
| --- | --- | --- | --- | --- |
| **Compact Mobile** | `320px – 374px` | *(default)* | `1` col | Sticky mobile bar + full-width Portal drawer; stack action buttons (`flex-wrap`) |
| **Standard Mobile** | `375px – 639px` | *(default)* | `1` col | Bottom dock / slide-over drawer; `px-4`, clamped popovers (`max-w-[calc(100vw-24px)]`) |
| **Phablet / Large Mobile** | `640px – 767px` | `sm:` | `2` cols (`sm:grid-cols-2`) | Horizontal header actions (`sm:flex-row`), `px-6`, 2-up card & KPI grids |
| **Tablet** | `768px – 1023px` | `md:` | `2` cols | Fixed collapsible sidebar (`w-64`), sticky `52px` topbar (`md:flex`), `createMediaQuery("(min-width: 768px)")` |
| **Laptop / Small Desktop** | `1024px – 1279px` | `lg:` | `2 – 3` cols (`lg:grid-cols-3`) | Right `ON THIS PAGE` TOC sidebar visible (`lg:block`), split inspector & `lg:grid-cols-2` lab panels |
| **Desktop / Widescreen** | `1280px – 1440px+` | `xl:` / `2xl:` | `3 – 4` cols (`xl:grid-cols-4`) | Full 4-column Ecosystem & KPI Sparkline grids inside `max-w-[1440px]` |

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

1. **Flex & Grid Children**: Always add `min-w-0` on flex/grid items (`min-w-0 overflow-hidden` on cards) so long titles, paths, or badges truncate instead of overflowing card borders.
2. **Elliptical Card Headers & Non-Wrapping Pills**: Pair `min-w-0 truncate` on card titles with `shrink-0 whitespace-nowrap` on every pill/badge (`rounded-full`) and numeric table cell (`136.7 KB`, `12 items`) so pills never wrap into multi-line ovals.
3. **Clamped Descriptions**: Apply `line-clamp-2` + `break-words` on card descriptions so dense 2–4 column grids never clip or overflow.
4. **Conservative Grid Breakpoints**: Use `grid-cols-1 sm:grid-cols-2 xl:grid-cols-4` (stepping to 4 columns only at `xl:`) when cards contain badges or monospace strings.
5. **Safe Touch Targets**: Minimum `36px × 36px` (`h-9 w-9` or `min-h-9`) for mobile tap targets; pair `1px` visual dividers with `-inset-1.5` invisible hit areas.
6. **Scroll Isolation**: Use `overscroll-contain` on sidebars, drawers, and modals so scrolling inside a panel never scrolls the underlying page body.
7. **Viewport Testing**: Verify `375px` (iPhone SE), `768px` (tablet), and `1280px+` (desktop) with zero horizontal document scroll (`document.documentElement.scrollWidth <= window.innerWidth`). See `../solidui-browser-verify/SKILL.md` for the full audit snippet.

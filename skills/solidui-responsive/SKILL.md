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

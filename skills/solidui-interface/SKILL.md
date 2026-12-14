---
name: solidui-interface
description: Apply solidUI interface craft principles — flat border-driven elevation, tight radii, zero layout shift (skeletons & aspect ratios), accessible hit targets, Portaled overlays, and honest feedback. Use when designing new components, reviewing UI polish, or fixing layout shifts in solidUI.
---

# solidUI Interface Craft & Layout Stability

## Operating Posture

solidUI favors **quiet precision**: crisp 1px borders instead of heavy drop shadows, compact radii (`rounded-md` / `rounded-lg`), generous internal breathing room, and interfaces that never jump or clip.

## Hard Rules

1. **Flat border-driven elevation — no drop shadows.** Use `border-border-subtle`, `border-border`, and `border-border-strong` with surface stepping (`bg-bg-base` → `bg-bg-surface` → `bg-bg-surface-2`).
2. **Keep control shapes crisp (`rounded-md` / `rounded-lg`).** Reserve `rounded-full` for status dots, avatars, and small pill badges — not primary buttons, dropdown triggers, or submit controls.
3. **Prevent layout shift (CLS = 0) on async or media content.**
   - Always give `<Image>` an `aspectRatio` (or fixed dimensions) so `.skeleton-shimmer` reserves exact space before `load`.
   - Use `<Skeleton>` presets (`SidebarPanelSkeleton`, `TableSkeleton`, `DashboardSkeleton`) inside `<Loading fallback={...}>`.
   - Never animate `width`, `height`, or `margin` on continuously visible siblings (use `transform`/`opacity`, or dedicated expand/shrink containers like `FileTree`).
4. **Ensure generous hit targets without visual bloat.** Keep thin visual dividers (`1px` in `ResizableHandle`) paired with an invisible `-inset-1.5` hit-target overlay so pointer grabbing stays effortless.
5. **Confirm every user action with immediate feedback.** Copy actions (`CodeBlock`, `Copyable`, `InitialsAvatar`) and async mutations (`PromptInput`, `Drawer` save) emit clear `Sooner` toasts.

## Overlay & Surface Checklist

| Requirement | Standard in solidUI |
| --- | --- |
| **Clipping Prevention** | Render floating menus, modals, drawers, and tooltips inside `<Portal mount={document.body}>` |
| **Keyboard Dismissal** | Close on `Escape`; support `Enter` / `Space` / `Arrow` keys where interactive |
| **Scroll Locking** | Lock `document.body.style.overflow` on full-viewport overlays (`Modal`, `Drawer`) and restore in cleanup |
| **Viewport Clamping** | Clamp fixed coordinates (`ContextMenu`, `createFloatingPopper`) with at least `8px` edge padding |
| **Empty & Error States** | Always provide `EmptyState`, `DetailEmptyState`, or `<Image fallback={...}>` instead of blank containers |

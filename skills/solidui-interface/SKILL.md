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

## Surface & Elevation Tokens

```tsx
// Page canvas -> Card -> Nested control
<div class="bg-bg-base text-text-primary">
  <section class="rounded-xl border border-border bg-bg-surface p-5">
    <div class="rounded-lg border border-border-subtle bg-bg-surface-2 p-3.5">
      Flat, border-driven depth with zero drop-shadow clutter
    </div>
  </section>
</div>
```

## Zero-CLS Async & Media Pattern

```tsx
import { Loading } from "solid-js";
import { Image } from "../components/_common/image";
import { TableSkeleton } from "../components/_common/skeleton";

export function MediaAndDataPanel() {
  return (
    <div class="space-y-4">
      {/* Aspect ratio reserves exact box before image loads */}
      <Image src="/preview.png" alt="Preview" aspectRatio="16/9" radius="lg" />

      {/* Skeleton matches final table height */}
      <Loading fallback={<TableSkeleton rows={5} />}>
        <AsyncMetricsTable />
      </Loading>
    </div>
  );
}
```

## Interactive Feedback Pattern

- Trigger `notifyCopy("Snippet")` or `createClipboard()` for every copy action.
- Show `isPending` / `disabled` states on async buttons and prevent double-submission during transitions.

## Pixel-Perfect Geometry Quick Rules

For full pattern templates, see `../solidui-design-patterns/SKILL.md`.

| Rule | Standard in solidUI |
| --- | --- |
| **Nested Radii** | Step down radius inside padded containers: `rounded-xl` card (`p-2`) → `rounded-lg` row → `rounded-md` button |
| **No Double Borders** | Use `divide-y divide-border-subtle` or `bg-bg-surface-2` inside bordered shells instead of stacking `border` inside `border` |
| **Icon + Text Pairing** | `h-3.5 w-3.5 shrink-0` for `text-xs`; `h-4 w-4 shrink-0` for `text-sm` |
| **Flex Truncation** | Put `min-w-0 flex-1` on text wrappers and `shrink-0 whitespace-nowrap` on pills/counts |
| **4px / 8px Rhythm** | Stick to Tailwind `gap-1.5`, `gap-2`, `gap-3`, `p-4`, `p-5`, `p-6` — no arbitrary pixel values |

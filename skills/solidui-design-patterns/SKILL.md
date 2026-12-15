---
name: solidui-design-patterns
description: Apply pixel-perfect visual craft and composable Solid 2.0 UI design patterns (compound components, controlled/uncontrolled state, master-detail shells, filterable toolbars with Undo, and optimistic mutations) when designing or reviewing solidUI interfaces.
---

# solidUI Design Patterns & Pixel-Perfect Craft

Use this skill whenever building new UI screens, reusable compound components, or polishing layout geometry so interfaces feel crisp, predictable, and structurally sound.

## Quick Rules (TL;DR for Agents)

1. **Follow the 4px / 8px spatial grid.** Use Tailwind spacing steps `1` (4px), `1.5` (6px), `2` (8px), `3` (12px), `4` (16px), `5` (20px), `6` (24px) — avoid arbitrary `p-[13px]` or `gap-[7px]`.
2. **Enforce the Nested Radius Formula:** `outerRadius >= innerRadius + padding`. An outer `rounded-xl` (8px in solidUI) container with `p-1.5` or `p-2` wraps `rounded-lg` (6px) items, which wrap `rounded-md` (4px) buttons/inputs.
3. **Never stack double borders.** When a bordered panel sits inside a bordered shell or adjacent panels touch, use `divide-y divide-border-subtle` or `border-b` on children instead of wrapping every child in `border`.
4. **Keep props reactive in every pattern.** Never destructure `props`; accept `value` + `defaultValue` + `onValueChange` for dual-mode controls, and pass accessors to hooks.
5. **Compose existing primitives first.** Check `../solidui-components/SKILL.md` before writing custom modals, popovers, toolbars, or skeletons.

---

## Part 1: Pixel-Perfect Visual Craft

### 1.1 Spacing & Density Scale

| Context | Outer Padding | Internal Gap | Control Height |
| --- | --- | --- | --- |
| **Compact / Dense** (table cells, tree rows, toolbars) | `px-2.5 py-1.5` | `gap-1.5` (6px) | `h-7` or `h-8` (28–32px) |
| **Standard UI** (buttons, inputs, dropdown items) | `px-3 py-2` | `gap-2` (8px) | `h-9` (36px) |
| **Cards & Panels** (inspector cards, form sections) | `p-4` or `p-5` | `gap-3` or `gap-4` | — |
| **Modals, Drawers & Page Sections** | `p-5` or `p-6` | `gap-4` or `gap-6` | — |

### 1.2 Icon-to-Text Sizing Matrix

Always pair icon size with the adjacent text size and add `shrink-0` to every icon so flex truncation never squishes SVGs:

| Text Size | Icon Size | Gap | Example |
| --- | --- | --- | --- |
| `text-[11px]` / `text-xs` (badges, compact buttons) | `h-3.5 w-3.5` (14px) | `gap-1.5` | `<span class="inline-flex items-center gap-1.5 text-xs"><Icon class="h-3.5 w-3.5 shrink-0" />Label</span>` |
| `text-sm` (default buttons, nav links, inputs) | `h-4 w-4` (16px) | `gap-2` | `<Button><PlusIcon class="h-4 w-4 shrink-0" />New Task</Button>` |
| `text-base` / `text-lg` (card headers, empty states) | `h-5 w-5` (20px) | `gap-2.5` | Section headers, modal titles |

### 1.3 Optical Alignment & Crispness

- **Badges & status pills**: Add `leading-none whitespace-nowrap shrink-0` so pills stay vertically centered and never wrap into multi-line ovals.
- **Numbers & counters**: Always apply `tabular-nums` (and `font-mono` for metrics, timestamps, shortcuts, and IDs) so live updates never shift adjacent icons or borders.
- **Flex truncation**: Every flex/grid child holding variable-length text needs `min-w-0 flex-1` paired with `truncate` (single line) or `line-clamp-2` (multi-line).
- **Hairline dividers**: Prefer `border-border-subtle` for internal dividers and `border-border` for outer card/control boundaries; reserve `border-border-strong` for focus rings, active tabs, and floating overlays.
- **No accidental scrollbars**: Never mix fixed `h-[...]` with unguarded content; use `min-h-0 flex-1 overflow-y-auto overscroll-contain` inside flex column shells (`Drawer`, `Modal`, `SidebarPanel`).

```tsx
// ❌ Misaligned: icon squishes, badge wraps, numbers jitter, double border
<div class="border border-border rounded-xl p-3">
  <div class="flex items-center border border-border rounded-xl p-2">
    <FolderIcon class="h-4 w-4" />
    <span>very-long-workspace-name-that-breaks-layout</span>
    <span class="rounded-full px-2 py-1">12 active</span>
  </div>
</div>

// ✅ Pixel-perfect: nested radius, single outer border, shrink-0 icon, min-w-0 truncate, tabular-nums
<div class="rounded-xl border border-border bg-bg-surface p-2">
  <div class="flex items-center justify-between gap-2 rounded-lg bg-bg-surface-2 px-3 py-2">
    <div class="flex min-w-0 flex-1 items-center gap-2">
      <FolderIcon class="h-4 w-4 shrink-0 text-text-secondary" />
      <span class="truncate text-sm font-medium text-text-primary">
        very-long-workspace-name-that-stays-clean
      </span>
    </div>
    <span class="shrink-0 whitespace-nowrap rounded-full border border-border-subtle bg-bg-surface px-2 py-0.5 text-[11px] font-medium leading-none tabular-nums text-text-secondary">
      12 active
    </span>
  </div>
</div>
```

---

## Part 2: Solid 2.0 UI Design Patterns

### 2.1 Compound Component Pattern (Context + Subcomponents)

Use when a widget has multiple coordinated parts (`Modal.Header`, `Select.Trigger`, `Card.Body`). Keep state in a typed context and never destructure `props`:

```tsx
import { createContext, useContext, type JSX } from "solid-js";

interface FilterBarContextValue {
  query: () => string;
  setQuery: (next: string) => void;
}

const FilterBarContext = createContext<FilterBarContextValue>();

export function useFilterBar() {
  const ctx = useContext(FilterBarContext);
  if (!ctx) throw new Error("FilterBar.* must be used inside <FilterBar>");
  return ctx;
}

export function FilterBar(props: {
  query: string;
  onQueryChange: (v: string) => void;
  children: JSX.Element;
}) {
  return (
    <FilterBarContext value={{ query: () => props.query, setQuery: (v) => props.onQueryChange(v) }}>
      <div class="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-bg-surface px-3 py-2">
        {props.children}
      </div>
    </FilterBarContext>
  );
}
```

### 2.2 Controlled + Uncontrolled State Pattern

Support both controlled (`value` + `onValueChange`) and uncontrolled (`defaultValue`) callers without `STRICT_READ_UNTRACKED` warnings:

```tsx
import { createSignal } from "solid-js";

export function useControllableState<T>(options: {
  value: () => T | undefined;
  defaultValue: T;
  onChange?: (next: T) => void;
}) {
  const [internal, setInternal] = createSignal<T>(options.defaultValue);
  const current = () => (options.value() !== undefined ? (options.value() as T) : internal());
  const update = (next: T) => {
    if (options.value() === undefined) setInternal(() => next);
    options.onChange?.(next);
  };
  return [current, update] as const;
}
```

### 2.3 Master-Detail / Workspace Shell Pattern

For inspectors, settings, and multi-pane tools:
1. **Desktop**: `ResizablePanelGroup` (`direction="horizontal"`) with `minSize` guards and `1px` `ResizableHandle` (`-inset-1.5` hit target).
2. **Mobile (`< 768px`)**: Collapse sidebar into a `Drawer` or stacked view via `createMediaQuery("(min-width: 768px)")`.
3. **Empty selection**: Render `<DetailEmptyState>` instead of a blank panel.

### 2.4 Filterable Toolbar + Bulk Action + Undo Pattern

For tables, lists, and Kanban boards:
1. **Top toolbar**: Search `Input` (`min-w-0 flex-1 max-w-xs`) + `Select` filter + primary `Button` (`+ New`).
2. **Zero-results state**: Render `<EmptyState>` with a single `"Clear filters"` action button.
3. **Selection**: Reveal `<BottomActionBar>` (Portaled) when `selectedCount() > 0`.
4. **Reversible mutations**: Execute immediately and show `triggerSooner` / Undo toast instead of a blocking confirmation modal for non-permanent moves.

### 2.5 Async & Optimistic Mutation Pattern

1. Wrap async reads in `<Loading fallback={<TableSkeleton rows={5} />}>` and `<Errored>`.
2. Use `action(function* (...) { ... })` + `isPending(() => ...)` to disable submit buttons and prevent double-submits.
3. Show inline `Spinner` or `UnicodeSpinner` while pending, and confirm completion with `triggerSooner` + `LiveRegion.announce()`.

---

## Pre-Ship Pattern & Pixel Checklist

- [ ] Spacing uses `4px`/`8px` Tailwind scale (`gap-1.5`, `gap-2`, `gap-3`, `p-4`, `p-5`) with no arbitrary pixel hacks.
- [ ] Nested radii step down cleanly (`rounded-xl` → `rounded-lg` → `rounded-md`).
- [ ] Zero double borders between adjacent or nested surfaces.
- [ ] All icons have `shrink-0`, text containers have `min-w-0`, badges have `leading-none whitespace-nowrap`, numbers have `tabular-nums`.
- [ ] Empty, loading (`Skeleton`), error (`<Errored>`), and disabled/pending states are all handled.

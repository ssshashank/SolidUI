---
name: solidui-design-thinking
description: Apply human-centered Design Thinking, visual hierarchy, progressive disclosure, forgiving interactions, and semantic token craft when designing and building solidUI interfaces.
---

# solidUI Design Thinking & Product Craft

Use this skill when designing new interfaces, dashboards, workflows, or interactive screens (Kanban boards, spatial canvases, AI workspaces, data tables, or forms) in **solidUI**.

## Hard Rules (Read First)

1. **Define the 5-second user job before writing JSX.** Surface 2–3 high-signal metrics at the top; tuck secondary metadata into drawers, tooltips, or inspector modals.
2. **Every interactive state must be explicit:** `default`, `hover`, `focus-visible`, `active/dragging`, `loading` (`<Skeleton>`), `empty` (`<EmptyState>`), and `error` (`<Errored>`).
3. **Prefer instant Undo over blocking confirms** for reversible actions (card moves, archive, filter clear) using `triggerSooner` + an Undo action.
4. **Keep chrome quiet:** `bg-bg-base` → `bg-bg-surface` → `bg-bg-surface-2` with `border-border-subtle` / `border-border`; reserve semantic accents (`primary-*`, `success-*`, `warning-*`, `danger-*`) for status and active targets.
5. **Never invent ad-hoc controls:** compose from `src/components/_common/` (see `../solidui-components/SKILL.md` and `../solidui-design-patterns/SKILL.md`).

---

## 1. Decision Table: User Job → solidUI Pattern

| User Job | solidUI Pattern & Primitives |
| --- | --- |
| **Scan KPIs & spot anomalies** | Orientation header + 2–4 KPI `Card`s (`tabular-nums`, `StatusDot`, delta pills) + `<Loading fallback={<DashboardSkeleton />}>` |
| **Browse & inspect items** | Master-detail `ResizablePanelGroup` + `SidebarPanel` + `<DetailEmptyState>` when nothing is selected |
| **Filter & bulk-edit records** | Top filter toolbar (`Input` + `Select`) + `Table` + Portaled `<BottomActionBar>` on selection |
| **Compare or edit without losing context** | `<Drawer side="right">` for multi-field editing; `<Modal>` only for focused, blocking decisions |
| **Run AI / async workflows** | `<PromptInput>` + `<UnicodeSpinner shimmerLabel="Thinking…" />` + `action()` / `isPending()` |

---

## 2. Three-Tier Visual Hierarchy Blueprint

1. **Orientation Layer**: Page title (`text-2xl font-bold tracking-tight`), status pill (`StatusDot` + `Pills`), and primary `Button` (`variant="primary"`).
2. **Signal Layer**: Compact KPI summary strip with `tabular-nums`, monospace deltas (`+1`, `-2`), and `Progress` bars.
3. **Execution Layer**: Dense, scannable work items (key in `font-mono`, title with `truncate`, effort/status badge, target date) with `N more` collapsing to prevent vertical overwhelm.

```tsx
// ❌ Wall of equal-weight cards with hardcoded colors and no empty/loading state
<div class="grid grid-cols-3 gap-4 bg-white p-6">
  <div class="shadow-lg p-4 rounded-2xl">...</div>
</div>

// ✅ Quiet 3-tier hierarchy using semantic tokens and solidUI primitives
<div class="space-y-6 bg-bg-base text-text-primary">
  <header class="flex flex-wrap items-center justify-between gap-3">
    <div class="min-w-0">
      <div class="flex items-center gap-2">
        <h1 class="text-2xl font-bold tracking-tight">Sprint Board</h1>
        <Pills variant="success">On track</Pills>
      </div>
      <p class="mt-1 text-sm text-text-secondary">Track WIP limits and release impact.</p>
    </div>
    <Button variant="primary">New task</Button>
  </header>
  {/* Signal + Execution layers below */}
</div>
```

---

## 3. Forgiving & Informative Interactions

- **Preview consequences before committing**: When dragging a Kanban card or editing a graph edge, show live impact feedback (e.g., `Ships 4 Dec → 3 Dec (-1d)` and `"Release to move here"`) before drop.
- **Undo over modal interruptions**: Execute reversible moves immediately and offer an `Undo` action in `Sooner`.
- **Keyboard & pointer parity**: Pair drag-and-drop with accessible menu/modal actions so every workflow works on trackpads, mice, and keyboards (see `../solidui-a11y/SKILL.md`).

---

## 4. Pre-Ship Critique Checklist

- [ ] Can a first-time user tell what is clickable, draggable, or over limit in under 5 seconds?
- [ ] Are numbers aligned with `tabular-nums` and dates/keys formatted in `font-mono`?
- [ ] Does collapsing overflow (`N more`) keep the initial viewport balanced?
- [ ] Do both Light and Dark modes (plus presets) maintain crisp contrast and zero drop shadows?
- [ ] Verified in browser at `375px`, `768px`, and `1280px+` with zero Solid 2.0 diagnostics (`../solidui-browser-verify/SKILL.md`)?

---
name: solidui-design-thinking
description: Apply human-centered Design Thinking, visual hierarchy, progressive disclosure, forgiving interactions, and semantic token craft when designing and building solidUI interfaces.
---

# solidUI Design Thinking & Product Craft

Use this skill when designing new interfaces, dashboards, workflows, or interactive components (such as Kanban boards, spatial canvases, AI workspaces, or forms) in **solidUI**.

## 1. Frame the User Job First (Empathize & Define)

Before writing JSX, define:
- **Primary user job**: What decision or action must the user complete in under 5 seconds? (e.g., *"See which sprint stream is over WIP limit and how moving a card shifts the launch date."*)
- **Cognitive budget**: Surface the 2–3 highest-signal metrics at the top (KPI summary strip), and tuck secondary metadata into cards, tooltips, or inspector modals.
- **State clarity**: Every interactive element must visibly communicate `default`, `hover`, `active/dragging`, `over-limit/warning`, and `empty` states.

## 2. Visual Hierarchy & Progressive Disclosure

- **Three-tier scannability**:
  1. **Orientation layer**: Page title, status pill (`On track`), and primary action (`+ New task`) at the top.
  2. **Signal layer**: Compact KPI summary cards with `tabular-nums`, delta pills (`-1`, `+1`), and segmented progress bars.
  3. **Execution layer**: Dense, scannable work items (key, title, effort segments, assignee, target date) with `N more` collapsing to prevent vertical overwhelm.
- **Keep chrome quiet**: Use subtle borders (`border-border-subtle`), soft surface steps (`bg-bg-surface`, `bg-bg-surface-2`), and reserve strong semantic accents (`primary-*`, `success-*`, `warning-*`, `danger-*`) for status, active drag targets, and limits.

## 3. Forgiving & Informative Interactions

- **Preview consequences before committing**: When dragging a Kanban card or editing a graph edge, show live impact feedback (e.g., `Ships 4 Dec → 3 Dec (-1d)` and `"Release to move here"`) before drop.
- **Prefer instant Undo over blocking confirms**: For reversible actions (moving a card, clearing a board), execute immediately and offer a floating bottom `Undo` pill rather than interrupting flow with a confirmation dialog.
- **Keyboard & pointer parity**: Support direct pointer drag-and-drop alongside accessible click/modal controls so every action works on trackpads, mice, and keyboards.

## 4. Consistency with solidUI Primitives

- Always compose from `src/components/_common/` (`Button`, `Input`, `Dropdown`, `Select`, `Modal`, `Avatar`, `StatusDot`, `Pills`) instead of ad-hoc styled elements.
- Use `src/utils/motion.ts` helpers (`motionEnter`, `motionHoverLift`, `motionModal`) for smooth, GPU-composited transitions without layout thrashing.
- Verify both light and dark modes across semantic surface tokens (`bg-bg-base`, `bg-bg-surface`, `text-text-primary`, `text-text-secondary`).

## 5. Critique Checklist Before Shipping

1. Can a first-time user tell what is clickable, draggable, or over limit without instructions?
2. Are numbers aligned with `tabular-nums` and dates/keys formatted in monospace (`font-mono`)?
3. Does collapsing overflow (`N more`) keep the initial viewport balanced?
4. Is every destructive or bulk move reversible via `Undo`?
5. Do all Solid 2.0 rules hold (no destructured `props`, split `createEffect(compute, apply)`, no untracked reads in component bodies)?

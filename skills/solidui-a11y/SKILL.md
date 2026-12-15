---
name: solidui-a11y
description: Build accessible solidUI screens for keyboard-only, screen-reader, low-vision, and motion-sensitive users — VisuallyHidden, SkipLink, LiveRegion announcer, A11yPreferences toggle, and focus-trap behavior baked into Modal/Drawer. Use whenever adding an overlay, icon-only control, async status update, or anything a disabled user needs to operate without a mouse or without sight.
---

# Accessibility (a11y) in solidUI

solidUI ships dedicated accessibility primitives at `src/components/_common/a11y/index.tsx`, plus a shared focus-trap utility (`src/utils/focusTrap.ts`) already wired into `Modal` and `Drawer`. Use this skill whenever a screen needs to work for people who can't use a mouse, can't see the screen, or are sensitive to motion.

## 1. Core Primitives (`src/components/_common/a11y`)

```tsx
import {
  VisuallyHidden,
  SkipLink,
  LiveRegion,
  A11yPreferences,
  type LiveRegionHandle,
} from "../components/_common/a11y";
```

- **`<VisuallyHidden>`** — renders children for screen readers only (clip-rect pattern), removed from visual layout. Use for:
  - Extra context on icon-only buttons: `<Button size="icon"><TrashIcon /><VisuallyHidden>Delete item</VisuallyHidden></Button>`
  - Table/chart context sighted users infer visually but screen readers can't (e.g. column meaning, trend direction).
- **`<SkipLink target="main-content" />`** — invisible until focused; first Tab press from the browser chrome reveals "Skip to main content" and jumps past repeated nav/header markup. **Mount once, as the first child of your root layout**, and give your `<main>` region `id="main-content"`.
- **`<LiveRegion ref={setHandle} />`** — an `aria-live="polite"` (or `assertive`) region, visually hidden. Mount **once** near the app root, capture the `ref` handle, call `handle.announce("message")` any time something happens off-screen that a screen reader user has no other way to notice: toast fired, async save completed, search results loaded, form validation summary.
  ```tsx
  const [live, setLive] = createSignal<LiveRegionHandle>();
  // later, anywhere:
  live()?.announce(`${results.length} results found`);
  ```
- **`<A11yPreferences />`** — ready-made Reduce Motion / High Contrast toggle buttons. Sets `document.documentElement.dataset.motion = "reduce"` / `.dataset.contrast = "high"` and persists to `localStorage`. Pair with CSS hooks in `theme.css` (`[data-contrast="high"] { ... }`) if you add high-contrast token overrides, and gate Motion-library animations behind `prefers-reduced-motion` the same way `src/utils/motion.ts` already does.

## 2. Focus Trap — Already Wired Into Modal & Drawer

`src/utils/focusTrap.ts` exports `createFocusTrap(getPanel, isActive, getReturnFocusTo?)`:
- Moves focus into the panel's first focusable element when it opens (or the panel itself if nothing is focusable).
- Cycles Tab/Shift+Tab inside the panel so focus never escapes to the page behind an open overlay.
- Restores focus to whatever had it before (or an explicit `getReturnFocusTo` accessor — e.g. the trigger button) when the panel closes.

`Modal.Body` and `Drawer.Content` both call this already and both render `role="dialog"` + `aria-modal="true"` + `aria-labelledby` (auto-wired to `Modal.Title` / `Drawer.Title`'s generated `id`). **You don't need to do anything extra to get this behavior** — just use `Modal.Title` / `Drawer.Title` so the `aria-labelledby` has something to point at.

If you build a new overlay-style component (custom popover, command palette, etc.), call `createFocusTrap` the same way:
```tsx
createFocusTrap(panelEl, () => mounted() && ctx.isOpen(), ctx.trigger);
```

## 3. Menu Keyboard Navigation — Already Wired Into Dropdown & ContextMenu

`src/utils/menuKeyboardNav.ts` exports `attachMenuArrowNav(panel)`, implementing the [WAI-ARIA Menu pattern](https://www.w3.org/WAI/ARIA/apg/patterns/menu/)'s keyboard contract:
- `ArrowDown` / `ArrowUp` move focus between `role="menuitem"` (and `menuitemcheckbox`/`menuitemradio`) descendants, wrapping at the ends.
- `Home` / `End` jump to the first/last item.
- The first item receives focus automatically if nothing inside the panel is already focused (covers keyboard-triggered opens).

`Dropdown`, `ContextMenu`, and `ContextMenuSubContent` (submenus) all call this already — attach it the same way for any new menu-shaped component:
```tsx
createEffect(
  () => [mounted(), ctx.isOpen(), panelEl()] as const,
  ([isMounted, opened, panel]) => {
    if (!isMounted || !opened || !panel) return;
    return attachMenuArrowNav(panel);
  }
);
```

## 4. Radix UI Reference Practices

solidUI's accessibility posture is deliberately cross-checked against [Radix UI's documented accessibility practices](https://www.radix-ui.com/primitives/docs/overview/accessibility) — a widely-used, WAI-ARIA-authoring-practices-driven primitives library. What we adopted, and why:

- **Follow the WAI-ARIA pattern for the component's shape, not just its `role`.** Radix's page stresses that each primitive follows the *specific* WAI-ARIA authoring-practices pattern for its UI shape (Menu, Dialog, Tabs, …), not just a correct `role` attribute. Auditing solidUI against this surfaced one real gap: `Dropdown`/`ContextMenu` already had correct `role="menu"`/`role="menuitem"` ARIA semantics but were missing the Menu pattern's required arrow-key navigation — fixed in §3 above.
- **Focus management is coordinated with labeling, not just "move focus somewhere."** Radix's example: an `AlertDialog` moves focus to the **Cancel** button on open, specifically to "anticipate a response to the prompt" — i.e. default focus should land on the least-destructive action, not just the first DOM element. solidUI's `createFocusTrap` currently focuses the first focusable element unconditionally; when building a destructive-confirmation `Modal`/`Drawer`, put your Cancel/dismiss action **first** in DOM order (before Delete/Confirm) so it receives that default focus, rather than relying on a separate "initial focus" override — simplest fix, zero new API surface.
- **Labeling primitives are the library's job to make ergonomic, but labels themselves are the app author's responsibility.** Radix ships a `Label` primitive specifically so consumers get correct `for`/`id` association for free; solidUI's own `Label` component (`src/components/_common/label`) serves the same role — always reach for it over a bare `<label>` + manually-matched `id`/`htmlFor`.
- **Don't invent new semantics Radix (and WAI-ARIA) already solved.** Before adding `role`/keyboard handling to a new interactive component, check whether an existing WAI-ARIA authoring-practices pattern already covers its shape (Menu, Dialog, Tabs, Combobox, Disclosure, …) and match that contract exactly, rather than designing bespoke keyboard behavior — consistency with the platform-standard pattern is what actually makes a component screen-reader- and keyboard-user-friendly, not just having `aria-*` attributes present.

## 5. Checklist for Any New Interactive Component

1. **Keyboard operable**: every action reachable by mouse must be reachable by `Tab`/`Shift+Tab` + `Enter`/`Space`. Don't rely on `onClick` alone for custom (non-`<button>`) controls — add `role`, `tabindex="0"`, and `onKeyDown`. If the component is Menu/Dialog/Tabs-shaped, match that WAI-ARIA pattern's keyboard contract exactly (see §3, §4) rather than improvising.
2. **Visible focus ring**: never remove `outline`/`focus-visible` styling without replacing it with an equally visible alternative. solidUI's `Button`/`Input.Field` keep native focus rings — don't strip them in overrides.
3. **Labels for icon-only controls**: pair every icon-only `<Button size="icon">` with either `aria-label` or a `<VisuallyHidden>` child.
4. **Status changes get announced**: anything that updates without a page navigation (toast, async save, filter results, form errors) should call `LiveRegion`'s `announce()` — a sighted user sees it happen; a screen reader user won't unless you tell them.
5. **Respect reduced motion**: use `src/utils/motion.ts`'s `isReducedMotion()` guard (already applied in `attachMotionPress`) before any new scale/slide animation — don't add raw Motion `animate()` calls that ignore it.
6. **Color isn't the only signal**: pending/success/danger states (see `../solidui-theme/SKILL.md` subtle-bg/subtle-text tokens) should pair color with an icon or text label, not color alone — colorblind users can't distinguish amber-warning from red-danger by hue.
7. **Semantic HTML first**: prefer `<button>`, `<a href>`, `<label>`, `<fieldset>` over `<div onClick>` — solidUI's polymorphic `as` prop exists specifically so you can swap tags without losing styling.
8. **Destructive confirmations default focus to the safe action**: per Radix's AlertDialog pattern (§4), order Cancel/dismiss before Delete/Confirm in DOM so `createFocusTrap`'s "focus first focusable element" lands on the non-destructive choice.

## 6. Testing Accessibility Changes

- Keyboard-only pass: unplug the mouse mentally — `Tab` through the whole flow, confirm focus order matches visual order, confirm `Esc` closes overlays, confirm nothing is reachable-but-invisible or visible-but-unreachable.
- Toggle `A11yPreferences`' Reduce Motion and confirm animations stop (or snap instantly) instead of still playing.
- Run the page through your OS screen reader (VoiceOver on macOS: `Cmd+F5`) for any new overlay or async-status feature — confirm `LiveRegion` announcements fire and dialog titles are read on open.

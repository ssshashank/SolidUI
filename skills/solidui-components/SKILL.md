---
name: solidui-components
description: Use and compose solidUI's 45+ Solid 2.0 components (inputs, pickers, overlays, drawers, context menus, AI elements, layout splits, navigation, data tables, and feedback). Use when building UI screens, adding forms, overlays, or inspectors in solidUI, or choosing the right component and props.
---

# Using solidUI Components (Solid 2.0)

## Operating Posture

solidUI is a **Solid 2.0** (`solid-js` 2.x + `@solidjs/web` + Tailwind v4) component library. Every component follows Solid 2.0 reactivity rules and consumes centralized theme tokens from `src/styles/theme.css`.

## Hard Rules

1. **Never destructure `props`.** Always read `props.variant`, `props.value`, etc. inside JSX, memos, or `createEffect` compute functions.
2. **Pass values to JSX props, accessors to hooks.** `<Button loading={isLoading()} />`, not `loading={isLoading}`.
3. **Never write to signals inside component bodies or `createMemo`.** Register child items inside `onSettled(() => { ... return () => unregister(); })`.
4. **Never hardcode light/dark hex or `neutral-*` colors.** Use semantic tokens (`bg-bg-surface`, `text-text-primary`, `border-border`, `primary-600`). See `../solidui-theme/SKILL.md`.
5. **Overlays render in `<Portal mount={document.body}>`.** Don't wrap triggers in `overflow-hidden` expecting non-portaled menus to escape; solidUI's `Select`, `MultiSelect`, `DatePicker`, `TimePicker`, `Dropdown`, `Popover`, `ContextMenu`, `Modal`, `Drawer`, `BottomSheet`, `BottomActionBar`, and `InlineCitation` already portal safely.

## Which Component Should I Use?

| Need | Use | Avoid |
| --- | --- | --- |
| Focused confirmation / short dialog | `Modal` | Custom `fixed inset-0` overlay |
| Side panel / multi-field form without losing page context | `Drawer` | `Modal` for tall forms |
| Mobile-first sheet / delete confirm | `BottomSheet` / `DeleteConfirmBottomSheet` | Desktop-only `Modal` on touch |
| Single value picker from list | `Select` | `Dropdown` for form state |
| Searchable multi-tag or creatable picker | `MultiSelect` | Custom tag input |
| Action menu (edit, duplicate, delete) | `Dropdown` (click) / `ContextMenu` (right-click + long-press) | `Popover` with raw buttons |
| Rich non-form floating info / filter controls | `Popover` | `Tooltip` for interactive content |
| Async loading placeholder | `Skeleton` (`TableSkeleton`, `DashboardSkeleton`) | Blank div or spinner-only for layouts |
| AI "Thinking…" / streaming status | `UnicodeSpinner` (`shimmerLabel`) | Heavy custom CSS spinner |

## Component Directory

All components live in `src/components/_common/<name>/` (with inspector docs & live previews in `src/inspector/catalog.ts`).

### Inputs & Controls

| Component | Path | Key Features & Modes |
| --- | --- | --- |
| `Button` | `button` | `variant`: `primary \| secondary \| danger \| ghost \| outline \| unstyled`; `size`: `sm \| md \| icon \| none`; `loading`; `attachMotionPress` |
| `Checkbox` | `checkbox` | `Checkbox`, `CheckboxGroup`, `CheckboxItem`, `CheckboxIndicator`, `CheckboxLabel`; reactive `isMultiple` (multi vs single) |
| `Select` | `select` | `Select`, `SelectTrigger`, `SelectContent`, `SelectItem`, `SelectPlaceholder`; Portaled floating menu, single/multi |
| `MultiSelect` | `multiSelect` | Searchable `mode="single" \| "multiple"`, animated `motionPop` chips, grouped options, `creatable` custom tags, keyboard nav |
| `Switch` | `switch` | Controlled/uncontrolled toggle with `checked`, `defaultChecked`, `onCheckedChange`, `isDisabled` |
| `Label` | `label` | Polymorphic `as`, defaults to `text-sm text-text-primary` |
| `Input` | `inputField` | `Input`, `InputField`, `InputGroup`; `leading`, `trailing`, `error`, `clearable` |
| `Calendar` | `calendar` | `mode="single" \| "range" \| "multiple"`, month/year selectors, min/max bounds |
| `DatePicker` | `datePicker` | `mode="single" \| "range" \| "multiple" \| "month" \| "datetime"`, quick `presets` sidebar, `inline` or Portaled popover |
| `TimePicker` | `timePicker` | `mode="single" \| "range"`, `format="12h" \| "24h"`, `variant="columns" \| "steppers"`, `showSeconds`, `minuteStep`, `inline` |
| `PromptInput` | `promptInput` | AI chat composer: `PromptInput`, `PromptInputHeader`, `PromptInputBody`, `PromptInputTextarea`, `PromptInputAttachments`, `PromptInputFooter`, `PromptInputTools`, `PromptInputActionMenu*`, `PromptInputSelect*` (grouped model/effort dropdowns), `PromptInputSubmit` (`ready \| submitted \| streaming \| error`) |
| `UploadMedia` | `uploadMedia` | Drag-and-drop & file picker with preview cards, size/type validation |

### Layout & Surfaces

| Component | Path | Key Features |
| --- | --- | --- |
| `Card` / `SectionCard` | `card` | Surface cards with header icon, `headerAction`, `divided` |
| `Container` | `container` | Polymorphic box (`as`) merging `class` and `style` via `_CN` |
| `ResizablePanelGroup` | `resizable` | `ResizablePanelGroup`, `ResizablePanel`, `ResizableHandle` (`withHandle`, `direction="horizontal" \| "vertical"`, `autoSaveId`, keyboard arrows) |
| `Sidebar` | `sidebar` | App navigation rail + mobile bottom bar |
| `SidebarPanel` | `sidebarPanel` | `SidebarPanelHeader`, `SidebarListItem`, `SidebarActionButton`, `SidebarEmptyState` |
| `Slot` | `slot` | Merges classes, refs, and handlers onto single child element |
| `Text` | `text` | Polymorphic typography primitive (`as="p" \| "h1"…"h6" \| "code"`) |

### Overlays & Floating

| Component | Path | Key Features |
| --- | --- | --- |
| `Modal` | `modal` | `Modal`, `Modal.Trigger`, `Modal.Content`, `Modal.Header`, `Modal.Body`, `Modal.Footer`, `Modal.Close` |
| `Drawer` | `drawer` | `Drawer` (`side="left" \| "right" \| "top" \| "bottom"`, `size="sm" \| "md" \| "lg" \| "xl" \| "full"`); Motion slide-in/out |
| `ContextMenu` | `contextMenu` | Right-click & touch long-press menu: `Item`, `CheckboxItem`, `RadioGroup`/`RadioItem`, `Sub`/`SubTrigger`/`SubContent`, `Shortcut` |
| `Dropdown` | `dropdown` | `Dropdown`, `DropdownTrigger`, `DropdownContent` (`alignEnd`, `placement`), `DropdownItem` |
| `Popover` | `popover` | `Popover`, `PopoverTrigger`, `PopoverContent` (`placement`) |
| `Tooltip` | `tooltip` | Lightweight hover/focus tooltip (`title`, `placement`) |
| `createSooner` | `sooner` | Global toast stack (`triggerSooner(msg, variant, duration)`, `SoonerComponent`) |
| `BottomActionBar` | `bottomActionBar` | Floating Portaled bulk-selection bar (`Count`, `Actions`, `Close`) |
| `BottomSheet` | `bottomSheet` | `BottomSheet.Root/Trigger/Body/Close` + `DeleteConfirmBottomSheet` |

### Navigation & Disclosure

| Component | Path | Key Features |
| --- | --- | --- |
| `Tabs` | `tabs` | Animated sliding indicator (`ResizeObserver`), `horizontal \| vertical`, `lockedTabs`, `TabsNav` |
| `Accordion` | `accordion` | `single` / `multiple` collapsible sections |
| `Expand` | `expand` | `Expand`, `ExpandTrigger`, `ExpandAction`, `ExpandContent` |
| `Breadcrumb` | `breadcrumb` | Router-aware or explicit `items`, custom `separator` |
| `Stepper` | `stepper` | `orientation="horizontal" \| "vertical"`, animated connecting progress bar, `StepperNav` |
| `HorizontalSlider` | `horizontalSlider` | `variant="slide" \| "scroll"`, `layout="inline" \| "overlay"` |
| `FileTree` | `fileTree` | Hierarchical folders/files with Motion height expand/shrink, indent guides, keyboard arrows |

### Data & Feedback

| Component | Path | Key Features |
| --- | --- | --- |
| `Table` | `table` | `Table`, `TableHeader`, `TableBody`, `TablePagination` powered by `createTableStore` |
| `Progress` | `progress` | `value`/`max`, `variant`, `size`, `striped`, `indeterminate`, `label`, `showValue` |
| `Image` | `image` | Semantic `<figure>` + `<figcaption>` (`caption`, `captionAlign`), `aspectRatio`, `fit`, skeleton, `fallbackSrc`, `zoomable` lightbox |
| `InlineCitation` | `inlineCitation` | AI prose citation pill + Portaled hover card + `InlineCitationCarousel*` + `InlineCitationSource` + `InlineCitationQuote` |
| `Avatar` | `avatar` | `Avatar.Root`, `Avatar.Image`, `Avatar.Fallback` |
| `Skeleton` | `skeleton` | `Skeleton.Box/Circle/Text/Pill`, `SidebarPanelSkeleton`, `TableSkeleton`, `DashboardSkeleton`, etc. |
| `SolidLoader` | `loader` | Animated SVG `"S"` stroke-completion loader (`.solid-s-stroke`) |
| `Spinner` | `spinner` | Lightweight SVG spinner (`size`, `strokeWidth`, `color`) |
| `UnicodeSpinner` | `unicodeSpinner` | Zero-dependency text-based loader — 40 curated braille/block/arrow glyph sets (`name`, grouped via `UNICODE_SPINNER_CATEGORIES`), `colorMode="solid\|gradient\|cycle"`, `shimmerLabel` for AI "Thinking…" states |
| `StatusDot` | `statusDot` | `StatusDot`, `StatusLabel`, `ContainerStatus` |
| `Copyable` | `copyable` | Click-to-copy text with `createClipboard` + Sooner feedback |
| `Pills` | `pills` | Deterministic or themed status pills |
| `EmptyState` | `emptyState` | `EmptyState`, `DetailEmptyState`, `NotFoundState` |
| `AppErrorBoundary` | `errorBoundary` | Solid `<Errored>` boundary wrapper |
| `WithLoader` | `../_hocs/loader/withLoader` | Centers `Spinner` while `showLoader` is true |

## Composition Example (Solid 2.0)

```tsx
import { createSignal } from "solid-js";
import { Drawer } from "../components/_common/drawer";
import { Button } from "../components/_common/button";
import { Progress } from "../components/_common/progress";

export function DeployDrawer() {
  const [open, setOpen] = createSignal(false);

  return (
    <Drawer open={open()} onOpenChange={setOpen} side="right" size="md">
      <Drawer.Trigger class="rounded-md bg-primary-600 px-3 py-1.5 text-xs font-medium text-white">
        View Deployment
      </Drawer.Trigger>
      <Drawer.Content>
        <Drawer.Header>
          <Drawer.Title>Deployment Status</Drawer.Title>
          <Drawer.Description>Rolling out v2.4.0 to production.</Drawer.Description>
        </Drawer.Header>
        <Drawer.Body>
          <Progress label="Container rollout" value={72} variant="primary" showValue />
        </Drawer.Body>
        <Drawer.Footer>
          <Button variant="secondary" size="sm" onClick={() => setOpen(false)}>
            Close
          </Button>
        </Drawer.Footer>
      </Drawer.Content>
    </Drawer>
  );
}
```

## Adding a New Component to solidUI

1. Create `src/components/_common/<name>/index.tsx` (plus `context.ts` if compound) following Solid 2.0 rules (`omit()`, two-arg `createEffect`, `onSettled`).
2. Add `<name>/index.test.tsx` verifying behavior and zero Solid diagnostics.
3. Register metadata, `usageCode`, and props in `src/inspector/catalog.ts`.
4. Add an interactive preview in `src/inspector/previews/` and wire it in `src/inspector/previews/index.tsx`.
5. Run `oxlint`, `tsc --noEmit`, and `bun run build:ssg` to verify the new `/components/<slug>` route prerenders cleanly.

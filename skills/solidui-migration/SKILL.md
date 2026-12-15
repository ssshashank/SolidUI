---
name: solidui-migration
description: Port solidUI's Solid 2.0 components (Button, Select, Modal, Dropdown, etc.) to React, Vue, or Svelte. Use when an agent or user wants to reuse solidUI markup/styling/theme tokens in a different framework, or asks "how do I use this in React/Vue/Svelte".
---

# Migrating solidUI Components to React, Vue & Svelte

solidUI components are Solid 2.0 (`solid-js` 2.x) — fine-grained reactive, no virtual DOM, no re-renders. Other frameworks (React, Vue, Svelte) have different reactivity and lifecycle models, so **don't copy-paste the `.tsx` file and expect it to run** — translate it idiom-by-idiom. This skill is the checklist for that translation.

## 0. What Actually Transfers As-Is

These port over **unchanged**, regardless of target framework:

- **`src/styles/theme.css`** — the `@theme` token block (`--color-bg-base`, `--color-primary-500`, `--radius-*`, `--ease-*`, etc.). Copy the whole file into the target project's global CSS; it's plain CSS custom properties, framework-agnostic.
- **`src/styles/base.css`** — resets, `::selection`, scrollbar styling.
- **Tailwind class strings** (`VARIANT_CLASSES`, `SIZE_CLASSES` maps) — copy verbatim; Tailwind v4 config is identical across frameworks.
- **Utility logic with no Solid primitives** — `src/utils/cn.ts` (`_CN` classname joiner), pure formatters, validators.

Everything else needs translation. Work component-by-component, not file-by-file.

## 1. Reactivity Translation Table

| Solid 2.0 | React | Vue 3 (Composition API) | Svelte 5 |
|---|---|---|---|
| `createSignal(v)` → `[get, set]` | `useState(v)` → `[value, setValue]` | `ref(v)` → `.value` | `$state(v)` → plain variable |
| `createMemo(() => …)` | `useMemo(() => …, deps)` | `computed(() => …)` | `$derived(…)` |
| `createEffect(() => …)` | `useEffect(() => …, deps)` | `watchEffect(() => …)` | `$effect(() => …)` |
| `props.x` (never destructure) | destructure freely: `const { x } = props` | `props.x` (or destructure with `toRefs`) | destructure freely: `let { x } = $props()` |
| `<Show when={cond}>` | `{cond && <X/>}` | `<X v-if="cond"/>` | `{#if cond}` |
| `<For each={list}>` | `{list.map(...)}` (needs `key`) | `<X v-for="item in list" :key="…">` | `{#each list as item (key)}` |
| `onSettled(() => { ...; return cleanup })` | `useEffect(() => { ...; return cleanup }, [])` | `onMounted` + `onUnmounted` | `$effect(() => { ...; return cleanup })` |
| `<Dynamic component={X}>` | `const Tag = X; <Tag/>` | `<component :is="X"/>` | `<svelte:component this={X}/>` |
| `<Portal mount={document.body}>` | `createPortal(children, document.body)` (react-dom) | `<Teleport to="body">` | manual: `use:portal` action or `{#if mounted}` + `createPortal`-style helper |

**Key mindset shift**: in Solid, `props` is a reactive proxy and destructuring breaks reactivity — every solidUI component reads `props.foo` inline. React/Svelte don't have this trap (destructuring is idiomatic there); Vue's `props` object has the same caveat as Solid unless you use `toRefs`.

## 2. Per-Component Migration Steps

For each component under `src/components/_common/<name>/index.tsx`:

1. **Extract the static parts first**: variant/size class maps (`VARIANT_CLASSES`, `SIZE_CLASSES`), the `type Foo = "a" | "b"` unions, and the Tailwind class strings in the JSX. These are pure data — copy verbatim.
2. **Identify state**: any `createSignal`/`createMemo` becomes local component state in the target framework (table above).
3. **Identify DOM refs + side effects**: `onSettled`/`createEffect` blocks that touch a DOM node (e.g. `attachMotionPress` in `button/index.tsx`, focus traps in `modal`, scroll-lock in `drawer`) become `useEffect`/`watchEffect`/`$effect` with the same cleanup-return pattern.
4. **Identify portal usage**: `Select`, `MultiSelect`, `DatePicker`, `TimePicker`, `Dropdown`, `Popover`, `ContextMenu`, `Modal`, `Drawer`, `BottomSheet`, `BottomActionBar`, `InlineCitation` all render into `<Portal mount={document.body}>`. Use the framework's native portal primitive (table above) — don't skip this, or overlays will clip inside `overflow-hidden` ancestors.
5. **Identify polymorphism (`as` prop / `<Dynamic>`)**: components like `Button`, `ButtonText` accept `as="a" | Component` to render as a different tag. Reimplement with the framework's own dynamic-tag mechanism (table above), keeping the same prop name (`as`) for API parity.
6. **Re-check props forwarding**: Solid's `omit(props, "variant", "size", ...)` + `{...rest}` spreads remaining DOM attributes onto the root element. Keep this spread-through behavior in the port — it's what lets consumers pass `onClick`, `aria-*`, `data-*` straight through.
7. **Keep the public prop API identical** across frameworks (same prop names, same variant/size string unions) so docs, Storybook stories, and design specs stay reusable without per-framework forks.

## 3. Framework-Specific Notes

### React
- Solid's `<Show>`/`<For>` → plain JS (`&&`, `.map`). Remember React needs a `key` on list items; solidUI's `<For>` doesn't require one (keyed by reference internally).
- `ref` callback pattern (`ref={(el) => { ... }}` as seen in `button/index.tsx`) maps directly to a React callback ref — no translation needed.
- Overlay components: use `createPortal` from `react-dom` inside a `useEffect`-mounted wrapper, matching the `mount={document.body}` default.

### Vue 3
- Prefer `<script setup>` + Composition API to stay close to Solid's function-body style.
- Solid's variant/size `Record<Variant, string>` maps become plain `const` objects referenced in `:class="VARIANT_CLASSES[props.variant]"`.
- `v-bind="rest"` is the Vue equivalent of solidUI's `omit(props, ...) + {...rest}` spread.

### Svelte 5
- Svelte 5 runes (`$state`, `$derived`, `$effect`, `$props`) map almost 1:1 to Solid's primitives — this is the easiest target framework to port to.
- Svelte has first-class scoped `<style>` blocks; you can still keep Tailwind classes as-is and skip local `<style>` unless replicating a `:global()` override.

## 4. Theme Tokens — Do This Once, Not Per-Component

Don't inline hex values during migration. Import `src/styles/theme.css` and `src/styles/base.css` as global stylesheets in the target project, keep using the semantic Tailwind utility classes (`bg-bg-surface`, `text-text-primary`, `border-border`, `primary-600`, `success-subtle-bg`, etc.) verbatim. This is what lets light/dark theme switching (`data-theme="dark"` attribute toggle) keep working without any per-component changes — see `../solidui-theme/SKILL.md` for the full token reference.

## 5. What NOT to Port Verbatim

- Solid-only control-flow components (`<Show>`, `<For>`, `<Switch>/<Match>`, `<Dynamic>`, `<Portal>`) — always replace with the target framework's equivalent, never ship a Solid shim into another framework's app.
- `onSettled` — this is solidUI's own helper (see `../solidui-reactivity/SKILL.md`), not a Solid core API; replace with the target framework's mount/effect lifecycle, not a 1:1 renamed import.
- `PolymorphicComponent`/`PrimitiveButtonProps` types from `src/types/` — these are Solid JSX typing helpers; rebuild the prop interface using the target framework's own JSX/prop typing (React's `ComponentPropsWithoutRef`, Vue's `defineProps`, Svelte's `$props()` typing).

## 6. Verification Checklist After Porting a Component

- [ ] Visual parity in both `data-theme="light"` and `data-theme="dark"` (toggle and compare against the original solidUI page).
- [ ] Overlay/portal components still escape `overflow-hidden` ancestors.
- [ ] Keyboard interaction parity (focus trap in modals/drawers, `Esc` to close, arrow-key navigation in selects/menus).
- [ ] Disabled/loading states still block interaction and apply the same opacity/pointer-events treatment.
- [ ] Spread-through props (`onClick`, `aria-*`, `data-*`, `class`) still reach the root DOM node.

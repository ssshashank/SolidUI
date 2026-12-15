---
name: solidui-theme
description: Style components and pages using solidUI's centralized theme system — light/dark modes, 7 palette presets (warm, slate, sage, rose, ocean, violet, ink), semantic CSS tokens, typography (Allo + Paper Mono), and syntax highlighting. Use when styling any component, fixing contrast issues, or adding new theme presets.
---

# solidUI Theme System & Design Tokens

## Hard Rules

1. **Never hardcode colors.** Do not use `bg-[#...]`, `text-[#...]`, `bg-white` (for surfaces), `text-neutral-*`, `bg-slate-*`, or `border-gray-*`. Always use semantic tokens.
2. **Write for both Light and Dark modes + all 7 Presets.** Every surface, border, and text token automatically switches when `[data-theme="light" | "dark"]` or `[data-preset="..."]` changes.
3. **Never add drop shadows to cards/panels.** solidUI uses flat border-driven elevation (`--shadow-sm/md/lg: none`, `border-border`, `border-border-strong`).
4. **Centralize new tokens in `src/styles/theme.css`.** Preset overrides live in `src/styles/themes/<preset>.css`.

## Theme Modes & Presets

Managed by `useTheme()` in `src/reactive/createTheme.ts`:

- **Modes (`ThemeMode`)**: `"dark"` (default) | `"light"` — persisted in `localStorage("solidui-theme")`.
- **Presets (`ThemePreset`)**:
  - `warm` (Default — Espresso & Honey Amber / Oat Paper & Terracotta)
  - `slate` (Cool Slate & Cobalt)
  - `sage` (Deep Forest & Emerald)
  - `rose` (Burgundy Charcoal & Crimson)
  - `ocean` (Marine Obsidian & Cyan Teal)
  - `violet` (Midnight Indigo & Amethyst)
  - `ink` (Carbon Monochrome & Alabaster)
- **FOUC Prevention**: `THEME_INIT_SCRIPT` in `src/Document.tsx` applies `data-theme`, `data-preset`, `.dark`/`.light`, and `color-scheme` before first paint.
- **Custom Dark Variant**: `@custom-variant dark (&:where([data-theme="dark"], [data-theme="dark"] *, .dark, .dark *));` enables `dark:` utilities to match `[data-theme="dark"]`.

## Semantic Token Reference

### Surfaces & Borders

| Token | Tailwind Class | Purpose |
| --- | --- | --- |
| `--color-bg-base` | `bg-bg-base` | Page / app canvas background |
| `--color-bg-surface` | `bg-bg-surface` | Cards, modals, drawers, popovers, inputs |
| `--color-bg-surface-2` | `bg-bg-surface-2` | Secondary controls, table headers, subtle wells |
| `--color-bg-surface-3` | `bg-bg-surface-3` | Hover states on surface-2, tracks, tooltips |
| `--color-border-subtle` | `border-border-subtle` | Inner dividers, section borders |
| `--color-border` | `border-border` | Standard card, input, button borders |
| `--color-border-strong` | `border-border-strong` | Floating overlays, focus/active emphasis |

### Text & Brand

| Token | Tailwind Class | Purpose |
| --- | --- | --- |
| `--color-text-primary` | `text-text-primary` | Headings, active labels, primary body |
| `--color-text-secondary` | `text-text-secondary` | Descriptions, inactive nav items |
| `--color-text-tertiary` | `text-text-tertiary` | Captions, placeholders, muted metadata |
| `--color-text-disabled` | `text-text-disabled` | Disabled controls only (avoid for readable labels) |
| `--color-text-link` | `text-text-link` | Links and inline citations |
| `--color-primary-500/600` | `bg-primary-600`, `text-primary-600 dark:text-primary-300` | Primary actions, active indicators |
| `--color-primary-subtle-*` | `bg-primary-subtle-bg`, `border-primary-subtle-border` | Active nav pills, selected chips |

### Status Tokens

Each status (`success`, `danger`, `warning`, `info`, `pending`, `halted`) provides:
- `bg-<status>-subtle-bg`
- `border-<status>-subtle-border`
- `text-<status>-subtle-text`
- Solid accent `bg-<status>-500`

### Typography, Radius & Syntax

- **Sans**: `--font-sans: "Allo", ui-sans-serif, system-ui, sans-serif` (preloaded in `src/Document.tsx`)
- **Mono**: `--font-mono: "Paper Mono", ...`
- **Tight Radii**: `--radius-sm` (3px) through `--radius-2xl` (8px); keep buttons/triggers `rounded-md` or `rounded-lg` rather than oversized pills unless semantically a badge/tag.
- **Code Blocks**: `bg-code-bg`, `text-code-text`, and `.code-preview-prism` tokens (`--syntax-comment`, `--syntax-tag`, `--syntax-string`, `--syntax-keyword`, `--syntax-function`, etc.) adapt automatically per preset and mode.

## Correct vs Incorrect Styling

| ❌ Never Write | ✅ Use Instead | Why |
| --- | --- | --- |
| `bg-white`, `bg-[#151619]`, `bg-neutral-900` | `bg-bg-base`, `bg-bg-surface`, `bg-bg-surface-2` | Breaks light/dark & 7 presets |
| `text-gray-500`, `text-neutral-400`, `text-[#fff]` | `text-text-primary`, `text-text-secondary`, `text-text-tertiary` | Breaks contrast across presets |
| `border-gray-200`, `border-neutral-800` | `border-border-subtle`, `border-border`, `border-border-strong` | Loses hairline contrast in light/dark |
| `shadow-md`, `shadow-lg`, `drop-shadow` | Flat surface step + `border-border` | Violates solidUI flat elevation |
| `text-primary-600` alone | `text-primary-600 dark:text-primary-300` (or `bg-primary-subtle-bg text-primary-600 dark:text-primary-300`) | Ensures dark-mode legibility |

```tsx
// Wrong: breaks in light mode and ignores theme presets
<div class="bg-[#151619] border-neutral-700 text-neutral-100 hover:bg-[#292929]" />

// Right: adapts across light/dark and all 7 presets
<div class="bg-bg-surface border-border text-text-primary hover:bg-bg-surface-2" />
```

## Programmatic Usage (`useTheme`) & SSR Hydration

```tsx
import { THEME_PRESETS, useTheme } from "../reactive/createTheme";

export function ThemeSwitcher() {
  const { theme, preset, isDark, toggleTheme, setPreset } = useTheme();

  return (
    <div class="flex items-center gap-2">
      <button type="button" onClick={toggleTheme}>
        Mode: {isDark() ? "Dark" : "Light"} ({theme()})
      </button>
      <select value={preset()} onChange={(e) => setPreset(e.currentTarget.value as any)}>
        {THEME_PRESETS.map((p) => (
          <option value={p.id}>{p.label}</option>
        ))}
      </select>
    </div>
  );
}
```

- `src/Document.tsx` runs `THEME_INIT_SCRIPT` synchronously in `<head>` before first paint so there is zero FOUC.
- `useTheme()` starts with SSR-matching defaults (`"dark"` / `"warm"`) and syncs `localStorage` inside `onSettled()` so SSG hydration never mismatches.

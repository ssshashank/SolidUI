---
name: solidui-typography
description: Design and implement readable typography in solidUI — Allo and Paper Mono pairing, type scale, tabular-nums for live counters, line-height hierarchy, and text contrast tokens across light/dark and all 7 presets. Use when styling headings, body copy, labels, code blocks, or numeric readouts in solidUI.
---

# solidUI Typography & Readability

## Operating Posture

Good UI typography disappears into clarity: scannable hierarchy, zero layout jitter on live numbers, and effortless legibility in both warm light paper and dark espresso/monochrome surfaces.

## Hard Rules

1. **Always pair `--font-sans` (`Allo`) with `--font-mono` (`Paper Mono`).** Both are preloaded in `src/Document.tsx` and mapped via `font-sans` / `font-mono`.
2. **Always use `tabular-nums` on changing numbers.** Timers (`TimePicker`), progress percentages (`Progress`), carousel indices (`1 / 3`), counts (`BottomActionBarCount`), and table metrics must not shift horizontally as digits change.
3. **Never use `text-text-disabled` for readable labels.** Reserve `text-text-disabled` strictly for disabled inputs/controls. Section headers and metadata use `text-text-secondary`, `text-text-tertiary`, or `text-primary-600 dark:text-primary-400`.
4. **Keep body line lengths comfortable (`max-w-2xl` / `65ch`).** Long prose blocks (`SkillViewer`, `InlineCitationPreview`, `EmptyState` descriptions) should never span an ultra-wide container edge-to-edge.
5. **Prefer semantic `<Text>` and `<Label>` primitives** over ad-hoc unstyled `<p>` or `<label>` tags.

## Type Scale & Line Height Tokens (`src/styles/theme.css`)

| Token | Value | Typical Use |
| --- | --- | --- |
| `--text-xs` | `0.75rem` (12px) | Controls, table cells, badges, compact UI copy |
| `--text-sm` | `0.8125rem` (13px) | Body copy, form inputs, descriptions |
| `--text-base` | `0.875rem` (14px) | Default prose, section subtitles |
| `--text-lg` / `--text-xl` | `1.125rem` / `1.25rem` | Card headings, modal/drawer titles |
| `--text-2xl` / `--text-3xl` | `1.5rem` / `2rem` | Page & component inspector titles (`tracking-tight`) |
| `--leading-tight` | `1.2` | Headings (`h1`–`h6`), badges, single-line pills |
| `--leading-snug` | `1.35` | Multi-line card titles, citation headings |
| `--leading-relaxed` | `1.65` | Prose paragraphs, code previews, skill docs |

## Practical Patterns

| Element | Recommended Classes |
| --- | --- |
| **Page Title** | `text-2xl font-bold tracking-tight text-text-primary sm:text-3xl` |
| **Section Eyebrow / Category** | `text-[10px] font-semibold uppercase tracking-wider text-primary-600 dark:text-primary-400` |
| **Live Counter / Index** | `font-mono text-xs tabular-nums text-text-secondary` |
| **Inline Code Pill** | `rounded border border-border-subtle bg-bg-surface-2 px-1 py-0.5 font-mono text-[11px]` |
| **Form Label** | `<Label for="id" style="font-medium text-text-primary">...</Label>` |

## Component & Numeric Readout Example

```tsx
import { Text } from "../components/_common/text";
import { Label } from "../components/_common/label";

export function MetricHeader(props: { count: number; elapsedMs: number }) {
  return (
    <div class="space-y-1">
      <span class="text-[10px] font-semibold uppercase tracking-wider text-primary-600 dark:text-primary-400">
        Telemetry
      </span>
      <h1 class="text-2xl font-bold tracking-tight text-text-primary sm:text-3xl">
        Active Workers
      </h1>
      <Text class="max-w-2xl leading-relaxed text-text-secondary">
        Live worker pool metrics rendered with Paper Mono and tabular numerals so counters never jitter.
      </Text>
      <div class="flex items-center gap-3 pt-1 font-mono text-xs tabular-nums text-text-secondary">
        <Label>Count: {props.count}</Label>
        <span>Latency: {props.elapsedMs.toFixed(1)}ms</span>
      </div>
    </div>
  );
}
```

## Contrast & Accessibility Rules

1. **Primary Body Copy**: Always use `text-text-primary` or `text-text-secondary` (meets WCAG AA across all 7 presets in both light and dark modes).
2. **Monospace Alignment**: Use `font-mono tabular-nums` for IP addresses, timestamps, sequence numbers, percentages, and file sizes.
3. **Avoid Hardcoded Hex Colors**: Never hardcode `#111` or `#fff` for text; always use semantic CSS tokens so light/dark and preset switches remain legible.
4. **Optical Alignment & Truncation**: Pair `leading-none whitespace-nowrap` on pills/badges, `min-w-0 truncate` on flex text containers, and `shrink-0` on adjacent icons so text never clips or wraps awkwardly.

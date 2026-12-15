---
title: Unicode Text Spinners
description: 40 curated braille, block & arrow glyph loaders with solid/gradient/cycle coloring and shimmering AI "Thinking…" labels.
category: Capabilities
order: 7
---

# Unicode Text Spinners

`<UnicodeSpinner />` (`src/components/_common/unicodeSpinner/index.tsx`) is a zero-dependency, text-based loading indicator. It animates fixed-width Unicode glyph frames on an interval, so surrounding text never shifts — no images, no SVG, ~0 layout cost.

## 40 Curated Variants

`UNICODE_SPINNER_CATEGORIES` groups every `name` into three families:

- **Braille (26)**: `braille`, `braillewave`, `dna`, `scan`, `rain`, `scanline`, `pulse`, `snake`, `sparkle`, `cascade`, `columns`, `orbit`, `breathe`, `waverows`, `checkerboard`, `helix`, `fillsweep`, `diagswipe`, `ring`, `bounce`, `heartbeat`, `equalizer`, `matrix`, `spiral`, `shimmer`, `typing`
- **Block & Box (7)**: `cursor`, `blocks`, `blockwave`, `shade`, `quadsnake`, `corners`, `tracer`
- **Arrows & Geometric (7)**: `chevrons`, `dash`, `compass`, `arc`, `halfmoon`, `diamond`, `line`

## Usage

```tsx
import { UnicodeSpinner } from "../components/_common/unicodeSpinner";

<UnicodeSpinner name="braille" label="Loading..." />
<UnicodeSpinner name="dna" color="#10b981" />
<UnicodeSpinner
  name="shimmer"
  label="Thinking…"
  shimmerLabel
  colorMode="gradient"
  colors={["#f0b27a", "#22d3ee"]}
/>
<UnicodeSpinner name="blockwave" colorMode="cycle" colors={["#3b82f6", "#8b5cf6", "#ec4899"]} />
```

## Coloring & Accessibility

- `colorMode="solid"` (default) uses `color`; `"gradient"` paints the glyph via a CSS `linear-gradient` text-clip across `colors`; `"cycle"` steps through `colors` once per animation frame.
- `shimmerLabel` sweeps a subtle highlight across the trailing `label` via the `.unicode-spinner-shimmer` CSS class (`src/styles/components.css`) — ideal for AI "Thinking…" states.
- Every spinner renders with `role="status"` and `aria-busy="true"` automatically.

Open `/components/unicode-spinner` to see all 40 variants animating live, grouped by family.

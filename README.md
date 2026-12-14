# solidUI

A Solid 2.0 + Tailwind CSS v4 + Motion (`motion.dev`) component library, interactive inspector, Motion Playground, Content Painting & Component Speed Lab, and AI Agent Skills suite.

## Highlights

- **50+ Solid 2.0 Components & Primitives** (`src/components/_common/`): Buttons, Inputs, Select, MultiSelect, DatePicker, TimePicker, Calendar, Table, VirtualizedTable (5,000+ rows), Drawer, Modal, Popover, ContextMenu, FileTree, PromptInput, InlineCitation, Resizable panels, Progress, Image, Skeleton, Sooner toasts, and more.
- **Interactive Inspector** (`/` & `/components/:slug`): Side-by-side live component previews, props/details documentation, import pills, and syntax-highlighted code snippets with copy + Sooner feedback.
- **Motion & Spring Playground** (`/motion`): Interactive sliders and live previews for Spring physics (`stiffness`, `damping`, `mass`, `delay`), SVG Cubic-Bezier curves, staggered sequences, keyframe loops, pointer gestures, and shared pill indicator glides.
- **Content Painting & Component Speed Lab** (`/performance`): Live browser Core Web Vitals (`FCP`, `LCP`, `CLS`, `INP`, `TTFB`), estimated Lighthouse score, resource timing breakdown, and live Solid 2.0 `flush()` component mount benchmarks.
- **Multi-Theme System** (`src/styles/`): Light & dark mode plus 7 palette presets (`Warm`, `Slate`, `Sage`, `Rose`, `Ocean`, `Violet`, `Ink`) powered by centralized CSS variables and `Allo` + `Paper Mono` typography.
- **Agent Skills** (`skills/*/SKILL.md` & `/skills`): Structured playbooks for components, theme tokens, typography, interface craft, responsiveness, Motion micro-interactions, Solid 2.0 reactivity, Lighthouse performance auditing, Speed Lab benchmarking, and Vitest diagnostics.

## Project Structure

```text
src/
├── components/_common/   # Accessible Solid 2.0 UI components
├── components/_icons/    # Custom + Lucide icon wrappers
├── inspector/            # Overview, ComponentInspector, MotionPlayground, PerformanceLab, SkillViewer
├── reactive/             # Theme, clipboard, media query, local ID, sync signal hooks
├── routes/               # File-system routes (/, /components/:slug, /motion, /performance, /skills)
├── styles/               # Centralized CSS tokens, light/dark themes, component styles
└── utils/                # Motion directives, cn helper, formatters
skills/                   # SKILL.md playbooks for AI coding agents
```

## Getting Started

```bash
bun install
bun run dev
```

Open [http://localhost:3000](http://localhost:3000) (or the active port printed by Vite) in your browser.

## Scripts

| Command | Description |
| --- | --- |
| `bun run dev` | Start Vite + Solid dev server with HMR |
| `bun run build` | Build production client and SSR bundles to `dist/` |
| `bun run serve` | Preview the production build locally |
| `./node_modules/.bin/tsc --noEmit` | Type-check all TypeScript files |
| `./node_modules/.bin/oxlint src` | Lint `src/` with Solid 2.0 & ESLint rules |
| `./node_modules/.bin/vitest run --maxWorkers=4` | Run the full Vitest + `@solidjs/diagnostics` suite |

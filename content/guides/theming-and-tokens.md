---
title: Theming & Semantic Tokens
description: Light/dark mode and 7 palette presets powered by CSS custom properties.
category: Design System
order: 3
---

# Theming & Semantic Tokens

solidUI uses centralized CSS custom properties in `src/styles/` so every component adapts seamlessly across light/dark modes and 7 palette presets (`warm`, `slate`, `sage`, `rose`, `ocean`, `violet`, `ink`).

## Core Token Groups

- **Surfaces**: `bg-bg-base`, `bg-bg-surface`, `bg-bg-surface-2`, `bg-bg-surface-3`
- **Text**: `text-text-primary`, `text-text-secondary`, `text-text-tertiary`, `text-text-disabled`
- **Borders**: `border-border-subtle`, `border-border`, `border-border-strong`
- **Semantic Accents**: `primary-*`, `success-*`, `warning-*`, `danger-*`, `info-*`

## Hydration-Safe Initialization

`src/Document.tsx` injects a tiny synchronous script in `<head>` to apply `data-theme` and `data-preset` before first paint, preventing flash of unstyled or wrong-theme content (FOUC).

---
title: Static Markdown & Build-Time SSG
description: How solidUI auto-discovers content/guides/*.md and prerenders all routes into static HTML.
category: Architecture
order: 2
---

# Static Markdown & Build-Time SSG

Just like Astro Content Collections, any `.md` file placed in `content/guides/` is automatically discovered at build time via `import.meta.glob` in `src/inspector/content.ts`.

## How It Works

1. **Author in Markdown**: Add a `.md` file with YAML frontmatter (`title`, `description`, `category`, `order`) inside `content/guides/`.
2. **Vite Build (`ssr: true`)**: Compiles both client hydration bundles (`dist/client/`) and the SSR handler (`dist/server/server.js`).
3. **SSG Prerender (`scripts/prerender.mjs`)**: Iterates over `/`, `/guides`, `/guides/:slug`, `/components/:slug`, `/skills/:slug`, `/motion`, `/performance`, and `/mcp`, writing full static `index.html` files into `dist/client/`.

## Performance Benefits

- **Instant FCP & LCP**: Browsers receive complete, styled HTML on the first HTTP byte.
- **Zero-server deployment**: Host `dist/client/` on any static CDN or edge network.
- **Offline PWA caching**: Service Worker (`public/sw.js`) caches full prerendered pages per route.

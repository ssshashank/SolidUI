---
name: solidui-pwa
description: Configure and maintain Progressive Web App (PWA) support in solidUI applications using Web App Manifest, Service Worker caching, offline fallbacks, install prompts, and the Solid 2.0 usePWA() reactive hook. Use when adding installability, offline caching, update prompts, or auditing PWA readiness.
---

# solidUI Progressive Web App (PWA)

## Overview

solidUI ships with zero-dependency PWA support built on standard Web APIs and Solid 2.0 reactivity:

| Layer | File | Responsibility |
| --- | --- | --- |
| **Manifest** | `public/manifest.webmanifest` | App identity, `standalone` display mode, theme/background colors, and icons |
| **Icons** | `public/icons/` | `icon-192.png`, `icon-512.png` (`any` + `maskable`), `apple-touch-icon.png` (`180x180`) |
| **Service Worker** | `public/sw.js` | Precaching, network-first navigations, stale-while-revalidate static assets, `SKIP_WAITING` |
| **Document Head** | `src/Document.tsx` | Manifest link, `theme-color` media queries, Apple web-app meta tags |
| **Reactive Hook** | `src/reactive/createPWA.ts` | `usePWA()` signals for online state, install prompt, and update lifecycle |

## `usePWA()` Hook API

Import from `src/reactive/createPWA.ts` and call inside `App.tsx` (or any component; initialization is singleton-guarded):

```tsx
import { Show } from "solid-js";
import { usePWA } from "./reactive/createPWA";

export function PWAStatusBar() {
  const { isOnline, canInstall, needRefresh, promptInstall, applyUpdate } = usePWA();

  return (
    <div class="flex items-center gap-2">
      <Show when={!isOnline()}>
        <span class="text-xs text-warning-subtle-text">Offline</span>
      </Show>
      <Show when={needRefresh()}>
        <button type="button" onClick={() => applyUpdate()}>
          Update available
        </button>
      </Show>
      <Show when={canInstall()}>
        <button type="button" onClick={() => void promptInstall()}>
          Install app
        </button>
      </Show>
    </div>
  );
}
```

### Returned Signals & Actions

- `isOnline()` — Reactive boolean synced with `navigator.onLine` and `online`/`offline` events.
- `canInstall()` — `true` when the browser fires `beforeinstallprompt` and the prompt has not been accepted yet.
- `isInstalled()` — `true` when running in `display-mode: standalone` or after `appinstalled`.
- `needRefresh()` — `true` when a new service worker is installed and waiting to activate.
- `offlineReady()` — `true` after the first service worker activates without a prior controller.
- `promptInstall()` — Triggers the deferred install prompt and resolves to `"accepted" | "dismissed" | "unavailable"`.
- `applyUpdate()` — Posts `{ type: "SKIP_WAITING" }` to the waiting worker and reloads on `controllerchange`.

## Caching Strategy (`public/sw.js`)

1. **Pre-cache (`install`)**: Caches `/`, `/manifest.webmanifest`, `/favicon.svg`, `/favicon.ico`, `/icons/*`, and `/fonts/*.woff2`.
2. **Navigations (`request.mode === "navigate"`)**: **Network-first**, updating the cache on HTTP `200` and falling back to the cached route or `/` when offline.
3. **Static Assets (`/assets/`, `/fonts/`, `/icons/`, `.js`, `.css`, `.woff2`, `.svg`, `.png`)**: **Stale-while-revalidate** — serves cached responses immediately while refreshing in the background.
4. **Dev & Diagnostics Bypass**: Never intercepts `/__solid/`, `/@`, `/node_modules/`, non-`GET` requests, or cross-origin requests.

## Icon Generation

Regenerate PNG icons from `public/favicon.svg` whenever the brand mark changes:

```bash
rsvg-convert -w 192 -h 192 public/favicon.svg -o public/icons/icon-192.png
rsvg-convert -w 512 -h 512 public/favicon.svg -o public/icons/icon-512.png
rsvg-convert -w 180 -h 180 public/favicon.svg -o public/icons/apple-touch-icon.png
```

## Verification & Checklist

- [ ] `public/manifest.webmanifest` defines `name`, `short_name`, `start_url`, `display: "standalone"`, and `192x192` + `512x512` (`any` and `maskable`) PNG icons.
- [ ] `src/Document.tsx` links `/manifest.webmanifest`, `/icons/apple-touch-icon.png`, and light/dark `theme-color` meta tags.
- [ ] Service worker only registers in production (`import.meta.env.PROD`) so Vite HMR is never cached in dev.
- [ ] Bump `CACHE_VERSION` in `public/sw.js` when changing `PRECACHE_URLS` or caching rules.
- [ ] Test installability and offline fallback against a production build (`vite build && vite preview`).

## Integrating Install & Update Controls in UI

```tsx
import { Show } from "solid-js";
import { usePWA } from "../reactive/createPWA";

export function PwaBanner() {
  const { canInstall, needRefresh, isOnline, promptInstall, applyUpdate } = usePWA();

  return (
    <div class="flex items-center gap-2 text-xs">
      <Show when={!isOnline()}>
        <span class="text-warning-subtle-text">Offline mode active</span>
      </Show>
      <Show when={canInstall()}>
        <button type="button" onClick={() => void promptInstall()}>Install App</button>
      </Show>
      <Show when={needRefresh()}>
        <button type="button" onClick={() => void applyUpdate()}>Update Ready</button>
      </Show>
    </div>
  );
}
```

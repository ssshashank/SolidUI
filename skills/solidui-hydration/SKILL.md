---
name: solidui-hydration
description: Implement and debug all Solid 2.0 hydration patterns in solidUI—SSR/SSG hydration, streaming <Loading> boundaries, <NoHydration>/<Hydration> islands, isServer/isHydrating() guards, and keyed hydration data.
---

# solidUI Solid 2.0 Hydration

Follow these patterns when building SSR/SSG-safe components and routes in **solidUI**.

## 1. Document & Entry Setup

- Always include `<HydrationScript />` from `@solidjs/web` inside `<head>` in `src/Document.tsx`.
- Synchronous pre-paint scripts (like `THEME_INIT_SCRIPT` for `data-theme` / `data-preset`) belong in `<head>` before `<HydrationScript />` so attributes exist before first paint without causing hydration mismatches.

## 2. Hydration Modes

- **Full SSR / SSG Hydration**: `renderToString` (or `scripts/prerender.mjs` SSG) + `hydrate(() => <App />, document)` via `@solidjs/vite-plugin` (`start: true, ssr: true`).
- **Streaming SSR**: `renderToStream` + `<Loading>` boundaries stream the shell immediately and hydrate async chunks as they resolve.
- **Partial / Island Hydration**: Wrap static regions in `<NoHydration>` and opt specific interactive islands back in with `<Hydration>` (both exported from `@solidjs/web` and `solid-js`).

## 3. Preventing Hydration Mismatches

1. **Match server & first client render**: Never branch initial JSX on `window`, `document`, `localStorage`, or random IDs without an `isServer` or post-hydration guard.
2. **Use `restoreOnClient()` (`src/reactive/restoreOnClient.ts`)**: Uses `isHydrating()` + `onSettled()` so persisted client state (filters, drafts, preferences) is restored right after hydration settles.
3. **Gate `<Portal>` components**:
   ```tsx
   <Show when={!isServer && typeof document !== "undefined"}>
     <Portal>...</Portal>
   </Show>
   ```
4. **Guard browser-only effects**: Start `createEffect` apply callbacks and `onSettled` handlers with `if (isServer) return;`.

## 4. Custom Server-to-Client Hydration Values

- On the server (`renderToString` or `renderToStream`), write keyed payloads via `getHydrationWriter()`.
- On the client during hydration, consume them with `takeHydrationValue(key)`.
- Check `isHydratable()` if writing inside code that may run under `<NoHydration>`.

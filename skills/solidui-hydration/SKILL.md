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

1. **Match server & first client render**: Never branch initial JSX on `window`, `document`, `navigator`, `localStorage`, or random IDs without an `isServer` or post-hydration guard. This includes **feature detection** (`"gpu" in navigator`, `"serviceWorker" in navigator`, etc.) — a capability check that's `false` during SSR (no `navigator`) but `true` on a real client browser is just as much a mismatch source as reading `window.innerWidth`, because it still makes a `<Show>`/conditional branch render *different markup* between the SSR pass and the client's first hydration pass.
2. **Use `restoreOnClient()` (`src/reactive/restoreOnClient.ts`)**: Uses `isHydrating()` + `onSettled()` so persisted client state (filters, drafts, preferences) is restored right after hydration settles.
3. **Gate `<Portal>` components**:
   ```tsx
   <Show when={!isServer && typeof document !== "undefined"}>
     <Portal>...</Portal>
   </Show>
   ```
4. **Guard browser-only effects**: Start `createEffect` apply callbacks and `onSettled` handlers with `if (isServer) return;`.
5. **Non-deterministic IDs/names rendered into DOM text or used as `<For>` keys must also match**: `Math.random()`-based defaults (a generated username, a client id) differ between the SSR pass and the client's hydration pass just like any other non-deterministic value. If the value is only used internally (never rendered, never a list key), it's harmless; if it IS rendered or keyed, use `createUniqueId()` instead of `Math.random()` — it's a hydration-synced counter that produces the *same* value on the server and the matching client hydration pass, because it's derived from the owner tree's structural position rather than randomness. See `createRealtimeConnection()`'s `clientId` in `src/reactive/createRealtime.ts` for the canonical before/after.

### Case study: `createWebGPU()`'s `supported` flag (`src/reactive/createWebGPU.ts`)

A real bug fixed in this repo, worth copying the shape of whenever gating UI on a client-only capability check:

```tsx
// ❌ Breaks hydration on any browser that DOES support the feature:
// SSR renders `supported() === false` (no `navigator` server-side) → fallback markup.
// The client's first hydration render calls the same function and gets `true`
// on a real browser → tries to hydrate a <canvas> where the server rendered
// text. Hard refresh (which actually runs hydration) breaks; client-side
// navigation (no SSR reconciliation involved) doesn't — so this bug is easy
// to miss in dev if you only ever test via SPA navigation.
function isWebGPUSupported() {
  return typeof navigator !== "undefined" && "gpu" in navigator;
}
return { supported: isWebGPUSupported, /* ... */ };

// ✅ Fixed: `supported` is a signal that starts `false` everywhere (matches
// SSR), and only flips to the real value inside `onSettled` — which runs
// once hydration has already attached, so the flip is a normal post-hydration
// reactive update, not a hydration-time structural mismatch.
const [supported, setSupported] = createSignal(false);
onSettled(() => setSupported(isWebGPUSupported()));
return { supported, /* ... */ };
```

**Checklist for any `createX()` primitive that feature-detects a browser API:**
- [ ] The returned "is this supported" accessor must be a **signal starting at the SSR-safe default** (usually `false`), not a plain function that re-evaluates the browser check on every call.
- [ ] The real check runs once inside `onSettled` (or another post-mount hook), not inline during the component's synchronous render/setup.
- [ ] Any `<Show>`/conditional in a consuming component that renders different markup per this flag will then render the *same* branch on SSR and the client's first hydration pass — confirm with a hard refresh in a real browser that supports the feature, not just a client-side navigation (SPA nav never hits this class of bug) and not just a browser/headless environment that *lacks* the feature (that path only ever exercises the always-`false` branch and can't catch the mismatch either).

## 4. Custom Server-to-Client Hydration Values

- On the server (`renderToString` or `renderToStream`), write keyed payloads via `getHydrationWriter()`.
- On the client during hydration, consume them with `takeHydrationValue(key)`.
- Check `isHydratable()` if writing inside code that may run under `<NoHydration>`.

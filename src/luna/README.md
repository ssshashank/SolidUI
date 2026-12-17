# Luna kit for solidUI

Renders a compiled Luna artifact (`luna build doc.json --registry registry/solidui/manifest.json -o artifact.json`) with solidUI components.

```tsx
import { LunaRenderer } from "./luna/LunaRenderer";
<LunaRenderer artifact={artifact} onNavigate={(to) => navigate(to)} />
```

- `runtime.ts`: state (one signal per declared state + a synchronous mirror for handlers), expression evaluation, actions. No UI imports.
- `components.tsx`: one function per registry component. Add a component here and in `registry/solidui/source.json` (Luna repo).
- All 23 registry components are implemented. A component name the kit does not know renders a visible placeholder instead of crashing.
- Dates are YYYY-MM-DD strings (local time). DatePicker supports modes `single` and `month`.
- An artifact is immutable; mount a new `<LunaRenderer>` to show another.
- Tests: `bunx vitest run src/luna`. Fixtures in `fixtures/` are compiled by the Luna CLI from `spec/examples/solidui-*.json`.

## Gallery (`/luna`)
`gallery.json` is generated, not hand-written: in the Luna repo run `node registry/solidui/gallery.mjs --out <solidUI>/src/luna/gallery.json`.
It compiles one example per component (`registry/solidui/examples.mjs`) against the manifest, so an example that stops compiling fails there.
`gallery.test.tsx` checks the gallery covers exactly the components in `public/luna/manifest.json`.

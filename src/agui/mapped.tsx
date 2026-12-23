import type { JSX } from "@solidjs/web/jsx-runtime";
import { plansFor } from "./web/src/mapping.js";
import { componentFrom, type Ok } from "./mapped-core";
import type { Ctx } from "./components";

/**
 * The Solid half of the generic adapter. The framework-free half (./web/src/mapping.js, from agui/packages/web) reads the manifest's
 * `implementations["web/solid"]` table and makes a plan; this file only turns a plan into a Solid component:
 * find the library component, give it the AGUI props as reactive getters, wire its callbacks to AGUI events.
 * Components whose mapping says `adapter: "custom"`, or that cannot be described by a table, stay hand-written in components.tsx.
 */
const modules = import.meta.glob("../components/_common/*/index.tsx", { eager: true }) as Record<string, Record<string, unknown>>;
// a mapping's "import" is relative to src/: "components/_common/button"
const moduleFor = (id: string) => modules[`../${id}/index.tsx`];

export function mappedComponent(plan: Ok, takesChildren: boolean): (c: Ctx) => JSX.Element {
  return componentFrom(moduleFor(plan.module), plan, takesChildren);
}

/** Every component of a manifest that a table can describe, as Solid components. The rest are listed in `skipped` with the reason. */
export function buildMappedKit(manifest: Parameters<typeof plansFor>[0], target = "web/solid") {
  const kit: Record<string, (c: Ctx) => JSX.Element> = {};
  const skipped: Record<string, string> = {};
  for (const [name, plan] of Object.entries(plansFor(manifest, target))) {
    if (!plan.ok) { skipped[name] = plan.reason; continue; }
    const allow = (manifest.components[name] as { children?: { allow?: unknown } }).children?.allow;
    kit[name] = mappedComponent(plan, allow !== "none");
  }
  return { kit, skipped };
}

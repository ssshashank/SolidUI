import { Dynamic } from "@solidjs/web";
import type { JSX } from "@solidjs/web/jsx-runtime";
import { coerce, payloadFor, plansFor, resolveExport, type Plan } from "./web/src/mapping.js";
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

type Ok = Extract<Plan, { ok: true }>;

export function mappedComponent(plan: Ok, takesChildren: boolean): (c: Ctx) => JSX.Element {
  const mod = moduleFor(plan.module);
  const Lib = mod && resolveExport(mod, plan.export);
  if (!Lib) throw new Error(`${plan.name}: '${plan.export}' not found in ${plan.module}`);
  return (c) => {
    const props: Record<string, unknown> = { ...plan.fixed };
    // getters, so each AGUI prop is read where the library component uses it and tracks the state behind it
    for (const p of plan.props) Object.defineProperty(props, p.to, { enumerable: true, get: () => coerce(p.type, c.p(p.agui)) });
    for (const e of plan.events) props[e.callback] = (...args: unknown[]) => c.emit(e.agui, payloadFor(e.fields, args));
    if (plan.childrenFrom) {
      const from = plan.childrenFrom;
      Object.defineProperty(props, "children", { enumerable: true, get: () => coerce("string", c.p(from)) ?? "" });
    } else if (takesChildren) Object.defineProperty(props, "children", { enumerable: true, get: () => c.children });
    return <Dynamic component={Lib as (p: Record<string, unknown>) => JSX.Element} {...props} />;
  };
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

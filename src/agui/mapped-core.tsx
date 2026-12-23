import { Dynamic } from "@solidjs/web";
import type { JSX } from "@solidjs/web/jsx-runtime";
import { coerce, payloadFor, resolveExport, type Plan } from "./web/src/mapping.js";
import type { Ctx } from "./components";

export type Ok = Extract<Plan, { ok: true }>;

/** The same, from a library module already loaded (the AGUI kit bundle loads each module only when a page needs it: kit-lazy.ts). */
export function componentFrom(mod: Record<string, unknown> | undefined, plan: Ok, takesChildren: boolean): (c: Ctx) => JSX.Element {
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

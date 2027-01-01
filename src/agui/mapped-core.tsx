import { Dynamic } from "@solidjs/web";
import type { JSX } from "@solidjs/web/jsx-runtime";
import { coerce, payloadFor, resolveExport, type Plan } from "./web/src/mapping.js";
import type { Ctx } from "./components";
import { own } from "./components-shared";

export type Ok = Extract<Plan, { ok: true }>;

/** What an event without a value of its own means for a prop, where the document does not handle it (see `own`). */
const MEANS: Record<string, [prop: string, value: unknown]> = { dismiss: ["open", false], close: ["open", false], approve: ["state", "approved"], deny: ["state", "denied"] };
/** An event that takes one entry out of a list prop (Activity's dismiss). */
const LEAVES: Record<string, string> = { dismiss: "items" };

/** The same, from a library module already loaded (the AGUI kit bundle loads each module only when a page needs it: kit-lazy.ts). */
export function componentFrom(mod: Record<string, unknown> | undefined, plan: Ok, takesChildren: boolean): (c: Ctx) => JSX.Element {
  const Lib = mod && resolveExport(mod, plan.export);
  if (!Lib) throw new Error(`${plan.name}: '${plan.export}' not found in ${plan.module}`);
  return (c) => {
    const props: Record<string, unknown> = { ...plan.fixed };
    // the prop an event changes: `value` for a change that carries a value, `open` for a close
    const changed = (e: Ok["events"][number]) => plan.props.map((p) => p.agui).find((p) => e.fields.includes(p) || MEANS[e.agui]?.[0] === p || LEAVES[e.agui] === p);
    const held = new Map(plan.events.flatMap((e) => changed(e) ?? []).map((p) => [p, own(c, p)]));
    // getters, so each AGUI prop is read where the library component uses it and tracks the state behind it
    for (const p of plan.props) Object.defineProperty(props, p.to, { enumerable: true, get: () => coerce(p.type, held.has(p.agui) ? held.get(p.agui)!.value() : c.p(p.agui)) });
    for (const e of plan.events)
      props[e.callback] = (...args: unknown[]) => {
        const payload = payloadFor(e.fields, args) as Record<string, unknown> | undefined;
        const prop = changed(e);
        if (prop && prop === LEAVES[e.agui]) {
          const list = held.get(prop)!;
          const all = list.value();
          list.send(e.agui, payload, Array.isArray(all) ? all.filter((x) => String(x?.id) !== String(payload?.id)) : all, true);
        } else if (prop) held.get(prop)!.send(e.agui, payload, payload && prop in payload ? payload[prop] : MEANS[e.agui][1]);
        else c.emit(e.agui, payload);
      };
    if (plan.childrenFrom) {
      const from = plan.childrenFrom;
      Object.defineProperty(props, "children", { enumerable: true, get: () => coerce("string", c.p(from)) ?? "" });
    } else if (takesChildren) Object.defineProperty(props, "children", { enumerable: true, get: () => c.children });
    return <Dynamic component={Lib as (p: Record<string, unknown>) => JSX.Element} {...props} />;
  };
}

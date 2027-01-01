import { createSignal, untrack } from "solid-js";
import type { JSX } from "@solidjs/web/jsx-runtime";

/** What every AGUI component implementation receives: reactive prop readers, event runners, rendered children. */
export interface Ctx {
  /** Read a prop. Call inside JSX or a memo so it tracks the state it depends on. */
  p: (name: string) => any;
  /** Run the actions attached to an event, with the event payload. False: the document does not handle this event. */
  emit: (event: string, payload?: Record<string, unknown>) => boolean | void;
  children: JSX.Element;
  /** The children one by one, for a component that wraps or separates them. Empty where the host does not provide it. */
  parts?: JSX.Element[];
}

/**
 * A prop that the person changes. As a rule the document hears the event and gives the new value back. Where it does not (a component
 * just put on a page, joined to no state) the component keeps the value itself, until the document gives another one.
 */
export const own = (c: Ctx, prop: string) => {
  const [mine, setMine] = createSignal<{ value: unknown; of: unknown } | undefined>(undefined);
  return {
    value: (): any => {
      const given = c.p(prop);
      const m = mine();
      return m && m.of === given ? m.value : given;
    },
    send: (event: string, payload: Record<string, unknown> | undefined, value: unknown, onlyAlone = false) => {
      const of = untrack(() => c.p(prop));
      if (c.emit(event, payload) === false || (of === undefined && !onlyAlone)) setMine({ value, of });
    },
  };
};

export const str = (v: unknown) => (v == null ? "" : String(v));
export const pad = (n: number) => String(n).padStart(2, "0");
/** AGUI carries dates as YYYY-MM-DD strings. Parsed and formatted in local time so the day never shifts with the time zone. */
export const parseDate = (v: unknown): Date | null => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(str(v));
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : null;
};
export const formatDate = (d: Date | null) => (d ? `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` : "");

/** A list prop as plain objects; anything else is an empty list. */
export const rows = (v: unknown): Record<string, any>[] => (Array.isArray(v) ? v.filter((x) => x && typeof x === "object") : []);

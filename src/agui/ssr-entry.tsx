import { NoHydration, renderToString, ssr } from "@solidjs/web";
import type { JSX } from "@solidjs/web/jsx-runtime";
import type { Ctx } from "./components";
import MAPPED from "virtual:agui-mapped";
import { HAND_WRITTEN } from "./components";
import { componentFrom, type Ok } from "./mapped-core";
import { writeFirstHtml } from "../utils/firstHtml";
import "./ssr-shims";

/**
 * The AGUI kit as text: the HTML a component has when it is first drawn, for the page `agui build` writes, so a visitor sees the page as
 * it is before any script has run. `agui` runs this file itself, in a small JavaScript engine inside the program (no Node, no DOM); see
 * vite.agui-ssr.config.ts. The page's script then draws the same page again out of sight and puts it in this one's place, so what
 * this writes has the shape solidAdapt.tsx builds: the component in one `display: contents` wrapper, its children in another.
 */
writeFirstHtml();

// as in kit.ts: the components the mapping table describes, and the hand-written ones, which win
const KIT: Record<string, (c: Ctx) => JSX.Element> = {
  ...Object.fromEntries(Object.entries(MAPPED).map(([name, m]) => [name, componentFrom(m.module, m.plan as Ok, m.children)])),
  ...HAND_WRITTEN,
};
const raw = (html: string) => ssr([html]) as unknown as JSX.Element;
const OPEN = '<div style="display: contents;">';

/**
 * One component. `props` is a JSON object, `kids` how many children it has: `\u0001*\u0002` stands where all of them go and `\u0001<i>\u0002`
 * where the one with number i goes (agui puts them there). A component that cannot be drawn throws.
 */
export function draw(name: string, props: string, kids: number, id: string): string {
  const values = JSON.parse(props) as Record<string, unknown>;
  const impl = KIT[name];
  if (!impl) throw new Error(`the kit has no ${name}`);
  const ctx = {
    p: (prop: string) => values[prop],
    emit() {},
    children: raw(`${OPEN}\u0001*\u0002</div>`),
    parts: Array.from({ length: kids }, (_, i) => raw(`\u0001${i}\u0002`)),
  } as unknown as Ctx;
  // NoHydration: no keys and no scripts for Solid in the text; the live page does not use them, nor the comments that mark its places
  const html = renderToString(() => <NoHydration>{impl(ctx)}</NoHydration>, { noScripts: true, renderId: id });
  // half an emoji (the initials of a name that starts with one) is no text
  return `${OPEN}${html.replace(/<!--.*?-->/gs, "").replace(/\p{Surrogate}/gu, "\ufffd")}</div>`;
}

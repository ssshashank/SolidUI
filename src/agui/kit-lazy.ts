import "./agui-core.css";
import "./agui-classes.css";
// built by the agui-kit-index plugin in vite.agui-kit.config.ts: the plan of every component the mapping table describes, and which
// hand-written file holds each hand-written one (a hand-written component wins over a mapped one of the same name, as in kit.ts)
import index from "virtual:agui-kit-index";
import type { JSX } from "@solidjs/web/jsx-runtime";
import type { Ctx } from "./components";
import { componentFrom, type Ok } from "./mapped-core";
import { adapt } from "./solidAdapt";
import { preload } from "./lazy-part";
import { firstDrawing } from "./first-drawing";

/**
 * The AGUI kit bundle: the same components as solidHost.tsx, but each one's code is loaded only when a page uses it. `solidKit` has a key
 * for every component, and `solidKit.load(names)` (the AGUI host calls it before it draws a page) fetches the library modules those names
 * need. A page with a Navbar, a Button and a Card loads those, not the Kanban, the editor or the video player.
 */
type Impl = (c: Ctx) => JSX.Element;
type Factory = ReturnType<typeof adapt>;

// one chunk per library module: components/_common/<name>/index.tsx (a few are index.ts)
const libs = import.meta.glob(["../components/_common/*/index.tsx", "../components/_common/*/index.ts"]) as Record<string, () => Promise<Record<string, unknown>>>;
// the hand-written components, one chunk per file (each file imports the library pieces it draws with)
const handFiles: Record<string, () => Promise<Record<string, Impl>>> = {
  basic: () => import("./components-basic").then((m) => m.BASIC),
  forms: () => import("./components-forms").then((m) => m.FORMS),
  overlays: () => import("./components-overlays").then((m) => m.OVERLAYS),
  core: () => import("./components-core").then((m) => m.CORE),
  extra: () => import("./components-extra").then((m) => m.EXTRA),
  landing: () => import("./components-landing").then((m) => m.LANDING),
};

const plans = index.plans as Record<string, { plan: Ok; children: boolean }>;
const hand = index.hand as Record<string, { file: keyof typeof handFiles; mods: string[] }>;
const lib = (dir: string) => (libs[`../components/_common/${dir}/index.tsx`] ? `../components/_common/${dir}/index.tsx` : `../components/_common/${dir}/index.ts`);
const ready = new Map<string, Factory>();

async function load(names: Iterable<string>): Promise<void> {
  const want = [...new Set(names)].filter((n) => !ready.has(n) && (n in hand || n in plans));
  const files = new Map<string, Promise<Record<string, Impl>>>();
  const mods = new Map<string, Promise<Record<string, unknown>>>();
  const parts: Promise<unknown>[] = [];
  for (const n of want) {
    if (n in hand) {
      const { file: f, mods: deps } = hand[n];
      if (!files.has(f)) files.set(f, handFiles[f]());
      // the library pieces it draws with, ready before the page is drawn (lazy-part.tsx)
      for (const d of deps) if (libs[lib(d)]) parts.push(preload(d, libs[lib(d)]));
    } else {
      const key = `../${plans[n].plan.module}/index.tsx`;
      if (!libs[key]) throw new Error(`${n}: no library module ${plans[n].plan.module}`);
      if (!mods.has(key)) mods.set(key, libs[key]());
    }
  }
  await Promise.all(parts);
  const [fileTables, modTables] = await Promise.all([
    Promise.all([...files].map(async ([f, p]) => [f, await p] as const)),
    Promise.all([...mods].map(async ([k, p]) => [k, await p] as const)),
  ]);
  const fileOf = Object.fromEntries(fileTables);
  const modOf = Object.fromEntries(modTables);
  for (const n of want) {
    if (ready.has(n)) continue;
    if (n in hand) {
      const impl = fileOf[hand[n].file]?.[n];
      if (!impl) throw new Error(`${n}: not in the hand-written file '${hand[n].file}'`);
      ready.set(n, adapt(impl));
    } else {
      const { plan, children } = plans[n];
      ready.set(n, adapt(componentFrom(modOf[`../${plan.module}/index.tsx`], plan, children)));
    }
  }
}

const names = new Set([...Object.keys(plans), ...Object.keys(hand)]);
export const solidKit: Record<string, Factory> = Object.fromEntries(
  [...names].sort().map((n) => [
    n,
    (host: Parameters<Factory>[0]) => {
      const f = ready.get(n);
      if (!f) throw new Error(`solidKit: ${n} is not loaded yet; await solidKit.load([...names]) first (the AGUI host does)`);
      return f(host);
    },
  ]),
);
// not a component: kept out of Object.keys(solidKit), so the keys stay the component names
Object.defineProperty(solidKit, "load", { value: load, enumerable: false });
// the host calls it when it draws a page that is on the screen already (first-drawing.ts)
Object.defineProperty(solidKit, "first", { value: firstDrawing, enumerable: false });

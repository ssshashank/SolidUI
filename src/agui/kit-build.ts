// Build-time helpers of the AGUI kit bundle (vite.agui-kit.config.ts), here so kit-build.test.ts can check them against the real files.
// Plain TypeScript, no browser and no Vite: they read the hand-written component files as text.

export const HAND_FILES = [["components-basic.tsx", "basic"], ["components-forms.tsx", "forms"], ["components-overlays.tsx", "overlays"], ["components-core.tsx", "core"], ["components-extra.tsx", "extra"], ["components-landing.tsx", "landing"]] as const;
export const LIB_IMPORT = /^import (?:([A-Za-z_$][\w$]*)\s*,?\s*)?(?:\{([^}]*)\})? from "\.\.\/components\/_common\/([\w-]+)";$/gm;
const isComponent = (n: string) => /^[A-Z]/.test(n);

/**
 * The value imports of a library module, if every one is a component that is only drawn (<Kanban />). The import stays as it is when one
 * is a hook or a function (useTabs), or is used for its parts (Modal.Root, Avatar.Image: `src` is the file, to look for "Name.").
 */
export function lazyImport(def: string | undefined, braces: string | undefined, src = ""): { local: string; name: string }[] | null {
  const out: { local: string; name: string }[] = [];
  if (def) out.push({ local: def, name: "default" });
  for (const raw of (braces ?? "").split(",").map((x) => x.trim()).filter(Boolean)) {
    if (raw.startsWith("type ")) continue;
    const [name, local = name] = raw.split(/\s+as\s+/);
    out.push({ local, name });
  }
  const parts = (n: string) => new RegExp(`(?<![\\w$.])${n.replace(/\$/g, "\\$")}\\.`).test(src);
  return out.length && out.every((x) => isComponent(x.local) && !parts(x.local)) ? out : null;
}

/** For each key of a hand-written table ("  Navbar: (c) =>"): the library modules it draws with, also through the file's helper functions. */
export function handDeps(src: string): Record<string, string[]> {
  const lazy = new Map<string, string>(); // local name -> module dir
  for (const m of src.matchAll(LIB_IMPORT)) for (const x of lazyImport(m[1], m[2], src) ?? []) lazy.set(x.local, m[3]);
  // top-level helpers: "function X" / "const X =" up to the next top-level line
  const helpers = new Map<string, string>();
  const tops = [...src.matchAll(/^(?:export )?(?:async )?(?:function|const) ([A-Za-z_$][\w$]*)/gm)];
  tops.forEach((m, i) => helpers.set(m[1], src.slice(m.index, tops[i + 1]?.index ?? src.length)));
  const idents = (text: string) => new Set(text.match(/[A-Za-z_$][\w$]*/g) ?? []);
  const depsOf = (text: string, seen = new Set<string>()): Set<string> => {
    const out = new Set<string>();
    for (const id of idents(text)) {
      if (lazy.has(id)) out.add(lazy.get(id)!);
      else if (helpers.has(id) && !seen.has(id)) {
        seen.add(id);
        for (const d of depsOf(helpers.get(id)!, seen)) out.add(d);
      }
    }
    return out;
  };
  const keys = [...src.matchAll(/^ {2}([A-Z][A-Za-z0-9]*): /gm)];
  const result: Record<string, string[]> = {};
  keys.forEach((m, i) => {
    const end = keys[i + 1]?.index ?? src.indexOf("\n};", m.index);
    result[m[1]] = [...depsOf(src.slice(m.index, end))].sort();
  });
  return result;
}

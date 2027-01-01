import fs from "node:fs";
import solid from "@solidjs/vite-plugin";
import * as lucide from "lucide";
import path from "node:path";
import { defineConfig, type Plugin } from "vite";
import { plansFor } from "./src/agui/web/src/mapping.js";

const here = path.dirname(new URL(import.meta.url).pathname);

/**
 * virtual:agui-mapped for src/agui/ssr-entry.tsx: the components the manifest's mapping table describes, each with its library module.
 * Worked out here, so the file holds neither the manifest nor a module no page can draw.
 */
function mapped(): Plugin {
  const id = "virtual:agui-mapped";
  return {
    name: "agui-kit-mapped",
    resolveId: (s) => (s === id ? "\0" + id : undefined),
    load(s) {
      if (s !== "\0" + id) return;
      const manifest = JSON.parse(fs.readFileSync(path.join(here, "public/agui/manifest.json"), "utf8"));
      const plans = (Object.entries(plansFor(manifest, "web/solid")) as [string, { ok: boolean; module: string }][]).filter(([, plan]) => plan.ok);
      const imports = plans.map(([, plan], i) => `import * as m${i} from ${JSON.stringify(path.join(here, "src", plan.module, "index.tsx"))};`);
      const rows = plans.map(([name, plan], i) => `${JSON.stringify(name)}: { module: m${i}, plan: ${JSON.stringify(plan)}, children: ${manifest.components[name]?.children?.allow !== "none"} }`);
      return `${imports.join("\n")}\nexport default { ${rows.join(",\n")} };`;
    },
  };
}

/** Nothing moves in a text: the animation package is not in it. */
function noMotion(): Plugin {
  return {
    name: "agui-kit-no-motion",
    enforce: "pre",
    resolveId: (s) => (s === "motion" ? "\0no-motion" : undefined),
    load: (s) => (s === "\0no-motion" ? "const stop = () => {}; export const animate = () => ({ stop, finished: Promise.resolve() }); export const hover = () => stop; export const press = () => stop; export const prefersReducedMotion = { current: null }; export const initPrefersReducedMotion = stop;" : undefined),
  };
}

/** kit-icons.txt: every icon of lucide, one on a line: its name, a tab, its shapes as JSON. `agui` looks one up when a page draws it. */
function iconList(): Plugin {
  return {
    name: "agui-kit-icons",
    generateBundle() {
      const lines = Object.entries(lucide.icons).map(([name, node]) => `${name}\t${JSON.stringify(node)}\n`);
      this.emitFile({ type: "asset", fileName: "kit-icons.txt", source: lines.join("") });
    },
  };
}

// bunx vite build -c vite.agui-ssr.config.ts  ->  dist-agui-ssr/kit-ssr.js: the kit that writes HTML text (src/agui/ssr-entry.tsx), one
// file with everything in it but the icons, for the JavaScript engine inside `agui`. The page never loads it.
export default defineConfig({
  plugins: [mapped(), noMotion(), iconList(), solid({ ssr: true, extensions: [".jsx", ".tsx"] })],
  define: { "process.env.NODE_ENV": JSON.stringify("production") },
  resolve: { alias: [{ find: /^.*\/_icons\/lucide$/, replacement: path.join(here, "src/agui/lucide-ssr.tsx") }] },
  ssr: { noExternal: true, target: "webworker" },
  build: {
    ssr: "src/agui/ssr-entry.tsx",
    outDir: "dist-agui-ssr",
    copyPublicDir: false,
    emptyOutDir: true,
    minify: true,
    target: "es2022",
    rollupOptions: { output: { codeSplitting: false, entryFileNames: "kit-ssr.js", format: "es" } },
  },
});

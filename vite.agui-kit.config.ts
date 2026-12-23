import fs from "node:fs";
import path from "node:path";
import tailwindcss from "@tailwindcss/vite";
import solid from "@solidjs/vite-plugin";
import { defineConfig, type Plugin } from "vite";
import { plansFor } from "./src/agui/web/src/mapping.js";
import { HAND_FILES, LIB_IMPORT, handDeps, lazyImport } from "./src/agui/kit-build";

const here = path.dirname(new URL(import.meta.url).pathname);

/**
 * virtual:agui-kit-index for src/agui/kit-lazy.ts, worked out while the kit is built so the page downloads neither the manifest nor
 * code it does not draw: the plan of every component the manifest's mapping table describes, and which file holds each hand-written one.
 */
function kitIndex(): Plugin {
  const id = "virtual:agui-kit-index";
  return {
    name: "agui-kit-index",
    resolveId: (s) => (s === id ? "\0" + id : undefined),
    load(s) {
      if (s !== "\0" + id) return;
      const manifest = JSON.parse(fs.readFileSync(path.join(here, "public/agui/manifest.json"), "utf8"));
      const plans: Record<string, { plan: unknown; children: boolean }> = {};
      for (const [name, plan] of Object.entries(plansFor(manifest, "web/solid")) as [string, { ok: boolean }][]) {
        if (plan.ok) plans[name] = { plan, children: manifest.components[name]?.children?.allow !== "none" };
      }
      // every hand-written component: its file, and the library modules it draws with (so kit-lazy.ts loads them before the page is drawn)
      const hand: Record<string, { file: string; mods: string[] }> = {};
      for (const [file, part] of HAND_FILES) {
        const src = fs.readFileSync(path.join(here, "src/agui", file), "utf8");
        for (const [name, mods] of Object.entries(handDeps(src))) hand[name] = { file: part, mods };
      }
      return `export default ${JSON.stringify({ plans, hand })};`;
    },
  };
}

/** In the hand-written files, a library component's import becomes lazyPart(...) (lazy-part.tsx): its module loads when a page needs it. */
function lazyParts(): Plugin {
  return {
    name: "agui-kit-lazy-parts",
    enforce: "pre",
    transform(code, id) {
      const file = path.basename(id.split("?")[0]);
      if (!HAND_FILES.some(([f]) => f === file)) return;
      let changed = false;
      const out = code.replace(LIB_IMPORT, (line, def, braces, dir) => {
        const parts = lazyImport(def, braces, code);
        if (!parts) return line;
        changed = true;
        const types = (braces ?? "").split(",").map((x: string) => x.trim()).filter((x: string) => x.startsWith("type "));
        const keep = types.length ? `import { ${types.join(", ")} } from "../components/_common/${dir}";\n` : "";
        return keep + parts.map((x) => `const ${x.local} = __lazyPart(${JSON.stringify(dir)}, () => import("../components/_common/${dir}"), ${JSON.stringify(x.name)});`).join("\n");
      });
      return changed ? `import { lazyPart as __lazyPart } from "./lazy-part";\n${out}` : undefined;
    },
  };
}

// bun run build:agui-kit  ->  dist-agui-kit/agui-kit.js + agui-kit.css + chunks/ (the real solidUI components for AGUI, each loaded when a page uses it)
export default defineConfig({
  plugins: [kitIndex(), lazyParts(), solid({ extensions: [".jsx", ".tsx"] }), tailwindcss()],
  define: { "process.env.NODE_ENV": JSON.stringify("production") },
  resolve: {
    // the kit's LucideIcon loads lucide's table of icons when an icon is first drawn, not with the page
    alias: [{ find: /^.*\/_icons\/lucide$/, replacement: path.join(here, "src/agui/lucide-lazy.tsx") }],
  },
  build: {
    target: "esnext",
    outDir: "dist-agui-kit",
    copyPublicDir: false,
    emptyOutDir: true,
    cssCodeSplit: false,
    lib: { entry: "src/agui/kit-entry.ts", formats: ["es"], fileName: () => "agui-kit.js" },
    rollupOptions: { output: { assetFileNames: "agui-kit[extname]", chunkFileNames: "chunks/[name]-[hash].js" } },
  },
});

#!/usr/bin/env node
// Builds public/agui/manifest.json (solidUI's AGUI registry) from agui/registry/source.json and checks every mapped Solid prop against solidUI's catalog.ts.
// Usage: node agui/registry/build.mjs [--catalog <path to catalog.ts>] [--out <manifest path>]
// A mapped prop that is in neither the component's TypeScript props nor the catalog fails the build (drift check). "$children", "$class" and "$none"
// are implementation instructions (text child / utility classes / composed by the kit), not catalog props.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { readComponentProps } from "./ts-props.mjs";
const here = path.dirname(fileURLToPath(import.meta.url));
const arg = (n, d) => (process.argv.includes(n) ? process.argv[process.argv.indexOf(n) + 1] : d);
const catalogPath = path.resolve(here, arg("--catalog", "../../src/inspector/catalog.ts"));
const { COMPONENT_CATALOG } = await import(catalogPath);
const bySlug = new Map(COMPONENT_CATALOG.map((c) => [c.slug, c]));
const src = JSON.parse(fs.readFileSync(path.join(here, "source.json"), "utf8"));
const problems = [];
const names = (p) => p.name.replace(/\([^)]*\)/g, "").split("/").map((s) => s.trim()).filter(Boolean);
for (const [comp, m] of Object.entries(src.implementations["web/solid"].components)) {
  if (!src.components[comp]) { problems.push(`${comp}: mapped but not in components`); continue; }
  for (const p of Object.keys(src.components[comp].props)) if (!(p in m.props)) problems.push(`${comp}.${p}: no mapping (use "$none" if the kit composes it)`);
  if (m.slug === null) continue;
  const entry = bySlug.get(m.slug);
  if (!entry) { problems.push(`${comp}: slug '${m.slug}' not in catalog`); continue; }
  const known = new Set(entry.props.flatMap(names));
  // the component's own TypeScript props are the truth; catalog.ts is documentation and can lag behind
  let tsRead = false;
  if (m.import) { try { for (const p of readComponentProps(path.resolve(here, "../../src", m.types ?? `${m.import}/index.tsx`), String(m.export || comp).split(".")[0]).props) known.add(p.name); tsRead = true; } catch { /* composed from parts: the catalog is what we have */ } }
  for (const [lp, sp] of Object.entries(m.props)) {
    if (sp.startsWith("$")) continue;
    if (!known.has(sp) && !(m.note && !tsRead)) problems.push(`${comp}.${lp} -> ${sp}: not a documented prop of '${m.slug}' (known: ${[...known].join(", ") || "none"})`);
  }
}
// a composite (it has a template) is expanded by the compiler into other components, so it needs no implementation of its own
for (const c of Object.keys(src.components)) if (!src.components[c].template && !src.implementations["web/solid"].components[c]) problems.push(`${c}: no web/solid mapping`);
if (problems.length) { console.error("catalog drift / mapping problems:\n - " + problems.join("\n - ")); process.exit(1); }
const out = JSON.stringify(src, null, 2) + "\n";
const target = path.resolve(here, arg("--out", "../../public/agui/manifest.json"));
fs.mkdirSync(path.dirname(target), { recursive: true });
fs.writeFileSync(target, out);
const hash = crypto.createHash("sha256").update(out).digest("hex");
// keep the pin the setup page shows in step with the manifest (src/agui/setup.test.ts fails when it is not)
const setupPage = path.resolve(here, "../../src/routes/agui/setup.tsx");
if (!process.argv.includes("--out") && fs.existsSync(setupPage)) { const t = fs.readFileSync(setupPage, "utf8"); const u = t.replace(/(MANIFEST_SHA\s*=\s*")[0-9a-f]{64}(")/, `$1${hash}$2`); if (u !== t) fs.writeFileSync(setupPage, u); }
console.log(`${Object.keys(src.components).length} components, catalog entries checked: ${COMPONENT_CATALOG.length}`);
console.log(`sha256 ${hash}`);
console.log(`pin: https://solid-ui-eta.vercel.app/agui/manifest.json#sha256=${hash}   (written to ${path.relative(process.cwd(), target)})`);

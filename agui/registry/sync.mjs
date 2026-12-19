#!/usr/bin/env node
// Keeps AGUI's registry in step with the component library, so a new component does not have to be written into source.json by hand.
//   node agui/registry/sync.mjs            list library components that are neither registered nor ignored (exit 1 if there are any)
//   node agui/registry/sync.mjs --add      draft an entry for each one (or only the slugs you name) and write it into source.json
//   node agui/registry/sync.mjs --add slug [slug...]
// The library's own list is src/inspector/catalog.ts. A component is "registered" when source.json maps its slug.
// Components that are not documents' building blocks (helpers, demos, hooks) go in sync.ignore.json with a reason.
// --add fills what the TypeScript props type can say (names, types, enums, defaults, JSDoc, callbacks as events) and takes the summary from the catalog.
// A component that is built from several parts, takes JSX in props, or has no readable props type is NOT written: it is reported, because a person must decide how a document uses it.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { readComponentProps, toManifestProp, toEvents } from "./ts-props.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "../..");
const srcPath = path.join(here, "source.json");
const ignorePath = path.join(here, "sync.ignore.json");
const { COMPONENT_CATALOG } = await import(path.join(root, "src/inspector/catalog.ts"));
const src = JSON.parse(fs.readFileSync(srcPath, "utf8"));
const table = src.implementations["web/solid"].components;
const ignore = fs.existsSync(ignorePath) ? JSON.parse(fs.readFileSync(ignorePath, "utf8")) : {};

const mapped = new Set(Object.values(table).map((m) => m.slug).filter(Boolean));
// a component the kit draws itself has slug null in its mapping: it counts as registered when the name matches the catalog
const drawnByKit = new Set(Object.entries(table).filter(([, m]) => m.slug === null).map(([n]) => n));
const isRegistered = (c) => mapped.has(c.slug) || drawnByKit.has(c.name.replace(/[^A-Za-z0-9]/g, ""));
const unregistered = COMPONENT_CATALOG.filter((c) => !isRegistered(c) && !(c.slug in ignore));
const staleIgnore = Object.keys(ignore).filter((s) => { const c = COMPONENT_CATALOG.find((x) => x.slug === s); return (c && isRegistered(c)); }).concat(Object.keys(ignore).filter((s) => !COMPONENT_CATALOG.some((c) => c.slug === s)));

const args = process.argv.slice(2);
const add = args.includes("--add");
const named = args.filter((a) => !a.startsWith("--"));

const manifestName = (c) => c.name.replace(/[^A-Za-z0-9]/g, "");
const importDir = (c) => path.dirname(c.sourcePath).replace(/^src\//, "");
const exportOf = (c) => {
  const names = c.exports.map((e) => (/^default \((.+)\)$/.exec(e) || [, e])[1]);
  return names.find((n) => n === c.name.replace(/\s/g, "")) || names[0];
};

// returns { entry, mapping } or { reason }
function draftFor(c) {
  const file = path.join(root, c.sourcePath);
  const exp = exportOf(c);
  let info;
  try { info = readComponentProps(file, exp); } catch (e) { return { reason: String(e.message).split("\n").pop().replace(file, c.sourcePath) }; }
  // parts = exported values that are components (functions or consts), not types
  const text = fs.readFileSync(file, "utf8");
  const parts = c.exports.map((e) => (/^default \((.+)\)$/.exec(e) || [, e])[1]).filter((n, i, all) => all.indexOf(n) === i && /^[A-Z]/.test(n) && new RegExp(`export\\s+(default\\s+)?(function|const|class)\\s+${n}\\b|export\\s*\\{[^}]*\\b${n}\\b`).test(text));
  if (parts.length > 1) return { reason: `made of several parts (${parts.join(", ")}); a person decides how a document uses them` };
  const jsx = info.props.filter((p) => p.kind === "jsx" && p.name !== "children").map((p) => p.name);
  if (jsx.length) return { reason: `takes JSX in props (${jsx.join(", ")}), which a document cannot give` };
  const props = {};
  const map = {};
  for (const p of info.props) {
    const mp = toManifestProp(p);
    if (mp) { props[p.name] = mp; map[p.name] = p.name; }
  }
  const events = {};
  const evMap = {};
  for (const e of toEvents(info)) {
    events[e.event] = { description: e.description || `Fired by ${c.name}.`, ...(e.params?.length ? { payload: Object.fromEntries(e.params.map((x) => [x.name, x.type])) } : {}) };
    evMap[e.event] = e.callback;
  }
  if (!Object.keys(props).length && !Object.keys(events).length) return { reason: "no props a document could set were readable (the props type is declared elsewhere, or the component is polymorphic)" };
  const children = info.props.some((p) => p.kind === "jsx" && p.name === "children") ? { allow: "any" } : { allow: "none" };
  return {
    entry: { semantics: c.summary, props, events, children },
    mapping: { slug: c.slug, import: importDir(c), export: exp, props: map, events: evMap },
  };
}

if (!add) {
  if (staleIgnore.length) console.error(`sync.ignore.json names components that are registered or gone (remove them): ${staleIgnore.join(", ")}`);
  if (!unregistered.length) { console.log(`registry in step with the library: ${mapped.size} registered, ${Object.keys(ignore).length} ignored on purpose`); process.exit(staleIgnore.length ? 1 : 0); }
  console.error(`${unregistered.length} library components are not in the AGUI registry:`);
  for (const c of unregistered) { const d = draftFor(c); console.error(`  ${c.slug.padEnd(18)} ${d.reason ? `needs a person: ${d.reason}` : "can be drafted: run sync.mjs --add " + c.slug}`); }
  console.error("\nRegister each (sync.mjs --add <slug>, or write the entry by hand) or list it in agui/registry/sync.ignore.json with a reason.");
  process.exit(1);
}

const todo = named.length ? COMPONENT_CATALOG.filter((c) => named.includes(c.slug)) : unregistered;
for (const n of named) if (!COMPONENT_CATALOG.some((c) => c.slug === n)) { console.error(`no library component with slug '${n}'`); process.exit(2); }
let written = 0;
for (const c of todo) {
  if (isRegistered(c)) { console.log(`${c.slug}: already registered`); continue; }
  const d = draftFor(c);
  if (d.reason) { console.log(`${c.slug}: not written, ${d.reason}`); continue; }
  const name = manifestName(c);
  if (src.components[name]) { console.log(`${c.slug}: a component named ${name} already exists`); continue; }
  src.components[name] = d.entry;
  table[name] = d.mapping;
  written++;
  console.log(`${c.slug}: drafted as ${name} (${Object.keys(d.entry.props).length} props, ${Object.keys(d.entry.events).length} events). Review the descriptions, then add an example and run: bun run agui:registry`);
}
if (written) fs.writeFileSync(srcPath, JSON.stringify(src, null, 2) + "\n");

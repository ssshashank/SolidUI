#!/usr/bin/env node
// Reads a solidUI component's TypeScript props and prints what the AGUI manifest entry would be, or checks the entries that exist.
//   node agui/registry/draft.mjs <slug|path|file.tsx> [Export]   print a draft entry + mapping (what you review, then complete by hand)
//   node agui/registry/draft.mjs --check                compare every mapped prop in source.json with the component's TypeScript type
// The draft carries what types can say: names, types, enums, defaults, JSDoc text, and which callbacks could be events.
// What types cannot say stays yours to write: what the component is for (semantics), an example document, which payload an event carries.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { readComponentProps, toManifestProp, toEvents, PLUMBING } from "./ts-props.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "../..");
const srcPath = path.join(here, "source.json");

// where a component's props type is declared: the mapping's "types" file when its import only re-exports it
const fileFor = (importPath, types) => (types ? path.join(root, "src", types) : importPath.endsWith(".tsx") ? path.join(root, "src", importPath) : path.join(root, "src", importPath, "index.tsx"));
const exportOf = (slugOrPath) => {
  const base = slugOrPath.split("/").pop();
  return base.charAt(0).toUpperCase() + base.slice(1).replace(/-(\w)/g, (_, c) => c.toUpperCase());
};
const camel = (slug) => slug.replace(/-(\w)/g, (_, c) => c.toUpperCase());

function draft(arg, exp) {
  const dir = arg.includes("/") ? arg : `components/_common/${camel(arg)}`;
  const file = fileFor(dir);
  if (!path.resolve(file).startsWith(path.join(root, "src") + path.sep)) throw new Error(`not inside src/: ${arg}`);
  if (!fs.existsSync(file)) throw new Error(`no such component file: ${path.relative(root, file)}`);
  const name = exp || exportOf(dir.replace(/\.tsx$/, "").replace(/\/index$/, ""));
  const info = readComponentProps(file, name);
  const props = {};
  const mapping = {};
  const skipped = [];
  for (const p of info.props) {
    const mp = toManifestProp(p);
    if (mp) { props[p.name] = mp; mapping[p.name] = p.name; }
    else skipped.push(`${p.name}: ${PLUMBING.has(p.name) ? "plumbing" : p.kind === "callback" ? "callback" : p.kind === "jsx" ? "JSX (children?)" : p.kind === "object" ? "object" : `not a plain value (${p.type})`}`);
  }
  const events = Object.fromEntries(toEvents(info).map((e) => [e.event, { description: e.description || "TODO", ...(e.params.length ? { _params: e.params } : {}) }]));
  const children = info.props.some((p) => p.kind === "jsx" && (p.name === "children" || p.many)) ? { allow: "any" } : { allow: "none" };
  return {
    entry: { semantics: "TODO: one or two sentences on what it is for and how a document uses it", props, events, children },
    mapping: { slug: path.basename(dir).replace(/([A-Z])/g, "-$1").toLowerCase(), import: dir, export: name, props: mapping, events: Object.fromEntries(toEvents(info).map((e) => [e.event, e.callback])) },
    skipped,
    notes: info.notes,
  };
}

if (process.argv[2] === "--check") {
  const src = JSON.parse(fs.readFileSync(srcPath, "utf8"));
  const table = src.implementations["web/solid"].components;
  const problems = [];
  let checked = 0, unresolved = 0;
  for (const [name, m] of Object.entries(table)) {
    if (!m.import || m.slug === null || m.adapter === "custom" && !m.export) continue;
    let info;
    try { info = readComponentProps(fileFor(m.import, m.types), String(m.export || name).split(".")[0]); } catch (e) {
      // a component made of parts (no single props type) is not readable by design; a missing file or a syntax error is a real problem
      if (/no component named/.test(e.message)) { unresolved++; continue; }
      problems.push(`${name}: cannot read ${m.types ?? m.import}: ${String(e.message).split("\n")[0]}`); continue;
    }
    if (!info.props.length) { unresolved++; continue; }
    checked++;
    const byName = new Map(info.props.map((p) => [p.name, p]));
    for (const [aguiProp, to] of Object.entries(m.props || {})) {
      if (to.startsWith("$")) continue;
      const tp = byName.get(to);
      const spec = src.components[name]?.props?.[aguiProp];
      if (!tp) { problems.push(`${name}.${aguiProp} -> ${to}: the component no longer has this prop`); continue; }
      if (!spec || tp.kind === "unresolved") continue;
      const want = tp.kind === "enum" ? "string" : tp.kind;
      if (["string", "number", "boolean"].includes(want) && spec.type !== want && !(want === "string" && spec.type === "string")) problems.push(`${name}.${aguiProp} -> ${to}: manifest says ${spec.type}, TypeScript says ${tp.type}`);
      if (tp.kind === "enum" && spec.enum) for (const v of spec.enum) if (!tp.enum.includes(v)) problems.push(`${name}.${aguiProp}: manifest allows "${v}", TypeScript allows ${tp.enum.map((x) => `"${x}"`).join(" | ")}`);
      if (tp.kind === "callback" && spec) problems.push(`${name}.${aguiProp} -> ${to}: a callback, not a value`);
    }
    for (const [ev, cb] of Object.entries(m.events || {})) {
      if (cb.startsWith("$")) continue;
      const tp = byName.get(cb);
      if (!tp) problems.push(`${name}.${ev} -> ${cb}: the component no longer has this callback`);
      else if (tp.kind !== "callback") problems.push(`${name}.${ev} -> ${cb}: not a callback in TypeScript (${tp.type})`);
    }
  }
  console.log(`${checked} components checked against their TypeScript props (${unresolved} not readable: hand-written or composed from parts)`);
  if (problems.length) { console.error("drift:\n - " + problems.join("\n - ")); process.exit(1); }
  console.log("manifest and TypeScript agree");
} else {
  const arg = process.argv[2];
  if (!arg) { console.error("usage: draft.mjs <slug|components/_common/x> [Export]   |   draft.mjs --check"); process.exit(2); }
  let d;
  try { d = draft(arg, process.argv[3]); } catch (e) { console.error(`draft: ${String(e.message).split("\n")[0]}`); process.exit(1); }
  console.log(JSON.stringify({ component: d.entry, implementation: d.mapping }, null, 2));
  if (d.skipped.length) console.error("\nnot in the draft:\n  " + d.skipped.join("\n  "));
  if (d.notes.length) console.error("notes:\n  " + d.notes.join("\n  "));
}

#!/usr/bin/env node
// node agui/registry/gallery.mjs [--out <path/to/gallery.json>]   (default src/agui/gallery.json)
// Compiles every example in examples.mjs with the agui CLI against manifest.json and writes the gallery data.
// Every solidui component must have an example, and every example must compile.
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { examples, groups } from "./examples.mjs";
const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(process.env.AGUI_DIR || path.join(here, "../../../agui")); // the agui checkout; its compiler binary (cargo build --release) does the compiling
const out = process.argv.includes("--out") ? process.argv[process.argv.indexOf("--out") + 1] : path.resolve(here, "../../src/agui/gallery.json");
const manifest = path.resolve(here, "../../public/agui/manifest.json");
const names = Object.keys(JSON.parse(fs.readFileSync(manifest, "utf8")).components);
const missing = names.filter((n) => !examples.some((e) => e.name === n));
const extra = examples.filter((e) => !names.includes(e.name)).map((e) => e.name);
if (missing.length || extra.length) { console.error(`examples out of sync with manifest. missing: [${missing}] unknown: [${extra}]`); process.exit(1); }
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "agui-gallery-"));
const bin = path.join(root, "target/release/agui");
const items = [];
let failed = 0;
for (const e of examples) {
  const src = path.join(tmp, `${e.name}.json`), art = path.join(tmp, `${e.name}.artifact.json`);
  fs.writeFileSync(src, JSON.stringify(e.doc));
  const r = spawnSync(bin, ["build", src, "--registry", manifest, "-o", art], { encoding: "utf8" });
  if (r.status !== 0) { failed++; console.error(`FAIL ${e.name}\n${r.stdout}${r.stderr}`); continue; }
  const compiled = JSON.parse(fs.readFileSync(art, "utf8"));
  if (r.stdout.includes("warning")) console.error(`warning in ${e.name}:\n${r.stdout}`);
  items.push({ name: e.name, group: e.group, about: e.about, code: JSON.stringify(e.doc, null, 2), artifact: compiled });
}
if (failed) process.exit(1);
fs.writeFileSync(out, JSON.stringify({ registry: JSON.parse(fs.readFileSync(manifest, "utf8")).id, groups, items }, null, 1));
console.log(`${items.length} examples compiled -> ${out}`);

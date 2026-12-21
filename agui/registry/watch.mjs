#!/usr/bin/env node
// bun run agui:watch [--add]
// Keeps AGUI's manifest in step while you work: save a component, and the registry is checked and rebuilt (public/agui/manifest.json, gallery, demos).
//   - a library component that is neither registered nor ignored is reported at once, naming it (the same gate `agui:registry` has);
//   - with --add, such a component gets a drafted entry first (what its TypeScript props can say; see sync.mjs --add), then the build runs;
//   - an error in source.json or a bad example is printed with the build's own message, and the watcher keeps running.
// It watches the component sources and the registry's own input files, never what the build writes, so it cannot trigger itself.
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const add = process.argv.includes("--add");
const once = process.argv.includes("--once"); // build once and exit (used by tests)
const WATCH = ["src/components", "src/agui", "src/inspector", "agui/registry"];
const INPUT = /\.(tsx?|json|mjs)$/;
const GENERATED = [/^src\/agui\/artifacts\//, /^src\/agui\/gallery\.json$/, /^src\/agui\/lists\.json$/, /^src\/agui\/demos\.json$/, /^public\//, /node_modules/];
const isInput = (rel) => INPUT.test(rel) && !GENERATED.some((g) => g.test(rel)) && !/\.test\.tsx?$/.test(rel);
const run = (script, args = []) => spawnSync("node", [path.join(root, "agui/registry", script), ...args], { cwd: root, encoding: "utf8" });
const stamp = () => new Date().toLocaleTimeString();

let busy = false, again = false, timer = null;
function build(reason) {
  if (busy) { again = true; return; }
  busy = true;
  const t0 = Date.now();
  console.log(`[${stamp()}] ${reason}: checking the registry...`);
  const sync = run("sync.mjs");
  if (sync.status !== 0 && add) {
    const drafted = run("sync.mjs", ["--add"]);
    process.stdout.write(drafted.stdout.replace(/^/gm, "  "));
    if (drafted.status !== 0) process.stdout.write(drafted.stderr.replace(/^/gm, "  "));
  } else if (sync.status !== 0) {
    const said = (sync.stdout + sync.stderr).trim();
    const missing = /not in the AGUI registry/.test(said);
    console.log(`  not built${missing ? ", a library component has no registry entry" : ", the check itself failed"}:\n${said.split("\n").slice(-8).join("\n").replace(/^/gm, "    ")}${missing ? "\n  (run with --add to draft entries)" : ""}`);
    busy = false;
    return;
  }
  let failed = null;
  for (const [script, args] of [["draft.mjs", ["--check"]], ["build.mjs", []], ["gallery.mjs", []], ["demos-build.mjs", []]]) {
    const r = run(script, args);
    if (r.status !== 0) { failed = `${script}: ${(r.stdout + r.stderr).trim().split("\n").slice(-12).join("\n  ")}`; break; }
  }
  if (failed) console.log(`  FAILED ${failed}`);
  else {
    const m = JSON.parse(fs.readFileSync(path.join(root, "public/agui/manifest.json"), "utf8"));
    console.log(`  ok: manifest ${m.id} ${m.version} has ${Object.keys(m.components).length} components (${Date.now() - t0} ms)`);
  }
  busy = false;
  if (again) { again = false; build("more changes"); }
  return !failed;
}

if (once) process.exit(build("once") === false ? 1 : 0);
console.log(`watching ${WATCH.join(", ")}${add ? " (new components are drafted)" : ""}; Ctrl-C stops`);
build("start");
for (const dir of WATCH) {
  fs.watch(path.join(root, dir), { recursive: true }, (_e, file) => {
    if (!file) return;
    const rel = path.join(dir, file).split(path.sep).join("/");
    if (!isInput(rel)) return;
    clearTimeout(timer);
    timer = setTimeout(() => build(rel), 400); // a save often writes more than once
  });
}

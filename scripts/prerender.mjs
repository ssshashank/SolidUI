#!/usr/bin/env bun
/**
 * Post-build SSG prerender script for solidUI.
 * Uses dist/server/server.js to render all static routes into dist/client/** /index.html.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const CLIENT_DIR = path.join(ROOT, "dist", "client");
const SERVER_ENTRY = path.join(ROOT, "dist", "server", "server.js");
const ROUTES_DIR = path.join(ROOT, "src", "routes");
const CATALOG_PATH = path.join(ROOT, "src", "inspector", "catalog.ts");
const REALTIME_CATALOG_PATH = path.join(ROOT, "src", "inspector", "realtimeCatalog.ts");
const SKILLS_DIR = path.join(ROOT, "skills");
const GUIDES_DIR = path.join(ROOT, "content", "guides");

function collectStaticRoutes(dir, base = "") {
  const routes = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.includes("[")) continue;
    if (entry.isDirectory()) {
      routes.push(...collectStaticRoutes(path.join(dir, entry.name), `${base}/${entry.name}`));
    } else if (entry.name.endsWith(".tsx")) {
      const name = entry.name.replace(/\.tsx$/, "");
      routes.push(name === "index" ? base || "/" : `${base}/${name}`);
    }
  }
  return routes;
}

function collectRoutes() {
  // Every page without a [param] in its path, straight from src/routes, so a new page is never missed
  const routes = collectStaticRoutes(ROUTES_DIR);

  // AGUI documentation: one page per Markdown file and one per component
  const aguiDocs = path.join(ROOT, "content", "agui-docs");
  if (fs.existsSync(aguiDocs)) {
    for (const f of fs.readdirSync(aguiDocs)) if (f.endsWith(".md")) routes.push(`/agui-docs/${f.replace(/\.md$/i, "")}`);
    const gallery = JSON.parse(fs.readFileSync(path.join(ROOT, "src", "agui", "gallery.json"), "utf8"));
    for (const item of gallery.items) routes.push(`/agui-docs/components/${item.name}`);
  }

  const catalogRaw = fs.readFileSync(CATALOG_PATH, "utf8");
  for (const match of catalogRaw.matchAll(/\n\s+slug:\s*"([^"]+)"/g)) {
    routes.push(`/components/${match[1]}`);
  }

  if (fs.existsSync(REALTIME_CATALOG_PATH)) {
    const rtRaw = fs.readFileSync(REALTIME_CATALOG_PATH, "utf8");
    for (const match of rtRaw.matchAll(/\n\s+slug:\s*"([^"]+)"/g)) {
      routes.push(`/realtime/${match[1]}`);
    }
  }

  if (fs.existsSync(SKILLS_DIR)) {
    for (const dir of fs.readdirSync(SKILLS_DIR, { withFileTypes: true })) {
      if (dir.isDirectory() && fs.existsSync(path.join(SKILLS_DIR, dir.name, "SKILL.md"))) {
        routes.push(`/skills/${dir.name}`);
      }
    }
  }

  if (fs.existsSync(GUIDES_DIR)) {
    for (const file of fs.readdirSync(GUIDES_DIR, { withFileTypes: true })) {
      if (file.isFile() && file.name.endsWith(".md")) {
        routes.push(`/guides/${file.name.replace(/\.md$/i, "")}`);
      }
    }
  }

  return Array.from(new Set(routes));
}

async function run() {
  if (!fs.existsSync(SERVER_ENTRY)) {
    throw new Error(`Missing SSR server entry at ${SERVER_ENTRY}. Run "vite build" first.`);
  }

  const serverMod = await import(pathToFileURL(SERVER_ENTRY).href);
  const handler = serverMod.default?.fetch ?? serverMod.handleRequest;
  if (typeof handler !== "function") {
    throw new Error("Could not find fetch/handleRequest export in dist/server/server.js");
  }

  const routes = collectRoutes();
  const startTime = performance.now();
  let okCount = 0;
  let failCount = 0;

  for (const route of routes) {
    try {
      const req = new Request(`http://localhost${route}`, {
        headers: { accept: "text/html" },
      });
      const res = await handler(req);
      if (!res.ok) {
        failCount++;
        console.warn(`[SSG] ${route} -> HTTP ${res.status}`);
        continue;
      }
      const html = await res.text();
      const outDir = route === "/" ? CLIENT_DIR : path.join(CLIENT_DIR, route.slice(1));
      fs.mkdirSync(outDir, { recursive: true });
      fs.writeFileSync(path.join(outDir, "index.html"), html, "utf8");
      okCount++;
    } catch (err) {
      failCount++;
      console.warn(`[SSG] ${route} failed:`, err instanceof Error ? err.message : err);
    }
  }

  const elapsedMs = Math.round(performance.now() - startTime);
  console.log(
    `[SSG] Prerendered ${okCount}/${routes.length} routes into dist/client in ${elapsedMs}ms` +
      (failCount > 0 ? ` (${failCount} failed)` : "")
  );

  if (failCount > 0) {
    process.exitCode = 1;
  }
}

void run();
